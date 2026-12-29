// ═══ E192 专项审计：首页对话舱顶栏头像换「正面无尾新版 Sophia / Milo」× 精准隔离防串图 × 构建同步 × 后端六处零改动 ═══
// 军令基线：main @ bf4aa68（E191 提交）。纯本地断言：零网络、零模型调用、零 DDL。
// 原地升级判定：familiar_{milo,sophia}_avatar.webp 全仓仅 FamiliarChatSheet 顶栏引用（专属资产），
// 首页中央主视觉走 familiar_{milo,sophia}.webp 独立文件 ⇒ 无需新建文件名；Vite 产物名含内容哈希，旧缓存自动穿透。
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync, readdirSync } from 'node:fs';
import { execFileSync, spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import path from 'node:path';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => readFileSync(path.join(ROOT, p), 'utf8');
const PKG = createRequire(import.meta.url)('../package.json');
const BASE = 'bf4aa68'; // 军令基线（E191 提交）
const END = 'fcbf053'; // 🔴 后继化：E193 入编时钉到本役（E192）提交哈希
const git = (...args) => execFileSync('git', args, { cwd: ROOT, encoding: 'utf8' });
/** 区间为空（提交前）⇒ 量暂存区相对基线；提交后恒按 BASE..END 核算（后继化 E193：区间已有提交时不再回落暂存区，避免把后继役的改动误记到本役） */
const committed = () => git('diff', '--name-only', `${BASE}..${END}`).trim() !== '';
const rg = (...paths) => { const r = committed() ? git('diff', '--numstat', `${BASE}..${END}`, '--', ...paths) : git('diff', '--cached', '--numstat', BASE, '--', ...paths); return r; };
const sha = (buf) => createHash('sha256').update(buf).digest('hex');
const SELF = 'test/audit-e192-companion-header-avatars.test.mjs';
const ASSETS = { milo: 'web/src/assets/familiar_milo_avatar.webp', sophia: 'web/src/assets/familiar_sophia_avatar.webp' };
/** 首页中央主视觉 / 定制页 / 伴读等其他灵宠位：本役须 100% 原样 */
const OTHERS = [
  'web/src/App.css', 'web/src/components/FamiliarChatSheet.tsx', 'web/src/components/FamiliarHomeCard.tsx',
  'web/src/pages/FamiliarCustomPage.tsx', 'web/src/components/companion/CompanionResonance.tsx',
  'web/src/assets/familiar_milo.webp', 'web/src/assets/familiar_sophia.webp', 'web/src/assets/familiar_milo_blink.webp',
  'web/src/assets/familiar_sophia_blink.webp', 'web/src/assets/familiar_milo_tail.webp', 'web/src/assets/familiar_sophia_tail.webp',
  'web/src/assets/familiar_sophia_noears.webp', 'web/src/assets/familiar_sophia_blink_noears.webp',
  'web/src/assets/familiar_sophia_ear_left.webp', 'web/src/assets/familiar_sophia_ear_right.webp',
];

/** 纯 Node 解析 WebP 容器头：VP8X（带 Alpha 标志位）/ VP8L（无损，恒带 Alpha）/ VP8（有损，无 Alpha） */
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

/** 像素探针：四角 Alpha / 连通域 / 呼吸边 / 壳色签名（需 venv python＋Pillow＋numpy＋scipy，缺则跳过像素段） */
const PY_PROBE = `
import json
from PIL import Image
import numpy as np
from scipy import ndimage as nd
out = {}
for who in ['milo', 'sophia']:
    a = np.array(Image.open('web/src/assets/familiar_%s_avatar.webp' % who).convert('RGBA')).astype(int)
    al = a[:, :, 3]; rgb = a[:, :, :3]
    H, W = al.shape
    corners = [int(al[y, x]) for y, x in [(0, 0), (0, W - 1), (H - 1, 0), (H - 1, W - 1)]]
    solid = al > 8; ys, xs = np.where(solid)
    lab, k = nd.label(al > 16, np.ones((3, 3)))
    core = al >= 250
    d = nd.distance_transform_edt(~core)
    stray = int(((al > 0) & (d > 8)).sum())
    mn = rgb.min(axis=2); mx = rgb.max(axis=2); op = al > 200
    nearwhite = float(((mn > 215) & ((mx - mn) < 30) & op).sum() / max(op.sum(), 1))   # 银白壳签名
    dark = float(((mx < 70) & op).sum() / max(op.sum(), 1))                               # 黑曜石暗壳签名
    out[who] = {'w': W, 'h': H, 'corners': corners, 'comps': int(k), 'stray': stray,
                'opaque': round(float(solid.mean()), 4), 'nearwhite': round(nearwhite, 4), 'dark': round(dark, 4),
                'top': int(ys.min()), 'bottom': int(H - 1 - ys.max()), 'left': int(xs.min()), 'right': int(W - 1 - xs.max()),
                'body_h': int(ys.max() - ys.min() + 1)}
print(json.dumps(out))
`;
function pyProbe(t, check) {
  const res = spawnSync('python3', ['-c', PY_PROBE], { cwd: ROOT, encoding: 'utf8' });
  if (res.status !== 0 && /No module named|can't open file|not found|ENOENT/i.test((res.stderr || '') + (res.error || ''))) {
    t.skip('像素段需 venv python＋Pillow＋numpy＋scipy（test:fast 已注入 PATH）：' + String(res.stderr || res.error).slice(0, 120));
    return;
  }
  assert.equal(res.status, 0, '像素探针失败：' + String(res.stderr).slice(0, 300));
  check(JSON.parse(res.stdout));
}

/* ── ① 资产完备与透明通道锁 ───────────────────────────────────────────── */
test('E192-① 资产：Sophia / Milo 顶栏头像存在 · 512×512 · 带 Alpha 透明通道 · 体积 20–160KB · 四角 Alpha=0（非纯黑方块）· 单一主体零杂点', { timeout: 60000 }, (t) => {
  for (const [who, rel] of Object.entries(ASSETS)) {
    assert.ok(existsSync(path.join(ROOT, rel)), `${who} 顶栏头像须存在：${rel}`);
    const buf = readFileSync(path.join(ROOT, rel));
    const info = webpInfo(buf);
    assert.deepEqual([info.w, info.h], [512, 512], `${who} 头像须 512×512 正方形`);
    assert.equal(info.alpha, true, `${who} 头像须带透明通道（${info.fourcc}）`);
    assert.ok(buf.length >= 20 * 1024 && buf.length <= 160 * 1024, `${who} 头像体积须 20–160KB（实得 ${buf.length}）`);
  }
  pyProbe(t, (d) => {
    for (const who of ['milo', 'sophia']) {
      const v = d[who];
      assert.deepEqual(v.corners, [0, 0, 0, 0], `${who} 四角 Alpha 须全为 0（透明底，非纯黑不透明方块）`);
      assert.equal(v.comps, 1, `${who} 须为单一连通主体（无水印星标 / 孤岛残片，实得 ${v.comps}）`);
      assert.equal(v.stray, 0, `${who} 主体外围不得有远离核心的杂点（实得 ${v.stray}）`);
      assert.ok(v.opaque > 0.40 && v.opaque < 0.65, `${who} 非空占比须在合理区间（实得 ${v.opaque}）`);
      const p = v.body_h / v.h;
      assert.ok(p >= 0.86 && p <= 0.89, `${who} 主体高度占比须 86%–89%（四周 6%–8% 呼吸留白，实得 ${(p * 100).toFixed(1)}%）`);
      for (const [side, px] of [['top', v.top], ['bottom', v.bottom], ['left', v.left], ['right', v.right]]) {
        assert.ok(px >= 24 && px <= 64, `${who} ${side} 呼吸边须 24–64px（猫耳顶 / 小爪零裁切，实得 ${px}px）`);
      }
      assert.ok(Math.abs(v.left - v.right) <= 2 && Math.abs(v.top - v.bottom) <= 2, `${who} 主体须水平 / 垂直居中`);
    }
  });
});

/* ── ② 角色映射防串图锁 ───────────────────────────────────────────────── */
test('E192-② 映射：Sophia→银白壳 / Milo→黑曜石壳 各自指向独立头像资源，两文件哈希不同且壳色签名互斥', { timeout: 60000 }, (t) => {
  const SHEET = read('web/src/components/FamiliarChatSheet.tsx');
  assert.ok(/import miloAvatar from '\.\.\/assets\/familiar_milo_avatar\.webp'/.test(SHEET), 'Milo 须导入 familiar_milo_avatar.webp');
  assert.ok(/import sophiaAvatar from '\.\.\/assets\/familiar_sophia_avatar\.webp'/.test(SHEET), 'Sophia 须导入 familiar_sophia_avatar.webp');
  assert.ok(/const avatar = ip === 'Milo' \? miloAvatar : sophiaAvatar;/.test(SHEET), 'Milo→miloAvatar / Sophia→sophiaAvatar 映射锁定（零串图）');
  assert.equal((SHEET.match(/src=\{avatar\}/g) || []).length, 1, '顶栏头像 src 须唯一引用 avatar');
  const hm = sha(readFileSync(path.join(ROOT, ASSETS.milo))), hs = sha(readFileSync(path.join(ROOT, ASSETS.sophia)));
  assert.notEqual(hm, hs, 'Sophia 与 Milo 头像二进制哈希须不同（防误用同一张图）');
  // 壳色签名：Sophia 银白壳近白占比须 ≥3× Milo；Milo 黑曜石暗壳暗像素占比须 ≥3× Sophia
  pyProbe(t, (d) => {
    assert.ok(d.sophia.nearwhite >= d.milo.nearwhite * 3, `Sophia 须为银白壳（近白占比 Sophia ${d.sophia.nearwhite} / Milo ${d.milo.nearwhite}）`);
    assert.ok(d.milo.dark >= d.sophia.dark * 3, `Milo 须为黑曜石暗壳（暗像素占比 Milo ${d.milo.dark} / Sophia ${d.sophia.dark}）`);
  });
});

/* ── ③ 非目标位零误伤锁 ───────────────────────────────────────────────── */
test('E192-③ 隔离：首页中央主视觉 / 定制页 / 伴读 / 对话舱组件与样式 / 其余灵宠素材在区间内零字节改动；左右镜像停靠锚定原样', () => {
  assert.equal(rg(...OTHERS).trim(), '', '非目标灵宠位须零字节改动：\n' + rg(...OTHERS));
  // 其他灵宠位引用的主视觉 sprite 不得被替换为顶栏头像
  const HOME = read('web/src/components/FamiliarHomeCard.tsx');
  assert.ok(/import miloSprite from '\.\.\/assets\/familiar_milo\.webp'/.test(HOME) && /import sophiaSprite from '\.\.\/assets\/familiar_sophia\.webp'/.test(HOME), '首页主视觉仍须直引 familiar_milo / familiar_sophia 原图');
  assert.ok(!/_avatar\.webp/.test(HOME), '首页主视觉组件不得引用顶栏头像');
  // 对话舱左右镜像停靠（Milo 右下 24px / Sophia 左下 24px）与头像容器 CSS 原样
  const CSS = read('web/src/App.css');
  assert.ok(/@media \(min-width: 768px\)\s*\{[\s\S]*?\.ks-chat-layer\s*\{\s*justify-content:\s*flex-end;\s*padding:\s*0 24px 20px 0;\s*\}/.test(CSS), '桌面端 Milo 舱须仍停靠右下（右距 24px）');
  assert.ok(/\.ks-chat-layer\[data-familiar="sophia"\]\s*\{\s*justify-content:\s*flex-start;\s*padding:\s*0 0 20px 24px;\s*\}/.test(CSS), '桌面端 Sophia 舱须仍停靠左下（左距 24px）');
  const slot = /\.ks-chat-avatar-slot\s*\{([^}]*)\}/.exec(CSS), av = /\n\.ks-chat-avatar\s*\{([^}]*)\}/.exec(CSS);
  assert.ok(slot && av && /object-fit:\s*contain/.test(av[1]) && /place-items:\s*center/.test(slot[1]), '头像槽须 place-items:center + object-fit:contain（完整居中不裁切）');
});

/* ── ④ 构建产物同步锁 ─────────────────────────────────────────────────── */
test('E192-④ 构建：web/dist/assets 已含新版 Sophia / Milo 顶栏头像，且与源码资产逐字节一致', () => {
  const distDir = path.join(ROOT, 'web/dist/assets');
  assert.ok(existsSync(distDir), 'web/dist 须随源码提交');
  const files = readdirSync(distDir);
  for (const [who, rel] of Object.entries(ASSETS)) {
    const src = readFileSync(path.join(ROOT, rel));
    const hit = files.filter((f) => f.startsWith(`familiar_${who}_avatar-`) && f.endsWith('.webp'));
    assert.equal(hit.length, 1, `dist 须恰含一枚 ${who} 顶栏头像产物（实得 ${hit.length}）`);
    assert.equal(sha(readFileSync(path.join(distDir, hit[0]))), sha(src), `dist ${hit[0]} 须与源码资产逐字节一致`);
  }
});

/* ── ⑤ 后端六处零改动守卫（提交区间版） ────────────────────────────────── */
test('E192-⑤ 红线：server.js / api/ / billing/ / lib/commercial/ / companion/ / db/ 在 BASE..END（提交前按暂存区）全部 0 字节改动', () => {
  const r = rg('server.js', 'api', 'billing', 'lib/commercial', 'companion', 'db');
  assert.equal(r.trim(), '', '后端六处须 0 字节改动：\n' + r);
});

/* ── ⑥ 军令链入编：e192 恒居 e191 之后；test:astro 链段数仍 134 ───────── */
test('E192-⑥ 入编：test:fast / test:astro 均含 e192（居 e191 后），test:astro 链段数仍 134', () => {
  for (const k of ['test:fast', 'test:astro']) {
    const s = PKG.scripts[k];
    const i191 = s.indexOf('test/audit-e191-pill-mirror-and-core-blocks-bleed.test.mjs');
    const i192 = s.indexOf(SELF);
    assert.ok(i192 > 0, `${k} 须入编 e192`);
    assert.ok(i191 > 0 && i192 > i191, `${k} 中 e192 须居 e191 之后`);
  }
  assert.strictEqual(PKG.scripts['test:astro'].split('&&').map((x) => x.trim()).filter(Boolean).length, 134, '军规链段数漂移');
  for (const k of ['test:fast', 'test:astro', 'build']) assert.ok(!/build_avatars\.py/.test(PKG.scripts[k] || ''), `${k} 不得编排抠图脚本（纯静态资产）`);
});
