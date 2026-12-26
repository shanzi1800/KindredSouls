/**
 * familiarSfx.ts —— 灵宠微音效·Web Audio 原生纯合成
 * ═══════════════════════════════════════════════════════════════════════════
 * 🏆 E174（主公军令 2026-12-26）：伴音彻底听得清 × 自动解封 AudioContext × 严守静音红线
 *   · 根因（本役查明）：旧版仅在 playXxx() 被调用时才 bindUnlockOnce() 绑定窗口手势，
 *     而 play 由 scheduleIdle 的 setTimeout 触发（非用户手势）⇒ getCtx() 里的
 *     resume() 不在手势内调用，Chrome/Safari 自动播放策略下 AudioContext 恒 suspended，
 *     叠加 MASTER_GAIN=0.15 的极低主增益 ⇒ 满音量 BGM 下伴音实际听不见。
 *   · 治法：模块加载即绑全局手势（pointerdown/touchstart/keydown），在手势内同步
 *     resume()；导出 unlockFamiliarAudio() 供首页交互监听显式调用；主增益提至 0.42
 *     并串接 DynamicsCompressorNode 安全限幅防爆音；实时读 ks_bgm_muted 联动 E172.6
 *     全局静音开关（静音时严格静默）；prefers-reduced-motion 同样静默。
 *   · 音色：Milo＝两段错峰「咕噜上滑 → 清亮啵」＋星尘碎裂（与主/副双气泡破裂帧
 *     1.95s / 2.25s 精准对齐）；Sophia＝高八度泛音和弦多声部错落轻敲＋0.9s 柔美尾韵。
 *
 * 🔴 安全约束（军令钦定）：
 *   · 零外部 MP3 素材、零网络加载（永不 404）；SSR / 无 DOM / 无 AudioContext
 *     ⇒ 静默兜底**绝不抛错**（node:test 与构建环境守备）；
 *   · 全站 E172.6 单实例连播音频零触碰：本模块只新建自用 AudioContext 与增益链，
 *     不改 bgm 单例、不增删 <audio>/<video> 元素；
 *   · 音效永不阻断动效：任一合成步骤抛错均静默吞掉。
 */

/** 主增益出口（E174 提升 0.15→0.42，在满音量 BGM 下清晰入耳） */
export const FAMILIAR_SFX_MASTER_GAIN = 0.42;
/** 全局静音偏好键（E172.6 真源，实时读取、零写入） */
export const FAMILIAR_SFX_MUTED_KEY = 'ks_bgm_muted';
/** 待机总时长（与 CSS/调度器 3.0s 单源对齐） */
export const FAMILIAR_IDLE_MS = 3000;
/** 主/副气泡破裂时刻（秒，与 keyframes 65% / 75% 对齐） */
export const FAMILIAR_POP_MAIN_S = 1.95;
export const FAMILIAR_POP_SUB_S = 2.25;

let ctxRef: AudioContext | null = null;
let unlockBound = false;

/** 惰性取 AudioContext（SSR/无 API ⇒ null 静默兜底；单例保活） */
function getCtx(): AudioContext | null {
  if (typeof window === 'undefined') return null; // SSR/测试环境守卫
  try {
    if (!ctxRef) {
      const AC = (window as unknown as { AudioContext?: typeof AudioContext; webkitAudioContext?: typeof AudioContext })
        .AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AC) return null;
      ctxRef = new AC();
    }
    return ctxRef;
  } catch {
    return null; // 构造失败（被策略禁用等）⇒ 静默
  }
}

/** E172.6 全局静音状态（实时读，零缓存——多标签页 storage 事件后立刻生效） */
export function familiarSfxMuted(): boolean {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      if (window.localStorage.getItem(FAMILIAR_SFX_MUTED_KEY) === '1') return true;
    }
  } catch { /* 隐私模式不可用 ⇒ 继续查 reduced-motion */ }
  try {
    if (typeof window !== 'undefined' && window.matchMedia
      && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return true;
  } catch { /* 降级判失败不阻断音效 */ }
  return false;
}

/**
 * 🏆 E174：在**用户手势内**同步 resume() 解封（自动播放策略唯一合法窗口）。
 * 模块加载即绑全局监听；另导出供 FamiliarHomeCard 的交互监听显式调用，
 * 覆盖「点击静音键开启声音」「点击灵宠」「任意键盘/触摸」全路径。
 */
export function unlockFamiliarAudio(): void {
  const ctx = getCtx();
  if (!ctx) return;
  try {
    if (ctx.state === 'suspended') void ctx.resume().catch(() => { /* 未解锁前静默 */ });
  } catch { /* resume 不可用 ⇒ 静默 */ }
}

function bindUnlockOnce(): void {
  if (unlockBound || typeof window === 'undefined' || !window.addEventListener) return;
  unlockBound = true;
  try {
    for (const ev of ['pointerdown', 'touchstart', 'keydown']) {
      window.addEventListener(ev, unlockFamiliarAudio, { passive: true });
    }
  } catch { /* addEventListener 不可用 ⇒ 静默 */ }
}
bindUnlockOnce();

/** 主增益出口 + DynamicsCompressor 安全限幅（E174 防爆音） */
function masterOut(ctx: AudioContext): GainNode | null {
  try {
    const limiter = ctx.createDynamicsCompressor();
    limiter.threshold.value = -10;
    limiter.knee.value = 6;
    limiter.ratio.value = 12;
    limiter.attack.value = 0.003;
    limiter.release.value = 0.18;
    limiter.connect(ctx.destination);
    const g = ctx.createGain();
    g.gain.value = FAMILIAR_SFX_MASTER_GAIN;
    g.connect(limiter);
    return g;
  } catch {
    return null;
  }
}

/** 单次纯合成音（正弦/三角，带软渐入与指数衰减） */
function tone(ctx: AudioContext, out: GainNode, type: OscillatorType, f0: number, f1: number,
  at: number, dur: number, peak: number, attack = 0.012): void {
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(f0, at);
  if (f1 !== f0) osc.frequency.exponentialRampToValueAtTime(Math.max(20, f1), at + dur);
  g.gain.setValueAtTime(0.0001, at);
  g.gain.linearRampToValueAtTime(peak, at + Math.min(attack, dur / 3));
  g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
  osc.connect(g); g.connect(out);
  osc.start(at); osc.stop(at + dur + 0.02);
}

/**
 * 🎵 Sophia 空灵晶鸣（E174 重调）：高八度泛音和弦多声部错落轻敲
 *   ＋0.9s 柔美泛音尾韵，避开 BGM 中低频铺底，高频耐听不吵闹。
 */
export function playSophiaPurrChime(): void {
  if (familiarSfxMuted()) return;
  const ctx = getCtx();
  if (!ctx || ctx.state !== 'running') return;
  try {
    const out = masterOut(ctx);
    if (!out) return;
    const t0 = ctx.currentTime;
    // 三声部错落轻敲（1056/1584/2112Hz＝528/852 系高八度泛音和弦，清越通透）
    const chord: Array<[number, number, number]> = [
      [1056, 0, 0.62], [1584, 0.09, 0.40], [2112, 0.18, 0.26],
    ];
    for (const [f, off, peak] of chord) {
      tone(ctx, out, 'sine', f, f, t0 + off, 0.9, peak, 0.02);
    }
    // 0.9s 柔美泛音尾韵（二次轻敲＋缓慢消散）
    tone(ctx, out, 'sine', 2640, 2636, t0 + 0.34, 0.92, 0.16, 0.04);
    tone(ctx, out, 'sine', 792, 790, t0 + 0.46, 0.86, 0.12, 0.05);
  } catch { /* 合成失败 ⇒ 静默（音效永不阻断动效） */ }
}

/**
 * 🎵 Milo 双泡吐泡破裂音（E174 重调）：两段错峰「咕噜上滑 → 清亮啵」，
 *   与主泡 1.95s / 副泡 2.25s 的 CSS 破裂波纹帧精准对齐；加星尘炸散高亮点。
 */
export function playMiloBubblePop(): void {
  if (familiarSfxMuted()) return;
  const ctx = getCtx();
  if (!ctx || ctx.state !== 'running') return;
  try {
    const out = masterOut(ctx);
    if (!out) return;
    const t0 = ctx.currentTime;
    // ① 主泡：咕噜上滑（420→900Hz，水润）＋1.95s 清亮啵（900→200Hz 80ms 频降）
    tone(ctx, out, 'sine', 420, 900, t0 + 0.12, 1.6, 0.30, 0.09);
    const p1 = t0 + FAMILIAR_POP_MAIN_S;
    tone(ctx, out, 'triangle', 900, 200, p1, 0.09, 0.85, 0.006);
    tone(ctx, out, 'sine', 1680, 1660, p1 + 0.03, 0.30, 0.42, 0.006);
    // ② 副泡：延迟 0.27s 的更高更轻咕噜（560→1180Hz）＋2.25s 第二声清亮啵
    tone(ctx, out, 'sine', 560, 1180, t0 + 0.39, 1.6, 0.22, 0.08);
    const p2 = t0 + FAMILIAR_POP_SUB_S;
    tone(ctx, out, 'triangle', 1180, 260, p2, 0.08, 0.66, 0.006);
    tone(ctx, out, 'sine', 2240, 2220, p2 + 0.03, 0.26, 0.34, 0.006);
    // ③ 金尘炸散星芒（双泡破裂点各一记极短高频光点）
    tone(ctx, out, 'sine', 3160, 3140, p1 + 0.08, 0.18, 0.20, 0.004);
    tone(ctx, out, 'sine', 3560, 3540, p2 + 0.08, 0.16, 0.16, 0.004);
  } catch { /* 合成失败 ⇒ 静默（音效永不阻断动效） */ }
}
