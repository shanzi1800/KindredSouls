// ════════════════════════════════════════════════════════════════════
// 🩺 E171 精准瘦身（主公军令 2026-12-15）：灵宠对话提示词「按意图门控 ＋ 感知锁四合一」纯核
//   · 纯函数、零网络、零模型调用；Gemini 主通道与 DeepSeek 兜底共用同一 systemText。
//   · 职责：① e171DetectBlocks —— 按意图决定哪些非日常块本轮注入（日常轮 0–150 Token）；
//           ② e171BuildSpaceLock —— 实时上下文锁 ＋ 时钟同步 ＋ 语种锁 ＋ 今日锚点 合并为一个紧凑块；
//           ③ 情绪共情核心（≤120 Token，仅情绪轮注入）落在 personaVoice 构造器体内（VM 抽取式纪律；e171.emotion === false ⇒ 不注入）；
//           ④ e171BuildSeasonPlaceLock —— 季节/出发地细则（仅生活方式/出行轮注入）；
//           ⑤ e171BuildWeatherLine —— 日常轮一行体感（替代冗长天气长块）。
//   · 常驻规则总纲（身份/物种/外貌/代词/合盘禁词/输出铁律/含蓄引导）在 personaVoice.mjs
//     buildFamiliarChatSystemPrompt 函数体内（VM 抽取式消费者铁律——常量必须留在函数体）。
// ════════════════════════════════════════════════════════════════════
import { E163_L } from '../web/src/lib/e163ChatIntellect.mjs';
import { e164WeatherSummary } from '../web/src/lib/e164WeatherPrompt.mjs';
// 🐾 E171.4（主公军令 2026-12-20）：穿搭严格门控（穿搭名词 ∧ 询问信号同现）—— KS_STYLE 同源协议仅此类意图轮按需注入
import { e1714StyleAsk } from '../web/src/lib/e1714CompanionPolish.mjs';
import { isValidGeoCity } from '../web/src/lib/e1641GeoMemory.mjs'; // 🩹 E188：「当前城市」注入前过地名合法性闸（与读档同源）

export const E171_LANGS = Object.freeze(['zh', 'en', 'fr', 'es', 'th', 'vi']);
const L = (lang) => (E171_LANGS.includes(String(lang || '').toLowerCase().slice(0, 2)) ? String(lang).toLowerCase().slice(0, 2) : 'zh');

/** 预算上限（本地估算口径：CJK ×1 ＋ 泰文 ×0.45 ＋ 其余 ÷4；单测防回弹闸） */
//   军令目标值（*_TARGET）：日轮 ≤3000（目标 2500–2950）、匿名 ≤1800、常驻总纲 ≤1200、时空锁 ≤220。
//   防回弹闸（*_MAX）锁在当前实测水位：逐字保留的合规护栏/代词红线/含蓄引导等 100% 资产使日轮/匿名仍高于目标值，
//   差距在 E171 战报如实呈报；本闸只防回弹，不虚报达标。
export const E171_BUDGET = Object.freeze({
  DAILY_TARGET: 3000, DAILY_MIN: 2500, ANON_TARGET: 1800, CHARTER_TARGET: 1200,
  DAILY_MAX: 3320, ANON_MAX: 2400, CHARTER_MAX: 1350, // 🩹 E188：时态核对 / 本命星盘 / 去书面腔三条短规则入锁后按实测最小上调（日轮 3298 · 总纲 1330 · 时空锁 303）；匿名上限不变
  EMOTION_CORE_MAX: 120, SPACE_LOCK_MAX: 315, ONDEMAND_DAILY_MAX: 150,
});

export function e171TokenEstimate(s) {
  const str = typeof s === 'string' ? s : '';
  const cjk = (str.match(/[\u4e00-\u9fff\u3040-\u30ff\uac00-\ud7af]/g) || []).length;
  const thai = (str.match(/[\u0e00-\u0e7f]/g) || []).length;
  return Math.ceil(cjk + thai * 0.45 + (str.length - cjk - thai) / 4);
}

/* ─────────────── ① 意图门控 ─────────────── */
const LIFESTYLE_RE = {
  zh: /穿搭|穿什么|怎么穿|衣服|着装|配色|搭配|居家|香氛|香水|香薰|蜡烛|饮品|喝点什么|喝什么|下午茶|咖啡|花艺|插花|软装|家具|布置|仪式感|生活美学|床品|好物/,
  en: /\b(?:outfit|what to wear|should i wear|how to dress|wardrobe|styling|home decor|candle|diffuser|perfume|fragrance|coffee|afternoon tea|flowers|vase|furniture|cozy|living room|bedroom|aesthetic|ritual)\b/i,
  fr: /\b(?:tenue|quoi porter|s'habiller|décoration|intérieur|bougie|parfum|café|thé|boisson|fleurs|canapé|esthétique|cocon)\b/i,
  es: /\b(?:outfit|qué ponerme|ropa|decoración|vela|perfume|aroma|café|té|bebida|flores|sofá|estética|acogedor)\b/i,
  th: /เสื้อผ้า|แต่งตัว|ใส่อะไรดี|ของตกแต่ง|เทียนหอม|น้ำหอม|กาแฟ|ชา|เครื่องดื่ม|ดอกไม้|เฟอร์นิเจอร์|บรรยากาศ/,
  vi: /\b(?:trang phục|mặc gì|trang trí|nến|nước hoa|cà phê|trà|đồ uống|hoa|nội thất|thẩm mỹ|ấm cúng)\b/i,
};
const WEATHER_RE = {
  zh: /天气|气温|温度|几度|多少度|下雨|会雨|带伞|冷不冷|热不热|降温|户外|出去走走|跑步|散步|forecast|weather/i,
  en: /\b(?:weather|temperature|degrees?|rain|umbrella|forecast|chilly|freezing|hot today|outdoor|jog|walk outside)\b/i,
  fr: /\b(?:météo|température|degrés|pleut|pluie|parapluie|froid|chaud|dehors|promenade)\b/i,
  es: /\b(?:tiempo|clima|temperatura|grados|llueve|lluvia|paraguas|frío|calor|afuera|paseo)\b/i,
  th: /อากาศ|อุณหภูมิ|กี่องศา|ฝน|ร้อน|หนาว|ออกไปข้างนอก|เดินเล่น/,
  vi: /\b(?:thời tiết|nhiệt độ|mấy độ|mưa|dù|lạnh|nóng|ra ngoài|đi bộ)\b/i,
};
const CRAFT_RE = {
  zh: /校准|仪式|能量建议|打卡|早安|晚安|今日节奏|黄金时段|吉时|今日指引|吃什么|二选一|怎么回(他|她)|帮我回|回复(他|她)/,
  en: /\b(?:calibrat|ritual|energy|check-?in|good morning|good night|today'?s rhythm|golden hour|what to eat|which one|reply for me|help me (?:reply|respond))\b/i,
  fr: /\b(?:calibrage|rituel|énergie|pointage|bonjour|bonne nuit|rythme du jour|quoi manger|lequel|répondre à sa place)\b/i,
  es: /\b(?:calibrac|ritual|energía|registro|buenos días|buenas noches|ritmo del día|qué comer|cuál|responder por mí)\b/i,
  th: /ปรับจิตใจ|พิธี|พลังงาน|เช็คอิน|อรุณสวัสดิ์|รับพระอาทิตย์|รำลึกสวัสดิ์|จังหวะวันนี้|กินอะไรดี|ตอบแทน/i,
  vi: /\b(?:hiệu chỉnh|nghi thức|năng lượng|check-?in|chào buổi sáng|chúc ngủ ngon|nhịp hôm nay|ăn gì|trả lời giúp)\b/i,
};
const TRAVEL_RE = {
  zh: /出行|出游|自驾|周末去|去哪(?:里|儿)?(?:玩|逛)|路线|路书|旅行|旅游|行程|车程|目的地|一日游|两天一夜|短途/,
  en: /\b(?:trip|getaway|route|itinerary|travel|road ?trip|destination|where to go|drive to)\b/i,
  fr: /\b(?:escapade|itinéraire|voyage|destination|road ?trip|en voiture)\b/i,
  es: /\b(?:escapada|ruta|viaje|destino|road ?trip|en coche)\b/i,
  th: /เที่ยว|ทริป|เส้นทาง|路线|เดินทาง|ไปเที่ยวไหน/,
  vi: /\b(?:du lịch|lộ trình|đi đâu|chuyến đi|điểm đến|road ?trip)\b/i,
};
const TAROT_RE = /塔罗|抽牌|今日牌|牌面|底牌|流日牌|金卡|tarot|\bcard\b|\bdraw\b|牌意|正位|逆位|ไพ่|bài tarot|lá bài|\btirage\b/i;

/**
 * 按意图门控：返回本轮应注入的非日常块开关。
 * @param {string} text 末条用户消息
 * @param {string} lang
 * @param {{ intent?: string|null, activeMood?: string|null, emotionSignal?: string|null, deepEmotion?: boolean, dualTarot?: boolean, travelText?: boolean, travelAsk?: boolean, routeAsk?: boolean, dailyCalibration?: boolean, roadtripContinue?: boolean }} o
 *   intent ＝ e164ClassifyIntent 预判（可选；缺省时情绪/实用仅凭关键词兜底）。
 *   roadtripContinue ＝ E171.4 多轮换线续接裁决（上一轮路书候选待选态 ∧ 本轮换选/追问 ⇒ 强制延续 travel，路书协议继续注入）。
 */
export function e171DetectBlocks(text, lang, o) {
  const s = String(text || '').trim();
  const l = L(lang);
  const x = o || {};
  const intent = String(x.intent || '') || null;
  const travel = !!(x.travelText || x.travelAsk || x.routeAsk || x.roadtripContinue === true || TRAVEL_RE[l].test(s));
  const lifestyle = LIFESTYLE_RE[l].test(s);
  // 🐾 E171.4：穿搭严格门控——仅明确求助穿搭/着装时为 true（KS_STYLE 同源协议块、done 帧 style 仅此类轮次；日常闲聊偶提衣物不触发）
  const styleAsk = e1714StyleAsk(s);
  const weather = WEATHER_RE[l].test(s) || travel || (lifestyle && /穿|着装|outfit|wear|tenue|ropa|เสื้อผ้า|trang phục/i.test(s));
  const dailyCraft = CRAFT_RE[l].test(s) || x.dailyCalibration === true || intent === 'practical_daily' || lifestyle;
  const emotion = intent === 'emotional_support' || !!x.activeMood || !!x.emotionSignal || x.deepEmotion === true;
  const tarot = TAROT_RE.test(s) || x.dualTarot === true;
  // E170.1：深层共情档在场标记透传给构造器（情绪核心仅在该轮追加「时间窗微动作整体关闭」例外行）
  return { travel, lifestyle, weather, dailyCraft, emotion, tarot, deepEmotion: x.deepEmotion === true, styleAsk };
}

/* ─────────────── ② 感知与时间锁 四合一 ─────────────── */
const SPACE = {
  zh: {
    head: '【REALTIME CONTEXT · 时空锁（E171 合并块·唯一时间真值，违反即失败）】',
    now: (date, dp) => `- 当前当地时间：${date} · ${dp}。问时间/日期/星期据此作答，严禁说不知道或用服务器 UTC；「今天/今晚」以此为准。`,
    fwd: (el) => `- 时间只向前：严禁建议已过去的时点${el ? `（今日已过：${el}）` : ''}。`,
    place: (city, season) => `- 当前城市：${city}；季节：${season}（按所在地时区判定）。`,
    region: (r) => (r ? `- 用户物理区域（IP 判定，非精确城市）：${r}。` : ''),
    locale: (name) => `【STRICT_LOCALE_LOCK】回复必须 100% 使用${name}，零外语混排；历史消息里的其他语言只用于理解，绝不跟随。`,
    unknown: '当前当地时间未知：严禁主动报具体钟点或时段，主人问时间只说「以你那边的时间为准」。',
    cityUnknown: '当前城市未知',
  },
  en: {
    head: '[REALTIME CONTEXT · SPACE-TIME LOCK (E171 merged block · single source of time truth, violation = failure)]',
    now: (date, dp) => `- User local time now: ${date} · ${dp}. Any question about time, date or weekday is answered from this line — never say you don\'t know, never use server UTC; "today / tonight" means this.`,
    fwd: (el) => `- Time only moves forward: never suggest a moment that has already passed${el ? ` (already elapsed today: ${el})` : ''}.`,
    place: (city, season) => `- Current city: ${city}; season: ${season} (derived from the local time zone, not the birth place).`,
    region: (r) => (r ? `- Physical region (IP-derived, not an exact city): ${r}.` : ''),
    locale: (name) => `[STRICT_LOCALE_LOCK] Reply 100% in ${name} — pure prose, zero mixed languages; other languages in the history are context only, never follow them.`,
    unknown: 'User local time is unknown: never state a clock time or day part; if asked, say "go by the time where you are".',
    cityUnknown: 'unknown',
  },
  fr: {
    head: '[REALTIME CONTEXT · VERROU ESPACE-TEMPS (bloc fusionné E171 · unique source de temps, violation = échec)]',
    now: (date, dp) => `- Heure locale de l’utilisateur : ${date} · ${dp}. Toute question sur l’heure, la date ou le jour se répond par cette ligne — ne dis jamais que tu ne sais pas, jamais d’UTC serveur ; « aujourd’hui / ce soir » se réfère à cela.`,
    fwd: (el) => `- Le temps n’avance que vers l’avant : ne suggère jamais un moment déjà passé${el ? ` (déjà écoulés aujourd’hui : ${el})` : ''}.`,
    place: (city, season) => `- Ville actuelle : ${city} ; saison : ${season} (déduite du fuseau local, pas du lieu de naissance).`,
    region: (r) => (r ? `- Région physique (déduite de l’IP, pas une ville exacte) : ${r}.` : ''),
    locale: (name) => `[STRICT_LOCALE_LOCK] Réponds 100 % en ${name} — texte entièrement dans cette langue, zéro mélange ; les autres langues de l’historique servent uniquement à comprendre, ne les suis jamais.`,
    unknown: 'Heure locale inconnue : ne cite jamais une heure ni un moment précis ; si on te demande, dis « fie-toi à l’heure chez toi ».',
    cityUnknown: 'inconnue',
  },
  es: {
    head: '[REALTIME CONTEXT · CANDADO ESPACIO-TEMPORAL (bloque fusionado E171 · única fuente de tiempo, violación = fallo)]',
    now: (date, dp) => `- Hora local del usuario: ${date} · ${dp}. Cualquier pregunta sobre hora, fecha o día se responde con esta línea; nunca digas que no sabes ni uses la UTC del servidor; «hoy / esta noche» se refiere a esto.`,
    fwd: (el) => `- El tiempo solo avanza: nunca sugieras un momento ya pasado${el ? ` (ya transcurridos hoy: ${el})` : ''}.`,
    place: (city, season) => `- Ciudad actual: ${city}; temporada: ${season} (deducida de la zona horaria local, no del lugar de nacimiento).`,
    region: (r) => (r ? `- Región física (deducida de la IP, no es una ciudad exacta): ${r}.` : ''),
    locale: (name) => `[STRICT_LOCALE_LOCK] Responde 100 % en ${name}: texto íntegro en esa lengua, cero mezcla de idiomas; los otros idiomas del historial solo sirven para entender, nunca los sigas.`,
    unknown: 'Hora local desconocida: nunca menciones una hora ni un momento concreto; si te preguntan, di «guíate por la hora de tu lugar».',
    cityUnknown: 'desconocida',
  },
  th: {
    head: '[REALTIME CONTEXT · ล็อกเวลาและสถานที่ (บล็อกรวม E171 · แหล่งข้อมูลเวลาเดียว ผิด = ล้มเหลว)]',
    now: (date, dp) => `- เวลาท้องถิ่นของผู้ใช้ตอนนี้: ${date} · ${dp} คำถามเรื่องเวลา วันที่ หรือวันใด ให้ตอบตามบรรทัดนี้เท่านั้น ห้ามบอกว่าไม่รู้หรือใช้เวลา UTC ของเซิร์ฟเวอร์ «วันนี้/คืนนี้» หมายถึงเวลานี้`,
    fwd: (el) => `- เวลาเดินหน้าเท่านั้น: ห้ามแนะนำช่วงเวลาที่ผ่านไปแล้ว${el ? ` (ช่วงที่ผ่านวันนี้: ${el})` : ''}`,
    place: (city, season) => `- เมืองปัจจุบัน: ${city} ฤดูกาล: ${season} (คำนวณจากเขตเวลาท้องถิ่น ไม่ใช่สถานที่เกิด)`,
    region: (r) => (r ? `- ภูมิภาคที่ผู้ใช้อยู่ (ประเมินจาก IP ไม่ใช่เมืองที่แน่นอน): ${r}` : ''),
    locale: (name) => `[STRICT_LOCALE_LOCK] ต้องตอบ 100% เป็น${name} เนื้อความล้วน ห้ามปนภาษาอื่น ภาษาอื่นในประวัติใช้เพื่อเข้าใจเท่านั้น ห้ามเอนตาม`,
    unknown: 'ไม่ทราบเวลาท้องถิ่นของผู้ใช้ ห้ามบอกเวลาหรือช่วงเวลา ถ้าถูกถามให้ตอบว่า «ใช้เวลาตามที่ผู้ใช้อยู่»',
    cityUnknown: 'ไม่ทราบ',
  },
  vi: {
    head: '[REALTIME CONTEXT · KHÓA KHÔNG GIAN–THỜI GIAN (khối gộp E171 · nguồn thời gian duy nhất, vi phạm = lỗi)]',
    now: (date, dp) => `- Giờ địa phương của người dùng: ${date} · ${dp}. Mọi câu hỏi về giờ, ngày, thứ được trả lời theo dòng này; tuyệt đối không nói không biết hoặc dùng UTC máy chủ; "hôm nay / tối nay" tính theo đây.`,
    fwd: (el) => `- Thời gian chỉ tiến về trước: không gợi ý thời điểm đã qua${el ? ` (đã qua hôm nay: ${el})` : ''}.`,
    place: (city, season) => `- Thành phố hiện tại: ${city}; mùa: ${season} (suy từ múi giờ địa phương, không phải nơi sinh).`,
    region: (r) => (r ? `- Khu vực thực tế (suy từ IP, không phải thành phố chính xác): ${r}.` : ''),
    locale: (name) => `[STRICT_LOCALE_LOCK] Trả lời 100% bằng ${name}: toàn văn một ngôn ngữ, không trộn; các ngôn ngữ khác trong lịch sử chỉ dùng để hiểu, tuyệt đối không đi theo.`,
    unknown: 'Không rõ giờ địa phương: không nêu giờ hay khung giờ cụ thể; nếu được hỏi, hãy nói "dựa theo giờ nơi bạn đang ở".',
    cityUnknown: 'không rõ',
  },
};
const E171_LANG_NAME = Object.freeze({ zh: '简体中文', en: 'English', fr: 'français', es: 'español', th: 'ภาษาไทย', vi: 'Tiếng Việt' });
const REGION_NAMES = Object.freeze({ CN: 'CN', AU: 'AU', EU: 'EU', NA: 'NA', SEA: 'SEA', JP: 'JP' });

/**
 * 感知与时间锁四合一：实时上下文锁（E163）＋ 终端时钟同步（E142）＋ 语种锁头（E163 刀七）＋ 今日锚点（E165）。
 * @param {string} lang
 * @param {{ rt?: object|null, geoZone?: string|null, anchor?: string }} o  rt ＝ e163ResolveRealtime 终值；anchor ＝ e165TodayAnchor 原串（可选）
 */
/* 今日锚点尾句（E165 六语「若问起日期/节日/月相据此作答、不要说不知道」）与基础锁 now 行语义重复 ⇒ 注入前剥离（web/src 只读不改，剥离在服务端纯函数内完成） */
const ANCHOR_TAILS = [
  '若对方问起今天的日期、节日或月相，直接据此作答，不要说不知道。',
  'If asked about today\'s date, festival or moon phase, answer from this line directly.',
  'Si on te demande la date, la fête ou la phase de lune du jour, réponds d’après cette ligne.',
  'Si te preguntan por la fecha, la fiesta o la fase lunar de hoy, responde según esta línea.',
  'หากถูกถามถึงวันที่ เทศกาล หรือข้างขึ้นข้างแรมของวันนี้ ให้ตอบตามบรรทัดนี้',
  'Nếu được hỏi về ngày, lễ hội hay mặt trăng hôm nay, hãy trả lời theo dòng này.',
];
export function e171TrimAnchor(anchor) {
  let a = String(anchor || '').trim();
  for (const t of ANCHOR_TAILS) if (a.endsWith(t)) a = a.slice(0, a.length - t.length).trimEnd();
  return a;
}

/** 🩹 E188：时态核对（六语；紧随「时间只向前」）——已完成事件按既成事实接话，严禁错祝出行或当成正在发生 */
const E188_TENSE = { zh: '- 时态核对：主人说的「昨天 / 刚才 / 已经去过」是既成事实，自然接话；严禁对已完成的行程再做出行叮嘱，或当成正在发生。', en: '- Tense check: when the owner mentions something already done (yesterday / last week / just now / already went), reply to it as a settled fact; never send them off again as if still on the way, nor treat it as still happening.', fr: '- Concordance des temps : quand le maître évoque un fait déjà accompli (hier / la semaine dernière / à l’instant / déjà fait), répondez-y comme à un fait établi ; ne le raccompagnez pas une nouvelle fois comme s’il partait encore, ni ne le traitez comme en cours.', es: '- Concordancia temporal: cuando el amo menciona algo ya hecho (ayer / la semana pasada / recién / ya fui), respóndelo como hecho consumado; no lo despidas otra vez como si aún fuera a salir, ni lo trates como algo en curso.', th: '- ตรวจกาลเวลา: เมื่อเจ้านายพูดถึงเรื่องที่เกิดขึ้นแล้ว (เมื่อวาน / สัปดาห์ที่แล้ว / เมื่อกี้ / ไปมาแล้ว) ให้รับคำอย่างเป็นเรื่องที่เกิดไปแล้ว ห้ามกล่าวคำอวยพระหว่างเดินทางอีกครั้ง หรือเข้าใจว่ากำลังเกิดขึ้น', vi: '- Kiểm tra thì: khi chủ nhân nhắc đến việc đã hoàn tất (hôm qua / tuần trước / vừa rồi / đã đi rồi), hãy đáp như một sự việc đã xong; tuyệt đối không chúc "đi đường cẩn thận" hay coi là đang diễn ra.' };
/** 🩹 E188：本命星盘表述（六语）——本命太阳/月亮/宫位特质直说特质本身，严禁加易混为流日行运的时间前缀 */
const E188_NATAL = { zh: '- 本命星盘：说本命太阳 / 月亮 / 宫位特质时直说特质，严禁加「今天你…」等易混为流日行运的时间前缀。', en: '- Natal chart: when mentioning natal Sun / Moon / house traits, state the trait itself; never prefix them with "today your Moon…" or anything that reads as a transit.', fr: '- Thème natal : quand vous évoquez les traits du Soleil / de la Lune / des maisons natals, énoncez le trait lui-même ; ne le préfixez jamais d’« aujourd’hui ta Lune… » ni de ce qui évoque un transit.', es: '- Carta natal: al mencionar rasgos del Sol / la Luna / las casas natales, enuncia el rasgo en sí; nunca lo precedas de «hoy tu Luna…» ni de nada que suene a tránsito.', th: '- ดวงชะตาแรกเกิด: เมื่อกล่าวถึงคุณสมบัติของดวงอาทิตย์ / ดวงจันทร์ / บ้านในแผนเกิด ให้กล่าวถึงคุณสมบัตินั้นตรง ๆ ห้ามนำหน้าด้วย «วันนี้ดวงจันทร์ของคุณ…» หรือถ้อยคำที่ฟังเหมือนดาวเคราะห์ผ่าน', vi: '- Bản đồ sao sinh: khi nhắc đến đặc điểm Mặt Trời / Mặt Trăng / cung nhà lúc sinh, hãy nêu thẳng đặc điểm đó; tuyệt đối không thêm tiền tố "hôm nay Mặt Trăng của bạn…" hay bất kỳ từ ngữ nào dễ lầm là vận ngày.' };

export function e171BuildSpaceLock(lang, o) {
  const l = L(lang);
  const T = SPACE[l];
  const x = o || {};
  const rt = x.rt || null;
  const lines = [T.head];
  if (!rt) {
    lines.push(`- ${T.unknown}`);
  } else {
    const LL = E163_L[l] || E163_L.zh;
    const wd = (LL.weekday && LL.weekday[rt.weekday]) || '';
    const dp = (LL.daypart && LL.daypart[rt.dayPart]) || '';
    const elapsed = Array.isArray(rt.elapsed) ? rt.elapsed.map((k) => (LL.daypart && LL.daypart[k]) || '').filter(Boolean) : [];
    const date = (l === 'zh') ? `${rt.dateISO}（${wd}）${rt.hm}` : `${rt.dateISO} (${wd}) ${rt.hm}`;
    lines.push(T.now(date, dp));
    lines.push(T.fwd(elapsed.join(l === 'zh' ? '、' : ', ')));
    lines.push(E188_TENSE[l] || E188_TENSE.en, E188_NATAL[l] || E188_NATAL.en); // 🩹 E188：时态核对 × 本命星盘不加时间前缀（紧邻「时间只向前」）
    const season = x.seasonLabel || '';
    lines.push(T.place((rt.city && isValidGeoCity(rt.city)) ? rt.city : T.cityUnknown, season || T.cityUnknown)); // 🩹 E188：脏城市值（「款慢」类）一律按未知处理
    // 🩺 E171：物理区域行不再进基础锁（生活方式/出行轮由 E126 地理实体块自带区域说明）
  }
  if (typeof x.anchor === 'string' && x.anchor.trim()) lines.push(e171TrimAnchor(x.anchor));
  lines.push(T.locale(E171_LANG_NAME[l]));
  return lines.filter(Boolean).join('\n');
}


/* ─────────────── ④ 季节/出发地细则（仅生活方式/出行轮） ─────────────── */
const SEASON = {
  zh: (season, w, s, cityKnown) => `- 季节与出发地细则：饮食、饮品、穿搭、出行必须契合「${season}」${w ? '——冬季严禁冷泡茶、冰饮、生冷与单薄棉麻短袖等反季建议；' : ''}${s ? '——夏季才可提清润、冷泡与轻薄透气；' : ''}除非主人明确性别或穿搭偏好，衣着建议须性别中性。当前城市不等于出生地；推荐去处前先核对出发地${cityKnown ? '' : '（出发地未知 ⇒ 先用一句自然的话确认城市与车程，再给去处，严禁盲推千里之外）'}；只描述款式＋颜色＋面料，严禁任何商业品牌。`,
  en: (season, w, s, cityKnown) => `- Season & departure detail: food, drinks, outfits and outings must fit "${season}"${w ? ' — in winter never suggest cold-brew tea, iced drinks, raw light meals or thin linen/short sleeves; ' : ''}${s ? ' — only in summer suggest cooling drinks or light breathable fabrics; ' : ''}unless the user stated a gender or style preference, outfit advice stays gender-neutral. The current city is not the birth place; confirm the departure point before naming a destination${cityKnown ? '' : ' (departure unknown => first ask the city and acceptable driving radius in one natural line, never pitch a far-away place)'}; describe silhouette + color + fabric only, never a brand name.`,
  fr: (season, w, s, cityKnown) => `- Détail saison & départ : nourriture, boissons, tenues et sorties doivent correspondre à « ${season} »${w ? ' — en hiver, jamais de thé froid, boissons glacées, repas crus légers ni lin fin / manches courtes ; ' : ''}${s ? ' — seulement en été proposer boissons fraîches ou tissus légers ; ' : ''}sauf préférence de genre ou de style exprimée, les conseils vestimentaires restent neutres. La ville actuelle n’est pas le lieu de naissance ; confirme le point de départ avant de citer une destination${cityKnown ? '' : ' (départ inconnu => demande d’abord la ville et le rayon accepté en une phrase naturelle, jamais un lieu lointain)'} ; coupe + couleur + matière uniquement, jamais de marque.`,
  es: (season, w, s, cityKnown) => `- Detalle de temporada y salida: comida, bebidas, ropa y salidas deben encajar con «${season}»${w ? ' — en invierno nunca sugieras té frío, bebidas heladas, comidas crudas ni lino fino / manga corta; ' : ''}${s ? ' — solo en verano sugiere bebidas frescas o telas ligeras; ' : ''}salvo preferencia de género o estilo declarada, el consejo de ropa es de género neutro. La ciudad actual no es el lugar de nacimiento; confirma el punto de salida antes de nombrar un destino${cityKnown ? '' : ' (salida desconocida => pregunta primero la ciudad y el radio aceptable en una frase natural, nunca un lugar lejano)'}; silueta + color + tela, nunca marcas.`,
  th: (season, w, s, cityKnown) => `- รายละเอียดฤดูกาลและจุดเริ่มต้น: อาหาร เครื่องดื่ม เสื้อผ้า และการเดินทางต้องเข้ากับ «${season}»${w ? ' ห้ามแนะนำชาเย็น เครื่องดื่มเย็น อาหารดิบ หรือผ้าบางในฤดูหนาว ' : ''}${s ? ' ฤดูร้อนจึงเสนอเครื่องดื่มเย็นหรือผ้าโปร่งเท่านั้น ' : ''}เว้นแต่ผู้ใช้บอกเพศหรือสไตล์ที่ชอบ คำแนะนำเสื้อผ้าต้องเป็นกลาง เมืองปัจจุบันไม่ใช่สถานที่เกิด ต้องยืนยันจุดเริ่มต้นก่อนแนะนำสถานที่${cityKnown ? '' : ' (ไม่ทราบจุดเริ่มต้น ให้ถามเมืองและระยะทางที่รับได้ก่อนในหนึ่งประโยค ห้ามเสนอสถานที่ไกลๆ)'} บอกเฉพาะแบบ สี และผ้า ห้ามระบุแบรนด์`,
  vi: (season, w, s, cityKnown) => `- Chi tiết mùa và điểm đi: đồ ăn, đồ uống, trang phục và chuyến đi phải hợp với «${season}»${w ? ' — mùa đông không gợi ý trà lạnh, đồ uống đá, món sống lạnh hay vải lanh mỏng; ' : ''}${s ? ' — chỉ mùa hè mới gợi ý đồ uống mát hoặc vải mỏng thoáng; ' : ''}trừ khi người dùng nói rõ giới tính hoặc phong cách, lời khuyên trang phục phải trung tính. Thành phố hiện tại không phải nơi sinh; xác nhận điểm đi trước khi nêu điểm đến${cityKnown ? '' : ' (chưa rõ điểm đi => hỏi thành phố và quãng đường chấp nhận được bằng một câu tự nhiên, không gợi ý nơi xa)'}; chỉ mô tả kiểu dáng + màu + chất liệu, không nhắc thương hiệu.`,
};
/**
 * @param {string} lang
 * @param {{ seasonLabel?: string, season?: 'winter'|'summer'|string|null, cityKnown?: boolean }} o
 */
export function e171BuildSeasonPlaceLock(lang, o) {
  const x = o || {};
  const s = String(x.seasonLabel || '');
  if (!s) return '';
  return SEASON[L(lang)](s, x.season === 'winter', x.season === 'summer', !!x.cityKnown);
}

/* ─────────────── ⑤ 日常轮一行体感 ─────────────── */
const WX_LINE = {
  zh: (city, summary) => `【环境体感】${city} ${summary}。`,
  en: (city, summary) => `[Ambient] ${city}: ${summary}.`,
  fr: (city, summary) => `[Ambiance] ${city} : ${summary}.`,
  es: (city, summary) => `[Ambiente] ${city}: ${summary}.`,
  th: (city, summary) => `[บรรยากาศ] ${city} ${summary}`,
  vi: (city, summary) => `[Khí tượng] ${city}: ${summary}.`,
};
/** 日常轮：城市 ＋ 一行天气摘要（天气数据缺席 ⇒ 只给城市） */
export function e171BuildWeatherLine(lang, { city, weather } = {}) {
  const c = typeof city === 'string' && city.trim() ? city.trim().slice(0, 40) : '';
  const sum = weather ? e164WeatherSummary(weather, lang) : '';
  if (!c && !sum) return '';
  return WX_LINE[L(lang)](c || '—', sum);
}

/* ─────────────── ⑥ 角色声纹卡（E164.1 四维卡瘦身版：只留四维行） ─────────────── */
/**
 * @param {string} lang
 * @param {string} mode
 * @param {{ roles: Record<string, {name: string, d: string[]}>, dims: string[] }} pack e1641Pack(lang)
 */
export function e171BuildVoiceCard(lang, mode, pack) {
  const p = pack;
  if (!p || !p.roles) return '';
  const role = p.roles[mode] || p.roles.girlfriend;
  // 🩺 E171：声纹卡内的句数口径（「2–3 句」等）与输出铁律「2~4 句」打架 ⇒ 剥离句数分句，篇幅规则归一于输出铁律（其余纪律原样保留）
  const stripCount = (line) => String(line || '').replace(/^\s*2\s*[–-]\s*[234]\s*(?:句|sentences|phrases|frases|ประโยค|câu)[^，,；;。]*[，,；;]\s*/, '');
  return `【角色声纹卡 · ${role.name}】\n` + role.d.map((line, i) => `- ${p.dims[i]}：${stripCount(line)}`).join('\n');
}

export default {
  E171_LANGS, E171_BUDGET, e171TokenEstimate, e171DetectBlocks,
  e171BuildSpaceLock, e171TrimAnchor, e171BuildSeasonPlaceLock, e171BuildWeatherLine, e171BuildVoiceCard,
};
