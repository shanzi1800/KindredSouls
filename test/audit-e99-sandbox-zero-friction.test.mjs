#!/usr/bin/env node
// ═══════════════════════════════════════════════════════════════
// 🔴 E163.7（主公军令 2026-12-06）：全档位支付前强制登录门（前后端双锁）× 邮箱验证码入口显性化
//    —— 本文件自 E163.7 起由「E99 沙盒零阻力」闸门**后继化**为「零阻力退役 ＋ 强制登录门」闸门
//    （文件名与链位不动 ⇒ test:astro 链段数 132 不变）。
//
//    线上实锤（12-06 无痕匿名 /result?scene=friendship）：点 $4.99 / $9.99 未弹登录门，直接进
//    SANDBOX 收银台并可「一键模拟付款」匿名解锁。切 Live 前必封：匿名付讫 ⇒ 无 user_id ⇒
//    语种永久锁落空 / 灵宠接口 403 / 报告关窗即蒸发（拒付风险）/ 白名单测试链打不通。
//
//    刀一（前端）：/result 全档位未登录 ⇒ 100% 先弹登录门（openLoginGate），严禁就地弹收银台或跳 Stripe；
//                  意图落 E72 既有键续接；页内验证通过 ⇒ resume 直拉收银台；门关闭 ⇒ 清键＋复位支付锁。
//    刀二（后端）：/api/sandbox/complete、/api/sandbox/redeem、/api/create-checkout 无有效登录态一律
//                  401 AUTH_REQUIRED；resolveReportEntitlement 沙盒匿名豁免（sandbox_anonymous）退役。
//    刀三（显性化）：登录门 Google 一键登录与「邮箱输入框＋发送验证码」同屏直出；/result 与 /wealth/report
//                  顶栏未登录「登录」胶囊、已登录账号态；首页不挂。
//    仍沿 E99 存续不动的契约：③-4 付讫回场收墙、③-5 INITIAL_SESSION 墙复活守卫、⑤-1 链位。
// ═══════════════════════════════════════════════════════════════
import { test } from 'node:test';
import assert from 'node:assert';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

import { readServerWithCompanion } from './tools/companion_src.mjs'; // 💳 E166.3 后继化：收款/权益段已纯搬家至 billing/（源码文本断言改读拼合视图，断言未动）
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8');
const SERVER = readServerWithCompanion();
const APP = read('web/src/App.tsx');
const PKG = JSON.parse(read('package.json'), 'utf8');
const count = (s, needle) => s.split(needle).length - 1;

/* ═══════════════ ① 服务端权益闸门：E99 沙盒匿名豁免退役 ═══════════════ */

test('E99-①-1（E163.7 后继化）resolveReportEntitlement 沙盒匿名豁免已退役：sandbox_anonymous 零残留', () => {
  assert.ok(!SERVER.includes("method: 'sandbox_anonymous'"), 'sandbox_anonymous 回执必须退役');
  assert.ok(!SERVER.includes('compat entitlement anonymous bypass'), 'E99 匿名豁免日志必须退役');
  assert.ok(SERVER.includes("if (!token) return { ok: false, method: null, reason: 'NO_TOKEN' };"), '无登录态须回 NO_TOKEN fail-closed');
});

test('E99-①-2（E163.7 后继化）行为级：NO_TOKEN 在沙盒态与 live 态一律闭合 / 失效 token 闭合（VM 实跑）', async () => {
  // VM 抽取 resolveReportEntitlement 全函数体（花括号配平）
  const i = SERVER.indexOf('async function resolveReportEntitlement(req, domain, reportType) {');
  assert.ok(i !== -1, 'resolveReportEntitlement 函数缺失');
  let depth = 0, started = false, end = -1;
  for (let j = SERVER.indexOf('{', i); j < SERVER.length; j++) {
    if (SERVER[j] === '{') { depth++; started = true; }
    else if (SERVER[j] === '}') { depth--; if (started && depth === 0) { end = j; break; } }
  }
  assert.ok(end !== -1, 'fn body unbalanced');
  const body = SERVER.slice(i, end + 1);
  const resolveWealthEntitlement = async () => ({ ok: true });
  const wealthGreenChannelAuthorized = () => false;
  const isSandboxPaymentMode = (env) => !!(env && env.PAYMENT_MODE === 'sandbox');
  let fetchOk = false; // false ⇒ /auth/v1/user 验签失败（INVALID_TOKEN）
  const safeFetch = async () => ({ ok: fetchOk, json: async () => ({ id: 'u1', paid_plans: {} }) });
  const fn = eval('(' + body.replace(/await /g, '') + ')');
  const savedSbUrl = process.env.SUPABASE_URL, savedSbKey = process.env.SUPABASE_SERVICE_KEY, savedMode = process.env.PAYMENT_MODE;
  try {
    process.env.SUPABASE_URL = 'x';
    process.env.SUPABASE_SERVICE_KEY = 'y';
    const sbReq = { headers: {} };
    // 🔴 E163.7：沙盒与正式同轨 —— 沙盒态 NO_TOKEN 同样闭合（E99「沙盒放行」军令被 E163.7 取代）
    process.env.PAYMENT_MODE = 'sandbox';
    const r1 = await fn(sbReq, 'compatibility', 'once');
    assert.strictEqual(r1.ok, false, '沙盒态 NO_TOKEN 必须 fail-closed（E163.7 刀二）');
    assert.strictEqual(r1.reason, 'NO_TOKEN', '闭合原因必须是 NO_TOKEN');
    // live 态旧 fail-closed 语义逐字不变
    process.env.PAYMENT_MODE = 'live';
    const r2 = await fn(sbReq, 'compatibility', 'once');
    assert.strictEqual(r2.ok, false, 'live 态 NO_TOKEN 必须 fail-closed（商业铁律不动）');
    assert.strictEqual(r2.reason, 'NO_TOKEN', 'live 态旧 reason 语义必须保持');
    // 失效 token ⇒ INVALID_TOKEN（陈旧凭证绝不放行，两态同律）
    for (const mode of ['sandbox', 'live']) {
      process.env.PAYMENT_MODE = mode;
      const r3 = await fn({ headers: { authorization: 'Bearer stale' } }, 'compatibility', 'once');
      assert.strictEqual(r3.ok, false, mode + ' 态失效 token 必须 fail-closed');
      assert.strictEqual(r3.reason, 'INVALID_TOKEN', mode + ' 态失效 token 原因必须是 INVALID_TOKEN');
    }
  } finally {
    process.env.SUPABASE_URL = savedSbUrl;
    process.env.SUPABASE_SERVICE_KEY = savedSbKey;
    if (savedMode === undefined) delete process.env.PAYMENT_MODE; else process.env.PAYMENT_MODE = savedMode;
  }
});

/* ═══════════════ ② sandbox/complete：匿名本地签发退役 ═══════════════ */

test('E99-②-1（E163.7 后继化）/api/sandbox/complete 匿名 granted 旁路已整体退役', () => {
  for (const dead of [
    "const _e99Hdr = String(req.headers.authorization",
    'sandbox anonymous complete (no user)',
    'sandbox: true, anonymous: true, plan: planAnon',
    'const planAnon = normalizePlanId(rawPlanAnon);',
  ]) assert.ok(!SERVER.includes(dead), 'E99 匿名旁路残留：' + dead);
  const ci = SERVER.indexOf("app.post('/api/sandbox/complete'");
  const whoI = SERVER.indexOf('const who = await _sandboxResolveUser(req);', ci);
  const planI = SERVER.indexOf('const plan = normalizePlanId(rawPlan);', ci);
  assert.ok(ci > 0 && whoI > ci && planI > whoI, '用户解析必须先于档位解析（匿名无从越过登录态）');
  const head = SERVER.slice(ci, planI);
  assert.ok(head.includes("code: 'AUTH_REQUIRED'"), '无登录态须回 401 AUTH_REQUIRED');
});

/* ═══════════ ③ 前端 handlePurchase：沙盒匿名直通退役 ⇒ 强制登录门 ═══════════ */

const HP = (() => {
  const i = APP.indexOf('const handlePurchase = (plan: string) => {');
  assert.ok(i > 0, 'handlePurchase 定位失败');
  return APP.slice(i, APP.indexOf('const triggerInsight = async (token?: string) => {', i));
})();

test('E99-③-1（E163.7 后继化）handlePurchase 未登录 ⇒ 强制登录门（严禁沙盒直通收银台）', () => {
  for (const dead of [
    "fetch('/api/sandbox/status', { method: 'POST' })",
    'if (st && st.sandbox === true) {',
    'E99 sandbox zero-friction — cashier opened anonymously',
  ]) assert.ok(!APP.includes(dead), 'E99 沙盒直通残留：' + dead);
  assert.ok(!/openSandboxCashier\(/.test(HP), 'handlePurchase 内严禁就地唤起沙盒收银台（收银台只许登录态 handlePurchaseWithToken 唤起）');
  assert.ok(HP.includes("openLoginGate({"), '未登录分支须唤起登录门');
  assert.ok(HP.includes("kind: 'purchase', plan, source: 'result',"), '登录门须携带被点击档位（意图续接）');
  assert.ok(HP.includes("try { localStorage.setItem(PENDING_CHECKOUT_KEY, plan); } catch"), '档位须落 E72 既有意图键（Google 回跳冷启动续单）');
  assert.ok(HP.includes('resume: (tok, p) => { hasTriggeredCheckout.current = true; handlePurchaseWithToken(tok, p); },'), '页内验证通过须续接下单');
  assert.ok(HP.includes('onClose: () => e1615ResetPurchaseLock(),'), '门关闭须复位支付锁（E161.5 锁态语义不变）');
  assert.ok(!/isSandboxPaymentMode|sandbox === true|PAYMENT_MODE/.test(HP), '登录门不得按沙盒/正式分叉（同轨）');
});

test('E99-③-2（E163.7 后继化）旧登录墙收敛函数退役；邮箱验证码入口显性化（同一道门）', () => {
  assert.ok(!APP.includes('const _e99LegacyWall = () => {'), 'E99 旧登录墙收敛函数须退役');
  assert.ok(!APP.includes('<AuthWallCard lang={lang} />'), '旧 AuthWallCard（邮箱入口折叠二级）不再挂载');
  assert.ok(APP.includes('<E1637LoginPill lang={lang} variant="inline" />'), '旧登录墙承接位改挂登录胶囊（同一道门）');
  assert.ok(APP.includes("import { openLoginGate, PENDING_CHECKOUT_KEY } from './lib/loginGate.mjs';"), '登录门纯核接线缺失');
});

test('E99-③-3（E163.7 后继化）匿名链 onGranted 临时权益签发整体退役（登录态续单链逐字保留）', () => {
  // 🔴 后继化（E163.7）：口径收窄到 handlePurchase 段——未登录分支内禁一切临时权益签发/直开收银台
  //    （handlePurchaseWithToken 的登录态链——含 already_paid 分支按 plan 落报告路由标记——系合法保留，不在射程）
  const hp = APP.slice(APP.indexOf('const handlePurchase = (plan: string) => {'), APP.indexOf('const triggerInsight = async (token?: string) => {'));
  assert.ok(hp.length > 200 && hp.length < 4000, 'handlePurchase 段提取失准：' + hp.length);
  for (const dead of ['openSandboxCashier(', "sessionStorage.setItem('ks_compat_session_unlocked'", "sessionStorage.setItem('ks_paid_report_type'", '_e99LegacyWall']) assert.ok(!hp.includes(dead), '匿名链残留：' + dead);
  // 登录态续单链（handlePurchaseWithToken）付讫仍按「购买场景」落会话解锁＋三场景包原子解锁
  const i = APP.indexOf('const handlePurchaseWithToken = async');
  const seg = APP.slice(i, i + 3300);
  assert.ok(seg.includes("try { if (_gPlan === 'compatibility_once' || E162_SESSION_SKUS.includes(_gPlan)) markSessionSceneUnlocked("), '登录态续单链须按购买场景解锁');
  assert.ok(seg.includes("if (_gPlan === 'resonance_bundle_3') markSessionBundleUnlocked(sessionStorage);"), '登录态续单链须支持三场景包原子解锁');
});

test('E99-③-4 付讫回场收墙（匿名链无 checkPaidStatus ⇒ 必须在承接位收墙）', () => {
  // once 链：pendingInsightTrigger 承接位收墙
  assert.ok(APP.includes('setSessionUnlocked(true);\n      // 🔴 E99-① 补刀（主公军令 2026-10-28）：付讫回场收墙'), 'once 链收墙补刀缺失');
  // 月/年链：pendingReportTrigger 承接位收墙
  assert.ok(APP.includes('setSessionUnlocked(true);\n      // 🔴 E99-① 补刀（主公军令 2026-10-28）：同 once 链'), '月/年链收墙补刀缺失');
  // 两处补刀均紧跟 setShowPaywall(false)
  const seg1 = APP.slice(APP.indexOf('E99-① 补刀（主公军令 2026-10-28）：付讫回场收墙'), APP.indexOf('E99-① 补刀（主公军令 2026-10-28）：付讫回场收墙') + 400);
  assert.ok(seg1.includes('setShowPaywall(false);'), 'once 链收墙执行体缺失');
  const seg2 = APP.slice(APP.indexOf('E99-① 补刀（主公军令 2026-10-28）：同 once 链'), APP.indexOf('E99-① 补刀（主公军令 2026-10-28）：同 once 链') + 400);
  assert.ok(seg2.includes('setShowPaywall(false);'), '月/年链收墙执行体缺失');
});

test('E99-③-5 INITIAL_SESSION 墙复活守卫（已解锁会话回场不被异步事件拉墙）', () => {
  // 补刀2：INITIAL_SESSION 未登录分支尊重 per-session 解锁态（paidStatus=true 免 797 复拉＋免骨架卡）
  assert.ok(APP.includes('E99 anon session-unlocked on INITIAL_SESSION — paywall bypass'), 'INITIAL_SESSION 墙复活守卫缺失');
  const seg = APP.slice(APP.indexOf('E99-① 补刀2（主公军令 2026-10-28）'), APP.indexOf('E99-① 补刀2（主公军令 2026-10-28）') + 900);
  assert.ok(seg.includes("_e99AnonUnlocked = sessionSceneUnlocked(sessionStorage, e156SceneOfSavedResult());"), '守卫须直读 sessionStorage（闭包 state 时序不可靠）');   // 🔴 后继化（E159-刀一）：直读改经纯核按「已落盘场景」判定（仍直读 storage，不经闭包 state）
  assert.ok(seg.includes('setPaidStatus(true);'), '解锁态须设 paidStatus=true（免骨架卡/797 复拉）');
  // live 明牌流语义保全：未解锁仍走旧双置位
  assert.ok(seg.includes('setPaidStatus(false);') && seg.includes('setShowPaywall(true);'), 'live 明牌流旧语义须逐字保留');
});

/* ═══════════════ ④ generateReport：匿名直发退役 ═══════════════ */

test('E99-④-1（E163.7 后继化）generateReport 无 token ⇒ 恢复旧语义 throw（服务端匿名豁免同轮封死）', () => {
  for (const dead of [
    'let _e99Sandbox = false;',
    "if (!_e99Sandbox) throw new Error('No session');",
    "const _e99St = await fetch('/api/sandbox/status', { method: 'POST' }).then((r) => r.json());",
    'E99 sandbox anonymous generation:',
  ]) assert.ok(!APP.includes(dead), 'E99 匿名直发残留：' + dead);
  assert.ok(APP.includes("if (!token) throw new Error('No session');"), '无登录态必须 throw No session');
  assert.ok(APP.includes("E163.7 刀一（主公军令 2026-12-06）：E99-④「沙盒态匿名直发」退役"), '退役注释缺失（防被判死代码误删）');
});

/* ═══════════════ ⑤ 军规链位 ═══════════════ */

test('E99-⑤-1 test:astro 链位：本闸门入编＋链计数下界', () => {
  const astro = PKG.scripts['test:astro'] || '';
  assert.ok(astro.includes('audit-e99-sandbox-zero-friction'), '本闸门测试段未入编');
  const parts = astro.split('&&').map((s) => s.trim()).filter(Boolean);
  assert.ok(parts.length >= 75, `链长度下界 75（实际 ${parts.length}）`);
});

/* ═══════════════════════ E163.7 刀二：服务端强鉴权（行为级 VM）═══════════════════════ */

/** 抽取 `app.post('<path>', async (req, res) => {…});` 的箭头函数源码（花括号配平） */
const handlerSrc = (route) => {
  const i = SERVER.indexOf("app.post('" + route + "', async (req, res) => {");
  assert.ok(i > 0, '路由缺失：' + route);
  const open = SERVER.indexOf('{', i + "app.post('".length + route.length + "', async (req, res) => ".length);
  let depth = 0, end = -1;
  for (let j = open; j < SERVER.length; j++) {
    if (SERVER[j] === '{') depth++;
    else if (SERVER[j] === '}') { depth--; if (depth === 0) { end = j; break; } }
  }
  assert.ok(end > open, 'handler body unbalanced：' + route);
  return SERVER.slice(SERVER.indexOf('async (req, res) =>', i), end + 1);
};

const mkRes = () => { const r = { statusCode: 0, body: null }; return { r, res: { status(c) { r.statusCode = c; return this; }, json(b) { r.body = b; return this; } } }; };

test('E163.7-20 刀二 · /api/sandbox/complete 匿名 ⇒ 401 AUTH_REQUIRED，且登录态校验先于一切档位处理（VM 实跑）', async () => {
  const src = handlerSrc('/api/sandbox/complete');
  const calls = [];
  const isSandboxPaymentMode = () => true;
  const SANDBOX_DISABLED_STATUS = 404;
  const _sandboxResolveUser = async (req) => { calls.push('resolveUser'); return req.headers.authorization === 'Bearer fresh' ? { userId: 'u1', email: 'a@b.c' } : { error: 401, message: 'Not authenticated' }; };
  const normalizePlanId = (p) => { calls.push('normalizePlan'); return p; };
  const STRIPE_PRICE_MAP = { single_report: 'price_x' };
  const e162IsRetiredPlan = () => false;
  const _sandboxDispatch = async () => { calls.push('dispatch'); return { error: 500, message: 'stop-here' }; };
  const fn = eval('(' + src + ')');
  const saved = { SUPABASE_URL: process.env.SUPABASE_URL, SUPABASE_SERVICE_KEY: process.env.SUPABASE_SERVICE_KEY, STRIPE_WEBHOOK_SECRET: process.env.STRIPE_WEBHOOK_SECRET };
  try {
    for (const plan of ['single_report', 'resonance_bundle_3', 'kindred_pass_monthly', 'kindred_vip_annual']) {
      calls.length = 0;
      const { r, res } = mkRes();
      await fn({ headers: {}, body: { plan } }, res);
      assert.strictEqual(r.statusCode, 401, plan + '：匿名必须 401');
      assert.strictEqual(r.body.code, 'AUTH_REQUIRED', plan + '：错误码须为 AUTH_REQUIRED');
      assert.strictEqual(r.body.granted, undefined, plan + '：匿名回执绝不可带 granted');
      assert.deepStrictEqual(calls, ['resolveUser'], plan + '：匿名请求必须在校验登录态后立即止步');
    }
    // 带失效 token ⇒ 同样 401 AUTH_REQUIRED（陈旧凭证绝不放行）
    calls.length = 0;
    const { r, res } = mkRes();
    await fn({ headers: { authorization: 'Bearer stale' }, body: { plan: 'single_report' } }, res);
    assert.strictEqual(r.statusCode, 401, '失效 token 必须 401');
    assert.strictEqual(r.body.code, 'AUTH_REQUIRED', '失效 token 错误码须为 AUTH_REQUIRED');
    assert.deepStrictEqual(calls, ['resolveUser'], '失效 token 不得触达档位处理');
  } finally {
    process.env.SUPABASE_URL = saved.SUPABASE_URL; process.env.SUPABASE_SERVICE_KEY = saved.SUPABASE_SERVICE_KEY; process.env.STRIPE_WEBHOOK_SECRET = saved.STRIPE_WEBHOOK_SECRET;
  }
});

test('E163.7-21 刀二 · /api/sandbox/redeem 与 /api/create-checkout 匿名 ⇒ 401 AUTH_REQUIRED（VM 实跑）', async () => {
  const saved = { SUPABASE_URL: process.env.SUPABASE_URL, SUPABASE_SERVICE_KEY: process.env.SUPABASE_SERVICE_KEY };
  try {
    process.env.SUPABASE_URL = 'x'; process.env.SUPABASE_SERVICE_KEY = 'y';
    {
      const isSandboxPaymentMode = () => true;
      const SANDBOX_DISABLED_STATUS = 404;
      const _sandboxResolveUser = async () => ({ error: 401, message: 'Not authenticated' });
      const resolveVoucherTable = () => ({});
      const fn = eval('(' + handlerSrc('/api/sandbox/redeem') + ')');
      const { r, res } = mkRes();
      await fn({ headers: {}, body: { code: 'VIP-GOLD-1' } }, res);
      assert.strictEqual(r.statusCode, 401, '匿名兑券必须 401');
      assert.strictEqual(r.body.code, 'AUTH_REQUIRED', '匿名兑券错误码须为 AUTH_REQUIRED');
    }
    {
      const normalizePlanId = (p) => p;
      const STRIPE_PRICE_MAP = { single_report: 'price_x', resonance_bundle_3: 'p2', kindred_pass_monthly: 'p3', kindred_vip_annual: 'p4' };
      const e162IsRetiredPlan = () => false;
      const compatSceneOf = () => 'romance';
      const normalizeWealthChartSig = () => '';
      const normalizeCompatComboSig = () => '';
      const safeFetch = async () => ({ ok: false });
      const fn = eval('(' + handlerSrc('/api/create-checkout') + ')');
      for (const plan of ['single_report', 'resonance_bundle_3', 'kindred_pass_monthly', 'kindred_vip_annual']) {
        const { r, res } = mkRes();
        await fn({ headers: {}, body: { plan } }, res);
        assert.strictEqual(r.statusCode, 401, 'create-checkout 匿名必须 401：' + plan);
        assert.strictEqual(r.body.code, 'AUTH_REQUIRED', 'create-checkout 匿名错误码须为 AUTH_REQUIRED：' + plan);
        const r2 = mkRes();
        await fn({ headers: { authorization: 'Bearer stale' }, body: { plan } }, r2.res);
        assert.strictEqual(r2.r.statusCode, 401, 'create-checkout 失效 token 必须 401：' + plan);
        assert.strictEqual(r2.r.body.code, 'AUTH_REQUIRED', 'create-checkout 失效 token 错误码须为 AUTH_REQUIRED：' + plan);
      }
    }
    // 静态口径：三端点 AUTH_REQUIRED 标注恰 5 处（complete 1 / redeem 1 / create-checkout 3）——防回归漂移
    // 🔴 后继化（E170.8 入编 2026-12-15）：新增 POST /api/billing/portal（订阅管理门户）匿名 ⇒ 401 AUTH_REQUIRED ⇒ 5 → 6
    assert.strictEqual(count(SERVER, "code: 'AUTH_REQUIRED'"), 6, 'AUTH_REQUIRED 错误码须恰 6 处（含 E170.8 订阅门户）');
  } finally {
    process.env.SUPABASE_URL = saved.SUPABASE_URL; process.env.SUPABASE_SERVICE_KEY = saved.SUPABASE_SERVICE_KEY;
  }
});

/* ═══════════════════════ E163.7 刀一：登录门纯逻辑核 ══════════════════════ */

test('E163.7-22 刀一 · loginGate.mjs 纯核：开合总线 / 非法入参拒开 / 意图键收口 / 六语字典 / 邮箱脱敏', async () => {
  const G = await import(pathToFileURL(path.join(ROOT, 'web/src/lib/loginGate.mjs')).href);
  assert.deepStrictEqual([...G.LOGIN_GATE_KINDS], ['purchase', 'login']);
  assert.deepStrictEqual([...G.LOGIN_GATE_LANGS], ['zh', 'en', 'fr', 'es', 'th', 'vi']);
  assert.strictEqual(G.PENDING_CHECKOUT_KEY, 'ks_pending_checkout_plan', '须复用 E72 既有购买意图键（Google 回跳冷启动链消费）');
  // 非法入参拒开（不弹空壳）
  assert.strictEqual(G.openLoginGate(null), null);
  assert.strictEqual(G.openLoginGate({}), null, 'purchase 缺 plan ⇒ 拒开');
  assert.strictEqual(G.openLoginGate({ kind: 'purchase', plan: '' }), null);
  // 总线：唤起 ⇒ 订阅者收到；关闭 ⇒ 收 null 且返回被关 payload
  const seen = [];
  const unsub = G.subscribeLoginGate((v) => seen.push(v));
  assert.strictEqual(typeof unsub, 'function');
  const resume = () => {}, onClose = () => {};
  const cur = G.openLoginGate({ kind: 'purchase', plan: 'resonance_bundle_3', source: 'result', resume, onClose });
  assert.strictEqual(cur.kind, 'purchase');
  assert.strictEqual(cur.plan, 'resonance_bundle_3');
  assert.strictEqual(cur.resume, resume, '页内验证通过的续接回调须原样保存');
  assert.strictEqual(cur.onClose, onClose, '门关闭回调须原样保存（复位支付锁）');
  assert.strictEqual(G.getLoginGate(), cur);
  const prev = G.closeLoginGate();
  assert.strictEqual(prev, cur);
  assert.strictEqual(G.getLoginGate(), null);
  const cur2 = G.openLoginGate({ kind: 'login', source: 'header' });
  assert.strictEqual(cur2.kind, 'login', '纯登录门');
  assert.strictEqual(cur2.plan, null);
  G.closeLoginGate();
  assert.deepStrictEqual(seen.map((v) => (v ? v.kind : v)), ['purchase', null, 'login', null]);
  unsub();
  // 意图键收口：注入 store ⇒ 只清意图键，其余键零触碰
  const store = (() => { const m = new Map([['ks_pending_checkout_plan', 'x'], ['other', 'y']]); return { removeItem: (k) => m.delete(k), get: (k) => m.get(k) }; })();
  G.clearPendingCheckout(store);
  assert.strictEqual(store.get('ks_pending_checkout_plan'), undefined);
  assert.strictEqual(store.get('other'), 'y');
  G.clearPendingCheckout(null); G.clearPendingCheckout(undefined); // 无 store ⇒ 不抛
  // 六语字典：四键六语齐备且互异（零空串、零串台）
  for (const k of ['loginTitle', 'loginSub', 'signIn', 'signedIn']) {
    const vals = G.LOGIN_GATE_LANGS.map((L) => G.loginGateText(k, L));
    assert.ok(vals.every((v) => typeof v === 'string' && v.length > 0), '字典缺键或空值：' + k);
    assert.strictEqual(new Set(vals).size, 6, '六语词条须互异：' + k);
  }
  assert.strictEqual(G.loginGateText('loginTitle', 'zh'), '登录账号');
  assert.strictEqual(G.loginGateText('signIn', 'en'), 'Sign In');
  assert.strictEqual(G.loginGateText('signIn', 'pt'), 'Sign In', '非法语种回落 en');
  assert.strictEqual(G.loginGateText('nope', 'zh'), '', '缺键 ⇒ 空串（绝不臆造）');
  // 邮箱脱敏：Gmail + 别名原样保留域名
  assert.strictEqual(G.e1637MaskEmail('shanzi1800+free@gmail.com'), 'sh•••@gmail.com');
  assert.strictEqual(G.e1637MaskEmail('northgu916@gmail.com'), 'no•••@gmail.com');
  assert.strictEqual(G.e1637MaskEmail('a@b.c'), 'a•••@b.c');
  assert.strictEqual(G.e1637MaskEmail('bad-email'), '');
  assert.strictEqual(G.e1637MaskEmail(null), '');
});

/* ═══════════════════════ E163.7 刀一/刀三：前端接线 ══════════════════════ */

test('E163.7-23 刀一 · App.tsx：全局登录门宿主挂载＋下单单飞锁＋全档位入口收口', () => {
  assert.ok(APP.includes("import LoginGateHost from './components/LoginGateHost';"), '登录门宿主接线缺失');
  assert.ok(APP.includes('<LoginGateHost lang={currentLang} />'), '登录门宿主须在 App 根挂载（全局模态）');
  // 下单单飞锁：模块级标志＋支付 helper 头尾成对
  assert.ok(APP.includes('let _e1637CheckoutInflight = false;'), '单飞锁标志缺失');
  const i = APP.indexOf('const handlePurchaseWithToken = async');
  const seg = APP.slice(i, i + 7000); // 🔴 后继化（E163.7）：释放点在 try 末尾＋catch，距函数首 >4000 ⇒ 锚窗 4000→7000
  assert.ok(seg.includes('if (_e1637CheckoutInflight) return;'), '单飞锁入口判定缺失');
  assert.strictEqual(count(seg, '_e1637CheckoutInflight = false;'), 2, '单飞锁须在正常路径与异常路径各释放一次');
  // 全档位付费入口皆经 handlePurchase（单一收口）：付费卡 / 今日塔罗 / 月报 / 年报
  assert.strictEqual(count(APP, 'onPurchase={handlePurchase}'), 2, '付费卡与今日塔罗须共用 handlePurchase');
  assert.ok(count(APP, 'handlePurchase(') >= 3, '月报/年报/今日塔罗入口须经 handlePurchase'); // 🔴 后继化（E163.7）：实调点＝月卡 / 年卡 / 塔罗 3 处（付费卡 2 处走 onPurchase 传引）
  assert.ok(APP.includes("handlePurchase('kindred_pass_monthly')") && APP.includes("handlePurchase('kindred_vip_annual')"), '月卡/年卡入口须显式走 handlePurchase');
  assert.ok(!/onClick=\{[^}]*openSandboxCashier/.test(APP), '严禁任何按钮绕过 handlePurchase 直开收银台');
});

test('E163.7-24 刀三 · LoginGateHost：Google 整页重定向（禁 window.open）＋12s 超时兜底＋收口清意图键', () => {
  const HOST = read('web/src/components/LoginGateHost.tsx');
  assert.ok(!HOST.includes('window.open'), '登录通道严禁 window.open（E72 铁律）');
  assert.ok(HOST.includes("supabase.auth.signInWithOAuth({"), '缺 Google OAuth');
  assert.ok(HOST.includes("redirectTo: redirectUrl,"), 'OAuth 须走整页重定向 redirectTo');
  assert.ok(HOST.includes("window.location.origin + '/result?intent=checkout'"), '购买门 Google 回跳须落 /result?intent=checkout（冷启动链消费意图键续单）');
  assert.ok(HOST.includes('window.location.origin + window.location.pathname + window.location.search;'), '纯登录门 Google 须回跳当前页原址（不丢 scene/生辰参数）');
  assert.ok(HOST.includes("localStorage.setItem('ks_redirect_after_login', redirectUrl);") && HOST.includes("localStorage.setItem('ks_return_to_result', 'true');"), 'E72 回跳标记缺失');
  assert.ok(HOST.includes('const GOOGLE_TIMEOUT_MS = 12000;') && HOST.includes('_timeout(oauth, GOOGLE_TIMEOUT_MS)'), 'Google 通道须带 12s 超时兜底（绝不静默失败）');
  assert.ok(HOST.includes("if (err === 'timeout') setGoogleErr('timeout');"), '超时须回门内提示改用邮箱验证码');
  assert.ok(HOST.includes("if (prev && prev.kind === 'purchase') clearPendingCheckout(localStorage);"), '购买门关闭须清意图键（防陈年意图劫持下一次登录）');
  assert.ok(HOST.includes('if (prev && prev.onClose) { try { prev.onClose(); } catch (_) { /* noop */ } }'), '门关闭须回调 onClose（复位支付锁）');
  assert.ok(HOST.includes('clearPendingCheckout(localStorage);\n    if (cur.kind === \'purchase\' && cur.resume && cur.plan) {\n      cur.resume(token, cur.plan);'), '页内验证通过：先清意图键再续接下单（杜绝监听链二次续单）');
  assert.ok(HOST.includes('window.location.reload();'), '纯登录验证通过须整页刷新回填账号态');
  assert.ok(HOST.includes("if (e.key === 'Escape' && !googleBusy) doClose();"), 'Esc 关门须走统一收口');
  assert.ok(HOST.includes('mode={gate.kind === \'login\' ? \'login\' : \'purchase\'}'), '门形态须随 kind 切换');
  assert.ok(HOST.includes("import { subscribeLoginGate, getLoginGate, closeLoginGate, clearPendingCheckout, PENDING_CHECKOUT_KEY } from '../lib/loginGate.mjs';"), '宿主须订阅纯核总线');
});

test('E163.7-25 刀三 · WealthLoginGate：Google 一键登录与「邮箱输入框＋发送验证码」同屏直出（六语）', () => {
  const GATE = read('web/src/components/WealthLoginGate.tsx');
  const choose = GATE.slice(GATE.indexOf("{step === 'choose' && ("), GATE.indexOf("{step === 'code' && ("));
  assert.ok(choose.length > 0, 'choose 步定位失败');
  assert.ok(choose.includes('data-testid="gate-google"'), 'choose 步须直出 Google 一键登录');
  assert.ok(choose.includes('data-testid="gate-email"'), 'choose 步须直出邮箱输入框（禁折叠进二级入口）');
  assert.ok(choose.includes('data-testid="gate-send-code"'), 'choose 步须直出发送验证码按钮');
  assert.ok(!GATE.includes('setShowEmailInput'), '邮箱入口不得藏于「使用邮箱登录」二级开关之后');
  assert.ok(GATE.includes("signInWithOtp({"), '邮箱验证码：须调 signInWithOtp 发码');
  assert.ok(GATE.includes("verifyOtp({ email: email.trim(), token: code.trim(), type: 'email' })"), '邮箱验证码：须 verifyOtp 换 session');
  assert.ok(GATE.includes('shouldCreateUser: true'), 'OTP 须允许新用户注册（Gmail + 别名可登录）');
  assert.ok(GATE.includes("mode = 'purchase',"), '门形态 prop 缺省 purchase（财富页既有语义逐字不变）');
  assert.ok(GATE.includes("const title = mode === 'login' ? loginGateText('loginTitle', lang) : t.title;"), '纯登录门标题须取 loginGate.mjs 真源');
  assert.ok(GATE.includes("data-testid={mode === 'login' ? LOGIN_GATE_TESTID : 'wealth-login-gate'}"), '纯登录门须带统一探针锚点');
  assert.ok(GATE.includes("import { loginGateText, LOGIN_GATE_TESTID } from '../lib/loginGate.mjs';"), '须从纯核取词（单一真源）');
  // E73 六语键计数口径不受影响（title/google/email/send/codePh/verify/timeout 各恰 6）
  for (const k of ['title', 'google', 'email', 'send', 'codePh', 'verify', 'timeout']) {
    assert.strictEqual((GATE.match(new RegExp(`^ {4}${k}:`, 'gm')) || []).length, 6, `E73 i18n 键 ${k} 须六语齐备`);
  }
  // 页面接线：财富页既有登录门（未登录购买 ⇒ 弹门）仍在位
  const page = read('web/src/pages/WealthReportPage.tsx');
  assert.ok(page.includes('setLoginGatePlan(plan)') && page.includes('<WealthLoginGate'), '财富页登录门接线缺失');
  assert.ok(page.includes('onEmailVerified={(tok) => { const p = loginGatePlan; setLoginGatePlan(null); setGoogleErr(null); handlePurchase(p as any, tok); }}'), '财富页邮箱验证通过须续接原档位收银台');
});

test('E163.7-26 刀三 · 内页顶栏登录胶囊：仅 /result 与 /wealth/report（首页不挂）＋六语对齐＋账号态', () => {
  const PILL = read('web/src/components/E1637LoginPill.tsx');
  assert.ok(APP.includes("{((!wealthPath && _page === 'result' && !!result) || String(wealthPath || '').startsWith('/wealth/report')) && <E1637LoginPill lang={currentLang} />}"), '登录胶囊挂载位须恰为 /result 与 /wealth/report');
  assert.strictEqual(count(APP, '<E1637LoginPill lang={currentLang} />'), 1, 'fixed 登录胶囊须恰挂载一处（App 根）');
  // 首页（landing）段内零登录胶囊
  const landing = APP.slice(APP.indexOf("if (mode === 'landing') {"), APP.indexOf('// ── Mode selection modal ──'));
  assert.ok(!landing.includes('E1637LoginPill'), '首页沉浸开屏页保持极简：不得挂登录胶囊');
  assert.ok(!read('web/src/components/FamiliarHomeCard.tsx').includes('E1637LoginPill'), '首页灵宠卡不得夹带登录胶囊');
  assert.ok(PILL.includes("openLoginGate({ kind: 'login', source: 'header' })"), '胶囊点击须唤起纯登录门');
  assert.ok(PILL.includes('data-testid={LOGIN_PILL_TESTID}') && PILL.includes('data-state="in"') && PILL.includes('data-state="out"'), '胶囊须带未登录/已登录探针锚点');
  assert.ok(PILL.includes('e1637MaskEmail(email)'), '已登录须展示脱敏邮箱（账号态）');
  assert.ok(PILL.includes('title={email}'), '账号态 title 须给完整邮箱供本人核对');
  assert.ok(PILL.includes("import { openLoginGate, loginGateText, e1637MaskEmail, LOGIN_PILL_TESTID } from '../lib/loginGate.mjs';"), '胶囊文案须经纯核字典（零硬编码机翻）');
  assert.ok(!/[\u4e00-\u9fff]/.test(PILL.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '')), '胶囊代码区零硬编码中文（文案只许来自六语字典）');
  assert.ok(PILL.includes('supabase.auth.getSession()') && PILL.includes('supabase.auth.onAuthStateChange('), '登录态须首帧＋事件订阅双通道');
});

test('E163.7-27 刀一 · /sandbox-pay 直达路由同受强制登录门约束（未登录不唤起收银台）', () => {
  const PAY = read('web/src/pages/SandboxPayPage.tsx');
  assert.ok(PAY.includes("if (!session?.access_token) { setNeedLogin(true); return; }"), '未登录须止步：不唤起收银台');
  assert.ok(PAY.indexOf('supabase.auth.getSession()') < PAY.indexOf('openSandboxCashier({'), '登录态判定必须先于收银台唤起');
  assert.ok(PAY.includes('data-testid="sandbox-pay-page"'), '直达页 testid 须保留（Gate 45-B）');
  assert.ok(PAY.includes('import { supabase }'), '直达页须引 supabase 判登录态');
});

test('E163.7-28 真页验收脚本在位：scripts/e1637-verify.mjs（匿名四档必弹登录门×双视口×六语 ＋ 匿名接口 401 ＋ 邮箱验证码登录续接）', () => {
  const V = read('scripts/e1637-verify.mjs');
  for (const needle of [
    "'zh,en,fr,es,th,vi'", "'romance,business,friendship'", '1440, 900', '390, 844',
    'data-ks-login-gate', 'gate-email', 'gate-send-code', 'sandbox-cashier', 'e1637-login-pill',
    '/api/sandbox/complete', '/api/sandbox/redeem', '/api/create-checkout', 'AUTH_REQUIRED',
    'A1 ', 'A2 ', 'A3 ', 'B1 ', 'B2 ', 'B3 ', 'B4 ', 'C1 ', 'D1 ', 'D2 ',
    "process.env.KS_E1637_SEG", 'getBoundingClientRect()', 'process.exit(fail ? 1 : 0)',
  ]) assert.ok(V.includes(needle), '真页脚本缺 ' + needle);
  assert.ok(V.includes('/api/sandbox/reset-purchase'), 'E 段收口须复位测试号（只动 +free；禁碰常驻账号）');
  assert.ok(!V.includes('shanzi1800@gmail.com\'') , '严禁对主号 shanzi1800@gmail.com 下单/复位');
  assert.ok(V.includes("const FREE_EMAIL = process.env.KS_FREE_EMAIL"), '测试号须走环境变量（缺省 +free）');
});
