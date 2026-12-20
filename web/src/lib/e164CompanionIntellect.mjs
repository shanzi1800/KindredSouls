/**
 * ═══════════════════════════════════════════════════════════════════════════
 * 🐾 E164 COMPANION-INTELLECT（主公军令 2026-12-07）：灵宠「活人感」与高频留存升级纯逻辑核
 * ═══════════════════════════════════════════════════════════════════════════
 * 本文件四刀分工（纯函数·零 DOM·零网络；server 路由与前端共用）：
 *   刀一  两段式路书确认状态机 —— e164RouteAskKind / e164ExtractRouteCandidates /
 *         e164PickRouteFromText / e164ResolveRouteStage（先提案、确认后再出卡）
 *   刀三  意图分流 —— e164ClassifyIntent（emotional_support / esoteric_guidance / practical_daily）
 *   刀四  六语分时段动态胶囊 —— E164_PILLS 官方字典逐字 ＋ e164SlotOf / e164DynamicPills
 *   协议  ⟪KS164:{json}⟫ 回复尾协议 —— createProtocolFilter（流中剥离）/ parseProtocol / stripProtocol
 *   气象感知（刀二）见 e164WeatherSense.mjs。
 * 🔴 纪律：宁窄勿宽；fail-closed（坏形状 ⇒ null / []）；lang 白名单外 ⇒ en 兜底；
 *         Gemini 主通道与 DeepSeek 兜底共用同一 systemText 与同一出流过滤器（双轨一致）。
 * ═══════════════════════════════════════════════════════════════════════════
 */

export const E164_LOCALES = Object.freeze(['zh', 'en', 'fr', 'es', 'th', 'vi']);

/** lang 白名单守卫（六语外 ⇒ en 兜底） */
export function e164Locale(x) {
  const s = String(x == null ? '' : x).trim().toLowerCase().split('-')[0];
  return E164_LOCALES.includes(s) ? s : 'en';
}

/* ═══════════════ 刀四：六语分时段动态胶囊 ═══════════════ */

/** 小时 ⇒ 时段键：morning 06:00–11:59 / day 12:00–18:59 / night 19:00–05:59（非法 ⇒ null） */
export function e164SlotOf(hour) {
  const h = Number(hour);
  if (!Number.isInteger(h) || h < 0 || h > 23) return null;
  if (h >= 6 && h <= 11) return 'morning';
  if (h >= 12 && h <= 18) return 'day';
  return 'night';
}

/** 时段 ⇒ 两枚动态胶囊键（顺序即展示序） */
export const E164_SLOT_KEYS = Object.freeze({
  morning: Object.freeze(['morning_weather_outfit', 'morning_power_hours']),
  day: Object.freeze(['day_reply_coach', 'day_nearby_escape']),
  night: Object.freeze(['night_clear_mind', 'night_tomorrow_preview']),
});

/** 军令钦定六语官方字典（逐字录入，严禁机翻/再创作） */
export const E164_PILLS = Object.freeze({
  zh: Object.freeze({
    morning_weather_outfit: '🌤 今日气温与开运穿搭',
    morning_power_hours: '🧭 今日最佳发力时段',
    day_reply_coach: '💬 帮我斟酌一句回复',
    day_nearby_escape: '🚗 周边散心去处推荐',
    night_clear_mind: '🌙 清空今日杂念',
    night_tomorrow_preview: '✨ 明日天气与避坑预告',
  }),
  en: Object.freeze({
    morning_weather_outfit: "🌤 Today's Weather & Lucky Style",
    morning_power_hours: "🧭 Today's Peak Power Hours",
    day_reply_coach: '💬 Help Me Craft a Reply',
    day_nearby_escape: '🚗 Nearby Escape Ideas',
    night_clear_mind: "🌙 Unwind Tonight's Thoughts",
    night_tomorrow_preview: "✨ Tomorrow's Weather & Pitfalls",
  }),
  fr: Object.freeze({
    morning_weather_outfit: '🌤 Météo du jour & tenue porte-bonheur',
    morning_power_hours: "🧭 Heures d'élan du jour",
    day_reply_coach: "💬 M'aider à rédiger une réponse",
    day_nearby_escape: "🚗 Idées d'escapade à proximité",
    night_clear_mind: '🌙 Apaiser mes pensées du soir',
    night_tomorrow_preview: '✨ Météo & pièges de demain',
  }),
  es: Object.freeze({
    morning_weather_outfit: '🌤 Clima de hoy y estilo afín',
    morning_power_hours: '🧭 Horas de mayor impulso hoy',
    day_reply_coach: '💬 Ayúdame a redactar una respuesta',
    day_nearby_escape: '🚗 Escapadas cerca de mí',
    night_clear_mind: '🌙 Soltar el peso del día',
    night_tomorrow_preview: '✨ Clima y alertas de mañana',
  }),
  th: Object.freeze({
    morning_weather_outfit: '🌤 อากาศวันนี้และสีมงคล',
    morning_power_hours: '🧭 ช่วงเวลาทองของวันนี้',
    day_reply_coach: '💬 ช่วยคิดคำตอบให้หน่อย',
    day_nearby_escape: '🚗 แนะนำที่พักใจใกล้ๆ',
    night_clear_mind: '🌙 ปล่อยวางเรื่องกวนใจคืนนี้',
    night_tomorrow_preview: '✨ พยากรณ์อากาศและข้อควรระวังพรุ่งนี้',
  }),
  vi: Object.freeze({
    morning_weather_outfit: '🌤 Thời tiết & màu hợp mệnh hôm nay',
    morning_power_hours: '🧭 Khung giờ vượng khí hôm nay',
    day_reply_coach: '💬 Gợi ý giúp tôi cách hồi âm',
    day_nearby_escape: '🚗 Gợi ý chốn dạo chơi gần đây',
    night_clear_mind: '🌙 Gột rửa muộn phiền cuối ngày',
    night_tomorrow_preview: '✨ Thời tiết & lưu ý ngày mai',
  }),
});

/** 胶囊键 ⇒ 回复意图（动态胶囊点击直发时的意图判定真源） */
export const E164_PILL_INTENT = Object.freeze({
  morning_weather_outfit: 'practical_daily',
  morning_power_hours: 'practical_daily',
  day_reply_coach: 'practical_daily',
  day_nearby_escape: 'practical_daily',
  night_clear_mind: 'emotional_support',
  night_tomorrow_preview: 'practical_daily',
});

/** 全部动态胶囊键 */
export const E164_PILL_KEYS = Object.freeze(Object.keys(E164_PILL_INTENT));

/** 两枚按时段轮换的轻生活胶囊文案（坏 hour ⇒ night 档；坏 lang ⇒ en） */
export function e164DynamicPills(hour, lang) {
  const l = e164Locale(lang);
  const slot = e164SlotOf(hour) || 'night';
  return E164_SLOT_KEYS[slot].map((k) => E164_PILLS[l][k]);
}

/** 文本是否恰为某枚 E164 动态胶囊文案 ⇒ 返回胶囊键（否则 null；lang 缺省 ⇒ 六语皆认） */
export function e164PillKeyOf(text, lang) {
  const s = String(text || '').trim();
  if (!s) return null;
  const langs = lang ? [e164Locale(lang)] : E164_LOCALES;
  for (const l of langs) {
    for (const k of E164_PILL_KEYS) {
      if (E164_PILLS[l][k] === s) return k;
    }
  }
  return null;
}

/** 路书确认胶囊模板（六语逐字；{route} 占位） */
export const E164_ROUTE_CTA = Object.freeze({
  zh: '选定「{route}」· 生成路书',
  en: 'Pick "{route}" · Build Guide',
  fr: 'Choisir « {route} » · Créer le carnet',
  es: 'Elegir «{route}» · Crear ruta',
  th: 'เลือก "{route}" · สร้างคู่มือเส้นทาง',
  vi: 'Chọn "{route}" · Lập lộ trình',
});

/** 路书确认胶囊文案（route 空串 ⇒ 空串） */
export function e164RouteConfirmLabel(route, lang) {
  const r = String(route == null ? '' : route).trim().slice(0, 40);
  if (!r) return '';
  return E164_ROUTE_CTA[e164Locale(lang)].replace('{route}', () => r);
}

const E164_CTA_RES = Object.freeze([
  /^选定「(.+?)」· 生成路书$/,
  /^Pick "(.+?)" · Build Guide$/,
  /^Choisir « (.+?) » · Créer le carnet$/,
  /^Elegir «(.+?)» · Crear ruta$/,
  /^เลือก "(.+?)" · สร้างคู่มือเส้นทาง$/,
  /^Chọn "(.+?)" · Lập lộ trình$/,
]);

/** 用户文本是否为「路书确认胶囊」代发文案 ⇒ 返回被选路线名（六语模板皆认；否则 null） */
export function e164IsRouteConfirmText(text) {
  const s = String(text || '').trim();
  if (!s || s.length > 120) return null;
  for (const re of E164_CTA_RES) {
    const m = re.exec(s);
    if (m) return m[1].trim().slice(0, 40);
  }
  return null;
}

/* ═══════════════ 刀一：两段式路书确认状态机 ═══════════════ */

/** 多方案比选问法（六语；宁窄勿宽） */
const E164_MULTI_RE = {
  zh: /(?:推荐|给|说|列|规划|安排|想想)[^。\n]{0,14}(?:两|2|二|三|几|多)\s*(?:条|个|套|种)?[^。\n]{0,10}?(?:线路|路线|方案|去处|地方|选择|选项|自驾)|几条(?:线路|路线)|多个(?:方案|选项|路线)|各推荐一条/,
  en: /\b(?:two|2|three|3|a few|several|multiple)\s+(?:\w+\s+){0,4}(?:routes?|options?|itinerar(?:y|ies)|road\s?trips?|ideas?|plans?|getaways?|alternatives?)\b/i,
  fr: /\b(?:deux|2|trois|3|quelques|plusieurs)\s+(?:\w+\s+){0,4}(?:itinéraires?|options?|routes?|idées?|propositions?|escapades?)\b/i,
  es: /\b(?:dos|2|tres|3|unos|varios|algunos)\s+(?:\w+\s+){0,4}(?:rutas?|opciones?|itinerarios?|planes?|ideas?|escapadas?)\b/i,
  th: /(?:สอง|2|สาม|3|สัก|ไม่กี่|หลาย)\s*(?:เส้นทาง|ทริป|โปรแกรม|ที่เที่ยว|ตัวเลือก)/,
  vi: /\b(?:hai|2|ba|3|vài|mấy|nhiều)\s+(?:\w+\s+){0,2}(?:tuyến|lộ trình|địa điểm|phương án|lựa chọn|điểm đến)\b/i,
};
/** 「全都要」问法（须与出行语义同现——由调用方先判 travel） */
const E164_ALL_RE = {
  zh: /(?:都|全|全都|一起)(?:要|出|做|生成|来|给我)|每条(?:都|全)|两条路书都要|全都要/,
  en: /\b(?:both|all of them|all)\b|\bwant\s+(?:both|all)\b|\btake\s+(?:both|all)\b/i,
  fr: /\b(?:les deux|tous les deux|tout)\b/i,
  es: /\b(?:ambos|ambas|las dos|los dos|todas|todos)\b/i,
  th: /(?:ทั้งหมด|ทั้งสอง|สองอัน|ทุกเส้น|ทุกที่)/,
  vi: /\b(?:cả hai|tất cả|cả đợ|tất cả các tuyến)\b/i,
};
/** 首轮即指定单一目的地/路线（路书/行程/攻略类名词在场） */
const E164_SINGLE_RE = {
  zh: /路书|行程单|出行攻略|帮我出(?:一份|一个|一条)|规划(?:一|这)条|就(?:去|走|要)(?:这|那)(?:条|个)/,
  en: /\b(?:guide|itinerary|road\s?book|route plan)\b|\bbuild (?:me )?(?:a|the)\b|\bjust (?:that|this) one\b/i,
  fr: /\b(?:carnet|itinéraire|guide|roadbook)\b|\bjuste (?:celui-là|celle-là)\b/i,
  es: /\b(?:guía|itinerario|ruta completa|hoja de ruta)\b|\bsolo (?:esa|ese)\b/i,
  th: /คู่มือเส้นทาง|แผนการเดินทาง|บันทึกการเดินทาง|เอา(?:เส้นนี้|ที่นี้)เลย/,
  vi: /lộ trình|cẩm nang|hành trình|(?:lập|làm) (?:giúp )?(?:một )?lộ trình|(?:lấy|chọn) tuyến (?:này|đó) luôn/i,
};
/** 出行语义（状态机启用判据） */
const E164_TRAVEL_RE = {
  zh: /自驾|路线|线路|出游|出行|周末去|周边|去哪(?:里|儿)?玩|一日游|短途|路书|行程|散心/,
  en: /\b(?:road\s?trip|route|itinerary|weekend|getaway|day trip|drive|nearby|where to go|escape)\b/i,
  fr: /\b(?:route|itinéraire|escapade|week-end|balade|en voiture|escapade)\b/i,
  es: /\b(?:ruta|escapada|fin de semana|viaje|en coche|escapada)\b/i,
  th: /ทริป|เส้นทาง|ขับรถ|เที่ยว|ไปเล่น|เที่ยวสุดสัปดาห์|พักใจ/,
  vi: /phượt|lộ trình|tuyến|du lịch|cuối tuần|đi chơi|đi đâu|chuyến đi|dạo chơi/i,
};

/**
 * 主人问法分类：'confirm'（点选确认胶囊代发）｜'all'（全都要）｜'multi'（多方案比选）
 * ｜'single'（首轮指定单一）｜null（非路书诉求）。
 */
export function e164RouteAskKind(text, lang) {
  const s = String(text || '').trim();
  if (!s || s.length > 600) return null;
  if (e164IsRouteConfirmText(s)) return 'confirm';
  const l = e164Locale(lang);
  if (E164_ALL_RE[l].test(s)) return 'all';
  if (E164_MULTI_RE[l].test(s)) return 'multi';
  if (E164_SINGLE_RE[l].test(s)) return 'single';
  return null;
}

/** 主人是否在聊出行/路线（状态机启用判据） */
export function e164IsTravelText(text, lang) {
  const s = String(text || '').trim();
  if (!s || s.length > 600) return false;
  return E164_TRAVEL_RE[e164Locale(lang)].test(s);
}

const E164_QUOTED_RE = /[「『“]([^」』”\n]{2,24})[」』”]/g;
const E164_NUMBERED_RE = /^[ \t]*(?:[①②③④⑤⑥]|\(?[1-6][.、)]|[一二三四五六][、.]|[-*•]\s+)[ \t]*(.+)$/;

/** 候选名清洗：剥 markdown 强调/尾注/括号说明；空或过长短名 ⇒ 丢弃 */
function cleanCandidate(raw) {
  let s = String(raw || '').replace(/[*_#>`]/g, '').trim();
  s = s.split(/[:：—–|｜]/)[0].trim();
  s = s.replace(/[（(][^（）()]*[）)]/g, '').replace(/^[「『“'"]+|[」』”'"]+$/g, '').trim();
  s = s.replace(/[。.!！?？,，;；]+$/, '').trim();
  if (!s || s.length < 2 || s.length > 24) return '';
  if (/^(?:路线|线路|方案|选项|route|option|opción|ตัวเลือก|phương án)\s*[一二三四五六1-6]?$/i.test(s)) return '';
  return s;
}

/**
 * 从回复文本抽取候选路线名（fail-closed：抽不到 ⇒ []）。
 * 顺位：①「」/『』/“”引号名 ≥2 个 ⇒ 取引号名；②编号行（①② / 1. / 一、/ - ）首段。去重、≤5 个。
 */
export function e164ExtractRouteCandidates(text) {
  const s = String(text || '');
  if (!s.trim()) return [];
  const quoted = [];
  E164_QUOTED_RE.lastIndex = 0;
  let m;
  while ((m = E164_QUOTED_RE.exec(s)) && quoted.length < 8) {
    const c = cleanCandidate(m[1]);
    if (c) quoted.push(c);
  }
  const pool = quoted.length >= 2 ? quoted : [];
  if (!pool.length) {
    for (const line of s.split('\n').slice(0, 40)) {
      const mm = E164_NUMBERED_RE.exec(line);
      if (mm) {
        const c = cleanCandidate(mm[1]);
        if (c) pool.push(c);
      }
    }
  }
  const out = [];
  for (const c of pool) {
    if (!out.some((x) => x === c || x.includes(c) || c.includes(x))) out.push(c);
    if (out.length >= 5) break;
  }
  return out;
}

const E164_ORDINAL_WORDS = {
  zh: ['一', '二', '三', '四', '五', '六'],
  en: ['first', 'second', 'third', 'fourth', 'fifth', 'sixth'],
  fr: ['première', 'deuxième', 'troisième', 'quatrième', 'cinquième', 'sixième'],
  es: ['primera', 'segunda', 'tercera', 'cuarta', 'quinta', 'sexta'],
  th: ['๑', '๑', '๒', '๓', '๔', '๕', '๖'],
  vi: ['nhất', 'hai', 'ba', 'tư', 'năm', 'sáu'],
};
const E164_ORDINAL_RE = {
  zh: /第\s*([一二三四五六1-6])\s*(?:条|个|选项|方案|线)?|(?:^|\s)就\s*([1-6])\s*(?:条|个)?(?:\s|$)|^(?:第)?\s*([1-6])\s*(?:条|个)?[。.!！]?$/,
  en: /\b(?:option|route|one|number)\s*#?\s*([1-6])\b|\b([1-6])(?:st|nd|rd|th)\b/i,
  fr: /\b(?:option|itinéraire|voie|numéro)\s*(?:n[°o]\s*)?([1-6])\b/i,
  es: /\b(?:opción|ruta|número)\s*([1-6])\b/i,
  th: /(?:ข้อที่|เส้นที่|ทางเลือกที่|ทริปที่)\s*([1-6๑-๖])|เอา(?:เส้น|ที่|ข้อ)\s*([1-6])/,
  vi: /\b(?:phương án|tuyến|lựa chọn|lộ trình)\s*(?:số\s*)?([1-6])\b|thứ\s*(nhất|hai|ba|tư|năm|sáu)\b/i,
};
const E164_TH_DIGITS = ['๑', '๒', '๓', '๔', '๕', '๖'];

/** 用户文本中的序数（1–6；无 ⇒ null） */
function ordinalOf(s, l) {
  const re = E164_ORDINAL_RE[l];
  const m = re.exec(s);
  if (m) {
    for (const g of m.slice(1)) {
      if (!g) continue;
      if (/^[1-6]$/.test(g)) return Number(g);
      if (l === 'zh') return ['一', '二', '三', '四', '五', '六'].indexOf(g) + 1 || null;
      if (l === 'th') return E164_TH_DIGITS.indexOf(g) + 1 || null;
      if (l === 'vi') return ['nhất', 'hai', 'ba', 'tư', 'năm', 'sáu'].indexOf(g.toLowerCase()) + 1 || null;
    }
  }
  const low = s.toLowerCase();
  const words = E164_ORDINAL_WORDS[l] || [];
  for (let i = 0; i < words.length; i += 1) {
    if (words[i].length >= 2 && new RegExp(`(^|[^\\p{L}])${words[i]}([^\\p{L}]|$)`, 'iu').test(low)) return i + 1;
  }
  return null;
}

/**
 * 用户本轮是否选定了某条候选（顺位：确认胶囊代发 ＞ 序数 ＞ 候选名子串）
 * @returns {string|null} 被选路线名（原候选名；胶囊代发而候选缺席 ⇒ 胶囊内路线名）
 */
export function e164PickRouteFromText(userText, candidates, lang) {
  const list = Array.isArray(candidates) ? candidates.filter((c) => typeof c === 'string' && c) : [];
  const cta = e164IsRouteConfirmText(userText);
  if (cta) {
    const hit = list.find((c) => c === cta || c.includes(cta) || cta.includes(c));
    return hit || cta;
  }
  const s = String(userText || '').trim();
  if (!s || s.length > 200 || !list.length) return null;
  const ord = ordinalOf(s, e164Locale(lang));
  if (ord && list[ord - 1]) return list[ord - 1];
  const low = s.toLowerCase();
  const hits = list.filter((c) => low.includes(c.toLowerCase()));
  if (hits.length) return hits.sort((x, y) => y.length - x.length)[0];
  // 宽松选定：主人只说了路线核心地名（「那就走莫干山那条」）⇒ 取最长公共子串 ≥ 阈值者（宁窄勿宽）
  const scored = list.map((c) => ({ c, n: looseOverlap(low, c.toLowerCase()) })).filter((x) => x.n >= (/[\u3400-\u9fff\u0e00-\u0e7f]/.test(x.c) ? 2 : 4));
  if (!scored.length) return null;
  scored.sort((x, y) => y.n - x.n);
  return scored[0].c;
}

/** 路线名通用词（宽松选定时剥除，防「线路/方案/自驾」等泛词误配） */
const E164_GENERIC_RE = /线路|路线|方案|选项|之旅|行程|一条|那条|这个|那个|自驾|周末|周边|一日游|环线|游线|线路图|\b(?:the|a|an|of|one|that|this|option|route|trip|day|loop|drive|line|path|escape|idea|plan)\b/g;
/** 两串最长公共子串长度（通用词剥除后；串短 ⇒ O(n·m) 足够） */
function looseOverlap(a, b) {
  const x = a.replace(E164_GENERIC_RE, ' ');
  const y = b.replace(E164_GENERIC_RE, ' ').replace(/[\s\p{P}]+/gu, ' ');
  if (!y.trim()) return 0;
  let best = 0;
  for (let i = 0; i < y.length; i += 1) {
    for (let j = i + best + 1; j <= y.length; j += 1) {
      if (x.includes(y.slice(i, j))) best = j - i; else break;
    }
  }
  return best;
}

/**
 * 从回复文本抽取「某条路线」自身的细节（模型路书缺席/错配时按选中路线重建卡片的素材真源）。
 * 🔴 血训（12-07 真页 B4）：重建卡的途经点严禁取「其他候选路线名」（会把落选线画成途经点）；
 *    途经点只认该路线段落内的箭头串（A → B → C），其余一律留空交由模板兜底。
 * @returns {{stops: string[], tips: string}}
 */
export function e164RouteDetailOf(text, route) {
  const none = { stops: [], tips: '' };
  const r = String(route == null ? '' : route).trim();
  const src = stripProtocol(String(text || ''));
  if (!r || !src.trim()) return none;
  const core = r.toLowerCase().replace(E164_GENERIC_RE, ' ').replace(/[\s\p{P}]+/gu, ' ').trim();
  let best = '';
  let bestN = 0;
  for (const para of src.split(/\n+/)) {
    const p = para.replace(/[*_`#>]/g, '').trim();
    if (!p || p.length > 600) continue;
    const n = looseOverlap(p, r);
    if (n > bestN || (n === bestN && n > 0 && p.length > best.length)) { best = p; bestN = n; }
  }
  if (!best) return none;
  const min = /[\u3400-\u9fff\u0e00-\u0e7f]/.test(r) ? 2 : 4;
  if (bestN < min) return none;
  const tips = best.replace(/^(?:[①②③④⑤⑥]|\(?[1-6][.、)]|[一二三四五六][、.]|[-*•]\s+)\s*/, '').replace(/\s+/g, ' ').trim().slice(0, 160);
  let stops = [];
  if (/→|->|⇒/.test(best)) {
    // 段内先剥掉路线名本身（「太湖环岛线」：苏州湾 ⇒ 苏州湾），再按途经点收口
    stops = best.split(/→|->|⇒/).map((x) => x.replace(new RegExp(r.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi'), ' ')
      .replace(/[（(][^（）()]*[）)]/g, '').replace(/[:：—–|｜。「」『』“”"'\[\]]/g, ' ').trim())
      .filter((x) => x && x.length >= 2 && x.length <= 30 && !sameRoute(x, r))
      .slice(0, 3);
  }
  return { stops, tips };
}

/** 路书对象形状守卫（fail-closed：坏形状 ⇒ null） */
export function e164CleanBook(b) {
  if (!b || typeof b !== 'object' || typeof b.route !== 'string') return null;
  const route = String(b.route == null ? '' : b.route).replace(/[*_#>`]/g, '').trim().slice(0, 40);
  if (!route) return null;
  const stops = (Array.isArray(b.stops) ? b.stops : [])
    .map((x) => String(x == null ? '' : x).trim().slice(0, 30)).filter(Boolean).slice(0, 3);
  const tips = String(b.tips == null ? '' : b.tips).replace(/\s+/g, ' ').trim().slice(0, 160);
  return { route, stops, tips };
}

function sameRoute(a, b) {
  const x = String(a || '').toLowerCase();
  const y = String(b || '').toLowerCase();
  if (!x || !y) return false;
  return x === y || x.includes(y) || y.includes(x);
}

/**
 * 两段式状态机裁决（服务端单一真源；前端消费 done 帧 routes / roadbooks）。
 * 第一阶段（多方案比选期）：候选 ≥2 且主人未选定 ⇒ roadbooks 强制 []。
 * 第二阶段（确认落地期）：点选胶囊/自然语言选定/首轮指定单一/明确全都要 ⇒ 出卡；
 *   模型路书与选中路线错配 ⇒ 以选中路线为准重建（严禁错配另一条）。
 * @param {{userText:string, prevAssistantText?:string, lang:string, proto?:object|null, assistantText?:string, travel?:boolean}} p
 *   travel ＝ 🐾 E171.4 出行轮显式覆盖（多轮换线续接裁决为真 ⇒ 不再要求本轮文本命中出行关键词；缺省 ⇒ 既有行为零改动）
 * @returns {{stage:'propose'|'commit'|'none', routes:string[], roadbooks:object[], picked:string|null, ask:string|null}}
 */
export function e164ResolveRouteStage(p) {
  const o = p || {};
  const lang = e164Locale(o.lang);
  const ask = e164RouteAskKind(o.userText, lang);
  const travel = o.travel === true || e164IsTravelText(o.userText, lang);
  const none = { stage: 'none', routes: [], roadbooks: [], picked: null, ask };
  if (!ask && !travel) return none;
  const prevCands = o.prevAssistantText ? e164ExtractRouteCandidates(o.prevAssistantText) : [];
  const picked = e164PickRouteFromText(o.userText, prevCands, lang);
  const proto = (o.proto && typeof o.proto === 'object') ? o.proto : {};
  const protoRoutes = (Array.isArray(proto.routes) ? proto.routes : [])
    .map((r) => String(r == null ? '' : r).replace(/[*_#>`]/g, '').trim().slice(0, 40)).filter(Boolean).slice(0, 5);
  const textCands = e164ExtractRouteCandidates(o.assistantText);
  // ── 第一阶段：候选 ≥2 且未选定且非「全都要」/「首轮单一」⇒ 只提案不出卡 ──
  if (!picked && ask !== 'all' && ask !== 'single') {
    const routes = protoRoutes.length >= 2 ? protoRoutes : (textCands.length >= 2 ? textCands : []);
    if (routes.length >= 2) return { stage: 'propose', routes, roadbooks: [], picked: null, ask };
  }
  // ── 第二阶段：确认落地 ──
  const protoBooks = (Array.isArray(proto.roadbooks) ? proto.roadbooks : []).map(e164CleanBook).filter(Boolean).slice(0, 2);
  const replyCands = textCands.length ? textCands : prevCands;
  if (ask === 'all') {
    const books = protoBooks.length ? protoBooks : prevCands.map((r) => ({ route: r, stops: [], tips: '' }));
    return { stage: books.length ? 'commit' : 'none', routes: prevCands, roadbooks: books.slice(0, 2), picked: null, ask };
  }
  if (picked) {
    let books = protoBooks.filter((b) => sameRoute(b.route, picked));
    if (!books.length) books = [{ route: picked, ...e164RouteDetailOf(o.assistantText, picked) }];
    return { stage: 'commit', routes: [], roadbooks: books, picked, ask };
  }
  if (travel && ask !== 'multi' && protoBooks.length === 1) {
    // 泛出行诉求且模型只给出唯一一条路书（主人未要求比选）⇒ 视为已指定单一
    return { stage: 'commit', routes: [], roadbooks: protoBooks, picked: protoBooks[0].route, ask };
  }
  if (ask === 'single') {
    if (protoBooks.length) return { stage: 'commit', routes: [], roadbooks: protoBooks, picked: protoBooks[0].route, ask };
    const first = textCands[0] || prevCands[0] || '';
    if (first) return { stage: 'commit', routes: [], roadbooks: [{ route: first, ...e164RouteDetailOf(o.assistantText, first) }], picked: first, ask };
  }
  return none;
}

/* ═══════════════ 回复尾协议 ⟪KS164:{json}⟫ ═══════════════ */

export const E164_PROTOCOL_MARK = '⟪KS164:';
export const E164_PROTOCOL_END = '⟫';
const E164_PROTOCOL_FULL_RE = /⟪KS164:([\s\S]*?)⟫/g;

/** 协议对象形状守卫（整体坏形状 ⇒ null；单字段坏 ⇒ 字段丢弃） */
export function e164ValidateProto(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const out = {};
  if (E164_INTENTS.includes(raw.intent)) out.intent = raw.intent;
  const routes = (Array.isArray(raw.routes) ? raw.routes : [])
    .map((r) => String(r == null ? '' : r).replace(/[*_#>`]/g, '').trim().slice(0, 40)).filter(Boolean);
  if (routes.length) out.routes = routes.slice(0, 5);
  const books = (Array.isArray(raw.roadbooks) ? raw.roadbooks : []).map(e164CleanBook).filter(Boolean);
  if (books.length) out.roadbooks = books.slice(0, 2);
  const city = String(raw.city == null ? '' : raw.city).trim().slice(0, 40);
  if (city) out.city = city;
  // 🆕 E165：太阳回归签卡流年定调语（仅 solar_return 仪式轮由提示词要求输出）
  const solar = (typeof raw.solar_line === 'string' ? raw.solar_line : '').replace(/[\n\r⟪⟫]/g, ' ').trim().slice(0, 120);
  if (solar) out.solar_line = solar;
  return Object.keys(out).length ? out : null;
}

/** 文本协议解析（多段 ⇒ 依次合并；无 ⇒ null） */
export function parseProtocol(text) {
  const s = String(text || '');
  if (!s.includes(E164_PROTOCOL_MARK)) return null;
  let merged = null;
  E164_PROTOCOL_FULL_RE.lastIndex = 0;
  let m;
  while ((m = E164_PROTOCOL_FULL_RE.exec(s))) {
    let obj = null;
    try { obj = e164ValidateProto(JSON.parse(m[1])); } catch { obj = null; }
    if (obj) merged = Object.assign({}, merged || {}, obj);
  }
  return merged;
}

/** 剥离协议段（含未闭合残段）＋尾随空白收口 */
export function stripProtocol(text) {
  if (typeof text !== 'string' || !text.includes('⟪KS164:')) return text;
  let out = text.replace(E164_PROTOCOL_FULL_RE, '');
  const i = out.indexOf(E164_PROTOCOL_MARK);
  if (i !== -1) out = out.slice(0, i);
  return out.replace(/[ \t]+\n/g, '\n').replace(/\n{3,}$/g, '\n\n').replace(/[ \t]+$/, '');
}

/**
 * 流中协议过滤器（chunk-safe）：把上游 delta 切成「干净文本」与「协议对象」两路。
 * 标记可能跨分片 ⇒ 持有可能是标记前缀的尾巴不发出；未闭合残段 flush 时丢弃。
 * @param {(clean: string) => void} onClean
 * @param {(proto: object) => void} onProto
 */
export function createProtocolFilter(onClean, onProto) {
  const MARK = E164_PROTOCOL_MARK;
  let hold = '';
  let inProto = false;
  const drain = () => {
    for (;;) {
      if (inProto) {
        const j = hold.indexOf(E164_PROTOCOL_END);
        if (j === -1) return;
        const raw = hold.slice(MARK.length, j);
        hold = hold.slice(j + E164_PROTOCOL_END.length);
        inProto = false;
        try {
          const p = e164ValidateProto(JSON.parse(raw));
          if (p) onProto(p);
        } catch { /* 坏协议丢弃 */ }
        continue;
      }
      const i = hold.indexOf(MARK);
      if (i === -1) {
        let k = Math.min(hold.length, MARK.length - 1);
        while (k > 0 && !MARK.startsWith(hold.slice(hold.length - k))) k -= 1;
        const emit = hold.slice(0, hold.length - k);
        hold = hold.slice(hold.length - k);
        if (emit) onClean(emit);
        return;
      }
      const before = hold.slice(0, i);
      if (before) onClean(before);
      hold = hold.slice(i);
      inProto = true;
    }
  };
  return {
    push(t) {
      const s = typeof t === 'string' ? t : '';
      if (!s) return;
      hold += s;
      drain();
    },
    /** 收尾：非协议残尾原样发出；未闭合协议残段丢弃 */
    flush() {
      if (!inProto && hold) { const rest = hold; hold = ''; onClean(rest); } else { hold = ''; inProto = false; }
    },
    /** 弃流重试（reset 帧后）⇒ 清空持有缓冲 */
    reset() { hold = ''; inProto = false; },
    pending() { return hold.length > 0 || inProto; },
  };
}

/* ═══════════════ 刀三：意图分流 ═══════════════ */

export const E164_INTENTS = Object.freeze(['emotional_support', 'esoteric_guidance', 'practical_daily']);

/** 日常实用问法（天气/路线/时间/吃什么；宁窄勿宽） */
const E164_PRACTICAL_RE = {
  zh: /多少度|几度|气温|温度|天气|冷不冷|热不热|热吗|冷吗|会下雨|下雨吗|要带伞|穿什么|怎么穿|路线|怎么走|怎么去|附近|周边|去哪(?:里|儿)?(?:玩|吃|逛)|几点|星期几|周几|吃什么|吃点什么|哪家的|怎么坐车|堵不堵|风大不大|空气(?:质量|好不好)/,
  en: /\b(?:temperature|degrees?|how (?:hot|cold|warm)|weather|rain(?:ing)?|umbrella|forecast|windy|what to wear|route|how (?:do i|to) get|nearby|around here|where (?:should|can) i (?:go|eat)|what time|what day|what to eat|where to eat|traffic)\b/i,
  fr: /\b(?:température|degrés?|quel (?:chaud|froid)|météo|pleuvoir|pluie|parapluie|quoi porter|qué porter|itinéraire|comment (?:aller|y aller)|près d'ici|aux alentours|où (?:aller|manger)|quelle heure|quel jour|quoi manger)\b/i,
  es: /\b(?:temperatura|grados|hace (?:frío|calor)|tiempo|clima|llover|llueve|paraguas|qué ponerme|ruta|cómo (?:llegar|ir)|cerca|por aquí|dónde (?:ir|comer)|qué hora|qué día|qué comer)\b/i,
  th: /อุณหภูมิ|องศา|กี่องศา|อากาศ|ฝนตกไหม|จะฝนตก|ร้อนไหม|หนาวไหม|ใส่อะไรดี|เส้นทาง|ไปอย่างไร|ใกล้ๆ|ใกล้ที่นี่|ไปไหนดี|กินอะไรดี|กี่โมง|วันอะไร/,
  vi: /nhiệt độ|bao nhiêu độ|mấy độ|thời tiết|trời (?:nóng|lạnh|mưa)|mưa không|mặc gì|đi như thế nào|gần đây|quanh đây|đi đâu|ăn gì|mấy giờ|thứ mấy/i,
};
/** 情绪倾诉高置信词（六语；宁窄勿宽） */
const E164_EMOTION_RE = {
  zh: /难过|伤心|想哭|崩溃|委屈|沮丧|低落|心情不好|心情很差|很烦|烦死|焦虑|不安|害怕|孤独|好累|累死|压力好大|压力大|失眠|emo|绝望|失落|生气|气死|憋屈|撑不住|无人诉说|没人懂|喘不过气/,
  en: /\b(?:sad|crying|cried|depressed|heartbroken|anxious|anxiety|lonely|alone|stressed|overwhelmed|exhausted|miserable|upset|afraid|scared|angry|furious|hopeless|lost|hurt|devastated)\b/i,
  fr: /\b(?:triste|pleure|pleurer|déprimé|déprimée|angoissé|angoissée|anxieux|anxieuse|seul|seule|stressé|stressée|découragé|découragée|épuisé|épuisée|peur|énervé|désespéré|blessé)\b/i,
  es: /\b(?:triste|llorando|llorar|deprimido|deprimida|ansioso|ansiosa|solo|sola|estresado|estresada|agobiado|desanimado|agotado|miedo|enojado|desesperado|dolido)\b/i,
  th: /เศร้า|ท้อใจ|ร้องไห้|เหงา|เครียด|กังวล|กลัว|เหนื่อยมาก|หมดแรง|ผิดหวัง|โกรธ|อึดอัด|ไม่มีใครเข้าใจ|นอนไม่หลับ/,
  vi: /\b(?:buồn|khóc|lo âu|lo lắng|cô đơn|mệt mỏi|chán nản|tuyệt vọng|sợ hãi|tức giận|tổn thương|đau lòng|ngột ngạt)\b/i,
};
/** 玄学推演问法 */
const E164_ESOTERIC_RE = {
  zh: /塔罗|星盘|星座|运势|财运|八字|命理|合盘|姻缘|桃花|本命|上升|水逆|占卜|抽牌|吉时|五行|今日指引|心绪|心境|校准/,
  en: /\b(?:tarot|natal chart|horoscope|astrology|zodiac|fortune|destiny|compatibility|luck(?:y)?|energy today|calibrat)/i,
  fr: /\b(?:tarot|thème astral|horoscope|astrologie|chance|destin|compatibilité|calibrage)\b/i,
  es: /\b(?:tarot|carta astral|horóscopo|astrología|fortuna|destino|compatibilidad|suerte|calibración)\b/i,
  th: /ไพ่ทาโรต์|ดวงชะตา|โชคลาภ|ราศี|ฤกษ์|ดวงวันนี้|พลังงาน|สมดุล|ปรับจิตใจ/,
  vi: /\b(?:bài tarot|lá bài|cung hoàng đạo|horoscope|tử vi|vận may|duyên|năng lượng|hiệu chỉnh)\b/i,
};

/**
 * 回复意图三分（服务端预判）。
 * 顺位：胶囊键 ＞ 日常实用问法 ＞ 情绪词在场 ＞ 罗盘情绪在场且短句非玄学（情绪陪伴）＞ 兜底 esoteric_guidance。
 * @param {string} userText
 * @param {string} lang
 * @param {{activeMood?: string|null}} [opt]
 */
export function e164ClassifyIntent(userText, lang, opt) {
  const o = opt || {};
  const s = String(userText || '').trim();
  const l = e164Locale(lang);
  const pill = e164PillKeyOf(s, l);
  if (pill) return E164_PILL_INTENT[pill];
  if (E164_PRACTICAL_RE[l].test(s)) return 'practical_daily';
  if (E164_EMOTION_RE[l].test(s)) return 'emotional_support';
  if (o.activeMood && s.length <= 60 && !E164_ESOTERIC_RE[l].test(s)) return 'emotional_support';
  return 'esoteric_guidance';
}

/** 意图是否允许展示「✨ 已接住你的今日心绪」徽章（仅情绪倾诉） */
export function e164BadgeAllowed(intent) {
  return intent === 'emotional_support';
}

/** 协议 intent 回填（日常实用问法命中 ⇒ 恒 practical，模型不可越权改判） */
export function e164MergeIntent(preIntent, proto) {
  if (preIntent === 'practical_daily') return 'practical_daily';
  if (proto && E164_INTENTS.includes(proto.intent)) return proto.intent;
  return E164_INTENTS.includes(preIntent) ? preIntent : 'esoteric_guidance';
}
