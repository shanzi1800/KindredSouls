// @ts-ignore —— 六语字典单源（E156 场景卖点/按钮换词）
import { resT } from '../lib/resonanceI18n.mjs';
// @ts-ignore —— E162 前端纯核（.mjs 单源；类型面 e162Sku.d.mts）
import { e162SkuTitle, e162Perks } from '../lib/e162Sku.mjs';

interface PaywallCardProps {
  lang: 'zh' | 'en' | 'es' | 'fr' | 'th' | 'vi';
  loading: boolean;
  onPurchase: (plan: string) => void;
  // 🔴 E90-①（主公军令 2026-10-25）：付费按钮加载态解耦——全局单一 loading 布尔会让
  //    点 $4.99「立即解锁」连带年报按钮同现 ⏳＋灰底（状态污染，主公截图实锤）。
  //    治法：按 plan 精确隔离——仅被点击档位进入加载态，其余按钮文案/可点击态原样。
  activePlan?: string | false;
  // 🤝 E156（主公军令 2026-11-25）：关系坐标场景——romance（缺省）＝六语词条逐字不变、一像素不改；
  //    business / friendship ⇒ 仅换 4 条卖点＋月报/年报按钮场景名（价格/加赠/主按钮/布局零变）。
  scene?: string;
}

const PaywallCard = ({ lang, loading, onPurchase, activePlan = false, scene }: PaywallCardProps) => {
  const t = {
    zh: {
      title: '解锁你们的灵魂密码',
      subtitle: 'AI 将为你揭示这段关系中被隐藏的真相',
      features: [
        '🌑 灵魂共鸣深度分析',
        '🔥 情感能量流动图谱',
        '🌟 未来6个月关系走向',
        '💫 专属提升建议（3条）',
      ],
      bonus: '🎁 报告随附礼遇',
      bonusDesc: '包含首日塔罗 1 次',
      bonusDetail: '看透TA此时此刻对你的真实想法',
      priceLabel: '单次',
      unlock: '立即解锁',
      secure: '订阅随时可取消 · 未成稿全额保障',
    },
    en: {
      title: 'Unlock Your Soul Code',
      subtitle: 'AI reveals the hidden truths of your connection',
      features: [
        '🌑 Soul Resonance Deep Dive',
        '🔥 Emotional Energy Flow Map',
        '🌟 Next 6 Months Trajectory',
        '💫 3 Personalized Growth Tips',
      ],
      bonus: '🎁 Included with your report',
      bonusDesc: 'Includes first-day tarot ×1',
      bonusDetail: 'See what they truly think about you now',
      priceLabel: 'one-time',
      unlock: 'Unlock Now',
      secure: 'Cancel anytime · Delivery guaranteed',
    },
    es: {
      title: 'Desbloquea Tu Código Alma',
      subtitle: 'La IA revela las verdades ocultas de su conexión',
      features: [
        '🌑 Análisis Profundo de Resonancia Alma',
        '🔥 Mapa de Flujo de Energía Emocional',
        '🌟 Trayectoria de los Próximos 6 Meses',
        '💫 3 Consejos de Crecimiento Personalizados',
      ],
      bonus: '🎁 Incluido con tu informe',
      bonusDesc: 'Incluye tarot del primer día ×1',
      bonusDetail: 'Descubre qué piensan realmente de ti ahora',
      priceLabel: 'una vez',
      unlock: 'Desbloquear Ahora',
      secure: 'Cancela cuando quieras · Entrega garantizada',
    },
    fr: {
      title: 'Débloquez Votre Code Âme',
      subtitle: "L'IA révèle les vérités cachées de votre connexion",
      features: [
        '🌑 Analyse Profonde de Résonance Âme',
        '🔥 Carte du Flux d\'Énergie Émotionnelle',
        '🌟 Trajectoire des 6 Prochains Mois',
        '💫 3 Conseils de Croissance Personnalisés',
      ],
      bonus: '🎁 Inclus avec votre rapport',
      bonusDesc: 'Inclut le tarot du premier jour ×1',
      bonusDetail: 'Découvrez ce qu\'ils pensent vraiment de vous maintenant',
      priceLabel: 'une fois',
      unlock: 'Débloquer Maintenant',
      secure: 'Annulable à tout moment · Livraison garantie',
    },
    th: {
      title: 'ปลดล็อกรหัสวิญญาณของคุณ',
      subtitle: 'AI จะเปิดเผยความจริงที่ซ่อนอยู่ในความสัมพันธ์นี้',
      features: [
        '🌑 วิเคราะห์จิตวิญญาณเชิงลึก',
        '🔥 แผนผังพลังงานอารมณ์',
        '🌟 แนวทาง 6 เดือนข้างหน้า',
        '💫 3 คำแนะนำการเติบโตส่วนบุคคล',
      ],
      bonus: '🎁 สิทธิ์พิเศษที่มาพร้อมรายงาน',
      bonusDesc: 'รวมไพ่ทาโรต์วันแรก 1 ครั้ง',
      bonusDetail: 'ดูสิ่งที่พวกเขาคิดเกี่ยวกับคุณตอนนี้',
      priceLabel: 'ครั้งเดียว',
      unlock: 'ปลดล็อกเลย',
      secure: 'ยกเลิกได้ทุกเมื่อ · รับประกันการส่งมอบรายงาน',
    },
    vi: {
      title: 'Mở khóa Mật mã Linh hồn',
      subtitle: 'AI sẽ tiết lộ những sự thật ẩn giấu trong mối quan hệ này',
      features: [
        '🌑 Phân tích Cộng hưởng Linh hồn Sâu',
        '🔥 Dòng chảy Năng lượng Cảm xúc',
        '🌟 Quỹ đạo 6 Tháng tới',
        '💫 3 Lời khuyên Phát triển Cá nhân hóa',
      ],
      bonus: '🎁 Quà kèm báo cáo',
      bonusDesc: 'Bao gồm Tarot ngày đầu ×1',
      bonusDetail: 'Xem họ thực sự nghĩ gì về bạn ngay bây giờ',
      priceLabel: 'lần dùng',
      unlock: 'Mở khóa ngay',
      secure: 'Hủy bất cứ lúc nào · Đảm bảo hoàn thành bản luận',
    },
  };
  const c = t[lang as keyof typeof t] || t.en;
  // 🤝 E156：商道/挚友卖点与月报年报按钮换词（字典单源 resonanceI18n.mjs；缺行 ⇒ 回落情爱词条）
  const e156Scene = scene === 'business' || scene === 'friendship' ? scene : 'romance';
  const e156Row = (key: string): string[] | null => {
    if (e156Scene === 'romance') return null;
    try {
      // @ts-ignore —— 纯 JS 六语字典单源
      const row = resT(lang, key);
      return Array.isArray(row) ? (row as string[]) : null;
    } catch { return null; }
  };
  const e156Feat = e156Row(`feat_${e156Scene}`);
  const features = (e156Feat && e156Feat.length === 4) ? e156Feat : c.features;
  const e156IsScene = e156Scene !== 'romance';
  // ✦ E162-刀一（主公军令 2026-12-03）：四档轻奢定价——$4.99 单场景深报（第一顺位；购买键沿 compatibility_once 内部落库别名）
  //    ＋ 并行 $9.99 同对三场景包 ＋ $19.99 全站月卡 ＋ $119.99 VIP 年度全通；旧 $2.99 月报 / $29.99 年报零售档退役。
  //    月/年报不再单卖：月报归月卡、年报归 VIP（标题走 e162I18n 12 键字典，权益行走 E162_SKU_PERKS）。
  const e162Tiers: { plan: string; sku: string; vip: boolean }[] = [
    { plan: 'resonance_bundle_3', sku: 'resonance_bundle_3', vip: false },
    { plan: 'kindred_pass_monthly', sku: 'kindred_pass_monthly', vip: false },
    { plan: 'kindred_vip_annual', sku: 'kindred_vip_annual', vip: true },
  ];
  // ✦ E158-刀四：限时加赠副标题按场景微调（商道/挚友不再写情感读心文案；情爱沿用既有词条逐字）
  const bonusDetail = e156IsScene ? resT(lang, `tarot_bonus_detail_${e156Scene}`) : c.bonusDetail;

  return (
    <div style={{
      /* 💠 E133-ROMANCE-PAYWALL-PARITY 刀三（主公军令 2026-11-10）：付费卡容器左右拉伸
         ——width 100%（退役 94%/maxWidth 380px 挤压），外层宿主已负边距抵消 .ai-insight
         内边距 ⇒ 左右物理边界与「重新测算」按钮外沿完全垂直对齐（390/1440 双视口）。 */
      width: '100%',
      background: 'linear-gradient(170deg, #0e1028 0%, #0a0c1e 40%, #0D0D1A 100%)',
      borderRadius: '22px',
      padding: '28px 22px 14px',
      border: '2px solid rgba(212,175,55,0.45)',
      boxShadow: '0 0 80px rgba(129,216,208,0.06), 0 0 40px rgba(26,31,75,0.4), 0 20px 60px rgba(0,0,0,0.6)',
      textAlign: 'center',
      position: 'relative',
    }} data-testid="e1636-paywall-card">
      {/* 星点装饰 */}
      <div style={{
        position: 'absolute', inset: 0, borderRadius: '22px', overflow: 'hidden', pointerEvents: 'none', zIndex: 0,
        background: [
          'radial-gradient(1.2px 1.2px at 15% 20%, rgba(255,255,255,0.5) 50%, transparent 50%)',
          'radial-gradient(1px 1px at 45% 12%, rgba(129,216,208,0.5) 50%, transparent 50%)',
          'radial-gradient(1.5px 1.5px at 72% 35%, rgba(255,255,255,0.4) 50%, transparent 50%)',
          'radial-gradient(1px 1px at 88% 58%, rgba(212,175,55,0.4) 50%, transparent 50%)',
          'radial-gradient(1.2px 1.2px at 25% 65%, rgba(129,216,208,0.35) 50%, transparent 50%)',
          'radial-gradient(1px 1px at 55% 82%, rgba(255,255,255,0.3) 50%, transparent 50%)',
          'radial-gradient(1.3px 1.3px at 8% 88%, rgba(212,175,55,0.3) 50%, transparent 50%)',
          'radial-gradient(1px 1px at 92% 18%, rgba(129,216,208,0.3) 50%, transparent 50%)',
        ].join(', '),
      }} />

      {/* 内容层 */}
      <div style={{ position: 'relative', zIndex: 1 }}>

      {/* 水晶球图标 — 移到外层，这里不再渲染 */}

      {/* 标题 — 薄荷→青蓝渐变 */}
      {/* 💠 E133-ROMANCE-PAYWALL-PARITY 刀二（主公军令 2026-11-10）：紫水晶球 🔮 左置
          并入主标题一体化（🔮 解锁你们的灵魂密码）——付费卡上方孤立「✨ AI 深度洞察」
          标牌行已在宿主 App.tsx 整行退役，视觉焦点归位于此单一主标题（六语同构）。 */}
      <div style={{
        fontSize: '18px',
        fontWeight: 800,
        letterSpacing: '-0.3px',
        marginBottom: '2px',
        /* ✦ E84：标题青蓝渐变退役 → 品牌金紫 */
        background: 'linear-gradient(135deg, #F5D08A 0%, #E9C7F2 52%, #C084FC 100%)',
        WebkitBackgroundClip: 'text',
        WebkitTextFillColor: 'transparent',
        backgroundClip: 'text',
        filter: 'drop-shadow(0 0 20px rgba(245,208,138,0.3))',
      }}>🔮 {c.title}</div>

      {/* 副标题 — 紫色 */}
      <div style={{
        fontSize: '12px',
        color: '#a855f7',
        fontWeight: 500,
        marginBottom: '16px',
        lineHeight: 1.6,
        textShadow: '0 1px 16px rgba(124,58,237,0.25)',
      }}>{c.subtitle}</div>

      {/* 限时加赠 — 金色边框，等比缩小 */}
      <div style={{
        marginBottom: '14px',
        padding: '6px 10px',
        background: 'rgba(212,175,55,0.04)',
        borderRadius: '12px',
        border: '1px solid rgba(212,175,55,0.45)',
      }}>
        <div style={{ fontSize: '10px', color: '#D4AF37', fontWeight: 700, marginBottom: '2px', letterSpacing: '0.5px' }}>
          ✨ {c.bonus}
        </div>
        <div className="ks-e162-copy" style={{ fontSize: '12px', color: '#e0e0f0', fontWeight: 600, marginBottom: '1px', overflowWrap: 'anywhere' }}>
          {c.bonusDesc}
        </div>
        <div style={{ fontSize: '10px', color: '#8888aa', lineHeight: 1.5 }} data-testid="e158-tarot-bonus-detail">
          {bonusDetail}
        </div>
      </div>

      {/* 价值点 — 薄荷绿发光点 */}
      <div style={{ textAlign: 'left', marginBottom: '16px' }}>
        {features.map((item: string, i: number) => (
          <div key={i} style={{
            fontSize: '13px',
            color: 'rgba(255,255,255,0.82)',
            fontWeight: 500,
            padding: '4px 0',
            display: 'flex',
            alignItems: 'center',
            gap: '10px',
          }}>
            <span style={{
              width: '6px', height: '6px', borderRadius: '50%',
              background: '#F5D08A', flexShrink: 0,
              boxShadow: '0 0 8px rgba(245,208,138,0.4)',
            }} />
            {item}
          </div>
        ))}
        {/* 🛠️ E170.8（主公军令 2026-12-15 · E3）：$4.99 主卡权益行统一读取 e162Sku.mjs 真值表——
            「首日塔罗 1 次」（上方随附礼遇块）＋「灵宠倾谈 10 轮」＋「一次付费 · 永久重温」，与财富 $4.99 主卡同源 */}
        {e162Perks('single_report', lang).slice(2).map((item: string, i: number) => (
          <div key={`e1708-${i}`} data-testid="e1708-single-perk" style={{
            fontSize: '13px',
            color: 'rgba(255,255,255,0.82)',
            fontWeight: 500,
            padding: '4px 0',
            display: 'flex',
            alignItems: 'center',
            gap: '10px',
          }}>
            <span style={{
              width: '6px', height: '6px', borderRadius: '50%',
              background: '#F5D08A', flexShrink: 0,
              boxShadow: '0 0 8px rgba(245,208,138,0.4)',
            }} />
            <span className="ks-e162-copy" style={{ overflowWrap: 'anywhere' }}>{item}</span>
          </div>
        ))}
      </div>

      {/* 价格 */}
      <div style={{ marginBottom: '14px', display: 'flex', alignItems: 'baseline', justifyContent: 'center', gap: '4px' }}>
        <span style={{
          fontSize: '32px',
          fontWeight: 900,
          color: '#fff',
          letterSpacing: '-1px',
        }}>{['fr', 'es'].includes(lang) ? '$4,99' : '$4.99'}</span>
        <span style={{ fontSize: '12px', color: '#8888aa' }}>{c.priceLabel}</span>
      </div>

      {/* 主按钮 — 薄荷→青蓝 */}
      {/* 🔴 E90-①：本档位加载态＝activePlan === 'compatibility_once'（其余档位零连带） */}
      <button
        onClick={() => { console.log('[KindredSouls Debug] PaywallCard button clicked, loading:', loading); onPurchase('compatibility_once'); }}
        onMouseDown={() => console.log('[KindredSouls Debug] PaywallCard mousedown')}
        onTouchStart={() => console.log('[KindredSouls Debug] PaywallCard touchstart')}
        disabled={loading && activePlan === 'compatibility_once'}
        data-testid="e1636-paywall-cta"
        style={{
          width: '100%',
          padding: '13px 24px',
          /* 🔴 E103-③（主公军令 2026-10-30）：390px 视口 CTA 防爆——
             whitespace-normal＋min-h 48px＋居中折行（军令钦定 py-3 px-4 min-h-[48px]
             口径的 inline-style 等价物；fr/es 长文案两行内优雅折行不破框） */
          minHeight: '48px',
          textAlign: 'center',
          whiteSpace: 'normal',
          wordBreak: 'break-word',
          lineHeight: 1.3,
          borderRadius: '14px',
          border: 'none',
          /* ✦ E84（主公军令 2026-10-22）：青蓝渐变退役 → 品牌星轨金紫渐变（一镜到底）；
             双端渐变（无亮中段）⇒ 均值 194<200，不触发美学探针「大面积亮白」铁律。 */
          background: (loading && activePlan === 'compatibility_once')
            ? '#444'
            : 'linear-gradient(135deg, #F5D08A 0%, #C084FC 100%)',
          color: '#0D0D1A',
          fontSize: '16px',
          fontWeight: 800,
          cursor: (loading && activePlan === 'compatibility_once') ? 'not-allowed' : 'pointer',
          marginBottom: '10px',
          transition: 'all 0.25s ease',
          boxShadow: (loading && activePlan === 'compatibility_once') ? 'none' : '0 4px 24px rgba(245,208,138,0.35), 0 0 60px rgba(192,132,252,0.12)',
          letterSpacing: '0.3px',
        }}
        onMouseEnter={e => { if (!(loading && activePlan === 'compatibility_once')) (e.target as HTMLButtonElement).style.transform = 'translateY(-1px)'; }}
        onMouseLeave={e => { (e.target as HTMLButtonElement).style.transform = 'translateY(0)'; }}
      >
        {(loading && activePlan === 'compatibility_once') ? '⏳ ...' : `✨ ${c.unlock}`}
      </button>

      {/* ✦ E162-刀一：并行三档（$9.99 三场景包 / $19.99 月卡 / $119.99 VIP）——每档独立加载态（E90-① 口径） */}
      {e162Tiers.map((tier) => {
        const busy = loading && activePlan === tier.plan;
        const title = e162SkuTitle(tier.plan, lang) || tier.plan;
        const perks = e162Perks(tier.sku, lang);
        const vip = tier.vip;
        return (
          <button
            key={tier.plan}
            data-testid={`e162-tier-${tier.sku}`}
            onClick={() => onPurchase(tier.plan)}
            disabled={busy}
            style={{
              width: '100%',
              padding: '10px 14px',
              /* 🔴 E103-③：390px CTA 防爆（min-h 48px＋受控折行） */
              minHeight: '48px',
              textAlign: 'center',
              whiteSpace: 'normal',
              wordBreak: 'break-word',
              lineHeight: 1.35,
              borderRadius: vip ? '14px' : '12px',
              border: vip ? '2px solid rgba(212,175,55,0.6)' : '1px solid rgba(212,175,55,0.4)',
              background: busy
                ? '#444'
                : vip
                  ? 'linear-gradient(135deg, #D4AF37 0%, #F0D060 50%, #D4AF37 100%)'
                  : 'rgba(212,175,55,0.05)',
              color: vip ? '#0D0D1A' : '#D4AF37',
              fontSize: '13px',
              fontWeight: 700,
              cursor: busy ? 'not-allowed' : 'pointer',
              transition: 'all 0.25s ease',
              marginBottom: '10px',
              display: 'flex',
              flexDirection: 'column',
              gap: '3px',
              alignItems: 'center',
            }}
          >
            <span className="ks-e162-copy" style={{ fontSize: vip ? '15px' : '13px', fontWeight: 800, overflowWrap: 'anywhere' }}>
              {busy ? '⏳ ...' : `${vip ? '👑' : '✦'} ${title}`}
            </span>
            {!busy && (
              <span className="ks-e162-copy" style={{ fontSize: '10px', fontWeight: 500, opacity: 0.85, lineHeight: 1.5, overflowWrap: 'anywhere' }}>
                {perks.join(' · ')}
              </span>
            )}
          </button>
        );
      })}

            {/* 信任标识 — 提亮与bonusDetail同色 */}
      <div
        data-testid="e1636-paywall-trust"
        style={{
        fontSize: '10px',
        color: 'rgba(255,255,255,0.6)',
        display: 'flex',
        justifyContent: 'center',
        gap: '16px',
        letterSpacing: '0.3px',
        marginTop: '2px',
      }}>
        {/* 🛠️ E170.8（A4）：信任标识与法务条款对齐——「订阅随时可取消 · 未成稿全额保障」（泰语受控换行） */}
        {c.secure.split(' · ').map((s: string, i: number) => (
          <span key={i} className="ks-e162-copy" style={{ overflowWrap: 'anywhere' }}>{s}</span>
        ))}
      </div>

      </div>{/* end content layer */}
    </div>
  );
};

export default PaywallCard;
