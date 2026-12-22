/**
 * ═══════════════════════════════════════════════════════════════════════════
 * 🌱 E164.1 LIVING PROFILE（主公军令 2026-12-07 定稿）：活体画像三层蒸馏（纯核·零 LLM·六语·同步极快）
 *   ① 空间与现实状态（城市由 e1641GeoMemory 负责；此处只记近期大事 events）
 *   ② 情绪与生活偏好（偏爱的放松方式 prefs 标签 ＋ 忌讳的雷点 avoid 原话短语）
 *   ③ 沟通风格进化 tone_evolution（主人篇幅/提问率/感叹率的滑动均值 ⇒ 回复节奏越聊越贴合）
 *   存储：既有 paid_plans.companion_profile（JSON，零表结构变更）；只在内容变化时落盘。
 * 🔴 纪律：只记高置信形态；原始对话不出日志；坏形状 ⇒ 空画像；合并幂等。
 * ═══════════════════════════════════════════════════════════════════════════
 */
export const E1641_PROFILE_CAP = Object.freeze({ prefs: 10, avoid: 6, events: 6 });

/** 放松方式标签 ⇒ 六语关键词（宁窄勿宽） */
const PREF_KW = {
  hiking: { zh: '徒步|爬山|登山|远足', en: 'hik|trekk', fr: 'randonn', es: 'senderism|hik|trekk|caminata', th: 'เดินป่า|ปีนเขา|เดินเขา', vi: 'leo núi|đi bộ đường dài|trekking' },
  fishing: { zh: '钓鱼|垂钓', en: 'fish', fr: 'pêche|peche', es: 'pesca', th: 'ตกปลา', vi: 'câu cá' },
  reading: { zh: '看书|读书|阅读', en: 'read|book', fr: 'lis|lecture', es: 'le[íe]|libro', th: 'อ่านหนังสือ|อ่าน', vi: 'đọc sách|đọc' },
  film: { zh: '电影|看剧|追剧', en: 'movie|film|series|show', fr: 'film|série|serie', es: 'película|pelicula|serie', th: 'ดูหนัง|หนัง|ซีรีส์', vi: 'phim|xem phim' },
  coffee: { zh: '咖啡', en: 'coffee|café|cafe', fr: 'café|cafe', es: 'café|cafe', th: 'กาแฟ', vi: 'cà phê|ca phe' },
  hot_spring: { zh: '温泉', en: 'hot spring|onsen', fr: 'source chaude|thermes', es: 'aguas termales|termas', th: 'น้ำพุร้อน|ออนเซ็น', vi: 'suối nước nóng|onsen' },
  camping: { zh: '露营', en: 'camp', fr: 'camping|bivouac', es: 'camping|acampar', th: 'แคมป์|แคมป์ปิ้ง', vi: 'cắm trại' },
  swimming: { zh: '游泳|游泳馆', en: 'swim', fr: 'natation|nager', es: 'nadar|natación|natacion', th: 'ว่ายน้ำ', vi: 'bơi' },
  gym: { zh: '健身|撸铁|举铁', en: 'gym|workout|lift', fr: 'salle de sport|musculation', es: 'gimnasio|entrenar', th: 'ฟิตเนส|ยิม|ออกกำลังกาย', vi: 'gym|tập tạ|thể hình' },
  running: { zh: '跑步|夜跑|晨跑', en: 'run|jog', fr: 'courir|course à pied', es: 'correr|trotar', th: 'วิ่ง', vi: 'chạy bộ' },
  music: { zh: '听歌|音乐|吉他|钢琴|乐队|演唱会', en: 'music|guitar|piano|band|concert', fr: 'musique|guitare|piano|concert', es: 'música|musica|guitarra|piano|concierto', th: 'ดนตรี|กีตาร์|เปียโน|คอนเสิร์ต', vi: 'nhạc|guitar|đàn piano|buổi hòa nhạc' },
  painting: { zh: '画画|水彩|油画|书法', en: 'paint|draw|sketch|calligraphy', fr: 'peindre|peinture|dessin', es: 'pintar|dibujo|acuarela', th: 'วาดภาพ|ระบายสี|เขียนพู่กัน', vi: 'vẽ| hội họa|hội họa' },
  roadtrip: { zh: '自驾|兜风|骑行|骑车', en: 'road ?trip|driving|cycling|bike', fr: 'road ?trip|vélo|velo|balade en voiture', es: 'road ?trip|bici|ciclismo|conducir', th: 'ขับรถท่องเที่ยว|ปั่นจักรยาน', vi: 'đi phượt|đạp xe|lái xe đi chơi' },
  cooking: { zh: '做饭|烹饪|烘焙|下厨', en: 'cook|baking', fr: 'cuisin|pâtiss|patiss', es: 'cocin|hornear', th: 'ทำอาหาร|อบขนม', vi: 'nấu ăn|làm bánh' },
  yoga: { zh: '瑜伽|冥想|打坐', en: 'yoga|meditat', fr: 'yoga|méditation|meditation', es: 'yoga|meditación|meditacion', th: 'โยคะ|สมาธิ|นั่งสมาธิ', vi: 'yoga|thiền' },
};
export const E1641_PREF_KEYS = Object.freeze(Object.keys(PREF_KW));

/** 近期大事关键词（命中 ⇒ 记一句原话摘要，≤40 字） */
const EVENT_KW = {
  zh: '出差|面试|搬家|考试|生日|结婚|手术|答辩|述职|汇报|旅行|旅游|领证|入职|离职',
  en: 'interview|moving|moved|exam|birthday|wedding|surgery|business trip|presentation|resign|new job',
  fr: 'entretien|déménagement|demenagement|examen|anniversaire|mariage|opération|operation|voyage|nouveau travail',
  es: 'entrevista|mudanza|examen|cumpleaños|cumpleanos|boda|operación|operacion|viaje|nuevo trabajo',
  th: 'สัมภาษณ์|สอบ|ย้ายบ้าน|วันเกิด|แต่งงาน|ผ่าตัด|เดินทาง|ประชุม|งานใหม่',
  vi: 'phỏng vấn|chuyển nhà|kỳ thi|sinh nhật|cưới|phẫu thuật|công tác|thuyết trình|nghỉ việc|công việc mới',
};

const AVOID_RE = {
  zh: /(?:不喜欢|不爱|讨厌|别再|别提|别跟我提|受不了|忌讳|别劝我|不要|最烦)([^，。！？,.!?;；\s]{1,14})/g,
  en: /(?:I (?:hate|dislike|can't stand|really don't like)|stop (?:telling|asking|recommending)|don't (?:mention|bring up)|allergic to)\s+([^,.!?;]{1,40})/gi,
  fr: /(?:je déteste|je n'aime pas|je ne supporte pas|ne me parle plus de|arrête de me dire|je suis allergique)\s+([^,.!?;]{1,40})/gi,
  es: /(?:odio|no me gusta|no soporto|no me hables de|deja de decirme|soy alérgic[oa] a|soy alergic[oa] a)\s+([^,.!?;]{1,40})/gi,
  th: /(?:ไม่ชอบ|เกลียด|เบื่อ|หยุดพูดถึง|แพ้)([^.!?]{1,30})/g,
  vi: /(?:tôi ghét|tôi không thích|không thích|đừng nhắc|đừng bảo tôi|tôi bị dị ứng|không chịu nổi)\s+([^,.!?;]{1,40})/gi,
};

const clip = (s, n) => String(s || '').replace(/\s+/g, ' ').trim().slice(0, n);
/** 读既有 paid_plans.companion_profile ⇒ 形状守卫后的画像 */
export function e1641ReadProfile(plans) {
  const p = plans && typeof plans === 'object' && plans.companion_profile && typeof plans.companion_profile === 'object' ? plans.companion_profile : {};
  const arr = (x) => (Array.isArray(x) ? x.filter((v) => typeof v === 'string' && v).map((v) => clip(v, 60)) : []);
  const t = p.tone && typeof p.tone === 'object' ? p.tone : {};
  const num = (x) => (Number.isFinite(Number(x)) ? Number(x) : 0);
  return {
    prefs: arr(p.prefs).filter((k) => PREF_KW[k]).slice(0, E1641_PROFILE_CAP.prefs),
    avoid: arr(p.avoid).slice(0, E1641_PROFILE_CAP.avoid),
    events: arr(p.events).slice(0, E1641_PROFILE_CAP.events),
    // 🐂 E171.5（主公军令 2026-12-21）：近期大事首次入库时间戳（事件文本 ⇒ ms）——开场白路径据此做 3 天新鲜度过滤（无时间戳的老事件一律视为陈年）
    events_ts: (p.events_ts && typeof p.events_ts === 'object' && !Array.isArray(p.events_ts))
      ? Object.fromEntries(Object.entries(p.events_ts).filter(([k, v]) => typeof k === 'string' && k && Number.isFinite(Number(v)) && Number(v) > 0).map(([k, v]) => [k, Number(v)])) : {},
    tone: { n: Math.floor(num(t.n)), avg_chars: num(t.avg_chars), q_rate: num(t.q_rate), ex_rate: num(t.ex_rate) },
    updated_at: num(p.updated_at),
    // 🆕 E165：仪式心愿封存（{text,date,ritual}；随活体画像持久化，供来年今日灵宠主动回访）
    wishes: (Array.isArray(p.wishes) ? p.wishes : []).filter((w) => w && typeof w === 'object' && typeof w.text === 'string' && w.text.trim())
      .map((w) => ({ text: clip(w.text, 160), date: String(w.date || '').slice(0, 10), ritual: clip(String(w.ritual || ''), 40) })).slice(-12),
    // 🆕 E169（主公军令 2026-12-14）：跨日情绪回声单槽（{text,date,emotion,ts,asked_date}；形状守卫与裁决在 e169CompanionAnswer.mjs）
    echo: (p.echo && typeof p.echo === 'object' && typeof p.echo.text === 'string' && p.echo.text.trim())
      ? { text: clip(p.echo.text, 80), date: String(p.echo.date || '').slice(0, 10), emotion: clip(String(p.echo.emotion || ''), 16), ts: num(p.echo.ts), asked_date: String(p.echo.asked_date || '').slice(0, 10) } : null,
  };
}

/** 滑动均值合并（主人侧风格统计） */
function mergeTone(prev, add) {
  const n = prev.n + add.n;
  if (!n) return { n: 0, avg_chars: 0, q_rate: 0, ex_rate: 0 };
  const w = (k) => (prev[k] * prev.n + add[k] * add.n) / n;
  return { n, avg_chars: w('avg_chars'), q_rate: w('q_rate'), ex_rate: w('ex_rate') };
}

function toneOf(users) {
  const n = users.length;
  if (!n) return { n: 0, avg_chars: 0, q_rate: 0, ex_rate: 0 };
  let chars = 0, q = 0, ex = 0;
  for (const u of users) { chars += u.length; if (/[?？]/.test(u)) q += 1; if (/[!！]/.test(u)) ex += 1; }
  return { n, avg_chars: chars / n, q_rate: q / n, ex_rate: ex / n };
}

/**
 * 一轮（或一段历史）蒸馏：只看 user 侧发言。
 * @param {Array<{role:string, content:string}>} messages
 * @param {ReturnType<e1641ReadProfile>} prev
 */
export function e1641Distill(messages, prev, lang, now) {
  const l = ['zh', 'en', 'fr', 'es', 'th', 'vi'].includes(lang) ? lang : 'en';
  const base = e1641ReadProfile({ companion_profile: prev });
  const users = (Array.isArray(messages) ? messages : [])
    .filter((m) => m && m.role === 'user' && typeof m.content === 'string' && m.content.trim())
    .slice(-E1641_PROFILE_CAP.events * 10)
    .map((m) => m.content.trim());
  if (!users.length) return { profile: base, changed: false };
  const prefs = base.prefs.slice();
  const avoid = base.avoid.slice();
  const events = base.events.slice();
  const eventsTs = { ...(base.events_ts || {}) };
  for (const u of users) {
    for (const [k, kw] of Object.entries(PREF_KW)) {
      if (!prefs.includes(k) && new RegExp(kw[l], 'i').test(u)) prefs.push(k);
    }
    const m = new RegExp(AVOID_RE[l].source, 'i').exec(u); // 带 g 标志的 match 不回捕获组 ⇒ 重建无 g 执行器
    if (m) { const v = clip(String(m[1] || '').replace(/^(?:跟我|和你|给你|向您|向你们)?(?:提|说|讲|劝|建议|提起|再提|再说起?)+/, '').replace(/(?:了|啦|呢)$/, ''), 16); if (v.length >= 1) { const i = avoid.indexOf(v); if (i !== -1) avoid.splice(i, 1); avoid.unshift(v); } }
    if (new RegExp(EVENT_KW[l], 'i').test(u)) {
      const v = clip(u.replace(/[，。！？,.!?;；\n].*$/g, '') || u, 40);
      if (!events.includes(v)) { events.unshift(v); eventsTs[v] = now; } // 🐂 E171.5：新事件记首次入库时间戳
    }
  }
  const out = {
    prefs: prefs.slice(0, E1641_PROFILE_CAP.prefs),
    avoid: avoid.slice(0, E1641_PROFILE_CAP.avoid),
    events: events.slice(0, E1641_PROFILE_CAP.events),
    events_ts: Object.fromEntries(Object.entries(eventsTs).filter(([k]) => events.slice(0, E1641_PROFILE_CAP.events).includes(k))),
    tone: mergeTone(base.tone, toneOf(users)),
    wishes: base.wishes, // 🆕 E165：心愿封存随蒸馏原样透传（不参与 changed 判定）
    echo: base.echo, // 🆕 E169：回声单槽随蒸馏原样透传（不参与 changed 判定）
    updated_at: now,
  };
  // 落盘节流：列表任一变化即写；风格滑动均值每累积 8 轮才写一次（避免逐轮 PATCH）
  const listsChanged = ['prefs', 'avoid', 'events'].some((k) => JSON.stringify(out[k]) !== JSON.stringify(base[k]));
  const toneStep = Math.floor(out.tone.n / 8) > Math.floor(base.tone.n / 8) || (base.tone.n === 0 && out.tone.n > 0);
  const changed = listsChanged || toneStep;
  return { profile: out, changed };
}

/** 老对话静默回扫：画像为空且有历史 ⇒ 最近 50 条 user 发言补提偏好/雷点/大事（城市由 e1641BackfillGeo 负责） */
export function e1641BackfillProfile(history, prev, lang, now) {
  const base = e1641ReadProfile({ companion_profile: prev });
  if (base.prefs.length || base.avoid.length || !Array.isArray(history) || history.length < 2) return { profile: base, changed: false };
  return e1641Distill(history.slice(-50), base, lang, now);
}

/** 持久化形状（仅存有值字段；tone 无样本 ⇒ 不写） */
export function e1641ProfilePayload(p) {
  const out = { updated_at: p.updated_at };
  if (p.prefs.length) out.prefs = p.prefs;
  if (p.avoid.length) out.avoid = p.avoid;
  if (p.events.length) out.events = p.events;
  if (p.events_ts && Object.keys(p.events_ts).length) out.events_ts = p.events_ts; // 🐂 E171.5
  if (p.wishes && p.wishes.length) out.wishes = p.wishes; // 🆕 E165
  if (p.echo) out.echo = p.echo; // 🆕 E169
  if (p.tone.n > 0) out.tone = { n: p.tone.n, avg_chars: Math.round(p.tone.avg_chars * 10) / 10, q_rate: Math.round(p.tone.q_rate * 100) / 100, ex_rate: Math.round(p.tone.ex_rate * 100) / 100 };
  return out;
}

/** 沟通风格档位（供提示词渲染）：short | mid | long */
export function e1641ToneBand(tone) {
  const t = tone && Number(tone.n) > 0 ? tone : null;
  if (!t) return '';
  if (t.avg_chars < 15) return 'short';
  if (t.avg_chars <= 60) return 'mid';
  return 'long';
}

/* ═══════════ 🐂 E171.10（主公军令 2026-12-22）：记忆时效统一尺子（开场白与正常对话共用） ═══════════ */

/** 短期大事进入对话上下文的有效期（3 天；调用方最多放宽至 5 天上限） */
export const E17110_EVENT_TTL_MS = 3 * 24 * 60 * 60 * 1000;
export const E17110_EVENT_TTL_MAX_MS = 5 * 24 * 60 * 60 * 1000;

/**
 * 短期大事保鲜过滤（唯一真源；E171.5 开场白闸与本轮正常对话闸均委托到此）：
 *   仅保留「带有效时间戳 ∧ 时间戳在 TTL 内」的事件；无时间戳（陈年老档）或超期一律剔除（fail-closed）。
 * @param {{events?: string[], events_ts?: Record<string, number>}|null} profile
 */
export function e17110FreshEvents(profile, now, ttlMs) {
  const p = profile || {};
  const events = Array.isArray(p.events) ? p.events : [];
  const ts = p.events_ts && typeof p.events_ts === 'object' ? p.events_ts : {};
  const t = Number(now) || Date.now();
  const ttl = Math.min(Number(ttlMs) || E17110_EVENT_TTL_MS, E17110_EVENT_TTL_MAX_MS);
  return events.filter((v) => {
    const at = Number(ts[v]);
    return Number.isFinite(at) && at > 0 && t - at >= -5 * 60 * 1000 && t - at <= ttl;
  });
}

/** 出差/旅居类短期事件关键词（返程清空闸据此从活体画像剔除对应事件；宁窄勿宽） */
const E17110_TRAVEL_RE = {
  zh: /出差|差旅|在外地|外派|驻场|旅行|旅游|度假/,
  en: /\b(?:business trip|work trip|away (?:in|on|for)|travell?ing|on (?:a )?trip|vacation|holiday|landed (?:in|at)|arrived (?:in|at)|flew (?:in|to)|currently in)\b/i,
  fr: /\b(?:déplacement|deplacement|en voyage|voyage d'affaires|en vacances|atterri|arriv[ée]e? [àa]|en séjour|en sejour)\b/i,
  es: /\b(?:de viaje|viaje de negocios|en viaje|de vacaciones|de paso|aterric[ée]|llegu[ée] a|por trabajo)\b/i,
  th: /เดินทาง|ไปทำงาน|ทริป|ไปเที่ยว|พักที่|มาถึง|ไปค้าง|ไปประจำ/,
  vi: /\b(?:công tác|du lịch|chuyến đi|đi chơi|đi nghỉ|đã đến|vừa đến|mới đến|bay đến|bay tới|đi công tác)\b/i,
};

/** 🐂 E171.10：事件文本是否属于出差/旅居短期事件（六语关键词；均不命中 ⇒ false） */
export function e17110IsTravelEvent(text) {
  const s = String(text || '');
  if (!s) return false;
  return Object.values(E17110_TRAVEL_RE).some((re) => re.test(s));
}

/**
 * 🐂 E171.10：保鲜画像——events 仅留 3 天内带时间戳条目；stripTravel=true（返程轮）时再剔除出差/旅居类事件。
 * 其余字段原样；events_ts 同步收敛到保留项。返回 { profile, changed }（changed ＝ 与入参 events 不同）。
 */
export function e17110FreshProfile(profile, now, ttlMs, stripTravel) {
  if (!profile || typeof profile !== 'object') return { profile, changed: false };
  const events = e17110FreshEvents(profile, now, ttlMs);
  const kept = stripTravel === true ? events.filter((v) => !e17110IsTravelEvent(v)) : events;
  const ts = profile.events_ts && typeof profile.events_ts === 'object' ? profile.events_ts : {};
  const out = { ...profile, events: kept, events_ts: Object.fromEntries(Object.entries(ts).filter(([k]) => kept.includes(k))) };
  return { profile: out, changed: JSON.stringify(kept) !== JSON.stringify(Array.isArray(profile.events) ? profile.events : []) };
}

/** 🐂 E171.10：仅剔除出差/旅居事件（不做时效过滤；供返程轮蒸馏结果收口） */
export function e17110StripTravelEvents(profile) {
  if (!profile || typeof profile !== 'object') return { profile, changed: false };
  const events = Array.isArray(profile.events) ? profile.events : [];
  const kept = events.filter((v) => !e17110IsTravelEvent(v));
  if (kept.length === events.length) return { profile, changed: false };
  const ts = profile.events_ts && typeof profile.events_ts === 'object' ? profile.events_ts : {};
  return { profile: { ...profile, events: kept, events_ts: Object.fromEntries(Object.entries(ts).filter(([k]) => kept.includes(k))) }, changed: true };
}
