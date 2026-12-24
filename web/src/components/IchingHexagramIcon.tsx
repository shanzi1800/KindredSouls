// IchingHexagramIcon.tsx —— 易经卦象动态 SVG 绘卦（🔮 E172.7 主公军令 2026-12-24）
// 按当次测算的真实卦象 1:1 绘制：六十四卦画六爻（自下而上初爻在最下），八卦画三爻；阳爻 = 完整横线，阴爻 = 居中断开双短线。
// 数据解析见 lib/ichingHexagramLines.ts（卦名 / 卦符 / 卦序多语种兼容）；本组件不含任何写死的卦画。
// 画面锁定 28×28 视觉框（置于四卡统一的 40×40 徽章盒内）。

import React from 'react';
import { resolveHexagram } from '../lib/ichingHexagramLines.ts';

interface IchingHexagramIconProps {
  /** 卦名（六十四卦全名 / 简称 / 八卦名，中英法西泰越皆可；允许带「#卦序」后缀）或上下卦符对（如 ☰☷） */
  hexName?: string | null;
  /** /wealth/report 的 hexNum（非文王卦序；仅在卦名无法识别时按服务端同公式推出八卦） */
  hexNum?: number | null;
  /** 动爻序号 1–6（自下而上）；有则以高亮色 + 尾端小星点标注 */
  changingLine?: number | null;
  /** 显式爻线数组（自下而上，1 阳 / 0 阴），长度 3 或 6；传入则优先采用 */
  lines?: readonly (0 | 1)[] | null;
  size?: number;
  color?: string;
}

const VISUAL = 28;

const IchingHexagramIcon: React.FC<IchingHexagramIconProps> = ({
  hexName,
  hexNum,
  changingLine,
  lines,
  size = VISUAL,
  color = '#D4AF37',
}) => {
  const res = resolveHexagram({ lines, hexName, hexNum, changingLine });
  const count = res.lines.length;
  const isSix = count === 6;
  // 六爻：细线密排；三爻（八卦）：粗线疏排——两者铺满同一 28×28 视觉框，视觉体量一致
  const thickness = count === 0 ? 2 : isSix ? 2.5 : 3.2;
  const pitch = count === 0 ? 8 : isSix ? 4.2 : 8;
  const n = count === 0 ? 3 : count;
  const centers = Array.from({ length: n }, (_, i) => 14 + ((n - 1) / 2) * pitch - i * pitch); // i = 0 为最下一爻
  const hasMoving = isSix && res.changingLine !== null;
  // 有动爻时爻线右端让出 3px 给星点
  const x0 = 2;
  const total = hasMoving ? 21 : 24;
  const gap = 3;
  const seg = (total - gap) / 2;

  const renderLine = (isYang: boolean, y: number, idx: number) => {
    const moving = hasMoving && res.changingLine === idx + 1;
    const fill = moving ? '#F5E3A8' : color;
    return (
      <g key={idx} data-yao={isYang ? '1' : '0'} data-position={idx + 1} data-moving={moving ? '1' : undefined}>
        {isYang ? (
          <rect x={x0} y={y - thickness / 2} width={total} height={thickness} rx={thickness / 2} fill={fill} />
        ) : (
          <>
            <rect x={x0} y={y - thickness / 2} width={seg} height={thickness} rx={thickness / 2} fill={fill} />
            <rect x={x0 + seg + gap} y={y - thickness / 2} width={seg} height={thickness} rx={thickness / 2} fill={fill} />
          </>
        )}
        {moving && <circle cx={26.6} cy={y} r={1.1} fill="#F5E3A8" />}
      </g>
    );
  };

  const chars = [...res.lines];
  return (
    <svg
      width={size}
      height={size}
      viewBox={`0 0 ${VISUAL} ${VISUAL}`}
      role="img"
      aria-label="I Ching"
      data-ks-iching-icon=""
      data-lines={res.lines}
      data-changing-line={res.changingLine ?? ''}
      data-source={res.linesSource}
      shapeRendering="geometricPrecision"
    >
      {count === 0
        ? centers.map((y, i) => (
            // 无合法卦象：中性虚线占位（不冒充任何卦）
            <rect key={i} x={x0} y={y - 1} width={total} height={2} rx={1} fill={color} opacity={0.35} strokeDasharray="3 3" />
          ))
        : chars.map((c, i) => renderLine(c === '1', centers[i], i))}
    </svg>
  );
};

export default IchingHexagramIcon;
