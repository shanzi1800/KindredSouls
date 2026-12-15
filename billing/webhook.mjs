// ════════════════════════════════════════════════════════════════════
// 💳 E166.3 · 收款安全屋 / Webhook 验签与履约（事件去重 / 权益动作应用 / 订阅事件 / /api/webhook）（主公军令 2026-12-10）
//    原 server.js 第 16813–16858、16860–17075 行纯搬家。由 server.js 经 createBillingModule(deps) 显式注入共享基础设施后装配，
//    路由处理器由 server.js 原位挂载（挂载点与中间件先后顺序同抽离前）。本目录内任何文件严禁反向 import server.js。
//    · 搬入代码保持原缩进、逐字未改（仅路由处理器由匿名注册改为具名 `async function xxxHandler(req, res)`）。
//    · `// @billing-seg` / `// @billing-handler` 标记仅供测试拼合视图按原位回填（见 test/tools/billing_src.mjs）。
// ════════════════════════════════════════════════════════════════════
export function createWebhook(deps) {
  const {
    Buffer,
    e162MergeGrant,
    E162_SKU_IDS,
    createEventDedupe,
    e162TierPayload,
    e162WebhookReduce,
    safeFetch,
    // ↓ 同目录上游模块导出的句柄（index.mjs 装配时并入 deps）
    COMPAT_COMBO_SIG_MAX,
    TAROT_DAILY_ONCE_SIG_MAX,
    WEALTH_CHART_SIG_MAX,
    _e162UpsertSubscription,
    buildPlanPayload,
    compatKeyFor,
    compatSceneListPush,
    compatSceneOf,
    e162LedgerStore,
    e162Rpc,
    e162ResetOnceOnGrant,
    normalizeCompatComboSig,
    normalizePlanId,
    normalizeWealthChartSig,
    patchWealthPlans,
  } = deps;
  // 🔒 晚绑定槽位（E166.2 血训：漏注入在运行时是静默 undefined）：下列灵宠句柄由 companion/ 装配产出，
  //    而本模块装配早于 companion ⇒ 不能在创建期解构（const TDZ）。创建期先放入「一触即抛」占位，
  //    companion 装配完成后由 server.js 调 billing.attachFamiliar() 回填；回填前若被使用立即抛错，绝不静默。
  let _e1635LockOnFirstPay = _lateMissing('_e1635LockOnFirstPay');
  function attachLate(h) {
    if (!h || !(typeof h._e1635LockOnFirstPay === 'function')) throw new Error('[billing/webhook.mjs] 晚绑定句柄缺失或类型不符：_e1635LockOnFirstPay');
    _e1635LockOnFirstPay = h._e1635LockOnFirstPay;
  }
// @billing-seg g7.2
const _e162EventDedupe = createEventDedupe(5000);
/** E162 订阅事件动作执行器（grant / quota_reset / tier） */
async function _e162ApplyAction(a) {
  if (!a || !a.userId) return;
  if (a.type === 'grant') {
    const g = e162MergeGrant({}, a.sku, Object.assign({}, a.meta || {}, { now: a.now }));
    // 读-合并-写走 patchWealthPlans 单源（合并语义在内）；此处只派发增量位
    if (!g) return;
    const SB_URL = process.env.SUPABASE_URL;
    const SB_KEY = process.env.SUPABASE_SERVICE_KEY;
    let cur = {};
    try {
      const r = await safeFetch(SB_URL + '/rest/v1/user_profiles?user_id=eq.' + encodeURIComponent(a.userId) + '&select=paid_plans',
        { headers: { apikey: SB_KEY, Authorization: 'Bearer ' + SB_KEY } });
      const rows = r.ok ? await r.json() : [];
      cur = (Array.isArray(rows) && rows[0] && rows[0].paid_plans) || {};
    } catch { /* 读失败 ⇒ 按空权益合并 */ }
    const g2 = e162MergeGrant(cur, a.sku, Object.assign({}, a.meta || {}, { now: a.now }));
    if (g2) await patchWealthPlans(a.userId, g2.plans);
    if (g2 && g2.tier) await _e162UpsertSubscription(a.userId, g2.tier, 'active', null, null, null);
    return;
  }
  if (a.type === 'quota_reset') {
    try { await e162LedgerStore().reset(a.userId); } catch { /* noop */ }
    return;
  }
  if (a.type === 'tier') {
    const p = e162TierPayload(a.tier, a.period, Date.now());
    if (p) await patchWealthPlans(a.userId, p);
    await _e162UpsertSubscription(a.userId, a.tier, a.status, a.period && a.period.current_period_start, a.period && a.period.current_period_end, a.stripe_subscription_id, a.stripe_customer_id);
  }
}
/** Stripe 订阅事件入口（验签已在 /api/webhook ① 完成；幂等去重 ⇒ 重复事件静默 200） */
async function _e162SubscriptionEvent(event, res) {
  if (event && event.id) {
    const persisted = await e162Rpc('e162_webhook_event_first', { p_event_id: event.id });
    const firstMem = _e162EventDedupe.first(event.id);
    if (persisted.ok && persisted.data === false) return res.json({ received: true, duplicate: true });
    if (!persisted.ok && !firstMem) return res.json({ received: true, duplicate: true });
  }
  const out = e162WebhookReduce(event, { env: process.env, dedupe: null, now: Date.now() });
  if (out.ignored) { console.log('[E162] subscription event ignored:', out.reason); return res.json({ received: true, skipped: out.reason }); }
  for (const a of out.actions) await _e162ApplyAction(a);
  console.log('[E162] subscription event applied:', event.type, out.actions.map((x) => x.type + (x.tier ? ':' + x.tier : '')).join(','));
  return res.json({ received: true, actions: out.actions.map((x) => x.type + (x.tier ? ':' + x.tier : '')) });
}
// @billing-seg-end g7.2
// @billing-handler g8.1
async function webhookHandler(req, res) {
  const stripeSig = req.headers['stripe-signature'];
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;
  let event = null;

  // ① 验签 —— 🔴 fail-closed 铁律：**只要配了密钥就必须验签**，
  //    缺 sig / 验签异常一律 400 拒绝。绝不可退化成「密钥在但没带签名就跳过」，
  //    否则任何人 POST 一段伪造 JSON 即可白拿顶级权益（营收致命洞）。
  //    仅当**完全未配置**密钥（本地开发）时才容忍，且必须响告警。
  if (webhookSecret) {
    if (!stripeSig) {
      console.error('[webhook] ❌ 已配置密钥但缺失 stripe-signature 头 → 拒绝');
      return res.status(400).json({ error: 'Missing stripe-signature' });
    }
    try {
      const stripe = await import('stripe').then(m => new m.default(process.env.STRIPE_SECRET_KEY));
      event = stripe.webhooks.constructEvent(req.body, stripeSig, webhookSecret);
      console.log('[webhook] ✅ 验签通过:', event.type);
    } catch (err) {
      console.error('[webhook] ❌ 验签失败:', err.message);
      return res.status(400).json({ error: err.message });
    }
  } else {
    console.warn('[webhook] ⚠️ 未配置 STRIPE_WEBHOOK_SECRET → 跳过验签（仅限本地开发）');
    try {
      event = JSON.parse(Buffer.isBuffer(req.body) ? req.body.toString('utf8') : String(req.body || '{}'));
    } catch (err) {
      console.error('[webhook] ❌ 请求体非合法 JSON:', err.message);
      return res.status(400).json({ error: 'Invalid JSON payload' });
    }
  }

  try {
    if (!event || event.type !== 'checkout.session.completed') {
      // 💳 E162-刀八：订阅全周期事件（invoice.paid / subscription.updated / subscription.deleted）⇒ E162 处理器
      if (event && (event.type === 'invoice.paid' || event.type === 'customer.subscription.updated' || event.type === 'customer.subscription.deleted')) {
        return _e162SubscriptionEvent(event, res);
      }
      console.log('[webhook] 非落库事件，忽略:', event && event.type);
      return res.json({ received: true });
    }

    const session = event.data.object || {};
    const plan = normalizePlanId(session.metadata && session.metadata.plan);
    const userId = session.metadata && session.metadata.supabase_user_id;
    // 💳 E131-A（主公军令 2026-11-09）：wealth_once 付讫盘签名（畸形 ⇒ ''，零写入）
    // 💳 E148-刀二（主公军令 2026-11-19）：compatibility_once 付讫双盘组合签名（畸形 ⇒ ''，零写入）
    const _e131ChartSig = normalizeWealthChartSig(session.metadata && session.metadata.chart_sig);
    const _e148ComboSig = normalizeCompatComboSig(session.metadata && session.metadata.combo_sig);
    // 🤝 E159-刀一：付讫场景（旧会话无此键 ⇒ 情爱，存量链路零变）
    const _e159Scene = compatSceneOf(session.metadata && session.metadata.scene);
    // 🔒 E163.5 刀一：首付语种随会话 metadata 透传（沙盒自环与 Stripe Live 同键同形；缺省形态零变）
    const _e1635Locale = String((session.metadata && session.metadata.locale) || '').slice(0, 2).toLowerCase();
    const email = (session.customer_details && session.customer_details.email) || session.customer_email || null;
    console.log('[webhook] 💰 支付成功 user:', userId, 'email:', email, 'plan:', plan);

    if (!userId) {
      console.warn('[webhook] ⚠️ 无 metadata.supabase_user_id（旧会话/手工创建）→ 跳过落库');
      return res.json({ received: true, skipped: 'no_user_metadata' });
    }
    if (!plan) {
      console.warn('[webhook] ⚠️ 无 metadata.plan → 跳过落库');
      return res.json({ received: true, skipped: 'no_plan_metadata' });
    }

    const SB_URL = process.env.SUPABASE_URL;
    const SB_KEY = process.env.SUPABASE_SERVICE_KEY;
    if (!SB_URL || !SB_KEY) {
      console.error('[webhook] ❌ Supabase env 缺失 → 无法落库');
      return res.status(500).json({ error: 'Supabase env missing' });
    }

    // ② 读现有权益 ⇒ **合并**写入（绝不覆盖无关字段；读失败按空合并并告警）
    let currentPlans = {};
    try {
      const r = await safeFetch(
        `${SB_URL}/rest/v1/user_profiles?user_id=eq.${encodeURIComponent(userId)}&select=paid_plans`,
        { headers: { apikey: SB_KEY, Authorization: `Bearer ${SB_KEY}`, 'Content-Type': 'application/json' } }
      );
      if (r.ok) {
        const rows = await r.json();
        currentPlans = (Array.isArray(rows) && rows[0] && rows[0].paid_plans) || {};
      } else {
        console.warn('[webhook] ⚠️ 读 paid_plans 失败 status=' + r.status + ' → 按空权益合并');
      }
    } catch (e) {
      console.warn('[webhook] ⚠️ 读 paid_plans 异常(按空权益合并):', e.message);
    }

    // 🛍️ E162-刀一：四档新 SKU 经 e162MergeGrant 合并落库（同对三场景包 ⇒ resonance_bundle_pairs；
    //    月卡/VIP ⇒ kindred_* 会员位＋有效期）；single_report 走 compatibility_once/wealth_once 别名链（下方名单逻辑逐字不变）
    const _e162IsNewSku = E162_SKU_IDS.indexOf(plan) !== -1;
    const _e162Grant = _e162IsNewSku
      ? e162MergeGrant(currentPlans, plan, { now: Date.now(), comboSig: _e148ComboSig, chartSig: _e131ChartSig, scene: _e159Scene, module: (_e131ChartSig && !_e148ComboSig) ? 'wealth' : 'compat' })
      : null;
    const updatedPlans = _e162IsNewSku
      ? (_e162Grant ? _e162Grant.plans : Object.assign({}, currentPlans))
      : Object.assign({}, currentPlans, buildPlanPayload(plan));
    if (_e162Grant && _e162Grant.tier) {
      // 订阅档同步落 user_subscriptions（表缺席 ⇒ 告警一次后放行；paid_plans 仍是权益真源）
      _e162UpsertSubscription(userId, _e162Grant.tier, 'active', new Date().toISOString(), updatedPlans.kindred_vip_annual_expires_at || updatedPlans.kindred_pass_monthly_expires_at || null, session.subscription || null, session.customer || null);
    }
    // 🤝 E159-刀一：场景月报/年报付讫 ⇒ 场景入名单（情爱同样落名 ⇒ 换场景重购＝合法新单）
    if (plan === 'compatibility_monthly_report') updatedPlans.compatibility_monthly_scenes = compatSceneListPush(currentPlans.compatibility_monthly_scenes, _e159Scene);
    if (plan === 'compatibility_yearly_report') updatedPlans.compatibility_yearly_scenes = compatSceneListPush(currentPlans.compatibility_yearly_scenes, _e159Scene);
    // 💳 E131-A（主公军令 2026-11-09）：wealth_once 付讫 ⇒ 盘签名入名单
    //   （并集去重，封顶 WEALTH_CHART_SIG_MAX=50 防 jsonb 膨胀；非 once 档零写入）
    if (plan === 'wealth_once' && _e131ChartSig) {
      const _e131List = (Array.isArray(currentPlans.wealth_once_charts) ? currentPlans.wealth_once_charts : [])
        .filter((s) => typeof s === 'string');
      if (_e131List.indexOf(_e131ChartSig) === -1) _e131List.push(_e131ChartSig);
      updatedPlans.wealth_once_charts = _e131List.slice(-WEALTH_CHART_SIG_MAX);
    }
    // 💳 E148-刀二（主公军令 2026-11-19）：compatibility_once 付讫 ⇒ 双盘组合签名
    //   入名单（并集去重，封顶 COMPAT_COMBO_SIG_MAX=50 防 jsonb 膨胀；非 once 档零写入）
    if (plan === 'compatibility_once' && _e148ComboSig) {
      const _e148List = (Array.isArray(currentPlans.compatibility_once_charts) ? currentPlans.compatibility_once_charts : [])
        .filter((s) => typeof s === 'string');
      // 🤝 E159-刀一：情爱裸签名；商道/挚友「签名#场景」
      const _e159ComboKey = compatKeyFor(_e148ComboSig, _e159Scene);
      if (_e148List.indexOf(_e159ComboKey) === -1) _e148List.push(_e159ComboKey);
      updatedPlans.compatibility_once_charts = _e148List.slice(-COMPAT_COMBO_SIG_MAX);
    }
    // 💳 E148-刀三（主公军令 2026-11-19）：tarot_daily_once 付讫 ⇒ 盘签名入名单
    //   （并集去重，封顶 TAROT_DAILY_ONCE_SIG_MAX=50 防 jsonb 膨胀；非本档零写入；
    //    单人盘走 chart_sig 通道——与 wealth_once 同源，收银/沙盒/webhook 零新通道）
    if (plan === 'tarot_daily_once' && _e131ChartSig && _e159Scene === 'romance') {
      const _e148tList = (Array.isArray(currentPlans.tarot_daily_once_charts) ? currentPlans.tarot_daily_once_charts : [])
        .filter((s) => typeof s === 'string');
      if (_e148tList.indexOf(_e131ChartSig) === -1) _e148tList.push(_e131ChartSig);
      updatedPlans.tarot_daily_once_charts = _e148tList.slice(-TAROT_DAILY_ONCE_SIG_MAX);
    }
    // 🤝 E159-刀一：商道/挚友今日塔罗付讫 ⇒ 「签名#场景」入名单（该场景塔罗独立计费）
    if (plan === 'tarot_daily_once' && _e131ChartSig && _e159Scene !== 'romance') {
      const _e159tList = (Array.isArray(currentPlans.tarot_daily_once_charts) ? currentPlans.tarot_daily_once_charts : [])
        .filter((s) => typeof s === 'string');
      const _e159tKey = compatKeyFor(_e131ChartSig, _e159Scene);
      if (_e159tList.indexOf(_e159tKey) === -1) _e159tList.push(_e159tKey);
      updatedPlans.tarot_daily_once_charts = _e159tList.slice(-TAROT_DAILY_ONCE_SIG_MAX);
    }
    // 🆕 E145-刀四（军令 2026-11-19）：$9.99 全通月订连续支付月数记账——
    //    webhook 续费时累加（存量 all_pass_monthly 在期 ⇒ streak+1；新订/断
    //    订重开 ⇒ 重置 1）。灵魂成长年鉴定 4 月纯核读 all_pass_monthly_streak
    //    ≥6 判「连续满 6 个月」双模块免费（fail-closed 缺省 0）。
    if (plan === 'all_pass_monthly') {
      const _e145PrevStreak = Number(currentPlans.all_pass_monthly_streak);
      const _e145WasActive = currentPlans.all_pass_monthly === true
        && (!currentPlans.all_pass_monthly_expires_at
          || Date.now() < new Date(currentPlans.all_pass_monthly_expires_at).getTime());
      updatedPlans.all_pass_monthly_streak = _e145WasActive && Number.isFinite(_e145PrevStreak) && _e145PrevStreak > 0
        ? Math.floor(_e145PrevStreak) + 1 : 1;
    }
    const rowPatch = {
      paid: true,
      paid_plans: updatedPlans,
      stripe_customer_id: session.customer || null,
      subscription_id: session.subscription || session.id || null,
      email: email || null,
      updated_at: new Date().toISOString(),
    };

    // ③ PATCH 优先；**未命中行**则 INSERT
    //   🔴 E42+ 45-C 血训（线上沙盘演习首曝 · P0 营收缺陷）：
    //     PostgREST 对**不存在的行**执行 PATCH 会返回 **204「成功」但影响 0 行**
    //     （行不存在并非错误，而是「0 行受影响」）。旧写法 `Prefer: return=minimal`
    //     不返回受影响行 ⇒ `patchRes.ok` 恒真 ⇒ **INSERT 兜底永不触发**
    //     ⇒ 无 `user_profiles` 行的用户付款后权益**静默丢失**（付了钱仍 402）。
    //     线上实测：auth.users 7 个，user_profiles 仅 3 行（真实 signup 路径也不建行）；
    //     沙盘支付 granted:true、webhook received:true，但权益未落库 ⇒ 402 不解除。
    //   治法：改 `return=representation` 取回被更新行，**以行数判成败**；0 行 ⇒ INSERT 兜底。
    //   ⚠️ 字面量 `method: 'PATCH'` / `method: 'POST'` 必须原样保留（Gate 24g B1g/B1h
    //      与 Gate 45-A D6「封仓段要素守恒」断言）。
    const patchRes = await safeFetch(`${SB_URL}/rest/v1/user_profiles?user_id=eq.${encodeURIComponent(userId)}`, {
      method: 'PATCH',
      headers: { apikey: SB_KEY, Authorization: `Bearer ${SB_KEY}`, 'Content-Type': 'application/json', 'Prefer': 'return=representation' },
      body: JSON.stringify(rowPatch),
    });

    let _patchedRows = [];
    if (patchRes.ok) {
      try { const _pj = await patchRes.json(); _patchedRows = Array.isArray(_pj) ? _pj : []; } catch (_pe) { _patchedRows = []; }
    }

    if (patchRes.ok && _patchedRows.length > 0) {
      console.log('[webhook] ✅ PATCH 落库成功 user:', String(userId).slice(0, 8), 'plan:', plan, 'rows:', _patchedRows.length);
    } else {
      console.warn('[webhook] PATCH 未命中行 (status=' + patchRes.status + ', rows=' + _patchedRows.length + ') → 尝试 INSERT（新用户首次落库）');
      const insRes = await safeFetch(`${SB_URL}/rest/v1/user_profiles`, {
        method: 'POST',
        headers: { apikey: SB_KEY, Authorization: `Bearer ${SB_KEY}`, 'Content-Type': 'application/json', 'Prefer': 'return=representation' },
        body: JSON.stringify(Object.assign({ user_id: userId, created_at: new Date().toISOString() }, rowPatch)),
      });
      let _insRows = [];
      if (insRes.ok) {
        try { const _ij = await insRes.json(); _insRows = Array.isArray(_ij) ? _ij : []; } catch (_ie) { _insRows = []; }
      }
      if (!insRes.ok || _insRows.length === 0) {
        const insBody = insRes.ok ? '(0 rows)' : await insRes.text().catch(() => '');
        console.error('[webhook] ❌ INSERT 落库失败:', insRes.status, insBody);
        return res.status(500).json({ error: 'entitlement write failed' });
      }
      console.log('[webhook] ✅ INSERT 落库成功 user:', String(userId).slice(0, 8), 'plan:', plan, 'rows:', _insRows.length);
    }

    // 🛠️ E170.8（主公军令 2026-12-15 · F1 复购自动解锁）：一次性商品（single_report 及收银台旧别名 compatibility_once /
    //    wealth_once、resonance_bundle_3）付讫并授予权益后，按键清零对应终身账本行（once:compat / once:wealth / once:bundle3
    //    ＋ 单场景对话键），同一账号复购第二单立即获得完整全新额度。沙盒付讫同走本处理器 ⇒ 两路同覆盖。
    //    🔴 清零失败绝不回滚权益（权益已落库为真源），仅告警。
    try {
      const _e1708Once = plan === 'resonance_bundle_3' ? 'resonance_bundle_3'
        : (plan === 'single_report' || plan === 'compatibility_once' || plan === 'wealth_once') ? 'single_report' : null;
      if (_e1708Once) {
        const _e1708Domain = (plan === 'wealth_once' || (plan === 'single_report' && _e131ChartSig && !_e148ComboSig)) ? 'wealth' : 'compat';
        const _e1708R = await e162ResetOnceOnGrant(userId, _e1708Once, _e1708Domain);
        console.log('[E170.8] once ledger reset user=' + String(userId).slice(0, 8) + ' sku=' + _e1708Once + ' domain=' + _e1708Domain + ' ok=' + (_e1708R && _e1708R.ok !== false));
      }
    } catch (_e1708e) { console.warn('[E170.8] 一次性账本清零异常（权益已落库，忽略）:', _e1708e && _e1708e.message); }

    // 🔒 E163.5 刀一（主公军令 2026-12-05）：首次付费 ⇒ 账号语种永久落锁（Write-Once，权益落库成功后才执行；
    //    锁存储不可用/缺 locale ⇒ fail-open 绝不回滚权益；后续复购/续费/升档永不覆盖已存在的 locked_locale）
    // 🔴 12-05 真页血训：收银台 $4.99 单场景沿旧线上送 compatibility_once/wealth_once 别名 ⇒ 落锁首单 SKU 归一为 single_report（与四档 SKU 同集）
    const _e1635FirstSku = plan === 'compatibility_once' || plan === 'wealth_once' ? 'single_report' : plan;
    try { await _e1635LockOnFirstPay(userId, _e1635Locale, _e1635FirstSku); } catch (_e1635e) { console.warn('[E163.5] 落锁异常（权益已落库，忽略）:', _e1635e && _e1635e.message); }

    res.json({ received: true });
  } catch (err) {
    console.error('[webhook] ❌ 处理失败:', err.message);
    res.status(500).json({ error: err.message });
  }
}
// @billing-handler-end g8.1
  const api = {
    _e162EventDedupe,
    _e162ApplyAction,
    _e162SubscriptionEvent,
    webhookHandler,
  };
  Object.defineProperty(api, 'attachLate', { value: attachLate, enumerable: false });
  return api;
}
// 晚绑定占位：回填前任何调用立即抛 ReferenceError（与 server.js 原 const TDZ 同样「响亮」）
function _lateMissing(name) {
  return function lateMissing() { throw new ReferenceError(`${name} 尚未回填（billing 晚绑定槽位）`); };
}
