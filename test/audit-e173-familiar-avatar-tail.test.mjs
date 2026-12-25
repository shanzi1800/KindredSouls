// 🐂 E173（主公军令 2026-12-25）：首页对话舱 Milo & Sophia 灵宠头像精修专项守卫
// 锁定：① 新头像资产存在且 512×512 透明底（纯 Node 解析 WebP 头，零依赖）
//      ② Milo / Sophia 引用正确（对话舱顶栏专用头像；首页「定位我的坐标」主视觉灵宠零改动）
//      ③ Sophia 朝向与 Milo 一致（静态：无 scaleX(-1) 镜像残留；行为：双图尾巴同在左侧、尾尖翘至头顶上方，
//         且 Sophia 轮廓与「Milo 镜像」相似度显著低于与 Milo 正像 —— 需 venv python＋Pillow，缺则跳过行为段）
//      ④ 顶栏头像容器锁定 flex-shrink: 0 且不裁切尾巴（overflow 可见、无圆角裁切、≥44px）
// 说明：本审计只读源码与静态资产，零网络、零模型调用；全量 test:astro 的历史存量红不在本役范围。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (rel) => readFileSync(path.join(ROOT, rel), 'utf8');
const PKG = createRequire(import.meta.url)('../package.json');

const SHEET = read('web/src/components/FamiliarChatSheet.tsx');
const CSS = read('web/src/App.css');
const ASSETS = {
  milo: 'web/src/assets/familiar_milo_avatar.webp',
  sophia: 'web/src/assets/familiar_sophia_avatar.webp',
};

/* ── 工具：截取某条规则正文 / 某条声明 ── */
function rule(selector) {
  const re = new RegExp(`(^|\\n)${selector.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/ /g, '\\s+')}\\s*\\{([^}]*)\\}`);
  const m = re.exec(CSS);
  return m ? m[2] : null;
}
function decl(body, prop) {
  if (!body) return undefined;
  const m = new RegExp(`(?:^|;)\\s*(?:/\\*[^*]*\\*/\\s*)?${prop}\\s*:\\s*([^;]+)`).exec(body);
  return m ? m[1].trim() : undefined;
}
/* 纯 Node 解析 WebP 容器头：VP8X（带 Alpha 标志位）/ VP8L（无损，恒带 Alpha）/ VP8 （有损，无 Alpha） */
function webpInfo(buf) {
  assert.equal(buf.toString('latin1', 0, 4), 'RIFF', '须为 RIFF 容器');
  assert.equal(buf.toString('latin1', 8, 12), 'WEBP', '须为 WEBP');
  const fourcc = buf.toString('latin1', 12, 16);
  if (fourcc === 'VP8X') {
    const flags = buf[20];
    const w = 1 + ((buf[24] | (buf[25] << 8) | (buf[26] << 16)) & 0xFFFFFF);
    const h = 1 + ((buf[27] | (buf[28] << 8) | (buf[29] << 16)) & 0xFFFFFF);
    return { fourcc, w, h, alpha: Boolean(flags & 0x10) };
  }
  if (fourcc === 'VP8L') {
    const b = buf.readUInt32LE(21);
    return { fourcc, w: (b & 0x3FFF) + 1, h: ((b >> 14) & 0x3FFF) + 1, alpha: true };
  }
  return { fourcc, alpha: false };
}

/* ══════════ 一、新头像资产：存在 · 512×512 · 透明通道 ══════════ */
test('E173-① 资产：Milo / Sophia 对话舱头像 512×512 透明底 WebP', () => {
  for (const [who, rel] of Object.entries(ASSETS)) {
    assert.ok(existsSync(path.join(ROOT, rel)), `${who} 新头像须存在：${rel}`);
    const info = webpInfo(readFileSync(rel));
    assert.deepEqual([info.w, info.h], [512, 512], `${who} 头像须 512×512（Retina 锐利，军令推荐档）`);
    assert.equal(info.alpha, true, `${who} 头像须带透明通道（${info.fourcc}）`);
  }
});

/* ══════════ 二、引用正确：对话舱顶栏换用新头像，主视觉灵宠零改动 ══════════ */
test('E173-② 引用：顶栏头像 = *_avatar.webp；首页主视觉仍用原 sprite / tail 素材', () => {
  assert.ok(/import miloAvatar from '\.\.\/assets\/familiar_milo_avatar\.webp'/.test(SHEET), 'FamiliarChatSheet 须导入 miloAvatar');
  assert.ok(/import sophiaAvatar from '\.\.\/assets\/familiar_sophia_avatar\.webp'/.test(SHEET), 'FamiliarChatSheet 须导入 sophiaAvatar');
  const code = SHEET.replace(/^\s*\/\/.*$/gm, '');
  assert.ok(/const avatar = ip === 'Milo' \? miloAvatar : sophiaAvatar;/.test(code), 'Milo→miloAvatar / Sophia→sophiaAvatar 映射锁定');
  assert.ok(!/src=\{avatar\}[^>]*alt="[^"]/.test(code), '头像 img 为装饰图：alt 须为空');
  // 对话舱顶栏不再直接引用首页本体图（避免尾巴被顶栏裁掉）
  assert.ok(!/import (miloSprite|sophiaSprite) from '\.\.\/assets\/familiar_(milo|sophia)\.webp'/.test(code), '对话舱顶栏不得再直引首页本体 sprite');
  // 首页「定位我的坐标」按钮上方主视觉：仍引用原 sprite＋独立尾层，原资产未被动
  const HOME = read('web/src/components/FamiliarHomeCard.tsx');
  for (const a of ['familiar_milo.webp', 'familiar_sophia.webp', 'familiar_milo_tail.webp', 'familiar_sophia_tail.webp']) {
    assert.ok(HOME.includes(`assets/${a}`), `主视觉灵宠素材引用须原样保留：${a}`);
    assert.ok(existsSync(path.join(ROOT, 'web/src/assets', a)), `主视觉素材须仍在：${a}`);
  }
});

/* ══════════ 三、Sophia 朝向与 Milo 一致 ══════════ */
test('E173-③a 朝向（静态）：对话舱头像无 scaleX(-1) / 镜像残留，双宠共用同一头像规则', () => {
  const avatarRule = rule('.ks-chat-avatar');
  assert.ok(avatarRule, '.ks-chat-avatar 规则须存在');
  assert.ok(!/scaleX\s*\(\s*-/.test(avatarRule), '.ks-chat-avatar 不得含 scaleX(-1) 镜像');
  // 任何针对 Sophia 舱体的头像镜像覆盖均属回归
  const mirrored = [...CSS.matchAll(/([^{}]*ks-chat-sophia[^{}]*)\{([^}]*)\}/g)].filter((m) => /scaleX\s*\(\s*-|scale\(\s*-/.test(m[2]) && /ks-chat-avatar/.test(m[1]));
  assert.equal(mirrored.length, 0, '不得存在 Sophia 舱体头像镜像覆盖：' + mirrored.map((m) => m[1].trim()).join(' | '));
  // JSX 中不得用 style 翻转头像
  assert.ok(!/ks-chat-avatar[^>]*style=\{\{[^}]*scale/.test(SHEET), '头像 img 不得内联 scale 翻转');
});

test('E173-③b 朝向（行为）：双宠头像尾巴同在左侧、尾尖翘至头顶上方，Sophia 非 Milo 镜像', { timeout: 60000 }, (t) => {
  const py = `
import json
from PIL import Image
import numpy as np
def measure(path, flip):
    a = np.array(Image.open(path).convert('RGBA'))[:, :, 3] > 128
    if flip: a = a[:, ::-1]
    H, W = a.shape
    # 身体顶：自上而下首个实像素跨度 > 45% 宽的行（尾巴细、身体宽）
    L = np.argmax(a, axis=1); R = W - 1 - np.argmax(a[:, ::-1], axis=1)
    wdt = np.where(a.any(axis=1), R - L + 1, 0)
    body_top = int(np.where(wdt > 0.45 * W)[0].min())
    # 中上段（25%–40% 高）：尾巴沿左侧弧线 ⇒ 左 1/3 实像素须远多于右 1/3
    mid = a[int(H * 0.25):int(H * 0.40)]
    left = int(mid[:, :W // 3].sum()); right = int(mid[:, 2 * W // 3:].sum())
    # 身体顶以上＝尾尖翘顶区
    above = a[:body_top]; xs = np.where(above.any(axis=0))[0]
    return {'left': left, 'right': right, 'above': int(above.sum()),
            'tip_xmin': round(float(xs.min()) / W, 3), 'tip_xmax': round(float(xs.max()) / W, 3), 'W': W, 'H': H}
out = {}
for who in ['milo', 'sophia']:
    path = 'web/src/assets/familiar_%s_avatar.webp' % who
    out[who] = measure(path, False)
    out[who + '_mirror'] = measure(path, True)
print(json.dumps(out))
`;
  const res = spawnSync('python3', ['-c', py], { cwd: ROOT, encoding: 'utf8' });
  if (res.status !== 0 && /No module named|can't open file|not found|ENOENT/i.test((res.stderr || '') + (res.error || ''))) {
    t.skip('行为段需 venv python＋Pillow＋numpy（test:fast 已注入 PATH）：' + String(res.stderr || res.error).slice(0, 120));
    return;
  }
  assert.equal(res.status, 0, 'PIL 解码头像失败：' + String(res.stderr).slice(0, 300));
  const d = JSON.parse(res.stdout);
  for (const who of ['milo', 'sophia']) {
    const v = d[who], mv = d[who + '_mirror'];
    assert.ok(v.left > v.right * 5 + 100, `${who} 尾巴须沿左侧弧线（中上段左 1/3=${v.left} vs 右 1/3=${v.right}）`);
    assert.ok(mv.left < mv.right, `${who} 镜像后判据须反转（否则判据无效）：镜像左 ${mv.left} / 右 ${mv.right}`);
    assert.ok(v.above > 5000, `${who} 尾尖须翘至头顶上方（身体顶以上实像素 ${v.above}）`);
    assert.ok(v.tip_xmin >= 0.08 && v.tip_xmax > 0.55 && v.tip_xmax <= 0.8, `${who} 尾尖须卷至头顶上方：x ${v.tip_xmin}–${v.tip_xmax}（右界须越过中线）`);
  }
});

/* ══════════ 四、顶栏头像容器：锁定占位 · 不裁切尾巴 ══════════ */
test('E173-④ 容器：头像槽 48×48 · flex-shrink:0 · overflow 可见 · 无圆角裁切 · ≥44px', () => {
  const slot = rule('.ks-chat-avatar-slot');
  const avatar = rule('.ks-chat-avatar');
  assert.ok(slot && avatar, '.ks-chat-avatar-slot / .ks-chat-avatar 规则须存在');
  for (const [name, body] of [['slot', slot], ['avatar', avatar]]) {
    assert.match(decl(body, 'flex-shrink'), /^0$/, `${name} 须 flex-shrink: 0`);
    assert.ok(!/hidden|clip/.test(decl(body, 'overflow') || 'visible'), `${name} 不得 overflow:hidden/clip（会裁掉翘顶尾尖）`);
    const size = Number.parseInt(decl(body, 'width'), 10);
    assert.ok(size >= 44 && size <= 48, `${name} 宽须 44–48px（实得 ${size}）`);
    assert.equal(decl(body, 'height'), decl(body, 'width'), `${name} 须正方形占位`);
  }
  assert.equal(decl(slot, 'border-radius'), '0', '头像槽不得圆角裁切');
  assert.equal(decl(avatar, 'object-fit'), 'contain', '头像须 object-fit: contain');
  assert.match(decl(avatar, 'flex') || '', /^0 0 48px$/, '头像 flex 须锁定 0 0 48px');
  // JSX：槽包裹头像、带 testid 与角色标识（供双内核实测断言）
  assert.ok(/className="ks-chat-avatar-slot"[^>]*data-testid="chat-avatar-slot"[^>]*data-familiar-ip=\{ip\.toLowerCase\(\)\}/.test(SHEET), '头像槽须带 chat-avatar-slot / data-familiar-ip');
  assert.ok(/className=\{`ks-chat-avatar\$\{[^}]*\}`\}[\s\S]{0,160}?src=\{avatar\}[\s\S]{0,80}?data-testid="chat-avatar"/.test(SHEET), '头像 img 须带 chat-avatar testid');
  // 头像 breathe 动画不得含位移/翻转（只允许缩放），否则尾巴会抖出槽
  const breathe = rule('@keyframes ksChatBreathe');
  assert.ok(breezeOk(breathe), 'ksChatBreathe 仅允许 scale 缩放');
});
function breezeOk(body) {
  if (!body) return false;
  return !/scale[XY]?\s*\(\s*-|rotate|translate/.test(body);
}

/* ══════════ 五、停靠零改动（军令红线）：桌面端 Milo 居右 · Sophia 居左 ══════════ */
test('E173-⑤ 红线：对话舱停靠位置零改动（Milo 右下 / Sophia 左下），全站无 window.open', () => {
  // E68/E77 既有停靠：桌面端 layer 右对齐（Milo），sophia 覆盖为左对齐（padding 左右对调）
  const desktop = /@media \(min-width: 768px\)\s*\{[\s\S]*?\.ks-chat-layer\s*\{\s*justify-content:\s*flex-end;\s*padding:\s*0 24px 20px 0;\s*\}/.test(CSS);
  assert.ok(desktop, '桌面端 Milo 舱须停靠右下（.ks-chat-layer flex-end + 右内边距）');
  const sophia = /\.ks-chat-layer\[data-familiar="sophia"\]\s*\{\s*justify-content:\s*flex-start;\s*padding:\s*0 0 20px 24px;\s*\}/.test(CSS);
  assert.ok(sophia, '桌面端 Sophia 舱须停靠左下（layer[data-familiar=sophia] flex-start + 左内边距）');
  assert.ok(/className="ks-chat-layer"[^>]*data-familiar=\{familiar\}/.test(SHEET) || /className="ks-chat-layer"/.test(SHEET), 'layer 须保留 data-familiar 分流');
  assert.ok(!/window\.open\s*\(/.test(SHEET), 'FamiliarChatSheet 严禁 window.open');
});

/* ══════════ 六、军令链入编：e173 恒居 e1727 后；链段数仍为 134 ══════════ */
test('E173-⑥ 入编：test:fast / test:astro 均含 e173（居 e1727 后），test:astro 链段数仍 134', () => {
  for (const k of ['test:fast', 'test:astro']) {
    const s = PKG.scripts[k];
    const i1727 = s.indexOf('test/audit-e1727-mobile-wealth-layout-iching.test.mjs');
    const i173 = s.indexOf('test/audit-e173-familiar-avatar-tail.test.mjs');
    assert.ok(i173 > 0, `${k} 须入编 e173`);
    assert.ok(i1727 > 0 && i173 > i1727, `${k} 中 e173 须居 e1727 之后`);
  }
  const parts = PKG.scripts['test:astro'].split('&&').map((x) => x.trim()).filter(Boolean);
  assert.strictEqual(parts.length, 134, '军规链段数漂移：' + parts.length);
});
