/** E161.5 romanceOnceI18n.mjs 类型声明（tsc 消费面） */
export const ROMANCE_ONCE_KEYS: readonly string[];
export const ROMANCE_ONCE_LOCALES: readonly string[];
export const ROMANCE_ONCE_CACHE_VER: string;
export const ROMANCE_ONCE_MIN_LEN: number;
export const ROMANCE_ONCE_SECTIONS: Readonly<Record<string, readonly string[]>>;
export function romanceOnceLocale(raw: unknown): string;
export function romanceSectionTitles(locale: unknown): readonly string[];
export function romanceSectionIndex(line: unknown, locale: unknown): number;
export function romanceSectionMissing(text: unknown, locale: unknown): number[];
export function romanceForbiddenHits(text: unknown, locale: unknown): string[];
export function romanceWash(text: unknown, locale: unknown): string;
export function buildRomanceOnceOverlay(locale: unknown, p?: { nameA?: string; nameB?: string; named?: boolean }): string;
