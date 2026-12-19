// ═══════════════════════════════════════════════════════════════════════════
// 🛠️ E171.3 极简补丁（主公军令 2026-12-19）：「✦ 管理订阅」入口显隐判定 —— 纯逻辑核
//   零网络 / 零 DOM / 零 LLM；/result（App.tsx）与 /wealth/report（WealthReportPage）共用同一真源，
//   ManageSubscriptionButton 组件内部再做登录态 ＋ 订阅位双兜底。
//   病灶：旧判定只看会员档位（e162Member / e162Vip||e162Pass），未核登录态、未核付费墙态 ⇒
//         持库内会员位的测试账号在「未付费付费墙」上方仍见该入口。
//   治法：仅显示 ＝ 已登录 ∧ 持有有效周期性订阅 ∧ 当前不在未付费付费墙态；否则一律不渲染。
//     · 现役周期性订阅：kindred_pass_monthly（月度通行证）/ kindred_vip_annual（VIP 年度全通）——
//       在期判定沿用 e162TierOf（会员档位真源，口径零改动）。
//     · 历史包月/包年订阅：all_pass_monthly / all_pass_yearly / star_monthly_vip 仍在有效期内
//       （有效期口径与页面既有会员判定逐字同源：到期字段为空 ⇒ 在期；无法解析 ⇒ 过期）。
//     · 彻底隐藏：未登录、免费档、仅持一次性商品（$4.99 单场景 / $9.99 三场景包 / 退役单次档）。
//   🔴 纪律：本模块只做判定，绝不写库、绝不派发权益；不改 /api/billing/portal 后端口径。
// ═══════════════════════════════════════════════════════════════════════════
import { e162TierOf } from './e162Sku.mjs';

function _ts(now) {
  if (now instanceof Date) return now.getTime();
  if (typeof now === 'number' && Number.isFinite(now)) return now;
  const p = Date.parse(String(now == null ? '' : now));
  return Number.isFinite(p) ? p : Date.now();
}

/** 到期字段在 ts 之后 ⇒ 在期；字段为空 ⇒ 在期（与 e162TierOf 同口径）；无法解析 ⇒ 过期（fail-closed） */
function _live(exp, ts) {
  if (!exp) return true;
  const p = Date.parse(String(exp));
  return Number.isFinite(p) && p > ts;
}

/** 旧数组形态（["plan"] / [{plan:"x",…}]）归一为对象形态；其余非对象 ⇒ 空对象 */
function _normalize(plans) {
  if (Array.isArray(plans)) {
    const m = {};
    for (const it of plans) {
      if (typeof it === 'string') m[it] = true;
      else if (it && typeof it === 'object' && it.plan) m[it.plan] = it;
    }
    return m;
  }
  return (plans && typeof plans === 'object') ? plans : {};
}

/** 历史包月/包年订阅仍在有效期内 ⇒ 返回命中的订阅键；否则 null */
export function e1713LegacySubscriptionActive(plans, now) {
  const p = _normalize(plans);
  const ts = _ts(now);
  // 旧 $9.99 全通月订：布尔位 ＋ all_pass_monthly_expires_at
  if (p.all_pass_monthly === true && _live(p.all_pass_monthly_expires_at, ts)) return 'all_pass_monthly';
  // 旧 $99.99 全通年卡：布尔位或对象位（对象自带 expires_at）；兜底键 all_pass_expires_at
  const ap = p.all_pass_yearly;
  if (ap) {
    const exp = (ap && typeof ap === 'object')
      ? (ap.expires_at || ap.all_pass_expires_at || p.all_pass_expires_at)
      : p.all_pass_expires_at;
    if (_live(exp, ts)) return 'all_pass_yearly';
  }
  // 旧 $9.99 双引擎月卡：布尔位（同级 star_monthly_resets_at）或对象位（自带 resets_at）
  const sv = p.star_monthly_vip;
  if (sv) {
    const resetsAt = (sv && typeof sv === 'object')
      ? (sv.resets_at || sv.star_monthly_resets_at || p.star_monthly_resets_at)
      : p.star_monthly_resets_at;
    if (_live(resetsAt, ts)) return 'star_monthly_vip';
  }
  return null;
}

/** 账号当前有效的周期性订阅键（现役优先于历史）；无 ⇒ null */
export function e1713SubscriptionBasis(plans, now) {
  const p = _normalize(plans);
  const tier = e162TierOf(p, now);
  if (tier === 'vip_annual') return 'kindred_vip_annual';
  if (tier === 'pass_monthly') return 'kindred_pass_monthly';
  return e1713LegacySubscriptionActive(p, now);
}

/** 是否持有有效周期性订阅（现役月通 / VIP ＋ 在期历史包月、包年） */
export function e1713HasActiveSubscription(plans, now) {
  return !!e1713SubscriptionBasis(plans, now);
}

/**
 * 「管理订阅」入口显隐总闸（两页面调用点 ＋ 组件内部兜底共用）。
 * @param {{loggedIn?:boolean, paywallVisible?:boolean, plans?:unknown, now?:number|string|Date}} req
 *   loggedIn        已登录（缺省 ⇒ 视为未登录 ⇒ 隐藏，fail-closed）
 *   paywallVisible  当前处于未付费付费墙态（true ⇒ 隐藏）
 *   plans           paid_plans 镜像（原始对象或旧数组形态均可）
 */
export function e1713CanManageSubscription(req) {
  const r = req || {};
  if (r.loggedIn !== true) return false;
  if (r.paywallVisible === true) return false;
  return e1713HasActiveSubscription(r.plans, r.now);
}
