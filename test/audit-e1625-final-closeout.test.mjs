// 🏁 E162.5（主公军令 2026-12-03）【E162.5 商业化终局全量收口军令】闸门 ——
//   刀一：$9.99 同对三场景包 ⇒ 对同一 pairFingerprint 原子解锁 romance/business/friendship 三场景 single_report；
//         严禁映射月报 / 年报；回跳后三场景会话解锁（markSessionBundleUnlocked）。
//   刀二：财富页四张基础盘 basic 快通道（零权益闸 / 零缓存 / 零 LLM，先于任何 402 闸）；$4.99 深报按盘持久化闸
//         （wealthOnceChartListed 按签名）；非本人档案生日六语温和提示条；r11u 请求体契约零污染。
//   刀三：退款政策六语对齐新四档（$4.99/$9.99/$19.99 月卡/$119.99 VIP）＋ACL＋取消规则＋旧价签零残留。
//   刀四：灵魂成长年鉴认新 SKU（VIP ⇒ 双模块；月卡 ⇒ 单模块；旧键只读兼容）；沙盒「重置全部沙盒测试态」一键清空。
//   刀五：单次深报 6 个月走势锁定**次月 1 日**起完整 6 个月（缓存升版 e1615v3）；今日塔罗缓存键按
//         「日期＋本人盘签名＋语种＋场景＋对方生日」隔离（E160-刀二 四维＋对象位）。
//   刀六：年报第一章去「宇宙天机总括」后缀；商道 / 挚友年报三四节标题「同盟（挚友）羁绊与共同成长」六语；
//         rule 12 单语一句话规则 ＋ rule 13 年度灵魂原型牌串联句只出现一次 ＋ 输出侧确定性去重纯函数。
//   零网络 / 零 LLM / 零子进程；真页验收见 scripts/e1625-verify.mjs。
//   🔴 链位自保：入编于 audit-e162-commercial 后、audit-e40-compat 前（e40 恒 len-2；全链 129→130 段）。

import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import vm from 'node:vm';

import { readServerWithCompanion } from './tools/companion_src.mjs'; // 💳 E166.3 后继化：收款/权益段已纯搬家至 billing/（源码文本断言改读拼合视图，断言未动）
const REPO = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => readFileSync(resolve(REPO, p), 'utf8');
const mod = (p) => import(pathToFileURL(resolve(REPO, p)).href);
const count = (s, a) => s.split(a).length - 1;
/** 剥注释后的真值块（项目铁律：判据按真值块计数，避免注释里的字面量造成假阳） */
const stripComments = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/[^\n]*/g, '');

const SERVER = readServerWithCompanion();
const APP = read('web/src/App.tsx');
const WEALTH_PAGE = read('web/src/pages/WealthReportPage.tsx');
const PROMPT = read('lib/resonance/resonancePrompt.mjs');
const PKG = JSON.parse(read('package.json'));
const LANGS = ['zh', 'en', 'fr', 'es', 'th', 'vi'];
const SCENES = ['romance', 'business', 'friendship'];

const K = await mod('lib/commercial/e162Kernel.mjs');
const CE = await mod('web/src/lib/compatSceneEntitlement.mjs');
const CHRON = await mod('web/src/lib/soulChronicleEntitlement.mjs');
const ROM = await mod('lib/resonance/romanceOnceI18n.mjs');
const RP = await mod('lib/resonance/resonancePrompt.mjs');
const LT = await mod('web/src/i18n/legalTerms.mjs');
const SB = await mod('web/src/lib/sandboxTester.mjs');

/* ═══════ 一 · 刀一：$9.99 同对三场景包 × 三场景 single_report 原子解锁 × 禁月/年报映射 ═══════ */
test('E162.5-1 刀一 · bundle 权益片段：三把「签名[#场景]」once 键原子落库 / 月报年报族键零触碰 / 财富域零触碰', () => {
  const g = K.e162GrantPayload('resonance_bundle_3', { comboSig: '1990-01-01|1992-02-02', now: '2026-12-03T00:00:00Z' });
  assert.ok(g, 'bundle 权益片段须存在');
  assert.equal(g.resonance_bundle_3, true);
  assert.equal(g.compatibility_once, true, '须置 compatibility_once 位（三场景 single_report 的布尔位）');
  assert.equal(g._push.resonance_bundle_pairs, '1990-01-01|1992-02-02', '同对名单须记 pairFingerprint');
  assert.deepEqual(g._push.compatibility_once_charts, ['1990-01-01|1992-02-02', '1990-01-01|1992-02-02#business', '1990-01-01|1992-02-02#friendship'], '三场景 once 键＝情爱裸签名＋商道/挚友「sig#scene」');
  // 严禁映射月报 / 年报 / 会员位
  const flat = JSON.stringify(g);
  for (const forbidden of ['monthly', 'yearly', 'pass', 'vip', 'all_pass', 'love_', 'wealth_']) {
    assert.ok(!flat.includes(forbidden), `bundle 权益片段严禁出现「${forbidden}」族键（禁映射月/年报与会员位）`);
  }
  // 合并写：三把 once 键各落一枚；既有键不覆盖；封顶 50 去重
  const m1 = K.e162MergeGrant({ compatibility_once_charts: ['X|Y#business'] }, 'resonance_bundle_3', { comboSig: 'P|Q' });
  assert.deepEqual(m1.plans.compatibility_once_charts, ['X|Y#business', 'P|Q', 'P|Q#business', 'P|Q#friendship']);
  const m2 = K.e162MergeGrant(m1.plans, 'resonance_bundle_3', { comboSig: 'P|Q' });
  assert.deepEqual(m2.plans.compatibility_once_charts, m1.plans.compatibility_once_charts, '重复兑付幂等（去重）');
  assert.deepEqual(m2.plans.resonance_bundle_pairs, ['P|Q']);
});

test('E162.5-2 刀一 · 判权（✦ E181 后继化）：三场景 once 全放行 method=resonance_bundle_3；月报 / 年报 / 财富域一律 ENTITLEMENT_REQUIRED', () => {
  const plans = K.e162MergeGrant({}, 'resonance_bundle_3', { comboSig: 'P|Q' }).plans;
  for (const scene of SCENES) {
    const r = K.e162ReportAccess({ module: 'compat', kind: 'once', comboSig: 'P|Q', scene, plans, now: '2026-12-03T00:00:00Z' });
    assert.equal(r.ok, true, `scene=${scene} once 须放行`);
    // ✦ E181 后继化：判权优先级反转 ⇒ bundle3 名单先命中，落 once:bundle3(cap=3) 而非 once:compat(cap=1)
    assert.equal(r.method, 'resonance_bundle_3', `scene=${scene} 须走 resonance_bundle_3（三场景包＝一份 cap=3 深报桶）`);
    for (const kind of ['monthly', 'yearly']) {
      const d = K.e162ReportAccess({ module: 'compat', kind, comboSig: 'P|Q', scene, plans, now: '2026-12-03T00:00:00Z' });
      assert.equal(d.ok, false, `scene=${scene} ${kind} 严禁被三场景包放行`);
      assert.equal(d.code, 'ENTITLEMENT_REQUIRED');
    }
  }
  // 他对不沾光
  const other = K.e162ReportAccess({ module: 'compat', kind: 'once', comboSig: 'A|B', scene: 'romance', plans, now: '2026-12-03T00:00:00Z' });
  assert.equal(other.ok, false, '三场景包只对本对生效');
  // 财富域零沾光
  const w = K.e162ReportAccess({ module: 'wealth', kind: 'once', chartSig: 'P|Q', plans, now: '2026-12-03T00:00:00Z' });
  assert.equal(w.ok, false, '三场景包严禁放行财富域');
  // 仅名单位（兼容旧档：只有 resonance_bundle_pairs 无 once 键）⇒ once 走 resonance_bundle_3，月/年报仍拒
  const legacy = { resonance_bundle_pairs: ['P|Q'] };
  assert.equal(K.e162ReportAccess({ module: 'compat', kind: 'once', comboSig: 'P|Q', scene: 'friendship', plans: legacy }).method, 'resonance_bundle_3');
  assert.equal(K.e162ReportAccess({ module: 'compat', kind: 'yearly', comboSig: 'P|Q', scene: 'friendship', plans: legacy }).ok, false);
});

test('E162.5-3 刀一 · 前端会话解锁：markSessionBundleUnlocked 三场景同时解锁；月/年报归档槽零触碰；App.tsx 三处付讫回跳接线', () => {
  assert.equal(typeof CE.markSessionBundleUnlocked, 'function');
  const mk = () => { const m = new Map(); return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k), _m: m }; };
  const st = mk();
  st.setItem('ks_e158_report_archive_business', JSON.stringify({ scene: 'business', insight: 'X' }));
  const before = new Map(st._m);
  assert.equal(CE.markSessionBundleUnlocked(st), true);
  for (const scene of SCENES) assert.equal(CE.sessionSceneUnlocked(st, scene), true, `scene=${scene} 须会话解锁`);
  // 只写会话解锁键（＋情爱旧键）；其余键（归档槽 / 月年报凭证）逐字节不变
  for (const [k, v] of before) assert.equal(st.getItem(k), v, `bundle 解锁严禁触碰键 ${k}`);
  const touched = [...st._m.keys()].filter((k) => !before.has(k));
  assert.ok(touched.length <= 2, `bundle 解锁只应写会话场景键＋情爱旧键（实写 ${touched.join(',')}）`);
  assert.ok(!touched.some((k) => /archive|monthly|yearly|almanac/.test(k)), '严禁写月报 / 年报归档槽');
  // App.tsx：三处付讫回跳点均先单场景解锁、再按 resonance_bundle_3 原子三场景解锁
  //   🔴 真页实锤根因（E162.5 验收）：onGranted 闭包曾捕获「唤起时 plan」（compatibility_once），忽略收银台四档切换回传的
  //   实际模拟档位 ⇒ 服务端按三场景包落库、前端只标记购买场景（商道/挚友仍见付费墙）。
  //   治法：登录态 handlePurchaseWithToken ＋ 匿名 E99 链两处 onGranted 改收形参 _e1625GrantedPlan ⇒ _gPlan，判据一律用 _gPlan。
   //   🔴 后继化（E163.7 刀一，2026-12-06）：匿名 E99 链随「全档位支付前强制登录门」整体退役，仅存登录态一处。
  assert.equal(count(APP, "markSessionBundleUnlocked(sessionStorage); } catch { /* noop */ }"), 2, 'App.tsx 须恰两处 bundle 会话解锁接线');   // 🔴 后继化（E163.7 刀一，2026-12-06）：匿名 E99 链 onGranted 整体退役（未登录先弹登录门）⇒ 3→2
  assert.equal(count(APP, "if (_gPlan === 'resonance_bundle_3') markSessionBundleUnlocked(sessionStorage);"), 1, '可切档的付讫回跳点须按 _gPlan（实际模拟档位）判 bundle');   // 🔴 后继化（E163.7 刀一）：匿名链退役 ⇒ 2→1
  assert.equal(count(APP, "if (plan === 'resonance_bundle_3') markSessionBundleUnlocked(sessionStorage);"), 1, '月/年报旧档回跳点（不可切四档）沿 plan');
  assert.equal(count(APP, "onGranted: (_e1625GrantedPlan?: string) => {"), 1, 'onGranted 须收「收银台回传的实际模拟档位」形参');   // 🔴 后继化（E163.7 刀一）：匿名链退役 ⇒ 2→1
  assert.equal(count(APP, "const _gPlan = (typeof _e1625GrantedPlan === 'string' && _e1625GrantedPlan) ? _e1625GrantedPlan : plan;"), 1, '_gPlan 派生须恰一处（回传优先，缺省沿唤起时 plan）');   // 🔴 后继化（E163.7 刀一）：匿名链退役 ⇒ 2→1
  for (const m of APP.matchAll(/onGranted: \(_e1625GrantedPlan\?: string\) => \{/g)) {
    const win = APP.slice(m.index, m.index + 1500);
    const rel = win.indexOf('window.location.reload();');
    assert.ok(rel > 0, 'onGranted 窗口须以 reload 收尾');
    const body = win.slice(0, rel);
    assert.ok(body.includes("const _gPlan = (typeof _e1625GrantedPlan === 'string' && _e1625GrantedPlan) ? _e1625GrantedPlan : plan;"), 'onGranted 须先派生 _gPlan');
    assert.ok(body.includes("if (_gPlan === 'resonance_bundle_3') markSessionBundleUnlocked(sessionStorage);"), 'onGranted 须按 _gPlan 落三场景会话解锁');
    assert.ok(!/\bplan === 'resonance_bundle_3'/.test(body), 'onGranted 窗口严禁再按唤起时 plan 判 bundle（根因回归锁）');
    assert.ok(!/\bplan === '(compatibility_once|compatibility_monthly_report|compatibility_yearly_report)'/.test(body), 'onGranted 窗口的档位判据须一律用 _gPlan');
  }
  // 🔴 真页实锤根因二（E162.5 Y 段）：checkPaidStatus 的 isCompatibilityPaid 只认 once/monthly/yearly 旧键名单
  //   ⇒ 新 SKU 会员（VIP 年卡 / 月卡）在 /result 新盘仍见付费墙且零自动生成。
  //   治法：会员档在期（e162TierOf ≠ free）⇒ once 必放行，且须先于旧键名单判据（窗口首判）。
  const cpAt = APP.indexOf('const isCompatibilityPaid = (() => {');
  assert.ok(cpAt > 0, 'isCompatibilityPaid 判据须在位');
  const cpWin = APP.slice(cpAt, cpAt + 1200);
  const cpTier = cpWin.indexOf("if (e162TierOf(planMap) !== 'free') return true;");
  assert.ok(cpTier > 0, 'isCompatibilityPaid 须按会员档（e162TierOf）放行新 SKU 会员（VIP 年卡 / 月卡）');
  assert.ok(cpTier < cpWin.indexOf('planMap.compatibility_free_coupon'), '会员档判定须先于旧键名单判据（窗口首判）');
  assert.equal(count(APP, "if (e162TierOf(planMap) !== 'free') return true;"), 1, '会员档放行判据须恰一处');
  // 服务端同口径：会员档 once 必放行（VIP 全通；月卡 once/monthly 放行、年报拒）
  assert.equal(K.e162ReportAccess({ module: 'compat', kind: 'once', comboSig: 'A|B', scene: 'business', plans: { kindred_vip_annual: true, kindred_vip_annual_expires_at: '2099-01-01T00:00:00Z' }, now: '2026-12-03T00:00:00Z' }).ok, true);
  assert.equal(K.e162ReportAccess({ module: 'compat', kind: 'once', comboSig: 'A|B', scene: 'business', plans: { kindred_pass_monthly: true, kindred_pass_monthly_expires_at: '2099-01-01T00:00:00Z' }, now: '2026-12-03T00:00:00Z' }).ok, true);
  assert.equal(K.e162ReportAccess({ module: 'compat', kind: 'once', comboSig: 'A|B', scene: 'business', plans: { kindred_vip_annual: true, kindred_vip_annual_expires_at: '2020-01-01T00:00:00Z' }, now: '2026-12-03T00:00:00Z' }).ok, false, '过期 VIP 不得放行');
  const single = count(APP, 'markSessionSceneUnlocked(sessionStorage');
  assert.ok(single >= 3, `单场景解锁接线应 ≥3（实为 ${single}）`);
  for (const m of APP.matchAll(/try \{ if \((?:_gPlan|plan) === 'resonance_bundle_3'\) markSessionBundleUnlocked\(sessionStorage\); \} catch/g)) {
    const win = APP.slice(Math.max(0, m.index - 600), m.index);
    assert.ok(win.includes('markSessionSceneUnlocked(sessionStorage'), 'bundle 解锁须紧随单场景解锁之后（同付讫回跳点）');
  }
  assert.ok(APP.includes('markSessionBundleUnlocked,') || /import \{[^}]*markSessionBundleUnlocked[^}]*\} from '\.\/lib\/compatSceneEntitlement\.mjs'/.test(APP), 'App.tsx 须导入 markSessionBundleUnlocked');
  // 回跳后三场景撤付费墙零点击自动生成：bundle 解锁须先于会话解锁读取（三处接线均位于 effect / 回跳处理器内）
  assert.ok(APP.indexOf('markSessionBundleUnlocked(sessionStorage)') > APP.indexOf('markSessionSceneUnlocked(sessionStorage'), 'bundle 解锁须在单场景解锁之后接线');
});

/* ═══════ 二 · 刀二：财富页 basic 快通道 × 按盘持久化 × 生日提示条 ═══════ */
test('E162.5-4 刀二 · 服务端 /api/wealth-oracle basic=true 快通道：先于任何 402 权益闸，零缓存零 LLM 即返四卡', () => {
  const routeAt = SERVER.indexOf("app.post('/api/wealth-oracle'");
  assert.ok(routeAt > 0, '须有 /api/wealth-oracle 路由');
  const nextRoute = SERVER.indexOf("\napp.", routeAt + 10);
  const handler = SERVER.slice(routeAt, nextRoute > 0 ? nextRoute : undefined);
  const basicAt = handler.indexOf('if (req.body && req.body.basic === true) {');
  assert.ok(basicAt > 0, 'handler 内须有 basic===true 快通道分支');
  const ret = "return res.json({ success: true, birthDate, lang, data: _e1625Basic, insight: '', preview: true, basic: true, referrer: 'standalone' });";
  assert.ok(handler.includes(ret), '快通道回执字面量须逐字在位（insight 空 ⇒ 不触发深报语义）');
  // 后继化（财富密码撞文案根治）：快通道数据须经 _wealthMetaWithInsights ＝ buildWealthMetaFull ＋ 命盘指纹释义 insights；本地星历即时算不变
  const basicSlice = handler.slice(basicAt, basicAt + 900);
  assert.ok(basicSlice.includes("_wealthMetaWithInsights(birthDate, lang, birthTime, lat, lon, tz, 'monthly')"), '快通道数据须经 _wealthMetaWithInsights（含出生时间/经纬度/时区完整命盘指纹）');
  assert.ok(!basicSlice.includes('buildWealthMetaFull(birthDate, lang).result.data'), '快通道不得再裸取 buildWealthMetaFull（释义须随命盘差异化）');
  // 快通道之前不得出现 402 / 权益闸 / LLM 调用
  const before = stripComments(handler.slice(0, basicAt));
  for (const forbidden of ['status(402)', 'e162ReportAccess', 'e162ReportAccessFor', 'callAI', 'generateText', 'ENTITLEMENT_REQUIRED', 'wealthEntitledFor', 'e162_quota_consume']) {
    assert.ok(!before.includes(forbidden), `快通道之前严禁出现「${forbidden}」（基础四卡零权益闸）`);
  }
  // 快通道之后确有权益闸（真实生成链未废）
  const after = stripComments(handler.slice(basicAt));
  assert.ok(/status\(402\)|ENTITLEMENT_REQUIRED|e162ReportAccess/.test(after), '真实生成链的权益闸须保留');
});

test('E162.5-5 刀二 · 前端：basic 预载先落四卡 / $4.99 按盘持久化闸 / 生日提示条六语 / r11u 请求体契约零污染', () => {
  assert.ok(WEALTH_PAGE.includes('const loadWealthBasicPreview = (birth: string, lang: string) => {'), '须定义 loadWealthBasicPreview');
  assert.equal(count(WEALTH_PAGE, 'try { loadWealthBasicPreview(birth, lang); } catch (_) { /* 快通道失败不断链 */ }'), 2, 'checkAuthAndLoad 与 loadWealthData 两条挂载路径均须先发 basic 预载');
  const fn = WEALTH_PAGE.slice(WEALTH_PAGE.indexOf('const loadWealthBasicPreview'), WEALTH_PAGE.indexOf('const loadWealthBasicPreview') + 2200);
  assert.ok(fn.includes("basic: true"), 'basic 请求体须带 basic:true');
  assert.ok(fn.includes("reportType: 'oracle'") && fn.includes("referrer: 'standalone'"), 'basic 请求沿独立财富页口径');
  assert.ok(fn.includes('..._bp, birthDate: birth'), 'basic 请求体须用 ..._bp 展开（r11u 契约：birthTime: _bp.birthTime 恰 4 处）');
  assert.equal(count(stripComments(WEALTH_PAGE), 'birthTime: _bp.birthTime'), 4, '请求体 _bp 直读须恰 4 处（r11u 钉死；E162.5 后继化零污染）');
  // 按盘持久化闸：$4.99 once 名单按签名命中 ⇒ 新会话仍解锁（不再只认会话态）
  assert.ok(WEALTH_PAGE.includes('const _e1625Persisted = !_upgradeGreen && (_e182MemberActive || wealthOnceChartListed(rawPlans, _e131Sig));'), '按盘持久化闸字面量须在位'); // ✦ E186：对齐 E182（会员档同样免 tester 会话闸；按盘名单与绿道互斥语义不变）
  assert.ok(WEALTH_PAGE.includes('if (isWealthPaid && (!_e138TesterGate || _e1625Persisted))'), '已付且名单命中 ⇒ 放行（跨标签 / 浏览器 / 重登保持）');
  assert.ok(/import \{[^}]*wealthOnceChartListed[^}]*\} from/.test(WEALTH_PAGE), '须导入 wealthOnceChartListed');
  // 生日提示条：六语字典＋testid＋档案生日来源
  const dictAt = WEALTH_PAGE.indexOf('export const E1625_BIRTH_MISMATCH = Object.freeze({');
  assert.ok(dictAt > 0, '须导出 E1625_BIRTH_MISMATCH 六语字典');
  const dict = WEALTH_PAGE.slice(dictAt, WEALTH_PAGE.indexOf('});', dictAt));
  for (const l of LANGS) assert.ok(new RegExp('\\b' + l + ':\\s*[\'"`]').test(dict), `E1625_BIRTH_MISMATCH 缺 ${l}`);
  assert.ok(WEALTH_PAGE.includes('data-testid="e1625-birth-mismatch-hint"'), '生日提示条须有 testid');
  assert.ok(WEALTH_PAGE.includes("birth_date") && WEALTH_PAGE.includes('profileBirthDate'), '档案生日须取自 user_profiles.birth_date');
  const hintAt = WEALTH_PAGE.indexOf('data-testid="e1625-birth-mismatch-hint"');
  const hintWin = WEALTH_PAGE.slice(Math.max(0, hintAt - 900), hintAt);
  assert.ok(/profileBirthDate/.test(hintWin) && /birth(_date)?\s*!==\s*profileBirthDate|profileBirthDate\s*!==/.test(hintWin), '提示条仅在「输入生日 ≠ 档案生日」时渲染');
});

/* ═══════ 三 · 刀三：退款政策六语对齐新四档 ═══════ */
test('E162.5-6 刀三 · 退款政策六语：新四档价签全在位 / 旧价签零残留 / ACL 与取消规则在位', () => {
  const H = { zh: '退款政策', en: 'Refund Policy', fr: 'remboursement', es: 'reembolso', th: 'การคืนเงิน', vi: 'Hoàn tiền' };
  const OLD = ['1.99', '1,99', '2.99', '2,99', '29.99', '29,99', '99.99', '99,99'];
  const CANCEL = /取消|cancel|r[ée]sili|ยกเลิก|hủy|hủy đăng ký/i;
  const ACL = /ACL|Australian Consumer Law|droit[s]?(?: de| du| d')? ?la consommation|Droits? des consommateurs australiens|derechos? del consumidor australian|loi sur la consommation australienne|ผู้บริโภคออสเตรเลีย|ข้อกฎหมายคุ้มครองผู้บริโภค|người tiêu dùng Úc|Luật Bảo vệ Người tiêu dùng Úc/i;
  for (const lang of LANGS) {
    const terms = LT.getLegalTermsDoc('terms', lang);
    const sec = terms.sections.find((s) => s.h.includes(H[lang]));
    assert.ok(sec, `terms[${lang}] 须有退款政策节`);
    const p = sec.p;
    const comma = lang === 'fr' || lang === 'es';
    const want = comma ? ['$4,99', '$9,99', '$19,99', '$119,99'] : ['$4.99', '$9.99', '$19.99', '$119.99'];
    for (const a of want) assert.ok(p.includes(a), `terms[${lang}] 退款政策缺新价签 ${a}`);
    for (const o of OLD) assert.ok(!p.includes(o), `terms[${lang}] 退款政策残留旧价签 ${o}`);
    assert.ok(CANCEL.test(p), `terms[${lang}] 退款政策须含取消规则`);
    assert.ok(ACL.test(p), `terms[${lang}] 退款政策须含 ACL 消费者法权利保留句`);
    assert.ok(p.includes('support@kindredsouls.online'), `terms[${lang}] 退款政策须含支付联系句`);
    // fr/es 价签「前置 $＋小数逗号」（E162 同形）：禁「9,99 $」后置形与「$9.99」点小数形
    if (comma) assert.ok(!/\$\d+\.\d{2}/.test(p), `terms[${lang}] 禁点小数价签（须小数逗号）`);
  }
});

/* ═══════ 四 · 刀四：年鉴认新 SKU × 沙盒一键重置 ═══════ */
test('E162.5-7 刀四 · 灵魂成长年鉴权益：VIP 年卡 ⇒ 双模块；月卡连续满 6 月 ⇒ 双模块（E171.2 校准）；旧键只读兼容不废', () => {
  const future = new Date(Date.now() + 30 * 86400000).toISOString();
  const past = new Date(Date.now() - 30 * 86400000).toISOString();
  assert.deepEqual(CHRON.chronicleEntitlementFor({ kindred_vip_annual: true, kindred_vip_annual_expires_at: future }), { romance: true, wealth: true, basis: 'kindred_vip_annual' });
  // 🛠️ E171.2（主公军令 2026-12-17）：月卡「即放行姻缘模块」退役——纳入与旧月订同等的
  //   「连续订阅满 6 个月」累计规则：未满（含首月）保持锁定；满 6 个月 ⇒ 双模块。
  //   （原断言 romance:true/basis:'kindred_pass_monthly' 依 E171.2 军令改写，非削弱：锁定态与满月态双向断言。）
  assert.deepEqual(CHRON.chronicleEntitlementFor({ kindred_pass_monthly: true, kindred_pass_monthly_expires_at: future }), { romance: false, wealth: false, basis: null });
  assert.deepEqual(
    CHRON.chronicleEntitlementFor({ kindred_pass_monthly: true, kindred_pass_monthly_expires_at: future, kindred_pass_monthly_streak: 6 }),
    { romance: true, wealth: true, basis: 'kindred_pass_monthly_streak6' },
  );
  // 过期 ⇒ 不认
  assert.equal(CHRON.chronicleEntitlementFor({ kindred_vip_annual: true, kindred_vip_annual_expires_at: past }).basis, null);
  assert.equal(CHRON.chronicleEntitlementFor({ kindred_pass_monthly: true, kindred_pass_monthly_expires_at: past }).basis, null);
  // 旧键只读兼容
  assert.equal(CHRON.chronicleEntitlementFor({ all_pass_yearly: true }).basis, 'all_pass_yearly');
  assert.equal(CHRON.chronicleEntitlementFor({ wealth_yearly_report: true }).wealth, true);
  assert.deepEqual(CHRON.chronicleEntitlementFor(null), { romance: false, wealth: false, basis: null });
  assert.ok(read('web/src/lib/soulChronicleEntitlement.mjs').includes("import { e162TierOf } from './e162Sku.mjs';"), '年鉴权益须经 e162TierOf 认新 SKU');
});

test('E162.5-8 刀四 · 沙盒「重置全部沙盒测试态」：六语字典 / 一键清会话键＋归档槽＋调 /api/sandbox/reset-purchase / 仅 testerMode 悬浮钮', () => {
  const D = SB.L_SANDBOX_TESTER_RESET_ALL;
  assert.ok(D && typeof D === 'object', 'sandboxTester 须导出 L_SANDBOX_TESTER_RESET_ALL');
  for (const l of LANGS) assert.ok(typeof D[l] === 'string' && D[l].length >= 4, `L_SANDBOX_TESTER_RESET_ALL 缺 ${l}`);
  assert.ok(D.zh.includes('重置全部沙盒测试态'), 'zh 文案须逐字「重置全部沙盒测试态」');
  for (const [name, SRC] of [['App', APP], ['WealthReportPage', WEALTH_PAGE]]) {
    assert.ok(SRC.includes('const sandboxResetAll ='), `${name} 须定义 sandboxResetAll`);
    assert.ok(SRC.includes('data-testid="sandbox-tester-reset-floating"'), `${name} 须有悬浮重置钮 testid`);
    const at = SRC.indexOf('const sandboxResetAll =');
    const body = SRC.slice(at, at + 3200);
    assert.ok(body.includes('resetSandboxSession('), `${name} 重置须先清本地沙盒态`);
    assert.ok(body.includes("/api/sandbox/reset-purchase"), `${name} 重置须调服务端沙盒清库端点`);
    for (const k of ['ROMANCE_SESSION_UNLOCK_KEY', 'clearSessionScenes(sessionStorage)', 'FAMILIAR_LS_KEY', 'sceneArchiveKey(_s)', 'ks_e158_report_archive', 'ks_compat_report_tarot', 'e162ClearDirtyKeys(sessionStorage)', 'e162ClearDirtyKeys(localStorage)']) {
      assert.ok(body.includes(k), `${name} 重置须清会话键 / 归档槽 / 灵宠档 / e162 脏键：${k}`);
    }
    // 悬浮钮仅在 testerMode 渲染
    const btn = SRC.indexOf('data-testid="sandbox-tester-reset-floating"');
    const win = SRC.slice(Math.max(0, btn - 700), btn);
    assert.ok(/testerMode/.test(win), `${name} 悬浮重置钮须受 testerMode 门控（严禁向真实用户呈现）`);
  }
  assert.ok(SERVER.includes("app.post('/api/sandbox/reset-purchase'"), '服务端须有沙盒清库端点');
});

/* ═══════ 五 · 刀五：6 个月走势次月起算 × 塔罗隔离 ═══════ */
test('E162.5-9 刀五 · 情爱 once 深报：时间轴六个月＝次月 1 日起完整 6 个月（跨年正确）/ 契约「AFTER the reading month」/ 缓存升版 v3', () => {
  assert.equal(ROM.ROMANCE_ONCE_CACHE_VER, '|e160|e1615v3', '缓存版本须升 v3（旧「当月起算」缓存定向作废）');
  const lineRx = /const _e1615Months = Array\.from\(\{ length: 6 \}, \(_, i\) => \{[^\n]*?\}\);/;
  const m = SERVER.match(lineRx);
  assert.ok(m, 'server.js 须有 _e1615Months 时间轴生成行');
  const build = new Function('_e1615Now', m[0] + '\nreturn _e1615Months;');
  // 12 月测算 ⇒ 次年 1~6 月；1 月测算 ⇒ 2~7 月；6 月测算 ⇒ 7~12 月
  assert.deepEqual(build(new Date(2026, 11, 3)), ['2027-01', '2027-02', '2027-03', '2027-04', '2027-05', '2027-06']);
  assert.deepEqual(build(new Date(2027, 0, 20)), ['2027-02', '2027-03', '2027-04', '2027-05', '2027-06', '2027-07']);
  assert.deepEqual(build(new Date(2027, 5, 15)), ['2027-07', '2027-08', '2027-09', '2027-10', '2027-11', '2027-12']);
  assert.ok(m[0].includes('.getMonth() + 1 + i'), '月份须从「次月」起算（+1）');
  assert.ok(!/\.getMonth\(\) \+ i, 1\)/.test(m[0]), '严禁回退「当月起算」');
  // 契约：第一章本月余波仅一句过渡；六个月逐月点名；禁第七个月；禁把当月计为第一个月
  const contract = ROM.ROMANCE_ONCE_CONTRACT_EN || read('lib/resonance/romanceOnceI18n.mjs');
  assert.ok(String(contract).includes('begin with the calendar month AFTER the reading month'), '第 3 节契约须锁定「次月起算」');
  assert.ok(String(contract).includes('never count the current month as month one'), '第 3 节契约须禁「当月计为首月」');
  assert.ok(String(contract).includes('never add a seventh month'), '第 3 节契约须禁第七个月');
  assert.ok(SERVER.includes('the next six calendar months starting from NEXT month (the first calendar month after the reading month'), '服务端时间轴行须声明 NEXT month');
});

test('E162.5-10 刀五 · 今日塔罗缓存键＝当日＋本人盘签名＋语种＋场景＋对方生日（对 × 场景 × 日期 隔离）', () => {
  const line = SERVER.split('\n').find((l) => l.includes('const cacheKey = dayKey') && l.includes('tarotScene'));
  assert.ok(line, '今日塔罗 cacheKey 行须在位');
  assert.ok(line.includes("dayKey + '|' + chartSig + '|' + lang"), '键须含日期＋本人盘签名＋语种');
  assert.ok(/lang \+ \(tarotScene === 'romance' \? '' : '\|' \+ tarotScene\)/.test(line), '非情爱场景须把 scene 入键');
  assert.ok(line.includes("'|p=' + _e160PartnerBd"), '对方生日须入键（对隔离）');
  // 场景名单：按「签名#场景」
  assert.ok(SERVER.includes("tarotDailyEntitlement(plans, chartSig, now, tarotScene)"), '权益名单须按场景判定');
});

/* ═══════ 六 · 刀六：年报标题 × 场景三四节标题 × 单语一句话规则 × 原型牌串联句只出现一次 ═══════ */
test('E162.5-11 刀六 · 年报第一章六语无「宇宙天机总括」后缀；rule 12 单语一句话规则；rule 13 原型牌只出现一次', () => {
  const chAt = SERVER.indexOf('const _E88_YEARLY_CHAPTERS = Object.freeze({');
  const chBlock = SERVER.slice(chAt, SERVER.indexOf('\n});', chAt));
  assert.ok(chAt > 0, '须有 _E88_YEARLY_CHAPTERS');
  assert.ok(chBlock.includes("'第一章 · 年度双盘星轨总括'"), 'zh 第一章标题须为「第一章 · 年度双盘星轨总括」');
  const truth = stripComments(chBlock);
  assert.ok(!truth.includes('宇宙天机总括'), '第一章标题严禁残留「宇宙天机总括」后缀');
  assert.ok(!/第一章 · 年度双盘星轨总括[:：]/.test(SERVER), '第一章标题后不得再接冒号后缀');
  for (const l of LANGS) assert.ok(new RegExp('\\b' + l + ': Object\\.freeze\\(\\[').test(chBlock), `_E88_YEARLY_CHAPTERS 缺 ${l}`);
  assert.ok(SERVER.includes("'12. [MONOLINGUAL — ONE-LINE RULE, MANDATORY]"), 'rule 12 单语一句话规则须在位');
  assert.ok(SERVER.includes("'13. [TAROT THREAD — EXACTLY ONCE, MANDATORY]"), 'rule 13 原型牌只出现一次规则须在位');
  assert.ok(SERVER.includes('close Chapter 5 with exactly ONE sentence'), 'rule 10 须保留「只写一句」约束');
});

test('E162.5-12 刀六 · _e1625TarotThreadOnce 纯函数：双现只留末次 / 单现与零现逐字节不变 / 幂等；年报终帧唯一接线', () => {
  const start = SERVER.indexOf('function _e1625TarotThreadOnce(text) {');
  assert.ok(start > 0, '须定义 _e1625TarotThreadOnce');
  const end = SERVER.indexOf('\nfunction ', start + 10);
  const src = SERVER.slice(start, end);
  const ctx = {}; vm.createContext(ctx);
  vm.runInContext(src + '\nthis.fn = _e1625TarotThreadOnce;', ctx);
  const fn = ctx.fn;
  const zh = (card) => `你们的年度灵魂原型牌【${card}】，将为每一次流月指引注入贯穿全年的精神主轴。`;
  const en = (card) => `Your annual soul-archetype card ${card} is the spiritual axis that threads every monthly guidance into one year-long growth.`;
  // 双现 ⇒ 只留末次
  const twice = `第二章\n${zh('星星')}\n正文。\n\n第五章\n${zh('星星')}\n✦ SOUL OS`;
  const once = fn(twice);
  assert.equal(once.split('年度灵魂原型牌').length - 1, 1, 'zh 双现须去重为一');
  assert.ok(once.includes('第五章\n' + zh('星星')), '须保留末次（第五章收束句位）');
  assert.ok(!once.includes('第二章\n' + zh('星星')), '须剔除首现');
  assert.ok(once.endsWith('✦ SOUL OS'), '签名行须完整保留');
  // 尾段连排两遍
  const dupTail = `尾段\n${zh('月亮')}${zh('月亮')}`;
  assert.equal(fn(dupTail).split('年度灵魂原型牌').length - 1, 1, '连排两遍须去重为一');
  // 单现 / 零现 ⇒ 逐字节不变
  assert.equal(fn(`第五章\n${zh('太阳')}`), `第五章\n${zh('太阳')}`);
  assert.equal(fn('全文无原型牌句。'), '全文无原型牌句。');
  assert.equal(fn(''), '');
  assert.equal(fn(null), null);
  assert.equal(fn(undefined), undefined);
  // en 双现
  const enTwice = `Chapter 2\n${en('The Star')}\nBody.\n\nChapter 5\n${en('The Star')}`;
  assert.equal(fn(enTwice).split('soul-archetype card').length - 1, 1, 'en 双现须去重为一');
  // 幂等
  assert.equal(fn(once), once);
  // 纯函数：不触碰非目标句
  assert.equal(fn('星星 牌面解读：流月指引。'), '星星 牌面解读：流月指引。');
  // 终帧唯一接线（年报；非流式与流式同一收口点）
  assert.equal(count(SERVER, "if (reportType === 'yearly') insight = _e1625TarotThreadOnce(insight);"), 1, '年报终帧须恰一处接线');
  assert.equal(count(SERVER, '_e1625TarotThreadOnce('), 2, '定义＋调用各一（禁重复接线）');
});

test('E162.5-13 刀六 · 商道 / 挚友年报第三章第四节小标题：六语逐字钦定「同盟（挚友）羁绊与共同成长」；情爱年报 overlay 为空', () => {
  const S4 = RP.SCENE_YEARLY_CH3_S4;
  assert.ok(S4 && S4.business && S4.friendship, '须导出 SCENE_YEARLY_CH3_S4 字典');
  const PREFIX = '[ANNUAL CHAPTER 3 — FIXED SUB-HEADING, MANDATORY] The fourth sub-section of Chapter 3 must carry exactly this heading, copied character-for-character with no numbering prefix: ';
  for (const [scene, zhTitle, thTitle] of [['business', '同盟羁绊与共同成长', 'สายสัมพันธ์พันธมิตรและการเติบโตร่วมกัน'], ['friendship', '挚友羁绊与共同成长', 'สายสัมพันธ์มิตรแท้และการเติบโตร่วมกัน']]) {
    assert.equal(S4[scene].zh, zhTitle, `${scene} zh 标题须逐字`);
    assert.equal(S4[scene].th, thTitle, `${scene} th 标题须逐字`);
    for (const locale of LANGS) {
      assert.ok(typeof S4[scene][locale] === 'string' && S4[scene][locale].length >= 4, `SCENE_YEARLY_CH3_S4[${scene}] 缺 ${locale}`);
      const o = RP.buildSceneOverlay({ scene, locale, reportType: 'yearly' });
      assert.ok(typeof o === 'string' && o.length > 20, `${scene}/${locale} 年报 overlay 须非空`);
      const lines = o.split('\n').filter((l) => l.startsWith(PREFIX));
      assert.equal(lines.length, 1, `${scene}/${locale} 第四节钦定标题行须恰一（实为 ${lines.length}）`);
      assert.equal(lines[0], PREFIX + S4[scene][locale], `${scene}/${locale} 钦定标题须逐字＝字典[${locale}]`);
      // 单语纯净：非 zh 语种标题禁 CJK；全语种禁情爱向字眼；零编号前缀
      if (locale !== 'zh') assert.ok(!/[\u4e00-\u9fff]/.test(lines[0]), `${scene}/${locale} 标题禁中文串入`);
      assert.ok(!/缘分羁绊|姻缘|恋人|intimacy|attraction|lãng mạn/i.test(lines[0]), `${scene}/${locale} 第四节标题禁情爱向字眼`);
      assert.ok(!/^\s*(④|4[.、)]|[四4])\s*[.、:：]/.test(lines[0].slice(PREFIX.length)), '标题须零编号前缀');
      // 仅年报生效：once / monthly overlay 不得带年报第四节钦定行
      for (const rt of ['once', 'monthly']) {
        assert.ok(!RP.buildSceneOverlay({ scene, locale, reportType: rt }).includes('[ANNUAL CHAPTER 3 — FIXED SUB-HEADING'), `${rt} overlay 不得混入年报第四节钦定行`);
      }
    }
  }
  assert.ok(PROMPT.includes("business: Object.freeze({ zh: '同盟羁绊与共同成长'"), '商道 zh 标题字典须在位');
  assert.ok(PROMPT.includes("friendship: Object.freeze({ zh: '挚友羁绊与共同成长'"), '挚友 zh 标题字典须在位');
  assert.ok(!PROMPT.includes('缘分羁绊与共同成长'), '禁残留情爱语系「缘分羁绊与共同成长」');
  assert.equal(S4.romance, undefined, '情爱年报不设场景钦定（overlay 为空）');
  assert.equal(RP.buildSceneOverlay({ scene: 'romance', locale: 'zh', reportType: 'yearly' }), '', '情爱年报 overlay 须为空');
});

/* ═══════ 七 · 链位自保 ═══════ */
test('E162.5-14 链位自保：入编于 audit-e162-commercial 后、audit-e40-compat 前（e40 恒 len-2；全链 130 段）', () => {
  const segs = String(PKG.scripts['test:astro']).split('&&').map((x) => x.trim()).filter(Boolean);
  assert.equal(segs.length, 134, `链总段数须为 130（E162.5 入编后 129→130；实为 ${segs.length}）`);   // 🔴 后继化（E162.5 入编）：129→130   // 🔴 后继化（E163 入编）：130→131   // 🔴 后继化（E163.5 入编）：131→132   // 🔴 后继化（E164 入编）：132→133   // 🔴 后继化（E165 入编，主公军令 2026-12-08）：全链 133→134（e165 居 audit-e164 后、audit-e40 前）
  const i = segs.findIndex((x) => x.includes('audit-e1625-final-closeout'));
  assert.ok(i >= 0, 'e1625 须入编 test:astro');
  assert.ok(segs[i].startsWith('node --test test/audit-e1625-final-closeout.test.mjs'), 'e1625 须独立成段');
  assert.ok(segs[i - 1].includes('audit-e162-commercial'), 'e1625 须紧随 e162 之后');
  assert.ok(segs[i + 1].includes('audit-e163-chat-intellect') && segs[i + 2].includes('audit-e1635-locale-lock') && segs[i + 3].includes('audit-e164-companion') && segs[i + 4].includes('audit-e165-ritual-engine') && segs[i + 5].includes('audit-e40-compat'), 'e1625 后继为 e163、e1635、e164、e165 再 e40（🔴 后继化 E163 / E163.5 入编；🔴 后继化 E164 入编：e40 顺移至 i+4）');
  assert.ok(segs[segs.length - 2].includes('audit-e40-compat'), 'e40-compat 恒 len-2 被破');
  assert.ok(segs[segs.length - 1].includes('audit_v492_peak_window'), 'python 终段恒 len-1 被破');
});

test('E162.5-15 会员位识别（真页 Y/F 实锤根因）：新 SKU 会员（VIP 年卡 / 全站月卡）在旧判权函数中不再被当陌生人 —— 防重复扣款安全网 ＋ 缘分 once 会话桥 ＋ 财富整页门', async () => {
  const vm = await import('node:vm');
  // ① 服务端 planHasAccess（VM 抽取）：VIP 覆盖全档；月卡覆盖 once 族＋月报、不覆盖年报；过期 / 非会员零变
  const pha = SERVER.slice(SERVER.indexOf('function planHasAccess('), SERVER.indexOf('// ── 财富权益（纯函数'));
  assert.ok(pha.length > 200, 'planHasAccess 源须可抽取');
  const ctx = { e162TierOf: K.e162TierOf }; vm.createContext(ctx);
  vm.runInContext(pha + '\nthis.fn = planHasAccess;', ctx);
  const NOW = new Date('2026-12-03T00:00:00Z');
  const vip = { kindred_vip_annual: true, kindred_vip_annual_expires_at: '2027-12-03T00:00:00Z' };
  const pass = { kindred_pass_monthly: true, kindred_pass_monthly_expires_at: '2027-01-01T00:00:00Z' };
  for (const t of ['compatibility_once', 'wealth_once', 'tarot_daily_once', 'compatibility_monthly_report', 'compatibility_yearly_report', 'wealth_monthly_report', 'wealth_yearly_report']) {
    assert.equal(ctx.fn(vip, t, NOW), true, `VIP 须覆盖 ${t}`);
  }
  for (const t of ['compatibility_once', 'wealth_once', 'tarot_daily_once', 'compatibility_monthly_report', 'wealth_monthly_report']) {
    assert.equal(ctx.fn(pass, t, NOW), true, `月卡须覆盖 ${t}`);
  }
  assert.equal(ctx.fn(pass, 'compatibility_yearly_report', NOW), false, '月卡不覆盖年报（年报购买键直呼 VIP，属合法新单）');
  assert.equal(ctx.fn(pass, 'wealth_yearly_report', NOW), false, '月卡不覆盖财富年报');
  assert.equal(ctx.fn({ kindred_vip_annual: true, kindred_vip_annual_expires_at: '2020-01-01T00:00:00Z' }, 'compatibility_once', NOW), false, '过期 VIP 零放行');
  assert.equal(ctx.fn({ compatibility_once: true }, 'wealth_once', NOW), false, '非会员零变：单档不串');
  // ② 服务端 wealthAllPassActive（换盘重购放行判据引用）：新会员位计入有效全通
  const wapa = SERVER.slice(SERVER.indexOf('function wealthAllPassActive('), SERVER.indexOf('function compatOnceComboListed(') > 0 ? SERVER.indexOf('function compatOnceComboListed(') : SERVER.indexOf('function wealthAllPassActive(') + 900);
  assert.ok(wapa.includes("_e1625T === 'vip_annual' || _e1625T === 'pass_monthly'"), '服务端 wealthAllPassActive 须计入新会员位');
  const ctx2 = { e162TierOf: K.e162TierOf }; vm.createContext(ctx2);
  vm.runInContext(wapa + '\nthis.fn = wealthAllPassActive;', ctx2);
  assert.equal(ctx2.fn(vip, NOW), true, 'VIP ⇒ 有效全通');
  assert.equal(ctx2.fn(pass, NOW), true, '月卡 ⇒ 有效全通');
  assert.equal(ctx2.fn({}, NOW), false, '非会员 ⇒ 非全通');
  assert.equal(ctx2.fn({ all_pass_yearly: true }, NOW), true, '旧位历史在场探针零变');
  // ③ 前端 wealthChartSig.wealthAllPassActive 同口径
  const WCS = await mod('web/src/lib/wealthChartSig.mjs');
  assert.equal(WCS.wealthAllPassActive(vip, NOW.getTime()), true, '前端 VIP ⇒ 有效全通');
  assert.equal(WCS.wealthAllPassActive(pass, NOW.getTime()), true, '前端 月卡 ⇒ 有效全通');
  assert.equal(WCS.wealthAllPassActive({ kindred_pass_monthly: true, kindred_pass_monthly_expires_at: '2020-01-01T00:00:00Z' }, NOW.getTime()), false, '过期月卡 ⇒ 非全通');
  assert.equal(WCS.wealthAllPassActive({ wealth_once: true }, NOW.getTime()), false, '单档 ⇒ 非全通');
  // ④ App.tsx：会员档 ⇒ 当次会话视作已解锁（紧随 E161 直读存储判据之后；非会员零变）
  const suAt = APP.indexOf('const sessionUnlocked = (');
  assert.ok(suAt > 0, 'sessionUnlocked 判据须在位');
  const suWin = APP.slice(suAt, suAt + 900);
  const suRel = suWin.indexOf('return sessionSceneUnlocked(sessionStorage, e156Scene); } catch { return false; } })()');
  const suBridge = suWin.indexOf("|| (e162TierOf(paidPlansLocal || {}) !== 'free');");
  assert.ok(suRel > 0 && suBridge > suRel, '会员会话桥须紧随直读存储判据之后');
  assert.equal(count(APP, "|| (e162TierOf(paidPlansLocal || {}) !== 'free');"), 1, '会员会话桥须恰一处');
});
