// ════════════════════════════════════════════════════════════════════
// 💳 E166.3 · 收款安全屋 / 下单与沙盒收银台（Stripe 价格映射 / 测试总监白名单 / 沙盘派发 / create-checkout 与 /api/sandbox/*）（主公军令 2026-12-10）
//    原 server.js 第 14877–14911、15010–15032、16159–16160、16176–16205、16206–16214、16215–16219、16220–16239、16240–16244、16245–16262、16263–16268、16269–16311、16312–16312、16313–16340、16341–16341、16342–16361、16362–16365、16366–16523、16754–16759 行纯搬家。由 server.js 经 createBillingModule(deps) 显式注入共享基础设施后装配，
//    路由处理器由 server.js 原位挂载（挂载点与中间件先后顺序同抽离前）。本目录内任何文件严禁反向 import server.js。
//    · 搬入代码保持原缩进、逐字未改（仅路由处理器由匿名注册改为具名 `async function xxxHandler(req, res)`）。
//    · `// @billing-seg` / `// @billing-handler` 标记仅供测试拼合视图按原位回填（见 test/tools/billing_src.mjs）。
// ════════════════════════════════════════════════════════════════════
// @billing-seg g6.2
/** 🛠️ E170.8（主公军令 2026-12-15 · A2）：Stripe 官方订阅管理门户——纯决策核（零网络；handler 与单测共用）
 *  返回 { status, body }：有效订阅＋真实 Customer ID＋非沙盒 ⇒ { action: 'portal' }；否则结构化温和提示，严禁抛 500。 */
function e1708PortalDecision({ sandbox, tier, customerId, hasSecret }) {
  if (tier !== 'pass_monthly' && tier !== 'vip_annual') {
    return { action: 'deny', status: 409, body: { error: 'No active subscription', code: 'NO_ACTIVE_SUBSCRIPTION', sandbox: !!sandbox, url: null } };
  }
  if (sandbox || !hasSecret || !customerId) {
    return { action: 'sandbox', status: 200, body: { sandbox: true, url: null, code: sandbox ? 'SANDBOX_MODE' : (!hasSecret ? 'STRIPE_NOT_CONFIGURED' : 'NO_CUSTOMER_ID') } };
  }
  return { action: 'portal', status: 200 };
}
// @billing-seg-end g6.2

export function createCheckout(deps) {
  const {
    SANDBOX_DISABLED_STATUS,
    PAYMENT_MODE_SANDBOX,
    isSandboxPaymentMode,
    resolveVoucherTable,
    resolveVoucher,
    buildSignedSandboxDispatch,
    buildSandboxSession,
    E162_RETIRED_PLANS,
    E162_SKU_IDS,
    e162TierOf,
    safeFetch,
    PORT,
    // ↓ 同目录上游模块导出的句柄（index.mjs 装配时并入 deps）
    _sandboxResolveUser,
    compatOnceComboListed,
    compatSceneListed,
    compatSceneOf,
    e162Rpc,
    normalizeCompatComboSig,
    normalizePlanId,
    normalizeWealthChartSig,
    patchWealthPlans,
    planHasAccess,
    tarotDailyOnceChartListed,
    wealthAllPassActive,
    wealthOnceChartListed,
  } = deps;
  // 🔒 晚绑定槽位（E166.2 血训：漏注入在运行时是静默 undefined）：下列灵宠句柄由 companion/ 装配产出，
  //    而本模块装配早于 companion ⇒ 不能在创建期解构（const TDZ）。创建期先放入「一触即抛」占位，
  //    companion 装配完成后由 server.js 调 billing.attachFamiliar() 回填；回填前若被使用立即抛错，绝不静默。
  let _e1635ClearLock = _lateMissing('_e1635ClearLock');
  function attachLate(h) {
    if (!h || !(typeof h._e1635ClearLock === 'function')) throw new Error('[billing/checkout.mjs] 晚绑定句柄缺失或类型不符：_e1635ClearLock');
    _e1635ClearLock = h._e1635ClearLock;
  }
// @billing-seg g0.1
// ── Stripe Price ID 映射表 ──
// ⚠️ 需要替换为真实的 Stripe Price ID(从 Stripe Dashboard 获取)
const STRIPE_PRICE_MAP = {
  wealth_once:           'price_1Tl4pBRnHNva8hys1s5WC3uR',  // $4.99 财富单次
  wealth_monthly_report: 'price_1Tl56VRnHNva8hysQBWuVd5t',  // $2.99 财富月报
  wealth_yearly_report:  'price_1Tl5BCRnHNva8hysRm3BfIHs',  // $29.99 财富年报
  compatibility_once:    'price_1Tl4lGRnHNva8hysp2Q17TfN',  // $4.99 合婚单次
  compatibility_monthly_report: 'price_1Tl51rRnHNva8hysoA4erWmn',  // $2.99 合婚月报
  compatibility_yearly_report:  'price_1Tl59QRnHNva8hysEXDUGyEI',  // $29.99 合婚年报
  star_monthly_vip:      'price_1Tl5EjRnHNva8hysoVOryjQN',  // $9.99 双引擎月卡
  all_pass_yearly:       'price_1Tl5IFRnHNva8hysWa0ndl9A',  // $99.99 全通年卡
  // 🆕 E129-刀五（军令 2026-11-09）：$9.99 All-Access Monthly 全通月订新 SKU
  //    （沙盒态凭 plan 键即售；live price ID 待 P0 商业破局补办——届时零结构改动只换值）
  all_pass_monthly:      'price_E129AllPassMonthlyPENDING',  // $9.99 全通月订
  // 🆕 E148-刀三（主公军令 2026-11-19）：$1.99 今日塔罗单次——live price ID 走
  //    STRIPE_PRICE_TAROT_DAILY env（未配置 ⇒ PENDING 占位 ⇒ create-checkout live
  //    路径友好 400 优雅降级，绝不携占位价下单；沙盒态凭 plan 键即售同链）。
  tarot_daily_once:      process.env.STRIPE_PRICE_TAROT_DAILY || 'price_E148TarotDailyPENDING',  // $1.99 今日塔罗
  // 🛍️ E162-刀八（主公军令 2026-12-03）：四档核心 SKU 的 Stripe Live Price ID 走环境变量
  //    （STRIPE_PRICE_SINGLE_499 / STRIPE_PRICE_BUNDLE_999 / STRIPE_PRICE_PASS_MONTHLY_1999 /
  //    STRIPE_PRICE_VIP_ANNUAL_11999）；未配置 ⇒ PENDING 占位 ⇒ create-checkout live 路径友好 400，
  //    绝不携占位价下单；沙盒态凭 plan 键即售同链。上方旧档位保留仅作历史对账，E162 起一律退役停售。
  single_report:          process.env.STRIPE_PRICE_SINGLE_499 || 'price_E162SinglePENDING',          // $4.99 单场景深报（或财富先天深报）
  resonance_bundle_3:     process.env.STRIPE_PRICE_BUNDLE_999 || 'price_E162BundlePENDING',         // $9.99 同对三场景包
  kindred_pass_monthly:   process.env.STRIPE_PRICE_PASS_MONTHLY_1999 || 'price_E162PassMonthlyPENDING', // $19.99/月 全站月卡
  kindred_vip_annual:     process.env.STRIPE_PRICE_VIP_ANNUAL_11999 || 'price_E162VipAnnualPENDING',   // $119.99/年 VIP 全通
};
// 🛍️ E162-刀一：退役档位停售判定（旧零售/旧会员键 ⇒ create-checkout / 沙盒 complete / 券兑现一律 400 PLAN_RETIRED）
function e162IsRetiredPlan(plan) {
  return E162_RETIRED_PLANS.indexOf(String(plan == null ? '' : plan)) !== -1;
}
// 🛍️ E162-刀八：live 未配置真实 Price ID（占位 PENDING）⇒ 友好 400（同 E148 tarot 口径）
function e162LivePriceUnconfigured(plan, priceId) {
  return E162_SKU_IDS.indexOf(String(plan)) !== -1 && String(priceId).indexOf('PENDING') !== -1;
}
// @billing-seg-end g0.1
// @billing-seg g1.2
// ── 🧪 E138-刀一（主公军令 2026-11-13）：双测试总监沙盒演练白名单 ──
//   口径：双账号（主公 shanzi1800@gmail.com ＋ 合伙人 North northgu916@gmail.com）库内持
//   VIP 年卡（all_pass_yearly），但**保留全链付费墙**——沙盒态下白名单账号不返回
//   already_paid 短路，一律落沙盒收银台走「拉起支付→模拟确认（0 扣款）→webhook 回调
//   →动画解锁」真实闭环；普通 VIP 维持免单直通（语义零变）。名单由环境变量
//   SANDBOX_TESTER_EMAILS 覆写（逗号/分号分隔），缺省双总监；大小写不敏感。
//   🔴 名单绝不下发前端（/api/sandbox/tester-status 只回布尔）——普通用户零泄漏。
const DEFAULT_SANDBOX_TESTER_EMAILS = 'shanzi1800@gmail.com,northgu916@gmail.com';
function parseSandboxTesterEmails(env) {
  const raw = (env && env.SANDBOX_TESTER_EMAILS) || DEFAULT_SANDBOX_TESTER_EMAILS;
  return String(raw).split(/[;,]/).map((s) => String(s || '').trim().toLowerCase()).filter(Boolean);
}
function isSandboxTesterEmail(email, env) {
  if (typeof email !== 'string' || email === '') return false;
  const list = parseSandboxTesterEmails(env || process.env);
  return list.indexOf(email.trim().toLowerCase()) !== -1;
}
// 组合闸（create-checkout 消费面）：沙盒态＋白名单双条件——独立命名以保持
// gate45-D2/D3 首个 isSandboxPaymentMode 锚点语义（沙盘分支仍为唯一字面量位）。
function isSandboxTesterCheckoutBypass(email, env) {
  return isSandboxPaymentMode(env || process.env) && isSandboxTesterEmail(email, env || process.env);
}

// @billing-seg-end g1.2
// @billing-seg g5.1
const SANDBOX_SUBSCRIPTION_PLANS = new Set(['star_monthly_vip', 'all_pass_yearly', 'all_pass_monthly', 'kindred_pass_monthly', 'kindred_vip_annual']); // 🛍️ E162：新增两档订阅 SKU

// @billing-seg-end g5.1
// @billing-seg g5.3

// 沙盘事件派发：**自环真打** —— 同 HTTP 通路、同验签、同落库（拒绝旁路分叉）
// 💳 E131-A：第 5 参 chartSig（可选）—— wealth_once 付讫盘签名随会话 metadata 入 webhook
// 💳 E148-刀二：第 6 参 comboSig（可选）—— compatibility_once 付讫双盘组合签名同通道
async function _sandboxDispatch(req, plan, userId, email, chartSig, comboSig) {
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!secret) return { error: 500, message: 'STRIPE_WEBHOOK_SECRET missing (sandbox self-post requires signature verification)' };
  const origin = req.headers.origin || 'https://kindredsouls.online';
  const nonce = String(Date.now()) + Math.random().toString(36).slice(2, 8);
  const d = buildSignedSandboxDispatch({
    secret, plan, userId, email, origin, now: new Date(), nonce,
    mode: SANDBOX_SUBSCRIPTION_PLANS.has(plan) ? 'subscription' : 'payment',
    chartSig: chartSig || undefined, // 💳 E131-A: 盘签名随事件 metadata 透传（缺省形态零变）
    comboSig: comboSig || undefined, // 💳 E148-刀二: 组合签名随事件 metadata 透传（缺省形态零变）
    scene: compatSceneOf((req.body || {}).scene) === 'romance' ? undefined : compatSceneOf((req.body || {}).scene), // 🤝 E159-刀一: 场景随事件 metadata 透传
    locale: String((req.body || {}).locale || (req.body || {}).lang || '').trim().toLowerCase().slice(0, 2) || undefined, // 🔒 E163.5 刀一: 首付语种随事件 metadata 透传
  });
  // 🔴 必用**原生 fetch**：safeFetch 内部是 `https.request` 硬编码（rejectUnauthorized:false），
  //    无法打 http:// 回环 —— 实测会抛 `EPROTO ... packet length too long`（Gate 45-A 血训）。
  const r = await fetch(`http://127.0.0.1:${PORT}/api/webhook`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'stripe-signature': d.header },
    body: d.body,
    signal: AbortSignal.timeout(15000),
  });
  const out = await r.json().catch(() => ({}));
  if (!r.ok) return { error: 502, message: 'sandbox webhook dispatch failed', detail: out };
  return { sessionId: d.session.id, plan, received: out.received === true, skipped: out.skipped || null, webhook: out };
}

// @billing-seg-end g5.3
// @billing-handler g5.4
async function sandboxStatusHandler(req, res) {
  if (!isSandboxPaymentMode(process.env)) return res.status(SANDBOX_DISABLED_STATUS).json({ error: 'Not found' });
  return res.json({
    sandbox: true,
    mode: PAYMENT_MODE_SANDBOX,
    plans: Object.keys(STRIPE_PRICE_MAP).filter((k) => !e162IsRetiredPlan(k)), // 🛍️ E162-刀一：只回在售档
    voucherCount: Object.keys(resolveVoucherTable(process.env)).length,
  });
}
// @billing-handler-end g5.4
// @billing-seg g5.5

// ── 🧪 E47（主公亲令 2026-10-14）: 「测试重置 / 重新推演」──
//   主公真机巡检被「本月已生成 / 下月 1 日再来」拦死（周期锁为**账号级**，换新盘即死）。
//   本端点只在沙箱测试态开放（缺省 live ⇒ 404 fail-closed），且**只清调用者自己**的
//   周期时间戳与日计数（越权无从谈起：userId 取自验签后的 token，不接受 body 传参）。
// @billing-seg-end g5.5
// @billing-handler g5.6
async function sandboxResetLocksHandler(req, res) {
  if (!isSandboxPaymentMode(process.env)) return res.status(SANDBOX_DISABLED_STATUS).json({ error: 'Not found' });
  try {
    const who = await _sandboxResolveUser(req);
    if (who.error) return res.status(who.error).json({ error: who.message });
    // 🔴 只清「周期与日计数」，**绝不动**权益位（wealth_once / wealth_monthly_report / …）
    const delta = {
      monthly_wealth_report_generated_at: null,
      yearly_wealth_report_generated_at: null,
      daily_wealth_call_count: 0,
      daily_wealth_call_resets_at: null,
    };
    const w = await patchWealthPlans(who.userId, delta);
    console.log(`[E47] sandbox reset-locks user=${String(who.userId).slice(0, 8)} ok=${w.ok !== false}`);
    return res.json({ success: true, sandbox: true, cleared: Object.keys(delta) });
  } catch (e) {
    console.error('[E47] sandbox reset-locks failed:', e && e.message);
    return res.status(500).json({ error: 'reset failed' });
  }
}
// @billing-handler-end g5.6
// @billing-seg g5.7

// ── 🔒 E49（主公亲令 2026-10-14）: 沙箱一键清除灵宠绑定 ──
//   「重置测试数据 / 清除领养状态」的服务端承接：删调用者**自己**的
//   familiar_profiles 行（userId 取自验签 token，不接受 body 传参）。
//   仅沙箱测试态开放（缺省 live ⇒ 404 fail-closed）；live 用户灵宠档**绝不可**由此擦除。
// @billing-seg-end g5.7
// @billing-handler g5.8
async function sandboxResetFamiliarHandler(req, res) {
  if (!isSandboxPaymentMode(process.env)) return res.status(SANDBOX_DISABLED_STATUS).json({ error: 'Not found' });
  try {
    const who = await _sandboxResolveUser(req);
    if (who.error) return res.status(who.error).json({ error: who.message });
    const SB_URL = process.env.SUPABASE_URL; // 🩹 E167 挂账清零：E49 起漏声明 ⇒ 已登录调用恒 500 reset failed
    const SB_KEY = process.env.SUPABASE_SERVICE_KEY;
    if (!SB_URL || !SB_KEY) return res.status(500).json({ error: 'Supabase env missing' });
    const del = await safeFetch(`${SB_URL}/rest/v1/familiar_profiles?user_id=eq.${encodeURIComponent(who.userId)}`, {
      method: 'DELETE',
      headers: { apikey: SB_KEY, Authorization: `Bearer ${SB_KEY}`, Prefer: 'return=representation' },
    });
    const rows = del.ok ? await del.json().catch(() => []) : null;
    const removed = Array.isArray(rows) ? rows.length : -1;
    console.log(`[E49] sandbox reset-familiar user=${String(who.userId).slice(0, 8)} removed=${removed}`);
    return res.json({ success: del.ok, sandbox: true, removed });
  } catch (e) {
    console.error('[E49] sandbox reset-familiar failed:', e && e.message);
    return res.status(500).json({ error: 'reset failed' });
  }
}
// @billing-handler-end g5.8
// @billing-seg g5.9

// ── 💳 E50（主公亲令 2026-10-14）: 沙箱一键重置购买态 ──
//   「重置购买态」的服务端承接：清调用者**自己**的账号权益位（经 patchWealthPlans 单源合并写），
//   让该账号回到【未付费】⇒ 报告页必现「🔒 AI 深度洞察 / $4.99 立即解锁」付费墙，
//   主公可完整端到端重测收银台与解锁交互。仅沙箱测试态开放（缺省 live ⇒ 404 fail-closed）；
//   userId 取自验签 token（不接受 body 传参）；真实付费用户的权益**绝不可**由此触碰。
// @billing-seg-end g5.9
// @billing-handler g5.10
async function sandboxResetPurchaseHandler(req, res) {
  if (!isSandboxPaymentMode(process.env)) return res.status(SANDBOX_DISABLED_STATUS).json({ error: 'Not found' });
  try {
    const who = await _sandboxResolveUser(req);
    if (who.error) return res.status(who.error).json({ error: who.message });
    const cleared = [
      'wealth_once', 'wealth_monthly_report', 'wealth_yearly_report',
      'compatibility_once', 'compatibility_monthly_report', 'compatibility_yearly_report',
      'star_monthly_vip', 'all_pass_yearly', 'all_pass_monthly',
      'tarot_daily_once', // 💳 E148-刀三: 今日塔罗位一并清（名单/日志随下方 delta）
    ];
    const delta = {};
    for (const k of cleared) delta[k] = false;
    delta.wealth_once_charts = []; // 💳 E131-A: 盘签名名单一并清空（回未付费付费墙形态）
    delta.compatibility_once_charts = []; // 💳 E148-刀二: 合婚组合签名名单一并清空（对称形制）
    delta.tarot_daily_once_charts = []; // 💳 E148-刀三: 今日塔罗盘签名名单一并清空
    delta.tarot_daily_combo_log = []; // 💳 E148-刀三: 当日组合日志一并清空（重测日限/熔断口径）
    delta.compatibility_monthly_scenes = []; // 🤝 E159-刀一: 场景月报名单一并清空
    delta.compatibility_yearly_scenes = []; // 🤝 E159-刀一: 场景年报名单一并清空
    delta.all_pass_expires_at = null;
    delta.all_pass_monthly_expires_at = null;
    delta.star_monthly_resets_at = null;
    // 🛍️ E162-刀一/刀八：四档新 SKU 一并复位（三场景包名单 / 月卡 / VIP 位与到期）＋配额账本清零（表缺席静默）
    delta.resonance_bundle_3 = false;
    delta.resonance_bundle_pairs = [];
    delta.kindred_pass_monthly = false;
    delta.kindred_pass_monthly_expires_at = null;
    delta.kindred_vip_annual = false;
    delta.kindred_vip_annual_expires_at = null;
    // 🩹 E165.1：沙盒复位一并清灵宠永久锁（仅 PAYMENT_MODE=sandbox 本端点可用；live 态本端点 404 ⇒ 锁不可逆）
    //    仪式去重标记（companion_ritual）一并清空 ⇒ 当日仪式可复测（否则当日已绽放的仪式在沙盒复位后仍被静默）
    Object.assign(delta, { companion_locked: false, locked_companion: null, locked_role: null, companion_ritual: null });
    await e162Rpc('e162_ledger_reset', { p_user_id: who.userId });
    // 🔒 E163.5 刀二（主公军令 2026-12-05）：沙盒复位同步清账号语种永久锁（回干净未付费态以便测 6 语种；live 态本端点 404）
    const _e1635Cleared = await _e1635ClearLock(who.userId);
    const w = await patchWealthPlans(who.userId, delta);
    console.log(`[E50] sandbox reset-purchase user=${String(who.userId).slice(0, 8)} ok=${w.ok !== false}`);
    return res.json({ success: w.ok !== false, sandbox: true, cleared });
  } catch (e) {
    console.error('[E50] sandbox reset-purchase failed:', e && e.message);
    return res.status(500).json({ error: 'reset failed' });
  }
}
// @billing-handler-end g5.10
// @billing-seg g5.11

// @billing-seg-end g5.11
// @billing-handler g5.12
async function sandboxCompleteHandler(req, res) {
  // 🔴 沙盘闸门：缺省 live ⇒ 端点视为不存在（fail-closed）
  if (!isSandboxPaymentMode(process.env)) return res.status(SANDBOX_DISABLED_STATUS).json({ error: 'Not found' });
  try {
    // 🔴 E163.7 刀二（主公军令 2026-12-06）：E99-①「无登录匿名沙盒付讫·本地签发 granted」旁路自此退役 ——
    //    沙盒与正式同轨：模拟付款与真实扣款同一道闸，未携带有效登录态一律 401 AUTH_REQUIRED
    //    （匿名绕过前端直打本端点 ⇒ 零权益落库；杜绝「付了钱却无 user_id」的语种锁落空 / 灵宠 403 / 报告蒸发）。
    const who = await _sandboxResolveUser(req);
    if (who.error === 401) return res.status(401).json({ error: who.message, code: 'AUTH_REQUIRED' }); // 🔴 E163.7 刀二
    if (who.error) return res.status(who.error).json({ error: who.message });
    // 🔴 后继化（E163.7）：E99-① 匿名旁路四件套（_e99Hdr / planAnon / granted:true 本地签发 / anonymous 日志）已整体删除。
    const rawPlan = (req.body || {}).plan;
    const plan = normalizePlanId(rawPlan);
    if (!STRIPE_PRICE_MAP[plan]) return res.status(400).json({ error: 'Unknown plan: ' + rawPlan });
    if (e162IsRetiredPlan(plan)) return res.status(400).json({ error: 'This plan has been retired', code: 'PLAN_RETIRED', retired: plan }); // 🛍️ E162-刀一
    // 💳 E131-A（主公军令 2026-11-09）：wealth_once 付讫按盘落库 —— 收银台上送
    //   当前测算盘签名（畸形 ⇒ '' ⇒ 维持账号级旧形态，fail-closed 不炸链）
    // 💳 E148-刀二（2026-11-19）：compatibility_once 付讫按盘落库 —— 双盘组合签名同通道
    const _e131ChartSig = normalizeWealthChartSig((req.body || {}).chart_sig);
    const _e148ComboSig = normalizeCompatComboSig((req.body || {}).combo_sig);
    const out = await _sandboxDispatch(req, plan, who.userId, who.email, _e131ChartSig, _e148ComboSig);
    if (out.error) return res.status(out.error).json({ error: out.message, detail: out.detail });
    return res.json({ ok: true, sandbox: true, plan, sessionId: out.sessionId, granted: out.received && !out.skipped, webhook: out.webhook });
  } catch (err) {
    console.error('[sandbox/complete]', err.message);
    return res.status(500).json({ error: err.message });
  }
}
// @billing-handler-end g5.12
// @billing-seg g5.13

// @billing-seg-end g5.13
// @billing-handler g5.14
async function sandboxRedeemHandler(req, res) {
  // 🔴 沙盘闸门：缺省 live ⇒ 端点视为不存在（fail-closed）
  if (!isSandboxPaymentMode(process.env)) return res.status(SANDBOX_DISABLED_STATUS).json({ error: 'Not found' });
  try {
    const who = await _sandboxResolveUser(req);
    if (who.error === 401) return res.status(401).json({ error: who.message, code: 'AUTH_REQUIRED' }); // 🔴 E163.7 刀二：券码核销同样强制登录态
    if (who.error) return res.status(who.error).json({ error: who.message });
    const table = resolveVoucherTable(process.env);
    const v = resolveVoucher((req.body || {}).code, table, new Date());
    if (!v.ok) return res.status(400).json({ ok: false, reason: v.reason });
    if (!STRIPE_PRICE_MAP[v.plan]) return res.status(400).json({ ok: false, reason: 'plan_not_sellable' });
    if (e162IsRetiredPlan(v.plan)) return res.status(400).json({ ok: false, reason: 'plan_retired', retired: v.plan }); // 🛍️ E162-刀一
    const out = await _sandboxDispatch(req, v.plan, who.userId, who.email);
    if (out.error) return res.status(out.error).json({ error: out.message, detail: out.detail });
    return res.json({ ok: true, sandbox: true, code: v.code, plan: v.plan, sessionId: out.sessionId, granted: out.received && !out.skipped, webhook: out.webhook });
  } catch (err) {
    console.error('[sandbox/redeem]', err.message);
    return res.status(500).json({ error: err.message });
  }
}
// @billing-handler-end g5.14
// @billing-seg g5.15

// ── /api/create-checkout ──（E24⑥ 全量移植：登录校验 → 防重付 → 建客户 → 建会话(**带 metadata**)）
//   🛡️ metadata.supabase_user_id / metadata.plan 是 webhook 落库的**唯一钥匙**，
//      缺它则回调无从归属 ⇒ 本次移植的核心不改项（旧 Railway 版正是缺这一段）。
// @billing-seg-end g5.15
// @billing-handler g5.16
async function createCheckoutHandler(req, res) {
  try {
    const SB_URL = process.env.SUPABASE_URL;
    const SB_KEY = process.env.SUPABASE_SERVICE_KEY;
    // 💳 E131-A（主公军令 2026-11-09）：wealth_once 换盘重购合法化 —— 收银请求上送
    //   当前测算盘签名（沙盒/Stripe 同一条通道；畸形 ⇒ '' 恒安全）
    // 💳 E148-刀二（主公军令 2026-11-19）：compatibility_once 换盘重购合法化 ——
    //   双盘组合签名同通道上送（E131 对称形制；畸形 ⇒ '' 恒安全）
    const { plan: rawPlan, successUrl, cancelUrl, chart_sig: _e131RawSig, combo_sig: _e148RawComboSig } = req.body || {};
    const _e1635Locale = String((req.body || {}).locale || (req.body || {}).lang || '').trim().toLowerCase().slice(0, 2) || undefined; // 🔒 E163.5 刀一: 首付语种（webhook 落锁钥匙）
    const chartSig = normalizeWealthChartSig(_e131RawSig);
    const comboSig = normalizeCompatComboSig(_e148RawComboSig);
    // 🤝 E159-刀一：场景随单上送（权益按「签名+场景」隔离；缺省/非法 ⇒ 情爱，旧请求形态零变）
    const _e159Scene = compatSceneOf((req.body || {}).scene);
    const plan = normalizePlanId(rawPlan);
    const priceId = STRIPE_PRICE_MAP[plan];
    if (!priceId) {
      console.error('[create-checkout] Unknown plan:', rawPlan);
      return res.status(400).json({ error: 'Unknown plan: ' + rawPlan });
    }
    // 🛍️ E162-刀一：旧零售档 / 旧会员档一律退役停售（库内历史记录仅保留只读回看）
    if (e162IsRetiredPlan(plan)) {
      console.warn('[create-checkout] retired plan rejected:', plan);
      return res.status(400).json({ error: 'This plan has been retired', code: 'PLAN_RETIRED', retired: plan });
    }
    if (!SB_URL || !SB_KEY) return res.status(500).json({ error: 'Supabase env missing' });

    // ① 登录校验：必须带 Bearer（与 Vercel 版同语义）
    const authHeader = String(req.headers.authorization || '');
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : null;
    if (!token) return res.status(401).json({ error: 'Not authenticated', code: 'AUTH_REQUIRED' }); // 🔴 E163.7 刀二：下单/拉起 Checkout 强制登录态（沙盒与正式同轨）

    const userRes = await safeFetch(`${SB_URL}/auth/v1/user`, {
      headers: { Authorization: `Bearer ${token}`, apikey: process.env.SUPABASE_ANON_KEY || SB_KEY },
    });
    if (!userRes.ok) return res.status(401).json({ error: 'Invalid or expired token', code: 'AUTH_REQUIRED' });
    const { id: userId, email } = await userRes.json();
    if (!userId) return res.status(401).json({ error: 'Invalid or expired token', code: 'AUTH_REQUIRED' });

    // ② 拉权益 → 防重复扣款
    const profileRes = await safeFetch(
      `${SB_URL}/rest/v1/user_profiles?user_id=eq.${encodeURIComponent(userId)}&select=paid_plans,paid,stripe_customer_id,subscription_id`,
      { headers: { apikey: SB_KEY, Authorization: `Bearer ${SB_KEY}`, 'Content-Type': 'application/json' } }
    );
    const profiles = profileRes.ok ? await profileRes.json() : [];
    const profile = (Array.isArray(profiles) && profiles[0]) || null;
    const paidPlans = (profile && profile.paid_plans) || {};
    // 🧪 E138-刀一（主公军令 2026-11-13）：双测试总监白名单 —— 沙盒态下**不返回 already_paid
    //   短路**（付费墙保留、沙盒收银台必现）；普通 VIP 免单直通语义逐字不变（live 态零执行）。
    const _e138TesterGate = isSandboxTesterCheckoutBypass(email);
    if (planHasAccess(paidPlans, plan, new Date()) && !_e138TesterGate) {
      // 💳 E131-A（主公军令 2026-11-09）：once 档按盘隔离 —— 换盘重购是**合法新单**
      //   （账号级 wealth_once 位对新盘不构成 already_paid；全通订阅期内才是真·已拥有）。
      const _e131OnceRebuy = plan === 'wealth_once' && chartSig
        && !wealthOnceChartListed(paidPlans, chartSig)
        && !wealthAllPassActive(paidPlans, new Date());
      // 💳 E148-刀二：合婚 once 换盘重购——新组合不在名单 ⇒ 合法新单
      // 🤝 E160-刀二：废除「名单空＝老用户未锚定 ⇒ already_paid 挡死」（懒回填已随刀二退役，保留会死锁）；
      //   名单空即无任何组合被锚定 ⇒ 任意组合皆为合法新单。
      const _e148CompatOnceRebuy = plan === 'compatibility_once' && comboSig
        && !compatOnceComboListed(paidPlans, comboSig, _e159Scene)
        && !wealthAllPassActive(paidPlans, new Date());
      // 💳 E148-刀三（主公军令 2026-11-19）：今日塔罗 once 换盘重购——新盘不在名单 ⇒ 合法新单
      // 🤝 E160-刀二：同上，名单空亦放行（旧「名单空＝位 true 老形态挡死」退役）
      const _e148TarotOnceRebuy = plan === 'tarot_daily_once' && chartSig
        && !tarotDailyOnceChartListed(paidPlans, chartSig, _e159Scene)
        && !wealthAllPassActive(paidPlans, new Date());
      // 🤝 E159-刀一：场景月报/年报换场景重购＝合法新单（账号级布尔位对其他场景不构成 already_paid）
      const _e159SceneRebuy = (plan === 'compatibility_monthly_report' || plan === 'compatibility_yearly_report')
        && !compatSceneListed(paidPlans, plan === 'compatibility_yearly_report' ? 'compatibility_yearly_scenes' : 'compatibility_monthly_scenes', _e159Scene)
        && !wealthAllPassActive(paidPlans, new Date());
      if (!_e159SceneRebuy) {
      if (!_e131OnceRebuy && !_e148CompatOnceRebuy && !_e148TarotOnceRebuy) {
        console.log(`[create-checkout] ${plan} 已被现有权益覆盖 user=${String(userId).slice(0, 8)} → already_paid`);
        return res.status(200).json({ already_paid: true, message: 'Already subscribed' });
      }
      }
      console.log(`[create-checkout] E131 once 换盘重购放行 user=${String(userId).slice(0, 8)} chartSig=${chartSig.slice(0, 24)}`);
    }

    // 🧪 Gate 45-A：沙盘分支 —— 仅在 PAYMENT_MODE=sandbox 时生效（缺省 live ⇒ 本段零执行、Stripe 路径逐字不变）
    //   🔴 位于防重付（planHasAccess）**之后**：已购仍先返回 already_paid，绝不重复下单。
    if (isSandboxPaymentMode(process.env)) {
      const _sbSession = buildSandboxSession({
        plan, userId, email,
        origin: (req.headers.origin || 'https://kindredsouls.online'),
        mode: SANDBOX_SUBSCRIPTION_PLANS.has(plan) ? 'subscription' : 'payment',
        nonce: String(Date.now()) + Math.random().toString(36).slice(2, 8),
        chartSig, // 💳 E131-A: 盘签名随沙盘会话（付讫落名单的唯一钥匙）
        comboSig, // 💳 E148-刀二: 双盘组合签名随沙盘会话（compat once 落名单的唯一钥匙）
        scene: _e159Scene, // 🤝 E159-刀一: 场景随沙盘会话（权益按「签名+场景」隔离的唯一钥匙）
        locale: _e1635Locale, // 🔒 E163.5 刀一: 首付语种随沙盘会话
      });
      console.log('[create-checkout] 🧪 sandbox session:', _sbSession.id, 'plan:', plan, 'user:', String(userId).slice(0, 8));
      return res.json({ url: _sbSession.url, sessionId: _sbSession.id, sandbox: true, plan });
    }

    // 🆕 E148-刀三（主公军令 2026-11-19）：今日塔罗 live 未配置真实价格 ⇒ 友好 400
    //    优雅降级（PENDING 占位绝不携单下单；沙盒态上方分支已 return ⇒ 此段只在
    //    live 执行，不引第二个 isSandboxPaymentMode 字面量——Gate 45-D2/D3 首锚不动）
    if (plan === 'tarot_daily_once' && String(priceId).indexOf('PENDING') !== -1) {
      console.warn('[create-checkout] tarot_daily_once live price not configured (set STRIPE_PRICE_TAROT_DAILY)');
      return res.status(400).json({ error: 'Tarot daily pricing is not configured yet. Please try again later.' });
    }
    // 🛍️ E162-刀八：四档 SKU live Price ID 未配置 ⇒ 友好 400（绝不携 PENDING 占位价下单）
    if (e162LivePriceUnconfigured(plan, priceId)) {
      console.warn('[create-checkout] E162 sku live price not configured:', plan);
      return res.status(400).json({ error: 'Pricing is not configured yet. Please try again later.', code: 'PRICE_NOT_CONFIGURED', plan });
    }

    const stripe = await import('stripe').then(m => new m.default(process.env.STRIPE_SECRET_KEY));

    // ③ 客户：无则建 + 落库（供后续订阅/查询关联）
    let customerId = profile && profile.stripe_customer_id;
    if (!customerId) {
      const customer = await stripe.customers.create({ email: email || undefined, metadata: { supabase_user_id: userId } });
      customerId = customer.id;
      await safeFetch(`${SB_URL}/rest/v1/user_profiles`, {
        method: 'POST',
        headers: { apikey: SB_KEY, Authorization: `Bearer ${SB_KEY}`, 'Content-Type': 'application/json', 'Prefer': 'resolution=merge-duplicates' },
        body: JSON.stringify({ user_id: userId, stripe_customer_id: customerId, updated_at: new Date().toISOString() }),
      });
    }

    // ④ 过期该客户遗留的 open session（同客户不允许重复挂单/混币种）
    try {
      const open = await stripe.checkout.sessions.list({ customer: customerId, status: 'open', limit: 10 });
      for (const s of open.data) { await stripe.checkout.sessions.expire(s.id).catch(() => {}); }
    } catch (e) {
      console.warn('[create-checkout] expire old sessions:', e.message);
    }

    // ⑤ 建会话 —— **必须带 metadata**（webhook 靠它写权益）
    const SUBSCRIPTION_PLANS = new Set(['star_monthly_vip', 'all_pass_yearly', 'all_pass_monthly', 'kindred_pass_monthly', 'kindred_vip_annual']); // 🛍️ E162：新增两档订阅 SKU
    const coversWealth = plan.startsWith('wealth_') || plan === 'star_monthly_vip' || plan === 'all_pass_yearly' || plan === 'all_pass_monthly' || plan === 'kindred_pass_monthly' || plan === 'kindred_vip_annual' || (plan === 'single_report' && !!chartSig && !comboSig); // 🛍️ E162：会员档/财富单场景回跳落财富页
    const origin = req.headers.origin || 'https://kindredsouls.online';
    const defaultSuccess = `${origin}/wealth/report?payment=success&plan=${plan}`;
      const defaultCancel = `${origin}${coversWealth ? '/wealth/report?payment=cancelled' : '/?payment=cancelled'}`;
      const session = await stripe.checkout.sessions.create({
      customer: customerId,
      mode: SUBSCRIPTION_PLANS.has(plan) ? 'subscription' : 'payment',
      payment_method_types: ['card'],
      line_items: [{ price: priceId, quantity: 1 }],
      success_url: successUrl || defaultSuccess,
      cancel_url: cancelUrl || defaultCancel,
      metadata: Object.assign({ supabase_user_id: userId, plan },
        chartSig ? { chart_sig: chartSig } : {},
        comboSig ? { combo_sig: comboSig } : {},
        _e159Scene !== 'romance' ? { scene: _e159Scene } : {},
        _e1635Locale ? { locale: _e1635Locale } : {}), // 💳 E131-A/E148-刀二: once 盘签名/组合签名随 Stripe 会话（live 同源）；🤝 E159-刀一: 场景；🔒 E163.5 刀一: 首付语种
    });
    console.log('[create-checkout] ✅ session:', session.id, 'plan:', plan, 'user:', String(userId).slice(0, 8));
    res.json({ url: session.url, sessionId: session.id });
  } catch (err) {
    console.error('[create-checkout]', err.message);
    res.status(500).json({ error: err.message });
  }
}
// @billing-handler-end g5.16
// @billing-handler g6.1
async function sandboxTesterStatusHandler(req, res) {
  if (!isSandboxPaymentMode(process.env)) return res.status(SANDBOX_DISABLED_STATUS).json({ error: 'Not found' });
  const who = await _sandboxResolveUser(req);
  if (who.error) return res.status(who.error).json({ error: who.message });
  return res.json({ sandbox: true, tester: isSandboxTesterEmail(who.email) });
}
// @billing-handler-end g6.1
/** POST /api/billing/portal —— 已订阅用户生成 Stripe Billing Portal 会话；需登录态；沙盒 / 无 Customer ID 优雅返回（绝不 500） */
// @billing-handler g6.3
async function billingPortalHandler(req, res) {
  try {
    const who = await _sandboxResolveUser(req);
    if (who.error === 401) return res.status(401).json({ error: who.message, code: 'AUTH_REQUIRED' });
    if (who.error) return res.status(who.error).json({ error: who.message });
    const SB_URL = process.env.SUPABASE_URL;
    const SB_KEY = process.env.SUPABASE_SERVICE_KEY;
    let profile = null;
    if (SB_URL && SB_KEY) {
      const r = await safeFetch(`${SB_URL}/rest/v1/user_profiles?user_id=eq.${encodeURIComponent(who.userId)}&select=paid_plans,stripe_customer_id&limit=1`,
        { headers: { apikey: SB_KEY, Authorization: `Bearer ${SB_KEY}` } });
      const rows = r && r.ok ? await r.json() : [];
      profile = (Array.isArray(rows) && rows[0]) || null;
    }
    const plans = (profile && profile.paid_plans) || {};
    const tier = e162TierOf(plans, new Date());
    const customerId = profile && typeof profile.stripe_customer_id === 'string' ? profile.stripe_customer_id : '';
    const d = e1708PortalDecision({
      sandbox: isSandboxPaymentMode(process.env), tier, customerId,
      hasSecret: !!process.env.STRIPE_SECRET_KEY,
    });
    if (d.action !== 'portal') return res.status(d.status).json(d.body);
    // Stripe 客户端工厂可注入（单测全 Mock 零外网；生产缺省走真实 stripe 模块）
    const factory = deps.e1708PortalSessionFactory || (async (secret) => import('stripe').then(m => new m.default(secret))); // 单测注入；生产缺省真实 stripe
    const stripe = await factory(process.env.STRIPE_SECRET_KEY);
    const origin = req.headers.origin || 'https://kindredsouls.online';
    const session = await stripe.billingPortal.sessions.create({
      customer: customerId,
      return_url: `${origin}/?billing=portal-return`,
    });
    if (!session || !session.url) return res.status(502).json({ error: 'Portal unavailable', code: 'PORTAL_UNAVAILABLE', url: null });
    return res.json({ url: session.url, sandbox: false });
  } catch (e) {
    console.error('[E170.8] billing portal failed:', e && e.message);
    return res.status(502).json({ error: 'Portal unavailable', code: 'PORTAL_UNAVAILABLE', url: null });
  }
}
// @billing-handler-end g6.3
  const api = {
    STRIPE_PRICE_MAP,
    e1708PortalDecision,
    e162IsRetiredPlan,
    e162LivePriceUnconfigured,
    DEFAULT_SANDBOX_TESTER_EMAILS,
    parseSandboxTesterEmails,
    isSandboxTesterEmail,
    isSandboxTesterCheckoutBypass,
    SANDBOX_SUBSCRIPTION_PLANS,
    _sandboxDispatch,
    sandboxStatusHandler,
    sandboxResetLocksHandler,
    sandboxResetFamiliarHandler,
    sandboxResetPurchaseHandler,
    sandboxCompleteHandler,
    sandboxRedeemHandler,
    createCheckoutHandler,
    sandboxTesterStatusHandler,
    billingPortalHandler,
  };
  Object.defineProperty(api, 'attachLate', { value: attachLate, enumerable: false });
  return api;
}
// 晚绑定占位：回填前任何调用立即抛 ReferenceError（与 server.js 原 const TDZ 同样「响亮」）
function _lateMissing(name) {
  return function lateMissing() { throw new ReferenceError(`${name} 尚未回填（billing 晚绑定槽位）`); };
}
