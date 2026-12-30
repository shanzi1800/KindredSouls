// ═══ E194 专项审计：对话舱顶栏三层垂直间距精调（名称 / 灵犀星 / 关闭键整组上移至头像腰线 × 默契行 -6px × 分割线再 -6px）× /wealth/report 邮箱胶囊对齐 /result × E192 / E193 零退化 × 构建同步 × 后端六处零改动 ═══
// 军令基线：main @ 97cb68f（E193 提交）。纯本地断言：零网络、零模型调用、零 DDL。
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync, readdirSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import path from 'node:path';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => readFileSync(path.join(ROOT, p), 'utf8');
const PKG = createRequire(import.meta.url)('../package.json');
const SELF = 'test/audit-e194-header-spacing-and-wealth-pill.test.mjs';
const BASE = '97cb68f'; // 军令基线（E193 提交）
const END = 'df25113'; // 🔴 后继化：E195-A 入编（2026-12-29）钉到本役（E194）提交哈希
const git = (...args) => execFileSync('git', args, { cwd: ROOT, encoding: 'utf8' });
/** 区间为空（提交前）⇒ 量暂存区相对基线；区间内已有提交 ⇒ 恒按 BASE..END 核算，不再回落暂存区 */
// 🛡️ E195-A 后继化（2026-12-29）：区间终点已钉哈希封箱 ⇒ 不再回落量暂存区（后续役对同路径的合法改动由各自专项审计把关）
const pick = (kind) => (...paths) => { const r = git('diff', kind, `${BASE}..${END}`, '--', ...paths); return r; };
const rg = pick('--numstat'); const names = pick('--name-only');
const numLines = (raw) => String(raw || '').trim().split('\n').filter(Boolean).reduce((a, l) => a + Number(l.split('\t')[0]) + Number(l.split('\t')[1]), 0);
const sha = (buf) => createHash('sha256').update(buf).digest('hex');
const CSS = read('web/src/App.css');
const BARE = CSS.replace(/\/\*[\s\S]*?\*\//g, '');
const rule = (selector, src = CSS) => { const re = new RegExp(`(^|\\n)${selector.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/ /g, '\\s+')}\\s*\\{([^}]*)\\}`); const m = re.exec(src); return m ? m[2] : null; };
const decl = (body, prop) => { if (!body) return undefined; const m = new RegExp(`(?:^|;)\\s*(?:/\\*[^*]*\\*/\\s*)?${prop}\\s*:\\s*([^;]+)`).exec(body); return m ? m[1].trim() : undefined; };
/** 取含某选择器的指定断点块（注释剥离后） */
const mediaBlock = (mq, mustInclude) => { const re = new RegExp(`@media \\(${mq.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\)\\s*\\{`); const out = []; let i = 0; while ((i = BARE.indexOf(`@media (${mq}) {`, i)) !== -1) { let d = 0, j = i; for (; j < BARE.length; j++) { if (BARE[j] === '{') d++; else if (BARE[j] === '}') { d--; if (d === 0) break; } } const blk = BARE.slice(i, j + 1); if (blk.includes(mustInclude)) out.push(blk.slice(blk.indexOf('{') + 1, -1)); i = j + 1; } return out; };
const px = (v) => Number.parseInt(v, 10);
/** E192 已上产的两张透明底头像（sha256，军令红线：不得覆盖或压缩） */
const E192_ASSETS = {
  'web/src/assets/familiar_milo_avatar.webp': '4a1c51f440d583069446662f22df040a4bce1917de2a08861010515953c700ed',
  'web/src/assets/familiar_sophia_avatar.webp': '447b6028dc6c73ac152f29d1dd5495e1e8198cdfd3ab0399be79b99e29c1cdbe',
};
const OTHERS = [
  'web/src/components/FamiliarChatSheet.tsx', 'web/src/components/FamiliarHomeCard.tsx', 'web/src/pages/FamiliarCustomPage.tsx',
  'web/src/components/companion/CompanionResonance.tsx', 'web/src/App.tsx', 'web/src/components/E1637LoginPill.tsx',
  'web/src/pages/WealthReportPage.tsx', 'web/src/pages/WealthPage.tsx',
  'web/src/assets/familiar_milo.webp', 'web/src/assets/familiar_sophia.webp', 'web/src/assets/familiar_milo_blink.webp',
  'web/src/assets/familiar_sophia_blink.webp', 'web/src/assets/familiar_milo_tail.webp', 'web/src/assets/familiar_sophia_tail.webp',
  'web/src/assets/familiar_sophia_noears.webp', 'web/src/assets/familiar_sophia_blink_noears.webp',
  'web/src/assets/familiar_sophia_ear_left.webp', 'web/src/assets/familiar_sophia_ear_right.webp',
];
/** 整组上移规则（三选择器共一声明块）：捕获组 1 = 声明体 */
const GROUP = /\.ks-chat-head-row > \.ks-chat-name,\s*\.ks-chat-head-row > \.ks-chat-star,\s*\.ks-chat-head-row > \.ks-chat-close\s*\{([^}]*)\}/;
const SLOT_SHIFT_Y = 8; // E173.2 头像槽既有上移（军令红线：零改动）

/* ── ① 顶栏腰线对齐锁 ───────────────────────────────────────────────────── */
test('E194-① 顶栏腰线对齐：名称 / ✦ 灵犀星胶囊 / ✕ 关闭键整组同一规则上移 7px（不在任何断点内 ⇒ 双端同步；无单角色分叉 ⇒ 双宠同步）；按头像槽 38 / 34 与 E173.2 -8px 偏移推算，中线落在头像矩形 0.50～0.55 腰线', () => {
  const m = GROUP.exec(BARE); const body = m ? m[1] : null; const bodies = [body, body, body];
  assert.ok(body, '整组上移规则须同时覆盖 名称 / 灵犀星 / 关闭键 三者');
  assert.equal(decl(bodies[0], 'position'), 'relative', '须 position: relative（不占文档流，顶栏行高零扰动）');
  assert.equal(decl(bodies[0], 'top'), '-7px', '上移量须 -7px');
  assert.equal((decl(bodies[0], 'top') || '').includes('translate'), false, '整组上移不得用 transform');
  // 规则须位于任何 @media 之外（双端同步）：断点块内规则均缩进书写，顶格书写即不在断点块内
  const at = BARE.indexOf('.ks-chat-head-row > .ks-chat-name');
  assert.ok(at > 0, '整组上移规则须存在于注释剥离后的样式表');
  const lineStart = BARE.lastIndexOf('\n', at) + 1;
  assert.equal(BARE.slice(lineStart, at), '', '整组上移规则须顶格书写（不在 @media 断点块内 ⇒ 桌面 + 移动同步生效）');
  assert.equal((BARE.match(/\.ks-chat-head-row > \.ks-chat-name,/g) || []).length, 1, '整组上移规则须恰一处');
  // 无单角色分叉
  const perPet = [...BARE.matchAll(/([^{}]*ks-chat-(?:sophia|milo)[^{}]*)\{([^}]*)\}/g)].filter((m) => /ks-chat-(name|star|close|head-row)/.test(m[1]));
  assert.equal(perPet.length, 0, '不得存在单角色的名称 / 灵犀星 / 关闭键位移覆盖（Sophia / Milo 须 100% 同步）');
  // 顶栏第一行仍居中对齐（整组上移叠加在居中之上）
  const row = rule('.ks-chat-head-row');
  assert.equal(decl(row, 'align-items'), 'center', '顶栏第一行须 align-items: center');
  assert.equal(decl(rule('.ks-chat-avatar-slot'), 'transform'), `translate(-4px, -${SLOT_SHIFT_Y}px)`, 'E173.2 头像槽 -4 / -8 偏移须原样（本役不碰头像）');
  // 几何推算：行内居中 ⇒ 名称中线 = 行中线；头像中线 = 行中线 − 8；上移 7 ⇒ 名称中线 − 头像顶 = h/2 + 1
  for (const [label, h] of [['桌面', px(decl(rule('.ks-chat-avatar-slot'), 'height'))], ['移动', 34]]) {
    assert.equal(Number.isFinite(h) && h > 0, true, `${label} 头像高度须可解析`);
    const ratio = 0.5 + (SLOT_SHIFT_Y - 7) / h;
    assert.ok(ratio >= 0.5 && ratio <= 0.55, `${label} 名称中线须落在头像矩形 0.50～0.55 腰线（推算 ${ratio.toFixed(3)}）`);
  }
  const mq = [...BARE.matchAll(/@media \(max-width: 640px\)\s*\{([\s\S]*?)\n\}/g)].map((m) => m[1]).find((b) => b.includes('.ks-chat-avatar-slot'));
  assert.ok(mq && /height:\s*34px/.test(mq), 'E193 移动端 34px 头像须原样（腰线推算前提）');
});

/* ── ② 双阶 6px 收缩 + 防假位移锁 ──────────────────────────────────────── */
test('E194-② 双阶收缩：767px 移动块与 768px 桌面块内 默契行 margin-top -10px（-4 → -10）+ 顶栏 padding-bottom 0px（6 → 0）⇒ 默契行 -6px、分割线及其下累计 -12px；全程文档流间距，零 translateY', () => {
  for (const [label, mq] of [['移动', 'max-width: 767px'], ['桌面', 'min-width: 768px']]) {
    const blk = mediaBlock(mq, '.ks-chat-status').find((b) => b.includes('.ks-chat-head'));
    assert.ok(blk, `${label}端须存在含默契行与顶栏的断点块`);
    const st = /\.ks-chat-status\s*\{([^}]*)\}/.exec(blk); const hd = /\.ks-chat-head\s*\{([^}]*)\}/.exec(blk);
    assert.ok(st && hd, `${label}端块内须同时含 .ks-chat-status 与 .ks-chat-head`);
    assert.equal(px(decl(st[1], 'margin-top')), -10, `${label}端默契行 margin-top 须 -10px（E173 的 -4 再收紧 6px）`);
    assert.equal(px(decl(hd[1], 'padding-bottom')), 0, `${label}端顶栏 padding-bottom 须 0px（E173 的 6 再收紧 6px ⇒ 分割线及其下累计 -12px）`);
    assert.equal(/\.ks-chat-(status|flow|head)\s*\{[^}]*translate/.test(blk), false, `${label}端严禁对默契行 / 顶栏 / 消息区使用 transform 位移（底部会留空洞）`);
  }
  // 基础规则零改动：默契行基础规则无 margin-top（只在断点块内覆盖）；顶栏基础 padding 简写与 gap 原样
  assert.equal(decl(rule('.ks-chat-status'), 'margin-top'), undefined, '默契行基础规则不得含 margin-top');
  assert.equal(decl(rule('.ks-chat-head'), 'padding'), '4px 2px 10px', '基础顶栏 padding 简写须原样（只在断点块内覆盖 padding-bottom）');
  assert.equal(decl(rule('.ks-chat-head'), 'gap'), '3px', '基础顶栏 gap 须 3px');
  assert.match(decl(rule('.ks-chat-head'), 'border-bottom') || '', /1px solid/, '分割横线 border-bottom 须保留');
  // 防假位移：全表不得对默契行 / 消息区使用 transform；消息区不得被负 margin 硬拽
  for (const sel of ['.ks-chat-status', '.ks-chat-flow']) {
    const all = [...BARE.matchAll(new RegExp(`(?:^|\\n)${sel.replace(/\./g, '\\.')}\\s*\\{([^}]*)\\}`, 'g'))].map((m) => m[1]);
    assert.ok(all.length >= 1, `${sel} 规则须存在`);
    for (const b of all) {
      assert.equal(/translate[XY]?\s*\(/.test(b), false, `${sel} 不得使用 transform 位移（文档流间距才不会留空洞）`);
      if (sel === '.ks-chat-flow') assert.equal(/margin(-top)?:\s*-/.test(b), false, '消息区不得被负 margin 硬拽（须由 flex:1 自然吃进）');
    }
  }
  // 消息区 flex:1 自然吃进 12px：flow 基础规则 flex:1 1 auto 原样
  assert.equal(decl(rule('.ks-chat-flow'), 'flex'), '1 1 auto', '消息区须保持 flex: 1 1 auto（多出的 12px 由消息区吃进，底部贴底）');
  // 断点零泄漏：margin-top:-10px 恰在移动 / 桌面两块各出现一次，基础规则与其他断点无残留
  assert.equal((BARE.match(/\.ks-chat-status\s*\{[^}]*margin-top:\s*-10px/g) || []).length, 2, 'margin-top:-10px 须恰在移动 / 桌面两块各出现一次');
  assert.equal(/\.ks-chat-status\s*\{[^}]*margin-top:\s*-4px/.test(BARE), false, '旧 -4px 默契行间距须全部退役');
});

/* ── ③ 邮箱胶囊同源对齐锁 ─────────────────────────────────────────────── */
test('E194-③ 邮箱胶囊同源：/wealth/report（.app:has(> .ks-foreground)）移动端规则与 /result（E191 ①）声明逐字相同；仅限 ≤767px；/result 规则与行内锚位零改动', () => {
  const w = /\n  \.app:has\(> \.ks-foreground\) > \[data-testid="e1637-login-pill"\]\[data-state\] \{([^}]*)\}/.exec(CSS);
  const r = /\n  \.app:has\(> \.page\.result-page\) > \[data-testid="e1637-login-pill"\]\[data-state\] \{([^}]*)\}/.exec(CSS);
  assert.ok(w, '/wealth/report 邮箱胶囊规则缺失');
  assert.ok(r, '/result 邮箱胶囊基准规则（E191 ①）缺失');
  const norm = (b) => b.replace(/\/\*[\s\S]*?\*\//g, '').split(';').map((x) => x.trim().replace(/\s+/g, ' ')).filter(Boolean).sort().join(';');
  assert.equal(norm(w[1]), norm(r[1]), '/wealth/report 与 /result 的邮箱胶囊定位声明须逐字相同（同一 top / right 基准，误差 0）');
  assert.ok(/top:\s*calc\(10px \+ env\(safe-area-inset-top, 0px\)\) !important;/.test(w[1]), 'top 须 10px + safe-top 且 !important 覆盖行内样式');
  assert.ok(/right:\s*calc\(12px \+ env\(safe-area-inset-right, 0px\)\) !important;/.test(w[1]), 'right 须 12px + safe-right（与喇叭 left 对称）');
  assert.equal(/(^|[\s;])(left|bottom|width|height|font-size|transform):/.test(w[1]), false, '胶囊仅调 top / right（尺寸由同一组件同一样式承载，不得另改）');
  // 作用域真源：.ks-foreground 作为 .app 直接子节点仅由 WealthReportPage 四态根容器产出
  const WRP = read('web/src/pages/WealthReportPage.tsx');
  assert.ok(/className="ks-ambient-scope ks-foreground"/.test(WRP) && (WRP.match(/<div className="ks-foreground"/g) || []).length >= 3, 'WealthReportPage 须仍以 .ks-foreground 为四态根容器（作用域前提）');
  assert.equal(/<div className="ks-foreground"/.test(read('web/src/App.tsx')), false, '.app 直接子节点不得在 App.tsx 内另挂 .ks-foreground（作用域唯一真源 = WealthReportPage）');
  // 断点：规则须位于 max-width: 767px 块内；桌面端无覆盖
  const at = BARE.indexOf('.app:has(> .ks-foreground) > [data-testid="e1637-login-pill"]');
  const lineStart = BARE.lastIndexOf('\n', at) + 1;
  assert.ok(BARE.slice(lineStart, at).startsWith('  '), '财富页胶囊规则须写在断点块内');
  const head = BARE.slice(0, at); const lastMedia = head.lastIndexOf('@media (max-width: 767px) {'); const lastMin = head.lastIndexOf('@media (min-width: 768px) {');
  assert.ok(lastMedia > lastMin, '财富页胶囊规则须限定 @media (max-width: 767px)（桌面端行内 24 / 28 不动）');
  assert.equal(/\.ks-foreground[^\{]*\{[^}]*e1637/.test(BARE), false, '不得存在桌面端财富页胶囊覆盖');
  // /result 基准与行内锚位零改动
  const PILL = read('web/src/components/E1637LoginPill.tsx');
  assert.equal((PILL.match(/top: inline \? undefined : 24, right: inline \? undefined : 28/g) || []).length, 2, 'E1637LoginPill 行内锚位（24 / 28）须恰两处、零改动');
  const sw = /\n\.ks-bgm-switch \{([^}]*)\}/.exec(CSS);
  assert.ok(sw && /top:\s*calc\(10px \+ env\(safe-area-inset-top, 0px\)\);/.test(sw[1]) && /left:\s*calc\(12px \+ env\(safe-area-inset-left, 0px\)\);/.test(sw[1]), '喇叭胶囊真源须原样');
});

/* ── ④ E192 / E193 非目标零退化锁 ──────────────────────────────────────── */
test('E194-④ 红线：E192 两张头像哈希未变；E193 38 / 34 头像尺寸原样；首页中央主视觉 / 对话舱组件 / 财富页组件 / 其余灵宠素材零字节改动；左右镜像停靠锚定完好', () => {
  for (const [rel, h] of Object.entries(E192_ASSETS)) {
    assert.ok(existsSync(path.join(ROOT, rel)), `E192 头像须存在：${rel}`);
    assert.equal(sha(readFileSync(path.join(ROOT, rel))), h, `E192 头像不得覆盖 / 压缩：${rel}`);
  }
  assert.equal(rg(...OTHERS).trim(), '', '非目标位须零字节改动：\n' + rg(...OTHERS));
  const slot = rule('.ks-chat-avatar-slot');
  assert.equal(decl(slot, 'flex'), '0 0 38px', 'E193 桌面头像槽 38px 须原样');
  assert.equal(decl(slot, 'width'), '38px'); assert.equal(decl(slot, 'height'), '38px');
  assert.equal(decl(rule('.ks-chat-avatar'), 'object-fit'), 'contain', '头像 object-fit: contain 须原样');
  const mq = [...CSS.replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/@media \(max-width: 640px\)\s*\{([\s\S]*?)\n\}/g)].map((m) => m[1]).find((b) => b.includes('.ks-chat-avatar-slot'));
  assert.ok(mq && /\.ks-chat-avatar-slot,\s*\.ks-chat-avatar\s*\{\s*width:\s*34px;\s*height:\s*34px;\s*flex:\s*0 0 34px;\s*\}/.test(mq), 'E193 ≤640px 34px 头像须原样');
  assert.ok(/@media \(min-width: 768px\)\s*\{[\s\S]*?\.ks-chat-layer\s*\{\s*justify-content:\s*flex-end;\s*padding:\s*0 24px 20px 0;\s*\}/.test(CSS), '桌面端 Milo 舱须仍停靠右下（右距 24px）');
  assert.ok(/\.ks-chat-layer\[data-familiar="sophia"\]\s*\{\s*justify-content:\s*flex-start;\s*padding:\s*0 0 20px 24px;\s*\}/.test(CSS), '桌面端 Sophia 舱须仍停靠左下（左距 24px）');
  const HOME = read('web/src/components/FamiliarHomeCard.tsx');
  assert.ok(/import miloSprite from '\.\.\/assets\/familiar_milo\.webp'/.test(HOME) && /import sophiaSprite from '\.\.\/assets\/familiar_sophia\.webp'/.test(HOME), '首页中央主视觉仍直引原 sprite');
});

/* ── ⑤ 构建产物同步锁 ─────────────────────────────────────────────────── */
test('E194-⑤ 构建：web/dist 主 CSS 已含整组上移、双阶收缩与财富页胶囊规则，且与源码对应规则块一致', () => {
  const distDir = path.join(ROOT, 'web/dist/assets');
  assert.ok(existsSync(distDir), 'web/dist 须随源码提交');
  const css = readdirSync(distDir).filter((f) => /^index-.*\.css$/.test(f));
  assert.equal(css.length, 1, `dist 须恰含一枚主 CSS（实得 ${css.length}）`);
  const D = readFileSync(path.join(distDir, css[0]), 'utf8');
  const g = (GROUP.exec(D) || [])[1];
  assert.ok(g && /position:\s*relative/.test(g) && /top:\s*-7px/.test(g), 'dist 须含整组上移规则（relative / -7px）');
  assert.equal((D.match(/\.ks-chat-status\s*\{\s*margin-top:\s*-10px;/g) || []).length, 2, 'dist 须含移动 + 桌面两处默契行 -10px');
  assert.equal((D.match(/\.ks-chat-head\s*\{[^}]*padding-bottom:\s*0px;/g) || []).length, 2, 'dist 须含移动 + 桌面两处顶栏 padding-bottom 0');
  assert.equal(/\.ks-chat-status\s*\{\s*margin-top:\s*-4px;/.test(D), false, 'dist 不得残留旧 -4px 默契行间距');
  const w = /\.app:has\(> \.ks-foreground\) > \[data-testid="e1637-login-pill"\]\[data-state\]\s*\{([^}]*)\}/.exec(D);
  assert.ok(w && /top:\s*calc\(10px \+ env\(safe-area-inset-top, 0px\)\) !important;/.test(w[1]) && /right:\s*calc\(12px \+ env\(safe-area-inset-right, 0px\)\) !important;/.test(w[1]), 'dist 须含财富页邮箱胶囊对齐规则');
  assert.match(D, /\.ks-chat-avatar-slot\s*\{[^}]*flex:\s*0 0 38px/, 'dist 头像槽仍 38px（E193 零回归）');
  assert.ok(read('web/dist/index.html').includes(css[0]), 'dist/index.html 须引用该主 CSS');
});

/* ── ⑥ 后端六处零改动守卫（提交区间版）+ 入编 ─────────────────────────── */
test('E194-⑥ 红线：server.js / api/ / billing/ / lib/commercial/ / companion/ / db/ 在 BASE..END（提交前按暂存区）全部 0 字节改动；前端业务改动仅 App.css', () => {
  const r = rg('server.js', 'api', 'billing', 'lib/commercial', 'companion', 'db');
  assert.equal(r.trim(), '', '后端六处须 0 字节改动：\n' + r);
  const files = names('web/src');
  assert.equal(files.trim(), 'web/src/App.css', `前端业务改动须仅 web/src/App.css（实得 ${files.trim()}）`);
  assert.ok(numLines(rg('web/src')) > 0, 'web/src/App.css 须有实际改动');
});

test('E194-⑦ 入编：test:fast / test:astro 均含 e194（居 e193 后），test:astro 链段数仍 134', () => {
  for (const k of ['test:fast', 'test:astro']) {
    const s = PKG.scripts[k];
    const i193 = s.indexOf('test/audit-e193-companion-header-avatar-size.test.mjs');
    const i194 = s.indexOf(SELF);
    assert.ok(i194 > 0, `${k} 须入编 e194`);
    assert.ok(i193 > 0 && i194 > i193, `${k} 中 e194 须居 e193 之后`);
    assert.equal((s.match(new RegExp(SELF.replace(/[.]/g, '\\.'), 'g')) || []).length, 1, `${k} 中 e194 须恰一次`);
  }
  assert.strictEqual(PKG.scripts['test:astro'].split('&&').map((x) => x.trim()).filter(Boolean).length, 134, '军规链段数漂移');
});
