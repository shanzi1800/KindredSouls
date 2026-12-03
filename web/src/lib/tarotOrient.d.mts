// E162-刀七：塔罗正逆位拆分类型面（.mjs 为纯 JS 单源）
export interface TarotMeaningParts { upright: string; reversed: string; split: boolean }
export interface TarotAuditIssue { id?: number; lang?: string; reason: string; hits?: string[] }
export const TAROT_ORIENT_LOCALES: readonly string[];
export const TAROT_REVERSED_MARK: Readonly<Record<string, RegExp>>;
export const TAROT_REVERSED_LEAK: Readonly<Record<string, readonly RegExp[]>>;
export function splitTarotMeaning(text: string, lang: string): TarotMeaningParts;
export function tarotMeaningFor(text: string, lang: string, reversed?: boolean): string;
export function tarotPurityHits(text: string, lang: string, reversed?: boolean): string[];
export function auditTarotLibrary(cards: ReadonlyArray<{ id?: number; meaning?: Record<string, string> }>): { ok: boolean; issues: TarotAuditIssue[] };
declare const _default: any;
export default _default;
