/**
 * ═══════════════════════════════════════════════════════════════════════════
 * 🌦 E164 WEATHER-PROMPT（主公军令 2026-12-07）：实时环境感知上下文块（六语原生）
 *   注入灵宠 systemText：所在城市 / 当地时刻 / 实时气温体感 / 今日高低温 / 天气现象 /
 *   降水概率 / 风速 / 昼夜温差与换季关怀 ＋ 回答规则（消灭「去查手机天气软件」）。
 * ═══════════════════════════════════════════════════════════════════════════
 */
import { e164Locale } from './e164CompanionIntellect.mjs';
import { e164WeatherLabel } from './e164WeatherSense.mjs';

/** 「阴，当前 8.2℃（体感 7.1℃），今日 6.3~12.4℃，降水概率 69%，风速 16.7 km/h」式摘要（六语） */
export function e164WeatherSummary(w, lang) {
  if (!w) return '';
  const l = e164Locale(lang);
  const kind = e164WeatherLabel(w.kind, lang);
  const deg = (v) => (typeof v === 'number' ? `${v}` : '');
  const T = {
    zh: (x) => `${x.kind}，当前 ${x.temp}℃${x.feels ? `（体感 ${x.feels}℃）` : ''}${x.range ? `，今日 ${x.range}℃` : ''}${x.p ? `，降水概率 ${x.p}%` : ''}${x.wind ? `，风速 ${x.wind} km/h` : ''}`,
    en: (x) => `${x.kind}, currently ${x.temp}°C${x.feels ? ` (feels like ${x.feels}°C)` : ''}${x.range ? `, today ${x.range}°C` : ''}${x.p ? `, ${x.p}% chance of rain` : ''}${x.wind ? `, wind ${x.wind} km/h` : ''}`,
    fr: (x) => `${x.kind}, actuellement ${x.temp} °C${x.feels ? ` (ressenti ${x.feels} °C)` : ''}${x.range ? `, aujourd’hui ${x.range} °C` : ''}${x.p ? `, ${x.p} % de pluie` : ''}${x.wind ? `, vent ${x.wind} km/h` : ''}`,
    es: (x) => `${x.kind}, actualmente ${x.temp} °C${x.feels ? ` (sensación ${x.feels} °C)` : ''}${x.range ? `, hoy ${x.range} °C` : ''}${x.p ? `, ${x.p} % de lluvia` : ''}${x.wind ? `, viento ${x.wind} km/h` : ''}`,
    th: (x) => `${x.kind} ตอนนี้ ${x.temp}°C${x.feels ? ` (รู้สึกเหมือน ${x.feels}°C)` : ''}${x.range ? ` วันนี้ ${x.range}°C` : ''}${x.p ? ` โอกาสฝนตก ${x.p}%` : ''}${x.wind ? ` ลม ${x.wind} km/h` : ''}`,
    vi: (x) => `${x.kind}, hiện ${x.temp}°C${x.feels ? ` (cảm giác như ${x.feels}°C)` : ''}${x.range ? `, hôm nay ${x.range}°C` : ''}${x.p ? `, khả năng mưa ${x.p}%` : ''}${x.wind ? `, gió ${x.wind} km/h` : ''}`,
  };
  const range = (typeof w.tmax === 'number' && typeof w.tmin === 'number') ? `${deg(w.tmin)}~${deg(w.tmax)}` : '';
  return T[l]({ kind, temp: w.temp, feels: w.feels, range, p: typeof w.precipProb === 'number' ? Math.round(w.precipProb) : null, wind: typeof w.wind === 'number' ? Math.round(w.wind) : null });
}

/** 回答规则与核对话术（六语片段） */
const E164_ENV_T = {
  zh: {
    cityStay: (x) => `- 用户此刻临时停留城市：${x}（出差/旅行中；天气与周边建议以此城为准，忽略任何 IP 定位）。`,
    head: '【E164 REALTIME ENVIRONMENT（实时环境感知·真值，可直接引用）】',
    cityUser: (x) => `- 用户当前所在城市：${x}（用户亲口确认/已记忆的常驻地，可直接使用）。`,
    cityIp: (x) => `- 用户当前所在城市：${x}（依据 IP 自动推断，可能受 VPN 影响而飘移）。`,
    noCity: '- 用户当前所在城市未知，实时气象不可用。',
    time: (x) => `- 用户当地此刻：${x}（24 小时制）。`,
    wx: (x) => `- 实时天气：${x}。`,
    care: (x) => `- 关怀提示：${x}。`,
    noWx: '- 实时气象暂时取不到：直接按当地季节给出体感温度区间与穿着建议（可一句带过实时数据暂时连不上）；严禁让主人去看手机、天气软件或自己去查。',
    rule: '- 回答规则：问气温/天气/穿什么/附近去哪时，必须直接使用上述真值作答，严禁说「看不到所在城市」「请查看手机天气软件」；回答后再顺带给 1 句贴合当日气场/五行的配色或添衣建议。',
    confirm: '- 首次依据 IP 城市回答天气或周边推荐时，自然核对一句（如「看你这边坐标在【上海】，现在 8℃ 偏凉……如果定位飘了直接告诉我你在哪座城，我帮你记下来」）；同一对话后续不要再反复核对。',
    ask: '- 城市未知且定位失败时：用一句自然的话请用户报出所在城市名，再继续；严禁让用户自己去查天气软件。',
  },
  en: {
    cityStay: (x) => `- User's temporary stay city right now: ${x} (business / travel; weather and nearby advice use this city; ignore any IP location).`,
    head: '[E164 REALTIME ENVIRONMENT (live truth — quote directly)]',
    cityUser: (x) => `- User's current city: ${x} (confirmed by the user / remembered home base — use it directly).`,
    cityIp: (x) => `- User's current city: ${x} (derived from IP; may drift because of a VPN).`,
    noCity: "- The user's current city is unknown and live weather is unavailable.",
    time: (x) => `- User's local time right now: ${x} (24-hour clock).`,
    wx: (x) => `- Live weather: ${x}.`,
    care: (x) => `- Care notes: ${x}.`,
    noWx: '- Live weather is temporarily unavailable: give a seasonal feel-temperature range and layering advice from the local season (you may mention once that the live feed is not responding); never tell the user to check a phone, a weather app or to look it up themselves.',
    rule: '- Answering rule: for temperature / weather / what to wear / nearby places, answer directly from the truth above; NEVER say you cannot see the city or tell the user to check a phone weather app; after answering, add exactly 1 line of colour or layering advice that fits today\'s energy.',
    confirm: '- The first time you answer weather or nearby ideas from an IP-derived city, confirm naturally in one sentence (e.g. "Your coordinates look like Shanghai — 8°C and chilly… if the location has drifted, just tell me your city and I\'ll remember it"); do not repeat the check afterwards.',
    ask: '- If the city is unknown and location fails: ask the user for the city name in one natural sentence, then continue; never tell the user to check a weather app.',
  },
  fr: {
    cityStay: (x) => `- Ville de séjour temporaire de l’utilisateur : ${x} (déplacement / voyage ; météo et suggestions à proximité selon cette ville ; ignorer toute localisation par IP).`,
    head: '[E164 REALTIME ENVIRONMENT (vérité en direct — à citer directement)]',
    cityUser: (x) => `- Ville actuelle de l’utilisateur : ${x} (confirmée par l’utilisateur / lieu de vie mémorisé — à utiliser directement).`,
    cityIp: (x) => `- Ville actuelle de l’utilisateur : ${x} (déduite de l’IP ; peut dériver à cause d’un VPN).`,
    noCity: '- La ville actuelle de l’utilisateur est inconnue et la météo en direct est indisponible.',
    time: (x) => `- Heure locale de l’utilisateur maintenant : ${x} (format 24 h).`,
    wx: (x) => `- Météo en direct : ${x}.`,
    care: (x) => `- Attention particulière : ${x}.`,
    noWx: '- La météo en direct est temporairement indisponible : donne une fourchette de température ressentie et un conseil de tenue selon la saison locale (tu peux dire une fois que la météo ne répond pas) ; n\'envoie jamais la personne vers un téléphone ou une appli météo.',
    rule: '- Règle de réponse : pour la température / la météo / quoi porter / les idées à proximité, réponds directement avec la vérité ci-dessus ; ne dis JAMAIS que tu ne vois pas la ville ni d’ouvrir une appli météo ; après la réponse, ajoute exactement 1 conseil de couleur ou de superposition accordé à l’énergie du jour.',
    confirm: '- La première fois que tu parles météo ou sorties à partir d’une ville déduite de l’IP, vérifie naturellement en une phrase (ex. « Tes coordonnées semblent être à Shanghai — 8 °C, ça frisquet… si la localisation a dérivé, dis-moi ta ville et je la retiens ») ; ne répète pas cette vérification ensuite.',
    ask: '- Si la ville est inconnue et la localisation impossible : demande le nom de la ville en une phrase naturelle, puis continue ; n’envoie jamais l’utilisateur vers une appli météo.',
  },
  es: {
    cityStay: (x) => `- Ciudad de estancia temporal del usuario: ${x} (viaje / trabajo; el clima y las sugerencias cercanas según esta ciudad; ignora cualquier ubicación por IP).`,
    head: '[E164 REALTIME ENVIRONMENT (verdad en vivo — cítala directamente)]',
    cityUser: (x) => `- Ciudad actual del usuario: ${x} (confirmada por el usuario / lugar de vida recordado — úsala directamente).`,
    cityIp: (x) => `- Ciudad actual del usuario: ${x} (deducida de la IP; puede variar por una VPN).`,
    noCity: '- La ciudad actual del usuario es desconocida y el clima en vivo no está disponible.',
    time: (x) => `- Hora local del usuario ahora mismo: ${x} (formato 24 h).`,
    wx: (x) => `- Clima en vivo: ${x}.`,
    care: (x) => `- Notas de cuidado: ${x}.`,
    noWx: '- El clima en vivo no responde temporalmente: da un rango de sensación térmica y un consejo de abrigo según la temporada local (puedes decir una vez que el dato no responde); nunca mandes a la persona al móvil ni a una app del clima.',
    rule: '- Regla de respuesta: ante temperatura / clima / qué ponerse / sitios cercanos, responde directamente con la verdad de arriba; NUNCA digas que no ves la ciudad ni que abra una app del clima; tras responder, añade exactamente 1 consejo de color o de capas de ropa acorde con la energía del día.',
    confirm: '- La primera vez que hables de clima o planes cercanos a partir de una ciudad deducida de la IP, confirma con naturalidad en una frase (p. ej. «Tus coordenadas parecen estar en Shanghái — 8 °C, fresquete… si la ubicación se ha desviado, dime tu ciudad y la recuerdo»); no repitas la comprobación después.',
    ask: '- Si la ciudad es desconocida y la ubicación falla: pide el nombre de la ciudad en una frase natural y continúa; nunca mandes al usuario a una app del clima.',
  },
  th: {
    cityStay: (x) => `- เมืองที่ผู้ใช้พักชั่วคราวตอนนี้: ${x} (ไปทำงาน/เที่ยว ใช้เมืองนี้สำหรับอากาศและที่เที่ยวใกล้เคียง และละเลยตำแหน่งจาก IP)`,
    head: '[E164 REALTIME ENVIRONMENT (ข้อมูลจริงแบบเรียลไทม์ — อ้างอิงได้โดยตรง)]',
    cityUser: (x) => `- เมืองปัจจุบันของผู้ใช้: ${x} (ผู้ใช้ยืนยันเอง/เมืองที่จดจำไว้ — ใช้ได้โดยตรง)`,
    cityIp: (x) => `- เมืองปัจจุบันของผู้ใช้: ${x} (ประเมินจาก IP อาจคลาดเคลื่อนเพราะ VPN)`,
    noCity: '- ไม่ทราบเมืองปัจจุบันของผู้ใช้ และไม่มีข้อมูลอากาศแบบเรียลไทม์',
    time: (x) => `- เวลาท้องถิ่นของผู้ใช้ตอนนี้: ${x} (แบบ 24 ชั่วโมง)`,
    wx: (x) => `- อากาศตอนนี้: ${x}`,
    care: (x) => `- ข้อควรระวัง: ${x}`,
    noWx: '- ข้อมูลอากาศแบบเรียลไทม์ใช้งานไม่ได้ชั่วคราว ให้บอกช่วงอุณหภูมิที่รู้สึกได้และคำแนะนำการแต่งตัวจากฤดูกาลในท้องถิ่น (บอกได้ครั้งเดียวว่าข้อมูลยังไม่ตอบสนอง) ห้ามให้เจ้าของไปดูโทรศัพท์หรือแอปพยากรณ์อากาศเอง',
    rule: '- กฎการตอบ: เมื่อถูกถามอุณหภูมิ/อากาศ/ใส่อะไร/ไปเที่ยวใกล้ๆ ต้องตอบจากข้อมูลจริงข้างต้นโดยตรง ห้ามบอกว่า «ไม่เห็นเมืองที่คุณอยู่» หรือให้เปิดแอปพยากรณ์อากาศเอง แล้วเพิ่มคำแนะนำเรื่องสีหรือการแต่งตัว 1 ประโยคให้เข้ากับพลังงานของวัน',
    confirm: '- ครั้งแรกที่ตอบเรื่องอากาศหรือที่เที่ยวใกล้ๆ จากเมืองที่ประเมินจาก IP ให้ยืนยันอย่างเป็นธรรมชาติหนึ่งประโยค (เช่น «พิกัดของคุณดูเหมือนอยู่เซี่ยงไฮ้ ตอนนี้ 8°C ค่อนข้างเย็น… ถ้าตำแหน่งคลาดเคลื่อนบอกฉันได้เลยว่าคุณอยู่เมืองไหน ฉันจะจดจำให้») และไม่ต้องยืนยันซ้ำในบทสนทนาเดียวกัน',
    ask: '- ถ้าไม่ทราบเมืองและระบุตำแหน่งไม่ได้ ให้ถามชื่อเมืองด้วยประโยคที่เป็นธรรมชาติหนึ่งประโยคแล้วดำเนินต่อ ห้ามบอกให้ผู้ใช้ไปดูแอปพยากรณ์อากาศเอง',
  },
  vi: {
    cityStay: (x) => `- Thành phố tạm trú hiện tại của người dùng: ${x} (công tác / du lịch; dùng thành phố này cho thời tiết và gợi ý gần đây; bỏ qua định vị IP).`,
    head: '[E164 REALTIME ENVIRONMENT (dữ liệu thật theo thời gian thực — trích dẫn trực tiếp)]',
    cityUser: (x) => `- Thành phố hiện tại của người dùng: ${x} (người dùng xác nhận/đã ghi nhớ — dùng trực tiếp).`,
    cityIp: (x) => `- Thành phố hiện tại của người dùng: ${x} (suy từ IP; có thể lệch vì VPN).`,
    noCity: '- Không rõ thành phố hiện tại của người dùng và không có thời tiết theo thời gian thực.',
    time: (x) => `- Giờ địa phương của người dùng lúc này: ${x} (định dạng 24 giờ).`,
    wx: (x) => `- Thời tiết hiện tại: ${x}.`,
    care: (x) => `- Lưu ý chăm sóc: ${x}.`,
    noWx: '- Thời tiết theo thời gian thực tạm thời không có: hãy đưa khoảng nhiệt độ cảm nhận và lời khuyên mặc theo mùa tại địa phương (có thể nói một lần rằng dữ liệu chưa phản hồi); tuyệt đối không bảo chủ nhân xem điện thoại hay tự mở ứng dụng thời tiết.',
    rule: '- Quy tắc trả lời: khi hỏi nhiệt độ / thời tiết / mặc gì / đi đâu gần đây, hãy trả lời trực tiếp từ dữ liệu thật ở trên; TUYỆT ĐỐI không nói không thấy thành phố hay bảo người dùng mở ứng dụng thời tiết; sau khi trả lời, thêm đúng 1 lời khuyên về màu sắc hoặc lớp áo hợp với năng lượng hôm nay.',
    confirm: '- Lần đầu trả lời về thời tiết hoặc gợi ý đi chơi gần đây từ thành phố suy theo IP, hãy xác nhận tự nhiên bằng một câu (vd. “Tọa độ của bạn có vẻ ở Thượng Hải — 8°C, hơi se lạnh… nếu định vị bị lệch, cứ nói thành phố của bạn, tôi sẽ nhớ giúp”); không lặp lại việc xác nhận này về sau.',
    ask: '- Nếu không rõ thành phố và định vị thất bại: hỏi tên thành phố bằng một câu tự nhiên rồi tiếp tục; tuyệt đối không bảo người dùng tự mở ứng dụng thời tiết.',
  },
};

/**
 * 实时环境感知块（六语）。
 * @param {string} lang
 * @param {{city?:string, source?:'user'|'ip'|null, localHM?:string, weather?:object|null, advice?:string[], firstIpAnswer?:boolean}} ctx
 */
export function buildWeatherBlock(lang, ctx) {
  const c = ctx || {};
  const T = E164_ENV_T[e164Locale(lang)];
  const city = typeof c.city === 'string' && c.city.trim() ? c.city.trim().slice(0, 40) : '';
  const w = c.weather || null;
  const advice = Array.isArray(c.advice) ? c.advice.filter((x) => typeof x === 'string' && x) : [];
  const lines = [T.head];
  if (city) lines.push(c.source === 'ip' ? T.cityIp(city) : (c.source === 'stay' ? T.cityStay(city) : T.cityUser(city)));
  else lines.push(T.noCity);
  if (c.localHM) lines.push(T.time(c.localHM));
  if (city) {
    if (w) {
      lines.push(T.wx(e164WeatherSummary(w, lang)));
      if (advice.length) lines.push(T.care(advice.join('；')));
    } else {
      lines.push(T.noWx);
    }
    lines.push(T.rule);
    if (c.source === 'ip' && c.firstIpAnswer !== false) lines.push(T.confirm);
  } else {
    lines.push(T.ask);
  }
  return lines.join('\n');
}
