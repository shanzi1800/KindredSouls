/**
 * dailyChatSession.mjs —— 对话舱按日会话固化核（E113-刀三/刀四 · 主公军令 2026-11-01）
 * ═══════════════════════════════════════════════════════════════════════════
 * 军令钦定：对话记录按自然日 24:00 固化（根治「关舱重开丢历史＋首语复读」）：
 *   缓存键  ks_chat_session_${chartSig}_${YYYY-MM-DD}
 *   形状    DailyChatSession {
 *             chartSig: string,
 *             dateStr: string,          // YYYY-MM-DD（本地自然日口径）
 *             expireAt: number,         // 当日 23:59:59.999 毫秒时间戳
 *             messages: Array<{ id: string,
 *               sender: 'user' | 'familiar', text: string, timestamp: number }>,
 *           }
 * 生命周期（军令钦定三则）：
 *   ① 消息变更实时写入 localStorage；
 *   ② 重新打开对话框先查未过期会话——存在且 messages.length > 0 ⇒ 直接复原
 *      全部聊天历史，禁止重复追加首句开场白；
 *   ③ now > expireAt（跨当日 24:00）⇒ 缓存失效自动清理。
 * 伴生（刀四）：ks_familiar_lastchat_day 本地日标记——跨自然日判定真源
 *   （lastChatDay < today 且无当日新解锁报告 ⇒ 首语流转今日幸运锦囊问候）。
 * 🔴 纪律：纯逻辑核（零 DOM/零 i18n/零网络；storage 注入可单测）；
 *    静态字面量键名；坏档/隐私模式/写满额一律 fail-soft（绝不阻断对话流）。
 */

export const LASTCHAT_DAY_KEY = 'ks_familiar_lastchat_day';

/* 🆕 E142.1-刀一（主公军令 2026-11-17）：问候模式持久化白名单 —— 关窗重开
 *  禁跌冷启动兜底语（存档模式合法值闭集；存/读两侧同源净化）。 */
export const HELLO_MODES = Object.freeze([
  'sweet', 'soothe', 'plain', 'daily', 'mood', 'p1queue',
  'love_core', 'love_monthly', 'love_yearly',
  'wealth_core', 'wealth_monthly', 'wealth_yearly',
]);

/** 问候模式形状守卫（白名单唯一，坏值 ⇒ undefined——fail-closed） */
function sanitizeHelloMode(v) {
  return (typeof v === 'string' && HELLO_MODES.indexOf(v) !== -1) ? v : undefined;
}

/* 🆕 E143-刀三（军令 2026-11-17）：显式记忆星光微标会话去重集合 —— 单会话
 * 同一类型微标恰 1 次（存/读同源净化；白名单真源＝astralMemoryBadge.mjs
 * ASTRAL_BADGE_TYPES——此处内联防循环依赖，e143 闸门同步锁死）。 */
const E143_BADGE_TYPES = ['name_first', 'p1_first', 'mood_first'];
function sanitizeBadgeLog(v) {
  if (!Array.isArray(v)) return undefined;
  const clean = v.filter((x) => typeof x === 'string' && E143_BADGE_TYPES.indexOf(x) !== -1);
  return clean.length ? clean.slice(0, E143_BADGE_TYPES.length) : undefined;
}

const MAX_MSGS = 200;   // 写入条数上限（防 localStorage 无限膨胀）
const MAX_TEXT = 4000;  // 单条文本截断护栏（长流式回复）

/* 🐂 E171.7（主公军令 2026-12-22）：过期日会话键自动清扫 ＋ 写满配额自愈重试
 *   病灶（E171.6 体检）：日会话键按 chartSig × 日期分键，过期键只在读到「同日同盘」键时才删
 *   ⇒ 其余过期键永不清理，重度老用户长期累积写满 5MB ⇒ 当日会话与其他本地状态静默丢写。
 *   铁律：只动 ks_chat_session_* 且末尾严格为 _YYYY-MM-DD 的键；日期严格早于 todayDateKey 才删；
 *        今日键、无日期尾的键、一切其他 ks_* / sb-* / soul_* 键 100% 不碰。 */
const SESSION_KEY_PREFIX = 'ks_chat_session_';
const SESSION_KEY_DATE_RE = /^ks_chat_session_.+_(\d{4}-\d{2}-\d{2})$/;
const DATE_KEY_RE = /^\d{4}-\d{2}-\d{2}$/;

/** 遍历键名快照（先收集再删——边遍历边删会错位跳键）；任何异常一律空数组 */
function listStorageKeys(store) {
  const out = [];
  try {
    if (!store || typeof store.key !== 'function' || !Number.isFinite(Number(store.length))) return out;
    const n = Number(store.length);
    for (let i = 0; i < n; i++) {
      const k = store.key(i);
      if (typeof k === 'string') out.push(k);
    }
  } catch { /* 无痕/受限存储 ⇒ 视同无可清 */ }
  return out;
}

/**
 * 清扫过期日会话键：删除所有「日期严格早于 todayDateKey」的 ks_chat_session_* 键
 * （兼容不同 chartSig 的旧日键）。返回实际删除的键数；无痕/受限/坏入参 ⇒ 0 且绝不抛错。
 * @param {string} todayDateKey 今日本地日期键 YYYY-MM-DD
 * @param {Storage|null} storage localStorage 注入
 */
export function pruneExpiredDailyChatSessions(todayDateKey, storage) {
  if (typeof todayDateKey !== 'string' || !DATE_KEY_RE.test(todayDateKey)) return 0;
  let removed = 0;
  for (const k of listStorageKeys(storage)) {
    if (!k.startsWith(SESSION_KEY_PREFIX)) continue;
    const m = SESSION_KEY_DATE_RE.exec(k);
    if (!m || !(m[1] < todayDateKey)) continue; // 今日键 / 未来键 / 无日期尾 ⇒ 保留
    try {
      storage.removeItem(k);
      removed += 1;
    } catch { /* 单键删除失败不阻断后续清扫 */ }
  }
  return removed;
}

/** 同页同日只扫描一次（按存储实例记日；开舱读取时调用） */
const _e1717PrunedDay = new WeakMap();
export function pruneExpiredDailyChatSessionsOnce(todayDateKey, storage) {
  try {
    if (!storage || typeof storage !== 'object') return 0;
    if (_e1717PrunedDay.get(storage) === todayDateKey) return 0;
    const n = pruneExpiredDailyChatSessions(todayDateKey, storage);
    _e1717PrunedDay.set(storage, todayDateKey);
    return n;
  } catch {
    return 0;
  }
}

/** 写满配额判定（Chromium/Firefox/Safari 的名称与错误码闭集 ＋ message 兜底） */
export function isQuotaExceededError(e) {
  const name = String((e && e.name) || '');
  if (name === 'QuotaExceededError' || name === 'NS_ERROR_DOM_QUOTA_REACHED') return true;
  const code = Number(e && e.code);
  if (code === 22 || code === 1014) return true;
  return /quota/i.test(String((e && e.message) || ''));
}

/** 军令钦定键名：ks_chat_session_${chartSig}_${YYYY-MM-DD} */
export function chatSessionKey(chartSig, dateStr) {
  return `ks_chat_session_${String(chartSig || 'anon')}_${String(dateStr || '')}`;
}

/** 本地日期键 YYYY-MM-DD（与 familiarHome.localDateKey 同口径——军令「自然日」语义） */
export function chatSessionDateKey(d = new Date()) {
  const dt = (d instanceof Date) ? d : new Date(d);
  if (isNaN(dt.getTime())) return '';
  const y = dt.getFullYear();
  const m = dt.getMonth() + 1;
  const day = dt.getDate();
  return `${y}-${String(m).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

/** 当日 23:59:59.999 毫秒时间戳（本地自然日 24:00 为界——军令钦定 expireAt 真值） */
export function dayEndTimestamp(d = new Date()) {
  const dt = (d instanceof Date) ? d : new Date(d);
  if (isNaN(dt.getTime())) return 0;
  return new Date(dt.getFullYear(), dt.getMonth(), dt.getDate(), 23, 59, 59, 999).getTime();
}

/** 形状守卫：单条消息合法（sender 军令钦定 'user' | 'familiar' 口径） */
function isMsgShape(m) {
  return !!(m && typeof m === 'object'
    && typeof m.id === 'string' && m.id.length > 0
    && typeof m.text === 'string'
    && (m.sender === 'user' || m.sender === 'familiar')
    && Number.isFinite(Number(m.timestamp)));
}

/**
 * 读档（开舱时）——无档/坏档/键值不匹配/已过期（now > expireAt 自动清理）⇒ null。
 * @param {Storage|null} store localStorage 注入
 * @param {string} chartSig 星盘签名（会话缓存键真源）
 * @param {string} dateStr 今日本地日期键 YYYY-MM-DD
 * @param {number} now 当前毫秒时间戳（可注入模拟跨日）
 */
export function loadDailyChatSession(store, chartSig, dateStr, now = Date.now()) {
  try {
    if (!store || typeof store.getItem !== 'function') return null;
    if (typeof dateStr !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return null;
    // 🐂 E171.7：开舱顺手清扫过期日会话键（同页同日仅扫描一次；无痕/受限 ⇒ 0 且不抛）
    pruneExpiredDailyChatSessionsOnce(dateStr, store);
    const key = chatSessionKey(chartSig, dateStr);
    const raw = store.getItem(key);
    if (!raw) return null;
    const v = JSON.parse(raw);
    const ok = v && typeof v === 'object'
      && String(v.chartSig || '') === String(chartSig || '')
      && String(v.dateStr || '') === dateStr
      && Number.isFinite(Number(v.expireAt))
      && Array.isArray(v.messages);
    if (!ok) { store.removeItem(key); return null; }        // 坏档 ⇒ 即弃即清
    if (Number(v.expireAt) < now) { store.removeItem(key); return null; } // 军令③：过期失效清理
    return {
      chartSig: String(v.chartSig),
      dateStr: String(v.dateStr),
      expireAt: Number(v.expireAt),
      messages: v.messages.filter(isMsgShape),
      // 🆕 E142.1-刀一：存档问候模式随行（旧档无字段 ⇒ undefined ⇒ 调用方模式链重算兑底）
      greetingMode: sanitizeHelloMode(v.greetingMode),
      // 🆕 E143-刀三：微标去重集合随行（旧档无字段 ⇒ undefined ⇒ 调用方空集兑底）
      badgeLog: sanitizeBadgeLog(v.badgeLog),
    };
  } catch {
    return null; // 坏 JSON/隐私模式 ⇒ 视同无档（fail-soft）
  }
}

/**
 * 写档（消息变更实时写入；组件 role 'user'|'assistant' → 军令 sender 口径转换）。
 * 空文本消息（流式空壳占位）不落档；写入顺带维护跨日判定标记 lastChatDay。
 * 🆕 E142.1-刀一（军令 2026-11-17）：可选 greetingMode 入参 —— 问候模式随档
 * 持久化（关窗重开复原不再跌 plain 兜底；白名单外坏值静默丢弃 fail-closed）。
 * 🆕 E143-刀三（军令 2026-11-17）：可选 badgeLog 入参 —— 星光微标会话去重
 * 集合随档持久化（同 greetingMode 形制：白名单净化，坏值字段不写）。
 */
export function saveDailyChatSession(store, chartSig, dateStr, msgs, greetingMode, badgeLog) {
  try {
    if (!store || typeof store.setItem !== 'function') return false;
    if (typeof dateStr !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return false;
    if (!Array.isArray(msgs)) return false;
    const norm = [];
    for (const m of msgs) {
      if (!m || typeof m !== 'object') continue;
      if (m.role !== 'user' && m.role !== 'assistant') continue;
      if (typeof m.text !== 'string' || !m.text) continue;   // 流式空壳不落档
      norm.push({
        id: String(m.id || ''),
        sender: m.role === 'user' ? 'user' : 'familiar',     // 军令钦定 sender 口径
        text: String(m.text).slice(0, MAX_TEXT),
        timestamp: Number.isFinite(Number(m.timestamp)) ? Number(m.timestamp) : Date.now(),
      });
    }
    const sess = {
      chartSig: String(chartSig || 'anon'),
      dateStr: String(dateStr),
      // 🏆 E115 收口修正：expireAt 必须锚 dateStr（写哪天就哪天 24:00 失效）——
      //    旧 dayEndTimestamp() 无参取系统当前日，与 dateStr 脱钩（写档日≠当日
      //    即错位；E113 当日写当日测 = 巧合假绿，跨日即红）。ISO 本地时区锚定
      //    用「dateStr + T00:00:00」无时区后缀形态（按本地解析，非 UTC）。
      expireAt: dayEndTimestamp(new Date(`${dateStr}T00:00:00`)),
      messages: norm.slice(-MAX_MSGS),
      // 🆕 E142.1-刀一：问候模式随档持久化（白名单净化；坏值 ⇒ 字段不写）
      ...(sanitizeHelloMode(greetingMode) ? { greetingMode: sanitizeHelloMode(greetingMode) } : {}),
      // 🆕 E143-刀三：微标去重集合随档持久化（白名单净化；坏值 ⇒ 字段不写）
      ...(sanitizeBadgeLog(badgeLog) ? { badgeLog: sanitizeBadgeLog(badgeLog) } : {}),
    };
    const _write = () => {
      store.setItem(chatSessionKey(chartSig, dateStr), JSON.stringify(sess));
      // 🏆 E113-刀四：跨日判定真源（昨聊过、今无新解锁 ⇒ 首语流转锦囊问候）
      store.setItem(LASTCHAT_DAY_KEY, String(dateStr));
    };
    try {
      _write();
    } catch (e) {
      // 🐂 E171.7：写满配额自愈——先清扫早于本档日期的过期日会话键，再重试 1 次；
      //    仍失败（或非配额类错误）⇒ 静默返回 false，对话流绝不因此中断。
      if (!isQuotaExceededError(e)) return false;
      if (pruneExpiredDailyChatSessions(dateStr, store) <= 0) return false;
      try { _write(); } catch { return false; }
    }
    return true;
  } catch {
    return false; // iOS 无痕/写满额 ⇒ 静默降级（对话流绝不因此中断）
  }
}

/** 读跨日标记（无档/坏格式 ⇒ ''；返回 YYYY-MM-DD） */
export function readLastChatDay(store) {
  try {
    const v = (store && typeof store.getItem === 'function') ? store.getItem(LASTCHAT_DAY_KEY) : null;
    return (typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v)) ? v : '';
  } catch {
    return '';
  }
}

/** 复原转换：军令 sender 口径 → 组件 role 口径（ChatMsg 形状） */
export function sessionToChatMsgs(sess) {
  if (!sess || !Array.isArray(sess.messages)) return [];
  return sess.messages.map((m) => ({
    id: String(m.id),
    role: m.sender === 'user' ? 'user' : 'assistant',
    text: String(m.text),
  }));
}

/**
 * 🐂 E171.7（主公军令 2026-12-22）：对话舱落盘闸——流式吐字期间禁止逐 tick 同步写盘。
 *   病灶：90ms 节流每 tick 更新气泡 ⇒ 触发整份会话（60–130KB）JSON 序列化写 localStorage ⇒ 移动端发热掉帧。
 *   规则：note({streaming:true}) 只置脏并返回 'deferred'（零写盘）；非流式变更即时落盘；
 *        flush() 仅在存在未落盘缓冲时兜底写 1 次（流式结束 / 关舱 / 卸载 / pagehide·切后台）。
 * @param {(withBuffer:boolean) => object|null} snapshot 返回待写档入参包（null ⇒ 无可写）
 * @param {(pack:object) => boolean} save 实际写盘（返回是否成功）
 */
export function e1717CreateChatPersistGate(snapshot, save) {
  let dirty = false;
  let saves = 0;
  let deferred = 0;
  const write = (withBuffer) => {
    const pack = snapshot(withBuffer);
    if (!pack) return 'skipped';
    dirty = false;
    saves += 1;
    return save(pack) ? 'saved' : 'skipped';
  };
  return {
    note({ streaming } = {}) {
      if (streaming) { dirty = true; deferred += 1; return 'deferred'; }
      return write(false);
    },
    flush() {
      if (!dirty) return 'clean';
      return write(true);
    },
    get dirty() { return dirty; },
    get stats() { return { saves, deferred }; },
  };
}
