// ════════════════════════════════════════════════════════════════════
// 🐾 E171.4 灵宠交互质感精修（主公军令 2026-12-20）纯核
//   ① 多轮自驾换线续接：上一条助手消息「路书候选待选态」回看 ＋ 六语换选/否决/追问语义 ＋ 避重名单
//   ② 气场穿搭灵感笺动态同源：<!--KS_STYLE:{...}--> 隐藏 JSON 协议（解析 / 校验 / 季节分桶兜底）
//   ③ 裸 Markdown 清洗：完整文本版（纯函数三遍）＋ 跨分片流式过滤器（稳定前缀出流；** / __ / 行首 # / 反引号）
//   ④ 隐藏标签流式过滤：<!--KS_ROUTES:[...]--> / <!--KS_STYLE:{...}--> 先抽取剥离，再清洗可见正文
//   · 纯函数、零网络、零模型调用；companion/routes.mjs（服务端）与 FamiliarChatSheet（前端）共用同一真源。
//   · 🔴 预算红线：本核产出的协议指令只经意图门控按需注入（roadtrip / outfit 轮），常驻总纲零增字。
// ════════════════════════════════════════════════════════════════════
import { e164ExtractRouteCandidates, e164IsTravelText, e164Locale, stripProtocol } from './e164CompanionIntellect.mjs';
import { e163ClimateOfTimezone, e163SeasonOf, e163DayPartOf } from './e163ChatIntellect.mjs';

export const E1714_LANGS = Object.freeze(['zh', 'en', 'fr', 'es', 'th', 'vi']);
const L = (lang) => (E1714_LANGS.includes(String(lang || '').toLowerCase().slice(0, 2)) ? String(lang).toLowerCase().slice(0, 2) : 'zh');

/* ═══════════════ ① 换线续接 ═══════════════ */

/** 第 3 颗轻量胶囊「换两条别的线路」六语文案（label＝胶囊文案；msg＝点击自动发送的换线追问）——军令对照表逐字录入 */
export const E1714_REROUTE = Object.freeze({
  zh: Object.freeze({ label: '换两条别的线路', msg: '这两条先跳过，换两条不同方向的新线路看看' }),
  en: Object.freeze({ label: 'Suggest 2 other routes', msg: 'Skip those two and suggest 2 different routes' }),
  fr: Object.freeze({ label: '2 autres itinéraires', msg: 'Passons ces deux-là, propose-moi 2 autres itinéraires différents' }),
  es: Object.freeze({ label: 'Proponer otras 2 rutas', msg: 'Saltemos esas dos y sugiéreme 2 rutas diferentes' }),
  th: Object.freeze({ label: 'แนะนำอีก 2 เส้นทาง', msg: 'ข้ามสองเส้นทางนี้ไปก่อน ขอแนะนำอีก 2 เส้นทางใหม่ที่ต่างออกไปหน่อย' }),
  vi: Object.freeze({ label: 'Gợi ý 2 cung đường khác', msg: 'Bỏ qua hai cung đường này nhé, gợi ý giúp mình 2 tuyến mới khác hướng' }),
});

/** 换线胶囊文案取值（坏语种 ⇒ zh 兜底） */
export function e1714RerouteCopy(lang) {
  return E1714_REROUTE[L(lang)];
}

/** 拉丁词边界（带重音字母不是 \w ⇒ 不能用 \b；改为 ASCII 字母前后_lookaround） */
const lat = (alts) => `(?<![A-Za-z])(?:${alts})(?![A-Za-z])`;

/** 换选 / 否决语义（六语；仅在前一轮处于「路书候选待选态」或近两轮聊出行时启用，宁窄勿宽） */
const REROUTE_ASK = Object.freeze({
  zh: /都去过|去过了|去过(?:了|啦|啊|了呀)|不想去|不想(?:选|要|去)|不要(?:这|那)?(?:两|2|二)?(?:条|个|处|地方)|换(?:一|几|2|两|二|个|些|条)?(?:别的|其他|另外|不同|新|几个|两条|2条|一条|个方向|方向|思路|一批)|再来(?:两|几|2)?(?:条|个)|再推荐|再(?:给|说|来)(?:几|两|2|其他|别的)|太远|有点远|太近了?|没意思|不感兴趣|不方便|人太多|不好玩|别的(?:线路|路线|地方|去处|方向)|其他(?:线路|路线|地方|去处|方向)|另外(?:推荐|来|给|有)|新(?:线路|路线|地方|去处)|还有(?:没有|啥|什么|哪些|别的)/,
  en: new RegExp(lat('been (?:there|to (?:both|them|those))|already (?:been|visited|seen|done)|have (?:been|visited|seen) (?:both|them|those)|skip|others?|another|else|different|more|new|alternatives?|instead|too far|too close|not (?:interested|keen|for me|my thing)|boring|crowded|any (?:other|more|new)|change|swap|somewhere else'), 'i'),
  fr: new RegExp(lat('déjà|passons|zappons|autres?|autrement|plutôt|trop (?:loin|proche)|changes?|nouveaux|nouvelle?s?|différent\\w*|plusieurs|encore|connais déjà|déjà fait|déjà vu|autre part'), 'i'),
  es: new RegExp(lat('ya (?:fui|he ido|conozco|estuve|visité)|saltemos|otras?|otra vez|cambia\\w*|nuev\\w+|diferentes|distint\\w+|muy lejos|muy cerca|aburrid\\w+|alternativ\\w*|otro lado|de otro modo'), 'i'),
  th: /ไปแล้ว|เคยไป|ไปมาแล้ว|ข้าม|ไม่เอา|ไม่ไป|ไม่ชอบ|เบื่อ|ไกลไป|ใกล้ไป|คนเยอะ|น่าเบื่อ|เส้นอื่น|ที่อื่น|ทางอื่น|เปลี่ยน|ที่เที่ยวอื่น|สถานที่อื่น|แนะนำอีก|เพิ่มเติมอีก|ไปที่อื่น|ใหม่(?:\s|เส้น|ที่|$)/,
  vi: new RegExp(lat('rồi|chán|bỏ qua|khác|thay đổi|đổi|mới|xa quá|gần quá|đông người|nhàm|lộ trình khác|tuyến khác|đi chỗ khác|nơi khác|gợi ý thêm|nữa|đi nơi khác'), 'i'),
});
/** 追问语义（比选期针对候选线路的提问；六语——须指代候选/线路，泛问近况不算） */
const FOLLOWUP_ASK = Object.freeze({
  zh: /(?:第[一二三1-3两]?[条个处]|这两?[条个]|那[一]?[条个]|哪[条个]|(?:两|2|三)条(?:都|分别|各)?|(?:线路|路线|地方|去处))(?:都)?(?:怎么样|远吗|多远|多久|车程|要多久|好玩吗|好玩不|人多吗|贵吗|顺路吗|哪个更|哪条更|更(?:近|好|值|好玩)|有什么(?:好|好玩|特别)|区别|对比|分别|介绍(?:一下|下)|说说|详细)/,
  en: new RegExp(lat('how (?:far|long|close|busy|crowded|expensive|is (?:the|this|that) (?:drive|route|trip))|which (?:one|route|is (?:better|closer|nicer|more scenic))|(?:difference|closer|better) between|tell me more (?:about|on)|more (?:about|details on)|(?:the )?(?:first|second|both|two|options?)(?: (?:one|route|option))?[^.!?\\n]{0,24}(?:difference|closer|better|more scenic|farther|longer)'), 'i'),
  fr: new RegExp(lat('loin|durée|temps|frais|différence|lequel|laquelle|plus (?:proche|beau|sympa|intéressant)|détails|parle-moi|dis-moi en plus'), 'i'),
  es: new RegExp(lat('lejos|dura|tarda|cuesta|diferencia|cuál|más (?:cerca|bonito|bonita|interesante)|detalles|cuéntame|más sobre'), 'i'),
  th: /ไกลไหม|กี่โมง|นานไหม|กี่กิโล|คนเยอะไหม|แพงไหม|เส้นไหน|ที่ไหนดี|ต่างกัน|เทียบ|เล่าให้ฟัง|รายละเอียด|น่าสนใจไหม/,
  vi: new RegExp(lat('xa không|bao xa|bao lâu|mất bao nhiêu|đông không|đắt không|tuyến nào|thời gian nào|khác nhau|so sánh|kể thêm|chi tiết'), 'i'),
});

/** 用户本轮是否表达换选 / 否决（六语） */
export function e1714IsRerouteAsk(text, lang) {
  const s = String(text || '').trim();
  if (!s || s.length > 600) return false;
  return REROUTE_ASK[L(lang)].test(s);
}
/** 用户本轮是否在追问上一轮候选（六语） */
export function e1714IsFollowUpAsk(text, lang) {
  const s = String(text || '').trim();
  if (!s || s.length > 600) return false;
  return FOLLOWUP_ASK[L(lang)].test(s);
}

/* ── 候选线路名抽取（E164 书名号/编号行 ＋ 拉丁引号名补充；fail-closed 抽不到 ⇒ []） ── */
const QUOTED_EXTRA_RE = /["“«『《]([^"”»』》\n]{2,24})["”»』》]/g;
const GENERIC_NAME_RE = /^(?:路线|线路|方案|选项|去处|地方|行程|之旅|route|option|itinerary|idea|plan|itinéraire|option|ruta|opción|เส้นทาง|ตัวเลือก|ที่เที่ยว|tuyến|lựa chọn|phương án)\s*[一二三四五六1-6]?$/i;
function cleanName(raw) {
  let s = String(raw == null ? '' : raw).replace(/[*_#>`]/g, '').trim();
  if (!s || s.length < 2 || s.length > 24) return '';
  if (/[。.!！?？;；:：]/.test(s)) return '';
  if (GENERIC_NAME_RE.test(s)) return '';
  const words = s.split(/\s+/);
  if (words.length > 6) return '';
  return s;
}
function pushUnique(list, v) {
  const low = String(v || '').toLowerCase();
  if (!low) return list;
  if (!list.some((x) => x.toLowerCase() === low)) list.push(v);
  return list;
}
/** 文本内候选线路名（E164 抽取 ＋ 引号名补充；去重 ≤5） */
export function e1714CandidatesOf(text) {
  const s = String(text || '');
  if (!s.trim()) return [];
  const base = e164ExtractRouteCandidates(s);
  if (base.length >= 2) return base;
  const extra = [];
  let m;
  QUOTED_EXTRA_RE.lastIndex = 0;
  while ((m = QUOTED_EXTRA_RE.exec(s)) && extra.length < 8) {
    const c = cleanName(m[1]);
    if (c) pushUnique(extra, c);
  }
  return extra.length >= 2 ? extra.slice(0, 5) : base;
}

/** 避重名单：最近 n 条助手消息里已推荐过的线路名（去重 ≤8；空 ⇒ []） */
export function e1714AvoidList(history, n) {
  const asst = (Array.isArray(history) ? history : [])
    .filter((x) => x && x.role === 'assistant' && typeof x.content === 'string')
    .slice(-(Number(n) > 0 ? Number(n) : 6));
  const out = [];
  for (const msg of asst) {
    for (const c of e1714CandidatesOf(msg.content)) pushUnique(out, c);
  }
  return out.slice(0, 8);
}

/**
 * 多轮路书上下文裁决（治本：意图继承）。
 * @param {{ userText: string, lang?: string, history?: Array<{role:string, content:string}> }} p
 *   history ＝最近对话（含本轮 user 消息为末条，与服务端 _e1641History 同口径）
 * @returns {{ pending: boolean, reroute: boolean, followUp: boolean, recentTravel: boolean,
 *            continue: boolean, mode: 'reroute'|'followup'|null, avoid: string[] }}
 */
export function e1714RoadtripContext(p) {
  const o = p || {};
  const text = String(o.userText || '').trim();
  const lang = L(o.lang);
  const hist = (Array.isArray(o.history) ? o.history : [])
    .filter((x) => x && (x.role === 'user' || x.role === 'assistant') && typeof x.content === 'string');
  const prevA = [...hist].reverse().find((x) => x.role === 'assistant');
  const prevCands = prevA ? e1714CandidatesOf(prevA.content) : [];
  const pending = prevCands.length >= 2; // 「路书候选待选态」
  const reroute = e1714IsRerouteAsk(text, lang);
  const followUp = e1714IsFollowUpAsk(text, lang);
  const priorUsers = hist.filter((x) => x.role === 'user').slice(0, -1).slice(-2);
  const recentTravel = prevCands.length >= 1 || priorUsers.some((x) => e164IsTravelText(x.content, lang));
  // ① 待选态 ＋ 换选/否决 ⇒ 换一批；② 待选态 ＋ 追问 ⇒ 保持候选在场；③ 近两轮仍在聊出行 ＋ 换选 ⇒ 同样续接
  const isReroute = reroute && (pending || recentTravel);
  const isFollowUp = !isReroute && pending && followUp;
  return {
    pending, reroute, followUp, recentTravel,
    continue: isReroute || isFollowUp,
    mode: isReroute ? 'reroute' : (isFollowUp ? 'followup' : null),
    avoid: isReroute ? e1714AvoidList(hist) : [],
  };
}

/* ═══════════════ ① 按需协议块（仅 roadtrip 轮注入） ═══════════════ */

const ROUTE_TAG_LINE = Object.freeze({
  zh: `- 线路标签（E171.4）：只要本轮给出候选线路（不论第几轮），除协议 routes 外，还要在正文结束之后、协议标记行之前单独一行原样输出 ${'<!--KS_ROUTES:["线路一","线路二"]-->'}：数组与 routes 完全一致、2–3 条、只写线路名（协议标记行仍是全文最后一行）。`,
  en: `- Route tag (E171.4): whenever this reply offers candidate routes (any round), besides protocol routes also output, on its own line right after the body and before the protocol marker line, exactly ${'<!--KS_ROUTES:["Route one","Route two"]-->'} — same items as routes, 2–3 names, names only (the protocol marker line stays the last line of the reply).`,
  fr: `- Étiquette itinéraires (E171.4) : dès que cette réponse propose des itinéraires (quel que soit le tour), en plus des routes du protocole, écris sur sa propre ligne juste après le corps et avant la ligne marqueur du protocole exactement ${'<!--KS_ROUTES:["Itinéraire un","Itinéraire deux"]-->'} — identique à routes, 2–3 noms, noms seuls (la ligne marqueur reste la dernière du message).`,
  es: `- Etiqueta de rutas (E171.4): siempre que esta respuesta ofrezca rutas candidatas (en cualquier ronda), además de routes del protocolo, escribe en su propia línea justo después del cuerpo y antes de la línea marcadora del protocolo exactamente ${'<!--KS_ROUTES:["Ruta uno","Ruta dos"]-->'} — igual que routes, 2–3 nombres, solo nombres (la línea marcadora sigue siendo la última del mensaje).`,
  th: `- ป้ายเส้นทาง (E171.4): เมื่อคำตอบนี้เสนอเส้นทางให้เลือก (ไม่ว่ารอบไหน) นอกจาก routes ในโปรโตคอล ให้เขียนบรรทัดของตัวเองหนึ่งบรรทัดแบบนี้เป๊ะ ${'<!--KS_ROUTES:["เส้นทางหนึ่ง","เส้นทางสอง"]-->'} รายการต้องตรงกับ routes 2–3 เส้น ใส่ชื่อเส้นทางเท่านั้น หลังเนื้อความจบและก่อนบรรทัดเครื่องหมายโปรโตคอล (บรรทัดเครื่องหมายโปรโตคอลยังเป็นบรรทัดสุดท้าย)`,
  vi: `- Nhãn tuyến đường (E171.4): mỗi khi câu trả lời này đưa ra các tuyến ứng viên (bất kỳ vòng nào), ngoài routes trong giao thức, hãy ghi đúng một dòng riêng ngay sau nội dung và trước dòng đánh dấu giao thức ${'<!--KS_ROUTES:["Tuyến một","Tuyến hai"]-->'} — giống hệt routes, 2–3 tên, chỉ tên tuyến (dòng đánh dấu giao thức vẫn là dòng cuối cùng).`,
});
export function e1714BuildRouteTagLine(lang) {
  return ROUTE_TAG_LINE[L(lang)];
}

const CONT_BLOCK = Object.freeze({
  zh: {
    reroute: (avoid) => [
      '【E171.4 换线续接（本轮仍＝路书推荐轮）】主人否决或已去过上一轮候选，本轮继续推荐：',
      '- 给出恰好 2 条、方向不同的新线路，各用一对「」括起并一句话点出看点与车程，再请主人挑选。',
      `- 避重名单（严禁重复、严禁换个说法复推）：${avoid || '（上一轮候选）'}。`,
      '- 候选填入协议 routes，并按线路标签规则输出 KS_ROUTES 标签。正文简洁，不长篇致歉。',
    ].join('\n'),
    followup: (avoid) => [
      '【E171.4 路书追问续接（本轮仍＝路书比选轮）】主人正在比选上一轮候选并追问：',
      '- 先用一两句直接回答追问，再把仍可选的候选线路用「」重新列出并填入协议 routes，保持 2 条候选在场（主人未要求换批 ⇒ 不换新一批）。',
      `- 已推荐过的线路不得另起新名重复：${avoid || '（上一轮候选）'}。`,
      '- 按线路标签规则输出 KS_ROUTES 标签。',
    ].join('\n'),
  },
  en: {
    reroute: (avoid) => [
      '[E171.4 ROUTE SWAP (this turn is still a route-recommendation turn)] The user rejected or has already been to the previous candidates — keep recommending:',
      '- Offer exactly 2 new routes in different directions; wrap each name in a pair of 「」 marks, add one line on the highlight and driving time, then ask them to pick.',
      `- Do-not-repeat list (never repeat, never reword the same route): ${avoid || '(previous candidates)'}.`,
      '- Put the candidates into protocol routes and output the KS_ROUTES tag per the route-tag rule. Keep the body short; no long apology.',
    ].join('\n'),
    followup: (avoid) => [
      '[E171.4 ROUTE FOLLOW-UP (this turn is still a route-comparison turn)] The user is comparing the previous candidates and asking about them:',
      '- Answer the question directly in one or two sentences, then re-list the still-available candidates (each wrapped in 「」) and fill protocol routes so 2 candidates stay on screen (do not swap in a new batch unless asked).',
      `- Never re-propose an already suggested route under a new name: ${avoid || '(previous candidates)'}.`,
      '- Output the KS_ROUTES tag per the route-tag rule.',
    ].join('\n'),
  },
  fr: {
    reroute: (avoid) => [
      '[E171.4 CHANGEMENT D’ITINÉRAIRE (ce tour reste un tour de recommandation)] L’utilisateur a rejeté ou connaît déjà les candidats précédents — continue de recommander :',
      '- Propose exactement 2 nouveaux itinéraires dans des directions différentes ; encadre chaque nom d’une paire de 「」, ajoute une ligne sur l’intérêt et le temps de route, puis demande de choisir.',
      `- Liste à ne pas répéter (jamais de répétition, jamais le même itinéraire reformulé) : ${avoid || '(candidats précédents)'}.`,
      '- Mets les candidats dans routes du protocole et écris l’étiquette KS_ROUTES selon la règle de l’étiquette. Corps court, pas de longues excuses.',
    ].join('\n'),
    followup: (avoid) => [
      '[E171.4 SUIT D’ITINÉRAIRE (ce tour reste un tour de comparaison)] L’utilisateur compare les candidats précédents et pose une question :',
      '- Réponds directement en une ou deux phrases, puis reliste les candidats encore possibles (chacun encadré par 「」) et remplis routes du protocole pour que 2 candidats restent affichés (pas de nouveau lot sauf demande).',
      `- Ne repropose jamais un itinéraire déjà suggéré sous un autre nom : ${avoid || '(candidats précédents)'}.`,
      '- Écris l’étiquette KS_ROUTES selon la règle de l’étiquette.',
    ].join('\n'),
  },
  es: {
    reroute: (avoid) => [
      '[E171.4 CAMBIO DE RUTA (esta ronda sigue siendo de recomendación)] El usuario rechazó o ya conoce los candidatos anteriores — sigue recomendando:',
      '- Ofrece exactamente 2 rutas nuevas en direcciones distintas; rodea cada nombre con un par de 「」, añade una línea sobre lo destacado y el tiempo de conducción, y pídele que elija.',
      `- Lista de exclusión (nunca repitas ni reformules la misma ruta): ${avoid || '(candidatos anteriores)'}.`,
      '- Pon los candidatos en routes del protocolo y escribe la etiqueta KS_ROUTES según la regla de la etiqueta. Cuerpo breve, sin disculpas largas.',
    ].join('\n'),
    followup: (avoid) => [
      '[E171.4 SEGUIMIENTO DE RUTA (esta ronda sigue siendo de comparación)] El usuario compara los candidatos anteriores y pregunta:',
      '- Responde directamente en una o dos frases y vuelve a listar los candidatos aún disponibles (cada nombre entre 「」) rellenando routes del protocolo para que sigan 2 candidatos en pantalla (no cambies de tanda salvo que lo pida).',
      `- Nunca vuelvas a proponer una ruta ya sugerida con otro nombre: ${avoid || '(candidatos anteriores)'}.`,
      '- Escribe la etiqueta KS_ROUTES según la regla de la etiqueta.',
    ].join('\n'),
  },
  th: {
    reroute: (avoid) => [
      '[E171.4 สลับเส้นทาง (รอบนี้ยังคงเป็นรอบแนะนำเส้นทาง)] ผู้ใช้ปฏิเสธหรือเคยไปเส้นทางเดิมแล้ว ให้แนะนำต่อ:',
      '- เสนอเส้นทางใหม่ต่างทิศทางกันพอดี 2 เส้น คร่อมชื่อแต่ละเส้นด้วยเครื่องหมาย 「」 พูดถึงจุดเด่นกับเวลาขับรถหนึ่งประโยค แล้วชวนให้เลือก',
      `- รายชื่อที่ห้ามซ้ำ (ห้ามแนะนำซ้ำหรือเปลี่ยนคำพูดแล้วเสนอเส้นเดิม): ${avoid || '(เส้นทางรอบก่อน)'}`,
      '- ใส่เส้นทางที่เสนอใน routes ของโปรโตคอล และเขียนป้าย KS_ROUTES ตามกฎป้ายเส้นทาง เนื้อความสั้นกระชับ ไม่ขอโทษยาว',
    ].join('\n'),
    followup: (avoid) => [
      '[E171.4 ต่อเรื่องเส้นทาง (รอบนี้ยังคงเป็นรอบเปรียบเทียบ)] ผู้ใช้กำลังเปรียบเทียบเส้นทางรอบก่อนและถามต่อ:',
      '- ตอบคำถามตรงๆ หนึ่งถึงสองประโยค แล้วลิสต์เส้นทางที่ยังเลือกได้อีกครั้ง (คร่อมชื่อด้วย 「」) และใส่ใน routes ของโปรโตคอลให้มี 2 เส้นคงอยู่บนหน้าจอ (ห้ามเปลี่ยนชุดใหม่เว้นแต่ผู้ใช้ขอ)',
      `- ห้ามเสนอเส้นทางที่เคยแนะนำแล้วซ้ำด้วยชื่อใหม่: ${avoid || '(เส้นทางรอบก่อน)'}`,
      '- เขียนป้าย KS_ROUTES ตามกฎป้ายเส้นทาง',
    ].join('\n'),
  },
  vi: {
    reroute: (avoid) => [
      '[E171.4 ĐỔI TUYẾN (vòng này vẫn là vòng gợi ý lộ trình)] Người dùng đã từ chối hoặc đã đi các tuyến trước đó — tiếp tục gợi ý:',
      '- Đưa ra đúng 2 tuyến mới theo hướng khác nhau, bọc mỗi tên bằng một cặp 「」, thêm một câu về điểm hay và thời gian lái xe, rồi mời họ chọn.',
      `- Danh sách tránh lặp (tuyệt đối không lặp, không nói lại tuyến cũ bằng cách khác): ${avoid || '(các tuyến trước)'}.`,
      '- Đưa tuyến ứng viên vào routes của giao thức và ghi nhãn KS_ROUTES theo quy tắc nhãn tuyến. Nội dung ngắn gọn, không xin lỗi dài.',
    ].join('\n'),
    followup: (avoid) => [
      '[E171.4 HỎI TIẾP VỀ LỘ TRÌNH (vòng này vẫn là vòng so sánh)] Người dùng đang so sánh các tuyến trước và hỏi thêm:',
      '- Trả lời thẳng trong một đến hai câu, rồi liệt kê lại các tuyến vẫn còn chọn được (mỗi tên bọc trong 「」) và điền routes của giao thức để 2 tuyến vẫn ở trên màn hình (không đổi lô mới trừ khi được yêu cầu).',
      `- Tuyệt đối không đề xuất lại tuyến đã gợi ý dưới tên khác: ${avoid || '(các tuyến trước)'}.`,
      '- Ghi nhãn KS_ROUTES theo quy tắc nhãn tuyến.',
    ].join('\n'),
  },
});
/**
 * 换线/追问续接按需块（仅续接轮注入；常驻总纲零增字）
 * @param {string} lang
 * @param {{ avoid?: string[], mode?: 'reroute'|'followup' }} o
 */
export function e1714BuildRoadtripContinuationBlock(lang, o) {
  const l = L(lang);
  const x = o || {};
  const mode = x.mode === 'followup' ? 'followup' : 'reroute';
  const avoid = (Array.isArray(x.avoid) ? x.avoid : []).map((s) => String(s).slice(0, 24)).filter(Boolean).slice(0, 8);
  return CONT_BLOCK[l][mode](avoid.length ? avoid.join(l === 'zh' ? '、' : ' / ') : '');
}

/* ═══════════════ ② 气场穿搭同源 ═══════════════ */

const STYLE_NOUN_RE = new RegExp(
  '穿搭|着装|打扮|造型|衣服|外套|衬衫|毛衣|大衣|风衣|西服|西装|裙|裤|鞋|包|配饰|搭配|战袍|行头|色系|穿(?:什么|哪|点|件|个|得|上|好|去)'
  + '|แต่งตัว|เสื้อผ้า|เสื้อ|ชุด|สไตล์|รองเท้า|กระเป๋า'
  + `|${lat('wear|wearing|outfits?|dress|dressing|wardrobe|clothes|clothing|attire|garments?|shirt|jacket|coat|shoes|boots|scarf|look|styling|style'
    + '|porter|tenue|habiller|vêtements|vetements|styliste|robe|manteau|chaussures'
    + '|ponerme|pongo|ropa|vestir|vestimenta|conjunto|abrigo|vestido|zapatos'
    + '|mặc|trang phục|quần áo|phối|phong cách|áo|váy|giày|túi')}`, 'i');
/** 询问/求助信号（六语） */
const STYLE_ASK_RE = new RegExp(
  '什么|怎么|怎样|哪|几|吗|么|呢|能不能|可不可以|要不要|该|应该|建议|推荐|合适|适合|帮|求|选|如何'
  + '|อะไร|ยังไง|ไง|ไหม|มั้ย|ควร|แนะนำ|ขอ|ช่วย|เหมาะ|ไหน|อย่างไร|ต้อง'
  + `|${lat('what|how|which|should|could|would|can|shall|any|advice|suggest\\w*|recommend\\w*|ideas?|help|need|want|looking for|appropriate|suitable|ok(?:ay)?|right'
    + '|quoi|comment|quel(?:le)?s?|devrais|dois|puis|conseil\\w*|suggér\\w*|recommand\\w*|idée\\w*|aide|besoin|approprié|adapté'
    + '|qué|cómo|cuál|debería|debo|puedo|consejo\\w*|sugerencia\\w*|ayuda|necesito|apropiad\\w+|adecuad\\w+'
    + '|gì|nào|sao|nên|không|tư vấn|gợi ý|giúp|phù hợp')}`, 'i');
/**
 * 穿搭严格触发门控：须「穿搭名词」∧「询问/求助信号」同现——日常闲聊偶提衣物（买件新衣服/夸鞋子好看）不触发。
 * @param {string} text
 */
export function e1714StyleAsk(text) {
  const s = String(text || '').trim();
  if (!s || s.length > 600) return false;
  return STYLE_NOUN_RE.test(s) && STYLE_ASK_RE.test(s);
}

const STYLE_BLOCK = Object.freeze({
  zh: (season, tag) => [
    '【E171.4 气场穿搭同源协议（仅穿搭轮）】',
    `- 正文 2–3 句有温度的伴侣口吻（不超输出铁律上限）：讲清为什么这样搭（贴合${season ? `「${season}」` : '当前季节'}、当下天气与场合），带一处细节提醒；视角（性别表达、场合）与本轮对话一致，未明确则保持中性，严禁塞入与主人视角不符的配饰。`,
    `- 正文结束后另起一行，原样输出一行隐藏数据（不加代码块、不解释）：${tag}`,
    '- palette＝本轮建议里真实出现的 3 个主色/辅色/点缀色（name 用本轮语种，hex 为合法 6 位）；lookSummary、styleNote 的材质、单品、配饰、季节与视角须与正文逐项一致（严禁另造一套）；timeSlot 取自本轮对话提到的场景与时间（如「明晚见客户」⇒「明晚商务定调 · 09:00–17:00」按实际时段），只有泛问今日穿搭才用当日时段。',
    '- 数据行之后不要再写正文；正文里不得出现尖括号注释或星号加粗。',
  ].join('\n'),
  en: (season, tag) => [
    '[E171.4 AURA STYLE SYNC (outfit turn only)]',
    `- Body: 2–3 warm companionable sentences (within the length rule above) — say why this works (fits "${season || 'the current season'}", today\'s weather and the occasion) with one detail note. Keep perspective (gender expression, occasion) consistent with this conversation; if not stated stay gender-neutral and never add accessories that contradict the user\'s perspective.`,
    `- After the body, output exactly one hidden data line on its own line (no code fence, no explanation): ${tag}`,
    '- palette = the 3 real main / accent / highlight colours named in your advice (name in the reply language, valid 6-digit hex); lookSummary and styleNote must match the body item by item (fabrics, pieces, accessories, season, perspective — never invent a second look); timeSlot comes from the scene and time the user mentioned (e.g. "meeting a client tomorrow" => the actual business window), and only a generic "what to wear today" uses today\'s window.',
    '- Do not write body text after that line; no angle-bracket comments or asterisk bold in the body.',
  ].join('\n'),
  fr: (season, tag) => [
    '[E171.4 ACCORD STYLE & AURA (tour tenue uniquement)]',
    `- Corps : 2–3 phrases chaleureuses de compagne (dans la limite de longueur ci-dessus) — dis pourquoi cela fonctionne (adapté à « ${season || 'la saison actuelle'} », à la météo du moment et à l’occasion) avec un détail concret. Garde le point de vue (expression de genre, occasion) cohérent avec la conversation ; s’il n’est pas précisé, reste neutre et n’ajoute aucun accessoire contraire au point de vue de l’utilisateur.`,
    `- Après le corps, écris exactement une ligne de données masquée sur sa propre ligne (pas de bloc de code, pas d’explication) : ${tag}`,
    '- palette = les 3 vraies couleurs principale / d’appoint / lumineuses citées dans ton conseil (name dans la langue de la réponse, hex valide à 6 chiffres) ; lookSummary et styleNote doivent correspondre au corps point par point (matières, pièces, accessoires, saison, point de vue — n’invente pas un second look) ; timeSlot vient de la scène et de l’heure mentionnées par l’utilisateur (seule une question vague « quoi porter aujourd’hui » utilise la fenêtre du jour).',
    '- Pas de texte après cette ligne ; ni commentaire entre chevrons ni gras en astérisques dans le corps.',
  ].join('\n'),
  es: (season, tag) => [
    '[E171.4 ESTILO & AURA EN ORIGEN (solo ronda de outfit)]',
    `- Cuerpo: 2–3 frases cálidas de compañía (dentro del límite de longitud de arriba) — explica por qué funciona (encaja con «${season || 'la temporada actual'}», el clima de hoy y la ocasión) con un detalle concreto. Mantén la perspectiva (expresión de género, ocasión) coherente con la conversación; si no se ha dicho, quédate neutro y no añadas accesorios que contradigan el punto de vista del usuario.`,
    `- Tras el cuerpo, escribe exactamente una línea de datos oculta en su propia línea (sin bloque de código, sin explicación): ${tag}`,
    '- palette = los 3 colores real principal / apoyo / luz citados en tu consejo (name en el idioma de la respuesta, hex válido de 6 dígitos); lookSummary y styleNote deben coincidir punto por punto con el cuerpo (tejidos, prendas, accesorios, temporada, perspectiva — no inventes un segundo look); timeSlot sale de la escena y la hora que mencionó el usuario (solo una pregunta genérica «qué ponerme hoy» usa la ventana de hoy).',
    '- No escribas texto después de esa línea; sin comentarios entre ángulos ni negritas con asteriscos en el cuerpo.',
  ].join('\n'),
  th: (season, tag) => [
    '[E171.4 สไตล์และพลังออร่าแบบร่วมต้นทาง (เฉพาะรอบพูดถึงการแต่งตัว)]',
    `- เนื้อความ: 2–3 ประโยคด้วยน้ำเสียงเพื่อนที่อบอุ่น (ไม่เกินข้อกำหนดความยาวด้านบน) บอกว่าทำไมการแต่งตัวนี้ถึงเหมาะ (สอดคล้องกับ «${season || 'ฤดูกาลปัจจุบัน'}» อากาศตอนนี้ และโอกาสในการออกไป) พร้อมรายละเอียดหนึ่งจุด มุมมอง (การแสดงออกทางเพศ โอกาส) ต้องสอดคล้องกับบทสนทนารอบนี้ หากไม่ได้ระบุให้เป็นกลาง ห้ามใส่เครื่องประดับที่ขัดกับมุมมองของผู้ใช้`,
    `- จบเนื้อความแล้วขึ้นบรรทัดใหม่ เขียนข้อมูลที่ซ่อนไว้หนึ่งบรรทัดแบบนี้เป๊ะ (ไม่มีบล็อกโค้ด ไม่อธิบาย): ${tag}`,
    '- palette = สีหลัก/สีรอง/สีเน้นจริง 3 สีที่ปรากฏในคำแนะนำรอบนี้ (name เป็นภาษาของคำตอบ, hex แบบ 6 หลักที่ถูกต้อง) lookSummary และ styleNote ต้องตรงกับเนื้อความทุกข้อ (ผ้า เสื้อผ้า เครื่องประดับ ฤดูกาล มุมมอง ห้ามสร้างลุคที่สองขึ้นมา) timeSlot มาจากสถานการณ์และเวลาที่ผู้ใช้พูดถึงในรอบนี้ จะใช้ช่วงเวลาของวันนี้เมื่อถามกว้างๆ ว่าวันนี้ใส่อะไรดีเท่านั้น',
    '- ห้ามเขียนเนื้อความต่อหลังบรรทัดนี้ และเนื้อความห้ามมีคอมเมนต์วงเล็บแหลมหรือตัวหนาด้วยดอกจัน',
  ].join('\n'),
  vi: (season, tag) => [
    '[E171.4 PHONG CÁCH & KHÍ CHẤT CÙNG NGUỒN (chỉ vòng trang phục)]',
    `- Nội dung: 2–3 câu ấm áp kiểu người bạn đồng hành (không vượt giới hạn độ dài ở trên) — nêu vì sao cách phối này hợp (phù hợp «${season || 'mùa hiện tại'}», thời tiết hôm nay và dịp này) kèm một chi tiết nhỏ. Giữ góc nhìn (biểu hiện giới tính, dịp) nhất quán với hội thoại; nếu chưa rõ thì trung tính, tuyệt đối không thêm phụ kiện trái với góc nhìn của người dùng.`,
    `- Sau nội dung, xuống dòng và ghi đúng một dòng dữ liệu ẩn (không bọc khối mã, không giải thích): ${tag}`,
    '- palette = 3 màu chủ đạo / nền / điểm nhấn thực sự xuất hiện trong lời khuyên (name bằng ngôn ngữ của câu trả lời, hex 6 ký tự hợp lệ); lookSummary và styleNote phải khớp nội dung từng mục (chất vải, món đồ, phụ kiện, mùa, góc nhìn — không bịa bộ thứ hai); timeSlot lấy từ bối cảnh và thời gian người dùng nhắc (chỉ khi hỏi chung chung "hôm nay mặc gì" mới dùng khung giờ của hôm nay).',
    '- Không viết nội dung tiếp sau dòng đó; nội dung không có chú thích ngoặc nhọn hay in đậm bằng dấu sao.',
  ].join('\n'),
});
const STYLE_TAG_EXAMPLE = '{"palette":[{"name":"…","hex":"#1F2A44"},{"name":"…","hex":"#8A7A5C"},{"name":"…","hex":"#C9B79C"}],"keyword":"…","lookSummary":"…","styleNote":"…","timeSlot":"… · 18:00–22:00"}';
/**
 * 穿搭同源协议按需块（仅穿搭意图轮注入；常驻总纲零增字）
 * @param {string} lang
 * @param {{ seasonLabel?: string }} o
 */
export function e1714BuildStyleProtocolBlock(lang, o) {
  const season = String((o && o.seasonLabel) || '').trim().slice(0, 12);
  return STYLE_BLOCK[L(lang)](season, `<!--KS_STYLE:${STYLE_TAG_EXAMPLE}-->`);
}

/* ── KS_STYLE 解析 / 校验 ── */
const STYLE_TAG_RE = /<!--\s*KS_STYLE\s*:\s*([\s\S]*?)\s*-->/g;
/** 解析 <!--KS_STYLE:{...}-->（多段取最后一个合法对象；无/坏 JSON ⇒ null） */
export function e1714ParseStyleTag(text) {
  const s = String(text || '');
  if (!s.includes('KS_STYLE')) return null;
  let out = null;
  STYLE_TAG_RE.lastIndex = 0;
  let m;
  while ((m = STYLE_TAG_RE.exec(s))) {
    try {
      const obj = JSON.parse(m[1]);
      if (obj && typeof obj === 'object' && !Array.isArray(obj)) out = obj;
    } catch { /* 坏 JSON 丢弃 */ }
  }
  return out;
}

/** 反季面料黑名单（冬季卡片绝不出现） */
export const E1714_LINEN_RE = /棉麻|亚麻|苎麻|\blinen\b|\blin\b|\blino\b|ลินิน|\blanh\b/i;
const HEX_RE = /^#(?:[0-9a-fA-F]{6}|[0-9a-fA-F]{3})$/;
const PALETTE_BASE = Object.freeze({
  cool: Object.freeze([
    Object.freeze({ hex: '#1F2A44', name: Object.freeze({ zh: '深蓝', en: 'Deep Navy', fr: 'Bleu nuit', es: 'Azul noche', th: 'น้ำเงินเข้ม', vi: 'Xanh navy' }) }),
    Object.freeze({ hex: '#8A7A5C', name: Object.freeze({ zh: '香槟褐', en: 'Champagne Brown', fr: 'Brun champagne', es: 'Marrón champán', th: 'น้ำตาลแชมเปญ', vi: 'Nâu champagne' }) }),
    Object.freeze({ hex: '#C9B79C', name: Object.freeze({ zh: '米杏', en: 'Sand Beige', fr: 'Beige sable', es: 'Beige arena', th: 'เบจทราย', vi: 'Bege cát' }) }),
  ]),
  warm: Object.freeze([
    Object.freeze({ hex: '#4A5568', name: Object.freeze({ zh: '黛蓝', en: 'Slate Blue', fr: 'Bleu ardoise', es: 'Azul pizarra', th: 'น้ำเงินเทา', vi: 'Xám xanh' }) }),
    Object.freeze({ hex: '#B8A48A', name: Object.freeze({ zh: '浅驼', en: 'Light Camel', fr: 'Camel clair', es: 'Camel claro', th: 'คาเมลอ่อน', vi: 'Camel nhạt' }) }),
    Object.freeze({ hex: '#E3D9C6', name: Object.freeze({ zh: '象牙白', en: 'Ivory', fr: 'Ivoire', es: 'Marfil', th: 'งาช้าง', vi: 'Ngà' }) }),
  ]),
});
const FALLBACK_TEXT = Object.freeze({
  zh: {
    cool: { keyword: '沉稳体面 · 暗藏暖意', lookSummary: '以深蓝或墨青的精纺羊毛大衣压住整体色调，内搭高领羊绒针织与直筒长裤，一双皮质短靴收束线条；色调克制，轮廓利落。', styleNote: '质感胜过logo：选垂坠感好的厚实面料，配饰只留一件，整体安静而有分量。' },
    warm: { keyword: '轻盈松弛 · 清爽有度', lookSummary: '以浅驼或象牙白的透气衬衫打底，搭一条垂顺的阔腿长裤与乐福鞋，外罩一件轻薄开衫；颜色浅淡，层次干净。', styleNote: '面料选透气不贴身的，配饰点到为止，留白比堆叠更显质感。' },
    slot: ['今日清晨定调 · 06:00–10:00', '今日日间定调 · 10:00–17:00', '今晚出行定调 · 17:00–22:00', '今夜静谧时段 · 22:00–06:00'],
  },
  en: {
    cool: { keyword: 'Composed & Warm Within', lookSummary: 'Anchor the look in a deep navy or ink-teal wool coat over a cashmere turtleneck and straight-leg trousers, finished with leather boots — restrained tones, clean lines.', styleNote: 'Texture beats logos: choose fabric with real drape, keep one accessory only, and let quiet weight do the talking.' },
    warm: { keyword: 'Light Ease · Crisp Clarity', lookSummary: 'Start with a breathable shirt in light camel or ivory, add wide-leg trousers and loafers, and layer a thin cardigan for cover — pale tones, clean layering.', styleNote: 'Pick breathable fabrics that skim rather than cling; one small accessory is enough — space reads as quality.' },
    slot: ['Today · morning · 06:00–10:00', 'Today · daytime · 10:00–17:00', 'Tonight · going out · 17:00–22:00', 'Late night · 22:00–06:00'],
  },
  fr: {
    cool: { keyword: 'Tenue sereine · chaleur discrète', lookSummary: 'Structurez la silhouette avec un manteau de laine bleu nuit ou vert encre sur un col roulé en cachemire et un pantalon droit, fermé par des bottes en cuir — tons contenus, lignes nettes.', styleNote: 'La matière prime sur le logo : choisissez un tissu qui tombe bien, gardez un seul accessoire et laissez le poids discret parler.' },
    warm: { keyword: 'Légèreté décontractée · fraîcheur nette', lookSummary: 'Partez d’une chemise respirante camel clair ou ivoire, avec un pantalon large et des mocassins, et une fine veste pour couvrir — tons pâles, superpositions nettes.', styleNote: 'Des matières respirantes qui ne collent pas ; un seul petit accessoire suffit — le vide laisse lire la qualité.' },
    slot: ['Aujourd’hui · matin · 06:00–10:00', 'Aujourd’hui · journée · 10:00–17:00', 'Ce soir · sortie · 17:00–22:00', 'Nuit tardive · 22:00–06:00'],
  },
  es: {
    cool: { keyword: 'Compostura serena · calor discreto', lookSummary: 'Estructura el conjunto con un abrigo de lana azul noche o verde tinta sobre un cuello alto de cachemir y un pantalón recto, cerrado con botas de cuero — tonos contenidos, líneas limpias.', styleNote: 'La materia pesa más que el logo: elige tela con buena caída, un solo accesorio y deja que hable el peso discreto.' },
    warm: { keyword: 'Ligereza relajada · frescura nítida', lookSummary: 'Empieza con una camisa transpirable camel claro o marfil, añade pantalón de pierna ancha y mocasines, y una chaqueta fina para cubrir — tonos pálidos, capas limpias.', styleNote: 'Tejidos transpirables que no se peguen; un solo accesorio pequeño basta — el espacio se lee como calidad.' },
    slot: ['Hoy · mañana · 06:00–10:00', 'Hoy · día · 10:00–17:00', 'Esta noche · salida · 17:00–22:00', 'Madrugada · 22:00–06:00'],
  },
  th: {
    cool: { keyword: 'สุขุมน่าเชื่อถือ · อบอุ่นแอบแฝง', lookSummary: 'วางโทนหลักด้วยผ้าคลุมขนสัตว์สีน้ำเงินเข้มหรือเขียวหมึก ซ้อนเสื้อสวมหัวขนแกะและกางเกงขาตรง ปิดท้ายด้วยบูทหนัง — โทนสงบ เส้นสายคมชัด', styleNote: 'เนื้อผ้าสำคัญกว่าโลโก้: เลือกผ้าที่มีน้ำหนักตก ใส่เครื่องประดับชิ้นเดียว ให้ความสุขุมพูดแทน' },
    warm: { keyword: 'เบาสบาย · สดชื่อพอดี', lookSummary: 'เริ่มด้วยเสื้อเชิ้ตระบายอากาศสีคาเมลอ่อนหรืองาช้าง จับคู่กางเกงขากว้างกับรองเท้าโลเฟอร์ และเสื้อคลุมบางๆ สำหรับพราง — โทนอ่อน เลเยอร์สะอาดตา', styleNote: 'เลือกผ้าระบายอากาศที่ไม่เลน้ำตัว เครื่องประดับชิ้นเล็กชิ้นเดียวพอ — ช่องว่างคือความมีคุณภาพ' },
    slot: ['วันนี้ · ช่วงเช้า · 06:00–10:00', 'วันนี้ · ช่วงกลางวัน · 10:00–17:00', 'คืนนี้ · ออกไปข้างนอก · 17:00–22:00', 'ดึกคืนนี้ · 22:00–06:00'],
  },
  vi: {
    cool: { keyword: 'Trầm tĩnh vững chãi · ấm áp kín đáo', lookSummary: 'Định hình bằng áo len giữ nhiệt màu xanh navy hoặc xanh mực, kèm áo cổ lọ len cashmere và quần ống suông, kết bằng boots da — tông trầm, đường nét gọn.', styleNote: 'Chất vải quan trọng hơn logo: chọn vải có độ rủ thật, chỉ một phụ kiện, để sự trầm mặc lên tiếng.' },
    warm: { keyword: 'Nhẹ nhõm thư thái · mát sáng', lookSummary: 'Bắt đầu với áo sơ mi thoáng khí màu camel nhạt hoặc ngà, quần ống rộng và giày loafers, thêm áo khoác mỏng để phủ — tông sáng, lớp áo gọn gàng.', styleNote: 'Chọn vải thoáng khí không bám form; một phụ kiện nhỏ là đủ — khoảng trống toát lên chất.' },
    slot: ['Hôm nay · buổi sáng · 06:00–10:00', 'Hôm nay · ban ngày · 10:00–17:00', 'Tối nay · ra ngoài · 17:00–22:00', 'Khuya · 22:00–06:00'],
  },
});
/** 时段桶：清晨/上午 ⇒ 0；中午/下午 ⇒ 1；傍晚/夜晚 ⇒ 2；深夜 ⇒ 3 */
const SLOT_OF_DAYPART = Object.freeze({ dawn: 0, morning: 0, noon: 1, afternoon: 1, dusk: 2, evening: 2, lateNight: 3 });

function localParts(ctx) {
  const c = ctx || {};
  const d = c.now != null ? new Date(c.now) : new Date();
  const hour = Number.isInteger(c.hour) && c.hour >= 0 && c.hour <= 23 ? c.hour : d.getHours();
  return { month: d.getMonth() + 1, hour };
}
/** 季节桶：秋冬（含）⇒ cool；春夏/热带 ⇒ warm（南半球按时区镜像） */
export function e1714SeasonBucket(ctx) {
  const c = ctx || {};
  if (c.season === 'winter' || c.season === 'autumn') return 'cool';
  if (c.season === 'summer' || c.season === 'spring' || c.season === 'tropical') return 'warm';
  const climate = e163ClimateOfTimezone(c.timezone) || 'north';
  const s = e163SeasonOf(localParts(c).month, climate);
  return s && (s.season === 'winter' || s.season === 'autumn') ? 'cool' : 'warm';
}
/**
 * 静态兜底卡（仅解析失败 / 历史旧消息无动态数据时温和降级）：按当前月份季节（春夏/秋冬，南半球镜像）× 本地时间分桶。
 * @param {{ lang?: string, now?: number|string|Date, timezone?: string|null, hour?: number|null, season?: string|null }} [ctx]
 */
export function e1714FallbackStyleCard(ctx) {
  const c = ctx || {};
  const lang = L(c.lang);
  const bucket = e1714SeasonBucket(c);
  const { hour } = localParts(c);
  const part = e163DayPartOf(hour) || 'morning';
  const t = FALLBACK_TEXT[lang];
  return {
    palette: PALETTE_BASE[bucket].map((p) => ({ name: p.name[lang], hex: p.hex })),
    keyword: t[bucket].keyword,
    lookSummary: t[bucket].lookSummary,
    styleNote: t[bucket].styleNote,
    timeSlot: t.slot[SLOT_OF_DAYPART[part]],
    source: 'fallback',
    dynamic: false,
    seasonBucket: bucket,
  };
}

const clip = (v, max) => Array.from(String(v == null ? '' : v).replace(/\s+/g, ' ').trim()).slice(0, max).join('');
/** 卡内字符串字段清洗：先剥隐藏标签/协议，再清 Markdown，压空白、限长 */
/** 时段软截断：超长时回退到最近的词界/分隔符（「·」「–」「-」「 」）收口，不留「19 h 30–」这类半截 */
function clipSlot(v, max) {
  const chars = Array.from(String(v == null ? '' : v).replace(/\s+/g, ' ').trim());
  if (chars.length <= max) return chars.join('');
  const s = chars.slice(0, max).join('');
  const cut = Math.max(s.lastIndexOf(' '), s.lastIndexOf('·'), s.lastIndexOf('-'), s.lastIndexOf('–'));
  return (cut >= Math.floor(max * 0.5) ? s.slice(0, cut) : s).replace(/[\s·–-]+$/, '').trim();
}
function cardText(v, max) {
  let s = String(v == null ? '' : v);
  if (!s.trim()) return '';
  s = stripProtocol(e1714StripHiddenTags(s));
  return clip(e1714CleanMarkdown(s), max);
}
function paletteItem(v, lang, fallbackItem) {
  const o = v && typeof v === 'object' ? v : {};
  let hex = String(o.hex == null ? '' : o.hex).trim();
  if (/^#[0-9a-fA-F]{3}$/.test(hex)) hex = '#' + hex.slice(1).split('').map((ch) => ch + ch).join('');
  if (!HEX_RE.test(hex) || hex.length !== 7) return { name: fallbackItem.name, hex: fallbackItem.hex };
  const name = clip(String(o.name == null ? '' : o.name).replace(/[*_#>`]/g, ''), lang === 'zh' || lang === 'th' ? 12 : 24);
  return { name: name || fallbackItem.name, hex: hex.toUpperCase() };
}
/**
 * 动态穿搭卡校验（单一真源＝本轮模型输出）：
 *   palette 3 色合法 6 位 Hex（缺省/非法 ⇒ 暗奢深色系兜底）；keyword/lookSummary/styleNote/timeSlot 限长清洗；
 *   无动态载荷 ⇒ 季节分桶静态兜底；冬季正文出现棉麻类反季面料 ⇒ 同样降级（卡片绝不与季节打架）。
 * @param {unknown} raw e1714ParseStyleTag / 流中 onTag({style}) 原始对象
 * @param {{ lang?: string, now?: number|string|Date, timezone?: string|null, hour?: number|null, season?: string|null }} [ctx]
 */
export function e1714CleanStyleCard(raw, ctx) {
  const fb = e1714FallbackStyleCard(ctx);
  const o = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : null;
  if (!o) return fb;
  const look = cardText(o.lookSummary, 160);
  const note = cardText(o.styleNote, 100);
  const keyword = cardText(o.keyword, 30);
  const slot = clipSlot(cardText(o.timeSlot, 64), 64); // 🐾 E171.4：时段上限 40→64 字符（六语「场景 · 起止时间」完整可读），软截断不留半截
  if (!look && !keyword && !slot) return fb;
  if ((ctx && ctx.season) === 'winter' && E1714_LINEN_RE.test(`${look} ${note}`)) return { ...fb, reason: 'season-mismatch' };
  const lang = L(ctx && ctx.lang);
  const src = Array.isArray(o.palette) ? o.palette : [];
  return {
    palette: [0, 1, 2].map((i) => paletteItem(src[i], lang, fb.palette[i])),
    keyword: keyword || fb.keyword,
    lookSummary: look || fb.lookSummary,
    styleNote: note || fb.styleNote,
    timeSlot: slot || fb.timeSlot,
    source: 'model',
    dynamic: true,
  };
}

/** 把动态/兜底卡覆写到语言模板（title/subtitle 沿用模板；正文＝关键词＋定妆方案，叮嘱＝质感提醒，色盘同步，
 *  时段标牌直接呈现动态场景时段 timeSlot——bestWindowPrefix 置空，微缩卡与画布同一口径） */
export function e1714ApplyStyleCard(tpl, card) {
  if (!tpl || typeof tpl !== 'object') return tpl;
  if (!card || typeof card !== 'object' || !Array.isArray(card.palette)) return tpl;
  return {
    ...tpl,
    prose: [card.keyword, card.lookSummary].filter(Boolean).join('\n'),
    companionWhisper: String(card.styleNote || tpl.companionWhisper || ''),
    palette: card.palette.slice(0, 3).map((p) => ({ name: String(p.name || ''), hex: String(p.hex || '') })),
    bestWindowPrefix: '',
    defaultTiming: String(card.timeSlot || tpl.defaultTiming || ''),
  };
}

/* ═══════════════ ③ 裸 Markdown 清洗 ═══════════════ */

/**
 * 完整文本清洗（纯函数、逐字符局部判定——每个输出字符只取决于自身及同 run 的字符 ⇒ 天然跨分片稳定）：
 *   ① 行首 # 标题符（≤3 空格缩进；单次判定：「# 标题」「#标题」剥除；#1 / ##序号 / 7 个以上 # 保留）
 *   ② 连续 ≥2 个 * 或 _ 的 run 整体剥除（即 **加粗** / ***粗斜*** / __下划线__ 的起止符，不论是否配对）；
 *      孤立单 * / _ 原样（3*4*5、snake_case_name 不动）
 *   ③ 反引号全部剥除
 * 仅动装饰符，文字与自然标点原样保留。
 */
export function e1714CleanMarkdown(text) {
  let s = String(text == null ? '' : text);
  if (!s || !/[*_`#]/.test(s)) return s;
  s = s.replace(/^ {0,3}#{1,6}(?:[ \t]+|(?=[^\s\d#]))/gm, '');
  s = s.replace(/\*{2,}|_{2,}/g, '');
  s = s.replace(/`+/g, '');
  return s;
}

/**
 * 跨分片流式 Markdown 过滤器：整文纯函数 ＋「稳定前缀」逐字出流。
 * 片尾可能改变已出流判断的残尾一律持有（任意切分 ⇒ 与整文清洗逐字一致）：
 *   - 尾部 * / _ 连续串（尚未知 run 终长是 1 还是 ≥2）；
 *   - 行首 ≤3 空格、或「#（含其后空白）」尚不知是标题还是 #1 序号。
 * 未闭合强调不吞字；反引号一律剥除。
 * @param {(clean: string) => void} onClean
 */
export function e1714CreateMarkdownFilter(onClean) {
  let buf = '';
  let sentOut = 0; // 已出流的清洗后字符数
  /** 从 s 末尾起算的稳定长度 */
  const stableLen = (s) => {
    let n = s.length;
    for (;;) {
      let k = n;
      while (k > 0 && (s[k - 1] === '*' || s[k - 1] === '_')) k -= 1;
      if (k !== n) { n = k; continue; }
      const ls = s.lastIndexOf('\n', n - 1) + 1;
      const line = s.slice(ls, n);
      if (/^ {0,3}#{1,6}[ \t]*$/.test(line) || /^ {1,3}$/.test(line)) { n = ls; continue; }
      return n;
    }
  };
  const settle = (src) => {
    if (!src) return;
    const out = e1714CleanMarkdown(src);
    // 纯函数 ＋ 稳定前缀 ⇒ out 必为已出流内容的延长；万一收缩（理论不可达）只出不缩，绝不重复吐字
    if (out.length > sentOut && typeof onClean === 'function') onClean(out.slice(sentOut));
    sentOut = Math.max(sentOut, out.length);
  };
  return {
    push(t) {
      const s = typeof t === 'string' ? t : '';
      if (!s) return;
      buf += s;
      settle(buf.slice(0, stableLen(buf)));
    },
    /** 收尾：整文收口（持有残尾 / 未闭合强调原样发出，不吞字） */
    flush() { const rest = buf; buf = ''; settle(rest); sentOut = 0; },
    reset() { buf = ''; sentOut = 0; },
    pending() { return buf.length > 0; },
  };
}
/* ═══════════════ ④ 隐藏标签流式过滤 ═══════════════ */

const TAG_FULL_RE = /<!--[\s\S]*?-->/g;
const TAG_OPEN_RE = /<!--[\s\S]*$/;
const TAG_MAX = 8000;
function dispatchTag(raw, out) {
  const r = String(raw || '').trim();
  if (/^KS_ROUTES\s*:/.test(r)) {
    const routes = parseRoutesBody(r.replace(/^KS_ROUTES\s*:/, ''));
    if (routes && routes.length) out.routes = routes;
  } else if (/^KS_STYLE\s*:/.test(r)) {
    try {
      const obj = JSON.parse(r.replace(/^KS_STYLE\s*:/, ''));
      if (obj && typeof obj === 'object' && !Array.isArray(obj)) out.style = obj;
    } catch { /* 坏 JSON 丢弃 */ }
  }
}
function parseRoutesBody(body) {
  let arr = null;
  try { arr = JSON.parse(body); } catch { arr = null; }
  if (!Array.isArray(arr)) return null;
  const out = [];
  for (const v of arr) {
    const c = cleanName(cardText(v, 24));
    if (c) pushUnique(out, c);
  }
  return out.slice(0, 5);
}
/** 剥离隐藏标签（含未闭合残段）＋ 尾随空白收口 */
export function e1714StripHiddenTags(text) {
  let s = String(text == null ? '' : text);
  if (!s.includes('<!--')) return s;
  s = s.replace(TAG_FULL_RE, '').replace(TAG_OPEN_RE, '');
  return s.replace(/[ \t]+\n/g, '\n').replace(/\n{3,}$/g, '\n\n').replace(/[ \t]+$/, '');
}
/** 解析文本内全部隐藏标签 ⇒ { routes?: string[], style?: object }（无 ⇒ {}） */
export function e1714ParseHiddenTags(text) {
  const s = String(text || '');
  const out = {};
  if (!s.includes('<!--')) return out;
  TAG_FULL_RE.lastIndex = 0;
  let m;
  while ((m = TAG_FULL_RE.exec(s))) dispatchTag(m[0].slice(4, -3), out);
  return out;
}
/**
 * 隐藏标签流中过滤器（chunk-safe）：「<!--」可能跨分片 ⇒ 持有可能是起始前缀的尾巴；标签内文本绝不外发；
 * 未闭合残段 flush 时丢弃（超长未闭合 ⇒ 视为正文放行，防吞字）。非 KS_ 注释同样剥离（正文不该有 HTML 注释）。
 * @param {(clean: string) => void} onClean
 * @param {(tag: { routes?: string[], style?: object }) => void} onTag
 */
export function e1714CreateHiddenTagFilter(onClean, onTag) {
  const OPEN = '<!--';
  const CLOSE = '-->';
  let hold = '';
  let inTag = false;
  const emit = (s) => { if (s && typeof onClean === 'function') onClean(s); };
  const drain = () => {
    for (;;) {
      if (inTag) {
        const j = hold.indexOf(CLOSE);
        if (j === -1) {
          if (hold.length > TAG_MAX) { const s = OPEN + hold; hold = ''; inTag = false; emit(s); }
          return;
        }
        const out = {};
        dispatchTag(hold.slice(0, j), out);
        if (typeof onTag === 'function' && Object.keys(out).length) onTag(out);
        hold = hold.slice(j + CLOSE.length);
        inTag = false;
        continue;
      }
      const i = hold.indexOf(OPEN);
      if (i === -1) {
        let k = Math.min(hold.length, OPEN.length - 1);
        while (k > 0 && !OPEN.startsWith(hold.slice(hold.length - k))) k -= 1;
        emit(hold.slice(0, hold.length - k));
        hold = hold.slice(hold.length - k);
        return;
      }
      emit(hold.slice(0, i));
      hold = hold.slice(i + OPEN.length);
      inTag = true;
    }
  };
  return {
    push(t) {
      const s = typeof t === 'string' ? t : '';
      if (!s) return;
      hold += s;
      drain();
    },
    flush() {
      if (!inTag && hold) { const rest = hold; hold = ''; emit(rest); } else { hold = ''; inTag = false; }
    },
    reset() { hold = ''; inTag = false; },
    pending() { return hold.length > 0 || inTag; },
  };
}

/** 可见正文（前端气泡兜底）：隐藏标签 → ⟪KS164⟫ 协议 → Markdown 装饰符（幂等；user 气泡不走） */
export function e1714VisibleText(text) {
  const s = String(text == null ? '' : text);
  if (!s || !/[<*`#]/.test(s)) return s;
  return e1714CleanMarkdown(stripProtocol(e1714StripHiddenTags(s)));
}

export default {
  E1714_LANGS, E1714_REROUTE, E1714_LINEN_RE,
  e1714RerouteCopy, e1714IsRerouteAsk, e1714IsFollowUpAsk, e1714CandidatesOf, e1714AvoidList, e1714RoadtripContext,
  e1714BuildRouteTagLine, e1714BuildRoadtripContinuationBlock,
  e1714StyleAsk, e1714BuildStyleProtocolBlock, e1714ParseStyleTag, e1714SeasonBucket, e1714FallbackStyleCard,
  e1714CleanStyleCard, e1714ApplyStyleCard,
  e1714CleanMarkdown, e1714CreateMarkdownFilter,
  e1714StripHiddenTags, e1714ParseHiddenTags, e1714CreateHiddenTagFilter, e1714VisibleText,
};
