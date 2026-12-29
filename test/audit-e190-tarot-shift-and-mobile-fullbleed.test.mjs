// ═══ E190 专项审计：塔罗牌方块上移 8px（双端同步）× 移动端 /result 最外框贴边作用域隔离 × 禁区零改动 ═══
// 军令基线：main @ a8127b6（E189 提交）。纯本地断言：零网络、零模型调用、零 DDL。
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => readFileSync(path.join(ROOT, p), 'utf8');
const SELF = 'test/audit-e190-tarot-shift-and-mobile-fullbleed.test.mjs';
const BASE = 'a8127b6'; // 军令基线（E189 提交）
const END = 'd3915ca'; // 🔴 后继化（E191 入编 2026-12-29）：E191 军令钦点 App.css 微创 ⇒ 区间终点由 HEAD 钉到 E190 提交 d3915ca（本役零改动结论恒以封箱区间核算）
const git = (...args) => execFileSync('git', args, { cwd: ROOT, encoding: 'utf8' });
/** 核算区间恒为 BASE..END（a8127b6..d3915ca，E190 封箱区间） */
const rg = (...paths) => { const r = git('diff', '--numstat', `${BASE}..${END}`, '--', ...paths); return r.trim() ? r : git('diff', '--cached', '--numstat', BASE, '--', ...paths); };
const names = (...paths) => { const r = git('diff', '--name-only', `${BASE}..${END}`, '--', ...paths); return r; };
const numLines = (raw) => String(raw || '').trim().split('\n').filter(Boolean).reduce((a, l) => a + Number(l.split('\t')[0]) + Number(l.split('\t')[1]), 0);
const CSS = read('web/src/App.css');
const rule = (sel, from = CSS) => { const m = from.match(new RegExp(`${sel.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s*\\{([^}]*)\\}`)); assert.ok(m, `${sel} 规则缺失`); return m[1]; };

/* ── ① 塔罗牌方块上移 8px（文档流 margin，双端同步，零负 transform） ────── */
test('E190-① 塔罗牌方块上移 8px：.ks-tarot-frame 顶部间距 16 → 8px、下方净间距 0 → 16px；无负 transform / 负 margin；标记零改动', () => {
  const tf = rule('.ks-tarot-frame');
  assert.ok(/(^|[\s{])margin-top:\s*8px;/.test(tf), '.ks-tarot-frame 须为 margin-top: 8px');
  assert.ok(/margin-bottom:\s*16px;/.test(tf), '.ks-tarot-frame 须含 margin-bottom: 16px（.insight-result p 令牌压过 .ks-tarot-line，下方留白由方块承担）');
  assert.equal(/margin-top:\s*16px/.test(tf), false, '旧 16px 顶部间距须退役');
  assert.equal(/translateY\(-|margin-top:\s*-/.test(tf), false, '严禁负 transform / 负 margin 制造重影');
  assert.ok(/margin:\s*12px 0 0/.test(rule('.ks-tarot-line')), '.ks-tarot-line 规则零改动（E87 令牌沿袭）');
  // 规则未被媒体查询包裹 ⇒ 双端同步（取规则所在位置，核对同一 @media 层级）
  assert.ok(/\n\.ks-tarot-frame \{\n/.test(CSS), '塔罗牌方块规则须为顶层规则（行首、未被任何 @media 块包裹 ⇒ 双端同步生效）');
  // 组件标记零改动（仅样式生效）
  assert.equal(rg('web/src/App.tsx').trim(), '', `App.tsx 在 ${BASE}..HEAD 须零字节改动（塔罗牌方块仅样式上移）`);
  assert.ok(read('web/src/App.tsx').includes('<div className="ks-tarot-frame">'), '塔罗牌方块标记在位');
});

/* ── ② 移动端 /result 全宽贴边：作用域隔离 ───────────────────────────── */
test('E190-② 移动端 /result 最外框贴边规则：仅 @media (max-width: 767px)、选择器全部锁死 .page.result-page 作用域；桌面端最外框宽度 / 居中规则零改动', () => {
  const start = CSS.indexOf('E190（主公军令 2026-12-28）：缘分密码 /result 报告页移动端最外框横向贴边');
  assert.ok(start > 0, 'E190 样式块缺失');
  const block = CSS.slice(start);
  const mq = block.match(/@media \(max-width: 767px\) \{[\s\S]*\n\}\n?$/);
  assert.ok(mq, 'E190 块须为 @media (max-width: 767px) 且闭合');
  const inner = mq[0];
  const app = inner.match(/\.app:has\(> \.page\.result-page\) \{([^}]*)\}/);
  assert.ok(app, '页面包裹容器规则缺失');
  for (const d of ['padding-left: 0', 'padding-right: 0']) assert.ok(app[1].includes(d), `.app 须含 ${d}`);
  assert.ok(app[1].includes('width: calc(100% + 2px)') && app[1].includes('margin-left: -1px') && app[1].includes('margin-right: -1px'), '.app 须沿 E172.7 同法各外扩 1px（跨 #root 透明边框，不引入 100vw）');
  assert.equal(/padding-(top|bottom)/.test(app[1]), false, '.app 仅清左右 padding（纵向留白不动）');
  assert.equal(/100vw/.test(inner.replace(/\/\*[\s\S]*?\*\//g, '')), false, '严禁 100vw（滚动条场景横向溢出）');
  const page = inner.match(/\n  \.page\.result-page \{([^}]*)\}/);
  assert.ok(page, '最外层报告主框规则缺失');
  for (const d of ['width: 100%', 'max-width: 100%', 'margin-left: 0', 'margin-right: 0', 'box-sizing: border-box', 'border-radius: 0', 'border-left: none', 'border-right: none']) assert.ok(page[1].includes(d), `.page.result-page 须含 ${d}`);
  const pl = Number((page[1].match(/padding-left: (\d+)px/) || [])[1]); const pr = Number((page[1].match(/padding-right: (\d+)px/) || [])[1]);
  assert.ok(pl >= 12 && pr >= 12 && pl === pr, `最外框左右内边距须对称且 ≥12px（实为 ${pl}/${pr}）`);
  // 块内全部选择器均须以 .page.result-page 或 .app:has(> .page.result-page) 起头 ⇒ 首页 / 输入页 / /wealth 零命中
  const selectors = inner.replace(/\/\*[\s\S]*?\*\//g, '').split('@media (max-width: 767px) {')[1].split('}').flatMap((chunk) => { const sel = chunk.split('{')[0].trim(); return sel ? sel.split(',').map((x) => x.trim()) : []; });
  assert.ok(selectors.length >= 3, '选择器提取失败');
  for (const s of selectors) assert.ok(/^\.page\.result-page\b/.test(s) || s === '.app:has(> .page.result-page)', `选择器越出 /result 作用域：${s}`);
  for (const s of ['.page.result-page .dim-section', '.page.result-page .ai-insight', '.page.result-page .ks-tarot-frame', '.page.result-page [data-testid="e156-scene-switch"]', '.page.result-page .ks-hcard']) assert.ok(selectors.includes(s), `内层容器须在位：${s}`);
  const innerRule = inner.match(/\{\n\s+width: 100%; max-width: 100%; box-sizing: border-box;\n\s+\}/);
  assert.ok(innerRule, '内层容器须统一 width/max-width: 100% + border-box');
  // 桌面端回归：.page 420px 居中宽度与 E172.4 桌面端玻璃面板规则逐字节不变
  assert.ok(CSS.includes('.page { width: 100%; max-width: 420px; position: relative; }'), '桌面端 .page 宽度规则零改动');
  assert.equal((CSS.match(/\.page \{ width: 100%; max-width: 420px; position: relative; \}/g) || []).length, 1, '.page 规则不得被覆写');
  assert.ok(CSS.includes('.app { display: flex; justify-content: center; padding: 24px 16px 60px; min-height: 100vh; }'), '.app 居中布局基础规则零改动');
  assert.equal(/@media \(min-width: 768px\) \{[^@]*\.page\.result-page \{[^}]*max-width: 100%/.test(CSS), false, '桌面端档不得出现全宽覆写');
});

/* ── ③ 禁区零改动守卫 + 链段接入 ────────────────────────────────────── */
test('E190-③ 禁区零改动守卫：后端 / FamiliarChatSheet.tsx / WealthReportPage.tsx / WealthPage.tsx / happiness-card.css / App.tsx 按 a8127b6..HEAD 零字节改动；业务改动仅限 App.css；链段 134', () => {
  const FORBIDDEN = ['companion', 'server.js', 'api', 'billing', 'lib', 'db', 'web/src/App.tsx', 'web/src/components/FamiliarChatSheet.tsx', 'web/src/pages/WealthReportPage.tsx', 'web/src/pages/WealthPage.tsx', 'web/src/styles', 'web/src/index.css', 'web/src/lib'];
  assert.equal(rg(...FORBIDDEN).trim(), '', `禁区在 ${BASE}..HEAD 须零字节改动`);
  const changed = names().split('\n').map((s) => s.trim()).filter(Boolean)
    .filter((p) => !p.startsWith('web/dist/') && !p.startsWith('test/') && p !== 'package.json');
  assert.deepEqual(changed.filter((p) => p !== 'web/src/App.css'), [], `业务改动仅限 web/src/App.css：${changed.join(',')}`);
  assert.ok(numLines(rg('web/src/App.css')) <= 40, `App.css 改动须 ≤40 行（实为 ${numLines(rg('web/src/App.css'))}）`);
  const PKG = JSON.parse(read('package.json'));
  const fast = PKG.scripts['test:fast'], astro = PKG.scripts['test:astro'];
  const TAIL = 'test/audit-e189-result-fold-scene-label-and-vip-cta.test.mjs ' + SELF;
  assert.equal(fast.split(TAIL).length, 2, 'test:fast 须接入且仅接入一次（续接 e189 同一末段）');
  assert.equal(astro.split(TAIL).length, 2, 'test:astro 须接入且仅接入一次（续接 e189 同一末段）');
  assert.equal(astro.split('&&').length, 134, 'test:astro 链段数须保持 134');
});
