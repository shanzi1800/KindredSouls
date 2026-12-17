/**
 * ╔════════════════════════════════════════════════════════════════════════════════════╗
 * ║  audit-e1712-chronicle-vip-unlock —— E171.2 精准补丁军令（主公 2026-12-17）                        ║
 * ║  灵魂成长年鉴卡接入现役 VIP 年度全通（kindred_vip_annual）× 退役旧档引导清扫                        ║
 * ║  ① VIP 在期 ⇒ /result（romance）与 /wealth/report（wealth）双模块放行                              ║
 * ║  ② 免费档 / $4.99（once:compat · once:wealth）/ $9.99（once:bundle3）/ 首月月通 ⇒ 锁定               ║
 * ║  ③ 锁定态 CTA 恒指向现役 kindred_vip_annual，绝不触发退役 $29.99 年报 / $99.99 旧年卡结账键            ║
 * ║  ④ 历史退役年度键保留只读兼容放行                                                                   ║
 * ║  入链：test:fast 同步入编。全 Mock：零真模型、零外网、零 Stripe 请求、零 DDL。                      ║
 * ╚════════════════════════════════════════════════════════════════════════════════════╝
 *  纪律：测试输出不含任何 Key / Token / 连接串。
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');

const CE = await import('../web/src/lib/soulChronicleEntitlement.mjs');
const { chronicleEntitlementFor, chronicleModuleGate, CHRONICLE_UPGRADE_PLAN, L_CHRONICLE_LOCKED, CHRONICLE_STREAK_MONTHS } = CE;

const CARD = read('web/src/components/SoulChronicleCard.tsx');
const APP = read('web/src/App.tsx');
const WEALTH = read('web/src/pages/WealthReportPage.tsx');
const CSS = read('web/src/App.css');

const LANGS = ['zh', 'en', 'fr', 'es', 'th', 'vi'];
const NOW = new Date('2026-12-17T10:00:00Z').getTime();
const DAY = 86400000;
const iso = (ms) => new Date(ms).toISOString();
const future = iso(NOW + 30 * DAY);
const past = iso(NOW - 30 * DAY);
/** 已蓄能满 30 天＋轨迹 ≥5 的档案（E147 双门槛齐过 ⇒ entitled 即 unlocked） */
const RIPE = { chronicle_anchor_at: iso(NOW - 40 * DAY) };

/** 退役结账键（E162_RETIRED_PLANS 中的年度档）——锁定态 CTA 严禁出现 */
const RETIRED_CHECKOUT_RE = /['"](love_yearly|wealth_yearly_report|compatibility_yearly_report|all_pass_yearly)['"]/;
const PRICE_RE = /\$\s?\d|\d+[.,]\d{2}\b/;
const RETIRED_NAME_RE = /\$29\.99|\$99\.99|star_monthly_vip|all_pass_(monthly|yearly)/i;

test('E171.2-1 · 现役 VIP 年度全通在期 ⇒ /result（romance）与 /wealth/report（wealth）双模块判定解锁放行', () => {
  const vip = { kindred_vip_annual: true, kindred_vip_annual_expires_at: future };
  const ent = chronicleEntitlementFor(vip);
  assert.deepEqual(ent, { romance: true, wealth: true, basis: 'kindred_vip_annual' });
  // 双页面挂载场景：/result ⇒ module='romance'；/wealth/report ⇒ module='wealth'
  for (const module of ['romance', 'wealth']) {
    const g = chronicleModuleGate({ ...vip, ...RIPE }, module, 5, NOW);
    assert.equal(g.entitled, true, `VIP · ${module} 须有权益`);
    assert.equal(g.basis, 'kindred_vip_annual', `VIP · ${module} basis 真源`);
    assert.equal(g.status, 'unlocked', `VIP · ${module} 蓄能齐过 ⇒ 启封可导出`);
    assert.equal(g.unlockDateISO, iso(NOW - 10 * DAY).slice(0, 10), `VIP · ${module} 启封日＝锚点＋30 天`);
  }
  // 过期 VIP ⇒ 零放行（fail-closed）
  const expired = { kindred_vip_annual: true, kindred_vip_annual_expires_at: past, ...RIPE };
  assert.equal(chronicleEntitlementFor(expired).basis, null, '过期 VIP 不认');
  assert.equal(chronicleModuleGate(expired, 'romance', 9, NOW).status, 'locked', '过期 VIP · romance 锁定');
  assert.equal(chronicleModuleGate(expired, 'wealth', 9, NOW).status, 'locked', '过期 VIP · wealth 锁定');
  // 两页面挂载点须消费同一纯核且模块正确
  assert.ok(/<SoulChronicleCard\s+module="romance"/.test(APP), '/result 挂载 module="romance"');
  assert.ok(/<SoulChronicleCard\s+module="wealth"/.test(WEALTH), '/wealth/report 挂载 module="wealth"');
  assert.ok(CARD.includes('chronicleModuleGate('), '组件须经 chronicleModuleGate 纯核判定');
});

test('E171.2-2 · 免费档 / $4.99（once:compat · once:wealth）/ $9.99（once:bundle3）/ 首月 $19.99 月通 ⇒ 双模块保持锁定', () => {
  const lockedCases = [
    ['免费档（空档）', null],
    ['免费档（空对象）', {}],
    ['免费档（坏形状）', 'garbage'],
    ['$4.99 姻缘 once:compat', { compatibility_once: true, compatibility_once_charts: ['A|B#romance'] }],
    ['$4.99 财富 once:wealth', { wealth_once: true, wealth_once_charts: ['SIG'] }],
    ['$9.99 同对三场景包 once:bundle3', { resonance_bundle_3: true, resonance_bundle_pairs: ['A|B'], compatibility_once: true }],
    ['首月 $19.99 月通（无连续月数）', { kindred_pass_monthly: true, kindred_pass_monthly_expires_at: future }],
    ['$19.99 月通 · 连续 5 个月（差一月）', { kindred_pass_monthly: true, kindred_pass_monthly_expires_at: future, kindred_pass_monthly_streak: 5 }],
  ];
  for (const [label, plans] of lockedCases) {
    assert.deepEqual(chronicleEntitlementFor(plans), { romance: false, wealth: false, basis: null }, `${label} · 权益层锁定`);
    const ripe = (plans && typeof plans === 'object') ? { ...plans, ...RIPE } : { ...RIPE };
    for (const module of ['romance', 'wealth']) {
      const g = chronicleModuleGate(ripe, module, 9, NOW);
      assert.equal(g.status, 'locked', `${label} · ${module} 即便蓄能齐过也锁定`);
      assert.equal(g.entitled, false, `${label} · ${module} 无权益`);
    }
  }
  // 现役月卡「连续订阅满 6 个月」⇒ 双模块（与退役旧月订 streak 同口径）
  assert.equal(CHRONICLE_STREAK_MONTHS, 6);
  const pass6 = { kindred_pass_monthly: true, kindred_pass_monthly_expires_at: future, kindred_pass_monthly_streak: 6 };
  assert.deepEqual(chronicleEntitlementFor(pass6), { romance: true, wealth: true, basis: 'kindred_pass_monthly_streak6' });
  // 满 6 月但已过期 ⇒ 不认
  assert.equal(chronicleEntitlementFor({ ...pass6, kindred_pass_monthly_expires_at: past }).basis, null);
});

test('E171.2-3 · 锁定态 CTA 恒指向现役 kindred_vip_annual，绝不触发退役 $29.99 年报 / $99.99 旧年卡结账键', () => {
  assert.equal(CHRONICLE_UPGRADE_PLAN, 'kindred_vip_annual', '升级入口唯一真源＝现役 VIP');
  // 组件：onClick 恒以 CHRONICLE_UPGRADE_PLAN 为参；严禁 window.open 弹窗
  assert.ok(CARD.includes('onClick={() => onUpgrade(CHRONICLE_UPGRADE_PLAN)}'), 'CTA 入参恒为现役 VIP');
  assert.ok(!/window\.open\s*\(/.test(CARD), '组件严禁 window.open');
  const onClickLines = CARD.split('\n').filter((l) => l.includes('onClick'));
  assert.ok(onClickLines.length >= 2, '组件须含导出与升级两处 onClick');
  for (const l of onClickLines) assert.ok(!RETIRED_CHECKOUT_RE.test(l), `onClick 不得含退役结账键：${l.trim()}`);
  // 两页面：onUpgrade 恒走 handlePurchase('kindred_vip_annual') 既有付费漏斗
  assert.ok(APP.includes("onUpgrade={() => handlePurchase('kindred_vip_annual')}"), '/result 升级回调指向现役 VIP');
  assert.ok(WEALTH.includes("onUpgrade={() => handlePurchase('kindred_vip_annual')}"), '/wealth/report 升级回调指向现役 VIP');
  assert.ok(!/onUpgrade=\{\(\) => handlePurchase\('(love_yearly|wealth_yearly_report|compatibility_yearly_report|all_pass_yearly)'/.test(APP + WEALTH), '页面升级回调不得指向退役档');
  // 六语锁定文案：零价格数字、零退役套餐名、指向 VIP 年度全通；CTA 六语齐全
  assert.deepEqual(Object.keys(L_CHRONICLE_LOCKED).sort(), [...LANGS].sort(), '锁定态字典六语闭集');
  for (const l of LANGS) {
    const row = L_CHRONICLE_LOCKED[l];
    assert.ok(row && typeof row.locked === 'string' && row.locked.length > 0, `${l} · locked 文案在场`);
    assert.ok(row && typeof row.cta === 'string' && row.cta.length > 0, `${l} · cta 文案在场`);
    assert.ok(!PRICE_RE.test(row.locked) && !PRICE_RE.test(row.cta), `${l} · 零价格数字`);
    assert.ok(!RETIRED_NAME_RE.test(row.locked) && !RETIRED_NAME_RE.test(row.cta), `${l} · 零退役套餐名`);
    assert.ok(/VIP/i.test(row.locked) && /VIP/i.test(row.cta), `${l} · 指向 VIP`);
    assert.ok(/6/.test(row.locked), `${l} · 含月卡连续 6 个月口径`);
  }
  // 组件消费真源字典（不在组件内另写一份）
  assert.ok(CARD.includes('L_CHRONICLE_LOCKED'), '组件锁定态文案须消费 L_CHRONICLE_LOCKED');
  assert.ok(CARD.includes('data-testid="soul-chronicle-upgrade"'), '升级 CTA 探针槽位');
  // 六语防溢出：泰语 anywhere ＋ 行高 1.55；长语种容器允许折行
  assert.ok(/html\[lang="th"\]\s+\.ks-chronicle-card,\s*\n\s*html\[lang="th"\]\s+\.ks-chronicle-card \*\s*\{[^}]*overflow-wrap:\s*anywhere;[^}]*line-height:\s*1\.55/.test(CSS), '泰语 anywhere ＋ 1.55');
  assert.ok(/\.ks-chronicle-cta\.ks-chronicle-upgrade\s*\{[^}]*overflow-wrap:\s*anywhere/.test(CSS), '升级 CTA 受控折行');
  assert.ok(/\.ks-chronicle-card\s*\{\s*min-width:\s*0;\s*overflow-wrap:\s*break-word;\s*\}/.test(CSS), '卡片容器允许折行');
});

test('E171.2-4 · 历史退役年度键保留只读兼容放行（老用户权益不回缩）', () => {
  // ④ 旧 $99.99 年度全通 ⇒ 双模块
  assert.equal(chronicleEntitlementFor({ all_pass_yearly: true }).basis, 'all_pass_yearly');
  assert.equal(chronicleEntitlementFor({ all_pass_yearly: true, all_pass_expires_at: future }).wealth, true);
  assert.equal(chronicleEntitlementFor({ all_pass_yearly: true, all_pass_expires_at: past }).basis, null, '旧年卡过期不认');
  // ③ 旧月订连续满 6 个月 ⇒ 双模块；未满 ⇒ 锁定
  assert.equal(chronicleEntitlementFor({ all_pass_monthly: true, all_pass_monthly_streak: 6 }).basis, 'monthly_streak6');
  assert.deepEqual(chronicleEntitlementFor({ all_pass_monthly: true, all_pass_monthly_streak: 5 }), { romance: false, wealth: false, basis: null });
  // ①② 旧双年报各自模块
  assert.deepEqual(chronicleEntitlementFor({ compatibility_yearly_report: true }), { romance: true, wealth: false, basis: 'compatibility_yearly_report' });
  assert.deepEqual(chronicleEntitlementFor({ love_yearly: true }), { romance: true, wealth: false, basis: 'compatibility_yearly_report' });
  assert.deepEqual(chronicleEntitlementFor({ wealth_yearly_report: true }), { romance: false, wealth: true, basis: 'wealth_yearly_report' });
  assert.deepEqual(chronicleEntitlementFor({ compatibility_yearly_report: true, wealth_yearly_report: true }), { romance: true, wealth: true, basis: 'compatibility_yearly+wealth_yearly' });
  // 兼容放行在门控层同样成立（已蓄能 ⇒ unlocked）
  assert.equal(chronicleModuleGate({ all_pass_yearly: true, ...RIPE }, 'wealth', 5, NOW).status, 'unlocked');
  assert.equal(chronicleModuleGate({ compatibility_yearly_report: true, ...RIPE }, 'romance', 5, NOW).status, 'unlocked');
  assert.equal(chronicleModuleGate({ compatibility_yearly_report: true, ...RIPE }, 'wealth', 5, NOW).status, 'locked', '旧姻缘年报不放行财富模块');
  // 现役 VIP 优先于退役键（basis 取现役真源）
  assert.equal(chronicleEntitlementFor({ kindred_vip_annual: true, kindred_vip_annual_expires_at: future, all_pass_yearly: true }).basis, 'kindred_vip_annual');
});
