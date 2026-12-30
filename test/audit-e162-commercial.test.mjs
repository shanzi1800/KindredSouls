// 🛍️ E162（主公军令 2026-12-03）【E162 商业化终局架构与全站体验收口军令】闸门 ——
//   刀一：四档 SKU × 权限零串台（旧会员位不再放行；单次只解锁「那一对 × 那一场景」；月卡严禁年报）
//   刀二：已付费报告默认折叠（/result e158Active 'none'＋财富页三档折叠条；仅付讫回跳/生成中展开）
//   刀三：配额账本原子扣减 × 零误扣（缓存命中 0 扣；失败回滚）× 硬限额矩阵
//   刀四：灵宠双层路由（pro/lite/cap）× 滑动窗口 8/6 × 600 截断 × 设备 2 台 × 在途并发 1
//   刀五：缘分年报 12 个月封卷拨表（2026-12-05 ⇒ 2027-01-01~2027-12-31；2027-01-20/06-15 命中原卷；2027-12-10 续卷）× 年鉴卡 ✦ 零 🎂
//   刀六：财富年报澳洲财年锁（2027-03-15 ⇒ FY2026_2027；2027-05-20 新 VIP ⇒ 滚入 FY2027_2028）× 合规清扫
//   刀七：塔罗 6 语正逆位物理拆分纯度零 💀 × 情爱深报两约束
//   刀八：Stripe Live 预埋（验签/幂等/四事件闭环）× 6 语 12 键字典逐字 × 泰语 overflow
//   零网络 / 零 LLM / 零子进程；真页验收见 scripts/e162-verify.mjs。

import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync, writeFileSync, mkdtempSync } from 'node:fs';
import { dirname, resolve, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { tmpdir } from 'node:os';
import { createHmac } from 'node:crypto';
import { readServerWithCompanion } from './tools/companion_src.mjs'; // 🧠 E166.2 后继化：灵宠段已纯搬家至 companion/（源码文本断言改读拼合视图，断言未动）

const REPO = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => readFileSync(resolve(REPO, p), 'utf8');
const mod = (p) => import(pathToFileURL(resolve(REPO, p)).href);
const count = (s, a) => s.split(a).length - 1;

const SERVER = readServerWithCompanion();
const APP = read('web/src/App.tsx');
const PAYWALL = read('web/src/components/PaywallCard.tsx');
const TAROT_CARD = read('web/src/components/TarotDailyCard.tsx');
const WEALTH_PAGE = read('web/src/pages/WealthReportPage.tsx');
const WEALTH_PAYWALL = read('web/src/components/WealthPaywall.tsx');
const CASHIER = read('web/src/components/SandboxCashier.tsx');
const TAROT_TS = read('web/src/lib/tarot.ts');
const CSS = read('web/src/App.css');
const SQL = read('db/e162_pricing_quota_and_annual_locks.sql');
const PKG = JSON.parse(read('package.json'));
const LANGS = ['zh', 'en', 'fr', 'es', 'th', 'vi'];

const K = await mod('lib/commercial/e162Kernel.mjs');
const Q = await mod('lib/commercial/e162Quota.mjs');
const A = await mod('lib/commercial/e162AnnualLock.mjs');
const S = await mod('lib/commercial/e162Stripe.mjs');
const I = await mod('lib/i18n/e162I18n.mjs');
const FE = await mod('web/src/lib/e162Sku.mjs');
const CE = await mod('web/src/lib/compatSceneEntitlement.mjs');
const TO = await mod('web/src/lib/tarotOrient.mjs');
const ROM = await mod('lib/resonance/romanceOnceI18n.mjs');

/* ═══════ 一 · 刀一：四档 SKU × 权限零串台 ═══════ */
test('E162-1 刀一 · 四档 SKU 精准判权：旧会员位不再放行 / 单次只解锁本对本场景 / 月卡严禁年报 / 旧零售只读', () => {
  // 四档核心 SKU 与价格（前后端统一枚举）
  assert.deepEqual([...K.E162_SKU_IDS], ['single_report', 'resonance_bundle_3', 'kindred_pass_monthly', 'kindred_vip_annual']);
  assert.equal(K.E162_SKUS.single_report.price, 4.99);
  assert.equal(K.E162_SKUS.resonance_bundle_3.price, 9.99);
  assert.equal(K.E162_SKUS.kindred_pass_monthly.price, 19.99);
  assert.equal(K.E162_SKUS.kindred_vip_annual.price, 119.99);
  assert.equal(K.E162_SKUS.kindred_pass_monthly.mode, 'subscription');
  assert.equal(K.E162_SKUS.single_report.mode, 'payment');
  // 退役档闭集（$1.99 / $2.99 / $29.99 零售与旧会员键）
  for (const p of ['tarot_daily_once', 'compatibility_monthly_report', 'compatibility_yearly_report', 'wealth_monthly_report', 'wealth_yearly_report', 'all_pass_yearly', 'all_pass_monthly', 'star_monthly_vip']) {
    assert.ok(K.E162_RETIRED_PLANS.includes(p), `退役档缺 ${p}`);
    assert.equal(K.e162ResolveSku(p).retired, true, `${p} 须判退役`);
  }
  // 别名归一
  assert.equal(K.e162ResolveSku('compatibility_once').sku, 'single_report');
  assert.equal(K.e162ResolveSku('wealth_once').sku, 'single_report');
  assert.equal(K.e162ResolveSku('nope'), null);
  // 🔴 串台根因：旧 all_pass_* 位不再视为会员
  assert.equal(K.e162TierOf({ all_pass_yearly: true }), 'free');
  assert.equal(K.e162TierOf({ all_pass_monthly: true, star_monthly_vip: true }), 'free');
  assert.equal(K.e162TierOf({ kindred_pass_monthly: true }), 'pass_monthly');
  assert.equal(K.e162TierOf({ kindred_vip_annual: true }), 'vip_annual');
  assert.equal(K.e162TierOf({ kindred_vip_annual: true, kindred_vip_annual_expires_at: '2020-01-01T00:00:00Z' }, new Date('2026-12-03T00:00:00Z')), 'free', '过期 VIP ⇒ free');
  // 单次：只认「双盘签名＋场景」精确键
  const single = { compatibility_once: true, compatibility_once_charts: ['SIG', 'SIG#business'] };
  assert.equal(K.e162ReportAccess({ module: 'compat', kind: 'once', plans: single, comboSig: 'SIG', scene: 'romance' }).ok, true);
  assert.equal(K.e162ReportAccess({ module: 'compat', kind: 'once', plans: single, comboSig: 'SIG', scene: 'business' }).ok, true);
  assert.equal(K.e162ReportAccess({ module: 'compat', kind: 'once', plans: single, comboSig: 'SIG', scene: 'friendship' }).ok, false, '挚友未购 ⇒ 拒');
  assert.equal(K.e162ReportAccess({ module: 'compat', kind: 'once', plans: single, comboSig: 'OTHER', scene: 'romance' }).ok, false, '换对象 ⇒ 拒');
  assert.equal(K.e162ReportAccess({ module: 'compat', kind: 'monthly', plans: single, comboSig: 'SIG', scene: 'romance' }).code, 'ENTITLEMENT_REQUIRED', '单次不含月报');
  // 三场景包：同 pairFingerprint 三场景单次全通；不含月/年报
  const bundle = { resonance_bundle_pairs: ['SIG'] };
  for (const sc of ['romance', 'business', 'friendship']) assert.equal(K.e162ReportAccess({ module: 'compat', kind: 'once', plans: bundle, comboSig: 'SIG', scene: sc }).method, 'resonance_bundle_3');
  assert.equal(K.e162ReportAccess({ module: 'compat', kind: 'monthly', plans: bundle, comboSig: 'SIG', scene: 'romance' }).ok, false);
  assert.equal(K.e162ReportAccess({ module: 'compat', kind: 'yearly', plans: bundle, comboSig: 'SIG', scene: 'romance' }).ok, false);
  // 月卡：任意双人 × 三场景单次＋月报；年报 ⇒ VIP_ONLY
  const pass = { kindred_pass_monthly: true };
  assert.equal(K.e162ReportAccess({ module: 'compat', kind: 'once', plans: pass, comboSig: 'ANY', scene: 'business' }).ok, true);
  assert.equal(K.e162ReportAccess({ module: 'compat', kind: 'monthly', plans: pass, scene: 'friendship' }).ok, true);
  assert.equal(K.e162ReportAccess({ module: 'wealth', kind: 'monthly', plans: pass }).ok, true);
  const yr = K.e162ReportAccess({ module: 'compat', kind: 'yearly', plans: pass, scene: 'romance' });
  assert.equal(yr.ok, false); assert.equal(yr.code, 'VIP_ONLY'); assert.equal(yr.upsell, 'annual_vip_only_hint');
  // VIP：全通
  const vip = { kindred_vip_annual: true };
  for (const m of ['compat', 'wealth']) for (const k of ['once', 'monthly', 'yearly']) assert.equal(K.e162ReportAccess({ module: m, kind: k, plans: vip }).ok, true, `vip ${m}/${k}`);
  // 旧零售档：replayOnly（只读回看，绝不放行新生成）
  const legacy = { compatibility_monthly_report: true, compatibility_monthly_scenes: ['business'], compatibility_yearly_report: true, compatibility_yearly_scenes: ['business'], wealth_yearly_report: true };
  const lm = K.e162ReportAccess({ module: 'compat', kind: 'monthly', plans: legacy, scene: 'business' });
  assert.equal(lm.replayOnly, true); assert.equal(lm.method, 'legacy_readonly');
  assert.equal(K.e162ReportAccess({ module: 'compat', kind: 'monthly', plans: legacy, scene: 'romance' }).ok, false, '旧月报场景名单外 ⇒ 拒');
  assert.equal(K.e162ReportAccess({ module: 'wealth', kind: 'yearly', plans: legacy }).replayOnly, true);
  // 今日塔罗：非会员 ⇒ TAROT_MEMBER_UPSELL
  assert.equal(K.e162ReportAccess({ target: 'tarot_daily', plans: {} }).code, 'TAROT_MEMBER_UPSELL');
  assert.equal(K.e162ReportAccess({ target: 'tarot_daily', plans: vip }).ok, true);
  // 付费墙顺位与 402 推荐
  assert.deepEqual(K.e162PaywallOrder('compat'), ['single_report', 'resonance_bundle_3', 'kindred_pass_monthly', 'kindred_vip_annual']);
  assert.equal(K.e162RequiredSku('compat', 'yearly'), 'kindred_vip_annual');
  // 落库片段：名单封顶去重；月卡/VIP 会员位＋到期
  const g1 = K.e162MergeGrant({ compatibility_once_charts: ['X'] }, 'single_report', { comboSig: 'SIG', scene: 'business', now: '2026-12-03T00:00:00Z' });
  assert.deepEqual(g1.plans.compatibility_once_charts, ['X', 'SIG#business']);
  const g2 = K.e162MergeGrant({}, 'kindred_pass_monthly', { now: '2026-12-03T05:00:00Z' });
  assert.equal(g2.plans.kindred_pass_monthly, true); assert.equal(g2.plans.kindred_pass_monthly_expires_at, '2027-01-03T00:00:00.000Z'); assert.equal(g2.tier, 'monthly');
  const g3 = K.e162MergeGrant({}, 'resonance_bundle_3', { comboSig: 'SIG' });
  assert.deepEqual(g3.plans.resonance_bundle_pairs, ['SIG']);
  // 前端权益核同口径（E159 accountSceneEntitled 接管）
  assert.equal(CE.accountSceneEntitled({ all_pass_yearly: true }, 'monthly', 'business'), false, '旧年卡不再放行月报（串台根除）');
  assert.equal(CE.accountSceneEntitled({ kindred_vip_annual: true }, 'yearly', 'business'), true);
  assert.equal(CE.accountSceneEntitled({ kindred_pass_monthly: true }, 'yearly', 'romance'), false);
  assert.equal(CE.accountSceneEntitled({ kindred_pass_monthly: true }, 'monthly', 'romance'), true);
  assert.equal(CE.accountSceneEntitled({ resonance_bundle_pairs: ['K'] }, 'once', 'friendship', { comboSig: 'K' }), true);
  assert.equal(CE.accountSceneEntitled({ resonance_bundle_pairs: ['K'] }, 'once', 'friendship', { comboSig: 'K2' }), false);
  // 服务端接线：退役闸 / 今日塔罗会员闸 / 旧档只读 402
  assert.ok(SERVER.includes("code: 'PLAN_RETIRED'"), 'create-checkout 退役闸');
  assert.ok(SERVER.includes('const _e162TTier = e162TierOf(plans, now);') && SERVER.includes("code: 'TAROT_MEMBER_UPSELL'"), '今日塔罗 E162 会员闸');
  assert.ok(SERVER.includes("upsell: 'tarot_member_upsell'") && SERVER.includes("code: 'E162_QUOTA_SOFT_CAP'"), '塔罗 upsell / 软顶');
  assert.ok(SERVER.includes("resonance_bundle_pairs = []") && SERVER.includes("delta.kindred_vip_annual = false"), '沙盒重置清四档新 SKU');
});

test('E162-1b 刀一 · 前端四档付费墙：旧零售键下线 / 并行 $9.99 包 / 月卡 / VIP / 塔罗会员锁 / 收银台四档切换', () => {
  assert.ok(PAYWALL.includes("onPurchase('compatibility_once')"), '$4.99 第一顺位保留（内部落库别名）');
  for (const p of ['resonance_bundle_3', 'kindred_pass_monthly', 'kindred_vip_annual']) assert.ok(PAYWALL.includes(`onPurchase(${p})`) || PAYWALL.includes('onPurchase(tier.plan)'), `付费墙缺 ${p}`);
  assert.ok(!PAYWALL.includes("onPurchase('compatibility_monthly_report')") && !PAYWALL.includes("onPurchase('compatibility_yearly_report')"), '旧 $2.99/$29.99 月年报按钮退役');
  assert.ok(PAYWALL.includes('data-testid={`e162-tier-${tier.sku}`}') && PAYWALL.includes('e162Perks(tier.sku, lang)'), '四档权益行');
  // 年鉴卡：月报归月卡 / 年报归 VIP；✦ 暗金星标 DOM 零 🎂；标题走字典
  assert.ok(APP.includes("handlePurchase('kindred_pass_monthly')") && APP.includes("handlePurchase('kindred_vip_annual')"), '年鉴卡按钮换四档');
  assert.ok(!APP.includes("handlePurchase('compatibility_monthly_report')") && !APP.includes("handlePurchase('compatibility_yearly_report')"), 'App 旧月年报购买键下线');
  assert.ok(APP.includes("e162T('almanac_card_title', lang)") && APP.includes("e162T('almanac_card_subtitle', lang)"), '年鉴卡标题六语字典');
  assert.equal(count(APP, '🎂'), 0, 'App.tsx DOM 零 🎂');
  assert.ok(!APP.includes('基于您的太阳返照盘生成') && !APP.includes('Based on your Solar Return'), '年鉴副标题去太阳返照');
  assert.ok(APP.includes("e162T('annual_vip_only_hint', lang)"), '月卡点年报 ⇒ VIP 引导');
  // 塔罗卡：$1.99 退役 ⇒ 会员锁
  assert.ok(!TAROT_CARD.includes("onPurchase('tarot_daily_once')"), '$1.99 塔罗单卖退役');
  assert.ok(TAROT_CARD.includes("onPurchase('kindred_pass_monthly')") && TAROT_CARD.includes("e162T('tarot_member_upsell', lang)"), '塔罗会员锁');
  // 财富付费墙：月卡 / VIP
  assert.ok(WEALTH_PAYWALL.includes("onPurchase('kindred_pass_monthly')") && WEALTH_PAYWALL.includes("onPurchase('kindred_vip_annual')"), '财富付费墙四档');
  assert.ok(WEALTH_PAGE.includes("handlePurchase('kindred_pass_monthly')") && WEALTH_PAGE.includes("handlePurchase('kindred_vip_annual')"), '财富年鉴按钮四档');
  // 收银台四档一键模拟
  assert.ok(CASHIER.includes('data-testid="e162-sandbox-tiers"') && CASHIER.includes('E162_PAYWALL_ORDER.map'), '沙盒四档切换');
  // 脏键清单真源 ＋ 重置清理
  assert.equal(K.E162_DIRTY_STORAGE_KEYS.length, 12);
  assert.ok(APP.includes('e162ClearDirtyKeys(sessionStorage); e162ClearDirtyKeys(localStorage);'), '重置沙盒清脏键');
  // 前端 SKU 展示层
  assert.equal(FE.e162SkuOf('compatibility_once'), 'single_report');
  assert.equal(FE.e162SkuOf('tarot_daily_once'), null);
  assert.equal(FE.e162PriceLabel('kindred_pass_monthly', 'fr'), '$19,99/mois');
  assert.equal(FE.e162PriceLabel('single_report', 'zh'), '$4.99');
  for (const sku of K.E162_SKU_IDS) for (const l of LANGS) assert.equal(FE.e162Perks(sku, l).length, 4, `权益行 ${sku}/${l}`);
});

/* ═══════ 二 · 刀二：默认折叠 ═══════ */
test('E162-2 刀二 · 已付费报告仅当次支付回跳自动出稿瞬间展开；刷新/切坐标/重登一律折叠', () => {
  assert.ok(APP.includes("useState<'none' | 'once' | 'tarot' | 'monthly' | 'yearly'>"), 'e158Active 增 none');
  assert.ok(/return 'none';\s*\n\s*\}\);\s*\n\s*const \[e158TarotDone/.test(APP), '冷启动默认 none');
  assert.ok(APP.includes("if (sessionStorage.getItem('ks_payment_success') === '1' || sessionStorage.getItem('ks_paid_report_type')) return 'once';"), '付讫回跳信号才展开');
  assert.ok(APP.includes("setE158Active('none'); // ✦ E162-刀二：切坐标 ⇒ 一律折叠"), '切坐标折叠');
  assert.ok(APP.includes("setE158Active('once'); // ✦ E162-刀二：当次新支付回跳自动出稿 ⇒ 默认展开"), '当次支付展开');
  assert.ok(APP.includes("active={e158Panel === 'once' || !insight}"), '无成稿时 once 区不折叠为重温条');
  // 财富页三档折叠条
  for (const k of ['once', 'monthly', 'yearly']) assert.ok(WEALTH_PAGE.includes(`data-testid={\`e162-wealth-bar-${k}\`}`) || WEALTH_PAGE.includes("data-testid={`e162-wealth-bar-${kind}`}"), `财富折叠条 ${k}`);
  assert.ok(WEALTH_PAGE.includes("setE162WealthFold(type);"), '当次出稿展开');
  assert.ok(WEALTH_PAGE.includes("e162WealthBar('once')") && WEALTH_PAGE.includes("e162WealthBar('monthly')") && WEALTH_PAGE.includes("e162WealthBar('yearly')"), '三档折叠分流');
  // e24f C1 画布主权锚点守恒
  assert.equal(count(WEALTH_PAGE, "canvasOwnerRef.current === 'monthly' && (reportLoading === 'wealth_monthly' || monthlyCardsReady) && _entMonthly"), 1);
});

/* ═══════ 三 · 刀三：配额账本 ═══════ */
test('E162-3 刀三 · 配额原子扣减 × 零误扣 × 硬限额矩阵 × SQL RLS', async () => {
  assert.equal(Q.E162_INPUT_MAX_CHARS, 600);
  assert.equal(Q.E162_CHAT_MONTH_TOTAL_CAP, 450);
  assert.deepEqual(
    { s: Q.E162_QUOTA_MATRIX.single_report, b: Q.E162_QUOTA_MATRIX.resonance_bundle_3 },
    { s: { deep_reports: 1, annual_reports: 0, tarot_draws: 1, chat_pro_turns: 10 }, b: { deep_reports: 3, annual_reports: 0, tarot_draws: 3, chat_pro_turns: 20 } },
  );
  assert.equal(Q.E162_QUOTA_MATRIX.kindred_pass_monthly.annual_reports, 0, '月卡严禁年报');
  assert.equal(Q.E162_QUOTA_MATRIX.kindred_vip_annual.annual_reports_yearly, 1, '✦ E170.8/E181 后继化：财富年报收紧为 1 份/自然年');
  assert.equal(Q.E162_QUOTA_MATRIX.kindred_vip_annual.compat_annual_yearly, 5);
  const store = Q.createMemoryLedgerStore();
  const now = new Date('2026-12-05T10:00:00Z');
  // 缓存命中 ⇒ 0 扣
  const hit = await Q.e162QuotaGate(store, { userId: 'u1', sku: 'single_report', bucket: 'deep', now, hitCache: true });
  assert.equal(hit.deducted, 0); assert.equal(hit.reason, 'CACHE_HIT_ZERO_DEDUCT');
  assert.equal((await store.read('u1', 'once:compat')), null, '命中缓存不落账（E170.6：一次性档走终身固定键）');
  // 匿名 ⇒ 放行
  assert.equal((await Q.e162QuotaGate(store, { userId: '', sku: 'single_report', bucket: 'deep', now })).reason, 'ANONYMOUS');
  // 真实生成 ⇒ 扣 1；失败 ⇒ release 回滚
  const g = await Q.e162QuotaGate(store, { userId: 'u1', sku: 'single_report', bucket: 'deep', now });
  assert.equal(g.deducted, 1); assert.equal((await store.read('u1', 'once:compat')).deep_reports_used, 1);
  await g.release(); await g.release();
  assert.equal((await store.read('u1', 'once:compat')).deep_reports_used, 0, '回滚幂等');
  // 单次档深报 1 次买断硬顶（🛠️ E170.6：固定账本键，不跨月刷新）
  const a = await Q.e162QuotaGate(store, { userId: 'u1', sku: 'single_report', bucket: 'deep', now });
  assert.equal(a.ok, true);
  const b = await Q.e162QuotaGate(store, { userId: 'u1', sku: 'single_report', bucket: 'deep', now });
  assert.equal(b.ok, false); assert.equal(b.reason, 'MONTH_CAP'); assert.equal(b.softCapKey, 'quota_report_soft_cap');
  // 月卡年报 ⇒ NOT_GRANTED（严禁年报）
  const y = await Q.e162QuotaGate(store, { userId: 'u1', sku: 'kindred_pass_monthly', bucket: 'annual', now });
  assert.equal(y.ok, false); assert.equal(y.reason, 'NOT_GRANTED');
  // 🛠️ E195-A 后继化（主公军令 2026-12-29）：月卡深报日限 5 ⇒ 3：第 4 次 ⇒ DAILY_CAP（旧数字 5/6 仅此一处顺延，断言语义不变）
  for (let i = 0; i < 3; i++) assert.equal((await Q.e162QuotaGate(store, { userId: 'u2', sku: 'kindred_pass_monthly', bucket: 'deep', now })).ok, true);
  const d6 = await Q.e162QuotaGate(store, { userId: 'u2', sku: 'kindred_pass_monthly', bucket: 'deep', now });
  assert.equal(d6.ok, false); assert.equal(d6.reason, 'DAILY_CAP');
  // VIP 年行同步落账（年报年 6）
  const v1 = await Q.e162QuotaGate(store, { userId: 'u3', sku: 'kindred_vip_annual', bucket: 'annual', now });
  assert.equal(v1.deducted, 1);
  assert.equal((await store.read('u3', 'Y2026')).annual_reports_used, 1, 'VIP 年行键 Y{年}');
  // 周期键
  assert.equal(Q.e162MonthKey(new Date('2026-12-05T10:00:00Z')), '2026-12');
  assert.equal(Q.e162YearKey(new Date('2026-12-05T10:00:00Z')), 'Y2026');
  // store 缺席 fail-open；表缺席 STORE_UNAVAILABLE ⇒ fail-open
  assert.equal((await Q.e162QuotaGate(null, { userId: 'u', sku: 'single_report', bucket: 'deep', now })).reason, 'STORE_ABSENT_FAIL_OPEN');
  const stub = { read: async () => null, consume: async () => ({ ok: false, reason: 'STORE_UNAVAILABLE' }), rollback: async () => ({ ok: true }) };
  assert.equal((await Q.e162QuotaGate(stub, { userId: 'u', sku: 'single_report', bucket: 'deep', now })).reason, 'STORE_UNAVAILABLE_FAIL_OPEN');
  // SQL：RLS 仅本人 SELECT；写仅 service_role 原子函数；唯一 (user_id, cycle_key)
  assert.ok(SQL.includes('create table if not exists public.user_quota_ledger') && SQL.includes('create table if not exists public.annual_report_archives') && SQL.includes('create table if not exists public.user_subscriptions'));
  assert.ok(/primary key\s*\(\s*user_id\s*,\s*cycle_key\s*\)/i.test(SQL), '账本 (user_id, cycle_key) 主键唯一');
  assert.ok(SQL.includes('create or replace function public.e162_quota_consume') && SQL.includes('create or replace function public.e162_quota_rollback'), '原子扣减/回滚函数');
  assert.ok(SQL.includes("using errcode = 'P0E63'") && SQL.includes("using errcode = 'P0E64'"), '超限 raise 自定义 errcode 回滚');
  assert.ok(!/for all\b/i.test(SQL.split('create policy')[1] || ''), '权益表 RLS 无 for all');
  assert.ok(SQL.includes('grant service_role') || /to service_role/i.test(SQL), '仅 service_role 可写');
});

/* ═══════ 四 · 刀四：灵宠双层路由 ═══════ */
test('E162-4 刀四 · 双层路由 pro/lite/cap × 滑动窗口 × 600 截断 × 设备 2 × 在途并发 1 × 服务端接线', () => {
  const now = new Date('2026-12-05T10:00:00Z');
  assert.equal(Q.e162ChatRoute({ tier: 'vip_annual', monthRow: null, now }).model, 'pro');
  assert.equal(Q.e162ChatRoute({ tier: 'pass_monthly', monthRow: { chat_pro_turns_used: 180 }, now }).model, 'lite', '旗舰月配额用尽 ⇒ 零感切轻量');
  assert.equal(Q.e162ChatRoute({ tier: 'pass_monthly', monthRow: { chat_pro_turns_used: 10, daily_date: '2026-12-05', daily_chat_pro_used: 25 }, now }).reason, 'PRO_DAILY_CAP');
  assert.equal(Q.e162ChatRoute({ tier: 'pass_monthly', monthRow: { chat_pro_turns_used: 200, chat_lite_turns_used: 250 }, now }).tier, 'cap', '月总 450 ⇒ cap');
  assert.equal(Q.e162ChatRoute({ tier: 'free', singleSku: 'single_report', monthRow: { chat_pro_turns_used: 9 }, now }).model, 'pro');
  assert.equal(Q.e162ChatRoute({ tier: 'free', singleSku: 'single_report', monthRow: { chat_pro_turns_used: 10 }, now }).tier, 'cap');
  assert.equal(Q.e162ChatRoute({ tier: 'free', singleSku: 'resonance_bundle_3', monthRow: { chat_pro_turns_used: 20 }, now }).tier, 'cap');
  // 滑动窗口：会员 8 / 单次 6；末条必须 user
  const msgs = (n) => Array.from({ length: n }, (_, i) => ({ role: i % 2 ? 'assistant' : 'user', content: 'm' + i }));
  assert.equal(Q.e162ChatWindow(msgs(13), { tier: 'pass_monthly' }).length, 8);
  assert.equal(Q.e162ChatWindow(msgs(13), { tier: 'free', singleSku: 'single_report' }).length, 6);
  assert.equal(Q.e162ChatWindow(msgs(12), { tier: 'pass_monthly' }).length, 7, '尾部 assistant 修剪（不臆造消息、不超窗）');
  const w = Q.e162ChatWindow([{ role: 'user', content: 'a' }, { role: 'assistant', content: 'b' }], { tier: 'free', singleSku: 'single_report' });
  assert.equal(w[w.length - 1].role, 'user');
  // 600 截断（按码元，不截半代理对）
  assert.equal(Q.e162TruncateInput('a'.repeat(1000)).length, 600);
  assert.equal(Array.from(Q.e162TruncateInput('😀'.repeat(700))).length, 600);
  assert.equal(Q.e162TruncateInput('短'), '短');
  // 设备 2 台：第 3 台 ⇒ 吊销最早
  let adm = Q.e162SessionAdmission([], 's1', 1000);
  adm = Q.e162SessionAdmission(adm.active, 's2', 2000);
  assert.equal(adm.revoked.length, 0);
  adm = Q.e162SessionAdmission(adm.active, 's1', 3000);
  adm = Q.e162SessionAdmission(adm.active, 's3', 4000);
  assert.deepEqual(adm.revoked, ['s2'], '最早（s1 已刷新 ⇒ s2 最旧）被吊销');
  assert.equal(adm.active.length, 2);
  // 服务端接线
  assert.ok(SERVER.includes("String(process.env.LITE_CHAT_MODEL || 'gemini-3.5-flash').trim()"), 'PRO/LITE 模型路由（E170.6：轻量缺省回落快通道 flash，不随旗舰）');
  assert.ok(SERVER.includes("process.env.PRO_CHAT_MODEL || 'gemini-4-hydrogen'"), '旗舰模型 env（E170：Gemini 4 Hydrogen）');
  assert.ok(SERVER.includes('e162TruncateInput(m.content, E162_INPUT_MAX_CHARS)'), '600 截断');
  assert.ok(SERVER.includes('messages = e162ChatWindow(messages, { tier: _e162Tier, singleSku: _e162SingleSku });'), '滑动窗口');
  // 🔁 后继化 E170.6：触顶话术三态分流（单次用尽 / 日限 / 月限），原单键 quota_chat_soft_cap 退役
  assert.ok(SERVER.includes("e162T(_e162CapKey, lang)") && SERVER.includes('chat_cap_once_exhausted') && SERVER.includes('chat_cap_daily') && SERVER.includes('chat_cap_monthly') && SERVER.includes("model: 'quota-soft-cap'"), '软顶温和话术三态（绝不裸 429）');
  assert.ok(SERVER.includes('async function e162DeviceAdmit(req, userId)') && SERVER.includes('const out = e162SessionAdmission(_e162Sessions.get(userId) || [], sid, nowMs);') && SERVER.includes('device cap (2)'), '设备 2 台');
  assert.ok(SERVER.includes("if (_e162Prev) await Promise.race([_e162Prev, new Promise((r) => setTimeout(r, 30000))])"), '在途并发 1（排队等待）');
  assert.ok(SERVER.includes("bucket: _e162Route.model === 'lite' ? 'chat_lite' : 'chat_pro'"), '成稿后账本扣减');
  assert.ok(SERVER.includes('maxOutputTokens: 1600'), 'max_tokens 锁死（E170：Hydrogen 思考 token 计入输出 ⇒ 800 ⇒ 1600）');
});

/* ═══════ 五 · 刀五：缘分年报封卷 ═══════ */
test('E162-5 刀五 · 12 个月首测封卷拨表 × 年鉴卡改名 × 三场景年报去太阳返照', () => {
  // 拨表：2026-12-05 首测 ⇒ 2027-01-01 ~ 2027-12-31
  const per = A.e162PairSealPeriod(new Date('2026-12-05T00:00:00Z'));
  assert.equal(per.period_start, '2027-01-01'); assert.equal(per.period_end, '2027-12-31');
  const seal = Object.assign({ vipValid: true }, per);
  assert.equal(A.e162PairSealState(seal, new Date('2027-01-20T00:00:00Z')).sealed, true, '2027-01-20 命中原卷');
  assert.equal(A.e162PairSealState(seal, new Date('2027-06-15T00:00:00Z')).sealed, true, '2027-06-15 命中原卷');
  assert.equal(A.e162PairSealState(seal, new Date('2027-06-15T00:00:00Z')).renewEligible, false);
  const r = A.e162PairSealState(seal, new Date('2027-12-10T00:00:00Z'));
  assert.equal(r.sealed, true); assert.equal(r.renewEligible, true, '2027-12-10（距 end ≤30 天）解锁续卷');
  assert.equal(A.e162PairSealState(seal, new Date('2027-11-20T00:00:00Z')).renewEligible, false);
  assert.equal(A.e162PairSealState(Object.assign({ vipValid: false }, per), new Date('2027-12-10T00:00:00Z')).renewEligible, false, 'VIP 失效 ⇒ 不可续卷');
  assert.equal(A.e162PairSealState(seal, new Date('2028-01-01T00:00:00Z')).expired, true);
  // 换对象 / 换场景独立建卷
  assert.notEqual(A.e162PairSealKey('u', 'SIG', 'romance', 'zh'), A.e162PairSealKey('u', 'SIG', 'business', 'zh'));
  assert.notEqual(A.e162PairSealKey('u', 'SIG', 'romance', 'zh'), A.e162PairSealKey('u', 'SIG2', 'romance', 'zh'));
  // 服务端：封卷命中直出（AI 0 配额 0）、续卷须显式 e162_renew、成稿归档
  assert.ok(SERVER.includes('AI=0 quota=0') && SERVER.includes("req.body.e162_renew === true"), '封卷命中/续卷');
  assert.ok(SERVER.includes('_e162PairSealArchive(') || SERVER.includes('e162PairSealArchive('), '成稿封卷归档');
  assert.ok(SERVER.includes("|e162seal'"), '年报缓存键升版作废旧缓存');
  // 三场景年报 Prompt：首章六语「年度双盘星轨总括」系；3c 双盘语系锁
  const chap = SERVER.slice(SERVER.indexOf('const _E88_YEARLY_CHAPTERS'), SERVER.indexOf('const _E88_YEARLY_CHAPTERS') + 4000);
  for (const bad of ['太阳返照盘', 'Solar Return:', 'Retorno Solar', 'Retour Solaire']) assert.equal(count(chap, bad), 0, `首章标题残留「${bad}」`);
  assert.ok(chap.includes('第一章 · 年度双盘星轨总括'));
  assert.ok(SERVER.includes("'3c. [DUAL-CHART VOCAB — MANDATORY]"), '3c 双盘语系锁');
  assert.ok(!SERVER.includes("2. Chapter 1 (600+ words): Solar Return overview"), 'Chapter 1 指令去太阳返照');
  // 前端：封卷横幅 ＋ 续卷入口
  assert.ok(APP.includes("e162T('annual_sealed_banner', lang)") && APP.includes('data-testid="e162-annual-renew"') && APP.includes("generateReport('yearly', true)"), '封卷横幅/续卷');
  assert.ok(APP.includes('...(e162Renew ? { e162_renew: true } : {})'), '续卷请求显式标记');
  for (const l of LANGS) assert.ok(FE.e162SealRenewLabel(l).length > 3, `续卷文案 ${l}`);
  // 年鉴卡 CSS 六语受控折行
  assert.ok(CSS.includes('.ks-e162-copy { min-width: 0; overflow-wrap: anywhere;') && CSS.includes('html[lang="th"] .ks-e162-copy'), 'E162 CSS');
});

/* ═══════ 六 · 刀六：财富年报澳洲财年锁 ═══════ */
test('E162-6 刀六 · 财年锁拨表 × 5.1 跨年窗 × 四财季 × 合规清扫', () => {
  assert.equal(A.e162WealthFy(new Date('2027-03-15T00:00:00Z')).label, 'FY2026_2027');
  assert.equal(A.e162WealthFy(new Date('2026-08-01T00:00:00Z')).label, 'FY2026_2027');
  assert.equal(A.e162WealthFy(new Date('2026-07-01T00:00:00Z')).label, 'FY2026_2027');
  assert.equal(A.e162WealthFy(new Date('2026-06-30T00:00:00Z')).label, 'FY2025_2026');
  assert.equal(A.e162WealthFyKey('u', A.e162WealthFy(new Date('2027-03-15T00:00:00Z'))), 'u:wealth_annual:FY2026_2027');
  assert.equal(A.e162InFyRolloverWindow(new Date('2027-05-20T00:00:00Z')), true);
  assert.equal(A.e162InFyRolloverWindow(new Date('2027-04-30T00:00:00Z')), false);
  assert.equal(A.e162InFyRolloverWindow(new Date('2027-07-01T00:00:00Z')), false);
  // 2027-03-15 ⇒ 锁 FY2026_2027；2027-05-20 新 VIP（未生成本财年卷）⇒ 自动滚入 FY2027_2028
  const d1 = A.e162WealthFyDecision({ now: new Date('2027-03-15T00:00:00Z'), hasCurrentFy: false });
  assert.equal(d1.primary.label, 'FY2026_2027'); assert.equal(d1.rollover, false);
  const d2 = A.e162WealthFyDecision({ now: new Date('2027-05-20T00:00:00Z'), hasCurrentFy: false });
  assert.equal(d2.primary.label, 'FY2027_2028'); assert.equal(d2.rollover, true); assert.equal(d2.offerEarlyUnlock, false);
  const d3 = A.e162WealthFyDecision({ now: new Date('2027-05-20T00:00:00Z'), hasCurrentFy: true });
  assert.equal(d3.primary.label, 'FY2026_2027'); assert.equal(d3.rollover, false); assert.equal(d3.offerEarlyUnlock, true, '已生成旧卷 ⇒ 提前启封入口');
  // 四财季 Q1 7–9 / Q2 10–12 / Q3 1–3 / Q4 4–6
  assert.deepEqual(A.E162_FY_QUARTERS.map((q) => q.months), [[7, 8, 9], [10, 11, 12], [1, 2, 3], [4, 5, 6]]);
  assert.equal(A.e162FyQuarterOf(7), 'Q1'); assert.equal(A.e162FyQuarterOf(1), 'Q3'); assert.equal(A.e162FyQuarterOf(6), 'Q4');
  // 合规清扫（专业财富建议/稳赚/偏财暴发/破财）：幂等
  const dirty = '这是一份专业财富建议，稳赚不赔，偏财暴发，注意破财风险。';
  const washed = A.e162WealthWash(dirty, 'zh');
  assert.equal(A.e162WealthComplianceHits(washed, 'zh').length, 0);
  assert.equal(A.e162WealthWash(washed, 'zh'), washed, '幂等');
  assert.equal(A.e162WealthComplianceHits(A.e162WealthWash('This is professional financial advice with guaranteed profit.', 'en'), 'en').length, 0);
  // 服务端 / 前端接线
  assert.ok(SERVER.includes('e162WealthFyPromptBlock(lang') && SERVER.includes('e162WealthWash('), '四财季 Prompt 块＋合规清扫');
  assert.ok(SERVER.includes('wealth_annual:FY') || SERVER.includes('e162WealthFyKey('), '财年卷键');
  assert.ok(SERVER.includes("req.body.e162_early_fy === true"), '提前启封请求');
  assert.ok(WEALTH_PAGE.includes("e162T('wealth_fy_rollover_badge', currentLang)") && WEALTH_PAGE.includes('data-testid="e162-fy-early-unlock"'), '财年徽标＋提前启封入口');
});

/* ═══════ 七 · 刀七：塔罗纯度 × 情爱深报 ═══════ */
test('E162-7 刀七 · 塔罗 6 语正逆位物理拆分（实抽正位零逆位段）× 零 💀 × 情爱两约束', async () => {
  // 纯核：六语逆位标记拆分
  for (const [lang, text, up, rev] of [
    ['zh', '正位含义。逆位时，逆位含义。', '正位含义。', '逆位含义。'],
    ['en', 'Upright text. Reversed, reversed text.', 'Upright text.', 'reversed text.'],
    ['es', 'Texto upright. Invertida, texto invertido.', 'Texto upright.', 'texto invertido.'],
    ['fr', 'Texte droit. Inversée, texte inversé.', 'Texte droit.', 'texte inversé.'],
    ['th', 'ความหมายหลัก เมื่ออยู่ในตำแหน่งกลับด้าน ความหมายกลับด้าน', 'ความหมายหลัก', 'ความหมายกลับด้าน'],
    ['vi', 'Nghĩa chính. Nếu xuất hiện ngược, nghĩa ngược.', 'Nghĩa chính.', 'nghĩa ngược.'],
  ]) {
    const r = TO.splitTarotMeaning(text, lang);
    assert.equal(r.split, true, `${lang} 须拆分`);
    assert.equal(r.upright.trim(), up, `${lang} 正位段`); assert.equal(r.reversed.trim(), rev, `${lang} 逆位段`);
    assert.equal(TO.tarotMeaningFor(text, lang, false).trim(), up);
    assert.equal(TO.tarotMeaningFor(text, lang, true).trim(), rev);
    assert.equal(TO.tarotPurityHits(TO.tarotMeaningFor(text, lang, false), lang).length, 0, `${lang} 正位零逆位段`);
  }
  assert.equal(TO.splitTarotMeaning('无标记文本', 'zh').split, false);
  // 真牌库：经 typescript 转译后全 22 张 × 6 语审计（零逆位泄漏）＋源码零 💀
  const ts = (await mod('node_modules/typescript/lib/typescript.js')).default;
  const tmp = mkdtempSync(join(tmpdir(), 'ks-e162-tarot-'));
  const js = ts.transpileModule(TAROT_TS, { compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 } }).outputText
    .replace(/from '\.\/(tarotNames|tarotScenes|tarotOrient)\.mjs'/g, (_, f) => `from '${pathToFileURL(resolve(REPO, 'web/src/lib', f + '.mjs')).href}'`);
  writeFileSync(join(tmp, 'tarot.mjs'), js);
  const T = await import(pathToFileURL(join(tmp, 'tarot.mjs')).href);
  assert.equal(T.CARDS.length, 22, '22 张大阿卡纳');
  const a = TO.auditTarotLibrary(T.CARDS);
  assert.equal(a.ok, true, '132 条牌义全部干净拆分：' + JSON.stringify(a.issues.slice(0, 3)));
  assert.equal(a.issues.length, 0);
  // 实抽：正位卡零逆位段、逆位卡零正位段
  let sawUp = 0, sawRev = 0;
  for (let d = 1; d <= 60; d++) for (const l of LANGS) {
    const c = T.getTarot('1990-01-' + String(d).padStart(2, '0'), '1992-07-' + String(d).padStart(2, '0'), l, 'insight', 'romance');
    const txt = String(c.meaning || '');
    assert.equal(TO.tarotPurityHits(txt, l).length, 0, `${l} 实抽牌义含逆位段：${txt.slice(0, 40)}`);
    if (c.isReversed) sawRev += 1; else sawUp += 1;
  }
  assert.ok(sawUp > 0 && sawRev > 0, '实抽覆盖正逆两态');
  assert.ok(T.getTarot('1990-01-01', '1992-07-01', 'zh', 'insight', 'romance').emoji !== '💀');
  // 源码零 💀（TarotIcon / tarot.ts / api / server）
  assert.equal(count(TAROT_TS, '💀'), 0);
  assert.equal(count(read('web/src/components/TarotIcon.tsx'), '💀'), 0);
  assert.equal(count(SERVER, '💀'), 0);
  assert.equal(count(read('api/tarot-cards.js'), '💀'), 0);
  // 情爱深报两约束
  const overlay = ROM.buildRomanceOnceOverlay('zh', { nameA: 'A', nameB: 'B', named: true });
  assert.ok(overlay.includes('NEVER use the phrase 「经典配对表中」') && overlay.includes('星盘合盘中'), '语系锁（禁经典配对表中）');
  assert.ok(overlay.includes("NEVER quote, repeat or lightly paraphrase the card's library meaning text"), '第四章塔罗呼应不逐字复读');
  assert.ok(SERVER.includes(".replace(/经典配对表中/g, '星盘合盘中')"), '输出侧语系兜底');
});

/* ═══════ 八 · 刀八：Stripe Live 预埋 × 字典 ═══════ */
test('E162-8 刀八 · Stripe 验签/幂等/四事件闭环 × 四 Price env × 6 语 12 键逐字 × 泰语 overflow', () => {
  assert.deepEqual([...Object.values(S.E162_PRICE_ENV)], ['STRIPE_PRICE_SINGLE_499', 'STRIPE_PRICE_BUNDLE_999', 'STRIPE_PRICE_PASS_MONTHLY_1999', 'STRIPE_PRICE_VIP_ANNUAL_11999']);
  const env = { STRIPE_PRICE_SINGLE_499: 'price_1', STRIPE_PRICE_BUNDLE_999: 'price_9', STRIPE_PRICE_PASS_MONTHLY_1999: 'price_19', STRIPE_PRICE_VIP_ANNUAL_11999: 'price_119' };
  assert.equal(S.e162StripePriceId('single_report', env), 'price_1');
  assert.equal(S.e162StripePriceId('single_report', {}), null, '缺 env ⇒ null 绝不下单');
  assert.equal(S.e162StripePriceId('single_report', { STRIPE_PRICE_SINGLE_499: 'price_E162SinglePENDING' }), null, 'PENDING 占位 ⇒ null');
  assert.equal(S.e162StripeMode('kindred_vip_annual'), 'subscription');
  assert.equal(S.e162StripeMode('resonance_bundle_3'), 'payment');
  const cp = S.e162CheckoutParams('single_report', { userId: 'u', email: 'e@x', successUrl: 'https://k/s', cancelUrl: 'https://k/c', meta: { combo_sig: 'S', scene: 'romance' }, env });
  assert.equal(cp.mode, 'payment'); assert.equal(cp.line_items[0].price, 'price_1');
  assert.equal(cp.metadata.plan, 'single_report'); assert.equal(cp.metadata.combo_sig, 'S');
  assert.equal(cp.success_url, 'https://k/s', '整页 redirectTo（禁 window.open）');
  // 验签
  const secret = 'whsec_test'; const body = '{"id":"evt_1"}'; const ts = 1700000000;
  const sig = S.e162SignStripePayload(body, secret, ts * 1000); // 签名器以 ms 计
  assert.equal(S.e162VerifyStripeSignature(body, sig, secret, ts * 1000).ok, true);
  assert.equal(S.e162VerifyStripeSignature(body + ' ', sig, secret, ts * 1000).ok, false, '篡改 ⇒ 拒');
  assert.equal(S.e162VerifyStripeSignature(body, sig, 'whsec_x', ts * 1000).ok, false, '错密钥 ⇒ 拒');
  assert.equal(S.e162VerifyStripeSignature(body, sig, secret, ts * 1000 + 301000).reason, 'TIMESTAMP_OUT_OF_TOLERANCE', '超容差 ⇒ 拒');
  // 幂等去重
  const dd = S.createEventDedupe(2);
  assert.equal(dd.first('a'), true); assert.equal(dd.first('a'), false); dd.first('b'); dd.first('c');
  assert.equal(dd.size(), 2);
  // 四事件闭环
  const ctx = { env, dedupe: S.createEventDedupe(100), now: Date.parse('2026-12-05T10:00:00Z') };
  const co = S.e162WebhookReduce({ id: 'e1', type: 'checkout.session.completed', data: { object: { id: 'cs_1', mode: 'payment', metadata: { plan: 'single_report', supabase_user_id: 'u1', combo_sig: 'S', scene: 'business' } } } }, ctx);
  assert.equal(co.actions[0].type, 'grant'); assert.equal(co.actions[0].sku, 'single_report'); assert.equal(co.actions[0].meta.scene, 'business');
  const sub = S.e162WebhookReduce({ id: 'e2', type: 'checkout.session.completed', data: { object: { id: 'cs_2', mode: 'subscription', customer: 'cus_1', subscription: 'sub_1', metadata: { plan: 'kindred_vip_annual', supabase_user_id: 'u1' } } } }, ctx);
  assert.deepEqual(sub.actions.map((a) => a.type), ['grant', 'tier', 'quota_reset']);
  assert.equal(sub.actions[1].tier, 'annual');
  assert.equal(S.e162WebhookReduce({ id: 'e2', type: 'checkout.session.completed', data: { object: {} } }, ctx).duplicate, true, '重复事件幂等');
  const ip = S.e162WebhookReduce({ id: 'e3', type: 'invoice.paid', data: { object: { parent: { subscription_details: { metadata: { supabase_user_id: 'u1' } } }, lines: { data: [{ pricing: { price: 'price_19' } }] } } } }, ctx);
  assert.ok(ip.actions.some((a) => a.type === 'quota_reset') && ip.actions.some((a) => a.type === 'tier' && a.tier === 'monthly'), 'invoice.paid ⇒ 续费重置＋月卡');
  const up = S.e162WebhookReduce({ id: 'e4', type: 'customer.subscription.updated', data: { object: { id: 'sub_1', status: 'active', metadata: { supabase_user_id: 'u1' }, items: { data: [{ price: { id: 'price_119' } }] } } } }, ctx);
  assert.equal(up.actions[0].tier, 'annual', '月卡升 VIP 实时生效');
  const del = S.e162WebhookReduce({ id: 'e5', type: 'customer.subscription.deleted', data: { object: { id: 'sub_1', metadata: { supabase_user_id: 'u1' } } } }, ctx);
  assert.equal(del.actions[0].tier, 'free');
  assert.equal(S.e162WebhookReduce({ id: 'e6', type: 'charge.refunded', data: { object: {} } }, ctx).ignored, true);
  assert.ok(S.e162TierPayload('annual', null, Date.parse('2026-12-05T10:00:00Z')).kindred_vip_annual === true);
  assert.ok(S.e162TierPayload('free', null, Date.now()).kindred_vip_annual === false, '到期清会员位');
  // 服务端：webhook 验签＋订阅事件分流＋Price 未配置友好 400
  assert.ok(SERVER.includes('buildE162StripeWebhookHandler') || SERVER.includes('_e162SubscriptionEvent('), '订阅事件处理器');
  assert.ok(SERVER.includes("code: 'PRICE_NOT_CONFIGURED'"), 'live 未配置 Price ⇒ 友好 400');
  assert.ok(SERVER.includes('stripe.webhooks.constructEvent'), 'webhook 验签常驻');
  // 字典 12 键 × 6 语逐字（非空；泰语零拉丁残留）
  // 🔁 后继化 E170.6：新增对话触顶三态话术 chat_cap_daily / chat_cap_monthly / chat_cap_once_exhausted ⇒ 15 键
  // 🔁 后继化 E170.8：新增一次性档触顶专属话术 quota_once_exhausted ⇒ 16 键
  assert.equal(I.E162_I18N_KEYS.length, 16);
  for (const k of I.E162_I18N_KEYS) for (const l of LANGS) {
    const v = I.E162_I18N[k][l];
    assert.ok(typeof v === 'string' && v.trim().length > 0, `${k}/${l} 空`);
    if (l === 'th') assert.ok(!/[A-Za-z]{4,}/.test(v.replace(/\$[\d.,]+/g, '')), `泰语串英文 ${k}`);
  }
  assert.equal(I.e162T('almanac_card_title', 'zh'), '关系星轨年鉴');
  assert.equal(I.e162T('nope', 'zh'), null, '未知键 ⇒ null 绝不臆造');
  assert.equal(FE.e162T('sku_vip_title', 'fr'), 'VIP Annuel Intégral · $119,99/an (-50 %)');   // 🔴 真页 W/P 段实锤：fr/es 价签统一「前置 $＋小数逗号」（与 e162PriceLabel／PaywallCard 主键／E158 字典同形）
  assert.ok(CSS.includes('html[lang="th"] .ks-e162-copy, html[lang="th"] .ks-e162-copy * { line-height: 1.55; overflow-wrap: anywhere; }'), '泰语 overflow/line-height');
  // 链位：e162 闸门入编 test:astro（e1615 之后）
  const chain = PKG.scripts['test:astro'];
  assert.ok(chain.includes('node --test test/audit-e162-commercial.test.mjs'), 'e162 闸门入编');
  assert.ok(chain.indexOf('audit-e1615-romance-deep-report') < chain.indexOf('audit-e162-commercial'), '链位在 e1615 之后');
});
