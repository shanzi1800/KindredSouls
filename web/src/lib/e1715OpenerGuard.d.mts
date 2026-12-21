/** E171.5 类型声明：存图单发防重 × 首句防迟到覆盖 × 开场白时效/时段/单锚点（e1715OpenerGuard.mjs） */
export interface E1715ShareEnv { mobile: boolean; canShareFiles: boolean }
export interface E1715SaveLock { tryAcquire(): boolean; release(): void; isBusy(): boolean }
export interface E1715OpenerTicket { epoch: number; controller: AbortController; signal: AbortSignal }
export interface E1715OpenerGate {
  begin(): E1715OpenerTicket;
  bump(): void;
  accept(epoch: number): boolean;
  currentEpoch(): number;
}
export type E1715Daypart = 'day' | 'evening' | 'night';
export interface E1715Anchor { kind: 'mood' | 'recent' | 'ritual'; value: string }
export interface E1715OpenerBlockOpts {
  daypart: E1715Daypart;
  mood?: string | null;
  freshEvents?: string[];
  ritualName?: string;
  homeCity?: string;
}
export const E1715_OPENER_TIMEOUT_MS: number;
export const E1715_EVENT_TTL_MS: number;
export const E1715_EVENT_TTL_MAX_MS: number;
export const E1715_NIGHT_PHRASES: Readonly<Record<string, readonly string[]>>;
export function e1715IsMobileNav(nav: { userAgent?: string; maxTouchPoints?: number } | undefined | null): boolean;
export function e1715ShareEnv(nav: unknown, FileCtor?: unknown): E1715ShareEnv;
export function e1715ShouldUseWebShare(env: E1715ShareEnv | null | undefined): boolean;
export function e1715IsShareAbort(err: unknown): boolean;
export function e1715DeliverPng(blob: Blob, fileName: string, env: E1715ShareEnv, deps?: {
  share?: (file: unknown) => Promise<unknown>;
  download?: (b: Blob, name: string) => void;
  FileCtor?: new (...a: any[]) => File;
}): Promise<'shared' | 'downloaded' | 'aborted' | 'failed'>;
export function e1715CreateSaveLock(): E1715SaveLock;
export function e1715MoodLocked(x: { helloMode?: string | null; activeMood?: string | null; todayMood?: string | null } | null | undefined): boolean;
export function e1715CreateOpenerGate(Ctrl?: new () => AbortController): E1715OpenerGate;
export function e1715AcceptOpener(s: {
  epochOk?: boolean; open?: boolean; moodLocked?: boolean; userSpoke?: boolean; timedOut?: boolean;
} | null | undefined): boolean;
export function e1715FreshEvents<T extends { events?: string[]; events_ts?: Record<string, number> } | null>(profile: T, now?: number, ttlMs?: number): string[];
export function e1715OpenerProfile<T extends object>(profile: T, now?: number, ttlMs?: number): T;
export function e1715Daypart(hour: number | undefined | null): E1715Daypart;
export function e1715DaypartOfLocalISO(localISO: string | undefined | null, fallbackHour?: number | null): E1715Daypart;
export function e1715HasNightPhrase(lang: string, text: string): boolean;
export function e1715PickAnchor(x: { mood?: string | null; freshEvents?: string[]; ritualName?: string } | null | undefined): E1715Anchor;
export function e1715BuildOpenerBlock(lang: string, o: E1715OpenerBlockOpts): string;
