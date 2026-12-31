// ✦ E187（主公军令 2026-12-28）【根治财富页切完月报/年报再回点「先天财库」报告框消失】闸门
//   E187-DIAG 实锤：generateWealthReport 真实生成起点对三档无差别 setWealthReport('') ⇒ 月报/年报首次真实生成把先天正文清空；
//   且 once 档 [DONE] 处内存缓存 / 单例锁终稿取自 _fullMap（对 once 恒空）⇒ 回切时命中「已完成单例锁」只回填空画布、
//   不回填 wealthReportText ⇒ :3919 渲染门不成立 ⇒ 三框全灭只剩切换条。
//   ① 主修守卫锁：生成起点清空先天正文受 type === 'once' 严格守卫；:3919 先天渲染门条件原样保留
//   ② 跨档不误清干跑锁：先天已就绪 ⇒ monthly / yearly 真实生成起点零清空 ⇒ e186Switch('once') 命中 _onceReady、零次调用生成接口
//   ③ 缓存与单例锁回填干跑锁：once 终稿写入缓存 / genDone.partial 非空；内存命中 & 已完成单例锁命中两分支回填正文、空串不覆盖
//   ④ E184 & E186 零退化保底锁：parsed.report 透读分支、三档切换条、E131-B 闩、E182 会员直通完好
//   ⑤ 后端六处零改动与行数上限守卫：a408695..HEAD 后端全空（提交前量暂存区）；WealthReportPage.tsx 总增删 ≤ 15 行；链段仍 134
//   100% 纯单测 / 静态审计：零真实模型 API、零全量 test:astro。
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');
const git = (...args) => execFileSync('git', args, { cwd: ROOT, encoding: 'utf8' });
const PKG = JSON.parse(read('package.json'));
const WRP = read('web/src/pages/WealthReportPage.tsx');
const SELF = 'test/audit-e187-wealth-once-preserve-and-cache-restore.test.mjs';
const BASE = 'a408695'; // 军令基线（E186 提交）
const at = (s, needle, label) => { const i = s.indexOf(needle); assert.ok(i > 0, `${label} 须在场`); return i; };
const lineOf = (s, needle, label) => { const i = at(s, needle, label); return s.slice(s.lastIndexOf('\n', i) + 1, s.indexOf('\n', i)); };
// 提交区间 a408695..HEAD；提交前该区间为空（HEAD==基线）时改量暂存区（钩子跑在暂存态），提交后恒按区间核算
// 🔴 后继化（E188 入编 2026-12-28）：E188 军令钦点 companion/ 三文件微创 ⇒ 区间终点由 HEAD 钉到 E188 之前的提交 db2c99e（本役零改动结论恒以封箱区间核算）
const END = 'db2c99e';
const rg = (...paths) => git('diff', '--numstat', `${BASE}..${END}`, '--', ...paths);
const numLines = (raw) => String(raw || '').trim().split('\n').filter(Boolean)
  .reduce((a, l) => a + Number(l.split('\t')[0]) + Number(l.split('\t')[1]), 0);
const ONCE_TEXT = '✦ 先天财库正文。'.repeat(80); // > 100 字的已就绪先天深报

/* ───────── ②③ 从真源码抽出片段做干跑（不复制不转述）───────── */
// 真实生成起点：自 setReportLoading(...) 起、至 setHlNotice('') 行止（含 E187 守卫行）
const PRO_A = at(WRP, "setReportLoading(type === 'monthly' ? 'wealth_monthly'", '生成起点 loading 置位');
const PRO_SRC = WRP.slice(PRO_A, WRP.indexOf('\n', WRP.indexOf("setHlNotice('');", PRO_A)) + 1);
const mkPro = (st) => new Function('type', 'setReportLoading', 'setE162WealthFold', 'setWealthReport', 'setE161WealthFailed', 'setStreamedOnce', 'setHlNotice', 'setSacredText', 'setYearlyCardsReady', PRO_SRC)(
  st.type, () => {}, () => {}, (t) => { st.cleared.push(t); }, () => {}, () => {}, () => {}, () => {}, () => {},
);
// 内存命中分支 & 已完成单例锁分支（真源码整块）
const GEN_A = at(WRP, 'const generateWealthReport = async (type: ', '生成器'); // 同名语句在 loadWealthData 亦有 ⇒ 限生成器函数内定位
const MEM_A = GEN_A + at(WRP.slice(GEN_A), 'const _memHit = _reportMemCache.get(_memKey);', '内存命中读取');
const MEM_SRC = WRP.slice(MEM_A, WRP.indexOf('\n    }', MEM_A) + '\n    }'.length); // 含分支闭合括号
const DONE_A = GEN_A + at(WRP.slice(GEN_A), 'if (gen.done) {', '已完成单例锁分支');
const DONE_SRC = WRP.slice(DONE_A, WRP.indexOf('\n      }', DONE_A) + '\n      }'.length); // 含分支闭合括号
const mkHit = (src, st) => new Function('type', '_memKey', '_reportMemCache', '_reportGen', 'gen', 'canvasOwnerRef', 'setSacredText', 'setWealthReport', 'setStreamedOnce', 'setMonthlyCardsReady', 'setYearlyCardsReady', 'setLoading', 'loadingRef', 'console', src)(
  st.type, 'k', st.mem, st.gen, st.genObj, { current: st.type }, (t) => { st.sacred.push(t); }, (t) => { st.text = t; }, () => {}, () => {}, () => {}, () => {}, { current: true }, { log() {} },
);
// E186 切换器（真源码整块）
const SW_A = at(WRP, 'const e186Switch = ', '切换器');
const SW_SRC = WRP.slice(SW_A, WRP.indexOf('\n  };', SW_A) + 5).replace("(kind: 'once' | 'monthly' | 'yearly') =>", '(kind) =>');
const mkSwitch = (text) => { const calls = []; const src = new Function('setE162WealthFold', 'wealthReportText', 'reportLoading', 'generateWealthReport', 'wealthReportAnchorRef', SW_SRC + '\nreturn e186Switch;')(
  () => {}, text, '', (...a) => { calls.push(a); }, { current: { scrollIntoView() {} } }); return { src, calls }; };

test('E187-① 主修守卫锁：生成起点清空先天正文受 type === \'once\' 严格守卫；:3919 先天渲染门条件原样保留', () => {
  const guard = lineOf(WRP, "if (type === 'once') setWealthReport('');", 'E187 清空守卫');
  assert.match(guard, /^    if \(type === 'once'\) setWealthReport\(''\);/, '清空语句须严格受 type === \'once\' 守卫');
  const gen = at(WRP, 'const generateWealthReport = async (type: ', '生成器');
  const body = WRP.slice(gen, WRP.indexOf('\n  };', gen)); // 生成器整函数（顶层缩进 0，以 "\n  };" 收尾）
  assert.equal((body.match(/\n\s+setWealthReport\(''\);/g) || []).length, 0, '生成器内严禁残留无守卫的 setWealthReport(\'\')');
  const pro = at(WRP, 'setE162WealthFold(type); // ✦ E162-刀二', '生成起点折叠置位');
  assert.ok(pro < at(WRP, "if (type === 'once') setWealthReport('');", 'E187 清空守卫'), '守卫须位于真实生成起点（折叠置位之后）');
  assert.ok(WRP.includes("if (reportLoading === 'wealth_once' || (wealthReportText && wealthReportText.length > 100)) {"), ':3919 先天渲染门条件须逐字原样');
  assert.ok(WRP.includes("if (reportLoading !== 'wealth_once' && e162WealthFold !== 'once') return e162WealthBar('once');"), ':3920 先天折叠态判定须逐字原样');
  assert.ok(WRP.includes("const displayText = wealthReportText || sacredText || '';"), '先天正文取值须逐字原样');
});

test('E187-② 跨档不误清干跑锁：先天已就绪 ⇒ monthly / yearly 真实生成起点零清空 ⇒ e186Switch(\'once\') 零次调用生成接口', () => {
  for (const type of ['monthly', 'yearly']) {
    const st = { type, cleared: [] };
    mkPro(st);
    assert.deepEqual(st.cleared, [], `${type} 真实生成起点不得清空先天正文（wealthReportRef.current / wealthReportText 须完整保留）`);
  }
  const stOnce = { type: 'once', cleared: [] };
  mkPro(stOnce);
  assert.deepEqual(stOnce.cleared, [''], 'once 档自身起点仍按原逻辑清空后重写');
  // 先天正文完整保留 ⇒ 回切命中 _onceReady，零请求秒切展开
  const m = mkSwitch(ONCE_TEXT);
  m.src('once');
  assert.deepEqual(m.calls, [], '先天正文在场 ⇒ e186Switch(\'once\') 不得调用 generateWealthReport（_onceReady === true）');
  const m0 = mkSwitch('');
  m0.src('once');
  assert.deepEqual(m0.calls, [['once']], '先天正文缺失 ⇒ 仍安全回落 generateWealthReport(\'once\')（走 E187 回填分支）');
});

test('E187-③ 缓存与单例锁回填干跑锁：once 终稿写入非空；内存命中 & 已完成单例锁命中回填正文、空串不覆盖', () => {
  // 写入侧：[DONE] 三处 once 取 wealthReportRef.current（monthly / yearly 原逻辑不变）
  const writes = [
    lineOf(WRP, "_reportMemCache.set(_memKey, type === 'once' ? (wealthReportRef.current || _fullMap.get(_memKey) || '')", '[DONE] 首次写缓存'),
    lineOf(WRP, "_reportMemCache.set(_memKey, type === 'once' ? (wealthReportRef.current || '') : _final);", '[DONE] 终稿写缓存'),
    lineOf(WRP, "genDone.partial = type === 'once' ? (wealthReportRef.current || '') : _final;", '单例锁终稿'),
  ];
  assert.equal(writes.length, 3);
  const runWrites = (type, refText, fullText, finalText) => {
    const mem = new Map(), full = new Map([['k', fullText]]), genDone = {};
    new Function('type', '_memKey', 'wealthReportRef', '_fullMap', '_reportMemCache', '_final', 'genDone', writes.join('\n'))(
      type, 'k', { current: refText }, full, mem, finalText, genDone);
    return { mem: mem.get('k'), partial: genDone.partial };
  };
  let r = runWrites('once', ONCE_TEXT, '', '');
  assert.equal(r.mem, ONCE_TEXT, 'once 档内存缓存须存先天正文（不得再落空串）');
  assert.equal(r.partial, ONCE_TEXT, 'once 档 genDone.partial 须存先天正文（不得再落空串）');
  r = runWrites('monthly', '不应被读到', '月报全文', '月报终稿');
  assert.equal(r.mem, '月报终稿', 'monthly 终稿写缓存原逻辑不变');
  assert.equal(r.partial, '月报终稿', 'monthly 单例锁终稿原逻辑不变');
  // 读取侧：内存命中分支
  let st = { type: 'once', mem: new Map([['k', ONCE_TEXT]]), gen: new Map(), genObj: {}, sacred: [], text: '' };
  mkHit(MEM_SRC, st);
  assert.equal(st.text, ONCE_TEXT, 'once 内存命中须回填 wealthReportText（⇒ :3919 渲染门成立）');
  st = { type: 'once', mem: new Map([['k', '']]), gen: new Map(), genObj: {}, sacred: [], text: '既有正文' };
  mkHit(MEM_SRC, st);
  assert.equal(st.text, '既有正文', '空串缓存不得覆盖既有正文');
  // 读取侧：已完成单例锁分支
  st = { type: 'once', mem: new Map(), gen: new Map(), genObj: { done: true, partial: ONCE_TEXT }, sacred: [], text: '' };
  mkHit(DONE_SRC, st);
  assert.equal(st.text, ONCE_TEXT, 'once 已完成单例锁命中须回填 wealthReportText（修复前此分支只回填空画布 ⇒ 报告框消失）');
  st = { type: 'once', mem: new Map(), gen: new Map(), genObj: { done: true, partial: '' }, sacred: [], text: '既有正文' };
  mkHit(DONE_SRC, st);
  assert.equal(st.text, '既有正文', '单例锁终稿为空时不得以空串覆盖既有正文');
  st = { type: 'monthly', mem: new Map(), gen: new Map(), genObj: { done: true, partial: '月报全文' }, sacred: [], text: '先天正文' };
  mkHit(DONE_SRC, st);
  assert.equal(st.text, '先天正文', 'monthly / yearly 命中分支不得改写先天正文通道');
  assert.deepEqual(st.sacred, ['月报全文'], 'monthly / yearly 命中分支仍回填画布');
});

test('E187-④ E184 & E186 零退化保底锁：parsed.report 透读分支、三档切换条、E131-B 闩、E182 会员直通完好', () => {
  const rep = at(WRP, "} else if (typeof parsed.report === 'string' && parsed.report.trim().length > 0) {", 'E184 parsed.report 透读分支');
  assert.ok(rep < at(WRP, '} else if (parsed.text) {', 'parsed.text 分支'), 'parsed.report 分支须位序在 parsed.text 之前');
  const repBlock = WRP.slice(rep, WRP.indexOf('} else if (parsed.text) {', rep));
  assert.ok(repBlock.includes('wealthReportRef.current = parsed.report;') && repBlock.includes('setWealthReportText(parsed.report);'), 'E184 once 透读收尾须完好');
  assert.ok(repBlock.includes('_fullMap.set(_memKey, parsed.report);'), 'E184 月报/年报透读落稿须完好');
  assert.ok(WRP.includes("if (type === 'once' ? !(wealthReportRef.current || '').trim() : !_final.trim()) setE161WealthFailed(type);"), 'E184 空文保底须在场');
  assert.ok(WRP.includes("t('result.backTop')") && read('web/src/App.tsx').includes('onBackToInput'), 'E182 顶部六语「返回」须在场');
  assert.ok(WRP.includes("if (plan === 'wealth_once' && e182MemberActive(paidPlans || {})) {"), 'E182 $4.99 防重扣守卫须在场');
  assert.ok(WRP.includes('const _e1625Persisted = !_upgradeGreen && (_e182MemberActive || wealthOnceChartListed(rawPlans, _e131Sig));'), 'E182 会员直通闸须在场');
  const latch = at(WRP, 'if (onceAutoGenRef.current) return;', 'E131-B 一次性闩');
  const eff = WRP.slice(WRP.lastIndexOf('useEffect(() => {', latch), WRP.indexOf(');', WRP.indexOf('}, [', latch)) + 2);
  assert.match(eff, /\}, \[isUnlocked, authChecking, loading, reportLoading\]\);/, 'E131-B 依赖数组须完好');
  assert.ok(WRP.includes('data-testid="e186-wealth-tabs" role="tablist"'), 'E186 切换条须在场');
  assert.ok(WRP.includes("onClick={() => e186Switch(kind)}"), 'E186 切换条点击须走统一切换器');
  assert.match(WRP.slice(SW_A, SW_A + 900), /scrollIntoView\(\{ behavior: 'smooth', block: 'start' \}\)/, 'E186 平滑滚顶须在场');
  assert.match(WRP.slice(SW_A, SW_A + 900), /const _onceReady = kind === 'once' && !!wealthReportText && wealthReportText\.length > 100;/, 'E186 _onceReady 判定须逐字原样');
  assert.match(WRP, /const _e186SwitcherOn = isUnlocked && \(reportLoading !== '' \|\| \(\!\!wealthReportText && wealthReportText\.length > 100\) \|\| monthlyCardsReady \|\| yearlyCardsReady\);/, 'E186 切换条显示条件须逐字原样');
  assert.match(WRP, /const e162WealthBar = \(kind: 'once' \| 'monthly' \| 'yearly'\) => _e186SwitcherOn \? null : \(/, 'E186 折叠条去重须在场');
  assert.ok(WRP.includes('const e156WealthCard = React.useMemo(() => buildWealthCardPayload('), 'E179 丰盛坐标卡须在场');
});

test('E187-⑤ 后端六处零改动与行数上限守卫：a408695..HEAD 后端全空；WealthReportPage.tsx ≤ 15 行；链段仍 134', () => {
  const AREAS = ['server.js', 'api/', 'billing/', 'lib/commercial/', 'companion/', 'db/'];
  assert.equal(rg(...AREAS).trim(), '', `后端六处在 ${BASE}..HEAD 须零字节改动`);
  const lines = numLines(rg('web/src/pages/WealthReportPage.tsx'));
  assert.ok(lines > 0 && lines <= 15, `WealthReportPage.tsx 总增删须 ≤ 15 行（实为 ${lines}）`);
  for (const p of ['web/src/i18n/locales/', 'web/src/App.tsx', 'web/src/components/', 'web/src/App.css']) {
    assert.equal(rg(p).trim(), '', `${p} 零改动（E186 六语词条 / E179 坐标卡 / 顶部返回不触碰）`);
  }
  const astro = PKG.scripts['test:astro'], fast = PKG.scripts['test:fast'];
  assert.equal(astro.split('&&').length, 134, 'test:astro 链段数仍 134');
  const re = new RegExp(SELF.replace(/[.]/g, '\\.'), 'g');
  assert.equal((fast.match(re) || []).length, 1, '须并入 test:fast 末段且仅一次');
  assert.equal((astro.match(re) || []).length, 1, '须并入 test:astro 末段且仅一次');
  // 🔴 后继化（E189 入编 2026-12-28）：E189 专项审计续接 E188 之后、仍居同一末段 ⇒ 再放行「… + E189」尾形
  // 🔴 后继化（E188 入编 2026-12-28）：E188 专项审计续接本审计之后、仍居同一末段 ⇒ 放行「SELF&&」或「SELF + E188」两种尾形
  // 🔴 后继化（E189 入编 2026-12-28）：E189 专项审计续接 E188 之后、仍居同一末段 ⇒ 仅顺延链位白名单（业务断言不动）
  // 🔴 后继化（E190 入编 2026-12-28）：E190 专项审计续接 E189 之后、仍居同一末段 ⇒ 仅顺延链位白名单（业务断言不动）
  // 🔴 后继化（E191 入编 2026-12-29）：E191 专项审计续接 E190 之后、仍居同一末段 ⇒ 仅顺延链位白名单（业务断言不动）
  assert.ok(astro.includes('test/audit-e186-wealth-report-switcher.test.mjs ' + SELF + '&&') || astro.includes('test/audit-e186-wealth-report-switcher.test.mjs ' + SELF + ' test/audit-e188-reopen-copy-and-companion-hygiene.test.mjs test/audit-e189-result-fold-scene-label-and-vip-cta.test.mjs test/audit-e190-tarot-shift-and-mobile-fullbleed.test.mjs test/audit-e191-pill-mirror-and-core-blocks-bleed.test.mjs test/audit-e192-companion-header-avatars.test.mjs test/audit-e193-companion-header-avatar-size.test.mjs test/audit-e194-header-spacing-and-wealth-pill.test.mjs test/audit-e195a-quota-and-natal-anchor.test.mjs test/audit-e195b-companion-truth-card.test.mjs test/audit-e196-chat-truncation-and-tier-authority.test.mjs test/audit-e197-anchor-auth-and-mobile-submit.test.mjs test/audit-e198-implicit-anchor-clean-input.test.mjs test/audit-e199-wealth-implicit-anchor.test.mjs&&'), '须续接 E186 之后同一末段（不新开链段）');
  // 🔴 后继化（E189 入编 2026-12-28）：E189 专项审计续接 E188 之后、仍居同一末段 ⇒ 仅顺延链位白名单（业务断言不动）
  // 🔴 后继化（E190 入编 2026-12-28）：E190 专项审计续接 E189 之后、仍居同一末段 ⇒ 仅顺延链位白名单（业务断言不动）
  assert.ok(['', ' test/audit-e188-reopen-copy-and-companion-hygiene.test.mjs test/audit-e189-result-fold-scene-label-and-vip-cta.test.mjs test/audit-e190-tarot-shift-and-mobile-fullbleed.test.mjs test/audit-e191-pill-mirror-and-core-blocks-bleed.test.mjs test/audit-e192-companion-header-avatars.test.mjs test/audit-e193-companion-header-avatar-size.test.mjs test/audit-e194-header-spacing-and-wealth-pill.test.mjs test/audit-e195a-quota-and-natal-anchor.test.mjs', // 🛡️ E195-A 后继化：test:fast 末段续接 e195a
 ' test/audit-e188-reopen-copy-and-companion-hygiene.test.mjs test/audit-e189-result-fold-scene-label-and-vip-cta.test.mjs', ' test/audit-e188-reopen-copy-and-companion-hygiene.test.mjs test/audit-e189-result-fold-scene-label-and-vip-cta.test.mjs test/audit-e190-tarot-shift-and-mobile-fullbleed.test.mjs', ' test/audit-e188-reopen-copy-and-companion-hygiene.test.mjs test/audit-e189-result-fold-scene-label-and-vip-cta.test.mjs test/audit-e190-tarot-shift-and-mobile-fullbleed.test.mjs test/audit-e191-pill-mirror-and-core-blocks-bleed.test.mjs', ' test/audit-e188-reopen-copy-and-companion-hygiene.test.mjs test/audit-e189-result-fold-scene-label-and-vip-cta.test.mjs test/audit-e190-tarot-shift-and-mobile-fullbleed.test.mjs test/audit-e191-pill-mirror-and-core-blocks-bleed.test.mjs test/audit-e192-companion-header-avatars.test.mjs', ' test/audit-e188-reopen-copy-and-companion-hygiene.test.mjs test/audit-e189-result-fold-scene-label-and-vip-cta.test.mjs test/audit-e190-tarot-shift-and-mobile-fullbleed.test.mjs test/audit-e191-pill-mirror-and-core-blocks-bleed.test.mjs test/audit-e192-companion-header-avatars.test.mjs test/audit-e193-companion-header-avatar-size.test.mjs test/audit-e194-header-spacing-and-wealth-pill.test.mjs',
 ' test/audit-e188-reopen-copy-and-companion-hygiene.test.mjs test/audit-e189-result-fold-scene-label-and-vip-cta.test.mjs test/audit-e190-tarot-shift-and-mobile-fullbleed.test.mjs test/audit-e191-pill-mirror-and-core-blocks-bleed.test.mjs test/audit-e192-companion-header-avatars.test.mjs test/audit-e193-companion-header-avatar-size.test.mjs test/audit-e194-header-spacing-and-wealth-pill.test.mjs test/audit-e195a-quota-and-natal-anchor.test.mjs test/audit-e195b-companion-truth-card.test.mjs test/audit-e196-chat-truncation-and-tier-authority.test.mjs test/audit-e197-anchor-auth-and-mobile-submit.test.mjs test/audit-e198-implicit-anchor-clean-input.test.mjs test/audit-e199-wealth-implicit-anchor.test.mjs', // 🛡️ E195-B 后继化（E199 入编 2026-12-31 顺延）：test:fast 末段续接 e195b
 ' test/audit-e188-reopen-copy-and-companion-hygiene.test.mjs test/audit-e189-result-fold-scene-label-and-vip-cta.test.mjs test/audit-e190-tarot-shift-and-mobile-fullbleed.test.mjs test/audit-e191-pill-mirror-and-core-blocks-bleed.test.mjs test/audit-e192-companion-header-avatars.test.mjs test/audit-e193-companion-header-avatar-size.test.mjs test/audit-e194-header-spacing-and-wealth-pill.test.mjs'].some((tail) => fast.trimEnd().endsWith('test/audit-e186-wealth-report-switcher.test.mjs ' + SELF + tail)), 'test:fast 末段须以本审计（或其后继 E188 / E189 / E190 / E191）收尾');
  const MODEL_TOKENS = ['generative' + 'language', 'stream' + 'GenerateContent', 'GEMINI_' + 'API_KEY'];
  assert.ok(!MODEL_TOKENS.some((t) => read(SELF).includes(t)), '专项审计严禁任何真实模型调用');
});
