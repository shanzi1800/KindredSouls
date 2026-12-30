// ═══════════════════════════════════════════════════════════════════════════
// 🛡️ E195-A（主公军令 2026-12-29）：零 DDL 本人本命锚定 —— 纯逻辑核
//   存储：user_profiles.paid_plans.natal_anchor = { birthDate, birthTime, birthCity, anchoredAt, source }
//         ＋ 镜像写入既有列 user_profiles.birth_date（仅当该列为空；盘活既有读取方）。
//   写规则：空则写入、非空绝不覆盖（防手滑锁死后被静默改写；更正走 support 人工通道）。
//   强校验：仅「月度通行证 / VIP 年度全通」的双人缘分报告要求 d1 或 d2 命中锚定日期（只比日期，
//           不卡时刻与城市）；游客 / 单次解锁 / 三场景包 / 尚无锚定的老账号一律放行。
//   零网络 / 零 DOM：落库经「可注入 fetch」适配（测试注入内存实现）。
// ═══════════════════════════════════════════════════════════════════════════

/** 须「包含本人」的生效权益（method 即权益解析结果；游客 / once / bundle3 不在其列） */
export const E195_ANCHOR_METHODS = Object.freeze(['kindred_pass_monthly', 'kindred_vip_annual']);
export const E195_ANCHOR_MISMATCH_CODE = 'NATAL_ANCHOR_MISMATCH';

function _pad(n) { return String(n).padStart(2, '0'); }
function _valid(y, m, d) {
  const t = new Date(Date.UTC(y, m - 1, d));
  return t.getUTCFullYear() === y && t.getUTCMonth() === m - 1 && t.getUTCDate() === d;
}

/** 标准化出生日期 ⇒ 'YYYY-MM-DD'；无法解析或非法日期 ⇒ null */
export function e195NormalizeBirthDate(v) {
  if (typeof v !== 'string') return null;
  const m = v.trim().match(/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})$/);
  if (!m) return null;
  const y = Number(m[1]), mo = Number(m[2]), d = Number(m[3]);
  if (!_valid(y, mo, d)) return null;
  return `${y}-${_pad(mo)}-${_pad(d)}`;
}

/** 当前账号锚定日期：优先 paid_plans.natal_anchor.birthDate，回退既有列 birth_date；两处皆空 ⇒ null */
export function e195AnchorDateOf(plans, birthDateCol) {
  const a = (plans && typeof plans.natal_anchor === 'object' && plans.natal_anchor) || null;
  return e195NormalizeBirthDate(a && a.birthDate) || e195NormalizeBirthDate(birthDateCol) || null;
}

/** 该权益是否要求双人报告包含本人 */
export function e195AnchorRequired(method) {
  return E195_ANCHOR_METHODS.indexOf(String(method)) !== -1;
}

/**
 * 强校验（纯函数）。
 * @returns {{ok:true}|{ok:false,code:string,anchorDate:string}}
 */
export function e195AnchorCheck({ method, anchorDate, d1, d2 }) {
  if (!e195AnchorRequired(method) || !anchorDate) return { ok: true };
  const a = e195NormalizeBirthDate(d1);
  const b = e195NormalizeBirthDate(d2);
  if (a === anchorDate || b === anchorDate) return { ok: true };
  return { ok: false, code: E195_ANCHOR_MISMATCH_CODE, anchorDate };
}

function _clip(v) {
  return (typeof v === 'string' && v.trim()) ? v.trim().slice(0, 80) : null;
}

/** 构造锚定记录；出生日期无法标准化 ⇒ null（拒绝写入空壳） */
export function e195BuildNatalAnchor({ birthDate, birthTime, birthCity, source, now } = {}) {
  const bd = e195NormalizeBirthDate(birthDate);
  if (!bd) return null;
  const d = now == null ? new Date() : (now instanceof Date ? now : new Date(now));
  return {
    birthDate: bd,
    birthTime: _clip(birthTime),
    birthCity: _clip(birthCity),
    anchoredAt: (isNaN(d.getTime()) ? new Date() : d).toISOString(),
    source: String(source || 'unknown'),
  };
}

/** 把响应/行记录折算成「是否已锚定」（供读-合并-写判定） */
export function e195AnchorFromRow(row) {
  const plans = (row && row.paid_plans && typeof row.paid_plans === 'object') ? row.paid_plans : {};
  return { plans, anchor: (plans.natal_anchor && typeof plans.natal_anchor === 'object') ? plans.natal_anchor : null, birthDateCol: (row && row.birth_date) || null };
}

/**
 * 落库写入器（工厂；fetch 可注入）。
 * @param {{fetchImpl: Function, env: object}} deps
 * @returns {(userId: string, anchorInput: object) => Promise<{ok:boolean, skipped?:boolean, reason?:string}>}
 */
export function e195CreateNatalAnchorWriter({ fetchImpl, env } = {}) {
  return async function e195WriteNatalAnchor(userId, anchorInput) {
    const SB_URL = env && env.SUPABASE_URL;
    const SB_KEY = env && env.SUPABASE_SERVICE_KEY;
    if (!SB_URL || !SB_KEY || !userId || typeof fetchImpl !== 'function') return { ok: false, skipped: true, reason: 'STORE_ABSENT' };
    const anchor = e195BuildNatalAnchor(anchorInput || {});
    if (!anchor) return { ok: false, skipped: true, reason: 'INVALID_BIRTH_DATE' };
    try {
      const headers = { apikey: SB_KEY, Authorization: `Bearer ${SB_KEY}`, 'Content-Type': 'application/json' };
      const q = `${SB_URL}/rest/v1/user_profiles?user_id=eq.${encodeURIComponent(userId)}&select=paid_plans,birth_date&limit=1`;
      const r = await fetchImpl(q, { headers });
      const rows = r && r.ok ? await r.json() : [];
      const cur = e195AnchorFromRow(Array.isArray(rows) ? rows[0] : null);
      // 🔴 空则写入、非空绝不覆盖（服务端唯一真源，前端传值不参与覆盖判定）。
      //   「空」的口径与闸门读取同源（natal_anchor.birthDate → 回退 birth_date 列），避免两处真值分裂。
      if (e195AnchorDateOf(cur.plans, cur.birthDateCol)) return { ok: true, skipped: true, reason: 'ALREADY_ANCHORED' };
      const merged = Object.assign({}, cur.plans, { natal_anchor: anchor });
      const body = { paid_plans: merged, birth_date: anchor.birthDate, updated_at: anchor.anchoredAt }; // 镜像既有列（走到此处该列必为空）
      const w = await fetchImpl(`${SB_URL}/rest/v1/user_profiles?user_id=eq.${encodeURIComponent(userId)}`, {
        method: 'PATCH', headers: Object.assign({}, headers, { Prefer: 'return=minimal' }), body: JSON.stringify(body),
      });
      const ok = !!(w && w.ok);
      if (!ok) console.warn(`[E195-A] natal anchor PATCH FAIL status=${w && w.status} user=${String(userId).slice(0, 8)}`);
      return { ok, status: w && w.status };
    } catch (e) {
      console.warn('[E195-A] natal anchor write error: ' + ((e && e.message) || e));
      return { ok: false, reason: 'WRITE_ERROR' };
    }
  };
}
