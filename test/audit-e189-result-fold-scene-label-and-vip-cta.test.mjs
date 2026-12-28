// ═══ E189 专项审计：缘分密码三场景「洞察已解锁」六语区分 × 折叠条防溢出排版锁 × VIP 升级按钮防孤字折行 × 禁区零改动 ═══
// 军令基线：main @ 58133f0（E188 提交）。纯本地断言：零网络、零模型调用、零 DDL。
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => readFileSync(path.join(ROOT, p), 'utf8');
const SELF = 'test/audit-e189-result-fold-scene-label-and-vip-cta.test.mjs';
const BASE = '58133f0'; // 军令基线（E188 提交）
const END = 'a8127b6'; // 🔴 后继化（E190 入编 2026-12-28）：E190 军令钦点 App.css 微创 ⇒ 区间终点由 HEAD 钉到 E189 提交 a8127b6（本役零改动结论恒以封箱区间核算）
const LANGS = ['zh', 'en', 'fr', 'es', 'th', 'vi'];
const SCENES = ['romance', 'business', 'friendship'];

const DICT = await import('../web/src/lib/resonanceI18n.mjs');
const git = (...args) => execFileSync('git', args, { cwd: ROOT, encoding: 'utf8' });
/** 核算区间恒为 BASE..END（58133f0..a8127b6，E189 封箱区间） */
const rg = (...paths) => { const r = git('diff', '--numstat', `${BASE}..${END}`, '--', ...paths); return r; };
const names = (...paths) => { const r = git('diff', '--name-only', `${BASE}..${END}`, '--', ...paths); return r.trim() ? r : git('diff', '--cached', '--name-only', BASE, '--', ...paths); };
const numLines = (raw) => String(raw || '').trim().split('\n').filter(Boolean).reduce((a, l) => a + Number(l.split('\t')[0]) + Number(l.split('\t')[1]), 0);

/* ── ① 三场景 × 六语字典完整性 ────────────────────────────────────────── */
test('E189-① 三场景「洞察 · 已解锁」字典完整性：三键六语齐备、逐场景互异、未知场景兜底情爱；splitInsightUnlocked 拆分正确', () => {
  const ZH = { romance: '情爱洞察 · 已解锁', business: '商道洞察 · 已解锁', friendship: '挚友洞察 · 已解锁' };
  for (const s of SCENES) {
    assert.equal(DICT.resT('zh', `report_insight_unlocked_${s}`), ZH[s]);
    for (const l of LANGS) {
      const v = DICT.resT(l, `report_insight_unlocked_${s}`);
      assert.ok(v && v.includes(' · ') && v !== `report_insight_unlocked_${s}`, `${s} 缺 ${l} 词条`);
      assert.equal(v, DICT.resT(`${l}-XX`, `report_insight_unlocked_${s}`), `${s}/${l} 语种地区码须回落`);
      const [title, unlocked] = DICT.splitInsightUnlocked(l, s);
      assert.equal(`${title} · ${unlocked}`, v, `${s}/${l} 拆分须可无损还原`);
      assert.ok(!/\bAI\b/.test(v), `${s}/${l} 不得再含「AI」（与外层板块标题去重）`);
      for (const s2 of SCENES) if (s2 !== s) assert.notEqual(v, DICT.resT(l, `report_insight_unlocked_${s2}`), `${l} 下 ${s} 与 ${s2} 文案不得相同`);
    }
  }
  assert.deepEqual(DICT.splitInsightUnlocked('zh', 'love'), ['情爱洞察', '已解锁'], '未知场景兜底情爱');
  assert.deepEqual(DICT.splitInsightUnlocked('zh', undefined), ['情爱洞察', '已解锁'], '缺省场景兜底情爱');
  assert.deepEqual(DICT.splitInsightUnlocked('fr', 'business'), ['Lecture Affaires', 'Débloquée']);
  assert.deepEqual(DICT.splitInsightUnlocked('es', 'friendship'), ['Lectura de Amistad', 'Desbloqueada']);
  // 塔罗/月/年报右侧胶囊词典零改动（E188 成果沿袭）
  assert.deepEqual(DICT.splitReopenLabel('zh'), ['已解锁', '展开阅读 ▼']);
});

/* ── ② 结果页折叠条按场景透传 + 外层标题零改动 ──────────────────────── */
test('E189-② 结果页单次深报折叠条按 scene 透传：左侧取 splitInsightUnlocked(lang, e156Scene)；「AI 深度洞察 · 已解锁」硬编码零残留；外层板块标题零改动', () => {
  const APP = read('web/src/App.tsx');
  assert.ok(APP.includes("import { resT, resAlmanacBtn, resReportTitle, splitConsentNote, splitReopenLabel, splitInsightUnlocked } from './lib/resonanceI18n.mjs';"), 'App 须引入 splitInsightUnlocked');
  assert.ok(APP.includes('const e189OnceParts = React.useMemo(() => splitInsightUnlocked(lang, e156Scene), [lang, e156Scene]);'), '折叠条左侧须按当前场景派生');
  const once = APP.split('\n').find((l) => l.includes('<E158Fold id="once"'));
  assert.ok(once, '单次深报折叠壳在位');
  assert.ok(once.includes('title={e189OnceParts[0]}') && once.includes('unlockedLabel={e189OnceParts[1]}') && once.includes('reopenLabel={e158ReopenParts[1]}'), '左侧文案按场景取词，右侧「展开阅读 ▼」胶囊逻辑不变');
  assert.equal(once.includes('TXT.aiTitle'), false, '单次深报折叠条不得再复用外层板块标题');
  assert.equal(APP.includes("aiTitle: { zh:'AI 深度洞察'"), true, '外层板块标题字典零改动');
  assert.equal(APP.split('{TXT.aiTitle[lang] || TXT.aiTitle.en}').length, 3, '外层「✨ AI 深度洞察」标题恰两处、零改动（单次深报折叠条不再占用）');
  // 全 web/src 运行时字符串零硬编码「<板块标题> · 已解锁」拼法（注释不计）
  const strip = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '').replace(/\{\/\*[\s\S]*?\*\/\}/g, '');
  assert.equal(/aiTitle\[lang\][^\n]{0,80}unlockedLabel/.test(strip(APP)), false, '不得回退为板块标题拼「已解锁」');
  const FOLD = read('web/src/components/E158Fold.tsx');
  assert.ok(FOLD.includes('<span className="ks-e158-bar-title">✦ {title} · <span className="ks-e158-bar-unlocked">{unlockedLabel}</span></span>'), '折叠壳左侧「✦ 标题 · 已解锁」结构零改动');
  assert.ok(FOLD.includes('<span className="ks-e158-bar-reopen">{reopenLabel}</span>'), '折叠壳右侧胶囊结构零改动');
  // 月/年报折叠条与塔罗折叠条零改动（仍走 resReportTitle / e158ReopenParts）
  assert.ok(APP.includes('✦ {resReportTitle(lang, e156Scene, k)} · <span className="ks-e158-bar-unlocked">{e158ReopenParts[0]}</span>'), '月/年报折叠条左侧零改动');
  assert.ok(APP.includes("accordion={{ collapsed: e158Panel !== 'tarot', onReopen: () => e158Reopen('tarot'), reopenLabel: e158ReopenParts[1] }}"), '塔罗折叠条零改动');
});

/* ── ③ 折叠条防溢出排版锁 ─────────────────────────────────────────────── */
test('E189-③ 折叠条防溢出排版锁：左侧 flex:1 + min-width:0 可受控换行；右侧胶囊 flex-shrink:0 + nowrap；泰语 anywhere 沿袭', () => {
  const CSS = read('web/src/App.css');
  const rule = (sel) => { const m = CSS.match(new RegExp(`${sel.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s*\\{([^}]*)\\}`)); assert.ok(m, `${sel} 规则缺失`); return m[1]; };
  const title = rule('.ks-e158-bar-title');
  for (const d of ['flex: 1 1 0%', 'min-width: 0', 'overflow-wrap: anywhere']) assert.ok(title.includes(d), `.ks-e158-bar-title 须含 ${d}`);
  const cap = rule('.ks-e158-bar-reopen');
  for (const d of ['flex: none', 'flex-shrink: 0', 'white-space: nowrap']) assert.ok(cap.includes(d), `.ks-e158-bar-reopen 须含 ${d}`);
  assert.ok(CSS.includes('.ks-e158-bar[lang="th"], .ks-e158-bar[lang="th"] * { line-height: 1.55; overflow-wrap: anywhere; }'), '泰语全局折行规则零改动');
  assert.equal(CSS.includes('text-wrap: nowrap'), false);
});

/* ── ④ VIP 升级按钮防孤字折行（纯样式 + 不换行空格） ─────────────────── */
test('E189-④ VIP 升级按钮防孤字折行：年报升级提示按钮 padding/行高/text-wrap: balance 在位；数字与单位不换行空格；支付跳转、SKU、鉴权与文案真源零改动', () => {
  const APP = read('web/src/App.tsx');
  const yb = APP.split('\n').find((l) => l.includes("border: '1px solid rgba(192,132,252,0.45)'"));
  assert.ok(yb, '年报按钮在位');
  for (const d of ["padding: '10px 12px'", "fontSize: '12.5px'", 'lineHeight: 1.5', "textWrap: 'balance'"]) assert.ok(yb.includes(d), `年报按钮样式须含 ${d}`);
  assert.ok(APP.includes("onClick={() => { if (e158AlmanacClick('yearly')) return; handlePurchase('kindred_vip_annual'); }}"), '支付跳转零改动');
  assert.ok(APP.includes("e162Pass ? e189GlueNumberUnit(e162T('annual_vip_only_hint', lang))"), '升级提示须经不换行空格处理');
  assert.ok(APP.includes("e162SkuTitle('kindred_vip_annual', lang) || 'VIP Annual All-Access · $119.99/yr'"), 'SKU 价签零改动');
  // 从真源码取出正则与替换式干跑（不复制转述）
  const m = APP.match(/function e189GlueNumberUnit\(text: unknown\): string \{\s*return String\(text == null \? '' : text\)\.replace\(\/(.+?)\/g, ('.*')\);\s*\}/);
  assert.ok(m, 'e189GlueNumberUnit 真源码形态');
  const glue = (s) => String(s).replace(new RegExp(m[1], 'g'), JSON.parse(m[2].replace(/'/g, '"')));
  assert.equal(glue('年度全息蓝图为 VIP 年度全通专属，升级立享 5 折'), '年度全息蓝图为 VIP 年度全通专属，升级立享 5\u00A0折');
  assert.equal(glue("Les Bilans Annuels sont exclusifs au VIP Annuel (-50 %)"), "Les Bilans Annuels sont exclusifs au VIP Annuel (-50\u00A0%)");
  assert.equal(glue('save 50%'), 'save 50%', '无空格者不注入');
  // 语义文案真源零字节改动（不换行空格只发生在渲染侧）
  assert.equal(rg('lib/i18n/e162I18n.mjs').trim(), '', `lib/i18n/e162I18n.mjs 在 ${BASE}..HEAD 须零字节改动`);
  assert.ok(read('lib/i18n/e162I18n.mjs').includes("zh: '年度全息蓝图为 VIP 年度全通专属，升级立享 5 折'"), '升级提示中文语义文案零改动');
});

/* ── ⑤ 禁区零改动守卫 + 链段接入 ────────────────────────────────────── */
test('E189-⑤ 禁区零改动守卫：后端目录 / FamiliarChatSheet.tsx / WealthReportPage.tsx / 财富与年鉴文案按 58133f0..a8127b6 零字节改动；业务改动仅限军令四文件；链段 134', () => {
  const FORBIDDEN = ['companion', 'server.js', 'api', 'billing', 'lib', 'db', 'web/src/components/FamiliarChatSheet.tsx', 'web/src/pages/WealthReportPage.tsx', 'web/src/components/TarotDailyCard.tsx'];
  assert.equal(rg(...FORBIDDEN).trim(), '', `禁区在 ${BASE}..HEAD 须零字节改动（区间终点钉 E189 提交 a8127b6）`);
  const ALLOWED = new Set(['web/src/App.tsx', 'web/src/App.css', 'web/src/components/E158Fold.tsx', 'web/src/lib/resonanceI18n.mjs']);
  const changed = names().split('\n').map((s) => s.trim()).filter(Boolean)
    .filter((p) => !p.startsWith('web/dist/') && !p.startsWith('test/') && p !== 'package.json');
  assert.deepEqual(changed.filter((p) => !ALLOWED.has(p)), [], `业务改动超出军令四文件：${changed.filter((p) => !ALLOWED.has(p)).join(',')}`);
  assert.ok(numLines(rg('web/src/App.tsx')) <= 16, `App.tsx 改动须 ≤16 行（实为 ${numLines(rg('web/src/App.tsx'))}）`);
  assert.ok(numLines(rg('web/src/App.css')) <= 4, `App.css 改动须 ≤4 行（实为 ${numLines(rg('web/src/App.css'))}）`);
  assert.ok(numLines(rg('web/src/components/E158Fold.tsx')) <= 4, 'E158Fold.tsx 仅允许注释级改动（≤4 行）');
  // 灵魂成长年鉴 / 财富页文案零改动（本役不触碰）
  const PKG = JSON.parse(read('package.json'));
  const fast = PKG.scripts['test:fast'], astro = PKG.scripts['test:astro'];
  const TAIL = 'test/audit-e188-reopen-copy-and-companion-hygiene.test.mjs ' + SELF;
  assert.equal(fast.split(TAIL).length, 2, 'test:fast 须接入且仅接入一次（续接 e188 同一末段）');
  assert.equal(astro.split(TAIL).length, 2, 'test:astro 须接入且仅接入一次（续接 e188 同一末段）');
  assert.equal(astro.split('&&').length, 134, 'test:astro 链段数须保持 134');
});
