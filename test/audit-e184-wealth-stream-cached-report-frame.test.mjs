// ✦ E184（主公军令 2026-12-27）【财富流式接口 periodLock 透读帧 parsed.report 被静默丢弃 ⇒ 月报骨架屏闪退】闸门
//   ① 源码承接锁：SSE 解析段显式读取 parsed.report，位序在 parsed.text 之前，且 once / monthly / yearly 三档通用
//   ② 透读帧闭环干跑锁：真源码抽出 SSE 分支链＋[DONE] 收尾块 ⇒ {cached:true, report} → [DONE] 正文完整保留、卡片就绪
//   ③ 空文防静默锁：仅收 [DONE] 无正文 ⇒ 显式失败态（提示＋重试键），不再静默
//   ④ E183 零退化保底锁：E131-B 依赖数组与防重扣守卫完好
//   ⑤ 后端六处零改动守卫：WealthReportPage.tsx ≤15 行；链段仍 134；并入 test:fast 与 test:astro 末段
//   100% 纯单测 / 静态审计：零真实模型 API、零全量 test:astro。
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');
const PKG = JSON.parse(read('package.json'));
const WRP = read('web/src/pages/WealthReportPage.tsx');
const SELF = 'test/audit-e184-wealth-stream-cached-report-frame.test.mjs';
const E184_BASE = 'fb78491'; // 军令基线（E183 提交）：提交前后同一把尺
const E184_HEAD = '} else if (typeof parsed.report === \'string\' && parsed.report.trim().length > 0) {';

/* ───────── 从真源码抽出 SSE 分支链（error → report → meta → text → sanitized）与 [DONE] 收尾块 ───────── */
const CH_A = WRP.indexOf("                if (parsed.error) {");
const CH_B = WRP.indexOf('              } catch (e) {', CH_A);
const CHAIN = WRP.slice(CH_A, CH_B);
const D_A = WRP.indexOf("              if (dataStr === '[DONE]') {");
const D_B = WRP.indexOf('                break;', D_A);
const DONE = (WRP.slice(D_A, D_B) + '\n}').replace(/\((\w+): [A-Za-z<>' |[\]]+\)/g, '($1)'); // 剥离参数类型标注（如 (s: string)）供干跑；补回位于 break 之后的闭合花括号
assert.ok(CH_A > 0 && CH_B > CH_A && D_A > 0 && D_B > D_A, 'SSE 分支链与 [DONE] 收尾块须在场');
const E184_A = CHAIN.indexOf(E184_HEAD);
const E184_B = CHAIN.indexOf('} else if (parsed.text) {', E184_A);
const E184_BRANCH = CHAIN.slice(E184_A, E184_B);

const mkRun = (chainSrc) => (type) => {
  const st = { sacredText: '', monthlyCardsReady: false, yearlyCardsReady: false, reportLoading: 'wealth_' + type,
    failed: '', hlNotice: '', wealthText: '', fold: '' };
  const _fullMap = new Map(), _sanMap = new Map(), _reportMemCache = new Map(), _reportGen = new Map();
  const _memKey = 'k_' + type;
  _fullMap.set(_memKey, ''); _sanMap.set(_memKey, '');
  const gen = { partial: '', done: false, subs: new Set() }; _reportGen.set(_memKey, gen);
  const ref = { current: '' };
  const chain = new Function('parsed', 'type', '_memKey', '_fullMap', '_sanMap', '_reportGen', 'gen', 'isPeriodLockCode', 'setLockInfo',
    'sandboxMode', '_ERR_CODE_I18N', 't', 'setError', 'setHlNotice', 'setE162FyRollover', '_chunkIdx', '_scheduleFlush', 'wealthReportRef',
    'setWealthReportText', '_cancelFlush', 'canvasOwnerRef', 'setSacredText', 'setMonthlyCardsReady', '_flushStream',
    'L0:{' + chainSrc.replace(/\bbreak;/g, 'break L0;') + '}'); // 真源码 error 分支的 break 跳出 reader ⇒ 干跑用标签块等价承接
  const done = new Function('dataStr', 'type', '_memKey', '_fullMap', '_sanMap', '_reportGen', '_reportMemCache', 'lang', 'canvasOwnerRef', '_cancelFlush', 'console',
    'setSacredText', '_ksSaveLastReport', 'markRecentReport', 'setReportLoading', 'setE161WealthFailed', 'setStreamedOnce',
    'setYearlyCardsReady', 'setMonthlyCardsReady', 'wealthReportRef', '_stableBirth', '_stableLang', '_bp',
    (() => { let _streamDone = false; return DONE; })());
  const flush = () => { const c = _fullMap.get(_memKey) || ''; gen.partial = c; gen.subs.forEach(fn => fn(c)); st.sacredText = c; };
  const names = [type, _memKey, _fullMap, _sanMap, _reportGen, gen, () => false, () => {}, false, {}, (k) => k, () => {},
    (v) => { st.hlNotice = v; }, (v) => { st.fold = v; }, { i: 0 }, flush, ref,
    (v) => { st.wealthText = v; }, () => {}, { current: type }, (v) => { st.sacredText = v; }, (v) => { st.monthlyCardsReady = v; }, flush];
  return { st, gen,
    frame: (obj) => chain(JSON.parse(JSON.stringify(obj)), ...names), // 与真源码同：先 JSON.parse 再进分支链
    done: () => done('[DONE]', type, _memKey, _fullMap, _sanMap, _reportGen, _reportMemCache, 'zh', { current: type }, () => {}, { log() {}, warn() {} },
      (v) => { st.sacredText = v; }, () => {}, () => {}, (v) => { st.reportLoading = v; }, (v) => { st.failed = v; },
      (v) => { st.streamedOnce = v; }, (v) => { st.yearlyCardsReady = v; }, (v) => { st.monthlyCardsReady = v; }, ref, '1990-01-01', 'zh', {}),
  };
};
const run = mkRun(CHAIN);
const REPORT = '【开篇】本月财格总览。'.repeat(40); // ≥200 字模拟月报正文
const CACHED = { result: { data: {} }, cached: true, report: REPORT, highLatitudeNotice: { notice: '高纬度告知' } };

/* ═══════ ① 源码承接锁 ═══════ */
test('E184-① 源码承接锁：显式读取 parsed.report，位序在 parsed.text 之前，三档通用不写死 monthly', () => {
  assert.ok(E184_A > 0 && E184_B > E184_A, 'parsed.report 分支须在场');
  assert.ok(CHAIN.indexOf('} else if (parsed.text) {') > E184_A, 'parsed.report 分支须先于 parsed.text');
  assert.ok(CHAIN.indexOf('if (parsed.error) {') < E184_A, 'error 帧优先级不得被 report 分支抢先');
  assert.match(E184_BRANCH, /typeof parsed\.report === 'string' && parsed\.report\.trim\(\)\.length > 0/, '须校验非空字符串正文');
  assert.ok(!/type === 'monthly' &&[^;]*parsed\.report|type === 'yearly' &&[^;]*parsed\.report/.test(E184_BRANCH), '不得写死仅限月报/年报');
  assert.ok(E184_BRANCH.includes("if (type === 'yearly' || type === 'monthly') {") && E184_BRANCH.includes('setWealthReportText(parsed.report);'),
    '月报/年报落 _fullMap 画布，once 落 wealthReport 通道 ⇒ 三档全覆盖');
  assert.ok(E184_BRANCH.includes('setHlNotice(String(parsed.highLatitudeNotice.notice))'), '同帧 highLatitudeNotice 兼容不吞');
  assert.ok(E184_BRANCH.includes('_fullMap.set(_memKey, parsed.report);') && !E184_BRANCH.includes("+ parsed.report"), '全量终稿整体落稿、不与流式增量重复拼接');
});

/* ═══════ ② 透读帧闭环干跑 ═══════ */
test('E184-② 透读帧闭环干跑：{cached:true, report} → [DONE] ⇒ 正文完整保留、卡片就绪、骨架屏关闭（三档）', () => {
  for (const type of ['monthly', 'yearly', 'once']) {
    const h = run(type);
    h.frame(CACHED);   // server.js:18346 周期锁透读帧
    h.done();          // 紧随 data: [DONE]
    if (type === 'once') {
      assert.equal(h.st.wealthText, REPORT, 'once 通道正文完整写入');
    } else {
      assert.equal(h.st.sacredText, REPORT, `${type} 正文完整保留（不丢失）`);
      assert.equal(h.gen.partial, REPORT, '单例锁 partial 同步终稿（remount 复用）');
    }
    assert.equal(h.st.hlNotice, '高纬度告知', '同帧高纬告知不被吞');
    assert.equal(h.st.reportLoading, '', '骨架屏关闭');
    assert.equal(h.st.failed, '', '成稿不置失败态');
    assert.equal(h.st.streamedOnce, true);
    if (type === 'monthly') assert.equal(h.st.monthlyCardsReady, true, '月报卡片就绪态触发');
    if (type === 'yearly') assert.equal(h.st.yearlyCardsReady, true, '年报卡片就绪态触发');
  }
  // 反例守卫：剔除 E184 分支（＝修复前）⇒ 同一帧序正文全丢、卡片不挂载（锁定本闸门确能抓住回归）
  const pre = mkRun(CHAIN.slice(0, E184_A) + CHAIN.slice(E184_B))('monthly');
  pre.frame(CACHED); pre.done();
  assert.equal(pre.st.sacredText, '', '修复前：透读帧正文被丢弃');
  assert.equal(pre.st.monthlyCardsReady, false, '修复前：卡片不挂载 ⇒ 骨架屏撤除后静默回退');
});

/* ═══════ ③ 空文防静默 ═══════ */
test('E184-③ 空文防静默锁：仅收 [DONE] 无正文 ⇒ 显式失败态（提示＋重试键），非静默', () => {
  for (const type of ['monthly', 'yearly', 'once']) {
    const h = run(type);
    h.done();
    assert.equal(h.st.failed, type, `${type} 空文 [DONE] 须置失败态`);
    assert.equal(h.st.reportLoading, '', '骨架屏关闭');
  }
  assert.ok(WRP.includes("if (type === 'once' ? !(wealthReportRef.current || '').trim() : !_final.trim()) setE161WealthFailed(type);"), '失败态置位语句须在场');
  // 失败态 ⇒ 重试键可见条件（:3910 消费端）：无 insight、非加载态、卡片未就绪
  const retry = WRP.indexOf("data-testid=\"e161-wealth-retry\"");
  const gate = WRP.slice(WRP.lastIndexOf('{isUnlocked && !!e161WealthFailed', retry), retry);
  for (const c of ["!reportData?.insight", "reportLoading !== 'wealth_monthly'", '!monthlyCardsReady']) assert.ok(gate.includes(c), `重试键闸须含 ${c}`);
  const retryAt = WRP.indexOf('onClick={() => generateWealthReport(', retry);
  assert.ok(retryAt > retry && /generateWealthReport\(e161WealthFailed === 'monthly' \? 'monthly' : e161WealthFailed === 'yearly' \? 'yearly' : 'once', true\)/.test(WRP.slice(retryAt, retryAt + 200)), '重试按失败档位强制刷新');
  assert.match(WRP, /useState<'' \| 'monthly' \| 'yearly' \| 'once'>\(''\)/, 'e161WealthFailed 类型声明须容纳三档（tsc -b 零类型报错前提）');
});

/* ═══════ ④ E183 零退化保底 ═══════ */
test('E184-④ E183 零退化保底：E131-B 依赖数组与防重扣守卫完好无损', () => {
  const LATCH = WRP.indexOf('if (onceAutoGenRef.current) return;');
  assert.ok(LATCH > 0, 'E131-B 一次性闩须在场');
  const eff = WRP.slice(WRP.lastIndexOf('useEffect(() => {', LATCH), WRP.indexOf(');', WRP.indexOf('}, [', LATCH)) + 2);
  assert.equal(eff.match(/\}, \[([^\]]*)\]\);/)[1], 'isUnlocked, authChecking, loading, reportLoading', 'E131-B 依赖数组须与 E183 逐字一致');
  assert.ok(/if \(e161WealthFailed\) return;[\s\S]*onceAutoGenRef\.current = true;/.test(eff), '失败态保护须在场');
  const buy = WRP.indexOf('const handlePurchase = async');
  const ck = WRP.indexOf("fetch('/api/create-checkout')", buy);
  const guard = WRP.slice(buy, ck);
  assert.ok(guard.includes("plan === 'wealth_once' && e182MemberActive(") && guard.includes('applyWealthGrant();'), 'E182 防重扣守卫须在 create-checkout 之前');
  assert.ok(WRP.includes("e161WealthFailed === 'monthly' ? 'monthly' : e161WealthFailed === 'yearly' ? 'yearly' : 'once', true)"), '重试键原样');
});

/* ═══════ ⑤ 后端六处零改动＋行数＋链段 ═══════ */
test('E184-⑤ 后端六处零改动守卫：WealthReportPage.tsx ≤15 行；链段仍 134；并入 test:fast / test:astro 末段', () => {
  const AREAS = ['server.js', 'api/', 'billing/', 'lib/commercial/', 'companion/', 'db/'];
  // ✦ E185：改按本役提交区间核算（基线哈希对比，对齐 E183-⑤ 行数口径）——工作树量法会把后续任何后端提交误判为红（pre-commit 钩子拦截）
  const raw = execFileSync('git', ['diff', 'fb78491', '4e2e042', '--numstat', '--', ...AREAS], { cwd: ROOT, encoding: 'utf8' });
  assert.deepEqual(String(raw || '').trim().split('\n').filter(Boolean), [], '后端六处零字节改动（本役提交区间 fb78491..4e2e042）');
  const wr = execFileSync('git', ['diff', E184_BASE, '4e2e042', '--numstat', '--', 'web/src/pages/WealthReportPage.tsx'], { cwd: ROOT, encoding: 'utf8' });
  const lines = String(wr || '').trim().split('\n').filter(Boolean).reduce((a, l) => a + Number(l.split('\t')[0]) + Number(l.split('\t')[1]), 0);
  assert.ok(lines > 0 && lines <= 15, `WealthReportPage.tsx 极窄外科须 ≤15 行（实为 ${lines}）`);
  for (const p of ['web/src/App.tsx', 'web/src/components/', 'web/src/lib/', 'web/src/i18n/']) {
    const raw = execFileSync('git', ['diff', E184_BASE, '4e2e042', '--numstat', '--', p], { cwd: ROOT, encoding: 'utf8' });
    assert.equal(String(raw || '').trim(), '', `${p} 零改动（E182 会员闸 / 顶部返回 / E179 坐标卡不触碰）`);
  }
  const astro = PKG.scripts['test:astro'], fast = PKG.scripts['test:fast'];
  assert.equal(astro.split('&&').length, 134, 'test:astro 链段数仍 134');
  const re = new RegExp(SELF.replace(/[.]/g, '\\.'), 'g');
  assert.equal((fast.match(re) || []).length, 1, '须并入 test:fast 末段且仅一次');
  assert.equal((astro.match(re) || []).length, 1, '须并入 test:astro 末段且仅一次');
  // 🔴 后继化（E189 入编 2026-12-28）：E189 专项审计续接 E188 之后、仍居同一末段 ⇒ 仅顺延链位白名单（业务断言不动）
  // 🔴 后继化（E190 入编 2026-12-28）：E190 专项审计续接 E189 之后、仍居同一末段 ⇒ 仅顺延链位白名单（业务断言不动）
  // 🔴 后继化（E191 入编 2026-12-29）：E191 专项审计续接 E190 之后、仍居同一末段 ⇒ 仅顺延链位白名单（业务断言不动）
  assert.ok(astro.includes('test/audit-e183-wealth-once-autogen-unblock.test.mjs ' + SELF + ' test/audit-e185-monthly-cross-month-isolation.test.mjs test/audit-e186-wealth-report-switcher.test.mjs test/audit-e187-wealth-once-preserve-and-cache-restore.test.mjs test/audit-e188-reopen-copy-and-companion-hygiene.test.mjs test/audit-e189-result-fold-scene-label-and-vip-cta.test.mjs test/audit-e190-tarot-shift-and-mobile-fullbleed.test.mjs test/audit-e191-pill-mirror-and-core-blocks-bleed.test.mjs test/audit-e192-companion-header-avatars.test.mjs test/audit-e193-companion-header-avatar-size.test.mjs test/audit-e194-header-spacing-and-wealth-pill.test.mjs test/audit-e195a-quota-and-natal-anchor.test.mjs test/audit-e195b-companion-truth-card.test.mjs test/audit-e196-chat-truncation-and-tier-authority.test.mjs test/audit-e197-anchor-auth-and-mobile-submit.test.mjs test/audit-e198-implicit-anchor-clean-input.test.mjs test/audit-e199-wealth-implicit-anchor.test.mjs&&'), '须续接 E183 之后同一末段（不新开链段）');
  const MODEL_TOKENS = ['generative' + 'language', 'stream' + 'GenerateContent', 'GEMINI_' + 'API_KEY'];
  assert.ok(!MODEL_TOKENS.some((t) => read(SELF).includes(t)), '专项审计严禁任何真实模型调用');
});
