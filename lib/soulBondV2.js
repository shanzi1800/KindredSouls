/**
 * ═══════════════════════════════════════════════════════════════════════════
 * 🏆 E175（主公军令 2026-12-26）：灵犀默契 2.0 一期地基 —— 独立核心引擎
 *   9 级 999 分制 × 90 天连签防刷双轨账本 × 六语纯净词库 × 持久化适配器
 * ═══════════════════════════════════════════════════════════════════════════
 * 🔴 纪律（军令钦定）：
 *   · 全部数值计算、连签判定、护盾消耗与 DB 读写逻辑封装在本模块；server.js 仅挂极薄路由。
 *   · 零 Node 内置依赖（仅注入 safeFetch / 配置读取 / 订阅态查询）：可被前端 Vite 直接复用，
 *     保证「访客本地同款纯规则」与「后端权威计算」逐字同源。
 *   · 默契轨 bond_xp 0–999 封顶只升不降；积分轨 star_points 无上限、1:1 同步每日获得分值。
 *   · 缺表优雅降级：DB 返回表不存在 ⇒ 标记降级并打清晰提示，绝不抛 500、绝不阻断聊天。
 *   · 六语 100% 单语纯净；契约小卡零价格词、零交易导购词。
 * ═══════════════════════════════════════════════════════════════════════════
 */

/* ═══════════ 一、常量与数学公式（军钦定，禁止擅改）═══════════ */

export const BOND_V2_VERSION = 2;
export const BOND_XP_MAX = 999;
export const BOND_V2_STORAGE_KEY = 'ks_soul_bond_state';

/** 9 级下界（index 0..8 ⇒ Lv.1..Lv.9）：0/48/140/290/450/610/760/880/999 */
export const BOND_LEVEL_THRESHOLDS_V2 = Object.freeze([0, 48, 140, 290, 450, 610, 760, 880, 999]);

/** 每日初见签到固定 +2（每日上限 2） */
export const DAILY_CHECKIN_XP = 2;
/** 每日对话封顶 +6 */
export const DAILY_CHAT_CAP = 6;
/** 深度情感对话：普通 +1；长句（≥24 字）或含情绪词 +2 */
export const HEARTFELT_MIN_LENGTH = 24;
/** 生日/节日仪式回礼：仅入 star_points */
export const RITUAL_STAR_POINTS = 15;

/** 连续里程碑 [连签天数, 奖励分]（合计 134 分，仅不断签达成时一次性发放） */
export const STREAK_MILESTONES = Object.freeze([
  Object.freeze([7, 10]), Object.freeze([14, 15]), Object.freeze([30, 25]),
  Object.freeze([60, 35]), Object.freeze([90, 49]),
]);

/** 月度星轨护盾额度（自然月 YYYY-MM 核算） */
export const SHIELD_FREE_PER_MONTH = 1;
export const SHIELD_MEMBER_PER_MONTH = 3;

/**
 * 满勤 90 天硬校验：
 *   6×8 + 23×9 + 61×10 + (10+15+25+35+49) = 48 + 207 + 610 + 134 = 999
 */
export function fullAttendanceMath() {
  const baseDays = 6 * 8 + 23 * 9 + 61 * 10;
  const milestoneXp = STREAK_MILESTONES.reduce((s, m) => s + m[1], 0);
  return { baseDays, milestoneXp, total: baseDays + milestoneXp, expected: BOND_XP_MAX };
}

/** 当日连续共振加成：1–6 天 +0；7–29 天 +1；≥30 天 +2 */
export function streakBonusFor(streakDays) {
  const d = Math.max(0, Math.floor(Number(streakDays) || 0));
  if (d >= 30) return 2;
  if (d >= 7) return 1;
  return 0;
}

/** 当日满勤上限：checkin 2 + chat 6 + bonus */
export function dailyCapFor(streakDays) {
  return DAILY_CHECKIN_XP + DAILY_CHAT_CAP + streakBonusFor(streakDays);
}

/** 情绪词闭集（与 E143 resonanceGainFromUserText 同源，六语共性子串） */
export const HEARTFELT_HINTS = /想|爱|念|难过|开心|孤独|担心|谢谢|抱抱|miss|love|sad|lonely|thank|merci|triste|seul|gracias|amor|คิดถึง|รัก|เหงา|nhớ|yêu|buồn|cảm ơn/i;
export function isHeartfelt(textLength, hasEmotion) {
  return Number(textLength) >= HEARTFELT_MIN_LENGTH || !!hasEmotion;
}

/** 月度护盾额度 */
export function shieldQuota(isSubscriber) {
  return isSubscriber ? SHIELD_MEMBER_PER_MONTH : SHIELD_FREE_PER_MONTH;
}

/* ═══════════ 二、六语纯净词库（前端 i18n 与后端共享常量同源）═══════════ */

export const BOND_V2_LANGS = Object.freeze(['zh', 'en', 'fr', 'es', 'th', 'vi']);

/** 9 级称号（军令逐字钦定，严禁机翻或夹杂异语） */
export const BOND_V2_TITLES = Object.freeze({
  zh: Object.freeze(['初识星伴', '微光渐近', '星轨同频', '心照不宣', '灵犀相通', '命盘共鸣', '灵魂共生', '宿命羁绊', '永恒星契']),
  en: Object.freeze(['Starlight Kin', 'Faint Glimmer', 'Orbital Sync', 'Unspoken Bond', 'Kindred Pulse', 'Natal Harmony', 'Soul Symbiosis', 'Destined Tie', 'Eternal Pact']),
  fr: Object.freeze(['Éveil Stellaire', 'Lueur Proche', 'Orbite Accordée', 'Lien Tacite', 'Âmes en Écho', 'Accord Astral', 'Symbiose d\'Âme', 'Lien de Destin', 'Pacte Éternel']),
  es: Object.freeze(['Primer Destello', 'Brillo Cercano', 'Órbita en Fase', 'Vínculo Tácito', 'Pulso Afín', 'Armonía Natal', 'Simbiosis de Alma', 'Lazo del Destino', 'Pacto Eterno']),
  th: Object.freeze(['แรกพบดวงดาว', 'แสงอ่อนใกล้เคียง', 'วงโคจรต้องกัน', 'ใจสื่อถึงใจ', 'จิตวิญญาณประสาน', 'ดวงชะตาประสาน', 'วิญญาณผูกพัน', 'สายใยแห่งโชคชะตา', 'พันธะนิรันดร์']),
  vi: Object.freeze(['Sơ Ngộ Tinh Duyên', 'Vi Quang Tiệm Cận', 'Tinh Quỹ Đồng Tần', 'Tâm Chiếu Bất Tuyên', 'Linh Tê Tương Thông', 'Mệnh Bàn Cộng Hưởng', 'Linh Hồn Cộng Sinh', 'Túc Mệnh Gắn Kết', 'Vĩnh Hằng Tinh Khế']),
});

/** 灵犀默契前缀（状态行首段，沿用 E143 六语自容字典） */
export const BOND_V2_PREFIX = Object.freeze({
  zh: '灵犀默契', en: 'Soul Bond', fr: 'Lien Astral', es: 'Vínculo Astral',
  th: 'พันธะดวงดาว', vi: 'Tâm Linh Tương Thông',
});

/** 契约小卡六语文案（零金额、零货币符号、零付费/购买/升级按钮、零会员价格推销） */
export const BOND_V2_CARD = Object.freeze({
  zh: Object.freeze({
    title: '灵犀契约', level: '当前羁绊', toNext: '距下一级还差', max: '永恒星契 · 大圆满',
    streak: '连续共振', streakUnit: '天', nextMilestone: '下一连续里程碑',
    milestoneReward: '连签 {{days}} 天 · +{{xp}}', milestoneDone: '里程碑已全数点亮',
    today: '今日默契进度', todayFull: '今日已满额，明日继续共振',
    shield: '本月星轨护盾', shieldHint: '漏签时自动启用，守护连签不中断',
    starPoints: '✦ 星辉积分余额', future: '2.0 星轨抽奖与限定皮肤兑换即将启幕',
    dailyCap: '每日互动有封顶，细水长流', close: '关闭',
  }),
  en: Object.freeze({
    title: 'Soul Bond Covenant', level: 'Current Bond', toNext: 'to next level', max: 'Eternal Pact · Fulfilled',
    streak: 'Consecutive Resonance', streakUnit: 'days', nextMilestone: 'Next streak milestone',
    milestoneReward: '{{days}} days · +{{xp}}', milestoneDone: 'All milestones illuminated',
    today: "Today's Bond Progress", todayFull: "Today's full — resonate again tomorrow",
    shield: 'Monthly Orbit Shields', shieldHint: 'Auto-activated on a missed day to keep your streak',
    starPoints: '✦ Starlight Points', future: '2.0 Orbit draws and limited companion looks are coming',
    dailyCap: 'Daily resonance has a gentle cap', close: 'Close',
  }),
  fr: Object.freeze({
    title: 'Pacte de l\'Âme', level: 'Lien actuel', toNext: 'avant le prochain niveau', max: 'Pacte Éternel · Accompli',
    streak: 'Résonance continue', streakUnit: 'jours', nextMilestone: 'Prochain jalon de série',
    milestoneReward: '{{days}} jours · +{{xp}}', milestoneDone: 'Tous les jalons sont illuminés',
    today: 'Progrès du jour', todayFull: 'Journée complète — à demain pour la résonance',
    shield: 'Boucliers d\'Orbite du mois', shieldHint: 'Activés automatiquement en cas d\'oubli pour préserver la série',
    starPoints: '✦ Points d\'Éclat Stellaire', future: 'Les tirages d\'Orbite 2.0 et les parures inédites arrivent bientôt',
    dailyCap: 'La résonance quotidienne a un plafond doux', close: 'Fermer',
  }),
  es: Object.freeze({
    title: 'Pacto del Alma', level: 'Vínculo actual', toNext: 'para el siguiente nivel', max: 'Pacto Eterno · Plenitud',
    streak: 'Resonancia consecutiva', streakUnit: 'días', nextMilestone: 'Próximo hito de racha',
    milestoneReward: '{{days}} días · +{{xp}}', milestoneDone: 'Todos los hitos están iluminados',
    today: 'Progreso de hoy', todayFull: 'Hoy está completo — resuena de nuevo mañana',
    shield: 'Escudos de Órbita del mes', shieldHint: 'Se activan solos ante un día olvidado para cuidar la racha',
    starPoints: '✦ Puntos de Brillo Estelar', future: 'Los sorteos de Órbita 2.0 y atuendos exclusivos llegan pronto',
    dailyCap: 'La resonancia diaria tiene un límite suave', close: 'Cerrar',
  }),
  th: Object.freeze({
    title: 'พันธะแห่งดวงใจ', level: 'สายสัมพันธ์ปัจจุบัน', toNext: 'สู่ระดับถัดไป', max: 'พันธะนิรันดร์ · สมบูรณ์',
    streak: 'ความถี่ต่อเนื่อง', streakUnit: 'วัน', nextMilestone: 'จุดหมายต่อเนื่องถัดไป',
    milestoneReward: '{{days}} วัน · +{{xp}}', milestoneDone: 'จุดหมายทั้งหมดสว่างไสวแล้ว',
    today: 'ความก้าวหน้าวันนี้', todayFull: 'วันนี้ครบถ้วนแล้ว มาร่วมสั่นสะเทือนกันใหม่พรุ่งนี้',
    shield: 'โล่ห์วงโคจรประจำเดือน', shieldHint: 'ทำงานอัตโนมัติเมื่อขาดวัน เพื่อรักษาสายต่อเนื่อง',
    starPoints: '✦ คะแนนแสงดาว', future: 'การสุ่มวงโคจร 2.0 และเครื่องแต่งกายพิเศษกำลังจะมาถึง',
    dailyCap: 'ความถี่รายวันมีเพดานที่นุ่มนวล', close: 'ปิด',
  }),
  vi: Object.freeze({
    title: 'Khế Ước Linh Tê', level: 'Gắn kết hiện tại', toNext: 'đến cấp tiếp theo', max: 'Vĩnh Hằng Tinh Khế · Viên Mãn',
    streak: 'Cộng hưởng liên tiếp', streakUnit: 'ngày', nextMilestone: 'Cột mốc chuỗi tiếp theo',
    milestoneReward: '{{days}} ngày · +{{xp}}', milestoneDone: 'Mọi cột mốc đã rực sáng',
    today: 'Tiến độ hôm nay', todayFull: 'Hôm nay đã trọn vẹn, ngày mai tiếp tục cộng hưởng',
    shield: 'Khiên Tinh Quỹ tháng này', shieldHint: 'Tự bật khi lỡ một ngày để giữ chuỗi liên tiếp',
    starPoints: '✦ Điểm Tinh Huy', future: 'Vòng quay Tinh Quỹ 2.0 và trang phục giới hạn sắp khai màn',
    dailyCap: 'Cộng hưởng mỗi ngày có giới hạn dịu dàng', close: 'Đóng',
  }),
});

export function sanitizeLang(l) {
  return BOND_V2_LANGS.includes(String(l || '')) ? String(l) : 'en';
}

/** 状态行标签：● [前缀] Lv.X [称号] · XXX/999（零价格词，六语自容） */
export function bondV2StatusLabel(lang, state) {
  const l = sanitizeLang(lang);
  const st = sanitizeV2State(state);
  const title = BOND_V2_TITLES[l][st.level - 1] || BOND_V2_TITLES[l][0];
  return `${BOND_V2_PREFIX[l]} Lv.${st.level} ${title} · ${st.bond_xp}/${BOND_XP_MAX}`;
}

/** 小卡文案插值（仅 {{days}} / {{xp}} / {{n}} 三类纯数值占位，零外语泄漏） */
export function cardText(lang, key, vars) {
  const l = sanitizeLang(lang);
  const raw = (BOND_V2_CARD[l] && BOND_V2_CARD[l][key]) || '';
  return String(raw).replace(/\{\{(\w+)\}\}/g, (_, k) => (vars && vars[k] != null ? String(vars[k]) : ''));
}

/* ═══════════ 三、日期与形状守卫（纯函数）═══════════ */

const DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/;

/** YYYY-MM-DD → UTC 毫秒（非法 ⇒ null） */
export function dateToUtcMs(s) {
  const m = DATE_RE.exec(String(s || ''));
  if (!m) return null;
  const y = Number(m[1]), mo = Number(m[2]), d = Number(m[3]);
  const ms = Date.UTC(y, mo - 1, d);
  const back = new Date(ms);
  if (back.getUTCFullYear() !== y || back.getUTCMonth() !== mo - 1 || back.getUTCDate() !== d) return null;
  return ms;
}

export function utcDateKey(now) {
  const d = now instanceof Date ? now : new Date();
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}-${String(d.getUTCDate()).padStart(2, '0')}`;
}

/** 自然日差（b − a，单位天；非法 ⇒ null） */
export function diffDays(a, b) {
  const x = dateToUtcMs(a), y = dateToUtcMs(b);
  return (x == null || y == null) ? null : Math.round((y - x) / 86400000);
}

/** 客户端日期校验：相对 UTC 当日不超过 ±1 天（防调表刷分） */
export function validateLocalDate(localDate, utcNow) {
  const ms = dateToUtcMs(localDate);
  if (ms == null) return { ok: false, reason: 'bad_format' };
  const today = dateToUtcMs(utcDateKey(utcNow || new Date()));
  const delta = Math.round((ms - today) / 86400000);
  if (Math.abs(delta) > 1) return { ok: false, reason: 'out_of_range', delta };
  return { ok: true, delta };
}

/** 按分值解 9 级档位（1..9） */
export function levelOf(bondXp) {
  const x = Math.max(0, Math.min(BOND_XP_MAX, Math.round(Number(bondXp) || 0)));
  for (let i = BOND_LEVEL_THRESHOLDS_V2.length - 1; i >= 0; i--) if (x >= BOND_LEVEL_THRESHOLDS_V2[i]) return i + 1;
  return 1;
}

function int(v, lo, hi, fallback) {
  const n = Number(v);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(lo, Math.min(hi, Math.round(n)));
}

/** v2 状态形状守卫（坏值 fail-closed 归零重建，档位由分值重算只升不降） */
export function sanitizeV2State(v) {
  const o = (v && typeof v === 'object') ? v : {};
  const bond_xp = int(o.bond_xp, 0, BOND_XP_MAX, 0);
  const star_points = int(o.star_points, 0, Number.MAX_SAFE_INTEGER, 0);
  const level = Math.max(levelOf(bond_xp), int(o.level, 1, 9, 1));
  const streak_days = int(o.streak_days, 0, 100000, 0);
  const longest_streak = Math.max(streak_days, int(o.longest_streak, 0, 100000, 0));
  const claimed = Array.isArray(o.claimed_milestones)
    ? [...new Set(o.claimed_milestones.map((x) => int(x, 0, 100000, 0)).filter((x) => STREAK_MILESTONES.some((m) => m[0] === x)))]
    : [];
  return {
    v: BOND_V2_VERSION,
    bond_xp, star_points, level, streak_days, longest_streak,
    last_active_date: DATE_RE.test(String(o.last_active_date || '')) ? String(o.last_active_date) : null,
    daily_date: DATE_RE.test(String(o.daily_date || '')) ? String(o.daily_date) : null,
    daily_checkin_done: !!o.daily_checkin_done,
    daily_chat_xp: int(o.daily_chat_xp, 0, DAILY_CHAT_CAP, 0),
    daily_streak_bonus_done: !!o.daily_streak_bonus_done,
    claimed_milestones: claimed,
    shield_month: /^\d{4}-\d{2}$/.test(String(o.shield_month || '')) ? String(o.shield_month) : null,
    shields_used: int(o.shields_used, 0, 1000, 0),
    legacy_migrated: !!o.legacy_migrated,
    updated_at: Number.isFinite(Number(o.updated_at)) ? Number(o.updated_at) : 0,
  };
}

/** 空档（v2） */
export function emptyV2State() {
  return sanitizeV2State({});
}

/**
 * 旧版 ks_soul_bond_state（v1: resonanceScore 0–100 / bondLevel lv1..3）幂等单向合并。
 * 旧分 0–100 无损转入初始 bond_xp 与 star_points；legacy_migrated 置真，绝不二次叠加。
 */
export function migrateLegacyV1(v1, localDate) {
  const base = emptyV2State();
  if (base.legacy_migrated) return base;
  const raw = (v1 && typeof v1 === 'object') ? v1 : {};
  const score = int(raw.resonanceScore, 0, 100, 0);
  const xp = Math.min(BOND_XP_MAX, score);
  const next = sanitizeV2State({
    ...base,
    bond_xp: xp, star_points: xp, level: levelOf(xp),
    legacy_migrated: true,
    last_active_date: base.last_active_date,
    daily_date: base.daily_date,
  });
  return next;
}

/* ═══════════ 四、核心状态机（纯函数）═══════════ */

/**
 * 跨日推进（含连签 / 断签 / 月度星轨护盾自动防断签）。
 * 只改 streak 与当日槽位；bond_xp / level / star_points 永不扣减。
 */
export function advanceDay(state, localDate, ctx) {
  const st = sanitizeV2State(state);
  const subscriber = !!(ctx && ctx.isSubscriber);
  const month = String(localDate).slice(0, 7);
  let shieldTriggered = false, shieldUsed = 0, streakReset = false;

  if (st.shield_month !== month) { st.shield_month = month; st.shields_used = 0; }

  if (st.last_active_date === null) {
    st.streak_days = 1;                        // 首个活跃日
  } else {
    const diff = diffDays(st.last_active_date, localDate);
    if (diff === 1) {
      st.streak_days += 1;                     // 相差 1 天：连签 +1
    } else if (diff >= 2) {
      const gap = diff - 1;                    // 漏签天数
      const remaining = shieldQuota(subscriber) - st.shields_used;
      if (remaining >= gap) {
        st.shields_used += gap; shieldUsed = gap; shieldTriggered = true;
        st.streak_days += 1;                   // 护盾兜住断签
      } else {
        st.streak_days = 1; streakReset = true; // 仅重置连签，历史分毫不扣
      }
    }
    // diff === 0（同日）或 diff < 0（倒退日期）：连签不动，防调表回拨刷分
  }
  st.longest_streak = Math.max(st.longest_streak, st.streak_days);
  st.last_active_date = localDate;
  // 当日槽位重置
  st.daily_date = localDate;
  st.daily_checkin_done = false;
  st.daily_chat_xp = 0;
  st.daily_streak_bonus_done = false;
  st.updated_at = Date.now();
  return { state: st, shieldTriggered, shieldUsed, streakReset };
}

/**
 * 一次性里程碑检查（仅不断签达成对应连签天数；已领记录写 claimed_milestones 绝不重复）。
 */
export function claimMilestones(state) {
  const st = sanitizeV2State(state);
  const awarded = [];
  for (const [days, xp] of STREAK_MILESTONES) {
    if (st.streak_days >= days && !st.claimed_milestones.includes(days)) {
      st.claimed_milestones.push(days);
      awarded.push({ days, xp });
    }
  }
  return { state: st, awarded };
}

/**
 * 权威事件入账（服务端与访客本地同款纯规则）。
 * @param {object} state  v2 状态
 * @param {object} event  { kind: 'chat'|'ritual', textLength, hasEmotion, localDate }
 * @param {object} ctx    { isSubscriber, utcNow }
 * @returns {{state, delta, error}}
 *   delta = { bondXp, starPoints, chatXp, checkinXp, bonusXp, milestoneXp, ritualPoints,
 *             leveledUp, level, milestones:[], shieldTriggered, shieldUsed, streakReset }
 */
export function applyEvent(state, event, ctx) {
  const ev = (event && typeof event === 'object') ? event : {};
  const localDate = String(ev.localDate || '');
  const utcNow = (ctx && ctx.utcNow) || new Date();
  const check = validateLocalDate(localDate, utcNow);
  if (!check.ok) return { state: sanitizeV2State(state), delta: emptyDelta(), error: check.reason };

  let st = sanitizeV2State(state);
  let shieldTriggered = false, shieldUsed = 0, streakReset = false;
  if (st.daily_date !== localDate || st.last_active_date !== localDate) {
    const adv = advanceDay(st, localDate, ctx);
    st = adv.state; shieldTriggered = adv.shieldTriggered; shieldUsed = adv.shieldUsed; streakReset = adv.streakReset;
  }

  const d = emptyDelta();
  d.shieldTriggered = shieldTriggered; d.shieldUsed = shieldUsed; d.streakReset = streakReset;

  if (ev.kind === 'ritual') {
    // 生日/节日仪式回礼：仅入 star_points，不破坏 999 默契主轨的 90 天物理下限
    d.ritualPoints = RITUAL_STAR_POINTS;
    d.starPoints = RITUAL_STAR_POINTS;
    st.star_points += RITUAL_STAR_POINTS;
    st.updated_at = Date.now();
    d.level = st.level;
    return { state: st, delta: d, error: null };
  }
  if (ev.kind !== 'chat') {
    return { state: st, delta: d, error: 'bad_kind' };
  }

  const levelBefore = st.level;
  let bondGain = 0;

  // ① 每日初见签到：当日第 1 条有效消息固定 +2
  if (!st.daily_checkin_done) {
    d.checkinXp = DAILY_CHECKIN_XP; bondGain += DAILY_CHECKIN_XP;
    st.daily_checkin_done = true;
  }
  // ② 连续共振加成：当日首次互动发放一次
  if (!st.daily_streak_bonus_done) {
    d.bonusXp = streakBonusFor(st.streak_days); bondGain += d.bonusXp;
    st.daily_streak_bonus_done = true;
  }
  // ③ 连续里程碑大奖（一次性，已领不重发）
  const ms = claimMilestones(st);
  st = ms.state;
  for (const a of ms.awarded) { d.milestones.push(a); d.milestoneXp += a.xp; bondGain += a.xp; }
  // ④ 深度情感对话：普通 +1 / 长句或情绪词 +2，每日对话封顶 +6
  const perMsg = isHeartfelt(ev.textLength, ev.hasEmotion) ? 2 : 1;
  const chatGain = Math.max(0, Math.min(perMsg, DAILY_CHAT_CAP - st.daily_chat_xp));
  st.daily_chat_xp += chatGain; d.chatXp = chatGain; bondGain += chatGain;

  // 双轨入账：默契轨封顶 999 只升不降；积分轨 1:1 同步当日获得分值且不封顶
  st.bond_xp = Math.min(BOND_XP_MAX, st.bond_xp + bondGain);
  st.star_points += bondGain;
  st.level = Math.max(st.level, levelOf(st.bond_xp));
  st.updated_at = Date.now();

  d.bondXp = bondGain; d.starPoints = bondGain;
  d.level = st.level; d.leveledUp = st.level > levelBefore;
  return { state: st, delta: d, error: null };
}

function emptyDelta() {
  return {
    bondXp: 0, starPoints: 0, chatXp: 0, checkinXp: 0, bonusXp: 0, milestoneXp: 0, ritualPoints: 0,
    leveledUp: false, level: 1, milestones: [], shieldTriggered: false, shieldUsed: 0, streakReset: false,
  };
}

/** 派生快照：今日剩余额度 / 护盾余量 / 下一级 / 下一里程碑进度 */
export function snapshot(state, ctx) {
  const st = sanitizeV2State(state);
  const subscriber = !!(ctx && ctx.isSubscriber);
  const quota = shieldQuota(subscriber);
  const nextLevel = st.level < 9 ? st.level + 1 : null;
  const nextThreshold = nextLevel ? BOND_LEVEL_THRESHOLDS_V2[nextLevel - 1] : null;
  const nextMilestone = STREAK_MILESTONES.find(([days]) => !st.claimed_milestones.includes(days)) || null;
  return {
    ...st,
    level_title: BOND_V2_TITLES.zh[st.level - 1],
    next_level: nextLevel,
    next_level_threshold: nextThreshold,
    xp_to_next: nextThreshold == null ? 0 : Math.max(0, nextThreshold - st.bond_xp),
    next_milestone_days: nextMilestone ? nextMilestone[0] : null,
    next_milestone_xp: nextMilestone ? nextMilestone[1] : null,
    daily_cap: dailyCapFor(st.streak_days),
    daily_earned: (st.daily_checkin_done ? DAILY_CHECKIN_XP : 0) + st.daily_chat_xp
      + (st.daily_streak_bonus_done ? streakBonusFor(st.streak_days) : 0),
    daily_remaining: Math.max(0, DAILY_CHAT_CAP - st.daily_chat_xp)
      + (st.daily_checkin_done ? 0 : DAILY_CHECKIN_XP),
    shield_quota: quota,
    shield_remaining: Math.max(0, quota - st.shields_used),
    subscriber,
  };
}

/* ═══════════ 五、持久化适配器与极薄路由处理器（DB 读写全在本模块）═══════════ */

const LEDGER_TABLE = 'soul_bond_ledgers';
const LEDGER_COLUMNS = [
  'bond_xp', 'star_points', 'level', 'streak_days', 'longest_streak',
  'last_active_date', 'daily_date', 'daily_checkin_done', 'daily_chat_xp',
  'daily_streak_bonus_done', 'claimed_milestones', 'shield_month', 'shields_used',
  'legacy_migrated',
];

function isMissingTable(res, body) {
  const text = String((body && (body.message || body.error || body.hint)) || '');
  return res && (res.status === 404 || res.status === 400)
    && (/42P01|does not exist|not find the table|relation .* does not exist|Could not find the table/i.test(text)
      || /PGRST205|Could not find the table/i.test(text));
}

/**
 * @param {object} deps { safeFetch, config:()=>({url,key,anon}), hasPaidEntitlementOf, log }
 */
export function createSoulBondV2Store(deps) {
  const fetchImpl = deps.safeFetch;
  const log = deps.log || (() => {});
  const cfg = deps.config || (() => ({ url: '', key: '', anon: '' }));
  const hasPaid = deps.hasPaidEntitlementOf || (async () => false);
  let tableMissingWarned = false;

  const sbHeaders = (extra) => {
    const c = cfg();
    return { apikey: c.key, Authorization: `Bearer ${c.key}`, ...(extra || {}) };
  };

  function tableMissing() {
    if (!tableMissingWarned) {
      tableMissingWarned = true;
      log('[E175/soul-bond] ⚠️ Supabase 表 soul_bond_ledgers 尚未建表（请在 SQL Editor 执行 supabase/migrations/20261226_soul_bond_v2.sql）；已优雅降级，聊天与权益链路不受影响。');
    }
    return { degraded: true };
  }

  /** Bearer 鉴权（复用现有 auth/v1/user 鉴权模式，零计费代码改动） */
  async function authenticate(req) {
    const c = cfg();
    if (!c.url || !c.key) return null;
    try {
      const h = (req && req.headers) || {};
      const auth = String(h.authorization || h.Authorization || '');
      const token = /^Bearer\s+/i.test(auth) ? auth.replace(/^Bearer\s+/i, '').trim() : null;
      if (!token) return null;
      const r = await fetchImpl(`${c.url}/auth/v1/user`, {
        headers: { Authorization: `Bearer ${token}`, apikey: c.anon || c.key },
      });
      if (!r || !r.ok) return null;
      const u = await r.json();
      return (u && u.id) ? String(u.id) : null;
    } catch { return null; }
  }

  /** 有效 SaaS 订阅态（复用现有 e1635HasPaidEntitlement 判定，不改计费代码） */
  async function isSubscriber(userId) {
    const c = cfg();
    if (!userId || !c.url || !c.key) return false;
    try {
      const r = await fetchImpl(`${c.url}/rest/v1/user_profiles?user_id=eq.${encodeURIComponent(userId)}&select=paid_plans&limit=1`, {
        headers: sbHeaders({ 'Content-Type': 'application/json' }),
      });
      if (!r || !r.ok) return false;
      const rows = await r.json();
      const plans = (Array.isArray(rows) && rows[0] && rows[0].paid_plans) || {};
      return !!(await hasPaid(plans, new Date()));
    } catch { return false; }
  }

  /** 读账本（缺表 ⇒ 优雅降级返回 null） */
  async function read(userId) {
    const c = cfg();
    if (!userId || !c.url || !c.key) return null;
    try {
      const r = await fetchImpl(`${c.url}/rest/v1/${LEDGER_TABLE}?user_id=eq.${encodeURIComponent(userId)}&select=*&limit=1`, {
        headers: sbHeaders(),
      });
      if (!r) return null;
      if (!r.ok) {
        let body = null; try { body = await r.json(); } catch { /* noop */ }
        if (isMissingTable(r, body)) { tableMissing(); return null; }
        return null;
      }
      const rows = await r.json();
      return (Array.isArray(rows) && rows[0]) ? sanitizeV2State(rows[0]) : null;
    } catch { return null; }
  }

  /** 幂等 upsert（service_key 唯一写入口；缺表 ⇒ 优雅降级） */
  async function upsert(userId, state) {
    const c = cfg();
    if (!userId || !c.url || !c.key) return { degraded: true };
    const st = sanitizeV2State(state);
    const body = { user_id: userId, updated_at: new Date().toISOString() };
    for (const k of LEDGER_COLUMNS) body[k] = st[k];
    try {
      const r = await fetchImpl(`${c.url}/rest/v1/${LEDGER_TABLE}?on_conflict=user_id`, {
        method: 'POST',
        headers: sbHeaders({ 'Content-Type': 'application/json', 'Prefer': 'resolution=merge-duplicates,return=minimal' }),
        body: JSON.stringify(body),
      });
      if (!r || !r.ok) {
        let err = null; try { err = await r.json(); } catch { /* noop */ }
        if (isMissingTable(r, err)) return tableMissing();
        log('[E175/soul-bond] ⚠️ 账本写入失败 status=' + (r && r.status) + '（已优雅降级，不阻断聊天）');
        return { degraded: true };
      }
      return { degraded: false };
    } catch { return { degraded: true }; }
  }

  return { authenticate, isSubscriber, read, upsert, tableMissing, LEDGER_TABLE };
}

/** 极薄路由处理器（server.js 仅三行挂载；全部业务逻辑在此） */
export function createSoulBondV2Routes(store) {
  const guard = async (req, res) => {
    const uid = await store.authenticate(req);
    if (!uid) { res.status(401).json({ error: 'Unauthorized' }); return null; }
    return uid;
  };

  return {
    /** GET /api/soul-bond */
    getHandler: async (req, res) => {
      try {
        const uid = await guard(req, res);
        if (!uid) return;
        const subscriber = await store.isSubscriber(uid);
        const state = (await store.read(uid)) || emptyV2State();
        return res.json({ ok: true, degraded: false, snapshot: snapshot(state, { isSubscriber: subscriber }) });
      } catch (e) {
        return res.json({ ok: true, degraded: true, snapshot: snapshot(emptyV2State(), {}), note: 'degraded' });
      }
    },
    /** POST /api/soul-bond/event */
    eventHandler: async (req, res) => {
      try {
        const uid = await guard(req, res);
        if (!uid) return;
        const subscriber = await store.isSubscriber(uid);
        const body = (req && req.body && typeof req.body === 'object') ? req.body : {};
        const before = (await store.read(uid)) || emptyV2State();
        const out = applyEvent(before, {
          kind: body.kind, textLength: body.textLength, hasEmotion: body.hasEmotion, localDate: body.localDate,
        }, { isSubscriber: subscriber, utcNow: new Date() });
        if (out.error) return res.json({ ok: false, error: out.error, snapshot: snapshot(before, { isSubscriber: subscriber }) });
        await store.upsert(uid, out.state);
        return res.json({
          ok: true, delta: out.delta,
          snapshot: snapshot(out.state, { isSubscriber: subscriber }),
        });
      } catch (e) {
        return res.json({ ok: true, degraded: true, delta: null, note: 'degraded' });
      }
    },
    /** POST /api/soul-bond/merge-legacy（幂等单向合并，legacy_migrated 已真则零改动） */
    mergeLegacyHandler: async (req, res) => {
      try {
        const uid = await guard(req, res);
        if (!uid) return;
        const subscriber = await store.isSubscriber(uid);
        const legacy = (req && req.body && typeof req.body === 'object') ? (req.body.state || req.body) : {};
        const cur = (await store.read(uid)) || emptyV2State();
        if (cur.legacy_migrated) {
          return res.json({ ok: true, merged: false, snapshot: snapshot(cur, { isSubscriber: subscriber }) });
        }
        const migrated = migrateLegacyV1(legacy, null);
        await store.upsert(uid, migrated);
        return res.json({ ok: true, merged: true, snapshot: snapshot(migrated, { isSubscriber: subscriber }) });
      } catch (e) {
        return res.json({ ok: true, merged: false, degraded: true, note: 'degraded' });
      }
    },
  };
}
