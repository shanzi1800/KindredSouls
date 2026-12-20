/** E171.4 tsc 声明（e1713ManageSubscription.d.mts 同形制）——灵宠交互质感精修纯核形状 */
export interface E1714StylePaletteItem { name: string; hex: string; }
export interface E1714StyleCard {
  palette: E1714StylePaletteItem[];
  keyword: string;
  lookSummary: string;
  styleNote: string;
  timeSlot: string;
  source: 'model' | 'fallback';
  dynamic?: boolean;
  seasonBucket?: 'cool' | 'warm';
  reason?: string;
}
export interface E1714StyleCardCtx {
  lang?: string;
  now?: number | string | Date;
  timezone?: string | null;
  hour?: number | null;
  season?: string | null;
}
export interface E1714RoadtripContext {
  pending: boolean;
  reroute: boolean;
  followUp: boolean;
  recentTravel: boolean;
  continue: boolean;
  mode: 'reroute' | 'followup' | null;
  avoid: string[];
}
export interface E1714StreamFilter {
  push(t: string): void;
  flush(): void;
  reset(): void;
  pending(): boolean;
}
export const E1714_LANGS: readonly string[];
export const E1714_REROUTE: Readonly<Record<string, { readonly label: string; readonly msg: string }>>;
export const E1714_LINEN_RE: RegExp;
export declare function e1714RerouteCopy(lang: string): { label: string; msg: string };
export declare function e1714IsRerouteAsk(text: string, lang?: string): boolean;
export declare function e1714IsFollowUpAsk(text: string, lang?: string): boolean;
export declare function e1714CandidatesOf(text: string): string[];
export declare function e1714AvoidList(history?: Array<{ role: string; content: string }>, n?: number): string[];
export declare function e1714RoadtripContext(p: { userText: string; lang?: string; history?: Array<{ role: string; content: string }> }): E1714RoadtripContext;
export declare function e1714BuildRouteTagLine(lang: string): string;
export declare function e1714BuildRoadtripContinuationBlock(lang: string, o?: { avoid?: string[]; mode?: 'reroute' | 'followup' }): string;
export declare function e1714StyleAsk(text: string): boolean;
export declare function e1714BuildStyleProtocolBlock(lang: string, o?: { seasonLabel?: string }): string;
export declare function e1714ParseStyleTag(text: string): Record<string, unknown> | null;
export declare function e1714SeasonBucket(ctx?: E1714StyleCardCtx): 'cool' | 'warm';
export declare function e1714FallbackStyleCard(ctx?: E1714StyleCardCtx): E1714StyleCard;
export declare function e1714CleanStyleCard(raw: unknown, ctx?: E1714StyleCardCtx): E1714StyleCard;
export declare function e1714ApplyStyleCard<T extends object>(tpl: T | null, card?: E1714StyleCard | null): T | null;
export declare function e1714CleanMarkdown(text: string): string;
export declare function e1714CreateMarkdownFilter(onClean: (clean: string) => void): E1714StreamFilter;
export declare function e1714StripHiddenTags(text: string): string;
export declare function e1714ParseHiddenTags(text: string): { routes?: string[]; style?: Record<string, unknown> };
export declare function e1714CreateHiddenTagFilter(
  onClean: (clean: string) => void,
  onTag: (tag: { routes?: string[]; style?: Record<string, unknown> }) => void,
): E1714StreamFilter;
export declare function e1714VisibleText(text: string): string;
