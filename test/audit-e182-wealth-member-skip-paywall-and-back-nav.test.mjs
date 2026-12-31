// ✦ E182（主公军令 2026-12-27）【$19.99 月卡 / VIP 年卡直通财富页 × 防 $4.99 重扣 × 全站顶部六语「返回」】闸门
//   ① 会员免弹墙锁：有效 pass_monthly / vip_annual（零 wealth_once_charts / all_pass_*）按盘第二闸放行
//   ② 免费与过期不放水锁：plans={} / 过期 kindred_pass_monthly_expires_at 仍弹墙
//   ③ 防重复扣费硬锁：wealth_once 会员短路在 fetch('/api/create-checkout') 之前，绝不跳 Stripe
//   ④ 顶部六语「返回」回输入页 × 页尾「重新测算」与 onBack 清理链保留锁
//   ⑤ 后端六处零改动守卫（server.js / api/ / billing/ / lib/commercial/ / companion/ / db/）＋链段仍 134
//   100% 纯单测 / 静态审计：零真实模型 API、零全量 test:astro。
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

import { e162TierOf } from '../lib/commercial/e162Kernel.mjs';
import { wealthOnceChartListed, wealthAllPassActive } from '../web/src/lib/wealthChartSig.mjs';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');
const PKG = JSON.parse(read('package.json'));
const WRP = read('web/src/pages/WealthReportPage.tsx');
const APP = read('web/src/App.tsx');
const SELF = 'test/audit-e182-wealth-member-skip-paywall-and-back-nav.test.mjs';
const LANGS = ['zh', 'en', 'fr', 'es', 'th', 'vi'];
const BACK_TOP = { zh: '返回', en: 'Back', fr: 'Retour', es: 'Volver', th: 'กลับ', vi: 'Quay lại' };
const FUTURE = new Date(Date.now() + 30 * 86400000).toISOString();
const PAST = new Date(Date.now() - 30 * 86400000).toISOString();

// 从真源码抽出 E182 会员纯核（注入真实 e162TierOf ⇒ 过期判定有牙）
const memberBody = WRP.match(/export const e182MemberActive = \(plans: any\): boolean => \{([\s\S]*?)\n\};/);
assert.ok(memberBody, 'e182MemberActive 纯核须在场');
const memberActive = new Function('e162TierOf', 'plans', memberBody[1]).bind(null, e162TierOf);

// 从真源码抽出 wealthEntitledFor 同源纯函数（三档按钮可见性唯一真源）
const entitledBody = WRP.match(/export const wealthEntitledFor = \([\s\S]*?\): boolean => \{([\s\S]*?)\n\};/);
assert.ok(entitledBody, 'wealthEntitledFor 真源须在场');
const entitledFor = new Function('e162TierOf', `return function (type, paidPlans, freeAccess) {${entitledBody[1]}\n}`)(e162TierOf);

// 从真源码抽出 isWealthPaid / _e1625Persisted 判定表达式，注入真实纯核做行为级干跑
const paidExpr = WRP.match(/const isWealthPaid = ([\s\S]*?);\n/);
assert.ok(paidExpr, 'isWealthPaid 判定式须在场');
const evalPaid = (rawPlans, upgradeGreen = false) => new Function(
  'rawPlans', '_upgradeGreen', '_e131Sig', '_e182MemberActive',
  'wealthEntitledFor', 'wealthOnceChartListed', 'wealthAllPassActive',
  'return ' + paidExpr[1])(rawPlans, upgradeGreen, 'SIG', memberActive(rawPlans),
  entitledFor, wealthOnceChartListed, wealthAllPassActive);
const persistedExpr = WRP.match(/const _e1625Persisted = ([\s\S]*?);/);
assert.ok(persistedExpr, '_e1625Persisted 判定式须在场');
const evalPersisted = (rawPlans, upgradeGreen = false) => new Function(
  'rawPlans', '_upgradeGreen', '_e131Sig', '_e182MemberActive', 'wealthOnceChartListed',
  'return ' + persistedExpr[1])(rawPlans, upgradeGreen, 'SIG', memberActive(rawPlans), wealthOnceChartListed);

const PASS = { kindred_pass_monthly: true, kindred_pass_monthly_expires_at: FUTURE };
const VIP = { kindred_vip_annual: true, kindred_vip_annual_expires_at: FUTURE };

/* ═══════ ① 会员免弹墙锁 ═══════ */
test('E182-① 会员免弹墙锁：有效月卡 / 年卡（无按盘名单、无 all_pass_*）直通财富页；月报已解锁 / 年报仅 VIP', () => {
  for (const [label, plans, tier] of [['pass_monthly', PASS, 'pass_monthly'], ['vip_annual', VIP, 'vip_annual']]) {
    assert.equal(e162TierOf(plans), tier, `${label} 真实档位判定`);
    assert.equal(memberActive(plans), true, `${label} E182 会员纯核须命中`);
    assert.equal(entitledFor('once', plans, false), true, `${label} once 档可见`);
    assert.equal(wealthOnceChartListed(plans, 'SIG'), false, `${label} 不写按盘名单（DIAG 实锤）`);
    // E162.5 已把 e162TierOf 会员档并入 wealthAllPassActive ⇒ 第二闸本应放行；真缺口是 _e1625Persisted 的 tester 会话闸
    assert.equal(wealthAllPassActive(plans), true, `${label} 会员档属有效全通（不依赖旧 all_pass_* 位）`);
    assert.equal(evalPaid(plans), true, `${label} 整页门须放行（免弹付费墙）`);
    assert.equal(evalPersisted(plans), true, `${label} tester 会话闸须一并放行`);
    assert.equal(entitledFor('monthly', plans, false), true, `${label} 财富月报卡须显示已解锁`);
  }
  assert.equal(entitledFor('yearly', PASS, false), false, '月卡年报卡须显示 VIP 升级引导（不放水）');
  assert.equal(entitledFor('yearly', VIP, false), true, '年卡年报卡须显示已解锁');
  assert.ok(persistedExpr[1].includes('_e182MemberActive'), '会员档须显式免 tester 会话闸（E182 真缺口）');
  assert.ok(paidExpr[1].includes('_e182MemberActive'), '按盘第二闸须显式并入会员布尔量');
  assert.ok(WRP.includes('const _e182MemberActive = e182MemberActive(rawPlans);'), '会员布尔量须在整页门本地定义');
  assert.ok(WRP.includes('if (isWealthPaid) onceChartUnlockedRef.current = true;'), '放行须置按盘真值闩');
  assert.ok(WRP.includes('setIsUnlocked(true);') && WRP.includes('setShowPaywall(false);'), '放行须翻绿整页门并收墙');
  // 首屏只自动跑 once 一份，月报/年报须点击后再生成
  assert.ok(WRP.includes("if (onceAutoGenRef.current) return;") && WRP.includes("generateWealthReport('once');"),
    'E131-B 一次性闩：每挂载至多自动一发 once 深报');
  assert.ok(WRP.includes("const _entMonthly = _upgradeEnt('monthly');") && WRP.includes("const _entYearly = _upgradeEnt('yearly');"),
    '月报/年报卡沿用同源二次闸门，无首屏并发自动请求');
});

/* ═══════ ② 免费与过期不放水锁 ═══════ */
test('E182-② 免费与过期不放水锁：plans={} / 过期月卡 / 过期年卡仍严格弹付费墙', () => {
  const cases = [
    ['免费 {}', {}],
    ['过期月卡', { kindred_pass_monthly: true, kindred_pass_monthly_expires_at: PAST }],
    ['过期年卡', { kindred_vip_annual: true, kindred_vip_annual_expires_at: PAST }],
    ['仅 wealth_once 位无名单', { wealth_once: true }],
  ];
  for (const [label, plans] of cases) {
    assert.equal(memberActive(plans), false, `${label} 严禁命中有效会员`);
    assert.equal(evalPaid(plans), false, `${label} 整页门须拦下`);
    assert.equal(evalPersisted(plans), false, `${label} 不得绕过 tester 会话闸`);
  }
  assert.ok(WRP.includes('setIsUnlocked(false);\n        setShowPaywall(true);'), '未放行分支须显式弹付费墙');
  assert.ok(memberBody[1].includes('e162TierOf('), '会员判定必须复用含过期强校验的 e162TierOf');
  assert.equal(memberActive({ kindred_pass_monthly: true }), true, '无 expires_at 的历史会员位按在期兼容');
});

/* ═══════ ③ 防重复扣费硬锁 ═══════ */
test('E182-③ 防重复扣费硬锁：wealth_once 有效会员短路在 create-checkout 之前，绝不跳 Stripe', () => {
  const guardIdx = WRP.indexOf("if (plan === 'wealth_once' && e182MemberActive(paidPlans || {}))");
  const fetchIdx = WRP.indexOf("fetch('/api/create-checkout'");
  const buyStart = WRP.indexOf('const handlePurchase = async (plan:');
  assert.ok(buyStart > 0 && guardIdx > buyStart, '硬守卫须位于 handlePurchase 购买链内');
  assert.ok(fetchIdx > guardIdx, '硬守卫必须早于 create-checkout 发起');
  const guardSeg = WRP.slice(guardIdx, fetchIdx);
  assert.ok(guardSeg.includes('applyWealthGrant();'), '守卫须就地解锁并加载本命财富报告');
  assert.ok(guardSeg.includes('return;'), '守卫必须立即 return（禁落到收银台）');
  assert.ok(!guardSeg.includes('window.location.href') && !guardSeg.includes('dispatchCheckoutRoute'), '守卫内严禁任何 Stripe / 沙盒收银台分流');
  assert.ok(WRP.includes("if (plan === 'wealth_once') {\n        generateWealthReport('once');"),
    'applyWealthGrant 的 wealth_once 分支须直出 once 深报');
  assert.ok(WRP.includes('setShowPaywall(false);'), 'applyWealthGrant 须收起付费墙');
});

/* ═══════ ④ 顶部六语「返回」回输入页 × 页尾保留锁 ═══════ */
test('E182-④ 顶部六语「返回」回输入页 × 页尾「重新测算」与 onBack 清理链零削弱', () => {
  for (const l of LANGS) {
    const j = JSON.parse(read(`web/src/i18n/locales/${l}.json`));
    assert.equal(j.result.backTop, BACK_TOP[l], `${l} result.backTop 六语逐字锁`);
    assert.ok(typeof j.result.back === 'string' && j.result.back.length > 0, `${l} 页尾 result.back 须保留`);
  }
  assert.ok(APP.includes("<button className=\"back-btn\" onClick={onBackToInput}>← {t('result.backTop')}</button>"),
    '缘分顶部须用六语返回键并绑定独立回调');
  assert.ok(APP.includes('onBackToInput: () => void;'), 'ResultPage 须声明独立回调');
  assert.ok(APP.includes('onBackToInput={handleBackToInput}'), '宿主须接线独立回调');
  const h = APP.indexOf('const handleBackToInput = () => {');
  const hSeg = APP.slice(h, h + 900);
  assert.ok(h > 0 && hSeg.includes("sessionStorage.setItem('ks_e182_compat_form'"), '顶部返回须写一次性表单现场快照');
  assert.ok(hSeg.includes("_setPage('input')") && hSeg.includes("window.history.pushState({}, '', '/')"), '顶部返回须切回输入视图');
  assert.ok(!hSeg.includes('setResult(null)') && !hSeg.includes("localStorage.removeItem('ks_result')"),
    '顶部返回严禁复用 onBack 的清档语义');
  assert.ok(APP.includes("_e182Snapshot?.back === true ? 'compatibility' : 'landing'"),
    'InputPage 须由快照直落缘分密码双人表单（不回首页伴侣主视图）');
  assert.ok(APP.includes("useState(String(_e182Snapshot?.d1 || ''))") && APP.includes("useState(String(_e182Snapshot?.d2 || ''))"),
    '双方生日表单态须可编辑恢复');
  assert.ok(APP.includes("sessionStorage.removeItem('ks_e182_compat_form')"), '快照须消费即清（页尾重新测算恒回首页）');
  assert.ok(WRP.includes("← {t('result.backTop')}"), '财富顶部须接入同一六语词条');
  assert.ok(!WRP.includes("currentLang === 'zh' ? '返回' : 'Back'"), '财富顶部硬编码中英双语须退役');
  assert.ok(WRP.includes("onClick={() => onNavigate('/wealth')}"), '财富顶部仍回 /wealth 财富输入页');
  // e91 / e133 核心断言零削弱
  const i = APP.indexOf("onBack={() => { localStorage.removeItem('ks_return_to_result')");
  assert.ok(i > 0, 'e91 onBack 清理链起点须原样');
  const seg = APP.slice(i, i + 320);
  assert.ok(seg.includes("localStorage.removeItem('ks_result')") && seg.includes("_setPage('input')"), 'e91 清档＋回输入页判据须在场');
  assert.ok(APP.includes("t('result.back')"), 'e91 页尾词条须在场');
  assert.ok(APP.slice(APP.indexOf('function ResultPage')).includes('className="btn btn-secondary"'), 'e133 页尾重新测算按钮须在场');
  assert.ok(APP.includes('{t(\'result.back\')}</button>'), '页尾按钮仍消费 result.back');
});

/* ═══════ ⑤ 后端六处零改动守卫 ═══════ */
test('E182-⑤ 后端六处零改动守卫：server.js / api/ / billing/ / lib/commercial/ / companion/ / db/ 全 0 字节；链段仍 134', () => {
  const AREAS = ['server.js', 'api/', 'billing/', 'lib/commercial/', 'companion/', 'db/'];
  // ✦ E185：改按本役提交区间核算（基线哈希对比，对齐 E183-⑤ 行数口径）——工作树量法会把后续任何后端提交误判为红（pre-commit 钩子拦截）
  const raw = execFileSync('git', ['diff', 'f4aa7b7', 'f75751a', '--numstat', '--', ...AREAS], { cwd: ROOT, encoding: 'utf8' });
  assert.deepEqual(String(raw || '').trim().split('\n').filter(Boolean), [], '后端六处零字节改动（本役提交区间 f4aa7b7..f75751a）');
  const astro = PKG.scripts['test:astro'], fast = PKG.scripts['test:fast'];
  assert.equal(astro.split('&&').length, 134, 'test:astro 链段数仍 134');
  assert.equal((fast.match(new RegExp(SELF.replace(/[.]/g, '\\.'), 'g')) || []).length, 1, '须并入 test:fast 末段且仅一次');
  assert.equal((astro.match(new RegExp(SELF.replace(/[.]/g, '\\.'), 'g')) || []).length, 1, '须并入 test:astro 末段且仅一次');
  // 🔴 后继化（E189 入编 2026-12-28）：E189 专项审计续接 E188 之后、仍居同一末段 ⇒ 仅顺延链位白名单（业务断言不动）
  // 🔴 后继化（E190 入编 2026-12-28）：E190 专项审计续接 E189 之后、仍居同一末段 ⇒ 仅顺延链位白名单（业务断言不动）
  // 🔴 后继化（E191 入编 2026-12-29）：E191 专项审计续接 E190 之后、仍居同一末段 ⇒ 仅顺延链位白名单（业务断言不动）
  assert.ok(astro.includes('test/audit-e181-bundle3-priority-and-cap3.test.mjs ' + SELF + ' test/audit-e183-wealth-once-autogen-unblock.test.mjs test/audit-e184-wealth-stream-cached-report-frame.test.mjs test/audit-e185-monthly-cross-month-isolation.test.mjs test/audit-e186-wealth-report-switcher.test.mjs test/audit-e187-wealth-once-preserve-and-cache-restore.test.mjs test/audit-e188-reopen-copy-and-companion-hygiene.test.mjs test/audit-e189-result-fold-scene-label-and-vip-cta.test.mjs test/audit-e190-tarot-shift-and-mobile-fullbleed.test.mjs test/audit-e191-pill-mirror-and-core-blocks-bleed.test.mjs test/audit-e192-companion-header-avatars.test.mjs test/audit-e193-companion-header-avatar-size.test.mjs test/audit-e194-header-spacing-and-wealth-pill.test.mjs test/audit-e195a-quota-and-natal-anchor.test.mjs test/audit-e195b-companion-truth-card.test.mjs test/audit-e196-chat-truncation-and-tier-authority.test.mjs test/audit-e197-anchor-auth-and-mobile-submit.test.mjs test/audit-e198-implicit-anchor-clean-input.test.mjs test/audit-e199-wealth-implicit-anchor.test.mjs&&'),
    '须续接 E181 之后同一末段（不新开链段）');
  const SELF_SRC = read(SELF);
  const MODEL_TOKENS = ['generative' + 'language', 'stream' + 'GenerateContent', 'GEMINI_' + 'API_KEY'];
  assert.ok(!MODEL_TOKENS.some((t) => SELF_SRC.includes(t)), '专项审计严禁任何真实模型调用');
});
