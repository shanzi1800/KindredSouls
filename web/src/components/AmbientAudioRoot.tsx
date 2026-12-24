import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useTranslation } from 'react-i18next';
import { useAmbientActive } from '../lib/ambientActive';
import { bgmInit, bgmSetScene, bgmToggle, useBgmSnapshot } from '../lib/ambientAudio';

/**
 * AmbientAudioRoot —— 全站背景音乐根层音频单例 + 全局迷你静音开关（🌌 E172.6 主公军令 2026-12-23）
 *
 * 挂载在 App 的兄弟位（main.tsx），全生命周期只挂一次 ⇒ 首页 / 输入页 / 加载页 / 报告页切换时
 * 底层 <audio> 永不卸载重建，currentTime 持续顺滑推进（引擎见 lib/ambientAudio.ts）。
 *
 * 场景音量：由氛围背景登记处派生 —— 登记中（输入 / 加载 / 报告页）＝ focus 65%，否则 home 100%，
 * 与星空背景同一套登记信号，页面无需再各自接线。
 *
 * 迷你开关：portal 到 body，固定于左上安全区，层级 z-index 50（高于前景 z10 与背景 z0，
 * 低于灵宠抽屉 z900 与各登录 / 付费弹窗）。弹窗若渲染在 z10 的前景层内（层级被困在前景之下），
 * 「遮挡自适应」会检测到覆盖本按钮的全屏对话框并自动隐去，保证开关恒在所有对话框之下。
 */

export const BGM_SWITCH_ATTR = 'data-ks-bgm-switch';

const LABELS: Record<string, { play: string; mute: string }> = {
  zh: { play: '开启背景音乐', mute: '关闭背景音乐' },
  en: { play: 'Play background music', mute: 'Mute background music' },
  fr: { play: 'Activer la musique de fond', mute: 'Couper la musique de fond' },
  es: { play: 'Reproducir la música de fondo', mute: 'Silenciar la música de fondo' },
  th: { play: 'เปิดเพลงพื้นหลัง', mute: 'ปิดเพลงพื้นหลัง' },
  vi: { play: 'Bật nhạc nền', mute: 'Tắt nhạc nền' },
};

const HIDDEN_STYLE: React.CSSProperties = { visibility: 'hidden', pointerEvents: 'none' };

/** 覆盖在按钮之上的全屏对话框检测（role=dialog / aria-modal / 行内高层级 fixed 层） */
export function isBgmSwitchCovered(btn: HTMLElement, doc: Document = document): boolean {
  const r = btn.getBoundingClientRect();
  if (r.width === 0 || r.height === 0) return false;
  const cx = r.left + r.width / 2;
  const cy = r.top + r.height / 2;
  const vw = doc.defaultView ? doc.defaultView.innerWidth : 0;
  const vh = doc.defaultView ? doc.defaultView.innerHeight : 0;
  if (!vw || !vh) return false;
  const candidates = doc.querySelectorAll<HTMLElement>('[role="dialog"], [aria-modal="true"], [style*="z-index"]');
  for (const el of Array.from(candidates)) {
    if (el === btn || el.contains(btn) || btn.contains(el)) continue;
    const cs = doc.defaultView!.getComputedStyle(el);
    if (cs.position !== 'fixed' || cs.display === 'none' || cs.visibility === 'hidden') continue;
    if (parseFloat(cs.opacity) < 0.05) continue;
    const z = parseInt(cs.zIndex, 10);
    if (!(z >= 900)) continue;
    const b = el.getBoundingClientRect();
    if (b.width < vw * 0.9 || b.height < vh * 0.9) continue;
    if (cx < b.left || cx > b.right || cy < b.top || cy > b.bottom) continue;
    return true;
  }
  return false;
}

function useOverlayCovered(ref: React.RefObject<HTMLButtonElement | null>): boolean {
  const [covered, setCovered] = useState(false);
  useEffect(() => {
    const btn = ref.current;
    if (!btn || typeof MutationObserver === 'undefined') return;
    let timer: ReturnType<typeof setTimeout> | null = null;
    const run = () => {
      timer = null;
      setCovered(isBgmSwitchCovered(btn));
    };
    const schedule = () => {
      if (timer !== null) return;
      timer = setTimeout(run, 80);
    };
    const mo = new MutationObserver(schedule);
    try {
      mo.observe(document.body, {
        childList: true,
        subtree: true,
        attributes: true,
        attributeFilter: ['style', 'class', 'aria-modal', 'hidden', 'open'],
      });
    } catch {
      /* 观察不可用 ⇒ 退化为纯层级保证 */
    }
    window.addEventListener('resize', schedule);
    run();
    return () => {
      mo.disconnect();
      window.removeEventListener('resize', schedule);
      if (timer !== null) clearTimeout(timer);
    };
  }, [ref]);
  return covered;
}

export default function AmbientAudioRoot() {
  const focus = useAmbientActive();
  const snap = useBgmSnapshot();
  const btnRef = useRef<HTMLButtonElement>(null);
  const covered = useOverlayCovered(btnRef);
  const { i18n } = useTranslation();
  const lang = (i18n.language || 'en').split('-')[0];
  const dict = LABELS[lang] || LABELS.en;
  const audible = snap.state === 'playing';
  const label = audible ? dict.mute : dict.play;

  useEffect(() => {
    bgmInit();
  }, []);
  useEffect(() => {
    bgmSetScene(focus ? 'focus' : 'home');
  }, [focus]);

  if (typeof document === 'undefined') return null;
  return createPortal(
    <button
      ref={btnRef}
      type="button"
      className="ks-bgm-switch"
      data-ks-bgm-switch={snap.state}
      data-ks-bgm-covered={covered ? 'true' : undefined}
      aria-label={label}
      title={label}
      onClick={bgmToggle}
      style={covered ? HIDDEN_STYLE : undefined}
    >
      {audible ? <IconOn /> : <IconOff />}
    </button>,
    document.body,
  );
}

function IconOn() {
  return (
    <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d="M4 9.5v5h3.2L12 18.5v-13L7.2 9.5H4z" />
      <path d="M15.2 9.2a4 4 0 0 1 0 5.6" />
      <path d="M17.6 6.8a7.4 7.4 0 0 1 0 10.4" />
    </svg>
  );
}

function IconOff() {
  return (
    <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d="M4 9.5v5h3.2L12 18.5v-13L7.2 9.5H4z" />
      <path d="M15.5 9.5l5 5" />
      <path d="M20.5 9.5l-5 5" />
    </svg>
  );
}
