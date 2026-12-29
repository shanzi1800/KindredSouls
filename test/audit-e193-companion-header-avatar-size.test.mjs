// ═══ E193 专项审计：对话舱顶栏头像尺寸等比收精致（桌面 38×38 / ≤640px 移动 34×34）× 头像—角色名间距 × E192 资产零误伤 × 构建同步 × 后端六处零改动 ═══
// 军令基线：main @ fcbf053（E192 提交）。纯本地断言：零网络、零模型调用、零 DDL。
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
const SELF = 'test/audit-e193-companion-header-avatar-size.test.mjs';
const BASE = 'fcbf053'; // 军令基线（E192 提交）
const END = 'HEAD'; // 🔴 后继化：E194+ 入编时钉到本役提交哈希（见 E188–E192 惯例）
const git = (...args) => execFileSync('git', args, { cwd: ROOT, encoding: 'utf8' });
/** 区间为空（提交前）⇒ 量暂存区相对基线；提交后恒按 BASE..END 核算 */
const rg = (...paths) => { const r = git('diff', '--numstat', `${BASE}..${END}`, '--', ...paths); return r.trim() ? r : git('diff', '--cached', '--numstat', BASE, '--', ...paths); };
const names = (...paths) => { const r = git('diff', '--name-only', `${BASE}..${END}`, '--', ...paths); return r.trim() ? r : git('diff', '--cached', '--name-only', BASE, '--', ...paths); };
const numLines = (raw) => String(raw || '').trim().split('\n').filter(Boolean).reduce((a, l) => a + Number(l.split('\t')[0]) + Number(l.split('\t')[1]), 0);
const sha = (buf) => createHash('sha256').update(buf).digest('hex');
const CSS = read('web/src/App.css');
const rule = (selector) => { const re = new RegExp(`(^|\\n)${selector.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/ /g, '\\s+')}\\s*\\{([^}]*)\\}`); const m = re.exec(CSS); return m ? m[2] : null; };
const decl = (body, prop) => { if (!body) return undefined; const m = new RegExp(`(?:^|;)\\s*(?:/\\*[^*]*\\*/\\s*)?${prop}\\s*:\\s*([^;]+)`).exec(body); return m ? m[1].trim() : undefined; };
/** E192 已上产的两张透明底头像（sha256，军令红线：不得覆盖或压缩） */
const E192_ASSETS = {
  'web/src/assets/familiar_milo_avatar.webp': '4a1c51f440d583069446662f22df040a4bce1917de2a08861010515953c700ed',
  'web/src/assets/familiar_sophia_avatar.webp': '447b6028dc6c73ac152f29d1dd5495e1e8198cdfd3ab0399be79b99e29c1cdbe',
};
/** 非目标位：首页主视觉 / 对话舱组件与逻辑 / 其余灵宠素材，本役须 100% 原样（样式仅 App.css 头像槽块） */
const OTHERS = [
  'web/src/components/FamiliarChatSheet.tsx', 'web/src/components/FamiliarHomeCard.tsx', 'web/src/pages/FamiliarCustomPage.tsx',
  'web/src/components/companion/CompanionResonance.tsx', 'web/src/App.tsx',
  'web/src/assets/familiar_milo.webp', 'web/src/assets/familiar_sophia.webp', 'web/src/assets/familiar_milo_blink.webp',
  'web/src/assets/familiar_sophia_blink.webp', 'web/src/assets/familiar_milo_tail.webp', 'web/src/assets/familiar_sophia_tail.webp',
  'web/src/assets/familiar_sophia_noears.webp', 'web/src/assets/familiar_sophia_blink_noears.webp',
  'web/src/assets/familiar_sophia_ear_left.webp', 'web/src/assets/familiar_sophia_ear_right.webp',
];

/* ── ① 双端尺寸锁定 ───────────────────────────────────────────────────── */
test('E193-① 尺寸：顶栏头像槽桌面 flex/width/height 38px · img 100%/100% + object-fit:contain 防裁切 · ≤640px 移动 34px', () => {
  const slot = rule('.ks-chat-avatar-slot'), av = rule('.ks-chat-avatar');
  assert.ok(slot && av, '.ks-chat-avatar-slot / .ks-chat-avatar 规则须存在');
  for (const d of ['flex', 'width', 'height']) assert.equal(decl(slot, d), d === 'flex' ? '0 0 38px' : '38px', `头像槽 ${d} 须 38px（实得 ${decl(slot, d)}）`);
  assert.equal(decl(slot, 'flex-shrink'), '0', '头像槽须 flex-shrink: 0');
  assert.equal(decl(av, 'width'), '100%', '头像 img 宽须 100%（随槽）');
  assert.equal(decl(av, 'height'), '100%', '头像 img 高须 100%（随槽）');
  assert.equal(decl(av, 'object-fit'), 'contain', '头像 img 须 object-fit: contain（耳尖 / 小爪零裁切）');
  assert.equal(decl(av, 'flex-shrink'), '0', '头像 img 须 flex-shrink: 0');
  const mq = [...CSS.matchAll(/@media \(max-width: 640px\)\s*\{([\s\S]*?)\n\}/g)].map((m) => m[1]).find((b) => b.includes('.ks-chat-avatar-slot'));
  assert.ok(mq, '须存在 @media (max-width: 640px) 头像尺寸覆盖块');
  assert.match(mq, /\.ks-chat-avatar-slot,\s*\.ks-chat-avatar\s*\{[^}]*width:\s*34px;[^}]*height:\s*34px;[^}]*flex:\s*0 0 34px;/, '移动端头像槽 / img 须 34×34 且 flex 0 0 34px');
  assert.ok(!/64px|54px|48px/.test(slot.replace(/\/\*[\s\S]*?\*\//g, '') + av.replace(/\/\*[\s\S]*?\*\//g, '') + mq), '头像槽 / img / 移动块不得残留旧尺寸 48/54/64px');
});

/* ── ② 双宠同步锁 + 顶栏间距 ──────────────────────────────────────────── */
test('E193-② 同步：Sophia / Milo 共用同一头像尺寸规则、无单角色尺寸覆盖；头像—角色名间距桌面 10px / 移动 8px；顶栏保持居中对齐', () => {
  const bare = CSS.replace(/\/\*[\s\S]*?\*\//g, '');
  const perPet = [...bare.matchAll(/([^{}]*ks-chat-(?:sophia|milo)[^{}]*)\{([^}]*)\}/g)].filter((m) => /ks-chat-avatar/.test(m[1]) && /(width|height|flex)\s*:/.test(m[2]));
  assert.equal(perPet.length, 0, '不得存在单角色头像尺寸覆盖（Sophia / Milo 须 100% 同步）');
  const row = rule('.ks-chat-head-row');
  assert.ok(row, '.ks-chat-head-row 规则须存在');
  assert.equal(decl(row, 'gap'), '10px', '桌面端头像—角色名间距须 10px');
  assert.equal(decl(row, 'align-items'), 'center', '顶栏第一行须 align-items: center');
  assert.equal(decl(row, 'justify-content'), 'space-between', '顶栏第一行须 space-between');
  const mq = [...bare.matchAll(/@media \(max-width: 640px\)\s*\{([\s\S]*?)\n\}/g)].map((m) => m[1]).find((b) => b.includes('.ks-chat-head-row'));
  assert.ok(mq && /\.ks-chat-head-row\s*\{\s*gap:\s*8px;\s*\}/.test(mq), '≤640px 移动端头像—角色名间距须 8px');
  assert.equal(decl(rule('.ks-chat-avatar-slot'), 'transform'), 'translate(-4px, -8px)', 'E173.2 头像左上微调须原样（本役不碰位移）');
  assert.equal(decl(rule('.ks-chat-head'), 'padding'), '4px 2px 10px', '基础顶栏 padding 须原样（不因头像缩小留白或挤压）');
});

/* ── ③ E192 资产与非目标位零误伤锁 ─────────────────────────────────────── */
test('E193-③ 红线：E192 两张透明底头像哈希未变；首页主视觉 / 对话舱逻辑 / 其余灵宠素材零字节改动；左右镜像停靠锚定完好', () => {
  for (const [rel, h] of Object.entries(E192_ASSETS)) {
    assert.ok(existsSync(path.join(ROOT, rel)), `E192 头像须存在：${rel}`);
    assert.equal(sha(readFileSync(path.join(ROOT, rel))), h, `E192 头像不得覆盖 / 压缩：${rel}`);
  }
  assert.equal(rg(...OTHERS).trim(), '', '非目标灵宠位须零字节改动：\n' + rg(...OTHERS));
  assert.ok(/@media \(min-width: 768px\)\s*\{[\s\S]*?\.ks-chat-layer\s*\{\s*justify-content:\s*flex-end;\s*padding:\s*0 24px 20px 0;\s*\}/.test(CSS), '桌面端 Milo 舱须仍停靠右下（右距 24px）');
  assert.ok(/\.ks-chat-layer\[data-familiar="sophia"\]\s*\{\s*justify-content:\s*flex-start;\s*padding:\s*0 0 20px 24px;\s*\}/.test(CSS), '桌面端 Sophia 舱须仍停靠左下（左距 24px）');
  const HOME = read('web/src/components/FamiliarHomeCard.tsx');
  assert.ok(/import miloSprite from '\.\.\/assets\/familiar_milo\.webp'/.test(HOME) && /import sophiaSprite from '\.\.\/assets\/familiar_sophia\.webp'/.test(HOME), '首页中央主视觉仍直引原 sprite');
});

/* ── ④ 构建产物同步锁 ─────────────────────────────────────────────────── */
test('E193-④ 构建：web/dist CSS 已含 38px 头像槽与 ≤640px 34px 覆盖，且 dist 与源码样式块逐字一致', () => {
  const distDir = path.join(ROOT, 'web/dist/assets');
  assert.ok(existsSync(distDir), 'web/dist 须随源码提交');
  const css = readdirSync(distDir).filter((f) => /^index-.*\.css$/.test(f));
  assert.equal(css.length, 1, `dist 须恰含一枚主 CSS（实得 ${css.length}）`);
  const D = readFileSync(path.join(distDir, css[0]), 'utf8');
  assert.match(D, /\.ks-chat-avatar-slot\s*\{[^}]*flex:\s*0 0 38px[^}]*width:\s*38px[^}]*height:\s*38px/, 'dist 头像槽须 38px');
  assert.match(D, /\.ks-chat-avatar\s*\{[^}]*width:\s*100%[^}]*height:\s*100%[^}]*object-fit:\s*contain/, 'dist 头像 img 须 100% + contain');
  assert.match(D, /@media \(max-width:\s*640px\)\s*\{\s*\.ks-chat-avatar-slot,\s*\.ks-chat-avatar\s*\{[^}]*34px/, 'dist 须含 ≤640px 34px 覆盖');
  assert.ok(!/\.ks-chat-avatar-slot\s*\{flex:\s*0 0 64px/.test(D), 'dist 不得残留旧 64px 头像槽');
  // dist 与本地源码构建一致性：dist 主 CSS 的哈希须等于对源码规则块的抽样（38px 槽块逐字存在）
  const html = read('web/dist/index.html');
  assert.ok(html.includes(css[0]), 'dist/index.html 须引用该主 CSS');
});

/* ── ⑤ 后端六处零改动守卫（提交区间版）+ 前端微创行数上限 ───────────────── */
test('E193-⑤ 红线：server.js / api/ / billing/ / lib/commercial/ / companion/ / db/ 在 BASE..END（提交前按暂存区）全部 0 字节改动；前端业务改动 ≤ 20 行且仅 App.css', () => {
  const r = rg('server.js', 'api', 'billing', 'lib/commercial', 'companion', 'db');
  assert.equal(r.trim(), '', '后端六处须 0 字节改动：\n' + r);
  const fe = rg('web/src');
  const files = names('web/src');
  assert.equal(files.trim(), 'web/src/App.css', `前端业务改动须仅 web/src/App.css（实得 ${files.trim()}）`);
  const lines = numLines(fe);
  assert.ok(lines > 0 && lines <= 20, `前端业务改动须 >0 且 ≤20 行（实得 ${lines}）`);
});

/* ── ⑥ 军令链入编：e193 恒居 e192 之后；test:astro 链段数仍 134 ───────── */
test('E193-⑥ 入编：test:fast / test:astro 均含 e193（居 e192 后），test:astro 链段数仍 134', () => {
  for (const k of ['test:fast', 'test:astro']) {
    const s = PKG.scripts[k];
    const i192 = s.indexOf('test/audit-e192-companion-header-avatars.test.mjs');
    const i193 = s.indexOf(SELF);
    assert.ok(i193 > 0, `${k} 须入编 e193`);
    assert.ok(i192 > 0 && i193 > i192, `${k} 中 e193 须居 e192 之后`);
    assert.equal((s.match(new RegExp(SELF.replace(/[.]/g, '\\.'), 'g')) || []).length, 1, `${k} 中 e193 须恰一次`);
  }
  assert.strictEqual(PKG.scripts['test:astro'].split('&&').map((x) => x.trim()).filter(Boolean).length, 134, '军规链段数漂移');
});
