// E162-刀八：6 语种权威轻奢字典类型面（.mjs 为纯 JS 单源）
export type E162Locale = 'zh' | 'en' | 'fr' | 'es' | 'th' | 'vi';
export type E162Key =
  | 'sku_single_title' | 'sku_bundle_title' | 'sku_monthly_title' | 'sku_vip_title'
  | 'tarot_member_upsell' | 'annual_vip_only_hint' | 'annual_sealed_banner' | 'wealth_fy_rollover_badge'
  | 'quota_report_soft_cap' | 'quota_once_exhausted' | 'quota_chat_soft_cap' | 'chat_cap_daily' | 'chat_cap_monthly' | 'chat_cap_once_exhausted' | 'almanac_card_title' | 'almanac_card_subtitle';
export const E162_I18N_KEYS: readonly E162Key[];
export const E162_I18N_LOCALES: readonly E162Locale[];
export const E162_I18N: Readonly<Record<E162Key, Readonly<Record<E162Locale, string>>>>;
export function e162Locale(raw: unknown): E162Locale;
export function e162T(key: string, lang: string): string | null;
declare const _default: {
  E162_I18N_KEYS: readonly E162Key[]; E162_I18N_LOCALES: readonly E162Locale[];
  E162_I18N: Readonly<Record<E162Key, Readonly<Record<E162Locale, string>>>>;
  e162Locale: typeof e162Locale; e162T: typeof e162T;
};
export default _default;
