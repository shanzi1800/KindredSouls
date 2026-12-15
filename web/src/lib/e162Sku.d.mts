// E162 前端纯核类型面（.mjs 为纯 JS 单源；重导出 lib/commercial 与 lib/i18n 真源）
export type E162SkuId = 'single_report' | 'resonance_bundle_3' | 'kindred_pass_monthly' | 'kindred_vip_annual';
export type E162Tier = 'vip_annual' | 'pass_monthly' | 'free';
export type E162Locale = 'zh' | 'en' | 'fr' | 'es' | 'th' | 'vi';
export type E162Key =
  | 'sku_single_title' | 'sku_bundle_title' | 'sku_monthly_title' | 'sku_vip_title'
  | 'tarot_member_upsell' | 'annual_vip_only_hint' | 'annual_sealed_banner' | 'wealth_fy_rollover_badge'
  | 'quota_report_soft_cap' | 'quota_once_exhausted' | 'quota_chat_soft_cap' | 'chat_cap_daily' | 'chat_cap_monthly' | 'chat_cap_once_exhausted' | 'almanac_card_title' | 'almanac_card_subtitle';
export interface E162Sku { id: E162SkuId; price: number; mode: 'payment' | 'subscription'; interval?: string; legacyPlans?: readonly string[] }
export interface KVLike { getItem(key: string): string | null; setItem(key: string, v: string): void; removeItem(key: string): void }

export const E162_SKUS: Readonly<Record<E162SkuId, E162Sku>>;
export const E162_SKU_IDS: readonly E162SkuId[];
export const E162_RETIRED_PLANS: readonly string[];
export const E162_DIRTY_STORAGE_KEYS: readonly string[];
export const E162_I18N_KEYS: readonly E162Key[];
export const E162_I18N_LOCALES: readonly E162Locale[];

export const E162_PAYWALL_ORDER: readonly E162SkuId[];
export const E162_SINGLE_ALIAS: readonly string[];
export const E162_SKU_PERKS: Readonly<Record<E162SkuId, Readonly<Record<E162Locale, readonly string[]>>>>;
export const E162_SEAL_RENEW_BTN: Readonly<Record<E162Locale, string>>;
export const E162_FY_EARLY_BTN: Readonly<Record<E162Locale, string>>;

export function e162CompatKey(sig: string, scene: string): string;
export function e162TierOf(plans: any, now?: any): E162Tier;
export function e162Locale(raw: unknown): E162Locale;
export function e162InFyRolloverWindow(now?: any): boolean;
export function e162WealthFy(now?: any): { fyYear: number; start: string; end: string; label: string };
export function e162T(key: string, lang: string): string | null;
export function e162SkuOf(plan: unknown): E162SkuId | null;
export function e162BundleListed(plans: any, comboSig: string): boolean;
export function e162MemberTier(plans: any, now?: any): E162Tier;
export function e162IsMember(plans: any, now?: any): boolean;
export function e162PriceLabel(sku: string, lang: string): string;
export function e162Perks(sku: string, lang: string): readonly string[];
export function e162SkuTitle(plan: string, lang: string): string | null;
export function e162SealRenewLabel(lang: string): string;
export const E162_WEALTH_TITLES: Readonly<Record<'once' | 'monthly' | 'yearly', Readonly<Record<E162Locale, string>>>>;
export function e162WealthTitle(kind: string, lang: string): string;
export function e162FyEarlyLabel(lang: string): string;
export function e162ClearDirtyKeys(store: KVLike | null | undefined): number;
declare const _default: any;
export default _default;
