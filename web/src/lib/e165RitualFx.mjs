/**
 * ✨ E165（主公军令 2026-12-08）：纯前端黑金粒子引擎 —— 按需挂载、播完即毁
 *   · 4 套高定模板＋月晕变体：champagne_fireworks / gilded_snow / amber_lanterns / gold_petals / lunar_halo
 *     主色锁死香槟金 #F3E5AB · 暖琥珀 #E8B04B · 微弱银光 #E6E9F2（零大红大绿贴图）
 *   · <canvas> 严禁常驻：仅 playRitualFx() 触发时动态挂载（position:fixed; inset:0; pointer-events:none;
 *     alpha:true 全透明上下文），4.0s 绽放＋0.6s 淡出后 cancelAnimationFrame → 释放上下文 → DOM 卸载
 *   · 移动端 GPU 预算：dpr = min(devicePixelRatio, 2)；粒子峰值 手机(<640px) ≤60 / 桌面 ≤120
 *   · 帧循环内只做 drawImage 贴图：所有辉光在初始化时预绘到微型离屏 Sprite（径向渐变）
 *   · prefers-reduced-motion: reduce ⇒ 跳过粒子（仅保留祝福对话）；visibilitychange ⇒ 立即中止并卸载
 *   · 独立透明叠层，零触碰首页 <video>（不读不写不重排）
 */

export const E165_FX_DURATION_MS = 4000;
const FADE_MS = 600;
const GOLD = [243, 229, 171]; // 香槟金 #F3E5AB
const AMBER = [232, 176, 75]; // 暖琥珀 #E8B04B
const SILVER = [230, 233, 242]; // 微弱银光 #E6E9F2
const HOOK = '__ksE165Fx';

/** 粒子峰值硬上限（手机 <640px ⇒ 60；桌面 ⇒ 120） */
export function e165FxParticleCap(width) {
  return (Number(width) || 0) < 640 ? 60 : 120;
}

function sprite(rgb, size, core) {
  const c = document.createElement('canvas');
  c.width = size; c.height = size;
  const g = c.getContext('2d');
  const r = size / 2;
  const grad = g.createRadialGradient(r, r, 0, r, r, r);
  const col = (a) => `rgba(${rgb[0]},${rgb[1]},${rgb[2]},${a})`;
  grad.addColorStop(0, col(1));
  grad.addColorStop(core, col(0.55));
  grad.addColorStop(0.7, col(0.14));
  grad.addColorStop(1, col(0));
  g.fillStyle = grad;
  g.fillRect(0, 0, size, size);
  return c;
}

/** 花瓣 / 灯笼专用 Sprite（金箔椭圆；纯矢量渐变填充） */
function petalSprite(rgb, size) {
  const c = document.createElement('canvas');
  c.width = size; c.height = Math.round(size * 0.62);
  const g = c.getContext('2d');
  const w = c.width, h = c.height;
  const grad = g.createLinearGradient(0, 0, w, h);
  grad.addColorStop(0, `rgba(${rgb[0]},${rgb[1]},${rgb[2]},0.95)`);
  grad.addColorStop(0.6, `rgba(${AMBER[0]},${AMBER[1]},${AMBER[2]},0.7)`);
  grad.addColorStop(1, `rgba(${AMBER[0]},${AMBER[1]},${AMBER[2]},0.15)`);
  g.fillStyle = grad;
  g.beginPath();
  g.ellipse(w / 2, h / 2, w / 2 - 1, h / 2 - 1, 0, 0, Math.PI * 2);
  g.fill();
  return c;
}

/** 🩹 E165.1：月晕专用 Sprite——银金亮环（外缘香槟金描边＋内圈银光），深空背景上肉眼清晰、仍保持克制 */
function haloSprite(size) {
  const c = document.createElement('canvas');
  c.width = size; c.height = size;
  const g = c.getContext('2d');
  const r = size / 2;
  const grad = g.createRadialGradient(r, r, 0, r, r, r);
  grad.addColorStop(0, 'rgba(230,233,242,0.26)');
  grad.addColorStop(0.5, 'rgba(230,233,242,0.10)');
  grad.addColorStop(0.72, 'rgba(243,229,171,0.40)');
  grad.addColorStop(0.86, 'rgba(243,229,171,0.96)');
  grad.addColorStop(0.93, 'rgba(232,176,75,0.60)');
  grad.addColorStop(1, 'rgba(232,176,75,0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, size, size);
  return c;
}

function reducedMotion() {
  try { return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches); } catch { return false; }
}

function rnd(a, b) { return a + Math.random() * (b - a); }

/**
 * 绽放一次仪式光效。
 * @param {'champagne_fireworks'|'gilded_snow'|'amber_lanterns'|'gold_petals'|'lunar_halo'} fx
 * @returns {{stop: () => void, done: Promise<void>} | null}  reduced-motion / 无 DOM ⇒ null
 */
export function e165PlayRitualFx(fx) {
  if (typeof document === 'undefined' || typeof window === 'undefined') return null;
  const hook = { active: false, fx, skipped: '', dpr: 0, cap: 0, maxParticles: 0, frames: 0 };
  try { window[HOOK] = hook; } catch { /* noop */ }
  if (reducedMotion()) { hook.skipped = 'reduced-motion'; return null; }

  const W = Math.max(1, window.innerWidth);
  const H = Math.max(1, window.innerHeight);
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const cap = e165FxParticleCap(W);
  hook.dpr = dpr; hook.cap = cap;
  const canvas = document.createElement('canvas');
  canvas.id = 'ks-e165-fx-canvas';
  canvas.setAttribute('data-ks-e165-fx', fx);
  canvas.setAttribute('aria-hidden', 'true');
  canvas.style.cssText = 'position:fixed;inset:0;width:100vw;height:100vh;pointer-events:none;z-index:901;';
  canvas.width = Math.round(W * dpr);
  canvas.height = Math.round(H * dpr);
  const ctx = canvas.getContext('2d', { alpha: true });
  if (!ctx) return null;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  document.body.appendChild(canvas);

  const S = {
    gold: sprite(GOLD, 48, 0.18), amber: sprite(AMBER, 48, 0.16), silver: sprite(SILVER, 40, 0.2),
    ember: sprite(AMBER, 20, 0.3), petal: petalSprite(GOLD, 44), halo: haloSprite(160),
  };
  const parts = [];
  let raf = 0;
  let stopped = false;
  const t0 = performance.now();

  const pick = (arr) => arr[(Math.random() * arr.length) | 0];
  const count = (f) => Math.max(1, Math.min(cap, Math.round(cap * f)));

  /* ── 初始化粒子集（按模板） ── */
  if (fx === 'champagne_fireworks') {
    // 三簇升空星尘烟火：先升后爆（生命期错峰），余下为漂浮金尘
    const n = count(1);
    for (let i = 0; i < n; i += 1) {
      const burst = i % 3;
      parts.push({
        x: W * (0.3 + burst * 0.2) + rnd(-30, 30), y: H * 0.92, vx: rnd(-14, 14), vy: rnd(-H * 0.55, -H * 0.42) / 1000,
        life: 0, ttl: rnd(2300, 3600), r: rnd(2.2, 4.2), spr: pick([S.gold, S.gold, S.amber, S.silver]), kind: 'spark',
        burstAt: rnd(700, 1100), g: 0.00016, tw: rnd(0, 6),
      });
    }
  } else if (fx === 'gilded_snow') {
    const n = count(0.9);
    for (let i = 0; i < n; i += 1) {
      parts.push({ x: rnd(0, W), y: rnd(-H * 0.3, H), vx: rnd(-10, 10), vy: rnd(26, 60), life: 0, ttl: rnd(3200, 4600), r: rnd(1.6, 4.6),
        spr: pick([S.silver, S.gold, S.silver]), kind: 'snow', sway: rnd(0, 6), tw: rnd(0, 6) });
    }
  } else if (fx === 'amber_lanterns') {
    const n = count(0.5);
    for (let i = 0; i < n; i += 1) {
      parts.push({ x: rnd(W * 0.08, W * 0.92), y: H + rnd(10, 260), vx: 0, vy: rnd(-34, -18), life: 0, ttl: rnd(3400, 4800), r: rnd(5, 11),
        spr: pick([S.amber, S.ember, S.gold]), kind: 'lantern', sway: rnd(0, 6), tw: rnd(0, 6) });
    }
  } else if (fx === 'gold_petals') {
    const n = count(0.7);
    for (let i = 0; i < n; i += 1) {
      parts.push({ x: rnd(0, W), y: rnd(-H * 0.5, -10), vx: rnd(-18, 18), vy: rnd(40, 90), life: 0, ttl: rnd(3400, 4800), r: rnd(9, 16),
        spr: S.petal, kind: 'petal', rot: rnd(0, 6.28), vr: rnd(-1.6, 1.6), sway: rnd(0, 6) });
    }
  } else {
    // lunar_halo：极简银金边缘月晕（单一光晕淡入淡出）＋ 少量银金微尘
    parts.push({ x: W * 0.5, y: H * 0.3, vx: 0, vy: 0, life: 0, ttl: E165_FX_DURATION_MS, r: Math.min(W, H) * 0.26, spr: S.halo, kind: 'halo' });
    const n = count(0.25);
    for (let i = 0; i < n; i += 1) {
      parts.push({ x: rnd(0, W), y: rnd(0, H * 0.7), vx: rnd(-6, 6), vy: rnd(-10, -3), life: 0, ttl: rnd(2600, 4200), r: rnd(1.4, 3),
        spr: pick([S.gold, S.silver]), kind: 'mote', tw: rnd(0, 6) });
    }
  }

  const onVis = () => { if (document.visibilityState === 'hidden') api.stop(); };
  document.addEventListener('visibilitychange', onVis);

  const frame = (now) => {
    if (stopped) return;
    const t = now - t0;
    const fade = t < E165_FX_DURATION_MS ? 1 : Math.max(0, 1 - (t - E165_FX_DURATION_MS) / FADE_MS);
    ctx.clearRect(0, 0, W, H);
    let alive = 0;
    for (const p of parts) {
      p.life += 16.7;
      const k = p.life / p.ttl;
      if (k >= 1) continue;
      alive += 1;
      const tw = p.tw == null ? 1 : 0.72 + 0.28 * Math.sin(p.life / 160 + p.tw);
      if (p.kind === 'spark') {
        if (p.life >= p.burstAt) {
          // 爆裂：速度向外扩散并衰减
          if (!p.burst) { p.burst = true; const a = rnd(0, Math.PI * 2); const sp = rnd(90, 240); p.vx = Math.cos(a) * sp / 1000; p.vy = Math.sin(a) * sp / 1000 - 60 / 1000; p.g = 0.00022; }
          p.vy += p.g * 16.7 * 16.7;
        }
        p.x += p.vx * 16.7; p.y += p.vy * 16.7;
        ctx.globalAlpha = Math.min(1, k * 6) * (1 - k) * tw * fade;
        ctx.drawImage(p.spr, p.x - p.r, p.y - p.r, p.r * 2, p.r * 2);
      } else if (p.kind === 'snow' || p.kind === 'mote') {
        p.sway = (p.sway || 0) + 0.02;
        p.x += (p.vx + Math.sin(p.sway) * 8) * 16.7; p.y += p.vy * 16.7;
        ctx.globalAlpha = Math.min(1, k * 5) * (1 - k) * tw * fade;
        ctx.drawImage(p.spr, p.x - p.r, p.y - p.r, p.r * 2, p.r * 2);
      } else if (p.kind === 'lantern') {
        p.sway += 0.012;
        p.x += Math.sin(p.sway) * 10 * 16.7 * 0.1; p.y += p.vy * 16.7;
        ctx.globalAlpha = Math.min(1, k * 4) * (1 - k) * tw * fade * 0.9;
        const r = p.r * (1 + 0.06 * Math.sin(p.life / 220));
        ctx.drawImage(p.spr, p.x - r * 2, p.y - r * 2, r * 4, r * 4);
      } else if (p.kind === 'petal') {
        p.sway += 0.03;
        p.rot += p.vr * 0.016;
        p.x += (p.vx + Math.sin(p.sway) * 22) * 16.7; p.y += p.vy * 16.7;
        ctx.globalAlpha = Math.min(1, k * 4) * (1 - k) * fade;
        ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot);
        ctx.drawImage(p.spr, -p.r, -p.r * 0.62, p.r * 2, p.r * 1.24);
        ctx.restore();
      } else {
        // halo：呼吸式放大，银金边缘
        const grow = 0.6 + 0.5 * Math.sin(Math.min(1, k) * Math.PI * 0.5);
        // 🩹 E165.1：亮环 Sprite＋峰值 0.92 透明度（旧弥散软光 0.55 在深空背景上几乎不可见）
        ctx.globalAlpha = Math.min(1, k * 3) * (1 - k) * fade * 0.92;
        ctx.drawImage(p.spr, p.x - p.r * grow, p.y - p.r * grow, p.r * 2 * grow, p.r * 2 * grow);
        ctx.globalAlpha *= 0.35;
        ctx.drawImage(S.silver, p.x - p.r * 0.6 * grow, p.y - p.r * 0.6 * grow, p.r * 1.2 * grow, p.r * 1.2 * grow);
      }
    }
    ctx.globalAlpha = 1;
    hook.frames += 1;
    if (alive > hook.maxParticles) hook.maxParticles = alive;
    if (t >= E165_FX_DURATION_MS + FADE_MS || alive === 0) { api.stop(); return; }
    raf = requestAnimationFrame(frame);
  };

  let doneResolve;
  const done = new Promise((r) => { doneResolve = r; });
  const api = {
    done,
    stop() {
      if (stopped) return;
      stopped = true;
      cancelAnimationFrame(raf);
      document.removeEventListener('visibilitychange', onVis);
      try { ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, canvas.width, canvas.height); } catch { /* noop */ }
      canvas.width = 0; canvas.height = 0; // 释放绘制缓冲
      if (canvas.parentNode) canvas.parentNode.removeChild(canvas);
      hook.active = false;
      doneResolve();
    },
  };
  hook.active = true;
  raf = requestAnimationFrame(frame);
  return api;
}

/** 是否有仪式光效画布在挂（供验收与组件重入判定） */
export function e165FxCanvasCount() {
  if (typeof document === 'undefined') return 0;
  return document.querySelectorAll('canvas[data-ks-e165-fx]').length;
}
