/**
 * ╔════════════════════════════════════════════════════════════════════════════════════╗
 * ║  audit-e1708-commercial-closure —— 商业终极收口军令（主公 2026-12-15）                            ║
 * ║  ① 一次性账本按域拆键 × 复购 e162_ledger_reset × 财富 $4.99 预检（F1/B5）                          ║
 * ║  ② VIP 财富年报 1 份/年（B1）× ③ 上下文窗口 16/8/6（A1）× ④ 退役档对话封口（B4）                      ║
 * ║  ⑤ /api/billing/portal（A2）× ⑥ 灵宠答疑财富口径（C1/C2）× ⑦ 一次性触顶话术（E1）                    ║
 * ║  入链：test:fast 同步入编。全 Mock：零真模型、零外网、零 Stripe 请求、零 DDL。                        ║
 * ╚════════════════════════════════════════════════════════════════════════════════════╝
 *  纪律：测试输出不含任何 Key / Token / 连接串；Supabase 配置一律哨兵值（产线禁写）。
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

import {
  E162_QUOTA_MATRIX, E162_BUCKETS, e162QuotaCheck, e162QuotaGate, e162CycleKeys, e162OnceKey, e162OnceChatKey, e162OnceResetKeys, e162IsOnceSku,
  e162ResetOnceLedger, createMemoryLedgerStore, createSupabaseLedgerStore, e162ChatWindow,
} from '../lib/commercial/e162Quota.mjs';
import { e162TierOf } from '../lib/commercial/e162Kernel.mjs';
import { E162_I18N_KEYS, E162_I18N_LOCALES, e162T } from '../lib/i18n/e162I18n.mjs';
import { createEntitlements } from '../billing/entitlements.mjs';
import { createCheckout } from '../billing/checkout.mjs';
import { createChatContext } from '../companion/chatContext.mjs';
import { e169BuildEntitlementBlock, E169_WEALTH_LINES, E169_COLLOQUIAL } from '../web/src/lib/e169CompanionAnswer.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');
const SERVER = read('server.js');
const ROUTES = read('companion/routes.mjs');
const WEBHOOK = read('billing/webhook.mjs');
const PAYWALL = read('web/src/components/PaywallCard.tsx');
const WEALTHPW = read('web/src/components/WealthPaywall.tsx');
const MANAGE = read('web/src/components/ManageSubscriptionButton.tsx');

const NOW = new Date('2026-12-15T10:00:00Z');
const PRICE_RE = /\$\s?\d|\d+[.,]\d{2}\b|\b\d+%/;
const REFRESH_RE = /下周期自动刷新|refreshes next cycle|Renouvellement au cycle suivant|Se renueva el próximo ciclo|รีเซ็ตในรอบถัดไป|làm mới kỳ sau/i;

/** Mock PostgREST：内存账本（read / consume / rollback / ledger_reset 按键清零） */
function mockSbFetch(state) {
  return async (url, opts = {}) => {
    const u = String(url);
    if (u.includes('/rest/v1/user_quota_ledger?')) {
      const m = u.match(/user_id=eq\.([^&]+)&cycle_key=eq\.([^&]+)/);
      const key = m ? decodeURIComponent(m[1]) + '|' + decodeURIComponent(m[2]) : '';
      const row = state.rows.get(key) || null;
      return { ok: true, status: 200, json: async () => (row ? [row] : []) };
    }
    if (u.includes('/rest/v1/rpc/e162_quota_consume')) {
      const b = JSON.parse(opts.body || '{}');
      state.calls.push({ fn: 'consume', key: b.p_cycle_key, bucket: b.p_bucket });
      const k = b.p_user_id + '|' + b.p_cycle_key;
      const row = state.rows.get(k) || { user_id: b.p_user_id, cycle_key: b.p_cycle_key };
      const used = Number(row[b.p_bucket + '_used']) || 0;
      if (used >= Number(b.p_limit)) return { ok: true, status: 200, json: async () => ({ ok: false, reason: 'MONTH_CAP' }) }; // 与生产 RPC 同形：200 + {ok:false}
      row[b.p_bucket + '_used'] = used + 1;
      state.rows.set(k, row);
      return { ok: true, status: 200, json: async () => ({ ok: true, row }) };
    }
    if (u.includes('/rest/v1/rpc/e162_quota_rollback')) {
      const b = JSON.parse(opts.body || '{}');
      const k = b.p_user_id + '|' + b.p_cycle_key;
      const row = state.rows.get(k);
      if (row) row[b.p_bucket + '_used'] = Math.max(0, (Number(row[b.p_bucket + '_used']) || 0) - 1);
      return { ok: true, status: 200, json: async () => ({ ok: true }) };
    }
    if (u.includes('/rest/v1/rpc/e162_ledger_reset')) {
      const b = JSON.parse(opts.body || '{}');
      state.calls.push({ fn: 'reset', key: b.p_cycle_key || null });
      for (const k of Array.from(state.rows.keys())) {
        if (!k.startsWith(b.p_user_id + '|')) continue;
        if (b.p_cycle_key == null || k === b.p_user_id + '|' + b.p_cycle_key) state.rows.delete(k);
      }
      return { ok: true, status: 200, json: async () => ({ ok: true }) };
    }
    return { ok: false, status: 404, text: async () => 'NOT_FOUND', json: async () => ({}) };
  };
}

/* ═════════════════ 一 · 一次性账本按域拆键 × 复购自动解锁 × 财富预检（F1/B5） ═════════════════ */

test('E1708-① 姻缘 once:compat 与财富 once:wealth 独立不互抢；付讫 e162_ledger_reset 后可复购再生成', async () => {
  const state = { rows: new Map(), calls: [] };
  const store = createSupabaseLedgerStore(mockSbFetch(state), 'https://sb.invalid', 'sentinel-key');
  assert.equal(e162CycleKeys('single_report', NOW, null, 'compat').monthKey, 'once:compat');
  assert.equal(e162CycleKeys('single_report', NOW, null, 'wealth').monthKey, 'once:wealth');
  assert.equal(e162CycleKeys('resonance_bundle_3', NOW, null).monthKey, 'once:bundle3');
  assert.equal(e162OnceKey('single_report'), 'once:compat', '缺省域＝姻缘');
  assert.deepEqual(e162OnceResetKeys('single_report', 'wealth'), ['once:wealth', 'once:single']);
  assert.deepEqual(e162OnceResetKeys('resonance_bundle_3', 'compat'), ['once:bundle3', 'once:compat']); // ✦ E181 后继化：复购清历史错位残留
  assert.equal(e162IsOnceSku('kindred_pass_monthly'), false);

  // 姻缘 $4.99 深报：第 1 份 ok，第 2 份 MONTH_CAP
  const c1 = await e162QuotaGate(store, { userId: 'u1', sku: 'single_report', bucket: 'deep', now: NOW, hitCache: false, domain: 'compat' });
  assert.equal(c1.ok, true); assert.equal(c1.deducted, 1);
  const c2 = await e162QuotaGate(store, { userId: 'u1', sku: 'single_report', bucket: 'deep', now: NOW, hitCache: false, domain: 'compat' });
  assert.equal(c2.ok, false, '姻缘终身键已用尽 ⇒ 第 2 份拦下'); assert.equal(c2.reason, 'MONTH_CAP');
  // 财富 $4.99：独立终身键，不受姻缘封顶影响
  const w1 = await e162QuotaGate(store, { userId: 'u1', sku: 'single_report', bucket: 'deep', now: NOW, hitCache: false, domain: 'wealth' });
  assert.equal(w1.ok, true); assert.equal(w1.deducted, 1, '财富 $4.99 与姻缘 $4.99 各自独立计数');
  assert.ok(state.calls.some((c) => c.fn === 'consume' && c.key === 'once:wealth' && c.bucket === 'deep'));
  assert.ok(!state.calls.some((c) => c.fn === 'consume' && c.key && c.key.startsWith('2026-')), '一次性档严禁落自然月键');

  // 新单付讫 ⇒ e162_ledger_reset 按键清零（兼容容核内调用 RPC 形参 p_cycle_key）⇒ 同一账号复购后可再次生成
  const r = await e162ResetOnceLedger(store, { userId: 'u1', sku: 'single_report', domain: 'compat' });
  assert.equal(r.ok, true);
  assert.ok(state.calls.some((c) => c.fn === 'reset' && c.key === 'once:compat'), '须调用既有 RPC e162_ledger_reset 并按键清零');
  assert.ok(state.calls.some((c) => c.fn === 'reset' && c.key === 'once:single'), '单场景对话键同步清零');
  const c3 = await e162QuotaGate(store, { userId: 'u1', sku: 'single_report', bucket: 'deep', now: NOW, hitCache: false, domain: 'compat' });
  assert.equal(c3.ok, true, '复购后获得完整全新额度'); assert.equal(c3.deducted, 1);
  // 财富键未被姻缘复购误清
  const w2 = await e162QuotaGate(store, { userId: 'u1', sku: 'single_report', bucket: 'deep', now: NOW, hitCache: false, domain: 'wealth' });
  assert.equal(w2.ok, false, '姻缘复购只清姻缘键，财富键仍封顶');
  // 非一次性档 ⇒ 跳过清零
  const r2 = await e162ResetOnceLedger(store, { userId: 'u1', sku: 'kindred_pass_monthly', domain: 'compat' });
  assert.equal(r2.skipped, true);
  // Webhook 入账路径接入（沙盒付讫同走 webhookHandler）
  assert.match(WEBHOOK, /e162ResetOnceOnGrant\(userId, _e1708Once, _e1708Domain\)/);
  assert.match(WEBHOOK, /plan === 'wealth_once' \|\| \(plan === 'single_report' && _e131ChartSig && !_e148ComboSig\)/);
});

test('E1708-② 财富 $4.99 生成前预检精确读 once:wealth；用尽即 403 E162_QUOTA_SOFT_CAP', async () => {
  const mem = createMemoryLedgerStore();
  mem._rows.set('uw|once:wealth', { user_id: 'uw', cycle_key: 'once:wealth', deep_reports_used: 1 });
  // 预检走 e162QuotaCheck 真核（内存账本注入；无 Supabase 环境变量 ⇒ e162LedgerStore() 取内存实现）
  const ent2 = createEntitlements({
    isSandboxPaymentMode: () => true, e162TierOf, e162ReportAccess: () => ({ ok: true, method: 'single_report' }),
    E162_QUOTA_MATRIX, E162_BUCKETS, e162MonthKey: () => '2026-12', e162YearKey: () => 'Y2026', e162CycleKeys, e162ResetOnceLedger, e162QuotaCheck,
    createSupabaseLedgerStore: () => { throw new Error('must not construct supabase'); }, createMemoryLedgerStore: () => mem,
    e162QuotaGate: () => ({ ok: true }), safeFetch: async () => ({ ok: false }),
  });
  delete process.env.SUPABASE_URL; delete process.env.SUPABASE_SERVICE_KEY;
  const used = await ent2.e162Precheck('uw', 'single_report', 'deep', NOW, 'wealth');
  assert.equal(used.ok, false, 'once:wealth 已用 1 份 ⇒ 预检拦截（生成前，零大模型调用）');
  assert.equal(used.reason, 'MONTH_CAP');
  const fresh = await ent2.e162Precheck('uw', 'single_report', 'deep', NOW, 'compat');
  assert.equal(fresh.ok, true, '姻缘键独立 ⇒ 不受财富键影响');
  // 服务端调用点全部携带财富域
  assert.match(SERVER, /e162Precheck\(_entRes\.userId, _entRes\.method, _e162QB, new Date\(\), 'wealth'\)/);
  assert.match(SERVER, /e162Precheck\(_streamEnt\.userId, _streamEnt\.method, _e162QBS, new Date\(\), 'wealth'\)/);
  assert.match(SERVER, /e162Commit\(_streamGuardUserId, _streamGuardMethod, reportType === 'yearly' \? 'annual' : 'deep', new Date\(\), 'wealth'\)/);
  assert.match(SERVER, /e162Precheck\(_entRes\.userId, _entRes\.method, _e162QB, new Date\(\), 'wealth'\)[\s\S]{0,400}message: e162CapMsg\(_entRes\.method, lang\)/, '财富触顶走一次性专属话术分流');
});

/* ═════════════════ 二 · VIP 财富年报 1 份/年（B1） ═════════════════ */

test('E1708-③ VIP 财富年报：第 1 份扣减成功，第 2 份 403；归档复读（hitCache）零扣减', async () => {
  const V = E162_QUOTA_MATRIX.kindred_vip_annual;
  assert.equal(V.annual_reports, 1); assert.equal(V.annual_reports_yearly, 1, 'annual_reports 桶年度上限收紧为 1');
  assert.equal(V.compat_annual_yearly, 5, '缘分年报仍 5 份/年');
  const store = createMemoryLedgerStore();
  const now = new Date('2026-12-15T10:00:00Z');
  const a1 = await e162QuotaGate(store, { userId: 'v1', sku: 'kindred_vip_annual', bucket: 'annual', now, hitCache: false });
  assert.equal(a1.ok, true); assert.equal(a1.deducted, 1);
  const a2 = await e162QuotaGate(store, { userId: 'v1', sku: 'kindred_vip_annual', bucket: 'annual', now, hitCache: false });
  assert.equal(a2.ok, false); assert.equal(a2.reason, 'MONTH_CAP'); assert.equal(a2.softCapKey, 'quota_report_soft_cap');
  const arc = await e162QuotaGate(store, { userId: 'v1', sku: 'kindred_vip_annual', bucket: 'annual', now, hitCache: true });
  assert.equal(arc.ok, true); assert.equal(arc.deducted, 0, '归档复读走缓存免费放行，不扣额度');
});

/* ═════════════════ 三 · 上下文窗口 16/8/6（A1） ═════════════════ */

test('E1708-④ 实时对话上下文窗口：VIP 16 轮 / 月卡 8 轮 / 一次性 6 轮', () => {
  const msgs = Array.from({ length: 40 }, (_, i) => ({ role: i % 2 ? 'assistant' : 'user', content: 'm' + i }));
  msgs.push({ role: 'user', content: 'last' });
  assert.equal(e162ChatWindow(msgs, { tier: 'vip_annual' }).length, 16, 'VIP 灵宠长记忆 16 轮');
  assert.equal(e162ChatWindow(msgs, { tier: 'pass_monthly' }).length, 8, '月卡维持 8 轮');
  assert.equal(e162ChatWindow(msgs, { tier: 'free', singleSku: 'single_report' }).length, 6, '一次性档维持 6 轮');
});

/* ═════════════════ 四 · 退役档位对话封口（B4） ═════════════════ */

test('E1708-⑤ 退役档位对话：过期即 403 E1635_PAID_REQUIRED；过渡期锁死快通道', async () => {
  const profiles = {
    legacy: { paid_plans: { all_pass_monthly: true, all_pass_monthly_expires_at: '2099-01-01T00:00:00Z' } },
    expired: { paid_plans: { all_pass_monthly: true, all_pass_monthly_expires_at: '2020-01-01T00:00:00Z' } },
    report: { paid_plans: { wealth_monthly_report: true } },
    paid: { paid_plans: { kindred_pass_monthly: true, kindred_pass_monthly_expires_at: '2099-01-01T00:00:00Z' } },
  };
  const safeFetch = async (url, o = {}) => {
    const auth = String((o.headers || {}).Authorization || '');
    if (url.includes('/auth/v1/user')) {
      if (!auth.startsWith('Bearer ')) return { ok: false, status: 401 };
      return { ok: true, json: async () => ({ id: auth.slice(7) }) };
    }
    if (url.includes('/rest/v1/user_profiles')) {
      const id = decodeURIComponent((url.match(/user_id=eq\.([^&]+)/) || [])[1] || '');
      return { ok: true, json: async () => [{ paid_plans: (profiles[id] || {}).paid_plans || {}, birth_date: null }] };
    }
    return { ok: false };
  };
  process.env.SUPABASE_URL = 'https://sb.invalid'; process.env.SUPABASE_SERVICE_KEY = 'sentinel-key';
  const ctx = createChatContext({ safeFetch, e162TierOf, Buffer, createHash: () => ({ update: () => ({ digest: () => 'x' }) }) });
  const expired = await ctx.resolveFamiliarChatAuth({ headers: {} }, {});
  assert.equal(expired.ok, false, '无登录态 ⇒ 403'); assert.equal(expired.httpStatus, 403);
  const legacy = await ctx.resolveFamiliarChatAuth({ headers: { authorization: 'Bearer legacy' } }, {});
  assert.equal(legacy.ok, true, '过渡期内历史订阅仍可对话'); assert.equal(legacy.legacyOnly, true, '标记退役档 ⇒ 路由层锁快通道');
  const report = await ctx.resolveFamiliarChatAuth({ headers: { authorization: 'Bearer report' } }, {});
  assert.equal(report.legacyOnly, true, '旧 $2.99 月报（永久位）同样锁快通道');
  const paid = await ctx.resolveFamiliarChatAuth({ headers: { authorization: 'Bearer paid' } }, {});
  assert.equal(paid.legacyOnly, false, '在售月卡不受影响');
  // 已过期退役订阅 ⇒ 拒绝新生成对话（403 E1635_PAID_REQUIRED）
  const dead = await ctx.resolveFamiliarChatAuth({ headers: { authorization: 'Bearer expired' } }, {});
  assert.equal(dead.ok, false); assert.equal(dead.httpStatus, 403, '过期退役档 403'); assert.equal(dead.reason, 'NO_ENTITLEMENT');
  // 路由层：legacyOnly ⇒ 强制 lite ⇒ e1701PickLane forceFastLane ⇒ 快通道，严禁 gemini-4-hydrogen
  assert.match(ROUTES, /const _e162Legacy = auth\.legacyOnly === true && !!auth\.userId;/);
  assert.match(ROUTES, /if \(_e162Legacy\) \{\s*_e162Route = \{ tier: 'lite', model: 'lite', reason: 'LEGACY_FAST_LANE' \};/);
  assert.match(ROUTES, /forceFastLane: _e162Route\.model === 'lite'/);
  assert.match(ROUTES, /'legacy-chat:' \+ _e162Now\.toISOString\(\)\.slice\(0, 10\)/);
  delete process.env.SUPABASE_URL; delete process.env.SUPABASE_SERVICE_KEY;
});

/* ═════════════════ 五 · /api/billing/portal（A2） ═════════════════ */

test('E1708-⑥ /api/billing/portal：有效订阅返回门户 URL；沙盒 / 无 Customer ID 优雅返回非 500', async () => {
  // 纯决策核（经 createCheckout api 暴露；零网络）
  const e1708PortalDecision = createCheckout({}).e1708PortalDecision;
  assert.equal(e1708PortalDecision({ sandbox: false, tier: 'pass_monthly', customerId: 'cus_test', hasSecret: true }).action, 'portal');
  assert.equal(e1708PortalDecision({ sandbox: false, tier: 'vip_annual', customerId: 'cus_test', hasSecret: true }).action, 'portal');
  const sb = e1708PortalDecision({ sandbox: true, tier: 'pass_monthly', customerId: 'cus_test', hasSecret: true });
  assert.equal(sb.action, 'sandbox'); assert.equal(sb.status, 200); assert.equal(sb.body.sandbox, true);
  const nocust = e1708PortalDecision({ sandbox: false, tier: 'pass_monthly', customerId: '', hasSecret: true });
  assert.equal(nocust.action, 'sandbox'); assert.equal(nocust.body.code, 'NO_CUSTOMER_ID'); assert.equal(nocust.status, 200);
  assert.equal(e1708PortalDecision({ sandbox: false, tier: 'free', customerId: 'cus_test', hasSecret: true }).status, 409);
  assert.equal(e1708PortalDecision({ sandbox: false, tier: 'pass_monthly', customerId: 'cus_test', hasSecret: false }).body.code, 'STRIPE_NOT_CONFIGURED');

  // 处理器全 Mock：有效订阅＋Customer ID ⇒ 返回门户 URL（Stripe 客户端工厂注入，零外网）
  process.env.SUPABASE_URL = 'https://sb.invalid'; process.env.SUPABASE_SERVICE_KEY = 'sentinel-key';
  process.env.STRIPE_SECRET_KEY = 'sk_test_sentinel_placeholder'; // 哨兵值（绝不打印；工厂注入 ⇒ 零外网）
  const mk = (sandbox, who, factory) => createCheckout({
    SANDBOX_DISABLED_STATUS: 404, PAYMENT_MODE_SANDBOX: 'sandbox',
    isSandboxPaymentMode: () => sandbox, e162TierOf, e1708PortalSessionFactory: factory,
    _sandboxResolveUser: async () => who, safeFetch: async () => ({ ok: true, json: async () => [{ paid_plans: { kindred_pass_monthly: true, kindred_pass_monthly_expires_at: '2099-01-01T00:00:00Z' }, stripe_customer_id: 'cus_test' }] }),
  });
  const res = () => { const r = { code: 0, body: null, statusCode: 0 }; r.status = (c) => { r.statusCode = c; return r; }; r.json = (b) => { r.body = b; if (!r.statusCode) r.statusCode = 200; return r; }; return r; };
  const seen = [];
  const factory = async () => ({ billingPortal: { sessions: { create: async (p) => { seen.push(p); return { url: 'https://billing.stripe.com/p/session_mock' }; } } } });
  const okR = res();
  await mk(false, { userId: 'u1', email: 'a@b.c' }, factory).billingPortalHandler({ headers: { origin: 'https://kindredsouls.online' } }, okR);
  assert.equal(okR.statusCode, 200); assert.equal(okR.body.url, 'https://billing.stripe.com/p/session_mock');
  assert.equal(seen[0].customer, 'cus_test'); assert.match(seen[0].return_url, /^https:\/\/kindredsouls\.online\/\?billing=portal-return$/);
  // 沙盒：优雅 200，不触碰 Stripe
  const sbR = res(); const before = seen.length;
  await mk(true, { userId: 'u1' }, factory).billingPortalHandler({ headers: {} }, sbR);
  assert.equal(sbR.statusCode, 200); assert.equal(sbR.body.sandbox, true); assert.equal(seen.length, before, '沙盒态零 Stripe 调用');
  // 无 Customer ID：优雅 200
  const ncR = res();
  const noCust = createCheckout({
    SANDBOX_DISABLED_STATUS: 404, PAYMENT_MODE_SANDBOX: 'sandbox', isSandboxPaymentMode: () => false, e162TierOf, e1708PortalSessionFactory: factory,
    _sandboxResolveUser: async () => ({ userId: 'u1' }), safeFetch: async () => ({ ok: true, json: async () => [{ paid_plans: { kindred_vip_annual: true, kindred_vip_annual_expires_at: '2099-01-01T00:00:00Z' } }] }),
  });
  await noCust.billingPortalHandler({ headers: {} }, ncR);
  assert.equal(ncR.statusCode, 200); assert.equal(ncR.body.code, 'NO_CUSTOMER_ID');
  // 未登录 401
  const anonR = res();
  const anon = createCheckout({
    SANDBOX_DISABLED_STATUS: 404, PAYMENT_MODE_SANDBOX: 'sandbox', isSandboxPaymentMode: () => false, e162TierOf,
    _sandboxResolveUser: async () => ({ error: 401, message: 'Login required' }), safeFetch: async () => ({ ok: false }),
  });
  await anon.billingPortalHandler({ headers: {} }, anonR);
  assert.equal(anonR.statusCode, 401); assert.equal(anonR.body.code, 'AUTH_REQUIRED');
  // 路由挂载与前端入口（整页跳转，严禁 window.open）
  assert.match(SERVER, /app\.post\('\/api\/billing\/portal', billing\.billingPortalHandler\)/);
  assert.match(MANAGE, /window\.location\.href = j\.url/);
  assert.doesNotMatch(MANAGE, /window\.open\(/);
  // 🔴 后继化 E171.3（2026-12-19）：两调用点显隐收紧为 e1713ShowManage（已登录 ∧ 有效周期性订阅 ∧ 非付费墙态）＋ 透传 plans；
  //    显隐矩阵与接线断言移交 audit-e1713-manage-subscription-visibility。
  assert.match(read('web/src/App.tsx'), /\{e1713ShowManage && <ManageSubscriptionButton lang=\{lang\} plans=\{paidPlansLocal\} \/>\}/);
  assert.match(read('web/src/pages/WealthReportPage.tsx'), /\{e1713ShowManage && <ManageSubscriptionButton lang=\{currentLang\} plans=\{paidPlans\} \/>\}/);
  delete process.env.SUPABASE_URL; delete process.env.SUPABASE_SERVICE_KEY; delete process.env.STRIPE_SECRET_KEY;
});

/* ═════════════════ 六 · 灵宠答疑财富口径（C1/C2）× 一次性触顶话术（E1） ═════════════════ */

test('E1708-⑦ 灵宠答疑覆盖财富 $4.99 单人盘口径且零价格数字；一次性触顶话术不含「下周期自动刷新」', () => {
  for (const l of E162_I18N_LOCALES) {
    const block = e169BuildEntitlementBlock(l);
    assert.ok(block.length > 200, l);
    assert.doesNotMatch(block, PRICE_RE, `${l} 答疑块零价格数字`);
    const rules = (E169_COLLOQUIAL[l] || []);
    const colloquial = (str) => rules.reduce((acc, [re, to]) => acc.replace(re, to), str);
    for (const sku of ['single_report', 'kindred_pass_monthly', 'kindred_vip_annual']) assert.ok(block.includes(colloquial(E169_WEALTH_LINES[sku][l])), `${l} ${sku} 财富侧口径（口语化重述后）`);
    assert.ok(E169_WEALTH_LINES.single_report[l].length > 20);
    const cap = e162T('quota_once_exhausted', l);
    assert.ok(cap && !REFRESH_RE.test(cap), `${l} 一次性触顶话术严禁「下周期自动刷新」`);
    assert.doesNotMatch(cap, PRICE_RE, `${l} 触顶话术零价格数字`);
  }
  assert.match(e169BuildEntitlementBlock('zh'), /财富侧只覆盖购买时的本人先天财富盘/);
  assert.match(e169BuildEntitlementBlock('en'), /your own innate wealth chart purchased/);
  assert.ok(E162_I18N_KEYS.includes('quota_once_exhausted'));
});

test('E1708-⑧ 付费墙信任标识六语统一 + $4.99 主卡读真值表 + 一次性档触顶走专属话术', () => {
  const TRUST = {
    zh: '订阅随时可取消 · 未成稿全额保障', en: 'Cancel anytime · Delivery guaranteed', fr: 'Annulable à tout moment · Livraison garantie',
    es: 'Cancela cuando quieras · Entrega garantizada', th: 'ยกเลิกได้ทุกเมื่อ · รับประกันการส่งมอบรายงาน', vi: 'Hủy bất cứ lúc nào · Đảm bảo hoàn thành bản luận',
  };
  for (const [l, s] of Object.entries(TRUST)) {
    assert.ok(PAYWALL.includes(`'${s}'`) || PAYWALL.includes(`"${s}"`), `PaywallCard ${l} 信任标识`);
    assert.ok(WEALTHPW.includes(`'${s}'`) || WEALTHPW.includes(`"${s}"`), `WealthPaywall ${l} 信任标识`);
  }
  assert.doesNotMatch(PAYWALL, /额外解锁【实时塔罗牌阵】|Unlock Real-Time Tarot Reading/, '姻缘主卡误导性「实时塔罗牌阵」已修正');
  assert.match(PAYWALL, /e162Perks\('single_report', lang\)\.slice\(2\)/, '姻缘 $4.99 主卡读取真值表（灵宠 10 轮 / 永久重温）');
  assert.match(WEALTHPW, /e162Perks\('single_report', lang\)\.slice\(1\)/, '财富 $4.99 主卡读取真值表（首日塔罗 / 灵宠 10 轮 / 永久重温）');
  assert.match(PAYWALL, /包含首日塔罗 1 次/, '姻缘主卡「实时塔罗牌阵」修正为「包含首日塔罗 1 次」');
  assert.doesNotMatch(WEALTHPW, /支持退款|Refundable/);
  assert.doesNotMatch(PAYWALL, /支持退款|Refundable/);
  // 一次性档触顶走专属话术
  assert.match(SERVER, /function e162CapMsg\(sku, lang\) \{\s*return e162T\(e162IsOnceSku\(sku\) \? 'quota_once_exhausted' : 'quota_report_soft_cap', lang\);/);
  assert.equal((SERVER.match(/e162CapMsg\(/g) || []).length >= 6, true, '塔罗 / 财富 / 姻缘六处触顶点统一走 e162CapMsg');
});

