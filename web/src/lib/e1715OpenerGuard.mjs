/**
 * ═══════════════════════════════════════════════════════════════════════════
 * 🐂 E171.5（主公军令 2026-12-21）：存图单发防重 × 首句防迟到覆盖 × 开场白时效/时段/单锚点
 * ║ 纯核（零 DOM 依赖、零 LLM、六语自容）——服务端 opener 组装路径与浏览器端共用。
 *   ① 存图分流：桌面端（非移动 UA）一律 <a download> 单张直落、绝不唤起 navigator.share；
 *      仅移动端 ∧ 支持文件分享才走系统分享；分享成功 / AbortError（用户关闭面板）立即返回，
 *      严禁穿透触发 <a download>；模块级同步锁杜绝连点双导出。
 *   ② 首句竞态闸：情绪打卡首句绝对优先（禁覆盖硬闸）；普通打开态异步开场白绑定
 *      单调递增世代号 ＋ AbortController 硬超时（≤5s）——关窗/切情绪/用户开聊/超时 ⇒ 迟到响应静默丢弃。
 *   ③ 开场白记忆时效：短期事件仅在带「3 天内」时间戳时进入开场白上下文（无时间戳/超期一律剔除）；
 *      本地时段三段（白昼 06:00–17:59 / 傍晚 18:00–19:59 / 夜间 20:00–05:59）＋单锚点纪律块（六语）。
 * 🔴 E171 预算红线：本文件所有提示词文本仅由「仪式祝福/开场白」专属路径按需注入，严禁进入常驻总纲。
 * ═══════════════════════════════════════════════════════════════════════════
 */

/* ═══════════════ ① 存图单发防重 ═══════════════ */

/** 移动端 UA 判定（iOS / Android / 鸿蒙 / 移动版 Safari·Chrome·微信等 WebView；iPadOS 13+ 桌面态 UA 以触点数补判） */
export function e1715IsMobileNav(nav) {
  const n = nav || {};
  const ua = String(n.userAgent || '');
  if (!ua) return false;
  if (/iPhone|iPod|Android|Mobile|HarmonyOS|OpenHarmony|ArkWeb|Windows Phone|BB10|PlayBook|Silk\/|MicroMessenger\/.*Mobile/i.test(ua)) return true;
  if (/iPad/.test(ua)) return true;
  // iPadOS 13+ 桌面态伪装 Macintosh：多点触控在场 ⇒ 仍是触屏平板
  if (/Macintosh/.test(ua) && Number(n.maxTouchPoints) > 1) return true;
  return false;
}

/** 分享环境快照：{ mobile, canShareFiles } */
export function e1715ShareEnv(nav, FileCtor) {
  const n = nav || {};
  const mobile = e1715IsMobileNav(n);
  let canShareFiles = false;
  if (mobile && typeof n.share === 'function' && typeof n.canShare === 'function' && typeof FileCtor === 'function') {
    try {
      const probe = new FileCtor([new Uint8Array(0)], 'probe.png', { type: 'image/png' });
      canShareFiles = n.canShare({ files: [probe] }) === true;
    } catch { canShareFiles = false; }
  }
  return { mobile, canShareFiles };
}

/** 仅「移动端 ∧ 文件可分享」才允许走系统分享面板（桌面端一律 false ⇒ 直接下载） */
export function e1715ShouldUseWebShare(env) {
  return !!(env && env.mobile === true && env.canShareFiles === true);
}

/** 用户主动关闭分享面板（或面板已唤起后中断）⇒ 静默退出，不得穿透下载 */
export function e1715IsShareAbort(err) {
  if (!err) return false;
  const name = String(err.name || '');
  return name === 'AbortError';
}

/**
 * PNG 单发投递（互斥分支）：
 *   - 桌面端 ⇒ 仅 download（1 次）；
 *   - 移动端可分享 ⇒ share；成功 ⇒ 'shared' 立即返回；AbortError ⇒ 'aborted' 立即返回（零下载）；
 *     其它异常（面板未能唤起，如激活态丢失）⇒ 回退 download；
 *   - 移动端不可分享 ⇒ download。
 * @param {Blob} blob
 * @param {string} fileName
 * @param {{ mobile:boolean, canShareFiles:boolean }} env e1715ShareEnv 产物
 * @param {{ share?: (f: unknown) => Promise<unknown>, download?: (b: Blob, name: string) => void, FileCtor?: new (...a: any[]) => File }} deps
 * @returns {Promise<'shared'|'downloaded'|'aborted'|'failed'>}
 */
export async function e1715DeliverPng(blob, fileName, env, deps) {
  const d = deps || {};
  const download = typeof d.download === 'function' ? d.download : null;
  if (e1715ShouldUseWebShare(env) && typeof d.share === 'function' && typeof d.FileCtor === 'function') {
    try {
      const file = new d.FileCtor([blob], fileName, { type: 'image/png' });
      await d.share(file);
      return 'shared'; // 分支互斥：成功即返回，绝不穿透 <a download>
    } catch (err) {
      if (e1715IsShareAbort(err)) return 'aborted'; // 用户关闭面板 ⇒ 静默退出，零下载
      // 面板未能唤起（非用户取消）⇒ 允许回退下载
    }
  }
  if (!download) return 'failed';
  try { download(blob, fileName); return 'downloaded'; } catch { return 'failed'; }
}

/** 同步防重锁：tryAcquire 在持锁期间恒 false；release 幂等 */
export function e1715CreateSaveLock() {
  let busy = false;
  return {
    tryAcquire() { if (busy) return false; busy = true; return true; },
    release() { busy = false; },
    isBusy() { return busy; },
  };
}

/* ═══════════════ ② 首句防迟到覆盖 ═══════════════ */

/** 异步开场白前端硬超时（≤5s：超过即 abort 并丢弃迟到响应） */
export const E1715_OPENER_TIMEOUT_MS = 5000;

/**
 * 情绪打卡首句锁定判据：首语模式为 mood，或 P1/P2 队列首句且当日情绪（即时窗 / 当日档）在场。
 * 命中 ⇒ 跳过一切异步开场白；任何迟到结果一律丢弃。
 */
export function e1715MoodLocked(x) {
  const o = x || {};
  if (o.helloMode === 'mood') return true;
  if (o.helloMode === 'p1queue' && (o.activeMood || o.todayMood)) return true;
  return false;
}

/**
 * 开场白世代号闸（框架无关；React 侧以 useRef 持有）：
 *   begin()  ⇒ 世代号 +1、中止上一代请求、返回 { epoch, controller }；
 *   bump()   ⇒ 仅作废在途请求（关窗 / 切情绪 / 用户开聊 / 切语言）；
 *   accept(epoch) ⇒ 世代号仍是当前 ∧ 未被中止。
 */
export function e1715CreateOpenerGate(Ctrl) {
  let epoch = 0;
  let current = null;
  const C = Ctrl || (typeof AbortController !== 'undefined' ? AbortController : null);
  const abortCurrent = () => { try { if (current) current.controller.abort(); } catch { /* noop */ } current = null; };
  return {
    begin() {
      abortCurrent();
      epoch += 1;
      const controller = C ? new C() : { signal: undefined, abort() { /* noop */ } };
      current = { epoch, controller };
      return { epoch, controller, signal: controller.signal };
    },
    bump() { abortCurrent(); epoch += 1; },
    accept(e) { return Number(e) === epoch && !!current && current.epoch === Number(e) && !isAborted(current.controller); },
    currentEpoch() { return epoch; },
  };
}

function isAborted(controller) {
  try { return !!(controller && controller.signal && controller.signal.aborted); } catch { return true; }
}

/**
 * 迟到开场白落地裁决（纯函数）：
 *   世代号过期 / 已中止 / 舱已关 / 情绪锁定 / 用户已开聊 / 首语位已非白板 ⇒ false（静默丢弃）
 */
export function e1715AcceptOpener(s) {
  const o = s || {};
  if (o.epochOk !== true) return false;
  if (o.open !== true) return false;
  if (o.moodLocked === true) return false;
  if (o.userSpoke === true) return false;
  if (o.timedOut === true) return false;
  return true;
}

/* ═══════════════ ③ 开场白记忆时效 × 时段 × 单锚点 ═══════════════ */

/** 短期事件进入开场白的有效期（3 天；上限 5 天） */
export const E1715_EVENT_TTL_MS = 3 * 24 * 60 * 60 * 1000;
export const E1715_EVENT_TTL_MAX_MS = 5 * 24 * 60 * 60 * 1000;

/**
 * 短期事件新鲜度过滤：仅保留带时间戳 ∧ 时间戳在 TTL 内的事件。
 * 无时间戳（陈年老档）或已超期的「出差 / 旅行 / 面试…」一律剔除（fail-closed）。
 * @param {ReturnType<import('./e1641LivingProfile.mjs').e1641ReadProfile>|null} profile
 */
export function e1715FreshEvents(profile, now, ttlMs) {
  const p = profile || {};
  const events = Array.isArray(p.events) ? p.events : [];
  const ts = p.events_ts && typeof p.events_ts === 'object' ? p.events_ts : {};
  const t = Number(now) || Date.now();
  const ttl = Math.min(Number(ttlMs) || E1715_EVENT_TTL_MS, E1715_EVENT_TTL_MAX_MS);
  return events.filter((v) => {
    const at = Number(ts[v]);
    return Number.isFinite(at) && at > 0 && t - at >= -5 * 60 * 1000 && t - at <= ttl;
  });
}

/** 开场白专用画像：events 仅留新鲜项（其余字段原样；常规对话路径不受影响） */
export function e1715OpenerProfile(profile, now, ttlMs) {
  if (!profile || typeof profile !== 'object') return profile;
  return { ...profile, events: e1715FreshEvents(profile, now, ttlMs) };
}

/** 本地时段：day 06:00–17:59 / evening 18:00–19:59 / night 20:00–05:59 */
export function e1715Daypart(hour) {
  const h = Number(hour);
  if (!Number.isFinite(h)) return 'day'; // 未知时段按最严（白昼）处理：禁夜间套话
  if (h >= 6 && h < 18) return 'day';
  if (h >= 18 && h < 20) return 'evening';
  return 'night';
}

/** 从客户端本地 ISO（YYYY-MM-DDTHH:mm）取时段；缺席 ⇒ fallbackHour */
export function e1715DaypartOfLocalISO(localISO, fallbackHour) {
  const m = /^\d{4}-\d{2}-\d{2}T(\d{2})/.exec(String(localISO || ''));
  if (m) return e1715Daypart(Number(m[1]));
  return e1715Daypart(fallbackHour);
}

/** 白昼时段禁用的夜间套话（供提示词与输出后验共用） */
export const E1715_NIGHT_PHRASES = Object.freeze({
  zh: ['今夜', '今晚', '长梦无眠', '夜好梦', '晚安', '今宵', '夜里'],
  en: ['tonight', 'this evening', 'good night', 'sleepless'],
  fr: ['ce soir', 'cette nuit', 'bonne nuit', 'insomnie'],
  es: ['esta noche', 'esta tarde-noche', 'buenas noches', 'insomnio'],
  th: ['คืนนี้', 'คืนวันนี้', "ฝันดี", 'อนิทวาส'],
  vi: ['tối nay', 'đêm nay', 'ngủ ngon', 'mất ngủ'],
});

/** 输出后验：白昼时段文本是否混入夜间套话 */
export function e1715HasNightPhrase(lang, text) {
  const list = E1715_NIGHT_PHRASES[lang] || E1715_NIGHT_PHRASES.en;
  const s = String(text || '').toLowerCase();
  return list.some((p) => s.includes(p.toLowerCase()));
}

/**
 * 单锚点裁决：当日已打卡情绪 ＞ 3 天内有效近况 ＞ 轻量节气/当下问候
 * @returns {{ kind: 'mood'|'recent'|'ritual', value: string }}
 */
export function e1715PickAnchor(x) {
  const o = x || {};
  if (o.mood) return { kind: 'mood', value: String(o.mood) };
  const recent = Array.isArray(o.freshEvents) ? o.freshEvents.filter((v) => typeof v === 'string' && v.trim()) : [];
  if (recent.length) return { kind: 'recent', value: recent[0] };
  return { kind: 'ritual', value: String(o.ritualName || '') };
}

const MOOD_LABEL = Object.freeze({
  zh: { radiant: '灿烂', longing: '思念', melancholy: '低落', agitated: '焦躁', grateful: '感恩' },
  en: { radiant: 'radiant', longing: 'longing', melancholy: 'low', agitated: 'agitated', grateful: 'grateful' },
  fr: { radiant: 'radieux', longing: 'nostalgique', melancholy: 'abattu', agitated: 'agité', grateful: 'reconnaissant' },
  es: { radiant: 'radiante', longing: 'añoranza', melancholy: 'abatido', agitated: 'inquieto', grateful: 'agradecido' },
  th: { radiant: 'ร่าเริง', longing: 'คิดถึง', melancholy: 'อารมณ์ตก', agitated: 'กระสับกระส่าย', grateful: 'ขอบคุณ' },
  vi: { radiant: 'rực rỡ', longing: 'nhớ nhung', melancholy: 'chán nản', agitated: 'bồn chồn', grateful: 'biết ơn' },
});

/**
 * 开场白纪律块（六语单语纯净；仅开场白/仪式祝福路径注入）：
 *   单一主锚点（情绪 ＞ 3 天内近况 ＞ 今日仪式/当下问候）＋ 2–3 句连贯口语 ＋ 时段套话禁令 ＋ 地点不自相矛盾。
 * @param {string} lang
 * @param {{ daypart: 'day'|'evening'|'night', mood?: string|null, freshEvents?: string[], ritualName?: string, homeCity?: string }} o
 */
export function e1715BuildOpenerBlock(lang, o) {
  const l = ['zh', 'en', 'fr', 'es', 'th', 'vi'].includes(lang) ? lang : 'en';
  const x = o || {};
  const anchor = e1715PickAnchor({ mood: x.mood, freshEvents: x.freshEvents, ritualName: x.ritualName });
  const moodLabel = (MOOD_LABEL[l] || MOOD_LABEL.en)[String(x.mood || '')] || String(x.mood || '');
  const home = String(x.homeCity || '').trim();
  const anchorLine = {
    zh: anchor.kind === 'mood' ? `主人今天打过卡的心情是「${moodLabel}」——只围绕这份心情开口。`
      : anchor.kind === 'recent' ? `只围绕这一件 3 天内的近况开口：「${anchor.value}」。`
        : `只做一句轻量的今日问候${anchor.value ? `（今日节气/仪式：${anchor.value}）` : ''}。`,
    en: anchor.kind === 'mood' ? `The user checked in today feeling “${moodLabel}” — speak only to that mood.`
      : anchor.kind === 'recent' ? `Speak only to this one recent event (within 3 days): “${anchor.value}”.`
        : `Offer one light greeting for today${anchor.value ? ` (today's seasonal note: ${anchor.value})` : ''}.`,
    fr: anchor.kind === 'mood' ? `L'utilisateur a indiqué aujourd'hui se sentir « ${moodLabel} » — parle uniquement de cette humeur.`
      : anchor.kind === 'recent' ? `Parle uniquement de cet événement récent (moins de 3 jours) : « ${anchor.value} ».`
        : `Propose un léger salut du jour${anchor.value ? ` (note saisonnière du jour : ${anchor.value})` : ''}.`,
    es: anchor.kind === 'mood' ? `El usuario registró hoy sentirse «${moodLabel}»: habla solo de ese estado de ánimo.`
      : anchor.kind === 'recent' ? `Habla solo de este evento reciente (menos de 3 días): «${anchor.value}».`
        : `Ofrece un saludo ligero del día${anchor.value ? ` (nota estacional de hoy: ${anchor.value})` : ''}.`,
    th: anchor.kind === 'mood' ? `เจ้าของเช็กอินอารมณ์วันนี้ว่า「${moodLabel}」— พูดถึงอารมณ์นี้เท่านั้น`
      : anchor.kind === 'recent' ? `พูดถึงเรื่องใกล้ตัวเรื่องเดียวนี้เท่านั้น (ภายใน 3 วัน):「${anchor.value}」`
        : `ทักทายวันนี้เบา ๆ หนึ่งประโยค${anchor.value ? ` (ฤดูกาล/พิธีวันนี้: ${anchor.value})` : ''}`,
    vi: anchor.kind === 'mood' ? `Chủ nhân hôm nay đã chọn tâm trạng “${moodLabel}” — chỉ nói về tâm trạng đó.`
      : anchor.kind === 'recent' ? `Chỉ nói về một việc gần đây trong 3 ngày: “${anchor.value}”.`
        : `Hãy gửi một lời chào nhẹ nhàng cho hôm nay${anchor.value ? ` (dịp hôm nay: ${anchor.value})` : ''}.`,
  }[l];
  const daypart = ['day', 'evening', 'night'].includes(x.daypart) ? x.daypart : 'day';
  const timeLine = {
    zh: daypart === 'day' ? '现在是主人的白天（06:00–17:59）：不得出现「今夜 / 今晚 / 今宵 / 长梦无眠 / 晚安」等任何夜间说法。'
      : daypart === 'evening' ? '现在是主人的傍晚（18:00–19:59）：可以提「今晚」，不得提「深夜 / 失眠 / 长夜」。'
        : '现在是主人的夜间（20:00–05:59）：可以提「今晚」，语气克制。',
    en: daypart === 'day' ? 'It is daytime for the user (06:00–17:59): never say “tonight”, “this evening”, “good night” or “sleepless”.'
      : daypart === 'evening' ? 'It is early evening for the user (18:00–19:59): “tonight” is allowed; no “late night” or “sleepless”.'
        : 'It is night for the user (20:00–05:59): “tonight” is allowed; keep it restrained.',
    fr: daypart === 'day' ? `C'est le jour pour l'utilisateur (06 h–17 h 59) : jamais « ce soir », « cette nuit », « bonne nuit » ni « insomnie ».`
      : daypart === 'evening' ? `C'est le début de soirée pour l'utilisateur (18 h–19 h 59) : « ce soir » est permis ; pas de « nuit blanche ».`
        : `C'est la nuit pour l'utilisateur (20 h–05 h 59) : « ce soir » est permis ; reste sobre.`,
    es: daypart === 'day' ? 'Es de día para el usuario (06:00–17:59): nunca digas «esta noche», «buenas noches» ni «insomnio».'
      : daypart === 'evening' ? 'Es el atardecer para el usuario (18:00–19:59): «esta noche» está permitido; sin «de madrugada».'
        : 'Es de noche para el usuario (20:00–05:59): «esta noche» está permitido; mantén la calma.',
    th: daypart === 'day' ? 'ตอนนี้เป็นกลางวันของเจ้าของ (06:00–17:59) ห้ามพูดถึง「คืนนี้ / ฝันดี / นอนไม่หลับ」ทั้งสิ้น'
      : daypart === 'evening' ? 'ตอนนี้เป็นช่วงเย็นของเจ้าของ (18:00–19:59) พูดถึง「คืนนี้」ได้ แต่ห้ามพูดถึงดึกค่ำหรือนอนไม่หลับ'
        : 'ตอนนี้เป็นกลางคืนของเจ้าของ (20:00–05:59) พูดถึง「คืนนี้」ได้ ให้น้ำเสียงสงบ',
    vi: daypart === 'day' ? 'Đang là ban ngày của chủ nhân (06:00–17:59): tuyệt đối không nói “tối nay / đêm nay / ngủ ngon / mất ngủ”.'
      : daypart === 'evening' ? 'Đang là chiều tối của chủ nhân (18:00–19:59): được nói “tối nay”; không nói “khuya” hay “mất ngủ”.'
        : 'Đang là ban đêm của chủ nhân (20:00–05:59): được nói “tối nay”; giữ giọng điềm tĩnh.',
  }[l];
  const placeLine = {
    zh: `地点只取记忆块里的一处：主人若在外地，就只谈外地，不得再说“回到${home ? `${home}的` : ''}家里”；严禁同一段话里既说在外出差又说在${home || '常驻'}城市的家中。`,
    en: `Use exactly one place from the memory block: if the user is away, speak only of that place and never of being “back home${home ? ` in ${home}` : ''}”; never say both that they are away on a trip and at home${home ? ` in ${home}` : ''} in the same message.`,
    fr: `N'utilise qu'un seul lieu du bloc mémoire : si l'utilisateur est en déplacement, parle uniquement de ce lieu, jamais d'un « retour à la maison${home ? ` à ${home}` : ''} » ; ne dis jamais à la fois qu'il est en voyage et chez lui${home ? ` à ${home}` : ''}.`,
    es: `Usa un solo lugar del bloque de memoria: si el usuario está fuera, habla solo de ese lugar y nunca de «volver a casa${home ? ` en ${home}` : ''}»; nunca digas a la vez que está de viaje y en casa${home ? ` en ${home}` : ''}.`,
    th: `ใช้สถานที่เพียงแห่งเดียวจากบล็อกความจำ: ถ้าเจ้าของอยู่ต่างเมืองให้พูดถึงที่นั่นเท่านั้น ห้ามพูดว่า「กลับบ้าน${home ? `ที่${home}` : ''}」และห้ามพูดพร้อมกันทั้งอยู่ต่างเมืองและอยู่บ้าน${home ? `ที่${home}` : ''}`,
    vi: `Chỉ dùng một địa điểm từ khối ký ức: nếu chủ nhân đang đi xa, chỉ nói về nơi đó, tuyệt đối không nói “về nhà${home ? ` ở ${home}` : ''}”; không được vừa nói đang công tác vừa nói đang ở nhà${home ? ` ở ${home}` : ''}.`,
  }[l];
  const lines = {
    zh: ['【开场白纪律】', `- 单一主锚点：${anchorLine}其余记忆（旧行程、星座、城市、运势）一律不提。`, '- 全文 2–3 句连贯自然口语，不分段、不列点；不得把行程、节气、星座、城市、心愿邀请逐项拼在一起。若要邀请寄存心愿，并入最后一句，不另起一段。', `- ${timeLine}`, `- ${placeLine}`],
    en: ['[Opening discipline]', `- Single anchor: ${anchorLine} Do not mention anything else from memory (old trips, signs, cities, fortunes).`, '- Write 2–3 connected, natural sentences in one paragraph with no lists; never stitch together a trip, a seasonal note, a sign, a city and a wish invitation. If you invite a wish, fold it into the last sentence.', `- ${timeLine}`, `- ${placeLine}`],
    fr: ['[Discipline de l\u2019ouverture]', `- Un seul point d'ancrage : ${anchorLine} Ne mentionne rien d'autre de la mémoire (anciens voyages, signes, villes, prédictions).`, '- Écris 2 à 3 phrases reliées et naturelles en un seul paragraphe, sans liste ; ne concatène jamais un voyage, une note saisonnière, un signe, une ville et une invitation au vœu. Si tu invites à confier un vœu, intègre-le à la dernière phrase.', `- ${timeLine}`, `- ${placeLine}`],
    es: ['[Disciplina de apertura]', `- Un solo ancla: ${anchorLine} No menciones nada más de la memoria (viajes antiguos, signos, ciudades, pronósticos).`, '- Escribe 2–3 frases conectadas y naturales en un solo párrafo, sin listas; nunca combines un viaje, una nota estacional, un signo, una ciudad y una invitación al deseo. Si invitas a confiar un deseo, inclúyelo en la última frase.', `- ${timeLine}`, `- ${placeLine}`],
    th: ['[หลักการเปิดบทสนทนา]', `- หลักหมายเดียว: ${anchorLine} ห้ามพูดถึงความจำอื่น (การเดินทางเก่า ราศี เมือง ดวง)`, '- เขียน 2–3 ประโยคต่อเนื่องเป็นภาษาพูดธรรมชาติ ไม่แบ่งย่อหน้า ไม่จัดเป็นรายการ ห้ามเอาการเดินทาง ฤดูกาล ราศี เมือง และคำชวนให้ฝากความปรารถนามาต่อกัน ถ้าจะชวนให้ฝากความปรารถนาให้รวมไว้ในประโยคสุดท้าย', `- ${timeLine}`, `- ${placeLine}`],
    vi: ['[Nguyên tắc mở lời]', `- Một mốc neo duy nhất: ${anchorLine} Không nhắc bất kỳ điều gì khác trong ký ức (chuyến đi cũ, cung hoàng đạo, thành phố, vận hạn).`, '- Viết 2–3 câu liền mạch, tự nhiên, một đoạn, không gạch đầu dòng; không ghép chuyến đi, tiết khí, cung hoàng đạo, thành phố và lời mời gửi gắm điều ước vào cùng một lời. Nếu mời gửi điều ước, hãy gộp vào câu cuối.', `- ${timeLine}`, `- ${placeLine}`],
  }[l] || [];
  return lines.join('\n');
}
