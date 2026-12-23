import { useSyncExternalStore } from 'react';

/**
 * useIsDesktopViewport —— 桌面端视口判据（🌌 E172 主公军令 2026-12-23）
 *
 * 与 CSS 断点 `@media (min-width: 768px)` 同源：≥768px ⇒ true（桌面端），否则 false（移动端）。
 * 用途：条件渲染桌面端专属 DOM（氛围背景等）——移动端视口下相关子树**根本不挂载**，
 * 因而不会发起任何背景媒体网络请求，手机端布局 / 配色 / 性能与改动前完全一致。
 *
 * 实现取 useSyncExternalStore：首帧即取真实媒体查询结果（无「先按移动端渲染再纠正」的闪动），
 * 视口跨断点变化时同步重渲染（桌面缩窄到手机 ⇒ 桌面专属子树即时卸载）。
 */

export const DESKTOP_MEDIA_QUERY = '(min-width: 768px)';

let cachedMql: MediaQueryList | null = null;

function getMql(): MediaQueryList | null {
  if (cachedMql) return cachedMql;
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return null;
  cachedMql = window.matchMedia(DESKTOP_MEDIA_QUERY);
  return cachedMql;
}

function subscribe(onChange: () => void): () => void {
  const mql = getMql();
  if (!mql) return () => {};
  if (typeof mql.addEventListener === 'function') {
    mql.addEventListener('change', onChange);
    return () => mql.removeEventListener('change', onChange);
  }
  // 旧内核回退（Safari < 14）
  mql.addListener(onChange);
  return () => mql.removeListener(onChange);
}

function getSnapshot(): boolean {
  return getMql()?.matches ?? false;
}

function getServerSnapshot(): boolean {
  return false;
}

export function useIsDesktopViewport(): boolean {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}
