import React, { useEffect, useRef, useState } from 'react';
import ZodiacIcon from './ZodiacIcon';
import IchingHexagramIcon from './IchingHexagramIcon';
import BaziTaijiIcon from './BaziTaijiIcon';
import TarotIcon from './TarotIcon';

// ── Types ──
interface DataField {
  label: string;
  value: string;
  subValue?: string;
  detail?: string; // 展开后显示的详细信息（如卦辞）
  oneLiner?: string; // 灵魂释义（军师一句话天机）
  cardId?: number; // 塔罗牌ID (0-21)
  // 🔮 E172.7：易经原始数据（卦名 / 卦序 / 动爻），供动态绘卦 1:1 读取；缺席时回落解析 value 文本
  iching?: { hexName?: string | null; hexNum?: number | null; changingLine?: number | null };
}

interface WealthDataGridProps {
  bazi: DataField;
  zodiac: DataField;
  iching: DataField;
  tarot: DataField;
  lang: 'zh' | 'en' | 'es' | 'fr' | 'th' | 'vi';
}

// ── Animation hook ──
const useStaggeredFadeIn = (count: number, delay = 80) => {
  const refs = useRef<(HTMLDivElement | null)[]>([]);
  useEffect(() => {
    refs.current.forEach((el, i) => {
      if (!el) return;
      el.style.opacity = '0';
      el.style.transform = 'translateY(16px)';
      setTimeout(() => {
        el.style.transition = 'opacity 0.4s ease-out, transform 0.4s ease-out';
        el.style.opacity = '1';
        el.style.transform = 'translateY(0)';
      }, i * delay);
    });
  }, [count, delay]);
  return refs;
};

// ── Card Config ──
const CARD_CONFIG = [
  {
    key: 'bazi',
    icon: '☯',
    label: { zh: '八字命盘', en: 'BaZi Profile', es: 'Perfil BaZi', fr: 'Profil BaZi', th: 'ไพ่ศาสตร์โชคลาภ', vi: 'Tử Vi' },
    color: '#D4AF37',
  },
  {
    key: 'zodiac',
    icon: '✦',
    label: { zh: '星座分析', en: 'Zodiac Analysis', es: 'Análisis Zodiacal', fr: 'Analyse Zodiacale', th: 'ราศี', vi: 'Cung Hoàng Đạo' },
    color: '#81D8D0',
  },
  {
    key: 'iching',
    icon: '☰',
    label: { zh: '易经卦象', en: 'I Ching Hexagram', es: 'Hexagrama I Ching', fr: 'Hexagramme I Ching', th: 'กัวอี้', vi: 'Kinh Dịch' },
    color: '#B088F9',
  },
  {
    key: 'tarot',
    icon: '🃏',
    label: { zh: '今日塔罗', en: "Today's Tarot", es: 'Tarot de Hoy', fr: 'Tarot du Jour', th: 'ไพ่ทาโรต์', vi: 'Tarot Hôm Nay' },
    color: '#FF6B6B',
  },
] as const;

// ── Component ──
const WealthDataGrid: React.FC<WealthDataGridProps> = ({ bazi, zodiac, iching, tarot, lang }) => {
  const refs = useStaggeredFadeIn(4);
  const [expandedCard, setExpandedCard] = useState<string | null>(null);

  const fields: Record<string, DataField> = { bazi, zodiac, iching, tarot };

  const toggleExpand = (key: string) => {
    setExpandedCard(prev => prev === key ? null : key);
  };

  return (
    // 🔮 E172.7：挂 .ks-wealth-grid——移动端 < 768px 由 App.css 收紧列间距至 8px（桌面端保持内联 12px 不变）
    <div className="ks-wealth-grid" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', margin: '20px 0' }}>
      {CARD_CONFIG.map((card, i) => {
        const field = fields[card.key];
        const ref = (el: HTMLDivElement | null) => { refs.current[i] = el; };
        const isExpanded = expandedCard === card.key;
        const hasDetail = field.detail && field.detail.trim().length > 0;

        return (
          <div
            key={card.key}
            ref={ref}
            // 🌌 E172.4 / E172.5：暗色磨砂玻璃卡（见 App.css .ks-report-card，桌面 .82 / 移动 .78）
            className="ks-report-card"
            onClick={() => hasDetail ? toggleExpand(card.key) : null}
            style={{
              background: 'linear-gradient(135deg, #0e0e1a 0%, #12121f 100%)',
              border: '1px solid rgba(212, 175, 55, 0.25)',
              borderRadius: '12px',
              padding: isExpanded ? '16px 16px 20px 16px' : '16px',
              cursor: hasDetail ? 'pointer' : 'default',
              transition: 'all 0.3s ease',
              position: 'relative',
              overflow: 'hidden',
              minHeight: isExpanded ? '140px' : 'auto',
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.borderColor = 'rgba(212, 175, 55, 0.6)';
              if (!isExpanded) {
                e.currentTarget.style.transform = 'translateY(-4px)';
                e.currentTarget.style.boxShadow = '0 8px 24px rgba(212, 175, 55, 0.2)';
              }
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.borderColor = 'rgba(212, 175, 55, 0.25)';
              e.currentTarget.style.transform = 'translateY(0)';
              e.currentTarget.style.boxShadow = 'none';
            }}
          >
            {/* Gold shimmer effect */}
            <div
              style={{
                position: 'absolute',
                top: 0,
                left: '-100%',
                width: '100%',
                height: '100%',
                background: 'linear-gradient(90deg, transparent, rgba(212, 175, 55, 0.08), transparent)',
                transition: 'left 0.5s ease',
              }}
              onMouseEnter={(e) => { (e.currentTarget as HTMLDivElement).style.left = '100%'; }}
            />

            {/* 🔮 E172.7：四卡 Logo 统一规格——40×40 徽章盒（.ks-card-logo）× 28×28 视觉框（.ks-card-logo-visual），
                四卡图标占位、上下留白与标题基线逐像素齐平。
                八字 = 统一金色线描太极 SVG；星座 = 24px 星座符号；易经 = 按真实卦象动态绘卦 SVG；塔罗 = 按牌面动态 emoji */}
            <div className="ks-card-logo" data-card-logo={card.key}>
              <div className="ks-card-logo-visual">
                {card.key === 'bazi' ? (
                  <BaziTaijiIcon />
                ) : card.key === 'zodiac' && field.value ? (
                  <ZodiacIcon sign={field.value} size={24} color="#D4AF37" />
                ) : card.key === 'iching' ? (
                  <IchingHexagramIcon
                    hexName={field.iching?.hexName ?? field.value}
                    hexNum={field.iching?.hexNum}
                    changingLine={field.iching?.changingLine}
                  />
                ) : card.key === 'tarot' && field.cardId !== undefined ? (
                  <TarotIcon 
                    cardId={field.cardId} 
                    reversed={field.subValue ? /逆|reversed|invertido|renversé|ผ่านกลับ|ngược/.test(field.subValue) : false}
                    size={28} 
                    color="#D4AF37" 
                  />
                ) : (
                  <span className="ks-card-logo-glyph">{card.icon}</span>
                )}
              </div>
            </div>
            <div style={{ fontSize: '11px', color: '#8B8778', marginBottom: '6px', textTransform: (lang === 'vi' ? 'none' : 'uppercase') as 'none' | 'uppercase' }}>
              {card.label[lang] || card.label.en}
            </div>
            <div style={{ fontSize: '14px', color: '#E8E4D9', fontWeight: 700, lineHeight: 1.4 }}>
              {field.value}
            </div>
            {field.subValue && (
              <div style={{ fontSize: '11px', color: '#8B8778', marginTop: '4px', lineHeight: 1.4 }}>
                {field.subValue}
              </div>
            )}
            {/* 灵魂释义（军师一句话天机） */}
            {field.oneLiner && (
              <div className="ks-card-oneliner" style={{ 
                marginTop: '12px', 
                padding: '10px 12px', 
                background: 'rgba(212, 175, 55, 0.08)',
                borderRadius: '8px',
                borderLeft: '3px solid #D4AF37',
                fontSize: '12px', 
                color: '#D4AF37', 
                lineHeight: 1.6, 
                fontStyle: 'italic',
                fontFamily: 'system-ui, -apple-system, sans-serif'
              }}>
                {field.oneLiner}
              </div>
            )}

            {/* 展开区域：显示详细信息 */}
            {hasDetail && (
              <div
                style={{
                  maxHeight: isExpanded ? '500px' : '0',
                  overflow: 'hidden',
                  transition: 'max-height 0.4s ease-out, opacity 0.3s ease-out',
                  opacity: isExpanded ? 1 : 0,
                  marginTop: isExpanded ? '12px' : '0',
                  paddingTop: isExpanded ? '12px' : '0',
                  borderTop: isExpanded ? '1px solid rgba(212, 175, 55, 0.15)' : 'none',
                }}
              >
                <div style={{ fontSize: '12px', color: '#B8B49A', lineHeight: 1.6, textAlign: 'left' as const }}>
                  {field.detail}
                </div>
              </div>
            )}

            {/* 展开/收起提示 */}
            {hasDetail && (
              <div
                style={{
                  fontSize: '10px',
                  color: '#8B8778',
                  marginTop: '8px',
                  textAlign: 'center' as const,
                  opacity: 0.7,
                }}
              >
                {isExpanded ? (lang === 'zh' ? '点击收起 ▲' : 'Click to collapse ▲') : (lang === 'zh' ? '点击展开 ▼' : 'Click to expand ▼')}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
};

export default WealthDataGrid;
