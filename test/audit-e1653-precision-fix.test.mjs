// 全局钩子：失败即红、红测不掩蔽；退出码落盘供链路判读
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import test from 'node:test';
import assert from 'node:assert/strict';
import { readServerWithCompanion } from './tools/companion_src.mjs'; // 🧠 E166.2 后继化：灵宠段已纯搬家至 companion/（源码文本断言改读拼合视图，断言未动）

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');
const SERVER = readServerWithCompanion();
const count = (s, sub) => s.split(sub).length - 1;
const LANGS = ['zh', 'en', 'fr', 'es', 'th', 'vi'];
const HAN = /[\u4e00-\u9fff]/;

const G = await import('../web/src/lib/e1653GeoFix.mjs');
const GM = await import('../web/src/lib/e1641GeoMemory.mjs');
const WP = await import('../web/src/lib/e164WeatherPrompt.mjs');
const WI = await import('../web/src/lib/e1641WisdomPrompt.mjs');
const RC = await import('../web/src/lib/e165RitualCalendar.mjs');

test('E1653-1 显式城市查气象最高优先（纯核）：天气/出行问句点名城市六语提取＋非问句零命中＋地理编码形状校验', () => {
  // 产线实拍句
  assert.equal(G.e1653ExplicitCityName('今天上海多少度啊', 'zh'), '上海');
  assert.equal(G.e1653ExplicitCityName('北京冷吗', 'zh'), '北京');
  assert.equal(G.e1653ExplicitCityName('明天杭州会下雨吗', 'zh'), '杭州');
  assert.equal(G.e1653ExplicitCityName('乌鲁木齐今天多少度', 'zh'), '乌鲁木齐');
  // 六语（含带变音的越南语地名与多词拉丁地名）
  assert.equal(G.e1653ExplicitCityName('Sydney weather', 'en'), 'Sydney');
  assert.equal(G.e1653ExplicitCityName("What's the weather like in New York today", 'en'), 'New York');
  assert.equal(G.e1653ExplicitCityName('Will it rain in Ho Chi Minh City', 'en'), 'Ho Chi Minh City');
  assert.equal(G.e1653ExplicitCityName('Quel temps fait-il à Aix-en-Provence', 'fr'), 'Aix-en-Provence');
  assert.equal(G.e1653ExplicitCityName('¿Va a llover en San José?', 'es'), 'San José');
  assert.equal(G.e1653ExplicitCityName('อากาศเชียงใหม่เป็นอย่างไร', 'th'), 'เชียงใหม่');
  assert.equal(G.e1653ExplicitCityName('Thời tiết ở Đà Nẵng thế nào?', 'vi'), 'Đà Nẵng');
  assert.equal(G.e1653ExplicitCityName('Mai ở Cần Thơ có mưa không', 'vi'), 'Cần Thơ');
  // 出行问句：目的地与起点并存时以「从 X 出发」的起点为准
  assert.equal(G.e1653ExplicitCityName('从上海出发自驾去杭州怎么走', 'zh'), '上海');
  assert.equal(G.e1653ExplicitCityName('上海周边自驾路线', 'zh'), '上海');
  // 非问句 / 泛指 / 情绪倾诉 ⇒ 零命中（绝不误伤）
  for (const t of ['今天多少度啊', '我这边冷不冷', '今天是什么日子', '最近和女朋友吵架了', '周末想去周边自驾游，有什么线路推荐', '穿什么合适']) {
    assert.equal(G.e1653ExplicitCityName(t, 'zh'), '', t);
  }
  assert.equal(G.e1653ExplicitCityName('what should I wear', 'en'), '');
  assert.equal(G.e1653ExplicitCityName('How is the weather over there', 'en'), '');
  assert.equal(G.e1653ExplicitCityName('', 'zh'), '');
  assert.equal(G.e1653ExplicitCityName(null, 'zh'), '');
  // 坏形状一律 false / ''
  assert.equal(G.e1653IsWeatherQuestion('', 'zh'), false);
  assert.equal(G.e1653IsWeatherQuestion('x'.repeat(400) + '多少度', 'zh'), false, '超长文本不判');
  assert.equal(G.e1653HasProxyHint('', 'zh'), false);
  assert.equal(G.e1653HasProxyHint(null, 'zh'), false);
  assert.equal(G.e1653ExplicitCityOk(null, '上海'), false);
  assert.equal(G.e1653ExplicitCityOk({ name: '义乌' }, '义乌'), false, '缺经纬度 ⇒ 不通过');
  assert.equal(G.e1653ExplicitCityOk({ name: '义乌', lat: 29.3, lon: 120.1 }, '义乌'), true);
  assert.equal(G.e1653ExplicitCityOk({ name: 'Wuhan', lat: 30.5, lon: 114.3 }, '武汉'), false, '地名与结果形状不一致 ⇒ 不通过');
  assert.equal(G.e1653ExplicitCityOk({ name: 'Ho Chi Minh City', lat: 10.8, lon: 106.7 }, 'Ho Chi Minh City'), true);
});

test('E1653-2 代理防误判补全（纯核）：透明提示判定六语＋纠偏重试句六语单语纯净', () => {
  assert.equal(G.e1653HasProxyHint('看你这边的网络信号落在员林，要是挂了代理、人不在那边，告诉我你在哪座城。', 'zh'), true);
  assert.equal(G.e1653HasProxyHint('从员林出发自驾都很方便，日月潭环湖路线风景很美。', 'zh'), false, '产线实拍句（绕过代理提示）⇒ 判缺');
  assert.equal(G.e1653HasProxyHint('今天上海冷得很，四度到八度，风一吹体感更凉，外头还飘着雨。', 'zh'), false, '裸「飘」不再是透明提示（真页实测误判）；显式城市轮零反问');
  assert.equal(G.e1653HasProxyHint('看你的定位像是飘到了员林，要是不在那边跟我说。', 'zh'), true, '飘到＝定位飘移提示');
  assert.equal(G.e1653HasProxyHint('Your network signal looks like Changhua; if a proxy shifted it, tell me your city.', 'en'), true);
  assert.equal(G.e1653HasProxyHint('From Changhua it is convenient to drive.', 'en'), false);
  assert.equal(G.e1653HasProxyHint('Le signal réseau semble être à Changhua.', 'fr'), true);
  assert.equal(G.e1653HasProxyHint('La señal de red parece estar en Changhua.', 'es'), true);
  assert.equal(G.e1653HasProxyHint('สัญญาณเครือข่ายดูเหมือนอยู่ที่ฉางฮัว', 'th'), true);
  assert.equal(G.e1653HasProxyHint('Tín hiệu mạng có vẻ đang ở Changhua.', 'vi'), true);
  for (const l of LANGS) {
    const h = G.e1653TravelIpRetryHint(l, '员林');
    assert.ok(h.length > 40 && h.includes('员林'), l + ' 纠偏重试句含城市');
    if (l !== 'zh') assert.equal(HAN.test(h.replace('员林', '')), false, l + ' 纠偏句零汉字');
    if (l === 'zh') assert.ok(/代理|网络信号/.test(h) && !/[a-zA-Z]{3,}/.test(h), 'zh 纠偏句零英文');
  }
  assert.ok(G.e1653TravelIpRetryHint('xx', '员林').length > 20, '未知语种兜底 en');
});

test('E1653-3 返程语句同步落档常驻城（纯核）：「我已经回到上海了」⇒ home=上海、出差地清空；无城市的返程不写', () => {
  const now = Date.parse('2026-12-10T09:00:00+08:00');
  const seed = { home_city: '', home_updated_at: 0, home_meta: null, stay: { city: '杭州', updated_at: now - 86400000, expires_at: now + 86400000 } };
  const apply = (t, l) => {
    const st = GM.e1641ClassifyStatement(t, l);
    let g = seed;
    if (st && (st.home || st.stay)) g = GM.e1641ApplyStatement(g, st, now).geo;
    if (st && st.back) g = GM.e1641ClearStay(g).geo;
    return { st, g };
  };
  const r = apply('我已经回到上海了', 'zh');
  assert.ok(r.st.home === '上海' && r.st.back === true, JSON.stringify(r.st));
  assert.equal(r.g.home_city, '上海');
  assert.equal(r.g.stay, null, '返程 ⇒ 出差地清空');
  assert.equal(GM.e1641EffectiveCity(r.g, now, '员林').branch, 'A', '落档后走分支 A（IP 不再参与裁决）');
  assert.equal(apply('I am back in Shanghai', 'en').g.home_city, 'Shanghai');
  assert.equal(apply('Je suis de retour à Paris', 'fr').g.home_city, 'Paris');
  assert.equal(apply('Ya estoy de vuelta en Madrid', 'es').g.home_city, 'Madrid');
  assert.equal(apply('ฉันกลับมาที่เชียงใหม่แล้ว', 'th').g.home_city, 'เชียงใหม่');
  assert.equal(apply('Tôi đã về Đà Nẵng rồi', 'vi').g.home_city, 'Đà Nẵng');
  const bare = apply('我回来了', 'zh');
  assert.ok(bare.st.back === true && !bare.st.home, '无城市的返程 ⇒ 只清出差地，不凭空写常驻城');
  assert.equal(bare.g.home_city, '');
  // 问句点名的城市不得被当成「我在 X」
  assert.equal(GM.e1641ClassifyStatement('今天上海多少度啊', 'zh'), null);
});

test('E1653-4 提示词（纯核）：显式城市行六语＋零代理反问；出行仅凭 IP 行六语；记忆块显式分支压过停留/分支行', () => {
  const wx = { kind: 'rain', temp: 4, tmin: 4, tmax: 10, precipProb: 60 };
  const zh = WP.buildWeatherBlock('zh', { city: '上海', source: 'explicit', localHM: '09:18', weather: wx, advice: [] }).split('\n');
  assert.ok(zh.some((x) => x.includes('点名询问的是【上海】的天气')), zh.join('\n'));
  assert.ok(zh.some((x) => x.includes('4') && x.includes('10')), '上海真值进提示词');
  assert.ok(!zh.some((x) => x.includes('依据 IP 自动推断')), '显式城市 ⇒ 零 IP 推断行');
  assert.ok(!zh.some((x) => x.includes('首次依据 IP 城市回答')), '显式城市 ⇒ 零代理/定位核对句');
  assert.ok(!zh.some((x) => x.includes('临时停留城市')), '显式城市 ⇒ 不写停留地');
  for (const l of LANGS) {
    const lines = WP.buildWeatherBlock(l, { city: 'Shanghai', source: 'explicit', localHM: '09:18', weather: wx, advice: [], firstIpAnswer: true }).split('\n');
    const mk = { zh: '点名询问的是', en: 'explicitly asked about', fr: 'demande explicitement', es: 'pregunta expresamente', th: 'ถามถึงอากาศที่', vi: 'hỏi rõ về thời tiết' }[l];
    assert.ok(lines[1].includes(mk) && lines[1].includes('Shanghai'), l + ' 显式城市行＝城市行（首行标题之后）');
    assert.ok(!lines.some((x) => /首次依据 IP|first time you answer|La première fois|La primera vez|ครั้งแรกที่ตอบ|Lần đầu trả lời/.test(x)), l + ' 显式城市 ⇒ 零首次 IP 核对句');
    if (l !== 'zh') assert.equal(HAN.test(lines.join('\n')), false, l + ' 气象块零汉字');
    // 出行仅凭 IP ⇒ 专项行必注入（不论是否首次 IP 作答）
    const ipLines = WP.buildWeatherBlock(l, { city: '员林', source: 'ip', weather: wx, advice: [], firstIpAnswer: false, travel: true }).split('\n');
    const tv = ipLines.filter((x) => /网络信号|network signal|signal réseau|señal de red|สัญญาณเครือข่าย|tín hiệu mạng/.test(x));
    assert.equal(tv.length, 1, l + ' 出行仅凭 IP 行恰 1 条');
    assert.ok(tv[0].includes('员林') && /代理|proxy|proxys|พร็อกซี/.test(tv[0]), l + ' 出行行含城市与换城入口');
    const noTv = WP.buildWeatherBlock(l, { city: '员林', source: 'ip', weather: wx, advice: [], firstIpAnswer: false, travel: false }).split('\n');
    assert.equal(noTv.filter((x) => /网络信号|network signal|signal réseau|señal de red|สัญญาณเครือข่าย|tín hiệu mạng/.test(x)).length, 0, l + ' 非出行问句不注入专项行');
  }
  const geo = { home_city: '杭州', stay: { city: '杭州', updated_at: Date.now(), expires_at: Date.now() + 86400000 } };
  for (const l of LANGS) {
    const blk = WI.buildMemoryBlock(l, { geo, eff: { branch: 'A', tier: 'explicit', city: '上海', stayExpired: false, stayNear: false }, profile: null, now: Date.now(), explicit: true });
    assert.ok(blk.includes('上海'), l + ' 记忆块显式行含本轮城市');
    assert.equal(/临时停留：|Temporary stay right now|Séjour temporaire en cours|Estancia temporal en curso|พักชั่วคราว ณ ตอนนี้|Đang tạm trú tại/.test(blk), false, l + ' 显式城市 ⇒ 停留行不注入（避免「以此城为准」自相矛盾）');
    assert.equal(/分支 A|Branch A|Branche A|Rama A|กรณี A|Nhánh A/.test(blk), false, l + ' 显式城市 ⇒ 分支行不重复');
    const plain = WI.buildMemoryBlock(l, { geo, eff: { branch: 'A', tier: 'stay', city: '杭州', stayExpired: false, stayNear: false }, profile: null, now: Date.now() });
    assert.ok(/临时停留：|Temporary stay right now|Séjour temporaire en cours|Estancia temporal en curso|พักชั่วคราว ณ ตอนนี้|Đang tạm trú tại/.test(plain), l + ' 非显式轮停留行照旧');
  }
});

test('E1653-5 服务端接线：显式城市最高优先（不查 IP/不落档/不消耗首答核对）＋出行仅凭 IP 硬闸门（缺透明提示弃流重试一次）＋零 DDL', () => {
  assert.ok(SERVER.includes("await import('../web/src/lib/e1653GeoFix.mjs')"), 'E165.3 纯核加载');
  assert.ok(SERVER.includes('hot: _e1651HotMod || await _e1651Hot(), g3: _e1653GeoMod };'), '感知核携带 g3');
  // 同步段：问句点名的城市不写成临时停留
  assert.ok(SERVER.includes('let stmt = g1.e1641ClassifyStatement(lastUserText, lang);') && SERVER.includes('if (core.g3.e1653ExplicitCityName(lastUserText, lang)) stmt = null;'), '裸 city 命中且属问句点名 ⇒ 不落档');
  // 感知段：显式城市先于 IP 解析返回
  const sense = SERVER.slice(SERVER.indexOf('async function _e164ResolveSense('), SERVER.indexOf('async function _e164ResolveSense(') + 9000);
  assert.ok(sense.indexOf('const _exName = _e167Trip ? _e167Trip.city : (core.g3 ? core.g3.e1653ExplicitCityName(lastUserText, lang)') > 0, '显式城市提取'); // 🔴 后继化（E167 入编）：目标日出行 ⇒ 目的地优先于出发地
  assert.ok(sense.indexOf('core.hot.e1651LookupCity(_exName)') < sense.indexOf('core.weather.e164GeocodeCity(_exName, lang,'), '静态坐标表优先，Geocoding 兜底');
  assert.ok(sense.includes('if (core.g3.e1653ExplicitCityOk(_exTry, _exName)) _exGc = _exTry;'), 'Geocoding 结果须过形状校验');
  assert.ok(sense.indexOf('if (_e1653Ex) return _e1653Ex;') < sense.indexOf('const _e1651IpP = Promise.resolve()'), '显式城市命中 ⇒ 先于 IP 解析返回（IP 气温绝不张冠李戴）');
  assert.ok(sense.includes("source: 'explicit', tier: 'explicit', branch: 'A'") && sense.includes('firstIpAnswer: false') && sense.includes('explicit: true'), '显式城市感知对象：分支 A、不触发 IP 首答核对');
  assert.equal(/CREATE TABLE|ALTER TABLE/.test(sense), false, '零 DDL');
  // 回传城市：显式查询城市不落客户端活跃城市；协议回传城市亦不落档
  assert.ok(SERVER.includes('const _e164CityOut = (_e164Sense && _e164Sense.explicit) ? null :'), '显式查询城市不回传为活跃城市');
  assert.ok(SERVER.includes("!(_e164Sense && _e164Sense.explicit) && _e1641GeoNow && auth.userId"), '显式轮协议城市不落停留地');
  // 气象块出行开关
  assert.ok(SERVER.includes("const _e1653TravelIp = !!(_e164 && _e164Sense && _e164Sense.tier === 'ip' && _e164.e164IsTravelText(_e164LastUserText, lang));"), '出行仅凭 IP 开关（双空 + IP + 出行文本）');
  assert.equal(count(SERVER, 'travel: _e1653TravelIp,'), 1, '气象块随行 travel 开关恰 1 处');
  assert.equal(count(SERVER, "ipRaw: _e164Sense ? _e164Sense.ipRaw : ''"), 1, '记忆块调用点唯一（travel 开关未误插）');
  // 终文本硬闸门
  const ep = SERVER.slice(SERVER.indexOf("app.post('/api/familiar/chat'"));
  assert.ok(ep.includes("let _e1653TravelIpDone = false;"), '重试开关声明');
  assert.ok(ep.includes('if (_e1653TravelIp && text && !_e1653TravelIpDone && _e164 && _e164.g3 && !_e1653HasHint(text)) {'), '出行仅凭 IP 且缺透明提示 ⇒ 进入纠偏');
  assert.ok(ep.includes("console.log('[E165.3] travel-on-ip answer lacks proxy hint => retry');") || ep.includes("console.log('[E165.3] travel-on-ip answer lacks proxy hint ⇒ retry');"), '纠偏日志');
  assert.ok(ep.includes('_e164.g3.e1653TravelIpRetryHint(lang, _e164Sense.city)') && ep.includes("model = _e1701Mdl + ':e1653-travel-ip-retry';"), '纠偏重试用六语纠偏句并标注模型'); // 🔴 后继化（E170.1 入编 2026-12-15）：重试标签改随分流模型 _e1701Mdl
  assert.equal(count(ep, 'systemText: _e165System,'), 6, '六处流调用共用 _e165System（纠偏重试不旁路）');
  assert.equal(count(ep, 'systemText,'), 0, '零旁路');
  // 纯天气询问屏蔽星盘徽章（客户端）
  const chat = read('web/src/components/FamiliarChatSheet.tsx');
  assert.ok(chat.includes("import { e1653IsWeatherQuestion } from '../lib/e1653GeoFix.mjs';"), '客户端引入纯天气判定');
  assert.ok(chat.includes('if (_e1653PureWx) _e143BadgeType = null;') && chat.indexOf('if (_e1653PureWx) _e143BadgeType = null;') < chat.indexOf('if (_e143BadgeType) {\n        badgeLogRef.current = recordBadge('), '纯天气轮徽章置空（不消耗，留待后续轮次）');
  assert.equal(SERVER.includes('E1653DBG'), false, '零调试残留');
});

test('E1653-6 「月相解冻密函」卡片：六语字典入玄学真值表＋分层防遮挡布局＋零英文泄漏', () => {
  const tt = read('web/src/i18n/metaphysicsTruthTable.ts');
  const want = {
    moon_letter_title: ['月相解冻密函', 'Lunar Unfreeze Letter', 'Lettre de Dégel Lunaire', 'Carta de Deshielo Lunar', 'สาส์นคลายใจใต้เงาจันทร์', 'Mật Thư Giải Băng Nguyệt Tướng'],
    moon_letter_cta: ['查看解冻密函', 'Open Letter', 'Ouvrir la lettre', 'Abrir carta', 'เปิดอ่านสาส์น', 'Xem Mật Thư'],
    moon_letter_timing_label: ['破冰契机', 'Best Window', 'Moment clé', 'Momento ideal', 'ช่วงเวลาคลายใจ', 'Thời Điểm Phá Băng'],
    moon_letter_subtitle: ['灵宠代拟破冰私信', 'Companion-Crafted Note', 'Mot rédigé par votre allié', 'Nota escrita por tu aliado', 'ข้อความสื่อใจจากคู่หู', 'Lời Nhắn Gỡ Nút Thắt'],
  };
  const keyOrder = ['zh', 'en', 'fr', 'es', 'th', 'vi'];
  for (const [k, vals] of Object.entries(want)) {
    const i = tt.indexOf(`    ${k}: {`);
    assert.ok(i > 0, k + ' 入表');
    const block = tt.slice(i, tt.indexOf('    },', i));
    vals.forEach((v, n) => assert.ok(block.includes(`${keyOrder[n]}: '${v}',`), `${k}.${keyOrder[n]} 逐字入表`));
  }
  const slot = read('web/src/components/companion/AmuletScribeSlot.tsx');
  assert.ok(slot.includes("import { getMetaphysicsTerm } from '../../i18n/metaphysicsTruthTable';"), '密函四键取玄学真值表');
  for (const k of Object.keys(want)) assert.ok(slot.includes(`'${k}'`), k + ' 被卡片消费');
  assert.ok(slot.includes("data-testid=\"amulet-slot-title\"") && slot.includes("data-testid=\"amulet-slot-timing\"") && slot.includes("data-testid=\"amulet-slot-subtitle\"") && slot.includes('data-testid="amulet-slot-open"'), '标题/吉时/副标题/按钮四探针');
  assert.ok(slot.includes('flexShrink: 0, width: 50,'), '左塔罗缩略图宽度锁死（48–52px）');
  assert.ok(slot.includes("overflowWrap: 'anywhere', wordBreak: 'break-word'") && !slot.includes("whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis'"), '标题零省略号（允许折行）');
  assert.equal(/cta: '[^']*1:1\.618/.test(slot), false, '按钮文案移除「1:1.618 高清」');
  assert.equal(/cta: '[^']*✦/.test(slot), false, '按钮文案移除首尾 ✦');
  assert.equal(slot.includes('open:'), false, '旧长按钮键退役');
  assert.equal(slot.includes("bestWindowPrefix || 'Best Celestial Window'"), false, '英文缺省前缀退役');
  // 模板真源：zh 行吉时窗前缀零拉丁字母（对话舱与高清密函同源）
  const tpl = read('web/src/lib/amuletTemplates.mjs');
  const zhPrefixes = [...tpl.matchAll(/bestWindowPrefix: '([^']*)'/g)].map((m) => m[1]).filter((_, i) => i % 6 === 0);
  assert.equal(zhPrefixes.length, 4);
  assert.deepEqual(zhPrefixes, ['破冰契机', '吉时窗', '吉时窗', '吉时窗']);
  for (const p of zhPrefixes) assert.equal(/[A-Za-z]/.test(p), false, 'zh 吉时窗前缀零英文：' + p);
  assert.ok(/defaultTiming: '20:00 - 21:15（北京时间）'/.test(tpl.slice(tpl.indexOf('apology: Object.freeze({'), tpl.indexOf('longing: Object.freeze({'))), 'zh 道歉密函吉时窗零拉丁字母（UTC+8 ⇒ 北京时间）');
  assert.ok(tpl.indexOf('apology: Object.freeze({') > 0 && tpl.indexOf('apology: Object.freeze({') < tpl.indexOf('longing: Object.freeze({'));
  assert.equal(/bestWindowPrefix: 'Best Celestial Window'/.test(tpl.slice(0, tpl.indexOf('longing: Object.freeze({'))), false, '道歉密函英文前缀改取字典');
});

test('E1653-7 真页验收脚本守卫：e165-verify I 段（显式城市不串 IP／返程落档／台湾 IP 压制／双空透明提示／非峰值日零月相／密函卡片六语双视口）', () => {
  const v = read('scripts/e165-verify.mjs');
  assert.ok(v.includes("if (SEG.includes('I'))") && v.includes('await segI();'), 'I 段接入主流程');
  assert.ok(v.includes("content: '今天上海多少度啊'") && v.includes('TW_CITY_RE.test(w1.text)') && v.includes("e1653HasProxyHint(w1.text, 'zh')"), '显式城市：零台湾城市＋零代理反问');
  assert.ok(v.includes("[E165.3] explicit city=上海"), '服务端显式城市通道日志旁证');
  assert.ok(v.includes("g2.geo.home_city === '上海' && !g2.geo.stay"), '返程落档 home_city＋stay 清空（持久档回读）');
  assert.ok(v.includes("t2.text) && !TW_CITY_RE.test(t2.text)"), '返程后台湾 IP 自驾压制台湾城市');
  assert.ok(v.includes("empty0") && v.includes("G3.e1653HasProxyHint(t1.text, 'zh')"), '双空＋台湾 IP 自驾必带透明提示（前置双空断言）');
  assert.ok(v.includes('JSON.stringify(g1b.geo) === JSON.stringify(gBeforeWx.geo)') && v.includes("check('I3 仅凭 IP 作答不落档（仍双空）', !geoLive("), '显式城市与仅凭 IP 两路均不落档');
  assert.ok(v.includes('[data-testid="astral-memory-badge"]') && v.includes("badge1 === false") && v.includes("badge2 === true"), '纯天气轮零徽章＋不消耗（后续非天气轮出现）');
  assert.ok(v.includes('!/新月|满月|上弦|下弦|月相/.test(d1.text)') && v.includes('rit && rit.moon'), '非峰值日零月相（按日期自适应）');
  assert.ok(RC.e165TodayAnchor('zh', null, Date.parse('2026-12-10T09:18:00+08:00'), { country: 'CN', tz: 'Asia/Shanghai', lat: 31.2 }).includes('今日无月相节点：不要主动提起任何月相'), '非峰值日锚点为禁言指令（陈述句会被模型照抄）');
  for (const t of ['amulet-slot-title', 'amulet-slot-subtitle', 'amulet-slot-open', 'amulet-slot-timing', 'amulet-slot-tarot']) assert.ok(v.includes(t), '密函卡片探针 ' + t);
  assert.ok(v.includes("for (const mode of ['girlfriend', 'boyfriend'])") && v.includes('p.tarotW >= 48 && p.tarotW <= 52') && v.includes('e1653-precision-fix'), 'Sophia/Milo × 双视口 × 塔罗 48–52px × 留存目录');
  assert.ok(v.includes("ALT_EMAIL") && !/shanzi1800@gmail\.com|northgu916@gmail\.com/.test(v), '只动测试号（常驻账号零触碰）');
});
