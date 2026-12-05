/**
 * 🔒 E163.5（主公军令 2026-12-05）：账号级首次付费语种永久锁 × 未付费严禁显灵宠 —— 纯核（前后端单源）
 *
 *   刀一  hasPaidEntitlement：是否已满足「最低 $4.99 首次付费」门槛（新四档 SKU ＋ 按盘 once 名单 ＋ 历史权益位）
 *        createLocaleLockStore：user_locale_locks 表读写（Write-Once：Prefer: resolution=ignore-duplicates ＝ INSERT…ON CONFLICT DO NOTHING）
 *        · 表缺席（DDL 未执行）⇒ unavailable ⇒ 调用方 fail-open（权益照发、锁不落、告警一次）
 *        · `memory` 模式＝沙盒态本地验收专用内存栈（仅 PAYMENT_MODE=sandbox 且 E1635_LOCK_STORE=memory 时由 server 接线）
 *   刀三  权威轻奢字典（严禁机翻；三键六语，{lang} 代入当前语种原生名称）
 *
 * ⚠️ 本文件须为纯 JS（无 TS、无 Node 专有 API）；类型面见 e1635LocaleLock.d.mts。
 */

import { e162TierOf } from '../../../lib/commercial/e162Kernel.mjs';

export const E1635_LOCALES = Object.freeze(['zh', 'en', 'fr', 'es', 'th', 'vi']);
export const E1635_LOCALE_SET = new Set(E1635_LOCALES);
/** 语种原生名称（{lang} 占位符代入值——军令钦定：中文 / English / Français / Español / ไทย / Tiếng Việt） */
export const E1635_LANG_SELF = Object.freeze({ zh: '中文', en: 'English', fr: 'Français', es: 'Español', th: 'ไทย', vi: 'Tiếng Việt' });
/** 最低首付门槛（美元）——仅作文档/校验展示；真实判定以权益位为准 */
export const E1635_MIN_FIRST_PAY_USD = 4.99;
export const E1635_LOCK_TABLE = 'user_locale_locks';

/** 六语权威字典（刀三；逐字取自主公军令，严禁改写） */
export const E1635_I18N = Object.freeze({
  locale_lock_prepay_notice: Object.freeze({
    zh: '语种确认：首次付费后，本账号将永久锁定为「{lang}」，后续不可更换；如需切换其他语种，请使用新邮箱登录并解锁。',
    en: 'Language Notice: Upon your first purchase, this account will be permanently locked to {lang}. To use another language later, please sign in with a new email address.',
    fr: 'Confirmation de langue : Dès votre premier achat, ce compte sera définitivement verrouillé en {lang}. Pour changer de langue, veuillez utiliser une nouvelle adresse e-mail.',
    es: 'Aviso de idioma: Tras tu primera compra, esta cuenta quedará bloqueada permanentemente en {lang}. Para usar otro idioma, regístrate con un nuevo correo electrónico.',
    th: 'ยืนยันภาษา: หลังชำระเงินครั้งแรก บัญชีนี้จะล็อกเป็นภาษา{lang}ถาวร หากต้องการเปลี่ยนภาษาในภายหลัง กรุณาเข้าสู่ระบบด้วยอีเมลใหม่',
    vi: 'Lưu ý ngôn ngữ: Sau lần thanh toán đầu tiên, tài khoản sẽ khóa cố định theo {lang}. Nếu muốn đổi ngôn ngữ, vui lòng đăng nhập bằng email mới.',
  }),
  locale_locked_tooltip: Object.freeze({
    zh: '本账号已于首次付费时永久锁定为「{lang}」，不支持更换语种。如需体验其他语言，请退出并使用新邮箱登录解锁。',
    en: 'This account is permanently locked to {lang} from your first purchase. To switch languages, please sign out and register with a new email address.',
    fr: 'Ce compte est définitivement verrouillé en {lang} depuis votre premier achat. Pour changer de langue, déconnectez-vous et utilisez un nouvel e-mail.',
    es: 'Esta cuenta quedó bloqueada permanentemente en {lang} tras tu primera compra. Para cambiar de idioma, cierra sesión e ingresa con un nuevo correo.',
    th: 'บัญชีนี้ถูกล็อกเป็นภาษา{lang}ถาวรตั้งแต่การชำระเงินครั้งแรก หากต้องการเปลี่ยนภาษา กรุณาออกจากระบบและใช้อีเมลใหม่',
    vi: 'Tài khoản này đã được khóa cố định theo {lang} từ lần thanh toán đầu tiên. Để đổi ngôn ngữ, vui lòng đăng xuất và dùng email mới.',
  }),
  locale_locked_badge: Object.freeze({
    zh: '语种已永久锁定',
    en: 'Language Locked',
    fr: 'Langue verrouillée',
    es: 'Idioma bloqueado',
    th: 'ล็อกภาษาถาวรแล้ว',
    vi: 'Đã khóa ngôn ngữ',
  }),
});

/** 语种归一：仅收 zh|en|fr|es|th|vi（取前两位小写）；非法 ⇒ '' */
export function e1635NormLocale(raw) {
  const s = String(raw == null ? '' : raw).trim().toLowerCase().slice(0, 2);
  return E1635_LOCALE_SET.has(s) ? s : '';
}

/** 取词：key × locale；{lang} 代入语种原生名称（缺语种回退 en；法/西/泰/越提示条受控多行换行由 CSS 负责） */
export function e1635Text(key, locale, vars) {
  const table = E1635_I18N[key];
  if (!table) return '';
  const loc = e1635NormLocale(locale) || 'en';
  const v = Object.assign({ lang: E1635_LANG_SELF[loc] || loc }, vars || {});
  return String(table[loc] || table.en).replace(/\{lang\}/g, () => String(v.lang));
}

function _listPaid(list) {
  return Array.isArray(list) && list.length > 0;
}
function _flagActive(p, flag, expKey, now) {
  if (p[flag] !== true && !(p[flag] && typeof p[flag] === 'object')) return false;
  const exp = (p[flag] && (p[flag].expires_at || p[flag].exp)) || p[expKey];
  return !exp || now.getTime() < new Date(exp).getTime();
}

/**
 * 是否已满足最低 $4.99 首次付费门槛（灵宠/对话舱解锁的账号级硬门禁）。
 * 与 resolveFamiliarChatAuth 权益谓词同源并集：新四档 SKU（VIP/月卡/单次/三场景包）＋ 按盘 once 名单 ＋ 历史权益位。
 */
export function e1635HasPaidEntitlement(plans, now) {
  const p = plans || {};
  const ts = now instanceof Date ? now : new Date(now === undefined ? Date.now() : now);
  if (e162TierOf(p, ts) !== 'free') return true;
  if (p.single_report === true || p.resonance_bundle_3 === true) return true;
  if (_listPaid(p.resonance_bundle_pairs)) return true;
  if (_listPaid(p.wealth_once_charts) || _listPaid(p.compatibility_once_charts) || _listPaid(p.tarot_daily_once_charts)) return true;
  if (p.wealth_once === true || p.compatibility_once === true) return true;
  if (p.wealth_monthly_report === true || p.wealth_yearly_report === true) return true;
  if (p.compatibility_monthly_report === true || p.compatibility_yearly_report === true) return true;
  if (_flagActive(p, 'all_pass_yearly', 'all_pass_expires_at', ts)) return true;
  if (_flagActive(p, 'all_pass_monthly', 'all_pass_monthly_expires_at', ts)) return true;
  const vip = p.star_monthly_vip;
  if (vip === true || (vip && typeof vip === 'object')) {
    const used = Number((vip && vip.star_monthly_wealth_used) ?? p.star_monthly_wealth_used ?? 0) || 0;
    const allow = Number((vip && vip.star_monthly_wealth_allowance) ?? p.star_monthly_wealth_allowance ?? 0) || 0;
    if (allow > used) return true;
  }
  return false;
}

/** 落锁行形状守卫（读回 / 注入共用） */
export function e1635LockRow(row) {
  const loc = e1635NormLocale(row && row.locked_locale);
  if (!loc) return null;
  return {
    lockedLocale: loc,
    lockedAt: String((row && row.locked_at) || '') || null,
    firstOrderSku: String((row && row.first_order_sku) || '') || null,
  };
}

/**
 * 落锁存储栈。
 * @param {{ baseUrl?: string, apiKey?: string, fetchImpl?: Function, memory?: boolean }} opts
 *   fetchImpl(url, init) ⇒ Response 风格 { ok, status, json(), text() }（server 以 safeFetch 注入）
 */
export function createLocaleLockStore(opts) {
  const o = opts || {};
  const base = String(o.baseUrl || '').replace(/\/+$/, '');
  const key = String(o.apiKey || '');
  const fetchImpl = o.fetchImpl || (typeof fetch !== 'undefined' ? (u, i) => fetch(u, i) : null);
  const mem = o.memory ? new Map() : null;
  const headers = (extra) => Object.assign({ apikey: key, Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' }, extra || {});
  const unavailable = (stage, status) => ({ ok: false, written: false, unavailable: true, stage, status: status === undefined ? null : status });

  if (mem) {
    return {
      async read(userId) {
        const row = mem.get(String(userId));
        return { ok: true, lock: row ? e1635LockRow(row) : null };
      },
      async writeOnce(userId, locale, sku) {
        const uid = String(userId);
        const loc = e1635NormLocale(locale);
        if (!uid || !loc) return { ok: false, written: false, skipped: 'BAD_INPUT' };
        if (mem.has(uid)) return { ok: true, written: false, kept: e1635LockRow(mem.get(uid)) };
        mem.set(uid, { user_id: uid, locked_locale: loc, locked_at: new Date().toISOString(), first_order_sku: String(sku || '') });
        return { ok: true, written: true, lock: e1635LockRow(mem.get(uid)) };
      },
      async clear(userId) {
        mem.delete(String(userId));
        return { ok: true };
      },
      mode: 'memory',
    };
  }

  return {
    mode: 'rest',
    async read(userId) {
      const uid = String(userId || '');
      if (!uid || !base || !key || !fetchImpl) return { ok: false, lock: null, unavailable: true, stage: 'config' };
      try {
        const r = await fetchImpl(`${base}/rest/v1/${E1635_LOCK_TABLE}?user_id=eq.${encodeURIComponent(uid)}&select=locked_locale,locked_at,first_order_sku&limit=1`, { headers: headers() });
        if (!r.ok) return unavailable('read', r.status);
        const rows = await r.json();
        const row = Array.isArray(rows) && rows[0] ? rows[0] : null;
        return { ok: true, lock: row ? e1635LockRow(row) : null };
      } catch (e) {
        return unavailable('read', null);
      }
    },
    async writeOnce(userId, locale, sku) {
      const uid = String(userId || '');
      const loc = e1635NormLocale(locale);
      if (!uid || !loc) return { ok: false, written: false, skipped: 'BAD_INPUT' };
      if (!base || !key || !fetchImpl) return { ok: false, written: false, unavailable: true, stage: 'config' };
      try {
        // Write-Once：PostgREST `resolution=ignore-duplicates` ＝ INSERT … ON CONFLICT (user_id) DO NOTHING（主键即幂等锁）
        const r = await fetchImpl(`${base}/rest/v1/${E1635_LOCK_TABLE}`, {
          method: 'POST',
          headers: headers({ Prefer: 'resolution=ignore-duplicates, return=minimal' }),
          body: JSON.stringify({ user_id: uid, locked_locale: loc, locked_at: new Date().toISOString(), first_order_sku: String(sku || '') }),
        });
        if (r.status === 409) return { ok: true, written: false, kept: true }; // 已存在 ⇒ 永不覆盖
        if (!r.ok) return unavailable('write', r.status);
        const back = await this.read(uid);
        return { ok: true, written: true, lock: back.lock };
      } catch (e) {
        return unavailable('write', null);
      }
    },
    async clear(userId) {
      const uid = String(userId || '');
      if (!uid || !base || !key || !fetchImpl) return { ok: false };
      try {
        const r = await fetchImpl(`${base}/rest/v1/${E1635_LOCK_TABLE}?user_id=eq.${encodeURIComponent(uid)}`, { method: 'DELETE', headers: headers({ Prefer: 'return=minimal' }) });
        return { ok: r.ok };
      } catch (e) {
        return { ok: false };
      }
    },
  };
}

/** 前端账号态缓存键（/api/me 快照；登出/切号必清） */
export const E1635_ACCOUNT_LS_KEY = 'ks_e1635_account';
/** 前端账号态刷新事件名（付讫回调 / 沙盒重置后派发 ⇒ App 级监听重拉 /api/me） */
export const E1635_ACCOUNT_EVENT = 'ks:e1635-account-refresh';

/** 账号态快照守卫（localStorage 读回） */
export function e1635ParseAccount(raw) {
  let o = raw;
  if (typeof raw === 'string') {
    try { o = JSON.parse(raw); } catch { return null; }
  }
  if (!o || typeof o !== 'object') return null;
  const loc = e1635NormLocale(o.lockedLocale);
  return {
    userId: String(o.userId || '') || null,
    hasPaidEntitlement: o.hasPaidEntitlement === true,
    lockedLocale: loc || null,
    lockedAt: String(o.lockedAt || '') || null,
    firstOrderSku: String(o.firstOrderSku || '') || null,
    fetchedAt: Number(o.fetchedAt) || 0,
  };
}

/**
 * 拉取账号态（GET /api/me）并落快照。
 * @returns {Promise<{userId:string,hasPaidEntitlement:boolean,lockedLocale:string|null,lockedAt?:string|null,firstOrderSku?:string|null,fetchedAt:number}|null>}
 *   无 token / 网络/鉴权失败 ⇒ null（调用方按「未知＝不显灵宠」fail-closed 处理）
 */
export async function e1635FetchAccount(token, opts) {
  const o = opts || {};
  if (!token) return null;
  try {
    const res = await (o.fetchImpl || fetch)('/api/me', { headers: { Authorization: `Bearer ${token}` } });
    if (!res.ok) return null;
    const j = await res.json();
    const acct = {
      userId: String(j.userId || ''),
      hasPaidEntitlement: j.hasPaidEntitlement === true,
      lockedLocale: e1635NormLocale(j.lockedLocale) || null,
      lockedAt: String(j.lockedAt || '') || null,
      firstOrderSku: String(j.firstOrderSku || '') || null,
      fetchedAt: Date.now(),
    };
    if (o.storage) { try { o.storage.setItem(E1635_ACCOUNT_LS_KEY, JSON.stringify(acct)); } catch { /* noop */ } }
    if (o.notify && typeof window !== 'undefined') { try { window.dispatchEvent(new Event(E1635_ACCOUNT_EVENT)); } catch { /* noop */ } }
    return acct;
  } catch {
    return null;
  }
}
