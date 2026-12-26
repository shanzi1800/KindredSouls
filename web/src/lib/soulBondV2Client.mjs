/**
 * ═══════════════════════════════════════════════════════════════════════════
 * 🏆 E175：灵犀默契 2.0 前端适配层 —— 同款纯规则 + 本地 v2 档 + 云端幂等同步
 * ═══════════════════════════════════════════════════════════════════════════
 * 数值引擎与六语词库逐字复用 lib/soulBondV2.js（前后端单一真源，零逻辑分叉）。
 * 访客：本地 ks_soul_bond_state (v:2) 按同款规则运行；登录用户：云端权威快照覆盖本地。
 * 所有网络调用 fail-soft，绝不阻断对话流；旧版 87/100 档无感升级为 87/999 + 87 星辉积分。
 * ═══════════════════════════════════════════════════════════════════════════
 */
import {
  BOND_V2_VERSION, BOND_XP_MAX, BOND_V2_STORAGE_KEY, BOND_LEVEL_THRESHOLDS_V2,
  STREAK_MILESTONES, BOND_V2_TITLES, BOND_V2_PREFIX, BOND_V2_CARD, BOND_V2_LANGS,
  applyEvent, sanitizeV2State, emptyV2State, migrateLegacyV1, snapshot,
  bondV2StatusLabel, cardText, sanitizeLang, levelOf, dailyCapFor, streakBonusFor,
  validateLocalDate, fullAttendanceMath, HEARTFELT_HINTS,
} from '../../../lib/soulBondV2.js';

export {
  BOND_V2_VERSION, BOND_XP_MAX, BOND_V2_STORAGE_KEY, BOND_LEVEL_THRESHOLDS_V2,
  STREAK_MILESTONES, BOND_V2_TITLES, BOND_V2_PREFIX, BOND_V2_CARD, BOND_V2_LANGS,
  applyEvent, sanitizeV2State, emptyV2State, migrateLegacyV1, snapshot,
  bondV2StatusLabel, cardText, sanitizeLang, levelOf, dailyCapFor, streakBonusFor,
  validateLocalDate, fullAttendanceMath, HEARTFELT_HINTS,
};

/** 用户本地自然日 YYYY-MM-DD */
export function localDateKey(d) {
  const x = d instanceof Date ? d : new Date();
  return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`;
}

/** 读档：v2 直接净化；旧 v1 档（resonanceScore 0–100）无感升级，坏档归零重建 */
export function readV2State(store) {
  try {
    if (!store || typeof store.getItem !== 'function') return emptyV2State();
    const raw = store.getItem(BOND_V2_STORAGE_KEY);
    if (!raw) return emptyV2State();
    const parsed = JSON.parse(raw);
    if (parsed && Number(parsed.v) === BOND_V2_VERSION) return sanitizeV2State(parsed);
    const migrated = migrateLegacyV1(parsed, localDateKey());
    writeV2State(store, migrated);
    return migrated;
  } catch { return emptyV2State(); }
}

/** 写档（白名单净化后落键；隐私模式写满额 ⇒ 静默 false） */
export function writeV2State(store, state) {
  try {
    if (!store || typeof store.setItem !== 'function') return false;
    const clean = sanitizeV2State(state);
    store.setItem(BOND_V2_STORAGE_KEY, JSON.stringify({ ...clean, updated_at: Date.now() }));
    return true;
  } catch { return false; }
}

/** 登录 token（App.tsx 既有 ks_access_token 单一真源；无 ⇒ 访客态） */
function authToken() {
  try {
    const t = sessionStorage.getItem('ks_access_token');
    if (t) return t;
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i) || '';
      if (/^sb-.*-auth-token$/.test(k)) {
        const v = JSON.parse(localStorage.getItem(k) || '{}');
        if (v && v.access_token) return String(v.access_token);
      }
    }
  } catch { /* fail-soft */ }
  return null;
}

async function api(path, body) {
  const token = authToken();
  if (!token) return null;                       // 访客零网络请求
  try {
    const r = await fetch(path, {
      method: body ? 'POST' : 'GET',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      ...(body ? { body: JSON.stringify(body) } : {}),
    });
    if (!r.ok) return null;
    const j = await r.json();
    return (j && j.ok) ? j : null;
  } catch { return null; }
}

/** 开舱拉云端权威快照（缺表降级 / 未登录 ⇒ null，本地态继续生效） */
export async function fetchCloudSnapshot() {
  const j = await api('/api/soul-bond');
  return j && j.snapshot ? j.snapshot : null;
}

/** 首次登录后幂等单向合并旧档（legacy_migrated 已真 ⇒ 后端零改动） */
export async function mergeLegacyCloud(v1) {
  const j = await api('/api/soul-bond/merge-legacy', { state: v1 || {} });
  return j && j.snapshot ? j.snapshot : null;
}

/** 对话流触发钩子：服务端权威入账，返回云端快照或 null（本地态已先行即时更新） */
export async function postCloudEvent({ textLength, hasEmotion }) {
  const j = await api('/api/soul-bond/event', {
    kind: 'chat', textLength, hasEmotion, localDate: localDateKey(),
  });
  return j && j.snapshot ? j.snapshot : null;
}

/** 生日/节日仪式回礼：+15 仅入星辉积分轨，不破坏 999 默契主轨的 90 天物理下限 */
export async function postCloudRitual() {
  const j = await api('/api/soul-bond/event', { kind: 'ritual', localDate: localDateKey() });
  return j && j.snapshot ? j.snapshot : null;
}
