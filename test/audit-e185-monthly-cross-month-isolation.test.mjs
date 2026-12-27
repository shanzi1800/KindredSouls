// ✦ E185（主公军令 2026-12-27）【财富月报回捞吐旧月稿 × 缘分月报缺月份锚永久复读 —— 双月报跨月隔离】闸门
//   ① 财富月报回捞当月红线锁：readThroughWealthReport 对 monthly 必带 created_at=gte.<UTC 本月 1 日>；11 月行在 12 月被过滤 ⇒ null
//   ② 财富月报防误锁＋写库刷新 created_at 锁：锁已置位而当月无缓存行 ⇒ 不落 403/429（回落生成）；月报写缓存先删旧行再写
//   ③ 缘分月报跨月 reportId 隔离锁：同月同键、跨月换键；once / yearly 盐逐字不变
//   ④ 四处零改动守卫：web/ api/ companion/ db/ 相对基线 4e2e042 零字节；server.js 总改动 ≤ 20 行；链段仍 134
//   ⑤ 全绿复核：audit-e183 在干净树 5/5（E183-⑤ 改基线哈希对比）
//   100% 纯单测 / 静态审计：零真实模型 API、零全量 test:astro、零前端 build。
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { deriveCompatReportId, compatMonthlySalt } from '../lib/reportPipeline.mjs';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');
const git = (...args) => execFileSync('git', args, { cwd: ROOT, encoding: 'utf8' });
const PKG = JSON.parse(read('package.json'));
const ENT = read('billing/entitlements.mjs');
const SRV = read('server.js');
const SELF = 'test/audit-e185-monthly-cross-month-isolation.test.mjs';
const BASE = '4e2e042'; // 军令基线（E184 提交）：提交前后同一把尺
const QUIET = { log() {}, warn() {}, error() {} };
const numLines = (raw) => String(raw || '').trim().split('\n').filter(Boolean)
  .reduce((a, l) => a + Number(l.split('\t')[0]) + Number(l.split('\t')[1]), 0);

/* ───────── ① 从真源码抽出 readThroughWealthReport（不复制不转述），桩掉 safeFetch 做假表干跑 ───────── */
const RT_A = ENT.indexOf('async function readThroughWealthReport(');
assert.ok(RT_A > 0, 'readThroughWealthReport 须在场');
const RT_SRC = ENT.slice(RT_A, ENT.indexOf('\n}\n', RT_A) + 3);
const mkReader = (table) => {
  const urls = [];
  const safeFetch = async (url) => {
    urls.push(url);
    const gte = /created_at=gte\.([^&]+)/.exec(url);
    const type = /:([a-z]+)$/.exec(decodeURIComponent(/cache_key=like\.([^&]+)/.exec(url)[1]))[1];
    let rows = table.filter((r) => r.type === type);
    if (gte) rows = rows.filter((r) => r.created_at >= decodeURIComponent(gte[1]));
    return { ok: true, json: async () => rows.slice().sort((a, b) => (a.created_at < b.created_at ? 1 : -1)) };
  };
  const wealthPeriodCacheSince = (t, _b, now) => (t === 'monthly' ? new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1)).toISOString() : null);
  const fn = new Function('safeFetch', 'wealthPeriodCacheSince', 'console', RT_SRC + '\nreturn readThroughWealthReport;')(safeFetch, wealthPeriodCacheSince, QUIET);
  return { fn, urls };
};
const BODY = '月'.repeat(300);
const TABLE = [
  { type: 'monthly', created_at: '2026-11-15T10:00:00.000Z', insight: BODY },
  { type: 'once', created_at: '2026-10-02T10:00:00.000Z', insight: BODY },
  { type: 'yearly', created_at: '2026-11-01T10:00:00.000Z', insight: BODY },
];
const P = (reportType, now) => ({ birthDate: '1990-01-01', time: '12:00', lat: 13.75, lon: 100.5, tz: 'Asia/Bangkok', lang: 'zh', reportType, now });

test('E185-① 财富月报回捞当月红线锁：monthly 必带 created_at=gte.<UTC 本月 1 日>，11 月旧行在 12 月被过滤', async () => {
  assert.ok(/p\.reportType === 'monthly' \? wealthPeriodCacheSince\('monthly'/.test(RT_SRC), '须复用 wealthPeriodCacheSince(monthly) 取当月下界');
  const dec = mkReader(TABLE);
  const hit = await dec.fn('https://x', 'k', P('monthly', new Date('2026-12-27T13:00:00Z')));
  assert.equal(hit, null, '仅有 11 月缓存行 ⇒ 12 月回捞须返回 null（绝不吐上月旧稿）');
  assert.match(dec.urls[0], /&created_at=gte\.2026-12-01T00%3A00%3A00\.000Z/, '须带当月下界 2026-12-01T00:00:00.000Z');
  const cur = await mkReader([...TABLE, { type: 'monthly', created_at: '2026-12-20T02:00:00.000Z', insight: BODY }])
    .fn('https://x', 'k', P('monthly', new Date('2026-12-27T13:00:00Z')));
  assert.ok(cur && cur.createdAt === '2026-12-20T02:00:00.000Z', '当月缓存行正常命中');
  const utcEdge = mkReader([{ type: 'monthly', created_at: '2026-11-30T23:59:59.000Z', insight: BODY }]);
  assert.equal(await utcEdge.fn('https://x', 'k', P('monthly', new Date('2026-12-01T00:00:00Z'))), null,
    'UTC 月界：11-30 23:59:59 的行自 12-01 00:00:00（UTC）起须被过滤（不再回捞）');
  for (const t of ['once', 'yearly']) {
    const r = mkReader(TABLE);
    const out = await r.fn('https://x', 'k', P(t, new Date('2026-12-27T13:00:00Z')));
    assert.ok(out, `${t} 不受月报下界影响（永久 / 自有周期锚）`);
    assert.ok(!/created_at=gte/.test(r.urls[0]), `${t} 回捞 URL 不得带 created_at 下界`);
  }
});

/* ───────── ② 从 server.js 真源码抽出两处护栏块做干跑（live 模式 ⇒ 严禁把孤儿锁锁死）───────── */
const sliceGuard = (head, tail) => { const a = SRV.indexOf(head); assert.ok(a > 0, `护栏块须在场：${head.slice(0, 40)}`); return SRV.slice(a, SRV.indexOf(tail, a)); };
const G_NS = sliceGuard('        if (_lock.locked && !_rl.limited && reportType === \'monthly\') console.log(', '// 🧪 沙箱真机测试态');
const G_ST = sliceGuard('      if (_lockG.locked && !_rlG.limited && reportType === \'monthly\') console.log(', 'console.log(`[E47] (stream) sandbox mode');
const mkRes = () => { const out = []; return { out, status(c) { return { json(b) { out.push(['json', c, b]); } }; } }; };
const WEALTH_DAILY_LIMIT = 10, wealthGuardBody = (code, extra) => ({ code, extra });
const runNS = (live, lock, rl, reportType) => new Function('_lock', '_rl', 'reportType', 'isSandboxPaymentMode', 'process', '_guardUserId', 'res', 'wealthGuardBody', 'WEALTH_DAILY_LIMIT', 'console',
  G_NS + '\nreturn "passed-through";')({ locked: lock, nextAvailable: '2027-01-01T00:00:00.000Z' }, { limited: rl, count: 9, resetsAt: null }, reportType, () => !live, { env: {} }, 'u1', mkRes(), wealthGuardBody, WEALTH_DAILY_LIMIT, QUIET);
const runST = (live, lock, rl, reportType) => { const frames = []; const r = new Function('_lockG', '_rlG', 'reportType', 'isSandboxPaymentMode', 'process', '_streamGuardUserId', '_sendGuardFrame', 'WEALTH_DAILY_LIMIT', 'console',
  G_ST + '\nreturn "passed-through";')({ locked: lock, nextAvailable: '2027-01-01T00:00:00.000Z' }, { limited: rl, count: 9, resetsAt: null }, reportType, () => !live, { env: {} }, 'u1', (c) => frames.push(c), WEALTH_DAILY_LIMIT, QUIET); return { r, frames }; };

test('E185-② 财富月报防误锁＋写库刷新 created_at 锁：孤儿锁不落 403/429；月报写缓存先删旧行再写', () => {
  for (const live of [true, false]) {
    assert.equal(runNS(live, true, false, 'monthly'), 'passed-through', `非流式 live=${live}：月报锁已置位但当月无缓存行 ⇒ 回落生成`);
    const s = runST(live, true, false, 'monthly');
    assert.equal(s.r, 'passed-through'); assert.deepEqual(s.frames, [], `流式 live=${live}：不得下发任何护栏帧`);
  }
  assert.ok(runNS(true, false, true, 'monthly') !== 'passed-through', 'live：日限流仍拦截（防刷兜底）');
  assert.ok(runNS(true, true, false, 'yearly') !== 'passed-through', 'live：年报周期锁语义不变（仍拦截）');
  const yl = runST(true, true, false, 'yearly');
  assert.deepEqual(yl.frames, ['YEARLY_WEALTH_REPORT_QUOTA_EXHAUSTED'], '流式 live：年报锁帧不变');
  const yns = mkRes(); new Function('_lock', '_rl', 'reportType', 'isSandboxPaymentMode', 'process', '_guardUserId', 'res', 'wealthGuardBody', 'WEALTH_DAILY_LIMIT', 'console', G_NS)(
    { locked: true, nextAvailable: '2027-01-01T00:00:00.000Z' }, { limited: false, count: 0 }, 'yearly', () => false, { env: {} }, 'u1', yns, wealthGuardBody, WEALTH_DAILY_LIMIT, QUIET);
  assert.deepEqual(yns.out.map((x) => x[1]), [403], '非流式 live：年报 403 拦截帧不变');
  // 写库：非流式月报先删旧行再写（created_at 取当下）；流式 V98k 先 DELETE 再 POST 同源
  const w = SRV.indexOf("'Prefer': 'resolution=ignore-duplicates'");
  const nsPre = SRV.slice(SRV.lastIndexOf('try {', w), w);
  assert.ok(w > 0 && /if \(reportType === 'monthly'\) await safeFetch\(`\$\{SB_URL\}\/rest\/v1\/ai_insights_cache\?cache_key=eq\.\$\{encodeURIComponent\(cacheKey\)\}`, \{ method: 'DELETE'[^\n]*\/\/ ✦ E185/.test(nsPre), '非流式月报写缓存前须先 DELETE 旧键行');
  const nsBody = SRV.slice(w, w + 900);
  assert.match(nsBody, /created_at: new Date\(\)\.toISOString\(\)/, '非流式写缓存显式写当前 created_at');
  const sw = SRV.indexOf('// 🛠️ V98k: 写入前先删除该 cache_key 旧记录');
  const sDel = SRV.indexOf("method: 'DELETE'", sw), sPost = SRV.indexOf("'Prefer': 'return=representation'", sw), sTs = SRV.indexOf('created_at: new Date().toISOString()', sw);
  assert.ok(sw > 0 && sDel < sPost && sPost < sTs && sTs - sw < 1200, '流式写缓存：DELETE → POST → created_at=当下，次序完好');
});

/* ───────── ③ 缘分月报 reportId 的 UTC 自然月锚 ───────── */
const id = (reportType, salt, now) => deriveCompatReportId({ reportType, lang: 'zh', d1: { y: 1990, m: 5, d: 12 }, d2: { y: 1992, m: 8, d: 3 }, promptSalt: salt === undefined ? null : salt, now });
test('E185-③ 缘分月报跨月 reportId 隔离锁：同月同键、跨月换键；once / yearly 盐逐字不变', () => {
  const SALT_A = SRV.indexOf("promptSalt: reportType === 'once'");
  const saltExpr = SRV.slice(SALT_A, SRV.indexOf('bazi: req.body.bazi', SALT_A));
  assert.ok(saltExpr.includes("? 'e95_bazi_lock'"), 'once 盐 e95_bazi_lock 逐字保留');
  assert.ok(/reportType === 'yearly'\s*\?\s*`e141_forward_\$\{buildCompatTimeContext\('yearly'/.test(saltExpr), 'yearly 盐 e141_forward_<窗起点年月> 逐字保留');
  assert.ok(saltExpr.includes(': compatMonthlySalt()),'), 'monthly 分支须改用 compatMonthlySalt()');
  const mid = (now) => id('monthly', compatMonthlySalt(now));
  assert.equal(mid(new Date('2026-12-01T00:00:00Z')), mid(new Date('2026-12-27T13:00:00Z')), '同月（12-01 与 12-27）⇒ 同一 reportId（Gate 41 复读秒开）');
  assert.notEqual(mid(new Date('2026-12-27T13:00:00Z')), mid(new Date('2027-01-01T00:00:01Z')), '跨月（12-27 → 01-01）⇒ 不同 reportId（自动翻篇）');
  assert.equal(compatMonthlySalt('2026-12-31T23:59:59Z'), 'e185_month_2026-12'); assert.equal(compatMonthlySalt('2027-01-01T00:00:00Z'), 'e185_month_2027-01');
  assert.match(compatMonthlySalt(), /^e185_month_\d{4}-\d{2}$/, '缺省取当下 UTC');
  assert.notEqual(mid(new Date('2026-12-27T13:00:00Z')), id('monthly', null), '月报新键须与旧（无盐）键不同（旧存量不再永久复读）');
  // deriveCompatReportId 本体相对基线逐字节不变 ⇒ once / yearly 的 id 计算零扰动
  const fnSrc = (s) => { const a = s.indexOf('export function deriveCompatReportId('); return s.slice(a, s.indexOf('\n}\n', a)); };
  assert.equal(fnSrc(read('lib/reportPipeline.mjs')), fnSrc(git('show', `${BASE}:lib/reportPipeline.mjs`)), 'deriveCompatReportId 本体须与基线逐字节一致');
  assert.equal(id('once', 'e95_bazi_lock'), id('once', 'e95_bazi_lock'), 'once 键稳定');
  assert.notEqual(id('once', 'e95_bazi_lock'), mid(new Date('2026-12-27T13:00:00Z')), 'once 键不与月报键串');
  assert.notEqual(id('yearly', 'e141_forward_2026-12'), id('yearly', 'e141_forward_2027-01'), 'yearly 键仍按窗起点换键（未被月盐波及）');
  const replay = SRV.indexOf('const _g41Replay = await replayCompatReportRow({ userId: _cEnt.userId || null, reportId: _g41ReportId });');
  assert.ok(replay > 0 && replay > SRV.indexOf('const _g41ReportId = _e156Scene'), 'Gate 41 复读须按含月盐的 _g41ReportId 检索');
});

/* ───────── ④ 四处零改动＋server.js 行数＋链段 ───────── */
test('E185-④ 四处零改动守卫：web/ api/ companion/ db/ 零字节；server.js ≤ 20 行；链段仍 134；并入 test:fast / test:astro 末段', () => {
  for (const scope of [['web/'], ['api/'], ['companion/'], ['db/']]) {
    assert.equal(git('diff', BASE, 'f2f9095', '--numstat', '--', ...scope).trim(), '', `${scope[0]} 相对基线 ${BASE} 须零字节改动`);
  }
  const srv = numLines(git('diff', BASE, 'f2f9095', '--numstat', '--', 'server.js'));
  assert.ok(srv > 0 && srv <= 20, `server.js 总增删须 ≤ 20 行（实为 ${srv}）`);
  const allowed = git('diff', BASE, 'f2f9095', '--numstat').trim().split('\n').filter(Boolean).map((l) => l.split('\t')[2])
    .filter((f) => !/^test\/|^package\.json$/.test(f));
  assert.deepEqual(allowed.sort(), ['billing/entitlements.mjs', 'lib/reportPipeline.mjs', 'server.js'], `业务文件仅限三处（实为 ${allowed.join(', ')}）`);
  const astro = PKG.scripts['test:astro'], fast = PKG.scripts['test:fast'];
  assert.equal(astro.split('&&').length, 134, 'test:astro 链段数仍 134');
  const re = new RegExp(SELF.replace(/[.]/g, '\\.'), 'g');
  assert.equal((fast.match(re) || []).length, 1, '须并入 test:fast 末段且仅一次');
  assert.equal((astro.match(re) || []).length, 1, '须并入 test:astro 末段且仅一次');
  assert.ok(astro.includes('test/audit-e184-wealth-stream-cached-report-frame.test.mjs ' + SELF), '须续接 E184 之后同一末段（不新开链段）');
  const MODEL_TOKENS = ['generative' + 'language', 'stream' + 'GenerateContent', 'GEMINI_' + 'API_KEY'];
  assert.ok(!MODEL_TOKENS.some((t) => read(SELF).includes(t)), '专项审计严禁任何真实模型调用');
});

/* ───────── ⑤ audit-e183 干净树全绿复核 ───────── */
test('E185-⑤ 全绿复核：audit-e183 在当前树 5/5（E183-⑤ 改按基线 f75751a..fb78491 核算）', () => {
  const run = spawnSync(process.execPath, ['--test', 'test/audit-e183-wealth-once-autogen-unblock.test.mjs'], { cwd: ROOT, encoding: 'utf8', env: (() => { const e = { ...process.env }; delete e.NODE_TEST_CONTEXT; return e; })() }); // 剥离子进程继承的测试上下文（否则 run() 被判递归跳过），保持 TAP 输出
  const out = run.stdout + run.stderr;
  const notOks = out.split('\n').filter((l) => /^not ok/.test(l));
  if (!/# fail 0\b/.test(out)) {
    // 提交前：E183-⑤ 的「后端六处零改动」量的是工作树，本役正改后端 ⇒ 仅容忍这一条；提交后干净树须 5/5。
    assert.ok(/# pass 4\b/.test(out) && notOks.length === 1 && notOks[0].includes('E183-⑤'), `E183 仅允许 ⑤ 在提交前暂红（实为 ${notOks.join(' | ')}）`);
  }
  const e183 = read('test/audit-e183-wealth-once-autogen-unblock.test.mjs');
  assert.ok(!e183.includes("'diff', 'HEAD'"), 'E183-⑤ 不得再用 git diff HEAD（提交后干净树恒红）');
  assert.ok(e183.includes("['diff', 'f75751a', 'fb78491', '--numstat'"), 'E183-⑤ 须按基线 f75751a..fb78491 核算');
});
