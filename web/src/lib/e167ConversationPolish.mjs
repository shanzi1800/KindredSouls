/**
 * ═══════════════════════════════════════════════════════════════════════════
 * 🐂 E167 CONVERSATION POLISH（主公军令 2026-12-11）：灵宠对话「首字提速 × 目的地目标日预报
 *    × 每日牌叙事 × 单语纯净」纯核（六语·零城市特例·零网络）
 *   · e167WeatherNeeded             —— 本轮是否需要气象（天气/气温/穿衣/出行问句；否则严禁阻塞等 Open-Meteo）
 *   · e167CachedWeather / e167CachedGeocode —— 仅读内存缓存（零网络；缺 ⇒ null）
 *   · e167TripTarget                —— 出行时间 × 目的地 ⇒ 目标日（周末/周六/明天…＋安吉/莫干山…；六语句式）
 *   · e167DestinationName           —— 出行/穿搭问句里的目的地（「从上海出发去安吉」取安吉，不取出发地）
 *   · e167ForecastSummary / e167ForecastLine —— 目的地目标日预报摘要与作答铁令（六语）
 *   · e167IsDailyCalibration / e167DailyCardBlock —— 「今日坐标与心境校准」胶囊命中判定与首句锚定块（六语）
 *   · e167ZhLatinLeaks / e167StripZhLatin / e167LatinRetryHint —— zh 回复英文生活词漏出：流中检测 / 后置净化 / 纠偏重试句
 * 🔴 纪律：规则按句式形态通用化，严禁写死任何城市；坏形状 ⇒ false / null / []，绝不抛出。
 * ═══════════════════════════════════════════════════════════════════════════
 */
import { e164Locale, e164IsTravelText } from './e164CompanionIntellect.mjs';
import { e1653IsWeatherQuestion, e1653ExplicitCityName, e1653FromClause, e1653SegmentCityName } from './e1653GeoFix.mjs';
import { e164WeatherGridKey, e164WeatherLabel } from './e164WeatherSense.mjs';
import { WELLNESS_CHATQ3_TEXTS } from './astroSeasonalWellnessEngine.mjs';

const loc = (lang) => e164Locale(lang);

/* ═══════════════ 一、首字提速：气象按需 ═══════════════ */

/** 穿衣/装备追问句式（E165.3 天气句式之外的补充；六语，零城市特例） */
const WX_EXTRA = Object.freeze({
  en: /\b(?:wear|wearing|outfit|outfits|clothes?|clothing|dress|pack|packing|bring)\b/i,
  fr: /\b(?:port(?:e(?:s|z|nt)?|er|ant|ants)?|v[êe]tements?|habiller|mettre|emporter)\b/i,
  es: /\b(?:ropa|vestir|pon(?:erme|erte|go|ga|gas)|llevar|empacar)\b/i,
  th: /ใส่|เสื้อผ้า|แต่งตัว|เตรียมของ/,
  vi: /\b(?:mặc|quần áo|mang theo|chuẩn bị)\b/i,
});
/** 本轮是否需要气象真值（天气/气温/穿衣/出行问句）；否则非缓存命中不得阻塞等待外部气象 HTTP */
export function e167WeatherNeeded(text, lang) {
  const s = String(text || '').trim();
  if (!s || s.length > 600) return false;
  const l = loc(lang);
  const extra = WX_EXTRA[l] ? WX_EXTRA[l].test(s) : false;
  return e1653IsWeatherQuestion(s, l) || e164IsTravelText(s, l) || extra;
}

/** 仅读内存缓存的实时气象（键与 e164FetchWeather 同源；缺席/过期/坏形状 ⇒ null，零网络） */
export function e167CachedWeather(cache, lat, lon) {
  if (!cache || typeof cache.get !== 'function') return null;
  if (!Number.isFinite(Number(lat)) || !Number.isFinite(Number(lon))) return null;
  let v;
  try { v = cache.get(`wx:${e164WeatherGridKey(lat, lon)}`); } catch { return null; }
  return (v && typeof v === 'object') ? v : null;
}

/** 仅读内存缓存的地名词典（键与 e164GeocodeCity 同源；缺席/过期/坏形状 ⇒ null，零网络） */
export function e167CachedGeocode(cache, lang, city) {
  const c = String(city || '').trim().slice(0, 40);
  if (!c || !cache || typeof cache.get !== 'function') return null;
  let v;
  try { v = cache.get(`gc:${loc(lang)}:${c.toLowerCase()}`); } catch { return null; }
  return (v && typeof v === 'object' && Number.isFinite(Number(v.lat)) && Number.isFinite(Number(v.lon))) ? v : null;
}

/* ═══════════════ 二、出行目标日：时间 × 目的地 ═══════════════ */

/** ISO 日期平移（纯字符串/UTC 运算，不受服务器时区影响） */
export function e167ShiftDay(todayISO, n) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(todayISO || ''));
  if (!m) return '';
  const k = Math.trunc(Number(n) || 0);
  const t = Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]) + k);
  return new Date(t).toISOString().slice(0, 10);
}

const WD_NAMES = Object.freeze({
  zh: ['日', '一', '二', '三', '四', '五', '六'],
  en: ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'],
  fr: ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'],
  es: ['domingo', 'lunes', 'martes', 'miércoles|miercoles', 'jueves', 'viernes', 'sábado|sabado'],
  th: ['อาทิตย์', 'จันทร์', 'อังคาร', 'พุธ', 'พฤหัสบดี|พฤหัส', 'ศุกร์', 'เสาร์'],
  vi: ['chủ nhật', 'thứ hai', 'thứ ba', 'thứ tư', 'thứ năm', 'thứ sáu', 'thứ bảy'],
});
const WD_EN_ABBR = '(?:sun|mon|tues|tue|wed|thurs|thur|thu|fri|sat)';
/** 星期序（JS getUTCDay：0＝周日） */
function wdOf(iso) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(iso || ''));
  return m ? new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]))).getUTCDay() : -1;
}
function weekdayOffset(cur, tgt, next) {
  let d = ((tgt - cur) % 7 + 7) % 7;
  if (next) d += 7;
  return d; // 0 ＝ 就是今天
}
const WD_ZH = Object.freeze({ 一: 1, 二: 2, 三: 3, 四: 4, 五: 5, 六: 6, 日: 0, 天: 0, 末: 6 });
function wdIdx(names, text) {
  const re = new RegExp(String(names).split('|')[0].length ? `(?:${names})` : names, 'i');
  const m = re.exec(text);
  return m ? m.index : -1;
}

/**
 * 出行时间 ⇒ 相对今天的天数（≥1 才是「目标日预报」；0/未提 ⇒ null）。
 * 先认显式相对日（明天/后天），再认「下周X」，再认「X／这周X」，最后认「周末」。
 */
export function e167DayOffset(text, lang, todayISO) {
  const s = String(text || '');
  const l = loc(lang);
  const cur = wdOf(todayISO);
  if (!s.trim() || cur < 0) return null;
  const has = (re) => re.test(s);
  const W = WD_NAMES[l] || WD_NAMES.en;
  if (l === 'zh') {
    if (has(/大后天/)) return 3;
    if (has(/后天/)) return 2;
    if (has(/明[天日儿早晚]/)) return 1;
    if (has(/今[天日晚早]|现在|这会儿|此时|当晚/)) return 0;
    let m = /(?:下下|下)(?:周|星期|礼拜)([一二三四五六日天末])/.exec(s);
    if (m) return weekdayOffset(cur, WD_ZH[m[1]], true) + (s.indexOf('下下') >= 0 ? 7 : 0);
    m = /(?:周|星期|礼拜)([一二三四五六日天末])/.exec(s);
    if (m) return weekdayOffset(cur, WD_ZH[m[1]], false);
    return null;
  }
  if (l === 'en') {
    if (has(/\bday after tomorrow\b/i)) return 2;
    if (has(/\btomorrow\b|\btmrw\b/i)) return 1;
    if (has(/\b(?:today|tonight|this (?:morning|afternoon|evening)|right now)\b/i)) return 0;
    const next = has(/\bnext\s+(?:week\s+)?(?:week|sun|mon|tue|tues|wed|thu|thur|thurs|fri|sat)/i) || has(/\bthe following week\b/i);
    let m = /\b(?:sunday|monday|tuesday|wednesday|thursday|friday|saturday)\b/gi.exec(s);
    if (!m) m = /\b(?:[Oo]n|[Tt]his|[Nn]ext|[Bb]y|[Ff]or|[Uu]ntil|[Tt]ill|[Ff]rom)\s+(?:Sun|Mon|Tues|Tue|Wed|Thurs|Thur|Thu|Fri|Sat)\b/g.exec(s); // 缩写须紧跟介词且首字母大写（next Sun / on Mon…），防误吃 sun（太阳）这类普通词
    if (m) {
      const k = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'].indexOf(m[0].slice(0, 3).toLowerCase());
      return weekdayOffset(cur, k, next);
    }
    if (has(/\bweekend\b/i)) return weekdayOffset(cur, 6, false);
    return null;
  }
  if (l === 'fr') {
    if (has(/après[- ]demain/i)) return 2;
    if (has(/\bdemain\b/i)) return 1;
    if (has(/\b(?:aujourd'hui|ce soir|ce matin|cette après-midi|en ce moment|maintenant)\b/i)) return 0;
    const next = has(/semaine prochaine|\bprochain(?:e)?\b/i);
    const i = wdIdx(W.join('|'), s);
    if (i >= 0) {
      const hit = s.slice(i).toLowerCase();
      const k = W.findIndex((w) => new RegExp(`^(?:${w})`).test(hit));
      return weekdayOffset(cur, k < 0 ? -1 : k, next);
    }
    if (has(/week-?end/i)) return weekdayOffset(cur, 6, false);
    return null;
  }
  if (l === 'es') {
    if (has(/pasado mañana/i)) return 2;
    if (has(/\bmañana\b/i)) return 1;
    if (has(/\b(?:hoy|esta noche|este fin de semana)\b/i)) return (s.match(/este fin de semana/i) ? weekdayOffset(cur, 6, false) : 0);
    const next = has(/próxima semana|semana que viene|\bpróxim[oa]\b/i);
    const i = wdIdx(W.join('|'), s);
    if (i >= 0) {
      const hit = s.slice(i).toLowerCase();
      const k = W.findIndex((w) => new RegExp(`^(?:${w})`).test(hit));
      return weekdayOffset(cur, k < 0 ? -1 : k, next);
    }
    if (has(/fin de semana/i)) return weekdayOffset(cur, 6, false);
    return null;
  }
  if (l === 'th') {
    if (has(/มะรืนนี้|มะรืน/)) return 2;
    if (has(/พรุ่งนี้/)) return 1;
    if (has(/วันนี้|คืนนี้|เดี๋ยวนี้|ตอนนี้/)) return 0;
    const next = has(/สัปดาห์หน้า|อาทิตย์หน้า/);
    const i = wdIdx(W.join('|'), s);
    if (i >= 0) {
      const hit = s.slice(i);
      const k = W.findIndex((w) => new RegExp(`^(?:${w})`).test(hit));
      return weekdayOffset(cur, k < 0 ? -1 : k, next);
    }
    if (has(/สุดสัปดาห์|วันหยุดสุดสัปดาห์/)) return weekdayOffset(cur, 6, false);
    return null;
  }
  // vi
  if (has(/ngày mốt/)) return 2;
  if (has(/\bngày mai\b/)) return 1;
  if (has(/\b(?:hôm nay|tối nay|sáng nay|chiều nay|bây giờ|lúc này)\b/)) return 0;
  const next = has(/\b(?:tuần sau|tuần tới)\b/);
  const i = wdIdx(W.join('|'), s);
  if (i >= 0) {
    const hit = s.slice(i).toLowerCase();
    const k = W.findIndex((w) => new RegExp(`^(?:${w})`).test(hit));
    return weekdayOffset(cur, k < 0 ? -1 : k, next);
  }
  if (has(/cuối tuần/)) return weekdayOffset(cur, 6, false);
  return null;
}

/** 目的地之后常见的活动/穿搭追问词（剥离后才不会把「安吉露营」当成地名） */
const ACTIVITY_TAIL = Object.freeze({
  zh: /(?:要|应该|需要|得|准备|打算)?(?:穿|带|戴)(?:什么|点|些|几件|啥)?(?:衣服|上衣|外套|裤子|鞋子|装备|帽|衣|裤|鞋)?|露营|滑雪|爬山|徒步|旅游|旅行|度假|出差|办事|泡温泉|温泉|漂流|骑行|钓鱼|看雪|看枫叶|赏枫|看银杏|玩雪|赶海|看海|拍照|打卡|两三天|三四天|三天|两天|一天|住几天|住上|玩几天|跑一趟|转一转|逛一逛|走一走|上课|考试|比赛|演唱会|音乐节|展览|探亲|见朋友|面试|报到|玩|吃|喝/g,
  th: /แคมป์|เลื่อนหิมะ|ปีนเขา|เดินป่า|ท่องเที่ยว|พักร้อน|ตะลอน|เที่ยว|อาบน้ำพุร้อน|ปั่นจักรยาน|ตกปลา|ดูหิมะ|สองวัน|สามวัน|วันเดียว|ใส่อะไร|ใส่|เสื้อผ้า/g,
});

/** 拉丁字母语种的「从 X 出发」起点子句（严格大小写：地名须首字母大写；E165.3 同名正则带 i 标志会把小写通用词也并进地名，这里不复用） */
const FROM_LATIN = Object.freeze({
  en: /\b(?:from|leaving|starting (?:in|from)|departing)\s+([\p{Lu}][\p{L}\p{M}'’.\-]*(?:[ -][\p{Lu}][\p{L}\p{M}'’.\-]*)*)/u,
  fr: /\b(?:depuis|partant de|en partant de|de)\s+([\p{Lu}][\p{L}\p{M}'’.\-]*(?:[ -][\p{Lu}][\p{L}\p{M}'’.\-]*)*)/u,
  es: /\b(?:desde|saliendo de|partiendo de)\s+([\p{Lu}][\p{L}\p{M}'’.\-]*(?:[ -][\p{Lu}][\p{L}\p{M}'’.\-]*)*)/u,
  vi: /\b(?:từ|khởi hành từ|xuất phát từ)\s+([\p{Lu}][\p{L}\p{M}'’.\-]*(?:[ -][\p{Lu}][\p{L}\p{M}'\.\-]*)*)/u,
});
/** zh 时间词（取目的地前先剥，免得「周六」被当成地名残片；时间判定另用原句） */
const ZH_TIME_CUE = /(?:下下|下)?(?:周|星期|礼拜)[一二三四五六日天末]|大后天|后天|明[天日儿早晚]|今[天日晚]|周末|当天|那[天早晚]|[早上下中晚夜][午晚夜里晨]?|[一二两三四五六七八九十几\d]+天/g;
/** zh 泛指处所（非目的地） */
const ZH_GENERIC_PLACE = /^(?:很|好|特别|比较|挺)?(?:远|近)(?:的(?:地方|地儿|去处|地方儿))?|^(?:外面|户外|室内|附近|周边|这边|那边|这里|那里|家里|家|公司|学校|单位|外地|乡下|郊区|海边|山上|远方|市里|城里|市中心|机场|车站|酒店|民宿|目的地)+$/;
/** 「从 X 出发」起点子句原文（E167 口径；无 ⇒ ''） */
function fromClause(text, lang) {
  const l = loc(lang);
  if (l === 'zh' || l === 'th') return e1653FromClause(text, l);
  const re = FROM_LATIN[l];
  const m = re ? re.exec(String(text || '')) : null;
  return m && m[0] ? m[0] : '';
}

/** 上文消息的「出行线索」——回看历史时用它替代天气/出行资格判定（当前轮已须为天气/穿衣问句） */
const GO_CUE = Object.freeze({
  zh: /去|到|回|出发|飞|自驾|出差|旅行|旅游|玩/,
  en: /\b(?:to|visits?|visiting|go(?:ing)?|travell?(?:ing|el)?|trip|drive|driving|fly|flying|heads?|heading)\b/i,
  fr: /\b(?:à|aller|visits?|visiter|voyager|partir|voyage)\b/i,
  es: /\b(?:a|ir|visitar|viajar|salir|volver|viaje)\b/i,
  th: /ไป|เดินทาง|ออกเดินทาง|ไปเที่ยว/,
  vi: /\b(?:đi|tới|đến|thăm|du lịch|công tác)\b/i,
});

/**
 * 出行/穿搭问句里的目的地：先剥掉「从 X 出发」起点子句与活动/穿搭追问词，再走 E165.3 地名残片提取。
 * 无 ⇒ ''（调用方须再经静态表/Geocoding 验真）。
 */
export function e167DestinationName(text, lang, fromHistory) {
  const s = String(text || '').trim();
  if (!s || s.length > 300) return '';
  const l = loc(lang);
  // 资格判定用原句（剥词后「穿什么」等线索会丢）；地名提取用剥净后的句子
  // fromHistory＝回看更早的用户消息：改以「出行线索」放行（当前轮已须为天气/穿衣问句）
  if (fromHistory ? !(GO_CUE[l] && GO_CUE[l].test(s)) : !e167WeatherNeeded(s, l)) return '';
  let t = s;
  const from = fromClause(s, l);
  if (from) t = t.replace(from, ' ');
  if (l === 'zh') t = t.replace(ZH_TIME_CUE, ' ');
  // 汉字/泰文按残片取地名：先剥活动追问词（否则「莫干山露营要穿」整段被当地名）；拉丁字母按大写串取，原句优先
  let name = '';
  if (ACTIVITY_TAIL[l]) t = t.replace(ACTIVITY_TAIL[l], ' ');
  name = e1653ExplicitCityName(t, l) || e1653SegmentCityName(t, l);
  if (l === 'zh') name = name.replace(/^[要去到回进往在沿着]+/, '').replace(/[去到过的了]+$/, '');
  if (l === 'zh' && ZH_GENERIC_PLACE.test(name)) return ''; // 「很远的地方／外面／附近」这类泛指不是目的地（免得白跑一次 Geocoding）
  else name = name.replace(/^\s+|\s+$/g, '').replace(/^(?:to|in|at|on|à|a|de|en)\s+/i, '').replace(/\s+(?:on|at|in|over|during|this|next|tomorrow|avec|et|ce|cette)$/i, '').trim();
  return name.trim();
}

/** 「周末」目标日：周六问 ⇒ 只剩周日；周五 ⇒ 周六＋周日；其余 ⇒ 最近周末两天；周日及已过 ⇒ [] */
function weekendOffsets(cur) {
  const d = ((6 - cur) % 7 + 7) % 7;
  if (cur === 6) return [1];
  if (cur === 0) return [];
  return [d, d + 1];
}
/** 仅说「周末」而未点明具体星期/明天（六语） */
const WEEKEND_ONLY = Object.freeze({
  zh: /周末/, en: /\bweekend\b/i, fr: /week-?end/i, es: /fin de semana/i, th: /สุดสัปดาห์|วันหยุดสุดสัปดาห์/, vi: /cuối tuần/,
});
const EXPLICIT_DAY = Object.freeze({
  zh: /(?:周|星期|礼拜)(?!末)[一二三四五六日天末]|大后天|后天|明[天日儿早晚]/, // 「周末」本身不算点明星期
  en: /\b(?:sunday|monday|tuesday|wednesday|thursday|friday|saturday|tomorrow|day after tomorrow)\b|\b(?:on|this|next|by|for|until|till|from)\s+(?:Sun|Mon|Tues|Tue|Wed|Thurs|Thur|Thu|Fri|Sat)\b/i,
  fr: /lundi|mardi|mercredi|jeudi|vendredi|samedi|dimanche|après[- ]demain|\bdemain\b/i,
  es: /lunes|martes|mi[ée]rcoles|jueves|viernes|s[áa]bado|domingo|pasado mañana|\bmañana\b/i,
  th: /อาทิตย์|จันทร์|อังคาร|พุธ|พฤหัส|ศุกร์|เสาร์|พรุ่งนี้|มะรืน/,
  vi: /chủ nhật|thứ (?:hai|ba|tư|năm|sáu|bảy)|ngày mai|ngày mốt/i,
});

/**
 * 出行目标日：texts[0]＝本轮，其后为更早的用户消息（新 → 旧）。
 * 命中条件：本轮需要气象 ＋ 目的地（本轮优先，否则回看最近 8 条上文）＋ 出行时间（今明之外的某一天）。
 * 目的地来自上文时，时间必须写在本轮里（防止拿几天前提过的行程去答「现在冷吗」）。
 * 「周末」未点明星期 ⇒ 周六＋周日两天（dateISO2／offset2；周日问周末只剩当天 ⇒ null）。
 * @returns {null|{city:string, dateISO:string, offset:number, dateISO2?:string, offset2?:number}}
 */
export function e167TripTarget(texts, lang, todayISO) {
  const l = loc(lang);
  const arr = (Array.isArray(texts) ? texts : [texts]).map((x) => String(x || '').slice(0, 600)).filter((x) => x.trim());
  if (!arr.length) return null;
  const today = /^\d{4}-\d{2}-\d{2}$/.test(String(todayISO || '')) ? String(todayISO) : new Date().toISOString().slice(0, 10);
  if (!e167WeatherNeeded(arr[0], l)) return null;
  let city = '';
  let cityIdx = -1;
  for (let i = 0; i < Math.min(arr.length, 9); i += 1) {
    const c = e167DestinationName(arr[i], l, i > 0);
    if (c) { city = c; cityIdx = i; break; }
  }
  if (!city) return null;
  const scope = cityIdx > 0 ? arr[0] : arr.slice(0, cityIdx + 1).join('\n');
  const onlyWeekend = !!(WEEKEND_ONLY[l] && WEEKEND_ONLY[l].test(scope) && !(EXPLICIT_DAY[l] && EXPLICIT_DAY[l].test(scope)));
  if (onlyWeekend) {
    const offs = weekendOffsets(wdOf(today));
    if (!offs.length) return null;
    const wk = { city, dateISO: e167ShiftDay(today, offs[0]), offset: offs[0] };
    if (offs[1]) { wk.dateISO2 = e167ShiftDay(today, offs[1]); wk.offset2 = offs[1]; }
    return wk;
  }
  let off = e167DayOffset(scope, l, today);
  // 目的地来自上文、本轮只说了光杆星期（「那周六冷吗」）⇒ 沿用上文那条行程的星期（「下周六」），而非最近的一个周六
  if (cityIdx > 0 && l === 'zh' && off != null && !/(?:下下|下|本)(?:周|星期|礼拜)/.test(arr[0]) && /(?:周|星期|礼拜)[一二三四五六日天]/.test(arr[0])) {
    const offH = e167DayOffset(arr[cityIdx], l, today);
    if (offH != null && offH > off && (offH - off) % 7 === 0) off = offH;
  }
  if (off == null || off < 1 || off > 15) return null;
  return { city, dateISO: e167ShiftDay(today, off), offset: off };
}

/* ═══════════════ 三、目的地目标日预报（六语） ═══════════════ */

/** 「晴，3~12℃，降水概率 20%」式目标日预报摘要（吃 e164FetchDailyForecast 的归一化形状） */
export function e167ForecastSummary(w, lang) {
  if (!w || typeof w !== 'object') return '';
  const l = loc(lang);
  const r1 = (v) => Math.round(v * 10) / 10;
  const tmin = typeof w.tmin === 'number' ? r1(w.tmin) : null;
  const tmax = typeof w.tmax === 'number' ? r1(w.tmax) : null;
  const p = typeof w.precipProb === 'number' ? Math.round(w.precipProb) : null;
  const kind = String(w.kindLabel || (w.kind ? e164WeatherLabel(w.kind, lang) : '') || '');
  const T = {
    zh: (x) => `${x.k}，${x.lo}~${x.hi}℃${x.p != null ? `，降水概率 ${x.p}%` : ''}`,
    en: (x) => `${x.k}, ${x.lo}–${x.hi}°C${x.p != null ? `, ${x.p}% chance of rain` : ''}`,
    fr: (x) => `${x.k}, ${x.lo} à ${x.hi} °C${x.p != null ? `, ${x.p} % de pluie` : ''}`,
    es: (x) => `${x.k}, ${x.lo} a ${x.hi} °C${x.p != null ? `, ${x.p} % de lluvia` : ''}`,
    th: (x) => `${x.k} ${x.lo}~${x.hi}°C${x.p != null ? ` โอกาสฝนตก ${x.p}%` : ''}`,
    vi: (x) => `${x.k}, ${x.lo}–${x.hi}°C${x.p != null ? `, khả năng mưa ${x.p}%` : ''}`,
  };
  if (tmin == null || tmax == null) return '';
  return (T[l] || T.en)({ k: kind, lo: tmin, hi: tmax, p });
}

/** 目的地多日预报摘要（周末两天：「12 月 13 日（周六）小雨，…；12 月 14 日（周日）晴，…」） */
export function e167ForecastSummaries(lang, list) {
  const arr = (Array.isArray(list) ? list : []).filter((x) => x && x.w);
  const parts = arr.map((x) => `${e167DateLabel(x.dateISO, lang)} ${e167ForecastSummary(x.w, lang)}`.trim()).filter(Boolean);
  const l = loc(lang);
  const sep = { zh: '；', th: ' ', vi: '; ' }[l] || '; ';
  const glue = l === 'zh' ? '' : ' '; // 中文「日期＋天气」之间不留空格
  return arr.map((x) => `${e167DateLabel(x.dateISO, lang)}${glue}${e167ForecastSummary(x.w, lang)}`.trim()).filter(Boolean).join(sep);
}

/** 日期标签（六语；例：12 月 13 日（周六）／ Sat, Dec 13） */
export function e167DateLabel(dateISO, lang) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(dateISO || ''));
  if (!m) return '';
  const mo = Number(m[2]);
  const da = Number(m[3]);
  const w = wdOf(dateISO);
  const WD = WD_NAMES[loc(lang)] || WD_NAMES.en;
  const wd = w >= 0 ? WD[w] : '';
  const MON_EN = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const MON_FR = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'];
  const MON_ES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
  const MON_TH = ['ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.', 'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.'];
  const T = {
    zh: () => `${mo} 月 ${da} 日（周${wd}）`,
    en: () => `${wd ? wd.charAt(0).toUpperCase() + wd.slice(1, 3) : ''} ${MON_EN[mo - 1]} ${da}`.trim(),
    fr: () => `${wd} ${da} ${MON_FR[mo - 1]}`,
    es: () => `${wd}, ${da} ${MON_ES[mo - 1]}`,
    th: () => `${wd}ที่ ${da} ${MON_TH[mo - 1]}`,
    vi: () => `${da}/${String(mo).padStart(2, '0')}`,
  };
  return (T[loc(lang)] || T.en)();
}

/** 目的地目标日预报作答铁令（六语；周末两天 ⇒ dateISO2 并入日期区间） */
export function e167ForecastLine(lang, o) {
  const x = o || {};
  const c = String(x.city || '').slice(0, 40);
  const d2 = e167DateLabel(x.dateISO2, lang);
  const d = e167DateLabel(x.dateISO, lang) + (d2 ? `–${d2}` : '');
  if (!c || !d) return '';
  const T = {
    zh: `- 出行目标日预报：主人这轮问的是【${c}】在${d}的天气——上面就是目的地这一天的预报，穿搭与体感建议一律按它来；严禁拿出发地此刻的实时天气作答，也严禁让主人自己去查。`,
    en: `- Destination-day forecast: this turn is about ${c} on ${d} — the figures above are that day's forecast for the destination. Base every outfit and comfort suggestion on it; never answer with the departure city's live weather and never tell the user to look it up themselves.`,
    fr: `- Prévision pour le jour du déplacement : cette question porte sur ${c} le ${d} — les chiffres ci-dessus sont la prévision du jour pour cette destination. Appuie sur eux tous tes conseils de tenue et de confort ; ne réponds jamais avec la météo en direct de la ville de départ et n'envoie jamais la personne se renseigner elle-même.`,
    es: `- Previsión para el día del viaje: esta pregunta es sobre ${c} el ${d} — las cifras de arriba son la previsión de ese día para ese destino. Basa en ella todos tus consejos de ropa y confort; nunca respondas con el tiempo en directo de la ciudad de salida ni mandes a la persona a consultarlo por su cuenta.`,
    th: `- พยากรณ์อากาศวันเดินทาง: รอบนี้ถามถึง${c}ในวัน${d} — ตัวเลขด้านบนคือพยากรณ์ของวันนั้นที่จุดหมาย ให้ใช้เป็นหลักในการแนะนำเสื้อผ้าและความรู้สึกทุกอย่าง ห้ามตอบด้วยอากาศสดของเมืองต้นทาง และห้ามให้เจ้าของไปดูเอง`,
    vi: `- Dự báo cho ngày đi: lượt này hỏi về ${c} vào ${d} — số liệu phía trên là dự báo của ngày đó tại điểm đến. Hãy dựa vào đó cho mọi lời khuyên trang phục và cảm giác; tuyệt đối không trả lời bằng thời tiết thực tại nơi xuất phát và không bảo chủ nhân tự đi xem.`,
  };
  return T[loc(lang)] || T.en;
}

/* ═══════════════ 四、每日牌叙事（六语） ═══════════════ */

/** 本轮是否为主人点击「今日坐标与心境校准」胶囊（六语钦定文本精确命中） */
export function e167IsDailyCalibration(text) {
  const s = String(text || '').trim();
  if (!s) return false;
  if (WELLNESS_CHATQ3_TEXTS.includes(s)) return true;
  // 胶囊文案若经前端改写（去 emoji／压空白）仍须命中：按「仅留字母数字」的骨架比对
  const norm = (x) => String(x || '').replace(/[^\p{L}\p{N}]/gu, '');
  const ns = norm(s);
  return !!ns && WELLNESS_CHATQ3_TEXTS.some((t) => norm(t) === ns);
}

/** 当天日期标签（胶囊首句锚定用；例：12 月 10 日） */
export function e167TodayLabel(dateISO, lang) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(dateISO || ''));
  if (!m) return '';
  const mo = Number(m[2]);
  const da = Number(m[3]);
  const T = {
    zh: () => `${mo} 月 ${da} 日`,
    en: () => `${['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][mo - 1]} ${da}`,
    fr: () => `${da} ${['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'][mo - 1]}`,
    es: () => `${da} de ${['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'][mo - 1]}`,
    th: () => `${da} ${['มกราคม', 'กุมภาพันธ์', 'มีนาคม', 'เมษายน', 'พฤษภาคม', 'มิถุนายน', 'กรกฎาคม', 'สิงหาคม', 'กันยายน', 'ตุลาคม', 'พฤศจิกายน', 'ธันวาคม'][mo - 1]}`,
    vi: () => `ngày ${da} tháng ${mo}`,
  };
  return (T[loc(lang)] || T.en)();
}

/**
 * 「今日坐标与心境校准」首句锚定块（六语）：首句必须锚定当日日期并亮出今天新起出的流日牌；
 * 若另有长期底牌（上次报告留下的），一句话讲清两张牌的时间维度，严禁说成「又抽了一张／牌变了」。
 * @param {string} lang
 * @param {{dateISO?:string, card?:string, upright?:boolean|null, baseCard?:string, baseUpright?:boolean|null}} o
 */
export function e167DailyCardBlock(lang, o) {
  const x = o || {};
  const l = loc(lang);
  const today = e167TodayLabel(x.dateISO, l);
  const card = String(x.card || '').trim().slice(0, 20);
  if (!today || !card) return '';
  const ori = (name, u) => {
    const T = {
      zh: [`${name}·正位`, `${name}·逆位`], en: [`${name} upright`, `${name} reversed`], fr: [`${name} à l'endroit`, `${name} inversé`],
      es: [`${name} derecha`, `${name} invertida`], th: [`${name}ตั้งตรง`, `${name}กลับด้าน`], vi: [`${name} xuôi`, `${name} ngược`],
    };
    return (T[l] || T.en)[u === false ? 1 : 0];
  };
  const flow = ori(card, x.upright);
  const base = String(x.baseCard || '').trim().slice(0, 20);
  const T = {
    zh: () => [
      '【今日坐标与心境校准（E167 军令，违反即失败）】',
      `- 本轮是主人点了「今日坐标与心境校准」：首句必须锚定当日日期并亮出今天新起出的流日能量牌，照此写：「今天（${today}）为你新起出的流日能量牌是《${flow}》」。这张牌每天重新起出、当天有效，是认领灵宠后每天一次的专属校准。`,
      base ? `- 上文另有一张长期底牌《${ori(base, x.baseUpright)}》：它是主人上次那份报告留下的底层印记，与今天的流日牌不是一回事，两张牌并不矛盾——一句话讲清「底牌定底色，流日牌定今天的节奏」；严禁说成「又抽了一张」「牌变了」「前后对不上」。` : '',
      '- 随后按今天的星象与主人心境给出校准要点（节奏、宜与不宜各一句即可），2–4 句收住，不复述幸运数字与颜色。',
      '',
    ].filter(Boolean).join('\n'),
    en: () => [
      '[TODAY\'S COORDINATES & MOOD (E167 directive — violation = failure)]',
      `- This turn comes from the user tapping "Today's Coordinates & Mood": open by anchoring today's date and naming the flow card drawn fresh today, in this shape: "The flow card drawn for you today (${today}) is ${flow}." It is redrawn every day and valid for today only — the daily calibration that comes with your companion.`,
      base ? `- There is also a long-term base card above (${ori(base, x.baseUpright)}): it is the imprint left by the user's last report, a different thing from today's flow card, and the two do not contradict — one line to say "the base card sets the undertone, the flow card sets today's rhythm". Never call it "another draw", "the card changed" or "inconsistent".` : '',
      "- Then give today's calibration from the current sky and the user's mood (one line on rhythm, one on what suits and what to avoid); keep it to 2–4 sentences and do not recite lucky numbers or colours.",
      '',
    ].filter(Boolean).join('\n'),
    fr: () => [
      '[COORDONNÉES & HUMEUR DU JOUR (directive E167 — violation = échec)]',
      `- Ce tour vient du raccourci « Coordonnées & Humeur du Jour » : ouvre en ancrant la date du jour et en nommant la carte de flux tirée aujourd'hui, ainsi : « La carte de flux tirée pour toi aujourd'hui (${today}) est ${flow}. » Elle est retirée chaque jour et ne vaut que pour aujourd'hui — le calibrage quotidien offert avec ton compagnon.`,
      base ? `- Il y a aussi plus haut une carte de fond durable (${ori(base, x.baseUpright)}) : c'est l'empreinte laissée par le dernier rapport de l'utilisateur, distincte de la carte de flux du jour, et les deux ne se contredisent pas — une phrase pour dire « la carte de fond donne la tonalité, la carte de flux donne le rythme du jour ». Ne parle jamais de « nouvelle tirage », de « carte qui a changé » ou d'« incohérence ».` : '',
      `- Puis donne le calibrage du jour à partir du ciel actuel et de l'humeur de l'utilisateur (une phrase sur le rythme, une sur ce qui convient ou non) ; 2 à 4 phrases, sans réciter les chiffres ni les couleurs porte-bonheur.`,
      '',
    ].filter(Boolean).join('\n'),
    es: () => [
      '[COORDENADAS Y ÁNIMO DE HOY (directiva E167 — violación = fallo)]',
      `- Este turno viene de que el usuario tocó «Coordenadas y Ánimo de Hoy»: abre anclando la fecha de hoy y nombrando la carta de flujo sacada hoy, así: «La carta de flujo sacada para ti hoy (${today}) es ${flow}.» Se saca nueva cada día y solo vale para hoy — el ajuste diario que acompaña a tu aliado.`,
      base ? `- Más arriba hay además una carta de fondo duradera (${ori(base, x.baseUpright)}): es la huella dejada por el último informe del usuario, distinta de la carta de flujo de hoy, y las dos no se contradicen — una frase para decir «la carta de fondo marca el tono, la de flujo marca el ritmo de hoy». Nunca digas «otro tiraje», «la carta cambió» ni «no cuadra».` : '',
      '- Luego da el ajuste del día según el cielo actual y el ánimo del usuario (una frase sobre el ritmo y otra sobre lo que conviene o evitar); 2–4 frases, sin recitar números ni colores de la suerte.',
      '',
    ].filter(Boolean).join('\n'),
    th: () => [
      '[ปรับพิกัดและใจวันนี้ (คำสั่ง E167 — ผิด = ล้มเหลว)]',
      `- รอบนี้มาจากที่ผู้ใช้กด「ปรับพิกัดและใจวันนี้」: ประโยคแรกต้องยึดวันที่วันนี้และบอกไพ่รายวันที่จั่วใหม่วันนี้ ตามแบบนี้ 「ไพ่รายวันที่จั่วให้เธอวันนี้ (${today}) คือ${flow}」 ไพ่นี้จั่วใหม่ทุกวัน ใช้ได้เฉพาะวันนี้ เป็นการปรับจังหวะประจำวันที่มาพร้อมคู่หู`,
      base ? `- ข้างบนมีไพ่พื้นระยะยาวอยู่ด้วย (${ori(base, x.baseUpright)}): มันคือร่องรอยจากรายงานครั้งก่อนของผู้ใช้ ต่างจากไพ่รายวันวันนี้ ทั้งสองไม่ขัดกัน — พูดหนึ่งประโยคว่า「ไพ่พื้นให้สีพื้น ไพ่รายวันให้จังหวะของวันนี้」 ห้ามบอกว่า「จั่วเพิ่มอีกใบ」「ไพ่เปลี่ยน」หรือ「ไม่ตรงกัน」` : '',
      '- จากนั้นให้การปรับจังหวะวันนี้จากดวงดาวปัจจุบันและอารมณ์ของผู้ใช้ (ประโยคเดียวเรื่องจังหวะ อีกประโยคเรื่องควรทำหรือควรเลี่ยง) 2–4 ประโยคพอ ไม่ต้องท่องเลขหรือสีมงคล',
      '',
    ].filter(Boolean).join('\n'),
    vi: () => [
      '[HIỆU CHỈNH TỌA ĐỘ & TÂM TRẠNG (chỉ thị E167 — vi phạm = lỗi)]',
      `- Lượt này đến từ nút「Hiệu Chỉnh Tọa Độ & Tâm Trạng」: mở đầu bằng cách neo ngày hôm nay và nêu lá bài lưu ngày vừa bốc hôm nay, theo mẫu: «Lá bài lưu ngày bốc cho bạn hôm nay (${today}) là ${flow}.» Lá này được bốc mới mỗi ngày và chỉ có hiệu lực hôm nay — là lần hiệu chỉnh hằng ngày đi kèm linh thú.`,
      base ? `- Phía trên còn có một lá bài nền lâu dài (${ori(base, x.baseUpright)}): đó là dấu ấn từ báo cáo lần trước của người dùng, khác với lá bài lưu ngày hôm nay, hai lá không hề mâu thuẫn — một câu để nói «lá nền định sắc độ, lá lưu ngày định nhịp hôm nay». Tuyệt đối không nói «lại bốc thêm lá», «lá bài đổi» hay «không khớp».` : '',
      '- Sau đó đưa hiệu chỉnh hôm nay từ bầu trời hiện tại và tâm trạng của người dùng (một câu về nhịp độ, một câu về điều nên và nên tránh); giữ trong 2–4 câu, không đọc lại số may mắn hay màu sắc.',
      '',
    ].filter(Boolean).join('\n'),
  };
  return (T[l] || T.en)();
}

/* ═══════════════ 五、zh 回复英文生活词漏出（单语纯净加固） ═══════════════ */

/** zh 行文里可保留拉丁字母的常用词（单位、通用缩写小写形、常见专名；全大写 ≤6 字母缩写与单字母默认放行） */
const ZH_LATIN_KEEP = new Set(('ok ph vs cc db px mg ml mm cm km kg kcal kwh mah hz ppm lux omega pdf ppt app vip dna gdp cpu gpu gps led usb ceo cfo coo kpi okr atm qr mri id ip ui '
  + 'iphone ipad mac airpods apple icloud ios ipados macos watchos appstore apps '
  + 'whatsapp instagram facebook google youtube netflix spotify linkedin notion slack zoom gmail excel powerpoint outlook teams figma github gitlab jira kindle switch playstation xbox tesla '
  + 'chatgpt deepseek gemini claude cursor copilot midjourney photoshop lightroom procreate strava telegram snapchat chrome safari windows android linux edge '
  + 'store maps docs sheets meet translate photos starbucks nike adidas uniqlo').split(' ').filter(Boolean));
/** 需要整词保护的英文专名短语（先遮蔽再扫描；大小写不敏感） */
const ZH_LATIN_PHRASES = /\b(?:App\s?Store|Google\s?(?:Maps|Drive|Docs|Sheets|Meet|Earth|Pay|Translate|Photos)|Apple\s?(?:Watch|Pay|Music|Health)|YouTube\s?Music|Final\s?Cut|Stable\s?Diffusion|South\s?Africa|New\s?York|San\s?Francisco|Los\s?Angeles|United\s?Kingdom|Costa\s?Rica|New\s?Zealand|Las\s?Vegas|Hong\s?Kong|Sri\s?Lanka|Burkina\s?Faso|El\s?Paso)\b/gi;
const ZH_LATIN_TOKEN = /(?<![A-Za-z0-9])(?<!\d-)[A-Za-z]+(?:[-'’][A-Za-z]+)*(?![A-Za-z0-9])/g;

/**
 * zh 文本里的英文生活词漏出检测（流中累计缓冲 / 终文本共用；宁窄勿宽）。
 * 放行：单字母（T 恤／B 超）、全大写 ≤6 字母缩写（OK／VPN／PDF）、单位与专名白名单、主人昵称、链接与邮箱。
 * @param {string} text 待检文本
 * @param {string[]} [keepNames] 逐字保留的昵称
 * @param {boolean} [final] true＝终文本（末尾词已完整，须参检）；缺省＝流式（末尾词可能只是半截，不判）
 * @returns {string[]} 漏出词（去重，按出现序）；[] ＝ 合格
 */
export function e167ZhLatinLeaks(text, keepNames, final) {
  let s = String(text || '');
  if (!s || !/[A-Za-z]/.test(s)) return [];
  const names = (Array.isArray(keepNames) ? keepNames : []).filter((n) => typeof n === 'string' && n.length >= 2);
  for (const n of names) s = s.split(n).join(' ');
  for (const n of names) {
    for (let k = n.length - 1; k >= 2; k -= 1) {
      if (s.endsWith(n.slice(0, k))) { s = s.slice(0, Math.max(0, s.length - k)); break; }
    }
  }
  s = s.replace(/https?:\/\/\S+|www\.\S+|[\w.+-]+@[\w-]+(?:\.[\w-]+)+/gi, ' ');
  s = s.replace(ZH_LATIN_PHRASES, ' ');
  if (!final) s = s.replace(/[A-Za-z]+(?:[-'’][A-Za-z]+)*$/, ' ');
  const out = [];
  for (const m of s.matchAll(ZH_LATIN_TOKEN)) {
    const w = m[0];
    if (w.length === 1) continue;
    if (w === w.toUpperCase() && w.length <= 6) continue;
    const lw = w.toLowerCase();
    if (w.length === 2 && !ZH_LATIN_KEEP.has(lw)) { out.push(w); continue; }
    if (ZH_LATIN_KEEP.has(lw)) continue;
    out.push(w);
  }
  return Array.from(new Set(out));
}

const escRe = (x) => String(x).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/**
 * 后置净化：删除 zh 终文本里漏出的英文生活词并收拾空格标点（全部命中也不会清空原文——CJK 不受影响）。
 * @returns {{text:string, hits:string[]}}
 */
export function e167StripZhLatin(text, keepNames) {
  const s0 = String(text || '');
  const hits = e167ZhLatinLeaks(s0, keepNames, true);
  if (!hits.length) return { text: s0, hits: [] };
  let s = s0;
  for (const w of hits) s = s.replace(new RegExp(`(?<![A-Za-z0-9])${escRe(w)}(?![A-Za-z0-9])`, 'g'), ' ');
  if (!/[\u4e00-\u9fff]/.test(s)) return { text: s0, hits };
  s = s.replace(/[ \t]+([\n，。！？、；：）」』”…])/g, '$1')
    .replace(/([（「『“])[ \t]+/g, '$1')
    .replace(/[ \t]{2,}/g, ' ')
    .replace(/([\u4e00-\u9fff])[ \t]+(?=[\u4e00-\u9fff])/g, '$1')
    .replace(/[，、；：][ \t]*(?=[。！？，、；：）」』”]|$)/gm, '')
    .split('\n').map((ln) => ln.trim()).join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
  return { text: s || s0, hits };
}

/** 弃流重试纠偏句（仅 zh 启用；其余语种 ⇒ 空串） */
export function e167LatinRetryHint(lang) {
  if (loc(lang) !== 'zh') return '';
  return '（书写修正：上一稿在中文回复里夹杂了英文单词。请重新作答：全文只用简体中文书写，像 Outside、Weekend、Sorry 这类英文生活词一律换成自然的中文说法，只保留主人的昵称和必要的专有名词缩写；其余口吻与格式要求照旧。）';
}
