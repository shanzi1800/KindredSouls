// E163.5 纯核类型面（.mjs 为纯 JS 单源）
export type E1635Locale = 'zh' | 'en' | 'fr' | 'es' | 'th' | 'vi';
export type E1635Key = 'locale_lock_prepay_notice' | 'locale_locked_tooltip' | 'locale_locked_badge';
export interface E1635Lock { lockedLocale: E1635Locale; lockedAt: string | null; firstOrderSku: string | null }
export interface E1635Account {
  userId: string;
  hasPaidEntitlement: boolean;
  lockedLocale: E1635Locale | null;
  lockedAt: string | null;
  firstOrderSku: string | null;
  fetchedAt: number;
}
export interface E1635StoreRead { ok: boolean; lock: E1635Lock | null; unavailable?: boolean; stage?: string; status?: number | null }
export interface E1635StoreWrite { ok: boolean; written: boolean; lock?: E1635Lock | null; kept?: boolean | E1635Lock; skipped?: string; unavailable?: boolean; stage?: string }
export interface E1635Store {
  mode: 'rest' | 'memory';
  read(userId: string): Promise<E1635StoreRead>;
  writeOnce(userId: string, locale: string, sku: string): Promise<E1635StoreWrite>;
  clear(userId: string): Promise<{ ok: boolean }>;
}
export interface E1635FetchAccountOpts { fetchImpl?: typeof fetch; storage?: Storage | null; notify?: boolean }

export const E1635_LOCALES: readonly E1635Locale[];
export const E1635_LOCALE_SET: Set<string>;
export const E1635_LANG_SELF: Readonly<Record<E1635Locale, string>>;
export const E1635_MIN_FIRST_PAY_USD: number;
export const E1635_LOCK_TABLE: string;
export const E1635_I18N: Readonly<Record<E1635Key, Readonly<Record<E1635Locale, string>>>>;
export const E1635_ACCOUNT_LS_KEY: string;
export const E1635_ACCOUNT_EVENT: string;
export function e1635NormLocale(raw: unknown): E1635Locale | '';
export function e1635Text(key: E1635Key, locale: string, vars?: Record<string, string | number>): string;
export function e1635HasPaidEntitlement(plans: Record<string, any> | null | undefined, now?: Date | number): boolean;
export function e1635LockRow(row: any): E1635Lock | null;
export function createLocaleLockStore(opts?: {
  baseUrl?: string; apiKey?: string; fetchImpl?: (url: string, init?: any) => Promise<any>; memory?: boolean;
}): E1635Store;
export function e1635ParseAccount(raw: unknown): E1635Account | null;
export function e1635FetchAccount(token: string | null | undefined, opts?: E1635FetchAccountOpts): Promise<E1635Account | null>;
