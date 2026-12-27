/**
 * ╔════════════════════════════════════════════════════════════════════════════════════╗
 * ║  audit-e167-conversation-polish —— E167 对话首字提速 × 灵宠四项睿智精修 × 密函人称分层 ║
 * ║  主公军令 2026-12-11（与现有段同段入链：e165 段尾，全链 134 段不变）                          ║
 * ╚════════════════════════════════════════════════════════════════════════════════════╝
 *  刀一 首字提速：非天气/非出行轮气象只读内存缓存（行为级：网络永不返回也必须毫秒级解析完）；
 *        感知 Promise.all 并行；SSE 建流头齐备（X-Accel-Buffering:no / no-cache, no-transform / X-No-Compression）＋零 compression 中间件。
 *  刀二 目的地目标日预报：周末/周六/明天 × 目的地 ⇒ 目的地该日 daily 预报（禁出发地实时天气）；「周末」未点明星期 ⇒ 周六＋周日。
 *  刀三 补剂/晚间饮品服用时间：助眠类恒睡前 1.5–2 小时；养生引擎六语文案同步。
 *  刀四 牌叙事分层：报告底牌 × 流日牌双层；胶囊首句锚定当日日期与流日牌；开场白六语改「上次那份报告留下的底牌」。
 *  刀五 zh 英文漏词封杀：系统指令＋终帧静默净化（🩹 E167.1：流中弃流守卫退役——白名单外拉丁词误杀餐厅店名 ⇒ 改精准口癖黑名单）。
 *  刀六 密函画布人称分层：上半区「灵宠寄语」／下半区细金引文框「可直接发送给对方的破冰私信」；中文态副标题零 TEMPERANCE ALIGNMENT。
 *  刀七 挂账清零：geoChanged 自动解绑（行为级）／sandbox reset-familiar 补 SB_URL/SB_KEY／RAILWAY_DEPLOY.md 退役。
 *  🔴 纪律：零 DDL、零网络、零本机大模型；纯核＋VM 抽函数＋Mock Canvas；本文件不启任何服务。
 */
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

import * as E167 from '../web/src/lib/e167ConversationPolish.mjs';
import { getAmuletTemplate } from '../web/src/lib/amuletTemplates.mjs';
import * as REN from '../web/src/lib/amuletCanvasRenderer.mjs';
import { e164FetchDailyForecast, e164WeatherGridKey } from '../web/src/lib/e164WeatherSense.mjs';
import { buildWeatherBlock } from '../web/src/lib/e164WeatherPrompt.mjs';
import { RX_RITUAL_GUIDES } from '../web/src/lib/astroSeasonalWellnessEngine.mjs';
import { readServerWithCompanion } from './tools/companion_src.mjs';
// 🔴 后继化 E178（入编 2026-12-27）：流中守卫新增售后豁免判定 ⇒ VM 抽函数须注入同源纯函数
import { isE178PassiveSupportReply } from '../companion/e178Compliance.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8');
const count = (s, needle) => s.split(needle).length - 1;
const LANGS = ['zh', 'en', 'fr', 'es', 'th', 'vi'];
const FRI = '2026-12-11'; // 固定「今天」＝周五（断言可复现）

const SERVER = readServerWithCompanion();
const ROUTES = read('companion/routes.mjs');
const SENSE_SRC = read('companion/senseMemory.mjs');
const CHECKOUT = read('billing/checkout.mjs');

/** 花括号配平抽取（e109/e110 同法） */
function sliceBraced(src, marker, skipParams = false) {
  const i = src.indexOf(marker);
  assert.ok(i !== -1, `源码段缺失：${marker}`);
  const scanFrom = skipParams ? src.indexOf(')', i) : i;
  let depth = 0, started = false, end = -1;
  for (let j = src.indexOf('{', scanFrom); j < src.length; j += 1) {
    if (src[j] === '{') { depth += 1; started = true; }
    else if (src[j] === '}') { depth -= 1; if (started && depth === 0) { end = j; break; } }
  }
  assert.ok(end !== -1, `花括号配平失败：${marker}`);
  let e = end + 1;
  while (src[e] === ')' || src[e] === ';') e += 1;
  return src.slice(i, e);
}

/* ═══════════════ 刀一 · 1a 气象按需 ═══════════════ */

test('E167-1a 气象按需判定：天气/气温/穿衣/出行问句才等网络；寒暄/情绪/报告追问一律不等（六语）', () => {
  const yes = [
    ['今晚冷吗', 'zh'], ['周末去安吉穿什么', 'zh'], ['杭州多少度', 'zh'], ['周六去莫干山露营要穿什么衣服', 'zh'],
    ["what's the weather tomorrow", 'en'], ['What should I wear hiking', 'en'],
    ["Quel temps fera-t-il demain ?", 'fr'], ['¿Qué me pongo para viajar a Anji?', 'es'],
    ['พรุ่งนี้อากาศเป็นอย่างไร', 'th'], ['Ngày mai thời tiết thế nào', 'vi'],
  ];
  const no = [
    ['最近好吗', 'zh'], ['我今天心情不太好', 'zh'], ['帮我看看上次那份报告', 'zh'], ['南非醉茄什么时候吃', 'zh'], ['🔮 今日坐标与心境校准', 'zh'],
    ['How are you today', 'en'], ['Tell me about my report', 'en'], ['Je me sens un peu bas', 'fr'],
    ['最近怎么样？', 'zh'], ['', 'zh'], ['x'.repeat(700), 'zh'],
  ];
  for (const [t, l] of yes) assert.equal(E167.e167WeatherNeeded(t, l), true, `须等网络：${l} ${t}`);
  for (const [t, l] of no) assert.equal(E167.e167WeatherNeeded(t, l), false, `不得等网络：${l} ${t}`);
});

/* ═══════════════ 刀一 · 1b 感知网络段行为级（VM 抽函数） ═══════════════ */

/** 感知网络段搬运：闭包依赖以参数注入（真实常量值无关行为；cache 由用例给） */
function buildSense({ cache = null, broken = false, patches = null, logs = [] } = {}) {
  let src = sliceBraced(SENSE_SRC, 'async function _e164ResolveSense(');
  if (broken) {
    // 反证：删掉 E167 补的声明 ⇒ 复现挂账缺陷（严格模式下跨函数引用 ⇒ ReferenceError ⇒ 整段 catch 返回 null）
    assert.ok(src.includes('let geoChanged = false;'), '缺 geoChanged 声明');
    src = src.replace('let geoChanged = false;', '');
  }
  const patch = patches ? (uid, p) => { patches.push([uid, p]); return Promise.resolve(true); } : () => Promise.resolve(true);
  const factory = new Function(
    'E164_SENSE_CACHE', 'E164_NET_TIMEOUT_MS', 'E164_IP_CONFIRMED', 'E165_COUNTRY_NAMES', 'patchWealthPlans', 'setImmediate', 'console',
    `'use strict'; // 与 ESM 模块同口径（严格模式下跨函数引用未声明变量才会 ReferenceError）\nconst E167_WARMED = new Map();\n${sliceBraced(SENSE_SRC, 'function _e143ClientIpOf(')}\n${sliceBraced(SENSE_SRC, 'function e167WarmWeather(')}\n${src}\nreturn _e164ResolveSense;`,
  );
  const quiet = { log: (m) => logs.push(String(m)), warn() {} };
  return factory(cache, 2500, new Set(), {}, patch, setImmediate, process.env.E167_DBG ? console : quiet);
}

/** 永不返回的 Promise（模拟 Open-Meteo 挂死）＋调用计数 */
function neverNet() {
  const calls = { geocode: [], weather: [], daily: [] };
  const never = () => new Promise(() => {});
  return {
    calls,
    weather: {
      e164ResolveGeo: async () => ({ city: '杭州', lat: 30.27, lon: 120.15 }),
      e164GeocodeCity: (c) => { calls.geocode.push(c); return never(); },
      e164FetchWeather: (la, lo) => { calls.weather.push([la, lo]); return never(); },
    },
  };
}

const HOME_PRE = { stated: null, eff: { city: '杭州', tier: 'home', branch: 'A' }, geo: { home_city: '杭州' } };
const CORE_BASE = { hot: { e1651LookupCity: () => null }, g3: null, g1: { e1641EffectiveCity: () => ({ city: '杭州', tier: 'home', branch: 'A' }), e1641GeoPayload: (g) => g } };

test('E167-1b 非天气轮：气象与地名词典只读内存缓存——网络永不返回也必须在 100ms 内解析完（缺缓存 ⇒ 跳过＋后台补齐）', async () => {
  const logs = [];
  const sense = buildSense({ cache: null, logs });
  const net = neverNet();
  const homeHit = { lat: 30.27, lon: 120.15, name: '杭州', zh: '杭州' }; // 常驻城命中重点城市静态表 ⇒ 有坐标（生产主路径）
  const t0 = Date.now();
  const out = await sense({ ...CORE_BASE, hot: { e1651LookupCity: () => homeHit }, e167: E167, weather: net.weather }, {}, null, '最近好吗', 'zh', false, [], HOME_PRE, {});
  const ms = Date.now() - t0;
  assert.ok(ms < 100, `非天气轮被网络阻塞 ${ms}ms`);
  assert.ok(out, '非天气轮须正常返回感知对象');
  assert.equal(out.weather, null, '缺缓存 ⇒ 不带天气（跳过）');
  assert.equal(out.city, '杭州', '城市名沿用已知标签');
  assert.equal(net.calls.geocode.length, 0, '非天气轮不得调用地名词典网络段');
  assert.equal(net.calls.weather.length, 1, '缺缓存 ⇒ 后台静默补齐恰好发起 1 次（不等待）');
  assert.ok(logs.some((l) => l.includes('wx=cache-only')), '日志须标注 wx=cache-only');
  // 核缺席 ⇒ 维持原行为（零破坏）：气象走网络等待
  const sense2 = buildSense({ cache: null });
  const calls2 = { geocode: 0, weather: 0 };
  const net2 = { calls: calls2, weather: {
    e164ResolveGeo: async () => null,
    e164GeocodeCity: async () => { calls2.geocode += 1; return { name: '杭州', zh: '杭州', lat: 30.27, lon: 120.15 }; },
    e164FetchWeather: async () => { calls2.weather += 1; return { kind: 'clear' }; },
  } };
  // 非重点城市（静态表未命中）⇒ 原行为须先等地名词典拿坐标、再等气象
  const out2 = await sense2({ ...CORE_BASE, e167: null, weather: net2.weather }, {}, null, '最近好吗', 'zh', false, [], HOME_PRE, {});
  assert.equal(out2.weather.kind, 'clear', '核缺席 ⇒ 原行为（照常等网络）');
  assert.equal(calls2.geocode, 1, '核缺席 ⇒ 原行为（地名词典照常网络）');
  assert.equal(calls2.weather, 1, '核缺席 ⇒ 原行为（气象照常网络，恰好 1 次）');
});

test('E167-1c 非天气轮有缓存：天气与地名直接取内存缓存，零网络调用', async () => {
  const cachedWx = { kind: 'clear', temp: 18 };
  const gc = { name: '杭州', zh: '杭州', lat: 30.27, lon: 120.15, timezone: 'Asia/Shanghai', countryCode: 'CN' };
  const store = new Map([
    [`gc:zh:杭州`, gc],
    [`wx:${e164WeatherGridKey(gc.lat, gc.lon)}`, cachedWx],
  ]);
  const cache = { get: (k) => store.get(k), set: () => {} };
  const sense = buildSense({ cache });
  const net = neverNet();
  const patched = [];
  const out = await sense({ ...CORE_BASE, e167: E167, weather: net.weather }, {}, { userId: 'u1' }, '今天有点累', 'zh', false, [], HOME_PRE, {});
  assert.equal(out.weather, cachedWx, '有缓存 ⇒ 带上缓存天气（同一对象，零网络）');
  assert.equal(net.calls.geocode.length, 0, '地名只读缓存');
  assert.equal(net.calls.weather.length, 0, '有缓存 ⇒ 连后台补齐都不发起');
});

test('E167-1d 天气轮：照常等网络（不因提速而丢天气真值）', async () => {
  const wx = { kind: 'rain', temp: 8 };
  const calls = { weather: 0 };
  const weather = {
    e164ResolveGeo: async () => null,
    e164GeocodeCity: async (c) => ({ name: c, zh: c, lat: 30.27, lon: 120.15 }),
    e164FetchWeather: async () => { calls.weather += 1; return wx; },
  };
  const sense = buildSense({ cache: null });
  const out = await sense({ ...CORE_BASE, e167: E167, weather }, {}, null, '今晚冷吗', 'zh', false, [], HOME_PRE, {});
  assert.equal(out.weather, wx, '天气轮须拿到天气真值');
  assert.equal(calls.weather, 1, '天气轮网络抓取恰好 1 次（不重复）');
});

/* ═══════════════ 刀七 · geoChanged 挂账（行为级） ═══════════════ */

const STAY_PRE = { stated: null, eff: { city: '上海', tier: 'stay', branch: 'A' }, geo: { home_city: '杭州', stay: { city: '上海', updated_at: Date.now() - 86400000 * 3, meta: {} } } };
function unbindCore(e167) {
  return {
    ...CORE_BASE, e167,
    g1: {
      e1641ClearStay: (g) => ({ geo: { ...g, stay: null } }),
      e1641EffectiveCity: (g) => ({ city: g.stay ? '上海' : '杭州', tier: g.stay ? 'stay' : 'home', branch: 'A' }),
      e1641GeoPayload: (g) => ({ home_city: g.home_city, stay: g.stay }),
    },
    hot: { e1651LookupCity: () => null, e1651SameCity: (a, b) => a === b },
    weather: { ...neverNet().weather, e164ResolveGeo: async () => ({ city: '杭州', lat: 30.27, lon: 120.15 }) },
  };
}

test('E167-7a 「IP 回常驻城自动解绑」不再抛 ReferenceError：stay 清空、落档、日志 stay-unbound=1（修前同载荷恒返回 null）', async () => {
  // 修前（删掉 E167 补的声明 ⇒ 复现挂账）：整段 catch ⇒ null（主人本轮感知整体丢失）
  const broken = buildSense({ broken: true });
  assert.equal(await broken(unbindCore(E167), {}, { userId: 'u1' }, '最近好吗', 'zh', false, [], STAY_PRE, {}), null, '修前须复现缺陷（反证）');

  const patches = [];
  const logs = [];
  const out = await buildSense({ patches, logs })(unbindCore(E167), {}, { userId: 'u1' }, '最近好吗', 'zh', false, [], STAY_PRE, {});
  assert.ok(out, '修后须正常返回（不再整段吞掉）');
  assert.equal(out.geo.stay, null, 'IP 已回常驻城 ⇒ active_stay 清空');
  assert.equal(out.source, 'home', '切回常驻城');
  await new Promise((r) => setImmediate(r));
  assert.equal(patches.length, 1, '解绑须落档 1 次');
  assert.equal(patches[0][0], 'u1');
  assert.equal(patches[0][1].companion_geo.stay, null, '落档载荷 stay 已清空');
  assert.ok(logs.some((l) => l.includes('stay-unbound=1')), '日志须含 stay-unbound=1');
  // 声明确在函数内（挂账根因＝引用的是另一函数内的变量）
  const src = sliceBraced(SENSE_SRC, 'async function _e164ResolveSense(');
  assert.ok(src.includes('let geoChanged = false;') && src.includes('geoChanged = true;') && src.includes('stay-unbound=1'));
});

/* ═══════════════ 刀一 · 1e 感知并行 ＋ SSE 头 ═══════════════ */

test('E167-1e 感知 Promise.all 并行：geoZone／living／养生引擎／财富引擎先发起后 awaited，且均带 catch 兜底', () => {
  const launches = [
    "const _e167GeoZoneP = Promise.resolve().then(() => _e126ResolveGeoZone(req, body)).catch(() => null);",
    "const _e167LivingP = (body.sessionOpen === true) ? Promise.resolve().then(() => _e129LivingContext(auth)).catch(() => null) : Promise.resolve(null);",
    "const _e137EngP = Promise.resolve().then(() => _e137WellnessEngine()).catch(() => null);",
    "const _e139EngP = Promise.resolve().then(() => _e139WealthEngine()).catch(() => null);",
  ];
  const awaits = [
    'const geoZone = await _e167GeoZoneP;',
    'const livingContext = (body.sessionOpen === true) ? await _e167LivingP : null;',
    'const _e137Eng = await _e137EngP;',
    'const _e139Eng = await _e139EngP;',
  ];
  launches.forEach((s, i) => assert.equal(count(ROUTES, s), 1, `并行发起恰好 1 处：${s.slice(0, 40)}`));
  awaits.forEach((s, i) => assert.equal(count(ROUTES, s), 1, `await 恰好 1 处：${s.slice(0, 40)}`));
  const lastLaunch = ROUTES.indexOf(launches[3]);
  const firstAwait = ROUTES.indexOf(awaits[0]);
  assert.ok(lastLaunch < firstAwait, '四个 Promise 须全部先发起、再逐个 await');
  // 旧串行字面量退役（串行 await 是首字等待的直接来源）
  assert.equal(ROUTES.includes('await _e126ResolveGeoZone(req, body)'), false, 'geoZone 不得再串行 await');
  assert.equal(ROUTES.includes('? await _e129LivingContext(auth) :'), false, '生活语境不得再串行 await');
  // 感知第 9 参：上文用户消息 ＋ 客户端当地日期（目的地/时间上下文锁定用）
  assert.ok(ROUTES.includes('historyTexts: _e167HistUser, clientDate: _e167ClientDate'), '感知须带上文用户消息与客户端日期');
});

test('E167-1f SSE 建流头齐备：X-Accel-Buffering:no ＋ no-cache, no-transform ＋ X-No-Compression（含仪式探针直回路径）；全仓零 compression 中间件', () => {
  assert.ok(count(ROUTES, "res.setHeader('X-Accel-Buffering', 'no')") >= 4, 'routes 建流头 X-Accel-Buffering ≥4');
  assert.ok(count(ROUTES, "res.setHeader('Cache-Control', 'no-cache, no-transform')") >= 4, 'routes 建流头 Cache-Control ≥4');
  assert.ok(count(ROUTES, "res.setHeader('X-No-Compression', '1')") >= 4, 'routes 建流头 X-No-Compression ≥4（探针直回路径补齐）');
  assert.ok(count(ROUTES, "res.setHeader('Connection', 'keep-alive')") >= 4, 'routes 建流头 Connection: keep-alive ≥4');
  for (const f of ['server.js', 'companion/routes.mjs', 'web/vite.config.ts', 'web/astro.config.mjs']) {
    if (!fs.existsSync(path.join(ROOT, f))) continue;
    assert.equal(/compression\s*\(/.test(read(f)), false, `${f} 不得引入 compression 中间件`);
  }
});

/* ═══════════════ 刀二 · 目的地目标日预报 ═══════════════ */

test('E167-2a 出行目标日：周末/周六/明天 × 目的地 ⇒ 目的地该日（禁拿出发地实时天气）', () => {
  const T = E167.e167TripTarget;
  assert.deepEqual(T(['周末去安吉穿什么'], 'zh', FRI), { city: '安吉', dateISO: '2026-12-12', offset: 1, dateISO2: '2026-12-13', offset2: 2 }, '周五问「周末」⇒ 周六＋周日');
  assert.deepEqual(T(['周六去莫干山露营要穿什么衣服'], 'zh', FRI), { city: '莫干山', dateISO: '2026-12-12', offset: 1 }, '周六 × 莫干山');
  assert.deepEqual(T(['明天去北京出差穿什么'], 'zh', FRI), { city: '北京', dateISO: '2026-12-12', offset: 1 }, '明天 × 北京');
  assert.deepEqual(T(['下周六去北京出差穿什么'], 'zh', FRI), { city: '北京', dateISO: '2026-12-19', offset: 8 }, '下周六 ≠ 最近周六');
  assert.deepEqual(T(['大后天去安吉穿什么'], 'zh', FRI), { city: '安吉', dateISO: '2026-12-14', offset: 3 }, '大后天');
  assert.deepEqual(T(['周末去安吉穿什么'], 'zh', '2026-12-12'), { city: '安吉', dateISO: '2026-12-13', offset: 1 }, '周六问周末 ⇒ 只剩周日');
  assert.equal(T(['周末去安吉穿什么'], 'zh', '2026-12-13'), null, '周日问周末 ⇒ 无未来目标日');
  assert.deepEqual(T(['What should I wear in Anji this weekend'], 'en', FRI), { city: 'Anji', dateISO: '2026-12-12', offset: 1, dateISO2: '2026-12-13', offset2: 2 }, 'en 周末两天');
  assert.deepEqual(T(['What should I wear driving from Shanghai to Anji tomorrow'], 'en', FRI), { city: 'Anji', dateISO: '2026-12-12', offset: 1 }, 'en：目的地安吉，非出发地上海');
  assert.equal(T(["Demain je vais à Paris, qu'est-ce que je porte ?"], 'fr', FRI).city, 'Paris', 'fr 穿衣问句');
});

test('E167-2b 不该触发的轮次：无时间／只有出发地／今天今晚／非天气轮／上文行程未在本轮点时间 ⇒ null（不拿实时天气冒充预报）', () => {
  const T = E167.e167TripTarget;
  assert.equal(T(['去安吉穿什么'], 'zh', FRI), null, '无目标日');
  assert.equal(T(['今晚去安吉穿什么'], 'zh', FRI), null, '今晚＝实时');
  assert.equal(T(['今天去安吉穿什么'], 'zh', FRI), null, '今天＝实时');
  assert.equal(T(['安吉好玩吗'], 'zh', FRI), null, '非天气/穿搭问句');
  assert.equal(T(['周六天气怎么样'], 'zh', FRI), null, '无目的地 ⇒ 维持原逻辑');
  assert.equal(T(['周末从上海出发要注意什么'], 'zh', FRI), null, '只有出发地');
  assert.equal(T(['周六去很远的地方穿什么'], 'zh', FRI), null, '泛指处所（很远的地方）不是目的地');
  for (const q of ['周六去外面穿什么', '周六去附近玩穿什么', '周六去很远的地方穿什么']) assert.equal(T([q], 'zh', FRI), null, `泛指处所不是目的地：${q}`);
  assert.equal(T(['那周六冷吗', '我下周六去北京出差'], 'zh', FRI).dateISO, '2026-12-19', '目的地来自上文＋本轮光杆星期 ⇒ 沿用上文行程日');
  assert.equal(T(['那周六冷吗', '我下周六去北京出差'], 'zh', FRI).city, '北京', '目的地取自上文');
  assert.equal(T(['冷吗', '下周六去北京出差'], 'zh', FRI), null, '目的地来自上文时，时间必须写在本轮');
  assert.equal(T(['那周六冷吗', '北京真好，我喜欢北京'], 'zh', FRI), null, '上文无出行线索 ⇒ 不取');
  assert.equal(T(['现在冷吗', '我下周六去北京出差'], 'zh', FRI), null, '本轮问的是现在 ⇒ 不翻旧行程');
  assert.equal(T(['What is the weather like on Saturday'], 'en', FRI), null, 'en 无目的地');
  assert.equal(T([], 'zh', FRI), null, '空输入');
});

test('E167-2c 目的地目标日日预报：Open-Meteo start_date=end_date=目标日，归一化 daily 字段；日期不符/坏形状 ⇒ null（零网络）', async () => {
  const seen = [];
  const fetchImpl = async (url) => { seen.push(String(url)); return { ok: true, json: async () => ({ daily: { time: ['2026-12-12'], weather_code: [61], temperature_2m_max: [14.04], temperature_2m_min: [4.06], precipitation_probability_max: [80] } }) }; };
  const out = await e164FetchDailyForecast(30.63, 119.68, '2026-12-12', { fetchImpl });
  assert.equal(out.daily, true);
  assert.equal(out.dateISO, '2026-12-12');
  assert.equal(out.kind, 'rain');
  assert.equal(out.tmax, 14);
  assert.equal(out.tmin, 4.1);
  assert.equal(out.precipProb, 80);
  assert.ok(seen[0].includes('start_date=2026-12-12') && seen[0].includes('end_date=2026-12-12'), '只取目标日');
  assert.ok(seen[0].includes('daily=weather_code,temperature_2m_max,temperature_2m_min'), 'daily 预报字段');
  const bad = await e164FetchDailyForecast(30.63, 119.68, '2026-12-12', { fetchImpl: async () => ({ ok: true, json: async () => ({ daily: { time: ['2026-12-11'] } }) }) });
  assert.equal(bad, null, '返回日不符 ⇒ null');
  assert.equal(await e164FetchDailyForecast(30.63, 119.68, 'bad', { fetchImpl }), null, '坏日期 ⇒ null（零网络）');
});

test('E167-2d 预报进提示词：日期化预报摘要顶替「此刻实时天气」行，并追加目标日作答铁令（六语）', () => {
  const base = { city: '安吉', source: 'explicit', weather: { kind: 'rain', temp: 8 }, localHM: '21:05' };
  const live = buildWeatherBlock('zh', base);
  assert.ok(live.includes('实时天气：雨，当前 8℃') && live.includes('21:05'), '无预报 ⇒ 原样（实时天气＋当地时刻）');
  const F = '12 月 12 日（周六）小雨，4~14℃，降水概率 80%';
  const LINE = '- 出行目标日预报：测试铁令';
  const fc = buildWeatherBlock('zh', { ...base, forecastSummary: F, forecastLine: LINE });
  assert.ok(fc.includes(F), '预报摘要须进块');
  assert.equal(fc.includes('实时天气：雨'), false, '有预报 ⇒ 顶替「实时天气」行');
  assert.equal(fc.includes('21:05'), false, '有预报 ⇒ 省去「现在几点」行');
  assert.equal(fc.split(LINE).length - 1, 1, '目标日作答铁令恰好 1 条');
  const lines = fc.split('\n');
  assert.ok(lines.indexOf(LINE) > lines.indexOf(F), '铁令在预报摘要之后');
  for (const l of ['en', 'fr', 'es', 'th', 'vi']) {
    const b = buildWeatherBlock(l, { ...base, forecastSummary: F, forecastLine: LINE });
    assert.ok(b.includes(F) && b.includes(LINE), `${l} 预报块接线`);
  }
  // 路由接线：仅「目标日命中且拿到预报」时注入
  assert.ok(ROUTES.includes('e167ForecastSummaries(lang, [{ dateISO: _e164Sense.forecast.dateISO, w: _e164Sense.weather }]'), '路由须把目标日预报摘要喂进气象块');
  assert.ok(ROUTES.includes('e167ForecastLine(lang, { city: _e164Sense.city, dateISO: _e164Sense.forecast.dateISO, dateISO2: _e164Sense.forecast.dateISO2 })'), '路由须把目标日铁令喂进气象块（含周末第二天）');
});

test('E167-2e 六语预报摘要／日期标签／作答铁令：目的地×目标日写死，禁出发地实时天气、禁让主人自己查', () => {
  const W = { kind: 'rain', tmin: 4.06, tmax: 14.04, precipProb: 80.4 };
  assert.equal(E167.e167ForecastSummary({ ...W, kindLabel: '小雨' }, 'zh'), '小雨，4.1~14℃，降水概率 80%');
  assert.equal(E167.e167ForecastSummary(W, 'zh'), '雨，4.1~14℃，降水概率 80%', 'kindLabel 缺席 ⇒ 由 weather_code 归一化');
  assert.equal(E167.e167ForecastSummary(W, 'en'), 'Rain, 4.1–14°C, 80% chance of rain');
  assert.equal(E167.e167ForecastSummary({ kind: 'rain' }, 'zh'), '', '缺温度 ⇒ 空（不编数）');
  assert.equal(E167.e167DateLabel('2026-12-12', 'zh'), '12 月 12 日（周六）');
  assert.equal(E167.e167DateLabel('2026-12-12', 'en'), 'Sat Dec 12');
  assert.equal(E167.e167ForecastSummaries('zh', [{ dateISO: '2026-12-12', w: { ...W, kindLabel: '小雨' } }, { dateISO: '2026-12-13', w: { ...W, kindLabel: '多云' } }]), '12 月 12 日（周六）小雨，4.1~14℃，降水概率 80%；12 月 13 日（周日）多云，4.1~14℃，降水概率 80%');
  const zh = E167.e167ForecastLine('zh', { city: '安吉', dateISO: '2026-12-12' });
  assert.ok(zh.includes('【安吉】') && zh.includes('12 月 12 日（周六）') && zh.includes('严禁拿出发地此刻的实时天气作答') && zh.includes('严禁让主人自己去查'));
  assert.ok(E167.e167ForecastLine('zh', { city: '安吉', dateISO: '2026-12-12', dateISO2: '2026-12-13' }).includes('12 月 12 日（周六）–12 月 13 日（周日）'), '周末两天 ⇒ 日期区间');
  for (const l of LANGS) {
    const s = E167.e167ForecastLine(l, { city: 'Anji', dateISO: '2026-12-12' });
    assert.ok(s.includes('Anji') && s.length > 60, `${l} 铁令须点名目的地`);
    assert.equal(E167.e167ForecastLine(l, { city: '', dateISO: '2026-12-12' }), '', `${l} 无目的地 ⇒ 空`);
  }
});

/* ═══════════════ 刀三 · 补剂/晚间饮品服用时间 ═══════════════ */

const WINDOW_RE = { zh: /1\.5–2 小时/, en: /1\.5–2 hours/, fr: /1,5 à 2 heures/, es: /1,5 a 2 horas/, th: /1\.5–2 ชั่วโมง/, vi: /1,5–2 tiếng/ };
test('E167-3a 助眠类补剂/晚间饮品：系统提示恒注入「睡前 1.5–2 小时」校准，养生引擎六语文案不再写「睡前 45 分钟」', () => {
  assert.ok(PERSONA().includes("'7. 作息常识校准（E167 军令，违反即失败）"), '恒注入作息校准规则'); // 🔴 后继化 E171：输出铁律去重合并 ⇒ 第 9 条顺位为第 7 条（条文与睡前 1.5–2 小时校准不变）
  assert.ok(PERSONA().includes('睡前 1.5–2 小时（约 20:30–21:30'), '统一睡前 1.5–2 小时');
  assert.ok(PERSONA().includes('严禁说「入睡前半小时」'), '封杀「入睡前半小时」');
  for (const l of LANGS) {
    const row = RX_RITUAL_GUIDES.elixir[l];
    assert.ok(row, `elixir ${l} 指南缺席`);
    assert.equal(/45\s*(?:分钟|minutes?|minutos|นาที|phút)/.test(row), false, `${l} 不得再写「睡前 45 分钟」`);
    assert.ok(WINDOW_RE[l].test(row), `${l} 须写睡前 1.5–2 小时（实为 ${row.slice(0, 80)}）`);
    assert.ok(/20:30|20 h 30|8:30/.test(row), `${l} 须给出约 20:30–21:30 时段`);
  }
});

function PERSONA() { return read('companion/personaVoice.mjs'); }

/* ═══════════════ 刀四 · 牌叙事分层 ═══════════════ */

// 人设构造器 VM 搬运（e110 同法：四依赖常量＋E115 区＋整函数）
const vmFactory = new Function(
  `${sliceBraced(SERVER, 'const FAMILIAR_CHAT_PERSONA =')}\n${sliceBraced(SERVER, 'const FAMILIAR_PERSONA_LOCK =')}\n${sliceBraced(SERVER, 'const FAM_SIGN_ZH =')}\n${sliceBraced(SERVER, 'const FAM_LANG_NAME =')}\n${SERVER.slice(SERVER.indexOf('const E115_GENDER_MATRIX'), SERVER.indexOf('function _e115RetryHint'))}\n${sliceBraced(SERVER, 'function buildFamiliarChatSystemPrompt(', true)}\nreturn buildFamiliarChatSystemPrompt;`,
);
const buildPrompt = vmFactory();
const EMPTY_NATAL = { sun: null, moon: null, asc: null, venus: null, mars: null, source: 'none' };
const promptWith = (extra) => buildPrompt({ ip: 'Sophia', name: 'Sophia', lang: 'zh', mode: 'sweet', natal: EMPTY_NATAL, fortune: null, tarot: null, trine: null, ...extra });

test('E167-4a 牌叙事分层：报告牌＝「上次那份报告留下的底层印记」长期底牌；流日牌＝每天重新起出；单牌口径零破坏', () => {
  const both = promptWith({ tarot: { name: '恶魔', reversed: false }, dailyTarot: { name: '世界', reversed: false } });
  assert.ok(both.includes('① 长期底牌「恶魔·正位」') && both.includes('上次那份报告留下的底层印记') && both.includes('不是今天抽的'), '底牌＝报告牌');
  assert.ok(both.includes('② 今日流日牌「世界·正位」') && both.includes('每天重新起出'), '流日牌双层');
  assert.equal(both.includes('今日牌「恶魔'), false, '严禁把底牌说成今日牌');
  const single = promptWith({ tarot: { name: '恶魔', reversed: true } });
  assert.ok(single.includes('【今日塔罗真值（服务端确定性核，可直接引用）】今日牌「恶魔·逆位」'), '无流日牌 ⇒ 维持原单层口径');
  assert.equal(single.includes('牌面真值双层'), false);
  assert.equal(promptWith({}).includes('本次未取得'), true, '无牌 ⇒ 不编造');
  assert.ok(ROUTES.includes('tarot: _e109Tarot || truth.tarot, dailyTarot: _e109Tarot ? truth.tarot : null,'), '路由：有报告牌 ⇒ 流日牌并行传入');
});

test('E167-4b 「今日坐标与心境校准」胶囊：命中轮注入首句锚定块（当日日期＋流日牌），其余轮零注入', () => {
  const PILL = '🔮 今日坐标与心境校准';
  assert.equal(E167.e167IsDailyCalibration(PILL), true);
  assert.equal(E167.e167IsDailyCalibration('今日坐标与心境校准'), true, '去 emoji 仍命中');
  assert.equal(E167.e167IsDailyCalibration("🔮 Today's Coordinates & Mood"), true);
  assert.equal(E167.e167IsDailyCalibration('今天心情不太好'), false);
  assert.equal(E167.e167IsDailyCalibration(''), false);
  const zh = E167.e167DailyCardBlock('zh', { dateISO: '2026-12-10', card: '世界', upright: true, baseCard: '恶魔', baseUpright: false });
  assert.ok(zh.includes('今天（12 月 10 日）为你新起出的流日能量牌是《世界·正位》'), 'zh 首句锚定当日日期与流日牌');
  assert.ok(zh.includes('长期底牌《恶魔·逆位》') && zh.includes('上次那份报告留下的底层印记'), '底牌另列、不混淆');
  assert.equal(E167.e167DailyCardBlock('zh', {}), '', '缺牌 ⇒ 空（不编造）');
  assert.equal(E167.e167DailyCardBlock('zh', { dateISO: '2026-12-10', card: '世界', upright: false }).includes('《世界·逆位》'), true, '逆位极性正确');
  const REV = { en: 'The World reversed', fr: 'The World inversé', es: 'The World invertida', th: 'The Worldกลับด้าน', vi: 'The World ngược' };
  for (const [l, rev] of Object.entries(REV)) {
    const up = E167.e167DailyCardBlock(l, { dateISO: '2026-12-10', card: 'The World', upright: true });
    assert.ok(up.length > 150, `${l} 锚定块`);
    assert.equal(up.includes(rev), false, `${l} 正位不得带逆位`);
    assert.equal(E167.e167DailyCardBlock(l, { dateISO: '2026-12-10', card: 'The World', upright: false }).includes(rev), true, `${l} 逆位极性`);
  }
  assert.ok(ROUTES.includes('e167IsDailyCalibration(_e164LastUserText)') && ROUTES.includes('e167DailyCardBlock(lang, {'), '路由：仅胶囊命中轮注入');
});

test('E167-4c 开场白六语：报告牌表述为「上次那份报告留下的底牌/底层印记」，不再称「今日牌/合盘」', () => {
  for (const l of LANGS) {
    const hello = JSON.parse(read(`web/src/i18n/locales/${l}.json`)).familiar.chatHello;
    assert.ok(hello.includes('{{tarotCard}}'), `${l} 须保留牌名占位符`);
    assert.equal(/合盘|compatib|synastrie|synastry/i.test(hello), false, `${l} 不得再称「合盘」`);
    assert.equal(/今日牌|today's card|carte du jour/i.test(hello), false, `${l} 不得把报告牌说成今日牌`);
    assert.ok(/底牌|底层印记|base card|imprint|carte de fond|l'empreinte|carta de fondo|la huella|ไพ่พื้น|ร่องรอย|lá bài nền|dấu ấn/i.test(hello), `${l} 须表述为上次报告留下的底牌`);
  }
});

/* ═══════════════ 刀五 · zh 英文漏词 ═══════════════ */

test('E167-5a zh 中英夹杂口癖漏词检测与静默替换：黑名单词 ⇒ 自然中文；昵称/链接邮箱/表外拉丁词放行', () => {
  const leak = (t, names, final) => E167.e167ZhLatinLeaks(t, names, final);
  assert.deepEqual(leak('今天心情 Outside。', [], true), ['Outside']);
  assert.deepEqual(leak('这个 Weekend 去 Outside 走走，记得带 T 恤和 iPhone，开 VPN。', [], true), ['Weekend', 'Outside']);
  assert.deepEqual(leak('这个 Weekend 去 Outside 走走，记得带 T 恤和 iPhone，开 VPN，Alex 说 OK', ['Alex'], true), ['Weekend', 'Outside']);
  assert.deepEqual(leak('Alex，今天 OK 的，带好 iPhone 和充电器，开 VPN，穿 T 恤，B 超也约了。', ['Alex'], true), [], '昵称/缩写/单字母放行');
  assert.deepEqual(leak('详情见 https://kindredsouls.online/x?a=1 或给 me@test.com 发邮件。', [], true), [], '链接邮箱放行');
  assert.deepEqual(leak('文件是 report-final.pdf 和 notes', [], true), [], '表外拉丁词放行（E167.1：黑名单之外一律不判漏）');
  assert.deepEqual(leak('今天 really', [], false), [], '流式：末尾半截词不判');
  assert.deepEqual(leak('', [], true), [], '空文本');
  assert.deepEqual(leak('今天 really', [], true), ['really']);
  const strip = E167.e167StripZhLatin('这个 Weekend 去 Outside 走走，记得带 T 恤。', []);
  assert.deepEqual(strip.hits.sort(), ['Outside', 'Weekend']);
  assert.equal(strip.text, '这个周末去户外走走，记得带 T 恤。', '口癖词静默替换为自然中文，中英混排空格收拾干净');
  assert.equal(E167.e167StripZhLatin('Outside Weekend', []).text, 'Outside Weekend', '全拉丁文本不改写（守卫不做全文替换）');
  assert.deepEqual(E167.e167StripZhLatin('今天很好', []).hits, []);
});

test('E167.1-5c 餐厅推荐零误杀：外文店名/商圈缩写/楼层门牌/货币单位零判漏零改写；口癖词仍被静默替换', () => {
  const s = '约会的话推荐去外滩的 Jean-Georges，或者「Ultraviolet by Paul Pairet」，人均 RMB 3000；轻松一点可以去新天地的 Bistro、'
    + '静安寺的 Cafe、Tapas 小馆、Omakase 吧台、Lounge Bar。K11 的 B1 有家 Bistro，BFC 3F 的 No. 5 也不错，离地铁约 2 km，'
    + '步行 15 min，今晚气温约 12 ℃。VIP 座位在 2F，CBD 那家 Starbucks 也行，TX 淮海那边有一家 Maybe Tapas。';
  assert.deepEqual(E167.e167ZhLatinLeaks(s, [], true), [], '专名/缩写/楼层/门牌/货币/单位一律放行');
  assert.deepEqual(E167.e167StripZhLatin(s, []), { text: s, hits: [] }, '原文逐字不改写');
  // 专名语境：引号内、多词大写拉丁串、口癖词紧邻店类通名 ⇒ 不判
  assert.deepEqual(E167.e167ZhLatinLeaks('去「Mood」坐坐，再去 Vibe 餐厅 和 Energy 咖啡馆。', [], true), []);
  assert.deepEqual(E167.e167ZhLatinLeaks('「Sorry」是他家招牌甜品名，Weekend Bistro 在 9F。', [], true), []);
  // 口癖黑名单精准命中（大小写混写、紧贴汉字）⇒ 静默替换为自然中文；称呼类删除
  const a = E167.e167StripZhLatin('Sorry，Honestly 这个周末的 Vibe 很 Okay，Maybe 去 Outside 走走，Babe 别难过。', []);
  assert.deepEqual(a.hits.sort(), ['Babe', 'Honestly', 'Maybe', 'Okay', 'Outside', 'Sorry', 'Vibe']);
  assert.equal(a.text, '抱歉，说真的这个周末的氛围很好，也许去户外走走，别难过。');
  assert.equal(E167.e167StripZhLatin('真的really不错', []).text, '真的真的不错', '紧贴汉字的口癖词同样替换');
});

test('E167-5b zh 漏词两层防线接线：系统指令（规则 10）＋终帧静默替换；流中零弃流（E167.1）', () => {
  const P = PERSONA();
  assert.ok(P.includes('严禁夹杂其他语言日常词（中文回复不得出现 Outside、Weekend、Sorry、Okay、Babe 这类英文生活词）'), '系统指令：规则 10'); // 🔴 后继化 E171：原第 10 条「语种纯净」与第 7 条「必须用当前语种」合并为第 5 条（产线漏词清单逐字保留）
  assert.ok(P.includes('Outside、Weekend、Sorry、Okay、Babe'), '系统指令须点名产线漏词');
  assert.ok(ROUTES.includes('e167StripZhLatin(_e163Healed.text, _e118Name ? [_e118Name] : [])'), '终帧静默替换');
  const fin = ROUTES.slice(ROUTES.indexOf('e167StripZhLatin(_e163Healed.text'));
  assert.ok(fin.indexOf('_e163Healed.changed = true') > 0, '替换有改动 ⇒ 触发 reset 帧重发');
  // 🩹 E167.1：流中弃流链路退役（旧 _e167Leak / e167-latin / 纠偏重试句三件套零残留）
  assert.equal(ROUTES.includes('e167ZhLatinLeaks('), false, '流中弃流检测已退役');
  assert.equal(ROUTES.includes('e167-latin'), false, '弃流标签已退役');
  assert.equal(ROUTES.includes('e167LatinRetryHint'), false, '弃流纠偏句已退役');
  const dg = ROUTES.slice(ROUTES.indexOf('const deltaGuard = (t) => {'), ROUTES.indexOf('const _e164Filter = _e164 ?'));
  assert.ok(dg.length > 500, 'deltaGuard 源码段可定位');
  const dgCode = dg.replace(/\/\/[^\n]*/g, ''); // 剔除注释后看代码本体
  assert.equal(dgCode.includes('e167'), false, 'deltaGuard 代码内零 e167 引用');
  assert.equal(dgCode.includes('[A-Za-z]'), false, '守卫代码零「出现拉丁字母即违规」条件');
});

test('E167.1-5d 行为级：流中守卫实跑——餐厅英文名/Bistro/K11/RMB/B1 回复 0 弃流 0 报错；套话/语种偏移守卫仍在岗', async () => {
  const E163 = await import('../web/src/lib/e163ChatIntellect.mjs');
  const a0 = ROUTES.indexOf('const deltaGuard = (t) => {');
  const a1 = ROUTES.indexOf('// 🆕 E164（主公军令 2026-12-07）：回复尾协议');
  const src = ROUTES.slice(a0, a1);
  const mk = () => {
    const st = { aborted: 0, out: '' };
    const ctx = {
      g115: null, pronRetried: false, pronViolated: false, pronAcc: '',
      _e118Name: null, _e1421NameRetried: false, _e1421NameQuotaLeft: 1, _e1421NameAcc: '', _e1421NameViolated: false,
      _e163: E163, _e163Acc: '', _e163Violated: false, _e163Kind: '', _e164: { e167: E167, wp: { e1641BannedHits: () => [] } },
      _e1641IpEn: '', lang: 'zh', mode: 'girlfriend', _e164LastUserText: '', isE178PassiveSupportReply,
      ctrl: { abort: () => { st.aborted += 1; } }, console: { warn: () => {}, log: () => {} },
      res: { write: () => true }, JSON,
      emitDelta: (t) => { st.out += t; },
      _e144BreathingSplitSync: (x) => x, _e144Rhythm: null, _e147OutWashSync: (x) => x, _e147Guard: null, _e1421BrandWash: (x) => x, _e143VeilWashSync: (x) => x, _e143Veil: null, _e147ColdClimate: null,
    };
    vm.createContext(ctx);
    vm.runInContext(src + '\nthis.dg = deltaGuard;', ctx);
    return { st, dg: ctx.dg, ctx };
  };
  // ① 餐厅推荐（含上海外文店名/商圈缩写/楼层/货币）逐字流出：零 abort、零违规
  const r = mk();
  for (const ch of '约会推荐去外滩 Jean-Georges，人均 RMB 3000；轻松点可以去 K11 的 Bistro（B1），BFC 3F 的 Tapas 小馆也行，Omakase 吧台记得提前订。') r.dg(ch);
  assert.equal(r.st.aborted, 0, '餐厅回复零弃流');
  assert.equal(r.ctx._e163Violated, false, '餐厅回复零违规');
  assert.equal(r.st.out.includes('Jean-Georges') && r.st.out.includes('K11') && r.st.out.includes('RMB') && r.st.out.includes('B1'), true, '店名/缩写/货币/楼层逐字保留');
  // ② 口癖词混入餐厅回复：同样零 abort（只在终帧静默替换）
  const r2 = mk();
  for (const ch of '这个 Weekend 去 Outside 走走，Maybe 去 K11 的 Bistro。Sorry，人均 RMB 300。') r2.dg(ch);
  assert.equal(r2.st.aborted, 0, '口癖词不弃流');
  assert.equal(r2.ctx._e163Violated, false);
  assert.deepEqual(E167.e167StripZhLatin(r2.st.out, []).hits.sort(), ['Maybe', 'Outside', 'Sorry', 'Weekend'], '终帧静默替换照常命中');
  // ③ 既有守卫在岗：zh 回复整段英文（语种偏移）仍弃流重试
  const r3 = mk();
  for (const ch of 'This is a pure english reply from the companion tonight.') r3.dg(ch);
  assert.equal(r3.st.aborted, 1, 'zh 纯英文回复仍须弃流（E163 localeDrift 在岗）');
});

/* ═══════════════ 刀六 · 密函画布人称分层 ═══════════════ */

const TRUTH = read('web/src/i18n/metaphysicsTruthTable.ts');
function uiTerm(key) {
  const i = TRUTH.indexOf(`${key}: {`);
  assert.ok(i > 0, `真值表缺 ${key}`);
  const body = TRUTH.slice(i, TRUTH.indexOf('},', i));
  const out = {};
  for (const l of LANGS) {
    const m = new RegExp(`${l}:\\s*'((?:[^'\\\\]|\\\\.)*)'`).exec(body);
    assert.ok(m, `真值表 ${key} 缺 ${l}`);
    out[l] = m[1].replace(/\\'/g, "'");
  }
  return out;
}

test('E168-6a 密函区标退役 ＋ 弹窗外围引导语六语官方字典（钦定逐字）', () => {
  // E167 的两枚人称区标随画布纯净重构整体退役（真值表零残留）
  for (const gone of ['moon_letter_guide_label', 'moon_letter_send_label']) {
    assert.equal(TRUTH.includes(`${gone}: {`), false, `真值表须移除 ${gone}`);
  }
  assert.deepEqual(uiTerm('moon_letter_forward_hint'), {
    zh: '纯净破冰信笺 · 可直接保存发给对方', en: 'Pure Peace-Offering Card · Save & Send Directly', fr: 'Lettre d\'apaisement · Prête à enregistrer et envoyer',
    es: 'Carta de reconciliación · Guarda y envíala directamente', th: 'การ์ดสานสัมพันธ์ · บันทึกแล้วส่งให้คนสำคัญได้เลย', vi: 'Thư Hóa Giải Tinh Tế · Lưu Và Gửi Trực Tiếp Cho Đối Phương',
  });
  const SLOT = read('web/src/components/companion/AmuletScribeSlot.tsx');
  assert.ok(SLOT.includes("getMetaphysicsTerm('ui', 'moon_letter_forward_hint', hintLocale)"), '弹层按语种取外围引导语');
  assert.ok(SLOT.includes('data-testid="moon-letter-forward-hint"'), '外围引导语须是页面 DOM（带探针锚点）');
  assert.equal(SLOT.includes('moonLayers'), false, '人称分层入参退役');
  const REN_SRC = read('web/src/lib/amuletCanvasRenderer.mjs');
  assert.equal(REN_SRC.includes('moonLayers'), false, '渲染器零区标入参');
  assert.equal(REN_SRC.includes('moon_letter_guide_label') || REN_SRC.includes('moon_letter_send_label'), false, '渲染器零区标字面量');
  const subEl = SLOT.slice(SLOT.indexOf('data-testid="amulet-slot-subtitle"'), SLOT.indexOf('data-testid="amulet-slot-subtitle"') + 320);
  assert.ok(subEl.includes("overflowWrap: 'anywhere'"), '副标题 DOM 泰语长文案 overflow-wrap: anywhere');
});

test('E168-6b 密函副标题六语同构：「牌名 · 牌位 · 编号」动态输出，零法器口吻', () => {
  const want = { zh: '节制 · 正位 · NO. 14', en: 'Temperance · Upright · NO. 14', fr: 'Tempérance · À l\'endroit · N° 14', es: 'La Templanza · Derecho · N.º 14', th: 'คนโทเทน้ำ · ตั้งตรง · หมายเลข 14', vi: 'Tiết Độ · Xuôi · SỐ 14' };
  for (const l of LANGS) {
    const got = REN.composeMoonLetterSubtitle(getAmuletTemplate('apology', l), l);
    assert.equal(got, want[l], `${l} 副标题`);
    assert.equal(/ALIGNEMENT|ALIGNMENT/i.test(got), false, `${l} 副标题零法器口吻（ALIGNMENT 类）`);
    // 军令钦定 zh 形态＝「节制 · 正位 · NO. 14」（编号保留 NO. 拉丁字）；th 须零拉丁字母
    if (l === 'th') assert.equal(/[A-Za-z]/.test(got), false, `${l} 副标题零拉丁字母`);
  }
  assert.equal(REN.composeMoonLetterSubtitle({ subtitle: 'X · Y' }, 'zh'), 'X · Y', '坏形状 ⇒ 原样返回');
  assert.equal(REN.composeMoonLetterSubtitle(null, 'zh'), '');
});

/** Mock Canvas：记录 fillText（文本＋Y）/ strokeRect / measureText（按字号实测：CJK/泰文＝字号，拉丁＝0.55 字号） */
function mockCanvas() {
  const rec = { texts: [], boxes: [] };
  const ctx = {
    font: '10px x',
    fillText: (t, x, y) => { rec.texts.push({ t: String(t), x, y }); },
    measureText: (t) => {
      const size = Number(parseFloat(ctx.font)) || 10;
      // 泰文组合符（元音上/下、声调符）零步进，与浏览器实测一致
      return { width: Array.from(String(t)).reduce((a, c) => a + (/[\u0e31\u0e34-\u0e3a\u0e47-\u0e4e]/.test(c) ? 0 : /[\u4e00-\u9fff\u0e00-\u0e7f]/.test(c) ? size : size * 0.55), 0) };
    },
    strokeRect: (x, y, w, h) => { rec.boxes.push({ x, y, w, h }); },
  };
  const ctxP = new Proxy(ctx, { get: (o, k) => (k in o ? o[k] : (k.startsWith('on') ? null : () => ({ addColorStop() {} }))), set: (o, k, v) => { o[k] = v; return true; } });
  return { width: 0, height: 0, getContext: () => ctxP, rec };
}
const squeeze = (x) => String(x).replace(/\s+/g, '');

/** 六语穿帮/指导文案黑名单（画布导出文本 0 命中） */
const MOON_LEAK_TOKENS = ['灵宠寄语', '可直接发送', '20:30', '给对方发一句', '破冰契机', 'Best Window', 'around 8:30', 'vers 20h30', 'las 20:30', '20:30 น.', 'khoảng 20:30', 'Thời Điểm Phá Băng'];

test('E168-6c 密函画布纯净性（六语）：四要素逐字在场；灵宠密语 / 区标 / 吉时标牌 / 宿主落款 0 入画；不出安全区', async () => {
  const A = REN.AMULET_LAYOUT_ANCHORS;
  for (const l of LANGS) {
    const tpl = getAmuletTemplate('apology', l);
    assert.ok(tpl.closing && tpl.closing.length >= 8, `${l} 模板须有收尾短句 closing`);
    const cv = mockCanvas();
    await REN.renderAmuletToCanvas(cv, tpl, l, { type: 'apology', hostName: 'Host-Name-X', partnerName: 'Partner-Name-Y' });
    const T = cv.rec.texts;
    const all = T.map((x) => x.t).join('\n');
    // ① 四要素：标题 / 牌名副标 / 第一人称正文 / 收尾短句 —— 逐字
    assert.ok(T.some((x) => x.t === tpl.title && x.y === A.titleY), `${l} 顶部标题`);
    const subs = T.filter((x) => x.y === A.subtitleY);
    assert.equal(subs.length, 1, `${l} 牌名副标恰好一行`);
    assert.equal(subs[0].t, REN.composeMoonLetterSubtitle(tpl, l), `${l} 牌名副标逐字`);
    const body = T.filter((x) => x.y > A.hostLineY && x.y < A.separatorY).map((x) => x.t).join('');
    assert.equal(squeeze(body), squeeze(tpl.prose) + squeeze(tpl.closing), `${l} 正文区＝破冰信逐字＋收尾逐字（不多不少）`);
    // ② 穿帮 0 入画
    for (const bad of MOON_LEAK_TOKENS) assert.equal(all.includes(bad), false, `${l} 画布不得出现「${bad}」`);
    assert.equal(squeeze(all).includes(squeeze(tpl.companionWhisper)), false, `${l} 灵宠密语不得入画`);
    assert.equal(all.includes(tpl.bestWindowPrefix), false, `${l} 吉时标牌前缀不得入画`);
    assert.equal(all.includes(tpl.defaultTiming), false, `${l} 吉时窗不得入画`);
    assert.equal(all.includes('Host-Name-X') || all.includes('Partner-Name-Y'), false, `${l} 宿主/对象落款不得入画`);
    // ③ 版面：正文区全部落在安全区内；无引文框；品牌印记与防伪章仍在
    assert.ok(T.filter((x) => x.y > A.hostLineY && x.y < A.separatorY).every((x) => x.y >= A.proseTopY + REN.LOCALE_CANVAS_CONFIG[l].topPaddingOffset && x.y <= A.windowPlateY - 28), `${l} 正文区不出安全区`);
    assert.equal(cv.rec.boxes.some((b) => b.w === A.textMaxWidth + 40), false, `${l} 不画引文框`);
    assert.ok(all.includes('kindredsouls.online'), `${l} 品牌印记仍在`);
    assert.ok(T.some((x) => x.t.startsWith('KS-AMULET-APL-')), `${l} 防伪章仍在`);
  }
});

test('E168-6d 其余三型零破坏：经典版式（密语＋吉时标牌＋宿主落款）照旧', async () => {
  const A = REN.AMULET_LAYOUT_ANCHORS;
  for (const type of ['longing', 'support', 'weather']) {
    const tpl = getAmuletTemplate(type, 'zh');
    const cv = mockCanvas();
    await REN.renderAmuletToCanvas(cv, tpl, 'zh', { type, hostName: '山子' });
    const all = cv.rec.texts.map((x) => x.t).join('\n');
    assert.ok(squeeze(all).includes(squeeze(tpl.companionWhisper)), `${type} 灵宠密语仍在`);
    assert.ok(all.includes(tpl.bestWindowPrefix), `${type} 吉时标牌仍在`);
    assert.ok(all.includes('山子'), `${type} 宿主落款仍在`);
    assert.ok(cv.rec.texts.some((x) => x.t === tpl.subtitle), `${type} 副标题原样`);
  }
});

test('E168-6e 密函副标题单行防溢出：泰文长副标题按实测宽度缩字，不截断、不换行', async () => {
  const A = REN.AMULET_LAYOUT_ANCHORS;
  const tpl = getAmuletTemplate('apology', 'th');
  const cv = mockCanvas();
  await REN.renderAmuletToCanvas(cv, tpl, 'th', { type: 'apology' });
  const subs = cv.rec.texts.filter((x) => x.y === A.subtitleY);
  assert.equal(subs.length, 1, '副标题恰好一行');
  assert.equal(subs[0].t, REN.composeMoonLetterSubtitle(tpl, 'th'), '副标题逐字（零截断）');
});

/* ═══════════════ 刀七 · 挂账清零 ═══════════════ */

test('E167-7b sandbox reset-familiar 补 SB_URL/SB_KEY 声明；注入守卫基线移除该挂账项（棘轮收紧）', () => {
  const i = CHECKOUT.indexOf('sandboxResetFamiliarHandler');
  const body = CHECKOUT.slice(i, CHECKOUT.indexOf('\n}\n', i));
  assert.ok(body.includes('const SB_URL = process.env.SUPABASE_URL;') && body.includes('const SB_KEY = process.env.SUPABASE_SERVICE_KEY;'), '处理器内补两行 const');
  assert.ok(body.indexOf('const SB_URL = process.env.SUPABASE_URL;') < body.indexOf('${SB_URL}/rest/v1/familiar_profiles'), '声明须在首次使用之前');
  const GUARD = read('scripts/guard-billing-injection.mjs');
  assert.equal(GUARD.includes("'billing/checkout.mjs': ['SB_URL', 'SB_KEY'],"), false, '基线不再挂账');
  // 守卫实跑 0 违规
  execFileSync(process.execPath, ['scripts/guard-billing-injection.mjs'], { cwd: ROOT, encoding: 'utf8' }); // 有违规即 exit(1) ⇒ 抛错；正常返回＝0 违规
});

test('E167-7c 根目录 RAILWAY_DEPLOY.md 退役（0 字节零引用）', () => {
  assert.equal(fs.existsSync(path.join(ROOT, 'RAILWAY_DEPLOY.md')), false, '文件须删除');
  const tracked = execFileSync('git', ['ls-files', 'RAILWAY_DEPLOY.md'], { cwd: ROOT, encoding: 'utf8' });
  assert.equal(tracked.trim(), '', '须移出版本库');
});

/* ═══════════════ 🩹 E167.1 · 报告页双塔罗六语分层角标 ═══════════════ */

test('E167.1-7 报告页双塔罗六语分层角标：真值表钦定逐字 ＋ 主牌区/今日塔罗区挂载 ＋ 图标锁宽与泰语折行护栏 ＋ 单语纯净', () => {
  const anchor = uiTerm('tarot_report_anchor_badge');
  const transit = uiTerm('tarot_daily_transit_badge');
  assert.deepEqual(anchor, { zh: '关系长期底牌', en: 'Relationship Anchor Card', fr: 'Arcane de Fond', es: 'Arcano de Fondo', th: 'ไพ่พื้นดวงความสัมพันธ์', vi: 'Lá Bài Nền Mối Quan Hệ' });
  assert.deepEqual(transit, {
    zh: '你的个人今日流日 · 每日零点更新', en: 'Your Personal Daily Transit · Refreshes Midnight', fr: 'Votre Arcane Personnel du Jour · Mis à jour à minuit',
    es: 'Tu Arcano Personal del Día · Renovado a medianoche', th: 'ไพ่ประจำวันส่วนตัวของคุณ · อัปเดตเที่ยงคืน', vi: 'Lá Bài Cá Nhân Hôm Nay · Làm mới 0 giờ', // 🔴 后继化（E168 入编，主公军令 2026-12-13）：点明「个人」归属
  });
  // 单语纯净：zh 零拉丁字母；en/fr/es/vi 零汉字零泰文；th 泰文在场
  for (const txt of [anchor.zh, transit.zh]) assert.equal(/[A-Za-z]/.test(txt), false, `zh 角标须零拉丁字母：${txt}`);
  for (const l of ['en', 'fr', 'es', 'vi']) {
    for (const txt of [anchor[l], transit[l]]) assert.equal(/[\u4e00-\u9fff\u0e00-\u0e7f]/.test(txt), false, `${l} 角标须零汉字零泰文：${txt}`);
  }
  for (const txt of [anchor.th, transit.th]) assert.ok(/[\u0e00-\u0e7f]/.test(txt) && !/[\u4e00-\u9fff]/.test(txt), `th 角标须泰文且零汉字：${txt}`);
  // 挂载：一次性报告塔罗主牌区（.ks-tarot-frame 内、牌名之下）＋ 今日塔罗区（标题之下）
  const BADGE = read('web/src/components/TarotLayerBadge.tsx');
  const APP = read('web/src/App.tsx');
  const CARD = read('web/src/components/TarotDailyCard.tsx');
  const iFrame = APP.indexOf('className="ks-tarot-frame"');
  const iName = APP.indexOf('className="ks-tarot-name"', iFrame);
  const iBadge = APP.indexOf('<TarotLayerBadge kind="anchor" lang={lang} />');
  const iLine = APP.indexOf('className="ks-tarot-line"', iFrame);
  assert.ok(iFrame > 0 && iName > iFrame && iBadge > iName && iLine > iBadge, '长期底牌角标须落在塔罗主牌区（牌名之下、解读行之上）');
  assert.equal(count(APP, '<TarotLayerBadge'), 1, '报告主牌区恰一枚');
  assert.ok(CARD.includes('<TarotLayerBadge kind="transit" lang={lang}'), '今日塔罗区须挂流日角标');
  assert.equal((CARD.match(/<TarotLayerBadge/g) || []).length, 1, '今日塔罗区恰一枚');
  assert.ok(APP.includes("import TarotLayerBadge from './components/TarotLayerBadge'") && CARD.includes("import TarotLayerBadge from './TarotLayerBadge'"), '两处导入在位');
  // 文案单一真源＝玄学真值表（零 i18n 键扰动）
  assert.ok(BADGE.includes("getMetaphysicsTerm('ui', BADGE_KEY[kind], locale)") && BADGE.includes("anchor: 'tarot_report_anchor_badge'") && BADGE.includes("transit: 'tarot_daily_transit_badge'"), '角标按真值表取词');
  assert.equal(BADGE.includes("t('"), false, '角标不得走 i18n 键（146 基准不动）');
  // 防溢出：图标列锁死宽度 ＋ 泰语 anywhere 折行 ＋ 禁 nowrap/ellipsis
  assert.ok(BADGE.includes("flex: '0 0 14px', width: '14px', minWidth: '14px', maxWidth: '14px'"), '图标列锁死 14px');
  assert.ok(BADGE.includes("overflowWrap: 'anywhere'") && BADGE.includes("whiteSpace: 'normal'") && BADGE.includes("maxWidth: '100%'"), '受控折行');
  assert.equal(/nowrap|textOverflow|ellipsis/.test(BADGE), false, '严禁 nowrap / 省略号截断');
  assert.ok(BADGE.includes('data-testid={`e1671-tarot-badge-${kind}`}'), '双 testid（视口验真用）');
  assert.ok(/lineHeight: 1.55/.test(BADGE), '行距 1.55（泰语声调不削顶）');
  // 零 i18n 键扰动：六语 locale 文件不得出现角标文案（角标只走玄学真值表，146 键基准不动）
  for (const l of LANGS) {
    const raw = read(`web/src/i18n/locales/${l}.json`);
    assert.equal(raw.includes(anchor[l]) || raw.includes(transit[l]), false, `${l} locale 不得新增角标键`);
  }
  console.log('  [PASS] E167.1-7: 双塔罗六语分层角标');
});

/* ══════════════════ 🔴 E168（主公军令 2026-12-13）刀四：双付费墙白竖线切除 × 刀五：移动端双表单 ══════════════════ */
const INDEX_CSS = read('web/src/index.css');
const APP_CSS = read('web/src/App.css');
const CITY_INPUT = read('web/src/components/CitySearchInput.tsx');

test('E168-7 付费墙白竖线切除：#root 模板遗留 border-inline 不得为实色（透明保宽 ⇒ 几何零变）', () => {
  const m = INDEX_CSS.match(/#root\s*\{([^}]*)\}/);
  assert.ok(m, 'index.css 须有 #root 规则');
  const body = m[1].replace(/\/\*[\s\S]*?\*\//g, '');
  assert.ok(/border-inline:\s*1px solid transparent/.test(body), '#root 左右边框须为 1px 透明（保宽切除）');
  assert.equal(/var\(--border\)/.test(body), false, '#root 不得再引用模板浅色 --border（#e5e4e7 ⇒ 暗黑页两条贯穿全屏白竖线）');
  assert.ok(/box-sizing:\s*border-box/.test(body), '#root 须保持 border-box（透明边框占位 ⇒ 内容区几何逐像素不变）');
  assert.ok(/width:\s*1126px/.test(body) && /max-width:\s*100%/.test(body), '#root 宽度规格不动');
  // 全仓零回潮：除 index.css 的 :root 变量定义外，不得有任何规则把 --border 落到 #root / .app / .page 实线
  for (const [name, css] of [['App.css', APP_CSS], ['index.css', INDEX_CSS]]) {
    const hit = css.replace(/\/\*[\s\S]*?\*\//g, '').match(/(?:#root|\.app|\.page)[^{]*\{[^}]*border-(?:left|right|inline)[^;]*solid\s+(?!transparent)[^;]+;/);
    assert.equal(hit, null, `${name} 根容器不得出现实色左右边框：${hit && hit[0]}`);
  }
  // 付费卡金边零波及：双付费墙按钮与卡框的金色边框字面量逐字在位
  const WEALTH_PAYWALL = read('web/src/components/WealthPaywall.tsx');
  const PAYWALL_CARD = read('web/src/components/PaywallCard.tsx');
  assert.ok(count(WEALTH_PAYWALL, "border: '2px solid rgba(212, 175, 55, 0.4)'") >= 3, '财富付费墙按钮金边 3 处在位');
  assert.ok(PAYWALL_CARD.includes('212, 175, 55') || PAYWALL_CARD.includes('212,175,55'), '缘分付费卡金边在位');
  console.log('  [PASS] E168-7: #root 白竖线透明保宽切除');
});

test('E168-8a 财富表单手机端居中：外壳 w-full max-w-md mx-auto px-4 box-border（禁 fit-content 撑宽）', () => {
  const WEALTH_FORM = read('web/src/pages/WealthPage.tsx');
  const at = WEALTH_FORM.indexOf('data-testid="e168-wealth-form-shell"');
  assert.ok(at > 0, '财富表单外壳须带 e168-wealth-form-shell 标识');
  const shell = WEALTH_FORM.slice(at, at + 420);
  assert.ok(/width:\s*'100%'/.test(shell), '外壳 width:100%（对 .app 内容盒解析）');
  assert.ok(/maxWidth:\s*'448px'/.test(shell), '外壳 max-w-md（448px）');
  assert.ok(/minWidth:\s*0/.test(shell), '外壳 min-w-0');
  assert.ok(/margin:\s*'0 auto'/.test(shell), '外壳 mx-auto');
  assert.ok(/padding:\s*'56px 16px 60px'/.test(shell), '外壳 px-4（左右 16px 内距）');
  assert.ok(/boxSizing:\s*'border-box'/.test(shell), '外壳 box-border（内距算入宽度）');
  // 内层 420 限宽保留；外壳之后紧跟星空 fixed 背景层与内容层（结构不变）
  assert.ok(WEALTH_FORM.includes("position: 'relative', zIndex: 1, width: '100%', maxWidth: '420px'"), '内层 420 限宽保留');
  assert.ok(WEALTH_FORM.indexOf("position: 'fixed', inset: 0, background: 'radial-gradient(") > at, '星空 fixed 背景层仍在外壳内');
  console.log('  [PASS] E168-8a: 财富表单外壳居中同构');
});

test('E168-8b 缘分双人表单防右溢：滚动根 overflow-x:clip × 内容层/折叠内层 min-w-0 × 城市候选 anywhere 折行', () => {
  const APP = read('web/src/App.tsx');
  assert.ok(APP.includes('data-testid="ks-romance-form-shell" style={{ position: \'fixed\', inset: 0, overflowY: \'auto\', overflowX: \'clip\' }}'), '表单滚动根须 overflow-x:clip（只裁横轴，不生成新滚动容器）');
  const wrapAt = APP.indexOf("position: 'relative', zIndex: 1, width: '100%', maxWidth: '420px', minWidth: 0, boxSizing: 'border-box', margin: '0 auto', padding: '24px 16px 60px'");
  assert.ok(wrapAt > 0, '内容层须显式 min-w-0 + box-border');
  assert.equal(APP.includes("position: 'relative', zIndex: 1, width: '100%', maxWidth: '420px', margin: '0 auto', padding: '24px 16px 60px'"), false, '旧内容层字面量不得残留');
  const fold = APP_CSS.match(/\n\.ks-fold-inner\s*\{([^}]*)\}/);
  assert.ok(fold, '须有 .ks-fold-inner 规则');
  const fb = fold[1].replace(/\/\*[\s\S]*?\*\//g, '');
  assert.ok(/min-width:\s*0/.test(fb) && /max-width:\s*100%/.test(fb) && /box-sizing:\s*border-box/.test(fb), '折叠内层 min-w-0 / max-w-full / box-border');
  assert.equal(/overflow/.test(fb), false, '折叠内层严禁加 overflow（E71c/E84：落定态 overflow:visible 放行城市下拉）');
  assert.ok(/\.ks-fold\[data-settled='true'\]\s*>\s*\.ks-fold-inner\s*\{[^}]*overflow:\s*visible/.test(APP_CSS), '落定放行规则须保留');
  // 城市选择器：外层 min-w-0、输入框可缩、候选文本 anywhere 折行、HUD 行省略号截断（城市 truncate）
  assert.ok(CITY_INPUT.includes("<div ref={ref} style={{ position: 'relative', minWidth: 0, maxWidth: '100%' }}>"), '城市选择器外层 min-w-0 / max-w-full');
  assert.ok(CITY_INPUT.includes("width: '100%',\n            minWidth: 0,"), '城市输入框显式可缩');
  assert.equal(count(CITY_INPUT, "overflowWrap: 'anywhere'"), 2, '候选主名＋副名两处 anywhere 折行');
  assert.ok(CITY_INPUT.includes('whiteSpace: \'nowrap\',') && CITY_INPUT.includes('overflow: \'hidden\',') && CITY_INPUT.includes("textOverflow: 'ellipsis',"), 'HUD 行省略号截断在位');
  console.log('  [PASS] E168-8b: 缘分双人表单防右溢加固');
});
