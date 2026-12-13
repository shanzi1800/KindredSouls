/** E168-P0 财富四卡「灵魂释义」真星盘驱动纯核 · 类型声明（wealthInsightEngine.mjs） */
export type WealthInsightLang = 'zh' | 'en' | 'fr' | 'es' | 'th' | 'vi';
export type WealthInsightKey = 'bazi' | 'zodiac' | 'iching';
export interface WealthDateFactors {
  readonly dayMasterIdx: number;
  readonly dayPillar: string;
  readonly dominantElemIdx: number;
  readonly sunIdx: number;
  readonly hexNum: number;
  readonly upperTrigramIdx: number;
  readonly lowerTrigramIdx: number;
  readonly changingLine: number;
}
export interface WealthNatalFactors {
  readonly timeKnown: boolean;
  readonly sunIdx: number;
  readonly ascIdx: number;
  readonly jupiterIdx: number;
  readonly saturnIdx: number;
  readonly house2Idx: number;
  readonly house8Idx: number;
}
export interface WealthInsights {
  readonly bazi: string;
  readonly zodiac: string;
  readonly iching: string;
  readonly source: 'natal' | 'date-only';
  readonly risingKnown: boolean;
  readonly version: string;
}
export const WEALTH_INSIGHT_VERSION: string;
export const WEALTH_INSIGHT_KEYS: readonly WealthInsightKey[];
export const SIGN_EN: readonly string[];
export function wealthDateFactors(birthDate: string): WealthDateFactors | null;
export function wealthNatalFactors(natalMeta: Record<string, unknown> | null | undefined): WealthNatalFactors | null;
export function composeWealthInsights(p: { birthDate: string; natalMeta?: Record<string, unknown> | null; lang?: string }): WealthInsights | null;
export function resolveWealthInsight(reportData: { birthDate?: string; data?: unknown } | null | undefined, key: string, lang?: string): string;
