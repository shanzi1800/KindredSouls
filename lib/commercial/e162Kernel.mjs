// ═══════════════════════════════════════════════════════════════════════════
// 🛍️ E162-刀一（主公军令 2026-12-03）：四档轻奢定价 × 权限解耦 × 零串台 —— 纯逻辑核
//   零网络 / 零 DOM / 零 LLM；server.js 与 web 共用同一真源（前后端统一商品枚举）。
//   病灶：旧 paidSingle / paidMonthly / paidAnnual 式宽判 ⇒ 任一旧权益位连带放行
//         $4.99 深报 / 月报「已解锁」串台（主公实测：商道未付月报却显示已解锁）。
//   治法：四档 SKU 精准判权 —— 一次付费只解锁「当时购买的那一对 × 那一个场景」；
//         旧零售档（$1.99 塔罗 / $2.99 月报 / $29.99 年报 / 旧会员）一律退役，
//         库内历史记录**仅保留只读回看**（replayOnly：只可复读已生成卷，不可再触发生成）。
//   🔴 纪律：本模块只做判定，绝不写库、绝不派发权益。
// ═══════════════════════════════════════════════════════════════════════════

export const E162_SCENE_LIST = Object.freeze(['romance', 'business', 'friendship']);
export const E162_MODULE_LIST = Object.freeze(['compat', 'wealth']);
export const E162_KIND_LIST = Object.freeze(['once', 'monthly', 'yearly']);

/** 四档核心 SKU（价格单位：美元；mode 严格区分 payment / subscription） */
export const E162_SKUS = Object.freeze({
  single_report: Object.freeze({
    id: 'single_report', price: 4.99, mode: 'payment',
    // 内部落库形态沿用既有按盘隔离名单（E131/E148/E159）——同一 SKU 的模块别名，不再售卖旧键
    legacyPlans: Object.freeze(['compatibility_once', 'wealth_once']),
  }),
  resonance_bundle_3: Object.freeze({ id: 'resonance_bundle_3', price: 9.99, mode: 'payment' }),
  kindred_pass_monthly: Object.freeze({ id: 'kindred_pass_monthly', price: 19.99, mode: 'subscription', interval: 'month' }),
  kindred_vip_annual: Object.freeze({ id: 'kindred_vip_annual', price: 119.99, mode: 'subscription', interval: 'year' }),
});
export const E162_SKU_IDS = Object.freeze(Object.keys(E162_SKUS));

/** 退役零售档：停止前台售卖；库内历史记录只读回看（绝不放行新生成） */
export const E162_RETIRED_PLANS = Object.freeze([
  'tarot_daily_once',                 // $1.99 次日单次塔罗
  'compatibility_monthly_report',     // $2.99 单场景月报
  'wealth_monthly_report',            // $2.99 财富月报
  'compatibility_yearly_report',      // $29.99 单场景年报
  'wealth_yearly_report',             // $29.99 财富年报
  'star_monthly_vip',                 // 旧 $9.99 双引擎月卡
  'all_pass_monthly',                 // 旧 $9.99 全通月订
  'all_pass_yearly',                  // 旧 $99.99 全通年卡
]);

/** 情爱场景的权益键为裸签名（E159 形制）；商道/挚友为「签名#场景」 */
export function e162CompatKey(sig, scene) {
  if (!sig) return sig;
  const sc = E162_SCENE_LIST.indexOf(scene) >= 0 ? scene : 'romance';
  return sc === 'romance' ? sig : sig + '#' + sc;
}

function _ts(now) {
  if (now instanceof Date) return now.getTime();
  if (typeof now === 'number' && Number.isFinite(now)) return now;
  const p = Date.parse(String(now == null ? '' : now));
  return Number.isFinite(p) ? p : Date.now();
}
function _validAt(v, ts) { return !!v && ts < Date.parse(v); }
function _flagActive(p, key, expKey, ts) {
  return p[key] === true && (!p[expKey] || _validAt(p[expKey], ts));
}

/** 请求 plan ⇒ SKU 判定（fail-closed：未知 ⇒ null；退役 ⇒ { retired: true }） */
export function e162ResolveSku(rawPlan, module) {
  const p = String(rawPlan == null ? '' : rawPlan).trim();
  if (!p) return null;
  if (E162_SKUS[p]) return { sku: p, legacyPlan: null, module: module || null };
  if (E162_RETIRED_PLANS.indexOf(p) !== -1) return { sku: null, legacyPlan: p, retired: true };
  for (const id of E162_SKU_IDS) {
    const lp = E162_SKUS[id].legacyPlans || [];
    if (lp.indexOf(p) !== -1) return { sku: id, legacyPlan: p, module: module || (p === 'wealth_once' ? 'wealth' : 'compat') };
  }
  return null;
}

/** 账号当前会员档：vip_annual / pass_monthly / free（旧会员位不再视为会员） */
export function e162TierOf(plans, now) {
  const p = plans || {};
  const ts = _ts(now);
  if (_flagActive(p, 'kindred_vip_annual', 'kindred_vip_annual_expires_at', ts)) return 'vip_annual';
  if (_flagActive(p, 'kindred_pass_monthly', 'kindred_pass_monthly_expires_at', ts)) return 'pass_monthly';
  return 'free';
}

/** 库内残留的旧权益位（历史已购记录 ⇒ 只读回看） */
export function e162LegacyReadonlyFlags(plans) {
  const p = plans || {};
  return E162_RETIRED_PLANS.filter((k) => p[k] === true);
}

/** 沙盒 / 本地存储「历史脏解锁键」清单（重置沙盒演练与前端清理共用同一真源） */
export const E162_DIRTY_STORAGE_KEYS = Object.freeze([
  'ks_compat_session_unlocked',
  'ks_compat_session_unlocked_scenes',
  'ks_e159_purchase_scene',
  'ks_e160_paid_kind',
  'ks_e158_focus_panel',
  'ks_paid_report_type',
  'ks_payment_success',
  'ks_e158_report_archive',
  'ks_e161_once_archive',
  'ks_wealth_session_unlocked',
  'ks_wealth_paid',
  'ks_wealth_once_unlocked',
]);
export const E162_DIRTY_PLAN_FIELDS = Object.freeze([
  ...E162_RETIRED_PLANS,
  'all_pass_expires_at', 'all_pass_monthly_expires_at', 'star_monthly_resets_at',
  'star_monthly_wealth_allowance', 'star_monthly_wealth_used',
  'star_monthly_compatibility_allowance', 'star_monthly_compatibility_used',
]);

function _listed(list, key) { return Array.isArray(list) && list.indexOf(key) !== -1; }

/**
 * 精准判权核。
 * @returns {{ok:boolean, method:string|null, code?:string, tier:string, replayOnly?:boolean, upsell?:string}}
 *   ok=true            ⇒ 放行新生成（method＝命中之 SKU / 'legacy_readonly'）
 *   replayOnly=true    ⇒ 历史已购：只可复读已归档卷，不可触发生成（未命中归档 ⇒ 由调用方回 402）
 *   ok=false           ⇒ 回付费墙（code：ENTITLEMENT_REQUIRED / VIP_ONLY / TAROT_MEMBER_UPSELL）
 */
export function e162ReportAccess(req) {
  const r = req || {};
  const module = r.module === 'wealth' ? 'wealth' : 'compat';
  const kind = E162_KIND_LIST.indexOf(r.kind) >= 0 ? r.kind : 'once';
  const plans = r.plans || {};
  const tier = e162TierOf(plans, r.now);
  const base = { tier };

  if (r.target === 'tarot_daily') {
    if (tier !== 'free') return { ok: true, method: tier === 'vip_annual' ? 'kindred_vip_annual' : 'kindred_pass_monthly', tier };
    return Object.assign(base, { ok: false, method: null, code: 'TAROT_MEMBER_UPSELL', upsell: 'tarot_member_upsell' });
  }

  // 会员档：月卡严禁年报（优雅引导升级 VIP）；VIP 全通
  if (tier === 'vip_annual') return Object.assign(base, { ok: true, method: 'kindred_vip_annual' });
  if (tier === 'pass_monthly') {
    if (kind === 'yearly') return Object.assign(base, { ok: false, method: null, code: 'VIP_ONLY', upsell: 'annual_vip_only_hint' });
    return Object.assign(base, { ok: true, method: 'kindred_pass_monthly' });
  }

  // 非会员：只认「本单精确锚定」的 SKU
  if (module === 'compat') {
    const combo = String(r.comboSig || '');
    const scene = r.scene === 'business' || r.scene === 'friendship' ? r.scene : 'romance';
    if (kind === 'once') {
      // ✦ E181（主公军令 2026-12-27）：$9.99 三关系包付讫会原子同写 compatibility_once 位＋三场景名单，
      //   故 bundle3 名单必须先判——否则 bundle 用户被误判 single_report ⇒ once:compat(cap=1) ⇒ 第 2/3 份 403。
      if (combo && _listed(plans.resonance_bundle_pairs, combo)) {
        return Object.assign(base, { ok: true, method: 'resonance_bundle_3' });
      }
      if (combo && plans.compatibility_once === true && _listed(plans.compatibility_once_charts, e162CompatKey(combo, scene))) {
        return Object.assign(base, { ok: true, method: 'single_report' });
      }
    } else if (kind === 'monthly') {
      if (plans.compatibility_monthly_report === true && _listed(plans.compatibility_monthly_scenes, scene)) {
        return Object.assign(base, { ok: true, method: 'legacy_readonly', replayOnly: true });
      }
    } else if (kind === 'yearly') {
      if (plans.compatibility_yearly_report === true && _listed(plans.compatibility_yearly_scenes, scene)) {
        return Object.assign(base, { ok: true, method: 'legacy_readonly', replayOnly: true });
      }
    }
    return Object.assign(base, { ok: false, method: null, code: 'ENTITLEMENT_REQUIRED' });
  }

  // 财富域
  const sig = String(r.chartSig || '');
  if (kind === 'once') {
    if (sig && plans.wealth_once === true && _listed(plans.wealth_once_charts, sig)) {
      return Object.assign(base, { ok: true, method: 'single_report' });
    }
  } else if (kind === 'monthly' && plans.wealth_monthly_report === true) {
    return Object.assign(base, { ok: true, method: 'legacy_readonly', replayOnly: true });
  } else if (kind === 'yearly' && plans.wealth_yearly_report === true) {
    return Object.assign(base, { ok: true, method: 'legacy_readonly', replayOnly: true });
  }
  return Object.assign(base, { ok: false, method: null, code: 'ENTITLEMENT_REQUIRED' });
}

/** 付费墙第一顺位（未解锁坐标）：单场景 $4.99 首位 ＋ 并行三场景包；财富域无三场景包 */
export function e162PaywallOrder(module) {
  return module === 'wealth'
    ? ['single_report', 'kindred_pass_monthly', 'kindred_vip_annual']
    : ['single_report', 'resonance_bundle_3', 'kindred_pass_monthly', 'kindred_vip_annual'];
}

/** 402 回体的推荐 SKU（前端付费墙顺位依据） */
export function e162RequiredSku(module, kind) {
  if (kind === 'yearly') return 'kindred_vip_annual';
  return module === 'wealth' ? 'single_report' : (kind === 'once' ? 'single_report' : 'kindred_pass_monthly');
}

/** 年报权益归属：仅 VIP；1 份财富财年年报 ＋ 最多 5 份缘分三场景年报 */
export const E162_ANNUAL_CAPS = Object.freeze({ wealth: 1, compat: 5, total: 6 });

/** 单据 ⇒ 权益落库片段（paid_plans 合并写；绝不覆盖无关字段） */
export function e162GrantPayload(sku, ctx) {
  const c = ctx || {};
  const now = _ts(c.now);
  switch (sku) {
    case 'single_report': {
      if (c.module === 'wealth' || (!c.comboSig && c.chartSig)) {
        return { wealth_once: true, _push: { wealth_once_charts: String(c.chartSig || '') } };
      }
      return { compatibility_once: true, _push: { compatibility_once_charts: e162CompatKey(String(c.comboSig || ''), c.scene) } };
    }
    case 'resonance_bundle_3': {
      // ✦ E162.5-刀一（主公军令 2026-12-03）：同对三场景包 ⇒ 对当前 pairFingerprint **原子**落三场景
      //   各自的 single_report 权限（compatibility_once 位＋三把「签名[#场景]」名单键）；
      //   严禁映射任何场景的月报 / 年报（本分支只写 once 族键，monthly / yearly 族键零触碰）。
      const sig = String(c.comboSig || '');
      return {
        resonance_bundle_3: true,
        compatibility_once: true,
        _push: { resonance_bundle_pairs: sig, compatibility_once_charts: E162_SCENE_LIST.map((sc) => e162CompatKey(sig, sc)) },
      };
    }
    case 'kindred_pass_monthly': {
      const end = new Date(Date.UTC(new Date(now).getUTCFullYear(), new Date(now).getUTCMonth() + 1, new Date(now).getUTCDate()));
      return { kindred_pass_monthly: true, kindred_pass_monthly_expires_at: end.toISOString(), _tier: 'monthly' };
    }
    case 'kindred_vip_annual': {
      const d = new Date(now);
      const end = new Date(Date.UTC(d.getUTCFullYear() + 1, d.getUTCMonth(), d.getUTCDate()));
      return { kindred_vip_annual: true, kindred_vip_annual_expires_at: end.toISOString(), _tier: 'annual' };
    }
    default:
      return null;
  }
}

/** 把 e162GrantPayload 的 _push / _tier 指令合并进既有 plans（名单封顶 50，去重；_push 值可为字符串或字符串数组） */
export function e162MergeGrant(plans, sku, ctx) {
  const g = e162GrantPayload(sku, ctx);
  if (!g) return null;
  const out = Object.assign({}, plans || {});
  const push = g._push || {};
  delete g._push;
  const tier = g._tier;
  delete g._tier;
  Object.assign(out, g);
  for (const k of Object.keys(push)) {
    const v0 = push[k];
    const vals = Array.isArray(v0) ? v0.map((x) => String(x || '')).filter(Boolean) : [String(push[k] || '')];
    if (!vals.length) continue;
    const list = Array.isArray(out[k]) ? out[k].slice() : [];
    for (const v of vals) if (v && list.indexOf(v) === -1) list.push(v);
    out[k] = list.slice(-50);
  }
  return { plans: out, tier: tier || null };
}

export default {
  E162_SKUS, E162_SKU_IDS, E162_RETIRED_PLANS, E162_DIRTY_STORAGE_KEYS, E162_DIRTY_PLAN_FIELDS, E162_ANNUAL_CAPS,
  e162CompatKey, e162ResolveSku, e162TierOf, e162LegacyReadonlyFlags, e162ReportAccess, e162PaywallOrder, e162RequiredSku,
  e162GrantPayload, e162MergeGrant,
};
