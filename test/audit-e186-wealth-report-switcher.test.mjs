// ✦ E186（主公军令 2026-12-28）【财富报告页顶部固定「先天财库 / 财富月报 / 财富年报」三档切换条 × 平滑定位】闸门
//   ① 六语词条完备锁：6 份语言包均含 wealthReport.tabOnce / tabMonthly / tabYearly 且与军令词表逐字一致
//   ② 顶部固定切换条位序锁：切换条位于年鉴按钮组之后、三块正文容器之前；提供三档切换与 scrollIntoView 平滑定位
//   ③ 已生成秒切零重发锁：先天深报已有正文 ⇒ 仅切折叠态；月报/年报走不带 force 的内存命中路径（零重发）
//   ④ E182–E184 零退化保底锁：会员直通闸、$4.99 防重扣、E131-B 闩、parsed.report 透读分支完好
//   ⑤ 后端六处零改动守卫（基线区间版）：f2f9095..HEAD 后端全空；WealthReportPage.tsx ≤ 45 行；链段仍 134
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
const SELF = 'test/audit-e186-wealth-report-switcher.test.mjs';
const BASE = 'f2f9095'; // 军令基线（E185 提交）
const at = (s, needle, label) => { const i = s.indexOf(needle); assert.ok(i > 0, `${label} 须在场`); return i; };
// 提交区间 f2f9095..HEAD；提交前该区间为空（HEAD==基线）时改量暂存区（钩子跑在暂存态），提交后恒按区间核算
// 🔴 后继化（E188 入编 2026-12-28）：E188 军令钦点 companion/ 三文件微创 ⇒ 区间终点由 HEAD 钉到 E188 之前的提交 db2c99e（本役零改动结论恒以封箱区间核算）
const END = 'db2c99e';
const rg = (...paths) => git('diff', '--numstat', `${BASE}..${END}`, '--', ...paths);
const numLines = (raw) => String(raw || '').trim().split('\n').filter(Boolean)
  .reduce((a, l) => a + Number(l.split('\t')[0]) + Number(l.split('\t')[1]), 0);

const WORDS = {
  zh: ['先天财库', '财富月报', '财富年报'], en: ['Natal Wealth', 'Monthly Flow', 'Annual Blueprint'],
  fr: ['Trésor Natal', 'Flux Mensuel', 'Bilan Annuel'], es: ['Tesoro Natal', 'Flujo Mensual', 'Mapa Anual'],
  th: ['คลังทรัพย์พื้นดวง', 'การเงินรายเดือน', 'ดวงการเงินรายปี'], vi: ['Tài Khố Tiên Thiên', 'Tài Vận Tháng', 'Tài Vận Năm'],
};

test('E186-① 六语词条完备锁：6 份语言包均含三档切换词条且与军令词表逐字一致', () => {
  const KEYS = ['tabOnce', 'tabMonthly', 'tabYearly'];
  for (const [lang, words] of Object.entries(WORDS)) {
    const w = JSON.parse(read(`web/src/i18n/locales/${lang}.json`)).wealthReport;
    for (const [i, k] of KEYS.entries()) {
      assert.equal(typeof w[k], 'string', `${lang}.wealthReport.${k} 须为字符串`);
      assert.equal(w[k], words[i], `${lang}.wealthReport.${k} 须与军令词表逐字一致`);
    }
  }
  for (const k of KEYS) assert.ok(WRP.includes(`t('wealthReport.${k}')`), `切换条须走 i18n：t('wealthReport.${k}')`);
  const tabsSrc = WRP.slice(WRP.lastIndexOf('{_e186SwitcherOn && (', at(WRP, 'data-testid="e186-wealth-tabs"', '切换条容器')), WRP.indexOf('e186Switch(kind)'));
  for (const han of ['先天财库', '财富月报', '财富年报']) assert.ok(!tabsSrc.includes(`'${han}'`), `切换条严禁硬编码中文「${han}」（须走 i18n）`);
});

test('E186-② 顶部固定切换条位序锁：年鉴按钮组之后、月报/年报/先天深报三块正文之前；三档切换 + 平滑滚顶', () => {
  const tabs = at(WRP, 'data-testid="e186-wealth-tabs"', '切换条容器');
  const almanac = at(WRP, "t('wealthReport.almanac')", '财富年鉴按钮组');
  const monthly = at(WRP, "canvasOwnerRef.current === 'monthly' && (reportLoading === 'wealth_monthly' || monthlyCardsReady) && _entMonthly", '月报正文块');
  const yearly = at(WRP, "if (reportLoading !== 'wealth_yearly' && e162WealthFold !== 'yearly') return e162WealthBar('yearly');", '年报正文块');
  const once = at(WRP, '{/* 💎 先天财富DNA报告渲染 */}', '先天深报正文块');
  assert.ok(almanac < tabs && tabs < monthly && monthly < yearly && yearly < once, `位序须为 年鉴组 < 切换条 < 月报 < 年报 < 先天深报（实为 ${almanac}/${tabs}/${monthly}/${yearly}/${once}）`);
  const TABS = WRP.slice(WRP.lastIndexOf('{_e186SwitcherOn && (', tabs), monthly);
  assert.match(TABS, /ref=\{wealthReportAnchorRef\}/, '切换条须挂报告锚点 ref');
  assert.match(TABS, /role="tablist"/); assert.match(TABS, /role="tab" aria-selected=/);
  for (const k of ['once', 'monthly', 'yearly']) assert.ok(TABS.includes(`data-testid={\`e186-wealth-tab-${k}\`}`) || TABS.includes('`e186-wealth-tab-${kind}`'), `须提供 ${k} 档切换`);
  assert.match(TABS, /flexWrap: 'wrap'/, '容器须弹性折行'); assert.match(TABS, /overflowWrap: 'anywhere'/, '按钮文字须 overflow-wrap:anywhere');
  assert.match(TABS, /e186Switch\(kind\)/, '点击须走统一切换器');
  const sw = at(WRP, 'const e186Switch = ', '切换器');
  assert.match(WRP.slice(sw, sw + 900), /scrollIntoView\(\{ behavior: 'smooth', block: 'start' \}\)/, '须平滑滚动至锚点');
  assert.match(WRP.slice(sw, sw + 900), /setE162WealthFold\(kind\)/, '切换须改单值折叠态');
  assert.match(TABS, /\['yearly', t\('wealthReport\.tabYearly'\), _entYearly \|\|/, '年报档仅对已具年报权限或已生成者显示（月卡非 VIP 不误导为已解锁）');
  assert.match(TABS, /\['monthly', t\('wealthReport\.tabMonthly'\), _entMonthly \|\|/, '月报档对已具权限或已生成者显示');
  assert.match(TABS, /\['once', t\('wealthReport\.tabOnce'\), true\]/, '先天财库档始终可见');
  // 去重：切换条在场 ⇒ 长卷下方不再叠出孤立折叠条
  assert.match(WRP, /const e162WealthBar = \(kind: 'once' \| 'monthly' \| 'yearly'\) => _e186SwitcherOn \? null : \(/, '折叠条在切换条在场时须返回 null');
  assert.match(WRP, /const _e186SwitcherOn = isUnlocked && \(reportLoading !== '' \|\| \(\!\!wealthReportText && wealthReportText\.length > 100\) \|\| monthlyCardsReady \|\| yearlyCardsReady\);/, '切换条显示条件：已解锁且任一档已加载/加载中');
});

/* ───────── ③ 从真源码抽出 e186Switch 做干跑（不复制不转述）───────── */
const SW_A = at(WRP, 'const e186Switch = ', '切换器');
const SW_SRC = WRP.slice(SW_A, WRP.indexOf('\n  };', SW_A) + 5).replace("(kind: 'once' | 'monthly' | 'yearly') =>", '(kind) =>');
const mkSwitch = (st) => {
  const calls = [];
  const src = new Function('setE162WealthFold', 'wealthReportText', 'reportLoading', 'generateWealthReport', 'wealthReportAnchorRef', SW_SRC + '\nreturn e186Switch;')(
    (v) => { st.fold = v; }, st.text, st.loading, (...a) => { calls.push(a); }, { current: { scrollIntoView: (o) => { st.scrolled = o; } } });
  return { src, calls };
};

test('E186-③ 已生成秒切零重发锁：先天深报已有正文仅切折叠态；月报/年报走不带 force 的内存命中路径', () => {
  let st = { text: '深'.repeat(500), loading: '' }; let m = mkSwitch(st); let calls = 0;
  m.src('once'); m.src('monthly'); m.src('once'); // 来回切换：monthly 交给 generateWealthReport 走内存命中，once 不发请求
  calls = m.calls.length;
  assert.equal(m.calls.filter((a) => a[0] === 'once').length, 0, '先天深报已有正文 ⇒ 来回切换不得重复调用生成接口');
  assert.deepEqual(m.calls, [['monthly']], '月报切换只经 generateWealthReport 一次');
  st = { text: '深'.repeat(500), loading: '' }; m = mkSwitch(st);
  m.src('monthly'); m.src('monthly'); m.src('yearly');
  assert.deepEqual(m.calls, [['monthly'], ['monthly'], ['yearly']], '月报/年报每次切换均经 generateWealthReport');
  assert.ok(m.calls.every((a) => a.length === 1), '严禁带 force（force 会清 _reportMemCache ⇒ 退化为真实重发请求）');
  assert.equal(st.fold, 'yearly'); assert.deepEqual(st.scrolled, { behavior: 'smooth', block: 'start' }, '每次切换均平滑滚至锚点');
  st = { text: '', loading: '' }; m = mkSwitch(st); m.src('once');
  assert.deepEqual(m.calls, [['once']], '先天深报尚未加载 ⇒ 安全触发 generateWealthReport(\'once\')');
  st = { text: '', loading: 'wealth_monthly' }; m = mkSwitch(st); m.src('monthly');
  assert.deepEqual(m.calls, [], '该档正在生成中 ⇒ 不重复发起');
  // 内存命中路径先于任何网络请求，且仅 force 才清内存缓存
  const g = at(WRP, 'const generateWealthReport = async (type: ', '生成器');
  const body = WRP.slice(g, g + 6000);
  const memGet = at(body, 'const _memHit = _reportMemCache.get(_memKey);', '内存命中读取');
  const firstFetch = body.indexOf('fetch(');
  assert.ok(firstFetch === -1 || memGet < firstFetch, '内存命中判定须先于首个 fetch');
  assert.match(body, /if \(force\) \{[\s\S]{0,200}_reportMemCache\.delete\(_memKey\);/, '仅 force 才清内存缓存（切换器不得传 force）');
});

test('E186-④ E182–E184 零退化保底锁：会员直通闸、$4.99 防重扣、E131-B 闩、parsed.report 透读分支', () => {
  assert.ok(WRP.includes("if (plan === 'wealth_once' && e182MemberActive(paidPlans || {})) {"), 'E182 $4.99 防重扣守卫须在场');
  assert.ok(WRP.includes('const _e1625Persisted = !_upgradeGreen && (_e182MemberActive || wealthOnceChartListed(rawPlans, _e131Sig));'), 'E182 会员直通闸须在场');
  assert.ok(WRP.includes('export const e182MemberActive = '), 'e182MemberActive 须导出');
  assert.ok(WRP.includes("t('result.backTop')") && read('web/src/App.tsx').includes('onBackToInput'), 'E182 顶部六语「返回」须在场');
  const latch = at(WRP, 'if (onceAutoGenRef.current) return;', 'E131-B 一次性闩');
  const eff = WRP.slice(WRP.lastIndexOf('useEffect(() => {', latch), WRP.indexOf(');', WRP.indexOf('}, [', latch)) + 2);
  assert.match(eff, /\}, \[isUnlocked, authChecking, loading, reportLoading\]\);/, 'E131-B 依赖数组须完好');
  assert.ok(eff.includes("if (e161WealthFailed) return;"), "E183 失败态保护须在场");
  const rep = at(WRP, "} else if (typeof parsed.report === 'string' && parsed.report.trim().length > 0) {", 'E184 parsed.report 透读分支');
  assert.ok(rep < at(WRP, '} else if (parsed.text) {', 'parsed.text 分支'), 'parsed.report 分支须位序在 parsed.text 之前');
  assert.ok(WRP.includes('setE161WealthFailed(type);'), 'E184 空文保底失败态须在场');
  assert.ok(WRP.includes('const e156WealthCard = React.useMemo(() => buildWealthCardPayload('), 'E179 丰盛坐标卡须在场');
});

test('E186-⑤ 后端六处零改动守卫（基线区间版）：f2f9095..HEAD 后端全空；WealthReportPage.tsx ≤ 45 行；链段仍 134', () => {
  const AREAS = ['server.js', 'api/', 'billing/', 'lib/commercial/', 'companion/', 'db/'];
  assert.equal(rg(...AREAS).trim(), '', `后端六处在 ${BASE}..HEAD 须零字节改动`);
  const lines = numLines(rg('web/src/pages/WealthReportPage.tsx'));
  assert.ok(lines > 0 && lines <= 45, `WealthReportPage.tsx 总增删须 ≤ 45 行（实为 ${lines}）`);
  for (const l of Object.keys(WORDS)) {
    const raw = rg(`web/src/i18n/locales/${l}.json`).trim();
    assert.equal(raw.split('\t').slice(0, 2).join('\t'), '3\t0', `${l}.json 须恰 +3 行`);
  }
  for (const p of ['web/src/App.tsx', 'web/src/components/', 'web/src/App.css']) {
    assert.equal(rg(p).trim(), '', `${p} 零改动（E179 坐标卡 / 顶部返回不触碰）`);
  }
  const astro = PKG.scripts['test:astro'], fast = PKG.scripts['test:fast'];
  assert.equal(astro.split('&&').length, 134, 'test:astro 链段数仍 134');
  const re = new RegExp(SELF.replace(/[.]/g, '\\.'), 'g');
  assert.equal((fast.match(re) || []).length, 1, '须并入 test:fast 末段且仅一次');
  assert.equal((astro.match(re) || []).length, 1, '须并入 test:astro 末段且仅一次');
  assert.ok(astro.includes('test/audit-e185-monthly-cross-month-isolation.test.mjs ' + SELF), '须续接 E185 之后同一末段（不新开链段）');
  const MODEL_TOKENS = ['generative' + 'language', 'stream' + 'GenerateContent', 'GEMINI_' + 'API_KEY'];
  assert.ok(!MODEL_TOKENS.some((t) => read(SELF).includes(t)), '专项审计严禁任何真实模型调用');
});
