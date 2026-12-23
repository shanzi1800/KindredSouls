import CelestialBackground from './CelestialBackground';
import { useIsDesktopViewport } from '../hooks/useIsDesktopViewport';

/**
 * AmbientBackdrop —— 输入页静音氛围背景（🌌 E172 主公军令 2026-12-23）
 *
 * 为「缘分密码输入页」与「财富密码输入页（/wealth）」复用首页原生动态氛围背景。
 *
 * 🔴 移动端零侵入红线（< 768px）：本组件在移动端视口直接返回 null ——
 *    不挂载任何背景视频 / 动效 DOM，不发起任何背景媒体网络请求。
 *    CSS 层另有同断点 display:none 兜底（.ks-ambient-* 默认隐藏，仅 ≥768px 解禁）＝ 双保险。
 *
 * 🔇 严格静音 + 广告解耦：三参全开（disableAudio / hideAudioControls / disableAdPlaylist）
 *    - 不挂载音频引擎、不初始化 BGM、不渲染任何音量/静音开关；<video> 恒 muted + volume = 0
 *    - 永久锁定 ambient 氛围素材，不拉取 bg-queue.json，不轮播 15s/30s 商业广告
 *
 * 层序（桌面端）：背景层 z-index 0（滤镜柔化：brightness .75 + blur 2px）→ 压暗蒙版 z-index 1 →
 *    表单主容器 z-index 10（由调用方抬升）。两层均 position: fixed; pointer-events: none。
 */

export const E172_AMBIENT_PROPS = {
  disableAudio: true,
  hideAudioControls: true,
  disableAdPlaylist: true,
} as const;

export default function AmbientBackdrop() {
  const isDesktop = useIsDesktopViewport();
  if (!isDesktop) return null;
  return (
    <>
      {/* 底层：首页原生氛围背景（静音 · 氛围锁定）；容器施加轻度柔化，防抢表单焦点 */}
      <div className="ks-ambient-bg" data-testid="e172-ambient-bg" aria-hidden="true">
        <CelestialBackground {...E172_AMBIENT_PROPS} />
      </div>
      {/* 上层：降噪压暗蒙版 —— 中心表单区深、左右边缘微透光 */}
      <div className="ks-ambient-veil" data-testid="e172-ambient-veil" aria-hidden="true" />
    </>
  );
}
