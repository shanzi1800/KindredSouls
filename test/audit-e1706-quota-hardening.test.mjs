/**
 * ╔════════════════════════════════════════════════════════════════════════════════════╗
 * ║  audit-e1706-quota-hardening —— 商业闸门加固军令（主公 2026-12-15）                          ║
 * ║  ① VIP 配额扶正 × ② 一次性档不跨月刷新 × ③ 轻量档锁死快通道 × ④ 轻量桶漏计数 / 缘分年报强锁      ║
 * ║  ⑤ 三态话术 / 塔罗卡透传 / test-gemini 鉴权                                                    ║
 * ║  入链：e170 段尾；test:fast 同步入编。全 Mock：零真模型、零外网、零 DDL。                       ║
 * ╚════════════════════════════════════════════════════════════════════════════════════╝
 *  纪律：测试输出不含任何 Key / Token / 连接串；子进程环境一律哨兵值；Supabase 配置显式清空（产线禁写）。
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

import {
  E162_QUOTA_MATRIX, e162QuotaGate, e162ChatRoute, e162CycleKeys, e162CompatAnnualScope, e162OnceChatKey, createMemoryLedgerStore,
} from '../lib/commercial/e162Quota.mjs';
import { E162_I18N_KEYS, E162_I18N_LOCALES, e162T } from '../lib/i18n/e162I18n.mjs';
import { e1701PickLane, E1701_FAST_MODEL } from '../web/src/lib/e1701ChatRouting.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');
const SERVER = read('server.js');
const ROUTES = read('companion/routes.mjs');
const STREAM = read('companion/llmStream.mjs');
const TAROT = read('web/src/components/TarotDailyCard.tsx');
const APP = read('web/src/App.tsx');

const todayKey = (d) => new Date(d).toISOString().slice(0, 10);
const dayRow = (pro, lite, d, dailyPro = 25) => ({ chat_pro_turns_used: pro, chat_lite_turns_used: lite, daily_date: todayKey(d), daily_chat_pro_used: dailyPro });

/* ═════════════════ 一 · VIP 配额扶正（消除与月卡倒挂） ═════════════════ */

test('E1706-① VIP 年卡 200/300/500/6000；月卡 180/270/450 不变；VIP 每一维度 ≥ 月卡', () => {
  const V = E162_QUOTA_MATRIX.kindred_vip_annual;
  const P = E162_QUOTA_MATRIX.kindred_pass_monthly;
  assert.deepEqual(
    [V.chat_pro_turns, V.chat_lite_turns, V.chat_total, V.chat_total_yearly, V.chat_pro_turns_yearly],
    [200, 300, 500, 6000, 2400], 'VIP 对话配额须为 200/月 · 300 轻量 · 500 月总 · 6000 年总 · 2400 年');
  assert.equal(V.chat_pro_turns_daily, 25, 'VIP 日限保持 25');
  assert.deepEqual([P.chat_pro_turns, P.chat_lite_turns, P.chat_total], [180, 270, 450], '月卡维持 180/270/450');
  assert.equal(P.chat_pro_turns_daily, 25);
  // 每一维度 VIP ≥ 月卡（付费墙「含月卡全部权益」口径）
  for (const k of ['chat_pro_turns', 'chat_lite_turns', 'chat_total', 'deep_reports', 'deep_reports_daily', 'tarot_draws', 'tarot_draws_daily', 'annual_reports']) {
    assert.ok(V[k] >= P[k], `VIP.${k}=${V[k]} 低于月卡 ${P[k]}（倒挂）`);
  }
  // 月总硬顶 = 主力 + 轻量（账面自洽）
  for (const M of [V, P]) assert.equal(M.chat_total, M.chat_pro_turns + M.chat_lite_turns, '月总硬顶应等于主力＋轻量');
});

/* ═════════════════ 二 · 一次性档位买断：不跨月刷新 ═════════════════ */

test('E1706-② 一次性档位跨自然月保持封顶；新订单标识分配新账本键', async () => {
  const store = createMemoryLedgerStore();
  const dec = new Date('2026-12-20T10:00:00Z');
  const jan = new Date('2027-01-02T10:00:00Z'); // 跨自然月
  // 周期键：固定、不随月份变化；无年行
  // 🔁 后继化 E170.8：一次性单场景按业务域拆键——缺省（姻缘）once:compat；财富 once:wealth
  assert.equal(e162CycleKeys('single_report', dec).monthKey, 'once:compat');
  assert.equal(e162CycleKeys('single_report', jan).monthKey, 'once:compat');
  assert.equal(e162CycleKeys('single_report', jan, null, 'wealth').monthKey, 'once:wealth');
  assert.equal(e162CycleKeys('resonance_bundle_3', jan).monthKey, 'once:bundle3');
  assert.equal(e162CycleKeys('single_report', dec).yearKey, null);
  assert.equal(e162CycleKeys('single_report', dec, 'ord_2').monthKey, 'once:ord_2', '订单标识 ⇒ 新账本键');
  // 会员档仍按自然月 / 年
  assert.deepEqual(e162CycleKeys('kindred_vip_annual', dec), { monthKey: '2026-12', yearKey: 'Y2026' });

  // 单次付费：深报 1 次 ⇒ 跨月后仍封顶
  assert.equal((await e162QuotaGate(store, { userId: 'u1', sku: 'single_report', bucket: 'deep', now: dec })).ok, true);
  const next = await e162QuotaGate(store, { userId: 'u1', sku: 'single_report', bucket: 'deep', now: jan });
  assert.equal(next.ok, false); assert.equal(next.reason, 'MONTH_CAP', '跨月不得刷新（原 YYYY-MM 键漏洞）');
  // 塔罗 1 次 / 对话 10 轮 同理
  assert.equal((await e162QuotaGate(store, { userId: 'u1', sku: 'single_report', bucket: 'tarot', now: dec })).ok, true);
  assert.equal((await e162QuotaGate(store, { userId: 'u1', sku: 'single_report', bucket: 'tarot', now: jan })).ok, false, '塔罗跨月不得刷新');
  for (let i = 0; i < 10; i++) assert.equal((await e162QuotaGate(store, { userId: 'u2', sku: 'single_report', bucket: 'chat_pro', now: dec })).ok, true);
  assert.equal((await e162QuotaGate(store, { userId: 'u2', sku: 'single_report', bucket: 'chat_pro', now: jan })).ok, false, '对话 10 轮跨月不得刷新');
  // 三场景包：深报 3 次
  for (let i = 0; i < 3; i++) assert.equal((await e162QuotaGate(store, { userId: 'u3', sku: 'resonance_bundle_3', bucket: 'deep', now: dec })).ok, true);
  assert.equal((await e162QuotaGate(store, { userId: 'u3', sku: 'resonance_bundle_3', bucket: 'deep', now: jan })).ok, false, '三场景包跨月不得刷新');
  // 新订单标识 ⇒ 新键可用（复购用户不被误锁）
  const re = await e162QuotaGate(store, { userId: 'u1', sku: 'single_report', bucket: 'deep', now: jan, grantId: 'ord_2' });
  assert.equal(re.ok, true, '新订单标识应分配新账本键');
  // 灵宠路由读键同步：一次性档用尽 ⇒ cap（单次用尽话术键）
  // 🔁 后继化 E170.8：对话轮次改走独立对话键 once:single（与报告触顶键 once:compat 分账）；路由层经 e162OnceChatKey 读键
  const routeKey = e162OnceChatKey('single_report');
  assert.match(read('companion/routes.mjs'), /e162OnceChatKey\(_e162Sku\) \|\| e162CycleKeys\(_e162Sku, _e162Now\)\.monthKey/);
  const row = await store.read('u2', routeKey);
  assert.equal(row.chat_pro_turns_used, 10, '对话轮数应落在固定键行');
  const r = e162ChatRoute({ tier: 'free', singleSku: 'single_report', monthRow: row, now: jan });
  assert.equal(r.tier, 'cap'); assert.equal(r.reason, 'SINGLE_HARD_CAP');
  // 🔁 后继化 E170.8：一次性档对话轮次走独立对话键（e162OnceChatKey）；会员档仍走 e162CycleKeys 自然月键
  assert.ok(ROUTES.includes('e162OnceChatKey(_e162Sku) || e162CycleKeys(_e162Sku, _e162Now).monthKey'), '灵宠路由账本读键须随档位');
});

/* ═════════════════ 三 · 轻量档锁死快通道 ═════════════════ */

test('E1706-③ chat_lite 降档轮 100% 快通道（gemini-3.5-flash 微思考 128 · E177 后继化），绝不调度 gemini-4-hydrogen', () => {
  const inputs = [
    { text: '我今天真的很委屈，感觉所有事情都压在我身上，没有人懂我', lang: 'zh' },               // 长句 + 情绪脆弱
    { text: '帮我看看我的本命星盘和上升，还有这周的运势和决策怎么拆', lang: 'zh' },                  // 星盘 / 运势
    { text: 'I feel so lost and overwhelmed tonight, can we talk about my birth chart', lang: 'en' },
  ];
  for (const inp of inputs) {
    const plain = e1701PickLane({ ...inp, mood: 'melancholy', ritual: true });
    assert.equal(plain.lane, 'deep', `对照组（未降档）应为深思：${inp.text.slice(0, 12)}`);
    const lite = e1701PickLane({ ...inp, mood: 'melancholy', ritual: true, forceFastLane: true });
    assert.equal(lite.lane, 'fast', `降档轮须强制快通道：${inp.text.slice(0, 12)}`);
    assert.equal(lite.reason, 'QUOTA_LITE');
    assert.equal(lite.model, E1701_FAST_MODEL);
    assert.equal(E1701_FAST_MODEL, 'gemini-3.5-flash');
    assert.doesNotMatch(String(lite.model), /hydrogen/, '降档轮不得调度 gemini-4-hydrogen');
  }
  // 🔴 后继化 E177（入编 2026-12-27）：快通道从 thinkingBudget:0 升级为微思考 128，
  //    由 E177_FAST_THINKING_BUDGET 常量驱动且可经 FAST_CHAT_THINKING_BUDGET 覆盖；降档轮绝不调度 Hydrogen 的实质红线不变。
  assert.ok(STREAM.includes("const FAMILIAR_CHAT_GEN_CONFIG_FAST = {") && /FAMILIAR_CHAT_GEN_CONFIG_FAST = \{[^\n]*thinkingConfig: \{ thinkingBudget: E177_FAST_THINKING_BUDGET \}/.test(STREAM), '快通道须微思考预算常量驱动');
  assert.ok(STREAM.includes('? Math.floor(n) : 128') && STREAM.includes('process.env.FAST_CHAT_THINKING_BUDGET'), '缺省 128 可环境变量覆盖');
  // 接线：降档标识传入裁决；轻量缺省模型回落 flash 而非旗舰
  assert.ok(ROUTES.includes("forceFastLane: _e162Route.model === 'lite'"), '路由须把 chat_lite 降档标识传入分流核');
  assert.ok(ROUTES.includes("String(process.env.LITE_CHAT_MODEL || 'gemini-3.5-flash').trim()"), 'LITE 未配须回落 gemini-3.5-flash');
  assert.equal(ROUTES.includes('LITE_CHAT_MODEL || _e162ProModel'), false, '轻量档严禁回落旗舰 Hydrogen');
  // DeepSeek 故障兜底保留
  assert.ok(STREAM.includes("model: 'deepseek-chat'"), 'DeepSeek 故障兜底须保留');
});

/* ═════════════════ 四 · 轻量桶漏计数封死 ═════════════════ */

test('E1706-④a 主力日限已满 + 轻量桶耗尽（总轮数未达硬顶）⇒ 硬拦截 quota-soft-cap，零漏计数放行', async () => {
  const now = new Date('2026-12-15T10:00:00Z');
  // 直接构造漏计数边界：主力 25（日限满）、轻量 300（月限满）、合计 325 < 500
  const leak = e162ChatRoute({ tier: 'vip_annual', monthRow: dayRow(25, 300, now), now });
  assert.equal(leak.tier, 'cap'); assert.equal(leak.model, null); assert.equal(leak.reason, 'LITE_EXHAUSTED_DAILY');
  // 主力未达日限且轻量桶未满 ⇒ 仍走主力（对照，不误伤正常用户）
  assert.equal(e162ChatRoute({ tier: 'vip_annual', monthRow: dayRow(10, 299, now, 3), now }).tier, 'pro');
  // 对照：轻量桶未满 ⇒ 仍可降档
  assert.equal(e162ChatRoute({ tier: 'vip_annual', monthRow: dayRow(25, 299, now), now }).tier, 'lite');
  // 月总硬顶：双桶均耗尽（200 + 300 = 500）
  const full = e162ChatRoute({ tier: 'vip_annual', monthRow: dayRow(200, 300, now), now });
  assert.equal(full.tier, 'cap'); assert.equal(full.reason, 'MONTH_TOTAL_CAP');
  const fullP = e162ChatRoute({ tier: 'pass_monthly', monthRow: dayRow(180, 270, now), now });
  assert.equal(fullP.tier, 'cap'); assert.equal(fullP.reason, 'MONTH_TOTAL_CAP', '月卡 450 硬顶');

  // 端到端（内存账本）：把轻量桶真实扣到 300 后，路由必须 cap（而非继续 lite 放行）
  const store = createMemoryLedgerStore();
  for (let i = 0; i < 300; i++) {
    const g = await e162QuotaGate(store, { userId: 'u9', sku: 'kindred_vip_annual', bucket: 'chat_lite', now });
    assert.equal(g.ok, true, `轻量桶第 ${i + 1} 次扣减应成功`);
  }
  const row = await store.read('u9', '2026-12');
  assert.equal(row.chat_lite_turns_used, 300);
  assert.equal((row.chat_pro_turns_used || 0) + row.chat_lite_turns_used, 300, '总轮数未达 500 硬顶');
  const r = e162ChatRoute({ tier: 'vip_annual', monthRow: row, now });
  assert.equal(r.tier, 'pro', '主力日限未满时主力桶仍可用（本例仅扣了轻量桶）');
  // 主力日限打满后 ⇒ 拦截
  for (let i = 0; i < 25; i++) await e162QuotaGate(store, { userId: 'u9', sku: 'kindred_vip_annual', bucket: 'chat_pro', now });
  const row2 = await store.read('u9', '2026-12');
  const r2 = e162ChatRoute({ tier: 'vip_annual', monthRow: row2, now });
  assert.equal(r2.tier, 'cap', '日限满 + 轻量桶满 ⇒ 必须拦截');
  assert.equal(r2.model, null, '拦截态不得给出可调用的模型');
});

/* ═════════════════ 五 · 缘分年报 5 份/年强锁（零 DDL） ═════════════════ */

test('E1706-⑤ VIP 缘分年报第 5 份允许、第 6 份 403 软顶；复读归档不扣次数', async () => {
  const store = createMemoryLedgerStore();
  const now = new Date('2026-12-15T10:00:00Z');
  const scope = e162CompatAnnualScope('kindred_vip_annual', now);
  assert.deepEqual(scope, { key: 'compat-annual:Y2026', limit: 5 }, '独立账本键（自然年）+ 5 份上限');
  assert.equal(e162CompatAnnualScope('kindred_pass_monthly', now), null, '月卡无缘分年报份额（月卡年报走 VIP_ONLY 402，不进此闸）');
  for (let i = 0; i < 5; i++) {
    const g = await e162QuotaGate(store, { userId: 'v1', sku: 'kindred_vip_annual', bucket: 'annual', now, hitCache: false, scope });
    assert.equal(g.ok, true, `第 ${i + 1} 份应允许`); assert.equal(g.deducted, 1);
  }
  const six = await e162QuotaGate(store, { userId: 'v1', sku: 'kindred_vip_annual', bucket: 'annual', now, hitCache: false, scope });
  assert.equal(six.ok, false); assert.equal(six.reason, 'MONTH_CAP'); assert.equal(six.softCapKey, 'quota_report_soft_cap');
  assert.equal(six.deducted, 0);
  // 复读归档：hitCache ⇒ 放行且零扣减
  const replay = await e162QuotaGate(store, { userId: 'v1', sku: 'kindred_vip_annual', bucket: 'annual', now, hitCache: true, scope });
  assert.equal(replay.ok, true); assert.equal(replay.deducted, 0);
  assert.equal((await store.read('v1', 'compat-annual:Y2026')).annual_reports_used, 5, '复读不得扣次数');
  // 不占财富年报的常规 annual 桶
  assert.equal((await store.read('v1', '2026-12') || {}).annual_reports_used, undefined);
  assert.equal((await store.read('v1', 'Y2026') || {}).annual_reports_used, undefined);
  // 失败回滚
  const one = await e162QuotaGate(store, { userId: 'v2', sku: 'kindred_vip_annual', bucket: 'annual', now, scope });
  await one.release();
  assert.equal((await store.read('v2', 'compat-annual:Y2026')).annual_reports_used, 0, '生成失败须回滚');
  // 跨年新份额
  assert.equal((await store.read('v1', 'compat-annual:Y2027'))?.annual_reports_used ?? 0, 0);
  assert.equal(e162CompatAnnualScope('kindred_vip_annual', new Date('2027-01-05T00:00:00Z')).key, 'compat-annual:Y2027');
  // 服务端接线：缘分年报走独立键 + 403 软顶
  const i = SERVER.indexOf("_e162Q = await e162QuotaGuard({", SERVER.indexOf("app.use('/api/ai-advisor'"));
  const seg = SERVER.slice(i, i + 420);
  assert.ok(seg.includes('e162CompatAnnualScope(String(_cEnt.method), new Date())'), '缘分年报未挂 5 份/年 强锁');
  assert.ok(SERVER.slice(i, i + 900).includes("res.status(403).json({ success: false, code: 'E162_QUOTA_SOFT_CAP'"), '第 6 份须 403 E162_QUOTA_SOFT_CAP');
});

/* ═════════════════ 六 · 三态话术 / 塔罗卡透传 / test-gemini 鉴权 / 死文案 ═════════════════ */

test('E1706-⑥a 对话触顶三套六语话术：键在列、互异、零价格数字、零机械客服尾缀', () => {
  const KEYS = ['chat_cap_daily', 'chat_cap_monthly', 'chat_cap_once_exhausted'];
  for (const k of KEYS) assert.ok(E162_I18N_KEYS.includes(k), `i18n 键未登记：${k}`);
  for (const l of E162_I18N_LOCALES) {
    const texts = KEYS.map((k) => e162T(k, l));
    assert.ok(texts.every((t) => t && t.length >= 12), `${l} 有空话术`);
    assert.equal(new Set(texts).size, 3, `${l} 三态话术须互异`);
    for (const t of texts) {
      assert.equal(/\d/.test(t), false, `${l} 话术含数字（零价格数字铁律）：${t}`);
      assert.equal(/还有什么可以帮|请问还有什么需要|How else can I|autre chose|algo más en lo que/i.test(t), false, `${l} 话术含机械客服尾缀`);
    }
  }
  // 简体中文逐字对齐军令
  assert.equal(e162T('chat_cap_daily', 'zh'), '星轨需要片刻沉淀，今日倾谈先告一段落，明日再续长谈。');
  assert.equal(e162T('chat_cap_monthly', 'zh'), '本月星轨倾谈已达圆满上限，下月初将自动焕新，届时再与你深聊。');
  assert.equal(e162T('chat_cap_once_exhausted', 'zh'), '本次专属体验的倾谈轮次已圆满用完；若想随时继续深聊与每日校准，可前往会员方案了解月度通行证。');
  // 路由三态分流
  assert.ok(ROUTES.includes("_e162Route.reason === 'SINGLE_HARD_CAP' ? 'chat_cap_once_exhausted'"), '单次用尽 ⇒ once_exhausted');
  assert.ok(ROUTES.includes("/DAILY/.test(String(_e162Route.reason)) ? 'chat_cap_daily' : 'chat_cap_monthly'"), '日限 ⇒ daily，其余 ⇒ monthly');
  assert.equal(ROUTES.includes("e162T('quota_chat_soft_cap', lang)"), false, '旧单键话术须退役');
});

test('E1706-⑥b 塔罗卡优先渲染服务端限流话术；死文案「无限次解读」已删', () => {
  assert.ok(TAROT.includes("j.code === 'E162_QUOTA_SOFT_CAP' && typeof j.message === 'string'"), '塔罗卡须识别 403 软顶并取服务端话术');
  assert.ok(TAROT.includes('{limitMsg || L_LIMIT[lang] || L_LIMIT.en}'), '服务端话术优先，空则回退日限文案');
  assert.ok(/phase === 'limit'[\s\S]{0,200}overflowWrap: 'anywhere'/.test(TAROT), '限流提示容器须允许任意折行（泰语）');
  assert.equal(APP.includes('无限次解读'), false, '死文案「月 · 无限次解读」须删除');
});

test('E1706-⑥c /api/test-gemini：管理员守卫在首位；匿名请求 401 且零 LLM 出站', async () => {
  assert.ok(SERVER.includes("app.get('/api/test-gemini', e30AdminGuard,"), 'test-gemini 须挂 e30AdminGuard 且置于路由首位');
  const PORT = 39872;
  const LOG = path.join(ROOT, '.e1706-tripwire.log');
  try { fs.unlinkSync(LOG); } catch (_) {}
  const SENTINEL = 'E1706_SENTINEL_NOT_A_REAL_KEY';
  const proc = spawn(process.execPath, ['--import', './test/tools/e1704_tripwire.mjs', 'server.js'], {
    cwd: ROOT,
    env: {
      ...process.env,
      PORT: String(PORT), HOST: '127.0.0.1',
      E1704_TRIPWIRE_LOG: LOG,
      DEEPSEEK_API_KEY: SENTINEL, GEMINI_API_KEY: SENTINEL, GROQ_API_KEY: SENTINEL, GROQ_KEY: SENTINEL,
      SUPABASE_URL: '', SUPABASE_SERVICE_KEY: '', SUPABASE_SERVICE_ROLE_KEY: '', SUPABASE_ANON_KEY: '',
      E1635_LOCK_STORE: 'memory',
    },
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  let out = '';
  proc.stdout.on('data', (d) => { out += d; });
  proc.stderr.on('data', (d) => { out += d; });
  const ready = await new Promise((res) => {
    const hard = setTimeout(() => res(false), 60000);
    const iv = setInterval(() => {
      if (out.includes('Railway server running on port')) { clearInterval(iv); clearTimeout(hard); res(true); }
    }, 150);
    proc.on('exit', () => { clearInterval(iv); clearTimeout(hard); res(false); });
  });
  try {
    assert.ok(ready, 'server.js 未能在 60s 内监听');
    try { fs.unlinkSync(LOG); } catch (_) {}
    const r = await fetch(`http://127.0.0.1:${PORT}/api/test-gemini`);
    assert.ok([401, 403, 404, 410].includes(r.status), `匿名 GET /api/test-gemini 应被拒，实得 ${r.status}`);
    assert.notEqual(r.status, 200, '匿名请求不得 200（防公测后刷爆 Gemini 速率配额）');
    let trip = '';
    try { trip = fs.readFileSync(LOG, 'utf8'); } catch (_) {}
    assert.equal(trip.trim(), '', `匿名探活仍触发 LLM 出站：\n${trip}`);
  } finally {
    proc.kill('SIGTERM');
    await new Promise((r) => { proc.on('exit', r); setTimeout(r, 3000); });
    try { fs.unlinkSync(LOG); } catch (_) {}
  }
});
