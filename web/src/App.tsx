import React, { useState, useEffect, useRef } from 'react';
import './i18n';


import { useTranslation } from 'react-i18next';
import { calculateCompatibility } from './lib/algos';
import { normalizeLang } from './lib/algos/i18n';
import { getTarot } from './lib/tarot';
import type { CompatibilityResult } from './lib/algos/types';
import CelestialBackground from './components/CelestialBackground';
// 🌌 E172（主公军令 2026-12-23）：桌面端专属静音氛围背景（移动端不挂载；见 AmbientBackdrop）
import AmbientBackdrop from './components/AmbientBackdrop';
import { useAmbientActive, useAmbientActivation } from './lib/ambientActive';
import PaywallCard from './components/PaywallCard';
// 🐾 E133-ROMANCE-PAYWALL-PARITY（主公军令 2026-11-10）：姻缘付费墙「为你孵化专属灵宠」
//    前置——与财富模块 E132 动线镜像（先缔结羁绊、后支付解锁）；复用 FamiliarPicker 单源
//    （E48 门禁 locked=true 拦截＋Toast 引导＋平滑滚动至 $4.99，与 WealthReportPage 同款）。
import FamiliarPicker, { FAMILIAR_LS_KEY } from './components/FamiliarPicker';
// 🔴 E163.7 刀一/刀三（主公军令 2026-12-06）：全档位支付前强制登录门 —— 全局宿主＋内页登录胶囊＋纯逻辑核
//   （旧 AuthWallCard/AuthButton「魔法链接＋四家 OAuth」登录墙自此不再挂载：邮箱验证码入口显性化＝同一道门同屏直出）
import LoginGateHost from './components/LoginGateHost';
import E1637LoginPill from './components/E1637LoginPill';
import { openLoginGate, PENDING_CHECKOUT_KEY } from './lib/loginGate.mjs';
import LangModal from './components/LangModal';
import BirthPrivacyNote from './components/BirthPrivacyNote';
// 🤝 E156（主公军令 2026-11-25）：幸福坐标卡嵌入块（三场景报告底部＋财富报告底部；主动权在付费用户）
import HappinessCard from './components/HappinessCard';
import E158Fold from './components/E158Fold';
// @ts-ignore —— 纯 JS 装配核
import { buildSceneCardPayload, normalizeCardScene, sanitizeCardName } from './lib/happinessCardPayload.mjs';
// @ts-ignore —— resonanceI18n.mjs 为六语字典单源（E155 立 / E156 扩）
import { resT, resAlmanacBtn, resReportTitle, splitConsentNote, splitReopenLabel, splitInsightUnlocked } from './lib/resonanceI18n.mjs';
// 🤝 E161-刀五（主公军令 2026-12-02）：零点击自动生成 加载/重试/失败 六语字典（内联模块零键数扰动）
import { autoGenT } from './lib/autoGenI18n.mjs';
import { TimeInput } from './components/TimeInput';
import { slotNext } from './components/TimeInput';
import { CitySearchInput } from './components/CitySearchInput';
import type { CityRecord } from './hooks/useCitySearch';
import ManageSubscriptionButton from './components/ManageSubscriptionButton';
// @ts-ignore —— e1713ManageSubscription.mjs 为纯 JS 逻辑核（类型面 e1713ManageSubscription.d.mts）
import { e1713CanManageSubscription } from './lib/e1713ManageSubscription.mjs';
import { supabase } from './lib/supabase';
import { SUPABASE_REST_URL } from './lib/supabase';
import { e1635PreRenderSync, e1635ClearAccountSnapshot, useE1635Lock } from './lib/e1635AccountSync'; // 🔒 E163.5 刀二
import { e1635Text } from './lib/e1635LocaleLock.mjs'; // 🔒 E163.5 刀三
import E1635PrepayNotice from './components/E1635PrepayNotice'; // 🔒 E163.5 刀二：付费前明示
// 🔴 E163.7 刀一：下单单飞锁（模块级）——页内验证续单 / 冷启动续单 / 登录态监听续单三路可能并发抵达，
//   create-checkout 在途期间重复调用直接吞掉（杜绝双拉收银台）。
let _e1637CheckoutInflight = false;
// 🔒 E163.5 刀二（主公军令 2026-12-05）：锁定语种首帧前校准（快照＋本会话账号双验 ⇒ 任何子组件读 ?lang= 之前对齐）
e1635PreRenderSync();
/** 🔒 E163.5 刀一：create-checkout 请求体首付语种（当前 UI 语种；后续 Object.assign 分支不覆盖该键） */
const e1635LocaleBody = () => ({ locale: String((typeof document !== 'undefined' && document.documentElement.lang) || 'en').slice(0, 2).toLowerCase() });
// 🤝 E159-刀一：三场景权益纯逻辑核（会话解锁/购买场景/归档槽位/账号级镜像判定）
import { sessionSceneUnlocked, markSessionSceneUnlocked, markSessionBundleUnlocked, clearSessionScenes, rememberPurchaseScene, readPurchaseScene, readSceneArchive, writeSceneArchive, sceneArchiveKey, accountSceneEntitled, normalizePairScene, COMPAT_SCENES } from './lib/compatSceneEntitlement.mjs';
// @ts-ignore —— E162 前端纯核（.mjs 单源；类型面 e162Sku.d.mts）
import { e162T, e162SkuTitle, e162TierOf, e162SealRenewLabel, e162ClearDirtyKeys } from './lib/e162Sku.mjs';
// @ts-ignore —— E195-A 本人本命锚定六语词典（.mjs 单源；类型面 e195AnchorCopy.d.mts）
import { e195AnchorText } from './lib/e195AnchorCopy.mjs';
/** 🛍️ E162-刀一：付讫即解锁本场景会话并回场自动出稿（单次深报）的三档新 SKU */
const E162_SESSION_SKUS = ['resonance_bundle_3', 'kindred_pass_monthly', 'kindred_vip_annual'];
/* 🏆 E105→E106（主公军令 2026-10-30）：命盘金卡导出＋骨架承接。
   🧹 E106-刀二（主公军令 2026-10-30）：E105 伴读共鸣状态机 import 物理拔除——
   全站交互收拢铁律（主公钦定）：所有交流/专业解答/互动信息全部归首页与选定灵宠，
   结果页仅留①报告正文②金卡导出③带路回首页，零伴读气泡/抽屉/浮动条。 */
import GoldCardExporter from './components/exporter/GoldCardExporter';
import SkeletonMountGuard from './components/SkeletonMountGuard';
// 🏆 E106-刀一（主公军令 2026-10-30）：金卡干支矩阵/格局徽记/六爻卦名 纯函数核
//    （结构化真值取代 engines.bazi.detail 调试串直通）
import {
  computeCardPillars,
  formatPillarRows,
  deriveCardTrine,
  parseIchingHeadline,
  composeHexCardLabel,
  hexLinePattern,
} from './lib/goldCardChart.mjs';
// 🧹 E85（主公军令 2026-10-24）：「合盘」整个功能板块及报告退役 —— CompatReportCanvas /
//    SynastryProgress 进度卡 / 报告张量画布 / houseOverlay 宫位网格渲染链全部下架
//    （月报·年报交付改走纯文本段落呈现，服务端 report_payload 契约不动、后端封仓零改动）。
//    保留 SSE 读流核（readCompatSSEStream/sseParser）：月报/年报流式获取数据仍走此通路。
// @ts-ignore —— sseParser.mjs 为纯 JS 解析核（运行时形状由 Gate 43 闸门守备）
import { createSSEParser, classifySSEFrame, reduceSSEFrames } from './lib/sseParser.mjs';
import WealthPage from './pages/WealthPage';
import WealthReportPage from './pages/WealthReportPage';
import PolicyPage from './pages/PolicyPage';
// ⚖️ E127-LEGAL-ROUTING-MODAL（主公军令 2026-11-08）：表单原位法律条款弹窗——
//    点击「服务条款/隐私政策」零跳出查阅（z-150 毛玻璃＋暗金边框；表单数据 100% 留存）。
import LegalTermsModal from './components/legal/LegalTermsModal';
// 🧪 Gate 45-B：沙盘收银台（create-checkout 回执 sandbox:true ⇒ 截断外链、就地唤起）
import SandboxCashier from './components/SandboxCashier';
import SandboxPayPage from './pages/SandboxPayPage';
// 🧪 E120-PLAYGROUND（主公军令 2026-11-03）：/dev/amulet-preview 开发路由——
//    import.meta.env.DEV 守卫（生产构建 import.meta.env.DEV 静态替换为 false ⇒
//    React.lazy 动态导入死码剔除，线上 bundle 零污染）；React.lazy＋Suspense
//    惰性分片（开发态即用即载）。
const AmuletPlayground = import.meta.env.DEV
  ? React.lazy(() => import('./pages/dev/AmuletPlayground'))
  : null;
// 🐾 E55-3（主公亲令 2026-10-16）: /familiar/custom 路由**战略隐藏**（1.0 聚焦 $4.99 转化）——
//    FamiliarCustomPage.tsx 底座与 $99.99 三常量静默保留待 2.0 激活，此处不再 import。
// 🐾 Gate 45-B：报告尾「灵宠认领」承接位（E34 D5 白名单构造，禁业务线字段）
import AdoptFamiliarCTA from './components/AdoptFamiliarCTA';
import SoulChronicleCard from './components/SoulChronicleCard'; // 🆕 E145-刀四：灵魂成长年鉴卡
// 🐾 E46→E53（主公亲令 2026-10-15）：首页灵宠宿主 —— 未认领＝空壳（认领全链路收归报告页付费流）；
//    已认领＝破框骑键 portal 至 #ks-familiar-anchor。
import FamiliarHomeCard from './components/FamiliarHomeCard';
// 🏆 E137.1-RX-MONOGRAPH-DRAWER：/go/rx-* 302 落地端 ?rx= 承接手札（引擎同源白名单）
import { RxMonographModal } from './components/companion/RxMonographModal';
import { getWellnessRemedyById } from './lib/astroSeasonalWellnessEngine.mjs';
// 🏆 E112-刀二（主公军令 2026-11-01）：最近解锁付费报告追踪凭证——姻缘三档
//    生成成功即写入 localStorage（对话舱首语六档咬合真源）；纯逻辑核形状守卫。
// @ts-ignore —— soulRecentReport.mjs 纯 JS 逻辑核（形状由 E112 闸门守备）
import { markRecentReport } from './lib/soulRecentReport.mjs';
import { compatComboSigOf } from './lib/compatComboSig.mjs'; // 💳 E148-刀二: 合婚 once 双盘组合签名（购买/洞察请求随行）
// @ts-ignore —— userNameMemory.mjs 纯 JS 逻辑核（形状由 E118/E171.9 闸门守备）
import { syncFormSelfName } from './lib/userNameMemory.mjs'; // 🐂 E171.9：缘分表单「本人昵称」单向同步
// 💳 E148-刀三（主公军令 2026-11-19）：今日塔罗 $1.99 查看面＋单人盘签名
//    （购买请求与查看请求同源同签——wealthChartSigOf 同一表达式，防付讫后 402 死锁）
// @ts-ignore —— wealthChartSig.mjs 为纯 JS 逻辑核（前后端同源，e131/e148 闸门守备）
import { wealthChartSigOf } from './lib/wealthChartSig.mjs';
import TarotDailyCard from './components/TarotDailyCard';
// 🩹 E167.1：长期底牌分层角标（六语真值表取词）
import TarotLayerBadge from './components/TarotLayerBadge';
// ✦ E84（主公军令 2026-10-22）：Emoji 退役令——模式弹窗图标由 💞/💰 换成
//    星芒微光 SVG 神秘学矢量（双星交汇星环 / 先天星盘金库），真源 EsotericIcons.tsx。
import { IconTwinStars, IconNatalVault, IconStarYou, IconMoonTA } from './components/EsotericIcons';
// @ts-ignore —— sandboxCheckout.mjs 为纯 JS 逻辑核（形状由 Gate 45-B 闸门守备）
import { dispatchCheckoutRoute, openSandboxCashier, subscribeSandboxCashier, SANDBOX_PAY_PATH } from './lib/sandboxCheckout.mjs';
// 🤝 E161.5-刀四：情爱深报四章节标题六语真源（与 server Prompt 同源；渲染时按字典识别章节标题行）
import { romanceSectionIndex } from '../../lib/resonance/romanceOnceI18n.mjs';
// 🧪 E138-TESTER-VIP-FULL-FUNNEL-SANDBOX（主公军令 2026-11-13）：双测试总监沙盒演练——
//   身份探测（服务端白名单判定，名单零下发）＋「🔄 重置沙盒演练」白名单专属微控件。
//   romance 付费墙保留闸门＝E85-① 既有 per-session 契约（sessionUnlocked，新测算必现墙）。
// @ts-ignore —— sandboxTester.mjs 为纯 JS 逻辑核（形状由 e138 闸门守备）
import { SANDBOX_TESTER_STATUS_PATH, ROMANCE_SESSION_UNLOCK_KEY, L_SANDBOX_TESTER_RESET, L_SANDBOX_TESTER_RESET_ALL, setSandboxTester, resetSandboxSession } from './lib/sandboxTester.mjs';
// 🎨 E83：星际黑金设计令牌（深空曜石底 / 流光毛玻璃 / 星轨进度条 / 三级排版）——
//    全站奢华重构唯一真源，先于 App.css 载入，供其覆盖具体页面样式。
import './styles/celestial-tokens.css';
import './App.css';

/**
 * 🛡️ Gate 43：读 SSE 推演流 → 实时回调进度 + 返回终局载体。
 *   切帧/归约逻辑 100% 委托 lib/sseParser.mjs（纯逻辑核，Node 可单测）；本函数只负责「读流 + 回调」。
 *   🔴 降级纪律：任何读流异常 ⇒ 返回 null（调用方走既有失败路径，绝不悬挂 loading）。
 *   🛡️ E96-②（主公军令 2026-10-26）：新增第三参 onText —— 正文增量帧（data: {"text": "…"}）
 *      逐 delta 实时回调（边收边显，TTFT<2s）；缺省不回调 ⇒ 既有行为零漂移。
 */
async function readCompatSSEStream(
  body: ReadableStream<Uint8Array>,
  onStage: (s: { title: string; label: string; pct: number; index: number; total: number }) => void,
  onText?: (t: string) => void,
): Promise<any> {
  const reader = body.getReader();
  const decoder = new TextDecoder('utf-8');
  const parser = createSSEParser();
  const seen: any[] = [];
  const ingest = (frames: any[]) => {
    for (const ev of frames) {
      const c = classifySSEFrame(ev);
      if (c.type === 'text') {
        // 正文增量帧不进归约集（终帧 ready 仍携全文幂等收口）
        if (typeof onText === 'function') onText(String(c.body.text));
        continue;
      }
      seen.push(ev);
      if (c.type === 'stage') {
        const snap = reduceSSEFrames([ev]).stage;
        if (snap) onStage(snap);
      }
    }
  };
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    if (value) ingest(parser.push(decoder.decode(value, { stream: true })));
  }
  ingest(parser.flush());
  const r = reduceSSEFrames(seen);
  if (r.error) return { error: r.error.error };
  return r.ready || null;
}

  // ── 6语言文案映射（避免三元链漏语言）──
  const TXT = {
    sectionTitle: { zh:'四维深度分析', en:'Four-Dimension Breakdown', es:'Análisis en 4 Dimensiones', fr:'Analyse en 4 Dimensions', th:'การวิเคราะห์ 4 มิติ', vi:'Phân tích 4 Chiều' },
    aiTitle: { zh:'AI 深度洞察' , en:'AI Insight', es:'Perspectiva AI', fr:'Perspective IA', th:'วิเคราะห์ AI', vi:'Luận giải AI' },
    loading: { zh:'🔮 正在链接命运星盘，请稍候...', en:'🔮 Connecting to your cosmic profile...', es:'🔮 Conectando con tu perfil cósmico...', fr:'🔮 Connexion à votre profil cosmique...', th:'🔮 กำลังเชื่อมต่อกับโปรไฟล์ทางดาว...', vi:'🔮 Đang kết nối với hồ sơ vũ trụ của bạn...' },
    verifying: { zh:'🔒 正在安全验证您的账户...', en:'🔒 Verifying your account...', es:'🔒 Verificando tu cuenta...', fr:'🔒 Vérification de votre compte...', th:'🔒 กำลังตรวจสอบบัญชีของคุณ...', vi:'🔒 Đang xác minh tài khoản của bạn...' },
    previewTitle: { zh:'解锁你们的灵魂密码', en:'Unlock Your Soul Code', es:'Desbloquea Tu Código Alma', fr:'Débloquez Votre Code Âme', th:'ปลดล็อกรหัสวิญญาณของคุณ', vi:'Mở khóa Mật mã Linh hồn' },
    previewSubtitle: { zh:'AI 将为你揭示这段关系中被隐藏的真相', en:'AI reveals the hidden truths of your connection', es:'La IA revela las verdades ocultas de su conexión', fr:"L'IA révèle les vérités cachées de votre connexion", th:'AI จะเปิดเผยความจริงที่ซ่อนอยู่ในความสัมพันธ์นี้', vi:'AI sẽ tiết lộ những sự thật ẩn giấu trong mối quan hệ này' },
    featureItems: {
      zh: ['🌑 灵魂共鸣深度分析','🔥 情感能量流动图谱','🌟 未来6个月关系走向','💫 专属提升建议（3条）'],
      en: ['🌑 Soul Resonance Deep Dive','🔥 Emotional Energy Flow Map','🌟 Next 6 Months Trajectory','💫 3 Personalized Growth Tips'],
      es: ['🌑 Análisis Profundo de Resonancia Alma','🔥 Mapa de Flujo de Energía Emocional','🌟 Trayectoria de los Próximos 6 Meses','💫 3 Consejos de Crecimiento Personalizados'],
      fr: ['🌑 Analyse Profonde de Résonnance Âme','🔥 Carte du Flux d\'Énergie Émotionnelle','🌟 Trajectoire des 6 Prochains Mois','💫 3 Conseils de Croissance Personnalisés'],
      th: ['🌑 วิเคราะห์จิตวิญญาณเชิงลึก','🔥 แผนผังพลังงานอารมณ์','🌟 แนวทาง 6 เดือนข้างหน้า','💫 3 คำแนะนำการเติบโตส่วนบุคคล'],
      vi: ['🌑 Phân tích Cộng hưởng Linh hồn Sâu','🔥 Dòng chảy Năng lượng Cảm xúc','🌟 Quỹ đạo 6 Tháng tới','💫 3 Lời khuyên Phát triển Cá nhân hóa'],
    },
    bonus: { zh:'🎁 今日限时加赠', en:'🎁 Limited Time Bonus', es:'🎁 Bonus por Tiempo Limitado', fr:'🎁 Bonus à Durée Limitée', th:'🎁 ของแถมจำกัดเวลา', vi:'🎁 Quà tặng Thời hạn' },
    bonusDesc: { zh:'额外解锁【实时塔罗牌阵】', en:'Unlock Real-Time Tarot Reading', es:'Desbloquea Lectura de Tarot en Tiempo Real', fr:'Débloquez la Lecture de Tarot en Temps Réel', th:'ปลดล็อกการอ่านไพ่ทาโรต์แบบเรียลไทม์', vi:'Mở khóa Góc nhìn Tarot Thời gian thực' },
    bonusDetail: { zh:'看透TA此时此刻对你的真实想法', en:'See what they truly think about you now', es:'Descubre qué piensan realmente de ti ahora', fr:'Découvrez ce qu\'ils pensent vraiment de vous maintenant', th:'ดูสิ่งที่พวกเขาคิดเกี่ยวกับคุณตอนนี้', vi:'Xem họ thực sự nghĩ gì về bạn ngay bây giờ' },
    priceLabel: { zh:'单次', en:'one-time', es:'una vez', fr:'une fois', th:'ครั้งเดียว', vi:'lần dùng' },
    unlockBtn: { zh:'立即解锁', en:'Unlock Now', es:'Desbloquear Ahora', fr:'Débloquer Maintenant', th:'ปลดล็อกเลย', vi:'Mở khóa ngay' },
    trustItems: {
      zh: ['安全支付','即时生成','支持退款'],
      en: ['Secure','Instant','Refundable'],
      es: ['Seguro','Instantáneo','Reembolsable'],
      fr: ['Sécurisé','Instantané','Remboursable'],
      th: ['ปลอดภัย','ทันที','คืนเงินได้'],
      vi: ['An toàn','Tức thì','Hoàn tiền được'],
    },
    blurredPreview: { zh:'🌙 你们的关系中存在一种罕见的灵魂共振……月亮与金星的相位暗示着深刻的情感连接，这种配置在人群中仅占 3%。', en:'🌙 A rare soul resonance exists between you two… The Moon-Venus aspect suggests a profound emotional connection found in only 3% of couples.', es:'🌙 Existe una resonancia de alma rara entre ustedes dos… El aspecto Luna-Venus sugiere una conexión emocional profunda que solo el 3% de las parejas tienen.', fr:"🌙 Une résonnance d'âme rare existe entre vous deux… L'aspect Lune-Vénus suggère une connexion émotionnelle profonde que seul 3% des couples ont.", th:'🌙 มีการจับคลื่นวิญญาณที่หายากระหว่างคุณทั้งสอง… มุมจันทร์-ศุกร์บ่งบอกถึงการเชื่อมต่อทางอารมณ์ที่ลึกซึ้งที่พบได้ในเพียง 3% ของคู่รัก', vi:'🌙 Có một cộng hưởng linh hồn hiếm thấy giữa hai bạn… Khía cạnh Mặt trăng-Sao Kim gợi ý một kết nối cảm xúc sâu sắc chỉ có ở 3% các cặp đôi.' },
    genBtn: { zh:'生成 AI 洞察', en:'Generate AI Insight', es:'Generar Perspectiva AI', fr:'Générer Perspective IA', th:'วิเคราะห์ AI', vi:'Xem Luận giải AI' },
    // 🔴 E91-①：signOut 词条随「退出登录」按钮一并退役（渲染区结束锚已迁 ks-report-cursor）。
    detailHide: { zh:'收起详情', en:'Hide Details', es:'Ocultar', fr:'Masquer', th:'ซ่อนรายละเอียด', vi:'Thu gọn' },
    detailShow: { zh:'查看完整分析', en:'View Full Analysis', es:'Ver Análisis Completo', fr:'Voir Analyse Complète', th:'ดูการวิเคราะห์เต็ม', vi:'Xem chi tiết' },
  } as const;


/* ── Manual Date Input: configurable part order, auto-advance ── */
function DateInput({ value, onChange, onLastFilled, firstFieldRef, autoFocus, containerRef, shake, hasError }: {
  value: string; onChange: (v: string) => void; onLastFilled?: () => void;
  firstFieldRef?: React.RefObject<HTMLInputElement | null>; autoFocus?: boolean;
  containerRef?: React.RefObject<HTMLDivElement | null>;
  shake?: boolean; hasError?: boolean;
}) {
  const { i18n } = useTranslation();
  const lang = i18n.language || '';
  // 宽松匹配：任何 zh 开头（zh/zh-CN/zh-TW）都用年-月-日顺序
  const isZh = lang.startsWith('zh') || lang.includes('Chinese');
  const partDefs = isZh
    ? [{ key: 0, max: 4, ph: 'YYYY' }, { key: 1, max: 2, ph: 'MM' }, { key: 2, max: 2, ph: 'DD' }]
    : [{ key: 2, max: 2, ph: 'DD' }, { key: 1, max: 2, ph: 'MM' }, { key: 0, max: 4, ph: 'YYYY' }];

  const parts = (value ? value.split('-') : ['', '', '']).map(s => s || '');
  const refs = [React.useRef<HTMLInputElement>(null), React.useRef<HTMLInputElement>(null), React.useRef<HTMLInputElement>(null)];
  // 🛠️ 45-B8：捕获本次实际按下的数字键（真机/点击中点时光标可能落在字符中间）
  const typed = React.useRef('');

  React.useImperativeHandle(firstFieldRef, () => refs[0].current!, []);

  const update = (idx: number, val: string): string => {
    const p = [...parts];
    // 🛠️ 45-B8：绝不吞键 —— 满格续打即整格重写（原 `slice(0,N)` + maxLength 会静默吃掉按键）
    p[idx] = slotNext(p[idx] || '', val, idx === 0 ? 4 : 2, typed.current);
    typed.current = '';
    const newVal = p.join('-');
    onChange(newVal);
    return p[idx];
  };

  const handleFieldChange = (partIdx: number, val: string) => {
    const def = partDefs[partIdx];
    const slot = update(def.key, val);
    if (slot.length === def.max) {   // 以槽位实际长度判跳栏（而非原始按键位数）
      if (partIdx < partDefs.length - 1) {
        refs[partIdx + 1].current?.focus();
      } else if (partIdx === partDefs.length - 1) {
        onLastFilled?.();
      }
    }
  };

  return (
    <div ref={containerRef} className={`date-manual${shake ? ' shake' : ''}${hasError ? ' date-error-border' : ''}`}>
      {partDefs.map((def, pi) => (
        <React.Fragment key={def.key}>
          {pi > 0 && <span className="date-slash">/</span>}
          <input ref={refs[pi]} className={`date-part${hasError ? ' date-part-error' : ''}`} type="text" inputMode="numeric"
            placeholder={def.ph} value={parts[def.key]}
            onChange={e => handleFieldChange(pi, e.target.value)}
            onKeyDown={e => { typed.current = /^[0-9]$/.test(e.key) ? e.key : ''; }}
            onFocus={e => { const el = e.currentTarget; setTimeout(() => { try { el.setSelectionRange(el.value.length, el.value.length); } catch { /* 忽略 */ } }, 0); }}
            autoFocus={autoFocus && pi === 0} />
        </React.Fragment>
      ))}
    </div>
  );
}

  // ── handlePurchaseWithToken: shared checkout helper ──
  //   🧪 Gate 45-B：回执分流统一交纯核 dispatchCheckoutRoute ——
  //      sandbox:true ⇒ **截断外链**、就地唤起沙盘收银台；url ⇒ 照旧外跳 Stripe；already_paid ⇒ 静默。
  // 💳 E148-刀二/刀三（模块级铸签数据通道）：本助手为模块级共享函数，无法闭包
  //    InputPage 的表单状态——由 InputPage 提交时镜像最近一次双盘真值进 _e148LastForm
  //    （购买必经「开始测算」提交 ⇒ 镜像恒新鲜；未提交 ⇒ 空值 ⇒ 不挂键，旧行为零变）。
  const _e148LastForm: {
    d1: string; d2: string; t1: string; t2: string;
    c1: { lat: number; lon: number; tz: string } | null;
    c2: { lat: number; lon: number; tz: string } | null;
  } = { d1: '', d2: '', t1: '', t2: '', c1: null, c2: null };
  // 🤝 E159-刀一：购买请求随单上送场景（仅商道/挚友挂键 ⇒ 情爱/旧请求形态零变）
  // 🤝 E161.5-刀一（主公军令 2026-12-02）：情爱首付结账入参亦显式上送 scene=romance（三场景 100% 对称；服务端 compatSceneOf 归一 ⇒ 落盘形态零变）
  const _e159BodyScene = (): Record<string, string> => {
    const s = readPurchaseScene(sessionStorage);
    return s ? { scene: s } : {};
  };
  const handlePurchaseWithToken = async (token: string, plan: string) => {
    // 🔴 E163.7 刀一：下单单飞锁 —— 页内验证续单 / 冷启动续单 / 登录态监听续单可能并发抵达，
    //    create-checkout 在途期间重复调用直接吞掉（杜绝双拉收银台）。
    if (_e1637CheckoutInflight) return;
    _e1637CheckoutInflight = true;
    try {
      const res = await fetch('/api/create-checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        // 💳 E148-刀二：compatibility_once 付讫按盘落库 —— 双盘组合签名随收银请求上送
        //   （E131 对称形制；畸形 ⇒ '' ⇒ 不挂键，旧行为零变）
        // 💳 E148-刀三：tarot_daily_once 付讫按盘落库 —— 单人盘签名随收银请求上送
        //   （E131 同通道；铸签读模块级镜像 _e148LastForm——与 TarotDailyCard 查看请求
        //    同源同签：镜像值即该卡 props 真源，防付讫后 402 死锁）
        body: JSON.stringify(Object.assign(e1635LocaleBody(), (plan === 'compatibility_once' || plan === 'resonance_bundle_3')
          ? Object.assign({ plan }, (() => { const c = compatComboSigOf(_e148LastForm.d1, _e148LastForm.d2, _e148LastForm.t1, _e148LastForm.t2, _e148LastForm.c1, _e148LastForm.c2); return c ? { combo_sig: c } : {}; })())
          : plan === 'tarot_daily_once'
          ? Object.assign({ plan }, (() => { const f = _e148LastForm; const s = f.c1 ? wealthChartSigOf(f.d1, f.t1 || '12:00', f.c1.lat, f.c1.lon, f.c1.tz) : ''; return s ? { chart_sig: s } : {}; })())
          : { plan }, _e159BodyScene())),
      });
      const data = await res.json();
      // ✦ E84（主公军令 2026-10-22）「付费即刻呈现」：沙盒/兑换授予后落支付成功标志再刷新——
      //    复用 ks_payment_success → ResultPage → pendingInsightTrigger → 自动流式生成链，
      //    消灭「付完 $4.99 还要再点一次『生成 AI 洞察』按钮」的商业漏斗断点。
      const route = dispatchCheckoutRoute(data, { origin: window.location.origin, onGranted: (_e1625GrantedPlan?: string) => {
        sessionStorage.setItem('ks_payment_success', '1');
// ✦ E162.5-刀一（主公军令 2026-12-03）：收银台四档切换后的「实际模拟档位」优先（收银台回传形参），缺省沿唤起时 plan —— 否则服务端按三场景包落库、前端却只标记购买场景（商道/挚友仍见付费墙）。
        const _gPlan = (typeof _e1625GrantedPlan === 'string' && _e1625GrantedPlan) ? _e1625GrantedPlan : plan;

        // 🤝 E161-刀一（主公军令 2026-12-02）：登录态沙盒付讫 ⇒ 回场前预落「本次购买场景」会话解锁
        //   （E159 旧链只有 paid 旁路/匿名链预落 ⇒ 回场首帧必闪付费墙；与 E160 名单落盘「签名#场景」同口径）
        try { if (_gPlan === 'compatibility_once' || E162_SESSION_SKUS.includes(_gPlan)) markSessionSceneUnlocked(sessionStorage, readPurchaseScene(sessionStorage) || e156SceneOfSavedResult()); } catch { /* noop */ }
        // ✦ E162.5-刀一（主公军令 2026-12-03）：同对三场景包付讫 ⇒ 三场景同时落会话解锁（商道/挚友零付费墙、零点击自动生成）
        try { if (_gPlan === 'resonance_bundle_3') markSessionBundleUnlocked(sessionStorage); } catch { /* noop */ }
        // 🔴 E87-③（主公军令 2026-10-25）：月报/年报付讫 ⇒ 落报告路由标记——冷启动
        //    自动分诊到对应报告生成（不再误触 once 洞察自动链）。
        try {
          if (_gPlan === 'compatibility_monthly_report') sessionStorage.setItem('ks_paid_report_type', 'monthly');
          else if (_gPlan === 'compatibility_yearly_report') sessionStorage.setItem('ks_paid_report_type', 'yearly');
        } catch { /* noop */ }
        window.location.reload();
      } });
      if (route.kind === 'redirect') {
        console.log('[KindredSouls] Redirecting to Stripe:', route.url);
        window.location.href = route.url;
      } else if (route.kind === 'sandbox') {
        // 🔴 沙盘截断：绝不跳外链 —— 收银台已由总线就地唤起（真金白银路径逐字未改）
        console.log('[KindredSouls] 🧪 sandbox checkout — cashier opened in place:', route.plan);
      } else if (route.kind === 'paid') {
        // 🔴 E88-①（主公军令 2026-10-26）：already_paid 旁路终极收口——月报/年报点击
        //    **无条件**呈现沙盒收银台（不论账号历史 already_paid 残留），用户主动确认
        //    付款后才触发生成链：complete ⇒ webhook 幂等重授（received:true ⇒ granted）⇒
        //    onGranted 落支付成功标志＋报告路由标记后 reload（与正常沙盒付讫同一条链）。
        //    🔴 军令射程＝月报/年报两档；once 已购用户沿用 E86 当次会话解锁语义（不动）。
        //    技术底座：/api/sandbox/complete 只需 plan（自建 session+webhook 派发），
        //    SandboxCashier 的 sessionId 仅展示用 ⇒ 空串唤起合法。
        if (plan === 'compatibility_monthly_report' || plan === 'compatibility_yearly_report') {
          openSandboxCashier({
            plan,
            sessionId: '',
            url: '',
            onGranted: () => {
              try {
                sessionStorage.setItem('ks_payment_success', '1');
                if (plan === 'compatibility_monthly_report') sessionStorage.setItem('ks_paid_report_type', 'monthly');
                else if (plan === 'compatibility_yearly_report') sessionStorage.setItem('ks_paid_report_type', 'yearly');
              } catch { /* noop */ }
              window.location.reload();
            },
          });
        } else {
          // 🔴 E86-③＋E87-②/③（沿袭）：once 档 already_paid 静默吞噬根治——
          //    服务端防重付挡死重复下单 ⇒ 点击「解锁」一律视作当次会话解锁。
          try {
            sessionStorage.setItem('ks_payment_success', '1');
            if (plan === 'compatibility_once') sessionStorage.setItem('ks_compat_session_unlocked', '1');
            // 🤝 E159-刀一：只标记本次购买所属场景（情爱同写 E85 旧键；商道/挚友 ⇒ 撤回上一行旧字面误写的情爱键）
            try { if (plan === 'compatibility_once' || E162_SESSION_SKUS.includes(plan)) markSessionSceneUnlocked(sessionStorage, readPurchaseScene(sessionStorage) || e156SceneOfSavedResult()); } catch { /* noop */ }
        // ✦ E162.5-刀一（主公军令 2026-12-03）：同对三场景包付讫 ⇒ 三场景同时落会话解锁（商道/挚友零付费墙、零点击自动生成）
        try { if (plan === 'resonance_bundle_3') markSessionBundleUnlocked(sessionStorage); } catch { /* noop */ }
          } catch { /* noop */ }
          window.location.reload();
        }
      } else {
        console.error('[KindredSouls] Stripe checkout failed:', data);
        alert('Payment initiation failed. Please try again or contact support.');
      }
      _e1637CheckoutInflight = false; // 🔴 E163.7 刀一：下单回执处置完毕 ⇒ 释放单飞锁
    } catch (err) {
      console.error('[KindredSouls] handlePurchaseWithToken error:', err);
      alert('Network error during payment. Please try again.');
      _e1637CheckoutInflight = false; // 🔴 E163.7 刀一：异常路径同样释放（否则一次网络失败即永久卡死下单）
    }
  };





// 🌌 E40+：合婚「双人补齐」时空真值采集（可选，缺省 ⇒ 服务端如实降级，绝不伪造）
export type CompatTimeTruth = {
  t1: string; c1: CityRecord | null;
  t2: string; c2: CityRecord | null;
};
// 🤝 E156：关系坐标场景＋双方称呼（随结果下传：输入页 → /result 三处换词 → /api/ai-advisor 叠加层）
export type CompatSceneMeta = { scene: string; nameA: string; nameB: string };
export const E156_SCENES = ['romance', 'business', 'friendship'] as const;
const e156SceneOf = (r: { _scene?: string } | null | undefined): string => normalizeCardScene(r && r._scene);

/** 🤝 E156：关系坐标三选一胶囊（黑金；输入页与解锁后切换位共用） */
function E156ScenePills({ lang, value, onChange, testId }: { lang: string; value: string; onChange: (s: string) => void; testId: string }) {
  const L = String(lang || 'zh').split('-')[0];
  const items: [string, string][] = [['romance', resT(L, 'pill_romance')], ['business', resT(L, 'pill_business')], ['friendship', resT(L, 'pill_friendship')]];
  return (
    <div role="radiogroup" aria-label={resT(L, 'pill_group')} data-testid={testId} lang={L}
      style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: '8px', width: '100%', minWidth: 0 }}>
      {items.map(([k, label]) => {
        const on = k === value;
        return (
          <button key={k} type="button" role="radio" aria-checked={on} data-testid={`${testId}-${k}`} data-on={on ? 'true' : 'false'}
            onClick={() => onChange(k)}
            style={{
              minWidth: 0, minHeight: '44px', padding: '8px 6px', borderRadius: '999px', font: 'inherit',
              fontSize: '13px', fontWeight: 700, lineHeight: L === 'th' ? 1.55 : 1.3, cursor: 'pointer',
              overflowWrap: 'anywhere', wordBreak: 'break-word', whiteSpace: 'normal', textAlign: 'center',
              transition: 'all .2s ease',
              border: on ? '1.5px solid #F0D060' : '1px solid rgba(212,175,55,.45)',
              background: on ? 'linear-gradient(135deg, rgba(212,175,55,.34), rgba(212,175,55,.12))' : 'rgba(13,13,26,.6)',
              color: on ? '#FAF4E4' : 'rgba(246,240,228,.72)',
              boxShadow: on ? '0 0 16px rgba(212,175,55,.28)' : 'none',
            }}>
            {label}
          </button>
        );
      })}
    </div>
  );
}

/** 🤝 E156：选填称呼输入（星卡顶部；空 ⇒ 服务端/卡片兜底「我 / TA」） */
function E156NameInput({ id, lang, value, onChange, labelKey, phKey }: {
  id: string; lang: string; value: string; onChange: (v: string) => void; labelKey: string; phKey: string;
}) {
  const L = String(lang || 'zh').split('-')[0];
  return (
    <>
      <label className="ks-field-label" htmlFor={id} style={{ marginTop: '10px' }}>{resT(L, labelKey)}</label>
      <input id={id} className="ks-e159-nickname-input" data-testid={id} name={id} value={value} maxLength={24} autoComplete="off" data-purpose="nickname"
        onChange={(e) => onChange(e.target.value)} placeholder={resT(L, phKey)}
        style={{
          width: '100%', padding: '10px 12px', font: 'inherit', fontSize: '15px', color: '#FAF4E4',
          background: 'rgba(13,13,26,.6)', border: '1px solid rgba(212,175,55,.35)', borderRadius: '10px',
          outline: 'none', overflowWrap: 'anywhere', lineHeight: L === 'th' ? 1.55 : 1.3,
        }} />
    </>
  );
}

function InputPage({ onSubmit, onNavigateToWealth, anchor, anchorRequired, onAnchored }: {
  onSubmit: (d1: string, d2: string, tt: CompatTimeTruth, meta?: CompatSceneMeta) => void,
  onNavigateToWealth: () => void,
  // 🛡️ E195-A：账号本人本命锚定（仅月通 / VIP 且已有锚定时非空 ⇒ d1 预填轻锁）；anchorRequired＝月通 / VIP（无锚定首提须确认）
  anchor?: { birthDate: string; birthTime?: string | null } | null,
  anchorRequired?: boolean,
  onAnchored?: (birthDate: string) => void,
}) {
  const { t, i18n } = useTranslation();
  // ✦ E182：结果页顶部「返回」一次性回传的双人表单现场（消费即清；页尾「重新测算」不写此键 ⇒ 恒回首页）
  const [_e182Snapshot] = React.useState<any>(() => {
    try { return JSON.parse(sessionStorage.getItem('ks_e182_compat_form') || '{}') || {}; } catch { return {}; }
  });
  React.useEffect(() => { try { sessionStorage.removeItem('ks_e182_compat_form'); } catch { /* noop */ } }, []);
  const [mode, setMode] = useState<'landing' | 'compatibility' | 'wealth'>(_e182Snapshot?.back === true ? 'compatibility' : 'landing');
  const [d1, setD1] = useState(String(_e182Snapshot?.d1 || ''));
  const [d2, setD2] = useState(String(_e182Snapshot?.d2 || ''));
  // 🌌 E40+：双方出生时间 / 出生城市（可选；有则服务端走真实双盘 timed，无则日期级降级）
  const [t1, setT1] = useState(String(_e182Snapshot?.t1 || ''));
  const [c1, setC1] = useState<CityRecord | null>((_e182Snapshot?.c1 || null) as CityRecord | null);
  // 🛡️ E195-A（主公军令 2026-12-29）：已锚定本命星盘 ⇒ d1（及时辰）预填并轻锁；游客 / 单次 / 三场景包 anchor 恒为 null ⇒ 自由填写不变
  const e195Locked = !!(anchor && anchor.birthDate);
  React.useEffect(() => {
    if (!anchor || !anchor.birthDate) return;
    setD1(anchor.birthDate);
    if (typeof anchor.birthTime === 'string' && anchor.birthTime && !t1) setT1(anchor.birthTime);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [anchor && anchor.birthDate]);
  const [e195ConfirmOpen, setE195ConfirmOpen] = useState(false);
  const e195ConfirmedRef = React.useRef(false); // 本次提交已确认锚定（一次性，防 submit 闸门自环）
  const [t2, setT2] = useState(String(_e182Snapshot?.t2 || ''));
  const [c2, setC2] = useState<CityRecord | null>((_e182Snapshot?.c2 || null) as CityRecord | null);
  // 🤝 E156（主公军令 2026-11-25）：双方称呼（选填）＋关系坐标场景（情爱默认）——
  //    三场景长在本输入页与现有 /result 黄金漏斗上；独立 /resonance、/invite 页已退役。
  const [name1, setName1] = useState(String(_e182Snapshot?.name1 || ''));
  const [name2, setName2] = useState(String(_e182Snapshot?.name2 || ''));
  const [scene, setScene] = useState<string>(String(_e182Snapshot?.scene || 'romance'));
  const lang = ((i18n.language || 'en').split('-')[0] || 'en') as 'zh' | 'en' | 'es' | 'fr' | 'th' | 'vi';
  const LHintLine = lang === 'th' ? 1.55 : 1.45; // 🛡️ E195-A：锚定提示 / 确认弹窗行高（泰文略放宽，防声调符号裁切）
  const L_PILL = ({
    zh: '关系坐标', en: 'Relationship coordinate', fr: 'Coordonnée du lien',
    es: 'Coordenada del vínculo', th: 'พิกัดความสัมพันธ์', vi: 'Tọa độ mối quan hệ',
  } as Record<string, string>)[lang] || 'Relationship coordinate';
  // 主按钮随场景切换（✦ E158 军令 2026-11-26：三场景统一「解锁 …」语系，刀八字典逐字）
  const ctaLabel = resT(lang, `cta_unlock_${scene === 'business' || scene === 'friendship' ? scene : 'romance'}`);
  const L_TIME = ({
    zh: '出生时间（可选）', en: 'Birth Time (optional)', es: 'Hora de nacimiento (opcional)',
    fr: 'Heure de naissance (optionnel)', th: 'เวลาเกิด (เลือกได้)', vi: 'Giờ sinh (tùy chọn)',
  } as Record<string, string>)[lang] || 'Birth Time (optional)';
  const L_CITY = ({
    zh: '出生城市（可选）', en: 'Birth City (optional)', es: 'Ciudad de nacimiento (opcional)',
    fr: 'Ville de naissance (optionnel)', th: 'เมืองเกิด (เลือกได้)', vi: 'Thành phố sinh (tùy chọn)',
  } as Record<string, string>)[lang] || 'Birth City (optional)';
  // ✦ E84（主公军令 2026-10-22）：双星分卡六语字典——星卡标题＋折叠触发条。
  //    军令原文：【你的星盘坐标 (Your Natal Coordinates)】/【TA 的星盘坐标 (Partner's Coordinates)】。
  //    折叠条＝渐进式披露：补充出生时辰与城市（测算精度提升 40% · 可选），默认收起。
  const L_CARD1 = ({
    zh: '你的星盘坐标', en: 'Your Natal Coordinates', es: 'Tus Coordenadas Natales',
    fr: 'Vos Coordonnées Natales', th: 'พิกัดดวงดาวของคุณ', vi: 'Tọa độ bản đồ sao của bạn',
  } as Record<string, string>)[lang] || 'Your Natal Coordinates';
  const L_CARD2 = ({
    zh: 'TA 的星盘坐标', en: "Partner's Coordinates", es: 'Coordenadas de tu pareja',
    fr: 'Coordonnées de votre partenaire', th: 'พิกัดดวงดาวของเขา/เธอ', vi: 'Tọa độ bản đồ sao của người ấy',
  } as Record<string, string>)[lang] || "Partner's Coordinates";
  const L_FOLD = ({
    zh: '补充出生时辰与城市（测算精度提升 40% · 可选）', en: 'Add birth time & city (+40% accuracy · optional)',
    es: 'Añade hora y ciudad de nacimiento (+40% de precisión · opcional)', fr: 'Ajoutez l’heure et la ville de naissance (+40% de précision · facultatif)',
    th: 'เพิ่มเวลาและเมืองเกิด (ความแม่นยำ +40% · เลือกได้)', vi: 'Thêm giờ và thành phố sinh (độ chính xác +40% · tùy chọn)',
  } as Record<string, string>)[lang] || 'Add birth time & city (+40% accuracy · optional)';
  // ✦ E84 折叠状态：fold* 控展开、settled* 在丝滑动画（420ms）落地后放开 overflow
  //    ——CitySearchInput 下拉建议层为 absolute 定位，须防 .ks-fold 的 overflow:hidden
  //    裁切（E71 祖先裁切链血训）；收起时立即恢复 hidden 保折叠动画。
  const [fold1, setFold1] = useState(false);
  const [fold1Settled, setFold1Settled] = useState(false);
  const [fold2, setFold2] = useState(false);
  const [fold2Settled, setFold2Settled] = useState(false);
  React.useEffect(() => {
    if (!fold1) { setFold1Settled(false); return; }
    const id = setTimeout(() => setFold1Settled(true), 480);
    return () => clearTimeout(id);
  }, [fold1]);
  React.useEffect(() => {
    if (!fold2) { setFold2Settled(false); return; }
    const id = setTimeout(() => setFold2Settled(true), 480);
    return () => clearTimeout(id);
  }, [fold2]);
  const [d2Key, setD2Key] = React.useState(0);
  const [dateError, setDateError] = useState('');
  const [shaking1, setShaking1] = useState(false);
  const [shaking2, setShaking2] = useState(false);
  const d2FirstRef = React.useRef<HTMLInputElement>(null);
  const d1Ref = React.useRef<HTMLDivElement>(null);
  const d2Ref = React.useRef<HTMLDivElement>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [showModeModal, setShowModeModal] = useState(false);
  // 🌌 E172.2：缘分密码表单形态登记氛围背景（背景自 E172.2 起统一挂载在 App 根层，与解码加载过渡页共用同一实例）。
  useAmbientActivation(mode === 'compatibility');
  // ⚖️ E127：法律条款原位弹窗状态（'terms' | 'privacy' | null）——
  //    替代旧 `window.location.href` 整页跳转（旧病灶：清空表单数据＋SPA 状态全丢）。
  const [legalModal, setLegalModal] = useState<'terms' | 'privacy' | null>(null);
  const openLegal = (doc: 'terms' | 'privacy') => (e: React.MouseEvent<HTMLAnchorElement>) => {
    e.preventDefault();
    setLegalModal(doc);
  };
  const jumpToD2 = () => { setD2Key(k => k + 1); setTimeout(() => d2FirstRef.current?.focus(), 80); };
  const shake = (which: 1 | 2) => {
    if (which === 1) { setShaking1(true); setTimeout(() => setShaking1(false), 300); }
    else { setShaking2(true); setTimeout(() => setShaking2(false), 300); }
    // 🛡️ E197（主公军令 2026-12-30）：抖动同时把出错日期栏平滑滚回视口中央（手机端滚到底部点按钮也能感知错在哪）
    try { (which === 1 ? d1Ref : d2Ref).current?.scrollIntoView({ behavior: 'smooth', block: 'center' }); } catch { /* fail-soft */ }
  };
  // 🛡️ E197：用户修改任意日期输入 ⇒ 自动清除上一轮的报错条
  React.useEffect(() => { setDateError(''); }, [d1, d2]);

  // 🔄 从财富页面返回时，自动弹出选择模式弹窗
  React.useEffect(() => {
    if (localStorage.getItem('ks_show_mode_modal') === '1') {
      localStorage.removeItem('ks_show_mode_modal');
      setShowModeModal(true);
    }
  }, []);

  const validateDate = (val: string): string => {
    if (!val) return t('common.errorIncomplete');
    const parts = val.split('-');
    if (parts.length !== 3 || parts.some(p => !p)) return t('common.errorFormat');
    const [y, m, d] = parts.map(Number);
    const year = y, month = m, day = d;
    if (isNaN(year) || isNaN(month) || isNaN(day)) return t('common.errorFormat');
    if (year < 1900) return t('common.errorTooOld');
    const dateObj = new Date(year, month - 1, day);
    if (dateObj.getFullYear() !== year || dateObj.getMonth() !== month - 1 || dateObj.getDate() !== day) return t('common.errorInvalidDate');
    const now = new Date(); now.setHours(0,0,0,0);
    if (dateObj > now) return t('common.errorFutureDate');
    return '';
  };

  const submit = () => {
    setDateError('');
    // 🛡️ E197（主公军令 2026-12-30）：校验失败不再只抖 300ms——把六语错误文案落到 dateError，由按钮上方报错条常驻显示
    if (!d1 || !d2) { const which = !d1 ? 1 : 2; setDateError(t('common.errorIncomplete')); shake(which); return; }
    const err1 = validateDate(d1);
    if (err1) { setDateError(err1); shake(1); return; }
    const err2 = validateDate(d2);
    if (err2) { setDateError(err2); shake(2); return; }
    // 🛡️ E195-A：月通 / VIP 尚无锚定的首次提交 ⇒ 轻量确认弹窗（防手滑把朋友生日锁成本人；「返回修改」零请求）
    if (anchorRequired && !e195Locked && !e195ConfirmedRef.current) { setE195ConfirmOpen(true); return; }
    e195ConfirmedRef.current = false;
    // 💳 E148：镜像最近一次双盘真值进模块级铸签通道（handlePurchaseWithToken 消费）
    _e148LastForm.d1 = d1; _e148LastForm.d2 = d2;
    _e148LastForm.t1 = t1; _e148LastForm.t2 = t2;
    _e148LastForm.c1 = c1; _e148LastForm.c2 = c2;
    // 🐂 E171.9（主公军令 2026-12-22）：本人昵称单向同步进灵宠昵称记忆（source=form）。
    //    🔴 双人严格隔离：只传本人栏 name1；对方栏 name2 绝不进入本链路。
    //    过占位词黑名单与优先级闸（本地已有对话自报昵称 ⇒ 不覆盖）；隐私模式 fail-soft。
    try { syncFormSelfName(localStorage, window.location.search, name1); } catch { /* fail-soft */ }
    onSubmit(d1, d2, { t1, c1, t2, c2 }, { scene, nameA: name1, nameB: name2 });
  };
  // 🛡️ E195-A：「确认锚定」⇒ 置一次性标记后照常提交，并同步本地锚定态（与服务端「空则写入」同日期）；「返回修改」仅关窗、零请求
  const e195ConfirmSubmit = () => {
    e195ConfirmedRef.current = true;
    setE195ConfirmOpen(false);
    if (typeof onAnchored === 'function') onAnchored(d1);
    submit();
  };

  // 🔒 E163.5 刀二（主公军令 2026-12-05）：账号语种永久锁 —— 登录态驱动校准＋锁定态胶囊（🔒 中文）＋轻提示气泡
  const e1635Locked = useE1635Lock();
  const [e1635TipOpen, setE1635TipOpen] = useState(false);
  useEffect(() => {
    if (!e1635TipOpen) return;
    const t = window.setTimeout(() => setE1635TipOpen(false), 7000);
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setE1635TipOpen(false); };
    window.addEventListener('keydown', onKey);
    return () => { window.clearTimeout(t); window.removeEventListener('keydown', onKey); };
  }, [e1635TipOpen]);
  const toggleModal = () => setModalOpen(v => (e1635Locked ? false : !v)); // 🔒 E163.5 刀二：已锁账号禁开语种弹窗（含程序化点击）

  const handleModeSelect = (selectedMode: 'compatibility' | 'wealth') => {
    setMode(selectedMode);
    setModalOpen(false);
  };

  // ── Langing mode (minimalist) ──
  if (mode === 'landing') {
    return (
      <div className="page input-page">
        <CelestialBackground />
        <button className="lang-switch" onClick={toggleModal}>🌐 {(() => { const b = (i18n.language||'en').split('-')[0]; return b==='zh'?'中文':b==='en'?'EN':b==='es'?'ES':b==='fr'?'FR':b==='th'?'ไทย':b==='vi'?'VI':b; })()}</button>
        {/* 🔒 E163.5 刀二：锁定态胶囊 —— 与原胶囊同盒（sizer 复刻原文宽 ⇒ 容器基线零偏移）；点击弹极简暗金气泡，禁切换 */}
        {e1635Locked && (
          <span className="ks-e1635-lang-host" data-testid="e1635-lang-host">
            <button
              type="button"
              className="lang-switch lang-switch-locked"
              data-testid="e1635-lang-locked"
              aria-disabled="true"
              aria-label={e1635Text('locale_locked_badge', e1635Locked)}
              onClick={() => setE1635TipOpen((v) => !v)}
            >
              <span className="lang-switch-sizer" aria-hidden="true">🌐 {(() => { const b = (i18n.language||'en').split('-')[0]; return b==='zh'?'中文':b==='en'?'EN':b==='es'?'ES':b==='fr'?'FR':b==='th'?'ไทย':b==='vi'?'VI':b; })()}</span>
              <span className="lang-switch-lockface">🔒 {(() => { const b = (i18n.language||'en').split('-')[0]; return b==='zh'?'中文':b==='en'?'EN':b==='es'?'ES':b==='fr'?'FR':b==='th'?'ไทย':b==='vi'?'VI':b; })()}</span>
            </button>
            {/* 🔒 E163.8：提示卡片挂载在胶囊宿主内 —— 以胶囊为唯一参考系（右侧 38px≈10mm、上沿平齐；<640px 回退正下方），禁写死视口偏移 */}
            {e1635TipOpen && (
            <div className="ks-e1635-lock-tip" data-testid="e1635-lock-tooltip" role="status">
              <div className="ks-e1635-lock-tip-badge">🔒 {e1635Text('locale_locked_badge', e1635Locked)}</div>
              <div className="ks-e1635-lock-tip-text">{e1635Text('locale_locked_tooltip', e1635Locked)}</div>
            </div>
          )}
          </span>
        )}
        {modalOpen && <LangModal open={modalOpen} onClose={() => setModalOpen(false)} />}
        {showModeModal && (
          <div className="mode-modal-overlay" onClick={() => setShowModeModal(false)}>
            <div className="mode-modal" onClick={e => e.stopPropagation()}>
              <h2 className="mode-modal-title">{t('input.selectMode')}</h2>
              {/* 🌐 E79（主公军令 2026-10-20）: 六语词条焕新——「合婚密码」→「姻缘密码」＋
                  五语母语级黑话（Code/Clé/Código/รหัสลับ/Mật Mã）。排版：icon＋文字列
                  （mode-text 收编 label/desc 纵排），长副标题在列内受控换行，禁挤压左侧图标。
                  ✦ E84：icon 位由 💞/💰 Emoji 升格为星芒 SVG 神秘学矢量（Emoji 退役令）。 */}
              <button className="mode-option" onClick={() => { setMode('compatibility'); setShowModeModal(false); }}>
                <span className="mode-icon"><IconTwinStars /></span>
                <span className="mode-text">
                  <span className="mode-label">{t('input.compatibilityMode')}</span>
                  <span className="mode-desc">{t('input.compatibilityModeDesc')}</span>
                </span>
              </button>
              <button className="mode-option" onClick={() => { onNavigateToWealth(); setShowModeModal(false); }}>
                <span className="mode-icon"><IconNatalVault /></span>
                <span className="mode-text">
                  <span className="mode-label">{t('input.wealthMode')}</span>
                  <span className="mode-desc">{t('input.wealthModeDesc')}</span>
                </span>
              </button>
            </div>
          </div>
        )}
        <div className="landing-container">
          <h1 className="title">{t('input.title')}</h1>
          {/* 🆕 E151-刀二（军令 2026-11-24）：Hero 副标换血 input.subtitle（坐标轻奢语系）
              —— 根治「缘分天定」双层重影（旧 subtitle 消费 app.name 与 title 同文叠排）。 */}
          <p className="subtitle">{t('input.subtitle')}</p>
          {/* 🐾 E51 破框骑键：wrap 提供定位坐标系（宽=按钮宽）；FamiliarHomeCard 认领后
              经 portal 把灵宠（主公钦定原画）骑到按钮上沿 —— 外层 pointer-events:none
              物理穿透，按钮点击 100% 命中（军令铁律）。 */}
          <div className="landing-start-wrap">
            {/* 🥂 E153-刀二（军令 2026-11-24）：灵宠锚点容器 in-flow 真实占位——
                DOM 序须「宠位在前·按钮在后」（军令纵列：副标→28-34px→灵宠锚→
                10-14px→CTA）；旧零高绝对锚位序无所谓，in-flow 后序即视觉序。 */}
            <div id="ks-familiar-anchor" aria-hidden="true" />
            <button className="btn btn-primary landing-start-btn" onClick={() => setShowModeModal(true)}>{t('input.start')}</button>
          </div>
        </div>
        {/* 🐾 E53（主公亲令 2026-10-15）首页净化白名单：星空背景＋缘分天定＋骑键灵宠＋极简切换语言。
            未认领＝空壳零挂件（认领全链路收归报告页付费流）；已认领＝破框骑键 portal。
            🧹 E53-1：E46 折叠条/认领表单与「今日运势卡」均撤下首页（组件文件保留备复活）。 */}
        <FamiliarHomeCard />
      </div>
    );
  }

  // ── Mode selection modal ──
  const modeModal = modalOpen && (mode as 'landing' | 'compatibility' | 'wealth') === 'landing' ? (
    <div className="mode-modal-overlay" onClick={() => setModalOpen(false)}>
      <div className="mode-modal" onClick={e => e.stopPropagation()}>
        <h2 className="mode-modal-title">{t('input.selectMode')}</h2>
        <button className="mode-option" onClick={() => handleModeSelect('compatibility')}>
          <span className="mode-icon"><IconTwinStars /></span>
          <span className="mode-text">
            <span className="mode-label">{t('input.compatibilityMode')}</span>
            <span className="mode-desc">{t('input.compatibilityModeDesc')}</span>
          </span>
        </button>
        <button className="mode-option" onClick={() => handleModeSelect('wealth')}>
          <span className="mode-icon"><IconNatalVault /></span>
          <span className="mode-text">
            <span className="mode-label">{t('input.wealthMode')}</span>
            <span className="mode-desc">{t('input.wealthModeDesc')}</span>
          </span>
        </button>
      </div>
    </div>
  ) : null;

  // ── Compatibility input mode ──
  return (
    // 🔴 手机端双人表单防右溢加固（主公军令 2026-12-13）。本层是表单唯一滚动容器（overflowY:auto ⇒ 横轴被
    //    规范强制计算为 auto，任何超宽子内容都会让整页可横向拖动）；overflowX:'clip' 只裁横轴、不生成新滚动
    //    容器、纵轴滚动与 absolute 城市下拉纵向下探均不受影响；不支持 clip 的旧内核忽略本声明 ⇒ 行为同旧版。
    <div className="ks-foreground-fixed" data-testid="ks-romance-form-shell" style={{ position: 'fixed', inset: 0, overflowY: 'auto', overflowX: 'clip' }}>
      {/* 🌌 军师令：本页去除背景视频（UI 调整期）；换财富模块同款深色星空 CSS 底（自带 #080810 深色兜底，防白屏）。
          结构逐字复刻 WealthPage：fixed 背景层与 relative 内容层为兄弟（真机已验证的渲染形态）。 */}
      <div className="ks-static-stars-hidden" style={{ position: 'fixed', inset: 0, background: 'radial-gradient(1.5px 1.5px at 20% 30%, rgba(212,175,55,0.3) 50%, transparent 50%), radial-gradient(1.5px 1.5px at 80% 70%, rgba(129,216,208,0.3) 50%, transparent 50%), radial-gradient(1px 1px at 50% 50%, rgba(255,255,255,0.2) 50%, transparent 50%), #080810', pointerEvents: 'none', zIndex: 0 }} />
      {/* 🌌 E172 / E172.2：桌面端（≥768px）静音氛围背景（流光视频 + Canvas 星辰粒子层，零模糊零降亮，两侧星海 0 压暗 —— E172.1）
          自 E172.2 起统一挂载在 App 根层（见 App 首个子节点 ambientActive），输入页与解码加载过渡页共用同一实例、切换零闪黑。
          🌌 E172.3 层级铁律：表单壳自身显式 z-index: 10（.ks-foreground-fixed），静态星空兜底层隐藏（.ks-static-stars-hidden）——
          仅靠内层 .ks-ambient-scope 的 z-index 无法把 fixed 壳抬到根层背景之上（P0 事故根因）。
          🌌 E172.5：解除视口门控 —— 移动端同样挂载前景类 / 作用域类 / 静态星空隐藏类，与桌面端共用根层同一实例；
          表单容器的 z-index: 10 由 App.css 对 .ks-ambient-scope 抬升（内联样式不动，全端生效）。 */}
      {/* 🔴 防右溢加固：内容层显式 min-w-0 / box-border（width:100% + 全局 border-box 已等价 max-w-full）—— 防长城市名把内容层撑出滚动容器右界 */}
      <div
        className="ks-ambient-scope"
        data-testid="e172-compat-form-content"
        style={{ position: 'relative', zIndex: 1, width: '100%', maxWidth: '420px', minWidth: 0, boxSizing: 'border-box', margin: '0 auto', padding: '24px 16px 60px' }}>
        {modalOpen && <LangModal open={modalOpen} onClose={() => setModalOpen(false)} />}
        {modeModal}
        {/* 🛡️ E195-A：月通 / VIP 首次在缘分页提交 ⇒ 确认锚定本人本命星盘（轻量暗金弹窗；返回修改零请求） */}
        {e195ConfirmOpen ? (
          <div data-testid="e195-anchor-confirm" role="dialog" aria-modal="true" style={{ position: 'fixed', inset: 0, zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '20px', background: 'rgba(0,0,0,.62)', backdropFilter: 'blur(2px)' }} onClick={() => setE195ConfirmOpen(false)}>
            <div role="document" onClick={(e) => e.stopPropagation()} style={{ width: '100%', maxWidth: '360px', boxSizing: 'border-box', padding: '22px 20px 18px', color: '#FAF4E4', background: 'linear-gradient(160deg, rgba(26,22,40,.98), rgba(13,13,26,.98))', border: '1px solid rgba(212,175,55,.55)', borderRadius: '14px', boxShadow: '0 18px 48px rgba(0,0,0,.55)' }}>
              <div style={{ fontSize: '17px', fontWeight: 600, lineHeight: LHintLine, overflowWrap: 'anywhere' }}>{e195AnchorText('anchorConfirmTitle', lang)}</div>
              <p data-testid="e195-anchor-confirm-body" style={{ margin: '12px 0 18px', fontSize: '14px', lineHeight: LHintLine, color: 'rgba(250,244,228,.86)', overflowWrap: 'anywhere' }}>{e195AnchorText('anchorConfirmBody', lang, { date: d1 })}</p>
              <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                <button data-testid="e195-anchor-confirm-ok" onClick={e195ConfirmSubmit} style={{ flex: '1 1 140px', padding: '10px 12px', font: 'inherit', fontSize: '14px', color: '#1a1628', background: 'linear-gradient(135deg, #e9c46a, #d4af37)', border: 'none', borderRadius: '10px', cursor: 'pointer', overflowWrap: 'anywhere' }}>{e195AnchorText('anchorConfirmBtn', lang)}</button>
                <button data-testid="e195-anchor-confirm-cancel" onClick={() => setE195ConfirmOpen(false)} style={{ flex: '1 1 140px', padding: '10px 12px', font: 'inherit', fontSize: '14px', color: '#FAF4E4', background: 'rgba(255,255,255,.08)', border: '1px solid rgba(212,175,55,.45)', borderRadius: '10px', cursor: 'pointer', overflowWrap: 'anywhere' }}>{e195AnchorText('anchorCancelBtn', lang)}</button>
              </div>
            </div>
          </div>
        ) : null}
        {/* 🌌 对齐财富模块：顶部返回键（流内 · 居中；点击回落地页并自动弹模式选择） */}
        <button onClick={() => { setMode('landing'); setShowModeModal(true); }} style={{ display: 'block', width: 'fit-content', margin: '0 auto 16px', background: 'rgba(255,255,255,0.08)', border: '1px solid rgba(255,255,255,0.15)', borderRadius: '8px', padding: '6px 12px', color: '#8B8778', fontSize: '12px', cursor: 'pointer' }}>
          ← {t('input.back')}
        </button>
        <h1 className="title" style={{ textAlign: 'center' }}>{t('input.title')}</h1>
        {/* ✦ E158-刀一（主公军令 2026-11-26）：原 subtitle 副标段（app.name「一见如故」）与大标题尾句重影 ⇒ 删除；
            说明与表单按原间距比例自然上移（subtitle 自身行高即让出的空间）。 */}
        <p className="desc" style={{ textAlign: 'center' }}>{t('input.subtitle')}</p>
      {/* ✦ E84（主公军令 2026-10-22）：双星分卡架构——两张深空曜石星卡（你 / TA），
              必填生日绝对置顶，选填时辰＋城市折叠收纳（.ks-fold 丝滑披露，默认收起）。
              首屏视觉清爽度 ↑60%；推翻 45-B5 的 6 黑框垂直堆叠（报销单形态）。 */}
      <div className="ks-starcard">
        <div className="ks-starcard-head">
          <IconStarYou />
          <span className="ks-starcard-title">{L_CARD1}</span>
        </div>
        {/* 🤝 E156：选填称呼（卡片顶部；默认「我」） */}
        <E156NameInput id="e156-name-a" lang={lang} value={name1} onChange={setName1} labelKey="name_you" phKey="nickname_self_placeholder" />
        {/* 必填置顶：出生年月日 */}
        <label className="date-label" htmlFor="d1">{t('input.yourBirthday')}</label>
        {e195Locked ? (
          // 🛡️ E195-A：已锚定本命星盘 ⇒ 本人生日只读轻锁（暗金描边；后端 403 NATAL_ANCHOR_MISMATCH 同源兜底）
          <div data-testid="e195-anchor-locked" aria-readonly="true" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px', width: '100%', boxSizing: 'border-box', padding: '10px 12px', font: 'inherit', fontSize: '15px', color: '#FAF4E4', background: 'rgba(13,13,26,.6)', border: '1px solid rgba(212,175,55,.6)', borderRadius: '10px', cursor: 'default', letterSpacing: '.5px' }}>
            <span>{d1}</span>
            <span aria-hidden="true" style={{ fontSize: '13px', opacity: .85 }}>🔒</span>
          </div>
        ) : (
          <DateInput value={d1} onChange={setD1} onLastFilled={jumpToD2} autoFocus containerRef={d1Ref} shake={shaking1} hasError={!!dateError && shaking1} />
        )}
        {e195Locked ? (
          <p data-testid="e195-anchor-hint" style={{ margin: '6px 0 0', fontSize: '12px', lineHeight: LHintLine, color: 'rgba(212,175,55,.92)', overflowWrap: 'anywhere' }}>{e195AnchorText('anchorLockedHint', lang)}</p>
        ) : null}
        {/* 渐进式丝滑折叠：选填时辰＋城市默认收起 */}
        <button type="button" className="ks-fold-trigger" onClick={() => setFold1(v => !v)} aria-expanded={fold1}>
          <span className="ks-fold-sign">{fold1 ? '−' : '＋'}</span>
          <span className="ks-fold-label">{L_FOLD}</span>
        </button>
        <div className="ks-fold" data-open={fold1 ? 'true' : 'false'} data-settled={fold1Settled ? 'true' : 'false'}>
          <div className="ks-fold-inner">
            {/* 🔴 E86-①（主公军令 2026-10-24）：出生城市上移置于出生时间之上——
                城市联想下拉（absolute+zIndex 1000）展开时只覆盖本卡时间框，
                不再跨卡遮挡 TA 的星盘卡与「测算缘分」主按钮（军令截图 1/2 病灶根治）。 */}
            <label className="ks-field-label">{L_CITY}</label>
            <CitySearchInput value={c1?.key || ''} tz={c1?.tz || 'Asia/Shanghai'} lat={c1?.lat || 31.23} lon={c1?.lon || 121.47} onSelect={setC1} lang={lang} />
            <label className="ks-field-label">{L_TIME}</label>
            <TimeInput value={t1} onChange={setT1} />
          </div>
        </div>
      </div>
      <div className="ks-starcard">
        <div className="ks-starcard-head">
          <IconMoonTA />
          <span className="ks-starcard-title">{L_CARD2}</span>
        </div>
        {/* 🤝 E156：选填称呼（卡片顶部；默认「TA」） */}
        <E156NameInput id="e156-name-b" lang={lang} value={name2} onChange={setName2} labelKey="name_ta" phKey="nickname_partner_placeholder" />
        <label className="date-label" htmlFor="d2">{t('input.theirBirthday')}</label>
        <DateInput value={d2} onChange={setD2} firstFieldRef={d2FirstRef} key={d2Key} containerRef={d2Ref} shake={shaking2} hasError={!!dateError && shaking2} />
        <button type="button" className="ks-fold-trigger" onClick={() => setFold2(v => !v)} aria-expanded={fold2}>
          <span className="ks-fold-sign">{fold2 ? '−' : '＋'}</span>
          <span className="ks-fold-label">{L_FOLD}</span>
        </button>
        <div className="ks-fold" data-open={fold2 ? 'true' : 'false'} data-settled={fold2Settled ? 'true' : 'false'}>
          <div className="ks-fold-inner">
            {/* 🔴 E86-①（主公军令 2026-10-24）：TA 卡同款对调——城市在上、时间在下（双卡对齐）。 */}
            <label className="ks-field-label">{L_CITY}</label>
            <CitySearchInput value={c2?.key || ''} tz={c2?.tz || 'Asia/Shanghai'} lat={c2?.lat || 31.23} lon={c2?.lon || 121.47} onSelect={setC2} lang={lang} />
            <label className="ks-field-label">{L_TIME}</label>
            <TimeInput value={t2} onChange={setT2} />
          </div>
        </div>
      </div>
      {/* 🤝 E156（主公军令 2026-11-25）：关系坐标三选一胶囊（TA 卡下方 · 主按钮上方；情爱默认）
          三场景长在现有黄金漏斗上——独立 /resonance 场景页与 /invite 中转页已退役。 */}
      <div style={{ marginTop: '14px', padding: '12px 12px 12px', borderRadius: '16px', border: '1px solid rgba(212,175,55,.3)', background: 'rgba(13,13,26,.45)', display: 'flex', flexDirection: 'column', gap: '8px', alignItems: 'center' }}>
        <span style={{ fontSize: '12px', letterSpacing: '.08em', color: '#F0D060', fontWeight: 600, overflowWrap: 'anywhere' }}>{L_PILL}</span>
        <E156ScenePills lang={lang} value={scene} onChange={setScene} testId="e156-pills-input" />
      </div>
      <div className="ks-dual-stack">
        {/* 🔮 财富同款金牌提示（复用六语文案键 wealthInput.birthTip；间距/内边距与财富框内一致） */}
        <div style={{ padding: '14px 16px', background: 'linear-gradient(135deg, rgba(212,175,55,0.18) 0%, rgba(212,175,55,0.10) 100%)', border: '1px solid rgba(212,175,55,0.4)', borderRadius: '12px', fontSize: '11px', color: '#F0D060', fontWeight: 400, lineHeight: 1.6, boxShadow: '0 2px 8px rgba(212,175,55,0.15)', textShadow: '0 1px 2px rgba(0,0,0,0.4)', textAlign: 'left' }}>
          <span style={{ marginRight: '6px' }}>🔮</span>{t('wealthInput.birthTip')}
        </div>
      </div>
      {/* 🆕 E151-刀三（军令 2026-11-24）：数据最小化信任护栏——隐私承诺小字＋一键清除（两击确认） */}
      <BirthPrivacyNote />
      {/* 🛡️ E197（主公军令 2026-12-30）：日期校验报错条——紧贴「解锁坐标」按钮正上方（六语复用 common.error* 键；anywhere 兼容泰/法/西/越长文案） */}
      {dateError && (
        <p className="ks-e197-date-error" role="alert" data-testid="e197-date-error" lang={lang} style={{ overflowWrap: 'anywhere' }}>{dateError}</p>
      )}
      {/* 🌌 45-B5：CTA 移出蓝框 · 框下方（对齐财富按钮规格；压平 .btn 自带 40px 下边距使条款紧贴） */}
      {/* 🤝 E156：单一主按钮，文案随胶囊切换（情爱＝测算缘分） */}
      <button className="btn btn-primary" data-testid="e156-cta" onClick={submit} style={{ marginTop: '16px', marginBottom: 0 }}>{ctaLabel}</button>
      {/* ⚖️ E157（主公军令 2026-11-26）：合规定位声明——主提交按钮正下方常驻（12px 浅香槟灰；绝不隐藏；泰语 1.55/anywhere） */}
      <p className="ks-compliance-note" data-testid="e157-disclaimer-input" lang={lang}>{resT(lang, 'compliance_disclaimer_short')}</p>
      {/* ⚖️ ✦ E158-刀一（主公军令 2026-11-26）：法律合规条款——写死的「点击“测算缘分”」随主按钮换词后前后打架
          ⇒ 改为刀八字典泛化句 consent_continue_note（六语单源），条款/隐私两枚链接按语种在句中原位切出；
          href 保留（中键/新标签直达独立路由页）＋ openLegal 原位弹窗拦截（E127 铁律）。 */}
      <p style={{ fontSize: '11px', color: '#FFFFFF', textAlign: 'center', marginTop: '12px', lineHeight: 1.5 }} data-testid="e158-consent-note">
        {(() => {
          const parts = splitConsentNote(lang);
          if (!parts) return resT(lang, 'consent_continue_note');
          const linkStyle = { color: '#FFFFFF', textDecoration: 'underline' } as React.CSSProperties;
          return (
            <>
              {parts[0]}<a href="/terms-of-service" style={linkStyle} onClick={openLegal('terms')}>{parts[1]}</a>
              {parts[2]}<a href="/privacy-policy" style={linkStyle} onClick={openLegal('privacy')}>{parts[3]}</a>
              {parts[4]}
            </>
          );
        })()}
      </p>
        {/* ⚖️ E127：法律条款原位弹窗（z-150 毛玻璃＋暗金边框；关闭后表单数据 100% 留存）。
            href 保留——中键/新标签直达独立路由页（/privacy-policy fixed 全屏渲染）。 */}
        {legalModal && <LegalTermsModal type={legalModal} lang={lang} onClose={() => setLegalModal(null)} />}
        {/* 🛡️ E197：iOS Safari 悬浮工具栏安全区留白（占位件；内容层内距字面量按 E167/E172 审计零改动） */}
        <div className="ks-e197-safe-bottom" aria-hidden="true" />
      </div>
    </div>
  );
}

/* ── Loading Page ── */
function LoadingPage() {
  const { t } = useTranslation();
  // 🌌 E172.2（主公军令 2026-12-23）：解码加载过渡页 —— 登记保持氛围背景（与输入页同一实例，零闪黑）；
  // 🌌 E172.5：解除视口门控，移动端同样登记并挂前景 / 作用域类（全端同实例）。
  useAmbientActivation(true);
  return (
    <div className="page loading-page ks-ambient-scope ks-foreground">
      <div className="spinner" />
      <p className="loading-text">{t('result.loading')}</p>
    </div>
  );
}

/* ── Score Ring ── */
function ScoreRing({ score }: { score: number }) {
  const R = 52, C = 2 * Math.PI * R;
  const offset = C - (score / 100) * C;
  return (
    // ✦ E84（主公军令 2026-10-22）：双星共振环——青绿体检表环退役，
    //    星轨流光渐变（香槟金 #F5D08A → 星云玫瑰紫 #C084FC）＋双环嵌套（外曜石槽＋内流光）。
    <div className="score-ring">
      <svg viewBox="0 0 120 120">
        <defs>
          <linearGradient id="ks-ring-orbit" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#F5D08A" />
            <stop offset="52%" stopColor="#E9C7F2" />
            <stop offset="100%" stopColor="#C084FC" />
          </linearGradient>
        </defs>
        <circle cx="60" cy="60" r={R} fill="none" stroke="rgba(255,255,255,0.07)" strokeWidth="10" />
        <circle cx="60" cy="60" r={R} fill="none" stroke="url(#ks-ring-orbit)" strokeWidth="10"
          strokeLinecap="round" strokeDasharray={C} strokeDashoffset={offset}
          transform="rotate(-90 60 60)" style={{ transition: 'stroke-dashoffset 1.5s cubic-bezier(.4,0,.2,1)', filter: 'drop-shadow(0 0 6px rgba(245,208,138,0.55))' }} />
      </svg>
      {/* ✦ E84：分数改 HTML 覆盖层（color 驱动）——SVG <text> 的 fill 不入 computed color，
          美学探针（WCAG 口径）读 color 会拿 body 继承 #222 判假阳；HTML div 天然同口径。 */}
      <div className="score-ring-num">{score}</div>
    </div>
  );
}

/* ── Dimension Bar ── */
const DIM_LABELS: Record<string, string[]> = {
  zh: ['爱情', '沟通', '默契', '稳定'],
  en: ['Love', 'Communication', 'Chemistry', 'Stability'],
  es: ['Amor', 'Comunicación', 'Química', 'Estabilidad'],
  fr: ['Amour', 'Communication', 'Chimie', 'Stabilité'],
  th: ['ความรัก', 'ความเข้าใจกัน', 'เคมี', 'รากฐานความรัก'],
  vi: ['Tình yêu', 'Thấu hiểu', 'Sức hút', 'Nền tảng'],
};
const DIM_KEYS = ['love', 'communication', 'chemistry', 'stability'] as const;

function DimensionBars({ dims, lang, scene }: { dims: CompatibilityResult['dimensions']; lang: 'zh' | 'en' | 'es' | 'fr' | 'th' | 'vi'; scene?: string }) {
  // 🤝 E156：四维标签随关系坐标场景切换（情爱＝既有 DIM_LABELS 逐字不变；商道/挚友＝字典 dim_<scene>）
  const e156Scene = normalizeCardScene(scene);
  const e156SceneLabels = e156Scene === 'romance' ? null : (resT(lang, `dim_${e156Scene}`) as unknown as string[] | undefined);
  const labels = (e156SceneLabels && e156SceneLabels.length === 4) ? e156SceneLabels : (DIM_LABELS[lang] || DIM_LABELS.en);
  return (
    <div className="dim-section">
      <h4 className="section-title">{TXT.sectionTitle?.[lang] || TXT.sectionTitle?.en || 'Four-Dimension Breakdown'}</h4>
      {DIM_KEYS.map((key, i) => {
        const val = dims[key];
        return (
          <div className="dim-row" key={key}>
            <span className="dim-label">{labels[i]}</span>
            <div className="dim-bar-bg">
              <div className="dim-bar-fill" style={{ width: `${val}%` }} />
            </div>
            <span className="dim-val">{val}</span>
          </div>
        );
      })}
    </div>
  );
}

/* ── Engine Detail Expander ── */
const ENGINE_ICONS: Record<string, string> = {
  bazi: '☯',
  zodiac: '✦',
  iching: '☰',
};

function EngineCard({ item }: { item: { key: string; label: string; e: CompatibilityResult['engines']['bazi'] } }) {
  const [open, setOpen] = useState(false);

  return (
    <div className="engine-card">
      <div className="engine-card-header" onClick={() => setOpen(o => !o)}>
        <div className="engine-left">
          <span className="engine-icon">{ENGINE_ICONS[item.key]}</span>
          <div className="engine-info">
            <span className="engine-name">{item.label}</span>
            <span className="engine-summary">{item.e.summary}</span>
          </div>
        </div>
        <div className="engine-right">
          <span className="engine-score">{item.e.score}</span>
          <span className={`chevron ${open ? 'open' : ''}`}>›</span>
        </div>
      </div>
      {open && (
        <div className="engine-detail">
          {item.e.detail.split('\n').map((line, i) => {
            if (!line.trim()) return null;
            if (/^【/.test(line)) {
              return <p key={i} className="detail-heading">{line}</p>;
            }
            return <p key={i} className="detail-line">{line}</p>;
          })}
        </div>
      )}
    </div>
  );
}

/* ── AI Insight (button-triggered + Auth + Stripe Paywall) ── */
/* ✦ E85-②（主公军令 2026-10-24）：宇宙生日年鉴双按钮六语统一词条——永久带金额呈现；
   ✦ E158-刀五（主公军令 2026-11-26）：「姻缘月报/年报」退役 ⇒ 情爱档改「解锁情爱月报 / 解锁情爱年报」
   （与字典 btn_monthly_romance / btn_annual_romance 同文，E158 闸门逐语对账）；商道/挚友走 resAlmanacBtn；
   取消「(已解锁)」覆盖态与「生成情感月报/年报」免费文案态（军令原文给定，
   行为按权益分流：已购/VIP 点击＝生成，未购点击＝购买）。 */

/* 🐾 E133-ROMANCE-PAYWALL-PARITY 刀一（主公军令 2026-11-10）：姻缘付费墙灵宠孵化前置
 *    拦截 Toast 六语自容字典（E121+ 零新 i18n 键先例——familiar.needUnlock 为财富线
 *    专文案「先天财富深度报告」，姻缘场景复用会误导，故本模块自持六语对齐副本；
 *    金额口径与 PaywallCard 主档一致：fr/es 欧洲逗号形态）。 */
const L_FAMILIAR_LOCK_TOAST: Record<string, string> = {
  zh: '✨ 请先解锁 $4.99 灵魂密码深度报告，即可为你正式孵化契约专属灵宠',
  en: '✨ Unlock the $4.99 Soul Code deep report first — then hatch & contract your exclusive familiar',
  es: '✨ Desbloquea primero el informe profundo del Código Alma ($4,99) para incubar tu familiar exclusivo',
  fr: '✨ Débloquez d\'abord le rapport profond du Code Âme (4,99 $) pour incuber votre familier exclusif',
  th: '✨ ปลดล็อกรายงานรหัสวิญญาณเชิงลึก $4.99 ก่อน จึงจะฟักไข่และทำสัญญากับสัตว์วิญญาณประจำตัวของคุณได้',
  vi: '✨ Hãy mở khóa báo cáo Mật mã Linh hồn chuyên sâu $4.99 trước, rồi bạn mới có thể ấp và ký kết linh thú độc quyền của mình',
};

function AIInsightBlock({ d1, d2, t1, c1, t2, c2, overall, dims, bazi, zodiac, iching, baziMeta, zodiacMeta, ichingMeta, luckyAspects, challengingAspects, lang, onTriggerInsight, pendingInsightTrigger, pendingReportTrigger, onReportConsumed, onLogout, scene, nameA, nameB, onSceneChange }: {
  d1: string; d2: string; overall: number;
  // 🌌 E40+：双人时空真值（可选；缺省 ⇒ 服务端如实降级，不伪造）
  t1?: string; c1?: { key: string; tz: string; lat: number; lon: number } | null;
  t2?: string; c2?: { key: string; tz: string; lat: number; lon: number } | null;
  dims: CompatibilityResult['dimensions'];
  bazi: string; zodiac: string; iching: string;
  baziMeta?: string[]; zodiacMeta?: string[]; ichingMeta?: string[];
  luckyAspects?: string[]; challengingAspects?: string[];
  lang: 'zh' | 'en' | 'es' | 'fr' | 'th' | 'vi';
  onTriggerInsight?: () => void;
  pendingInsightTrigger?: boolean;
  // ✦ E87-③：月报/年报付讫回场的报告自动生成信号（消费即清防重触）
  pendingReportTrigger?: 'monthly' | 'yearly' | null;
  onReportConsumed?: () => void;
  onLogout?: () => void;
  // 🤝 E156：关系坐标场景＋双方称呼＋解锁后切换回调（romance＝既有链逐字不变）
  scene?: string; nameA?: string; nameB?: string; onSceneChange?: (s: string) => void;
}) {
  const [insight, setInsight] = useState<string | null>(null);
  // 🤝 E160-刀二（真页 D 段血训）：铸签镜像随结果页双盘真值同步 —— 刷新/付讫回场后输入页 submit 不再触发
  //    ⇒ 模块级镜像为空 ⇒ 购买请求缺 combo_sig/chart_sig ⇒ 名单不落盘 ⇒ 严格匹配（pairFingerprint＋scene）失败
  //    （塔罗付讫即 NO_ENTITLEMENT）。镜像＝props 真源（与 TarotDailyCard 查看请求同源同签）；d1 缺 ⇒ 不写。
  useEffect(() => {
    if (!d1) return;
    _e148LastForm.d1 = d1; _e148LastForm.d2 = d2 || '';
    _e148LastForm.t1 = t1 || ''; _e148LastForm.t2 = t2 || '';
    _e148LastForm.c1 = c1 || null; _e148LastForm.c2 = c2 || null;
  }, [d1, d2, t1, t2, c1, c2]);
  // 🤝 E156：场景/称呼派生量（称呼白名单清洗；四维标签六语随场景）
  const e156Scene = normalizeCardScene(scene);
  const e156IsScene = e156Scene !== 'romance';
  const e156NameA = sanitizeCardName(nameA);
  const e156NameB = sanitizeCardName(nameB);
  const e156DimRow = e156IsScene ? (resT(lang, `dim_${e156Scene}`) as unknown as string[] | undefined) : undefined;
  const e156DimLabels = (Array.isArray(e156DimRow) ? e156DimRow : []).slice(0, 4);
  const e156CardPayload = React.useMemo(() => buildSceneCardPayload({
    lang, scene: e156Scene, nameA: e156NameA, nameB: e156NameB, birthA: d1, birthB: d2, dims, overall,
    origin: typeof window !== 'undefined' ? window.location.origin : '',
  }), [lang, e156Scene, e156NameA, e156NameB, d1, d2, overall, dims]);
  // 🤝 E156：解锁后原地切换场景 ⇒ 清旧报告并按新场景重生（同一权益位，不二次收费）
  const e156SceneRef = React.useRef(e156Scene);
  // 🤝 E161-刀一：场景版本号（单调递增）——异步恢复链（checkPaidStatus 等）回包落定前核对，版本不符即丢弃
  const e161SceneVerRef = React.useRef(0);
  // 🤝 E159-刀一：场景切换轮归档让位标志（见下方 E158 归档 effect）
  const e159SwitchGuardRef = React.useRef(false);
  // 🤝 E161-刀三（主公军令 2026-12-02）：已付费定稿深报本地归档回填（零请求秒开）——
  //   塔罗牌面确定性重算（与 triggerInsight 同源同牌）；「最近解锁报告」凭证同步（E112 对话舱首语链不丢）。
  const e161RestoreOnce = (): boolean => {
    const a = e161ReadOnce(e161OnceKey(d1, d2, t1, t2, lang, e156Scene));
    if (!a || !a.t) return false;
    const tarot = getTarot(d1, d2, lang, 'insight', e156Scene);
    const isReversed = ['Ngược','Reversed','กลับด้าน','Inversé','Inversée','Invertido','Invertida'].some(s => tarot.orientation.includes(s));
    setInsight(a.t);
    setTarotLine(a.l || tarot.meaning);
    setTarotCard({ id: tarot.id, name: tarot.name, emoji: tarot.emoji, isReversed, orientation: tarot.orientation });
    try {
      markRecentReport(window.localStorage, {
        category: 'love', tier: 'core',
        title: lang === 'zh' ? '姻缘核心合盘报告' : 'Compatibility Core Report',
        keyAspects: { tarotId: tarot.id, tarotReversed: isReversed, overall },
        unlockedAt: Date.now(),
      });
    } catch { /* 无痕模式静默降级 */ }
    return true;
  };
  React.useEffect(() => {
    if (e156SceneRef.current === e156Scene) return;
    e156SceneRef.current = e156Scene;
    setInsight(null); setTarotLine(null); setTarotCard(null); setError(null);
    // 🤝 E159-刀一（主公军令 2026-11-27）：切换场景 ⇒ 报告归档按场景槽位换装（绝不串用其他场景报告）；
    //   未解锁 ⇒ 落该场景专属付费墙（今日塔罗随墙锁定）；已解锁 ⇒ 只还原该场景自己的报告与折叠态并重生洞察。
    //   当前场景随 ks_result 持久化（刷新/回场落回同一场景）。
    e159PersistScene(e156Scene);
    // 🤝 E161-刀一（主公军令 2026-12-02）：场景切换原子化——同步刷 URL ?scene=（回跳/刷新第一真理）
    //   并递增场景版本号 ⇒ 早于本次点击的在途权益/恢复回包一律作废（慢网下重置后抢点不再被旧回包覆盖）。
    e161SyncSceneUrl(e156Scene);
    e161SceneVerRef.current += 1;
    e159SwitchGuardRef.current = true; // 归档 effect 本轮让位：绝不把旧场景长卷写进新场景槽位
    const _slot = readSceneArchive(sessionStorage, e156Scene) as { monthly?: string; yearly?: string; last?: string } | null;
    const _kind: 'monthly' | 'yearly' = _slot && _slot.last === 'yearly' ? 'yearly' : 'monthly';
    const _text = _slot && typeof _slot[_kind] === 'string' ? _slot[_kind] : '';
    e158ArchiveRef.current = { scene: e156Scene, monthly: _slot?.monthly, yearly: _slot?.yearly, last: _kind };
    setE158Archived({ monthly: !!(_slot && _slot.monthly), yearly: !!(_slot && _slot.yearly) });
    if (_text) { setE158ReportKind(_kind); setReportText(_text); setRevealedParas(Number.POSITIVE_INFINITY); }
    else setReportText(null);
    setE161ReportFailed(null);
    setE158Active('none'); // ✦ E162-刀二：切坐标 ⇒ 一律折叠
    if (sessionUnlocked) { setShowPaywall(false); if (!e161RestoreOnce()) triggerInsight(); } // 🤝 E161-刀三：已解锁场景优先本地归档回填（零请求）；✦ E163-刀五①：会话级｜账号级 once｜会员三源合一
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [e156Scene]);
  const [tarotLine, setTarotLine] = useState<string | null>(null);
  const [tarotCard, setTarotCard] = useState<{id:number,name:string,emoji:string,isReversed:boolean,orientation:string} | null>(null);
  const [error, setError] = useState<string | null>(null);
  // ✦ E180：仅 5xx / 超时 / 网络波动等可重试瞬时故障才显示「已确认付费权益有效」＋重试键；403/400 权限配额拒绝直接展示后端可读提示
  const [e180Transient, setE180Transient] = useState(true);
  const [loading, setLoading] = useState(false);
  const [showAuthWall, setShowAuthWall] = useState(false);
  const [showPaywall, setShowPaywall] = useState(false);
  const [isAuthParsing, setIsAuthParsing] = useState(false);
  const [sessionChecked, setSessionChecked] = useState(false);
  const [paidStatus, setPaidStatus] = useState<boolean | null>(null);
  // 🔑 状态驱动：全局持有受信任的 access token
  const [currentAccessToken, setCurrentAccessToken] = useState<string | null>(null);
  const [paidPlansLocal, setPaidPlansLocal] = useState<any>(null);
  // 🔴 E85-①（主公军令 2026-10-24）：$4.99 按次消费品——per-session 解锁状态。
  //    每次新测算（handleCalculate/重新测算）重置为 unpaid；账号级旧权益（测试残留 paid 标记）
  //    不得跨次白送。当次支付返回（pendingInsightTrigger）才置 unlocked ⇒ 付费墙 100% 必现。
  const [sessionUnlockedTick, setSessionUnlocked] = useState<boolean>(() => {
    try { return sessionStorage.getItem('ks_compat_session_unlocked') === '1'; } catch { return false; }
  });
  // 🤝 E159-刀一（主公军令 2026-11-27）：解锁态按「当前场景」判定——一次付费只解锁当时购买的那个场景；
  //   情爱沿用 E85-① 键（存量契约逐字节兼容），商道/挚友走场景数组键（compatSceneEntitlement.mjs）。
  // 🤝 E161-刀一（主公实测 P0 根因，2026-12-02）：解锁态改为「每轮渲染直读存储」。
  //   E159 旧写法 useMemo 依赖 [sessionUnlockedTick, e156Scene]：情爱已解锁 ⇒ 旧键 '1' ⇒ tick 初值恒 true；
  //   切商道付讫回场首帧算出 false（商道尚未入名单），付讫效应写名单后 setSessionUnlocked(true) 值不变
  //   ⇒ memo 永不重算 ⇒ 付费墙常驻（「付两次才解锁」）。直读零 memo ⇒ 名单一写即生效。
  void sessionUnlockedTick;
  // ✦ E163-刀五①（主公军令 2026-12-04）：非会员 single_report $4.99 / 三场景包 $9.99 按盘持久化桥——
  //   账号级权益（服务端 user_id+pairFingerprint+scene 落库：compatibility_once_charts / resonance_bundle_pairs）
  //   命中「当前双人坐标＋当前场景」⇒ 新浏览器/新会话/重登一律免墙，直击 E160 永久缓存；
  //   E162 默认折叠「展开重温」零变（冷启动 e158Active='none'，自动出稿不改折叠态）。
  const e163AccountOnceOwned = (() => {
    try {
      if (!paidPlansLocal) return false;
      return accountSceneEntitled(paidPlansLocal, 'once', e156Scene, { comboSig: compatComboSigOf(d1, d2, t1, t2, c1, c2) || undefined });
    } catch { return false; }
  })();
  const sessionUnlocked = (() => { void sessionUnlockedTick; try { return sessionSceneUnlocked(sessionStorage, e156Scene); } catch { return false; } })()
    || e163AccountOnceOwned // ✦ E163-刀五①：账号级 once 按盘持久化桥
    // ✦ E162.5（主公军令 2026-12-03 · 真页 Y 段实锤）：会员档（VIP 年卡 / 全站月卡）⇒ 当次会话视作已解锁——
    //   付费墙明牌「任意双人 × 三场景单次深报」＋服务端 e162ReportAccess 会员分支早已放行；旧写法只认会话存储
    //   ⇒ 会员新会话恒见 $4.99 墙，点击「解锁」更会在 live 下真实下单（create-checkout 旧 planHasAccess 不识新 SKU）。
    //   非会员 once / 三场景包仍沿 E85-① 当次会话契约（零变）。
    || (e162TierOf(paidPlansLocal || {}) !== 'free');
  // 🧪 E138（主公军令 2026-11-13）：测试总监态（服务端 tester-status 真值；普通用户恒 false
  //    ⇒ 重置微控件零渲染零泄漏）。
  const [testerMode, setTesterMode] = useState(false);
  const [reportLoading, setReportLoading] = useState<string | false>(false);
  const [reportText, setReportText] = useState<string | null>(null);
  // 🤝 E161-刀五（主公军令 2026-12-02）：月报/年报 failed 态（仅接口非 2xx / 断网 / 超时落定）⇒ 温和提示＋重试键；成功/新开跑/切场景即清
  const [e161ReportFailed, setE161ReportFailed] = useState<'monthly' | 'yearly' | null>(null);
  // 🔴 E90-①（主公军令 2026-10-25）：付费墙按钮加载态隔离——被点击的档位 plan
  //    （'compatibility_once' | 'compatibility_monthly_report' | 'compatibility_yearly_report'）；
  //    false ⇒ 无任何档位处于唤起中（PaywallCard 三按钮零连带加载态）。
  const [activePurchasePlan, setActivePurchasePlan] = useState<string | false>(false);
  // 🤝 E161.5-刀一（主公军令 2026-12-02）：沙盒取消/关闭付费 ⇒ 支付锁立即复位（根治按钮卡死在 ⏳ ... 与全页冻结）。
  //   旧链：handlePurchase 置 loading=true＋档位锁 ⇒ 收银台「关闭」只卸载弹窗、锁态永不清零。
  //   修法：订阅收银台开合总线——任意关闭路径（关闭键 / Esc / 遮罩点击）⇒ loading 与档位锁同步清零；
  //   外部支付页按浏览器返回（pageshow 且 bfcache 恢复）同样复位。
  const e1615ResetPurchaseLock = () => { setLoading(false); setActivePurchasePlan(false); };
  React.useEffect(() => {
    const unsub = subscribeSandboxCashier((v: unknown) => { if (v === null) e1615ResetPurchaseLock(); });
    const onShow = (e: PageTransitionEvent) => { if (e.persisted) e1615ResetPurchaseLock(); };
    window.addEventListener('pageshow', onShow);
    return () => { unsub(); window.removeEventListener('pageshow', onShow); };
  }, []);
  // 🔴 E88-②（主公军令 2026-10-26）：报告长卷「打字机」渐进渲染——
  //    SSE 协议不动（阶段帧+终帧整文契约封仓），前端以段落为粒度逐段揭示，
  //    观感＝流式打字机长卷展开。Infinity ⇒ 全量直显（失败文案/冷启动旧文）。
  const [revealedParas, setRevealedParas] = useState<number>(Number.POSITIVE_INFINITY);
  // 🛡️ E96-②（主公军令 2026-10-26）：真流式增量帧曾到达标记——终帧收口时区分
  //    「已逐字流式呈现 ⇒ 直显收口」与「零增量帧降级 ⇒ E88-② 打字机渐进」两路径。
  const e96StreamedRef = useRef(false);
  // 🛡️ E97-②（主公军令 2026-10-28）：流式伴读视口自动贴底——真流式增量帧逐段增长
  //    （及 E88 打字机降级逐段揭示）时，用户未上拖（autoFollow）⇒ 长卷容器恒贴底；
  //    用户上拖离开底部 ⇒ 暂停贴底（自由回读）；拖回底部 40px 内 ⇒ 自动恢复伴读；
  //    新报告起点（reportText 归 null）自动复位伴读。财富线 SacredYearlyReportBox
  //    「完成后回顶部」封仓设计零触碰（射程纪律）。
  const compatScrollRef = useRef<HTMLDivElement | null>(null);
  const compatAutoFollowRef = useRef(true);
  // 🐾 E133-ROMANCE-PAYWALL-PARITY（主公军令 2026-11-10）：付费墙灵宠孵化前置 ——
  //    未付费态 FamiliarPicker 全卡上锁（locked ⇒ Toast 引导 + 平滑滚动至 $4.99 主按钮），
  //    与财富模块 WealthReportPage.handleFamiliarLockedTap 同源同款（E48 门禁纪律零变）；
  //    Toast 文案走本模块六语自容字典 L_FAMILIAR_LOCK_TOAST（财富线 needUnlock 不跨线复用）。
  const [familiarToast, setFamiliarToast] = useState<string | null>(null);
  const familiarToastTimerRef = useRef<number | null>(null);
  const compatPaywallRef = useRef<HTMLDivElement | null>(null);
  const handleFamiliarLockedTap = React.useCallback(() => {
    setFamiliarToast(L_FAMILIAR_LOCK_TOAST[lang] || L_FAMILIAR_LOCK_TOAST.en);
    if (familiarToastTimerRef.current) clearTimeout(familiarToastTimerRef.current);
    familiarToastTimerRef.current = setTimeout(() => setFamiliarToast(null), 5000);
    // 视线平滑滚动至付费墙（下一帧执行，确保 Toast 已挂载）
    requestAnimationFrame(() => {
      try { compatPaywallRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' }); } catch (_) {}
    });
  }, [lang]);
  // 监听器随容器存在性挂载（容器只在 reportText 非空时渲染 ⇒ 依赖其空/非空翻转）
  React.useEffect(() => {
    const el = compatScrollRef.current;
    if (!el) return;
    const onScroll = () => {
      compatAutoFollowRef.current = el.scrollHeight - el.scrollTop - el.clientHeight < 40;
    };
    el.addEventListener('scroll', onScroll, { passive: true });
    return () => el.removeEventListener('scroll', onScroll);
  }, [reportText === null]);
  React.useEffect(() => {
    if (reportText === null) compatAutoFollowRef.current = true;
  }, [reportText]);
  React.useEffect(() => {
    const el = compatScrollRef.current;
    if (!el || !compatAutoFollowRef.current) return;
    el.scrollTop = el.scrollHeight;
  }, [reportText, revealedParas]);
  const reportParas = React.useMemo(
    () => (reportText ? reportText.split('\n\n').map((p) => p.trim()).filter((p) => p !== '') : []),
    [reportText],
  );
  const reportTyping = revealedParas !== Number.POSITIVE_INFINITY && revealedParas < reportParas.length;
  // 🛡️ E98-①（主公军令 2026-10-29）：流式终章平滑回顶——流式 done（loading 收口＋全文
  //    揭示完毕）或打字机揭示完毕后，延迟 300ms 平滑回卷长卷顶部，一次性触发（ref 防重；
  //    新报告起点 reportText 归 null 自动复位）。与 E97-② 贴底伴读不冲突：终章完成前
  //    贴底伴读，完成后回顶；失败/网络错误短文案同样回顶（顶部即全文，无割裂观感）。
  const compatReturnTopRef = useRef(false);
  React.useEffect(() => {
    if (reportText === null) { compatReturnTopRef.current = false; return; }
    const done = !reportTyping && !reportLoading;
    if (!done || compatReturnTopRef.current) return;
    compatReturnTopRef.current = true;
    const id = setTimeout(() => {
      compatScrollRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
    }, 300);
    return () => clearTimeout(id);
  }, [reportText === null, reportTyping, reportLoading]);
  React.useEffect(() => {
    if (!reportText || reportParas.length === 0) return;
    // 🔴 E90-②（主公军令 2026-10-25）：打字机卡死在第一章标题的真凶根治。
    //    旧病灶：依赖数组含 `revealedParas === 0` ⇒ 130ms 后 0→1 触发依赖变更 →
    //    React 跑 cleanup（clearInterval）→ 新 effect 直接 return 不再启动 → 揭示
    //    **永远停在第一段**（＝主公只看到第一章标题＋孤零零光标）。
    //    治法：依赖只挂 [reportText, reportParas.length]（打字中途不变 ⇒ interval 存活），
    //    起点 0 由当次渲染闭包判定；终点 Infinity 时 interval 自清（不空转）。
    if (revealedParas !== 0) return;
    const id = setInterval(() => {
      setRevealedParas((p) => {
        const next = p + 1 >= reportParas.length ? Number.POSITIVE_INFINITY : p + 1;
        if (next === Number.POSITIVE_INFINITY) clearInterval(id);
        return next;
      });
    }, 130);
    return () => clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reportText, reportParas.length]);
  // ✦ E158-刀七（主公军令 2026-11-26）：单活手风琴——四付费报告区互斥展开；收起＝黑金折叠条（DOM 常驻、
  //    零重复计费/零重复请求、绝不重新上锁）。reportText 管线原样保留（E90/E96/E97/E98 状态机不动），仅叠加
  //    e158ReportKind（当前长卷档位）＋归档（按场景存月/年报全文；刷新/付讫回场原样回填）＋ e158Active。
  const [e158ReportKind, setE158ReportKind] = useState<'monthly' | 'yearly'>('monthly');
  const [e158Active, setE158Active] = useState<'none' | 'once' | 'tarot' | 'monthly' | 'yearly'>(() => {
    // 今日塔罗付讫回场 ⇒ 焦点落塔罗（一次性信号，读后即焚）
    try { const v = sessionStorage.getItem('ks_e158_focus_panel'); sessionStorage.removeItem('ks_e158_focus_panel'); if (v === 'tarot') return 'tarot'; } catch { /* 无痕模式 */ }
    // ✦ E162-刀二（主公军令 2026-12-03）：已付费报告仅在「当次新支付回跳自动出稿」瞬间默认展开——
    //   冷启动无付讫信号 ⇒ 'none'（全部折叠为「已解锁 · 展开重温」条，点击展开零重调 AI）
    try { if (sessionStorage.getItem('ks_payment_success') === '1' || sessionStorage.getItem('ks_paid_report_type')) return 'once'; } catch { /* 无痕模式 */ }
    return 'none';
  });
  const [e158TarotDone, setE158TarotDone] = useState(false);
  // ✦ E162-刀五：缘分年报 12 个月封卷元数据（服务端 annualSealed：{ period_start, period_end, renewEligible, sealed }）
  const [e162Seal, setE162Seal] = useState<{ period_start?: string; period_end?: string; renewEligible?: boolean; sealed?: boolean } | null>(null);
  // 已归档档位（渲染用；月/年报各自独立折叠条——四付费报告区恒可逐一重温）
  const [e158Archived, setE158Archived] = useState<{ monthly: boolean; yearly: boolean }>({ monthly: false, yearly: false });
  const e158ArchiveRef = useRef<{ scene: string; monthly?: string; yearly?: string; last: 'monthly' | 'yearly' }>({ scene: e156Scene, last: 'monthly' });
  const e158ReopenParts = React.useMemo(() => splitReopenLabel(lang), [lang]);
  // ✦ E189（主公军令 2026-12-28）：单次深报折叠条左侧按场景区分「情爱洞察 · 已解锁 / 商道洞察 · 已解锁 / 挚友洞察 · 已解锁」（外层板块标题「AI 深度洞察」不动）
  const e189OnceParts = React.useMemo(() => splitInsightUnlocked(lang, e156Scene), [lang, e156Scene]);
  // 今日塔罗未呈牌（未购/探测中）⇒ 焦点回落单次深度报告（塔罗保持购买引导态，不进折叠）
  const e158Panel: 'none' | 'once' | 'tarot' | 'monthly' | 'yearly' = (e158Active === 'tarot' && !e158TarotDone) ? 'once' : e158Active; // ✦ E162-刀二：'none' ⇒ 四区全折叠
  React.useEffect(() => {
    // 刷新/付讫回场：本场景已生成的月/年报原样回填（零请求）
    try {
      const raw = sessionStorage.getItem('ks_e158_report_archive');
      if (!raw) return;
      const a = JSON.parse(raw);
      if (!a || a.scene !== e156Scene) return;
      const kind: 'monthly' | 'yearly' = a.last === 'yearly' ? 'yearly' : 'monthly';
      const text = typeof a[kind] === 'string' ? a[kind] : '';
      if (!text) return;
      e158ArchiveRef.current = { scene: e156Scene, monthly: a.monthly, yearly: a.yearly, last: kind };
      setE158Archived({ monthly: !!a.monthly, yearly: !!a.yearly });
      setE158ReportKind(kind);
      setReportText(text);
      setRevealedParas(Number.POSITIVE_INFINITY);
    } catch { /* 无痕/配额 ⇒ 静默降级 */ }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  React.useEffect(() => {
    // 长卷落定（非加载、非打字中）⇒ 归档（内存＋sessionStorage；配额溢出 ⇒ 仅内存）
    if (e159SwitchGuardRef.current) { e159SwitchGuardRef.current = false; return; } // 🤝 E159-刀一: 场景切换轮让位，旧场景长卷绝不写入新场景槽位
    if (!reportText || reportLoading || reportTyping) return;
    const a = e158ArchiveRef.current;
    if (a.scene !== e156Scene) { a.scene = e156Scene; a.monthly = undefined; a.yearly = undefined; setE158Archived({ monthly: false, yearly: false }); }
    a[e158ReportKind] = reportText;
    a.last = e158ReportKind;
    if (!e158Archived[e158ReportKind]) setE158Archived((p) => ({ ...p, [e158ReportKind]: true }));
    try { sessionStorage.setItem('ks_e158_report_archive', JSON.stringify(a)); } catch { /* 配额 ⇒ 内存归档兜底 */ }
    try { writeSceneArchive(sessionStorage, a); } catch { /* 配额 ⇒ 内存归档兜底 */ } // 🤝 E159-刀一: 每场景一槽（切换场景只还原本场景报告）
  }, [reportText, reportLoading, reportTyping, e158ReportKind, e158Archived]);
  const e158HasArchive = (kind: 'monthly' | 'yearly') => {
    const a = e158ArchiveRef.current;
    return e158Archived[kind] && a.scene === e156Scene && typeof a[kind] === 'string' && !!a[kind];
  };
  const e158Reopen = (panel: 'once' | 'tarot' | 'monthly' | 'yearly') => {
    if ((panel === 'monthly' || panel === 'yearly') && panel !== e158ReportKind) {
      if (reportLoading) return; // 生成中不切档（流式管线不被打断）
      const a = e158ArchiveRef.current;
      const text = a.scene === e156Scene ? a[panel] : undefined;
      if (typeof text !== 'string' || !text) return;
      setE158ReportKind(panel);
      setReportText(text);
      setRevealedParas(Number.POSITIVE_INFINITY);
    }
    setE158Active(panel);
  };
  /** 年鉴按钮：本页已生成的同档报告 ⇒ 原地重开（true）；否则走购买链（false） */
  const e158AlmanacClick = (kind: 'monthly' | 'yearly') => {
    // ✦ E159-刀五：账号级该场景该档已解锁而本页无归档 ⇒ 缓存复读生成（绝不二次收费入口）
    if (!reportLoading && e159KindUnlocked(kind)) { generateReport(kind); return true; }
    if (!reportLoading && e158HasArchive(kind)) { e158Reopen(kind); return true; }
    return false;
  };
  // const [showPricePreview, setShowPricePreview] = useState(false);
  // ✦ E159-刀五（主公军令 2026-11-27）：年鉴区已解锁档位 ⇒ 「✓ <场景报告名> · 已解锁 · 点击查看」直达态（撤价签）
  //    判定＝本页已归档 或 账号级该场景该档权益（paid_plans 镜像，与服务端场景名单同口径）。
  const e159KindUnlocked = (kind: 'monthly' | 'yearly'): boolean => {
    if (e158HasArchive(kind)) return true;
    try {
      return accountSceneEntitled(paidPlansLocal, kind, e156Scene, { comboSig: compatComboSigOf(d1, d2, t1, t2, c1, c2) || undefined });
    } catch { return false; }
  };
  // ✦ E162-刀一：会员档探针（paid_plans 镜像；旧会员位不再视为会员）
  const e162Tier = e162TierOf(paidPlansLocal || {});
  const e162Member = e162Tier === 'pass_monthly' || e162Tier === 'vip_annual';
  const e162Pass = e162Tier === 'pass_monthly';
  const e162Vip = e162Tier === 'vip_annual';
  // 🛠️ E171.3（主公军令 2026-12-19）：「管理订阅」入口显隐总闸 —— 已登录 ∧ 有效周期性订阅（现役月通/VIP ＋ 在期历史包月包年）∧ 不在付费墙态；
  //   未登录 / 免费档 / 仅一次性商品（$4.99、$9.99）一律不渲染（纯核 e1713ManageSubscription.mjs 与 /wealth/report 共用）。
  const e1713ShowManage = e1713CanManageSubscription({ loggedIn: !!currentAccessToken, paywallVisible: showPaywall, plans: paidPlansLocal });
  const e159OwnedLabel = (kind: 'monthly' | 'yearly'): string | null => {
    if (!e159KindUnlocked(kind)) return null;
    return '✓ ' + resReportTitle(lang, e156Scene, kind) + ' · ' + resT(lang, 'btn_unlocked_view');
  };
  // 🎯 军师方案：防止重复触发 checkout 的 ref
  const hasTriggeredCheckout = useRef(false);
  const insightLockRef = useRef(false);
  // 🤝 E161-刀三：单飞锁复合键（在途报告身份）＋同键重复触发计数（闸门/验收观测用）
  const e161InflightRef = useRef('');
  const e161DupCountRef = useRef(0);

  // 🚀 Watch pendingInsightTrigger from parent (App) and auto-trigger
  // 🔴 E85-①（主公军令 2026-10-24）：pendingInsightTrigger ＝ 当次支付真实返回 ⇒ 此刻才解锁
  //    per-session 状态（落 sessionStorage 跨 reload 存续）并自动流式揭晓 AI 洞察＋塔罗。
  //    🧹 E85-③：旧「支付后自动生成 once 合盘四段深报」的二段链随合盘板块退役。
  useEffect(() => {
    if (pendingInsightTrigger) {
      setE158Active('once'); // ✦ E162-刀二：当次新支付回跳自动出稿 ⇒ 默认展开
      // 🤝 E159-刀一：只解锁「本次购买所属场景」（购买场景键优先，回落当前场景；情爱同写 E85 旧键）
      try { markSessionSceneUnlocked(sessionStorage, readPurchaseScene(sessionStorage) || e156Scene); } catch { /* noop */ }
      setSessionUnlocked(true);
      // 🔴 E99-① 补刀（主公军令 2026-10-28）：付讫回场收墙——匿名沙盒链无 checkPaidStatus
      //    权益回查（无 session ⇒ INITIAL_SESSION 落 showPaywall=true 恒立），若不在此
      //    收墙，付费墙分支 `showPaywall || !sessionUnlocked` 会把洞察顶死在墙后。
      //    已登录链此置位冗余无害（paidStatus=true 通路本就收墙）。
      setShowPaywall(false);
      triggerInsight();
    }
  }, [pendingInsightTrigger]);

  // 🎯 Paywall auto-show: when paidStatus becomes false, show paywall
  useEffect(() => {
    if (paidStatus === false) {
      setShowPaywall(true);
    }
  }, [paidStatus]);

  // 🎯 军师方案：主动防御 —— 不依赖事件监听时序，主动解析 URL + 主动拿 session
  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    const isPendingCheckout = urlParams.get('intent') === 'checkout';

    if (!isPendingCheckout || hasTriggeredCheckout.current) return;

    console.log('[KindredSouls Auth] 🎯 Active defense: URL has intent=checkout, actively getting session...');

    // 1. 主动拿 session（不等待事件）
    supabase.auth.getSession().then(async ({ data: { session } }) => {
      if (session?.access_token) {
        console.log('[KindredSouls Auth] 🎯 Active defense: Got session, triggering checkout...');
        hasTriggeredCheckout.current = true;
        // 🛡️ 先检查是否已有 cover，有则跳过 Stripe
        const planFromUrl = new URLSearchParams(window.location.search).get('plan') || 'compatibility_once';
        const alreadyCovered = await checkCoverageInline(session.access_token, planFromUrl);
        if (alreadyCovered) {
          console.log('[KindredSouls Auth] 🎯 Already covered by existing plan, skipping Stripe checkout');
          setPaidStatus(true);
          setShowPaywall(false);
          window.history.replaceState({}, '', '/result');
        } else {
          handlePurchaseWithToken(session.access_token, planFromUrl);
          window.history.replaceState({}, '', '/result');
        }
      } else {
        console.log('[KindredSouls Auth] 🎯 Active defense: No session yet, setting up fallback listener...');
        // 2. 兜底：临时事件监听器等待 SIGNED_IN / INITIAL_SESSION
        const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
          if (session?.access_token && !hasTriggeredCheckout.current) {
            if (event === 'SIGNED_IN' || event === 'INITIAL_SESSION') {
              console.log(`[KindredSouls Auth] 🎯 Fallback: Got session via ${event}, triggering checkout...`);
              hasTriggeredCheckout.current = true;
              handlePurchaseWithToken(session.access_token, 'compatibility_once');
              window.history.replaceState({}, '', '/result');
              subscription.unsubscribe();
            }
          }
        });
      }
    });
  }, []);

  // ── Auth 状态监听（唯一入口）──
  useEffect(() => {

    // ── Auth 状态监听（唯一入口）──
    // 注意：OAuth pre-capture 已移到 supabase.ts（模块加载时，createClient 之前）
    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (event, session) => {
      // 核心防呆：判断当前是否处于 OAuth 回调中
      // 优先用 sessionStorage 标志位（因为 SDK 可能已清理 hash）
      const isOAuthCallback = sessionStorage.getItem('ks_oauth_in_progress') === '1' ||
                                window.location.hash.includes('access_token=') ||
                                window.location.search.includes('code=');

      console.log(`[KindredSouls Auth] Event: ${event}, Session Exists: ${!!session}, IsCallback: ${isOAuthCallback}`);

      // 🛑 Token 更新（统一入口）
      if (session?.access_token) {
        setCurrentAccessToken(session.access_token);
        sessionStorage.setItem('ks_access_token', session.access_token);
      } else {
        setCurrentAccessToken(null);
        sessionStorage.removeItem('ks_access_token');
      }

      if (event === 'INITIAL_SESSION') {
        setSessionChecked(true);
        if (session?.access_token) {
          // ✅ 有活跃 session → 直接放行
          sessionStorage.removeItem('ks_oauth_in_progress');
          setShowAuthWall(false);
          setIsAuthParsing(false);
          // 🧪 E138-刀一（主公军令 2026-11-13）：测试总监身份探测——服务端白名单判定
          //    （名单零下发，普通用户只回 tester:false）；探测异常 ⇒ false fail-closed。
          //    姻缘付费墙保留由 E85-① per-session 契约保障（新测算必现墙，零改动）。
          fetch(SANDBOX_TESTER_STATUS_PATH, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${session.access_token}` },
            body: '{}',
          })
            .then((r) => (r.ok ? r.json().catch(() => ({})) : Promise.resolve({} as any)))
            .then((j: any) => setTesterMode(setSandboxTester(!!(j && j.tester))))
            .catch(() => setTesterMode(setSandboxTester(false)));
          // 🛡️ 防呆：URL 带着 intent=checkout → 跳过 checkPaidStatus，等 Active Defense 触发 Stripe
          const urlParams_ = new URLSearchParams(window.location.search);
          const isPendingCheckout_ = urlParams_.get('intent') === 'checkout';
          const isPaymentSuccess_ = sessionStorage.getItem('ks_payment_success') === '1';
          if (isPendingCheckout_ && !hasTriggeredCheckout.current) {
            // 让 Active Defense useEffect 处理，不弹付费墙
            setPaidStatus(null);
            setShowPaywall(false);
          } else if (isPaymentSuccess_) {
            // 支付成功回来时，也要检查付费状态（获取 paid_plans）
            sessionStorage.removeItem('ks_payment_success');
            checkPaidStatus(session.access_token);
          } else {
            checkPaidStatus(session.access_token);
          }
          triggerSaveResult();
        } else if (isOAuthCallback) {
          // 🌟 绝杀卡点：发现是 OAuth 回调 → 锁死加载状态，绝对不显示登录墙！
          setIsAuthParsing(true);
          setShowAuthWall(false);
          console.log('[KindredSouls Auth] OAuth callback detected, locking loading state...');

          // 保底补查：给 SDK 最后机会
          const { data } = await supabase.auth.getSession();
          if (!data.session) {
            console.log('[KindredSouls Auth] getSession backup also null, 500ms safety net...');
            setTimeout(async () => {
              const { data: { session: snapSession } } = await supabase.auth.getSession();
              if (!snapSession) {
                console.log('[KindredSouls Auth] Safety net expired, showing auth wall');
                sessionStorage.removeItem('ks_oauth_in_progress');
                setShowAuthWall(true);
              }
              setIsAuthParsing(false);
            }, 500);
          } else {
            console.log('[KindredSouls Auth] getSession backup found session!');
            setIsAuthParsing(false);
          }
        } else {
          // ❌ 真正未登录的用户 → 先显示付费墙（明牌流：先给价格，再登录）
          sessionStorage.removeItem('ks_oauth_in_progress');
          // 🔴 E99-① 补刀2（主公军令 2026-10-28）：INITIAL_SESSION 异步晚于付讫承接位收墙
          //    到达（Supabase 事件时序），未登录分支若无条件拉墙会「墙复活」把洞察顶死。
          //    匿名沙盒付讫回场（per-session 已解锁）⇒ paidStatus 视作已解锁（true）且不拉墙
          //    （既免 797 effect 复拉、又免 paidStatus=null 卡 1476 骨架分支）。
          //    live 模式无匿名付讫链 ⇒ ks_compat_session_unlocked 恒空 ⇒ 旧明牌流逐字不变。
          let _e99AnonUnlocked = false;
          try { _e99AnonUnlocked = sessionSceneUnlocked(sessionStorage, e156SceneOfSavedResult()); } catch { /* noop */ }
          if (_e99AnonUnlocked) {
            console.log('[KindredSouls] 🧪 E99 anon session-unlocked on INITIAL_SESSION — paywall bypass');
            setPaidStatus(true);
          } else {
            setPaidStatus(false);
            setShowPaywall(true);
          }
          setIsAuthParsing(false);
        }
      } else if (event === 'SIGNED_IN') {
        console.log('[KindredSouls Auth] 🎉 SIGNED_IN captured, session established');
        sessionStorage.removeItem('ks_oauth_in_progress');
        setIsAuthParsing(false);
        setSessionChecked(true);
        setShowAuthWall(false);

        // ── Magic Link / OAuth 回调：parent 窗口 reload 后 Supabase 自动触发 SIGNED_IN ──
        // 此时 onAuthStateChange 在 App.tsx 里触发，直接 reload 页面让各子组件重新拿 session
        if (localStorage.getItem('ks_auth_callback_pending') === '1') {
          localStorage.removeItem('ks_auth_callback_pending');
          console.log('[KindredSouls Auth] Auth callback reload detected, refreshing page...');
          window.location.reload();
          return;
        }

        // ── 检查意图：有 checkout 意图才跳 /result；否则留在当前页 ──
        const urlParams = new URLSearchParams(window.location.search);
        const isPendingCheckout = urlParams.get('intent') === 'checkout';
        const pendingPlanFromStorage = localStorage.getItem('ks_pending_checkout_plan');

        if (pendingPlanFromStorage && !hasTriggeredCheckout.current) {
          // 🐮 军师方案：localStorage 兜底，有待处理 plan → 触发 Stripe
          console.log('[KindredSouls Auth] 🐮 SIGNED_IN: Restored pending checkout from localStorage:', pendingPlanFromStorage);
          localStorage.removeItem('ks_pending_checkout_plan');
          const alreadyCovered = await checkCoverageInline(session!.access_token, pendingPlanFromStorage);
          if (alreadyCovered) {
            console.log('[KindredSouls Auth] SIGNED_IN: Already covered, skipping Stripe checkout');
            hasTriggeredCheckout.current = true;
            setPaidStatus(true);
            setShowPaywall(false);
            // 有购买意图 → 跳 result
            window.history.replaceState({}, '', '/result');
          } else {
            console.log('[KindredSouls Auth] SIGNED_IN: No existing coverage, triggering Stripe checkout...');
            hasTriggeredCheckout.current = true;
            handlePurchaseWithToken(session!.access_token, pendingPlanFromStorage);
          }
          return;
        }

        if (isPendingCheckout && !hasTriggeredCheckout.current) {
          // URL 有 checkout 意图 → 先检查是否已有 cover
          console.log('[KindredSouls Auth] SIGNED_IN: intent=checkout in URL, checking coverage...');
          const planFromUrl = urlParams.get('plan') || 'compatibility_once';
          const alreadyCovered = await checkCoverageInline(session!.access_token, planFromUrl);
          if (alreadyCovered) {
            console.log('[KindredSouls Auth] SIGNED_IN: Already covered, skipping Stripe checkout');
            hasTriggeredCheckout.current = true;
            setPaidStatus(true);
            setShowPaywall(false);
            window.history.replaceState({}, '', '/result');
          } else {
            console.log('[KindredSouls Auth] SIGNED_IN: No existing coverage, triggering Stripe checkout...');
            hasTriggeredCheckout.current = true;
            handlePurchaseWithToken(session!.access_token, planFromUrl);
          }
          return;
        }

        if (hasTriggeredCheckout.current) {
          console.log('[KindredSouls Auth] SIGNED_IN: checkout already in progress, skipping');
        } else {
          // ❌ 无 checkout 意图：只更新状态，留在当前页（不强制跳转 /result）
          console.log('[KindredSouls Auth] SIGNED_IN: No checkout intent, staying on current page');
          checkPaidStatus(session!.access_token);
          triggerSaveResult();
        }
      } else if (event === 'SIGNED_OUT') {
        setCurrentAccessToken(null);
        setShowAuthWall(true);
        setIsAuthParsing(false);
        setPaidStatus(null);
        setInsight(null);
        setTarotLine(null);
        setTarotCard(null);
        setTarotCard(null);
      }
    });

    return () => subscription.unsubscribe();
  }, []);
  // ── 查询付费状态（使用 Supabase JS 客户端，受 RLS 保护）──
  // ── 快速检查：用户是否已有某个计划覆盖当前付费功能（不设 state，只返回 bool）──
  const checkCoverageInline = async (token: string, plan: string): Promise<boolean> => {
    const supabaseUrl = SUPABASE_REST_URL;
    const supabaseAnonKey = (import.meta as any).env?.VITE_SUPABASE_ANON_KEY || '';
    try {
      // 1. 获取用户 ID
      const authRes = await fetch(`${supabaseUrl}/auth/v1/user`, {
        headers: { 'Authorization': `Bearer ${token}`, 'apikey': supabaseAnonKey }
      });
      if (!authRes.ok) return false;
      const authData = await authRes.json();
      const userId = authData?.id;
      if (!userId) return false;

      // 2. 查 paid_plans
      const dbRes = await fetch(
        `${supabaseUrl}/rest/v1/user_profiles?user_id=eq.${userId}&select=paid_plans&limit=1`,
        { headers: { 'Authorization': `Bearer ${token}`, 'apikey': supabaseAnonKey } }
      );
      if (!dbRes.ok) return false;
      const dbData = await dbRes.json();
      const rawPlans = dbData?.[0]?.paid_plans;
      if (!rawPlans) return false;

      // 3. 统一为对象格式
      const planMap: Record<string, any> = {};
      if (Array.isArray(rawPlans)) {
        for (const p of rawPlans) {
          if (typeof p === 'string') planMap[p] = true;
          else if (typeof p === 'object' && p?.plan) planMap[p.plan] = p;
        }
      } else if (typeof rawPlans === 'object' && rawPlans !== null) {
        Object.assign(planMap, rawPlans);
      }

      const now = Date.now();

      // 4. 检查兼容性覆盖
      const isCompatibilityCovered = (() => {
        // 🤝 E159-刀一（主公军令 2026-11-27）：直通键改按「场景 + 双盘签名」判定（情爱裸签名/裸位兼容存量；
        //    商道/挚友须名单命中）——一次付费只解锁购买的那个场景；全通/星月卡配额仍走下方既有分支。
        if (planMap.compatibility_free_coupon === true || planMap.compatibility_free_coupon === 'compatibility_free_coupon') return true;
        const _e159CompatOnly = {
          compatibility_once: planMap.compatibility_once, compatibility_once_charts: planMap.compatibility_once_charts,
          compatibility_monthly_report: planMap.compatibility_monthly_report, compatibility_monthly_scenes: planMap.compatibility_monthly_scenes,
          compatibility_yearly_report: planMap.compatibility_yearly_report, compatibility_yearly_scenes: planMap.compatibility_yearly_scenes,
          resonance_bundle_pairs: planMap.resonance_bundle_pairs, // ✦ E163-刀五①：三场景包名单随镜像透传
        };
        const _e159ComboSig = compatComboSigOf(d1, d2, t1, t2, c1, c2) || undefined;
        if (accountSceneEntitled(_e159CompatOnly, 'once', e156Scene, { comboSig: _e159ComboSig })) return true;
        if (accountSceneEntitled(_e159CompatOnly, 'monthly', e156Scene)) return true;
        if (accountSceneEntitled(_e159CompatOnly, 'yearly', e156Scene)) return true;
        // all_pass_yearly
        const ap = planMap.all_pass_yearly;
        if (ap) {
          const expiresAt = ap.expires_at || ap.all_pass_expires_at;
          if (!expiresAt || new Date(expiresAt).getTime() > now) return true;
        }
        // 🆕 E129-刀五：all_pass_monthly 全通月订（订阅期内全档可及，到期失效）
        if (planMap.all_pass_monthly === true) {
          const expM = planMap.all_pass_monthly_expires_at;
          if (!expM || new Date(expM).getTime() > now) return true;
        }
        // star_monthly_vip (布尔值或对象)
        const sv = planMap.star_monthly_vip;
        if (sv) {
          if (typeof sv === 'object') {
            const allowance = sv.compatibility_monthly_allowance ?? sv.star_monthly_compatibility_allowance ?? 0;
            const used = sv.compatibility_monthly_used ?? sv.star_monthly_compatibility_used ?? 0;
            const resetsAt = sv.resets_at ?? sv.star_monthly_resets_at;
            if (used < allowance && (!resetsAt || new Date(resetsAt).getTime() > now)) return true;
          } else {
            // sv === true → 同级 key 存放配额
            const allowance = planMap.star_monthly_compatibility_allowance ?? planMap.compatibility_monthly_allowance ?? 0;
            const used = planMap.star_monthly_compatibility_used ?? planMap.compatibility_monthly_used ?? 0;
            const resetsAt = planMap.star_monthly_resets_at;
            if (used < allowance && (!resetsAt || new Date(resetsAt).getTime() > now)) return true;
          }
        }
        return false;
      })();

      if (plan.startsWith('compatibility') || plan === 'star_monthly_vip') {
        return isCompatibilityCovered;
      }
      return false;
    } catch {
      return false;
    }
  };

  // 🤝 E161-刀一（主公军令 2026-12-02）：恢复链版本号防覆盖——记下发起时的场景版本，回包落定前核对；
  //   用户已抢点切换场景 ⇒ 陈旧回包一律丢弃，并按「最新场景」重查（ref 指向最新闭包）。
  const e161CheckPaidRef = useRef<((t?: string) => Promise<void>) | null>(null);
  const checkPaidStatus = async (_token?: string) => {
    // 🛡️ 竞态守卫：主动防御已触发 checkout 时，跳过付费状态检查
    if (hasTriggeredCheckout.current) {
      return;
    }
    const _e161Ver = e161SceneVerRef.current;
    const supabaseUrl = SUPABASE_REST_URL;
    const supabaseAnonKey = (import.meta as any).env?.VITE_SUPABASE_ANON_KEY || '';
    try {
      // 1. 用 Auth REST API 获取当前用户
      const authRes = await fetch(`${supabaseUrl}/auth/v1/user`, {
        headers: { 'Authorization': `Bearer ${_token || ''}`, 'apikey': supabaseAnonKey }
      });
      if (_e161Ver !== e161SceneVerRef.current) return e161CheckPaidRef.current ? e161CheckPaidRef.current(_token) : undefined;
      if (!authRes.ok) {
        console.warn('[KindredSouls Debug] checkPaidStatus auth failed:', authRes.status);
        setPaidStatus(null);
        setShowPaywall(false);
        return;
      }
      const authData = await authRes.json();
      const userId = authData?.id;
      if (!userId) {
        setPaidStatus(null);
        setShowPaywall(false);
        return;
      }
      // 2. 用 PostgREST 查 paid_plans 状态（RLS 由 anon token 保护）
      const dbRes = await fetch(
        `${supabaseUrl}/rest/v1/user_profiles?user_id=eq.${userId}&select=paid_plans&limit=1`,
        { headers: { 'Authorization': `Bearer ${_token || ''}`, 'apikey': supabaseAnonKey } }
      );
      if (!dbRes.ok) {
        console.warn('[KindredSouls Debug] checkPaidStatus db query failed:', dbRes.status);
        setPaidStatus(null);
        setShowPaywall(false);
        return;
      }
      const dbData = await dbRes.json();
      if (_e161Ver !== e161SceneVerRef.current) return e161CheckPaidRef.current ? e161CheckPaidRef.current(_token) : undefined; // 🤝 E161-刀一：丢弃陈旧回包，按最新场景重查
      const rawPlans = dbData?.[0]?.paid_plans;
      const now = Date.now();

      // 3. 统一兼容两种存储格式：
      //    数组格式：["compatibility_once"] 或 [{"plan":"compatibility_once", ...}]
      //    对象格式：{"compatibility_once": true, "all_pass_yearly": {...}}
      //    webhook 写入的是对象格式，旧格式是数组
      const planMap: Record<string, any> = {};
      if (Array.isArray(rawPlans)) {
        for (const p of rawPlans) {
          if (typeof p === 'string') {
            planMap[p] = true;
          } else if (typeof p === 'object' && p !== null) {
            const pk = p.plan;
            if (pk) planMap[pk] = p;
          }
        }
      } else if (typeof rawPlans === 'object' && rawPlans !== null) {
        Object.assign(planMap, rawPlans);
      }

      // 兼容性检查（与 create-checkout 服务端逻辑一致）
      const isCompatibilityPaid = (() => {
        // ✦ E162.5（主公军令 2026-12-03）：会员档（VIP 年卡 / 全站月卡）⇒ once 必放行——与服务端
        //   e162ReportAccess 会员分支同口径。旧判据只认 once/monthly/yearly 旧键名单 ⇒ 新 SKU 会员在
        //   /result 新盘仍见付费墙且零自动生成（真页 Y 段实测）；会员位在期与否以 e162TierOf 过期判定为准。
        if (e162TierOf(planMap) !== 'free') return true;
        // 直接放行：key === true 或字符串形式
        // 🤝 E159-刀一（主公军令 2026-11-27）：直通键改按「场景 + 双盘签名」判定（情爱裸签名/裸位兼容存量；
        //    商道/挚友须名单命中）——一次付费只解锁购买的那个场景；全通/星月卡配额仍走下方既有分支。
        if (planMap.compatibility_free_coupon === true || planMap.compatibility_free_coupon === 'compatibility_free_coupon') return true;
        const _e159CompatOnly = {
          compatibility_once: planMap.compatibility_once, compatibility_once_charts: planMap.compatibility_once_charts,
          compatibility_monthly_report: planMap.compatibility_monthly_report, compatibility_monthly_scenes: planMap.compatibility_monthly_scenes,
          compatibility_yearly_report: planMap.compatibility_yearly_report, compatibility_yearly_scenes: planMap.compatibility_yearly_scenes,
          resonance_bundle_pairs: planMap.resonance_bundle_pairs, // ✦ E163-刀五①：三场景包名单随镜像透传
        };
        const _e159ComboSig = compatComboSigOf(d1, d2, t1, t2, c1, c2) || undefined;
        if (accountSceneEntitled(_e159CompatOnly, 'once', e156Scene, { comboSig: _e159ComboSig })) return true;
        if (accountSceneEntitled(_e159CompatOnly, 'monthly', e156Scene)) return true;
        if (accountSceneEntitled(_e159CompatOnly, 'yearly', e156Scene)) return true;

        // all_pass_yearly：检查不过期
        const ap = planMap.all_pass_yearly;
        if (ap) {
          const expiresAt = ap.expires_at || ap.all_pass_expires_at || (ap === true ? null : null);
          if (!expiresAt || new Date(expiresAt).getTime() > now) return true;
        }

        // 🆕 E129-刀五：all_pass_monthly 全通月订（订阅期内全档可及，到期失效）
        if (planMap.all_pass_monthly === true) {
          const expM = planMap.all_pass_monthly_expires_at;
          if (!expM || new Date(expM).getTime() > now) return true;
        }

        // star_monthly_vip：检查兼容性配额
        const sv = planMap.star_monthly_vip;
        if (sv) {
          if (typeof sv === 'object') {
            const allowance = sv.compatibility_monthly_allowance ?? sv.star_monthly_compatibility_allowance ?? 0;
            const used = sv.compatibility_monthly_used ?? sv.star_monthly_compatibility_used ?? 0;
            const resetsAt = sv.resets_at ?? sv.star_monthly_resets_at;
            if (used < allowance && (!resetsAt || new Date(resetsAt).getTime() > now)) return true;
          } else {
            const allowance = planMap.star_monthly_compatibility_allowance ?? planMap.compatibility_monthly_allowance ?? 0;
            const used = planMap.star_monthly_compatibility_used ?? planMap.compatibility_monthly_used ?? 0;
            const resetsAt = planMap.star_monthly_resets_at;
            if (used < allowance && (!resetsAt || new Date(resetsAt).getTime() > now)) return true;
          }
        }

        return false;
      })();

      setPaidPlansLocal(rawPlans);
      // 🤝 E159-刀三：本场景会话已解锁（付讫跨 reload 存续）⇒ 视作已付费、绝不拉墙（登录态重载稳定同步权益）
      const _e159SessUnlocked = (() => { try { return sessionSceneUnlocked(sessionStorage, e156Scene); } catch { return false; } })();
      if (isCompatibilityPaid || _e159SessUnlocked) {
        setPaidStatus(true);
        setShowPaywall(false);
      } else {
        setPaidStatus(false);
        setShowPaywall(true);
      }
    } catch (err) {
      console.error('[KindredSouls Debug] checkPaidStatus REST error:', err);
      // 出错时不弹付费墙，让 checkout API 来判断
      setPaidStatus(null);
      setShowPaywall(false);
    }
  };
  e161CheckPaidRef.current = checkPaidStatus; // 🤝 E161-刀一：最新闭包（版本不符重查用）
  // ── Save result via REST API（只在有 token 时调用）──
  const triggerSaveResult = async () => {
    const saved = localStorage.getItem('ks_result');
    if (!saved) return;
    try {
      const data = JSON.parse(saved);
      // 强制刷新 session 获取最新 token
      let token: string | null = null;
      const { data: refreshData, error: refreshError } = await supabase.auth.refreshSession();
      token = refreshData?.session?.access_token || null;
      if (refreshError || !token) {
        console.error('[saveResult] Token refresh failed:', refreshError);
        // fallback: 用 getSession
        const { data: { session } } = await supabase.auth.getSession();
        token = session?.access_token || null;
      }
      if (!token) {
        console.error('[saveResult] No valid token after refresh+fallback');
        return;
      }
      const res = await fetch('/api/save-result', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          dob1: data.d1,
          dob2: data.d2,
          overall_score: data.overall,
          love_score: data.dims?.love,
          communication_score: data.dims?.communication,
          chemistry_score: data.dims?.chemistry,
          stability_score: data.dims?.stability,
          bazi_detail: data.bazi,
          zodiac_detail: data.zodiac,
          iching_detail: data.iching,
          ai_insight: data.ai_insight,
          language: data.lang,
        }),
      });
      if (!res.ok) console.error('[KindredSouls Debug] saveResult error:', await res.json());
    } catch (err) {
      console.error('[KindredSouls Debug] saveResult exception:', err);
    }
  };

;

  // ── handlePurchase 入口：优先用全局 token，兜底 refreshSession ──


  // 🐮 简化版：只存 localStorage + 弹登录墙，不返回 Promise
  // 🔴 E86-③（主公军令 2026-10-24）：点击「立即解锁」即刻触发加载态（军令验收
  //    「点击 → 加载态 → 跳转网关」三段链）——异步等待期间绝不 window.open，
  //    全部 window.location.href 全页定向（E72 铁律同源）。
  const handlePurchase = (plan: string) => {
    setLoading(true);
    // 🔴 E90-①（主公军令 2026-10-25）：付费墙按钮加载态按档位隔离——记下被点击的
    //    plan ⇒ PaywallCard 仅该档位按钮转 ⏳，其余按钮文案/可点击态原样（互不干扰）。
    setActivePurchasePlan(plan);
    // 🤝 E159-刀一：记下本次购买所属场景（付讫回场按此落解锁）
    try { rememberPurchaseScene(sessionStorage, e156Scene); } catch { /* noop */ }
    // 先检查是否已登录
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session?.access_token) {
        // 已登录，直接触发 Stripe（loading 保持至跳转/沙盘收银台/already_paid reload）
        handlePurchaseWithToken(session.access_token, plan);
      } else {
        // 🔴 E163.7 刀一（主公军令 2026-12-06）：全档位支付前强制登录门 —— 沙盒与正式同轨。
        //    E99-③（10-28）「沙盒匿名零阻力直通收银台」自此退役（12-06 线上实锤：无痕匿名点 $4.99/$9.99 未弹登录门，
        //    直接进沙盒收银台并可「一键模拟付款」匿名解锁 ⇒ 无 user_id ⇒ 语种永久锁落空 / 灵宠接口 403 / 报告关窗即蒸发）。
        //    未登录点任意解锁键（$4.99 单次 / $9.99 三场景包 / $19.99 月卡 / $119.99 年卡 / 今日塔罗 / 券码）⇒ 100% 先弹登录门
        //    （Google 整页重定向 redirectTo / 邮箱验证码页内验证），严禁就地弹沙盒收银台或跳转 Stripe。
        //    意图续接：档位落 E72 既有意图键（Google 回跳由 /result 冷启动链消费；页内验证通过 ⇒ resume 直拉对应档位收银台）；
        //    门被关闭而未登录 ⇒ 宿主清意图键＋onClose 复位支付锁（E161.5 锁态语义不变）。
        // 🔴 后继化（E163.7）：audit-e99 E99-③-1/③-2/③-3 与 audit-e1625「匿名链 onGranted」计数锚随本分支退役。
        try { localStorage.setItem(PENDING_CHECKOUT_KEY, plan); } catch { /* iOS 无痕模式：不阻塞登录门 */ }
        openLoginGate({
          kind: 'purchase', plan, source: 'result',
          resume: (tok, p) => { hasTriggeredCheckout.current = true; handlePurchaseWithToken(tok, p); },
          onClose: () => e1615ResetPurchaseLock(),
        });
      }
    });
  };
  const triggerInsight = async (token?: string) => {
    // 🤝 E161-刀三（主公军令 2026-12-02）：前端单飞锁按复合业务键（场景＋盘位＋时辰＋语种＋once）计数——
    //   同一未成稿报告在途请求严格等于 1（StrictMode 双挂载 / 回跳重渲染 / 快速切场景皆被拦）。
    const _e161Key = e161OnceKey(d1, d2, t1, t2, lang, e156Scene) + '|once';
    if (insightLockRef.current) {
      e161DupCountRef.current += e161InflightRef.current === _e161Key ? 1 : 0;
      return;
    }
    insightLockRef.current = true;
    e161InflightRef.current = _e161Key;
    setLoading(true);
    setError(null);
    try {
      // 🔧 Auto-refresh token if not provided or expired
      let useToken = token || currentAccessToken;
      if (!useToken) {
        const { data: { session } } = await supabase.auth.getSession();
        useToken = session?.access_token ?? null;
        if (useToken) setCurrentAccessToken(useToken);
      }
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (useToken) headers['Authorization'] = `Bearer ${useToken}`;
      // Compute tarot card deterministically (same logic as AuthButton)
      // 🔴 E92-①：洞察请求补 t1/t2 出生时辰（服务端八字硬锁算时柱用；缺省 ⇒ 三柱如实）
      const tarot = getTarot(d1, d2, lang, 'insight', e156Scene);
      const res = await fetch('/api/ai-advisor', {
        method: 'POST',
        headers,
        // 💳 E148-刀二：once 档权益闸门吃双盘组合签名（服务端名单判定真源；
        //   畸形 ⇒ '' ⇒ 不挂键⇒服务端回退 timeTruth 铸签，fail-closed）
        body: JSON.stringify({ d1, d2, overall, dims, bazi, zodiac, iching, lang, baziMeta, zodiacMeta, ichingMeta, luckyAspects, challengingAspects, tarot, t1, t2,
          combo_sig: compatComboSigOf(d1, d2, t1, t2, c1, c2) || undefined,
          // 🤝 E156：商道/挚友 ⇒ 上送场景＋称呼＋四维标签（情爱不挂键 ⇒ 旧请求形态零变）
          ...(e156IsScene ? {
            scene: e156Scene, nameA: e156NameA, nameB: e156NameB, dimLabels: e156DimLabels,
          } : (e156Scene === 'romance' && (e156NameA || e156NameB)) ? {
            // ✦ E158-刀六：情爱 ⇒ 亲填称呼随洞察上送（服务端逐字原样锁＋重试恰一次；未填 ⇒ 请求形态零变）
            nameA: e156NameA, nameB: e156NameB,
          } : {}),
          // 🤝 E160-刀四（主公军令 2026-11-29）：出生时空真值三场景一律上送（情爱深报同享月/年报规格 DATA LOCK；
          //   城市随报告语种本地名；缺城市 ⇒ 空串绝不伪造）
          timeTruth: {
            a: { birthTime: t1 || '', tz: c1?.tz || '', lat: c1 ? c1.lat : '', lon: c1 ? c1.lon : '', city: e159CityName(c1, lang) },
            b: { birthTime: t2 || '', tz: c2?.tz || '', lat: c2 ? c2.lat : '', lon: c2 ? c2.lon : '', city: e159CityName(c2, lang) },
          },
        }),
      });
      const data = await res.json();
      if (data.insight) {
        setInsight(data.insight);
        // 🤝 E161-刀三：定稿即归档（刷新零请求秒开；键＝盘位＋时辰＋语种＋场景）
        e161WriteOnce(_e161Key.slice(0, -5), String(data.insight), String(data.tarotLine || tarot.meaning || ''));
        // Use the freshly computed tarot, not the API response (API echoes it back too)
        setTarotLine(data.tarotLine || tarot.meaning);
        const isReversed = ['Ngược','Reversed','กลับด้าน','Inversé','Inversée','Invertido','Invertida'].some(s => tarot.orientation.includes(s));
        setTarotCard({ id: tarot.id, name: tarot.name, emoji: tarot.emoji, isReversed, orientation: tarot.orientation });
        // 🏆 E109-刀一（主公军令 2026-10-30）：当次报告塔罗持久化（一盘一清）——
        //   新报告生成成功即覆写（旧盘牌物理出局）；灵宠对话随行此牌 ⇒ 服务端
        //   prompt 第四层塔罗真值与结果页/金卡 100% 同源（拔「隐士」幽灵）。
        try {
          sessionStorage.setItem('ks_compat_report_tarot', JSON.stringify({ id: tarot.id, isReversed }));
        } catch { /* 无痕模式静默降级：chat 回退本命核 */ }
        // 🏆 E112-刀二（主公军令 2026-11-01）：姻缘 $4.99 一次性核心报告生成成功 ⇒
        //    写「最近解锁报告」凭证（沙盒与真实支付同链：付讫必触发生成）——
        //    对话舱开舱首语第一击直接切入双方核心盘（恋人牌/三合情境）。
        try {
          markRecentReport(window.localStorage, {
            category: 'love', tier: 'core',
            title: lang === 'zh' ? '姻缘核心合盘报告' : 'Compatibility Core Report',
            keyAspects: { tarotId: tarot.id, tarotReversed: isReversed, overall },
            unlockedAt: Date.now(),
          });
        } catch { /* 无痕模式静默降级：首语回退 E111 情境链 */ }
        onTriggerInsight?.();
      }
      else if (res.status === 401 || res.status === 402 || data.error?.includes('authorization') || data.error?.includes('token')) {
        // Token expired or not paid → fallback to paywall + re-login flow
        setShowPaywall(true);
        setPaidStatus(false);
        setError(null);
        // Sign out stale session
        await supabase.auth.signOut();
        sessionStorage.removeItem('ks_access_token');
      }
      else {
        // ✦ E180-刀二：403/400/带业务错误码 ⇒ 非瞬断（绝不误导「已确认付费权益有效」）；5xx/瞬断保留可重试文案
        const _e180Hard = res.status === 400 || res.status === 403
          || !!(data && /ENTITLEMENT|QUOTA|CAP|INVALID|MISSING|PAYMENT_REQUIRED/.test(String(data.code || '')));
        setE180Transient(!_e180Hard);
        setError(data.error || data.message || 'Unable to generate insight');
        // 🛡️ E195-A：本人锚定不匹配（403 NATAL_ANCHOR_MISMATCH）⇒ 覆写为六语软文案（不泄露英文错误码）
        if (data && data.code === 'NATAL_ANCHOR_MISMATCH') setError(e195AnchorText('anchorMismatchError', lang, { date: String(data.anchorDate || '') }));
      }
    } catch {
      setE180Transient(true);
      setError('Network error — please check your connection');
    } finally {
      setLoading(false);
      insightLockRef.current = false;
      e161InflightRef.current = ''; // 🤝 E161-刀三：单飞锁释放（失败态点重试 ⇒ 重新发起）
    }
  };
  // 🛍️ E39-C→🧹 E85（主公军令 2026-10-24）：两档报告生成（monthly 姻缘月报 / yearly 姻缘年报）。
  //    once 合盘四段深报随「合盘」板块整体退役；交付改纯文本段落（张量画布渲染链已下架）。
  const generateReport = async (type: 'monthly' | 'yearly', e162Renew = false) => {
    if (reportLoading) return;
    setReportLoading(type);
    setReportText(null);
    setE161ReportFailed(null);
    e96StreamedRef.current = false;  // 🛡️ E96-②：增量帧标志复位（每次生成独立判定）
    // ✦ E158-刀七：新报告开跑 ⇒ 月/年报面板抢焦点（其余已解锁报告收起为折叠条；数据不卸载）
    setE158ReportKind(type);
    setE158Active(type);
    try {
      // 强制刷新 session 获取最新 token
      let token: string | null = null;
      const { data: refreshData, error: refreshError } = await supabase.auth.refreshSession();
      token = refreshData?.session?.access_token || null;
      if (refreshError || !token) {
        console.error('[generateReport] Token refresh failed:', refreshError);
        // fallback: 用 getSession
        const { data: { session } } = await supabase.auth.getSession();
        token = session?.access_token || null;
      }
      if (!token) {
        // 🔴 E163.7 刀一（主公军令 2026-12-06）：E99-④「沙盒态匿名直发」退役 —— 服务端
        //    resolveReportEntitlement 的沙盒匿名豁免（sandbox_anonymous）同轮封死（沙盒与正式同轨：无登录态一律 NO_TOKEN），
        //    前端恢复旧语义 throw（任何付费档报告生成必先登录）。
        if (!token) throw new Error('No session');
      }
      // 🔴 E92-②：三档抽卡解耦——报告档掺档位盐（monthly/yearly 独立卡槽，
      //    与 $4.99 洞察的默认 'insight' 互不覆盖，终结「全盘女皇逆位」撞车）。
      const tarot = getTarot(d1, d2, lang, type, e156Scene);
      const res = await fetch('/api/ai-advisor', {
        method: 'POST',
        headers: token
          ? { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` }
          : { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          d1, d2, lang,
          bazi, zodiac, iching, tarot,
          reportType: type,
          ...(e162Renew ? { e162_renew: true } : {}), // ✦ E162-刀五：距 period_end ≤30 天续卷 ⇒ 显式绕过封卷命中
          // 🤝 E156：场景＋称呼随三档报告上送（romance ⇒ 服务端叠加层为空 ⇒ prompt 逐字节不变）
          scene: e156Scene, nameA: e156NameA, nameB: e156NameB,
          // 🛡️ Gate 43：请求推演进度帧（服务端不支持/中间件拦截 ⇒ 自动回退 JSON，前端无缝降级）
          stream: true,
          // 🌌 E40+：瑞士星历双人时空真值（全空 ⇒ 服务端零引擎调用 + 显式未知声明）
          timeTruth: {
            a: { birthTime: t1 || '', tz: c1?.tz || '', lat: c1 ? c1.lat : '', lon: c1 ? c1.lon : '', city: e159CityName(c1, lang) },
            b: { birthTime: t2 || '', tz: c2?.tz || '', lat: c2 ? c2.lat : '', lon: c2 ? c2.lon : '', city: e159CityName(c2, lang) },
          },
        }),
      });
      // 🛡️ Gate 43（🧹 E85 后仅保留读流核）：服务端以 SSE 应答 ⇒ 流式读帧取终局载体
      //   （进度卡已退役，onStage 置 noop）；其余情形走既有 JSON 降级，契约零回归。
      //   🛡️ E96-②（主公军令 2026-10-26）：onText —— 正文增量帧边收边显（TTFT<2s），
      //      消灭月报 20s/年报 50s 黑等；服务端不支持流式时零增量帧 ⇒ 打字机降级照旧。
      const _ctype = String(res.headers.get('content-type') || '');
      let data: any = null;
      if (res.ok && _ctype.includes('text/event-stream') && res.body && typeof res.body.getReader === 'function') {
        data = await readCompatSSEStream(res.body, () => { /* E85: 进度帧无消费者 */ }, (t: string) => {
          e96StreamedRef.current = true;
          setReportText((prev) => (prev == null ? String(t) : prev + String(t)));
          setRevealedParas(Number.POSITIVE_INFINITY);  // 真流式逐字直显（无需打字机）
        });
      } else {
        data = await res.json();
      }
      if (!data) data = {};
      // 🛡️ Gate 41：Report ID 索引（同名输入 ⇒ 服务端 read-through 秒级复读，零算力消耗）
      if (data.reportId) {
        try {
          localStorage.setItem(`compatReportId:${lang}:${type}`, String(data.reportId));
        } catch (e) {
          console.warn('[generateReport] reportId index skipped:', e);
        }
      }
      if (data.insight) {
        setReportText(data.insight);
        setE162Seal(type === 'yearly' && data.annualSealed && typeof data.annualSealed === 'object' ? data.annualSealed : (type === 'yearly' ? null : e162Seal)); // ✦ E162-刀五：封卷元数据（续卷成稿 ⇒ 服务端回传新卷）
        // 🏆 E112-刀二（主公军令 2026-11-01）：姻缘月报/年报生成成功 ⇒ 写「最近解锁
        //    报告」凭证（tier 按 generateReport 的 type 落档：monthly→$2.99 月报 /
        //    yearly→$29.99 年报）——对话舱首语第一击直接切入 30 天情感天气或
        //    12 个月大局与三大十字路口。
        try {
          markRecentReport(window.localStorage, {
            category: 'love',
            tier: type === 'monthly' ? 'monthly' : 'annual',
            title: type === 'monthly'
              ? (lang === 'zh' ? '姻缘月报' : 'Love Monthly Report')
              : (lang === 'zh' ? '姻缘年报' : 'Love Yearly Report'),
            keyAspects: { reportType: type },
            unlockedAt: Date.now(),
          });
        } catch { /* 无痕模式静默降级 */ }
        if (e96StreamedRef.current) {
          // 🔴 E96-②（主公军令 2026-10-26）：真流式已逐字呈现 ⇒ 终帧全文幂等收口、直显。
          setRevealedParas(Number.POSITIVE_INFINITY);
        } else {
          // 🔴 E88-②：长卷打字机渐进渲染起点（0 ⇒ 逐段揭示）——降级路径（JSON 回退/
          //    旧后端零增量帧）保持原行为不动。
          setRevealedParas(0);
        }
      } else {
        // 🔴 E89-④（主公军令 2026-10-25）：解封真实报错——严禁静默吞并。
        //    UI 保持友好文案；真因（HTTP 状态/错误码/requiredPlan/nextAvailable）
        //    一并浮现开发日志（console），排障不再靠猜。
        console.error('[Report Gen Error]:', {
          status: res.status,
          error: data.error || null,
          code: data.code || null,
          requiredPlan: data.requiredPlan || null,
          nextAvailable: data.nextAvailable || null,
          reportType: type,
        });
        setReportText(data && data.code === 'NATAL_ANCHOR_MISMATCH'
          ? e195AnchorText('anchorMismatchError', lang, { date: String(data.anchorDate || '') }) // 🛡️ E195-A：锚定不匹配六语软文案
          : (lang === 'zh' ? '生成报告失败，请重试。' : 'Failed to generate report. Please try again.'));
        setE161ReportFailed(type);
        setRevealedParas(Number.POSITIVE_INFINITY);
      }
    } catch (err) {
      console.error('[AIInsightBlock] generateReport error:', err);
      setReportText(lang === 'zh' ? '网络错误，请重试。' : 'Network error. Please try again.');
      setE161ReportFailed(type);
      setRevealedParas(Number.POSITIVE_INFINITY);
    } finally {
      setReportLoading(false);
    }
  };
  // ✦ E87-③（主公军令 2026-10-25）：月报/年报付讫回场自动生成链——沙盒付款 reload 后
  //    组件冷启动（insight 等局部 state 已清）：先落会话解锁，再并行复活 once 洞察
  //    （服务端 Gate41 缓存秒回）＋自动生成对应报告；消费即清防重触。
  useEffect(() => {
    if (pendingReportTrigger === 'monthly' || pendingReportTrigger === 'yearly') {
      // 🤝 E159-刀一：只解锁「本次购买所属场景」（情爱同写 E85 旧键）
      try { markSessionSceneUnlocked(sessionStorage, readPurchaseScene(sessionStorage) || e156Scene); } catch { /* noop */ }
      setSessionUnlocked(true);
      // 🔴 E99-① 补刀（主公军令 2026-10-28）：同 once 链——匿名沙盒付讫回场收墙
      //    （无 session ⇒ showPaywall=true 恒立，不收墙则报告渲染被付费墙分支顶死）。
      setShowPaywall(false);
      if (!insight) triggerInsight();
      generateReport(pendingReportTrigger);
      onReportConsumed?.();
    }
  }, [pendingReportTrigger]);

  // ✦ E159-刀三（主公军令 2026-11-27）：登录态直接重载 /result ⇒ 权益/报告/塔罗稳定同步——
  //    本场景会话已解锁而洞察缺失（刷新丢局部 state）⇒ 自动重拉洞察＋塔罗（服务端 Gate41/e157v3 缓存秒回）。
  //    每场景仅触发一次；新测算（未解锁）恒落付费墙（E85-① 必现墙零变）。
  const e159AutoRef = useRef<string>('');
  useEffect(() => {
    if (!sessionUnlocked || loading || insight || error) return;
    if (pendingInsightTrigger || pendingReportTrigger) return;
    if (e159AutoRef.current === e156Scene) return;
    e159AutoRef.current = e156Scene;
    if (e161RestoreOnce()) return; // 🤝 E161-刀二/刀三：已付费定稿 ⇒ 本地归档秒开（零请求），否则零点击自动生成
    triggerInsight();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sessionUnlocked, loading, insight, error, e156Scene, pendingInsightTrigger, pendingReportTrigger]);
  // 🤝 E161-刀二（主公军令 2026-12-02）：已付费且尚未成稿 ⇒ 零点击自动发起生成，并平滑滚动至报告区加载态（暗奢过渡）。
  //   单次深报 ⇒ .golden-transition；月报/年报 ⇒ 年鉴卡（长卷容器在首帧后才挂载）。同一场景版本仅滚一次（不抢焦点）。
  const e161ScrollVerRef = useRef(0);
  useEffect(() => {
    if (!loading && !reportLoading) return;
    try {
      const el = (loading ? document.querySelector('.golden-transition') : document.querySelector('[data-testid="e158-almanac"]')) as HTMLElement | null;
      if (el && e161ScrollVerRef.current !== e161SceneVerRef.current) {
        e161ScrollVerRef.current = e161SceneVerRef.current;
        el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    } catch { /* 无 scrollIntoView 环境（旧内核）静默降级 */ }
  }, [loading, reportLoading]);
  React.useEffect(() => {
    // 🤝 E159-刀一：刷新/付讫回场 ⇒ 商道/挚友场景槽位回填（情爱由上方 E158 旧键 effect 回填，零重复）
    if (e156Scene === 'romance') return;
    const _slot = readSceneArchive(sessionStorage, e156Scene) as { monthly?: string; yearly?: string; last?: string } | null;
    if (!_slot) return;
    const kind: 'monthly' | 'yearly' = _slot.last === 'yearly' ? 'yearly' : 'monthly';
    const text = typeof _slot[kind] === 'string' ? _slot[kind] : '';
    if (!text) return;
    e158ArchiveRef.current = { scene: e156Scene, monthly: _slot.monthly, yearly: _slot.yearly, last: kind };
    setE158Archived({ monthly: !!_slot.monthly, yearly: !!_slot.yearly });
    setE158ReportKind(kind);
    setReportText(text);
    setRevealedParas(Number.POSITIVE_INFINITY);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  // ── 体验兜底：OAuth 回调解析期间显示优雅加载状态，不弹登录墙 ──
  const urlHasToken = typeof window !== 'undefined' && (window.location.hash.includes('access_token=') || sessionStorage.getItem('ks_oauth_in_progress') === '1');
  if (!sessionChecked || (paidStatus === null && !showAuthWall) || isAuthParsing) {
    return (
      <div className="ai-insight" style={{ textAlign: 'center', padding: '20px' }}>
        <div className="insight-skeleton">
          <div className="skeleton-line w80" /><div className="skeleton-line w60" /><div className="skeleton-line w90" />
        </div>
        {urlHasToken && (
          <p style={{ marginTop: '16px', fontSize: '14px', color: '#888' }}>
            {TXT.loading[lang] || TXT.loading.en}
          </p>
        )}
      </div>
    );
  }
  // 🔒 如果 URL 有 token 但 session 未就绪，继续等待，不显示登录墙
  if (urlHasToken && !currentAccessToken && !sessionChecked) {
    return (
      <div className="ai-insight" style={{ textAlign: 'center', padding: '20px' }}>
        <div className="insight-skeleton">
          <div className="skeleton-line w80" /><div className="skeleton-line w60" /><div className="skeleton-line w90" />
        </div>
        <p style={{ marginTop: '16px', fontSize: '14px', color: '#888' }}>
          {TXT.verifying[lang] || TXT.verifying.en}
        </p>
      </div>
    );
  }
  // Auth wall — not logged in (ONLY shown after user clicked "解锁" on paywall)
  // 🔴 E86-③（主公军令 2026-10-24）：AuthWall 分支必须前置——E85 后付费墙条件
  //    `showPaywall || !sessionUnlocked` 恒真（未支付前），原顺序把登录墙顶死成
  //    永不可达 ⇒ 未登录点「立即解锁」只落 ks_pending_checkout_plan 无人接盘，
  //    按钮看似「点击无效」。前置后：未登录点击 → 登录门即刻呈现（E72 意图先行链）。
  if (showAuthWall && insight === null) {
    return (
      <div className="ai-insight ai-insight-dark">
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '10px', marginBottom: '14px' }}>
          <div style={{
            width: '36px', height: '36px',
            borderRadius: '50%',
            background: 'radial-gradient(circle at 38% 38%, rgba(129,216,208,0.35) 0%, rgba(26,31,75,0.6) 45%, rgba(13,13,26,0.9) 100%)',
            border: '1.5px solid rgba(129,216,208,0.25)',
            boxShadow: '0 0 20px rgba(129,216,208,0.2), 0 0 40px rgba(129,216,208,0.08)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontSize: '20px',
            color: '#F5D08A', /* ✦ E84：图标色金辉（原继承 #222 在深底上 1.37:1 违 WCAG） */
          }}>🔮</div>
          <h3 style={{ marginBottom: 0 }}>✨ {TXT.aiTitle[lang] || TXT.aiTitle.en}</h3>
        </div>
        <div style={{ display: 'flex', justifyContent: 'center' }}>
          <E1637LoginPill lang={lang} variant="inline" /> {/* 🔴 E163.7 刀三：旧 AuthWallCard 退役，统一走全局登录门 */}
        </div>
      </div>
    );
  }
  // Stripe paywall — logged in but not paid
  // 🎯 明牌流：先弹价格，用户愿意付费才登录
  // ── 付费墙：优先显示（无论登录状态）──
  // ✦ E162.5-刀四（主公军令 2026-12-03）：「重置全部沙盒测试态」——已解锁态常驻（右下悬浮，仅 testerMode）。
  //    与付费墙态微控件同一清场清单（本地会话键/归档槽/灵宠档＋服务端 reset-purchase：月报/年报/单次/今日塔罗＋名单）。
  const sandboxResetAll = async () => {
    resetSandboxSession();
    e1635ClearAccountSnapshot(); // 🔒 E163.5 刀二：沙盒复位同步清账号语种锁快照（服务端锁行由 reset-purchase 清）
    try { sessionStorage.removeItem(ROMANCE_SESSION_UNLOCK_KEY); } catch (_) { /* noop */ }
    try { clearSessionScenes(sessionStorage); } catch (_) { /* noop */ }
    try { localStorage.removeItem(FAMILIAR_LS_KEY); } catch (_) { /* noop */ }
    for (const _s of COMPAT_SCENES) { try { sessionStorage.removeItem(sceneArchiveKey(_s)); localStorage.removeItem(sceneArchiveKey(_s)); } catch (_) { /* noop */ } }
    for (const _k of ['ks_e158_report_archive', 'ks_compat_report_tarot', 'ks_e158_focus_panel', 'ks_e160_paid_kind', 'ks_payment_success', 'ks_paid_report_type']) { try { sessionStorage.removeItem(_k); } catch (_) { /* noop */ } }
    try { e162ClearDirtyKeys(sessionStorage); e162ClearDirtyKeys(localStorage); } catch (_) { /* noop */ }
    try {
      const { data: { session: _e1625rs } } = await supabase.auth.getSession();
      if (_e1625rs?.access_token) {
        await fetch('/api/sandbox/reset-purchase', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${_e1625rs.access_token}` }, body: '{}' });
      }
    } catch (_) { /* live 态端点不存在/网络失败 ⇒ 不阻断本地清场 */ }
    window.location.reload();
  };
  // 🔴 E85-①（主公军令 2026-10-24）：当次测算会话未解锁（sessionUnlocked=false）⇒
  //    /result 底部 100% 呈现 $4.99 付费墙——账号级旧权益（paidStatus=true）不得跨次白送，
  //    严禁出现「跳过付费墙直接出报告」与孤立「生成 AI 洞察」按钮。
  // 🔴 E86-③：本分支已在 AuthWall 之后（登录门优先——未登录点击「立即解锁」的合法承接位）。
  if (showPaywall || !sessionUnlocked) {
    return (
      <div className="ai-insight ai-insight-dark">
        {/* 🧹 E133（主公军令 2026-11-10 刀二）：孤立的「🔮 ✨ AI 深度洞察」标牌行整行退役
            ——紫水晶球 🔮 左置并入 PaywallCard 主标题（🔮 解锁你们的灵魂密码），
            与财富模块付费墙版式镜像对称（付费卡上方零多余标牌）。 */}
        {/* 🐾 E133 刀一：灵宠拦截 Toast（未付费点灵宠卡 ⇒ 引导解锁，5s 自动消隐） */}
        {familiarToast && (
          <div style={{ marginBottom: '14px', padding: '10px 14px', borderRadius: '10px', background: 'rgba(212,175,55,0.12)', border: '1px solid rgba(212,175,55,0.4)', color: '#D4AF37', fontSize: '12px', fontWeight: 600, textAlign: 'center' }}>
            {familiarToast}
          </div>
        )}
        {/* 🐾 E133 刀一：「为你孵化专属灵宠」前置嵌入付费卡正上方（四宫格下方区域）——
            未付费全卡上锁（E48 门禁：点击拦截 ⇒ Toast + 平滑滚动至 $4.99 主按钮）；
            E34 D5 白名单纪律：须有真实出生城市（c1）才挂载，缺 c1 ⇒ 不挂载零伪造坐标。
            容器 margin 0 -18px 抵消 .ai-insight 内边距 ⇒ 左右外沿与「重新测算」按钮齐平。 */}
        {c1 && (
          <div style={{ margin: '0 -18px 16px' }}>
            <FamiliarPicker
              birthDate={d1}
              birthTime={t1 || ''}
              lat={c1.lat}
              lon={c1.lon}
              tz={c1.tz}
              locked={true}
              onLockedTap={handleFamiliarLockedTap}
            />
          </div>
        )}
        {/* 💠 E133 刀三：付费卡容器左右拉伸与「重新测算」按钮两端齐平——外层
            margin 0 -18px 抵消 .ai-insight 内边距（PaywallCard 自身 width:100%），
            390/1440 双视口两侧呼吸留白对称一致。 */}
        {/* 🤝 E159-刀一（主公军令 2026-11-27）：付费墙态切换条——切到未解锁场景即落该场景专属付费墙；
            已解锁场景可随时切回（绝不串用其他场景报告/塔罗）；生成中禁切（防旧场景流串台）。 */}
        {onSceneChange && (
          <div data-testid="e159-scene-switch-paywall" style={{ margin: '0 0 14px', padding: '12px', borderRadius: '16px', border: '1px solid rgba(212,175,55,.3)', background: 'rgba(13,13,26,.45)', display: 'flex', flexDirection: 'column', gap: '8px', alignItems: 'center' }}>
            <span style={{ fontSize: '12px', letterSpacing: '.08em', color: '#F0D060', fontWeight: 600, overflowWrap: 'anywhere' }}>{resT(lang, 'scene_switch')}</span>
            <E156ScenePills lang={lang} value={e156Scene} onChange={(s) => { if (s !== e156Scene && !loading && !reportLoading) onSceneChange(s); }} testId="e156-pills-paywall" />
          </div>
        )}
        <div ref={compatPaywallRef} style={{ position: 'relative', borderRadius: '22px', overflow: 'visible', margin: '0 -18px 20px' }}>
          <div style={{
            filter: 'blur(6px)', opacity: 0.55, padding: '24px 18px',
            background: 'linear-gradient(135deg, rgba(129,216,208,0.08) 0%, rgba(168,85,247,0.06) 100%)', borderRadius: '22px',
            border: '1px solid rgba(129,216,208,0.15)',
            position: 'absolute', inset: 0,
          }}>
            <p style={{ fontSize: '14px', lineHeight: 1.8, color: 'rgba(200,200,240,0.9)', fontWeight: 500 }}>{TXT.blurredPreview[lang] || TXT.blurredPreview.en}
            </p>
          </div>
          <div
            data-testid="e1636-paywall-stack"
            style={{
              position: 'relative', zIndex: 1,
              display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
              padding: '20px 0',
            }}>
            {/* 🔴 E163.6（主公军令 2026-12-06）：本容器恒为纵向堆叠 —— 付费墙主卡在上、语种锁提示条在其正下方居中；
                严禁移除 flexDirection: 'column'（E163.5 加入提示条后横向 flex 曾把主卡挤压成左半宽、提示条并排右侧；
                几何闸门见 audit-e1635 E163.6-19 与 scripts/e1636-verify.mjs G1～G8） */}
            <PaywallCard lang={lang} loading={loading} activePlan={activePurchasePlan} onPurchase={handlePurchase} scene={e156Scene} />
            <E1635PrepayNotice lang={lang} /> {/* 🔒 E163.5 刀二：付费前明示（语种永久锁预告，支付按钮下方） */}
          </div>
          {/* 🧪 E138-刀三（主公军令 2026-11-13）：「🔄 重置沙盒演练」白名单专属微控件 ——
              仅 testerMode（服务端 tester-status 真值）时渲染；普通用户 DOM 零渲染零泄漏。
              点击 ⇒ 清 wealth/romance 两象会话态（romance 兼清 E85 键）＋刷新 ⇒
              双模块付费墙全数恢复，供总监反复演练全链沙盒闭环。 */}
          {testerMode && (
            <button
              data-testid="sandbox-tester-reset"
              onClick={async () => {
                resetSandboxSession();
                e1635ClearAccountSnapshot(); // 🔒 E163.5 刀二：沙盒复位同步清账号语种锁快照
                try { sessionStorage.removeItem(ROMANCE_SESSION_UNLOCK_KEY); } catch (_) { /* noop */ }
                try { clearSessionScenes(sessionStorage); } catch (_) { /* noop */ } // 🤝 E159-刀一: 场景解锁键/购买场景键一并清
                // 🏆 E140（主公军令 2026-11-15）: 重置联动清灵宠档 —— 「本轮演练灵宠
                //    状态」与沙盒解锁态同步清空（军令口径：初始未解锁态＝灵宠亦回未
                //    认领），供总监下一轮全链复测；iOS 无痕兜底不阻断刷新。
                try { localStorage.removeItem(FAMILIAR_LS_KEY); } catch (_) { /* noop */ }
                // 🤝 E160-刀二（主公军令 2026-11-29）：重置升级——三场景月/年报归档槽＋报告缓存＋付讫信号一并清（两存储）
                for (const _s of COMPAT_SCENES) { try { sessionStorage.removeItem(sceneArchiveKey(_s)); localStorage.removeItem(sceneArchiveKey(_s)); } catch (_) { /* noop */ } }
                for (const _k of ['ks_e158_report_archive', 'ks_compat_report_tarot', 'ks_e158_focus_panel', 'ks_e160_paid_kind', 'ks_payment_success', 'ks_paid_report_type']) { try { sessionStorage.removeItem(_k); } catch (_) { /* noop */ } }
                // 🛍️ E162-刀一：历史脏解锁键清单（E162_DIRTY_STORAGE_KEYS 真源）两存储一并清
                try { e162ClearDirtyKeys(sessionStorage); e162ClearDirtyKeys(localStorage); } catch (_) { /* noop */ }
                // 🤝 E160-刀二：再清服务端账号级权益（单次/月报/年报/今日塔罗＋各名单）⇒ 三场景复位 100% 一致
                //   （E159 旧版只清本地 ⇒ 服务端仍判「月/年报已购」脏态）。
                try {
                  const { data: { session: _e160rs } } = await supabase.auth.getSession();
                  if (_e160rs?.access_token) {
                    await fetch('/api/sandbox/reset-purchase', {
                      method: 'POST',
                      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${_e160rs.access_token}` },
                      body: '{}',
                    });
                  }
                } catch (_) { /* live 态端点不存在/网络失败 ⇒ 不阻断本地清场 */ }
                window.location.reload();
              }}
              style={{
                display: 'block', margin: '0 auto 10px', padding: '8px 18px',
                borderRadius: '999px', border: '1px solid rgba(129,216,208,0.45)',
                background: 'rgba(129,216,208,0.08)', color: '#81D8D0',
                fontSize: '12px', fontWeight: 600, cursor: 'pointer', whiteSpace: 'normal', lineHeight: 1.6,
              }}
            >
              {L_SANDBOX_TESTER_RESET[lang] || L_SANDBOX_TESTER_RESET.en}
            </button>
          )}
        </div>
        {/* 🃏 E148-刀三（主公军令 2026-11-19）：今日塔罗 $1.99 独立查看面——付费墙态
            挂载（权益判定全权在服务端：未购 ⇒ 购买按钮；已购/会员 ⇒ 直接呈牌）。
            🔴 挂载条件＝真实出生城市在场（E34 D5 白名单同律，缺 c1 不挂载零伪造坐标）；
            🔴 签名与购买请求同源同形（wealthChartSigOf 同一表达式——防付讫后 402 死锁）。 */}
        {c1 && (
          <TarotDailyCard
            lang={lang}
            accessToken={currentAccessToken}
            birthDate={d1}
            birthTime={t1 || ''}
            lat={c1.lat}
            lon={c1.lon}
            tz={c1.tz}
            onPurchase={handlePurchase}
            scene={e156Scene}
            partnerBirthDate={d2}
            // ✦ E158-刀二：$4.99 未解锁 ⇒ 门禁（置灰＋🔒＋tarot_gate_hint；零探测零请求）
            gate={{ hint: resT(lang, 'tarot_gate_hint') }}
          />
        )}
      </div>
    );
  }
  // Logged in — show button or result
  return (
    <div className="ai-insight">
      <h3>✨ {TXT.aiTitle[lang] || TXT.aiTitle.en}</h3>
      {/* 🔴 E85-①（主公军令 2026-10-24）：孤立「✨ 生成 AI 洞察」按钮废除——未付费时付费墙
          100% 呈现（上面分支拦截），本按钮仅作「当次已解锁＋洞察缺场（网络失败等）」的
          合法重试入口；正常流＝支付返回自动流式揭晓，无需手点。 */}
      {sessionUnlocked && !insight && !loading && !error && (
        /* 💠 E105-刀三（主公军令 2026-10-30）：付讫→报告 Hydrate 的 200~400ms 窗口
           深空黑金 Shimmer 骨架屏承接（minHeight 预留 ⇒ CLS=0 平滑衔接）；
           重试按钮保留于骨架屏之后（网络失败等的合法重入口，E85-① 契约不动） */
        <SkeletonMountGuard />
      )}
      {/* 🤝 E161-刀五（主公军令 2026-12-02）：仅接口非 2xx / 断网 / 超时落 failed 态 ⇒ 隐藏加载态、温和提示＋兜底重试键
          （重试重置单飞锁）。已付费未成稿的正常流由上方 E159 效应零点击自动生成，不再出现阻塞的「生成 AI 洞察」前置按钮。 */}
      {sessionUnlocked && !insight && !loading && error && (
        <div data-testid="e161-autogen-failed" role="status" lang={lang} style={{ padding: '14px 16px', borderRadius: '14px', border: '1px solid rgba(212,175,55,.35)', background: 'rgba(13,13,26,.55)', textAlign: 'center' }}>
          {e180Transient && <p style={{ margin: 0, color: '#E9D8A6', fontSize: '13px', lineHeight: 1.55, overflowWrap: 'anywhere' }}>{autoGenT(lang, 'auto_gen_error_hint')}</p>}
          <p data-testid="e161-autogen-error-detail" style={{ margin: '6px 0 0', color: '#ff6b6b', fontSize: '12px', opacity: .85, overflowWrap: 'anywhere' }}>{error}</p>
        </div>
      )}
      {sessionUnlocked && !insight && !loading && error && (
        e180Transient && <button
          data-testid="e161-autogen-retry"
          onClick={() => { insightLockRef.current = false; e161InflightRef.current = ''; triggerInsight(); }}
          style={{
            width: '100%', marginTop: '12px', padding: '14px 24px', borderRadius: '12px', border: 'none',
            background: 'linear-gradient(135deg, #D4AF37 0%, #B8860B 100%)',
            color: '#fff', fontSize: '15px', fontWeight: 700, cursor: 'pointer',
            transition: 'all 0.3s ease', boxShadow: '0 4px 20px rgba(212,175,55,0.3)', overflowWrap: 'anywhere',
          }}
        >
          ✨ {autoGenT(lang, 'auto_gen_retry_btn')}
        </button>
      )}
      {loading && (
        <div className="golden-transition" data-testid="e161-autogen-loading">
          <div className="golden-orb" />
          <div className="golden-title">{autoGenT(lang, 'auto_gen_resonance')}</div>
          <div className="golden-dots"><span /><span /><span /></div>
          <div className="golden-subtitle">{lang === 'zh' ? 'AI 正在深度解读你们的星盘…' : lang === 'en' ? 'AI is reading your cosmic connection…' : lang === 'es' ? 'AI está leyendo su conexión cósmica…' : lang === 'fr' ? "L'IA lit votre connexion cosmique…" : lang === 'th' ? 'AI กำลังอ่านการเชื่อมต่อทางจักรวาลของคุณ…' : 'AI đang giải mã kết nối vũ trụ của bạn…'}</div>
        </div>
      )}
      {/* 🤝 E161-刀五：failed 态提示＋重试键在上方（e161-autogen-failed / e161-autogen-retry，含真因明细）；旧裸红字行退役 */}
      {insight && (
        /* ✦ E84（主公军令 2026-10-22）：AI 洞察高定排版——分级段落＋金句高亮框：
           【】开头段＝金句铭牌（金框高亮），其余段落香槟白左对齐、行距 1.75 呼吸感。 */
        <div className="insight-result">
          {/* 💎 E133-ROMANCE-PAYWALL-PARITY 刀四（主公军令 2026-11-10）：一次性姻缘深度报告
              暗金金属框——付讫（per-session 解锁）后 AI 洞察全文＋实时塔罗在此金属框内
              自动流式揭晓，质感与财富模块 SacredYearlyReportBox（曜黑渐变＋钛金描边）
              同族同源；金卡导出/灵宠认领/生日年鉴保持框外独立模块（E85 纯净结构顺序零变）。 */}
          {/* ✦ E158-刀七（主公军令 2026-11-26）：单活手风琴——单次深度报告区（金属框＋场景切换＋坐标卡＋
              合规声明＋金卡导出＋灵宠认领）整体入折；收起态＝黑金折叠条，重开零请求零重复计费。 */}
          {/* ✦ E162-刀二：深报尚无成稿（生成中/付费墙/failed）⇒ once 区不可折叠为「重温」条；有成稿且 'none' ⇒ 折叠 */}
          <E158Fold id="once" active={e158Panel === 'once' || !insight} onReopen={() => e158Reopen('once')} title={e189OnceParts[0]} reopenLabel={e158ReopenParts[1]} unlockedLabel={e189OnceParts[1]} lang={lang}>
          <div data-testid="compat-once-metal-frame" style={{
            marginTop: '4px', padding: '20px 16px', borderRadius: '22px',
            background: 'linear-gradient(170deg, #0e1028 0%, #0a0c1e 40%, #0D0D1A 100%)',
            border: '2px solid rgba(212,175,55,0.45)',
            boxShadow: '0 0 80px rgba(129,216,208,0.06), 0 0 40px rgba(26,31,75,0.4), 0 20px 60px rgba(0,0,0,0.6)',
          }}>
          {insight.split('\n\n').map((para, i) => {
            const trimmed = para.trim();
            // 🤝 E161.5-刀四：情爱深报四章节标题行（六语字典逐字识别；容错「第一章 ·」序号前缀）⇒ 章节标题样式
            //   容错：模型偶发标题后单换行（与正文同段）⇒ 首行为章节标题即拆出独立 h4，余文按原分级排版
            const _e1615Lines = para.split('\n');
            const _e1615Head = romanceSectionIndex(trimmed, lang);
            const _e1615Sec = _e1615Head >= 0 ? _e1615Head : (_e1615Lines.length > 1 ? romanceSectionIndex(_e1615Lines[0], lang) : -1);
            if (_e1615Sec >= 0) {
              const _e1615Body = _e1615Head >= 0 ? '' : _e1615Lines.slice(1).join('\n').trim();
              return (
                <React.Fragment key={i}>
                  <h4 className="ks-romance-sec" data-testid={'e1615-romance-sec-' + (_e1615Sec + 1)}>{(_e1615Head >= 0 ? trimmed : _e1615Lines[0]).trim()}</h4>
                  {_e1615Body ? <p>{_e1615Body}</p> : null}
                </React.Fragment>
              );
            }
            if (/^【.+】$/.test(trimmed) || /^【/.test(trimmed)) {
              return <p key={i} className="ks-insight-quote">{para}</p>;
            }
            if (trimmed.startsWith('✦') || trimmed.startsWith('✨') || trimmed.startsWith('🌟')) {
              return <p key={i} className="ks-insight-highlight">{para}</p>;
            }
            return <p key={i}>{para}</p>;
          })}
          {tarotCard && (
            /* ✦ E84（主公军令 2026-10-22）：塔罗牌卡面精修——🌍 emoji 裸奔退役，
               暗金铭牌框（.ks-tarot-frame）＋微光悬浮动效＋正逆位旋转；正逆位文案取
               tarot.ts 六语真源 orientation（原硬编码英文 Upright/Reversed 退役）。 */
            <div className="ks-tarot-frame">
              <div className="ks-tarot-glyph" style={{ transform: tarotCard.isReversed ? 'rotate(180deg)' : 'none' }}>{tarotCard.emoji}</div>
              <div className="ks-tarot-name">{tarotCard.name}<span className="ks-tarot-orient"> · {tarotCard.orientation}</span></div>
              {/* 🩹 E167.1：长期底牌角标——与下方「今日塔罗」（流日牌）分层，免误读为互相矛盾 */}
              <TarotLayerBadge kind="anchor" lang={lang} />
            </div>
          )}
          {tarotLine && (
            /* ✦ E87-①（主公军令 2026-10-25）：解读行内 opacity:0.85 压暗样式退役，
               改挂 .ks-tarot-line——与上方报告正文同一亮度令牌单源。 */
            <p className="ks-tarot-line">{tarotLine}</p>
          )}
          </div>{/* end 💎 E133 刀四 一次性姻缘深度报告金属框 */}
          {/* 🤝 E156（主公军令 2026-11-25）：解锁后原地切换关系坐标——同一对双人信息一次解锁三场景，
              切换＝按新场景重生报告（同一权益位，不二次收费；零新页面、零独立对话窗）。 */}
          {insight && onSceneChange && (
            <div data-testid="e156-scene-switch" style={{ marginTop: '14px', padding: '12px', borderRadius: '16px', border: '1px solid rgba(212,175,55,.3)', background: 'rgba(13,13,26,.45)', display: 'flex', flexDirection: 'column', gap: '8px', alignItems: 'center' }}>
              <span style={{ fontSize: '12px', letterSpacing: '.08em', color: '#F0D060', fontWeight: 600, overflowWrap: 'anywhere' }}>{resT(lang, 'scene_switch')}</span>
              <E156ScenePills lang={lang} value={e156Scene} onChange={(s) => { if (s !== e156Scene && !reportLoading) onSceneChange(s); }} testId="e156-pills-result" />
            </div>
          )}
          {/* 🤝 E156：幸福坐标卡（三场景报告底部；预览＋单一保存/分享按钮；二维码恒指首页） */}
          {insight && (
            <div style={{ marginTop: '14px' }}>
              <HappinessCard payload={e156CardPayload} lang={lang} fileStem={`kindredsouls-${e156Scene}-card`} mount="result" />
              {/* ⚖️ E157：合规定位声明——幸福坐标卡区块下方常驻（三场景报告页尾） */}
              <p className="ks-compliance-note" data-testid="e157-disclaimer-result" lang={lang}>{resT(lang, 'compliance_disclaimer_short')}</p>
            </div>
          )}
          {/* 🏆 E105-刀二（主公军令 2026-10-30）：深空黑金命盘金卡纯前端离线导出
              （Canvas 375×667×dpr3；桌面 a download 落盘／移动端长按保存弹层；
              金句决策树＝塔罗主牌命中→八字三合兜底，零异步） */}
          {insight && (
            /* 🏆 E105-刀二→E106-刀一（主公军令 2026-10-30）：深空黑金命盘金卡纯前端离线导出
                （Canvas 375×667×dpr3；桌面 a download 落盘／移动端长按保存弹层）。
                🔴 E106-刀一：payload 改结构化真值装配——干支对称矩阵（computeCardPillars/
                formatPillarRows，与报告显示同口径）＋格局徽记（deriveCardTrine）＋六爻卦名
                卦序与线谱（parseIchingHeadline/composeHexCardLabel/hexLinePattern）——
                旧调试串直通通道物理拔除（主公核验截图①病根）。 */
            <GoldCardExporter
              locale={lang}
              // ✦ E158-刀三④：更名「保存 / 分享幸福坐标卡」——幸福坐标卡一键高清 PNG＋原生分享（星语灵犀卡同交互）
              share={{ payload: e156CardPayload, fileStem: `kindredsouls-${e156Scene}-card`, title: String(e156CardPayload.cardTitle || 'KindredSouls') }}
              ctaLabel={resT(lang, 'btn_save_share_card')}
              payload={{
                locale: lang,
                cardId: tarotCard ? tarotCard.id : null,
                isReversed: tarotCard ? tarotCard.isReversed : false,
                tarotName: tarotCard ? tarotCard.name : '',
                tarotOrientation: tarotCard ? tarotCard.orientation : '',
                pillarRows: formatPillarRows(lang, computeCardPillars(d1, d2) || { a: [], b: [] }),
                trineBadge: deriveCardTrine(lang, computeCardPillars(d1, d2) || { a: [], b: [] }).badge,
                hexLabel: (() => {
                  const h = parseIchingHeadline(iching);
                  return h ? composeHexCardLabel(lang, h) : '';
                })(),
                hexLines: (() => {
                  const h = parseIchingHeadline(iching);
                  return h ? hexLinePattern(h.lower, h.upper) : null;
                })(),
                overall,
                d1,
                d2,
              }}
            />
          )}
          {/* 🐾 E85-③/④（主公军令 2026-10-24）：付费揭晓区纯净结构之二 —— 🐾 认领专属灵宠卡
              （原挂在合盘报告交付后，随合盘退役提升为 AI 洞察直后的独立板块；
               🔴 E34 D5 白名单纪律不变：须有真实出生城市才挂载，缺 c1 ⇒ 不挂载零伪造坐标） */}
          {insight && c1 && (
            <AdoptFamiliarCTA
              birthDate={d1}
              birthTime={t1 || ''}
              lat={c1.lat}
              lon={c1.lon}
              tz={c1.tz}
              lang={lang}
              familiarLine="romance"
            />
          )}
          </E158Fold>
          {/* ✦ E162-刀五（主公军令 2026-12-03）：关系星轨年鉴（原 E85 宇宙生日年鉴；蛋糕图标 → ✦ 暗金星标）——
              月报归全站月卡（$19.99/月）、年报归 VIP 年度全通（$119.99/年）；月卡点年报 ⇒ annual_vip_only_hint 优雅引导升级。
              已购/会员点击＝生成（零重复计费），未购点击＝购买（沙盒收银台/Stripe 同链）。
              🧹 合盘张量画布（CompatReportCanvas）与推演进度卡（SynastryProgress）渲染退役，月报/年报交付＝纯文本段落呈现。 */}
          {insight && (
            <div className="ks-glass-card" style={{ marginTop: '20px', padding: '16px' }} data-testid="e158-almanac">
              <div className="ks-e162-copy" data-testid="e162-almanac-title" style={{ fontSize: '13px', color: 'var(--ks-text-gold, #F5D08A)', fontWeight: 700, marginBottom: '8px', overflowWrap: 'anywhere' }}>
                ✦ {e162T('almanac_card_title', lang)}
              </div>
              <div className="ks-e162-copy" style={{ fontSize: '11px', color: '#E9D8A6', marginBottom: '8px', lineHeight: 1.5 }}>
                {/* ✦ E162-刀五（主公军令 2026-12-03）：年鉴卡改名「关系星轨年鉴」（almanac_card_title/subtitle 六语字典真源）；
                    副标题去单盘返照语系（E141 纯净锁沿袭：th/vi 零英文残留） */}
                <span className="ks-e162-copy">{e162T('almanac_card_subtitle', lang)}</span>
              </div>
              {/* 📅 月报按钮：E87-②（主公军令 2026-10-25）——账号级权益旁路退役
                  （曾致未付直调生成接口被后端按当次权益判定拒绝、报「生成报告失败」）。
                  点击一律先走购买链：沙盒收银台/already_paid 由 handlePurchaseWithToken
                  统一收口，付讫回场经 ks_paid_report_type 自动生成对应报告。 */}
              <button
                onClick={() => { if (e158AlmanacClick('monthly')) return; handlePurchase('kindred_pass_monthly'); }} // ✦ E162-刀一：月报归全站月卡
                disabled={!!reportLoading}
                style={{ display: 'block', width: '100%', marginBottom: '8px', padding: '10px 14px', borderRadius: '8px', border: '1px solid rgba(212,175,55,0.4)', background: reportLoading ? '#444' : 'rgba(212,175,55,0.1)', color: '#D4AF37', fontSize: '13px', fontWeight: 700, cursor: reportLoading ? 'not-allowed' : 'pointer' }}
              >
                {reportLoading === 'monthly' ? '⏳...' : (e159OwnedLabel('monthly') || (e162Member ? resReportTitle(lang, e156Scene, 'monthly') : (e162SkuTitle('kindred_pass_monthly', lang) || 'Kindred Pass Monthly · $19.99/mo')))}
              </button>
              {/* 👑 年报按钮：E87-② 同令——购买先行，付讫回场自动生成年报 */}
              <button
                onClick={() => { if (e158AlmanacClick('yearly')) return; handlePurchase('kindred_vip_annual'); }} // ✦ E162-刀一：年报归 VIP（月卡 ⇒ 优雅引导升级）
                disabled={!!reportLoading}
                style={{ display: 'block', width: '100%', padding: '10px 12px', borderRadius: '8px', border: '1px solid rgba(192,132,252,0.45)', background: reportLoading ? '#444' : 'rgba(192,132,252,0.1)', color: '#D8B4FE', fontSize: '12.5px', lineHeight: 1.5, textWrap: 'balance', fontWeight: 700, cursor: reportLoading ? 'not-allowed' : 'pointer' }}
              >
                {/* ✦ E189（主公军令 2026-12-28）：升级提示防孤字落行——行高/均衡折行＋数字与单位不换行空格（'5 折' ⇒ '5\u00A0折'）；语义文案、跳转、SKU 零改动 */}
                {reportLoading === 'yearly' ? '⏳...' : (e159OwnedLabel('yearly') || (e162Vip ? resReportTitle(lang, e156Scene, 'yearly') : (e162Pass ? e189GlueNumberUnit(e162T('annual_vip_only_hint', lang)) : (e162SkuTitle('kindred_vip_annual', lang) || 'VIP Annual All-Access · $119.99/yr'))))}
              </button>
              {/* ✦ E162-刀五：缘分年报 12 个月封卷——有效期内同 (pairFingerprint+scene) 命中原卷秒开（AI 0 · 配额 0 · 逐字）；距 period_end ≤30 天且 VIP 有效 ⇒ 续卷入口 */}
              {e162Seal && (
                <div data-testid="e162-annual-sealed" lang={lang} className="ks-e162-copy" style={{ marginTop: '10px', padding: '10px 12px', borderRadius: '12px', border: '1px solid rgba(212,175,55,.35)', background: 'rgba(212,175,55,.06)', fontSize: '12px', color: '#E9D8A6', lineHeight: 1.55, overflowWrap: 'anywhere' }}>
                  ✦ {e162T('annual_sealed_banner', lang)}
                  {e162Seal.renewEligible && (
                    <button
                      type="button"
                      data-testid="e162-annual-renew"
                      disabled={!!reportLoading}
                      onClick={() => generateReport('yearly', true)}
                      style={{ display: 'block', width: '100%', marginTop: '8px', padding: '10px 14px', borderRadius: '10px', border: '1px solid rgba(212,175,55,.6)', background: 'linear-gradient(135deg, #D4AF37 0%, #B8860B 100%)', color: '#fff', fontSize: '13px', fontWeight: 700, cursor: reportLoading ? 'not-allowed' : 'pointer', whiteSpace: 'normal', overflowWrap: 'anywhere' }}
                    >
                      ✨ {e162SealRenewLabel(lang)}
                    </button>
                  )}
                </div>
              )}
              {/* 🛠️ E170.8（主公军令 2026-12-15 · A2）：已订阅会员（月卡 / VIP）⇒「管理订阅」入口（Stripe 官方门户，整页跳转）
                  ✦ E171.3：显隐收紧为 e1713ShowManage（已登录 ∧ 有效周期性订阅 ∧ 非付费墙态）；组件内再做登录/订阅双兜底 */}
              {e1713ShowManage && <ManageSubscriptionButton lang={lang} plans={paidPlansLocal} />}
              {/* ✦ E158-刀七：场景月/年报收起态——黑金折叠条（全文已在本页生成 ⇒ 点击原地重开，零请求零重复计费） */}
              {(['monthly', 'yearly'] as const).filter((k) => k !== e158ReportKind && e158Archived[k]).map((k) => (
                <button key={k} type="button" className="ks-e158-bar" lang={lang} data-testid={`e158-bar-${k}`} onClick={() => e158Reopen(k)} aria-expanded="false">
                  <span className="ks-e158-bar-title">✦ {resReportTitle(lang, e156Scene, k)} · <span className="ks-e158-bar-unlocked">{e158ReopenParts[0]}</span></span>
                  <span className="ks-e158-bar-reopen">{e158ReopenParts[1]}</span>
                </button>
              ))}
              {reportText && e158Panel !== e158ReportKind && (
                <button type="button" className="ks-e158-bar" lang={lang} data-testid={`e158-bar-${e158ReportKind}`} onClick={() => e158Reopen(e158ReportKind)} aria-expanded="false">
                  <span className="ks-e158-bar-title">✦ {resReportTitle(lang, e156Scene, e158ReportKind)} · <span className="ks-e158-bar-unlocked">{e158ReopenParts[0]}</span></span>
                  <span className="ks-e158-bar-reopen">{e158ReopenParts[1]}</span>
                </button>
              )}
              <div data-testid="e158-fold-report" style={e158Panel === e158ReportKind ? undefined : { display: 'none' }}>
              {reportText && !e161ReportFailed && (
                /* 🔴 E88-②（主公军令 2026-10-26）：黑金长卷渲染容器——
                   · 章节头（第X章/Chapter N 六语形态）＝金标题铭牌（.ks-report-chapter）；
                   · 正文段＝香槟白（.ks-report-para）；
                   · 打字机渐进：逐段揭示（revealedParas），进行中尾部缀 ✦ 光标；
                   · 超长内容自持滚动槽。
                   🔴 E90-③：容器升级财富同款金属框。
                   🔴 E91-②/③（主公军令 2026-10-25）：底色与光效逐字对齐财富正文真源
                   SacredYearlyReportBox（曜黑渐变）；滑轨改 .ks-report-scroll 自带
                   ::-webkit-scrollbar 逐字克隆 Sacred .dark-scrollbar（V257 封仓规格）——
                   celestial-scrollbar 并挂退役（两套规格打架根因）。规格全在 App.css。 */
                <div className="ks-report-scroll" data-testid="compat-report-scroll" ref={compatScrollRef}>
                  {reportParas
                    .slice(0, reportTyping ? revealedParas : reportParas.length)
                    .map((para, i) => {
                      const isChapterHead = /^(第[一二三四五六七八九十]+章|Chapter\s+\d|Cap[íi]tulo\s+\d|Chapitre\s+\d|บทที่\s+\d|Chương\s+\d)/.test(para);
                      return isChapterHead
                        ? <p key={i} className="ks-report-chapter">{para}</p>
                        : <p key={i} className="ks-report-para">{para}</p>;
                    })}
                  {reportTyping && <p className="ks-report-cursor" aria-hidden="true">✦ …</p>}
                  {/* 🆕 E143-刀四（军令 2026-11-17）：StarlightWatermark 星光金丝雀
                      水印——报告长卷渲染尾部版权签名槽位植入零宽字符序列（\u200B
                      \u200C\u200D 固定编码）；组件层独立挂载（打字机完成后落位），
                      严禁污染底层算法函数原始返回值（防误伤铁律 2）。视觉零占位。 */}
                  {!reportTyping && reportParas.length > 0 && (
                    <div
                      className="ks-report-watermark"
                      data-testid="starlight-watermark-romance"
                      aria-hidden="true"
                      style={{ height: 0, overflow: 'hidden', fontSize: 0, lineHeight: 0 }}
                    >
                      {'\u200B\u200C\u200D'}
                    </div>
                  )}
                </div>
              )}
              {/* 🤝 E161-刀五：月报/年报 failed 态 ⇒ 隐藏加载态、温和提示＋重试键（重试＝重新走同档生成，权益已落定零重复计费） */}
              {e161ReportFailed && (
                <div data-testid="e161-report-failed" role="status" lang={lang} style={{ padding: '14px 14px', borderRadius: '14px', border: '1px solid rgba(212,175,55,.35)', background: 'rgba(13,13,26,.55)', textAlign: 'center' }}>
                  <p style={{ margin: 0, color: '#E9D8A6', fontSize: '13px', lineHeight: 1.55, overflowWrap: 'anywhere' }}>{autoGenT(lang, 'auto_gen_error_hint')}</p>
                  <button
                    type="button"
                    data-testid="e161-report-retry"
                    onClick={() => generateReport(e161ReportFailed)}
                    disabled={!!reportLoading}
                    style={{ marginTop: '12px', width: '100%', padding: '12px 20px', borderRadius: '12px', border: 'none', background: 'linear-gradient(135deg, #D4AF37 0%, #B8860B 100%)', color: '#fff', fontSize: '14px', fontWeight: 700, cursor: reportLoading ? 'not-allowed' : 'pointer', opacity: reportLoading ? .6 : 1, overflowWrap: 'anywhere' }}
                  >
                    ✨ {autoGenT(lang, 'auto_gen_retry_btn')}
                  </button>
                </div>
              )}
              </div>
            </div>
          )}
          {/* 🆕 E145-刀四（军令 2026-11-19）：灵魂成长年鉴卡（姻缘模块）——
              🛠️ E171.2（主公军令 2026-12-17）：权益判定走 soulChronicleEntitlement 纯核——
              现役 VIP 年度全通 ⇒ 双模块放行；现役月卡连续订阅满 6 个月 ⇒ 双模块；
              退役旧年报 / 旧年卡键仅只读兼容。锁定态 CTA 恒走 handlePurchase('kindred_vip_annual')
              既有付费漏斗（登录门 / 沙盒收银台 / Stripe 单源；严禁 window.open）。
              前端本地排版导出（Blob HTML）；六语自容零 i18n 键扰动；零价格字眼。 */}
          {insight && (
            <SoulChronicleCard
              module="romance"
              lang={lang}
              paidPlans={paidPlansLocal}
              summaryLines={[String(d1 || '').slice(0, 10)]}
              onUpgrade={() => handlePurchase('kindred_vip_annual')}
            />
          )}
          {/* 🃏 E148-刀三（主公军令 2026-11-19）：今日塔罗 $1.99 独立查看面——解锁态
              挂载（与上方付费墙态同一组件同一 props；挂载条件＝真实出生城市在场）。 */}
          {c1 && (
            <TarotDailyCard
              lang={lang}
              accessToken={currentAccessToken}
              birthDate={d1}
              birthTime={t1 || ''}
              lat={c1.lat}
              lon={c1.lon}
              tz={c1.tz}
              onPurchase={(plan) => { try { sessionStorage.setItem('ks_e158_focus_panel', 'tarot'); sessionStorage.setItem('ks_e160_paid_kind', 'tarot'); } catch { /* 无痕模式 */ } handlePurchase(plan); }}
              scene={e156Scene}
              partnerBirthDate={d2}
              onPhaseChange={(p) => setE158TarotDone(p === 'done')}
              // ✦ E158-刀七：已呈牌且他区抢焦点 ⇒ 黑金折叠条（✦ 今日塔罗 · 牌名 · 正/逆位 · 已解锁）
              accordion={{ collapsed: e158Panel !== 'tarot', onReopen: () => e158Reopen('tarot'), reopenLabel: e158ReopenParts[1] }}
            />
          )}
          {/* 🔴 E91-①（主公军令 2026-10-25）：「退出登录」按钮退役——
             黑屏根因＝handleLogout 清数据后 reload ⇒ result 为空 ⇒ 渲染空白页；
             退出登录归属全局个人中心，绝不出现在交付长卷（军令逐字）。
             「重新测算」back-btn 链路已核验合规（清缓存＋平滑回表单）。 */}
          {/* 🧹 E106-刀二（主公军令 2026-10-30）：E105 伴读共鸣状态机挂载位整体拔除——
              主公钦定全站交互收拢铁律：所有交流/专业解答/互动信息全部归首页与选定
              灵宠互动（唯一互动窗口＝首页 FamiliarChatSheet）；结果页零伴读气泡/
              抽屉/「我在这里，想问什么随时点我」浮动条，只留报告正文＋金卡导出＋
              灵宠认领带路回跳（伴读组件文件保留备复活，未挂载）。 */}
        </div>
      )}
      {/* ✦ E162.5-刀四：已解锁态常驻「重置全部沙盒测试态」（仅 testerMode；普通用户 DOM 零渲染） */}
      {testerMode && (
        <button
          data-testid="sandbox-tester-reset-floating"
          onClick={sandboxResetAll}
          style={{ position: 'fixed', right: '14px', bottom: '14px', zIndex: 60, maxWidth: '46vw', padding: '7px 14px', borderRadius: '999px', border: '1px solid rgba(212,175,55,0.45)', background: 'rgba(13,13,26,0.86)', color: '#D4AF37', fontSize: '12px', fontWeight: 600, cursor: 'pointer', whiteSpace: 'normal', lineHeight: 1.5, overflowWrap: 'anywhere' }}
        >
          {(L_SANDBOX_TESTER_RESET_ALL as Record<string, string>)[lang] || L_SANDBOX_TESTER_RESET_ALL.en}
        </button>
      )}
    </div>
  );
}

/** 🤝 E159-刀四：出生城市名随 timeTruth 上送（报告语种本地名 ⇒ 英文名 ⇒ 空；缺城市 ⇒ 空串绝不伪造） */
function e159CityName(c: { key?: string; names?: Record<string, string> } | null | undefined, lang: string): string {
  try {
    const names = (c && c.names) || undefined;
    return String((names && (names[lang] || names.en)) || '').trim();
  } catch { return ''; }
}
/** 🤝 E159：已落盘测算的场景（ks_result._scene；坏档 ⇒ 情爱） */
function e156SceneOfSavedResult(): string {
  try {
    const r = JSON.parse(sessionStorage.getItem('ks_result') || localStorage.getItem('ks_result') || 'null');
    return normalizePairScene(r && r._scene);
  } catch { return 'romance'; }
}
/** 🤝 E159-刀三：当前场景随 ks_result 持久化（刷新/回场后落回同一场景 ⇒ 权益/报告/塔罗同步） */
function e159PersistScene(scene: string) {
  try {
    const sc = normalizePairScene(scene);
    for (const st of [sessionStorage, localStorage]) {
      const raw = st.getItem('ks_result');
      if (!raw) continue;
      const r = JSON.parse(raw);
      r._scene = sc;
      st.setItem('ks_result', JSON.stringify(r));
    }
  } catch { /* 坏档/无痕 ⇒ 静默 */ }
}
/** ✦ E189（主公军令 2026-12-28）：数字与单位以不换行空格粘连（'5 折' ⇒ '5\u00A0折'、'50 %' ⇒ '50\u00A0%'）——
 *  年报升级提示按钮防「折」字孤行；纯排版，不改语义文案、不改任何支付跳转与 SKU。 */
function e189GlueNumberUnit(text: unknown): string {
  return String(text == null ? '' : text).replace(/(\d) (%|折)/g, '$1\u00A0$2');
}
/** 🤝 E161-刀一（主公军令 2026-12-02）：场景同步落 URL（/result?scene=…）——支付回跳/刷新以 URL 为第一真理 */
function e161SyncSceneUrl(scene: string) {
  try {
    if (!/^\/result\/?$/.test(window.location.pathname)) return;
    const u = new URL(window.location.href);
    u.searchParams.set('scene', normalizePairScene(scene));
    const qs = u.searchParams.toString();
    window.history.replaceState({}, '', u.pathname + (qs ? '?' + qs : '') + u.hash);
  } catch { /* 无痕/异常 ⇒ 静默（存储态仍为真源） */ }
}
/** 🤝 E161-刀一：回跳 URL 携带的场景（白名单外/缺省 ⇒ null ⇒ 回落存储态） */
function e161SceneFromUrl(): string | null {
  try {
    const v = new URLSearchParams(window.location.search).get('scene');
    return v === 'business' || v === 'friendship' || v === 'romance' ? v : null;
  } catch { return null; }
}
/* ── 🤝 E161-刀三（主公军令 2026-12-02）：$4.99 单次深报客户端归档 ──
 *   已付费定稿报告按「盘位＋时辰＋语种＋场景」复合键落 sessionStorage ⇒ 刷新/回场逐字秒开、
 *   /api/ai-advisor 请求 0 次（服务端 E160 永久缓存仍是真源，本归档仅省去一次往返）。
 *   清理边界：仅「重置沙盒演练」与新测算清档；回跳触发只清临时回跳参数，绝不触碰 ks_result 与场景。 */
const E161_ONCE_ARCHIVE_KEY = 'ks_e161_once_archive';
const E161_ONCE_ARCHIVE_MAX = 12;
function e161OnceKey(d1: string, d2: string, t1?: string, t2?: string, lang?: string, scene?: string): string {
  return [d1 || '', d2 || '', t1 || '', t2 || '', lang || 'en', normalizeCardScene(scene)].join('|');
}
function e161WriteOnce(key: string, text: string, line: string) {
  try {
    if (!key || !text) return;
    let map: Record<string, { t: string; l: string; at: number }> = {};
    try { const raw = JSON.parse(sessionStorage.getItem(E161_ONCE_ARCHIVE_KEY) || '{}'); if (raw && typeof raw === 'object') map = raw; } catch { /* 坏档重建 */ }
    map[key] = { t: text, l: line || '', at: Date.now() };
    const keys = Object.keys(map);
    if (keys.length > E161_ONCE_ARCHIVE_MAX) {
      keys.sort((a, b) => (map[a].at || 0) - (map[b].at || 0)).slice(0, keys.length - E161_ONCE_ARCHIVE_MAX).forEach((k) => { delete map[k]; });
    }
    sessionStorage.setItem(E161_ONCE_ARCHIVE_KEY, JSON.stringify(map));
  } catch { /* 配额/无痕 ⇒ 静默降级（回退服务端缓存） */ }
}
function e161ReadOnce(key: string): { t: string; l: string } | null {
  try {
    const map = JSON.parse(sessionStorage.getItem(E161_ONCE_ARCHIVE_KEY) || '{}');
    const e = map && map[key];
    return e && typeof e.t === 'string' && e.t.length > 200 ? { t: e.t, l: typeof e.l === 'string' ? e.l : '' } : null;
  } catch { return null; }
}

/* ── Result Page ── */
function ResultPage({ result, onBack, onBackToInput, lang, pendingInsightTrigger = false, setPendingInsightTrigger, pendingReportTrigger = null, setPendingReportTrigger, onLogout }: { result: CompatibilityResult; onBack: () => void; onBackToInput: () => void; lang: 'zh' | 'en' | 'es' | 'fr' | 'th' | 'vi'; pendingInsightTrigger?: boolean; setPendingInsightTrigger?: (v: boolean) => void; pendingReportTrigger?: 'monthly' | 'yearly' | null; setPendingReportTrigger?: (v: 'monthly' | 'yearly' | null) => void; onLogout?: () => void }) {
  const { t } = useTranslation();
  // 🌌 E172.4（主公军令 2026-12-23）：缘分报告页登记桌面端静音星空 —— 与输入页 / 解码加载页共用根层同一实例（同一 video / canvas，零闪黑、零二次下载）；
  //    报告页内付费解锁后的深度解读生成加载态同样在本页内 ⇒ 全程连续；卸载（返回首页 / 重新测算）即注销。移动端 AmbientBackdrop 返回 null（零 DOM / 零媒体请求）。
  useAmbientActivation(true);
  // 🤝 E156：关系坐标场景（输入页胶囊随结果下传；解锁后可原地切换 ⇒ 四维/付费墙/报告同频换词）
  const e156BaseScene = e156SceneOf(result as unknown as { _scene?: string });
  // 🤝 E161-刀一（主公军令 2026-12-02）：回跳 URL ?scene= 为第一真理（支付回跳携带的场景 ⇒ 权益落盘与视图同源）；
  //   无 URL 参数 ⇒ 回落存储态（E159 契约零变）。URL 与存储不一致 ⇒ 存储对齐 URL（权益/报告/塔罗判定同口径）。
  const [liveScene, setLiveScene] = useState<string>(() => {
    const fromUrl = e161SceneFromUrl();
    if (fromUrl && fromUrl !== e156BaseScene) e159PersistScene(fromUrl);
    return fromUrl || e156BaseScene;
  });
  // 🤝 E161.5-刀一（主公军令 2026-12-02）：URL ?scene= 三场景对称——/result 首挂载即补写当前场景
  //   （情爱为缺省场景时旧链不写参数 ⇒ 首付回跳地址栏无 scene；现与 business / friendship 100% 对称）
  React.useEffect(() => { e161SyncSceneUrl(liveScene); }, []);   // eslint-disable-line react-hooks/exhaustive-deps
  // 🤝 E159-刀二：场景切换 ⇒ 三模块解读按当前场景重算（排盘真理不变；初值场景与测算时一致 ⇒ 零重算）
  const e159Result = React.useMemo(() => {
    // 🤝 E160-刀一（主公截图 1 根因）：引擎正文按「测算/重算时的场景戳 _engineScene」对账，而非当前场景 _scene。
    //   E159 旧逻辑：切换场景后 e159PersistScene 只改 _scene、正文仍是上一场景 ⇒ 刷新即回吐情爱正文。
    //   无戳旧档 ⇒ 一律现算兜底（排盘确定性，代价可忽略）。
    const _eng = (result as unknown as { _engineScene?: string })._engineScene;
    const _live = normalizeCardScene(liveScene);
    if (_eng ? normalizeCardScene(_eng) === _live : true) {
      if (_eng) return result;
    }
    const _d1 = (result as unknown as { _d1?: string })._d1;
    const _d2 = (result as unknown as { _d2?: string })._d2;
    const res = _d1 && _d2 ? calculateCompatibility(_d1, _d2, lang, liveScene) : null;
    return res && !('error' in res) ? Object.assign({}, result, res) : result;
  }, [result, liveScene, e156BaseScene, lang]);
  const { overall, engines, dimensions, luckyAspects, challengingAspects } = e159Result;
  const _e156Names = result as typeof result & { _nameA?: string; _nameB?: string };

  const engineList = [
    { key: 'bazi', label: t('result.engines.bazi'), e: engines.bazi },
    { key: 'zodiac', label: t('result.engines.zodiac'), e: engines.zodiac },
    { key: 'iching', label: t('result.engines.iching'), e: engines.iching }, // ✦ E161-刀四（主公军令 2026-12-02）：详盘外层标题恢复「易经智慧」六语（内层【姻缘解读/商道解读/挚友解读】保留，不再重复）
  ];

  // ── Collapsible state for mobile ──
  const [showDetails, setShowDetails] = useState(false);
  // 🤝 E161.5-刀一（主公军令 2026-12-02）：切换坐标 ⇒ 「查看完整分析」抽屉回初始收起态（下方三张折叠卡随 key 重挂载 ⇒ open 归零）
  const e1615SceneRef = React.useRef(liveScene);
  React.useEffect(() => {
    if (e1615SceneRef.current === liveScene) return;
    e1615SceneRef.current = liveScene;
    setShowDetails(false);
  }, [liveScene]);

  // Auto-trigger AI insight after Stripe payment success
  // ✦ E87-③（主公军令 2026-10-25）：付讫信号分诊——ks_paid_report_type 在场 ⇒ 月报/
  //    年报自动生成；否则 once 洞察自动揭晓（E84 链保持不动）。
  useEffect(() => {
    if (sessionStorage.getItem('ks_payment_success') === '1') {
      const paidType = sessionStorage.getItem('ks_paid_report_type');
      sessionStorage.removeItem('ks_payment_success');
      // 🤝 E160-刀二（主公军令 2026-11-29）：$1.99 今日塔罗付讫分诊——只呈牌，绝不触发 $4.99 单次深报重拉
      //   （E159 旧链：塔罗与深报复用 pendingInsightTrigger ⇒ 重调/覆盖原报告）。塔罗回场 ⇒ 焦点已落塔罗
      //   （ks_e158_focus_panel 由子组件先消费）、深报折叠条自动收起；原报告由 Gate41 永久缓存原样回填。
      let e160TarotPaid = false;
      try { e160TarotPaid = sessionStorage.getItem('ks_e160_paid_kind') === 'tarot'; sessionStorage.removeItem('ks_e160_paid_kind'); } catch { /* 无痕模式 */ }
      if (paidType === 'monthly' || paidType === 'yearly') {
        sessionStorage.removeItem('ks_paid_report_type');
        setPendingReportTrigger && setPendingReportTrigger(paidType);
      } else if (e160TarotPaid) {
        sessionStorage.removeItem('ks_paid_report_type');
      } else {
        setPendingInsightTrigger && setPendingInsightTrigger(true);
      }
    }
  }, []);

  return (
    <div className="page result-page">
      <button className="back-btn" onClick={onBackToInput}>← {t('result.backTop')}</button>

      <ScoreRing score={overall} />
      <p className="score-label">{t('result.overall')}</p>

      <DimensionBars dims={dimensions} lang={lang} scene={liveScene} />

      {/* ── Collapsible Details (Engine Cards + Aspects) ── */}
      {/* ✦ E84：折叠开关黑金化（原内联 #fff 白底退役，改 ks-detail-toggle 毛玻璃触发条） */}
      <div style={{ marginTop: '24px' }}>
        <button
          className={`ks-detail-toggle${showDetails ? ' ks-detail-open' : ''}`}
          onClick={() => setShowDetails(!showDetails)}
        >
          <span className="ks-detail-toggle-label">{showDetails ? (TXT.detailHide[lang] || TXT.detailHide.en) : (TXT.detailShow[lang] || TXT.detailShow.en)}</span>
          <span className={`chevron ${showDetails ? 'open' : ''}`}>›</span>
        </button>
        {showDetails && (
          <div style={{ marginTop: '16px' }}>
            <div className="engine-cards">
              {engineList.map(item => (
                <EngineCard item={item} key={item.key + '|e1615|' + liveScene} />   // 🤝 E161.5-刀一：key 掺场景 ⇒ 切坐标即重挂载，展开态归零
              ))}
            </div>

            {(e159Result.luckyAspects.length > 0 || e159Result.challengingAspects.length > 0) && (
              <div className="aspects" style={{ marginTop: '20px' }}>
                {e159Result.luckyAspects.length > 0 && (
                  <div className="aspect-group">
                    <h4>🌟 {t('result.luckyAspects')}</h4>
                    {e159Result.luckyAspects.map((a, i) => <span className="tag tag-good" key={i}>{a}</span>)}
                  </div>
                )}
                {e159Result.challengingAspects.length > 0 && (
                  <div className="aspect-group">
                    <h4>⚡ {t('result.challengingAspects')}</h4>
                    {e159Result.challengingAspects.map((a, i) => <span className="tag tag-warn" key={i}>{a}</span>)}
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>

      <AIInsightBlock
        d1={result._d1!}
        d2={result._d2!}
        t1={result._t1}
        c1={result._c1}
        t2={result._t2}
        c2={result._c2}
        overall={overall}
        dims={dimensions}
        bazi={engines.bazi.detail}
        zodiac={engines.zodiac.detail}
        iching={engines.iching.detail}
        baziMeta={engines.bazi.meta}
        zodiacMeta={engines.zodiac.meta}
        ichingMeta={engines.iching.meta}
        luckyAspects={luckyAspects}
        challengingAspects={challengingAspects}
        lang={lang}
        pendingInsightTrigger={pendingInsightTrigger}
        pendingReportTrigger={pendingReportTrigger}
        onReportConsumed={() => setPendingReportTrigger && setPendingReportTrigger(null)}
        onLogout={onLogout}
        scene={liveScene}
        nameA={_e156Names._nameA || ''}
        nameB={_e156Names._nameB || ''}
        onSceneChange={setLiveScene}
      />

      <button className="btn btn-secondary" onClick={onBack} style={{ marginTop: '20px' }}>{t('result.back')}</button>
    </div>
  );
}

/* ── App ── */
export default function App() {
  const { t, i18n } = useTranslation();
  const handleLogout = async () => {
    const { supabase } = await import('./lib/supabase');
    await supabase.auth.signOut();
    localStorage.removeItem('ks_result_data');
    localStorage.removeItem('ks_return_to_result');
    localStorage.removeItem('ks_pending_checkout');
    sessionStorage.removeItem('ks_access_token');
    window.location.reload();
  };

  // ── Wealth module path state ──
  const [wealthPath, setWealthPath] = useState<string | null>(() => {
    if (typeof window !== 'undefined') {
      const path = window.location.pathname;
      // 🛍️ V463: 爆款/法器路由预留（/artefact/:sku_id、/shop/item/:sku_id）不作 View
      if (/^\/(?:artefact|shop\/item)\/[^/]+\/?$/.test(path)) return null;
      if (path === '/wealth') return '/wealth';
      if (path === '/wealth/report') return '/wealth/report';
      // 🧪 Gate 45-B：沙盘收银台同源直达路由（兜底承载）
      if (path === SANDBOX_PAY_PATH) return SANDBOX_PAY_PATH;
      // 🐾 E55-3: 2.0 定制殿堂直达路由已战略隐藏（原 E54-4 判定位）
    }
    return null;
  });

  // ── 🛍️ V463: 爆款/物理法器 路由预留（军师指令 2026-09-21）──
  //   /artefact/:sku_id 与 /shop/item/:sku_id 暂不开发 View：
  //   统一兜底重定向回主站 + 极简「能量载体孕育中」Toast，确保路由不报错、不空白。
  //   未来商城上线时，仅需把这里换成真实的 ArtefactPage 即可。
  const [artefactNotice, setArtefactNotice] = useState<string | null>(null);

  useEffect(() => {
    const ARTEFACT_NOTICE: Record<string, string> = {
      zh: '能量载体孕育中',
      en: 'Your artefact is still being forged',
      es: 'Tu artefacto aún se está forjando',
      fr: 'Votre artefact est encore en forge',
      th: 'พลังงานของคุณกำลังถูกหล่อหลอม',
      vi: 'Vật phẩm năng lượng đang được tạo hình',
    };
    const handleArtefactRoute = () => {
      const m = window.location.pathname.match(/^\/(?:artefact|shop\/item)\/([^/]+)\/?$/);
      if (!m) return;
      const sku = decodeURIComponent(m[1]);
      console.info('[V463] artefact route reserved, sku =', sku);
      try { window.history.replaceState({}, '', '/'); } catch { /* noop */ }
      setWealthPath(null);
      const _langKey = String(i18n.language || 'en').slice(0, 2).toLowerCase();
      setArtefactNotice(ARTEFACT_NOTICE[_langKey] || ARTEFACT_NOTICE.en);
      window.setTimeout(() => setArtefactNotice(null), 4200);
    };
    handleArtefactRoute();
    window.addEventListener('popstate', handleArtefactRoute);
    return () => window.removeEventListener('popstate', handleArtefactRoute);
  }, [i18n.language]);

  // ── 🏆 E137.1-RX-MONOGRAPH-DRAWER（主公军令 2026-11-13）：/?rx=<remedyId> 承接 ──
  //   /go/rx-* 302 落地端：命中白名单 ⇒ 原位弹「时令能量配方手札」；非法/未知
  //   slug ⇒ history.replaceState 静默清理（不报错不弹空框）；手札关闭/追问 ⇒ 清 ?rx=
  //   （保留其余 query 参数——free_access 等绿道不连带误杀）。
  const [rxRemedy, setRxRemedy] = useState<string | null>(null);
  const _cleanRxParam = () => {
    try {
      const u = new URL(window.location.href);
      if (u.searchParams.has('rx')) {
        u.searchParams.delete('rx');
        const qs = u.searchParams.toString();
        window.history.replaceState({}, '', u.pathname + (qs ? '?' + qs : ''));
      }
    } catch { /* noop */ }
  };
  useEffect(() => {
    const _readRxParam = () => {
      try {
        const raw = new URLSearchParams(window.location.search).get('rx');
        if (!raw) { setRxRemedy(null); return; }
        const lang = String(i18n.language || 'zh').slice(0, 2).toLowerCase();
        if (getWellnessRemedyById(raw, lang)) setRxRemedy(raw); // 白名单命中 ⇒ 原位手札
        else { setRxRemedy(null); _cleanRxParam(); } // 非法 slug 静默降级（军令）
      } catch { /* noop */ }
    };
    _readRxParam();
    window.addEventListener('popstate', _readRxParam);
    return () => window.removeEventListener('popstate', _readRxParam);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [i18n.language]);
  const _handleRxAsk = (message: string) => {
    setRxRemedy(null);
    _cleanRxParam();
    // 追问联动：FamiliarHomeCard 监听 ks-rx-ask ⇒ 开舱＋注入用户消息（军令：
    // 「让伴侣为我定制今日调理时辰」点击后自动向 Milo/Sophia 发起定制追问）
    window.dispatchEvent(new CustomEvent('ks-rx-ask', { detail: { message } }));
  };

  // ── Policy page routing (terms-of-service / privacy-policy) ──
  const [policyPage, setPolicyPage] = useState<'terms' | 'privacy' | null>(null);

  // ── 🧪 E120-PLAYGROUND：开发路由 /dev/amulet-preview（仅 DEV 态激活）──
  const [devAmuletRoute, setDevAmuletRoute] = useState(false);
  useEffect(() => {
    if (!import.meta.env.DEV) return; // 生产态恒不激活（死码剔除零污染）
    const handleDevRoute = () => {
      setDevAmuletRoute(window.location.pathname === '/dev/amulet-preview');
    };
    handleDevRoute();
    window.addEventListener('popstate', handleDevRoute);
    return () => window.removeEventListener('popstate', handleDevRoute);
  }, []);

  useEffect(() => {
    const handlePolicyRoute = () => {
      const path = window.location.pathname;
      if (path === '/terms-of-service') setPolicyPage('terms');
      else if (path === '/privacy-policy') setPolicyPage('privacy');
      else setPolicyPage(null);
    };
    handlePolicyRoute();
    window.addEventListener('popstate', handlePolicyRoute);
    return () => window.removeEventListener('popstate', handlePolicyRoute);
  }, []);


  const navigate = (path: string) => {
    const [pathname, search] = path.split('?');
    if (pathname === '/' || pathname === '') {
      // 返回首页：清空 wealthPath
      setWealthPath(null);
      // 如果带 ?showMode=true 参数，设置标记让 InputPage 自动弹出选择模式
      if (search?.includes('showMode=true')) {
        localStorage.setItem('ks_show_mode_modal', '1');
      }
    } else {
      setWealthPath(pathname);
    }
    window.history.pushState({}, '', path);
  };

  const [_page, _setPage] = useState<'input' | 'loading' | 'result'>(() => {
    if (typeof window !== 'undefined' && window.location.pathname === '/result') {
      return 'result';
    }
    return 'input';
  });
  const [result, setResult] = useState<CompatibilityResult | null>(null);
  const [err, setErr] = useState('');
  const [userId, setUserId] = useState<string | null>(() => {
    if (typeof window !== 'undefined') {
      return localStorage.getItem('ks_user_id');
    }
    return null;
  });
  // 🛡️ E195-A（主公军令 2026-12-29）：账号本人本命锚定 × 月通 / VIP 身份 —— 登录态读 user_profiles
  //   （paid_plans.natal_anchor → 回退 birth_date 列，与服务端口径同源）。读失败 ⇒ 视作无锚定（服务端强校验兜底）；
  //   游客 / 单次 / 三场景包：e195Member=false ⇒ anchor 不下发，InputPage 自由填写 100% 不变。
  const [e195Anchor, setE195Anchor] = useState<{ birthDate: string; birthTime?: string | null } | null>(null);
  const [e195Member, setE195Member] = useState(false);
  // 🛡️ E197（主公军令 2026-12-30）：会员锚定只认「登录会话的真实账号 ID」（session.user.id），
  //   严禁再用本地随机 ks_user_id 查 user_profiles（该 ID 与账号无关 ⇒ 永远查不到行 ⇒ VIP 被误判为游客）。
  //   登录 / 刷新 / 退出均经 onAuthStateChange 重新拉取；退出即清空会员态与锚定，防止切换账号残留锁态。
  const [e195AuthUid, setE195AuthUid] = useState<string | null>(null);
  React.useEffect(() => {
    const e197Apply = (uid: string | null) => setE195AuthUid(uid);
    supabase.auth.getSession().then(({ data: { session } }) => e197Apply(session?.user?.id || null)).catch(() => e197Apply(null));
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => e197Apply(session?.user?.id || null));
    return () => subscription.unsubscribe();
  }, []);
  React.useEffect(() => {
    if (!e195AuthUid) { setE195Anchor(null); setE195Member(false); return; }
    let e195Alive = true;
    (async () => {
      try {
        // 与 WealthReportPage 同款：走携带登录态 JWT 的 Supabase 客户端（RLS 按本人行放行），服务端 auth 中间件同源口径
        const { data, error } = await supabase.from('user_profiles').select('paid_plans,birth_date').eq('user_id', e195AuthUid).limit(1);
        if (error || !e195Alive) return;
        const row: any = (data && data[0]) || {};
        const plans = (row && row.paid_plans && typeof row.paid_plans === 'object') ? row.paid_plans : {};
        const na = (plans.natal_anchor && typeof plans.natal_anchor === 'object') ? plans.natal_anchor : null;
        const e195Norm = (v: unknown) => (typeof v === 'string' && /^\d{4}-\d{2}-\d{2}/.test(v)) ? v.slice(0, 10) : '';
        const bd = e195Norm(na?.birthDate) || e195Norm(row.birth_date);
        setE195Anchor(bd ? { birthDate: bd, birthTime: (typeof na?.birthTime === 'string' && na.birthTime) || null } : null);
        setE195Member(['pass_monthly', 'vip_annual'].indexOf(e162TierOf(plans)) !== -1);
      } catch { /* fail-soft：无锚定态 */ }
    })();
    return () => { e195Alive = false; };
  }, [e195AuthUid]);
  // Track current language in React state (always in sync with i18n)
  const [currentLang, setCurrentLang] = useState<'zh' | 'en' | 'es' | 'fr' | 'th' | 'vi'>(() => (i18n.language as 'zh' | 'en' | 'es' | 'fr' | 'th' | 'vi') || 'en');
// ✅ Restore result page after OAuth login or payment success (not every refresh)
 const [pendingInsightTrigger, setPendingInsightTrigger] = useState(false);
 // ✦ E87-③：月报/年报付讫回场的报告自动生成信号（ResultPage 消费 ks_paid_report_type 落此）
 const [pendingReportTrigger, setPendingReportTrigger] = useState<'monthly' | 'yearly' | null>(null);

  // ── handlePurchase 核心逻辑（接收明确的 token 参数）──




  // 🛡️ App.tsx 不再监听 OAuth/KS_CHECKOUT/冷启动——单一信号源由 WealthReportPage polling 接管

  useEffect(() => {
    // 双重保险：getSession + onAuthStateChange 监听
    let done = false;
    
    // 方法1：立刻检查
    const scanNow = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      const pendingPlan = localStorage.getItem("ks_pending_checkout_plan");
      if (session?.access_token && pendingPlan && !done) {
        done = true;
        console.log("[KindredSouls Debug] 🐮 Cold start detected pending order:", pendingPlan);
        localStorage.removeItem("ks_pending_checkout_plan");
        handlePurchaseWithToken(session.access_token, pendingPlan);
      }
    };
    scanNow();
    
    // 方法2：监听 INITIAL_SESSION（SDK 恢复 session 时触发）
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if ((event === 'INITIAL_SESSION' || event === 'SIGNED_IN') && session?.access_token && !done) {
        const pendingPlan = localStorage.getItem("ks_pending_checkout_plan");
        if (pendingPlan) {
          done = true;
          console.log("[KindredSouls Debug] 🐮 Auth event detected pending order:", event, pendingPlan);
          localStorage.removeItem("ks_pending_checkout_plan");
          handlePurchaseWithToken(session.access_token, pendingPlan);
        }
      }
    });
    
    return () => subscription.unsubscribe();
  }, []);

 useEffect(() => {
 const search = window.location.search;
 // 🔴 E87-③（主公军令 2026-10-25）「年报支付后黑屏」主病灶：沙盒付讫回场只有
 //    会话标志（URL 无 payment=success），旧判定不认 ⇒ 走纯冷启动分支——既不恢复
 //    result 又清掉 ks_result ⇒ /result 零渲染＝黑屏。纳入会话信号后照常恢复现场。
 const paymentSuccess = new URLSearchParams(window.location.search).get('payment') === 'success'
   || sessionStorage.getItem('ks_payment_success') === '1';
 // Detect OAuth callback: Supabase returns with access_token or code in URL hash
 const isOAuthCallback = window.location.hash.includes('access_token=') || window.location.hash.includes('type=') || search.includes('code=');
 const justLoggedIn = localStorage.getItem('ks_just_logged_in');
 const savedResult = localStorage.getItem('ks_result') || sessionStorage.getItem('ks_result');

// ✦ E159-刀三（主公军令 2026-11-27）：/result 路由＋有存档 ⇒ 恒恢复（N 次刷新稳定渲染；不再「消费一次即删」）
const _e159OnResultRoute = /^\/result\/?$/.test(window.location.pathname);
const _e159PlainRestore = _e159OnResultRoute && !isOAuthCallback && !justLoggedIn && !paymentSuccess;
 // Restore result page if returning from OAuth or payment
 if (paymentSuccess) {
 // Stripe payment callback — set flag for auto-trigger, then clean URL
 sessionStorage.setItem('ks_payment_success', '1');
 // Clean payment param from URL without full reload
 // 🛡️ Don't clear URL hash immediately — let Supabase SDK consume the OAuth token first.
 // Hash will be cleaned after SIGNED_IN event fires (line ~347).
 // Only clean search params (not hash) here.
 }
 if (savedResult && (isOAuthCallback || justLoggedIn || paymentSuccess || _e159OnResultRoute)) {
 try {
 const r = JSON.parse(savedResult);
 const pendingPlan = localStorage.getItem('ks_pending_checkout_plan');
 const wealthPlans = ['wealth_once','wealth_monthly_report','wealth_yearly_report','star_monthly_vip','all_pass_yearly','all_pass_monthly'];
 if (wealthPlans.includes(pendingPlan || '') && !_e159PlainRestore) {
   const birthDate = r?.birthDate || localStorage.getItem('wealth_birth') || '';
   const lang = r?.lang || localStorage.getItem('wealth_lang') || 'en';
   // 🛡️ 45-D2c:「现场秒级恢复」优先复用**全参**回跳 URL（time/城市/经纬度/时区齐备）。
   //   旧写法硬编码 `/wealth?birth=…&lang=…` ⇒ 坐标全丢（冷启动退回曼谷默认盘），
   //   且落回**输入页**而非报告页。仅当 ks_oauth_back_url 缺失时才回退。
   const restored = localStorage.getItem('ks_oauth_back_url')
     || `/wealth?birth=${encodeURIComponent(birthDate)}&lang=${lang}`;
   const rsep = restored.includes('?') ? '&' : '?';
   window.location.href = restored + rsep + 'intent=checkout&plan=' + pendingPlan;
 } else {
   setResult(r);
   _setPage('result');
 }
 if (justLoggedIn) localStorage.removeItem('ks_just_logged_in');
 } catch (e) {
 console.error('[KindredSouls Debug] Failed to parse ks_result:', e);
 localStorage.removeItem('ks_result');
 try { sessionStorage.removeItem('ks_result'); } catch { /* noop */ }
 if (_e159OnResultRoute) { _setPage('input'); window.history.replaceState({}, '', '/'); } // 🤝 E159-刀三: 坏档 ⇒ 优雅回输入页，绝不黑屏
 }
 } else if ((isOAuthCallback || justLoggedIn || paymentSuccess) && !savedResult) {
   // 🧪 兜底：reportData 未加载时，直接用 ks_oauth_back_url 回跳财富页
   const backUrl = localStorage.getItem('ks_oauth_back_url');
   const pendingPlan = localStorage.getItem('ks_pending_checkout_plan');
   const wealthPlans = ['wealth_once','wealth_monthly_report','wealth_yearly_report','star_monthly_vip','all_pass_yearly','all_pass_monthly'];
   if (backUrl && wealthPlans.includes(pendingPlan || '')) {
     const sep = backUrl.includes('?') ? '&' : '?';
     window.location.href = backUrl + sep + 'intent=checkout&plan=' + pendingPlan;
   }
   // 🔴 E87-④/⑤（主公军令 2026-10-25）：通用 backUrl 盲跳分支退役——陈年
   //    ks_oauth_back_url（财富报告页所写、只写不清）曾把「OAuth 回调上下文＋
   //    无 ks_result」的 '/' 冷启动（认领灵宠回首页/重新登录皆此形态）整页劫持进
   //    /wealth/report?… 死循环，首页永不可达。回跳现场仅保留上一分支的
   //    「财富购买意图」单一合法通道（intent=checkout 全参续跑）。
 } else if (!isOAuthCallback && !justLoggedIn && !paymentSuccess) {
 // Only clear ks_result if NOT returning from OAuth/payment
 localStorage.removeItem('ks_result');
 // 🤝 E159-刀三：/result 无存档（手输 URL/存档已清）⇒ 优雅回输入页，绝不黑屏
 if (_e159OnResultRoute) { _setPage('input'); window.history.replaceState({}, '', '/'); }
 // 🔴 E87-④：纯冷启动（无 OAuth/支付/回场上下文）⇒ 同步清陈年回跳劫持源，
 //    '/' 永不被旧 wealth 现场污染。
 try { localStorage.removeItem('ks_oauth_back_url'); } catch { /* noop */ }
 }
 }, []);

  React.useEffect(() => {
    // 🥂 E153-刀一（军令 2026-11-24）：语种落 documentElement.lang——供 1024 块
    // html[lang="zh"/"th"] Hero 分语种字号/行高选择器消费（切语言实时生效）。
    const applyDocLang = (lng: string) => {
      try { document.documentElement.lang = String(lng || 'en').split('-')[0]; } catch { /* noop */ }
    };
    applyDocLang(i18n.language);
    const handler = (lng: string) => { setCurrentLang(lng as 'zh' | 'en' | 'es' | 'fr' | 'th' | 'vi'); applyDocLang(lng); };
    i18n.on('languageChanged', handler);
    return () => { i18n.off('languageChanged', handler); };
  }, [i18n]);

  // ── Handle browser back/forward for wealth paths ──
  useEffect(() => {
    const handlePopstate = () => {
      const path = window.location.pathname;
      // 🐾 E55-3: /familiar/custom 已战略隐藏（popstate 判定同步移除）
      if (path === '/wealth' || path === '/wealth/report' || path === SANDBOX_PAY_PATH) {
        setWealthPath(path);
      } else {
        setWealthPath(null);
      }
    };
    window.addEventListener('popstate', handlePopstate);
    return () => window.removeEventListener('popstate', handlePopstate);
  }, []);

  // ── Magic Link / OAuth Popup 回调：监听子窗口 postMessage ──
  // 父窗口打开的 callback.html 完成后会发 KS_AUTH_SUCCESS，触发页面刷新
  useEffect(() => {
    const handler = (e: MessageEvent) => {
      if (e.data?.type === 'KS_AUTH_SUCCESS') {
        console.log('[KindredSouls Auth] 📡 Received KS_AUTH_SUCCESS from child window');
        localStorage.setItem('ks_auth_callback_pending', '1');
        window.location.reload();
      }
    };
    window.addEventListener('message', handler);
    return () => window.removeEventListener('message', handler);
  }, []);


  // 🌌 E172.2（主公军令 2026-12-23）：桌面端静音氛围背景单实例挂载点 —— 由输入页 / 解码加载过渡页登记驱动（见 lib/ambientActive.ts）；
  //    报告阅读页与支付解锁页不登记 ⇒ 背景干净卸载，绝不渗入报告正文。移动端 AmbientBackdrop 返回 null（零 DOM / 零媒体请求）。
  const ambientActive = useAmbientActive();

  const handleCalculate = (d1: string, d2: string, tt: CompatTimeTruth, meta?: CompatSceneMeta) => {
    setErr('');
    _setPage('loading');
    // 🔴 E85-①（主公军令 2026-10-24）：$4.99 按次消费品——每次新测算（开始测算/重新测算）
    //    强制重置当次会话解锁状态为 unpaid ⇒ /result 必现付费墙，账号级旧权益不得跨次白送。
    try { sessionStorage.removeItem('ks_compat_session_unlocked'); } catch { /* noop */ }
    // 🤝 E161-刀三：已付费定稿本地归档一并清（新测算＝全新盘位；付费墙必现语义零变）
    try { sessionStorage.removeItem('ks_e161_once_archive'); } catch { /* noop */ }
    try { clearSessionScenes(sessionStorage); } catch { /* noop */ }
    for (const _s of COMPAT_SCENES) { try { sessionStorage.removeItem(sceneArchiveKey(_s)); } catch { /* noop */ } }
    // Ensure we have a user_id
    let uid = userId;
    if (!uid) {
      uid = crypto.randomUUID();
      localStorage.setItem('ks_user_id', uid);
      setUserId(uid);
    }
    // Always normalize to supported lang to avoid SHARED[lang] undefined
    const rawLang = (i18n.language || 'en').split('-')[0];
    const lang = normalizeLang(rawLang);
    setTimeout(() => {
      const res = calculateCompatibility(d1, d2, lang, normalizeCardScene(meta && meta.scene)); // 🤝 E159-刀二: 三模块解读按场景分流
      if ('error' in res) {
        setErr(t('common.errorFormat'));
        _setPage('input');
      } else {
        // Attach dates for AI insight call
        const r = res as CompatibilityResult & { _d1: string; _d2: string };
        r._d1 = d1;
        r._d2 = d2;
        // 🌌 E40+：双人时空真值随结果下传（ResultPage → AIInsightBlock → /api/ai-advisor）
        r._t1 = tt.t1 || '';
        r._c1 = tt.c1 || null;
        r._t2 = tt.t2 || '';
        r._c2 = tt.c2 || null;
        // 🤝 E156：关系坐标场景＋双方称呼（清洗后）随结果下传并持久化（OAuth/Stripe 回场同源）
        const _r156 = r as typeof r & { _scene: string; _nameA: string; _nameB: string; _engineScene: string };
        _r156._scene = normalizeCardScene(meta && meta.scene);
        // 🤝 E160-刀一：引擎正文场景戳（测算/重算时写入；切换场景只改 _scene 不改本戳 ⇒ 刷新后按戳对账重算）
        _r156._engineScene = normalizeCardScene(meta && meta.scene);
        _r156._nameA = sanitizeCardName(meta && meta.nameA);
        _r156._nameB = sanitizeCardName(meta && meta.nameB);
        setResult(r);
        _setPage('result');
        // ✅ 更新 URL hash，确保 OAuth 回调后能跳回正确页面
        window.history.pushState({}, '', '/result');
        // ✅ 存 result 到 localStorage（OAuth 回调后恢复页面用）
        localStorage.setItem('ks_result', JSON.stringify(r));
sessionStorage.setItem('ks_result', JSON.stringify(r));
		sessionStorage.setItem('ks_just_logged_in', '1');
		localStorage.setItem('ks_just_logged_in', '1');
      }
    }, 800);
  };

  const handleNavigateToWealth = () => {
    setWealthPath('/wealth');
    window.history.pushState({}, '', '/wealth');
  };

  // ✦ E182（军令 2026-12-27）：顶部「返回」独立回上一级缘分密码双人信息输入页——
  //   一次性会话快照带回落库双人坐标/称呼/场景，InputPage 挂载即恢复可编辑表单并消费该键；
  //   绝不复用页尾 onBack（其清 ks_result 并回首页伴侣主视图），亦不清任何既有存档。
  const handleBackToInput = () => {
    try {
      const r182 = (result || {}) as CompatibilityResult & { _scene?: string; _nameA?: string; _nameB?: string };
      sessionStorage.setItem('ks_e182_compat_form', JSON.stringify({
        back: true, d1: r182._d1 || '', d2: r182._d2 || '',
        t1: r182._t1 || '', c1: r182._c1 || null, t2: r182._t2 || '', c2: r182._c2 || null,
        name1: r182._nameA || '', name2: r182._nameB || '', scene: r182._scene || 'romance',
      }));
    } catch { /* 无痕模式：仍回输入页 */ }
    _setPage('input');
    window.history.pushState({}, '', '/');
  };

  return (
    <div className="app">
      {/* 🌌 E172.2 / E172.3：桌面端静音氛围背景（单实例）——置于 .app 首个子节点，fixed · z-index 0 · pointer-events none，永居底层；
          各前景视图外层容器显式 z-index: 10（.ks-foreground / .ks-foreground-fixed + .app:has 兜底铁律，见 App.css E172.3）。 */}
      {ambientActive && <AmbientBackdrop />}
      {/* 🛍️ V463: 爆款/法器路由预留的极简 Toast（封仓期仅兜底，无任何商城 UI） */}
      {artefactNotice && (
        <div
          role="status"
          style={{
            position: 'fixed', left: '50%', bottom: '36px', transform: 'translateX(-50%)',
            padding: '10px 22px', borderRadius: '999px', zIndex: 9999,
            background: 'rgba(13,13,26,0.92)', border: '1px solid #D4AF37',
            color: '#F5E1A4', fontSize: '13px', letterSpacing: '0.5px',
            boxShadow: '0 6px 24px rgba(0,0,0,0.45)', pointerEvents: 'none',
          }}
        >
          {artefactNotice}
        </div>
      )}
      {/* 🧪 E120-PLAYGROUND：密函走查工坊（DEV 态独占路由——排他渲染，主视口零叠加） */}
      {import.meta.env.DEV && devAmuletRoute && AmuletPlayground ? (
        <React.Suspense
          fallback={<div style={{ background: '#08080A', minHeight: '100vh', color: '#71717a', padding: 32, fontSize: 13 }}>加载密函工坊中...</div>}
        >
          <AmuletPlayground />
        </React.Suspense>
      ) : (
        <>
      {wealthPath === '/wealth' && <WealthPage onNavigate={navigate} />}
      {wealthPath?.startsWith('/wealth/report') && <WealthReportPage key="wealth-report" onNavigate={navigate} />}
      {/* 🧪 Gate 45-B：沙盘收银台直达路由页（挂载即由总线唤起模态） */}
      {wealthPath === SANDBOX_PAY_PATH && <SandboxPayPage onNavigate={navigate} />}
      {/* 🐾 E55-3: 2.0 定制殿堂路由已战略隐藏（原 E54-4 挂载位，底座保留） */}
      {/* 🧪 Gate 45-B：全局沙盘收银台模态（任意调用点经总线唤起；未唤起 ⇒ 零渲染） */}
      <SandboxCashier lang={currentLang} />
      {/* 🔴 E163.7 刀一/刀三（主公军令 2026-12-06）：全局登录门宿主（任意付费入口未登录 ⇒ 必弹；未唤起零渲染） */}
      <LoginGateHost lang={currentLang} />
      {/* 🔴 E163.7 刀三：内页顶栏「登录」入口 —— 仅 /result 与 /wealth/report（首页沉浸开屏页保持极简，不挂）；已登录展示账号态 */}
      {((!wealthPath && _page === 'result' && !!result) || String(wealthPath || '').startsWith('/wealth/report')) && <E1637LoginPill lang={currentLang} />}
      {!wealthPath && _page === 'input' && <InputPage onSubmit={handleCalculate} onNavigateToWealth={handleNavigateToWealth}
        anchor={e195Member ? e195Anchor : null} anchorRequired={e195Member}
        onAnchored={(bd) => setE195Anchor({ birthDate: bd, birthTime: null })} />}
      {!wealthPath && _page === 'loading' && <LoadingPage />}
      {!wealthPath && _page === 'result' && result && <ResultPage result={result} onBack={() => { localStorage.removeItem('ks_return_to_result'); localStorage.removeItem('ks_result'); setResult(null); _setPage('input'); window.history.pushState({}, '', '/'); }} lang={currentLang} pendingInsightTrigger={pendingInsightTrigger} setPendingInsightTrigger={setPendingInsightTrigger} pendingReportTrigger={pendingReportTrigger} setPendingReportTrigger={setPendingReportTrigger} onLogout={handleLogout} onBackToInput={handleBackToInput} />}
      {!wealthPath && err && <p className="error-msg">{err}</p>}
      {policyPage && (
        <PolicyPage
          type={policyPage}
          onBack={() => {
            setPolicyPage(null);
            window.history.pushState({}, '', '/');
          }}
        />
      )}
        </>
      )}
      {/* 🏆 E137.1-RX-MONOGRAPH-DRAWER：?rx= 落地端原位手札（portal 挂 body；
          非法 slug 已在 App 层 replaceState 静默清理） */}
      <RxMonographModal
        remedyId={rxRemedy}
        onClose={() => { setRxRemedy(null); _cleanRxParam(); }}
        onAskCompanion={_handleRxAsk}
      />
    </div>
  );
}
