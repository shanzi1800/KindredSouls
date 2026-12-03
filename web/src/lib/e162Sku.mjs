// ═══════════════════════════════════════════════════════════════════════════
// 🛍️ E162 前端纯核（主公军令 2026-12-03）：四档 SKU 重导出 ＋ 权益行 ＋ 封卷续卷文案
//   🔴 商品枚举 / 会员档判定 / 6 语 12 键字典一律重导出仓库 lib 真源（前后端统一商品枚举，
//      严禁在前端另写一份 SKU 表）；本文件只补「付费墙展示层」所需的前端专属文案。
//   零网络 / 零 DOM / 零 React（storage 由调用方注入）。
// ═══════════════════════════════════════════════════════════════════════════

import { E162_SKUS, E162_SKU_IDS, E162_RETIRED_PLANS, E162_DIRTY_STORAGE_KEYS, e162TierOf, e162CompatKey } from '../../../lib/commercial/e162Kernel.mjs';
import { E162_I18N_KEYS, E162_I18N_LOCALES, e162Locale, e162T } from '../../../lib/i18n/e162I18n.mjs';
export { E162_SKUS, E162_SKU_IDS, E162_RETIRED_PLANS, E162_DIRTY_STORAGE_KEYS, e162TierOf, e162CompatKey };
export { E162_I18N_KEYS, E162_I18N_LOCALES, e162Locale, e162T };
export { e162InFyRolloverWindow, e162WealthFy } from '../../../lib/commercial/e162AnnualLock.mjs';

/** 四档展示顺位（付费墙第一顺位＝未解锁坐标的 $4.99；三场景包并行） */
export const E162_PAYWALL_ORDER = Object.freeze(['single_report', 'resonance_bundle_3', 'kindred_pass_monthly', 'kindred_vip_annual']);

/** 内部落库别名（single_report 的 compat 侧形态；前端购买键沿 E85/E148 旧契约，服务端 e162ResolveSku 归一） */
export const E162_SINGLE_ALIAS = Object.freeze(['compatibility_once', 'wealth_once']);

/** 请求 plan ⇒ 展示 SKU（别名归一；未知 ⇒ null 绝不臆造） */
export function e162SkuOf(plan) {
  const p = String(plan == null ? '' : plan);
  if (E162_SKUS[p]) return p;
  if (E162_SINGLE_ALIAS.includes(p)) return 'single_report';
  return null;
}

/** 同对三场景包是否覆盖该双盘组合签名（resonance_bundle_pairs 精确命中） */
export function e162BundleListed(plans, comboSig) {
  const p = plans || {};
  const sig = String(comboSig || '');
  if (!sig) return false;
  const list = Array.isArray(p.resonance_bundle_pairs) ? p.resonance_bundle_pairs : [];
  return list.includes(sig); // 🔴 严格精确命中（与前端 e162ReportAccess 同口径；名单空＝无包）
}

/** 会员档（'vip_annual' | 'pass_monthly' | 'free'） */
export function e162MemberTier(plans, now) {
  return e162TierOf(plans, now);
}
export function e162IsMember(plans, now) {
  return e162TierOf(plans, now) !== 'free';
}

/** 价格标（fr/es 小数逗号；订阅档带 /mo /yr 六语短标） */
const PERIOD = Object.freeze({
  kindred_pass_monthly: Object.freeze({ zh: '/月', en: '/mo', fr: '/mois', es: '/mes', th: '/เดือน', vi: '/tháng' }),
  kindred_vip_annual: Object.freeze({ zh: '/年', en: '/yr', fr: '/an', es: '/año', th: '/ปี', vi: '/năm' }),
});
export function e162PriceLabel(sku, lang) {
  const S = E162_SKUS[sku];
  if (!S) return '';
  const l = e162Locale(lang);
  const s = Number(S.price).toFixed(2);
  const v = (l === 'fr' || l === 'es') ? '$' + s.replace('.', ',') : '$' + s;
  const per = PERIOD[sku];
  return per ? v + (per[l] || per.en) : v;
}

/** 四档权益行（六语；付费墙每档标题下受控多行） */
export const E162_SKU_PERKS = Object.freeze({
  single_report: Object.freeze({
    zh: ['指定 1 对双人 × 1 场景 · 单次深度报告', '首日塔罗 1 次 ＋ 幸福坐标卡', '灵宠倾谈 10 轮', '一次付费 · 永久重温'],
    en: ['One pair × one scene · single deep report', 'First-day tarot ×1 + Happiness Coordinate Card', '10 familiar-chat turns', 'One payment · yours forever'],
    fr: ['Un duo × une dimension · rapport approfondi unique', 'Tarot du premier jour ×1 + Carte Coordonnées du Bonheur', '10 échanges avec votre familier', 'Un seul paiement · à relire toujours'],
    es: ['Una pareja × una dimensión · informe profundo único', 'Tarot del primer día ×1 + Tarjeta de Coordenadas de Felicidad', '10 conversaciones con tu espíritu', 'Un solo pago · tuyo para siempre'],
    th: ['คู่เดียว × 1 มิติ · รายงานเจาะลึกครั้งเดียว', 'ไพ่ทาโรต์วันแรก 1 ครั้ง + บัตรพิกัดความสุข', 'สนทนากับคู่หูดาว 10 รอบ', 'จ่ายครั้งเดียว · อ่านซ้ำได้ตลอดไป'],
    vi: ['Một cặp × một chiều · báo cáo chuyên sâu một lần', 'Tarot ngày đầu ×1 + Thẻ Tọa độ Hạnh phúc', '10 lượt trò chuyện cùng linh thú', 'Trả một lần · xem lại mãi mãi'],
  }),
  resonance_bundle_3: Object.freeze({
    zh: ['同一对双人 · 三场景单次深报 ×3', '首日塔罗 ×3 ＋ 幸福坐标卡', '灵宠倾谈 20 轮', '一次付费 · 省享 33%'],
    en: ['Same pair · single deep reports across all 3 scenes', 'First-day tarot ×3 + Happiness Coordinate Card', '20 familiar-chat turns', 'One payment · save 33%'],
    fr: ['Même duo · rapports approfondis dans les 3 dimensions', 'Tarot du premier jour ×3 + Carte Coordonnées du Bonheur', '20 échanges avec votre familier', 'Un seul paiement · -33 %'],
    es: ['Misma pareja · informes profundos en las 3 dimensiones', 'Tarot del primer día ×3 + Tarjeta de Coordenadas de Felicidad', '20 conversaciones con tu espíritu', 'Un solo pago · ahorra 33%'],
    th: ['คู่เดียวกัน · รายงานเจาะลึกครบ 3 มิติ', 'ไพ่ทาโรต์วันแรก 3 ครั้ง + บัตรพิกัดความสุข', 'สนทนากับคู่หูดาว 20 รอบ', 'จ่ายครั้งเดียว · ประหยัด 33%'],
    vi: ['Cùng một cặp · báo cáo chuyên sâu cả 3 chiều', 'Tarot ngày đầu ×3 + Thẻ Tọa độ Hạnh phúc', '20 lượt trò chuyện cùng linh thú', 'Trả một lần · tiết kiệm 33%'],
  }),
  kindred_pass_monthly: Object.freeze({
    zh: ['任意双人 × 三场景单次深报', '本月月报 ＋ 财富深报 / 月报', '每日塔罗 ＋ 灵宠双层倾谈', '按月续订 · 随时取消'],
    en: ['Any pair × deep reports across all 3 scenes', 'This month\'s report + wealth deep / monthly reports', 'Daily tarot + two-tier familiar chat', 'Renews monthly · cancel anytime'],
    fr: ['Tous vos duos · rapports approfondis dans les 3 dimensions', 'Rapport du mois + rapports richesse approfondi / mensuel', 'Tarot quotidien + chat familier bi-niveau', 'Renouvellement mensuel · annulable à tout moment'],
    es: ['Cualquier pareja × informes profundos en las 3 dimensiones', 'Informe del mes + informes de riqueza profundo / mensual', 'Tarot diario + chat con tu espíritu en dos niveles', 'Renueva cada mes · cancela cuando quieras'],
    th: ['ทุกคู่ × รายงานเจาะลึกครบ 3 มิติ', 'รายงานประจำเดือน + รายงานความมั่งคั่งรายเดือน', 'ไพ่ทาโรต์ทุกวัน + สนทนาคู่หูดาวสองชั้น', 'ต่ออายุรายเดือน · ยกเลิกได้ทุกเมื่อ'],
    vi: ['Mọi cặp đôi × báo cáo chuyên sâu cả 3 chiều', 'Báo cáo tháng này + báo cáo tài chính chuyên sâu / tháng', 'Tarot mỗi ngày + trò chuyện linh thú hai tầng', 'Gia hạn theo tháng · hủy bất cứ lúc nào'],
  }),
  kindred_vip_annual: Object.freeze({
    zh: ['月卡全部权益', '财富年度报告 1 份（财年卷）', '缘分三场景年度报告最多 5 份', '灵宠长记忆 · 省享 50%'],
    en: ['Everything in Kindred Pass', '1 wealth annual report (fiscal-year volume)', 'Up to 5 resonance annual reports (3 scenes)', 'Long-memory familiar · save 50%'],
    fr: ['Tout le Pass Intégral', '1 bilan annuel richesse (exercice fiscal)', 'Jusqu\'à 5 bilans annuels de résonance (3 dimensions)', 'Familier à mémoire longue · -50 %'],
    es: ['Todo lo del Pase Mensual', '1 informe anual de riqueza (ejercicio fiscal)', 'Hasta 5 informes anuales de resonancia (3 dimensiones)', 'Espíritu con memoria larga · ahorra 50%'],
    th: ['สิทธิ์ทุกอย่างเหมือนสมาชิกรายเดือน', 'รายงานประจำปีความมั่งคั่ง 1 ฉบับ (ตามปีงบประมาณ)', 'รายงานประจำปีความสัมพันธ์สูงสุด 5 ฉบับ (3 มิติ)', 'คู่หูดาวจำได้ยาวนาน · ประหยัด 50%'],
    vi: ['Mọi quyền lợi của Thẻ Toàn Quyền Tháng', '1 báo cáo năm tài chính (theo năm tài chính)', 'Tối đa 5 báo cáo năm quan hệ (3 chiều)', 'Linh thú nhớ lâu · tiết kiệm 50%'],
  }),
});

/** 权益行取值（未知 SKU ⇒ []；坏 lang ⇒ en） */
export function e162Perks(sku, lang) {
  const row = E162_SKU_PERKS[sku];
  if (!row) return [];
  return row[e162Locale(lang)] || row.en;
}

/** 档位标题（付费墙/收银台/年报按钮共用；SKU 内部别名已归一） */
export function e162SkuTitle(plan, lang) {
  const sku = e162SkuOf(plan);
  const key = sku === 'single_report' ? 'sku_single_title'
    : sku === 'resonance_bundle_3' ? 'sku_bundle_title'
      : sku === 'kindred_pass_monthly' ? 'sku_monthly_title'
        : sku === 'kindred_vip_annual' ? 'sku_vip_title' : null;
  return key ? e162T(key, lang) : null;
}

/** 财富页三档报告标题（折叠条「✦ <标题> · 已解锁 ｜ 展开重温 ▼」用；六语） */
export const E162_WEALTH_TITLES = Object.freeze({
  once: Object.freeze({ zh: '财富深度报告', en: 'Wealth Deep Report', fr: 'Rapport Richesse Approfondi', es: 'Informe de Riqueza Profundo', th: 'รายงานความมั่งคั่งเจาะลึก', vi: 'Báo Cáo Tài Chính Chuyên Sâu' }),
  monthly: Object.freeze({ zh: '财富月报', en: 'Wealth Monthly Report', fr: 'Rapport Mensuel Richesse', es: 'Informe Mensual de Riqueza', th: 'รายงานรายเดือนความมั่งคั่ง', vi: 'Báo Cáo Tháng Tài Chính' }),
  yearly: Object.freeze({ zh: '财富年度报告', en: 'Wealth Annual Report', fr: 'Bilan Annuel Richesse', es: 'Informe Anual de Riqueza', th: 'รายงานประจำปีความมั่งคั่ง', vi: 'Báo Cáo Năm Tài Chính' }),
});
export function e162WealthTitle(kind, lang) {
  const row = E162_WEALTH_TITLES[kind];
  return row ? (row[e162Locale(lang)] || row.en) : '';
}

/** 年报封卷续卷入口（六语；距 period_end ≤30 天且 VIP 有效 ⇒ 开启新一年度 12 个月蓝图） */
export const E162_SEAL_RENEW_BTN = Object.freeze({
  zh: '开启新一年度 12 个月蓝图', en: 'Open the next 12-month blueprint', fr: 'Ouvrir le prochain bilan de 12 mois',
  es: 'Abrir el próximo mapa de 12 meses', th: 'เปิดแผนที่ 12 เดือนสำหรับปีถัดไป', vi: 'Mở bản đồ 12 tháng của năm mới',
});
export const E162_FY_EARLY_BTN = Object.freeze({
  zh: '提前启封新财年蓝图', en: 'Unlock the new financial-year blueprint early', fr: 'Ouvrir en avance le bilan du nouvel exercice',
  es: 'Adelantar el mapa del nuevo año fiscal', th: 'เปิดแผนที่ปีงบประมาณใหม่ล่วงหน้า', vi: 'Mở sớm bản đồ năm tài chính mới',
});
function _pick(row, lang) { return row[e162Locale(lang)] || row.en; }
export function e162SealRenewLabel(lang) { return _pick(E162_SEAL_RENEW_BTN, lang); }
export function e162FyEarlyLabel(lang) { return _pick(E162_FY_EARLY_BTN, lang); }

/** 清理沙盒 / 本地存储「历史脏解锁键」（名单真源 E162_DIRTY_STORAGE_KEYS；逐键 fail-soft） */
export function e162ClearDirtyKeys(store) {
  let n = 0;
  for (const k of E162_DIRTY_STORAGE_KEYS) {
    try { if (store && typeof store.removeItem === 'function') store.removeItem(k); n += 1; } catch { /* iOS 无痕/写满 ⇒ fail-soft */ }
  }
  return n;
}

export default {
  E162_PAYWALL_ORDER, E162_SINGLE_ALIAS, E162_SKU_PERKS, E162_SEAL_RENEW_BTN, E162_FY_EARLY_BTN,
  e162SkuOf, e162BundleListed, e162MemberTier, e162IsMember, e162PriceLabel, e162Perks, e162SkuTitle,
  e162SealRenewLabel, e162FyEarlyLabel, e162ClearDirtyKeys,
};
