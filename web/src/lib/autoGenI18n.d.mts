/** E161 autoGenI18n.mjs 类型声明（tsc 消费面） */
export type AutoGenLang = 'zh' | 'en' | 'fr' | 'es' | 'th' | 'vi';
export const AUTO_GEN_KEYS: readonly string[];
export const AUTO_GEN_LANGS: readonly string[];
export const AUTO_GEN_I18N: Readonly<Record<string, Readonly<Record<AutoGenLang, string>>>>;
export function autoGenT(lang: unknown, key: string): string;
export function autoGenDictComplete(): boolean;
