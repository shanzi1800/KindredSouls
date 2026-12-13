/**
 * ═══════════════════════════════════════════════════════════════════════════
 *  E168-P0 · 财富报告四卡「灵魂释义」真星盘驱动纯核（单一真源）
 * ═══════════════════════════════════════════════════════════════════════════
 *  缺陷史（本模块永久封锁的线上事故 · 主公真机聚会实测 2026-12-13）：
 *    同一账号依次测算 1977-10-02 与 1989-12-13 ⇒ 除「今日塔罗」外，
 *    八字 / 星座 / 易经 三卡洞察文案**逐字雷同**。
 *  根因：三枚 oneLiner 是 WealthReportPage.tsx 里**写死的常量**（与命盘零关联）；
 *    服务端 buildWealthMetaFull 只按生日产出卡面数值（数值本身不同），
 *    前后端缓存键均已含完整命盘指纹（非缓存串盘）。塔罗因按 22 张牌分桶才「碰巧」不同。
 *
 *  契约：
 *    A. 文案由「日主 / 五行 / 太阳 / 上升 / 2 宫 / 8 宫 / 木星 / 土星 / 卦象」因子拼装，
 *       因子取自 SwissEph 本命盘 meta（natalMeta）；任一因子不同 ⇒ 文案不同。
 *    B. 显式降级：缺出生分钟 ⇒ 不臆造上升与宫位（只出具日期派生因子＋待校准声明）；
 *       本命盘整体缺席 ⇒ 全部退回日期派生＋「本命盘待校准」声明。绝不套用写死模板。
 *    C. 内容底色：丰盛校准 / 天赋价值（零暴富话术、零收益承诺、零投资指令）。
 *
 *  纯函数（无 DOM / 无 IO / 无副作用）⇒ 服务端 server.js 与浏览器端同源 import，闸门可直接断言。
 * ═══════════════════════════════════════════════════════════════════════════
 */
import {
  NAMES, STEM_TRAIT, ELEM_TRAIT, SIGN_GIFT, TRIGRAM_TRAIT,
  HOUSE2_TRAIT, HOUSE8_TRAIT, MODE_LESSON, DEGRADE_NOTE,
} from './wealthInsightLexicon.mjs';

export const WEALTH_INSIGHT_VERSION = 'e168-natal-1';
export const WEALTH_INSIGHT_KEYS = Object.freeze(['bazi', 'zodiac', 'iching']);
const LANGS = Object.freeze(['zh', 'en', 'fr', 'es', 'th', 'vi']);
const normLang = (lang) => (LANGS.includes(lang) ? lang : 'en');

/** 黄道 12 星座（白羊 → 双鱼；与 SwissEph meta.*.sign 英文名同序） */
export const SIGN_EN = Object.freeze(['Aries', 'Taurus', 'Gemini', 'Cancer', 'Leo', 'Virgo', 'Libra', 'Scorpio', 'Sagittarius', 'Capricorn', 'Aquarius', 'Pisces']);
const SIGN_ZH = Object.freeze(['白羊座', '金牛座', '双子座', '巨蟹座', '狮子座', '处女座', '天秤座', '天蝎座', '射手座', '摩羯座', '水瓶座', '双鱼座']);
const SIGN_BY_NAME = (() => {
  const m = new Map();
  SIGN_EN.forEach((s, i) => m.set(s.toLowerCase(), i));
  SIGN_ZH.forEach((s, i) => m.set(s, i));
  return m;
})();
function signIndex(name) {
  if (name == null) return -1;
  const raw = String(name).trim();
  if (SIGN_BY_NAME.has(raw)) return SIGN_BY_NAME.get(raw);
  const low = raw.toLowerCase();
  return SIGN_BY_NAME.has(low) ? SIGN_BY_NAME.get(low) : -1;
}
/** 星座三态（0 基本 / 1 固定 / 2 变动）与四元素（0 火 / 1 土 / 2 风 / 3 水）——下标＝星座下标 */
const MODE_OF_SIGN = Object.freeze([0, 1, 2, 0, 1, 2, 0, 1, 2, 0, 1, 2]);
const ELEM4_OF_SIGN = Object.freeze([0, 1, 2, 3, 0, 1, 2, 3, 0, 1, 2, 3]);

const STEM_ZH = Object.freeze(['甲', '乙', '丙', '丁', '戊', '己', '庚', '辛', '壬', '癸']);
const BRANCH_ZH = Object.freeze(['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥']);
const STEM_EL = Object.freeze(['木', '木', '火', '火', '土', '土', '金', '金', '水', '水']);
const BRANCH_EL = Object.freeze(['水', '土', '木', '木', '土', '火', '火', '土', '金', '金', '土', '水']);
const E5_ZH = Object.freeze(['金', '木', '水', '火', '土']);
const ZODIAC_CUTS = Object.freeze([[1, 20, 9], [2, 19, 10], [3, 21, 0], [4, 20, 1], [5, 21, 2], [6, 22, 3], [7, 23, 4], [8, 23, 5], [9, 23, 6], [10, 24, 7], [11, 22, 8], [12, 22, 9]]);

/**
 * 生日派生因子（公式与 server.js buildWealthMetaFull 逐字同源；负余数已归一）。
 * 返回 null ⇒ 生日非法（fail-closed，绝不臆造）。
 */
export function wealthDateFactors(birthDate) {
  const mt = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(birthDate || '').trim());
  if (!mt) return null;
  const year = Number(mt[1]); const month = Number(mt[2]); const day = Number(mt[3]);
  if (!(month >= 1 && month <= 12 && day >= 1 && day <= 31)) return null;
  const mod = (a, n) => ((a % n) + n) % n;
  const yS = mod(year - 4, 10); const yB = mod(year - 4, 12);
  const mS = mod(month + 1, 10); const mB = mod(month + 1, 12);
  const dS = mod((year - 1900) * 5 + (month - 1) * 30 + day - 15, 10);
  const dB = mod((year - 1900) * 12 + (month - 1) * 30 + day - 15, 12);
  const count = [0, 0, 0, 0, 0];
  const tallies = [STEM_EL[yS], STEM_EL[mS], STEM_EL[dS], BRANCH_EL[yB], BRANCH_EL[mB], BRANCH_EL[dB]];
  for (const el of tallies) { const i = E5_ZH.indexOf(el); if (i >= 0) count[i] += 1; }
  let domEl = 0;
  count.forEach((c, i) => { if (c > count[domEl]) domEl = i; });
  let sunIdx = 9;
  for (let i = ZODIAC_CUTS.length - 1; i >= 0; i -= 1) {
    const c = ZODIAC_CUTS[i];
    if (month > c[0] || (month === c[0] && day >= c[1])) { sunIdx = c[2]; break; }
  }
  const hex = mod(year + month + day, 64) + 1; // 1..64
  return Object.freeze({
    dayMasterIdx: dS,
    dayPillar: STEM_ZH[dS] + BRANCH_ZH[dB],
    dominantElemIdx: domEl,
    sunIdx,
    hexNum: hex,
    upperTrigramIdx: Math.floor((hex - 1) / 8), // 0..7
    lowerTrigramIdx: mod(hex - 1, 8), // 0..7
    changingLine: mod(year + month + day, 6) + 1, // 1..6
  });
}

/**
 * 本命盘因子抽取（SwissEph meta → 归一化下标；缺席 ⇒ -1 / false，绝不臆造）。
 * 缺出生分钟（birth_time_known=false 或 rising_sign_source='solar_house_no_time'）⇒ 上升与 2/8 宫一律不出具。
 */
export function wealthNatalFactors(natalMeta) {
  const m = (natalMeta && typeof natalMeta === 'object') ? natalMeta : null;
  if (!m) return null;
  const ch = m.computed_houses || {};
  const hf = m.house_cusps_full || {};
  const timeKnown = m.birth_time_known !== false && m.rising_sign_source !== 'solar_house_no_time';
  return Object.freeze({
    timeKnown,
    sunIdx: signIndex(m.sun_sign),
    ascIdx: timeKnown ? signIndex(m.rising_sign) : -1,
    jupiterIdx: signIndex((ch.Jupiter || {}).sign),
    saturnIdx: signIndex((ch.Saturn || {}).sign),
    house2Idx: timeKnown ? signIndex((hf.house_2 || {}).sign) : -1,
    house8Idx: timeKnown ? signIndex((hf.house_8 || {}).sign) : -1,
  });
}

/** 句间分隔：中文零空格，其余语种一个空格；法语冒号后短语首字母小写 */
const SP = Object.freeze({ zh: '', en: ' ', fr: ' ', es: ' ', th: ' ', vi: ' ' });
const lc = (t) => (t ? (t.charAt(0).toLowerCase() + t.slice(1)) : t);

/** 六语句式模板（f＝已解析的因子文案；缺因子 ⇒ 空串，对应子句整体省略） */
const TEMPLATES = Object.freeze({
  zh: {
    bazi: (f) => `日主${f.stem}：${f.stemTrait}。五行${f.elem}为纲：${f.elemTrait}。` + (f.h2 ? `第 2 宫落${f.h2}：${f.h2Trait}。` : ''),
    zodiac: (f) => `太阳${f.sun}：${f.sunHead}，${f.sunTail}。` + (f.asc ? `上升${f.asc}：${f.ascHead}，是你递给世界的第一张名片。` : f.ascNote) + (f.jup ? `木星${f.jup}：把「${f.jupHead}」放大，是你的丰盛入口。` : ''),
    iching: (f) => `卦象${f.upper}上${f.lower}下：${f.triTrait}；动爻在第 ${f.line} 爻。` + (f.h8 ? `第 8 宫落${f.h8}：${f.h8Trait}。` : '') + (f.sat ? `土星${f.sat}：丰盛的功课是${f.lesson}。` : ''),
  },
  en: {
    bazi: (f) => `Day Master ${f.stem}: ${f.stemTrait}. Five Elements led by ${f.elem}: ${f.elemTrait}.` + (f.h2 ? `${f.sp}2nd house in ${f.h2}: ${f.h2Trait}.` : ''),
    zodiac: (f) => `Sun in ${f.sun}: ${f.sunHead}, ${f.sunTail}.` + (f.asc ? `${f.sp}Rising ${f.asc}: ${f.ascHead} is the first card you hand the world.` : f.ascNote) + (f.jup ? `${f.sp}Jupiter in ${f.jup}: amplify ${f.jupHead} — that is your door to abundance.` : ''),
    iching: (f) => `Hexagram ${f.upper} above ${f.lower}: ${f.triTrait}; moving line ${f.line}.` + (f.h8 ? `${f.sp}8th house in ${f.h8}: ${f.h8Trait}.` : '') + (f.sat ? `${f.sp}Saturn in ${f.sat}: the lesson of abundance is ${f.lesson}.` : ''),
  },
  fr: {
    bazi: (f) => `Maître du jour ${f.stem} : ${lc(f.stemTrait)}. Cinq Éléments, dominante ${f.elem} : ${lc(f.elemTrait)}.` + (f.h2 ? `${f.sp}Maison 2 en ${f.h2} : ${f.h2Trait}.` : ''),
    zodiac: (f) => `Soleil en ${f.sun} : ${f.sunHead}, ${f.sunTail}.` + (f.asc ? `${f.sp}Ascendant ${f.asc} : ${f.ascHead} est la première carte que tu tends au monde.` : f.ascNote) + (f.jup ? `${f.sp}Jupiter en ${f.jup} : amplifier ${f.jupHead}, c'est ta porte vers l'abondance.` : ''),
    iching: (f) => `Hexagramme ${f.upper} au-dessus de ${f.lower} : ${f.triTrait} ; ligne mobile ${f.line}.` + (f.h8 ? `${f.sp}Maison 8 en ${f.h8} : ${f.h8Trait}.` : '') + (f.sat ? `${f.sp}Saturne en ${f.sat} : la leçon d'abondance est ${f.lesson}.` : ''),
  },
  es: {
    bazi: (f) => `Amo del día ${f.stem}: ${f.stemTrait}. Cinco Elementos, dominante ${f.elem}: ${f.elemTrait}.` + (f.h2 ? `${f.sp}Casa 2 en ${f.h2}: ${f.h2Trait}.` : ''),
    zodiac: (f) => `Sol en ${f.sun}: ${f.sunHead}, ${f.sunTail}.` + (f.asc ? `${f.sp}Ascendente ${f.asc}: ${f.ascHead} es la primera carta que entregas al mundo.` : f.ascNote) + (f.jup ? `${f.sp}Júpiter en ${f.jup}: ampliar ${f.jupHead} es tu puerta a la abundancia.` : ''),
    iching: (f) => `Hexagrama ${f.upper} sobre ${f.lower}: ${f.triTrait}; línea móvil ${f.line}.` + (f.h8 ? `${f.sp}Casa 8 en ${f.h8}: ${f.h8Trait}.` : '') + (f.sat ? `${f.sp}Saturno en ${f.sat}: la lección de abundancia es ${f.lesson}.` : ''),
  },
  th: {
    bazi: (f) => `นักษัตร์วันเกิด ${f.stem}: ${f.stemTrait} ธาตุหลัก ${f.elem}: ${f.elemTrait}` + (f.h2 ? `${f.sp}บ้านที่ 2 อยู่ราศี${f.h2}: ${f.h2Trait}` : ''),
    zodiac: (f) => `ดวงอาทิตย์ราศี${f.sun}: ${f.sunHead} ${f.sunTail}` + (f.asc ? `${f.sp}อัสนีราศี${f.asc}: ${f.ascHead} คือหน้าตาแรกที่คุณให้โลกเห็น` : f.ascNote) + (f.jup ? `${f.sp}ดาวพฤหัสราศี${f.jup}: ต่อยอด${f.jupHead} คือประตูสู่ความมั่งคั่ง` : ''),
    iching: (f) => `กัวอี้${f.upper}บน${f.lower}ล่าง: ${f.triTrait} เส้นที่เคลื่อนไหวข้อที่ ${f.line}` + (f.h8 ? `${f.sp}บ้านที่ 8 อยู่ราศี${f.h8}: ${f.h8Trait}` : '') + (f.sat ? `${f.sp}ดาวเสาร์ราศี${f.sat}: บทเรียนแห่งความมั่งคั่งคือ${f.lesson}` : ''),
  },
  vi: {
    bazi: (f) => `Nhật chủ ${f.stem}: ${f.stemTrait}. Ngũ hành dẫn dắt là ${f.elem}: ${f.elemTrait}.` + (f.h2 ? `${f.sp}Cung 2 ở ${f.h2}: ${f.h2Trait}.` : ''),
    zodiac: (f) => `Mặt Trời ${f.sun}: ${f.sunHead}, ${f.sunTail}.` + (f.asc ? `${f.sp}Mọc ${f.asc}: ${f.ascHead} là tấm danh thiếp đầu tiên bạn trao cho thế giới.` : f.ascNote) + (f.jup ? `${f.sp}Sao Mộc ở ${f.jup}: khuếch đại ${f.jupHead} chính là cánh cửa dẫn đến sự sung túc.` : ''),
    iching: (f) => `Quẻ ${f.upper} trên ${f.lower} dưới: ${f.triTrait}; hào động số ${f.line}.` + (f.h8 ? `${f.sp}Cung 8 ở ${f.h8}: ${f.h8Trait}.` : '') + (f.sat ? `${f.sp}Sao Thổ ở ${f.sat}: bài học của sự sung túc là ${f.lesson}.` : ''),
  },
});

/**
 * 组合三卡洞察文案。
 * @param {{birthDate:string, natalMeta?:object|null, lang?:string}} p
 * @returns {{bazi:string,zodiac:string,iching:string,source:'natal'|'date-only',risingKnown:boolean,version:string}|null}
 */
export function composeWealthInsights(p) {
  const q = p || {};
  const L = normLang(q.lang);
  const date = wealthDateFactors(q.birthDate);
  if (!date) return null;
  const n = wealthNatalFactors(q.natalMeta === undefined ? null : q.natalMeta);
  const N = NAMES[L];
  const at = (arr, i) => ((i >= 0 && arr && arr[i] !== undefined) ? arr[i] : '');
  const has = (i) => i >= 0 && i !== null && i !== undefined;

  const sunIdx = (n && n.sunIdx >= 0) ? n.sunIdx : date.sunIdx; // SwissEph 太阳为真源；缺席退回日期派生
  const sunGift = SIGN_GIFT[L][sunIdx];
  const ascOk = !!(n && has(n.ascIdx));
  const jupOk = !!(n && has(n.jupiterIdx));
  const satOk = !!(n && has(n.saturnIdx));
  const h2Ok = !!(n && has(n.house2Idx));
  const h8Ok = !!(n && has(n.house8Idx));
  const ascNote = n ? (ascOk ? '' : `${SP[L]}${DEGRADE_NOTE[L].noTime}`) : `${SP[L]}${DEGRADE_NOTE[L].noMatrix}`;

  const f = {
    sp: SP[L],
    stem: at(N.stem, date.dayMasterIdx),
    stemTrait: at(STEM_TRAIT[L], date.dayMasterIdx),
    elem: at(N.elem, date.dominantElemIdx),
    elemTrait: at(ELEM_TRAIT[L], date.dominantElemIdx),
    sun: at(N.sign, sunIdx),
    sunHead: sunGift ? sunGift[0] : '',
    sunTail: sunGift ? sunGift[1] : '',
    asc: ascOk ? at(N.sign, n.ascIdx) : '',
    ascHead: ascOk ? at(SIGN_GIFT[L][n.ascIdx], 0) : '',
    ascNote,
    jup: jupOk ? at(N.sign, n.jupiterIdx) : '',
    jupHead: jupOk ? at(SIGN_GIFT[L][n.jupiterIdx], 0) : '',
    sat: satOk ? at(N.sign, n.saturnIdx) : '',
    lesson: satOk ? at(MODE_LESSON[L], MODE_OF_SIGN[n.saturnIdx]) : '',
    h2: h2Ok ? at(N.sign, n.house2Idx) : '',
    h2Trait: h2Ok ? at(HOUSE2_TRAIT[L], ELEM4_OF_SIGN[n.house2Idx]) : '',
    h8: h8Ok ? at(N.sign, n.house8Idx) : '',
    h8Trait: h8Ok ? at(HOUSE8_TRAIT[L], ELEM4_OF_SIGN[n.house8Idx]) : '',
    upper: at(N.tri, date.upperTrigramIdx),
    lower: at(N.tri, date.lowerTrigramIdx),
    triTrait: at(TRIGRAM_TRAIT[L], date.upperTrigramIdx),
    line: date.changingLine,
  };
  const T = TEMPLATES[L];
  return Object.freeze({
    bazi: T.bazi(f).trim(),
    zodiac: T.zodiac(f).trim(),
    iching: T.iching(f).trim(),
    source: n ? 'natal' : 'date-only',
    risingKnown: ascOk,
    version: WEALTH_INSIGHT_VERSION,
  });
}

/**
 * 前端解析器：优先取服务端 insights（真星盘）；旧响应缺 insights ⇒ 浏览器端同源退回日期派生（仍逐人不同）。
 * 生日非法 ⇒ ''（卡片不出释义，绝不套用写死模板）。
 */
export function resolveWealthInsight(reportData, key, lang) {
  if (!WEALTH_INSIGHT_KEYS.includes(key)) return '';
  const d = (reportData && typeof reportData === 'object') ? reportData.data : null;
  const served = d && d.insights && typeof d.insights === 'object' ? d.insights[key] : '';
  if (typeof served === 'string' && served.trim()) return served;
  const birth = String((reportData && (reportData.birthDate || (d && d.birthDate))) || '');
  const out = composeWealthInsights({ birthDate: birth, natalMeta: null, lang });
  return out ? out[key] : '';
}
