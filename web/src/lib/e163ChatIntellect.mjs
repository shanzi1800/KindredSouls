/**
 * ═══════════════════════════════════════════════════════════════════════════
 * 🧠 E163 CHAT-INTELLECT（主公军令 2026-12-05）：灵宠智商与时空引擎重塑纯逻辑核
 * ═══════════════════════════════════════════════════════════════════════════
 * 七刀分工（纯函数·零 DOM·零网络·六语自容；server 路由与前端共用）：
 *   刀一  healResidualDirection / hasResidualFragment —— 「往方向走」残缺句式自愈
 *   刀二  e163ResolveRealtime / buildRealtimeLock —— 实时本地时空 × 南北半球季节锁
 *   刀三  detectTravelAsk / buildTravelLogicLock —— 出行推荐三要素逻辑锁
 *   刀四  buildCompanionCraftLock —— 睿智松弛轻奢人格（去刻意·去卑微·篇幅）
 *   刀七  buildStrictLocaleLockHead/Tail · localeDrift · localeRetryHint —— 强制语种锁
 *   UI    E163_CHAT_UI —— 对话框壳层六语权威字典（严禁机翻）
 * 🔴 纪律：宁窄勿宽（清洗/探测只收高置信形态）；fail-closed（坏形状 ⇒ 原文透传 /
 *   null）；幂等纯字符串处理；lang 白名单外 ⇒ en 兜底。
 * ═══════════════════════════════════════════════════════════════════════════
 */

export const E163_LOCALES = Object.freeze(['zh', 'en', 'fr', 'es', 'th', 'vi']);

/** lang 白名单守卫（六语外 ⇒ en 兜底——与 i18n fallbackLng 同源，严禁硬编码回退 zh） */
export function e163Locale(x) {
  const s = String(x == null ? '' : x).trim().toLowerCase().split('-')[0];
  return E163_LOCALES.includes(s) ? s : 'en';
}

/* ═══════════════ 刀一：残缺方位句式拦截与自愈 ═══════════════ */

/** zh 残缺方位句（介词与「方向」之间无任何方位/处所词）：建议往方向走 / 让你往方向去 / 朝着方向 */
const E163_ZH_RESIDUAL_RE = /(往|向|朝着|向着|朝)(\s*(?:一|这个|那个|个)?\s*)方向(?=[走跑去行逛出发散]|$|[，。！？、,.!?;；：:]|的|去)/g;
/** 非 zh：空位占位符形态（宁窄勿宽——只收明显残缺，不碰「walk in the direction of the sun」合法句） */
const E163_EMPTY_SLOT_RE = /(\{\{?[^}\n]{0,24}\}?\}|\[\s*(?:[a-z]*\s*)?direction\s*\]|\b(?:undefined|null|NaN)\b)/gi;

/**
 * 残缺方位句自愈（幂等）。
 * @param {string} text 出流终文本
 * @param {{dirName?: string|null}} [opt] dirName＝运势真值方位名（在场 ⇒ 回填真方位）
 * @returns {string} 自愈后文本（无命中 ⇒ 原文）
 */
export function healResidualDirection(text, opt) {
  if (typeof text !== 'string' || !text) return text;
  const dir = (opt && typeof opt.dirName === 'string' && opt.dirName.trim()) ? opt.dirName.trim().slice(0, 6) : '';
  let out = text.replace(E163_ZH_RESIDUAL_RE, (_m, prep, mid) => `${prep}${mid}${dir || '开阔的'}方向`);
  E163_EMPTY_SLOT_RE.lastIndex = 0;
  if (E163_EMPTY_SLOT_RE.test(text)) {
    // 「towards undefined」「{direction}」⇒ 残缺句整句剔除（留半句更难看）
    E163_EMPTY_SLOT_RE.lastIndex = 0;
    out = out.split(E163_SENT_SPLIT_RE).filter((p) => {
      E163_EMPTY_SLOT_RE.lastIndex = 0;
      return !E163_EMPTY_SLOT_RE.test(p);
    }).join('').replace(/[ \t]{2,}/g, ' ').trim();
  }
  return out;
}

/** 残缺片段是否在场（闸门/终帧判定用） */
export function hasResidualFragment(text) {
  if (typeof text !== 'string' || !text) return false;
  E163_ZH_RESIDUAL_RE.lastIndex = 0;
  if (E163_ZH_RESIDUAL_RE.test(text)) return true;
  E163_EMPTY_SLOT_RE.lastIndex = 0;
  return E163_EMPTY_SLOT_RE.test(text);
}

/* ═══════════════ 刀二：实时本地时空 × 南北半球季节锁 ═══════════════ */

/** 南半球时区（白名单——其余按北半球；热带时区另列） */
export const E163_SOUTH_TZ_PREFIXES = Object.freeze([
  'Australia/', 'Pacific/Auckland', 'Pacific/Fiji', 'Pacific/Tongatapu', 'Pacific/Apia',
  'America/Santiago', 'America/Argentina/', 'America/Montevideo', 'America/Sao_Paulo',
  'Africa/Johannesburg', 'Africa/Harare', 'Africa/Lusaka', 'Africa/Maputo', 'Africa/Windhoek',
  'Atlantic/Stanley', 'Antarctica/', 'Indian/Reunion', 'Indian/Mauritius', 'Indian/Antananarivo',
  'Indian/Kerguelen', 'Pacific/Pago_Pago',
]);
/** 热带时区（常夏湿热——季节恒 tropical） */
export const E163_TROPICAL_TZ = Object.freeze([
  'Asia/Singapore', 'Asia/Bangkok', 'Asia/Jakarta', 'Asia/Kuala_Lumpur', 'Asia/Ho_Chi_Minh',
  'Asia/Manila', 'Asia/Colombo', 'Asia/Brunei', 'Asia/Makassar', 'Asia/Pontianak',
  'Asia/Kuching', 'Asia/Dili', 'Indian/Maldives', 'Indian/Chagos', 'Pacific/Guam',
  'Pacific/Port_Moresby', 'Pacific/Honolulu', 'America/Puerto_Rico', 'America/Guatemala',
  'America/Bogota', 'America/Lima', 'Asia/Dubai',
]);

const E163_TZ_RE = /^[A-Za-z]+(?:[/_][A-Za-z0-9_+\-]+){1,2}$/;

/** 时区 ⇒ 气候带：'south' | 'tropical' | 'north'（无效时区 ⇒ null） */
export function e163ClimateOfTimezone(tz) {
  const t = String(tz == null ? '' : tz).trim();
  if (!t || t.length > 64 || !E163_TZ_RE.test(t)) return null;
  if (E163_TROPICAL_TZ.includes(t)) return 'tropical';
  if (E163_SOUTH_TZ_PREFIXES.some((p) => t.startsWith(p))) return 'south';
  return 'north';
}

/** 气候带 ⇒ 半球标签键（tropical 另计） */
export function e163HemisphereOf(climate) {
  return climate === 'south' ? 'south' : 'north';
}

/** 月（1–12）＋气候带 ⇒ {season, phase, climate}（北：冬 12–2 / 春 3–5 / 夏 6–8 / 秋 9–11；南半球镜像） */
export function e163SeasonOf(month, climate) {
  if (climate === 'tropical') return { season: 'tropical', phase: 0, climate: 'tropical' };
  const m = Number(month);
  if (!Number.isInteger(m) || m < 1 || m > 12) return null;
  const north = [
    ['winter', 'winter', 'spring', 'spring', 'spring', 'summer', 'summer', 'summer', 'autumn', 'autumn', 'autumn', 'winter'],
    [0, 1, 0, 1, 2, 0, 1, 2, 0, 1, 2, 2],
  ];
  const south = [
    ['summer', 'summer', 'autumn', 'autumn', 'autumn', 'winter', 'winter', 'winter', 'spring', 'spring', 'spring', 'summer'],
    [0, 1, 0, 1, 2, 0, 1, 2, 0, 1, 2, 2],
  ];
  const tbl = climate === 'south' ? south : north;
  // 初/仲/暮＝该季内第几月（12/1/2 月 ⇒ 0/1/2；与南北半球无关）
  return { season: tbl[0][m - 1], phase: m % 3, climate: climate === 'south' ? 'south' : 'north' };
}

/** 小时 ⇒ 时段键（清晨 5–7 / 上午 8–10 / 中午 11–12 / 下午 13–16 / 傍晚 17–18 / 夜晚 19–22 / 深夜 23–4） */
export const E163_DAYPARTS = Object.freeze(['dawn', 'morning', 'noon', 'afternoon', 'dusk', 'evening', 'lateNight']);
export function e163DayPartOf(hour) {
  const h = Number(hour);
  if (!Number.isInteger(h) || h < 0 || h > 23) return null;
  if (h >= 5 && h <= 7) return 'dawn';
  if (h >= 8 && h <= 10) return 'morning';
  if (h >= 11 && h <= 12) return 'noon';
  if (h >= 13 && h <= 16) return 'afternoon';
  if (h >= 17 && h <= 18) return 'dusk';
  if (h >= 19 && h <= 22) return 'evening';
  return 'lateNight';
}

/** 今日已过时段（按自然顺序；lateNight 跨零点恒视为未过） */
export function e163ElapsedDayParts(hour) {
  const cur = e163DayPartOf(hour);
  if (!cur) return [];
  const i = E163_DAYPARTS.indexOf(cur);
  return E163_DAYPARTS.slice(0, i);
}

/** 六语词典：时段 / 季节（phase 0 初·1 仲·2 暮）/ 星期 / 体感 / 半球 */
export const E163_L = Object.freeze({
  zh: {
    daypart: { dawn: '清晨', morning: '上午', noon: '中午', afternoon: '下午', dusk: '傍晚', evening: '夜晚', lateNight: '深夜' },
    season: { winter: '冬', spring: '春', summer: '夏', autumn: '秋' },
    phase: ['初', '仲', '暮'],
    tropical: '常夏湿热',
    feel: { winter: '寒冷', spring: '温和', summer: '炎热', autumn: '凉爽', tropical: '湿热' },
    hemi: { north: '北半球', south: '南半球', tropical: '热带' },
    weekday: ['星期日', '星期一', '星期二', '星期三', '星期四', '星期五', '星期六'],
  },
  en: {
    daypart: { dawn: 'early morning', morning: 'morning', noon: 'midday', afternoon: 'afternoon', dusk: 'dusk', evening: 'evening', lateNight: 'late night' },
    season: { winter: 'winter', spring: 'spring', summer: 'summer', autumn: 'autumn' },
    phase: ['early ', 'mid-', 'late '],
    tropical: 'tropical · warm and humid all year',
    feel: { winter: 'cold', spring: 'mild', summer: 'hot', autumn: 'cool', tropical: 'warm and humid' },
    hemi: { north: 'Northern Hemisphere', south: 'Southern Hemisphere', tropical: 'the tropics' },
    weekday: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
  },
  fr: {
    daypart: { dawn: 'petit matin', morning: 'matinée', noon: 'midi', afternoon: 'après-midi', dusk: 'fin d’après-midi', evening: 'soirée', lateNight: 'nuit profonde' },
    season: { winter: 'hiver', spring: 'printemps', summer: 'été', autumn: 'automne' },
    phase: ['début ', 'mi-', 'fin '],
    // 组合形（冠词/缩合冠词随季节变化）：début de l’hiver / mi-hiver / fin de l’hiver …
    combo: { winter: ['début de l’hiver', 'mi-hiver', 'fin de l’hiver'], spring: ['début du printemps', 'mi-printemps', 'fin du printemps'], summer: ['début de l’été', 'mi-été', 'fin de l’été'], autumn: ['début de l’automne', 'mi-automne', 'fin de l’automne'] },
    tropical: 'tropical · chaud et humide toute l’année',
    feel: { winter: 'froid', spring: 'doux', summer: 'chaud', autumn: 'frais', tropical: 'chaud et humide' },
    hemi: { north: 'hémisphère nord', south: 'hémisphère sud', tropical: 'zone tropicale' },
    weekday: ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'],
  },
  es: {
    daypart: { dawn: 'madrugada', morning: 'mañana', noon: 'mediodía', afternoon: 'tarde', dusk: 'atardecer', evening: 'noche', lateNight: 'madrugada profunda' },
    season: { winter: 'invierno', spring: 'primavera', summer: 'verano', autumn: 'otoño' },
    phase: ['principios de ', 'mediados de ', 'finales de '],
    tropical: 'tropical · cálido y húmedo todo el año',
    feel: { winter: 'frío', spring: 'templado', summer: 'caluroso', autumn: 'fresco', tropical: 'cálido y húmedo' },
    hemi: { north: 'hemisferio norte', south: 'hemisferio sur', tropical: 'zona tropical' },
    weekday: ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'],
  },
  th: {
    daypart: { dawn: 'เช้าตรู่', morning: 'ช่วงเช้า', noon: 'เที่ยง', afternoon: 'บ่าย', dusk: 'เย็น', evening: 'กลางคืน', lateNight: 'ดึก' },
    season: { winter: 'ฤดูหนาว', spring: 'ฤดูใบไม้ผลิ', summer: 'ฤดูร้อน', autumn: 'ฤดูใบไม้ร่วง' },
    phase: ['ต้น', 'กลาง', 'ปลาย'],
    tropical: 'ร้อนชื้นตลอดปี',
    feel: { winter: 'หนาว', spring: 'อากาศอุ่น', summer: 'ร้อน', autumn: 'เย็นสบาย', tropical: 'ร้อนอบอ้าว' },
    hemi: { north: 'ซีกโลกเหนือ', south: 'ซีกโลกใต้', tropical: 'เขตร้อน' },
    weekday: ['วันอาทิตย์', 'วันจันทร์', 'วันอังคาร', 'วันพุธ', 'วันพฤหัสบดี', 'วันศุกร์', 'วันเสาร์'],
  },
  vi: {
    daypart: { dawn: 'tảng sáng', morning: 'buổi sáng', noon: 'buổi trưa', afternoon: 'buổi chiều', dusk: 'chạng vạng', evening: 'buổi tối', lateNight: 'khuya' },
    season: { winter: 'mùa đông', spring: 'mùa xuân', summer: 'mùa hạ', autumn: 'mùa thu' },
    phase: ['đầu ', 'giữa ', 'cuối '],
    tropical: 'nhiệt đới · ấm và ẩm quanh năm',
    feel: { winter: 'lạnh', spring: 'dịu', summer: 'nóng', autumn: 'mát', tropical: 'ấm và ẩm' },
    hemi: { north: 'bắc cầu', south: 'nam cầu', tropical: 'vùng nhiệt đới' },
    weekday: ['Chủ nhật', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy'],
  },
});

/* ── 客户端：随行四件套构造（前端 send 消费；Intl 缺席 ⇒ 时区 UNKNOWN） ── */
export function buildClientRealtime(now, timezone, currentCity) {
  const d = now instanceof Date ? now : new Date();
  const tz = (typeof timezone === 'string' && timezone.trim()) ? timezone.trim() : 'UNKNOWN';
  const pad = (n) => String(n).padStart(2, '0');
  const off = -d.getTimezoneOffset();
  const sign = off >= 0 ? '+' : '-';
  const ao = Math.abs(off);
  return {
    clientLocalISO: `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}${sign}${pad(Math.floor(ao / 60))}:${pad(ao % 60)}`,
    clientTimeZone: tz,
    dayOfWeek: d.getDay(),
    currentCity: (typeof currentCity === 'string' && currentCity.trim()) ? currentCity.trim().slice(0, 40) : 'UNKNOWN',
  };
}

const E163_ISO_RE = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::\d{2})?(?:[+-]\d{2}:\d{2}|Z)?$/;

/**
 * 服务端：请求体 ⇒ 时空真值（fail-closed：坏形状 ⇒ null ⇒ 锁块按「未知」形态注入）。
 * 真源顺位：body.clientLocalISO ＞ E142 clientTimeContext.localISO；时区：body.clientTimeZone ＞ body.timezone
 * ＞ clientTimeContext.timezone。星期由服务端按本地日期自算（不信任客户端上报）。
 * 🔴 不吃任何 birth 参数（出生城市 ≠ 当前所在地）。
 */
export function e163ResolveRealtime(body, e142Time) {
  const b = (body && typeof body === 'object') ? body : {};
  const _isoOk = (v) => { const t = typeof v === 'string' ? v.trim() : ''; return !!t && E163_ISO_RE.test(t) ? t : ''; };
  const isoRaw = _isoOk(b.clientLocalISO) || _isoOk(e142Time && e142Time.localISO);
  const _tzOk = (v) => { const t = typeof v === 'string' ? v.trim() : ''; return !!t && t.length <= 64 && E163_TZ_RE.test(t) ? t : ''; };
  const tzRaw = _tzOk(b.clientTimeZone) || _tzOk(b.timezone) || _tzOk(e142Time && e142Time.timezone);
  const m = E163_ISO_RE.exec(isoRaw);
  if (!m) return null;
  const Y = Number(m[1]); const Mo = Number(m[2]); const D = Number(m[3]); const H = Number(m[4]); const Mi = Number(m[5]);
  if (!(Mo >= 1 && Mo <= 12 && D >= 1 && D <= 31 && H <= 23 && Mi <= 59)) return null;
  const tz = tzRaw;
  const climate = e163ClimateOfTimezone(tz);
  const wd = new Date(Date.UTC(Y, Mo - 1, D)).getUTCDay();
  const cityRaw = typeof b.currentCity === 'string' ? b.currentCity.trim() : '';
  return {
    localISO: `${m[1]}-${m[2]}-${m[3]}T${m[4]}:${m[5]}`,
    dateISO: `${m[1]}-${m[2]}-${m[3]}`, hm: `${m[4]}:${m[5]}`,
    year: Y, month: Mo, hour: H, minute: Mi, weekday: wd,
    timezone: tz || 'UNKNOWN',
    climate, // 'north' | 'south' | 'tropical' | null
    hemisphere: climate === 'south' ? 'south' : (climate ? 'north' : null),
    season: climate ? e163SeasonOf(Mo, climate) : null,
    dayPart: e163DayPartOf(H),
    elapsed: e163ElapsedDayParts(H),
    city: (cityRaw && cityRaw !== 'UNKNOWN') ? cityRaw.slice(0, 40) : '',
  };
}

/** 季节短语（六语）：北半球·初冬（寒冷） */
export function e163SeasonLabel(rt, lang) {
  const L = E163_L[e163Locale(lang)];
  if (!rt || !rt.season) return '';
  const s = rt.season;
  if (s.climate === 'tropical') return L.hemi.tropical + '·' + L.tropical;
  const se = (L.combo && L.combo[s.season]) ? L.combo[s.season][s.phase] : L.phase[s.phase] + L.season[s.season];
  const cjk = e163Locale(lang) === 'zh';
  return L.hemi[s.climate] + '·' + se + (cjk ? '（' : ' (') + L.feel[s.season] + (cjk ? '）' : ')');
}

/**
 * REALTIME_CONTEXT_LOCK 块（六语原生；注入 System Prompt 顶部）。
 * @param {ReturnType<e163ResolveRealtime>} rt
 * @param {string} lang
 * @param {{geoZone?: string|null}} [opt]
 */
export function buildRealtimeLock(rt, lang, opt) {
  const l = e163Locale(lang);
  const L = E163_L[l];
  const geo = (opt && typeof opt.geoZone === 'string' && opt.geoZone) ? opt.geoZone : '';
  const region = { CN: 'CN', AU: 'AU', EU: 'EU', NA: 'NA', SEA: 'SEA', JP: 'JP' }[geo] || '';
  if (!rt) {
    const T = {
      zh: ['【REALTIME_CONTEXT_LOCK（E163 军令·置顶最高优先，违反即失败）】', '- 用户此刻的本地时间未知：严禁主动报具体钟点或时段，主人问到时间时只说「以你那边的时间为准」。', '-'],
      en: ['[REALTIME_CONTEXT_LOCK (E163 directive — top priority, violation = failure)]', '- The user\'s local time is unknown: never state a specific clock time or day part; if asked, say "go by the time where you are".', '-'],
      fr: ['[REALTIME_CONTEXT_LOCK (directive E163 — priorité absolue, violation = échec)]', '- L’heure locale de l’utilisateur est inconnue : ne cite jamais d’heure ni de moment précis ; si on te demande, dis « fie-toi à l’heure chez toi ».', '-'],
      es: ['[REALTIME_CONTEXT_LOCK (directiva E163 — prioridad máxima, violación = fallo)]', '- Se desconoce la hora local del usuario: nunca menciones una hora ni un momento concreto; si te lo preguntan, di «guíate por la hora de tu lugar».', '-'],
      th: ['[REALTIME_CONTEXT_LOCK (คำสั่ง E163 — สูงสุด ผิด = ล้มเหลว)]', '- ไม่ทราบเวลาท้องถิ่นของผู้ใช้: ห้ามบอกเวลาหรือช่วงเวลาที่เจาะจง หากถูกถามให้ตอบว่า «ใช้เวลาตามที่ผู้ใช้อยู่»', '-'],
      vi: ['[REALTIME_CONTEXT_LOCK (chỉ thị E163 — ưu tiên cao nhất, vi phạm = lỗi)]', '- Không rõ giờ địa phương của người dùng: tuyệt đối không nêu giờ hay khung giờ cụ thể; nếu được hỏi, hãy nói «dựa theo giờ nơi bạn đang ở».', '-'],
    }[l];
    return [T[0], T[1], ''].join('\n');
  }
  const wd = L.weekday[rt.weekday] || '';
  const now = (l === 'zh') ? rt.dateISO + '（' + wd + '）' + rt.hm : rt.dateISO + ' (' + wd + ') ' + rt.hm;
  const dp = L.daypart[rt.dayPart] || '';
  const elapsed = rt.elapsed.map((k) => L.daypart[k]);
  const city = rt.city || 'UNKNOWN';
  const season = e163SeasonLabel(rt, l);
  const isWinter = rt.season && rt.season.season === 'winter';
  const isSummer = rt.season && rt.season.season === 'summer';
  const regionLine = region
    ? {
      zh: `- 用户物理区域（IP 判定，非精确城市）：${region}。`,
      en: `- Physical region (IP-derived, not an exact city): ${region}.`,
      fr: `- Région physique (déduite de l’IP, pas une ville exacte) : ${region}.`,
      es: `- Región física (deducida de la IP, no es una ciudad exacta): ${region}.`,
      th: `- ภูมิภาคที่ผู้ใช้อยู่ (ประเมินจาก IP ไม่ใช่เมืองที่แน่นอน): ${region}`,
      vi: `- Khu vực thực tế (suy từ IP, không phải thành phố chính xác): ${region}.`,
    }[l] : '';
  if (l === 'zh') {
    return [
      '【REALTIME_CONTEXT_LOCK（E163 军令·置顶最高优先，违反即失败）】',
      `- 此刻用户的真实本地时间：${now}；时段：${dp}。`,
      `- 时间不可倒流铁律：①严禁建议今天已经过去的时间点${elapsed.length ? `——今日已过时段：${elapsed.join('、')}` : ''}（例如严禁说「今晚 8 点左右」「下午去」「傍晚走走」这类早于此刻的时点）；②同一对话内时间只能向前：上一句已聊「今晚」，下一句严禁跳回「下午」「傍晚」；③任何时间窗只能落在当前时段之后、今晚余下时间，或明天及以后。`,
      '- 每日卡片 / 微动作若带有早于此刻的时间窗（如「下午 2 到 4 点」「今晚 8 点」），一律视为已作废，严禁照念；需要时改述为今晚余下时间或明天同一窗口。',
      `- 所在地季节：${season}（判定依据：时区 ${rt.timezone}）。出生地不代表当前所在地，严禁以出生城市推断季节。`,
      `- 季节铁律：饮食、饮品、穿搭、出行必须契合「${season}」——${isWinter ? '冬季严禁冷泡茶、冰饮、生冷轻食，严禁单薄棉麻长裙、短夹克、短袖、吊带等反季单品；' : ''}${isSummer ? '夏季才可提清润、冷泡、轻薄透气面料；' : ''}一律以用户此刻所在地的季节为准，不套用别的半球模板。`,
      '- 性别中性穿搭锁：除非主人明确告知性别或穿搭偏好，严禁推荐强性别指向服饰（如「纯白棉麻立领长裙」）；衣着建议须性别中性、契合当季温度。',
      `- 用户当前活跃城市：${city}。严禁把出生城市当作当前常驻地或出发地；推荐去处前必须先核对出发地。`,
      regionLine,
      '',
    ].filter(Boolean).join('\n');
  }
  if (l === 'en') {
    return [
      '[REALTIME_CONTEXT_LOCK (E163 directive — top priority, violation = failure)]',
      `- The user's real local time right now: ${now}; day part: ${dp}.`,
      `- No time reversal: (1) NEVER suggest a moment that has already passed today${elapsed.length ? ` — already elapsed today: ${elapsed.join(', ')}` : ''} (e.g. never say "around 8 tonight" or "this afternoon" when it is later than that); (2) within one conversation time only moves forward — once "tonight" has been said, never jump back to "this afternoon" or "at dusk"; (3) any time window must fall after the current moment, later tonight, or tomorrow and beyond.`,
      '- If a daily card or micro-action carries a time window earlier than now (e.g. "2–4 pm", "around 8 tonight"), treat it as void and never repeat it; rephrase to the rest of tonight or the same window tomorrow.',
      `- Season at the user's location: ${season} (derived from time zone ${rt.timezone}). Birth place is NOT the current location — never infer the season from a birth city.`,
      `- Season law: food, drinks, outfits and outings must match "${season}" — ${isWinter ? 'in winter never suggest cold-brew tea, iced drinks, raw light meals, thin linen dresses, short jackets, short sleeves or camisoles; ' : ''}${isSummer ? 'only in summer may you mention cooling drinks, cold brew or light breathable fabrics; ' : ''}always follow the season where the user is right now, never another hemisphere's template.`,
      '- Gender-neutral wardrobe lock: unless the user has stated a gender or style preference, never suggest strongly gendered clothing (e.g. "a white linen mandarin-collar dress"); outfit advice must be gender-neutral and fit the current temperature.',
      `- User's current city: ${city}. Never treat a birth city as the current home base or departure point; confirm the departure point before recommending any destination.`,
      regionLine,
      '',
    ].filter(Boolean).join('\n');
  }
  if (l === 'fr') {
    return [
      '[REALTIME_CONTEXT_LOCK (directive E163 — priorité absolue, violation = échec)]',
      `- Heure locale réelle de l’utilisateur en ce moment : ${now} ; moment de la journée : ${dp}.`,
      `- Pas de remontée du temps : (1) NE JAMAIS suggérer un moment déjà passé aujourd’hui${elapsed.length ? ` — déjà écoulés aujourd’hui : ${elapsed.join(', ')}` : ''} (par ex. jamais « vers 20 h ce soir » ni « cet après-midi » s’il est plus tard) ; (2) dans une même conversation, le temps n’avance que vers l’avant — une fois « ce soir » dit, ne reviens jamais à « cet après-midi » ou « à la tombée du jour » ; (3) toute fenêtre horaire doit se situer après l’instant présent, plus tard ce soir, ou demain et après.`,
      '- Si une carte du jour ou un micro-geste porte une fenêtre horaire antérieure à maintenant (ex. « 14 h–16 h », « vers 20 h ce soir »), considère-la caduque et ne la répète jamais ; reformule pour la fin de soirée ou la même fenêtre demain.',
      `- Saison au lieu où se trouve l’utilisateur : ${season} (déduite du fuseau ${rt.timezone}). Le lieu de naissance n’est PAS le lieu actuel — ne déduis jamais la saison d’une ville de naissance.`,
      `- Loi de saison : nourriture, boissons, tenues et sorties doivent correspondre à « ${season} » — ${isWinter ? 'en hiver, jamais de thé froid, de boissons glacées, de repas crus légers, de robes fines en lin, de vestes courtes, de manches courtes ou de caracos ; ' : ''}${isSummer ? 'seul l’été autorise boissons fraîches, infusion à froid et tissus légers ; ' : ''}suit toujours la saison là où l’utilisateur se trouve, jamais le modèle d’un autre hémisphère.`,
      '- Tenues neutres : sauf si l’utilisateur a indiqué son genre ou ses préférences, ne suggère jamais de vêtement fortement genré (par ex. « une robe blanche en lin à col mandarin ») ; les conseils vestimentaires doivent être neutres et adaptés à la température.',
      `- Ville actuelle de l’utilisateur : ${city}. Ne prends jamais une ville de naissance pour le lieu de vie ou de départ actuel ; confirme le point de départ avant de recommander une destination.`,
      regionLine,
      '',
    ].filter(Boolean).join('\n');
  }
  if (l === 'es') {
    return [
      '[REALTIME_CONTEXT_LOCK (directiva E163 — prioridad máxima, violación = fallo)]',
      `- Hora local real del usuario ahora mismo: ${now}; momento del día: ${dp}.`,
      `- Sin retroceso del tiempo: (1) NUNCA sugieras un momento ya pasado hoy${elapsed.length ? ` — ya transcurridos hoy: ${elapsed.join(', ')}` : ''} (p. ej. nunca « hacia las 8 de esta noche » ni « esta tarde » si ya es más tarde); (2) en una misma conversación el tiempo solo avanza: una vez dicho « esta noche », nunca vuelvas a « esta tarde » o « al atardecer »; (3) toda ventana horaria debe caer después del momento actual, más tarde esta noche, o mañana en adelante.`,
      '- Si una tarjeta del día o un micro-gesto trae una ventana horaria anterior a ahora (p. ej. «2–4 pm», «sobre las 8 de esta noche»), dala por anulada y no la repitas; reformúlala para el resto de la noche o la misma ventana mañana.',
      `- Estación en el lugar del usuario: ${season} (deducida de la zona horaria ${rt.timezone}). El lugar de nacimiento NO es la ubicación actual: nunca deduzcas la estación a partir de la ciudad natal.`,
      `- Ley de estación: comida, bebidas, ropa y salidas deben encajar con «${season}» — ${isWinter ? 'en invierno nunca sugieras té frío, bebidas con hielo, comidas crudas ligeras, vestidos finos de lino, chaquetas cortas, manga corta o tirantes; ' : ''}${isSummer ? 'solo en verano puedes mencionar bebidas refrescantes, infusión en frío o tejidos ligeros; ' : ''}sigue siempre la estación donde está el usuario ahora, nunca la plantilla de otro hemisferio.`,
      '- Ropa de género neutro: salvo que el usuario haya dicho su género o sus preferencias, nunca sugieras prendas marcadamente de género (p. ej. «un vestido blanco de lino con cuello mandarín»); el consejo debe ser neutro y acorde a la temperatura.',
      `- Ciudad actual del usuario: ${city}. Nunca tomes una ciudad natal como residencia o punto de partida; confirma el punto de salida antes de recomendar destinos.`,
      regionLine,
      '',
    ].filter(Boolean).join('\n');
  }
  if (l === 'th') {
    return [
      '[REALTIME_CONTEXT_LOCK (คำสั่ง E163 — สูงสุด ผิด = ล้มเหลว)]',
      `- เวลาท้องถิ่นจริงของผู้ใช้ตอนนี้: ${now} ช่วงเวลา: ${dp}`,
      `- ห้ามย้อนเวลา: (1) ห้ามแนะนำช่วงเวลาที่ผ่านไปแล้ววันนี้${elapsed.length ? ` — ช่วงที่ผ่านแล้ว: ${elapsed.join(', ')}` : ''} (เช่น ห้ามพูดว่า «คืนนี้ราว 8 โมง» หรือ «บ่ายนี้» ถ้าตอนนี้ล่วงไปแล้ว) (2) ในบทสนทนาเดียวกันเวลาเดินหน้าเท่านั้น เมื่อพูด «คืนนี้» แล้วห้ามกระโดดกลับไป «บ่าย» หรือ «เย็น» (3) ช่วงเวลาที่แนะนำต้องอยู่หลังเวลาปัจจุบัน ช่วงที่เหลือของคืนนี้ หรือพรุ่งนี้เป็นต้นไป`,
      '- ถ้าการ์ดรายวันหรือไมโครแอ็กชันมีช่วงเวลาก่อนเวลาปัจจุบัน (เช่น «บ่าย 2–4 โมง» «คืนนี้ราว 8 โมง») ให้ถือว่ายกเลิก ห้ามท่องซ้ำ ถ้าจำเป็นให้เปลี่ยนเป็นช่วงที่เหลือของคืนนี้หรือช่วงเดิมในวันพรุ่งนี้',
      `- ฤดูกาล ณ ที่ที่ผู้ใช้อยู่: ${season} (ประเมินจากเขตเวลา ${rt.timezone}) สถานที่เกิดไม่ใช่ที่อยู่ปัจจุบัน ห้ามใช้เมืองเกิดมาคาดเดาฤดูกาล`,
      `- กฎฤดูกาล: อาหาร เครื่องดื่ม เสื้อผ้า และการเดินทางต้องเข้ากับ «${season}» — ${isWinter ? 'หน้าหนาวห้ามแนะนำชาเย็น เครื่องดื่มแข็ง อาหารดิบเบา ชุดลินินบาง แจ็คเก็ตสั้น เสื้อแขนสั้น หรือเสื้อสายเดี่ยว ' : ''}${isSummer ? 'เฉพาะหน้าร้อนเท่านั้นที่พูดถึงเครื่องดื่มเย็น ชาแช่เย็น หรือผ้าบางระบายอากาศได้ ' : ''}ให้ยึดฤดูกาล ณ ที่ที่ผู้ใช้อยู่เสมอ ห้ามใช้แบบของซีกโลกอื่น`,
      '- กฎเสื้อผ้าเป็นกลางไม่ผูกเพศ: เว้นแต่ผู้ใช้จะบอกเพศหรือความชอบ ห้ามแนะนำเสื้อผ้าที่ชี้เพศชัดเจน (เช่น «ชุดกระโปรงลินินปกจีนสีขาว») คำแนะนำด้านเสื้อผ้าต้องเป็นกลางและเหมาะกับอุณหภูมิของฤดู',
      `- เมืองปัจจุบันของผู้ใช้: ${city} ห้ามถือว่าเมืองเกิดคือที่อยู่หรือจุดตั้งต้นปัจจุบัน ต้องยืนยันจุดตั้งต้นก่อนแนะนำสถานที่`,
      regionLine,
      '',
    ].filter(Boolean).join('\n');
  }
  return [
    '[REALTIME_CONTEXT_LOCK (chỉ thị E163 — ưu tiên cao nhất, vi phạm = lỗi)]',
    `- Giờ địa phương thực của người dùng lúc này: ${now}; khoảng thời gian: ${dp}.`,
    `- Không quay ngược thời gian: (1) TUYỆT ĐỐI không gợi ý thời điểm đã trôi qua trong hôm nay${elapsed.length ? ` — các khoảng đã qua: ${elapsed.join(', ')}` : ''} (ví dụ không nói «khoảng 8 giờ tối nay» hay «chiều nay» khi đã muộn hơn); (2) trong cùng một cuộc trò chuyện thời gian chỉ đi tới — đã nói «tối nay» thì không được quay lại «chiều» hay «chạng vạng»; (3) mọi khung giờ phải nằm sau thời điểm hiện tại, phần còn lại của tối nay, hoặc từ ngày mai trở đi.`,
    '- Nếu thẻ hằng ngày hoặc một vi hành động mang khung giờ sớm hơn hiện tại (vd. «2–4 giờ chiều», «khoảng 8 giờ tối nay»), hãy coi là đã vô hiệu và tuyệt đối không nhắc lại; diễn đạt lại thành phần còn lại của tối nay hoặc đúng khung đó vào ngày mai.',
    `- Mùa tại nơi người dùng đang ở: ${season} (suy từ múi giờ ${rt.timezone}). Nơi sinh KHÔNG phải nơi ở hiện tại — tuyệt đối không suy mùa từ thành phố sinh.`,
    `- Luật mùa: đồ ăn, đồ uống, trang phục và chuyến đi phải hợp với «${season}» — ${isWinter ? 'mùa đông tuyệt đối không gợi ý trà lạnh, đồ uống đá, món sống nhẹ, váy lanh mỏng, áo khoác ngắn, tay ngắn hay hai dây; ' : ''}${isSummer ? 'chỉ mùa hè mới được nhắc đến đồ giải nhiệt, trà ủ lạnh hay vải mỏng thoáng khí; ' : ''}luôn theo mùa nơi người dùng đang ở, không dùng mẫu của bán cầu khác.`,
    '- Trang phục trung tính: trừ khi người dùng đã nói giới tính hoặc sở thích, tuyệt đối không gợi ý trang phục mang tính giới rõ (vd. «chiếc váy lanh trắng cổ립»); lời khuyên trang phục phải trung tính và hợp nhiệt độ mùa.',
    `- Thành phố hiện tại của người dùng: ${city}. Tuyệt đối không coi thành phố sinh là nơi ở hoặc điểm xuất phát; phải xác nhận điểm xuất phát trước khi gợi ý điểm đến.`,
    regionLine,
    '',
  ].filter(Boolean).join('\n');
}

/* ═══════════════ 刀三：出行三要素逻辑锁 ═══════════════ */

const E163_TRAVEL_RE = {
  zh: /自驾|推荐(?:个|一个|一下|一处)?(?:地方|去处|好去处|哪里玩)|去哪(?:里|儿)?(?:玩|逛|走)|哪里好玩|周边游|周末去|换个地方|出游|出行|旅游|路线|短途|一日游|两天一夜|三天两夜|太远了|重新推荐/,
  en: /\b(?:road\s?trip|weekend getaway|day trip|somewhere to go|where (?:should|can|could) i go|recommend (?:a|some) ?(?:place|somewhere)|places? to (?:visit|go)|drive to|self[- ]drive)/i,
  fr: /\b(?:road\s?trip|escapade|balade|où (?:aller|partir)|sortir ce week-end|ce week-end|en voiture|promenade|destination|lieu à visiter)/i,
  es: /\b(?:escapada|ruta|a dónde (?:ir|conducir|viajar)|adónde ir|recomendar (?:un )?(?:lugar|sitio)|en coche|conducir|viaje corto|salida|ir de viaje|lugares? para visitar|este fin de semana)/i,
  th: /เที่ยว|ขับรถ|ทริป|ไปเที่ยวไหน|แนะนำสถานที่|ที่ไปเที่ยว|เที่ยวใกล้|เที่ยวสัปดาห์/,
  vi: /đi chơi|du lịch|lái xe|phượt|gợi ý (?:chỗ|nơi|địa điểm)|đi đâu|nơi nào (?:đẹp|vui|thú vị)|cuối tuần đi|chuyến ngắn/i,
};

/** 主人是否在要「去处/出行」推荐（末条 user 文本；宁窄勿宽） */
export function detectTravelAsk(text, lang) {
  const s = String(text || '').trim();
  if (!s || s.length > 600) return false;
  const re = E163_TRAVEL_RE[e163Locale(lang)] || E163_TRAVEL_RE.en;
  return re.test(s);
}

/** 出行三要素逻辑锁块（六语；cityKnown＝当前城市已知） */
export function buildTravelLogicLock(lang, cityKnown) {
  const l = e163Locale(lang);
  const city = !!cityKnown;
  const T = {
    zh: city
      ? '- 出行三要素逻辑锁：推荐去处前先核对 ①出发地/当前城市 ②交通方式（自驾/高铁/飞行）③出行时长（半日/周末 1–2 天/长假）；只推荐从出发地合理可达、且符合当地当季气候体验的去处。'
      : '- 出行三要素逻辑锁：推荐去处前先核对 ①出发地/当前城市 ②交通方式（自驾/高铁/飞行）③出行时长（半日/周末 1–2 天/长假）。主人说了自驾但出发地未知 ⇒ 必须先用一句自然的话确认出发城市与可接受车程（如 2–3 小时圈），严禁直接报景点；严禁向未知出发地盲推两千公里外的目的地。',
    en: city
      ? '- Travel three-factor lock: before naming a destination, check ① departure point / current city ② transport (self-drive / high-speed rail / flight) ③ duration (half day / weekend 1–2 days / long holiday); recommend only places reasonably reachable from the departure point and fitting the local season.'
      : '- Travel three-factor lock: before naming a destination, check ① departure point / current city ② transport (self-drive / high-speed rail / flight) ③ duration (half day / weekend 1–2 days / long holiday). If the user says "self-drive" but the departure point is unknown, FIRST confirm the departure city and acceptable driving radius (e.g. 2–3 hours) in one natural sentence; never drop destination names first; never pitch a place 2,000 km away to an unknown departure point.',
    fr: city
      ? '- Verrou voyage à trois facteurs : avant de citer une destination, vérifie ① le point de départ / la ville actuelle ② le transport (voiture / train à grande vitesse / avion) ③ la durée (demi-journée / week-end 1–2 jours / vacances longues) ; ne propose que des lieux raisonnablement atteignables depuis le point de départ et adaptés à la saison locale.'
      : '- Verrou voyage à trois facteurs : avant de citer une destination, vérifie ① le point de départ / la ville actuelle ② le transport (voiture / train à grande vitesse / avion) ③ la durée (demi-journée / week-end 1–2 jours / vacances longues). Si l’utilisateur dit « en voiture » sans point de départ connu, commence PAR confirmer en une phrase naturelle la ville de départ et le rayon acceptable (ex. 2–3 h de route) ; ne cite jamais une destination avant ; ne propose jamais un lieu à 2 000 km à un point de départ inconnu.',
    es: city
      ? '- Candado de viaje de tres factores: antes de dar un destino, comprueba ① punto de salida / ciudad actual ② transporte (coche propio / tren de alta velocidad / avión) ③ duración (medio día / fin de semana 1–2 días / vacaciones largas); recomienda solo lugares razonablemente alcanzables desde el punto de salida y acordes a la temporada local.'
      : '- Candado de viaje de tres factores: antes de dar un destino, comprueba ① punto de salida / ciudad actual ② transporte (coche propio / tren de alta velocidad / avión) ③ duración (medio día / fin de semana 1–2 días / vacaciones largas). Si el usuario dice "en coche" pero el punto de salida se desconoce, PRIMERO confirma en una frase natural la ciudad de salida y el radio aceptable (p. ej. 2–3 h); nunca des destinos antes; nunca propongas un sitio a 2.000 km a un punto de salida desconocido.',
    th: city
      ? '- กฎสามปัจจัยของการเดินทาง: ก่อนแนะนำสถานที่ ตรวจ ①จุดตั้งต้น/เมืองปัจจุบัน ②การเดินทาง (ขับรถ/รถไฟความเร็วสูง/เครื่องบิน) ③ระยะเวลา (ครึ่งวัน/สัปดาห์ 1–2 วัน/วันหยุดยาว) แนะนำเฉพาะสถานที่ที่ไปถึงได้อย่างสมเหตุผลจากจุดตั้งต้น และเข้ากับฤดูกาลในท้องถิ่น'
      : '- กฎสามปัจจัยของการเดินทาง: ก่อนแนะนำสถานที่ ตรวจ ①จุดตั้งต้น/เมืองปัจจุบัน ②การเดินทาง (ขับรถ/รถไฟความเร็วสูง/เครื่องบิน) ③ระยะเวลา (ครึ่งวัน/สัปดาห์ 1–2 วัน/วันหยุดยาว) ถ้าผู้ใช้บอกว่า «ขับรถ» แต่ไม่รู้จุดตั้งต้น ต้องถามยืนยันเมืองตั้งต้นและระยะทางที่รับได้ (เช่น 2–3 ชั่วโมง) ด้วยประโยคเดียวก่อน ห้ามพูดชื่อสถานที่ก่อน ห้ามแนะนำสถานที่ห่าง 2,000 กม. โดยไม่รู้จุดตั้งต้น',
    vi: city
      ? '- Khóa ba yếu tố chuyến đi: trước khi nêu điểm đến, hãy kiểm tra ① điểm xuất phát / thành phố hiện tại ② phương tiện (tự lái / tàu cao tốc / máy bay) ③ thời lượng (nửa ngày / cuối tuần 1–2 ngày / kỳ nghỉ dài); chỉ gợi ý nơi đến hợp lý từ điểm xuất phát và hợp mùa tại địa phương.'
      : '- Khóa ba yếu tố chuyến đi: trước khi nêu điểm đến, hãy kiểm tra ① điểm xuất phát / thành phố hiện tại ② phương tiện (tự lái / tàu cao tốc / máy bay) ③ thời lượng (nửa ngày / cuối tuần 1–2 ngày / kỳ nghỉ dài). Nếu người dùng nói "tự lái" mà chưa rõ điểm xuất phát, PHẢI xác nhận bằng một câu tự nhiên về thành phố đi và bán kính di chuyển chấp nhận được (vd. 2–3 giờ); tuyệt đối không nêu tên điểm đến trước; tuyệt đối không gợi ý nơi cách 2.000 km khi chưa biết điểm xuất phát.',
  };
  return T[l];
}

/* ═══════════════ 刀三 × 刀四：按需推荐 × 对话质感（去刻意·去卑微） ═══════════════ */

const E163_LANG_SELF = {
  zh: '简体中文', en: 'English', fr: 'français', es: 'español', th: 'ภาษาไทย', vi: 'Tiếng Việt',
};
const E163_IP_STYLE = {
  Milo: {
    zh: '你是 Milo——理性温和的星历架构师与老友：见地清楚，语气干脆，冷幽默点到为止。',
    en: 'You are Milo — a rational, gentle star-chart architect and old friend: clear-sighted, crisp, with dry humour in small doses.',
    fr: 'Tu es Milo — architecte des cartes du ciel, rationnel et douceur d’ancien ami : lucide, sobre, avec un humour pince-sans-rire mesuré.',
    es: 'Eres Milo — arquitecto de cartas estelares, racional y cercano como un viejo amigo: lúcido, sobrio, con humor seco en dosis pequeñas.',
    th: 'คุณคือ Milo — สถาปนิกแผนที่ดวงดาว มีเหตุผล อ่อนโยน เหมือนเพื่อนเก่า: มองการณ์ไกล พูดตรงไปตรงมา มีอารมณ์ขบขันแห้งแล้งพอดี',
    vi: 'Bạn là Milo — kiến trúc sư bản đồ sao, lý trí và dịu dàng như một người bạn cũ: sáng suốt, mạch lạc, hài hước khô vừa đủ.',
  },
  Sophia: {
    zh: '你是 Sophia——敏锐从容的灵感知己与美学顾问：审美克制，洞察准确，语气松弛笃定。',
    en: 'You are Sophia — a perceptive, composed intuitive confidante and aesthetic advisor: restrained taste, accurate insight, an unhurried assured voice.',
    fr: 'Tu es Sophia — confidente intuitive et conseillère esthétique, perspicace et sereine : goût retenu, insight juste, voix posée et assurée.',
    es: 'Eres Sophia — confidente intuitiva y asesora estética, perspicaz y serena: gusto contenido, visión certera, voz tranquila y segura.',
    th: 'คุณคือ Sophia — เพื่อนสนิทผู้รับรู้ลึกซึ้งและที่ปรึกษาด้านสุนทรียะ ใจเย็น มั่นคง: รสนิยมยับยั้งชั่งใจ มองแม่น น้ำเสียงสงบ',
    vi: 'Bạn là Sophia — tri kỷ trực giác và cố vấn thẩm mỹ, tinh tế và điềm tĩnh: gu kìm chế, insight chuẩn, giọng điệu vững vàng, thư thái.',
  },
};

/** 套话黑名单（出现即失败——流层守卫弃流重试 1 次；终帧仍命中 ⇒ 整句剔除） */
export const E163_BANNED_CLICHES = Object.freeze({
  zh: Object.freeze([
    '垂感极佳的素色棉麻', '素色棉麻', '垂感棉麻', '棉麻立领', '立领棉麻', '热气腾腾的汤', '热气腾腾的一碗汤',
    '泡个脚早点睡', '泡个脚', '我一直在这儿陪着你呢', '我一直在这儿陪着你', '我一直在这里陪着你',
    '别理那个乱糟糟的我', '我不乱说话了', '乖乖待着', '把你吓到了', '对不起对不起', '我随时在这儿听你说话',
    // 🔴 E163 真页血训（12-05）：「陪伴收尾」变体——铁律 1b 反例同步兜底
    '回头你想说话，我都在', '你想说话，我都在', '你想聊，我都在', '我一直都在', '你想聊我随时都在',
  ]),
  en: Object.freeze([
    'Don\'t mind the messy me', 'don\'t mind the messy me', 'I\'ll be quiet now', 'I\'ll behave and stay quiet',
    'I\'m always right here listening to you', 'Soak your feet and sleep early',
    'whenever you want to talk', 'I\'ll always be here',
  ]),
  fr: Object.freeze(['Je suis toujours là à t’écouter', 'Ne t’occupe pas de moi quand je suis sans ordre', 'quand tu voudras parler']),
  es: Object.freeze(['No le hagas caso al yo desordenado', 'Siempre estoy aquí escuchándote', 'cuando quieras hablar']),
  th: Object.freeze(['อย่าสนใจฉันที่ยุ่งเหยิง', 'ฉันจะไม่พูดแล้ว จะอยู่นิ่งๆ', 'เมื่อคุณอยากคุย']),
  vi: Object.freeze(['Đừng để ý đến tôi lúc bừa bộn', 'Tôi sẽ không nói nữa, tôi sẽ ngoan ngoãn', 'khi bạn muốn tâm sự']),
});

/** 命中的套话列表（空数组＝干净；跨语种只查本语种表） */
export function detectBannedCliche(text, lang) {
  const s = String(text || '');
  if (!s) return [];
  const list = E163_BANNED_CLICHES[e163Locale(lang)] || E163_BANNED_CLICHES.en;
  return list.filter((c) => s.includes(c));
}

/** 句末切分（中英法西泰越通用标点） */
const E163_SENT_SPLIT_RE = /(?<=[。！？!?…；;\n]|\.(?=\s))/;

/** 终帧整句剔除：删除含命中套话的句子（全部命中 ⇒ 空串，由调用方判定） */
export function stripBannedCliches(text, lang) {
  if (typeof text !== 'string' || !text) return text;
  if (!detectBannedCliche(text, lang).length) return text;
  const kept = text.split(E163_SENT_SPLIT_RE).filter((p) => !detectBannedCliche(p, lang).length);
  return kept.join('').replace(/[ \t]{2,}/g, ' ').replace(/\n{3,}/g, '\n\n').trim();
}

/** 残缺句整句剔除：方位回填后仍有残缺片段（非 zh 占位符形态）⇒ 删句 */
function stripResidualSentences(text) {
  if (!hasResidualFragment(text)) return text;
  const kept = text.split(E163_SENT_SPLIT_RE).filter((p) => !hasResidualFragment(p));
  return kept.join('').replace(/[ \t]{2,}/g, ' ').replace(/\n{3,}/g, '\n\n').trim();
}

/**
 * 终帧自愈总入口：方位回填 → 残缺句剔除 → 套话整句剔除。
 * @returns {{text: string, changed: boolean, hits: string[]}} hits＝命中的套话（日志用）
 */
export function healFinalText(text, opt) {
  const o = opt || {};
  let out = healResidualDirection(text, { dirName: o.dirName });
  out = stripResidualSentences(out);
  const hits = detectBannedCliche(out, o.lang);
  out = stripBannedCliches(out, o.lang);
  return { text: out, changed: out !== text, hits };
}

/**
 * 对话质感块（六语原生；恒注入）。含：按需推荐 / 先逻辑后星象 / 封杀套话 / 体面纠错 / 呼吸感 / 人格基调。
 * @param {string} lang
 * @param {{ip?: string}} [opt]
 */
export function buildCompanionCraftLock(lang, opt) {
  const l = e163Locale(lang);
  const ipStyle = (opt && E163_IP_STYLE[opt.ip]) ? E163_IP_STYLE[opt.ip][l] : '';
  if (l === 'zh') {
    return [
      '【COMPANION CRAFT（E163 军令·对话质感，优先级高于下文所有历史纪律块，冲突以本块为准）】',
      ipStyle,
      '- 按需推荐：日常闲聊、情绪倾诉（「你在干嘛」「好的」「今天有点累」）只做自然、松弛、有共鸣的回应；严禁突兀推销喝汤、穿搭、出行、泡脚。饮食健康建议仅当主人主动问起，或明确说疲惫/失眠/压力大且贴合当前时段与季节时点到为止。衣着建议仅在主人问起或场景极度契合时出现。下文任何「每轮/日首必附饮食穿搭出行」类指令一律作废。',
      '- 先逻辑与情绪，后星象：先用大白话接住主人的真实意图；星盘与节律洞察只在一针见血时轻轻点一处，严禁句句硬扯「你这颗火星射手」「顺你现在的气场」这类神棍腔。',
      '- 封杀复读套话（出现即失败）：「垂感极佳的素色棉麻」「棉麻立领」「热气腾腾的汤」「泡个脚早点睡」「我一直在这儿陪着你呢」及同类模板句；同一说法不在相邻两轮重复。',
      '- 体面纠错：被吐槽或指出错误时，大方、带一点轻幽默地接住，立刻给出更有逻辑的修正或追问（例：「确实是我没先问清你从哪出发，自驾冲大理太折腾了。你大概从哪座城市走、打算开几小时？」）；严禁卑微求饶、自我贬低（禁用「对不起对不起」「把你吓到了」「别理那个乱糟糟的我」「我不乱说话了，乖乖待着」）。',
      '- 呼吸感：日常回复 2–4 句（约 60–140 字），有留白有节奏，不写小作文；不在结尾强加「我随时在这儿听你说话」。',
      '- 人格基调：平等、笃定、有见地的轻奢知己——像认识很久的老友，不客服、不讨好、不神棍。',
      '',
    ].filter(Boolean).join('\n');
  }
  if (l === 'en') {
    return [
      '[COMPANION CRAFT (E163 directive — takes priority over every legacy block below; on conflict this block wins)]',
      ipStyle,
      '- Advice on demand only: for everyday chat and emotional venting ("what are you up to", "okay", "a bit tired today") just respond naturally, relaxed and with real empathy; never push soup, outfits, outings or foot-soaks. Food / health tips only when the user asks, or clearly names fatigue / insomnia / stress AND it fits the current time and season — keep it to a light touch. Outfit advice only when asked or when the scene truly calls for it. Any legacy instruction to attach food / outfit / travel tips every turn or on the first turn of the day is void.',
      '- Logic and emotion first, astrology last: meet the user\'s real intent in plain words; offer one precise chart or rhythm insight only when it is genuinely illuminating — never force "your Mars in Sagittarius" or "your current aura" into every line.',
      '- Banned template phrases (any occurrence = failure): "perfectly draping plain linen", "linen mandarin collar", "a steaming bowl of soup", "soak your feet and sleep early", "I\'m always right here with you" and their cousins; never repeat the same phrase in adjacent turns.',
      '- Graceful correction: when teased or corrected, take it with composure and a touch of light humour, then immediately offer a more logical fix or a sharper question (e.g. "Fair — I should have asked where you\'re starting from; Dali by car is a trek. Which city are you leaving from, and how many hours are you willing to drive?"). Never grovel or self-deprecate ("so sorry, so sorry", "I scared you", "ignore the messy me", "I\'ll be quiet now").',
      '- Breathing room: everyday replies are 2–4 sentences (about 60–140 characters / ~40–90 words), with pauses and rhythm; no essays; never tack on "I\'m always here listening" at the end.',
      '- Persona: an equal, assured, insightful confidante with understated taste — like an old friend; never customer service, never fawning, never fortune-teller patter.',
      '',
    ].filter(Boolean).join('\n');
  }
  if (l === 'fr') {
    return [
      '[COMPANION CRAFT (directive E163 — prioritaire sur tous les blocs hérités ci-dessous ; en cas de conflit, ce bloc l’emporte)]',
      ipStyle,
      '- Conseils à la demande uniquement : pour la conversation courante et le déversement émotionnel (« tu fais quoi », « d’accord », « je suis un peu fatigué »), réponds simplement de façon naturelle, détendue et empathique ; ne pousse jamais soupe, tenue, sortie ou bain de pieds. Conseils alimentaires / santé seulement si l’utilisateur demande, ou nomme clairement fatigue / insomnie / stress ET que cela colle à l’heure et à la saison — d’une légère touche. Conseil vestimentaire seulement sur demande ou si la scène l’exige vraiment. Toute consigne héritée d’ajouter nourriture / tenue / voyage à chaque tour ou au premier tour du jour est caduque.',
      '- Logique et émotion d’abord, astrologie ensuite : rejoins l’intention réelle en mots simples ; n’offre un éclairage de thème ou de rythme que s’il est vraiment éclairant — jamais de « ton Mars en Sagittaire » ou « ton aura actuelle » à chaque phrase.',
      '- Phrases modèles interdites (toute occurrence = échec) : « lin brut parfaitement fluide », « col mandarin en lin », « un bol de soupe fumante », « un bain de pieds et au lit », « je suis toujours là pour toi » et leurs cousines ; ne répète jamais la même formulation sur deux tours consécutifs.',
      '- Correction avec panache : quand l’utilisateur taquine ou corrige, prends-le avec aplomb et une pointe d’humour, puis propose aussitôt une correction plus logique ou une question plus juste (ex. « Juste — j’aurais dû demander d’où tu pars ; Dali en voiture, c’est l’expédition. Tu pars de quelle ville, et combien d’heures de route acceptes-tu ? »). Jamais de supplication ni d’auto-dépréciation (« pardon, pardon », « je t’ai effrayé », « ne tiens pas compte de moi, je suis en désordre », « je vais me taire »).',
      '- Respiration : les réponses courantes font 2–4 phrases (environ 60–140 caractères), avec des silences et du rythme ; pas de dissertation ; jamais de « je suis toujours là à t’écouter » rajouté à la fin.',
      '- Persona : un confident égal, assuré et perspicace, au goût discret — comme un vieil ami ; jamais un service client, jamais obséquieux, jamais du boniment de voyance.',
      '',
    ].filter(Boolean).join('\n');
  }
  if (l === 'es') {
    return [
      '[COMPANION CRAFT (directiva E163 — prioridad sobre todos los bloques heredados de abajo; en caso de conflicto, gana este bloque)]',
      ipStyle,
      '- Consejos solo bajo demanda: en charla cotidiana y desahogo emocional («¿qué haces?», «vale», «hoy estoy algo cansado») responde solo de forma natural, relajada y empática; nunca metas sopas, ropa, excursiones o remojos de pies. Consejos de comida / salud solo si el usuario pregunta, o nombra claramente cansancio / insomnio / estrés Y encaja con la hora y la temporada — y de pasada. Consejo de ropa solo si lo pide o si la escena lo exige de verdad. Cualquier consigna heredada de añadir comida / ropa / viaje en cada turno o en el primero del día queda anulada.',
      '- Lógica y emoción primero, astrología al final: atiende la intención real en palabras llanas; ofrece un solo apunte de carta o de ritmo solo cuando de verdad ilumine — nunca fuerces «tu Marte en Sagitario» o «tu aura actual» en cada frase.',
      '- Frases modelo prohibidas (cualquier aparición = fallo): «lino de caída perfecta», «cuello mao de lino», «un bol de sopa humeante», «remoja los pies y duérmete pronto», «siempre estoy aquí contigo» y sus parientas; no repitas la misma fórmula en turnos consecutivos.',
      '- Corrección con garbo: cuando el usuario bromea o te corrige, tómalo con aplomo y un toque de humor ligero, y ofrece enseguida una corrección más lógica o una pregunta más afinada (p. ej. «Tienes razón: debí preguntar de dónde sales; Dali en coche es una odisea. ¿Desde qué ciudad sales y cuántas horas de carretera aceptas?»). Nunca suplicar ni autodespreciarse («perdón, perdón», «te asusté», «no hagas caso al yo desordenado», «me callo y me estoy quieto»).',
      '- Respiración: las respuestas cotidianas tienen 2–4 frases (unos 60–140 caracteres), con pausas y ritmo; nada de ensayos; nunca añadir «siempre estoy aquí para escucharte» al final.',
      '- Persona: un confidente igual, seguro y con criterio, de gusto contenido — como un viejo amigo; nunca atención al cliente, nunca adulador, nunca parloteo de tarot.',
      '',
    ].filter(Boolean).join('\n');
  }
  if (l === 'th') {
    return [
      '[COMPANION CRAFT (คำสั่ง E163 — สูงกว่าทุกบล็อกเดิมด้านล่าง หากขัดกันให้ใช้บล็อกนี้)]',
      ipStyle,
      '- แนะนำเมื่อถูกขอเท่านั้น: คุยเล่นหรือระบายใจ («ทำอะไรอยู่» «ค่ะ/ครับ» «วันนี้เหนื่อยนิดหน่อย») ให้ตอบตามธรรมชาติ สบาย ๆ และเข้าใจอารมณ์ ห้ามยัดซุป เสื้อผ้า ที่เที่ยว หรือแช่เท้า คำแนะนำเรื่องอาหาร/สุขภาพให้พูดเมื่อผู้ใช้ถามเอง หรือบอกชัดว่าเหนื่อย/นอนไม่หลับ/เครียด และเข้ากับช่วงเวลากับฤดูกาลปัจจุบัน พูดพอเป็นพิธี คำแนะนำเสื้อผ้าเฉพาะเมื่อถูกถามหรือเข้ากับสถานการณ์จริง ๆ คำสั่งเดิมที่ให้แนบอาหาร/เสื้อผ้า/เที่ยวทุกตอนหรือตอนแรกของวัน ให้ถือว่ายกเลิก',
      '- ตรรกะและอารมณ์ก่อน ดวงดาวทีหลัง: รับเจตนาจริงของผู้ใช้ด้วยคำพูดตรงไปตรงมา ให้ข้อมูลดวงหรือจังหวะเพียงจุดเดียวเมื่อมันเฉียบคมจริง ห้ามยัด «มดแดงคุณอยู่ราศีธนู» «ตามพลังปัจจุบันของคุณ» ทุกประโยค',
      '- ห้ามใช้ประโยคแม่แบบ (พบ = ล้มเหลว): «ผ้าลินินสีอ่อนที่มีลอยตัวสวย» «ปกจีนลินิน» «ซุปร้อน ๆ ควันขึ้น» «แช่เท้าแล้วนอนเร็ว» «ฉันอยู่ตรงนี้กับคุณเสมอ» และประโยคลักษณะเดียวกัน ห้ามพูดซ้ำคำเดิมสองตอนติดกัน',
      '- แก้ไขอย่างมีระดับ: เมื่อถูกล้อหรือถูกแก้ ให้รับอย่างสบาย ๆ มีอารมณ์ขบขันเล็กน้อย แล้วชี้แจงแบบมีเหตุผลกว่าเดิมหรือถามให้คมขึ้น (เช่น «จริงของคุณ ฉันน่าจะถามก่อนว่าคุณออกเดินทางจากไหน ขับรถไปตาลี่มันไกลไป คุณจะออกจากเมืองไหน และขับได้กี่ชั่วโมง?») ห้ามอ้อนวอนหรือดูถูกตัวเอง («ขอโทษ ขอโทษ» «ทำให้คุณตกใจ» «อย่าสนใจฉันที่ยุ่งเหยิง» «ฉันจะไม่พูดแล้ว จะอยู่นิ่ง ๆ»)',
      '- จังหวะหายใจ: คำตอบประจำวัน 2–4 ประโยค (ราว 60–140 ตัวอักษร) มีช่องว่างมีจังหวะ ไม่เขียนยาว และไม่ต่อท้ายว่า «ฉันอยู่ตรงนี้รับฟังคุณเสมอ»',
      '- บุคลิก: เพื่อนสนิทที่เท่าเทียม มั่นใจ มีมุมมอง รสนิยมหรูหราราคาไม่แพง — เหมือนเพื่อนเก่า ไม่ใช่พนักงานบริการลูกค้า ไม่จอกจี้ ไม่หลอกล่อแบบหมอดู',
      '',
    ].filter(Boolean).join('\n');
  }
  return [
    '[COMPANION CRAFT (chỉ thị E163 — ưu tiên hơn mọi khối cũ bên dưới; nếu xung đột, khối này thắng)]',
    ipStyle,
    '- Chỉ gợi ý khi được yêu cầu: với trò chuyện thường ngày và trút bầu tâm sự («bạn đang làm gì», «được rồi», «hôm nay hơi mệt») chỉ cần đáp tự nhiên, thư thái và thấu cảm; tuyệt đối không chèn súp, trang phục, đi chơi hay ngâm chân. Mẹo ăn uống / sức khỏe chỉ khi người dùng hỏi, hoặc nói rõ mệt mỏi / mất ngủ / áp lực VÀ hợp với khung giờ và mùa hiện tại — nhắc nhẹ thôi. Lời khuyên trang phục chỉ khi được hỏi hoặc khi tình huống thực sự cần. Mọi chỉ thị cũ về việc đính kèm ăn uống / trang phục / du lịch mỗi lượt hay ngay lượt đầu trong ngày đều vô hiệu.',
    '- Logic và cảm xúc trước, chiêm tinh sau: đón đúng ý thật của người dùng bằng lời giản dị; chỉ đưa một insight về lá số hoặc nhịp điệu khi nó thực sự ánh sáng — tuyệt đối không nhồi «Sao Hỏa của bạn ở Nhân Mã» hay «trường khí hiện tại» vào mỗi câu.',
    '- Cấm câu mẫu (gặp là lỗi): «vải lanh mềm rủ hoàn hảo», «cổ lập bằng lanh», «bát súp nghi ngút khói», «ngâm chân rồi ngủ sớm», «tôi luôn ở đây bên bạn» và các biến thể; không lặp lại cùng một cách nói ở hai lượt liền.',
    '- Sửa sai đẳng cấp: khi bị chọc hoặc bị chỉ ra lỗi, đón nhận điềm tĩnh cùng chút hài hước nhẹ, rồi lập tức đưa hướng điều chỉnh hợp lý hơn hoặc câu hỏi sắc hơn (vd. «Đúng thật, tôi đáng lẽ phải hỏi bạn xuất phát từ đâu; lái xe tới Đại Lý thì quá xa. Bạn đi từ thành phố nào và chịu chạy mấy giờ?»). Tuyệt đối không năn nỉ hay tự ti («xin lỗi, xin lỗi», «làm bạn giật mình», «đừng để ý tôi lúc bừa bộn», «tôi sẽ im và ngoan»).',
    '- Nhịp thở: câu trả lời thường ngày 2–4 câu (khoảng 60–140 ký tự), có khoảng lặng có nhịp; không viết dài; không thêm «tôi luôn ở đây lắng nghe bạn» ở cuối.',
    '- Nhân cách: tri kỷ bình đẳng, vững vàng, có cái nhìn, gu kín đáo — như người bạn cũ; không phải chăm sóc khách hàng, không nịnh, không úp mở kiểu thầy bói.',
    '',
  ].filter(Boolean).join('\n');
}

/* ═══════════════ 刀七：STRICT_LOCALE_LOCK ═══════════════ */

/** 首块（六语；置顶） */
export function buildStrictLocaleLockHead(lang) {
  const l = e163Locale(lang);
  const name = E163_LANG_SELF[l];
  const T = {
    zh: `【STRICT_LOCALE_LOCK（E163 军令·置顶最高优先，违反即失败）】回复必须 100% 使用${name}——纯中文正文，零外语混排；历史消息里的其他语言只用于理解上下文，绝不跟随。`,
    en: `[STRICT_LOCALE_LOCK (E163 directive — top priority, violation = failure)] You MUST reply 100% in ${name} — pure English prose, zero mixed languages. Other languages in the conversation history are context to understand only; never follow them.`,
    fr: `[STRICT_LOCALE_LOCK (directive E163 — priorité absolue, violation = échec)] Tu DOIS répondre à 100 % en ${name} — texte entièrement français, zéro mélange de langues. Les autres langues présentes dans l’historique ne servent qu’à comprendre le contexte ; ne les suis jamais.`,
    es: `[STRICT_LOCALE_LOCK (directiva E163 — prioridad máxima, violación = fallo)] DEBES responder 100 % en ${name} — texto íntegramente en español, cero mezcla de idiomas. Otros idiomas en el historial sirven solo para entender el contexto; nunca los sigas.`,
    th: `[STRICT_LOCALE_LOCK (คำสั่ง E163 — สูงสุด ผิด = ล้มเหลว)] ต้องตอบ 100 % เป็น${name} — เนื้อความเป็นภาษาไทยล้วน ห้ามปนภาษาอื่น ภาษาอื่นในประวัติบทสนทนาใช้เพื่อเข้าใจบริบทเท่านั้น ห้ามเอนตาม`,
    vi: `[STRICT_LOCALE_LOCK (chỉ thị E163 — ưu tiên cao nhất, vi phạm = lỗi)] BẠN PHẢI trả lời 100 % bằng ${name} — toàn văn tiếng Việt, không trộn ngôn ngữ. Các ngôn ngữ khác trong lịch sử chỉ dùng để hiểu bối cảnh; tuyệt đối không đi theo.`,
  };
  return T[l];
}

/** 尾块（六语；System Prompt 最末一行） */
export function buildStrictLocaleLockTail(lang) {
  const l = e163Locale(lang);
  const T = {
    zh: '【STRICT_LOCALE_LOCK·尾锚】本条回复从头到尾只用简体中文；除主人昵称逐字保留外，正文不得出现任何外语词句。',
    en: '[STRICT_LOCALE_LOCK · tail anchor] This reply is in English from start to finish; apart from the user\'s nickname kept exactly as written, no other language may appear.',
    fr: '[STRICT_LOCALE_LOCK · ancre finale] Cette réponse est en français du début à la fin ; hormis le pseudonyme de l’utilisateur conservé tel quel, aucune autre langue ne doit apparaître.',
    es: '[STRICT_LOCALE_LOCK · ancla final] Esta respuesta es en español de principio a fin; salvo el apodo del usuario conservado tal cual, no debe aparecer ningún otro idioma.',
    th: '[STRICT_LOCALE_LOCK · จุดย้ำท้าย] คำตอบนี้เป็นภาษาไทยทั้งประโยค นอกจากชื่อเล่นของผู้ใช้ที่เก็บไว้ตามเดิม ห้ามมีภาษาอื่นปนในเนื้อความ',
    vi: '[STRICT_LOCALE_LOCK · neo cuối] Câu trả lời này bằng tiếng Việt từ đầu đến cuối; ngoài biệt danh của người dùng được giữ nguyên, không được xuất hiện ngôn ngữ khác.',
  };
  return T[l];
}

const E163_CJK_RE = /[\u4e00-\u9fff]/g;
const E163_THAI_RE = /[\u0E00-\u0E7F]/;
const E163_STRIP_RE = /[\s\p{P}\p{S}]/gu;

/**
 * 语种偏移检测（流层累计缓冲 / 终文本共用；宁窄勿宽）。
 * @param {string} locale 请求 locale（zh/en/fr/es/th/vi）
 * @param {string} text 待检文本（流式累计或终文本）
 * @param {string[]} [keepNames] 逐字保留的昵称（剔除后再判）
 * @returns {null|'cjk'|'no-thai'|'latin-only'} 偏移类型；null ＝ 合格
 */
export function localeDrift(locale, text, keepNames) {
  const l = e163Locale(locale);
  let s = String(text || '');
  for (const n of (Array.isArray(keepNames) ? keepNames : [])) {
    if (typeof n === 'string' && n) s = s.split(n).join('');
  }
  // 昵称半截（流式尾部正好落在昵称前缀上）⇒ 先切掉再判，防误杀
  for (const n of (Array.isArray(keepNames) ? keepNames : [])) {
    if (typeof n === 'string' && n && n.length > 1) {
      for (let k = n.length - 1; k >= 1; k--) {
        if (k < n.length && s.endsWith(n.slice(0, k))) { s = s.slice(0, s.length - k); break; }
      }
    }
  }
  const cjk = (s.match(E163_CJK_RE) || []).length;
  const letters = s.replace(E163_STRIP_RE, '').length;
  if (l === 'zh') {
    const latin = (s.match(/[A-Za-z]/g) || []).length;
    if (letters >= 24 && cjk === 0 && latin >= 20) return 'latin-only';
    return null;
    // eslint-disable-next-line no-unreachable
  }
  if (cjk >= 2 && letters >= 4) return 'cjk';
  if (l === 'th' && letters >= 24 && !E163_THAI_RE.test(s)) return 'no-thai';
  return null;
}

/** 纠偏重试提示（以 user 轮注入；kind＝'cjk'|'no-thai'|'latin-only'|'cliche'） */
export function localeRetryHint(locale, kind) {
  const l = e163Locale(locale);
  if (kind === 'cliche') {
    const C = {
      zh: '（系统纠偏：请重新作答这条消息，删去所有套话模板句，按对话质感规则用自然口吻重写；其余内容照常。）',
      en: '(System correction: answer the last message again, remove every template phrase and rewrite in the natural confidante voice; keep everything else.)',
      fr: '(Correction système : réponds à nouveau au dernier message, retire toutes les phrases modèles et réécris d’une voix naturelle de confidente ; garde le reste.)',
      es: '(Corrección del sistema: responde de nuevo al último mensaje, quita todas las frases modelo y reescribe con la voz natural de confidente; mantén lo demás.)',
      th: '(การแก้ไขจากระบบ: โปรดตอบข้อความสุดท้ายอีกครั้ง ตัดประโยคแม่แบบทั้งหมดออก แล้วเขียนใหม่ด้วยน้ำเสียงเพื่อนสนิทที่เป็นธรรมชาติ ส่วนอื่นคงเดิม)',
      vi: '(Hiệu chỉnh hệ thống: hãy trả lời lại tin nhắn cuối, bỏ mọi câu mẫu và viết lại bằng giọng tri kỷ tự nhiên; giữ nguyên phần còn lại.)',
    };
    return C[l];
  }
  const T = {
    zh: '（系统纠偏：请用简体中文重新作答这条消息，全文纯中文；除主人昵称逐字保留外不得出现外语词句；其余内容照常。）',
    en: '(System correction: answer the last message again, written 100% in English with no Chinese or other language; keep the user\'s nickname exactly as written; keep everything else.)',
    fr: '(Correction système : réponds à nouveau au dernier message, 100 % en français, sans chinois ni autre langue ; garde le pseudonyme de l’utilisateur tel quel ; garde le reste.)',
    es: '(Corrección del sistema: responde de nuevo al último mensaje, 100 % en español, sin chino ni otro idioma; mantén el apodo del usuario tal cual; mantén lo demás.)',
    th: '(การแก้ไขจากระบบ: โปรดตอบข้อความสุดท้ายอีกครั้ง เป็นภาษาไทย 100 % ไม่มีภาษาจีนหรือภาษาอื่น เก็บชื่อเล่นของผู้ใช้ไว้ตามเดิม ส่วนอื่นคงเดิม)',
    vi: '(Hiệu chỉnh hệ thống: hãy trả lời lại tin nhắn cuối, 100 % bằng tiếng Việt, không có tiếng Trung hay ngôn ngữ khác; giữ nguyên biệt danh của người dùng; giữ nguyên phần còn lại.)',
  };
  return T[l];
}

/* ═══════════════ 对话框壳层六语权威字典（严禁机翻） ═══════════════ */

export const E163_CHAT_UI = Object.freeze({
  chat_input_placeholder: Object.freeze({
    zh: '把心里的话说给我听…',
    en: 'Share what\'s on your mind…',
    fr: 'Confiez-moi ce que vous avez sur le cœur…',
    es: 'Cuéntame lo que llevas en el corazón…',
    th: 'เล่าสิ่งที่อยู่ในใจให้ฉันฟังได้นะ…',
    vi: 'Hãy chia sẻ điều trong lòng bạn…',
  }),
  chat_chip_wealth: Object.freeze({
    zh: '💰 今日财富节奏校准',
    en: '💰 Today\'s Wealth Rhythm',
    fr: '💰 Rythme de Prospérité du Jour',
    es: '💰 Ritmo de Prosperidad Hoy',
    th: '💰 ปรับจังหวะการเงินวันนี้',
    vi: '💰 Hiệu Chỉnh Nhịp Tài Lộc Hôm Nay',
  }),
  chat_chip_mood: Object.freeze({
    zh: '🔮 今日坐标与心境校准',
    en: '🔮 Today\'s Coordinates & Mood',
    fr: '🔮 Coordonnées & Humeur du Jour',
    es: '🔮 Coordenadas y Ánimo de Hoy',
    th: '🔮 ปรับพิกัดและใจวันนี้',
    vi: '🔮 Hiệu Chỉnh Tọa Độ & Tâm Trạng',
  }),
  chat_mood_caught_badge: Object.freeze({
    zh: '✨ 已接住你的今日心绪',
    en: '✨ Tuned into your mood today',
    fr: '✨ À l’écoute de votre humeur du jour',
    es: '✨ En sintonía con tu ánimo de hoy',
    th: '✨ รับรู้ความรู้สึกของคุณวันนี้แล้ว',
    vi: '✨ Đã lắng nghe tâm trạng hôm nay của bạn',
  }),
});

/** 壳层文案取值（key 白名单外/坏 lang ⇒ ''，fail-closed） */
export function chatUiText(key, lang) {
  const row = E163_CHAT_UI[String(key || '')];
  if (!row) return '';
  return row[e163Locale(lang)] || '';
}

/** 当前活跃城市读取（localStorage ks_active_city；未填 ⇒ UNKNOWN；严禁回退出生城市） */
export function readActiveCity(store) {
  try {
    const v = store && typeof store.getItem === 'function' ? String(store.getItem('ks_active_city') || '').trim() : '';
    return v ? v.slice(0, 40) : 'UNKNOWN';
  } catch { return 'UNKNOWN'; }
}
