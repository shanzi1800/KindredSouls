// ═══ E191 专项审计：移动端 /result 邮箱胶囊与喇叭胶囊镜像齐平 × 四大核心方块左右各外扩 6px × 作用域隔离 × 禁区零改动 ═══
// 军令基线：main @ d3915ca（E190 提交）。纯本地断言：零网络、零模型调用、零 DDL。
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => readFileSync(path.join(ROOT, p), 'utf8');
const SELF = 'test/audit-e191-pill-mirror-and-core-blocks-bleed.test.mjs';
const BASE = 'd3915ca'; // 军令基线（E190 提交）
const END = 'HEAD'; // 🔴 后继化：E192+ 入编时钉到本役提交哈希（见 E188/E189 惯例）
const git = (...args) => execFileSync('git', args, { cwd: ROOT, encoding: 'utf8' });
/** 区间为空（提交前）⇒ 量暂存区相对基线；提交后恒按 BASE..END 核算 */
const rg = (...paths) => { const r = git('diff', '--numstat', `${BASE}..${END}`, '--', ...paths); return r.trim() ? r : git('diff', '--cached', '--numstat', BASE, '--', ...paths); };
const names = (...paths) => { const r = git('diff', '--name-only', `${BASE}..${END}`, '--', ...paths); return r.trim() ? r : git('diff', '--name-only', '--cached', BASE, '--', ...paths); };
const numLines = (raw) => String(raw || '').trim().split('\n').filter(Boolean).reduce((a, l) => a + Number(l.split('\t')[0]) + Number(l.split('\t')[1]), 0);
const CSS = read('web/src/App.css');
/** 取 E191 样式块（自标记起，止于文件末尾的 @media 闭合） */
const e191 = () => {
  const start = CSS.indexOf('E191（主公军令 2026-12-29）');
  assert.ok(start > 0, 'E191 样式块缺失');
  const mq = CSS.slice(start).match(/@media \(max-width: 767px\) \{[\s\S]*\n\}\n?$/);
  assert.ok(mq, 'E191 块须为 @media (max-width: 767px) 且闭合');
  return mq[0];
};
const selectorsOf = (inner) => inner.replace(/\/\*[\s\S]*?\*\//g, '').split('@media (max-width: 767px) {')[1].split('}').flatMap((chunk) => { const sel = chunk.split('{')[0].trim(); return sel ? sel.split(',').map((x) => x.trim()) : []; });

/* ── ① 邮箱胶囊镜像定位 ─────────────────────────────────────────────── */
test('E191-① 移动端 /result 邮箱胶囊镜像定位：top 与 .ks-bgm-switch 同式（10px + safe-top）、right 与喇叭 left 对称（12px + safe-right）；作用域锁死 /result；桌面端行内锚位不动', () => {
  const inner = e191();
  const pill = inner.match(/\n  \.app:has\(> \.page\.result-page\) > \[data-testid="e1637-login-pill"\]\[data-state\] \{([^}]*)\}/);
  assert.ok(pill, '邮箱胶囊镜像规则缺失');
  assert.ok(/top:\s*calc\(10px \+ env\(safe-area-inset-top, 0px\)\) !important;/.test(pill[1]), '邮箱胶囊 top 须与喇叭同式（10px + safe-top）且 !important 覆盖行内样式');
  assert.ok(/right:\s*calc\(12px \+ env\(safe-area-inset-right, 0px\)\) !important;/.test(pill[1]), '邮箱胶囊 right 须与喇叭 left 对称（12px + safe-right）');
  assert.equal(/(^|[\s;])(left|bottom|width|transform):/.test(pill[1]), false, '邮箱胶囊仅调 top / right（不得引入 transform 或改宽）');
  // 与喇叭胶囊真源逐字对齐
  const sw = CSS.match(/\n\.ks-bgm-switch \{([^}]*)\}/);
  assert.ok(sw, '.ks-bgm-switch 规则缺失');
  assert.ok(/top:\s*calc\(10px \+ env\(safe-area-inset-top, 0px\)\);/.test(sw[1]), '喇叭 top 真源须仍为 calc(10px + safe-top)（本役零改动）');
  assert.ok(/left:\s*calc\(12px \+ env\(safe-area-inset-left, 0px\)\);/.test(sw[1]), '喇叭 left 真源须仍为 calc(12px + safe-left)（本役零改动）');
  // 行内锚位零改动（桌面端 / /wealth/report 仍走 top 24 / right 28）
  const PILL = read('web/src/components/E1637LoginPill.tsx');
  assert.equal((PILL.match(/top: inline \? undefined : 24, right: inline \? undefined : 28/g) || []).length, 2, 'E1637LoginPill 行内锚位（24 / 28）须恰两处、零改动');
  assert.equal(rg('web/src/components/E1637LoginPill.tsx', 'web/src/components/AmbientAudioRoot.tsx').trim(), '', '邮箱胶囊 / 喇叭胶囊组件在区间内须零字节改动');
});

/* ── ② 四大核心方块外扩 6px + 内部子框流式承接 ───────────────────────── */
test('E191-② 移动端 /result 四大核心方块左右各外扩 6px：width calc(100% + 12px) + margin ±6px + border-box；覆盖洞察折叠/展开、年鉴、灵魂成长、今日塔罗（含折叠条）；内部子框 max-width 解锁；居中小胶囊不拉伸', () => {
  const inner = e191();
  const sel = selectorsOf(inner);
  const BLOCKS = ['[data-testid="e158-fold-once"]', '[data-testid="e158-almanac"]', '[data-testid="soul-chronicle-card"]', '[data-testid="tarot-daily-card"]'];
  const bleed = inner.match(/\n  (\.page\.result-page \[data-testid="e158-fold-once"\],[\s\S]*?)\{\n([^}]*)\n  \}/);
  assert.ok(bleed, '四大方块外扩规则缺失');
  for (const b of BLOCKS) assert.ok(bleed[1].includes(`.page.result-page ${b}`), `外扩选择器须含 ${b}`);
  for (const d of ['width: calc(100% + 12px)', 'margin-left: -6px', 'margin-right: -6px', 'box-sizing: border-box']) assert.ok(bleed[2].includes(d), `外扩规则须含 ${d}`);
  // 今日塔罗折叠条形态同源外扩
  const tb = inner.match(/\n  \.page\.result-page \[data-testid="e158-bar-tarot"\] \{([^}]*)\}/);
  assert.ok(tb && tb[1].includes('width: calc(100% + 12px)') && tb[1].includes('margin-left: -6px'), '今日塔罗折叠条须同源外扩');
  // 内部子框：直接子级 max-width 解锁
  const kids = inner.match(/\n  (\.page\.result-page \[data-testid="e158-fold-once"\] > \*,[\s\S]*?)\{\n([^}]*)\n  \}/);
  assert.ok(kids, '内部子框承接规则缺失');
  for (const b of BLOCKS) assert.ok(kids[1].includes(`.page.result-page ${b} > *`), `子框承接选择器须含 ${b} > *`);
  assert.ok(/max-width:\s*none/.test(kids[2]) && /box-sizing:\s*border-box/.test(kids[2]), '子框须 max-width: none + border-box');
  // 塔罗底牌框 / 场景切换满宽承接
  const tarotKids = inner.match(/\n  (\.page\.result-page \[data-testid="e158-fold-once"\] \.ks-tarot-frame,\n  \.page\.result-page \[data-testid="e158-fold-once"\] \[data-testid="e156-scene-switch"\]) \{\n([^}]*)\n  \}/);
  assert.ok(tarotKids && /width:\s*100%/.test(tarotKids[2]) && /box-sizing:\s*border-box/.test(tarotKids[2]), '洞察展开区内塔罗底牌框 / 场景切换须满宽承接（width 100% + border-box）');
  // 居中小胶囊不拉伸
  const small = inner.match(/\n  (\.page\.result-page \[data-testid="e1708-manage-subscription"\] button,\n  \.page\.result-page \[data-testid="soul-chronicle-card"\] \.ks-chronicle-cta) \{([^}]*)\}/);
  assert.ok(small && /width:\s*auto/.test(small[2]) && /margin-left:\s*auto/.test(small[2]), '「✦ 管理订阅」/ 灵魂成长 CTA 须保持居中自适应（width: auto + margin auto）');
  // 严禁负 transform / 100vw
  assert.equal(/translate[XY]?\(|100vw/.test(inner.replace(/\/\*[\s\S]*?\*\//g, '')), false, '严禁负 transform / 100vw');
});

/* ── ③ 作用域隔离 + 桌面端回归 ───────────────────────────────────────── */
test('E191-③ 作用域隔离：E191 块内全部选择器锁死 .page.result-page / .app:has(> .page.result-page)；无桌面端（min-width: 768px）覆写；E190 已验证规则零回归', () => {
  const inner = e191();
  const sel = selectorsOf(inner);
  assert.ok(sel.length >= 10, `选择器提取失败（${sel.length}）`);
  for (const s of sel) assert.ok(/^\.page\.result-page\b/.test(s) || /^\.app:has\(> \.page\.result-page\)( > \[data-testid="e1637-login-pill"\]\[data-state\])?$/.test(s), `选择器越出 /result 作用域：${s}`);
  assert.equal(/@media \(min-width: 768px\)/.test(inner), false, 'E191 块不得含桌面端覆写');
  // E190 塔罗方块上下留白与最外框贴边规则零回归
  const tf = CSS.match(/\n\.ks-tarot-frame \{([^}]*)\}/);
  assert.ok(tf && /margin-top:\s*8px/.test(tf[1]) && /margin-bottom:\s*16px/.test(tf[1]), 'E190 塔罗方块上下留白（8 / 16）零回归');
  assert.ok(CSS.includes('.page { width: 100%; max-width: 420px; position: relative; }'), '桌面端 .page 420px 居中规则零改动');
  assert.ok(CSS.includes('.app { display: flex; justify-content: center; padding: 24px 16px 60px; min-height: 100vh; }'), '.app 居中布局基础规则零改动');
  // E189 折叠条右侧胶囊不折行规则零回归
  const ro = CSS.match(/\n\.ks-e158-bar-reopen \{([^}]*)\}/);
  assert.ok(ro && /flex-shrink:\s*0/.test(ro[1]) && /white-space:\s*nowrap/.test(ro[1]), 'E189 右侧胶囊 flex-shrink: 0 + nowrap 零回归');
});

/* ── ④ 禁区零改动守卫 + 链段接入 ────────────────────────────────────── */
test('E191-④ 禁区零改动守卫：后端 / FamiliarChatSheet.tsx / WealthReportPage.tsx / WealthPage.tsx / styles / index.css / lib / 组件目录按 d3915ca..HEAD 零字节改动；业务改动仅限 App.css；链段 134', () => {
  const FORBIDDEN = ['companion', 'server.js', 'api', 'billing', 'lib', 'db', 'web/src/App.tsx', 'web/src/components', 'web/src/pages', 'web/src/styles', 'web/src/index.css', 'web/src/lib'];
  assert.equal(rg(...FORBIDDEN).trim(), '', `禁区在 ${BASE}..${END} 须零字节改动`);
  const changed = names().split('\n').map((s) => s.trim()).filter(Boolean)
    .filter((p) => !p.startsWith('web/dist/') && !p.startsWith('test/') && p !== 'package.json');
  assert.deepEqual(changed.filter((p) => p !== 'web/src/App.css'), [], `业务改动仅限 web/src/App.css：${changed.join(',')}`);
  assert.ok(numLines(rg('web/src/App.css')) <= 70, `App.css 改动须 ≤70 行（实为 ${numLines(rg('web/src/App.css'))}）`);
  const PKG = JSON.parse(read('package.json'));
  const fast = PKG.scripts['test:fast'], astro = PKG.scripts['test:astro'];
  const TAIL = 'test/audit-e190-tarot-shift-and-mobile-fullbleed.test.mjs ' + SELF;
  assert.equal(fast.split(TAIL).length, 2, 'test:fast 须接入且仅接入一次（续接 e190 同一末段）');
  assert.equal(astro.split(TAIL).length, 2, 'test:astro 须接入且仅接入一次（续接 e190 同一末段）');
  assert.equal(astro.split('&&').length, 134, 'test:astro 链段数须保持 134');
});
