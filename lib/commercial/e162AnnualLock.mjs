// ═══════════════════════════════════════════════════════════════════════════
// ✦ E162-刀五/刀六（主公军令 2026-12-03）：双轨年报封卷锁 —— 纯逻辑核
//   缘分年报：首测封卷 12 个月（测算当月的下一个自然月 1 日 ⇒ 顺延完整 12 个月末），
//             有效期内同 (pairFingerprint + scene) 再入 ⇒ 命中原卷秒开（AI 0、配额 0、逐字零漂移）；
//             仅距 period_end ≤ 30 天且 VIP 仍有效 ⇒ 续卷入口。
//   财富年报：澳洲财年锁（7.1–次年 6.30）＋ 5.1–6.30 六十天平滑跨年窗。
//   财富合规清扫：澳洲 AFSL 无牌金融建议红线词零残留。
// ═══════════════════════════════════════════════════════════════════════════

const DAY = 86400000;
export const E162_RENEW_WINDOW_DAYS = 30;
export const E162_FY_ROLLOVER_START = { month: 5, day: 1 };   // 5 月 1 日
export const E162_FY_ROLLOVER_END = { month: 6, day: 30 };     // 6 月 30 日

function _d(v) {
  const d = v instanceof Date ? new Date(v.getTime()) : new Date(v == null ? Date.now() : v);
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
}
const _iso = (d) => d.toISOString().slice(0, 10);

// ── 缘分年报封卷 ──
/** 首测日 ⇒ 封卷区间：[次月 1 日, 次月 1 日 + 12 个月 − 1 天]（2026-12-05 ⇒ 2027-01-01 ~ 2027-12-31） */
export function e162PairSealPeriod(firstGenOn) {
  const d = _d(firstGenOn);
  const start = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 1));
  const end = new Date(Date.UTC(start.getUTCFullYear(), start.getUTCMonth() + 12, 1) - DAY);
  return { period_start: _iso(start), period_end: _iso(end) };
}

/** 封卷状态机（today 可注入 ⇒ 可拨表测） */
export function e162PairSealState(seal, now) {
  const s = seal || {};
  const today = _d(now);
  const end = Date.parse(String(s.period_end || ''));
  const start = Date.parse(String(s.period_start || ''));
  if (!Number.isFinite(end) || !Number.isFinite(start)) return { sealed: false, renewEligible: false, expired: false };
  const todayTs = today.getTime();
  if (todayTs > end) return { sealed: false, renewEligible: false, expired: true };
  const renewEligible = (end - todayTs) <= E162_RENEW_WINDOW_DAYS * DAY && s.vipValid !== false;
  return { sealed: true, renewEligible, expired: false };
}

/** 缘分年报封卷键（pairFingerprint ＝ 双盘组合签名；换对象或换场景独立建卷） */
export function e162PairSealKey(userId, pairSig, scene, lang) {
  const sc = scene === 'business' || scene === 'friendship' ? scene : 'romance';
  return `${userId}|compat_annual|${pairSig}|${sc}|${String(lang || 'zh').slice(0, 2)}`;
}

// ── 财富年报澳洲财年 ──
/** now ⇒ 当前澳洲财年 {fyYear, start, end, key}（7 月 1 日起算；2027-03-15 ⇒ FY2026_2027） */
export function e162WealthFy(now) {
  const d = _d(now);
  const fyYear = d.getUTCMonth() >= 6 ? d.getUTCFullYear() : d.getUTCFullYear() - 1; // 月份 0 起 ⇒ 6＝7 月
  const next = fyYear + 1;
  return {
    fyYear,
    start: `${fyYear}-07-01`,
    end: `${next}-06-30`,
    label: `FY${fyYear}_${next}`,
  };
}

export function e162WealthFyKey(userId, fy) {
  return `${userId}:wealth_annual:${fy.label}`;
}

/** 是否处于 5.1–6.30 跨财年平滑窗 */
export function e162InFyRolloverWindow(now) {
  const d = _d(now);
  const m = d.getUTCMonth() + 1;
  const day = d.getUTCDate();
  return (m > E162_FY_ROLLOVER_START.month && m < E162_FY_ROLLOVER_END.month)
    || (m === E162_FY_ROLLOVER_START.month && day >= E162_FY_ROLLOVER_START.day)
    || (m === E162_FY_ROLLOVER_END.month && day <= E162_FY_ROLLOVER_END.day);
}

/**
 * 财富年报卷别决策：
 *   · 7.1–次年 4.30：锁定当前财年。
 *   · 5.1–6.30：尚未生成过本财年卷 ⇒ 主卷自动滚入新财年（rollover＋过渡指引＋徽标）；
 *               已生成旧财年卷 ⇒ 永久保留旧卷，另给「提前启封新财年蓝图」入口。
 */
export function e162WealthFyDecision({ now, hasCurrentFy }) {
  const cur = e162WealthFy(now);
  const inWindow = e162InFyRolloverWindow(now);
  if (!inWindow) {
    return { fy: cur, rollover: false, offerEarlyUnlock: false, primary: cur, current: cur };
  }
  const next = { fyYear: cur.fyYear + 1, start: `${cur.fyYear + 1}-07-01`, end: `${cur.fyYear + 2}-06-30`, label: `FY${cur.fyYear + 1}_${cur.fyYear + 2}` };
  if (!hasCurrentFy) {
    return { fy: next, rollover: true, offerEarlyUnlock: false, primary: next, current: cur };
  }
  return { fy: cur, rollover: false, offerEarlyUnlock: true, primary: cur, current: cur, next };
}

/** Prompt 显式澳洲四财季（严禁惯性输出自然年 Q1 1–3 月） */
export const E162_FY_QUARTERS = Object.freeze([
  Object.freeze({ q: 'Q1', months: [7, 8, 9] }),
  Object.freeze({ q: 'Q2', months: [10, 11, 12] }),
  Object.freeze({ q: 'Q3', months: [1, 2, 3] }),
  Object.freeze({ q: 'Q4', months: [4, 5, 6] }),
]);
export function e162FyQuarterOf(month1) {
  const m = Number(month1);
  return (E162_FY_QUARTERS.find((x) => x.months.indexOf(m) !== -1) || {}).q || null;
}

// ── 财富模块澳洲合规清扫（AFSL 无牌金融建议 / 旧算命红线）──
const EN = [
  [/professional financial advice/gi, 'a reflective read on your abundance rhythm'],
  [/guaranteed (?:profit|returns?|gains?)/gi, 'a steadier flow'],
  [/\bsure[- ]win\b/gi, 'a well-timed move'],
  [/\bwindfall\b/gi, 'an unexpected lift'],
  [/get[- ]rich quick/gi, 'grow your value steadily'],
  [/\blose money\b/gi, 'a cash-flow wobble'],
  [/\bmoney loss\b/gi, 'a cash-flow wobble'],
  [/\bfinancial (?:loss|bleeding)\b/gi, 'a tightening phase'],
];
export const E162_WEALTH_FORBIDDEN = Object.freeze({
  zh: [/专业财富建议/, /稳赚/, /偏财暴发/, /暴发/, /破财/, /保证盈利/, /稳赚不赔/, /必定赚/],
  en: [EN[0][0], EN[1][0], EN[2][0], EN[3][0], EN[4][0], EN[5][0], EN[6][0], EN[7][0]],
  fr: [/conseil financier professionnel/i, /profit garanti/i, /gains? assurés?/i, /perte dargent/i, /perte d'argent/i, /perdre de l'argent/i],
  es: [/consejo financiero profesional/i, /ganancia garantizada/i, /ganancias aseguradas/i, /perder dinero/i, /pérdida de dinero/i],
  th: [/คำแนะนำการเงินระดับมืออาชีพ/, /กำไรรับประกัน/, /รวยทันใจ/, /รวยเร็ว/, /เสียเงิน/, /ทรัพย์สินหาย/],
  vi: [/tư vấn tài chính chuyên nghiệp/i, /lợi nhuận đảm bảo/i, /chắc chắn thắng/i, /mất tiền/i, /lỗ tiền/i, /phát tài đột ngột/i],
});
const _L = (l) => (['zh', 'en', 'fr', 'es', 'th', 'vi'].indexOf(String(l || '').slice(0, 2)) >= 0 ? String(l).slice(0, 2) : 'en');

/** 违规词探测（报告合规闸门消费；空数组＝零违规） */
export function e162WealthComplianceHits(text, lang) {
  const t = String(text || '');
  const res = [];
  for (const re of E162_WEALTH_FORBIDDEN[_L(lang)]) {
    const m = t.match(re);
    if (m) res.push(m[0]);
  }
  return Array.from(new Set(res));
}

/** 幂等整句清洗：命中句以中性「丰盛底色 × 财库坐标 × 节奏校准」语系替换（zh/en 逐词；其余语种整句剔除） */
const ZH_SWAP = [
  [/专业财富建议/g, '一份丰盛节奏的参考'],
  [/稳赚不赔/g, '稳步积累'],
  [/稳赚/g, '稳步积累'],
  [/偏财暴发/g, '意料之外的价值回流'],
  [/暴发/g, '价值快速回流'],
  [/破财/g, '财库节奏的一处校准点'],
  [/保证盈利/g, '更从容的现金流'],
  [/必定赚/g, '有把握地积累'],
];
export function e162WealthWash(text, lang) {
  let t = String(text || '');
  const L = _L(lang);
  if (L === 'zh') { for (const [re, to] of ZH_SWAP) t = t.replace(re, to); return t; }
  if (L === 'en') { for (const [re, to] of EN) t = t.replace(re, to); return t; }
  const lines = t.split('\n');
  const out = lines.filter((ln) => e162WealthComplianceHits(ln, L).length === 0);
  return out.join('\n');
}

export default {
  E162_RENEW_WINDOW_DAYS, E162_FY_QUARTERS, E162_WEALTH_FORBIDDEN,
  e162PairSealPeriod, e162PairSealState, e162PairSealKey,
  e162WealthFy, e162WealthFyKey, e162InFyRolloverWindow, e162WealthFyDecision, e162FyQuarterOf,
  e162WealthComplianceHits, e162WealthWash,
};
