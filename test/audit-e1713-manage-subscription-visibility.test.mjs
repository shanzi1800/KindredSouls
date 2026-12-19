/**
 * ╔════════════════════════════════════════════════════════════════════════════════════╗
 * ║  audit-e1713-manage-subscription-visibility —— E171.3 极简补丁军令（主公 2026-12-19）              ║
 * ║  「管理订阅」按钮收紧为仅有效订阅会员可见                                                         ║
 * ║  ① 显隐矩阵：未登录 / 免费档 / $4.99 / $9.99 ⇒ 隐藏；有效月通 / VIP ⇒ 显示                          ║
 * ║  ② 在期历史包月/包年 ⇒ 显示；过期或无法解析 ⇒ 隐藏（fail-closed）                                  ║
 * ║  ③ 付费墙态 ⇒ 隐藏；现役订阅优先于历史；会员档位真源 e162TierOf 口径零改动                        ║
 * ║  ④ 接线：/result 与 /wealth/report 两调用点走 e1713ShowManage；组件内登录＋订阅双兜底 return null   ║
 * ║  入链：test:fast 同步入编。纯逻辑核：零网络、零模型、零 Stripe 请求、零 DDL。                       ║
 * ╚════════════════════════════════════════════════════════════════════════════════════╝
 *  纪律：测试输出不含任何 Key / Token / 连接串。
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'url';

import { e162TierOf } from '../lib/commercial/e162Kernel.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');

const MS = await import('../web/src/lib/e1713ManageSubscription.mjs');
const { e1713CanManageSubscription, e1713HasActiveSubscription, e1713SubscriptionBasis, e1713LegacySubscriptionActive } = MS;

const APP = read('web/src/App.tsx');
const WEALTH = read('web/src/pages/WealthReportPage.tsx');
const MANAGE = read('web/src/components/ManageSubscriptionButton.tsx');

const NOW = new Date('2026-12-19T10:00:00Z');
const DAY = 86400000;
const FUTURE = new Date(NOW.getTime() + 30 * DAY).toISOString();
const PAST = new Date(NOW.getTime() - 30 * DAY).toISOString();
const show = (plans, extra = {}) => e1713CanManageSubscription({ loggedIn: true, plans, now: NOW, ...extra });

/** 仅持一次性商品（$4.99 单场景 / $9.99 三场景包）的 paid_plans 镜像 */
const SINGLE_499 = { compatibility_once: true, compatibility_once_charts: ['SIG-A'], resonance_bundle_pairs: [] };
const BUNDLE_999 = { resonance_bundle_pairs: ['SIG-B#romance', 'SIG-B#business', 'SIG-B#friendship'] };
const MONTHLY = { kindred_pass_monthly: true, kindred_pass_monthly_expires_at: FUTURE };
const VIP = { kindred_vip_annual: true, kindred_vip_annual_expires_at: FUTURE };

test('E171.3-1 · 显隐矩阵：未登录 / 免费档 / $4.99 / $9.99 一律隐藏；有效月通与 VIP 正常显示', () => {
  // 未登录 ⇒ 隐藏（哪怕库内持 VIP 位）；loggedIn 缺省 ⇒ fail-closed
  assert.equal(e1713CanManageSubscription({ loggedIn: false, plans: VIP, now: NOW }), false);
  assert.equal(e1713CanManageSubscription({ plans: VIP, now: NOW }), false);
  assert.equal(e1713CanManageSubscription(undefined), false);
  // 免费档 ⇒ 隐藏（null / 空对象 / 空数组 / 旧数组空形态）
  for (const free of [null, undefined, {}, [], '']) assert.equal(show(free), false, `免费档 ${JSON.stringify(free)}`);
  // 仅一次性商品 ⇒ 隐藏
  assert.equal(show(SINGLE_499), false, '$4.99 单场景');
  assert.equal(show({ ...SINGLE_499, wealth_once: true, wealth_once_charts: ['SIG-W'] }), false, '$4.99 姻缘＋财富双单场景');
  assert.equal(show(BUNDLE_999), false, '$9.99 同对三场景包');
  assert.equal(show({ ...SINGLE_499, ...BUNDLE_999 }), false, '$4.99 ＋ $9.99 叠持');
  assert.equal(show(['compatibility_once', 'wealth_once']), false, '旧数组形态一次性档');
  // 退役一次性零售档 ⇒ 隐藏（只读回看，不是周期性订阅）
  for (const retired of ['tarot_daily_once', 'compatibility_monthly_report', 'wealth_monthly_report', 'compatibility_yearly_report', 'wealth_yearly_report']) {
    assert.equal(show({ [retired]: true }), false, `退役档 ${retired}`);
  }
  // 有效月通 / VIP ⇒ 显示（有到期日、无到期日两种在期形态）
  assert.equal(show(MONTHLY), true, '有效月通');
  assert.equal(show(VIP), true, '有效 VIP');
  assert.equal(show({ kindred_pass_monthly: true }), true, '月通·无到期记录');
  assert.equal(show({ kindred_vip_annual: true }), true, 'VIP·无到期记录');
  assert.equal(show(['kindred_vip_annual']), true, 'VIP·旧数组形态');
});

test('E171.3-2 · 过期与畸形到期值一律隐藏（fail-closed）；付费墙态即使持有效订阅亦隐藏', () => {
  assert.equal(show({ kindred_pass_monthly: true, kindred_pass_monthly_expires_at: PAST }), false, '月通过期');
  assert.equal(show({ kindred_vip_annual: true, kindred_vip_annual_expires_at: PAST }), false, 'VIP 过期');
  assert.equal(show({ kindred_vip_annual: true, kindred_vip_annual_expires_at: 'not-a-date' }), false, '到期值无法解析');
  assert.equal(show({ kindred_vip_annual: 'true', kindred_vip_annual_expires_at: FUTURE }), false, '会员位非布尔 true');
  // 付费墙态（含 E138 测试账号演练期）⇒ 付费墙上方不得出现入口
  assert.equal(show(VIP, { paywallVisible: true }), false, '付费墙态隐藏');
  assert.equal(show(MONTHLY, { paywallVisible: true }), false, '付费墙态隐藏（月通）');
  assert.equal(show(VIP, { paywallVisible: false }), true, '非付费墙态照常显示');
  // now 为 Date / 时间戳 / ISO 字符串三形态等价
  assert.equal(show({ kindred_vip_annual: true, kindred_vip_annual_expires_at: PAST }), false);
  assert.equal(e1713CanManageSubscription({ loggedIn: true, plans: VIP, now: NOW.getTime() }), true);
  assert.equal(e1713CanManageSubscription({ loggedIn: true, plans: VIP, now: NOW.toISOString() }), true);
});

test('E171.3-3 · 在期历史包月/包年 ⇒ 显示；过期 ⇒ 隐藏；现役订阅优先于历史；e162TierOf 会员档口径零改动', () => {
  // 历史 $9.99 全通月订
  assert.equal(show({ all_pass_monthly: true, all_pass_monthly_expires_at: FUTURE }), true, '全通月订在期');
  assert.equal(show({ all_pass_monthly: true, all_pass_monthly_expires_at: PAST }), false, '全通月订过期');
  assert.equal(show({ all_pass_monthly: true }), true, '全通月订·无到期记录（与页面会员判定同口径）');
  // 历史 $99.99 全通年卡（对象位自带 expires_at / 布尔位＋同级 all_pass_expires_at）
  assert.equal(show({ all_pass_yearly: { expires_at: FUTURE } }), true, '全通年卡对象位在期');
  assert.equal(show({ all_pass_yearly: true, all_pass_expires_at: FUTURE }), true, '全通年卡布尔位在期');
  assert.equal(show({ all_pass_yearly: { expires_at: PAST } }), false, '全通年卡对象位过期');
  assert.equal(show({ all_pass_yearly: true, all_pass_expires_at: PAST }), false, '全通年卡布尔位过期');
  // 历史 $9.99 双引擎月卡（对象位 resets_at / 布尔位＋同级 star_monthly_resets_at）
  assert.equal(show({ star_monthly_vip: { resets_at: FUTURE, compatibility_monthly_allowance: 10, compatibility_monthly_used: 3 } }), true, '双引擎月卡在期');
  assert.equal(show({ star_monthly_vip: true, star_monthly_resets_at: FUTURE }), true, '双引擎月卡布尔位在期');
  assert.equal(show({ star_monthly_vip: true, star_monthly_resets_at: PAST }), false, '双引擎月卡过期');
  // 订阅键溯源：现役优先于历史
  assert.equal(e1713SubscriptionBasis({ ...VIP, all_pass_monthly: true }, NOW), 'kindred_vip_annual');
  assert.equal(e1713SubscriptionBasis(MONTHLY, NOW), 'kindred_pass_monthly');
  assert.equal(e1713LegacySubscriptionActive({ all_pass_monthly: true, all_pass_monthly_expires_at: FUTURE }, NOW), 'all_pass_monthly');
  assert.equal(e1713LegacySubscriptionActive({ ...VIP }, NOW), null);
  assert.equal(e1713HasActiveSubscription(SINGLE_499, NOW), false);
  assert.equal(e1713SubscriptionBasis(null, NOW), null);
  // 🔴 会员档位真源零改动：历史位在 e162TierOf 眼中仍不是会员（仅本入口按军令认「在期周期性订阅」）
  assert.equal(e162TierOf({ all_pass_monthly: true, all_pass_monthly_expires_at: FUTURE }, NOW), 'free');
  assert.equal(e162TierOf({ all_pass_yearly: { expires_at: FUTURE } }, NOW), 'free');
  assert.equal(e162TierOf(VIP, NOW), 'vip_annual');
  assert.equal(e162TierOf(MONTHLY, NOW), 'pass_monthly');
});

test('E171.3-4 · 接线：/result 与 /wealth/report 两调用点走 e1713ShowManage 总闸；组件内登录＋订阅双兜底 return null；严禁 window.open', () => {
  const CORE = 'e1713ManageSubscription.mjs';
  // /result（App.tsx）
  assert.match(APP, new RegExp(`import \\{ e1713CanManageSubscription \\} from '\\./lib/${CORE.replace('.', '\\.')}';`));
  assert.match(APP, /e1713CanManageSubscription\(\{ loggedIn: !!currentAccessToken, paywallVisible: showPaywall, plans: paidPlansLocal \}\)/);
  assert.match(APP, /\{e1713ShowManage && <ManageSubscriptionButton lang=\{lang\} plans=\{paidPlansLocal\} \/>\}/);
  assert.doesNotMatch(APP, /e162Member && <ManageSubscriptionButton/);
  // /wealth/report（付费墙态 ＝ 未解锁且 showPaywall，与 WealthPaywall 渲染条件同口径）
  assert.match(WEALTH, new RegExp(`import \\{ e1713CanManageSubscription \\} from '\\.\\.\\/lib/${CORE.replace('.', '\\.')}';`));
  assert.match(WEALTH, /e1713CanManageSubscription\(\{ loggedIn: !!currentToken, paywallVisible: !isUnlocked && showPaywall, plans: paidPlans \}\)/);
  assert.match(WEALTH, /\{e1713ShowManage && <ManageSubscriptionButton lang=\{currentLang\} plans=\{paidPlans\} \/>\}/);
  assert.doesNotMatch(WEALTH, /\(e162Vip \|\| e162Pass\) && <ManageSubscriptionButton/);
  // 组件内部兜底：未登录 ⇒ null；调用点传入 plans 且无有效订阅 ⇒ null（零占位）
  assert.match(MANAGE, /import \{ e1713HasActiveSubscription \} from '\.\.\/lib\/e1713ManageSubscription\.mjs';/);
  assert.match(MANAGE, /interface Props \{ lang: string; plans\?: unknown \}/);
  assert.match(MANAGE, /const \[signedIn, setSignedIn\] = useState\(false\);/);
  assert.match(MANAGE, /supabase\.auth\.getSession\(\)/);
  assert.match(MANAGE, /supabase\.auth\.onAuthStateChange\(/);
  assert.match(MANAGE, /if \(!signedIn\) return null;/);
  assert.match(MANAGE, /if \(plans !== undefined && !e1713HasActiveSubscription\(plans\)\) return null;/);
  // 🔴 红线复述：整页跳转，严禁弹窗
  assert.match(MANAGE, /window\.location\.href = j\.url/);
  assert.doesNotMatch(MANAGE, /window\.open\(/);
  // 登录兜底必须先于任何渲染返回（hooks 之后、open 之前）
  assert.ok(MANAGE.indexOf('if (!signedIn) return null;') < MANAGE.indexOf('const open = async'));
  assert.ok(MANAGE.indexOf("}, []);") < MANAGE.indexOf('if (!signedIn) return null;'));
});
