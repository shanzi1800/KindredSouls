/**
 * ═══════════════════════════════════════════════════════════════════════════
 * 🐂 E171.10（主公军令 2026-12-22）：记忆时效全链路封口——定向单测（全 Mock：零真模型 / 零真库 / 零真支付）
 *   ① 历史无时间戳旧 stay 自愈：生产库同款 {home_city, stay:{city, meta}} ⇒ 正常对话与开场白均忽略异地城、回落 home_city，提示词 0 出现旧城
 *   ② 新 stay 72 小时 TTL 边界：1 天前有效 / 超 72 小时过期回落 / 明确天数按其天数（上限 14 天）
 *   ③ 六语返程即时清空：stay 置空、画像出差事件剔除、前端活跃城市缓存回落
 *   ④ 正常对话活体画像 3 天保鲜闸（前后端同一把尺子）：无时间戳旧大事与 4 天前旧大事彻底剔除，2 天内新大事保留
 *   ⑤ 未决心事 7 天窗口 ＋ 红线守卫（E171_BUDGET 零回弹 · E171.9 昵称闭环继续通过 · 零 DDL · billing 零触碰 · 无 window.open）
 * ═══════════════════════════════════════════════════════════════════════════
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';

import * as GEO from '../web/src/lib/e1641GeoMemory.mjs';
import * as LP from '../web/src/lib/e1641LivingProfile.mjs';
import * as K from '../web/src/lib/e1715OpenerGuard.mjs';
import { buildMemoryBlock } from '../web/src/lib/e1641WisdomPrompt.mjs';
import { readActiveCity } from '../web/src/lib/e163ChatIntellect.mjs';
import { writeActiveCity } from '../web/src/lib/e164CityMemory.mjs';
import { createSenseMemory } from '../companion/senseMemory.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => readFileSync(join(ROOT, p), 'utf8');
const ROUTES = read('companion/routes.mjs');
const SENSE = read('companion/senseMemory.mjs');
const SHEET = read('web/src/components/FamiliarChatSheet.tsx');
const PERSONA = read('companion/personaVoice.mjs');
const HOUR = 3600 * 1000;
const DAY = 24 * HOUR;

/** 活体画像进提示词前的路由入口（镜像 routes.mjs：e1641ReadProfile → e17110FreshProfile → buildMemoryBlock） */
function memoryBlockOf(plans, { lang = 'zh', now = Date.now(), back = false, geo = null, eff = null } = {}) {
  const rawGeo = geo || GEO.e1641ReadGeo(plans, now);
  const g = back ? GEO.e1641ClearStay(rawGeo).geo : rawGeo;
  const e = eff || GEO.e1641EffectiveCity(g, now, '');
  const raw = LP.e1641ReadProfile(plans);
  const profile = LP.e17110FreshProfile(raw, now, undefined, back).profile;
  return { block: buildMemoryBlock(lang, { geo: g, eff: e, profile, now }), geo: g, eff: e, profile };
}

/* ═══════════ ① 历史无时间戳旧 stay 自愈 ═══════════ */
test('E171.10-① 历史无时间戳旧 stay 自愈：正常对话与开场白均忽略杭州回落上海，提示词 0 出现「杭州」，云端顺手置空', async () => {
  const now = Date.now();
  const legacy = { companion_geo: { home_city: '上海', stay: { city: '杭州', meta: { tz: 'Asia/Shanghai', lat: 30.27, country: 'CN' } } } }; // 生产库同款（无 setAt / expiresAt）
  const g = GEO.e1641ReadGeo(legacy, now);
  assert.equal(g.stay, null, '读取硬闸：无时间戳 stay 一律剔除');
  assert.equal(g.home_city, '上海', '常驻城原样保留');
  assert.equal(GEO.e17110StayDropped(legacy, now), true, '自愈信号：档内存在已判过期的 stay');
  assert.equal(GEO.e17110StayDropped({ companion_geo: { home_city: '上海' } }, now), false, '无 stay 不触发自愈');
  // 正常对话路径
  const normal = memoryBlockOf(legacy, { now });
  assert.equal(normal.eff.city, '上海'); assert.equal(normal.eff.tier, 'home', '过期后回落 home_city');
  assert.ok(!normal.block.includes('杭州'), '正常对话提示词 0 出现过期异地城市');
  assert.ok(normal.block.includes('上海'), '回落常驻城市');
  assert.ok(!normal.block.includes('已超过软时效'), '陈年脏档不触发「是否已返程」追问行（不把旧行程重新挑起）');
  // 开场白路径（E171.5 opener profile 叠加在同一份已过滤画像上）
  const opener = buildMemoryBlock('zh', { geo: normal.geo, eff: normal.eff, profile: K.e1715OpenerProfile(normal.profile, now), now });
  assert.ok(!opener.includes('杭州'), '开场白提示词 0 出现过期异地城市');
  // 感知同步段：读档 → 标记变化 → patchWealthPlans 把 stay 置空（云端清洗）
  const patches = [];
  const sm = createSenseMemory({ patchWealthPlans: (uid, p) => { patches.push({ uid, p }); return Promise.resolve(true); }, safeFetch: async () => ({ ok: false }), isSandboxPaymentMode: () => true, Buffer });
  const sync = sm._e1641ResolveGeoSync({ g1: GEO, g3: null }, { userId: 'u-e17110', plans: legacy }, '今天心情不错', 'zh', []);
  assert.equal(sync.geo.stay, null, '同步段返回的地理态已无旧 stay');
  assert.equal(sync.eff.city, '上海'); assert.equal(sync.eff.branch, 'A');
  await new Promise((r) => setImmediate(r)); // 落盘走 setImmediate fire-and-forget
  assert.equal(patches.length, 1, '顺手把清洗后的 companion_geo 落回云端');
  assert.equal(patches[0].p.companion_geo.stay, undefined, '云端 payload 不再携带 stay');
  assert.equal(patches[0].p.companion_geo.home_city, '上海');
  // 同步段写入路径：显式天数透传
  assert.ok(SENSE.includes("g1.e17110StayDropped((auth && auth.plans) || {}, now) === true) geoChanged = true;"), '读取硬闸自愈挂点在位');
  assert.ok(SENSE.includes('g1.e17110StayTtlMs(lastUserText)') && SENSE.includes('g1.e1641ApplyStatement(geo, stmt, now, _e17110Ttl || undefined);'), '明确天数透传挂点在位');
});

/* ═══════════ ② 新 stay 72 小时 TTL 边界 ═══════════ */
test('E171.10-② stay 72 小时 TTL 边界：1 天前有效 · 超 72 小时过期回落 · 明确天数按其天数（上限 14 天）· 写入即打标', () => {
  const now = Date.now();
  const base = { home_city: '上海', home_updated_at: 0, home_meta: null, stay: null };
  const roundTrip = (writtenAt, ttl) => {
    const w = GEO.e1641ApplyStatement(base, { stay: '杭州' }, writtenAt, ttl || undefined);
    const plans = { companion_geo: GEO.e1641GeoPayload(w.geo) };
    const g = GEO.e1641ReadGeo(plans, now);
    return { w, pay: plans.companion_geo, g, eff: GEO.e1641EffectiveCity(g, now, '') };
  };
  const d1 = roundTrip(now - 1 * DAY);
  assert.equal(d1.eff.tier, 'stay'); assert.equal(d1.eff.city, '杭州', '1 天前的有效 stay 正常生效');
  assert.equal(d1.w.geo.stay.setAt, now - 1 * DAY, '写入打标 setAt');
  assert.equal(d1.w.geo.stay.expiresAt, now - 1 * DAY + 72 * HOUR, '默认 expiresAt = setAt + 72h');
  assert.equal(d1.pay.stay.setAt, d1.pay.stay.updated_at, '持久化形状携带 setAt（兼容 updated_at）');
  assert.equal(d1.pay.stay.expiresAt, d1.pay.stay.expires_at, '持久化形状携带 expiresAt（兼容 expires_at）');
  const d73 = roundTrip(now - 73 * HOUR);
  assert.equal(d73.g.stay, null, '超过 72 小时 ⇒ 读取即剔除');
  assert.equal(d73.eff.tier, 'home'); assert.equal(d73.eff.city, '上海', '过期回落 home_city');
  const d72 = roundTrip(now - 71 * HOUR);
  assert.equal(d72.eff.tier, 'stay', '71 小时仍在保鲜期内（边界 < 72h）');
  // 明确天数：按其天数计算，上限封顶 14 天
  assert.equal(GEO.e17110StayTtlMs('来杭州出差5天'), 5 * DAY);
  assert.equal(GEO.e17110StayTtlMs('这趟待一周'), 7 * DAY);
  assert.equal(GEO.e17110StayTtlMs('过去待两个星期'), 14 * DAY);
  assert.equal(GEO.e17110StayTtlMs('来三个月'), null, '未识别为天数表述 ⇒ 回落默认');
  const d5 = roundTrip(now - 100 * HOUR, GEO.e17110StayTtlMs('来杭州出差5天'));
  assert.equal(d5.eff.tier, 'stay', '明确 5 天 ⇒ 第 100 小时仍有效');
  const capped = GEO.e1641ApplyStatement(base, { stay: '杭州' }, now, 30 * DAY);
  assert.equal(capped.geo.stay.expires_at - now, 14 * DAY, '上限封顶 14 天');
  assert.equal(capped.geo.stay.expires_at - now, GEO.E1641_STAY_TTL_MAX_MS);
  assert.equal(GEO.E1641_STAY_TTL_MS, 72 * HOUR, '默认保鲜期 3 天 / 72 小时');
  // ISO 字符串时间戳同样认（setAt / expiresAt 支持 epoch ms 或 ISO）
  const iso = GEO.e1641ReadGeo({ companion_geo: { home_city: '上海', stay: { city: '杭州', setAt: new Date(now - HOUR).toISOString(), expiresAt: new Date(now + 10 * HOUR).toISOString() } } }, now);
  assert.equal(iso.stay.city, '杭州');
  // 坏档：expiresAt 早于 setAt ⇒ 按 72h 兜底判定
  assert.equal(GEO.e17110StayExpired({ setAt: now - 80 * HOUR, expiresAt: now - 90 * HOUR }, now), true);
  assert.equal(GEO.e17110StayExpired({ setAt: now - 10 * HOUR, expiresAt: 0 }, now), false);
  assert.equal(GEO.e17110StayExpired({ city: '杭州' }, now), true, '无任何时间戳 ⇒ 过期');
  assert.equal(GEO.e17110StayExpired(null, now), false);
});

/* ═══════════ ③ 六语返程即时清空 ═══════════ */
test('E171.10-③ 六语返程即时清空：stay 立即置空 · 画像出差事件剔除 · 前端活跃城市缓存回落 · 当轮起不再注入旧出差地', () => {
  const now = Date.now();
  const cases = [
    ['我早就回来了', 'zh'], ['出差结束了', 'zh'], ['back home', 'en'], ["I'm back", 'en'], ['trip is over', 'en'],
    ['je suis rentré', 'fr'], ['voyage terminé', 'fr'], ['ya volví', 'es'], ['terminé el viaje', 'es'],
    ['กลับมาแล้ว', 'th'], ['ถึงบ้านแล้ว', 'th'], ['mình về rồi', 'vi'], ['kết thúc chuyến công tác', 'vi'],
  ];
  for (const [text, lang] of cases) {
    assert.equal(GEO.e17110IsReturn(text, lang), true, `返程语义应命中：${text}`);
    const plans = {
      companion_geo: { home_city: '上海', stay: { city: '杭州', updated_at: now - HOUR, expires_at: now + 48 * HOUR, setAt: now - HOUR, expiresAt: now + 48 * HOUR } },
      companion_profile: { events: ['到杭州出差了', '两天前搬家了'], events_ts: { '到杭州出差了': now - 5 * HOUR, '两天前搬家了': now - 2 * DAY } },
    };
    const before = memoryBlockOf(plans, { lang, now });
    assert.equal(before.eff.city, '杭州', `${text}：返程前仍在出差地`);
    assert.ok(before.block.includes('杭州'), `${text}：返程前提示词带出差地`);
    const after = memoryBlockOf(plans, { lang, now, back: true });
    assert.equal(after.geo.stay, null, `${text}：stay 立即置空`);
    assert.equal(after.eff.city, '上海'); assert.equal(after.eff.tier, 'home', `${text}：回落常驻城市`);
    assert.ok(!after.block.includes('杭州'), `${text}：当轮提示词 0 出现旧出差地`);
    assert.deepEqual(after.profile.events, ['两天前搬家了'], `${text}：画像仅剔除出差/旅居事件，其余近况保留`);
  }
  // 非返程表述不误清
  assert.equal(GEO.e17110IsReturn('到杭州出差了', 'zh'), false);
  assert.equal(GEO.e17110IsReturn('今天下雨吗', 'zh'), false);
  assert.equal(GEO.e17110IsReturn("I'll be back in Hangzhou tomorrow", 'en'), false, '将来时不算返程');
  assert.equal(GEO.e17110IsReturn('明天回上海了', 'zh'), false, '将来时（明天回）不算返程');
  assert.equal(GEO.e17110IsReturn('Mới bay đến Hà Nội công tác', 'vi'), false);
  // 画像收口纯核
  const strip = LP.e17110StripTravelEvents({ events: ['到杭州出差了', '两天前搬家了'], events_ts: { '到杭州出差了': 1, '两天前搬家了': 2 }, prefs: ['coffee'] });
  assert.equal(strip.changed, true); assert.deepEqual(strip.profile.events, ['两天前搬家了']); assert.deepEqual(strip.profile.events_ts, { '两天前搬家了': 2 }); assert.deepEqual(strip.profile.prefs, ['coffee']);
  assert.equal(LP.e17110StripTravelEvents({ events: ['两天前搬家了'] }).changed, false, '无出差事件 ⇒ 不改写');
  assert.equal(LP.e17110IsTravelEvent('On a business trip in Osaka'), true);
  assert.equal(LP.e17110IsTravelEvent('en déplacement à Lyon'), true);
  assert.equal(LP.e17110IsTravelEvent('de viaje por trabajo'), true);
  assert.equal(LP.e17110IsTravelEvent('ไปทำงานที่เชียงใหม่'), true);
  assert.equal(LP.e17110IsTravelEvent('đi công tác tại Hà Nội'), true);
  assert.equal(LP.e17110IsTravelEvent('下周三面试'), false);
  // 服务端挂点
  assert.ok(ROUTES.includes('e17110IsReturn(_e164LastUserText, lang)') && ROUTES.includes("console.log('[E171.10] return detected ⇒ companion_geo.stay cleared');"), '返程闸挂点在位');
  assert.ok(ROUTES.includes('patchWealthPlans(_e17110Uid, { companion_geo: _e164.g1.e1641GeoPayload(_e17110Pg) })'), '返程 ⇒ 云端 stay 置空落盘');
  // 前端：返程轮先清本机活跃城市缓存，再组装请求体
  assert.ok(SHEET.includes('if (e17110IsReturn(text, lang)) e17110ResetActiveCity(_e17110Ls);'), '前端返程回落挂点在位');
  assert.ok(SHEET.indexOf('e17110ResetActiveCity(_e17110Ls)') < SHEET.indexOf('readActiveCity('), '清缓存发生在请求体组装之前');
  const store = new Map([['ks_active_city', '杭州']]);
  assert.equal(readActiveCity({ getItem: (k) => store.get(k) || '' }), '杭州');
  assert.equal(GEO.e17110ResetActiveCity({ removeItem: (k) => store.delete(k) }), true);
  assert.equal(readActiveCity({ getItem: (k) => store.get(k) || '' }), 'UNKNOWN', '返程后活跃城市不再随行旧出差地');
  assert.equal(GEO.e17110ResetActiveCity(null), true, '隐私模式 fail-soft');
  writeActiveCity({ setItem: (k, v) => store.set(k, v) }, '上海');
  assert.equal(readActiveCity({ getItem: (k) => store.get(k) || '' }), '上海', 'done 帧 j.city 以服务端有效城市重新落档（既有链路不变）');
});

/* ═══════════ ④ 正常对话活体画像 3 天保鲜闸（前后端同一把尺子） ═══════════ */
test('E171.10-④ 活体画像 3 天保鲜闸：无时间戳旧大事与 4 天前旧大事彻底剔除 · 2 天内新大事保留 · 开场白与正常对话同一把尺子', () => {
  const now = Date.now();
  const profile = {
    events: ['去杭州出差了', '四天前的面试', '两天内搬了家'],
    events_ts: { '四天前的面试': now - 4 * DAY, '两天内搬了家': now - 2 * DAY },
    prefs: ['coffee'], avoid: ['加班'], tone: { n: 3 }, wishes: [{ text: 'w', date: '2026-12-22' }],
  };
  // 未过滤（修复前的正常对话路径）⇒ 陈年出差漏网
  const leaky = buildMemoryBlock('zh', { geo: { home_city: '上海' }, eff: { branch: 'A', tier: 'home', city: '上海' }, profile, now });
  assert.ok(leaky.includes('杭州') && leaky.includes('四天前的面试'), '对照：未过闸的画像会把旧出差带进正常对话');
  // 后端正常对话拼装（路由入口过滤后进记忆块）
  const plans = { companion_geo: { home_city: '上海' }, companion_profile: LP.e1641ProfilePayload(profile) };
  const normal = memoryBlockOf(plans, { now });
  assert.deepEqual(normal.profile.events, ['两天内搬了家'], '仅保留 2 天内带时间戳新大事');
  assert.ok(!normal.block.includes('杭州') && !normal.block.includes('四天前的面试'), '正常对话提示词 0 透传无时间戳 / 4 天前旧大事');
  assert.ok(normal.block.includes('两天内搬了家'), '2 天内带时间戳新大事正常保留');
  assert.deepEqual(normal.profile.prefs, ['coffee']); assert.equal(normal.profile.wishes.length, 1, '其余画像字段原样');
  const opener = buildMemoryBlock('zh', { geo: normal.geo, eff: normal.eff, profile: K.e1715OpenerProfile(normal.profile, now), now });
  assert.ok(!opener.includes('杭州') && opener.includes('两天内搬了家'), '开场白路径与正常对话同一结果');
  // 一把尺子：E171.5 开场白闸委托到 E171.10 统一过滤
  assert.deepEqual(K.e1715FreshEvents(profile, now), LP.e17110FreshEvents(profile, now));
  assert.deepEqual(LP.e17110FreshEvents(profile, now), ['两天内搬了家']);
  assert.deepEqual(LP.e17110FreshEvents({ events: ['a'], events_ts: { a: now + 2 * DAY } }, now), [], '未来时间戳（坏档）剔除');
  assert.deepEqual(LP.e17110FreshEvents({ events: ['a'], events_ts: { a: now - 4 * DAY } }, now, 5 * DAY), ['a'], 'TTL 仅可在 5 天上限内放宽');
  assert.deepEqual(LP.e17110FreshEvents({ events: ['a'], events_ts: { a: now - 6 * DAY } }, now, 30 * DAY), [], 'TTL 上限钳制 5 天');
  assert.equal(LP.e17110FreshProfile(null, now).changed, false);
  // 旧档自愈：过滤结果与原 events 不同 ⇒ 视同变化，后续落盘以过滤后画像为底（陈年事件不再回写云端）
  const fresh = LP.e17110FreshProfile(LP.e1641ReadProfile(plans), now);
  assert.equal(fresh.changed, true);
  assert.deepEqual(LP.e1641ProfilePayload(fresh.profile).events, ['两天内搬了家']);
  const distill = LP.e1641Distill([{ role: 'user', content: '今天有点累' }], fresh.profile, 'zh', now);
  assert.deepEqual(distill.profile.events, ['两天内搬了家'], '以过滤后画像为底蒸馏 ⇒ 旧大事不被带回');
  assert.ok(ROUTES.includes('_e164.lp.e17110FreshProfile(_e1641ProfileRaw, Date.now(), undefined, _e17110Back)') && ROUTES.includes('const _e1641Profile = _e17110FreshP.profile;'), '后端正常对话画像入口统一过闸');
  assert.ok(ROUTES.includes("patchWealthPlans(_e17110Uid2, { companion_profile: _e17110Pay })"), '读侧自愈落盘挂点在位');
  assert.ok(ROUTES.includes("const _e17110StaleGone = JSON.stringify(_e17110P.events) !== JSON.stringify(_p0.events);") && ROUTES.includes('if (_pd.changed || _pb.changed || _e17110StaleGone) {'), 'done 帧蒸馏落盘前再过一遍保鲜闸');
  // 前端：活体画像无本机副本（唯一真源＝服务端 paid_plans.companion_profile），浏览器无旧缓存反灌路径；
  //        请求体组装不携带 events；共用纯核位于 web/src/lib（同一份代码同时在浏览器与服务端运行）。
  assert.ok(!/companion_profile|events_ts/.test(SHEET), '前端无活体画像本机缓存读写');
  const sendIdx = SHEET.indexOf('const body = {');
  assert.ok(sendIdx > 0 && !/\bevents\b/.test(SHEET.slice(sendIdx, sendIdx + 1200)), '对话请求体不携带活体画像事件');
});

/* ═══════════ ⑤ 未决心事 7 天窗口 ＋ 红线守卫 ═══════════ */
test('E171.10-⑤ 未决心事 7 天窗口：超 7 天的 pending 不进正常对话提示词 · 7 天内保留 · 仅读取过滤不删库', async () => {
  const start = PERSONA.indexOf('async function _e129LivingContext(auth) {');
  assert.ok(start > 0, '检索函数在位');
  const end = PERSONA.indexOf('\n}\n', start);
  const src = PERSONA.slice(start, end + 2);
  const uuidRe = /const E129_UUID_RE = .*?;/i.exec(PERSONA)[0];
  const ttl = /const E17110_LOOP_TTL_MS = .*?;/i.exec(PERSONA)[0];
  assert.ok(/7 \* 24 \* 60 \* 60 \* 1000/.test(ttl), '保鲜窗 = 7 天');
  const uid = '11111111-2222-3333-4444-555555555555';
  const now = Date.now();
  const run = async (rows) => {
    const calls = [];
    const ctx = {
      safeFetch: async (url) => { calls.push(url); return { ok: url.includes('user_unresolved_loops'), status: 200, json: async () => (url.includes('user_unresolved_loops') ? rows : []) }; },
      process: { env: { SUPABASE_URL: 'https://mock.supabase.co', SUPABASE_SERVICE_KEY: 'mock-key' } },
      console, Date, Number, Array, Object, String, JSON, isNaN,
    };
    const fn = vm.runInNewContext(`${uuidRe}\n${ttl}\n${src}\n_e129LivingContext;`, ctx);
    const out = await fn({ userId: uid });
    return { out, calls };
  };
  const row = (createdAgo, extra) => ({ event_summary: '和朋友有点小摩擦', created_at: new Date(now - createdAgo).toISOString(), ...extra });
  const old = await run([row(10 * DAY, { check_in_after: new Date(now + 3 * DAY).toISOString() })]);
  assert.equal(old.out, null, '超过 7 天的 pending（即使 check_in_after 未到期）不再进正常对话提示词');
  const recent = await run([row(5 * DAY, { check_in_after: new Date(now + 3 * DAY).toISOString() })]);
  assert.equal(recent.out.loop.summary, '和朋友有点小摩擦', '7 天内且回访未到期 ⇒ 正常保留');
  const fresh = await run([row(2 * HOUR)]);
  assert.equal(fresh.out.loop.person, '', '≤48h 新账 ⇒ 正常保留');
  const touched = await run([row(12 * DAY, { updated_at: new Date(now - 2 * DAY).toISOString(), check_in_after: new Date(now + DAY).toISOString() })]);
  assert.equal(touched.out.loop.summary, '和朋友有点小摩擦', '最近 7 天内有更新 ⇒ 保留');
  const expiredCif = await run([row(3 * DAY, { check_in_after: new Date(now - DAY).toISOString() })]);
  assert.equal(expiredCif.out, null, '7 天内但回访期已过且非新账 ⇒ 维持既有规则不注入');
  assert.equal(recent.calls.filter((u) => u.includes('status=eq.pending')).length, 1, '仅读取窗口过滤（查询仍只取 pending；不发起任何写/删请求）');
  assert.ok(recent.calls.every((u) => !/^(DELETE|PATCH|POST)/.test(u)) && recent.calls.every((u) => u.startsWith('https://mock.supabase.co/rest/v1/')), '零写入零 DDL');
  assert.ok(PERSONA.includes('48 * 3600 * 1000'), '既有 ≤48h 新账规则原样保留');
});

test('E171.10-⑥ 红线守卫：E171_BUDGET 零回弹 · E171.9 昵称闭环继续通过 · 零 DDL · billing 零触碰 · 全站无 window.open', () => {
  for (const f of ['test/audit-e171-prompt-slimming.test.mjs', 'test/audit-e1719-nickname-closure.test.mjs']) {
    const r = spawnSync(process.execPath, ['--test', join(ROOT, f)], { encoding: 'utf8', timeout: 240000, env: { ...process.env, NODE_TEST_CONTEXT: undefined } }); // 剥离子进程测试上下文标记 ⇒ 子进程输出 TAP 汇总行
    const summary = (r.stdout || '').split('\n').filter((l) => /^# (tests|pass|fail) /.test(l)).join(' · ');
    assert.equal(r.status, 0, `${f} 须 FULL_EXIT=0（${summary}）\n${(r.stderr || '').split('\n').filter((l) => /error|Error|not ok/.test(l)).slice(0, 8).join('\n')}`);
    assert.ok(/# fail 0/.test(summary), `${f} 零失败（${summary}）`);
  }
  assert.ok(!SHEET.includes('window.open('), '灵宠对话舱严禁 window.open');
  // 零 DDL / billing 零触碰：相对上产提交 8fde763 的改动文件集
  let changed = [];
  try {
    const g = spawnSync('git', ['diff', '--name-only', '8fde763'], { cwd: ROOT, encoding: 'utf8' });
    if (g.status === 0) changed = g.stdout.split('\n').map((s) => s.trim()).filter(Boolean);
  } catch { changed = []; }
  // ✦ E181 后继化（主公军令 2026-12-27）：军令特批判权纯核／重置键／真 SKU 透传三处极窄外科
  // 🛡️ E195-A 后继化（2026-12-29）：军令钦点配额矩阵 / 月报独立账本键 + 零 DDL 本人本命锚定纯核
  const E181_ALLOWED = new Set(['lib/commercial/e162Kernel.mjs', 'lib/commercial/e162Quota.mjs', 'billing/entitlements.mjs', 'lib/commercial/e195NatalAnchor.mjs']);
  assert.ok(!changed.some((f) => /^(billing|lib\/commercial)\//.test(f) && !E181_ALLOWED.has(f)), `billing / lib/commercial 零触碰（E181 白名单外）：${changed.join(',')}`);
  assert.ok(!changed.some((f) => /^db\/.*\.sql$/.test(f)), '零 DDL：无新增/改动迁移脚本');
  let payMode = process.env.PAYMENT_MODE || '';
  try { payMode = (/^PAYMENT_MODE=(.*)$/m.exec(read('.env')) || [])[1] || payMode; } catch { /* 无 .env ⇒ 以进程环境为准 */ }
  assert.ok(!payMode || payMode.trim() === 'sandbox', `PAYMENT_MODE 须为 sandbox（实际：${payMode || '未设置＝默认 sandbox'}）`);
});
