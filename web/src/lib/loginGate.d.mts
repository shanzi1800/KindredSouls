export const LOGIN_GATE_TESTID: string;
export const LOGIN_GATE_EMAIL_TESTID: string;
export const LOGIN_GATE_SEND_TESTID: string;
export const LOGIN_GATE_GOOGLE_TESTID: string;
export const LOGIN_PILL_TESTID: string;
export const PENDING_CHECKOUT_KEY: string;
export const LOGIN_GATE_KINDS: readonly string[];
export const LOGIN_GATE_LANGS: readonly string[];
export const LOGIN_GATE_TEXT: Readonly<Record<string, Readonly<Record<string, string>>>>;
export function loginGateText(key: string, lang: string): string;
export function e1637MaskEmail(email: string | null | undefined): string;
export function subscribeLoginGate(fn: (v: LoginGateState | null) => void): () => void;
export interface LoginGateState {
  kind: 'purchase' | 'login';
  plan: string | null;
  source: string;
  resume: ((token: string, plan: string) => void) | null;
  onClose: (() => void) | null;
}
export function openLoginGate(payload: {
  kind?: 'purchase' | 'login';
  plan?: string | null;
  source?: string;
  resume?: (token: string, plan: string) => void;
  onClose?: () => void;
}): LoginGateState | null;
export function closeLoginGate(): LoginGateState | null;
export function getLoginGate(): LoginGateState | null;
export function clearPendingCheckout(store: Storage | null | undefined): void;
