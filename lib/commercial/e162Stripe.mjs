// ═══════════════════════════════════════════════════════════════════════════
// 💳 E162-刀八（主公军令 2026-12-03）：Stripe Live 四档预埋 —— 纯逻辑核
//   · 4 个 Price ID 环境变量（payment / subscription 严格区分；移动端强制整页 redirectTo，严禁 window.open）
//   · Webhook 处理器：强制 Stripe-Signature 验签 ＋ 幂等事件去重，完整闭环
//       checkout.session.completed / invoice.paid（续费重置新月配额）/
//       customer.subscription.updated（月卡升 VIP 实时生效）/ customer.subscription.deleted（到期回落 free，保留已买单次永久报告）
//   🔴 PAYMENT_MODE=sandbox 期间零执行；仅切环境变量即正式实收。
// ═══════════════════════════════════════════════════════════════════════════

import { createHmac, timingSafeEqual } from 'node:crypto';
import { E162_SKUS, e162MergeGrant } from './e162Kernel.mjs';

export const E162_PRICE_ENV = Object.freeze({
  single_report: 'STRIPE_PRICE_SINGLE_499',
  resonance_bundle_3: 'STRIPE_PRICE_BUNDLE_999',
  kindred_pass_monthly: 'STRIPE_PRICE_PASS_MONTHLY_1999',
  kindred_vip_annual: 'STRIPE_PRICE_VIP_ANNUAL_11999',
});

/** Price ID 解析（未配置 / PENDING 占位 ⇒ null：create-checkout 友好 400，绝不携占位价下单） */
export function e162StripePriceId(sku, env) {
  const name = E162_PRICE_ENV[sku];
  if (!name) return null;
  const v = String((env && env[name]) || '').trim();
  if (!v || !/^price_[A-Za-z0-9]+$/.test(v) || /PENDING/i.test(v)) return null;
  return v;
}
export function e162StripeMode(sku) {
  return E162_SKUS[sku] ? E162_SKUS[sku].mode : null;
}
/** Checkout 会话参数（移动端/桌面统一整页跳转；redirectTo 由调用方按 Origin 白名单注入） */
export function e162CheckoutParams(sku, { userId, email, successUrl, cancelUrl, meta, env }) {
  const m = e162CheckoutMeta(sku, meta || {});
  return {
    mode: e162StripeMode(sku),
    payment_method_types: ['card'],
    line_items: [{ price: e162StripePriceId(sku, env || (typeof process !== 'undefined' && process.env) || {}), quantity: 1 }],
    success_url: successUrl,
    cancel_url: cancelUrl,
    customer_email: email || undefined,
    metadata: Object.assign({ supabase_user_id: userId, plan: sku }, m),
    // 🔴 整页重定向：禁 ui_mode=embedded / 禁 window.open（移动端 OAuth/支付红线）
    ui_mode: undefined,
  };
}
export function e162CheckoutMeta(sku, meta) {
  const m = meta || {};
  const out = {};
  if (m.chartSig) out.chart_sig = m.chartSig;
  if (m.comboSig || m.combo_sig) out.combo_sig = m.comboSig || m.combo_sig;
  if (m.scene && m.scene !== 'romance') out.scene = m.scene;
  if (sku === 'resonance_bundle_3' && !out.combo_sig) out.combo_sig = m.pairSig || '';
  return out;
}

// ── 验签（Stripe `t=<ts>,v1=<hex>`；容差默认 300s）──
export function e162StripeSignaturePayload(rawBody, header) {
  const h = String(header || '');
  const parts = h.split(',').map((s) => s.trim()).filter(Boolean);
  let t = '';
  const v1 = [];
  for (const p of parts) {
    const i = p.indexOf('=');
    if (i < 0) continue;
    const k = p.slice(0, i);
    const v = p.slice(i + 1);
    if (k === 't') t = v;
    else if (k === 'v1') v1.push(v);
  }
  if (!t || !v1.length) return null;
  return { t, v1, payload: `${t}.${rawBody}` };
}
export function e162VerifyStripeSignature(rawBody, header, secret, now, toleranceMs) {
  const parsed = e162StripeSignaturePayload(rawBody, header);
  if (!parsed) return { ok: false, reason: 'MALFORMED_HEADER' };
  const ts = Number(parsed.t);
  const n = now == null ? Date.now() : now;
  const tol = Number.isFinite(toleranceMs) ? toleranceMs : 300000;
  if (!Number.isFinite(ts) || Math.abs(n - ts * 1000) > tol) return { ok: false, reason: 'TIMESTAMP_OUT_OF_TOLERANCE' };
  if (!secret) return { ok: false, reason: 'NO_SECRET' };
  const expect = createHmac('sha256', secret).update(parsed.payload, 'utf8').digest('hex');
  let ok = false;
  for (const v of parsed.v1) {
    const a = Buffer.from(v, 'hex');
    const b = Buffer.from(expect, 'hex');
    if (a.length === b.length && a.length > 0) {
      try { if (timingSafeEqual(a, b)) { ok = true; break; } } catch { /* noop */ }
    }
  }
  return ok ? { ok: true } : { ok: false, reason: 'SIGNATURE_MISMATCH' };
}
/** 测试/沙盒用签名头生成（与验签互逆） */
export function e162SignStripePayload(rawBody, secret, now) {
  const t = Math.floor((now == null ? Date.now() : now) / 1000);
  const v1 = createHmac('sha256', secret).update(`${t}.${rawBody}`, 'utf8').digest('hex');
  return `t=${t},v1=${v1}`;
}

// ── 幂等去重（内存 LRU；持久层缺席亦不放宽）──
export function createEventDedupe(max) {
  const cap = Number.isFinite(max) ? max : 5000;
  const seen = new Map();
  return {
    /** @returns {boolean} true ⇒ 首见（已登记）；false ⇒ 重复 */
    first(eventId) {
      const id = String(eventId || '');
      if (!id) return false;
      if (seen.has(id)) return false;
      seen.set(id, Date.now());
      if (seen.size > cap) seen.delete(seen.keys().next().value);
      return true;
    },
    has(id) { return seen.has(String(id || '')); },
    size() { return seen.size; },
  };
}

function _skuFromPrice(priceId, env) {
  for (const sku of Object.keys(E162_PRICE_ENV)) {
    if (e162StripePriceId(sku, env) && e162StripePriceId(sku, env) === priceId) return sku;
  }
  return null;
}
function _period(sub) {
  return {
    current_period_start: sub && sub.current_period_start ? new Date(sub.current_period_start * 1000).toISOString() : null,
    current_period_end: sub && sub.current_period_end ? new Date(sub.current_period_end * 1000).toISOString() : null,
  };
}

/**
 * 事件 ⇒ 动作归约（纯函数；副作用由调用方执行）。
 * @returns {{actions:Array, ignored?:boolean, duplicate?:boolean}}
 *   动作形制：
 *     {type:'grant', userId, sku, meta:{chartSig,comboSig,scene}, subscription?}
 *     {type:'quota_reset', userId, cycleKey}
 *     {type:'tier', userId, tier:'monthly'|'annual'|'free', status, period}
 */
export function e162WebhookReduce(event, ctx) {
  const c = ctx || {};
  const env = c.env || {};
  const type = String((event && event.type) || '');
  const now = c.now == null ? Date.now() : c.now;
  if (event && event.id && c.dedupe && !c.dedupe.first(event.id)) return { actions: [], duplicate: true };

  if (type === 'checkout.session.completed') {
    const s = event.data && event.data.object;
    const sku = s && s.metadata && s.metadata.plan;
    const userId = s && s.metadata && s.metadata.supabase_user_id;
    if (!s || !userId || !E162_SKUS[sku]) return { actions: [], ignored: true, reason: 'NO_USER_OR_PLAN_METADATA' };
    const m = s.metadata;
    const actions = [{ type: 'grant', userId, sku, meta: { chartSig: m.chart_sig, comboSig: m.combo_sig, scene: m.scene }, now }];
    if (s.mode === 'subscription') {
      actions.push({ type: 'tier', userId, tier: sku === 'kindred_vip_annual' ? 'annual' : 'monthly', status: 'active',
        period: { current_period_start: new Date(now).toISOString(), current_period_end: null },
        stripe_customer_id: s.customer || null, stripe_subscription_id: s.subscription || null });
      actions.push({ type: 'quota_reset', userId, cycleKey: c.monthKeyOf ? c.monthKeyOf(now) : null });
    }
    return { actions };
  }

  if (type === 'invoice.paid') {
    const inv = event.data && event.data.object;
    const sub = inv && (inv.parent || {}).subscription_details?.metadata || (inv.subscription_details && inv.subscription_details.metadata) || {};
    const userId = (inv && inv.parent && inv.parent.subscription_details && inv.parent.subscription_details.metadata && inv.parent.subscription_details.metadata.supabase_user_id)
      || (inv && inv.metadata && inv.metadata.supabase_user_id) || null;
    if (!userId) return { actions: [], ignored: true, reason: 'NO_USER_METADATA' };
    const d = new Date(now);
    const cycleKey = `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`;
    const _line = (inv && inv.lines && inv.lines.data && inv.lines.data[0]) || {};
    const _pid = (_line.pricing && (_line.pricing.price_reference || _line.pricing.price)) || (_line.price && _line.price.id) || null; // Stripe API 版本差异：pricing.price_reference（新）/ price（旧）兼容
    const sku = _skuFromPrice(_pid, env);
    const actions = [{ type: 'quota_reset', userId, cycleKey }];
    if (sku) actions.push({ type: 'tier', userId, tier: sku === 'kindred_vip_annual' ? 'annual' : 'monthly', status: 'active', period: { current_period_start: d.toISOString(), current_period_end: null }, stripe_subscription_id: (inv.parent && inv.parent.subscription_details && inv.parent.subscription_details.subscription) || null });
    void sub;
    return { actions };
  }

  if (type === 'customer.subscription.updated' || type === 'customer.subscription.deleted') {
    const s = event.data && event.data.object;
    const userId = (s && s.metadata && s.metadata.supabase_user_id) || null;
    if (!userId) return { actions: [], ignored: true, reason: 'NO_USER_METADATA' };
    const priceId = s && s.items && s.items.data && s.items.data[0] && s.items.data[0].price && s.items.data[0].price.id;
    const sku = _skuFromPrice(priceId, env);
    if (type === 'customer.subscription.deleted') {
      // 到期回落 free：保留已买单次永久报告（只清会员位，绝不动 once 名单）
      return { actions: [{ type: 'tier', userId, tier: 'free', status: 'canceled', period: _period(s), stripe_subscription_id: s.id || null }] };
    }
    const status = s.status === 'past_due' ? 'past_due' : (s.status === 'canceled' ? 'canceled' : 'active');
    const tier = sku === 'kindred_vip_annual' ? 'annual' : (sku === 'kindred_pass_monthly' ? 'monthly' : null);
    const actions = [{ type: 'tier', userId, tier: tier || 'free', status, period: _period(s), stripe_subscription_id: s.id || null }];
    if (sku === 'kindred_vip_annual') actions.push({ type: 'quota_reset', userId, cycleKey: null });
    return { actions };
  }

  return { actions: [], ignored: true, reason: 'UNHANDLED_EVENT' };
}

/** tier ⇒ paid_plans 片段（与 e162GrantPayload 的会员位同形制） */
export function e162TierPayload(tier, period, now) {
  const ts = now == null ? Date.now() : now;
  const d = new Date(ts);
  const oneMonth = () => new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate())).toISOString();
  const oneYear = () => new Date(Date.UTC(d.getUTCFullYear() + 1, d.getUTCMonth(), d.getUTCDate())).toISOString();
  switch (tier) {
    case 'annual': return { kindred_vip_annual: true, kindred_vip_annual_expires_at: (period && period.current_period_end) || oneYear() };
    case 'monthly': return { kindred_pass_monthly: true, kindred_pass_monthly_expires_at: (period && period.current_period_end) || oneMonth() };
    case 'free': return { kindred_pass_monthly: false, kindred_pass_monthly_expires_at: null, kindred_vip_annual: false, kindred_vip_annual_expires_at: null };
    default: return null;
  }
}

/**
 * Webhook 处理器装配（express 原始 body）。
 * deps: { secret, env, dedupe, now?, onAction(action) ⇒ Promise, persistDedupe?(eventId) }
 */
export function buildE162StripeWebhookHandler(deps) {
  const d = deps || {};
  return async function e162StripeWebhook(req, res) {
    try {
      const raw = Buffer.isBuffer(req.body) ? req.body.toString('utf8') : (typeof req.body === 'string' ? req.body : JSON.stringify(req.body || {}));
      const sig = String(req.headers['stripe-signature'] || '');
      const now = d.now ? d.now() : Date.now();
      const v = e162VerifyStripeSignature(raw, sig, d.secret, now);
      if (!v.ok) return res.status(400).json({ error: 'Invalid signature', reason: v.reason });
      const event = JSON.parse(raw);
      const out = e162WebhookReduce(event, { env: d.env || {}, dedupe: d.dedupe, now, monthKeyOf: d.monthKeyOf });
      if (out.duplicate) return res.json({ received: true, duplicate: true });
      for (const a of out.actions) {
        if (d.onAction) await d.onAction(a, event);
      }
      if (d.persistDedupe && event && event.id) { try { await d.persistDedupe(event.id); } catch { /* 持久层缺席 ⇒ 内存层仍在 */ } }
      return res.json({ received: true, actions: out.actions.map((x) => x.type + (x.tier ? ':' + x.tier : '') + (x.sku ? ':' + x.sku : '')) });
    } catch (e) {
      return res.status(500).json({ error: 'webhook handler failed', detail: String((e && e.message) || e) });
    }
  };
}

export { e162MergeGrant };
export default {
  E162_PRICE_ENV, e162StripePriceId, e162StripeMode, e162CheckoutParams, e162CheckoutMeta,
  e162StripeSignaturePayload, e162VerifyStripeSignature, e162SignStripePayload, createEventDedupe,
  e162WebhookReduce, e162TierPayload, buildE162StripeWebhookHandler,
};
