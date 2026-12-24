import { useEffect, useSyncExternalStore } from 'react';
import { BG_VIDEOS, ambientOnlyQueue } from './bgQueue.ts';

/**
 * ambientAudio.ts —— 全站背景音乐「根层音频单例」（🌌 E172.6 主公军令 2026-12-23）
 *
 * ── 查明的首页原音频机制 ────────────────────────────────────────────────
 *   首页背景音乐不是独立 <audio>，也不是 Web Audio 合成，而是背景 <video src="/cosmic_bg.mp4">
 *   自带的 AAC 音轨（单声道 44.1kHz）：视频默认 muted，首次 click / touchstart 时对 video
 *   取消静音发声。子页面（E172 起）三参全开绝对静音。
 *   缺陷：首页与子页面各自持有一支 <video>，从报告页回首页时两支 video 在 DOM 并存 1–2 帧
 *   （ambientActive 归零延迟一拍卸载），音轨挂在 video 上就存在 16–33ms 的双轨窗口。
 *
 * ── E172.6 方案：音画彻底分离 ──────────────────────────────────────────
 *   · 全站所有 <video> 恒 muted + volume 0（见 CelestialBackground）—— 任何时刻 video 都不发声；
 *   · 背景音乐由本模块创建的**唯一** <audio> 元素承载（恒为 ambient 氛围素材，loop），
 *     挂在 body 下、全生命周期只创建一次、切页不卸载不重建 ⇒ currentTime 只增不归零，
 *     从物理机制上保证「活跃音乐轨 ≤ 1」，16ms 并存窗口内不可能叠音；
 *   · 音源恒取氛围素材首支（ambientOnlyQueue），广告 / 短剧的音轨永不进入本单例；
 *   · 音量：首页 100%，输入 / 加载 / 报告页 65%，约 400ms 平滑过渡；优先 Web Audio GainNode，
 *     降级为 <audio>.volume（赋值静默容错，iOS 只读属性绝不抛错）；
 *   · 静音偏好持久化 ks_bgm_muted（仅用户点击开关时写入），全站跨页同步（含多标签页 storage 事件）；
 *   · 自动播放被拦截（分享链接空降，无用户手势）⇒ play() 的 NotAllowedError 静默捕获，
 *     状态如实显示「待播」，首次用户手势（或点击音频开关）再唤醒，绝不弹窗、绝不卡表单。
 *
 * 纯前端：零网络接口（音源即首页背景视频文件）、零后端、零支付。
 */

export const BGM_MUTED_KEY = 'ks_bgm_muted';
/** 音源：氛围素材首支（与首页背景视频同文件；广告 / 短剧音轨永不进入） */
export const BGM_SRC: string = (ambientOnlyQueue(BG_VIDEOS)[0] || BG_VIDEOS[0]).src;
/** 场景音量曲线：首页 100% 基准；输入 / 加载 / 报告页 65% */
export const BGM_SCENE_VOLUME = { home: 1, focus: 0.65 } as const;
export type BgmScene = keyof typeof BGM_SCENE_VOLUME;
/** 场景切换平滑过渡时长（毫秒，落在军令 300–500ms 区间） */
export const BGM_RAMP_MS = 400;
/** 静音淡出时长（毫秒） */
export const BGM_MUTE_RAMP_MS = 200;
/** 根层 <audio> 单例标记与稳定实例号（全生命周期恒定） */
export const BGM_ELEMENT_ATTR = 'data-ks-bgm';
export const BGM_ELEMENT_ID = 'ks-bgm-root-singleton';
export const BGM_INSTANCE_ID = 'ks-bgm-root-singleton-v1';

export type BgmState = 'muted' | 'blocked' | 'playing';
export type BgmMode = 'none' | 'element' | 'webaudio';

export interface BgmSnapshot {
  /** 实例号：全生命周期恒定，切页前后比对即可证明未卸载重建 */
  instanceId: string;
  /** muted＝用户静音；blocked＝未静音但被自动播放策略拦截（待播）；playing＝播放中 */
  state: BgmState;
  scene: BgmScene;
  prefMuted: boolean;
  mode: BgmMode;
  /** 当前目标音量（0–1） */
  target: number;
  /** 当前生效音量（0–1，取增益节点或元素音量） */
  gain: number;
  src: string;
}

interface Engine {
  el: HTMLAudioElement;
  ctx: AudioContext | null;
  gain: GainNode | null;
  prefMuted: boolean;
  playing: boolean;
  scene: BgmScene;
  mode: BgmMode;
  playSeq: number;
  settleTimer: ReturnType<typeof setTimeout> | null;
  rafId: number;
  muteTimer: ReturnType<typeof setTimeout> | null;
}

let engine: Engine | null = null;
let snapshot: BgmSnapshot = {
  instanceId: BGM_INSTANCE_ID,
  state: 'blocked',
  scene: 'home',
  prefMuted: false,
  mode: 'none',
  target: 0,
  gain: 0,
  src: BGM_SRC,
};
const listeners = new Set<() => void>();

/** 用户静音偏好：仅当用户点过开关（写入 '1' / '0'）才生效；未写入 ⇒ 不静音（沿用首页「首次交互出声」） */
function readPref(): boolean {
  try {
    return localStorage.getItem(BGM_MUTED_KEY) === '1';
  } catch {
    return false;
  }
}

function writePref(muted: boolean): void {
  try {
    localStorage.setItem(BGM_MUTED_KEY, muted ? '1' : '0');
  } catch {
    /* 隐私模式等存储不可用 ⇒ 静默（本次会话内仍生效） */
  }
}

function targetOf(e: Engine): number {
  return e.prefMuted || !e.playing ? 0 : BGM_SCENE_VOLUME[e.scene];
}

function currentLevel(): number {
  if (!engine) return 0;
  if (engine.gain && engine.ctx) {
    try {
      return engine.gain.gain.value;
    } catch {
      return 0;
    }
  }
  try {
    return engine.el.volume;
  } catch {
    return 1;
  }
}

function publish(): void {
  const e = engine;
  if (!e) return;
  snapshot = {
    instanceId: BGM_INSTANCE_ID,
    state: e.prefMuted ? 'muted' : e.playing ? 'playing' : 'blocked',
    scene: e.scene,
    prefMuted: e.prefMuted,
    mode: e.mode,
    target: targetOf(e),
    gain: currentLevel(),
    src: BGM_SRC,
  };
  for (const l of listeners) l();
  // 观测钩子：<html data-ks-bgm-*>（供本地 / 线上实证与排障；不参与任何业务逻辑）
  if (typeof document !== 'undefined') {
    try {
      const root = document.documentElement;
      root.dataset.ksBgm = snapshot.state;
      root.dataset.ksBgmScene = snapshot.scene;
      root.dataset.ksBgmTarget = String(snapshot.target);
      root.dataset.ksBgmGain = String(snapshot.gain);
      root.dataset.ksBgmMode = snapshot.mode;
      root.dataset.ksBgmId = snapshot.instanceId;
    } catch {
      /* 观测钩子失败不影响播放 */
    }
  }
}

/** 平滑增益过渡：优先 Web Audio 线性斜坡；降级为 <audio>.volume 逐帧插值（赋值静默容错） */
function ramp(target: number, ms: number): void {
  const e = engine;
  if (!e) return;
  if (e.settleTimer !== null) clearTimeout(e.settleTimer);
  if (e.rafId !== 0) cancelAnimationFrame(e.rafId);
  e.rafId = 0;
  const from = currentLevel();
  if (e.gain && e.ctx) {
    const p = e.gain.gain;
    const now = e.ctx.currentTime;
    try {
      if (typeof p.cancelAndHoldAtTime === 'function') p.cancelAndHoldAtTime(now);
      else {
        p.cancelScheduledValues(now);
        p.setValueAtTime(from, now);
      }
      p.linearRampToValueAtTime(target, now + ms / 1000);
    } catch {
      try {
        p.value = target;
      } catch {
        /* 增益节点不可用 ⇒ 保持现状 */
      }
    }
    publish();
    // 两次对账发布：斜坡刚结束时 + 稍后（WebKit 的 gain.value 由渲染线程延迟回填，需二次读取才准）
    e.settleTimer = setTimeout(() => {
      e.settleTimer = setTimeout(() => {
        e.settleTimer = null;
        publish();
      }, 400);
      publish();
    }, ms + 60);
    return;
  }
  // 降级路径：直接设置 .volume（iOS Safari 该属性只读 ⇒ 赋值被忽略，try/catch 静默容错）
  const start = performance.now();
  const step = () => {
    const k = Math.min(1, (performance.now() - start) / ms);
    try {
      e.el.volume = Math.max(0, Math.min(1, from + (target - from) * k));
    } catch {
      /* 只读属性 ⇒ 静默 */
    }
    if (k < 1) e.rafId = requestAnimationFrame(step);
    else {
      e.rafId = 0;
      publish();
    }
  };
  e.rafId = requestAnimationFrame(step);
}

/**
 * 建立 Web Audio 增益链（仅在用户手势内调用——避免无手势创建 AudioContext 触发策略告警）。
 * 任意一步失败 ⇒ 静默留在 element 降级模式。
 */
function ensureGraph(): void {
  const e = engine;
  if (!e || typeof window === 'undefined') return;
  if (e.ctx && e.gain) {
    if (e.ctx.state === 'suspended') e.ctx.resume().catch(() => { /* 未解锁 ⇒ 静默 */ });
    return;
  }
  try {
    const w = window as unknown as { AudioContext?: typeof AudioContext; webkitAudioContext?: typeof AudioContext };
    const AC = w.AudioContext || w.webkitAudioContext;
    if (!AC) return;
    const ctx = new AC();
    const gain = ctx.createGain();
    gain.gain.value = currentLevel();
    const src = ctx.createMediaElementSource(e.el);
    src.connect(gain);
    gain.connect(ctx.destination);
    e.ctx = ctx;
    e.gain = gain;
    e.mode = 'webaudio';
    try {
      e.el.volume = 1; // 此后音量统一由增益节点承担
    } catch {
      /* 只读属性 ⇒ 无影响 */
    }
    if (ctx.state === 'suspended') ctx.resume().catch(() => { /* 未解锁 ⇒ 静默 */ });
  } catch {
    e.ctx = null;
    e.gain = null;
    e.mode = 'element';
  }
}

async function play(gesture: boolean): Promise<void> {
  const e = engine;
  if (!e || e.prefMuted) return;
  const seq = ++e.playSeq;
  if (e.muteTimer !== null) {
    clearTimeout(e.muteTimer);
    e.muteTimer = null;
  }
  if (gesture) ensureGraph();
  try {
    e.el.muted = false;
    if (!e.gain) {
      try {
        e.el.volume = 0; // 淡入起点
      } catch {
        /* 只读属性 ⇒ 直接以原音量起播 */
      }
    }
    await e.el.play();
    if (seq !== e.playSeq || engine !== e) return;
    e.playing = true;
    publish();
    ramp(targetOf(e), BGM_RAMP_MS);
  } catch {
    // 自动播放被拦截（NotAllowedError）或被打断（AbortError）⇒ 静默降级为「待播」，绝不抛出
    if (seq !== e.playSeq || engine !== e) return;
    e.playing = false;
    try {
      e.el.muted = true;
    } catch {
      /* 静默 */
    }
    publish();
  }
}

function mute(): void {
  const e = engine;
  if (!e) return;
  e.prefMuted = true;
  writePref(true);
  ++e.playSeq; // 作废在途 play()
  publish();
  ramp(0, BGM_MUTE_RAMP_MS);
  if (e.muteTimer !== null) clearTimeout(e.muteTimer);
  e.muteTimer = setTimeout(() => {
    e.muteTimer = null;
    if (!e.prefMuted) return;
    // 静音期间不暂停：时间轴照常推进（取消静音即原地续播，零起播间隙、零回跳），仅元素自身兜底闭音
    try {
      e.el.muted = true;
    } catch {
      /* 静默 */
    }
    publish();
  }, BGM_MUTE_RAMP_MS + 40);
}

function unmute(gesture: boolean): void {
  const e = engine;
  if (!e) return;
  e.prefMuted = false;
  writePref(false);
  publish();
  void play(gesture);
}

function onGesture(ev: Event): void {
  const e = engine;
  if (!e || e.prefMuted || e.playing) return;
  const t = ev.target as Element | null;
  // 音频开关自身的点击由开关处理（避免「先唤醒再翻转」）
  if (t && typeof t.closest === 'function' && t.closest('[data-ks-bgm-switch]')) return;
  void play(true);
}

function onStorage(ev: StorageEvent): void {
  if (ev.key !== BGM_MUTED_KEY || !engine) return;
  const muted = ev.newValue === '1';
  if (muted === engine.prefMuted) return;
  if (muted) mute();
  else unmute(false);
}

/** 根层初始化（幂等）：创建唯一 <audio>、绑定手势与跨标签页同步，并做首次播放尝试 */
export function bgmInit(): void {
  if (engine || typeof document === 'undefined' || typeof window === 'undefined') return;
  const el = document.createElement('audio');
  el.setAttribute(BGM_ELEMENT_ATTR, BGM_ELEMENT_ID);
  el.setAttribute('aria-hidden', 'true');
  el.tabIndex = -1;
  el.loop = true;
  el.preload = 'auto';
  el.muted = true;
  el.src = BGM_SRC;
  el.style.display = 'none';
  document.body.appendChild(el);
  engine = {
    el,
    ctx: null,
    gain: null,
    prefMuted: readPref(),
    playing: false,
    scene: 'home',
    mode: 'element',
    playSeq: 0,
    settleTimer: null,
    rafId: 0,
    muteTimer: null,
  };
  el.addEventListener('playing', () => {
    if (!engine || engine.el !== el) return;
    engine.playing = true;
    publish();
  });
  // 系统打断（来电 / 其它应用抢占）⇒ 如实回落「待播」，下次手势自动续播
  // 静音期元素保持播放（muted），只有系统打断才会触发 pause
  el.addEventListener('pause', () => {
    if (!engine || engine.el !== el || el.ended) return;
    if (el.paused && !engine.prefMuted) {
      engine.playing = false;
      publish();
    }
  });
  el.addEventListener('error', () => {
    if (!engine || engine.el !== el) return;
    engine.playing = false;
    publish();
  });
  for (const type of ['pointerup', 'touchend', 'click', 'keydown']) {
    document.addEventListener(type, onGesture, { capture: true, passive: true });
  }
  window.addEventListener('storage', onStorage);
  publish();
  void play(false);
}

/** 音频开关点击：静音 ⇄ 播放；「待播」态下点击＝唤醒（不翻转偏好） */
export function bgmToggle(): void {
  const e = engine;
  if (!e) return;
  if (e.prefMuted) unmute(true);
  else if (!e.playing) {
    writePref(false); // 用户主动开启 ⇒ 同步偏好（跨页 / 多标签页保持播放）
    void play(true);
  } else mute();
}

/** 场景切换（首页 home / 输入·加载·报告 focus）：平滑过渡到对应音量 */
export function bgmSetScene(scene: BgmScene): void {
  const e = engine;
  if (!e || e.scene === scene) return;
  e.scene = scene;
  publish();
  if (e.playing) ramp(targetOf(e), BGM_RAMP_MS);
}

/** 当前快照（只读） */
export function bgmSnapshot(): BgmSnapshot {
  return snapshot;
}

/** 根层订阅：音频状态变化即重渲染开关 */
export function useBgmSnapshot(): BgmSnapshot {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    () => snapshot,
    () => snapshot,
  );
}

/** 组件内声明场景：active 为 true 期间为 focus，否则 home */
export function useBgmScene(focus: boolean): void {
  useEffect(() => {
    bgmSetScene(focus ? 'focus' : 'home');
  }, [focus]);
}

/** 调试 / 实证钩子（只读，供本地与产线 Playwright 核验单实例与音量） */
export function bgmDebugElement(): HTMLAudioElement | null {
  return engine ? engine.el : null;
}

export function bgmDebugGain(): GainNode | null {
  return engine ? engine.gain : null;
}
