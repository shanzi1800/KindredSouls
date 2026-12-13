/**
 * ═══════════════════════════════════════════════════════════════════════════
 * 🩹 E167.1（主公军令 2026-12-13）：报告页「长期底牌 × 今日流日塔罗」六语分层角标
 * ═══════════════════════════════════════════════════════════════════════════
 * 病灶：一次性报告的塔罗主牌（长期底牌）与同页下方「今日塔罗」（流日牌）并列，两张牌牌名常不同
 *   ⇒ 用户误以为互相矛盾。
 * 修法：两区各挂一枚克制的微角标——塔罗主牌区「关系长期底牌」、今日塔罗区「你的个人今日流日 · 每日零点更新」（E168 六语精确化：点明归属「个人」，消除换人合盘时的归属疑惑）。
 * 纪律：文案唯一真源＝metaphysicsTruthTable.ui（六语逐字，零 i18n 键扰动）；inline style 零 CSS 改动；
 *   图标列锁死 14px（flex: 0 0 14px）＋ 泰语 overflow-wrap: anywhere（长词受控折行，390px 零横向溢出）。
 * ═══════════════════════════════════════════════════════════════════════════
 */
import React from 'react';
import { getMetaphysicsTerm } from '../i18n/metaphysicsTruthTable';
import type { SupportedLocale } from '../i18n/metaphysicsTruthTable';

export type TarotLayerKind = 'anchor' | 'transit';

const BADGE_KEY: Record<TarotLayerKind, string> = {
  anchor: 'tarot_report_anchor_badge',
  transit: 'tarot_daily_transit_badge',
};
/** 底牌＝长期（香槟金，偏稳）；流日＝当日（浅香槟灰，偏轻） */
const TONE: Record<TarotLayerKind, { color: string; bg: string; border: string }> = {
  anchor: { color: '#F5D08A', bg: 'rgba(245, 208, 138, 0.10)', border: 'rgba(245, 208, 138, 0.38)' },
  transit: { color: '#CFC8DC', bg: 'rgba(207, 200, 220, 0.07)', border: 'rgba(207, 200, 220, 0.26)' },
};
const LOCALES: readonly string[] = ['zh', 'en', 'fr', 'es', 'th', 'vi'];

const TarotLayerBadge: React.FC<{ kind: TarotLayerKind; lang: string; style?: React.CSSProperties }> = ({ kind, lang, style }) => {
  const locale = (LOCALES.includes(String(lang || '')) ? lang : 'en') as SupportedLocale;
  const text = getMetaphysicsTerm('ui', BADGE_KEY[kind], locale);
  if (!text) return null; // fail-closed：真值表缺键 ⇒ 不渲染
  const tone = TONE[kind];
  return (
    <span
      data-testid={`e1671-tarot-badge-${kind}`}
      lang={locale}
      className="ks-tarot-layer-badge"
      style={{
        display: 'inline-flex', alignItems: 'center', maxWidth: '100%', marginTop: '8px',
        padding: '3px 12px 3px 9px', borderRadius: '999px',
        border: `1px solid ${tone.border}`, background: tone.bg, color: tone.color,
        fontSize: '12px', lineHeight: 1.55, letterSpacing: '0.02em', fontWeight: 600,
        verticalAlign: 'top', whiteSpace: 'normal', overflowWrap: 'anywhere', wordBreak: 'normal',
        ...style,
      }}
    >
      <span aria-hidden="true" style={{ flex: '0 0 14px', width: '14px', minWidth: '14px', maxWidth: '14px', display: 'inline-flex', justifyContent: 'center', fontSize: '11px', lineHeight: 1 }}>
        {kind === 'anchor' ? '✦' : '✧'}
      </span>
      <span style={{ minWidth: 0, flex: '1 1 auto' }}>{text}</span>
    </span>
  );
};

export default TarotLayerBadge;
