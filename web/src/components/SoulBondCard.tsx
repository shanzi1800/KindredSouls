/**
 * 🏆 E175（主公军令 2026-12-26）：轻量「灵犀契约小卡（Bond Popover）」
 *   点击对话舱顶栏状态行在舱内顶部顺滑展开；点击外部 / 再次点击 / Esc 关闭。
 *   严格零价格词、零交易导购词、零付费/购买/升级按钮、零会员价格推销。
 *   纯绝对定位悬浮层，零文档流占位 ⇒ E173.4 / E173.5 顶栏间距逐像素零回归。
 */
import React, { useEffect, useRef } from 'react';
// @ts-ignore —— soulBondV2Client.mjs 纯 JS 逻辑核（形状由 E175 闸门守备）
import {
  cardText, snapshot, BOND_V2_TITLES, sanitizeLang, BOND_XP_MAX,
} from '../lib/soulBondV2Client.mjs';

interface Props {
  lang: string;
  state: any;
  onClose: () => void;
}

const SoulBondCard: React.FC<Props> = ({ lang, state, onClose }) => {
  const l = sanitizeLang(lang);
  const s = snapshot(state, {});
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onPointer = (e: PointerEvent) => {
      const target = e.target as HTMLElement | null;
      if (ref.current && target && ref.current.contains(target)) return;
      if (target && target.closest && target.closest('[data-testid="soul-bond-status-trigger"]')) return;
      onClose();
    };
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('pointerdown', onPointer);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointerdown', onPointer);
      document.removeEventListener('keydown', onKey);
    };
  }, [onClose]);

  const txt = (key: string, vars?: Record<string, number | string>) => cardText(l, key, vars);
  const title = BOND_V2_TITLES[l][s.level - 1] || BOND_V2_TITLES[l][0];

  return (
    <div className="ks-bond-card" ref={ref} data-testid="soul-bond-card" role="dialog" aria-label={txt('title')}>
      <div className="ks-bond-card-head">
        <span className="ks-bond-card-title">✦ {txt('title')}</span>
        <button type="button" className="ks-bond-card-close" onClick={onClose} aria-label={txt('close')}>✕</button>
      </div>

      {/* ① 当前等级 + 进度条（满阶显示大圆满态） */}
      <div className="ks-bond-card-block" data-testid="bond-card-level">
        <div className="ks-bond-card-line">
          <span className="ks-bond-card-label">{txt('level')}</span>
          <span className="ks-bond-card-value">Lv.{s.level} {title}</span>
        </div>
        <div className="ks-bond-card-bar"><i style={{ width: `${(s.bond_xp / BOND_XP_MAX) * 100}%` }} /></div>
        <div className="ks-bond-card-sub">
          {s.bond_xp} / {BOND_XP_MAX} · {s.next_level ? `${s.xp_to_next} ${txt('toNext')}` : txt('max')}
        </div>
      </div>

      {/* ② 连续共振天数 + 下一里程碑目标与奖励预告 */}
      <div className="ks-bond-card-block" data-testid="bond-card-streak">
        <div className="ks-bond-card-line">
          <span className="ks-bond-card-label">{txt('streak')}</span>
          <span className="ks-bond-card-value">{s.streak_days} {txt('streakUnit')}</span>
        </div>
        <div className="ks-bond-card-sub">
          {s.next_milestone_days
            ? `${txt('nextMilestone')} · ${txt('milestoneReward', { days: s.next_milestone_days, xp: s.next_milestone_xp })}`
            : txt('milestoneDone')}
        </div>
      </div>

      {/* ③ 今日默契进度 */}
      <div className="ks-bond-card-block" data-testid="bond-card-today">
        <div className="ks-bond-card-line">
          <span className="ks-bond-card-label">{txt('today')}</span>
          <span className="ks-bond-card-value">{s.daily_earned} / {s.daily_cap}</span>
        </div>
        <div className="ks-bond-card-sub">{s.daily_remaining <= 0 ? txt('todayFull') : txt('dailyCap')}</div>
      </div>

      {/* ④ 本月星轨护盾（中性余量 + 自动守护说明） */}
      <div className="ks-bond-card-block" data-testid="bond-card-shield">
        <div className="ks-bond-card-line">
          <span className="ks-bond-card-label">{txt('shield')}</span>
          <span className="ks-bond-card-value">{s.shield_remaining} / {s.shield_quota}</span>
        </div>
        <div className="ks-bond-card-sub">{txt('shieldHint')}</div>
      </div>

      {/* ⑤ 星辉积分余额 + 2.0 优雅预告 */}
      <div className="ks-bond-card-block ks-bond-card-points" data-testid="bond-card-points">
        <div className="ks-bond-card-line">
          <span className="ks-bond-card-label">{txt('starPoints')}</span>
          <span className="ks-bond-card-value ks-bond-card-points-val">✦ {s.star_points}</span>
        </div>
      </div>
      <div className="ks-bond-card-foot">{txt('future')}</div>
    </div>
  );
};

export default SoulBondCard;
