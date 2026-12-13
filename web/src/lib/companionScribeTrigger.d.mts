/** E120 伴生状态机 FSM v2.0 意图代写触发器类型声明（companionScribeTrigger.mjs） */
export interface ScribeIntentHit { type: string; keyword: string; lang?: string; }
export const SCRIBE_INTENT_REGEX: RegExp;
export const SCRIBE_INTENT_RULES: readonly { type: string; keywords: readonly string[] }[];
/** 🩹 E167.1：非中文五语同义表达（apology＝情感冲突/破冰/和解；longing＝想念） */
export const SCRIBE_APOLOGY_RE: Readonly<Record<string, RegExp>>;
export const SCRIBE_LONGING_RE: Readonly<Record<string, RegExp>>;
export const AMULET_DISPLAY_NAMES: Readonly<Record<string, Readonly<Record<string, string>>>>;
/** 🩹 E167.1：解冻密函单自然日幂等冷却（同账号同一天只出一次卡） */
export const SCRIBE_COOLDOWN_TYPE: string;
export const SCRIBE_COOLDOWN_KEY_PREFIX: string;
export function scribeDayKey(now: number): string;
export function scribeCooldownKey(accountId: string | null | undefined, type?: string): string;
export function scribeIsCoolingDown(store: { getItem(key: string): string | null } | null, accountId: string | null | undefined, type?: string, now?: number): boolean;
export function scribeMarkShown(store: { setItem(key: string, value: string): unknown } | null, accountId: string | null | undefined, type?: string, now?: number): void;
export function scribeAccountId(sessionStore: { getItem(key: string): string | null } | null | undefined, localStore: { getItem(key: string): string | null } | null | undefined): string;
export function detectScribeIntent(text: string): ScribeIntentHit | null;
export function scribeSuggestionLine(amuletName: string, companionName?: string): string;
