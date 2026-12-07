/**
 * audit-e164-companion-intelligence.test.mjs —— E164 灵宠「活人感」与高频留存升级（主公军令 2026-12-07）
 * ═══════════════════════════════════════════════════════════════════════════
 * 四刀守备（全程 Mock：fetch 注入桩＋脚本化上游文本；零生产库写入、零表结构变更、PAYMENT_MODE 不碰）：
 *   刀一  两段式路书确认状态机（先提案 ⇒ 确认后出卡；错配保护；「都要」双卡）
 *   刀二  IP 地理 × 实时气象 × 常驻地记忆（公网 IP 判定 / 超时 / 网格缓存 / 城市覆盖优先级）
 *   刀三  意图分流（practical_daily 隐藏「已接住你的今日心绪」徽章；emotional_support 才展示）
 *   刀四  六语分时段动态胶囊（军令字典逐字）＋ 胶囊栏单行横滚
 *   协议  ⟪KS164:{json}⟫ 回复尾协议流中剥离（跨分片 / 坏 JSON / 未闭合）
 *   链位  本闸门入编（全链 133 段；e164 位于 audit-e1635 后、audit-e40 前）
 * ═══════════════════════════════════════════════════════════════════════════
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');
const SERVER = read('server.js');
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

test('E164-12 服务端接线：核加载／并行气象解析（2500ms 预算）／协议流过滤全路径／done 帧契约／城市持久化走既有字段', () => {
  const epIdx = SERVER.indexOf("app.post('/api/familiar/chat'");
  const ep = SERVER.slice(epIdx, epIdx + 52000); // 含 done 帧（路由起点 +46.9k）
  assert.ok(SERVER.includes("await import('./web/src/lib/e164CompanionIntellect.mjs')"), 'E164 核加载');
  for (const m of ['e164WeatherSense', 'e164CityMemory', 'e164PromptBlocks', 'e164WeatherPrompt']) assert.ok(SERVER.includes(`await import('./web/src/lib/${m}.mjs')`), `${m} 核加载`);
  assert.ok(ep.includes('const _e164 = await _e164Core();'), '路由内核加载');
  assert.ok(ep.includes('Promise.race([_e164SenseP') && ep.includes('r(null), 2500)'), '气象解析总预算 2500ms（绝不阻塞）');
  assert.ok(ep.indexOf('_e164SenseP = _e164') < ep.indexOf('await resolveFamiliarChatTruth('), '气象解析与星历真值并行');
  assert.ok(ep.includes('onDelta, model: _e162Mdl'), '主流/续写/重试/兜底走协议过滤器');
  assert.equal(count(ep, 'onDelta: deltaGuard'), 0, 'deltaGuard 不再被流调用直接消费');
  assert.equal(count(ep, 'onDelta: emitDelta'), 0, 'emitDelta 不再被流调用直接消费（协议零外泄）');
  assert.ok(ep.includes('const delta = (t) => onDelta(t);'), '续写路径同走过滤器');
  assert.ok(ep.includes('if (_e164Filter) _e164Filter.reset();'), '弃流重试同步清空过滤器');
  assert.ok(ep.includes('_e164Settle();') && count(ep, '_e164Settle();') === 2, '终文本协议收口（流结束＋done 前二次）');
  assert.ok(ep.includes('...( _e164IntentPre ? { intent: _e164IntentPre } : {})'), '首帧 meta.intent');
  assert.ok(ep.includes('..._e164Done,'), 'done 帧随行 routes/roadbooks/city/intent');
  assert.ok(ep.includes('intent: _e164Intent, routes: _e164Stage.routes, roadbooks: _e164Stage.roadbooks, city: _e164CityOut'), 'done 帧契约字段');
  assert.ok(ep.includes("_e164.pb.buildProtocolBlock(lang)") && ep.includes('_e164.pb.buildDailyCraftBlock(lang)') && ep.includes('_e164.wxp.buildWeatherBlock(lang'), '提示词块注入 systemText');
  assert.ok(ep.includes('_e163Rt.hour >= 23 || _e163Rt.hour < 6'), '深夜 23:00–05:59 低噪模式按用户当地时间');
  assert.ok(ep.includes("patchWealthPlans(auth.userId, { companion_city:"), '城市持久化走既有 paid_plans 字段（零表结构变更）');
  assert.equal(/CREATE TABLE|ALTER TABLE/.test(ep), false, '零 DDL');
  assert.ok(SERVER.includes('_e143ClientIpOf(req), { cache }'), 'IP 取 x-forwarded-for 首跳（代理链安全提取）');
});

test('E164-13 前端接线：胶囊栏三颗单行横滚／心绪徽章意图门控／候选路线确认胶囊／动态路书卡／常驻地写入', () => {
  assert.ok(/const pills = \[t\('familiar\.chatQ3'\), \.\.\.e164DynamicPills\(circadianClock\.hour, lang\)\];/.test(SHEET), '1 固定核心 ＋ 2 分时动态胶囊');
  assert.equal(count(SHEET, "t('familiar.chatQ1')") >= 1 && /const pills = \[t\('familiar\.chatQ1'\)/.test(SHEET), false, 'chatQ1 退出胶囊栏');
  assert.ok(/\.ks-chat-pills\s*\{[^}]*display:\s*flex/.test(CSS) && /\.ks-chat-pills\s*\{[^}]*flex-wrap:\s*nowrap/.test(CSS), '胶囊栏单行');
  assert.ok(/\.ks-chat-pills\s*\{[^}]*overflow-x:\s*auto/.test(CSS) && /\.ks-chat-pills\s*\{[^}]*scrollbar-width:\s*none/.test(CSS), '横向平滑滚动＋滚动条隐藏');
  assert.ok(/\.ks-chat-pill\s*\{[^}]*flex-shrink:\s*0/.test(CSS) && /\.ks-chat-pill\s*\{[^}]*white-space:\s*nowrap/.test(CSS), '胶囊不收缩不折行');
  assert.ok(/\.ks-chat-pills::-webkit-scrollbar\s*\{\s*display:\s*none;?\s*\}/.test(CSS), 'WebKit 滚动条隐藏');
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
  assert.equal(segs.length, 133, `链总段数须为 133（E164 入编后 132→133；实为 ${segs.length}）`);
  const i1635 = segs.findIndex((s) => s.includes('audit-e1635-locale-lock'));
  const i164 = segs.findIndex((s) => s.includes('audit-e164-companion-intelligence'));
  const i40 = segs.findIndex((s) => s.includes('audit-e40-compat-synastry'));
  assert.ok(i1635 >= 0 && i164 === i1635 + 1, 'e164 须紧随 e1635');
  assert.ok(i40 === i164 + 1, 'audit-e40 须紧随 e164（e40 恒 len-2）');
  assert.ok(segs[segs.length - 2].includes('audit-e40-compat-synastry') && segs[segs.length - 1].startsWith('python3 '), '链尾形制不变');
});
