// ═══ E195-A 专项审计：3×5 商业配额阶梯 × 双人月报独立账本 × 零 DDL 本人本命锚定 × 单次 / 游客零误伤 × 禁区零改动 ═══
// 军令基线：main @ df25113（E194 提交）。纯本地断言：零网络、零模型调用、零 DDL。
//   ① 新配额真值与单调性锁  ② 双人月报独立桶与不扣深报锁  ③ 本人锚定强校验与单次豁免锁
//   ④ 零 DDL 首次自动锚定与不覆盖锁  ⑤ 六语词典完整性锁  ⑥ 禁区零改动守卫（提交区间版）
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import path from 'node:path';
import { E162_QUOTA_MATRIX, e162QuotaGate, e162CompatMonthlyScope, e162CompatAnnualScope, createMemoryLedgerStore } from '../lib/commercial/e162Quota.mjs';
import { e195NormalizeBirthDate, e195AnchorDateOf, e195AnchorCheck, e195AnchorRequired, e195CreateNatalAnchorWriter, E195_ANCHOR_MISMATCH_CODE, E195_ANCHOR_METHODS } from '../lib/commercial/e195NatalAnchor.mjs';
import { E195_ANCHOR_COPY, E195_ANCHOR_COPY_KEYS, E195_ANCHOR_LANGS, e195AnchorText } from '../web/src/lib/e195AnchorCopy.mjs';
import { createEntitlements } from '../billing/entitlements.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => readFileSync(path.join(ROOT, p), 'utf8');
const PKG = createRequire(import.meta.url)('../package.json');
const SELF = 'test/audit-e195a-quota-and-natal-anchor.test.mjs';
const BASE = 'df25113'; // 军令基线（E194 提交）
const END = 'ca933c7'; // 🔴 后继化：E195-B 入编（2026-12-30）钉到本役（E195-A）提交哈希
const git = (...args) => execFileSync('git', args, { cwd: ROOT, encoding: 'utf8' });
/** 区间为空（提交前）⇒ 量暂存区相对基线；区间内已有提交 ⇒ 恒按 BASE..END 核算，不再回落暂存区 */
// 🛡️ E195-B 后继化（2026-12-30）：区间终点已钉哈希封箱 ⇒ 不再回落量暂存区（后续役对同路径的合法改动由各自专项审计把关）
const pick = (kind) => (...paths) => git('diff', kind, `${BASE}..${END}`, '--', ...paths);
const rg = pick('--numstat'); const names = pick('--name-only');
const numLines = (raw) => String(raw || '').trim().split('\n').filter(Boolean).reduce((a, l) => a + Number(l.split('\t')[0]) + Number(l.split('\t')[1]), 0);
const SERVER = read('server.js');
const NOW = new Date('2026-12-15T10:00:00Z');
const MODEL_TOKENS = ['generative' + 'language', 'stream' + 'GenerateContent', 'GEMINI_' + 'API_KEY'];

/* ═══════════ ① 新配额真值与单调性锁 ═══════════ */
test('E195-A-① 配额真值：月通深报 9/月・3/日・月报 3/月・年报不含；VIP 深报 15/月・180/年・5/日・月报 5/月・年报 5/年；每维 VIP ≥ 月通', () => {
  const P = E162_QUOTA_MATRIX.kindred_pass_monthly, V = E162_QUOTA_MATRIX.kindred_vip_annual;
  assert.deepEqual([P.deep_reports, P.deep_reports_daily, P.compat_monthly], [9, 3, 3], '月通深报 9/月・3/日、月报 3/月');
  assert.equal(P.annual_reports, 0, '月通不含缘分年报（VIP_ONLY）');
  assert.equal(P.compat_annual_yearly, undefined, '月通无缘分年报份额');
  assert.equal(e162CompatAnnualScope('kindred_pass_monthly', NOW), null, '月通不进年报闸');
  assert.deepEqual([V.deep_reports, V.deep_reports_yearly, V.deep_reports_daily, V.compat_monthly], [15, 180, 5, 5], 'VIP 深报 15/月・180/年・5/日、月报 5/月');
  assert.equal(V.compat_annual_yearly, 5, 'VIP 缘分年报维持每自然年 5 份');
  for (const k of ['deep_reports', 'deep_reports_daily', 'compat_monthly', 'tarot_draws', 'annual_reports', 'chat_total']) assert.ok(V[k] >= P[k], `VIP.${k} 不得低于月卡`);
  // 一次性 / 三场景包配额不动
  assert.equal(E162_QUOTA_MATRIX.single_report.deep_reports, 1);
  assert.equal(E162_QUOTA_MATRIX.resonance_bundle_3.deep_reports, 3);
  // 灵宠 / 塔罗 / 财富年报桶零变动
  assert.deepEqual([P.tarot_draws, P.tarot_draws_daily, P.chat_pro_turns, P.chat_total], [45, 2, 180, 450]);
  assert.deepEqual([V.tarot_draws, V.tarot_draws_yearly, V.annual_reports, V.annual_reports_yearly, V.chat_total, V.chat_total_yearly], [45, 540, 1, 1, 500, 6000]);
});

/* ═══════════ ② 双人月报独立桶与不扣深报锁 ═══════════ */
test('E195-A-② 月报独立桶：月通第 3 份放行 / 第 4 份 403；VIP 第 5 份放行 / 第 6 份 403；缓存命中零扣；深报余量分毫不减；财富月报自然月锁原样', async () => {
  for (const [sku, cap] of [['kindred_pass_monthly', 3], ['kindred_vip_annual', 5]]) {
    const store = createMemoryLedgerStore();
    const scope = e162CompatMonthlyScope(sku, NOW);
    assert.equal(scope.key, 'compat-monthly:2026-12', '月报账本键按 UTC 自然月');
    assert.equal(scope.limit, cap);
    assert.equal(e162CompatMonthlyScope(sku, new Date('2027-01-05T00:00:00Z')).key, 'compat-monthly:2027-01', '跨月换键');
    const run = (i) => e162QuotaGate(store, { userId: 'u', sku, bucket: 'deep', now: NOW, hitCache: false, domain: 'compat', scope });
    for (let i = 1; i <= cap; i++) { const r = await run(i); assert.equal(r.ok, true, `${sku} 第 ${i} 份须放行`); assert.equal(r.deducted, 1); }
    const over = await run(cap + 1);
    assert.equal(over.ok, false, `${sku} 第 ${cap + 1} 份须拦截`);
    assert.equal((await store.read('u', scope.key)).deep_reports_used, cap, '独立键行计数正确');
    // 深报常规桶分毫不减
    assert.equal((await store.read('u', '2026-12') || {}).deep_reports_used, undefined, '月报不得占深报月桶');
    assert.equal((await store.read('u', 'Y2026') || {}).deep_reports_used, undefined, '月报不得占深报年桶');
    // 缓存命中（同对同月复读）零扣
    const hit = await e162QuotaGate(store, { userId: 'u', sku, bucket: 'deep', now: NOW, hitCache: true, domain: 'compat', scope });
    assert.deepEqual([hit.ok, hit.deducted], [true, 0]);
    assert.equal((await store.read('u', scope.key)).deep_reports_used, cap);
  }
  {
    const store = createMemoryLedgerStore();
    const scope = e162CompatMonthlyScope('kindred_pass_monthly', NOW);
    const one = await e162QuotaGate(store, { userId: 'u3', sku: 'kindred_pass_monthly', bucket: 'deep', now: NOW, hitCache: false, domain: 'compat', scope });
    await one.release();
    const row = await store.read('u3', scope.key);
    assert.equal((row && row.deep_reports_used) || 0, 0, '失败回滚后月报桶归零');
    // 深报新阶梯实扣：月通第 9 份放行、第 10 份拦截；且月报桶不参与
    // 深报新阶梯实扣：月通同一 UTC 月内逐日各 1 份（避开日限 3）⇒ 第 9 份放行、第 10 份月限拦截
    const dayNow = (d) => new Date(Date.UTC(2026, 11, d, 10));
    for (let i = 1; i <= 9; i++) assert.equal((await e162QuotaGate(store, { userId: 'u3', sku: 'kindred_pass_monthly', bucket: 'deep', now: dayNow(i), hitCache: false, domain: 'compat' })).ok, true, `月通深报第 ${i} 份`);
    const d10 = await e162QuotaGate(store, { userId: 'u3', sku: 'kindred_pass_monthly', bucket: 'deep', now: dayNow(10), hitCache: false, domain: 'compat' });
    assert.deepEqual([d10.ok, d10.reason], [false, 'MONTH_CAP'], '月通深报第 10 份须按月限拦截');
    const d4 = await e162QuotaGate(store, { userId: 'u4', sku: 'kindred_pass_monthly', bucket: 'deep', now: NOW, hitCache: false, domain: 'compat' });
    for (let i = 0; i < 3; i++) await e162QuotaGate(store, { userId: 'u5', sku: 'kindred_pass_monthly', bucket: 'deep', now: NOW, hitCache: false, domain: 'compat' });
    assert.equal((await e162QuotaGate(store, { userId: 'u5', sku: 'kindred_pass_monthly', bucket: 'deep', now: NOW, hitCache: false, domain: 'compat' })).reason, 'DAILY_CAP', '月通深报日限 3');
    assert.equal(d4.ok, true);
    assert.equal((await store.read('u3', scope.key) || {}).deep_reports_used || 0, 0);
  }
  // 年报闸原样（5 份/年，VIP_ONLY）
  {
    const store = createMemoryLedgerStore();
    const scope = e162CompatAnnualScope('kindred_vip_annual', NOW);
    assert.equal(scope.key, 'compat-annual:Y2026');
    for (let i = 0; i < 5; i++) assert.equal((await e162QuotaGate(store, { userId: 'v', sku: 'kindred_vip_annual', bucket: 'annual', now: NOW, hitCache: false, domain: 'compat', scope })).ok, true);
    assert.equal((await e162QuotaGate(store, { userId: 'v', sku: 'kindred_vip_annual', bucket: 'annual', now: NOW, hitCache: false, domain: 'compat', scope })).ok, false, '年报第 6 份须拦截');
  }
  // 服务端接线：月报挂 compat-monthly；年报接线原文保活（audit-e1706 钉）；会员月报放宽账号级自然月锁、旧零售档与财富月报锁不动
  const i = SERVER.indexOf("_e162Q = await e162QuotaGuard({", SERVER.indexOf("app.use('/api/ai-advisor'"));
  const seg = SERVER.slice(i, i + 1200);
  assert.ok(seg.includes('e162CompatAnnualScope(String(_cEnt.method), new Date())'), '缘分年报 5 份/年 强锁原文保活');
  assert.ok(seg.includes("reportType === 'monthly' ? { scope: e162CompatMonthlyScope(String(_cEnt.method), new Date())"), '双人月报须走 compat-monthly 独立闸');
  assert.ok(SERVER.includes("if (reportType === 'monthly' && e195AnchorRequired(_cEnt.method)) _lockC.locked = false;"), '月通 / VIP 月报须放宽账号级每月 1 份锁');
  assert.ok(SERVER.includes('if (_lockC.locked || _rlC.limited) {'), 'E89 双锁合流判定原文保活');
  // 财富月报：单人每 UTC 自然月 1 份锁原样（行为实跑）
  const deps = new Proxy({ safeFetch: async () => ({ ok: false, json: async () => [] }), isSandboxPaymentMode: () => false }, { get: (t, k) => (k in t ? t[k] : () => null) });
  const E = createEntitlements(deps);
  assert.deepEqual(E.wealthPeriodLock({ monthly_wealth_report_generated_at: '2026-12-10T00:00:00Z' }, 'monthly', '1990-01-01', NOW), { locked: true, nextAvailable: '2027-01-01T00:00:00.000Z' });
  assert.equal(E.wealthPeriodLock({ monthly_wealth_report_generated_at: '2026-12-10T00:00:00Z' }, 'monthly', '1990-01-01', new Date('2027-01-05T00:00:00Z')).locked, false, '跨 UTC 月解锁');
  assert.equal(E.compatibilityPeriodLock({ compatibility_monthly_report_generated_at: '2026-12-10T00:00:00Z' }, 'monthly', null, NOW).locked, true, '旧零售档合婚月报锁函数本身不动（放宽仅发生在会员分支）');
});

/* ═══════════ ③ 本人锚定强校验与单次豁免锁 ═══════════ */
test('E195-A-③ 强校验：已锚定 1990-01-01 的月通 / VIP 含本人放行、两人均非本人 ⇒ 403 NATAL_ANCHOR_MISMATCH；游客 / 单次 / 三场景包 / 无锚定老账号放行', () => {
  const A = '1990-01-01';
  assert.equal(e195NormalizeBirthDate('1990-1-1'), A); assert.equal(e195NormalizeBirthDate('1990/01/01'), A);
  assert.equal(e195NormalizeBirthDate('1990-02-30'), null, '非法日期拒绝'); assert.equal(e195NormalizeBirthDate(''), null);
  assert.deepEqual([e195AnchorRequired('kindred_pass_monthly'), e195AnchorRequired('kindred_vip_annual'), e195AnchorRequired('single_report'), e195AnchorRequired('resonance_bundle_3'), e195AnchorRequired('compatibility_monthly_report'), e195AnchorRequired(null)],
    [true, true, false, false, false, false], '仅月通 / VIP 要求包含本人');
  assert.deepEqual(E195_ANCHOR_METHODS, ['kindred_pass_monthly', 'kindred_vip_annual']);
  for (const m of E195_ANCHOR_METHODS) {
    assert.equal(e195AnchorCheck({ method: m, anchorDate: A, d1: A, d2: '1992-05-05' }).ok, true, 'd1 命中放行');
    assert.equal(e195AnchorCheck({ method: m, anchorDate: A, d1: '1992-05-05', d2: '1990-01-01' }).ok, true, 'd2 命中放行（本人可在任一栏）');
    const bad = e195AnchorCheck({ method: m, anchorDate: A, d1: '1992-05-05', d2: '1993-06-06' });
    assert.deepEqual([bad.ok, bad.code, bad.anchorDate], [false, E195_ANCHOR_MISMATCH_CODE, A], '两端均非本人拦截');
    assert.equal(e195AnchorCheck({ method: m, anchorDate: null, d1: '1992-05-05', d2: '1993-06-06' }).ok, true, '尚无锚定的老账号放行');
  }
  for (const m of ['single_report', 'resonance_bundle_3', 'compatibility_monthly_report', 'all_pass_yearly', null]) {
    assert.equal(e195AnchorCheck({ method: m, anchorDate: A, d1: '1992-05-05', d2: '1993-06-06' }).ok, true, `${m} 任意双人放行`);
  }
  // 锚定读取：natal_anchor 优先、回退 birth_date 列
  assert.equal(e195AnchorDateOf({ natal_anchor: { birthDate: '1990-01-01' } }, '1980-08-08'), A);
  assert.equal(e195AnchorDateOf({}, '1980-08-08'), '1980-08-08');
  assert.equal(e195AnchorDateOf({ natal_anchor: null }, null), null);
  // 服务端接线：权益闸之后、复读 / 配额之前；403 + 稳定错误码 + anchorDate
  const ent = SERVER.indexOf("const _cEnt = await resolveReportEntitlement(req, 'compatibility', reportType)");
  const chk = SERVER.indexOf('const _e195AnchorChk = e195AnchorCheck({ method: _cEnt.method, anchorDate: _e195AnchorDate, d1, d2 });');
  assert.ok(ent > 0 && chk > ent, '强校验须在权益闸之后');
  assert.ok(chk < SERVER.indexOf('const _g41Replay = await replayCompatReportRow('), '强校验须在复读命中之前（含本人的全档口径不留旁路）');
  assert.ok(chk < SERVER.indexOf("_e162Q = await e162QuotaGuard({"), '强校验须在配额闸之前');
  assert.ok(SERVER.includes("return res.status(403).json({ success: false, code: E195_ANCHOR_MISMATCH_CODE, anchorDate: _e195AnchorChk.anchorDate"), '拦截须 403 + NATAL_ANCHOR_MISMATCH + anchorDate');
  assert.ok(SERVER.includes("const _e195AnchorDate = _cEnt.userId ? e195AnchorDateOf(_cEnt.plans || {}, _cEnt.userBirthDate || null) : null;"), '游客（无 userId）不取锚定 ⇒ 放行');
});

/* ═══════════ ④ 零 DDL 首次自动锚定与不覆盖锁 ═══════════ */
test('E195-A-④ 零 DDL 写入：空账号首次测算 ⇒ paid_plans.natal_anchor + 镜像 birth_date；已有锚定（或旧 birth_date）绝不覆盖；db/ 零改动', async () => {
  const calls = [];
  const mk = (row) => ({ fetchImpl: async (url, opt = {}) => { calls.push({ url, opt }); return url.includes('select=') ? { ok: true, json: async () => (row ? [row] : []) } : { ok: true, status: 200 }; }, env: { SUPABASE_URL: 'https://sb.test', SUPABASE_SERVICE_KEY: 'k' } });
  // a) 空账号首次写入
  let row = { paid_plans: { kindred_pass_monthly: true }, birth_date: null };
  let w = await e195CreateNatalAnchorWriter(mk(row))('u1', { birthDate: '1990-01-01', birthTime: '14:30', birthCity: ' Bangkok ', source: 'compat', now: NOW });
  assert.equal(w.ok, true, JSON.stringify(w));
  const patch = JSON.parse(calls[calls.length - 1].opt.body);
  assert.deepEqual(patch.paid_plans.natal_anchor, { birthDate: '1990-01-01', birthTime: '14:30', birthCity: 'Bangkok', anchoredAt: NOW.toISOString(), source: 'compat' });
  assert.equal(patch.birth_date, '1990-01-01', '镜像写入既有 birth_date 列');
  assert.equal(patch.paid_plans.kindred_pass_monthly, true, '只并增量字段，不整份覆盖 paid_plans');
  // b) 已锚定 ⇒ 不覆盖、零 PATCH
  row = { paid_plans: { natal_anchor: { birthDate: '1990-01-01', source: 'compat' } }, birth_date: '1990-01-01' };
  const before = calls.length;
  w = await e195CreateNatalAnchorWriter(mk(row))('u1', { birthDate: '1999-12-31', source: 'wealth' });
  assert.deepEqual([w.ok, w.skipped, w.reason], [true, true, 'ALREADY_ANCHORED']);
  assert.equal(calls.slice(before).filter((c) => c.opt.method === 'PATCH').length, 0, '已有锚定不得发 PATCH');
  assert.equal(row.paid_plans.natal_anchor.birthDate, '1990-01-01');
  // c) 旧账号仅有 birth_date 列（无 natal_anchor）⇒ 同样视为已锚定，不覆盖
  const b2 = calls.length;
  w = await e195CreateNatalAnchorWriter(mk({ paid_plans: {}, birth_date: '1985-05-05' }))('u2', { birthDate: '1999-12-31', source: 'compat' });
  assert.equal(w.reason, 'ALREADY_ANCHORED');
  assert.equal(calls.slice(b2).filter((c) => c.opt.method === 'PATCH').length, 0);
  // d) 非法生日 ⇒ 拒写
  w = await e195CreateNatalAnchorWriter(mk({ paid_plans: {}, birth_date: null }))('u3', { birthDate: '1990-02-30' });
  assert.equal(w.reason, 'INVALID_BIRTH_DATE');
  // e) 无 Supabase 配置 ⇒ 跳过不抛
  w = await e195CreateNatalAnchorWriter({ fetchImpl: async () => ({}), env: {} })('u3', { birthDate: '1990-01-01' });
  assert.equal(w.skipped, true);
  // 服务端两处写入口在场：财富（非流式 + 流式）静默锚定、缘分页会员首提锚定
  assert.equal((SERVER.match(/e195CreateNatalAnchorWriter\(\{ fetchImpl: safeFetch, env: process\.env \}\)/g) || []).length >= 3, true);
  assert.ok(SERVER.includes("birthCity: req.body && req.body.place, source: 'wealth'"), '财富页写入口（place 为城市）');
  assert.ok(SERVER.includes("if (_cEnt.userId && e195AnchorRequired(_cEnt.method) && !_e195AnchorDate) {"), '缘分页仅月通 / VIP 且无锚定时写入');
  assert.equal(numLines(rg('db/')), 0, '严禁改动 db/（零 DDL）');
});

/* ═══════════ ⑤ 六语词典完整性锁 ═══════════ */
test('E195-A-⑤ 六语词典：6 键 × zh/en/fr/es/th/vi 全部非空、{date} 占位不遗漏、单语纯净（邮箱除外不混英文）', () => {
  for (const k of E195_ANCHOR_COPY_KEYS) {
    for (const l of E195_ANCHOR_LANGS) {
      const s = E195_ANCHOR_COPY[k] && E195_ANCHOR_COPY[k][l];
      assert.ok(typeof s === 'string' && s.trim().length > 0, `${k}/${l} 须非空`);
      assert.ok(!/[{}]/.test(s.replace(/\{date\}/g, '')), `${k}/${l} 不得残留未知占位符`);
      // 单语纯净：非拉丁文字语种（中文 / 泰文）除邮箱与军令原文保留的专有名词「VIP」外，不得出现任何拉丁字母词
      if (l === 'zh' || l === 'th') assert.ok(!/[A-Za-z]{2,}/.test(s.replace(/\{date\}/g, '').replace(/support@kindredsouls\.online/g, '').replace(/VIP/g, '')), `${k}/${l} 不得混入英文词汇`);
      if (l === 'zh') assert.ok(/[\u4e00-\u9fff]/.test(s), `${k}/zh 须为中文`);
      if (l === 'th') assert.ok(/[\u0e00-\u0e7f]/.test(s), `${k}/th 须为泰文`);
    }
  }
  for (const k of ['anchorConfirmBody', 'anchorMismatchError']) for (const l of E195_ANCHOR_LANGS) assert.ok(E195_ANCHOR_COPY[k][l].includes('{date}'), `${k}/${l} 须含 {date}`);
  for (const k of ['anchorLockedHint', 'anchorConfirmTitle', 'anchorConfirmBtn', 'anchorCancelBtn']) assert.ok(!E195_ANCHOR_COPY[k].zh.includes('{date}'));
  assert.equal(e195AnchorText('anchorMismatchError', 'fr', { date: '1990-01-01' }), E195_ANCHOR_COPY.anchorMismatchError.fr.replace('{date}', '1990-01-01'));
  assert.equal(e195AnchorText('anchorConfirmBody', 'th-TH', { date: '1990-01-01' }).includes('1990-01-01'), true, '地区码取主语言');
  assert.equal(e195AnchorText('anchorConfirmBody', 'xx', { date: '1' }), E195_ANCHOR_COPY.anchorConfirmBody.en.replace('{date}', '1'), '未知语种回退英文');
  // 前端接线：三态 + 403 兜底
  const APP = read('web/src/App.tsx');
  assert.ok(APP.includes("import { e195AnchorText } from './lib/e195AnchorCopy.mjs';"));
  // 🛡️ E198 后继化（2026-12-30）：前端去只读锁 / 警语行 / 首次确认弹窗 ⇒ 改为静默预填 + 提交时隐性比对温柔提醒（后端 403 强校验与静默写入零改动，仍由下方两处兜底守卫）
  assert.ok(!APP.includes('data-testid="e195-anchor-locked"') && !APP.includes('data-testid="e195-anchor-hint"') && !APP.includes('data-testid="e195-anchor-confirm"'), 'E198：只读锁 / 警语行 / 确认弹窗已全部拆除');
  assert.ok(APP.includes("if (anchorRequired && e195Locked && d1 !== anchor!.birthDate && d2 !== anchor!.birthDate) {"), 'E198：已锚定会员两栏均不含本人日期 ⇒ 前端隐性拦截');
  assert.ok(APP.includes("setDateError(e195AnchorText('anchorGentleReminder', lang)); shake(1); return;"), 'E198：拦截落在按钮上方报错槽（六语温柔提醒）并轻抖第一栏');
  assert.ok(APP.includes('anchor={e195Member ? e195Anchor : null} anchorRequired={e195Member}'), '仅月通 / VIP 启用；游客 / 单次 / 三场景包 anchor 为 null');
  assert.equal((APP.match(/data\.code === 'NATAL_ANCHOR_MISMATCH'/g) || []).length, 2, '洞察 + 月报 / 年报两处 403 兜底');
});

/* ═══════════ ⑥ 禁区零改动守卫（提交区间版） ═══════════ */
test('E195-A-⑥ 红线：companion/、web/src/lib/e169CompanionAnswer.mjs、db/ 在 BASE..END（提交前按暂存区）全部 0 字节改动；本审计零模型调用；入编两链、链段仍 134', () => {
  for (const p of ['companion/', 'web/src/lib/e169CompanionAnswer.mjs', 'db/']) assert.equal(numLines(rg(p)), 0, `${p} 须 0 字节改动`);
  assert.equal(names('companion/', 'web/src/lib/e169CompanionAnswer.mjs', 'db/').trim(), '', '禁区不得新增 / 删除 / 改名文件');
  // 财富月报与 E185 跨月隔离逻辑零改动：billing/entitlements.mjs 本役不动
  assert.equal(numLines(rg('billing/entitlements.mjs')), 0, 'billing/entitlements.mjs 本役零改动（月报锁放宽只发生在 server.js 会员分支）');
  assert.ok(!MODEL_TOKENS.some((t) => read(SELF).includes(t)), '专项审计严禁任何真实模型调用');
  for (const k of ['test:fast', 'test:astro']) {
    const s = PKG.scripts[k];
    const i194 = s.indexOf('test/audit-e194-header-spacing-and-wealth-pill.test.mjs');
    const i = s.indexOf(SELF);
    assert.ok(i > 0, `${k} 须入编 e195a`);
    assert.ok(i194 > 0 && i > i194, `${k} 中 e195a 须居 e194 之后`);
    assert.equal((s.match(new RegExp(SELF.replace(/[.]/g, '\\.'), 'g')) || []).length, 1, `${k} 中 e195a 须恰一次`);
  }
  assert.strictEqual(PKG.scripts['test:astro'].split('&&').map((x) => x.trim()).filter(Boolean).length, 134, '军规链段数漂移');
});
