/**
 * 🔒 E163.5 刀二（主公军令 2026-12-05）：账号语种永久锁 —— 前端同步核
 *   · e1635PreRenderSync：首帧前校准（快照＋本会话 userId 双验 ⇒ i18n / URL ?lang= 立即对齐 lockedLocale）
 *   · useE1635Lock：登录态驱动（挂载 / auth 事件 / 付讫刷新事件 / 窗口回焦 ⇒ 重拉 /api/me）
 *   · e1635ApplyLockedLocale：锁定语种应用（三处共用；财富页带 lang 入参被纠偏时整页重载一次保证零残留）
 */
import { useEffect, useState } from 'react';
import i18n from '../i18n';
import { supabase } from './supabase';
import {
  E1635_ACCOUNT_EVENT, E1635_ACCOUNT_LS_KEY, e1635FetchAccount, e1635ParseAccount, type E1635Account,
} from './e1635LocaleLock.mjs';

export function e1635ReadAccountSnapshot(): E1635Account | null {
  try { return e1635ParseAccount(window.localStorage.getItem(E1635_ACCOUNT_LS_KEY)); } catch { return null; }
}

export function e1635ClearAccountSnapshot(): void {
  try { window.localStorage.removeItem(E1635_ACCOUNT_LS_KEY); } catch { /* noop */ }
}

/** 应用锁定语种；返回 true ⇒ 已触发整页重载（调用方勿再续做） */
export async function e1635ApplyLockedLocale(locked: string): Promise<boolean> {
  try {
    const cur = String(i18n.language || '').split('-')[0];
    const u = new URL(window.location.href);
    const qLang = u.searchParams.get('lang');
    if (qLang && qLang !== locked) {
      u.searchParams.set('lang', locked);
      if (window.location.pathname.startsWith('/wealth')) {
        window.location.replace(u.toString());
        return true;
      }
      window.history.replaceState(null, '', u.toString());
    }
    if (cur !== locked) await i18n.changeLanguage(locked);
    try { document.documentElement.lang = locked; } catch { /* noop */ }
  } catch { /* noop */ }
  return false;
}

function _sessionUserId(id: string | null | undefined): string {
  return id ? String(id) : '';
}

/** 首帧前校准：本地快照有锁且属本会话账号 ⇒ 立即对齐（快照过期由随后的 /api/me 真值纠正） */
export function e1635PreRenderSync(): void {
  (async () => {
    try {
      const snap = e1635ReadAccountSnapshot();
      if (!snap || !snap.lockedLocale || !snap.userId) return;
      const { data: { session } } = await supabase.auth.getSession();
      if (_sessionUserId(session?.user?.id) !== snap.userId) return;
      await e1635ApplyLockedLocale(snap.lockedLocale);
    } catch { /* noop */ }
  })();
}

/** 锁定语种（null＝未锁 / 匿名）；副作用：登录后自动校准 UI 语种与 URL */
export function useE1635Lock(): string | null {
  const [locked, setLocked] = useState<string | null>(() => e1635ReadAccountSnapshot()?.lockedLocale ?? null);
  useEffect(() => {
    let alive = true;
    let seq = 0;
    const sync = async () => {
      const my = ++seq;
      try {
        const { data: { session } } = await supabase.auth.getSession();
        if (!alive || my !== seq) return;
        const token = session?.access_token || null;
        if (!token) { e1635ClearAccountSnapshot(); setLocked(null); return; }
        const acct = await e1635FetchAccount(token, { storage: window.localStorage, notify: false });
        if (!alive || my !== seq) return;
        // 快照与本会话账号不符 ⇒ 不采信（fail-closed：绝不冒领他人锁）
        if (!acct || _sessionUserId(acct.userId) !== _sessionUserId(session?.user?.id)) return;
        setLocked(acct.lockedLocale);
        if (acct.lockedLocale) await e1635ApplyLockedLocale(acct.lockedLocale);
      } catch { /* noop */ }
    };
    void sync();
    const onEv = () => { void sync(); };
    const onFocus = () => { if (document.visibilityState === 'visible') void sync(); };
    window.addEventListener(E1635_ACCOUNT_EVENT, onEv);
    window.addEventListener('focus', onFocus);
    const { data: { subscription } } = supabase.auth.onAuthStateChange((ev) => {
      if (ev === 'SIGNED_IN' || ev === 'SIGNED_OUT' || ev === 'USER_UPDATED') void sync();
    });
    return () => {
      alive = false;
      window.removeEventListener(E1635_ACCOUNT_EVENT, onEv);
      window.removeEventListener('focus', onFocus);
      subscription.unsubscribe();
    };
  }, []);
  return locked;
}
