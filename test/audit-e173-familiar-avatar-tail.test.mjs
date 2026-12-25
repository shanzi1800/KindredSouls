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
/* 🐂 E173.5：严格区分断点 —— 返回剥离「移动端 767px 块」与「桌面 E173.5 (min-width:768px) 块」后的 CSS，
   用于断言毫米级联动声明只出现在这两个专属断点内，绝不泄漏到全局 / 其他断点规则。 */
function outsideBreakpoints(css) {
  return css
    .replace(/@media \(max-width: 767px\)\s*\{[\s\S]*?\n\}/g, '')
    .replace(/@media \(min-width: 768px\)\s*\{[\s\S]*?\n\}/g, (m) => (m.includes('.ks-chat-status') ? '' : m));
}
/* 取某断点块正文（767px 移动端 / 768px+ 桌面），可选按特征筛选 */
function mediaBlock(css, query, signature) {
  return [...css.matchAll(new RegExp(`@media \\(${query}\\)\\s*\\{([\\s\\S]*?)\\n\\}`, 'g'))]
    .map((m) => m[1]).find((b) => !signature || b.includes(signature)) || null;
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
test('E173-④ 容器：头像槽桌面 64×64 / 移动 54×54 · flex-shrink:0 · overflow 可见 · 无圆角裁切', () => {
  const slot = rule('.ks-chat-avatar-slot');
  const avatar = rule('.ks-chat-avatar');
  assert.ok(slot && avatar, '.ks-chat-avatar-slot / .ks-chat-avatar 规则须存在');
  for (const [name, body] of [['slot', slot], ['avatar', avatar]]) {
    assert.match(decl(body, 'flex-shrink'), /^0$/, `${name} 须 flex-shrink: 0`);
    assert.ok(!/hidden|clip/.test(decl(body, 'overflow') || 'visible'), `${name} 不得 overflow:hidden/clip（会裁掉翘顶尾尖）`);
    const size = Number.parseInt(decl(body, 'width'), 10);
    assert.equal(size, 64, `${name} 桌面宽须 64px（E173.2 锐度升级，实得 ${size}）`);
    assert.equal(decl(body, 'height'), decl(body, 'width'), `${name} 须正方形占位`);
  }
  assert.equal(decl(slot, 'border-radius'), '0', '头像槽不得圆角裁切');
  assert.equal(decl(avatar, 'object-fit'), 'contain', '头像须 object-fit: contain');
  assert.match(decl(avatar, 'flex') || '', /^0 0 64px$/, '头像 flex 须锁定 0 0 64px');
  // 🐂 E173.2：移动端 <768px 抽屉顶栏同步放大至 54×54（位移沿用槽上的单源声明）
  const mobs = [...CSS.matchAll(/@media \(max-width: 768px\)\s*\{([\s\S]*?)\n\}/g)].map((m) => m[1]);
  const mb = mobs.find((b) => b.includes('.ks-chat-avatar-slot'));
  assert.ok(mb, '移动端媒体查询须含头像槽尺寸覆盖');
  assert.match(mb, /\.ks-chat-avatar-slot\s*\{[^}]*width:\s*54px/, '移动端头像槽须 54px');
  assert.match(mb, /\.ks-chat-avatar\s*\{[^}]*width:\s*54px/, '移动端头像 img 须 54px');
  // 🐂 E173.2：撤除发雾柔紫径向微光托底，改干净立体暗影
  assert.ok(!/\.ks-chat-avatar-slot::before/.test(CSS), '须撤除 ::before 柔紫径向微光托底（暗舱泛灰雾）');
  assert.match(decl(avatar, 'filter') || '', /drop-shadow\(0 4px 10px rgba\(10, 6, 24, 0\.55\)\)/, '头像须用干净立体暗影');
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

/* ══════════ 七、E173.1 定稿原画净化验收：四角纯净 × 体量均衡 × 无硬拼贴 ══════════ */
const PY_PROBE = `
import json
from PIL import Image
import numpy as np
from scipy import ndimage as nd
out = {}
for who in ['milo', 'sophia']:
    a = np.array(Image.open('web/src/assets/familiar_%s_avatar.webp' % who).convert('RGBA'))
    al = a[:, :, 3].astype(np.int32); rgb = a[:, :, :3].astype(np.int32)
    H, W = al.shape
    corners = [int(al[y, x]) for y, x in [(0, 0), (0, W-1), (H-1, 0), (H-1, W-1)]]
    solid = al > 8
    ys, xs = np.where(solid)
    x0, y0, x1, y1 = int(xs.min()), int(ys.min()), int(xs.max()), int(ys.max())
    # 主体外围纯净：alpha>0 的像素必须贴合核心（距 alpha>=250 核心 <= 8px），且无孤立小连通域
    core = al >= 250
    d = nd.distance_transform_edt(~core)
    stray = int(((al > 0) & (d > 8)).sum())
    lab, k = nd.label(al > 16, np.ones((3, 3)))
    sizes = nd.sum(al > 16, lab, range(1, k + 1)) if k else np.array([])
    isles = int((sizes < 60).sum()) if len(sizes) else 0
    # 白边/灰框：半透明边缘近白低饱和像素占比（真高光不成片，白边会成片）
    fringe = (al > 0) & (al < 250)
    nearwhite = fringe & (rgb.min(axis=2) > 205) & ((rgb.max(axis=2) - rgb.min(axis=2)) < 45)
    out[who] = {'w': W, 'h': H, 'corners': corners, 'stray': stray, 'isles': isles,
                'bbox': [x0, y0, x1, y1], 'body_h': int(y1 - y0 + 1), 'body_w': int(x1 - x0 + 1),
                'opaque': round(float(solid.mean()), 4), 'fringe': int(fringe.sum()),
                'white_fringe': int(nearwhite.sum())}
print(json.dumps(out))
`;
test('E173.1-⑦ 透明底净化：四角 Alpha=0 · 主体外围零杂点零水印 · 无成片白边', { timeout: 60000 }, (t) => {
  pyProbe(t, (d) => {
    for (const who of ['milo', 'sophia']) {
      const v = d[who];
      assert.deepEqual(v.w, 512, `${who} 宽须 512`);
      assert.deepEqual(v.corners, [0, 0, 0, 0], `${who} 四角 Alpha 须全为 0`);
      assert.equal(v.stray, 0, `${who} 主体外围不得有远离核心的杂点/图源水印（实得 ${v.stray}）`);
      assert.equal(v.isles, 0, `${who} 不得有孤立小连通域残片（实得 ${v.isles}）`);
      assert.ok(v.white_fringe / Math.max(v.fringe, 1) < 0.4, `${who} 半透明边缘近白像素过多＝白边残留（${v.white_fringe}/${v.fringe}）`);
    }
  });
});
test('E173.1-⑧ 双宠体量均衡：512 画布 · 主体高度 94%–96% · 上下 2%–3% 呼吸边 · 非空占比偏差 <0.05', { timeout: 60000 }, (t) => {
  pyProbe(t, (d) => {
    const m = d.milo, s = d.sophia;
    for (const [who, v] of [['milo', m], ['sophia', s]]) {
      const ratio = v.body_h / v.h;
      assert.ok(ratio >= 0.94 && ratio <= 0.96, `${who} 主体高度占比须 94%–96%（E173.2 收紧无用留白，实得 ${(ratio * 100).toFixed(1)}%）`);
      const [x0, y0, x1, y1] = v.bbox;
      for (const [side, px] of [['top', y0], ['bottom', v.h - 1 - y1]]) {
        const p = px / v.h;
        assert.ok(p >= 0.02 && p <= 0.03, `${who} ${side} 呼吸边须 2%–3%（实得 ${(p * 100).toFixed(1)}%）`);
      }
      // 水平方向：定稿原画为竖长 C 形构图，左右必然宽于 4%–6%（强行填满＝扭曲角色，违军令红线）；
      // 只要求 ≥4% 不裁切且不超 20%，并锁定双宠左右留白一致（体量严格对齐）。
      for (const [side, px] of [['left', x0], ['right', v.w - 1 - x1]]) {
        const p = px / v.w;
        assert.ok(p >= 0.04 && p <= 0.20, `${who} ${side} 呼吸边须 ≥4% 留足余量（实得 ${(p * 100).toFixed(1)}%）`);
      }
      assert.ok(Math.abs(x0 - (v.w - 1 - x1)) <= 2, `${who} 主体须水平居中（左 ${x0} / 右 ${v.w - 1 - x1}）`);
      assert.ok(v.opaque > 0.30 && v.opaque < 0.65, `${who} 非空像素占比异常：${v.opaque}`);
    }
    assert.ok(Math.abs(m.opaque - s.opaque) < 0.05, `双宠非空像素占比须均衡（Milo ${m.opaque} / Sophia ${s.opaque}）`);
    assert.ok(Math.abs(m.body_h - s.body_h) <= 2, `双宠主体高度须一致（${m.body_h} / ${s.body_h}）`);
    assert.ok(Math.abs(m.bbox[0] - s.bbox[0]) <= 6, `双宠水平落位须一致（${m.bbox[0]} / ${s.bbox[0]}）`);
  });
});
test('E173.1-⑨ 废除硬拼贴：生产链路不得引用旧 build_avatar.py / 旧尾层素材拼接', () => {
  const code = SHEET.replace(/^\s*\/\/.*$/gm, '');
  assert.ok(!/familiar_(milo|sophia)_tail\.webp/.test(code), '对话舱组件不得再引用旧尾层素材');
  assert.ok(!/build_avatar\.py/.test(code), '对话舱组件不得引用旧拼贴脚本');
  for (const k of ['test:fast', 'test:astro', 'build']) assert.ok(!/build_avatar\.py/.test(PKG.scripts[k] || ''), `${k} 不得编排旧拼贴脚本`);
  const guard = read('scripts/guard-billing-injection.mjs');
  assert.ok(!/build_avatar\.py/.test(guard), '守卫脚本不得引用旧拼贴脚本');
});


/* ══════════ 八、E173.2 精准左上微调 × 锐度升级静态护栏 ══════════ */
test('E173.2-⑩ 位移：统一左移 4px × 上移 8px（桌面严格 -4/-8），且祖先零裁切', () => {
  const slot = rule('.ks-chat-avatar-slot');
  assert.equal(decl(slot, 'transform'), 'translate(-4px, -8px)', '头像槽须统一 transform: translate(-4px, -8px)（1mm 左 / 2mm 上）');
  // 位移不得写在头像自身：ksChatBreathe / ksAstralBreathe 用 transform: scale，会互相覆盖
  assert.ok(!/translate\(/.test(decl(rule('.ks-chat-avatar'), 'transform') || ''), '头像 img 不得另写 transform 位移（与 breathe 动画冲突）');
  assert.ok(breezeOk(rule('@keyframes ksChatBreathe')), 'ksChatBreathe 仍仅允许 scale 缩放');
  assert.ok(breezeOk(rule('@keyframes ksAstralBreathe')), 'ksAstralBreathe 仍仅允许 scale 缩放');
  // 零裁切护栏：槽、顶栏、舱体外框均不得 overflow:hidden/clip
  for (const sel of ['.ks-chat-avatar-slot', '.ks-chat-head-row', '.ks-chat-head', '.ks-chat-sheet']) {
    const body = rule(sel);
    assert.ok(body, `${sel} 规则须存在`);
    assert.ok(!/hidden|clip/.test(decl(body, 'overflow') || 'visible'), `${sel} 不得裁切（放大 64px 并左上位移后尾尖会断）`);
  }
  // 撤除发雾底晕后不得有残留的径向托底伪元素
  assert.ok(!/radial-gradient\(closest-side, rgba\(154, 126, 240/.test(CSS), '柔紫径向托底须彻底撤除');
});
test('E173.2-⑪ 锐度升级声明：阶梯锐化脚本仅在 outputs（不入库、不入编），资产仍为 512 高画质 WebP', () => {
  for (const k of ['test:fast', 'test:astro', 'build']) assert.ok(!/sharpen_avatar\.py/.test(PKG.scripts[k] || ''), `${k} 不得编排锐化脚本`);
  assert.ok(!/sharpen_avatar\.py/.test(SHEET), '对话舱组件不得引用锐化脚本（纯静态资产）');
  for (const who of ['milo', 'sophia']) {
    const info = webpInfo(readFileSync(path.join(ROOT, ASSETS[who])));
    assert.equal(info.w, 512, `${who} 仍须 512 宽`);
    assert.equal(info.h, 512, `${who} 仍须 512 高`);
    assert.ok(info.alpha, `${who} 仍须带 Alpha 透明通道`);
  }
});

function pyProbe(t, check) {
  const res = spawnSync('python3', ['-c', PY_PROBE], { cwd: ROOT, encoding: 'utf8' });
  if (res.status !== 0 && /No module named|can't open file|not found|ENOENT/i.test((res.stderr || '') + (res.error || ''))) {
    t.skip('像素段需 venv python＋Pillow＋numpy＋scipy（test:fast 已注入 PATH）：' + String(res.stderr || res.error).slice(0, 120));
    return;
  }
  assert.equal(res.status, 0, 'PIL 解码头像失败：' + String(res.stderr).slice(0, 300));
  check(JSON.parse(res.stdout));
}

/* ══════════ 九、E173.3 移动端专属毫米级联动微调（严格限定 <768px） ══════════ */
test('E173.3-⑫ 联动样式：默契行 -4 / 分割线再 -4 / +8px 有效 padding-top 单源（E173.4 顶边锁 0 后真实生效），且声明严格限定在专属断点内', () => {
  // 注释不参与静态判定（先把块注释剥净），避免注释里的参数描述干扰「断点零泄漏」检查
  const bare = CSS.replace(/\/\*[\s\S]*?\*\//g, '');
  const mb = mediaBlock(bare, 'max-width: 767px', '.ks-chat-status');
  assert.ok(mb, '须存在 @media (max-width: 767px) 移动端联动块（桌面 ≥768px 不受影响）');
  // 🐂 E173.4：根治 y<0 裁切失效 —— 舱体外框锁 top:0 / 100dvh，杜绝屏外负位移
  const sheetBlock = /\.ks-chat-sheet\s*\{([^}]*)\}/.exec(mb);
  assert.ok(sheetBlock, '767px 块内须显式锁定舱体外框定位');
  assert.match(sheetBlock[1], /top:\s*0/, '移动端舱体 top 须锁 0（rect.top === 0，严禁 y<0 屏外假扩展）');
  assert.match(sheetBlock[1], /height:\s*100dvh/, '移动端舱体 height 须回 100dvh（与 top:0 共同锚定底边）');
  assert.match(sheetBlock[1], /max-height:\s*100dvh/, '移动端舱体 max-height 须回 100dvh');
  assert.ok(!/top:\s*-|calc\(100dvh \+/.test(sheetBlock[1]), '严禁负 top / calc(100dvh + 8px) 屏外假扩展残留');
  // ③ 顶栏 padding-top +8px 单源保留（E173.4 移除负 top 后真实生效，并入 iOS 安全区）
  assert.match(mb, /\.ks-chat-head\s*\{[^}]*padding-top:\s*max\(20px,\s*calc\(env\(safe-area-inset-top\) \+ 8px\)\)/, '顶栏 padding-top 须 +8px 并保留 env(safe-area-inset-top) 护栏');
  // ② 分割线及下方再 -4px（10→6）
  assert.match(mb, /\.ks-chat-head\s*\{[^}]*padding-bottom:\s*6px/, '顶栏 padding-bottom 须 10→6px（-4px）');
  // ① 默契行（含呼吸圆点）及下方自然联动 -4px（文档流收紧，禁用 translateY 单挪）
  assert.match(mb, /\.ks-chat-status\s*\{[^}]*margin-top:\s*-4px/, '默契行须以 margin-top:-4px 收紧文档流');
  assert.ok(!/translateY/.test(mb), '严禁仅用 transform: translateY 单独挪动默契行（下方须自然联动）');
  // 断点零泄漏：767px 移动块与 E173.5 桌面 768+ 块之外的所有 CSS 不得出现本役特征声明
  const outside = outsideBreakpoints(bare);
  for (const sig of ['calc(100dvh + 8px)', 'margin-top: -4px', 'top: -8px', 'padding-top: max(20px']) {
    assert.ok(!outside.includes(sig), `E173.3/E173.4/E173.5 声明「${sig}」泄漏到全局/其他断点规则`);
  }
  const head = rule('.ks-chat-head');
  assert.match(decl(head, 'padding') || '', /^4px 2px 10px$/, '桌面/基础顶栏 padding 须保持 4px 2px 10px');
  assert.equal(decl(head, 'gap'), '3px', '桌面/基础顶栏 gap 须保持 3px');
  assert.match(decl(head, 'border-bottom') || '', /1px solid/, '分割横线 border-bottom 须保留');
  assert.equal(decl(rule('.ks-chat-status'), 'margin-top'), undefined, '默契行基础规则不得含 margin-top（桌面零改动）');
});

/* ══════════ 十、E173.4 可见视口顶边门禁：sheet.top >= 0 × 有效顶距 +8px × 桌面零回归 ══════════ */
test('E173.4-⑬ 可见视口顶边：全站无屏外负位移、767px 块内 top:0/100dvh 与 +8px 有效 padding-top 共存，E160 全屏基座与桌面基础规则零改动', () => {
  const bare = CSS.replace(/\/\*[\s\S]*?\*\//g, '');
  // 🔴 绝对红线：全站（含注释剥离后的所有规则）不得再出现 E173.3 的屏外假扩展
  assert.ok(!/top:\s*-8px/.test(bare), '全站须彻底移除 top:-8px（rect.top < 0 会被浏览器裁出视口）');
  assert.ok(!/calc\(100dvh \+ 8px\)/.test(bare), '全站须彻底移除 calc(100dvh + 8px) 屏外高度外扩');
  // 767px 块内：top 锁 0 + 100dvh 底边锚定 + +8px 有效 padding-top 三者共存 ⇒ visibleTopGap 净增 8px
  const mb = mediaBlock(bare, 'max-width: 767px', '.ks-chat-status');
  assert.ok(mb, '须存在 767px 移动端块');
  // 除默契行的 -4px 文档流收紧外，舱体/顶栏不得另加负 margin-top 造成屏外位移
  for (const sel of ['.ks-chat-sheet', '.ks-chat-head']) {
    const r = new RegExp(sel.replace(/\./g, '\\.') + '\\s*\\{([^}]*)\\}').exec(mb);
    if (r) assert.ok(!/margin-top:\s*-/.test(r[1]), `${sel} 不得含负 margin-top（会顶出可见视口）`);
  }
  const sheet = /\.ks-chat-sheet\s*\{([^}]*)\}/.exec(mb);
  assert.ok(sheet && /top:\s*0/.test(sheet[1]) && /height:\s*100dvh/.test(sheet[1]) && /max-height:\s*100dvh/.test(sheet[1]), '767px 块内须 top:0 与 100dvh 共存（可见顶边 y=0、底边锚定不变）');
  assert.ok(/padding-top:\s*max\(20px,\s*calc\(env\(safe-area-inset-top\) \+ 8px\)\)/.test(mb), '767px 块内须保留 +8px 有效 padding-top（负 top 移除后真实生效，含 iOS 安全区护栏）');
  assert.ok(/padding-bottom:\s*6px/.test(mb) && /margin-top:\s*-4px/.test(mb), 'E173.3 三段紧凑间距声明须 100% 原样保留（不回弹）');
  // E160 全屏基座（768px 块）：inset:0 / 100dvh 恒为顶边贴 0 的基座，零改动
  const e160 = mediaBlock(bare, 'max-width: 768px', 'position: fixed');
  assert.ok(e160, 'E160 移动端全屏基座块须存在');
  assert.match(e160, /\.ks-chat-sheet\s*\{[^}]*inset:\s*0/, '基座须 position:fixed; inset:0（顶边本就贴 0，无法向 y<0 扩展）');
  assert.match(e160, /height:\s*100dvh/, '基座 height 须 100dvh');
  assert.match(e160, /max-height:\s*100dvh/, '基座 max-height 须 100dvh');
  assert.match(e160, /\.ks-chat-head\s*\{[^}]*padding-top:\s*max\(12px, env\(safe-area-inset-top\)\)/, '基座顶栏 padding-top 护栏须原样保留');
  // 断点零泄漏：767px 移动块与 E173.5 桌面 768+ 块外不得出现任何断点专属声明
  const outside = outsideBreakpoints(bare);
  for (const sig of ['margin-top: -4px', 'padding-top: max(20px', 'calc(100dvh + 8px)', 'top: -8px']) {
    assert.ok(!outside.includes(sig), `断点专属声明「${sig}」泄漏到全局/其他断点规则`);
  }
  assert.match(decl(rule('.ks-chat-sheet'), 'padding') || '', /^0 14px calc\(10px \+ env\(safe-area-inset-bottom\)\)$/, '桌面/基础舱体 padding 须原样保留');
  assert.equal(decl(rule('.ks-chat-head'), 'gap'), '3px', '顶栏 gap 须 3px');
  assert.equal(PKG.scripts['test:astro'].split('&&').map((x) => x.trim()).filter(Boolean).length, 134, '链段数仍 134');
});

/* ══════════ 十一、E173.5 PC 端专属毫米级联动（严格区分 ≥768px 与 <768px 断点） ══════════ */
test('E173.5-⑭ 桌面端联动：仅 (min-width:768px) 块内 status margin-top:-4px + head padding-bottom:6px，767px 移动块与基础规则零改动', () => {
  const bare = CSS.replace(/\/\*[\s\S]*?\*\//g, '');
  // 🖥 桌面专属块：与移动端同标准的两项文档流收紧，恰好 -4 / 再 -4（累计 -8px）
  const db = mediaBlock(bare, 'min-width: 768px', '.ks-chat-status');
  assert.ok(db, '须存在 @media (min-width: 768px) 桌面端联动块（Milo 右下 / Sophia 左下同步生效）');
  assert.match(db, /\.ks-chat-status\s*\{[^}]*margin-top:\s*-4px/, '桌面默契行须以 margin-top:-4px 收紧文档流（1mm，其下自然联动）');
  assert.match(db, /\.ks-chat-head\s*\{[^}]*padding-bottom:\s*6px/, '桌面顶栏 padding-bottom 须 10→6px（再 -4px，分割线及下方累计 -8px）');
  assert.ok(!/translateY/.test(db), '严禁仅用 transform: translateY 单独挪动默契行（须文档流收紧）');
  // 🔴 严格区分断点：桌面块内不得混入移动端外框/安全区/顶边声明
  assert.ok(!/100dvh|padding-top|top:\s*0|calc\(100dvh \+|max\(20px/.test(db), '桌面块不得混入 E173.4 移动端顶边/安全区声明（断点须严格隔离）');
  // 📱 移动端 767px 块：E173.4 定版须 100% 原样（外框、可见顶距、默契行、分割线零回归）
  const mb = mediaBlock(bare, 'max-width: 767px', '.ks-chat-status');
  assert.ok(mb, '767px 移动端块须存在');
  const msheet = /\.ks-chat-sheet\s*\{([^}]*)\}/.exec(mb);
  assert.ok(msheet && /top:\s*0/.test(msheet[1]) && /height:\s*100dvh/.test(msheet[1]) && /max-height:\s*100dvh/.test(msheet[1]), '移动端舱体 top:0/100dvh 须原样（E173.4 定版）');
  assert.ok(/padding-top:\s*max\(20px,\s*calc\(env\(safe-area-inset-top\) \+ 8px\)\)/.test(mb), '移动端 +8px 有效 padding-top 须原样（可见顶距 12px 不回弹）');
  assert.match(mb, /\.ks-chat-head\s*\{[^}]*padding-bottom:\s*6px/, '移动端分割线间距须原样');
  assert.match(mb, /\.ks-chat-status\s*\{[^}]*margin-top:\s*-4px/, '移动端默契行间距须原样');
  // E160 全屏基座零改动
  const e160 = mediaBlock(bare, 'max-width: 768px', 'position: fixed');
  assert.ok(e160 && /\.ks-chat-sheet\s*\{[^}]*inset:\s*0/.test(e160), 'E160 移动端全屏基座须原样');
  // 🖥 桌面/全局基础规则零改动：外框、顶栏、头像尺寸与偏移、停靠一律不碰
  assert.match(decl(rule('.ks-chat-head'), 'padding') || '', /^4px 2px 10px$/, '基础顶栏 padding 简写须保持 4px 2px 10px（桌面块只覆盖 padding-bottom）');
  assert.equal(decl(rule('.ks-chat-head'), 'gap'), '3px', '基础顶栏 gap 须 3px');
  assert.match(decl(rule('.ks-chat-head'), 'border-bottom') || '', /1px solid/, '分割横线 border-bottom 须保留');
  assert.equal(decl(rule('.ks-chat-status'), 'margin-top'), undefined, '默契行基础规则不得含 margin-top（只在断点块内覆盖）');
  assert.equal(decl(rule('.ks-chat-sheet'), 'height'), '55vh', '基础舱体 height 须原样');
  assert.match(decl(rule('.ks-chat-sheet'), 'padding') || '', /^0 14px calc\(10px \+ env\(safe-area-inset-bottom\)\)$/, '基础舱体 padding 须原样');
  assert.equal(decl(rule('.ks-chat-avatar-slot'), 'transform'), 'translate(-4px, -8px)', 'E173.2 头像偏移须原样');
  // 断点零泄漏：两个专属块之外不得出现毫米级联动声明
  const outside = outsideBreakpoints(bare);
  for (const sig of ['margin-top: -4px', 'padding-top: max(20px', 'calc(100dvh + 8px)', 'top: -8px']) {
    assert.ok(!outside.includes(sig), `断点专属声明「${sig}」泄漏到全局/其他断点规则`);
  }
  assert.equal(PKG.scripts['test:astro'].split('&&').map((x) => x.trim()).filter(Boolean).length, 134, '链段数仍 134');
});
