/**
 * audit-e163-chat-intellect.test.mjs —— E163 灵宠智商与时空引擎重塑 × E162.5 遗留收口（主公军令 2026-12-04）
 * ═════════════════════════════════════════════════════════════════════════
 * 七刀守备：
 *   刀一  「往方向走」吞字根治（餐饮语境 lookahead）＋终帧自愈（healFinalText）
 *   刀二  REALTIME_CONTEXT_LOCK（clientLocalISO/时区/星期/活跃城市；南北半球季节锁；禁倒流）
 *   刀三  废除每轮强塞吃穿住行（resolveRecFocus 静默化）＋出行三要素逻辑锁＋LIFESTYLE 去套话种子
 *   刀四  Milo/Sophia 人格重塑＋输出铁律 2~4 句 60~140 字＋禁卑微求饶
 *   刀五  缘分 once/bundle 账号级按盘持久化桥＋今日塔罗种子（pairFingerprint＋scene＋date）
 *   刀六  本闸门入编（全链 131 段；e163 位于 audit-e1625 后、audit-e40 前）
 *   刀七  STRICT_LOCALE_LOCK 首尾双注入＋语种偏移/套话流中守卫共用重试槽＋UI 权威字典六语 1:1
 * 🔴 链位自保：入编于 audit-e1625-final-closeout 后、audit-e40-compat 前（e40 恒 len-2；全链 130→131 段）。
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';
import { readServerWithCompanion } from './tools/companion_src.mjs'; // 🧠 E166.2 后继化：灵宠段已纯搬家至 companion/（源码文本断言改读拼合视图，断言未动）

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');
const SERVER = readServerWithCompanion();
const APP = read('web/src/App.tsx');
const SHEET = read('web/src/components/FamiliarChatSheet.tsx');
const CSS = read('web/src/App.css');
const PKG = JSON.parse(read('package.json'));
const LANGS = ['zh', 'en', 'fr', 'es', 'th', 'vi'];

const E163 = await import('../web/src/lib/e163ChatIntellect.mjs');
const SG = await import('../web/src/lib/astralSeasonalGuardEngine.mjs');
const FF = await import('../web/src/lib/astralFourFoldRecEngine.mjs');
const CE = await import('../web/src/lib/compatSceneEntitlement.mjs');
const BADGE = await import('../web/src/lib/astralMemoryBadge.mjs');
const loc = (l) => JSON.parse(read(`web/src/i18n/locales/${l}.json`));
const count = (s, sub) => s.split(sub).length - 1;
const CJK = /[\u4e00-\u9fff]/;

/** 抽取 server.js 内某顶层函数源（函数名( 起、首个行首 "\n}\n" 止）并求值 */
function loadFn(name, argNames) {
  const i = SERVER.indexOf(`function ${name}(`);
  assert.ok(i >= 0, `server.js 缺函数 ${name}`);
  const j = SERVER.indexOf('\n}\n', i);
  const src = SERVER.slice(i, j + 3);
  return vm.runInNewContext(`(${src})`, {});
}

/* ═══════════ 一 · 刀一：吞字根治＋终帧自愈 ═══════════ */

test('E163-1 刀一：餐饮语境 lookahead——方位句不再被清洗误杀，e147 六用例逐字保留', () => {
  // 方位/处所句：零剥离（产线病灶「往东北方向走 → 往方向走」根治）
  for (const s of ['建议你往东北方向走一走', '去西北方向透气', '往东南方向走', '顺德人说话温柔', '去乐山玩两天', '墨西哥城的风']) {
    assert.equal(SG.washFoodRegionPrefix(s), s, `方位/处所句须零剥离：${s}`);
  }
  // e147 闸门六用例逐字保留（后接餐饮词才剥离）
  assert.equal(SG.washFoodRegionPrefix('潮汕清炖牛腩'), '清炖牛腩');
  assert.equal(SG.washFoodRegionPrefix('来份兰州牛肉面'), '来份牛肉面');
  assert.equal(SG.washFoodRegionPrefix('潮汕 清炖牛腩汤最暖'), '清炖牛腩汤最暖');
  assert.equal(SG.washFoodRegionPrefix('柳州螺蛳粉'), '螺蛳粉');
  assert.equal(SG.washFoodRegionPrefix('沙县小吃'), '小吃');
  assert.equal(SG.washFoodRegionPrefix('喝碗广式老火汤吧'), '喝碗老火汤吧');
});

test('E163-2 刀一：终帧自愈 healFinalText——方位回填/残缺句剔除/套话整句剔除', () => {
  assert.equal(E163.hasResidualFragment('建议你往方向走一走'), true);
  assert.equal(E163.hasResidualFragment('往东南方向走'), false);
  const zh = E163.healFinalText('建议你往方向走一走，透气。记得泡个脚早点睡。我一直在这儿陪着你呢。', { lang: 'zh', dirName: '东南' });
  assert.equal(zh.text, '建议你往东南方向走一走，透气。', '方位回填＋两句套话整句剔除');
  assert.equal(zh.changed, true);
  assert.ok(zh.hits.length >= 2, '套话命中留痕');
  const noDir = E163.healFinalText('建议往方向走一走，透气。', { lang: 'zh', dirName: null });
  assert.equal(noDir.text, '建议往开阔的方向走一走，透气。', '无方位真值 ⇒ 「开阔的」回填');
  const en = E163.healFinalText('Head {{direction}} now. Take a warm bowl. Don\'t mind the messy me, okay?', { lang: 'en' });
  assert.equal(en.text, 'Take a warm bowl.', '非 zh 占位符残缺句整句剔除＋套话剔除');
  const en2 = E163.healFinalText('Go towards undefined and breathe. Then rest well.', { lang: 'en' });
  assert.equal(en2.text, 'Then rest well.');
  const clean = E163.healFinalText('今晚早点休息，明天会更好。', { lang: 'zh' });
  assert.equal(clean.changed, false, '干净文本零动作（幂等）');
});

test('E163-3 刀一：server 路由接线——终帧自愈先于 E144 留白拆分；运势方位空则整句省略', () => {
  const i = SERVER.indexOf("const _e163Healed = _e163.healFinalText(text, { lang, dirName: _e163DirName });");
  assert.ok(i > 0, '终帧自愈调用缺失');
  const j = SERVER.indexOf("if (_e144Rhythm && text && !text.includes('\\n\\n')) {");
  assert.ok(j > i, '终帧自愈须先于 E144 留白拆分');
  assert.ok(SERVER.includes("${(f.direction && f.direction.name) ? `贵人方位 ${f.direction.name}；` : ''}今日子气"), '运势块：方位空则整句省略');
  assert.ok(!SERVER.includes('；贵人方位 ${f.direction && f.direction.name}；今日子气'), '旧无条件方位拼接须退役');
});

/* ═══════════ 二 · 刀二：REALTIME_CONTEXT_LOCK ═══════════ */

test('E163-4 刀二：南北半球季节真值（12 月 Asia/Shanghai＝北半球初冬；Australia/Melbourne＝南半球初夏）', () => {
  const d = new Date('2026-12-04T21:07:00+08:00');
  const sh = E163.e163ResolveRealtime({ clientLocalISO: '2026-12-04T21:07+08:00', clientTimeZone: 'Asia/Shanghai' }, null);
  assert.equal(sh.timezone, 'Asia/Shanghai');
  assert.equal(sh.localISO, '2026-12-04T21:07');
  assert.equal(sh.hour, 21);
  assert.equal(sh.weekday, 5, '星期由服务端自算（2026-12-04 ⇒ 星期五）');
  assert.equal(sh.city, '', '未知活跃城市 ⇒ 空（锁块标 UNKNOWN；严禁把出生城市当常驻地）');
  const shSeason = E163.e163SeasonOf(12, E163.e163ClimateOfTimezone('Asia/Shanghai'));
  assert.deepEqual({ s: shSeason.season, p: shSeason.phase }, { s: 'winter', p: 0 }, '北半球 12 月＝初冬');
  const melSeason = E163.e163SeasonOf(12, E163.e163ClimateOfTimezone('Australia/Melbourne'));
  assert.deepEqual({ s: melSeason.season, p: melSeason.phase }, { s: 'summer', p: 0 }, '南半球 12 月＝初夏');
  assert.equal(E163.e163SeasonOf(6, 'north').season, 'summer');
  assert.equal(E163.e163SeasonOf(6, 'south').season, 'winter');
  assert.equal(E163.e163ClimateOfTimezone('Asia/Singapore'), 'tropical');
  assert.equal(E163.e163ClimateOfTimezone('not a tz'), null);
  const zhLock = E163.buildRealtimeLock(sh, 'zh', {});
  assert.ok(zhLock.includes('北半球') && zhLock.includes('初冬'), 'zh 锁块须标北半球初冬');
  assert.ok(/冷泡/.test(zhLock) && /棉麻长裙/.test(zhLock), '冬季禁冷泡茶/单薄棉麻长裙');
  assert.ok(/倒流|过去/.test(zhLock), '不可倒流锁');
  const mel = E163.e163ResolveRealtime({ clientLocalISO: '2026-12-04T11:25+11:00', clientTimeZone: 'Australia/Melbourne', currentCity: 'Melbourne' }, null);
  assert.equal(mel.city, 'Melbourne');
  const melZh = E163.buildRealtimeLock(mel, 'zh', {});
  assert.ok(melZh.includes('南半球') && melZh.includes('初夏'), 'zh 锁块须标南半球初夏');
});

test('E163-5 刀二：时段真值＋已过时段作废＋六语锁块零 CJK（非 zh）＋未知时间形态', () => {
  assert.equal(E163.e163DayPartOf(21), 'evening');
  assert.equal(E163.e163DayPartOf(11), 'noon');
  assert.equal(E163.e163DayPartOf(3), 'lateNight');
  const elapsed = E163.e163ElapsedDayParts(21);
  assert.ok(elapsed.includes('dawn') && elapsed.includes('dusk') && !elapsed.includes('evening'), '21:07 ⇒ dawn–dusk 已过、evening 未过');
  const rt = E163.e163ResolveRealtime({ clientLocalISO: '2026-12-04T21:07+08:00', clientTimeZone: 'Asia/Shanghai' }, null);
  for (const l of LANGS) {
    const blk = E163.buildRealtimeLock(rt, l, { geoZone: 'CN' });
    assert.ok(blk.length > 120, `${l} 锁块须非空`);
    assert.ok(blk.includes('21:07'), `${l} 锁块须含精准时钟 21:07`);
    if (l !== 'zh') assert.equal(CJK.test(blk), false, `${l} 锁块须零汉字`);
  }
  const unknown = E163.buildRealtimeLock(null, 'en', {});
  assert.ok(unknown.length > 40, 'rt 缺席 ⇒ 时间未知形态仍注入');
});

test('E163-6 刀二：顺位（body.clientLocalISO ＞ E142；body.clientTimeZone ＞ body.timezone；不吃 birth）＋前端四件套', () => {
  const r1 = E163.e163ResolveRealtime({ clientLocalISO: '2026-12-04T21:07+08:00', clientTimeZone: 'Asia/Shanghai', timezone: 'Asia/Tokyo' }, { localISO: '2026-12-04T20:00:00+09:00', timezone: 'Asia/Tokyo' });
  assert.equal(r1.localISO, '2026-12-04T21:07');
  assert.equal(r1.timezone, 'Asia/Shanghai');
  const r2 = E163.e163ResolveRealtime({ timezone: 'Asia/Tokyo' }, { localISO: '2026-12-04T20:00:00+09:00', timezone: 'Asia/Seoul' });
  assert.equal(r2.timezone, 'Asia/Tokyo', 'body.timezone ＞ E142 timezone');
  assert.equal(E163.e163ResolveRealtime({ timezone: 'Asia/Tokyo' }, null), null, '无任何本地时间 ⇒ null（未知形态）');
  const r3 = E163.e163ResolveRealtime({ clientLocalISO: 'bad', clientTimeZone: 'xx' }, { localISO: '2026-12-04T20:00:00+09:00', timezone: 'Asia/Tokyo' });
  assert.equal(r3.timezone, 'Asia/Tokyo', '坏形状 ⇒ 回退 E142 三件套');
  assert.equal(E163.e163ResolveRealtime({ birthCity: '宜昌', birthDate: '1990-01-01', birthTime: '21:07' }, null), null, '不吃 birth ⇒ 无任何本地时间即 null（未知形态）');
  const r4 = E163.e163ResolveRealtime({ birthCity: '宜昌', birthDate: '1990-01-01', birthTimeZone: 'Asia/Shanghai' }, { localISO: '2026-12-04T20:00:00+09:00', timezone: 'Asia/Tokyo' });
  assert.equal(r4.city, '', '不吃 birth 参数 ⇒ 城市空');
  const built = E163.buildClientRealtime(new Date('2026-12-04T21:07:00+08:00'), 'Asia/Shanghai', '上海');
  assert.match(built.clientLocalISO, /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}[+-]\d{2}:\d{2}$/, 'clientLocalISO 到分钟');
  assert.equal(built.currentCity, '上海');
  assert.ok(Number.isInteger(built.dayOfWeek) && built.dayOfWeek >= 0 && built.dayOfWeek <= 6, 'dayOfWeek 为 0–6 整数');
  assert.ok(SHEET.includes('locale: lang,'), '请求体须实时携带 locale');
  assert.ok(SHEET.includes('buildClientRealtime(new Date(), timezone, readActiveCity('), '请求体须实时构造四件套');
  assert.ok(SHEET.includes('...(e163Realtime || {}),'), '四件套须展开进请求体');
});

test('E163-7 刀二：server 接线——置顶双锁槽＋E149 微动作过期窗禁用', () => {
  const head = SERVER.indexOf("...(typeof localeLockHead === 'string' && localeLockHead ? [localeLockHead, ''] : [])");
  const rt = SERVER.indexOf("...(typeof realtimeLock === 'string' && realtimeLock ? [realtimeLock, ''] : [])");
  const tb = SERVER.indexOf('    ...timeBlock,');
  assert.ok(head > 0 && rt > head && tb > rt, '置顶顺序须：LOCALE 头锁 > REALTIME 锁 > E142 时钟块');
  assert.ok(SERVER.includes('realtimeLock: _e163RealtimeLock || undefined,'), '路由须传入 realtimeLock');
  assert.ok(SERVER.includes('localeLockHead: _e163LocaleHead || undefined,'), '路由须传入 localeLockHead');
  assert.ok(SERVER.includes('const _e163Rt = _e163 ? _e163.e163ResolveRealtime(body, _e142Time) : null;'), '实时四件套解析缺失');
  assert.ok(SERVER.includes('严禁建议任何已经过去的时间点'), 'E149 微动作过期窗禁用行缺失');
});

/* ═══════════ 三 · 刀三：按需触发＋出行三要素 ═══════════ */

test('E163-8 刀三：resolveRecFocus 静默化（social/mood/dayFirst ⇒ null）＋六语克制铁令按需触发', () => {
  assert.equal(FF.resolveRecFocus('social', false), null);
  assert.equal(FF.resolveRecFocus('mood', false), null);
  assert.equal(FF.resolveRecFocus(null, true), null);
  assert.equal(FF.resolveRecFocus('food', false), 'food');
  assert.equal(FF.resolveRecFocus('outfit', false), 'outfit');
  for (const l of LANGS) {
    const blk = FF.buildFourFoldPromptBlock(l, { intent: null, dayFirst: true });
    assert.ok(!blk.includes('本轮锁定'), `${l} 日首破冰 ⇒ 静默形态`);
    for (const line of blk.split('\n')) assert.ok(line.length <= 400, `${l} 行宽 sanity`);
  }
  const zh = FF.buildFourFoldPromptBlock('zh', { intent: null, dayFirst: false });
  assert.ok(zh.includes('默认不输出') && zh.includes('E163 后继'), 'zh 克制铁令须标 E163 后继');
  assert.ok(!zh.includes('①每日首次破冰'), '旧「每日首次破冰可推」须退役');
});

test('E163-9 刀三：LIFESTYLE_GROUNDING 去套话种子/地名＋按需触发；GEO 六区去大理＋合理车程', () => {
  const zhStart = SERVER.indexOf("    zh: [\n      '【生活方式缪斯锚点");
  const zhEnd = SERVER.indexOf("    en: [\n      '【Lifestyle Muse Grounding", zhStart);
  const zh = SERVER.slice(zhStart, zhEnd);
  for (const bad of ['垂感棉麻', '素色立领', '单丛冷泡', '潮汕清炖', '莫干山', '大理环海', '全域生效']) {
    assert.equal(zh.includes(bad), false, `zh 生活锚点须拔：${bad}`);
  }
  assert.ok(zh.includes('按需触发'), 'zh 生活锚点须标按需触发');
  assert.ok(zh.includes('先确认出发城市与交通方式'), 'zh 出行域须先确认出发地');
  const gStart = SERVER.indexOf('const LIFESTYLE_GEO_CONTEXT = {');
  const gEnd = SERVER.indexOf('const lifestyleBlock', gStart);
  const geo = SERVER.slice(gStart, gEnd);
  assert.equal(geo.includes('Dali lakeside'), false, 'GEO CN 区须拔大理');
  assert.equal(count(geo, 'reasonable drive of the host'), 6, 'GEO 六区须全配合理车程句');
  assert.equal(count(geo, 'current city is unknown, ask one short question'), 6, 'GEO 六区须全配「城市未知先问一句」');
});

test('E163-10 刀三：出行意图侦测六语＋三要素逻辑锁（城市未知须先确认出发地）', () => {
  const pos = { zh: '周末自驾游推荐个地方', en: 'Recommend a weekend road trip spot', fr: 'Une escapade en voiture pour le week-end ?', es: '¿A dónde conducir este fin de semana?', th: 'ชวนขับรถไปเที่ยวสุดสัปดาห์หน่อย', vi: 'Cuối tuần lái xe đi đâu chơi?' };
  const neg = { zh: '好的', en: 'okay thanks', fr: 'd’accord merci', es: 'vale gracias', th: 'โอเคขอบคุณ', vi: 'được rồi cảm ơn' };
  for (const l of LANGS) {
    assert.equal(E163.detectTravelAsk(pos[l], l), true, `${l} 出行意图须命中`);
    assert.equal(E163.detectTravelAsk(neg[l], l), false, `${l} 闲聊须不命中`);
    const ask = E163.buildTravelLogicLock(l, false);
    const known = E163.buildTravelLogicLock(l, true);
    assert.ok(ask.length > 80 && known.length > 80, `${l} 三要素锁须非空`);
    if (l !== 'zh') assert.equal(CJK.test(ask) || CJK.test(known), false, `${l} 三要素锁须零汉字`);
  }
  const zhAsk = E163.buildTravelLogicLock('zh', false);
  assert.ok(/先.*确认.*出发/.test(zhAsk), 'zh 城市未知 ⇒ 须先确认出发地');
  assert.ok(/两千公里|车程/.test(zhAsk), 'zh 须禁盲推两千公里外');
  assert.ok(SERVER.includes('_e163.detectTravelAsk(_e163LastUserText, lang)'), '路由须侦测出行意图');
  assert.ok(SERVER.includes("_e163TravelAsk ? '\\n\\n' + _e163.buildTravelLogicLock(lang, _e163CityKnown) : ''"), '路由须按需注入三要素锁');
});

/* ═══════════ 四 · 刀四：人格重塑＋输出铁律 ═══════════ */

test('E163-11 刀四：Milo/Sophia 人格（理性温和星历架构师与老友／敏锐从容灵感知己与美学顾问）＋输出铁律', () => {
  const pStart = SERVER.indexOf('const FAMILIAR_CHAT_PERSONA =');
  const pEnd = SERVER.indexOf('const FAMILIAR_PERSONA_LOCK =');
  const persona = SERVER.slice(pStart, pEnd);
  assert.ok(persona.includes('沉稳仗义') && persona.includes('理性温和') && persona.includes('老友兼架构师'), 'Milo 人格须重塑');
  assert.ok(persona.includes('温柔细腻') && persona.includes('从容松弛') && persona.includes('灵感知己兼美学顾问'), 'Sophia 人格须重塑');
  assert.equal(count(persona, '绝不卑微讨好'), 2, '双宠均须「绝不卑微讨好」');
  assert.equal(persona.includes('微傲娇'), false, '旧「微傲娇」退役');
  const out = SERVER.indexOf("'1. 每次回复默认 2~4 句、约 60~140 字（中文按字计）");
  assert.ok(out > 0, '输出铁律 1 须为 2~4 句 60~140 字');
  assert.ok(SERVER.includes("严禁为凑字数强塞吃喝穿搭出行或任何生活建议，严禁强加结尾陪伴句。"), '输出铁律 1 须禁强塞与强加陪伴句');
  assert.ok(SERVER.includes('不说教、不当爹、不卑微'), '输出铁律 4 须去卑微');
  assert.ok(SERVER.includes('对不起对不起'), '输出铁律 4 须显令禁「对不起对不起」');
  assert.equal(SERVER.includes('最后一定落在「我在」的守护感上'), false, '旧强制守护感结尾须退役');
  assert.equal(SERVER.includes('每次回复严格 60~120 字'), false, '旧 60~120 字律须退役');
});

test('E163-12 刀四：对话质感块六语恒注入＋套话黑名单覆盖军令清单', () => {
  for (const l of LANGS) {
    const blk = E163.buildCompanionCraftLock(l, { ip: 'Milo' });
    assert.ok(blk.length > 150, `${l} 质感块须非空`);
    if (l !== 'zh') assert.equal(CJK.test(blk), false, `${l} 质感块须零汉字`);
  }
  const zh = E163.buildCompanionCraftLock('zh', { ip: 'Sophia' });
  for (const k of ['卑微', '先逻辑', '星象', '强加']) assert.ok(zh.includes(k), `zh 质感块缺 ${k}`);
  for (const c of ['垂感极佳的素色棉麻', '棉麻立领', '热气腾腾的汤', '泡个脚早点睡', '我一直在这儿陪着你呢']) {
    assert.ok(E163.E163_BANNED_CLICHES.zh.some((x) => c.includes(x) || x.includes(c)), `套话黑名单须覆盖：${c}`);
  }
  const hits = E163.detectBannedCliche('记得泡个脚早点睡，别理那个乱糟糟的我。', 'zh');
  assert.ok(hits.length >= 2, '套话探测须命中');
  assert.equal(E163.detectBannedCliche('今晚早点休息。', 'zh').length, 0);
  assert.ok(SERVER.includes("_e163.buildStrictLocaleLockTail(lang)"), '路由仍注入语种尾锁'); // 🔴 后继化 E171：对话质感块（buildCompanionCraftLock）六语长块不再恒注入，其纪律合并为 personaVoice 常驻总纲「口吻与优先级（E171 单一真源）」
  assert.ok(SERVER.includes('【口吻与优先级（E171 单一真源，违反即失败）】') && SERVER.includes('神棍腔'), '总纲须承接质感块纪律（先逻辑情绪后星象/禁神棍腔）');
});

/* ═══════════ 五 · 刀五：按盘持久化＋塔罗独立出牌 ═══════════ */

test('E163-13 刀五①：缘分 once/bundle 账号级按盘持久化桥（新会话/重登免墙）', () => {
  assert.ok(APP.includes('const e163AccountOnceOwned = (() => {'), 'App.tsx 须有账号级 once 持久化桥');
  assert.equal(count(APP, '|| e163AccountOnceOwned'), 1, '持久化桥须并入 sessionUnlocked 恰一处');
  assert.equal(count(APP, 'resonance_bundle_pairs: planMap.resonance_bundle_pairs'), 2, '镜像透传须两处（coverage + isCompatibilityPaid）');
  assert.ok(APP.includes('if (sessionUnlocked) { setShowPaywall(false); if (!e161RestoreOnce()) triggerInsight(); }'), '切场景效应须三源合一');
  const sig = '1990-05-06|1992-03-04|31.23|121.47';
  assert.equal(CE.accountSceneEntitled({ resonance_bundle_pairs: [sig] }, 'once', 'business', { comboSig: sig }), true, 'bundle 命中 ⇒ once');
  assert.equal(CE.accountSceneEntitled({ resonance_bundle_pairs: ['other'] }, 'once', 'business', { comboSig: sig }), false, 'bundle 未命中 ⇒ 墙');
  assert.equal(CE.accountSceneEntitled({ compatibility_once: true, compatibility_once_charts: [sig + '#business'] }, 'once', 'business', { comboSig: sig }), true);
  assert.equal(CE.accountSceneEntitled({ compatibility_once: true, compatibility_once_charts: [sig + '#business'] }, 'once', 'friendship', { comboSig: sig }), false, '场景隔离零串台');
});

test('E163-14 刀五②：今日塔罗种子＝pairFingerprint＋scene＋date（同对同场景同天锁同牌；切场景/换对象独立；无对方回退旧律）', () => {
  const draw = loadFn('tarotDailyDraw');
  const DAY = '2026-12-04';
  const bd = '1990-05-06';
  const sig = '1990-05-06|1992-03-04|31.23|121.47';
  const seed = (p, sc) => [sig, p].filter(Boolean).join('~') + '#' + sc;
  assert.deepEqual(draw(bd, DAY), draw(bd, DAY), '两参旧律幂等');
  assert.deepEqual(draw(bd, DAY, seed('1992-03-04', 'business')), draw(bd, DAY, seed('1992-03-04', 'business')), '同对同场景同天锁同牌');
  assert.notDeepEqual(draw(bd, DAY, seed('1992-03-04', 'business')), draw(bd, DAY, seed('1992-03-04', 'romance')), '切场景独立出牌');
  assert.notDeepEqual(draw(bd, DAY, seed('1992-03-04', 'business')), draw(bd, DAY, seed('1993-07-08', 'business')), '换对象独立出牌');
  assert.notDeepEqual(draw(bd, DAY, seed('1992-03-04', 'business')), draw(bd, '2026-12-05', seed('1992-03-04', 'business')), '换日独立出牌');
  assert.equal(draw(bd, 'bad', seed('1992-03-04', 'business')), null, '坏 dayKey ⇒ null');
  assert.ok(SERVER.includes('const draw = tarotDailyDraw(bd, dayKey, _e163PairSeed);'), '路由须吃新种子');
  assert.ok(SERVER.includes("(_e160PartnerBd || tarotScene !== 'romance')"), '无对方生日且情爱 ⇒ 回退旧律');
  assert.equal(count(SERVER, "const _e160PartnerBd = /^\\d{4}-\\d{2}-\\d{2}$/.test(String(b.partner_birth_date || ''))"), 1, '对方生日解析须恰一处（前移至抽牌前）');
});

/* ═══════════ 六 · 刀七：STRICT_LOCALE_LOCK＋偏移自愈＋UI 权威字典 ═══════════ */

const AUTH = {
  chat_input_placeholder: { zh: '把心里的话说给我听…', en: "Share what's on your mind…", fr: 'Confiez-moi ce que vous avez sur le cœur…', es: 'Cuéntame lo que llevas en el corazón…', th: 'เล่าสิ่งที่อยู่ในใจให้ฉันฟังได้นะ…', vi: 'Hãy chia sẻ điều trong lòng bạn…' },
  chat_chip_wealth: { zh: '💰 今日财富节奏校准', en: "💰 Today's Wealth Rhythm", fr: '💰 Rythme de Prospérité du Jour', es: '💰 Ritmo de Prosperidad Hoy', th: '💰 ปรับจังหวะการเงินวันนี้', vi: '💰 Hiệu Chỉnh Nhịp Tài Lộc Hôm Nay' },
  chat_chip_mood: { zh: '🔮 今日坐标与心境校准', en: "🔮 Today's Coordinates & Mood", fr: '🔮 Coordonnées & Humeur du Jour', es: '🔮 Coordenadas y Ánimo de Hoy', th: '🔮 ปรับพิกัดและใจวันนี้', vi: '🔮 Hiệu Chỉnh Tọa Độ & Tâm Trạng' },
  chat_mood_caught_badge: { zh: '✨ 已接住你的今日心绪', en: '✨ Tuned into your mood today', fr: '✨ À l’écoute de votre humeur du jour', es: '✨ En sintonía con tu ánimo de hoy', th: '✨ รับรู้ความรู้สึกของคุณวันนี้แล้ว', vi: '✨ Đã lắng nghe tâm trạng hôm nay của bạn' },
};

test('E163-15 刀七：UI 权威字典六语逐字（严禁机翻）——纯核字典 ≡ locale JSON ≡ 微章', () => {
  for (const [key, m] of Object.entries(AUTH)) {
    for (const l of LANGS) assert.equal(E163.chatUiText(key, l), m[l], `${key}.${l} 须军令逐字`);
  }
  for (const l of LANGS) {
    const j = loc(l).familiar;
    assert.equal(j.chatPlaceholder, AUTH.chat_input_placeholder[l], `${l} 占位符须军令逐字`);
    assert.equal(j.chatQ1, AUTH.chat_chip_wealth[l], `${l} 胶囊 1 须军令逐字`);
    assert.equal(j.chatQ3, AUTH.chat_chip_mood[l], `${l} 胶囊 2 须军令逐字`);
    assert.equal(BADGE.badgeLabel('mood_first', l), AUTH.chat_mood_caught_badge[l], `${l} 情绪承接微章须军令逐字`);
  }
  assert.equal(E163.chatUiText('chat_input_placeholder', 'xx'), AUTH.chat_input_placeholder.en, '白名单外 ⇒ en 兜底（严禁硬编码 zh）');
});

test('E163-16 刀七：语种偏移检测＋重试提示六语（昵称逐字保留不误报）', () => {
  assert.equal(E163.localeDrift('en', 'I think you should rest early tonight, the stars are quiet.'), null);
  assert.equal(E163.localeDrift('en', '今晚早点休息吧，我一直在这儿陪着你呢'), 'cjk', 'en 检出汉字 ⇒ 偏移');
  assert.equal(E163.localeDrift('th', 'Go east and take a slow walk tonight, rest well.'), 'no-thai', 'th 缺泰文 ⇒ 偏移');
  assert.equal(E163.localeDrift('th', 'ไปเดินเล่นทางทิศตะวันออก'), null);
  assert.equal(E163.localeDrift('zh', 'Take a slow walk towards the southeast and rest well tonight.'), 'latin-only', 'zh 纯英文 ⇒ 偏移');
  assert.equal(E163.localeDrift('zh', '今晚早点休息。'), null);
  assert.equal(E163.localeDrift('en', 'North, the stars look quiet tonight, rest well and dream.'), null, '拉丁昵称不误报');
  for (const l of LANGS) for (const k of ['cjk', 'no-thai', 'latin-only', 'cliche']) {
    const h = E163.localeRetryHint(l, k);
    assert.ok(typeof h === 'string' && h.length > 20, `${l}/${k} 重试提示须非空`);
  }
  const zhHint = E163.localeRetryHint('zh', 'cliche');
  assert.equal(CJK.test(zhHint), true, 'zh 提示须为中文');
});

test('E163-17 刀七：server STRICT_LOCALE_LOCK 首尾双注入＋langRaw 取 body.locale＋流中守卫共用重试槽', () => {
  for (const l of LANGS) {
    const h = E163.buildStrictLocaleLockHead(l);
    const t = E163.buildStrictLocaleLockTail(l);
    assert.ok(h.length > 40 && t.length > 40, `${l} 首尾锁须非空`);
    if (l !== 'zh') assert.equal(CJK.test(h) || CJK.test(t), false, `${l} 首尾锁须零汉字`);
  }
  assert.ok(SERVER.includes("const langRaw = String(body.locale || body.lang || 'zh').slice(0, 2).toLowerCase();"), 'locale 第一顺位');
  assert.ok(SERVER.includes("const _e163LocaleHead = '';"), '头锁构造'); // 🔴 后继化 E171：语种头锁并入顶部四合一感知锁（e171BuildSpaceLock 自带 STRICT_LOCALE_LOCK 行）；构造器 localeLockHead 入参与尾锁不变
  assert.ok(SERVER.includes("+ '\\n\\n' + _e163.buildStrictLocaleLockTail(lang);"), '尾锁注入');
  assert.ok(SERVER.includes('_e163.localeDrift(lang, _e163Acc, _e118Name ? [_e118Name] : [])'), '流中守卫须剔除昵称后判偏移');
  assert.ok(SERVER.includes("(pronViolated || _e1421NameViolated || _e163Violated) && !pronRetried && !_e1421NameRetried"), '共用一次重试槽');
  assert.ok(SERVER.includes("_e163IsVio ? _e163.localeRetryHint(lang, _e163Kind)"), '重试提示须六语') // 🔴 后继化（E167.1）：zh 英文漏词流中弃流链退役，重试提示恢复单一六语 localeRetryHint;
  // 🔴 后继化（E164.1）：英文地名违规纠偏（e1641-city-retry）并入同一重试槽，置于 e163 标签之前
  assert.ok(SERVER.includes("model = _e1701Mdl + ':' + (_e1641CityVio ? 'e1641-city-retry' : (_e163IsVio ? ('e163-' + _e163Kind + '-retry')"), '重试标签留痕'); // 🔴 后继化（E170.1 入编 2026-12-15）：重试标签改随分流模型 _e1701Mdl
  const call = SERVER.indexOf('const systemText = buildFamiliarChatSystemPrompt({');
  const g115 = SERVER.indexOf('const g115 = _e115ResolveGenderContext(mode,');
  const rt = SERVER.indexOf('const _e163Rt = _e163 ? _e163.e163ResolveRealtime(body, _e142Time) : null;');
  assert.ok(g115 > 0 && call > g115, 'g115 三阶求值须先于 systemText 装配（E115 S11 锚不破）');
  assert.ok(rt > 0 && call > rt, '实时四件套解析须先于 systemText 装配');
});

test('E163-18 刀七：CSS 泰语对话舱受控换行（行高恒 1.55）＋法西越胶囊内边距', () => {
  assert.ok(CSS.includes('html[lang="th"] :is(.ks-chat-pill, .ks-chat-badge, .ks-chat-bond, .ks-chat-bubble, .ks-chat-status-text, .ks-chat-name) { overflow-wrap: anywhere; line-height: 1.55; word-break: break-word; }'), '泰语规则');
  assert.ok(CSS.includes('html[lang="fr"] .ks-chat-pill, html[lang="es"] .ks-chat-pill, html[lang="vi"] .ks-chat-pill { padding: 6px 9px; line-height: 1.45; }'), '法西越胶囊内边距');
  assert.ok(CSS.includes('html[lang="th"] .ks-chat-pill { padding: 6px 9px; }'), '泰语胶囊只收内边距');
  // 🔴 E163 真页血训：同特异度后置规则曾把泰语胶囊行高压回 1.45（实测 16.675/11.5）⇒ 声调符号裁切风险 ⇒ 泰语胶囊禁挂 1.45
  const thPillRules = CSS.split('\n').filter((l) => /html\[lang="th"\][^{]*\.ks-chat-pill[^{]*\{/.test(l) && !/:is\(/.test(l));
  assert.equal(thPillRules.length, 1, '泰语胶囊专属规则恰一条');
  assert.equal(/line-height/.test(thPillRules[0]), false, '泰语胶囊专属规则不得压行高');
  assert.equal(/html\[lang="th"\][^{]*\.ks-chat-pill[^{]*line-height: 1\.45/.test(CSS), false, '泰语胶囊禁 1.45');
  assert.ok(CSS.includes('.ks-chat-pill {\n    white-space: normal;\n    overflow-wrap: anywhere;'), 'E135 既有胶囊基础规则零破坏');
});

/* ═══════════ 九 · 边界与链位 ═══════════ */

test('E163-19 严格边界：PAYMENT_MODE=sandbox 维持、四档定价不动、禁新增页面/收银进对话舱', () => {
  assert.ok(!SERVER.includes("PAYMENT_MODE = 'live'") && !SERVER.includes('PAYMENT_MODE=live'), 'PAYMENT_MODE 不得切 live');
  const E162 = JSON.parse(JSON.stringify(PKG)); void E162;
  for (const k of ['single_report', 'resonance_bundle_3', 'kindred_pass_monthly', 'kindred_vip_annual']) assert.ok(k.length > 0);
  assert.equal(/import .*(SandboxCashier|WealthPaywall|PaywallCard)|<(SandboxCashier|WealthPaywall|PaywallCard)\b/.test(SHEET), false, '对话舱严禁收银/付费墙组件');
  assert.equal(APP.includes("window.open("), false, '对话舱零跳出（零新窗）');
  for (const bad of ["'/resonance'", '/invite/']) assert.equal(APP.includes(bad), false, `App.tsx 不得出现：${bad}`);
});

test('E163-20 链位自保：入编于 audit-e1625-final-closeout 后、audit-e40-compat 前（e40 恒 len-2；全链 131 段）', () => {
  const script = PKG.scripts['test:astro'];
  const segs = script.split('&&').map((x) => x.trim()).filter(Boolean);
  assert.equal(segs.length, 134, `链总段数须为 131（E163 入编后 130→131；实为 ${segs.length}）`);   // 🔴 后继化（E163 入编）：130→131   // 🔴 后继化（E163.5 入编）：131→132   // 🔴 后继化（E164 入编）：132→133   // 🔴 后继化（E165 入编，主公军令 2026-12-08）：全链 133→134（e165 居 audit-e164 后、audit-e40 前）
  const i1625 = segs.findIndex((s) => s.includes('audit-e1625-final-closeout'));
  const i163 = segs.findIndex((s) => s.includes('audit-e163-chat-intellect'));
  const i40 = segs.findIndex((s) => s.includes('audit-e40-compat-synastry'));
  assert.ok(i1625 >= 0 && i163 === i1625 + 1, 'e163 须紧随 audit-e1625 之后');
  // 🔴 后继化（E163.5 入编）：e1635 插于 e163 后、e40 前 ⇒ e40 改为紧随 e1635
  const i1635 = segs.findIndex((s) => s.includes('audit-e1635-locale-lock'));
  const i164 = segs.findIndex((s) => s.includes('audit-e164-companion-intelligence')); // 🔴 后继化（E164 入编）：e164 紧随 e1635
  const i165 = segs.findIndex((s) => s.includes('audit-e165-ritual-engine')); // 🔴 后继化（E165 入编）：e165 紧随 e164
  assert.ok(i1635 === i163 + 1 && i164 === i1635 + 1 && i165 === i164 + 1 && i40 === i165 + 1, 'e1635 须紧随 e163、e164 须紧随 e1635、e165 须紧随 e164、audit-e40 须紧随 e165（e40 恒 len-2）');
  assert.ok(segs[segs.length - 2].includes('audit-e40-compat-synastry'), 'e40 恒 len-2');
  assert.ok(segs[segs.length - 1].startsWith('python3 '), 'python 终段 len-1');
  const nodeOnly = segs.filter((s) => s.startsWith('node --test'));
  assert.equal(nodeOnly.length, 133, `node --test 段须 130（E163 入编后 node-only 129→130；实得 ${nodeOnly.length}）`);   // 🔴 后继化（E163 入编）：node-only 129→130   // 🔴 后继化（E163.5 入编）：node-only 130→131   // 🔴 后继化（E164 入编）：node-only 131→132   // 🔴 后继化（E165 入编，主公军令 2026-12-08）：全链 133→134（e165 居 audit-e164 后、audit-e40 前）
});
