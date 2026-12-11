/**
 * ═══════════════════════════════════════════════════════════════════════════
 * 🧭 E165.3 GEO FIX（主公军令 2026-12-10 · 产线实拍）：显式城市最高优先 × 代理防误判补全（纯核·六语·零城市特例）
 *   产线病灶：「今天上海多少度啊」被判为「无地理表述」⇒ 退回台湾代理 IP（员林）的气温，被模型贴上「上海」标签；
 *            出行/路线推荐仅凭 IP 城市作答时，代理飘移提示被模型绕过（「从员林出发自驾都很方便」）。
 *   本纯核只做三件事（网络解析/气象抓取一律在服务端）：
 *     ① e1653IsWeatherQuestion —— 本轮是否气温/天气询问（六语句式，零城市特例）；
 *     ② e1653ExplicitCityName  —— 问句里明确点名的城市（天气问句＋出行问句；汉字/泰文按「剥离疑问词后的地名残片」，
 *                                 拉丁字母按「非停用词的大写地名串」；调用方须再经静态表/Geocoding 验真）；
 *     ③ e1653HasProxyHint / e1653TravelIpRetryHint —— 出行推荐仅凭 IP 作答时的「网络定位透明提示」判定与纠偏重试句。
 * 🔴 纪律：所有规则按句式形态通用化，严禁写死任何城市；坏形状 ⇒ false / ''。
 * ═══════════════════════════════════════════════════════════════════════════
 */
import { e164Locale, e164IsTravelText } from './e164CompanionIntellect.mjs';

const loc = (lang) => e164Locale(lang);

/** 气温/天气询问句式（六语） */
const WX_Q = Object.freeze({
  zh: /多少度|几度|气温|温度|天气|冷吗|冷不冷|热吗|热不热|下雨|下雪|有雨|有雪|穿什么|穿几件|降温|升温|刮风|风大|雾霾|空气质?量|预报/,
  en: /\b(?:weather|temperature|degrees?|°c|rain(?:y|ing)?|snow(?:y|ing)?|forecast|hot|cold|warm|chilly|freezing|windy|cloudy|sunny|colder|warmer|cooler|hotter)\b/i,
  fr: /\b(?:météo|meteo|quel temps|température|temperature|degrés|degres|chaud|froid|pleut|pleuvoir|neige|neiger)\b/i,
  es: /\b(?:tiempo|clima|temperatura|grados|calor|frío|frio|llueve|llover|lluvia|nieve|nevar)\b/i,
  th: /อากาศ|อุณหภูมิ|กี่องศา|องศา|ร้อน|หนาว|ฝนตก|ฝน|หิมะ|พายุ/,
  vi: /\b(?:thời tiết|nhiệt độ|bao nhiêu độ|mấy độ|trời (?:nóng|lạnh|mưa)|nóng không|lạnh không|mưa không|dự báo|mưa|nóng|lạnh)\b/i,
});

/** 问句里的时间/疑问/天气通用词——剥离后剩下的地名残片即候选（仅整词剥离，不切地名内部） */
const CUE = Object.freeze({
  zh: /今天|明天|后天|昨天|现在|今晚|今夜|早上|上午|中午|下午|晚上|这会儿|此刻|周末|下周|未来|最近|这几天|天气|气温|温度|多少度|几度|下雨|下雪|有雨|有雪|会不会|是否|有没有|穿什么|穿几件|降温|升温|刮风|风大|雾霾|空气质量|预报|怎么样|怎样|如何|什么时候|时候|这边|那里|那边|这里|当地|外头|外面|我们|你们|他们|告诉我|一下|知道|情况|还是|合适|吗|呢|啊|呀|吧|哈|啦|哦|呗|嘛|度|冷|热|暖|凉|雨|雪|不/g,
  th: /วันนี้|พรุ่งนี้|มะรืนนี้|เมื่อวาน|ตอนนี้|เดี๋ยวนี้|วันหยุด|สุดสัปดาห์|อากาศ|อุณหภูมิ|กี่องศา|องศา|ร้อน|หนาว|ฝนตก|ฝน|หิมะ|พายุ|ไหม|มั้ย|บ้าง|อย่างไร|ว่าไง|เป็น|ที่นี่|ตรงนี้|ตรงนั้น|ช่วงนี้|โปรด|บอก|หน่อย|ให้ทราบ|และ|หรือ|ไม่|จะ|มี|ตก|ตอน|เช้า|เย็น|คืนนี้|พรุ่งนี้/g,
});

/** 拉丁字母地名的大写停用词（问句里的时间词/疑问词/星期/月份/人称/天气词——多语合一，大小写与变音不敏感） */
const STOP = new Set(('road trip tours tour touring visit visiting drive driving route routes itinerary weekend getaway nearby today tomorrow yesterday tonight now this next last the a an is are was will can could does do did what whats what\u2019s how when where which who whom whose in at to for and or but so if on of off with without from by about as than then that these those there here any some much many weather temperature degrees degree rain rains raining rainy snow snows snowing snowy forecast hot cold warm chilly freezing windy cloudy sunny right week weekend day days morning afternoon evening night please tell me you i we they he she it my your our his her their not no yes thanks thank monday tuesday wednesday thursday friday saturday sunday january february march april may june july august september october november december ' +
  "aujourd'hui demain hier ce cette ces cet le la les un une une est sont fait font quel quelle quels quelles temps dans en au aux pour et ou mais si sur de du des avec sans lundi mardi mercredi jeudi vendredi samedi dimanche janvier fevrier f\u00e9vrier mars avril mai juin juillet aout ao\u00fbt septembre octobre novembre decembre d\u00e9cembre comment quand où ou ne nous vous je tu il elle on y a faire peut peux vais vas ont avez meme même aussi très tres encore beaucoup peu partout chez " +
  'hoy mañana manana mañana el la los las un una es está esta estan están hace hacen que qué tiempo clima temperatura en a para y o pero si de del con sin por lunes martes miercoles miércoles jueves viernes sabado sábado domingo enero febrero marzo abril mayo junio julio agosto septiembre octubre noviembre diciembre como cómo cuánto cuanto cuándo cuando dónde donde gracias puedes usted mi mis tu tus su sus muy mas más tambien también hoy ayer mañana hace calor frio frío llueve llover lluvia nieve nevar ' +
  'hôm nay mai qua này đó là có không thời tiết nhiệt độ trời mưa nắng nóng lạnh ở tại trong và hay nhưng nếu với cho chủ nhật thứ hai ba tư năm sáu bảy tháng cảm ơn bạn tôi mình bảo bao nhiêu thế nào sao vậy được bị sẽ đang đã hãy xin vui lòng đài dự báo người ta anh chị em ra vào lên xuống khi nào lúc đâu nơi').split(/\s+/).filter(Boolean));
/** 停用词比对：带变音的词按原样比对（越南语正字法以变音区分词义：「Cần」「Đà」不得被剥音后误判为 can/da）；
 *  纯 ASCII 词才与「剥变音后的停用词」再比一次（兼容 fr/es 漏打变音：Que / meteo） */
const strip = (w) => w.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^\p{L}]+/gu, '');
const normStop = (w) => String(w || '').toLowerCase().replace(/[^\p{L}]+/gu, '');
const STOP_PLAIN = new Set(Array.from(STOP).map(strip).filter(Boolean));
const isStop = (w, l) => {
  const n = normStop(w);
  if (!n) return true;
  if (STOP.has(n)) return true;
  return (l === 'fr' || l === 'es') && /^[a-z]+$/i.test(n) && STOP_PLAIN.has(n);
};

// 无 g 标志：exec 不带 lastIndex 状态（g 标志的 exec 跨调用续读 ⇒ 偶数次调用取不到地名）
const HAN_SEG = /[\u3400-\u9fff]{2,8}/;
const THAI_SEG = /[\u0e00-\u0e7f]{2,16}/;
/** 出行问句的通用词（天气词之外的路线/周边/行程类） */
const TRAVEL_CUE = Object.freeze({
  zh: /周边|附近|近郊|自驾游|自驾|兜风|路线|线路|推荐|有什么|有哪些|哪些|哪里|哪儿|好玩|一日游|两日游|三日游|行程|攻略|怎么走|怎么|想去|想|去|游玩|旅游|旅行|游|玩|走|开车|小时|适合|大概|左右|出发|目的地/g,
  th: /ทริป|เส้นทาง|ขับรถ|เที่ยว|ไปเล่น|แนะนำ|ใกล้ๆ|รอบๆ|ช่วงบ่าย|วันหยุดสุดสัปดาห์|พักผ่อน|ไปไหนดี|ที่ไหน|บ้าง|ไหม|มั้ย|เป็น|อย่างไร|ว่าไง/,
});
/** 「从 X 出发」起点优先（出行问句里同时出现目的地与起点时，以起点为准） */
const FROM_RE = Object.freeze({
  zh: /从([\u3400-\u9fff]{2,8}?)(?:出发|开车|自驾|走|回|飞|坐|高铁)/,
  en: /\b(?:from|leaving|starting (?:in|from)|departing)\s+([\p{Lu}][\p{L}\p{M}'\u2019.-]*(?:[ \-][\p{Lu}][\p{L}\p{M}'\u2019.-]*)*)\b/iu,
  fr: /\b(?:de|depuis|partant de|en partant de)\s+([\p{Lu}][\p{L}\p{M}'\u2019.-]*(?:[ \-][\p{Lu}][\p{L}\p{M}'\u2019.-]*)*)\b/iu,
  es: /\b(?:desde|saliendo de|partiendo de)\s+([\p{Lu}][\p{L}\p{M}'\u2019.-]*(?:[ \-][\p{Lu}][\p{L}\p{M}'\u2019.-]*)*)\b/iu,
  th: /(?:จาก|ออกจาก|เริ่มจาก)([\u0e00-\u0e7f]{2,16})/,
  vi: /\b(?:từ|khởi hành từ|xuất phát từ)\s+([\p{Lu}][\p{L}\p{M}'\u2019.-]*(?:[ \-][\p{Lu}][\p{L}\p{M}'\u2019.-]*)*)\b/iu,
});

/** 本轮是否气温/天气询问 */
export function e1653IsWeatherQuestion(text, lang) {
  const s = String(text || '').trim();
  if (!s || s.length > 300) return false;
  return WX_Q[loc(lang)].test(s);
}

const LINK = new Set(['en', 'de', 'du', 'des', 'del', 'dello', 'la', 'le', 'les', 'el', 'sur', 'on', 'in', 'dos', 'das', 'do', 'da', 'au', 'aux', 'of', 'upon', 'são', 'san', 'saint', 'st']);
const capWord = (w, l) => /^[\p{Lu}][\p{L}\p{M}'’.-]*$/u.test(w) && !isStop(w, l);
const linkWord = (w) => /^[\p{L}\p{M}-]+$/u.test(w) && (LINK.has(normStop(w)) || /^[\p{L}\p{M}]+-[\p{L}\p{M}-]+$/u.test(w));
function latinCandidate(s, l) {
  // 逐词扫描：首词须为「非停用词的大写词」；后续相邻的大写实词/连接词（de / sur / en …）并入同一地名
  const toks = String(s || '').replace(/[.,!?;:()"«»¿¡]/g, ' ').split(/\s+/).filter(Boolean);
  for (let i = 0; i < toks.length; i += 1) {
    const w = toks[i];
    const head = w.includes('-') ? w.split('-')[0] : w;
    if (!capWord(head, l)) continue;
    let j = i + 1;
    while (j < toks.length && (capWord(toks[j], l) || linkWord(toks[j]))) j += 1;
    return toks.slice(i, j).join(' ').replace(/[.'’]+$/, '').trim().slice(0, 40);
  }
  return '';
}

function segmentCandidate(text, lang) {
  const l = loc(lang);
  if (l === 'zh' || l === 'th') {
    const resid = String(text || '').replace(TRAVEL_CUE[l], ' ').replace(CUE[l], ' ');
    const m = (l === 'zh' ? HAN_SEG : THAI_SEG).exec(resid);
    return m ? m[0].replace(/[会要将都也就又再]+$/, '').slice(0, 40) : '';
  }
  return latinCandidate(text, l);
}

/**
 * 问句里明确点名的城市（原始地名；无 ⇒ ''）。
 * 仅在「天气询问」或「出行/路线询问」时生效；调用方须再经静态表/Geocoding 验真后方可使用。
 */
export function e1653ExplicitCityName(text, lang) {
  const s = String(text || '').trim();
  if (!s || s.length > 300) return '';
  const l = loc(lang);
  const travel = e164IsTravelText(s, l);
  if (!e1653IsWeatherQuestion(s, l) && !travel) return '';
  const fr = FROM_RE[l] ? FROM_RE[l].exec(s) : null;
  if (fr && fr[1]) return fr[1].trim().slice(0, 40);
  return segmentCandidate(s, l);
}

/** 剥掉通用词后的地名残片（不做出行/天气资格判定；E167 目的地提取在显式城市为空时的兜底，调用方须验真） */
export function e1653SegmentCityName(text, lang) {
  return segmentCandidate(String(text || ''), lang);
}

/** 「从 X 出发」起点子句原文（无 ⇒ ''；E167 目的地提取先剥掉它，避免把出发地当成目的地） */
export function e1653FromClause(text, lang) {
  const re = FROM_RE[loc(lang)];
  const fr = re ? re.exec(String(text || '')) : null;
  return fr && fr[0] ? fr[0] : '';
}

/** 回复是否已带「网络定位透明提示」（代理/定位/信号/坐标/飘移/不在此地等；六语） */
const PROXY_HINT_RE = Object.freeze({
  zh: /代理|定位|信号|坐标|飘(?:到|了|去|偏|移)|VPN|网络|实际(?:在|是)|所在(?:地)?不|不在(?:那边|那里|这边|这儿)|人不在|要是.*(不在|别处|其他)|如果.*(不在|别处)/i,
  en: /\b(?:proxy|vpn|signal|location|coordinates?|drift(?:ed|ing)?|ip address|network|elsewhere|not (?:in|there)|if you(?:'re| are) (?:not|actually))\b/i,
  fr: /\b(?:proxy|vpn|signal|localisation|coordonn[a-z]+|r[ée]seau|ailleurs|si tu n.es pas|localis)\b/i,
  es: /\b(?:proxy|vpn|se[ñn]al|ubicaci[óo]n|coordenadas|red|otro lugar|si no est[áa]s|localiz)\b/i,
  th: /พร็อกซี|VPN|สัญญาณ|ตำแหน่ง|พิกัด|เครือข่าย|ไม่ได้อยู่|อยู่ที่อื่น|ถ้าไม่ได้อยู่/i,
  vi: /\b(?:proxy|vpn|t[ií]n hi[uệ]u|định vị|tọa độ|mạng|không ở|nơi kh[aá]c|nếu không ở)\b/i,
});
export function e1653HasProxyHint(text, lang) {
  const s = String(text || '');
  if (!s) return false;
  return PROXY_HINT_RE[loc(lang)].test(s);
}

/** 纠偏重试句（上一稿把网络定位城市当成主人出发地且未说明）——六语单语纯净 */
export function e1653TravelIpRetryHint(lang, city) {
  const c = String(city || '').slice(0, 40);
  return {
    zh: `（书写修正：上一稿直接把网络定位到的城市当成了主人此刻的出发地，却没有说明这是根据网络信号推断的。请重新作答：先用你自己的口吻自然点出「看你这边的网络信号落在${c}」，再补一句「要是挂了代理、人不在那边，告诉我你在哪座城，我马上按你身边重新安排」，然后才给路线建议。其余口吻与格式要求照旧。）`,
    en: ` (Correction: the previous draft treated the network-derived city as the user's actual departure point without saying so. Answer again: first mention naturally, in your own voice, that the network signal appears to be in ${c}, then add that if a proxy has shifted it and they are elsewhere, they only need to tell you their city and you will re-plan around them; only then give the route ideas. Keep the same voice and format.)`,
    fr: ` (Correction : la version précédente a pris la ville déduite du réseau comme lieu de départ sans le préciser. Réponds à nouveau : dis d'abord, naturellement et dans ton propre ton, que le signal réseau semble être à ${c}, puis ajoute que si un proxy a décalé la localisation et que la personne est ailleurs, il suffit de te dire sa ville pour que tu réorganises tout autour d'elle ; donne ensuite seulement tes idées de route. Garde le même ton et le même format.)`,
    es: ` (Corrección: la versión anterior tomó la ciudad deducida de la red como punto de salida sin decirlo. Responde de nuevo: primero menciona con naturalidad, con tu propia voz, que la señal de red parece estar en ${c}, luego añade que si un proxy desplazó la ubicación y la persona está en otro lugar, basta con que te diga su ciudad para que lo replanteees a su alrededor; solo después da las ideas de ruta. Mantén el mismo tono y formato.)`,
    th: ` (แก้ไข: ฉบับก่อนถือเมืองที่ระบุจากเครือข่ายเป็นจุดออกเดินทางของเขาโดยไม่บอก โปรดตอบใหม่: พูดอย่างเป็นธรรมชาติด้วยน้ำเสียงของคุณก่อนว่าสัญญาณเครือข่ายดูเหมือนอยู่ที่${c} แล้วเสริมว่าถ้าใช้พร็อกซีจนตำแหน่งคลาดเคลื่อนและเขาอยู่ที่อื่น เพียงบอกเมืองที่อยู่แล้วคุณจะวางแผนใหม่รอบตัวเขา จากนั้นจึงแนะนำเส้นทาง รักษาน้ำเสียงและรูปแบบเดิม)`,
    vi: ` (Điều chỉnh: bản trước đã lấy thành phố suy từ mạng làm điểm xuất phát của người dùng mà không nói rõ. Hãy trả lời lại: trước hết kể tự nhiên, bằng giọng của bạn, rằng tín hiệu mạng có vẻ đang ở ${c}, rồi thêm rằng nếu proxy làm lệch vị trí và người đó đang ở nơi khác, chỉ cần nói thành phố là bạn sẽ sắp xếp lại xung quanh họ; sau đó mới gợi ý lộ trình. Giữ nguyên giọng điệu và định dạng.)`,
  }[loc(lang)] || '';
}
/** 地理编码结果与候选地名的形状一致性（非静态表候选必过：防非地名残片被 Geocoding 曲解成别处） */
export function e1653ExplicitCityOk(gc, candidate) {
  const g = gc && typeof gc === 'object' ? gc : null;
  if (!g || !Number.isFinite(Number(g.lat)) || !Number.isFinite(Number(g.lon))) return false;
  const n = (x) => String(x || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^\p{L}\u3400-\u9fff\u0e00-\u0e7f]+/gu, '');
  const c = n(candidate), m = n(g.name);
  if (!c || !m) return false;
  return m === c || m.includes(c) || c.includes(m) || c.split(/ /)[0] === (m.split(/ /)[0] || m);
}
