import { useEffect, useSyncExternalStore } from 'react';

/**
 * 桌面端氛围背景「登记处」（🌌 E172.2 主公军令 2026-12-23）
 *
 * 背景 AmbientBackdrop 自 E172.2 起统一挂载在 App 根层（单实例），各页面不再各自挂载，改为在这里登记
 * 「我需要背景」。输入页与解码加载过渡页先后登记 / 注销时，背景是**同一个实例持续渲染** ——
 * 点下「开始测算 / 开始解码」的瞬间不会卸载重建，因而没有闪黑、星辰粒子也不会重置。
 *
 * 计数归零后延迟一拍（下一个宏任务）才对外公布「不需要背景」：
 * React 在同一次提交里先执行卸载页面的注销、再执行新挂载页面的登记，两者之间计数会短暂为 0；
 * 若立刻卸载背景就会出现一帧黑底。延迟一拍后计数已被新页面重新抬高，背景得以原地保留。
 *
 * 移动端（< 768px）：AmbientBackdrop 自身返回 null，登记不产生任何 DOM 或媒体请求。
 */

let count = 0;
let announced = false; // 对外快照：是否应当挂载背景
let pendingRelease: ReturnType<typeof setTimeout> | null = null;
const listeners = new Set<() => void>();

function emit() {
  for (const l of listeners) l();
}

/** 登记一次「需要背景」，返回注销函数（引用计数） */
export function ambientAcquire(): () => void {
  count += 1;
  if (pendingRelease !== null) {
    clearTimeout(pendingRelease);
    pendingRelease = null;
  }
  if (!announced) {
    announced = true;
    emit();
  }
  return () => {
    count = Math.max(0, count - 1);
    if (count > 0 || pendingRelease !== null) return;
    pendingRelease = setTimeout(() => {
      pendingRelease = null;
      if (count === 0 && announced) {
        announced = false;
        emit();
      }
    }, 0);
  };
}

/** 当前是否公布「需要背景」（只读快照，供审计与排障） */
export function ambientIsAnnounced(): boolean {
  return announced;
}

/** 组件内登记：active 为 true 期间保持背景挂载，变 false 或卸载时注销 */
export function useAmbientActivation(active: boolean): void {
  useEffect(() => {
    if (!active) return;
    return ambientAcquire();
  }, [active]);
}

/** App 根层订阅：当前是否应当挂载背景 */
export function useAmbientActive(): boolean {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    () => announced,
    () => false,
  );
}
