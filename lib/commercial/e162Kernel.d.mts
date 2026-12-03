// E162-刀一：四档 SKU × 精准判权核类型面（.mjs 为纯 JS 单源）
export type E162SkuId = 'single_report' | 'resonance_bundle_3' | 'kindred_pass_monthly' | 'kindred_vip_annual';
export type E162Module = 'compat' | 'wealth';
export type E162Kind = 'once' | 'monthly' | 'yearly';
export type E162Tier = 'vip_annual' | 'pass_monthly' | 'free';
export interface E162Sku { id: E162SkuId; price: number; mode: 'payment' | 'subscription'; interval?: string; legacyPlans?: readonly string[] }
export interface E162Access { ok: boolean; method: string | null; code?: string; tier: E162Tier; replayOnly?: boolean; upsell?: string }
export const E162_SCENE_LIST: readonly string[];
export const E162_SKUS: Readonly<Record<E162SkuId, E162Sku>>;
export const E162_SKU_IDS: readonly E162SkuId[];
export const E162_RETIRED_PLANS: readonly string[];
export const E162_DIRTY_STORAGE_KEYS: readonly string[];
export const E162_DIRTY_PLAN_FIELDS: readonly string[];
export const E162_ANNUAL_CAPS: { wealth: number; compat: number; total: number };
export function e162CompatKey(sig: string, scene: string): string;
export function e162ResolveSku(rawPlan: unknown, module?: string): { sku: string | null; legacyPlan: string | null; retired?: boolean; module?: string | null } | null;
export function e162TierOf(plans: any, now?: any): E162Tier;
export function e162LegacyReadonlyFlags(plans: any): string[];
export function e162ReportAccess(req: { module?: string; kind?: string; plans?: any; now?: any; target?: string; comboSig?: string; scene?: string; chartSig?: string }): E162Access;
export function e162PaywallOrder(module: string): E162SkuId[];
export function e162RequiredSku(module: string, kind: string): E162SkuId;
export function e162GrantPayload(sku: string, ctx?: any): any;
export function e162MergeGrant(plans: any, sku: string, ctx?: any): { plans: any; tier: string | null } | null;
declare const _default: any;
export default _default;
