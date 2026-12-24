// BaziTaijiIcon.tsx —— 八字命盘卡徽标：统一规格的金色线描太极 SVG（🔮 E172.7 主公军令 2026-12-24）
// 取代系统 Emoji「☯」（各平台字形圆大不一、且为紫色彩色字，与四卡金色体量不齐）；画面锁定 28×28 视觉框。

import React, { useId } from 'react';

interface BaziTaijiIconProps {
  size?: number;
}

const VISUAL = 28;

const BaziTaijiIcon: React.FC<BaziTaijiIconProps> = ({ size = VISUAL }) => {
  const id = useId().replace(/:/g, '');
  const r = 11.25; // 外圆半径（直径 22.5，居中留边）
  const h = r / 2; // 阴鱼 / 阳鱼鱼头半径
  return (
    <svg
      width={size}
      height={size}
      viewBox={`0 0 ${VISUAL} ${VISUAL}`}
      role="img"
      aria-label="BaZi"
      data-ks-bazi-icon=""
      shapeRendering="geometricPrecision"
    >
      <defs>
        <linearGradient id={`ks-taiji-${id}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#F0DFA6" />
          <stop offset="1" stopColor="#C9A034" />
        </linearGradient>
      </defs>
      <circle cx="14" cy="14" r={r} fill="none" stroke={`url(#ks-taiji-${id})`} strokeWidth="1.5" />
      <path
        d={`M14 ${14 - r} A${r} ${r} 0 0 1 14 ${14 + r} A${h} ${h} 0 0 1 14 14 A${h} ${h} 0 0 0 14 ${14 - r} Z`}
        fill={`url(#ks-taiji-${id})`}
      />
      <circle cx={14 + h / 2} cy={14 - r / 2} r="1.7" fill="#0E0D18" />
      <circle cx={14 - h / 2} cy={14 + r / 2} r="1.7" fill={`url(#ks-taiji-${id})`} />
    </svg>
  );
};

export default BaziTaijiIcon;
