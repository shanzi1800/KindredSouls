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
 * 层序（桌面端）：背景层 z-index 0（流光视频 + Canvas 星辰粒子层；零模糊、零降亮、opacity 1，与首页 1:1）→
 *    极轻中心局部托底 z-index 1（仅居中表单区 ≤ rgba(8,8,16,.28)，45% 处起完全透明，左右两侧星海 0 压暗）→
 *    表单主容器 z-index 10（由调用方抬升）。两层均 position: fixed; pointer-events: none。
 *
 * 🌌 E172.1（主公军令 2026-12-23）：首页动态星辰来自 CelestialBackground 内独立的 Canvas 粒子层（非视频自带），
 *    本组件整体复用该组件 ⇒ 星辰层随组件一并挂载，漂移/闪烁速率、密度、亮度与首页同源同参数。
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
      {/* 底层：首页原生氛围背景（静音 · 氛围锁定）—— 含流光视频与 Canvas 星辰粒子层，容器不做任何模糊/降亮 */}
      <div className="ks-ambient-bg" data-testid="e172-ambient-bg" aria-hidden="true">
        <CelestialBackground {...E172_AMBIENT_PROPS} />
      </div>
      {/* 上层：极轻中心局部托底 —— 只托住居中表单区，左右两侧星海完全透出原画 */}
      <div className="ks-ambient-veil" data-testid="e172-ambient-veil" aria-hidden="true" />
    </>
  );
}
