/**
 * ═══════════════════════════════════════════════════════════════════════════
 * 🧭 E164.1 GEO MEMORY（主公军令 2026-12-07 定稿）：双层空间记忆 × 代理 IP 压制（纯核·六语·零城市特例）
 *   home_city   —— 仅用户明确表述常住/居住地时写入；
 *   active_stay —— 出差/旅行的临时停留地（city / updated_at / expires_at 默认 48 小时软时效，E165.1）；
 *   优先级：有效期内 active_stay ＞ home_city ＞ IP 推断；命中前两层时彻底屏蔽 IP（分支 A）。
 *   存储：既有 paid_plans.companion_geo（JSON，零表结构变更）。
 * 🔴 纪律：所有规则按句式形态通用化，严禁写死任何城市；坏形状 ⇒ null / 原样透传。
 * ═══════════════════════════════════════════════════════════════════════════
 */
import { e164Locale } from './e164CompanionIntellect.mjs';
import { e164ExtractCity } from './e164CityMemory.mjs';

export const E1641_STAY_TTL_MS = 48 * 60 * 60 * 1000; // 🩹 E165.1（主公军令 2026-12-09）：5 天 ⇒ 48 小时软时效
/** 软时效临近窗：到期前 24h 内允许在合适语境轻问一句 */
export const E1641_STAY_NEAR_MS = 24 * 60 * 60 * 1000;
export const E1641_BACKFILL_MAX = 50;

const LATIN = '[A-Z\\u00c0-\\u024f\\u1e00-\\u1eff][A-Za-z\\u00c0-\\u024f\\u1e00-\\u1eff]+(?:[ \\-][A-Z\\u00c0-\\u024f\\u1e00-\\u1eff][A-Za-z\\u00c0-\\u024f\\u1e00-\\u1eff]+)*';
const THAI = '[\\u0e00-\\u0e7f]{2,}';
/** 汉字地名：懒惰匹配，遇到通用词/标点/句尾字即收口 */
const HAN = '([\\u3400-\\u9fff]{2,8}?(?=[\\s\\u3000，。！？、,.!?;；:：]|(?:了|玩|出|差|几|天|工|作|上|班|生|活|市|县|区|待|住|一|两|三|四|五|六|七|八|九|十|这|那|的|呢|啊|哦|吧|哈|人|和|跟|与|$)))';
const SIG_ZH_STAY = [
  `(?:出差|旅行|旅游|度假|开会|培训)[^，。！？\\s]{0,10}?(?:到|来|去|飞|落地)${HAN}`,
  `(?:刚|刚一)?(?:到|来到|去了|飞到|落地|抵达)${HAN}(?:了|出差|开会|培训|玩|旅游|旅行|度假|办事|几天|\\d+天|一趟|一周)`,
  `(?:来|去|到)${HAN}(?:玩|旅游|旅行|度假|出差|办事|待|住)`,
  `(?:今天|下午|上午|晚上|今晚|昨天|明天|现在|这会儿|人已经)(?:到|来|去|抵达|落地|转到|飞到)(?:了)?${HAN}`,
  `(?:刚|刚刚|今天|今晚|下午)(?:落地|抵达|飞到|来到|转到)(?:了)?${HAN}`,
];
const SIG = {
  zh: {
    home: [`住在${HAN}`, `定居在?${HAN}`, `常驻在?${HAN}`, `家在${HAN}`, `老家在?${HAN}`, `长期在${HAN}`, `一直?在${HAN}`, `我是${HAN}人`, `在${HAN}(?:工作|上班|生活)`],
    stay: SIG_ZH_STAY,
    back: ['(?:已经?|早就?)?(?:回|返回|回到|返程)(?:到)?(?:家|去了|来了|$)', `(?:回|返回|回到)${HAN}了?`, '返程了', '回来了', '回到家', '到家了?', '到家啦'],
  },
  en: {
    home: [`(?:live|living|lives)\\s+(?:in|at)\\s+(${LATIN})`, `based in (${LATIN})`, `(?:hometown|home city|home)\\s+(?:is|in)\\s+(${LATIN})`, `(?:I am|I'm) from (${LATIN})`],
    stay: [`(?:landed|arrived|arrive|flew|flown|got|reached|touching down)(?: in| into)? (${LATIN})`, `(?:business trip|travell?ing|traveling|vacation|holiday|on a trip|for work|for a few days)[^.!?]{0,40}?(?<!\\p{L})(?:in|to) (${LATIN})`, `(?:in|to) (${LATIN})[^.!?]{0,40}?(?:for (?:a few|some|\\d+) days|on (?:a )?(?:business trip|holiday|vacation|work trip)|for work|on business)`, `(?:just|only just) (?:got|came|made it) to (${LATIN})`, `(?:visiting|touring|exploring|stopping in) (${LATIN})`],
    back: [`back (?:in|home in|at) (${LATIN})`, 'back home', 'returned home', 'returned to (?:my|our)', "(?:I|we) (?:am|are|'m|'re) back\\b"],
  },
  fr: {
    home: [`(?:j'habite|je vis|je réside|je reside|domicili[ée])[^.!?]{0,12}?(?:à|a|en) (${LATIN})`, `(?:ma ville|chez moi|ma ville natale)[^.!?]{0,12}?(?:à|c'est|a) (${LATIN})`],
    stay: [`(?:arriv[ée]s?|atterri|atterrir|débarqué|debarque|venu(?:e)?)[^.!?]{0,30}?(?<!\\p{L})(?:à|a) (${LATIN})`, `(?:en voyage d'affaires|en déplacement|en vacances|en week-end|en voyage|je reste|je séjourne)[^.!?]{0,30}?(?<!\\p{L})(?:à|a) (${LATIN})`, `(?<!\\p{L})(?:à|a) (${LATIN})[^.!?]{0,30}?(?:pour (?:quelques|quelque|\\d+) jours|en déplacement|en vacances|pour travail|pour le travail)`],
    back: ['de retour', '(?:je suis|suis) rentré', 'rentré(?:e)? (?:chez moi|à la maison)', 'de retour (?:chez moi|à la maison)', `de retour (?:à|a) (${LATIN})`], // 🩹 E165.3：返程点名城市
  },
  es: {
    home: [`(?:vivo|vives|vive|resido|resides|moro)[^.!?]{0,10}?(?<!\\p{L})(?:en|a) (${LATIN})`, `(?:soy|eres|es) de (${LATIN})`, `(?:mi ciudad|mi casa)[^.!?]{0,12}?(?:es|está en|esta en) (${LATIN})`],
    stay: [`(?:me quedo|quedarme|estaré|estare|voy a estar|pasaré|pasare|estoy)[^.!?]{0,30}?(?<!\\p{L})(?:en|a) (${LATIN})`, `(?:acab[éeo] de llegar|llegu[éeo]|lleg[aoé]|aterriz[aoé]|de viaje|de vacaciones|de paso|por trabajo)[^.!?]{0,30}?(?:a|en) (${LATIN})`, `(?:a|en) (${LATIN})[^.!?]{0,30}?(?:unos días|algunos días|\\d+ días|por trabajo|de vacaciones|de viaje|de paso)`],
    back: ['de vuelta', '(?:he|ya he) vuelto', 'regresé', 'de vuelta en casa', 'ya estoy en casa', `de vuelta en (${LATIN})`], // 🩹 E165.3：返程点名城市
  },
  th: {
    stay: [`(?:มาทำงาน|มาตรวจงาน|มาเที่ยว|มาเยือน|มาเล่น|เดินทางมา|มาท่องเที่ยว|มาประชุม|มาอบรม)[^.!?\\s]{0,12}?(?:ที่)?(${THAI})`, `(?:มาถึง|เพิ่งมาถึง|เดินทางมาถึง|มาแล้ว|มาที่|มาอยู่)(${THAI})`],
    home: [`(?:อาศัยอยู่ที่|อาศัยอยู่|อาศัย|อยู่ประจำ|อยู่ที่|บ้านอยู่ที่|บ้านอยู่|ที่บ้านอยู่|เกิดที่|ภูมิลำเนา)(${THAI})`],
    back: ['กลับบ้าน', 'กลับมาแล้ว', 'กลับแล้ว', 'กลับมาบ้านแล้ว', 'กลับถึงบ้าน', `(?:กลับมาที่|กลับมาอยู่ที่)(${THAI})`], // 🩹 E165.3：返程点名城市
  },
  vi: {
    home: [`(?:sống ở|sống tại|cư trú tại|cư trú ở|nhà ở|nhà tại|quê ở|quê tôi|quê mình|là người) (${LATIN})`],
    stay: [`(?:đã (?:đến|tới|bay đến|bay tới)|vừa (?:đến|tới)|mới (?:đến|tới|bay đến|bay tới)|đi công tác|đi du lịch|đi chơi|đi nghỉ|công tác tại|du lịch tại|tham quan) (${LATIN})`, `(?<!\\p{L})(?:tại|ở) (${LATIN})[^.!?]{0,30}?(?:công tác|du lịch|chơi vài ngày|mấy ngày|nghỉ vài ngày|đi chơi)`],
    back: ['đã về', 'về nhà rồi', 'về rồi', 'quay lại(?:rồi)?', 'trở về(?:rồi)?', 'đã về nhà', `(?:đã về|về lại|trở về) (${LATIN})`], // 🩹 E165.3：返程点名城市
  },
};
// 句式模式统一编译（大小写不敏感；地名形状由大写起首约束 ⇒ 误配再过 GENERIC 黑名单）
for (const k of Object.keys(SIG)) for (const kind of ['home', 'stay', 'back']) SIG[k][kind] = (SIG[k][kind] || []).map((p) => new RegExp(p, 'iu'));

const GENERIC = /^(?:here|there|home|work|office|town|the|this|that|somewhere|anywhere|city|downtown|hotel|hôtel|airport|gare|station|casa|casa\.|trabajo|oficina|ciudad|aquí|aqui|allí|alli|nhà|đây|đó|nơi đây|công ty|trường|bệnh viện|khách sạn|sân bay|这里|那里|哪里|哪儿|外面|公司|单位|家|酒店|机场|医院|学校|这边|那边|哪儿|什么地方|哪座城|老家|当地|附近|big city|city centre|city center|small town|countryside|somewhere else|another city|new place|new city|a while)$/i;

function cleanCity(x) {
  let s = String(x || '').replace(/[\s]+/g, ' ').trim();
  s = s.replace(/\s+(?:pour|for|on|during)\s+.*$/i, '').replace(/\s+(?:công tác|du lịch|đi chơi)$/i, '');
  for (let i = 0; i < 3; i += 1) s = s.replace(/\s+(?:on|in|at|to|for|of|and|with|the|a|an|de|en|à|a|pour|por|para|con|y|et|du|des|del|da|do|của|ở|tại)$/i, '');
  s = s.replace(/[，。！？、,.!?;；:：]+$/, '').replace(/^(?:the|la|el|city of)\s+/i, '').replace(/^(?:เมือง|จังหวัด|อำเภอ|ตำบล)/, '');
  // 🩹 E165.1：剥模型协议回传的行迹前缀（产线实锤 stay.city＝「出差杭州」⇒ Geocoding 必败 ⇒ 气象断连）
  s = s.replace(/^(?:我|目前|现在|人在|出差|旅行|旅游|度假|开会|培训|暂住|常住|住在|来到|去了|到了|去|到|在)+/u, '');
  s = s.replace(/^(?:en|à|a|de|in|at)\s+/i, '');
  if (/[\u3400-\u9fff]/.test(s)) s = s.replace(/(?:了|啦|呢|啊|哦|吧|哈)$/, '');
  if (/[\u0e00-\u0e7f]/.test(s)) s = s.replace(/(?:แล้ว|ละ)$/, ''); // 🩹 E165.3：泰语完成态尾缀
  s = s.replace(/\s+rồi$/i, ''); // 🩹 E165.3：越南语完成态尾缀
  if (/[\u3400-\u9fff]/.test(s)) {
    // 汉字地名：剥尾缀通用字（「杭州市」⇒「杭州」；两字地名如「上海」原样）
    s = s.replace(/(?:市|县|区|新区|城区)$/, (m) => (s.length - m.length >= 2 ? '' : m));
  }
  return s.slice(0, 40);
}

function validCity(x) {
  const s = cleanCity(x);
  if (!s || s.length < 2) return '';
  if (GENERIC.test(s)) return '';
  const genericExtra = /[\u3400-\u9fff]/.test(s) && /^(?:上班|出差|工作|玩|吃饭|睡觉|旅行|旅游|度假|开会|散步|健身|看看|逛逛|试试|找你|接你|找他|学校|公司|单位|医院|买菜|做饭|接娃|上课|开会|加班|跑步|买菜)$/.test(s);
  if (genericExtra) return '';
  if (/[\u0e00-\u0e7f]/.test(s) && /(?:วัน|คืน|สัปดาห์|กี่)/.test(s)) return '';
  if (/^[A-Za-z]$/.test(s)) return '';
  return s;
}

const anyHit = (text, res) => res.some((re) => re.test(text));

/** 🩹 E165.1：外部城市名清洗（模型协议回传 city 落档前必过；非法 ⇒ ''） */
export function e1641SanitizeCity(x) { return validCity(x); }

/**
 * 单句/单轮文本的地理表述分类。
 * @returns {{home?:string, stay?:string, back?:boolean, city?:string}|null}
 */
export function e1641ClassifyStatement(text, lang) {
  const l = e164Locale(lang);
  const s = String(text || '').trim().slice(0, 600);
  if (!s) return null;
  const sig = SIG[l] || SIG.en;
  const low = s;
  const first = (res) => { for (const re of res) { const m = low.match(re); const c = m ? validCity(m[1] === undefined ? m[0] : m[1]) : ''; if (c) return c; } return ''; };
  const back = anyHit(s, sig.back);
  const home = first(sig.home);
  const stay = first(sig.stay);
  if (!home && !stay && !back) {
    const c = validCity(e164ExtractCity(s, l));
    return c ? { city: c } : null;
  }
  const out = {};
  const cap = (res) => { for (const re of res) { const m = low.match(re); if (m && m[1]) { const c = validCity(m[1]); if (c) return c; } } return ''; };
  if (home) out.home = home;
  // 🩹 E165.3（主公军令 2026-12-10 · 产线实拍）：返程时点名的城市同步落常驻城（「我已经回到上海了」——
  //    旧逻辑只清出差地、常驻城恒空 ⇒ 次日出行推荐退回代理 IP 城市）。仅取带捕获组的句式；「回到家」等无城市表述不写。
  else if (back) { const bc = cap(sig.back); if (bc) out.home = bc; }
  if (stay && stay !== home) out.stay = stay;
  if (back) out.back = true;
  return Object.keys(out).length ? out : null;
}

/** 读既有 paid_plans ⇒ 双层地理态（旧版 companion_city 字符串 ⇒ 迁为 home_city） */
export function e1641ReadGeo(plans) {
  const p = plans && typeof plans === 'object' ? plans : {};
  const g = p.companion_geo && typeof p.companion_geo === 'object' ? p.companion_geo : null;
  const legacy = typeof p.companion_city === 'string' ? cleanCity(p.companion_city) : '';
  const home = g && typeof g.home_city === 'string' ? cleanCity(g.home_city) : legacy;
  const st = g && g.stay && typeof g.stay === 'object' ? g.stay : null;
  const stayCity = st && typeof st.city === 'string' ? cleanCity(st.city) : '';
  const stay = stayCity ? { city: stayCity, updated_at: Number(st.updated_at) || 0, expires_at: Number(st.expires_at) || 0 } : null;
  const meta = (x) => (x && typeof x === 'object' && typeof x.tz === 'string' && x.tz ? { tz: x.tz.slice(0, 64), lat: Number(x.lat), country: typeof x.country === 'string' ? x.country.slice(0, 2).toUpperCase() : '' } : null);
  return { home_city: home, home_updated_at: Number(g && g.home_updated_at) || 0, home_meta: meta(g && g.home_meta), stay: stay && g.stay && meta(g.stay.meta) ? { ...stay, meta: meta(g.stay.meta) } : stay };
}

/** 应用本轮表述（home 仅明确常住才写；stay 永不覆盖 home；同城的 stay 视作已在常驻 ⇒ 不写） */
export function e1641ApplyStatement(geo, stmt, now) {
  const g = { home_city: geo.home_city, home_updated_at: geo.home_updated_at, home_meta: geo.home_meta, stay: geo.stay };
  let changed = false;
  if (stmt.home && stmt.home !== g.home_city) { g.home_city = stmt.home; g.home_updated_at = now; g.home_meta = null; changed = true; if (g.stay && g.stay.city === stmt.home) { g.stay = null; } }
  if (stmt.stay && stmt.stay !== g.home_city && !(g.stay && g.stay.city === stmt.stay && g.stay.expires_at > now)) {
    g.stay = { city: stmt.stay, updated_at: now, expires_at: now + E1641_STAY_TTL_MS }; changed = true; // 🆕 E165：换城即丢弃旧 meta（归属随新城市重新解析）
  }
  return { geo: g, changed };
}

/** 确认返程 ⇒ 清空 active_stay */
export function e1641ClearStay(geo) {
  if (!geo.stay) return { geo, changed: false };
  return { geo: { home_city: geo.home_city, home_updated_at: geo.home_updated_at, home_meta: geo.home_meta, stay: null }, changed: true };
}

/** 导出持久化形状（仅存有值字段） */
export function e1641GeoPayload(geo) {
  const out = {};
  if (geo.home_city) { out.home_city = geo.home_city; out.home_updated_at = geo.home_updated_at; if (geo.home_meta) out.home_meta = geo.home_meta; } // 🆕 E165：归属元数据随档
  if (geo.stay) { out.stay = { city: geo.stay.city, updated_at: geo.stay.updated_at, expires_at: geo.stay.expires_at }; if (geo.stay.meta) out.stay.meta = geo.stay.meta; }
  return out;
}

/**
 * 有效城市裁决：有效期内 stay ＞ home ＞ IP。
 * @returns {{city:string, tier:'stay'|'home'|'ip'|'none', branch:'A'|'B'|'C', stayExpired:boolean, stayNear:boolean}}
 */
export function e1641EffectiveCity(geo, now, ipCity) {
  const st = geo.stay;
  const stayExpired = !!(st && st.expires_at <= now);
  const live = st && !stayExpired ? st : null;
  const stayNear = !!(live && live.expires_at - now <= E1641_STAY_NEAR_MS);
  if (live) return { city: live.city, tier: 'stay', branch: 'A', stayExpired, stayNear };
  if (geo.home_city) return { city: geo.home_city, tier: 'home', branch: 'A', stayExpired, stayNear };
  const ip = validCity(ipCity);
  if (ip) return { city: ip, tier: 'ip', branch: 'B', stayExpired, stayNear };
  return { city: '', tier: 'none', branch: 'C', stayExpired, stayNear };
}

/** 老对话静默回扫：地理为空且有历史 ⇒ 自最近 50 条中补提明确常住地（历史行程无时间真值 ⇒ 不补 stay） */
export function e1641BackfillGeo(geo, history, lang, now) {
  const g = { home_city: geo.home_city, home_updated_at: geo.home_updated_at, stay: geo.stay };
  if (g.home_city || !Array.isArray(history) || !history.length) return { geo: g, changed: false, scanned: 0 };
  const users = history.filter((m) => m && m.role === 'user' && typeof m.content === 'string').slice(-E1641_BACKFILL_MAX);
  let scanned = 0;
  for (let i = users.length - 1; i >= 0; i -= 1) {
    scanned += 1;
    const st = e1641ClassifyStatement(users[i].content, lang);
    if (st && st.home && validCity(st.home)) return { geo: { home_city: st.home, home_updated_at: now, stay: g.stay }, changed: true, scanned };
  }
  return { geo: g, changed: false, scanned };
}
