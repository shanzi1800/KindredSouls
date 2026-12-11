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
    cityExplicit: (x) => `- 本轮用户点名询问的是【${x}】的天气：下方实时天气即 ${x} 的真值，直接据此作答。${x} 仅是本轮被问到的城市（不代表用户此刻就在 ${x}，也不改变其常驻/停留记录）；严禁附带任何关于代理、定位飘移或「如果你不在 ${x}」的反问。`,
    travelIp: (x) => `- 本轮是出行/路线推荐，而城市只能从网络信号推断为 ${x}：先用角色口吻自然点出「看你这边的网络信号落在${x}」，再给换城入口（如「要是挂了代理、人不在那边，告诉我你在哪座城，我马上按你身边重新安排」），然后才给路线；严禁不提定位就直接说「从${x}出发……」。`,
    noCity: '- 用户当前所在城市未知，实时气象不可用。',
    time: (x) => `- 用户当地此刻：${x}（24 小时制）。`,
    wx: (x) => `- 实时天气：${x}。`,
    care: (x) => `- 关怀提示：${x}。`,
    noWx: '- 实时气象暂时取不到：直接按当地季节给出体感温度区间与穿着建议（可一句带过实时数据暂时连不上）；严禁让主人去看手机、天气软件或自己去查。',    rule: "- 回答规则：问气温/天气/穿什么/附近去哪时，直接用上面的真值作答，严禁说「看不到所在城市」「请查看手机天气软件」。像熟人聊天那样说：2–3 句短话，先接住对方此刻的处境或节奏，再顺嘴给最要紧的体感和一句提醒，点到为止。",
    human: "- 活人腔：不要逐项播报数据，不说「降水概率 N%」「体感温度」「风速」这类气象台用词，改说体感（如「外面一直飘着雨，湿冷得很」）。与对方平视、松弛，不赔罪、不用下属对上级的口吻（严禁「是我没留意你行程的变化」这类管家式认错）；对方换了城市就自然接上，当作本来就知道。",
    noRepeat: (r) => "- 防复读：最近几轮你已经提过穿搭或配色（" + r + "）。本轮严禁再推荐任何穿搭、颜色或幸运色，除非对方明确问你今天穿什么；聊天气就只聊体感，也不要说「多穿一层」「注意保暖」这类泛泛的穿衣提醒。",
    fresh: "- 穿搭与配色只在对方明确问「穿什么」，或今天第一次聊到天气时，才顺带半句；之后不再重复。",
    confirm: '- 首次依据 IP 城市回答天气或周边推荐时，自然核对一句（如「看你这边坐标在【上海】，现在 8℃ 偏凉……如果定位飘了直接告诉我你在哪座城，我帮你记下来」）；同一对话后续不要再反复核对。',
    ask: '- 城市未知且定位失败时：用一句自然的话请用户报出所在城市名，再继续；严禁让用户自己去查天气软件。',
  },
  en: {
    cityStay: (x) => `- User's temporary stay city right now: ${x} (business / travel; weather and nearby advice use this city; ignore any IP location).`,
    head: '[E164 REALTIME ENVIRONMENT (live truth — quote directly)]',
    cityUser: (x) => `- User's current city: ${x} (confirmed by the user / remembered home base — use it directly).`,
    cityIp: (x) => `- User's current city: ${x} (derived from IP; may drift because of a VPN).`,
    cityExplicit: (x) => `- This turn the user explicitly asked about the weather in ${x}: the live weather below is the truth for ${x} — answer from it directly. ${x} is only the city being asked about (the user is not necessarily in ${x} and their home / stay records are unchanged); never add any remark about proxies, location drift or “if you are not in ${x}”.`,
    travelIp: (x) => `- This turn is a trip / route request and the city can only be inferred from the network signal as ${x}: first mention naturally, in character, that the network signal looks like it is in ${x}, then offer an easy switch (e.g. “if a proxy has shifted it and you are elsewhere, just tell me your city and I will re-plan around you”), and only then give routes; never jump straight to “from ${x} …” without mentioning the location.`,
    noCity: "- The user's current city is unknown and live weather is unavailable.",
    time: (x) => `- User's local time right now: ${x} (24-hour clock).`,
    wx: (x) => `- Live weather: ${x}.`,
    care: (x) => `- Care notes: ${x}.`,
    noWx: '- Live weather is temporarily unavailable: give a seasonal feel-temperature range and layering advice from the local season (you may mention once that the live feed is not responding); never tell the user to check a phone, a weather app or to look it up themselves.',    rule: "- Answering rule: for temperature / weather / what to wear / nearby places, answer directly from the truth above; NEVER say you cannot see the city or tell the user to check a phone weather app. Talk like someone close: 2–3 short sentences — first meet the user where they are, then mention the one feeling that matters and one gentle reminder, and stop there.",
    human: "- Sound human: never read out figures such as \"N% chance of rain\", \"feels like\" or wind speed like a weather bulletin; describe how it feels instead (e.g. \"it's been drizzling all day, damp and cold\"). Speak as an equal, relaxed, never apologetic like a servant (no \"sorry, I failed to notice your plans\"); if the user is in another city now, simply pick that up as if you knew.",
    noRepeat: (r) => "- No repeating: you already mentioned outfits or colours in recent turns (" + r + "). Do NOT recommend any outfit, colour or lucky colour again this turn unless the user explicitly asks what to wear; talk about how the weather feels only — no generic reminders like “dress warmly” or “add a layer” either.",
    fresh: "- Mention an outfit or a colour only when the user explicitly asks what to wear, or the first time weather comes up today; never repeat it afterwards.",
    confirm: '- The first time you answer weather or nearby ideas from an IP-derived city, confirm naturally in one sentence (e.g. "Your coordinates look like Shanghai — 8°C and chilly… if the location has drifted, just tell me your city and I\'ll remember it"); do not repeat the check afterwards.',
    ask: '- If the city is unknown and location fails: ask the user for the city name in one natural sentence, then continue; never tell the user to check a weather app.',
  },
  fr: {
    cityStay: (x) => `- Ville de séjour temporaire de l’utilisateur : ${x} (déplacement / voyage ; météo et suggestions à proximité selon cette ville ; ignorer toute localisation par IP).`,
    head: '[E164 REALTIME ENVIRONMENT (vérité en direct — à citer directement)]',
    cityUser: (x) => `- Ville actuelle de l’utilisateur : ${x} (confirmée par l’utilisateur / lieu de vie mémorisé — à utiliser directement).`,
    cityIp: (x) => `- Ville actuelle de l’utilisateur : ${x} (déduite de l’IP ; peut dériver à cause d’un VPN).`,
    cityExplicit: (x) => `- Cette fois, la personne demande explicitement la météo à ${x} : la météo en direct ci-dessous est la vérité pour ${x} — réponds-en directement. ${x} est seulement la ville demandée (la personne n’y est pas forcément ; ses lieux de vie / de séjour ne changent pas) ; n’ajoute aucune remarque sur un proxy, une localisation qui dérive ou un « si tu n’es pas à ${x} ».`,
    travelIp: (x) => `- Cette fois, c’est une demande de trajet / d’itinéraire et la ville ne peut être déduite que du signal réseau : ${x}. Dis d’abord, naturellement et dans ton ton, que le signal réseau semble être à ${x}, puis propose de changer facilement de ville (ex. « si un proxy a décalé la localisation et que tu es ailleurs, dis-moi ta ville, je réorganise tout autour de toi »), et donne ensuite seulement les itinéraires ; ne commence jamais par « depuis ${x} … » sans parler de localisation.`,
    noCity: '- La ville actuelle de l’utilisateur est inconnue et la météo en direct est indisponible.',
    time: (x) => `- Heure locale de l’utilisateur maintenant : ${x} (format 24 h).`,
    wx: (x) => `- Météo en direct : ${x}.`,
    care: (x) => `- Attention particulière : ${x}.`,
    noWx: '- La météo en direct est temporairement indisponible : donne une fourchette de température ressentie et un conseil de tenue selon la saison locale (tu peux dire une fois que la météo ne répond pas) ; n\'envoie jamais la personne vers un téléphone ou une appli météo.',    rule: "- Règle de réponse : pour la température / la météo / quoi porter / les idées à proximité, réponds directement avec la vérité ci-dessus ; ne dis JAMAIS que tu ne vois pas la ville ni d’ouvrir une appli météo. Parle comme quelqu’un de proche : 2 ou 3 phrases courtes — accueille d’abord la situation de la personne, puis donne la sensation essentielle et un seul rappel doux, puis tais-toi.",
    human: "- Sonne humain : ne lis jamais des chiffres comme « N % de pluie », « température ressentie » ou la vitesse du vent comme un bulletin météo ; décris plutôt la sensation (ex. « il pleuvine sans arrêt, c’est humide et froid »). Parle d’égal à égal, détendu, jamais sur un ton de domestique qui s’excuse (pas de « désolé, je n’avais pas remarqué le changement de tes plans ») ; si la personne est dans une autre ville, enchaîne naturellement comme si tu le savais.",
    noRepeat: (r) => "- Pas de répétition : tu as déjà parlé de tenue ou de couleur ces derniers échanges (" + r + "). Ne recommande plus aucune tenue, couleur ou couleur porte-bonheur cet échange, sauf si la personne demande explicitement quoi porter ; parle seulement de la sensation météo, sans rappel générique du genre « couvre-toi bien » ou « ajoute une couche ».",
    fresh: "- Ne parle de tenue ou de couleur que si la personne demande explicitement quoi porter, ou la première fois que la météo arrive dans la journée ; ne le répète plus ensuite.",
    confirm: '- La première fois que tu parles météo ou sorties à partir d’une ville déduite de l’IP, vérifie naturellement en une phrase (ex. « Tes coordonnées semblent être à Shanghai — 8 °C, ça frisquet… si la localisation a dérivé, dis-moi ta ville et je la retiens ») ; ne répète pas cette vérification ensuite.',
    ask: '- Si la ville est inconnue et la localisation impossible : demande le nom de la ville en une phrase naturelle, puis continue ; n’envoie jamais l’utilisateur vers une appli météo.',
  },
  es: {
    cityStay: (x) => `- Ciudad de estancia temporal del usuario: ${x} (viaje / trabajo; el clima y las sugerencias cercanas según esta ciudad; ignora cualquier ubicación por IP).`,
    head: '[E164 REALTIME ENVIRONMENT (verdad en vivo — cítala directamente)]',
    cityUser: (x) => `- Ciudad actual del usuario: ${x} (confirmada por el usuario / lugar de vida recordado — úsala directamente).`,
    cityIp: (x) => `- Ciudad actual del usuario: ${x} (deducida de la IP; puede variar por una VPN).`,
    cityExplicit: (x) => `- Esta vez la persona pregunta expresamente por el clima en ${x}: el clima en vivo de abajo es la verdad para ${x} — responde directamente con él. ${x} es solo la ciudad por la que pregunta (no significa que esté allí ahora ni cambia su ciudad de residencia / estancia); no añadas ningún comentario sobre proxys, ubicación desplazada o «si no estás en ${x}».`,
    travelIp: (x) => `- Esta vez es una petición de viaje / ruta y la ciudad solo puede deducirse de la señal de red: ${x}. Menciona primero, con naturalidad y con tu propia voz, que la señal de red parece estar en ${x}, luego ofrece un cambio de ciudad sencillo (p. ej. «si un proxy desplazó la ubicación y estás en otro lugar, dime tu ciudad y lo replanteo a tu alrededor») y solo después da rutas; nunca empieces por «desde ${x} …» sin mencionar la ubicación.`,
    noCity: '- La ciudad actual del usuario es desconocida y el clima en vivo no está disponible.',
    time: (x) => `- Hora local del usuario ahora mismo: ${x} (formato 24 h).`,
    wx: (x) => `- Clima en vivo: ${x}.`,
    care: (x) => `- Notas de cuidado: ${x}.`,
    noWx: '- El clima en vivo no responde temporalmente: da un rango de sensación térmica y un consejo de abrigo según la temporada local (puedes decir una vez que el dato no responde); nunca mandes a la persona al móvil ni a una app del clima.',    rule: "- Regla de respuesta: ante temperatura / clima / qué ponerse / sitios cercanos, responde directamente con la verdad de arriba; NUNCA digas que no ves la ciudad ni que abra una app del clima. Habla como alguien cercano: 2 o 3 frases cortas — sostén primero la situación de la persona, luego di la sensación más importante y un solo aviso suave, y ahí para.",
    human: "- Suena humano: nunca leas cifras como «N % de lluvia», «sensación térmica» o la velocidad del viento como un boletín; describe cómo se siente (p. ej. «ha estado lloviznando todo el día, húmedo y frío»). Habla de igual a igual, relajado, nunca con tono de criado que se disculpa (nada de «perdón, no me fijé en el cambio de tus planes»); si la persona ya está en otra ciudad, sigue la conversación como si lo supieras.",
    noRepeat: (r) => "- Sin repetir: ya mencionaste ropa o colores en los últimos turnos (" + r + "). NO recomiendes otra vez ninguna prenda, color ni color de la suerte en este turno, salvo que te pregunte expresamente qué ponerte; del clima habla solo de la sensación, sin recordatorios genéricos como «abrígate» o «ponte una capa más».",
    fresh: "- Menciona ropa o color solo si te preguntan expresamente qué ponerte, o la primera vez que sale el clima en el día; después no lo repitas.",
    confirm: '- La primera vez que hables de clima o planes cercanos a partir de una ciudad deducida de la IP, confirma con naturalidad en una frase (p. ej. «Tus coordenadas parecen estar en Shanghái — 8 °C, fresquete… si la ubicación se ha desviado, dime tu ciudad y la recuerdo»); no repitas la comprobación después.',
    ask: '- Si la ciudad es desconocida y la ubicación falla: pide el nombre de la ciudad en una frase natural y continúa; nunca mandes al usuario a una app del clima.',
  },
  th: {
    cityStay: (x) => `- เมืองที่ผู้ใช้พักชั่วคราวตอนนี้: ${x} (ไปทำงาน/เที่ยว ใช้เมืองนี้สำหรับอากาศและที่เที่ยวใกล้เคียง และละเลยตำแหน่งจาก IP)`,
    head: '[E164 REALTIME ENVIRONMENT (ข้อมูลจริงแบบเรียลไทม์ — อ้างอิงได้โดยตรง)]',
    cityUser: (x) => `- เมืองปัจจุบันของผู้ใช้: ${x} (ผู้ใช้ยืนยันเอง/เมืองที่จดจำไว้ — ใช้ได้โดยตรง)`,
    cityIp: (x) => `- เมืองปัจจุบันของผู้ใช้: ${x} (ประเมินจาก IP อาจคลาดเคลื่อนเพราะ VPN)`,
    cityExplicit: (x) => `- รอบนี้ผู้ใช้ถามถึงอากาศที่ ${x} โดยเจาะจง อากาศเรียลไทม์ด้านล่างคือข้อมูลจริงของ ${x} ให้ตอบจากข้อมูลนี้โดยตรง ${x} เป็นเพียงเมืองที่ถูกถาม (ไม่ได้หมายความว่าผู้ใช้อยู่ที่นั่น และไม่เปลี่ยนที่พัก/ที่อยู่ที่จดจำไว้) ห้ามพูดถึงพร็อกซี ตำแหน่งที่คลาดเคลื่อน หรือถามว่า «ถ้าคุณไม่ได้อยู่ที่ ${x}» เด็ดขาด`,
    travelIp: (x) => `- รอบนี้เป็นคำขอเส้นทาง/ทริป และรู้เมืองได้จากสัญญาณเครือข่ายเท่านั้นว่าอยู่ที่ ${x} ให้พูดอย่างเป็นธรรมชาติด้วยน้ำเสียงของคุณก่อนว่าสัญญาณเครือข่ายดูเหมือนอยู่ที่ ${x} แล้วเปิดทางให้เปลี่ยนเมือง (เช่น «ถ้าใช้พร็อกซีจนตำแหน่งคลาดเคลื่อนและคุณอยู่ที่อื่น บอกเมืองที่อยู่แล้วฉันจะวางแผนใหม่รอบตัวคุณ») จากนั้นจึงแนะนำเส้นทาง ห้ามพูด «จาก ${x} …» โดยไม่พูดถึงตำแหน่ง`,
    noCity: '- ไม่ทราบเมืองปัจจุบันของผู้ใช้ และไม่มีข้อมูลอากาศแบบเรียลไทม์',
    time: (x) => `- เวลาท้องถิ่นของผู้ใช้ตอนนี้: ${x} (แบบ 24 ชั่วโมง)`,
    wx: (x) => `- อากาศตอนนี้: ${x}`,
    care: (x) => `- ข้อควรระวัง: ${x}`,
    noWx: '- ข้อมูลอากาศแบบเรียลไทม์ใช้งานไม่ได้ชั่วคราว ให้บอกช่วงอุณหภูมิที่รู้สึกได้และคำแนะนำการแต่งตัวจากฤดูกาลในท้องถิ่น (บอกได้ครั้งเดียวว่าข้อมูลยังไม่ตอบสนอง) ห้ามให้เจ้าของไปดูโทรศัพท์หรือแอปพยากรณ์อากาศเอง',    rule: "- กฎการตอบ: เมื่อถูกถามอุณหภูมิ/อากาศ/ใส่อะไร/ไปเที่ยวใกล้ๆ ต้องตอบจากข้อมูลจริงข้างต้นโดยตรง ห้ามบอกว่า «ไม่เห็นเมืองที่คุณอยู่» หรือให้เปิดแอปพยากรณ์อากาศเอง พูดเหมือนคนสนิท: 2–3 ประโยคสั้นๆ รับสถานการณ์ของเขาก่อน แล้วบอกความรู้สึกที่สำคัญที่สุดกับคำเตือนเบาๆ หนึ่งคำ แล้วพอ",
    human: "- ให้เสียงเหมือนคนจริง: ห้ามอ่านตัวเลขอย่าง «โอกาสฝนตก N%» «อุณหภูมิที่รู้สึกได้» หรือความเร็วลมเหมือนรายงานสภาพอากาศ ให้บอกความรู้สึกแทน (เช่น «ฝนปรอยมาทั้งวัน ชื้นและหนาวมาก») พูดอย่างเท่าเทียมและสบายๆ ห้ามขอโทษด้วยน้ำเสียงคนรับใช้ (ห้ามพูดว่า «ขอโทษที่ฉันไม่ทันสังเกตแผนของคุณ») ถ้าเขาอยู่อีกเมืองแล้วให้ต่อบทสนทนาไปตามปกติราวกับรู้อยู่แล้ว",
    noRepeat: (r) => "- ห้ามพูดซ้ำ: คุณเคยพูดถึงเสื้อผ้าหรือสีไปแล้วในหลายรอบที่ผ่านมา (" + r + ") รอบนี้ห้ามแนะนำเสื้อผ้า สี หรือสีมงคลอีก เว้นแต่เขาถามตรงๆ ว่าวันนี้ควรใส่อะไร ถ้าคุยเรื่องอากาศให้คุยถึงแต่ความรู้สึกเท่านั้น และไม่พูดเตือนกลั่น ๆ ว่า «ใส่เสื้อกันหนาวหน่อย» หรือ «สวมเพิ่มอีกชั้น»",
    fresh: "- พูดถึงเสื้อผ้าหรือสีเมื่อเขาถามตรงๆ ว่าควรใส่อะไร หรือครั้งแรกที่เรื่องอากาศมาถึงในวันนี้เท่านั้น หลังจากนั้นไม่ต้องพูดซ้ำ",
    confirm: '- ครั้งแรกที่ตอบเรื่องอากาศหรือที่เที่ยวใกล้ๆ จากเมืองที่ประเมินจาก IP ให้ยืนยันอย่างเป็นธรรมชาติหนึ่งประโยค (เช่น «พิกัดของคุณดูเหมือนอยู่เซี่ยงไฮ้ ตอนนี้ 8°C ค่อนข้างเย็น… ถ้าตำแหน่งคลาดเคลื่อนบอกฉันได้เลยว่าคุณอยู่เมืองไหน ฉันจะจดจำให้») และไม่ต้องยืนยันซ้ำในบทสนทนาเดียวกัน',
    ask: '- ถ้าไม่ทราบเมืองและระบุตำแหน่งไม่ได้ ให้ถามชื่อเมืองด้วยประโยคที่เป็นธรรมชาติหนึ่งประโยคแล้วดำเนินต่อ ห้ามบอกให้ผู้ใช้ไปดูแอปพยากรณ์อากาศเอง',
  },
  vi: {
    cityStay: (x) => `- Thành phố tạm trú hiện tại của người dùng: ${x} (công tác / du lịch; dùng thành phố này cho thời tiết và gợi ý gần đây; bỏ qua định vị IP).`,
    head: '[E164 REALTIME ENVIRONMENT (dữ liệu thật theo thời gian thực — trích dẫn trực tiếp)]',
    cityUser: (x) => `- Thành phố hiện tại của người dùng: ${x} (người dùng xác nhận/đã ghi nhớ — dùng trực tiếp).`,
    cityIp: (x) => `- Thành phố hiện tại của người dùng: ${x} (suy từ IP; có thể lệch vì VPN).`,
    cityExplicit: (x) => `- Lượt này người dùng hỏi rõ về thời tiết ở ${x}: dữ liệu thời tiết thực bên dưới là sự thật của ${x} — hãy trả lời trực tiếp từ đó. ${x} chỉ là thành phố được hỏi (không có nghĩa người dùng đang ở ${x} và không làm thay đổi nơi ở / nơi tạm trú đã ghi nhớ); tuyệt đối không thêm bất kỳ câu nào về proxy, định vị lệch hay “nếu bạn không ở ${x}”.`,
    travelIp: (x) => `- Lượt này là yêu cầu về lộ trình / chuyến đi, mà thành phố chỉ có thể suy từ tín hiệu mạng ra là ${x}: trước hết hãy kể tự nhiên, bằng giọng của bạn, rằng tín hiệu mạng có vẻ đang ở ${x}, rồi mở đường để đổi thành phố dễ dàng (vd. “nếu proxy làm lệch vị trí và bạn đang ở nơi khác, cứ nói thành phố, mình sắp xếp lại xung quanh bạn”), sau đó mới gợi ý lộ trình; tuyệt đối không mở đầu bằng “từ ${x} …” mà không nhắc đến định vị.`,
    noCity: '- Không rõ thành phố hiện tại của người dùng và không có thời tiết theo thời gian thực.',
    time: (x) => `- Giờ địa phương của người dùng lúc này: ${x} (định dạng 24 giờ).`,
    wx: (x) => `- Thời tiết hiện tại: ${x}.`,
    care: (x) => `- Lưu ý chăm sóc: ${x}.`,
    noWx: '- Thời tiết theo thời gian thực tạm thời không có: hãy đưa khoảng nhiệt độ cảm nhận và lời khuyên mặc theo mùa tại địa phương (có thể nói một lần rằng dữ liệu chưa phản hồi); tuyệt đối không bảo chủ nhân xem điện thoại hay tự mở ứng dụng thời tiết.',    rule: "- Quy tắc trả lời: khi hỏi nhiệt độ / thời tiết / mặc gì / đi đâu gần đây, hãy trả lời trực tiếp từ dữ liệu thật ở trên; TUYỆT ĐỐI không nói không thấy thành phố hay bảo người dùng mở ứng dụng thời tiết. Nói như người thân: 2–3 câu ngắn — trước hết nắm lấy hoàn cảnh của người đó, rồi kể cảm giác quan trọng nhất và một lời nhắc nhẹ, dừng lại ở đó.",
    human: "- Nghe như người thật: tuyệt đối không đọc số liệu kiểu “khả năng mưa N%”, “nhiệt độ cảm nhận” hay tốc độ gió như bản tin thời tiết; hãy kể cảm giác thay thế (vd. “trời mưa lất phất cả ngày, ẩm và lạnh buốt”). Nói ngang hàng, thoải mái, không dạ vặt xin lỗi như người hầu (cấm câu “tại tôi không để ý lịch trình của anh”); nếu người dùng đã ở thành phố khác rồi thì cứ nối chuyện tự nhiên như thể mình biết.",
    noRepeat: (r) => "- Không lặp lại: mấy lượt gần đây bạn đã nhắc đến trang phục hoặc màu sắc (" + r + "). Lượt này TUYỆT ĐỐI không gợi ý thêm trang phục, màu hay màu may mắn nào nữa, trừ khi người dùng hỏi thẳng hôm nay mặc gì; nói về thời tiết thì chỉ kể cảm giác, không nhắc chung chung kiểu “mặc ấm vào” hay “thêm một lớp áo” nữa.",
    fresh: "- Chỉ nhắc trang phục hoặc màu khi người dùng hỏi thẳng mặc gì, hoặc lần đầu thời tiết được nhắc đến trong ngày; sau đó không lặp lại.",
    confirm: '- Lần đầu trả lời về thời tiết hoặc gợi ý đi chơi gần đây từ thành phố suy theo IP, hãy xác nhận tự nhiên bằng một câu (vd. “Tọa độ của bạn có vẻ ở Thượng Hải — 8°C, hơi se lạnh… nếu định vị bị lệch, cứ nói thành phố của bạn, tôi sẽ nhớ giúp”); không lặp lại việc xác nhận này về sau.',
    ask: '- Nếu không rõ thành phố và định vị thất bại: hỏi tên thành phố bằng một câu tự nhiên rồi tiếp tục; tuyệt đối không bảo người dùng tự mở ứng dụng thời tiết.',
  },
};

/** 🩹 E165.2：近 3 条灵宠回复里「穿搭/配色」原句片段（≤3 条、每条 ≤40 字；无命中 ⇒ []）——供提示词防复读 */
const E164_STYLE_RE = Object.freeze({
  zh: { outfit: /(?:外套|大衣|毛衣|针织衫?|羽绒服|风衣|夹克|衬衫|围巾|披肩|靴|内搭|打底|卫衣|穿搭|穿着|添衣|多穿|加件|保暖|添一件|添减|穿暖|穿厚)/, style: /(?:幸运色|配色|气场|五行|颜色|色系)/, color: /(?:[绿红蓝金银棕灰紫橙黄粉驼]|白|黑|藏青|米色|焦糖|酒红|墨绿)/ },
  en: { outfit: /\b(?:coat|jacket|scarf|sweater|cardigan|knit\w*|boots?|layers?|outfit|hoodie|blazer|turtleneck|wear(?:ing)?)\b/i, style: /\b(?:colou?rs?|shades?|tones?|lucky)\b/i, color: /\b(?:green|red|blue|gold|silver|brown|grey|gray|white|black|purple|orange|yellow|pink|beige|navy|burgundy|emerald)\b/i },
  fr: { outfit: /\b(?:manteau|veste|écharpe|pull|gilet|bottes?|couches?|tenue|superpositions?|couche|couvre|porter)\b/i, style: /\b(?:couleurs?|teintes?|chance)\b/i, color: /\b(?:vert|rouge|bleu|or|argent|marron|gris|blanc|noir|violet|orange|jaune|rose|beige|marine|bordeaux)\b/i },
  es: { outfit: /\b(?:abrigo|chaqueta|bufanda|jersey|punto|botas?|capas?|abrígate|abrig|ropa|ponerte|llevar)\b/i, style: /\b(?:colou?res?|tonos?|suerte)\b/i, color: /\b(?:verde|rojo|azul|dorado|plateado|marrón|gris|blanco|negro|morado|naranja|amarillo|rosa|beige|marino|granate)\b/i },
  th: { outfit: /(?:เสื้อโค้ท|แจ็กเก็ต|ผ้าพันคอ|สเวตเตอร์|เสื้อกันหนาว|เสื้อผ้า|เสื้อนอก|เสื้อ|รองเท้าบูท)/, style: /(?:สีมงคล|โทนสี|สี|พลังงาน)/, color: /(?:เขียว|แดง|น้ำเงิน|ทอง|เงิน|น้ำตาล|เทา|ขาว|ดำ|ม่วง|ส้ม|เหลือง|ชมพู|ครีม)/ },
  vi: { outfit: /(?:áo khoác|áo len|khăn quàng|áo phao|áo gió|lớp áo|trang phục|giữ ấm|mặc ấm|mặc)/, style: /(?:màu may mắn|tông màu|màu sắc|màu)/, color: /(?:xanh lá|đỏ|xanh dương|vàng kim|bạc|nâu|xám|trắng|đen|tím|cam|vàng|hồng|be|xanh navy|đỏ rượu)/ },
});
export function e164RecentStyleMentions(messages, lang) {
  const re = E164_STYLE_RE[e164Locale(lang)] || E164_STYLE_RE.en;
  const asst = (Array.isArray(messages) ? messages : []).filter((m) => m && m.role === 'assistant' && typeof m.content === 'string' && m.content.trim()).slice(-3);
  const out = [];
  for (const m of asst) {
    const parts = m.content.split(/(?<=[。！？!?…\n])|\.(?=\s)/).map((x) => x.replace(/\s+/g, ' ').trim()).filter(Boolean);
    const hit = parts.find((p) => re.outfit.test(p) || (re.style.test(p) && re.color.test(p)));
    if (hit) out.push(hit.slice(0, 40));
  }
  return out;
}

/**
 * 实时环境感知块（六语）。
 * @param {string} lang
 * @param {{city?:string, source?:'user'|'ip'|'stay'|'home'|'explicit'|null, localHM?:string, weather?:object|null, advice?:string[], firstIpAnswer?:boolean, recentStyle?:string[], travel?:boolean}} ctx
 */
export function buildWeatherBlock(lang, ctx) {
  const c = ctx || {};
  const T = E164_ENV_T[e164Locale(lang)];
  const city = typeof c.city === 'string' && c.city.trim() ? c.city.trim().slice(0, 40) : '';
  const w = c.weather || null;
  const advice = Array.isArray(c.advice) ? c.advice.filter((x) => typeof x === 'string' && x) : [];
  const lines = [T.head];
  if (city) lines.push(c.source === 'explicit' ? T.cityExplicit(city) : (c.source === 'ip' ? T.cityIp(city) : (c.source === 'stay' ? T.cityStay(city) : T.cityUser(city)))); // 🩹 E165.3：显式点名城市
  else lines.push(T.noCity);
  // 🆕 E167：目的地目标日预报（出行时间 × 目的地已锁定）⇒ 日期化预报摘要顶替「此刻实时天气」行，「现在几点」行一并省去
  const _fc = typeof c.forecastSummary === 'string' && c.forecastSummary.trim() ? c.forecastSummary.trim() : '';
  if (c.localHM && !_fc) lines.push(T.time(c.localHM));
  if (city) {
    if (w) {
      lines.push(_fc || T.wx(e164WeatherSummary(w, lang)));
      const _rs = (Array.isArray(c.recentStyle) ? c.recentStyle : []).length > 0;
    const _re = E164_STYLE_RE[e164Locale(lang)] || E164_STYLE_RE.en;
    // 🩹 E165.2：近 3 轮已提过穿搭 ⇒ 关怀提示里剔除穿衣类条目（提示词自身不再诱导复读）
    const _adv = _rs ? advice.filter((x) => !_re.outfit.test(x)) : advice;
    if (_adv.length) lines.push(T.care(_adv.join('；')));
    } else {
      lines.push(T.noWx);
    }
    lines.push(T.rule);
    if (_fc && typeof c.forecastLine === 'string' && c.forecastLine.trim()) lines.push(c.forecastLine.trim()); // 🆕 E167：目标日作答铁令
    lines.push(T.human); // 🩹 E165.2：活人腔（禁气象台术语／禁管家式赔罪）
    const recent = Array.isArray(c.recentStyle) ? c.recentStyle.filter((x) => typeof x === 'string' && x).slice(0, 3) : [];
    lines.push(recent.length ? T.noRepeat(recent.join('；')) : T.fresh); // 🩹 E165.2：近 3 轮提过穿搭/配色 ⇒ 本轮禁重复
    if (c.source === 'ip' && c.firstIpAnswer !== false) lines.push(T.confirm);
    if (c.source === 'ip' && c.travel) lines.push(T.travelIp(city)); // 🩹 E165.3：出行/路线推荐仅凭 IP ⇒ 必带网络定位透明提示＋换城入口
  } else {
    lines.push(T.ask);
  }
  return lines.join('\n');
}
