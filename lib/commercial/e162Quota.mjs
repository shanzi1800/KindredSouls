// ═══════════════════════════════════════════════════════════════════════════
// 🛡️ E162-刀三/刀四（主公军令 2026-12-03）：配额账本 × 硬限额 × 灵宠双层路由 —— 纯逻辑核
//   零网络 / 零 DOM；账本读写经「可注入 store」适配（内存实现＝测试与表缺失兜底；
//   Supabase 实现＝RPC 原子函数 e162_quota_consume，见 db/e162_pricing_quota_and_annual_locks.sql）。
//   零误扣铁律：命中 E160 永久缓存 / 年报封卷归档 / 同日同盘塔罗缓存 ⇒ 消耗严格等于 0；
//   仅在真实发起新一次大模型生成且完整合规落库时原子扣减 1 次；报错回滚不扣额度。
// ═══════════════════════════════════════════════════════════════════════════

export const E162_INPUT_MAX_CHARS = 600;            // 单条用户输入服务端强制截断上限
export const E162_CONTEXT_WINDOW_MEMBER = 8;        // 会员上下文滑动窗口（最近 8 轮）
export const E162_CONTEXT_WINDOW_SINGLE = 6;        // 单次付费用户（最近 6 轮）
export const E162_MAX_ACTIVE_DEVICES = 2;           // 订阅账号同时在线活跃设备上限
export const E162_CHAT_MONTH_TOTAL_CAP = 450;       // 月总硬顶（旗舰＋轻量）

/** 服务端硬限额矩阵（严禁仅做前端校验） */
export const E162_QUOTA_MATRIX = Object.freeze({
  single_report: Object.freeze({ deep_reports: 1, annual_reports: 0, tarot_draws: 1, chat_pro_turns: 10 }),
  resonance_bundle_3: Object.freeze({ deep_reports: 3, annual_reports: 0, tarot_draws: 3, chat_pro_turns: 20 }),
  kindred_pass_monthly: Object.freeze({
    deep_reports: 20, deep_reports_daily: 5, annual_reports: 0,
    tarot_draws: 45, tarot_draws_daily: 2,
    chat_pro_turns: 180, chat_pro_turns_daily: 25, chat_lite_turns: 270, chat_total: E162_CHAT_MONTH_TOTAL_CAP,
  }),
  kindred_vip_annual: Object.freeze({
    deep_reports: 20, deep_reports_yearly: 240, deep_reports_daily: 6,
    annual_reports: 1, annual_reports_yearly: 6, compat_annual_yearly: 5,
    tarot_draws: 45, tarot_draws_yearly: 540, tarot_draws_daily: 3,
    chat_pro_turns: 150, chat_pro_turns_yearly: 1800, chat_pro_turns_daily: 25,
    chat_lite_turns: 300, chat_total: E162_CHAT_MONTH_TOTAL_CAP, chat_total_yearly: 5400,
  }),
});

export const E162_BUCKETS = Object.freeze({
  deep: { field: 'deep_reports_used', monthLimit: 'deep_reports', yearLimit: 'deep_reports_yearly', dailyField: 'daily_reports_used', dailyLimit: 'deep_reports_daily' },
  annual: { field: 'annual_reports_used', monthLimit: 'annual_reports', yearLimit: 'annual_reports_yearly', dailyField: null, dailyLimit: null },
  tarot: { field: 'tarot_draws_used', monthLimit: 'tarot_draws', yearLimit: 'tarot_draws_yearly', dailyField: 'daily_tarot_used', dailyLimit: 'tarot_draws_daily' },
  chat_pro: { field: 'chat_pro_turns_used', monthLimit: 'chat_pro_turns', yearLimit: 'chat_pro_turns_yearly', dailyField: 'daily_chat_pro_used', dailyLimit: 'chat_pro_turns_daily' },
  chat_lite: { field: 'chat_lite_turns_used', monthLimit: 'chat_lite_turns', yearLimit: null, dailyField: null, dailyLimit: null },
});

// ── 周期键 ──
export function e162MonthKey(now) {
  const d = now instanceof Date ? now : new Date(now == null ? Date.now() : now);
  return String(d.getUTCFullYear()) + '-' + String(d.getUTCMonth() + 1).padStart(2, '0');
}
export function e162YearKey(now) {
  const d = now instanceof Date ? now : new Date(now == null ? Date.now() : now);
  return 'Y' + String(d.getUTCFullYear());
}
export function e162DateKey(now) {
  const d = now instanceof Date ? now : new Date(now == null ? Date.now() : now);
  return d.toISOString().slice(0, 10);
}

function _n(v) { const x = Number(v); return Number.isFinite(x) ? x : 0; }

/** 单账本行额度核对（纯函数；row 缺席 ⇒ 全 0） */
export function e162CheckRow(row, bucket, limit, dailyLimit, today) {
  const B = E162_BUCKETS[bucket];
  if (!B) return { ok: false, reason: 'UNKNOWN_BUCKET' };
  const r = row || {};
  const used = _n(r[B.field]);
  const cap = Number.isFinite(limit) ? limit : Infinity;
  if (used >= cap) return { ok: false, reason: 'MONTH_CAP', used, cap };
  if (dailyLimit != null && B.dailyField) {
    const sameDay = r.daily_date === today;
    const dUsed = sameDay ? _n(r[B.dailyField]) : 0;
    if (dUsed >= dailyLimit) return { ok: false, reason: 'DAILY_CAP', used: dUsed, cap: dailyLimit };
  }
  return { ok: true, used, cap };
}

/**
 * 生成前额度核对（月行＋年行同核；任一不过即拒）。
 * @returns {{ok:boolean, reason?:string, softCapKey?:string}}
 */
export function e162QuotaCheck({ sku, bucket, monthRow, yearRow, now }) {
  const M = E162_QUOTA_MATRIX[sku];
  const B = E162_BUCKETS[bucket];
  if (!M || !B) return { ok: false, reason: 'UNKNOWN_SKU_OR_BUCKET' };
  const monthLimit = M[B.monthLimit];
  if (!Number.isFinite(monthLimit) || monthLimit <= 0) return { ok: false, reason: 'NOT_GRANTED', softCapKey: 'quota_report_soft_cap' }; // 🔴 限额 0（如月卡年报）＝未授予，非用尽
  const today = e162DateKey(now);
  const m = e162CheckRow(monthRow, bucket, monthLimit, Number.isFinite(M[B.dailyLimit]) ? M[B.dailyLimit] : null, today);
  if (!m.ok) return Object.assign({ softCapKey: 'quota_report_soft_cap' }, m);
  const yl = B.yearLimit ? M[B.yearLimit] : NaN;
  if (Number.isFinite(yl)) {
    const y = e162CheckRow(yearRow, bucket, yl, null, today);
    if (!y.ok) return Object.assign({ softCapKey: 'quota_report_soft_cap' }, y);
  }
  return { ok: true };
}

// ── 内存账本（测试 / 表缺失兜底；生产走 Supabase RPC 原子实现）──
export function createMemoryLedgerStore() {
  const rows = new Map();
  const key = (u, c) => u + '|' + c;
  return {
    kind: 'memory',
    async read(userId, cycleKey) { return rows.get(key(userId, cycleKey)) || null; },
    /** 原子自增：超限 ⇒ {ok:false} 且不落账 */
    async consume({ userId, cycleKey, bucket, limit, dailyLimit, today }) {
      const k = key(userId, cycleKey);
      const row = Object.assign({ user_id: userId, cycle_key: cycleKey }, rows.get(k) || {});
      const B = E162_BUCKETS[bucket];
      const chk = e162CheckRow(row, bucket, limit, dailyLimit == null ? null : dailyLimit, today);
      if (!chk.ok) return { ok: false, reason: chk.reason };
      row[B.field] = _n(row[B.field]) + 1;
      if (B.dailyField && dailyLimit != null) {
        if (row.daily_date !== today) { row.daily_date = today; row[B.dailyField] = 0; }
        row[B.dailyField] = _n(row[B.dailyField]) + 1;
      }
      row.updated_at = new Date().toISOString();
      rows.set(k, row);
      return { ok: true, row: Object.assign({}, row) };
    },
    async rollback({ userId, cycleKey, bucket, dailyLimit, today }) {
      const k = key(userId, cycleKey);
      const row = rows.get(k);
      if (!row) return { ok: true };
      const B = E162_BUCKETS[bucket];
      row[B.field] = Math.max(0, _n(row[B.field]) - 1);
      if (B.dailyField && dailyLimit != null && row.daily_date === today) row[B.dailyField] = Math.max(0, _n(row[B.dailyField]) - 1);
      rows.set(k, row);
      return { ok: true };
    },
    async reset(userId) { for (const k of Array.from(rows.keys())) if (k.indexOf(userId + '|') === 0) rows.delete(k); return { ok: true }; },
    _rows: rows,
  };
}

/** Supabase RPC 原子实现（服务端 service_key；函数缺席 ⇒ {ok:false, reason:'STORE_UNAVAILABLE'} 不臆造） */
export function createSupabaseLedgerStore(fetchImpl, sbUrl, sbKey) {
  const call = async (fn, args, map) => {
    // E170.4：有映射器 ⇒ 请求体 100% 为 SQL p_* 形参；无映射器（reset 等既有写法）原样透传
    const body = map && map[fn] ? map[fn](args) : args;
    const r = await fetchImpl(`${sbUrl}/rest/v1/rpc/${fn}`, {
      method: 'POST',
      headers: { apikey: sbKey, Authorization: `Bearer ${sbKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    if (!r.ok) {
      const t = await r.text().catch(() => '');
      const missing = r.status === 404 || /PGRST202|does not exist/i.test(t);
      return { ok: false, reason: missing ? 'STORE_UNAVAILABLE' : 'RPC_ERROR', status: r.status };
    }
    return r.json().catch(() => ({ ok: false, reason: 'BAD_JSON' }));
  };
  // 🛠️ E170.4（主公军令 2026-12-15）：RPC 键名映射补齐。
  //   病根：旧版把驼峰入参原样发往 PostgREST ⇒ 形参签名匹配不上 ⇒ 404 + PGRST202 ⇒ 被上方 missing 判定
  //   误读为 STORE_UNAVAILABLE ⇒ fail-open。等于生产上配额闸从未真正扣减过。
  //   真源：db/e162_pricing_quota_and_annual_locks.sql —— consume 7 参（含 p_limit）、rollback 6 参（无 p_limit）。
  //   ⚠️ 两函数形参不同 ⇒ 分别映射；多余键（如给 rollback 发 p_limit）同样会触发 PGRST202。
  //   🔒 仅修正常请求体键名；真实存储故障（函数缺席 / 非 2xx）仍走 STORE_UNAVAILABLE → fail-open，韧性不变。
  const toRpc = {
    e162_quota_consume: (a) => ({
      p_user_id: a.userId, p_cycle_key: a.cycleKey, p_bucket: a.bucket,
      p_limit: a.limit, p_daily_limit: a.dailyLimit, p_today: a.today,
      ...(a.dailyBucket != null ? { p_daily_bucket: a.dailyBucket } : {}),
    }),
    e162_quota_rollback: (a) => ({
      p_user_id: a.userId, p_cycle_key: a.cycleKey, p_bucket: a.bucket,
      p_daily_limit: a.dailyLimit, p_today: a.today,
      ...(a.dailyBucket != null ? { p_daily_bucket: a.dailyBucket } : {}),
    }),
  };
  return {
    kind: 'supabase',
    async read(userId, cycleKey) {
      const r = await fetchImpl(`${sbUrl}/rest/v1/user_quota_ledger?user_id=eq.${encodeURIComponent(userId)}&cycle_key=eq.${encodeURIComponent(cycleKey)}&select=*&limit=1`, {
        headers: { apikey: sbKey, Authorization: `Bearer ${sbKey}` },
      });
      if (!r.ok) return null;
      const rows = await r.json().catch(() => []);
      return Array.isArray(rows) && rows[0] ? rows[0] : null;
    },
    async consume(a) { return call('e162_quota_consume', a, toRpc); },
    async rollback(a) { return call('e162_quota_rollback', a, toRpc); },
    async reset(userId) { return call('e162_ledger_reset', { p_user_id: userId }); },
  };
}

/**
 * 生成链配额闸（consume → 生成 → 失败 rollback）。
 * hitCache=true ⇒ 直接放行且零扣减（零误扣铁律）。
 */
export async function e162QuotaGate(store, { userId, sku, bucket, now, hitCache }) {
  if (hitCache) return { ok: true, deducted: 0, reason: 'CACHE_HIT_ZERO_DEDUCT' };
  if (!userId) return { ok: true, deducted: 0, reason: 'ANONYMOUS' };
  if (!store) return { ok: true, deducted: 0, reason: 'STORE_ABSENT_FAIL_OPEN' };
  const M = E162_QUOTA_MATRIX[sku];
  const B = E162_BUCKETS[bucket];
  if (!M || !B) return { ok: false, reason: 'UNKNOWN_SKU_OR_BUCKET' };
  const today = e162DateKey(now);
  const monthKey = e162MonthKey(now);
  const dailyLimit = Number.isFinite(M[B.dailyLimit]) ? M[B.dailyLimit] : null;
  const monthLimit = M[B.monthLimit];
  if (!Number.isFinite(monthLimit) || monthLimit <= 0) return { ok: false, reason: 'NOT_GRANTED', softCapKey: 'quota_report_soft_cap' }; // 🔴 限额 0 ＝ 未授予
  const monthRow = await store.read(userId, monthKey).catch(() => null);
  const yl = B.yearLimit ? M[B.yearLimit] : NaN;
  const yearRow = Number.isFinite(yl) ? await store.read(userId, e162YearKey(now)).catch(() => null) : null;
  const chk = e162QuotaCheck({ sku, bucket, monthRow, yearRow, now });
  if (!chk.ok) return Object.assign({ deducted: 0 }, chk);
  const m = await store.consume({ userId, cycleKey: monthKey, bucket, limit: monthLimit, dailyLimit, today });
  if (m && m.reason === 'STORE_UNAVAILABLE') return { ok: true, deducted: 0, reason: 'STORE_UNAVAILABLE_FAIL_OPEN' };
  if (!m || m.ok === false) return { ok: false, deducted: 0, reason: (m && m.reason) || 'CONSUME_FAILED', softCapKey: 'quota_report_soft_cap' };
  let y = null;
  if (Number.isFinite(yl)) {
    y = await store.consume({ userId, cycleKey: e162YearKey(now), bucket, limit: yl, dailyLimit: null, today });
    if (!y || y.ok === false) {
      await store.rollback({ userId, cycleKey: monthKey, bucket, dailyLimit, today }).catch(() => {});
      if (y && y.reason === 'STORE_UNAVAILABLE') return { ok: true, deducted: 0, reason: 'STORE_UNAVAILABLE_FAIL_OPEN' };
      return { ok: false, deducted: 0, reason: (y && y.reason) || 'CONSUME_FAILED', softCapKey: 'quota_report_soft_cap' };
    }
  }
  let released = false;
  const release = async () => {
    if (released) return;
    released = true;
    await store.rollback({ userId, cycleKey: monthKey, bucket, dailyLimit, today }).catch(() => {});
    if (Number.isFinite(yl)) await store.rollback({ userId, cycleKey: e162YearKey(now), bucket, dailyLimit: null, today }).catch(() => {});
  };
  return { ok: true, deducted: 1, release };
}

// ── 灵宠双层路由 ──
/**
 * @returns {{tier:'pro'|'lite'|'cap', model:'pro'|'lite'|null, reason:string}}
 *   配额内 ⇒ pro；月/日旗舰配额用尽 ⇒ 零感切 lite；月总硬顶 450 ⇒ cap（温和话术，绝不裸 429）
 */
export function e162ChatRoute({ tier, singleSku, monthRow, now }) {
  const today = e162DateKey(now);
  if (tier === 'vip_annual' || tier === 'pass_monthly') {
    const M = E162_QUOTA_MATRIX[tier === 'vip_annual' ? 'kindred_vip_annual' : 'kindred_pass_monthly'];
    const row = monthRow || {};
    const proUsed = _n(row.chat_pro_turns_used);
    const dayUsed = row.daily_date === today ? _n(row.daily_chat_pro_used) : 0;
    const proOk = proUsed < M.chat_pro_turns && dayUsed < M.chat_pro_turns_daily;
    const total = proUsed + _n(row.chat_lite_turns_used);
    if (total >= M.chat_total) return { tier: 'cap', model: null, reason: 'MONTH_TOTAL_CAP' };
    if (proOk) return { tier: 'pro', model: 'pro', reason: 'IN_QUOTA' };
    return { tier: 'lite', model: 'lite', reason: dayUsed >= M.chat_pro_turns_daily ? 'PRO_DAILY_CAP' : 'PRO_MONTH_CAP' };
  }
  // 单次付费用户：旗舰 10/20 轮硬顶，无轻量溢出
  const sku = singleSku === 'resonance_bundle_3' ? 'resonance_bundle_3' : (singleSku === 'single_report' ? 'single_report' : null);
  if (sku) {
    const row = monthRow || {};
    if (_n(row.chat_pro_turns_used) < E162_QUOTA_MATRIX[sku].chat_pro_turns) return { tier: 'pro', model: 'pro', reason: 'IN_QUOTA' };
    return { tier: 'cap', model: null, reason: 'SINGLE_HARD_CAP' };
  }
  return { tier: 'pro', model: 'pro', reason: 'LEGACY_DAILY_CAP' };
}

/** 上下文滑动窗口（末条必须为 user） */
export function e162ChatWindow(messages, { tier, singleSku }) {
  const list = Array.isArray(messages) ? messages : [];
  const member = tier === 'vip_annual' || tier === 'pass_monthly';
  const n = member ? E162_CONTEXT_WINDOW_MEMBER : E162_CONTEXT_WINDOW_SINGLE;
  const out = list.slice(-n);
  while (out.length && out[out.length - 1].role !== 'user') out.pop(); // 🔴 末条必须 user：修剪尾部 assistant，不臆造消息、不超窗
  return out;
}

/** 单条用户输入服务端强制截断（按码元，防代理对被截半） */
export function e162TruncateInput(text, max) {
  const cap = Number.isFinite(max) ? max : E162_INPUT_MAX_CHARS;
  const arr = Array.from(String(text == null ? '' : text));
  return arr.length > cap ? arr.slice(0, cap).join('') : arr.join('');
}

/**
 * 设备准入：订阅账号同时在线活跃设备上限 2；第 3 台新设备登录 ⇒ 吊销最早会话。
 * @param {Array<{sessionId:string,lastSeenAt:string|number}>} active
 * @returns {{admitted:boolean, revoked:string[], active:Array}}
 */
export function e162SessionAdmission(active, incoming, now) {
  const ts = now == null ? Date.now() : (now instanceof Date ? now.getTime() : now);
  const list = (Array.isArray(active) ? active : [])
    .filter((s) => s && s.sessionId)
    .map((s) => ({ sessionId: s.sessionId, lastSeenAt: _ts(s.lastSeenAt) }))
    .sort((a, b) => b.lastSeenAt - a.lastSeenAt);
  const idx = list.findIndex((s) => s.sessionId === incoming);
  if (idx >= 0) { list[idx].lastSeenAt = ts; return { admitted: true, revoked: [], active: list }; }
  const next = [{ sessionId: incoming, lastSeenAt: ts }, ...list];
  const revoked = [];
  while (next.length > E162_MAX_ACTIVE_DEVICES) revoked.push(next.pop().sessionId);
  return { admitted: true, revoked, active: next };
}
function _ts(v) {
  if (v instanceof Date) return v.getTime();
  if (typeof v === 'number' && Number.isFinite(v)) return v;
  const p = Date.parse(String(v == null ? '' : v));
  return Number.isFinite(p) ? p : 0;
}

export default {
  E162_INPUT_MAX_CHARS, E162_CONTEXT_WINDOW_MEMBER, E162_CONTEXT_WINDOW_SINGLE, E162_MAX_ACTIVE_DEVICES,
  E162_CHAT_MONTH_TOTAL_CAP, E162_QUOTA_MATRIX, E162_BUCKETS,
  e162MonthKey, e162YearKey, e162DateKey, e162CheckRow, e162QuotaCheck, e162QuotaGate,
  createMemoryLedgerStore, createSupabaseLedgerStore, e162ChatRoute, e162ChatWindow, e162TruncateInput, e162SessionAdmission,
};
