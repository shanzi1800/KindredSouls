// 🔮 E172.7（主公军令 2026-12-24）：移动端财富页宽幅对齐与全覆盖 × 四卡 Logo 尺寸标准化 × 易经卦象 1:1 动态绘卦
// 专项守卫：静态锁定 + 行为锁定（易经历法核对 / 多语种卦名解析 / 真实渲染 SVG 爻线结构）。
// 说明：本审计只读源码与纯前端数据层，零网络、零模型调用；全量 test:astro 的 38 条历史存量红不在本役范围。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createRequire } from 'node:module';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (rel) => readFileSync(path.join(ROOT, rel), 'utf8');
const count = (src, needle) => src.split(needle).length - 1;
const stripComments = (src) => src.replace(/^\s*(\/\/|\/\*|\*).*$/gm, '');

const CSS = read('web/src/App.css');
const GRID = read('web/src/components/WealthDataGrid.tsx');
const ICON = read('web/src/components/IchingHexagramIcon.tsx');
const TAIJI = read('web/src/components/BaziTaijiIcon.tsx');
const REPORT = read('web/src/pages/WealthReportPage.tsx');
const PAGE = read('web/src/pages/WealthPage.tsx');
const MAIN = read('web/src/main.tsx');
const BACKDROP = read('web/src/components/AmbientBackdrop.tsx');
const LINES_MOD = await import('../web/src/lib/ichingHexagramLines.ts');
const { TRIGRAM_LINES, HEXAGRAM_LINES, HEXAGRAM_BY_NAME, resolveHexagram } = LINES_MOD;

/* ── 工具：截取某个注释标题之后的样式块 / 某条规则正文 ── */
function rule(selector) {
  const re = new RegExp(`(^|\\n)${selector.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/ /g, '\\s+')}\\s*\\{([^}]*)\\}`);
  const m = re.exec(CSS);
  return m ? m[2] : null;
}
function decl(body, prop) {
  if (!body) return undefined;
  const m = new RegExp(`(?:^|;)\\s*${prop}\\s*:\\s*([^;]+)`).exec(body);
  return m ? m[1].trim() : undefined;
}

/* ══════════ 一、易经卦象 1:1 动态绘卦（行为锁定） ══════════ */

test('E172.7-①-a 八卦爻画合于易理：乾三连、坤六断、震仰盂、艮覆碗、离中虚、坎中满、兑上缺、巽下断（自下而上）', () => {
  assert.equal(TRIGRAM_LINES.qian, '111');
  assert.equal(TRIGRAM_LINES.kun, '000');
  // 震 ☳：初爻阳，上二爻阴
  assert.equal(TRIGRAM_LINES.zhen, '100');
  // 艮 ☶：下二爻阴，上爻阳
  assert.equal(TRIGRAM_LINES.gen, '011');
  // 离 ☲：阳阴阳（中虚）
  assert.equal(TRIGRAM_LINES.li, '101');
  // 坎 ☵：阴阳阴（中满）
  assert.equal(TRIGRAM_LINES.kan, '010');
  // 兑 ☱：下二爻阳，上爻阴
  assert.equal(TRIGRAM_LINES.dui, '110');
  // 巽 ☴：下二爻阴，上爻阳
  assert.equal(TRIGRAM_LINES.xun, '001');
  assert.equal(new Set(Object.values(TRIGRAM_LINES)).size, 8, '八卦爻画两两不同');
});

test('E172.7-①-b 六十四卦六爻合于文王卦序（键 = 卦序 1–64；自下而上，初爻在第 0 位）', () => {
  assert.equal(Object.keys(HEXAGRAM_LINES).length, 64, '恰 64 卦');
  const TRUTH = {
    1: '111111', '乾为天': '111111',       // 乾：六阳
    2: '000000', '坤为地': '000000',       // 坤：六阴
    11: '111000', '地天泰': '111000',      // 泰：下乾上坤
    12: '000111', '天地否': '000111',      // 否：下坤上乾
    23: '000011',                          // 剥：一阳在上
    24: '100000', '地雷复': '100000',      // 复：一阳在下
    29: '010010', '坎为水': '010010',      // 坎为水
    30: '101101', '离为火': '101101',      // 离为火
    31: '011110', '泽山咸': '011110',      // 咸：下艮上兑
    32: '001100', '雷风恒': '001100',      // 恒：下巽上震
    63: '101010', '水火既济': '101010',    // 既济：阳阴相间，初阳
    64: '010101', '火水未济': '010101',    // 未济：阴阳相间，初阴
  };
  for (const [key, want] of Object.entries(TRUTH)) {
    const got = /^\d+$/.test(key) ? HEXAGRAM_LINES[Number(key)] : HEXAGRAM_LINES[HEXAGRAM_BY_NAME[key]];
    assert.equal(got, want, `${key} 卦画不符`);
  }
  for (const lines of Object.values(HEXAGRAM_LINES)) assert.match(lines, /^[01]{6}$/, '六爻且仅含 0 / 1');
});

test('E172.7-①-c 六十四卦表与引擎 HEXAGRAMS 逐卦交叉核对（差异仅限引擎 symbol 与自身卦名不符的 2 卦）', () => {
  const ENGINE = read('web/src/lib/algos/iching.ts');
  const body = ENGINE.slice(ENGINE.indexOf('const HEXAGRAMS'));
  const rows = [...body.matchAll(/\n\s*(\d+): \{\s*name: "([^"]+)"[\s\S]*?symbol: "([^"]+)"/g)].map((m) => [Number(m[1]), m[2], m[3]]);
  assert.equal(rows.length, 64, '引擎 64 卦表解析失败（表结构变更须同步本审计）');
  const TR = { '☰': '111', '☱': '110', '☲': '101', '☳': '100', '☴': '001', '☵': '010', '☶': '011', '☷': '000' };
  const diffs = [];
  const seenNames = new Set();
  for (const [num, name, sym] of rows) {
    assert.ok(HEXAGRAM_LINES[num], `卦序 ${num} 缺爻画`);
    // 引擎表内「火风鼎」重名（37 / 50 同名同画，引擎侧数据，本役不触碰）：重名取首次出现的卦序
    if (!seenNames.has(name) && name !== '火风鼎') { seenNames.add(name); assert.equal(HEXAGRAM_BY_NAME[name], num, `${name} 卦名与卦序对应关系漂移`); }
    const fromSymbol = TR[sym[1]] + TR[sym[0]];
    if (fromSymbol !== HEXAGRAM_LINES[num]) diffs.push(num);
  }
  // 引擎表内「火风鼎」重名（37 / 50 同名）：37 实为风火家人，卦名取 50（火上巽下 = 鼎）
  assert.equal(HEXAGRAM_BY_NAME['火风鼎'], 50, '重名卦「火风鼎」应取卦名与卦画相符的 50');
  // 引擎 symbol 的两处笔误（引擎侧数据，本役不触碰）：4 山水蒙（应为上艮下坎）、56 火山旅（应为上离下艮）
  assert.deepEqual(diffs.sort((a, b) => a - b), [4, 56], '与引擎 symbol 的差异集合发生变化');
});

test('E172.7-①-d 卦名解析 1:1：八卦六语种译名 + 「#卦序」后缀 + 括注 + 卦符对，六组卦象爻画互不相同', () => {
  const CASES = [
    ['乾', '111'], ['坤', '000'], ['坎', '010'], ['离', '101'],
    ['泰', '111000'], ['否', '000111'], ['地天泰', '111000'], ['水火既济', '101010'],
    // 服务端 HEXNAMES：卦名随响应语种本地化
    ['Kan', '010'], ['Ciel', '111'], ['Agua', '010'], ['Eau', '010'], ['Montagne', '011'],
    ['สวรรค์', '111'], ['น้ํา', '010'], ['ภูเขา', '011'], ['ฟ้าร้อง', '100'],
    ['Càn', '111'], ['Khảm', '010'], ['Khôn', '000'], ['Đoài', '110'],
    // 前端 BAGUA 译名与展示文本
    ['Qian (Heaven)', '111'], ['Kan (Water) #46', '010'], ['坎 #46', '010'], ['坎#46', '010'],
    // 上下卦符对（上卦符在前）
    ['☰☷', '000111'], ['☷☰', '111000'], ['☵☲', '101010'],
  ];
  for (const [name, want] of CASES) assert.equal(resolveHexagram({ hexName: name }).lines, want, `${name} 解析不符`);
  const six = ['乾', '坤', '坎', '离', '泰', '否'].map((n) => resolveHexagram({ hexName: n }).lines);
  assert.equal(new Set(six).size, 6, '六组卦象爻画必须两两不同（绝非固定常量）');
  // 卦名优先于卦序：hexNum 46 的卦序兜底本应是坎，但卦名写乾就得画乾
  assert.equal(resolveHexagram({ hexName: '乾', hexNum: 46 }).lines, '111');
});

test('E172.7-①-e 卦序兜底与动爻：卦名不可识别时按服务端同公式推出上卦；动爻仅在六爻卦上标注且序号合法', () => {
  // 服务端：上卦序 = ⌊(hexNum − 1) / 8⌋ + 1，对应 乾 兑 离 震 巽 坎 艮 坤
  const ORDER = ['111', '110', '101', '100', '001', '010', '011', '000'];
  for (let n = 1; n <= 64; n++) {
    const r = resolveHexagram({ hexName: '???', hexNum: n });
    assert.equal(r.lines, ORDER[Math.floor((n - 1) / 8)], `hexNum ${n} 兜底不符`);
    assert.equal(r.linesSource, 'hash');
  }
  // /wealth/report 的 hexNum 不是文王卦序：不得拿它查六十四卦表（46 应推出八卦坎，而非六爻卦 46 升）
  assert.equal(resolveHexagram({ hexName: '', hexNum: 46 }).lines.length, 3);
  assert.equal(resolveHexagram({ hexName: '地天泰', changingLine: 3 }).changingLine, 3);
  assert.equal(resolveHexagram({ hexName: '地天泰', changingLine: 0 }).changingLine, null);
  assert.equal(resolveHexagram({ hexName: '地天泰', changingLine: 7 }).changingLine, null);
  assert.equal(resolveHexagram({ hexName: '地天泰', changingLine: '三' }).changingLine, null);
  // 无任何合法数据：空爻画（占位态），不冒充任何卦
  const none = resolveHexagram({ hexName: '', hexNum: 0 });
  assert.equal(none.lines, '');
  assert.equal(none.linesSource, 'none');
  // 显式爻线优先
  assert.deepEqual(resolveHexagram({ lines: [1, 0, 1], hexName: '乾' }), { lines: '101', changingLine: null, linesSource: 'explicit' });
  assert.equal(resolveHexagram({ lines: [1, 0], hexName: '乾' }).linesSource, 'trigram', '非法长度爻线不采用');
});

/* 真实渲染：把 TSX 组件转译为临时 ESM 模块后以 react-dom/server 静态渲染，核对 SVG 爻线结构 */
async function renderIcon(props) {
  const ts = createRequire(path.join(ROOT, 'web/package.json'))('typescript');
  const webModules = (spec) => pathToFileURL(path.join(ROOT, 'web/node_modules', spec)).href;
  let js = ts.transpileModule(ICON, { compilerOptions: { module: ts.ModuleKind.ESNext, jsx: ts.JsxEmit.React, target: ts.ScriptTarget.ES2022 } }).outputText;
  js = js
    .replace(/from\s+(['"])react\1/g, `from ${JSON.stringify(webModules('react/index.js'))}`)
    .replace(/from\s+(['"])\.\.\/lib\/ichingHexagramLines\.ts\1/g, `from ${JSON.stringify(pathToFileURL(path.join(ROOT, 'web/src/lib/ichingHexagramLines.ts')).href)}`);
  const dir = mkdtempSync(path.join(tmpdir(), 'ks-e1727-'));
  const file = path.join(dir, 'icon.mjs');
  try {
    writeFileSync(file, js);
    const { default: Component } = await import(pathToFileURL(file).href);
    const ReactDOMServer = createRequire(path.join(ROOT, 'web/package.json'))('react-dom/server');
    return ReactDOMServer.renderToStaticMarkup(createRequire(path.join(ROOT, 'web/package.json'))('react').createElement(Component, props));
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}
const svgFacts = (html) => ({
  lines: /data-lines="([^"]*)"/.exec(html)[1],
  source: /data-source="([^"]*)"/.exec(html)[1],
  yaos: [...html.matchAll(/data-yao="([01])"/g)].map((m) => m[1]),
  pos: [...html.matchAll(/data-position="(\d)"/g)].map((m) => m[1]),
  rects: count(html, '<rect'),
  dots: count(html, '<circle'),
  moving: [...html.matchAll(/data-moving="1"/g)].length,
  box: /width="(\d+)" height="(\d+)" viewBox="0 0 (\d+) (\d+)"/.exec(html).slice(1).map(Number),
});

test('E172.7-①-f 动态绘卦真实渲染：六组卦象 SVG 阳爻 / 阴爻结构互不相同且逐爻合于数据', async () => {
  const seen = new Set();
  for (const [name, want] of [['乾', '111'], ['坤', '000'], ['坎', '010'], ['离', '101'], ['泰', '111000'], ['否', '000111']]) {
    const f = svgFacts(await renderIcon({ hexName: name }));
    assert.equal(f.lines, want, `${name} 渲染爻画不符`);
    assert.equal(f.yaos.join(''), want, `${name} 逐爻 data-yao 不符`);
    assert.equal(f.rects, [...want].reduce((n, c) => n + (c === '1' ? 1 : 2), 0), `${name} 阳爻 1 段 / 阴爻 2 段`);
    assert.equal(f.pos.join(''), [...want].map((_, i) => i + 1).join(''), '爻位自下而上');
    assert.deepEqual(f.box, [28, 28, 28, 28], '图形锁定 28×28');
    seen.add(JSON.stringify(f));
  }
  assert.equal(seen.size, 6, '六组卦象渲染结果必须两两不同（严禁固定 ☰）');
});

test('E172.7-①-g 动态绘卦真实渲染：多语种卦名 / 卦序兜底 / 动爻星点 / 占位态', async () => {
  const thai = svgFacts(await renderIcon({ hexName: 'ภูเขา' }));
  assert.equal(thai.lines, '011', '泰语卦名（服务端 HEXNAMES 艮）');
  const vi = svgFacts(await renderIcon({ hexName: 'Khảm #46' }));
  assert.equal(vi.lines, '010', '越南语卦名 + 卦序后缀');
  const fallback = svgFacts(await renderIcon({ hexName: '???', hexNum: 1 }));
  assert.equal(fallback.lines, '111', '卦名不可识别 ⇒ hexNum 兜底');
  assert.equal(fallback.source, 'hash');
  const moving = svgFacts(await renderIcon({ hexName: '地天泰', changingLine: 3 }));
  assert.equal(moving.moving, 1, '动爻恰标注 1 爻');
  assert.equal(moving.dots, 1, '动爻尾端 1 颗星点');
  assert.equal(moving.rects, 9, '三阳三阴：阳爻 3 段 + 阴爻 6 段');
  assert.equal(moving.lines, '111000');
  // 八卦不标动爻（wealth 的 changingLine 不落在三爻卦上）
  const tri = svgFacts(await renderIcon({ hexName: '坎', changingLine: 4 }));
  assert.equal(tri.dots, 0);
  const none = svgFacts(await renderIcon({ hexName: '', hexNum: 0 }));
  assert.equal(none.lines, '');
  assert.equal(none.rects, 3, '占位态三段中性虚线');
});

test('E172.7-①-h 绘卦组件零写死：组件内不含任何卦画常量，爻线一律来自解析层', () => {
  assert.ok(ICON.includes("import { resolveHexagram } from '../lib/ichingHexagramLines.ts';"), '必须经解析层取爻');
  assert.ok(!/☰|☱|☲|☳|☴|☵|☶|☷/.test(stripComments(ICON)), '组件内不得出现卦符常量');
  assert.ok(!/'[01]{3}'|"[01]{3}"|'[01]{6}'/.test(stripComments(ICON)), '组件内不得出现爻画字符串常量');
  assert.ok(count(ICON, '<rect') <= 4, '爻线由遍历渲染，不得逐条写死');
  assert.ok(!/window\.open/.test(ICON + TAIJI), '严禁 window.open');
});

/* ══════════ 二、四卡 Logo 统一规格（静态 + 样式锁定） ══════════ */

test('E172.7-②-a 四卡 Logo 统一 40×40 徽章盒 × 28×28 视觉框（全端基础层，不在任何媒体查询内）', () => {
  const i = CSS.indexOf('🔮 E172.7（主公军令 2026-12-24）之一');
  assert.ok(i > 0, '缺 E172.7 之一样式块');
  const block = CSS.slice(i, CSS.indexOf('之二', i));
  assert.ok(!/@media/.test(block), 'Logo 规格须全端生效，不得包进媒体查询');
  assert.match(block, /\.ks-card-logo\s*\{[^}]*width:\s*40px;[^}]*height:\s*40px;[^}]*display:\s*inline-flex;[^}]*align-items:\s*center;[^}]*justify-content:\s*center;[^}]*flex-shrink:\s*0;/s, '徽章盒七项规格逐条锁定');
  assert.match(block, /\.ks-card-logo-visual\s*\{[^}]*width:\s*28px;[^}]*height:\s*28px;/s, '视觉框 28×28');
  assert.match(block, /\.ks-card-logo-visual > svg\s*\{[^}]*width:\s*28px;[^}]*height:\s*28px;/s, 'SVG 图形 28×28');
  // 四卡全部走同一徽章盒；视觉框内四类图形体量校准
  assert.equal(count(GRID, 'className="ks-card-logo"'), 1, '四卡共用同一徽章盒（map 内 1 处）');
  assert.equal(count(GRID, 'className="ks-card-logo-visual"'), 1, '四卡共用同一视觉框（map 内 1 处）');
  assert.equal(count(GRID, 'data-card-logo={card.key}'), 1);
  assert.ok(GRID.includes('<BaziTaijiIcon />'), '八字 = 统一规格 SVG');
  assert.ok(GRID.includes("<ZodiacIcon sign={field.value} size={24}"), '星座符号校准 24px');
  assert.ok(/<TarotIcon[\s\S]{0,260}?size=\{28\}/.test(GRID), '塔罗图标 28px');
  assert.ok(!GRID.includes("fontSize: '28px', fontFamily: '"), '旧的 28px 系统字体 Emoji 块退役（Emoji 仅作未知卡兜底，字号由 .ks-card-logo-glyph 统一为 24px）');
  assert.ok(!GRID.includes("import IChingIcon from './IChingIcon'"), '旧八卦图标（卦名对不上即回落固定 ☰）必须退役');
  assert.ok(GRID.includes("import IchingHexagramIcon from './IchingHexagramIcon';"), '接入动态绘卦组件');
});

test('E172.7-②-b 八字徽标为统一规格 SVG（28×28，非系统 Emoji）', () => {
  assert.ok(TAIJI.includes('const VISUAL = 28;') && TAIJI.includes('viewBox={`0 0 ${VISUAL} ${VISUAL}`}'), 'viewBox 锁定 28×28');
  assert.ok(!/☯/.test(stripComments(TAIJI)), '不得回退为系统 Emoji ☯');
});

test('E172.7-②-c 报告页把易经原始数据透传给绘卦组件（卦名 / 卦序 / 动爻），严禁只喂展示文本', () => {
  assert.ok(REPORT.includes('iching: { hexName: ic.hexName,'), 'ichingField 须透传原始卦名');
  assert.ok(REPORT.includes('hexNum: typeof ic.hexNum'), '须透传卦序（供兜底）');
  assert.ok(REPORT.includes('changingLine: typeof ic.changingLine'), '须透传动爻');
  assert.ok(GRID.includes('hexName={field.iching?.hexName ?? field.value}'), '优先读原始卦名');
  assert.ok(GRID.includes('hexNum={field.iching?.hexNum}'));
  assert.ok(GRID.includes('changingLine={field.iching?.changingLine}'));
});

/* ══════════ 三、移动端宽幅对齐与全覆盖（仅 < 768px 生效） ══════════ */

test('E172.7-③-a 宽幅规则只在 < 768px 断点内：桌面端（≥ 768px）输入页与报告页版宽零改动', () => {
  const i = CSS.indexOf('🔮 E172.7（主公军令 2026-12-24）之二');
  assert.ok(i > 0, '缺 E172.7 之二样式块');
  // 🔴 后继化（E190 入编 2026-12-28）：其后 E190 移动端贴边块（< 768px）居文件末尾 ⇒ 本审计「其二块」取到 E190 块之前为止（E190 块另有 audit-e190 专项守卫）
  const e190 = CSS.indexOf('📱 E190（主公军令 2026-12-28）');
  const tail = CSS.slice(i, e190 > i ? e190 : undefined);
  // 其二块内恰 1 个媒体查询，且为 < 768px；其后不得再有 ≥ 768px 的宽度改写
  const mq = [...tail.matchAll(/@media\s*\(([^)]*)\)/g)].map((m) => m[1].replace(/\s+/g, ''));
  assert.deepEqual(mq, ['max-width:767.98px'], 'E172.7 之二只允许一个 < 768px 断点');
  const wide = /calc\(100% \+ 34px\)\s*[;!]/g;
  let m; let n = 0;
  while ((m = wide.exec(CSS))) { assert.ok(m.index > i, '外扩宽度不得出现在桌面端样式块'); n++; }
  assert.equal(n, 2, '输入页壳层 + 报告页根容器各 1 处');
  // 桌面端既有规则原值不动
  const desktop = CSS.slice(0, i);
  for (const sel of ['.ks-wealth-grid', 'ks-card-oneliner', '[data-card-logo]']) assert.ok(!desktop.includes(sel), `${sel} 只属于 E172.7`);
  assert.equal(count(desktop, '.ks-report-glass'), 2, 'E172.5 / E172.4 的 .ks-report-glass 规则数不变（全端基础层 + 桌面档）');
  assert.equal(count(CSS, '.ks-report-glass'), 4, 'E172.7 只新增 2 处（贴边选择器 + 玻璃长卷）');
});

test('E172.7-③-b 财富输入页壳层在 < 768px 左右各外扩 17px ⇒ 主卡与缘分输入页星盘卡 1:1', () => {
  const sel = '.app > .ks-foreground[data-testid="e168-wealth-form-shell"]';
  // 该选择器共两条规则：E172.5 透明底 + E172.7 外扩；E172.7 规则须带 !important 压过壳层内联样式
  const rules = [...CSS.matchAll(new RegExp(`${sel.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/ /g, '\\s+')}\\s*\\{([^}]*)\\}`, 'g'))].map((m) => m[1]);
  assert.equal(rules.length, 2, '壳层规则条数变化（合并 / 删除须同步本审计）');
  const wide = rules.find((r) => r.includes('34px'));
  assert.ok(wide, '壳层缺外扩规则');
  assert.match(wide, /width:\s*calc\(100% \+ 34px\) !important/);
  assert.match(wide, /max-width:\s*none !important/);
  assert.match(wide, /margin-left:\s*-17px !important/);
  assert.match(wide, /margin-right:\s*-17px !important/);
  // 17 = .app 左右内边距 16 + #root 透明边框 1（两者均为既有基线）
  assert.match(read('web/src/index.css'), /#root\s*\{[^}]*border-inline:\s*1px solid transparent/);
  assert.match(rule('.app'), /padding:\s*24px 16px 60px/);
  // 缘分输入页星盘卡 = fixed inset 0 + 左右 16px 内边距（对照基准不得变）
  const APP = read('web/src/App.tsx');
  assert.ok(APP.includes('data-testid="ks-romance-form-shell" style={{ position: \'fixed\', inset: 0,'));
  // 壳层 JSX 内联基线（E168 审计锁定）原样保留
  assert.ok(PAGE.includes("width: '100%', maxWidth: '448px', minWidth: 0, margin: '0 auto', boxSizing: 'border-box',"));
});

test('E172.7-③-c 报告页在 < 768px 最外框贴边全覆盖，内框与四卡同步外扩', () => {
  const blk = CSS.slice(CSS.indexOf('之二'));
  const root = /\.app > \.ks-foreground:has\(> \.ks-report-glass\)\s*\{([^}]*)\}/.exec(blk);
  assert.ok(root, '缺报告页根容器外扩规则');
  for (const d of ['width:\\s*calc\\(100% \\+ 34px\\)', 'max-width:\\s*none', 'margin-left:\\s*-17px', 'margin-right:\\s*-17px', 'padding-left:\\s*0 !important', 'padding-right:\\s*0 !important', 'box-sizing:\\s*border-box']) {
    assert.match(root[1], new RegExp(d), `根容器缺 ${d}`);
  }
  const glass = /\.ks-report-glass\s*\{([^}]*)\}/.exec(blk);
  assert.ok(glass, '缺玻璃长卷贴边规则');
  for (const d of ['width:\\s*100% !important', 'max-width:\\s*none !important', 'margin-left:\\s*0 !important', 'margin-right:\\s*0 !important', 'padding:\\s*18px 10px', 'box-sizing:\\s*border-box']) {
    assert.match(glass[1], new RegExp(d), `玻璃长卷缺 ${d}`);
  }
  assert.match(blk, /\.ks-wealth-grid\s*\{\s*gap:\s*8px !important;/, '列间距收紧 8px');
  assert.match(blk, /\.ks-wealth-grid \.ks-report-card\s*\{\s*padding:\s*10px !important;/, '结论卡内边距 10px');
  assert.match(blk, /\.ks-wealth-grid \.ks-card-oneliner\s*\{\s*padding:\s*8px 10px !important;/, '金色竖线解读块 8px 10px');
  // JSX 侧：四卡网格与解读块挂类名，内联值（桌面端取值）不动
  assert.ok(GRID.includes('<div className="ks-wealth-grid" style={{ display: \'grid\', gridTemplateColumns: \'1fr 1fr\', gap: \'12px\', margin: \'20px 0\' }}>'));
  assert.ok(GRID.includes('className="ks-card-oneliner"'));
  assert.equal(count(GRID, "padding: isExpanded ? '16px 16px 20px 16px' : '16px'"), 1);
  assert.equal(count(GRID, "padding: '10px 12px',"), 1);
  // 泰语全局防溢出锁不得被破坏
  assert.match(CSS, /html\[lang="th"\][^{]*\{\s*overflow-wrap:\s*anywhere;\s*line-height:\s*1\.55;/);
});

test('E172.7-③-d 既得成果不破：星空背景 / 单实例音频 / 广告隔离 / 前景层级', () => {
  assert.ok(MAIN.includes('<AmbientAudioRoot />'), '根层音频单例仍挂载');
  assert.ok(BACKDROP.includes('disableAdPlaylist'), '商业广告隔离机制必须保留');
  assert.ok(!/<CelestialBackground[^>]*disableAdPlaylist=\{false\}/.test(read('web/src/App.tsx')), '不得解除广告隔离');
  assert.ok(/\.ks-ambient-bg\s*\{[^}]*z-index:\s*0;/.test(CSS), '背景层 z0');
  assert.ok(/\.ks-foreground\s*\{\s*position:\s*relative;\s*z-index:\s*10;\s*\}/.test(CSS), '前景 z10 铁律');
  for (const src of [GRID, ICON, TAIJI, read('web/src/lib/ichingHexagramLines.ts')]) assert.ok(!/window\.open/.test(src), '严禁 window.open');
});

test('E172.7-③-e 本役纯前端：后端 / 支付 / 订阅门户不在改动面', () => {
  const pkg = JSON.parse(read('package.json'));
  for (const k of ['test:fast', 'test:astro']) assert.ok(pkg.scripts[k].includes('test/audit-e1727-mobile-wealth-layout-iching.test.mjs'), `${k} 须接入本审计`);
  assert.equal(pkg.scripts['test:astro'].split('&&').length, 134, 'test:astro 链段数不得改变');
  const fastTail = pkg.scripts['test:fast'];
  assert.ok(fastTail.indexOf('audit-e1727-mobile-wealth-layout-iching') > fastTail.indexOf('audit-e1726-global-bgm-sync'), '接在 E172.6 审计之后');
});
