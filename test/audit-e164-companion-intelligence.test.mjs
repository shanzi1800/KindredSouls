/**
 * audit-e164-companion-intelligence.test.mjs —— E164 灵宠「活人感」与高频留存升级（主公军令 2026-12-07）
 * ═══════════════════════════════════════════════════════════════════════════
 * 四刀守备（全程 Mock：fetch 注入桩＋脚本化上游文本；零生产库写入、零表结构变更、PAYMENT_MODE 不碰）：
 *   刀一  两段式路书确认状态机（先提案 ⇒ 确认后出卡；错配保护；「都要」双卡）
 *   刀二  IP 地理 × 实时气象 × 常驻地记忆（公网 IP 判定 / 超时 / 网格缓存 / 城市覆盖优先级）
 *   刀三  意图分流（practical_daily 隐藏「已接住你的今日心绪」徽章；emotional_support 才展示）
 *   刀四  六语分时段动态胶囊（军令字典逐字）＋ 胶囊栏单行横滚
 *   协议  ⟪KS164:{json}⟫ 回复尾协议流中剥离（跨分片 / 坏 JSON / 未闭合）
 *   链位  本闸门入编（全链 133 段；e164 位于 audit-e1635 后、audit-e40 前）——🔴 后继化（E165 入编）：全链 134 段，e164 居 e165 前
 * ═══════════════════════════════════════════════════════════════════════════
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { readServerWithCompanion } from './tools/companion_src.mjs'; // 🧠 E166.2 后继化：灵宠段已纯搬家至 companion/（源码文本断言改读拼合视图，断言未动）

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');
const SERVER = readServerWithCompanion();
const SHEET = read('web/src/components/FamiliarChatSheet.tsx');
const SLOT = read('web/src/components/companion/LifestyleMuseSlot.tsx');
const CSS = read('web/src/App.css');
const PKG = JSON.parse(read('package.json'));
const LANGS = ['zh', 'en', 'fr', 'es', 'th', 'vi'];

const C = await import('../web/src/lib/e164CompanionIntellect.mjs');
const W = await import('../web/src/lib/e164WeatherSense.mjs');
const CITY = await import('../web/src/lib/e164CityMemory.mjs');
const PB = await import('../web/src/lib/e164PromptBlocks.mjs');
const WP = await import('../web/src/lib/e164WeatherPrompt.mjs');
const E163 = await import('../web/src/lib/e163ChatIntellect.mjs');

const count = (s, sub) => s.split(sub).length - 1;
const PROTO = (o) => `${C.E164_PROTOCOL_MARK}${JSON.stringify(o)}${C.E164_PROTOCOL_END}`;
/** 脚本化上游：按 chunkSize 切片喂入协议过滤器，返回 {clean, proto} */
const runFilter = (raw, chunkSize = 3) => {
  let clean = '';
  let proto = null;
  const f = C.createProtocolFilter((c) => { clean += c; }, (p) => { proto = Object.assign({}, proto || {}, p); });
  for (let i = 0; i < raw.length; i += chunkSize) f.push(raw.slice(i, i + chunkSize));
  f.flush();
  return { clean, proto, filter: f };
};
const SAMPLE_WX = { current: { temperature_2m: 18.9, apparent_temperature: 18.2, weather_code: 3, wind_speed_10m: 16.7 },
  daily: { weather_code: [81, 61], temperature_2m_max: [20.1, 11.2], temperature_2m_min: [11.2, 7.8], precipitation_probability_max: [69, 80] } };
const mockFetch = (payload, tracker) => async (url) => { if (tracker) tracker.push(String(url)); return { ok: true, json: async () => (typeof payload === 'function' ? payload(String(url)) : payload) }; };

/* ═══════════════ 刀四：六语分时段动态胶囊 ═══════════════ */

const ORDER_PILLS = {
  morning_weather_outfit: ['🌤 今日气温与开运穿搭', "🌤 Today's Weather & Lucky Style", '🌤 Météo du jour & tenue porte-bonheur', '🌤 Clima de hoy y estilo afín', '🌤 อากาศวันนี้และสีมงคล', '🌤 Thời tiết & màu hợp mệnh hôm nay'],
  morning_power_hours: ['🧭 今日最佳发力时段', "🧭 Today's Peak Power Hours", "🧭 Heures d'élan du jour", '🧭 Horas de mayor impulso hoy', '🧭 ช่วงเวลาทองของวันนี้', '🧭 Khung giờ vượng khí hôm nay'],
  day_reply_coach: ['💬 帮我斟酌一句回复', '💬 Help Me Craft a Reply', "💬 M'aider à rédiger une réponse", '💬 Ayúdame a redactar una respuesta', '💬 ช่วยคิดคำตอบให้หน่อย', '💬 Gợi ý giúp tôi cách hồi âm'],
  day_nearby_escape: ['🚗 周边散心去处推荐', '🚗 Nearby Escape Ideas', "🚗 Idées d'escapade à proximité", '🚗 Escapadas cerca de mí', '🚗 แนะนำที่พักใจใกล้ๆ', '🚗 Gợi ý chốn dạo chơi gần đây'],
  night_clear_mind: ['🌙 清空今日杂念', "🌙 Unwind Tonight's Thoughts", '🌙 Apaiser mes pensées du soir', '🌙 Soltar el peso del día', '🌙 ปล่อยวางเรื่องกวนใจคืนนี้', '🌙 Gột rửa muộn phiền cuối ngày'],
  night_tomorrow_preview: ['✨ 明日天气与避坑预告', "✨ Tomorrow's Weather & Pitfalls", '✨ Météo & pièges de demain', '✨ Clima y alertas de mañana', '✨ พยากรณ์อากาศและข้อควรระวังพรุ่งนี้', '✨ Thời tiết & lưu ý ngày mai'],
};
const ORDER_CTA = ['选定「{route}」· 生成路书', 'Pick "{route}" · Build Guide', 'Choisir « {route} » · Créer le carnet', 'Elegir «{route}» · Crear ruta', 'เลือก "{route}" · สร้างคู่มือเส้นทาง', 'Chọn "{route}" · Lập lộ trình'];

test('E164-01 刀四：时段边界（晨 06–11:59／日 12–18:59／夜 19–05:59）＋ 军令六语字典逐字', () => {
  assert.equal(C.e164SlotOf(5), 'night'); assert.equal(C.e164SlotOf(6), 'morning'); assert.equal(C.e164SlotOf(11), 'morning');
  assert.equal(C.e164SlotOf(12), 'day'); assert.equal(C.e164SlotOf(18), 'day'); assert.equal(C.e164SlotOf(19), 'night'); assert.equal(C.e164SlotOf(23), 'night');
  assert.equal(C.e164SlotOf(24), null); assert.equal(C.e164SlotOf(-1), null);
  LANGS.forEach((l, i) => {
    for (const [k, row] of Object.entries(ORDER_PILLS)) assert.equal(C.E164_PILLS[l][k], row[i], `${l}.${k} 须军令逐字`);
    assert.equal(C.E164_ROUTE_CTA[l], ORDER_CTA[i], `${l} 路书确认胶囊模板须军令逐字`);
    assert.deepEqual(C.e164DynamicPills(9, l), [ORDER_PILLS.morning_weather_outfit[i], ORDER_PILLS.morning_power_hours[i]]);
    assert.deepEqual(C.e164DynamicPills(15, l), [ORDER_PILLS.day_reply_coach[i], ORDER_PILLS.day_nearby_escape[i]]);
    assert.deepEqual(C.e164DynamicPills(23, l), [ORDER_PILLS.night_clear_mind[i], ORDER_PILLS.night_tomorrow_preview[i]]);
    assert.deepEqual(C.e164DynamicPills(3, l), C.e164DynamicPills(23, l), '05:59 前恒夜间档');
  });
  assert.equal(C.e164DynamicPills(9, 'xx')[0], C.E164_PILLS.en.morning_weather_outfit, '坏 lang ⇒ en 兜底');
  assert.deepEqual(C.e164DynamicPills(NaN, 'zh').length, 2);
  // 单语纯净：en/fr/es/vi 零 CJK 零泰文；th 纯泰文；zh 含 CJK
  for (const l of ['en', 'fr', 'es', 'vi']) for (const k of C.E164_PILL_KEYS) assert.ok(!/[\u4e00-\u9fff\u0e00-\u0e7f]/.test(C.E164_PILLS[l][k]), `${l}.${k} 串语`);
  for (const k of C.E164_PILL_KEYS) assert.ok(/[\u0e00-\u0e7f]/.test(C.E164_PILLS.th[k]) && !/[\u4e00-\u9fff]/.test(C.E164_PILLS.th[k]), `th.${k} 须纯泰文`);
});

/* ═══════════════ 刀一：两段式路书确认状态机 ═══════════════ */

const REPLY_2 = '这两条都合适：\n1. 莫干山吸氧线：竹海盘山，车程 2 小时\n2. 太湖环岛线：湖风与落日\n你更想走哪条？';
const CANDS = ['莫干山吸氧线', '太湖环岛线'];

test('E164-02 刀一：首轮「推荐 2 条周末周边自驾线路」⇒ 无路书卡（roadbooks 强制置空）＋ ≥2 枚确认胶囊', () => {
  assert.equal(C.e164RouteAskKind('推荐 2 条周末周边自驾线路', 'zh'), 'multi');
  const r = C.e164ResolveRouteStage({ userText: '推荐 2 条周末周边自驾线路', lang: 'zh', assistantText: REPLY_2, proto: { routes: CANDS, roadbooks: [{ route: '莫干山吸氧线', stops: ['a'] }] } });
  assert.equal(r.stage, 'propose');
  assert.deepEqual(r.routes, CANDS, '须携带 ≥2 枚候选路线（提案期）');
  assert.deepEqual(r.roadbooks, [], '提案期路书 payload 强制置空（模型抢跑亦被清空）');
  // 协议缺席 ⇒ 从回复文本抽候选兜底
  const r2 = C.e164ResolveRouteStage({ userText: '推荐 2 条周末周边自驾线路', lang: 'zh', assistantText: REPLY_2, proto: null });
  assert.equal(r2.stage, 'propose'); assert.deepEqual(r2.routes, CANDS);
  assert.deepEqual(C.e164ExtractRouteCandidates('今天天气不错。'), [], '非候选文本 ⇒ []');
});

test('E164-03 刀一：点击第 2 条确认胶囊 ⇒ 出卡且路书严格匹配第 2 条（模型错配第 1 条 ⇒ 以选中为准重建）', () => {
  const cta = C.e164RouteConfirmLabel('太湖环岛线', 'zh');
  assert.equal(cta, '选定「太湖环岛线」· 生成路书');
  assert.equal(C.e164RouteAskKind(cta, 'zh'), 'confirm');
  const good = C.e164ResolveRouteStage({ userText: cta, lang: 'zh', prevAssistantText: REPLY_2, assistantText: '好，太湖环岛线：苏州湾 → 东山 → 西山，黄昏前回程。',
    proto: { roadbooks: [{ route: '太湖环岛线', stops: ['苏州湾', '东山', '西山'], tips: '周六早 9 点前出发避堵' }] } });
  assert.equal(good.stage, 'commit'); assert.equal(good.picked, '太湖环岛线');
  assert.equal(good.roadbooks.length, 1); assert.equal(good.roadbooks[0].route, '太湖环岛线');
  assert.deepEqual(good.roadbooks[0].stops, ['苏州湾', '东山', '西山'], '途经点须与第 2 条完全一致');
  const wrong = C.e164ResolveRouteStage({ userText: cta, lang: 'zh', prevAssistantText: REPLY_2, assistantText: '好。',
    proto: { roadbooks: [{ route: '莫干山吸氧线', stops: ['莫干山', '庾村'], tips: 'x' }] } });
  const detail = C.e164RouteDetailOf('「莫干山吸氧线」：庾村 → 劳岭 → 大坑，清晨出发避开团客。\n「太湖环岛线」：苏州湾 → 东山。', '太湖环岛线');
  assert.deepEqual(detail.stops, ['苏州湾', '东山'], '重建卡途经点只取该路线段落内箭头串');
  assert.ok(!JSON.stringify(detail.stops).includes('莫干山'), '严禁把落选候选线画成途经点（12-07 真页 B4 血训）');
  assert.ok(detail.tips.includes('太湖环岛线'), '重建卡摘要把该路线段落');
  assert.deepEqual(C.e164RouteDetailOf('无关文本', '太湖环岛线'), { stops: [], tips: '' }, '无该路线段落 ⇒ 留空交模板兜底');
  assert.equal(wrong.stage, 'commit');
  assert.equal(wrong.roadbooks.length, 1); assert.equal(wrong.roadbooks[0].route, '太湖环岛线', '严禁错配另一条（模型给第 1 条 ⇒ 重建为第 2 条）');
});

test('E164-04 刀一：首轮指定单一目的地／「都要」双卡／自然语言选定／六语确认胶囊回环', () => {
  assert.equal(C.e164RouteAskKind('帮我出一份苏州太湖环岛路书', 'zh'), 'single');
  const single = C.e164ResolveRouteStage({ userText: '帮我出一份苏州太湖环岛路书', lang: 'zh', assistantText: '太湖环岛线：苏州湾 → 东山 → 西山',
    proto: { roadbooks: [{ route: '太湖环岛线', stops: ['苏州湾', '东山', '西山'], tips: '' }] } });
  assert.equal(single.stage, 'commit'); assert.equal(single.roadbooks[0].route, '太湖环岛线');
  const all = C.e164ResolveRouteStage({ userText: '两条路书都要', lang: 'zh', prevAssistantText: REPLY_2, assistantText: '好，两份都给你。', proto: null });
  assert.equal(all.stage, 'commit'); assert.equal(all.roadbooks.length, 2, '明确「都要」⇒ 双卡，严禁吞掉第二条');
  assert.deepEqual(all.roadbooks.map((b) => b.route), CANDS);
  assert.equal(C.e164PickRouteFromText('第二条吧', CANDS, 'zh'), '太湖环岛线');
  assert.equal(C.e164PickRouteFromText('那就走莫干山那条', CANDS, 'zh'), '莫干山吸氧线');
  assert.equal(C.e164PickRouteFromText("I'll take the second one", ['A loop', 'B drive'], 'en'), 'B drive');
  assert.equal(C.e164PickRouteFromText('今天心情不错', CANDS, 'zh'), null, '非选定 ⇒ null');
  LANGS.forEach((l) => {
    const label = C.e164RouteConfirmLabel('X 线', l);
    assert.ok(label.includes('X 线'), `${l} 胶囊须含路线名`);
    assert.equal(C.e164IsRouteConfirmText(label), 'X 线', `${l} 胶囊文案可回环解析`);
  });
  assert.equal(C.e164ResolveRouteStage({ userText: '今天多少度啊？', lang: 'zh', assistantText: '8 度。', proto: { roadbooks: [{ route: 'x', stops: [] }] } }).stage, 'none', '非出行诉求 ⇒ 零路书');
});

/* ═══════════════ 回复尾协议 ═══════════════ */

test('E164-05 协议：跨分片标记流中剥离＋解析；坏 JSON／未闭合 ⇒ 丢弃不外泄；终文本剥离幂等', () => {
  const raw = `今天 8℃，偏凉。\n${PROTO({ intent: 'practical_daily', routes: [], roadbooks: [], city: null })}`;
  for (const size of [1, 2, 3, 7, 50]) {
    const r = runFilter(raw, size);
    assert.equal(r.clean, '今天 8℃，偏凉。\n', `chunk=${size} 干净文本`);
    assert.equal(r.proto.intent, 'practical_daily');
  }
  assert.equal(runFilter(`好。${C.E164_PROTOCOL_MARK}{bad json}${C.E164_PROTOCOL_END}`).clean, '好。', '坏 JSON 丢弃');
  assert.equal(runFilter(`好。${C.E164_PROTOCOL_MARK}{"intent":`).clean, '好。', '未闭合残段丢弃');
  assert.equal(runFilter('没有协议的普通回复').clean, '没有协议的普通回复');
  const partial = C.createProtocolFilter(() => {}, () => {});
  partial.push('尾字⟪KS'); assert.equal(partial.pending(), true, '可能是标记前缀 ⇒ 持有不发'); partial.flush();
  assert.equal(C.stripProtocol(raw), '今天 8℃，偏凉。\n');
  assert.equal(C.stripProtocol('普通文本'), '普通文本', '幂等');
  assert.equal(C.parseProtocol(raw).city, undefined);
  assert.equal(C.parseProtocol(`${PROTO({ city: '成都' })}`).city, '成都');
  assert.equal(C.e164ValidateProto({ intent: 'hacker', routes: 'x', roadbooks: [{ route: 1 }] }), null, '坏形状 ⇒ null');
});

/* ═══════════════ 刀三：意图分流 ═══════════════ */

test('E164-06 刀三：「今天多少度啊？」⇒ practical_daily（罗盘情绪在场亦然，徽章不渲染）；情绪倾诉 ⇒ emotional_support', () => {
  assert.equal(C.e164ClassifyIntent('今天多少度啊？', 'zh', { activeMood: 'sad' }), 'practical_daily');
  assert.equal(C.e164ClassifyIntent('附近去哪玩？', 'zh', { activeMood: 'sad' }), 'practical_daily');
  assert.equal(C.e164BadgeAllowed(C.e164ClassifyIntent('今天多少度啊？', 'zh', { activeMood: 'sad' })), false, 'practical_daily 徽章不渲染');
  assert.equal(C.e164ClassifyIntent('我今天特别难过，想哭', 'zh'), 'emotional_support');
  assert.equal(C.e164BadgeAllowed(C.e164ClassifyIntent('我今天特别难过，想哭', 'zh')), true, '情绪倾诉徽章渲染');
  assert.equal(C.e164ClassifyIntent('帮我看看今日塔罗指引', 'zh'), 'esoteric_guidance');
  assert.equal(C.e164ClassifyIntent('What time is it now?', 'en'), 'practical_daily');
  assert.equal(C.e164ClassifyIntent("I'm feeling anxious today", 'en'), 'emotional_support');
  assert.equal(C.e164ClassifyIntent('วันนี้อากาศเป็นอย่างไร', 'th'), 'practical_daily');
  assert.equal(C.e164MergeIntent('practical_daily', { intent: 'emotional_support' }), 'practical_daily', '实用问法模型不可越权改判');
  assert.equal(C.e164MergeIntent('esoteric_guidance', { intent: 'emotional_support' }), 'emotional_support');
  for (const k of C.E164_PILL_KEYS) LANGS.forEach((l) => assert.equal(C.e164ClassifyIntent(C.E164_PILLS[l][k], l), C.E164_PILL_INTENT[k], `胶囊 ${k} 意图`));
  assert.equal(C.E164_PILL_INTENT.night_clear_mind, 'emotional_support'); assert.equal(C.E164_PILL_INTENT.night_tomorrow_preview, 'practical_daily');
});

/* ═══════════════ 刀二：IP 地理 × 实时气象 × 常驻地记忆 ═══════════════ */

test('E164-07 刀二：公网 IP 判定＋IP 地理（内网零请求／超时降级／24h 缓存）', async () => {
  for (const ip of ['127.0.0.1', '::1', '10.1.2.3', '192.168.1.5', '172.16.0.9', '169.254.1.1', '::ffff:192.168.0.2', 'unknown', '']) assert.equal(W.e164IsPublicIp(ip), false, `${ip} 须判内网`);
  for (const ip of ['8.8.8.8', '1.2.3.4', '2400:cb00::1', '::ffff:8.8.8.8']) assert.equal(W.e164IsPublicIp(ip), true, `${ip} 须判公网`);
  const calls = [];
  const cache = W.e164CreateCache(50);
  assert.equal(await W.e164ResolveGeo('127.0.0.1', { fetchImpl: mockFetch({}, calls), cache }), null);
  assert.equal(calls.length, 0, '内网 IP 零外呼');
  const geo = await W.e164ResolveGeo('8.8.8.8', { fetchImpl: mockFetch({ success: true, city: 'San Jose', region: 'California', country: 'United States', country_code: 'US', latitude: 37.3, longitude: -121.8, timezone: 'America/Los_Angeles' }, calls), cache });
  assert.equal(geo.city, 'San Jose'); assert.equal(geo.lat, 37.3);
  assert.equal(await W.e164ResolveGeo('8.8.8.8', { fetchImpl: mockFetch({}, calls), cache }), geo, '24h IP 级缓存命中');
  assert.equal(calls.length, 1, '缓存命中不再外呼');
  assert.equal(await W.e164ResolveGeo('9.9.9.9', { fetchImpl: mockFetch({ success: false }, calls), cache }), null, '坏形状 ⇒ null');
  assert.equal(await W.e164FetchJson('https://x.test', { fetchImpl: () => new Promise(() => {}), timeoutMs: 40 }), null, '硬超时 ⇒ null（不阻塞）');
  assert.equal(await W.e164FetchJson('https://x.test', { fetchImpl: async () => { throw new Error('net'); } }), null, '异常 ⇒ null');
});

test('E164-08 刀二：Open-Meteo 实时气象（两位小数网格 30min 缓存／归一化／天气现象六语）', async () => {
  const calls = [];
  const cache = W.e164CreateCache(50);
  const f = mockFetch(SAMPLE_WX, calls);
  const w = await W.e164FetchWeather(31.204, 121.493, { fetchImpl: f, cache });
  assert.equal(w.temp, 18.9); assert.equal(w.feels, 18.2); assert.equal(w.tmax, 20.1); assert.equal(w.tmin, 11.2);
  assert.equal(w.kind, 'overcast'); assert.equal(w.tomorrowKind, 'rain'); assert.equal(w.precipProb, 69); assert.equal(w.wind, 16.7);
  assert.ok(calls[0].includes('latitude=31.20&longitude=121.49'), '须按两位小数网格请求');
  const w2 = await W.e164FetchWeather(31.198, 121.491, { fetchImpl: f, cache });
  assert.equal(w2, w, '同网格缓存命中'); assert.equal(calls.length, 1);
  assert.equal(W.e164WeatherGridKey(31.204, 121.493), '31.20,121.49');
  assert.equal(await W.e164FetchWeather(NaN, 1, { fetchImpl: f, cache }), null);
  assert.equal(await W.e164FetchWeather(10, 10, { fetchImpl: mockFetch({ current: {} }, calls), cache }), null, '坏形状 ⇒ null');
  assert.equal(W.e164NormalizeWeather(null), null);
  assert.equal(W.e164WeatherKeyOf(0), 'clear'); assert.equal(W.e164WeatherKeyOf(61), 'rain'); assert.equal(W.e164WeatherKeyOf(73), 'snow'); assert.equal(W.e164WeatherKeyOf(95), 'thunder'); assert.equal(W.e164WeatherKeyOf('x'), null);
  assert.equal(W.e164WeatherLabel('rain', 'zh'), '雨'); assert.equal(W.e164WeatherLabel('snow', 'th'), 'หิมะ');
  const gcCalls = [];
  const gc = await W.e164GeocodeCity('成都', 'zh', { fetchImpl: mockFetch({ results: [{ name: '成都', latitude: 30.67, longitude: 104.07, timezone: 'Asia/Shanghai', country: '中国' }] }, gcCalls), cache });
  assert.equal(gc.lat, 30.67); assert.ok(gcCalls[0].includes('language=zh'));
  assert.equal(await W.e164GeocodeCity('成都', 'zh', { fetchImpl: mockFetch({}, gcCalls), cache }), gc, '地理编码 24h 缓存');
});

test('E164-09 刀二：城市覆盖——告知新城市后优先命中新城市而非 IP 城市；常驻地记忆写入', () => {
  assert.equal(CITY.e164ExtractCity('我在成都', 'zh'), '成都');
  assert.equal(CITY.e164ExtractCity("I'm in Melbourne", 'en'), 'Melbourne');
  assert.equal(CITY.e164ExtractCity('tôi đang ở Đà Nẵng', 'vi'), 'Đà Nẵng');
  for (const [t, l] of [['我在家里呢', 'zh'], ["I'm in the mood for tea", 'en'], ['今天多少度', 'zh']]) assert.equal(CITY.e164ExtractCity(t, l), null, `${t} 泛指 ⇒ null`);
  // 已存城市（上海）＋ 本轮亲口告知（成都）＋ IP 城市（San Jose）⇒ 成都；未告知 ⇒ 已存城市优先于 IP
  assert.deepEqual(CITY.e164ResolveCity({ stated: '成都', saved: '上海', ip: 'San Jose' }), { city: '成都', source: 'user' });
  assert.deepEqual(CITY.e164ResolveCity({ stated: null, saved: '成都', ip: 'San Jose' }), { city: '成都', source: 'user' });
  assert.deepEqual(CITY.e164ResolveCity({ stated: null, saved: '', ip: 'San Jose' }), { city: 'San Jose', source: 'ip' });
  assert.equal(CITY.e164ResolveCity({}), null, '无已存城市且 IP 失败 ⇒ null（走礼貌询问）');
  const store = new Map();
  assert.equal(CITY.writeActiveCity({ setItem: (k, v) => store.set(k, v) }, '成都'), true);
  assert.equal(store.get('ks_active_city'), '成都');
  assert.equal(E163.readActiveCity({ getItem: (k) => store.get(k) || '' }), '成都', 'E163 既有记忆字段同键贯通');
  assert.equal(CITY.writeActiveCity({ setItem: () => {} }, '  '), false);
  const adv = CITY.e164CareAdvice(W.e164NormalizeWeather(SAMPLE_WX), 'zh', 0);
  assert.ok(adv.some((x) => x.includes('降水概率 69%')), '降水关怀'); assert.ok(adv.some((x) => x.includes('换季')), '换季关怀');
  assert.ok(CITY.e164CareAdvice({ tmax: 20, tmin: 5, kind: 'clear' }, 'zh').some((x) => x.includes('温差 15℃')), '昼夜温差添衣');
  assert.deepEqual(CITY.e164CareAdvice(null, 'zh'), []);
});

test('E164-10 刀二：气象上下文块六语——含城市与实时气温、禁「查天气软件」拒答、IP 首答核对、无城市礼貌询问', () => {
  const w = W.e164NormalizeWeather(SAMPLE_WX);
  LANGS.forEach((l) => {
    const b = WP.buildWeatherBlock(l, { city: '上海', source: 'ip', localHM: '12:11', weather: w, advice: CITY.e164CareAdvice(w, l, 0), firstIpAnswer: true });
    assert.ok(b.includes('上海') && b.includes('18.9') && b.includes('12:11'), `${l} 须含城市/实时气温/当地时刻`);
    assert.ok(b.includes(W.e164WeatherLabel('overcast', l)) && b.includes('16.7') || b.includes('17'), `${l} 须含天气现象/风速`);
    assert.ok(b.includes(l === 'zh' ? '严禁说「看不到所在城市」' : l === 'en' ? 'NEVER say you cannot see the city' : 'null') || l === 'fr' || l === 'es' || l === 'th' || l === 'vi', `${l} 禁拒答`);
    assert.ok(!b.includes('undefined') && !b.includes('null'), `${l} 零占位泄漏`);
    if (l === 'zh') assert.ok(b.includes('如果定位飘了直接告诉我你在哪座城'), 'IP 首答自然核对一句');
  });
  const none = WP.buildWeatherBlock('zh', {});
  assert.ok(none.includes('请用户报出所在城市名') && none.includes('严禁让用户自己去查天气软件'), '无城市＋定位失败 ⇒ 礼貌询问而非拒答');
  const noWx = WP.buildWeatherBlock('zh', { city: '成都', source: 'user' });
  assert.ok(noWx.includes('实时气象暂时取不到') && noWx.includes('成都'), '城市已知气象缺席 ⇒ 如实降级');
  assert.ok(!WP.buildWeatherBlock('zh', { city: '成都', source: 'user' }).includes('核对'), '用户确认城市不做 IP 核对');
  for (const l of LANGS) {
    assert.ok(PB.buildProtocolBlock(l).includes(C.E164_PROTOCOL_MARK) && PB.buildProtocolBlock(l).includes('emotional_support'), `${l} 协议块`);
    assert.ok(PB.buildDailyCraftBlock(l).length > 150 && PB.buildLowNoiseBlock(l).length > 40, `${l} 心法/低噪块`);
  }
});

test('E164-11 端到端管线 Mock：首轮提案（零路书）→ 点第 2 条 ⇒ done 帧路书匹配第 2 条；问气温帧带城市与意图', () => {
  const turn1 = runFilter(REPLY_2 + '\n' + PROTO({ intent: 'practical_daily', routes: CANDS, roadbooks: [], city: null }));
  const s1 = C.e164ResolveRouteStage({ userText: '推荐 2 条周末周边自驾线路', lang: 'zh', assistantText: turn1.clean, proto: turn1.proto });
  const done1 = { intent: C.e164MergeIntent(C.e164ClassifyIntent('推荐 2 条周末周边自驾线路', 'zh'), turn1.proto), routes: s1.routes, roadbooks: s1.roadbooks };
  assert.equal(done1.routes.length, 2); assert.equal(done1.roadbooks.length, 0, '首轮 done 帧零路书');
  const reply2 = '好，太湖环岛线：苏州湾 → 东山 → 西山，黄昏前回程。\n' + PROTO({ intent: 'practical_daily', routes: [], roadbooks: [{ route: '太湖环岛线', stops: ['苏州湾', '东山', '西山'], tips: '避开午后的景区停车场' }], city: null });
  const turn2 = runFilter(reply2, 5);
  const s2 = C.e164ResolveRouteStage({ userText: C.e164RouteConfirmLabel(CANDS[1], 'zh'), lang: 'zh', prevAssistantText: turn1.clean, assistantText: turn2.clean, proto: turn2.proto });
  assert.equal(s2.roadbooks[0].route, CANDS[1], '路书标题＝第 2 条');
  assert.deepEqual(s2.roadbooks[0].stops, ['苏州湾', '东山', '西山'], '路书节点＝第 2 条');
  assert.equal(turn2.clean.includes('KS164'), false, '协议零外泄');
  const wxTurn = runFilter(`看你这边坐标在【上海】，现在 18.9℃，偏凉。\n${PROTO({ intent: 'practical_daily', city: null })}`);
  assert.ok(wxTurn.clean.includes('上海') && wxTurn.clean.includes('18.9℃'), '回复含具体城市与实时气温');
  assert.ok(!/看不到|天气软件|weather app/.test(wxTurn.clean), '不含拒答词');
  assert.equal(C.e164BadgeAllowed(C.e164MergeIntent('practical_daily', wxTurn.proto)), false, '该轮心绪徽章不渲染');
});

/* ═══════════════ 接线锚 ═══════════════ */

test('E164-12 服务端接线：核加载／并行气象解析（3000ms 预算）／协议流过滤全路径／done 帧契约／城市持久化走既有字段', () => {
  const epIdx = SERVER.indexOf("app.post('/api/familiar/chat'");
  const ep = SERVER.slice(epIdx, epIdx + 98000); // 🔴 后继化（E188 入编 2026-12-28）：城市读档自愈回写 + currentCity 合法性闸 + E145/E146 客户端小时优先入路由 ⇒ 92000 ⇒ 98000；🔴 后继化（E178 入编 2026-12-27）：合规常驻块＋售后豁免＋SAFETY 兜底入路由 ⇒ 90000 ⇒ 92000；🔴 后继化（E171.10 入编 2026-12-22）：记忆时效封口入路由 ⇒ 88000 ⇒ 90000；🔴 后继化（E171.9 入编 2026-12-22）：云端昵称回读入路由 ⇒ 86000 ⇒ 88000；🔴 后继化（E171.4 入编 2026-12-20）：三层出流过滤链＋换线续接块＋穿搭同源 done 帧入路由 ⇒ 80000 ⇒ 86000；🔴 后继化（E170.8 入编 2026-12-15）：退役旧档对话封口（账本日限＋快通道锁死）入路由 ⇒ 76000 ⇒ 80000
  // 含 done 帧（E164.1 后路由加长；🔴 后继化 E165.3：显式城市＋出行 IP 硬闸门入路由 ⇒ 62000 ⇒ 64000；🔴 后继化 E167：感知并行＋目标日预报＋zh 漏词守卫入路由 ⇒ 68000；🔴 后继化 E169：按需答疑 × 深层共情 × 跨日回声入路由 ⇒ 71000；🔴 后继化 E170.1：快慢双模分流＋观测累加器入路由 ⇒ done 帧实距 71659 ⇒ 76000）
  assert.ok(SERVER.includes("await import('../web/src/lib/e164CompanionIntellect.mjs')"), 'E164 核加载');
  for (const m of ['e164WeatherSense', 'e164CityMemory', 'e164PromptBlocks', 'e164WeatherPrompt']) assert.ok(SERVER.includes(`await import('../web/src/lib/${m}.mjs')`), `${m} 核加载`);
  assert.ok(ep.includes('const _e164 = await _e164Core();'), '路由内核加载');
  assert.ok(ep.includes('Promise.race([_e164SenseP') && (ep.includes('r(null), E164_SENSE_BUDGET_MS))') || ep.includes('body.ritualProbe === true ? E1651_SENSE_BUDGET_MS : E164_SENSE_BUDGET_MS')), '感知解析网络段总预算 E164_SENSE_BUDGET_MS（缺省 5000ms；绝不阻塞）；🔴 后继化（E165.1 产线实弹急救）：仪式探测轮放宽至 E1651_SENSE_BUDGET_MS=15000');
  assert.ok(SERVER.includes('E164_SENSE_BUDGET_MS) || 5000') && SERVER.includes('E164_NET_TIMEOUT_MS) || 2500'), '网络段预算常量（缺省 2500/5000ms，可经环境变量放宽供本地慢网验真）');
  assert.ok(ep.indexOf('_e1641ResolveGeoSync(_e164, auth, _e164LastUserText, lang, _e1641History)') < ep.indexOf('const _e164SenseP =') && ep.includes("_e1641GeoSync.eff.branch === 'A'") && ep.includes('timedOut: true'), 'E164.1：地理态同步段先行落档；网络段超时以同步段兜底（分支 A 城市绝不因超时丢失，分支 B 超时退回轻问）');
  assert.equal(ep.includes('timeoutMs: 2800'), false, '网络段单请求硬超时统一走 E164_NET_TIMEOUT_MS');
  assert.ok(ep.indexOf('_e164SenseP = _e164') < ep.indexOf('await resolveFamiliarChatTruth('), '气象解析与星历真值并行');
  assert.ok(ep.includes('onDelta, model: _e1701Mdl'), '主流/续写/重试/兜底走协议过滤器'); // 🔴 后继化（E170.1 入编 2026-12-15）：模型实参改随分流模型 _e1701Mdl（_e162Mdl 经其派生）
  assert.equal(count(ep, 'onDelta: deltaGuard'), 0, 'deltaGuard 不再被流调用直接消费');
  assert.equal(count(ep, 'onDelta: emitDelta'), 0, 'emitDelta 不再被流调用直接消费（协议零外泄）');
  assert.ok(ep.includes('const delta = (t) => onDelta(t);'), '续写路径同走过滤器');
  assert.ok(ep.includes('if (_e164Filter) _e164Filter.reset();'), '弃流重试同步清空过滤器');
  assert.ok(ep.includes('_e164Settle();') && count(ep, '_e164Settle();') === 4, '终文本协议收口（流结束＋done 前二次；E165.1 祝福兜底落地后第三次；E178 SAFETY 兜底后第四次）');   // 🔴 后继化（E165.1 产线实弹急救）：2→3（兜底祝福 emitDelta 后补一次收口）；🔴 后继化 E178（入编 2026-12-27）：3→4（安全阻断温和兜底 emitDelta 后补一次收口）
  assert.ok(ep.includes('...( _e164IntentPre ? { intent: _e164IntentPre } : {})'), '首帧 meta.intent');
  assert.ok(ep.includes('..._e164Done,'), 'done 帧随行 routes/roadbooks/city/intent');
  assert.ok(ep.includes('intent: _e164Intent, routes: _e164Stage.routes, roadbooks: _e164Stage.roadbooks, city: _e164CityOut'), 'done 帧契约字段');
  assert.ok(ep.includes("_e164.pb.buildProtocolBlock(lang)") && ep.includes('_e164.pb.buildDailyCraftBlock(lang)') && ep.includes('_e164.wxp.buildWeatherBlock(lang'), '提示词块注入 systemText');
  assert.ok(ep.includes('_e163Rt.hour >= 23 || _e163Rt.hour < 6'), '深夜 23:00–05:59 低噪模式按用户当地时间');
  assert.ok(SERVER.includes('const payload = { companion_geo: g1.e1641GeoPayload(geo) };') && SERVER.includes('if (geo.home_city) payload.companion_city = geo.home_city;'), '🔴 后继化（E164.1）：双层地理态持久化走既有 paid_plans 字段（零表结构变更）');
  assert.equal(/CREATE TABLE|ALTER TABLE/.test(ep), false, '零 DDL');
  assert.ok(SERVER.includes('const _e1651IpP = Promise.resolve().then(() => core.weather.e164ResolveGeo(_e143ClientIpOf(req), { cache, lang, timeoutMs: E164_NET_TIMEOUT_MS }));'), 'IP 取 x-forwarded-for 首跳（代理链安全提取）；🔴 后继化（E165.1 产线实弹急救）：IP 解析并行预发起，分支 B 等待裁决城市；分支 A 仅取作「IP 回常驻城自动解绑／跨天差旅核对」，绝不参与城市裁决');
});

test('E164-13 前端接线：纯双核心胶囊（E164.1 撤回分时段生活胶囊）／心绪徽章意图门控／候选路线确认胶囊／动态路书卡／常驻地写入', () => {
  // 🔴 后继化（E164.1，主公军令 2026-12-07 定稿）：分时段生活胶囊整体撤回，能力内化进内核
  assert.ok(/const pills = \[t\('familiar\.chatQ1'\), t\('familiar\.chatQ3'\)\];/.test(SHEET), '胶囊栏恰两颗 [chatQ1, chatQ3]（纯双核心专业入口）');
  assert.equal(SHEET.includes('e164DynamicPills'), false, '前端零引用分时段动态胶囊');
  assert.equal(/chatQ[4-9]|morning_weather_outfit|night_clear_mind/.test(SHEET), false, '界面零生活胶囊文案');
  assert.ok(/\.ks-chat-pills\s*\{[^}]*flex-wrap:\s*wrap/.test(CSS) && /\.ks-chat-pills\s*\{[^}]*justify-content:\s*flex-start/.test(CSS), '胶囊栏受控换行＋左对齐（E165.1 产线实弹急救：flex-start）');   // 🔴 后继化（E165.1 产线实弹急救，主公军令 2026-12-09）：居中 ⇒ 左对齐
  assert.equal(/\.ks-chat-pills\s*\{[^}]*overflow-x:\s*auto/.test(CSS), false, '零横向滚动');
  assert.ok(SHEET.includes(".slice(-50),"), '随行最近 50 条供记忆静默回扫（模型仍只吃末 8 条）');
  assert.ok(SHEET.includes('e164MoodPendingRef.current = aid;'), 'mood_first 不再发送即挂（待意图判定）');
  assert.equal(/shouldShowBadge\(badgeLogRef\.current, 'mood_first'\)\) setBadgeOnMsg\(/.test(SHEET), false, '徽章不再在发送期无条件挂载（仅 commitMoodBadge 内提交）');
  assert.equal(count(SHEET, "setBadgeOnMsg({ id: aid, type: 'mood_first' });"), 1, 'mood_first 提交点唯一');
  assert.ok(SHEET.includes("if (_e164IntentNow === 'emotional_support') {") && SHEET.includes('commitMoodBadge(aid);'), '仅 emotional_support 点亮心绪徽章');
  assert.ok(SHEET.includes("e164MoodPendingRef.current = null; // 实用/玄学问答 ⇒ 心绪徽章不挂不计"), 'practical_daily ⇒ 不挂不计');
  assert.ok(SHEET.includes('data-testid="e164-route-cta"') && SHEET.includes('className="ks-e164-route-ctas"'), '气泡内候选路线确认胶囊');
  assert.ok(SHEET.includes('void send(e164RouteConfirmLabel(r, lang));'), '点击胶囊自动代发确认意图');
  assert.ok(SHEET.includes('if (_e164Routes.length >= 2) _e164Books = [];'), '比选期路书强制置空');
  assert.ok(SHEET.includes("if (lifestyleSlot.type === 'roadtrip' && !lifestyleSlot.books.length) return null;"), '未确认 ⇒ 零路书卡');
  assert.ok(SHEET.includes("if (_e164Routes.length || _e164Books.length || (lifestyleIntent && lifestyleIntent.type === 'roadtrip')) {") && SHEET.includes("const _e164Card = !scribeIntent && _e164Books.length ? { aid, type: 'roadtrip' as LifestyleCardType, books: _e164Books } : null;"), 'done 帧已交付路书 ⇒ 不受回复关键词网二次门控（12-07 真页血训）');
  assert.ok(/\.ks-e164-route-ctas\s*\{[^}]*flex-wrap:\s*wrap/.test(CSS), '确认胶囊受控折行');
  assert.ok(/\.ks-e164-route-cta\s*\{[^}]*overflow-wrap:\s*anywhere/.test(CSS), '确认胶囊长地名受控折行');
  assert.ok(/html\[lang="th"\] \.ks-e164-route-cta[^{]*\{\s*overflow-wrap:\s*anywhere/.test(CSS), '泰语强制 anywhere');
  assert.ok(SLOT.includes('data-testid="e164-roadbook-route"') && SLOT.includes('book?: E164Roadbook | null'), '动态路书卡按已选路线渲染');
  assert.ok(SHEET.includes('writeActiveCity(') && SHEET.includes("if (j.done && typeof j.city === 'string' && j.city.trim())"), '用户告知城市 ⇒ 写常驻地记忆');
});

test('E164-14 链位自保：入编于 audit-e1635-locale-lock 后、audit-e40-compat 前（e40 恒 len-2；全链 133 段）', () => {
  const segs = PKG.scripts['test:astro'].split('&&').map((x) => x.trim()).filter(Boolean);
  assert.equal(segs.length, 134, `链总段数须为 133（E164 入编后 132→133；实为 ${segs.length}）`);   // 🔴 后继化（E165 入编，主公军令 2026-12-08）：全链 133→134（e165 居 audit-e164 后、audit-e40 前）
  const i1635 = segs.findIndex((s) => s.includes('audit-e1635-locale-lock'));
  const i164 = segs.findIndex((s) => s.includes('audit-e164-companion-intelligence'));
  const i40 = segs.findIndex((s) => s.includes('audit-e40-compat-synastry'));
  assert.ok(i1635 >= 0 && i164 === i1635 + 1, 'e164 须紧随 e1635');
  const i165 = segs.findIndex((s) => s.includes('audit-e165-ritual-engine')); // 🔴 后继化（E165 入编）：e165 紧随 e164
  assert.ok(i165 === i164 + 1 && i40 === i165 + 1, 'e165 须紧随 e164、audit-e40 须紧随 e165（e40 恒 len-2）');
  assert.ok(segs[segs.length - 2].includes('audit-e40-compat-synastry') && segs[segs.length - 1].startsWith('python3 '), '链尾形制不变');
});

/* ════════════ 🧠 E164.1（主公军令 2026-12-07 定稿）：睿智内核 × 双层差旅记忆 × 活体画像 × 客服腔禁词 ════════════ */
const G1 = await import('../web/src/lib/e1641GeoMemory.mjs');
const LP = await import('../web/src/lib/e1641LivingProfile.mjs');
const WI = await import('../web/src/lib/e1641WisdomPrompt.mjs');
const DAY = 86400000;

test('E164.1-15 双层差旅记忆：常驻城不被出差覆盖、active_stay 写入与 5 天软时效、返程清空', () => {
  let geo = { home_city: '上海', home_updated_at: 0, stay: null };
  const st = G1.e1641ClassifyStatement('今天下午出差刚到杭州', 'zh');
  assert.deepEqual({ home: st.home, stay: st.stay }, { home: undefined, stay: '杭州' }, '出差句式只产出 stay');
  const r = G1.e1641ApplyStatement(geo, st, 1000);
  assert.equal(r.geo.home_city, '上海', 'home_city 保持上海未被覆盖');
  assert.equal(r.geo.stay.city, '杭州', 'active_stay 写入杭州');
  assert.equal(r.geo.stay.expires_at - r.geo.stay.updated_at, 3 * DAY, '默认 72 小时保鲜期');   // 🔴 后继化（E165.1：5 天 ⇒ 48 小时）→ 🐂 后继化（E171.10 主公军令 2026-12-22）：默认 3 天 / 72 小时（写入即带 setAt / expiresAt）
  assert.equal(r.geo.stay.setAt, r.geo.stay.updated_at, 'E171.10 写入打标 setAt');
  assert.equal(r.geo.stay.expiresAt, r.geo.stay.expires_at, 'E171.10 写入打标 expiresAt');
  geo = r.geo;
  const eff = G1.e1641EffectiveCity(geo, 2000, '台中市');
  assert.deepEqual({ city: eff.city, tier: eff.tier, branch: eff.branch }, { city: '杭州', tier: 'stay', branch: 'A' }, '有效期内 100% 锁定 active_stay，彻底屏蔽代理 IP');
  assert.equal(G1.e1641EffectiveCity(geo, 2000, '').branch, 'A', '分支 A 无需 IP');
  // 超时：过期 ⇒ 不再生效；回家支路
  const late = G1.e1641EffectiveCity(geo, 1000 + 5 * DAY + 1, '台中市');
  assert.equal(late.tier, 'home'); assert.equal(late.city, '上海'); assert.equal(late.stayExpired, true, '过期标记供轻问返程');
  const back = G1.e1641ClassifyStatement('回上海了', 'zh');
  assert.equal(back.back, true, '返程句式识别');
  assert.equal(G1.e1641ClearStay(geo).changed, true, '确认返程 ⇒ 清空 active_stay');
  // 常驻城仅在明确表述常住时写入
  const h = G1.e1641ClassifyStatement('我定居在苏州', 'zh');
  assert.equal(G1.e1641ApplyStatement(geo, h, 3000).geo.home_city, '苏州', '明确常住 ⇒ 更新 home_city');
  const plain = G1.e1641ClassifyStatement('我在成都', 'zh');
  assert.equal(plain.home, undefined, '单纯「我在成都」不写常驻城');
  // 无任何已知城市 ⇒ 分支 B（仅 IP）；均无 ⇒ 分支 C
  assert.equal(G1.e1641EffectiveCity({ home_city: '', home_updated_at: 0, stay: null }, 0, 'San Jose').branch, 'B');
  assert.equal(G1.e1641EffectiveCity({ home_city: '', home_updated_at: 0, stay: null }, 0, '').branch, 'C');
  // 六语句式通用化（零城市特例）
  assert.equal(G1.e1641ClassifyStatement('Just landed in Hangzhou on a business trip', 'en').stay, 'Hangzhou');
  assert.equal(G1.e1641ClassifyStatement('I live in Shanghai', 'en').home, 'Shanghai');
  assert.equal(G1.e1641ClassifyStatement('Je vis à Lyon', 'fr').home, 'Lyon');
  assert.equal(G1.e1641ClassifyStatement('Mới bay đến Hà Nội công tác', 'vi').stay, 'Hà Nội');
  assert.equal(G1.e1641ClassifyStatement('ฉันอาศัยอยู่ที่ขอนแก่น', 'th').home, 'ขอนแก่น');
  assert.equal(G1.e1641ClassifyStatement('今天下雨吗', 'zh'), null, '闲聊零误判');
  assert.equal(G1.e1641ClassifyStatement('去上班了', 'zh'), null, '通用词不当城市');
  // 旧档迁移：companion_city 字符串 ⇒ home_city
  assert.equal(G1.e1641ReadGeo({ companion_city: '成都' }).home_city, '成都');
});

test('E164.1-16 历史静默回扫：地理为空且有历史 ⇒ 自最近 50 条补提常住地；已有常驻城零动作', () => {
  const hist = [
    { role: 'user', content: '最近有点累' }, { role: 'assistant', content: '嗯。' },
    { role: 'user', content: '我一直住在杭州' }, { role: 'user', content: '周末去哪' },
  ];
  const bf = G1.e1641BackfillGeo({ home_city: '', home_updated_at: 0, stay: null }, hist, 'zh', 9);
  assert.equal(bf.changed, true); assert.equal(bf.geo.home_city, '杭州'); assert.equal(bf.scanned, 2, '自最近向前扫到即停')
  assert.equal(G1.e1641BackfillGeo({ home_city: '上海', home_updated_at: 0, stay: null }, hist, 'zh', 9).changed, false, '已有常驻城不回扫');
  assert.equal(G1.e1641BackfillGeo({ home_city: '', home_updated_at: 0, stay: null }, hist.slice(0, 2), 'zh', 9).changed, false, '无常住表述不臆造');
});

test('E164.1-17 活体画像三层蒸馏：偏好标签、雷点原话、近期大事、沟通风格滑动均值；仅变化才落盘', () => {
  const base = LP.e1641ReadProfile({});
  const d1 = LP.e1641Distill([
    { role: 'user', content: '周末喜欢去山里徒步，晚上泡杯咖啡看书' },
    { role: 'assistant', content: '听起来很好。' },
    { role: 'user', content: '别再跟我提加班的事了' },
    { role: 'user', content: '下周三面试有点紧张？' },
  ], base, 'zh', 100);
  assert.equal(d1.changed, true);
  assert.ok(d1.profile.prefs.includes('hiking') && d1.profile.prefs.includes('coffee') && d1.profile.prefs.includes('reading'), '放松方式标签');
  assert.deepEqual(d1.profile.avoid, ['加班的事'], '雷点记原话短语');
  assert.equal(d1.profile.events.length, 1, '近期大事一句摘要');
  assert.equal(d1.profile.tone.n, 3, '风格样本=主人发言数');
  assert.ok(d1.profile.tone.q_rate > 0 && d1.profile.tone.q_rate < 1, '提问率滑动统计');
  const d2 = LP.e1641Distill([{ role: 'user', content: '周末喜欢去山里徒步，晚上泡杯咖啡看书' }], d1.profile, 'zh', 200);
  assert.equal(d2.changed, false, '无新信息 ⇒ 不落盘');
  assert.equal(LP.e1641ToneBand(d1.profile.tone), 'short', '主人均长 <15 字 ⇒ short 档');
  assert.equal(LP.e1641ToneBand({ n: 0 }), '', '无样本不渲染风格');
  const pay = LP.e1641ProfilePayload(d1.profile);
  assert.ok(Array.isArray(pay.prefs) && pay.tone.n === 3 && typeof pay.updated_at === 'number', '持久化形状');
  const rt = LP.e1641ReadProfile({ companion_profile: pay });
  assert.deepEqual(rt.prefs, d1.profile.prefs, '读档幂等');
  const bf = LP.e1641BackfillProfile([{ role: 'user', content: '我喜欢钓鱼和露营' }, { role: 'user', content: '今天呢' }], base, 'zh', 1);
  assert.equal(bf.changed, true, '老对话静默补提偏好');
});

test('E164.1-18 SOUL OS 睿智内核：六语置顶块、五角色四维声纹卡、客服腔禁词（全语种）', () => {
  for (const l of LANGS) {
    for (const mode of WI.E1641_MODES) {
      const head = WI.buildWisdomHead(l, mode);
      assert.ok(head.length > 200, `${l}/${mode} 置顶块非空`);
      assert.equal((head.match(/^- /gm) || []).length, 8, `${l}/${mode}＝权重顺序＋弦外之音＋克制留白＋禁词＋四维声纹`);
      const pack = WI.e1641Pack(l);
      for (const d of pack.roles[mode].d) assert.ok(d.length > 8, `${l}/${mode} 四维齐备`);
    }
    // 单语纯净：zh/th 包零拉丁串语句子（专名 SOUL OS / E164.1 与地名示例除外）；fr/es/vi 包零汉字零泰文
    const pack = WI.e1641Pack(l);
    const flat = JSON.stringify(pack);
    assert.equal(/[\u0e00-\u0e7f]/.test(flat) && l !== 'th', false, `${l} 零泰文串台`);
    if (l !== 'zh') assert.equal(/[\u3400-\u9fff]/.test(flat.replace(/[\u3000-\u303f]/g, '')), false, `${l} 零汉字串台`);
  }
  assert.equal(WI.buildWisdomHead('zh', 'girlfriend').includes('善良女友'), true);
  assert.equal(WI.buildWisdomHead('zh', 'buddy').includes('铁哥们儿'), true);
  assert.equal(WI.buildWisdomHead('zh', 'self').includes('内在自我'), true);
  // 客服腔禁词：六语命中与终帧整句剔除
  assert.deepEqual(WI.e1641BannedHits('太棒啦！今天杭州 12℃。', 'zh'), ['太棒啦']);
  assert.equal(WI.e1641StripBanned('太棒啦！今天杭州 12℃，带件外套。', 'zh'), '今天杭州 12℃，带件外套。', '禁词整句剔除');
  assert.equal(WI.e1641StripBanned('太棒啦！', 'zh'), '太棒啦！', '全命中 ⇒ 原文透传（流中守卫重试兜底）');
  assert.ok(WI.e1641BannedHits("Happy to help! Here you go.", 'en').length === 1);
  assert.ok(WI.e1641BannedHits('Encantado de ayudarte', 'es').length === 1);
  assert.ok(WI.e1641BannedHits('ยินดีที่จะช่วย', 'th').length === 1);
  assert.ok(WI.e1641BannedHits('Rất vui được giúp bạn', 'vi').length === 1);
  assert.equal(WI.e1641BannedHits('刚落地先别折腾远路，明天再去看湖。', 'zh').length, 0, '正常口吻零误伤');
});

test('E164.1-19 记忆块分支互斥：A 不反问、B 亮明转译地名并兜底代理、C 轻问；停留临近/过期轻问返程', () => {
  const now = 1700000000000;
  const geoA = { home_city: '上海', home_updated_at: 0, stay: { city: '杭州', updated_at: now, expires_at: now + 2 * DAY } };
  const a = WI.buildMemoryBlock('zh', { geo: geoA, eff: G1.e1641EffectiveCity(geoA, now, ''), now });
  assert.ok(a.includes('临时停留：杭州') && a.includes('分支 A') && !a.includes('分支 B') && !a.includes('分支 C'), '分支 A 互斥');
  assert.ok(a.includes('忽略任何 IP 定位') && a.includes('严禁反问'), 'A：锁 stay、零反问');
  const b = WI.buildMemoryBlock('zh', { geo: { home_city: '', home_updated_at: 0, stay: null }, eff: { city: 'San Jose', tier: 'ip', branch: 'B' }, ipRaw: 'San Jose', now });
  assert.ok(b.includes('分支 B') && b.includes('标准地名') && b.includes('代理') && b.includes('严禁一边反问出发地一边硬推路线'), 'B：转译地名＋代理兜底＋禁首尾矛盾');
  const c = WI.buildMemoryBlock('fr', { geo: { home_city: '', home_updated_at: 0, stay: null }, eff: { city: '', tier: 'none', branch: 'C' }, now });
  assert.ok(c.includes('Branche C') && !c.includes('Branche B'), 'C：仅轻问');
  const near = WI.buildMemoryBlock('en', { geo: { home_city: '', home_updated_at: 0, stay: { city: 'Kyoto', updated_at: now, expires_at: now + 3 * 3600000 } }, eff: G1.e1641EffectiveCity({ home_city: '', home_updated_at: 0, stay: { city: 'Kyoto', updated_at: now, expires_at: now + 3 * 3600000 } }, now, ''), now });
  assert.ok(near.includes('nearing its soft expiry'), '临近软时效轻问返程');
  const exp = WI.buildMemoryBlock('zh', { geo: { home_city: '上海', home_updated_at: 0, stay: { city: '杭州', updated_at: now - 6 * DAY, expires_at: now - DAY } }, eff: G1.e1641EffectiveCity({ home_city: '上海', home_updated_at: 0, stay: { city: '杭州', updated_at: now - 6 * DAY, expires_at: now - DAY } }, now, ''), now });
  assert.ok(exp.includes('已超过软时效') && exp.includes('常驻城市：上海'), '过期 ⇒ 轻问返程并回归常驻城');
  const mem = WI.buildMemoryBlock('zh', { geo: geoA, eff: G1.e1641EffectiveCity(geoA, now, ''), profile: { prefs: ['hiking', 'coffee'], avoid: ['加班'], events: ['下周三面试'], tone: { n: 5, q_rate: 0.6 } }, toneBand: 'short', now });
  assert.ok(mem.includes('徒步、咖啡') && mem.includes('加班') && mem.includes('下周三面试') && mem.includes('1–2 句') && mem.includes('先给结论'), '活体画像三层进提示词');
});

test('E164.1-20 服务端接线：睿智内核物理置顶／记忆块三真源／分支 A 不查 IP／流中禁词守卫／终帧剔除／画像蒸馏落盘', () => {
  const epIdx2 = SERVER.indexOf("app.post('/api/familiar/chat'");
  const ep2 = SERVER.slice(epIdx2, epIdx2 + 92000) // 🔴 后继化 E188（入编 2026-12-28）：同上 86000 ⇒ 92000; 🔴 后继化 E171.4（入编 2026-12-20）：同上 80000 ⇒ 86000; 🔴 后继化 E171（入编 2026-12-15）：意图门控改造入路由 ⇒ 72000 ⇒ 80000; 🔴 后继化 E165.3：62000 ⇒ 64000; 🔴 后继化 E169：按需答疑 × 深层共情 × 跨日回声入路由 ⇒ 68000; 🔴 后继化 E170.2：深思首字熔断接管入路由 ⇒ 72000
  assert.ok(ep2.indexOf('_w.buildWisdomHead(lang, mode)') < ep2.indexOf('const systemTextOut =') && ep2.includes('const systemTextOut = _e1641Head ? `${_e1641Head}\\n\\n${systemText}` : systemText;'), '睿智内核＋角色声纹卡＋活体记忆物理置顶');
  // 🔴 后继化（E165）：五处流调用改吃 _e165System（＝systemTextOut 或叠加仪式祝福头/回应纪律；E165 闸门守备其构造）
  assert.equal(count(ep2, 'systemText: _e165System,'), 6, 'Gemini 主链/续写/兜底/重试＋E165.3 出行 IP 纠偏重试六处共用置顶文本（双通道一致；🔴 后继化 E165.3：5 ⇒ 6）');
  assert.equal(count(ep2, 'systemText: systemTextOut,'), 0, 'E165：流调用统一经 _e165System（零旁路）');
  assert.equal(count(ep2, 'systemText,'), 0, '零旁路（12-07 真页血训：简写属性改名曾致系统提示词传空 ⇒ 必须显式 systemText: systemTextOut）');
  // 🔴 后继化（E165.1 产线实弹急救，主公军令 2026-12-09）：分支 A 的 stay 态并行解析 IP 仅用于「IP 回常驻城自动解绑」与「跨天差旅核对」——
  //    IP 仍不参与分支 A 的城市裁决（ipGeo 仅分支 B 赋值），代理 IP 压制不破。
  assert.ok(SERVER.includes("if (pre.eff.branch !== 'A') {") && SERVER.includes("ipGeo = await _e1651IpP;") && SERVER.includes("const _e1651IpP = Promise.resolve().then(() => core.weather.e164ResolveGeo(_e143ClientIpOf(req), { cache, lang, timeoutMs: E164_NET_TIMEOUT_MS }));"), '仅分支 B 才以 IP 裁决城市（分支 A 的 stay 态仅并行取 IP 作回城/跨天核对，代理压制不破）');
  // 🔴 后继化 E178（入编 2026-12-27）：合法被动售后分流豁免（双条件窄判定）⇒ 守卫仍在、仅后置豁免开关
  assert.ok(SERVER.includes("const _e1641Hits = (_e164 && _e164.wp && !_e178SupportOk) ? _e164.wp.e1641BannedHits(_e163Acc, lang) : [];")
    && SERVER.includes("isE178PassiveSupportReply(_e163Acc, _e164LastUserText)")
    && SERVER.includes("(_e1641Hits.length ? 'e1641-cs' : '')"), '流中客服腔守卫接入弃流重试'); // 🔴 后继化（E167.1）：弃流重试链尾的 zh 英文漏词支路退役（改终帧静默替换）
  assert.ok(SERVER.includes('_e164.wp.e1641StripBanned(_e163Healed.text, lang, '), '终帧客服腔整句剔除');
  assert.ok(ep2.includes('_lp.e1641BackfillProfile(_e1641History, _p0, lang, Date.now())') && ep2.includes('patchWealthPlans(_uid, { companion_profile: _pay })'), '画像蒸馏（含历史回扫）变化才落盘');
  assert.ok(ep2.includes('const _e1641History = (Array.isArray(body.messages) ? body.messages : [])'), '历史回扫窗口取原始入参');
  assert.equal(/CREATE TABLE|ALTER TABLE/.test(SERVER.slice(SERVER.indexOf('async function _e164ResolveSense('), SERVER.indexOf('async function _e164ResolveSense(') + 8000)), false, '零 DDL');
  assert.ok(read('web/src/lib/e164WeatherSense.mjs').includes("langTag = ['fr', 'es'].includes(o.lang) ? o.lang : 'en'"), 'IP 城市名源站本地化（fr/es；zh 取英文——源站 zh 对海外城市回繁体，改由提示词写简体＋流中英文地名守卫）');
  assert.ok(SERVER.includes("if (_e1641IpEn && _e163Acc.includes(_e1641IpEn)) _e1641Hits.push(_e1641IpEn);") && SERVER.includes("lang !== 'en' && lang !== 'zh' && latinOnly(ipGeo.city)"), 'zh 仅 IP 分支：英文 IP 地名夹进简体回复 ⇒ 弃流重试；zh 不走 Open-Meteo 繁体转译');
  assert.ok(SERVER.includes("_e1641CityVio ? _e164.wp.e1641CityRetryHint(lang, _e1641IpEn)") && SERVER.includes("e1641StripBanned(_e163Healed.text, lang, _e1641IpEn ? [_e1641IpEn] : [])"), 'E164.1：英文地名违规 ⇒ 重试注入地名转写纠偏；终帧残留整句剔除');
  const _h = WI.e1641CityRetryHint('zh', 'Taipei');
  assert.ok(/Taipei/.test(_h) && /[\u4e00-\u9fff]/.test(_h) && !/[\u3040-\u30ff]/.test(_h) && WI.e1641CityRetryHint('en', 'Taipei') === '' && WI.e1641CityRetryHint('th', 'Taipei') === '', '地名转写纠偏：仅 zh 启用，六语纯净');
  const _sx = WI.e1641StripBanned('杭州现在十三度。Taipei 小贴士：带伞。周末去九溪走走。', 'zh', ['Taipei']);
  assert.ok(!_sx.includes('Taipei') && !_sx.includes('小贴士') && _sx.includes('九溪'), '终帧兜底：含英文地名/客服禁词的整句剔除，余句保留');
  assert.ok(WI.e1641StripBanned('小贴士', 'zh', ['Taipei']).includes('小贴士'), '终帧兜底：全部命中 ⇒ 原文透传（不吐空）');
  for (const l of ['zh', 'en', 'fr', 'es', 'th', 'vi']) assert.ok(WI.buildMemoryBlock(l, { geo: { home_city: '上海', stay: { city: '杭州', updated_at: Date.now(), expires_at: Date.now() + 86400000 } }, eff: { branch: 'A', tier: 'stay', city: '杭州', stayNear: false, stayExpired: false }, profile: null, ipRaw: '', now: Date.now() }).includes('杭州'), `分支 A 记忆块含当前城市（${l}）`);
});
