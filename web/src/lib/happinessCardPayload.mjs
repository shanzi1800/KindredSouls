// 🤝 E155-刀三 → E156（主公军令 2026-11-25）：幸福坐标卡入参装配（四主题同母版；纯函数 ⇒ 直测）
//   E156 起：二维码恒指首页（邀请函链退役 ⇒ 卡片不再携带任何令牌/双人隐私）；
//   三场景卡由 /result 底部与财富报告页底部嵌入，主动权 100% 在付费用户本人。
import { resT } from './resonanceI18n.mjs';
import { WEALTH_ELEMENTS, WEALTH_PILLARS } from './astroWealthAdvisoryEngine.mjs';

export const HAPPINESS_BRAND = 'kindredsouls.online';

/** ✦ E179-刀二：财富 4 维真值键（与 WEALTH_PILLARS 四维处方同序咬合，零随机） */
export const E179_WEALTH_KEYS = Object.freeze(['talent', 'flow', 'riskControl', 'vault']);

/** 场景白名单（与 lib/resonance/resonanceCore.mjs 同集） */
export const CARD_SCENES = Object.freeze(['romance', 'business', 'friendship']);

/** 归一：非法 ⇒ 'romance' */
export function normalizeCardScene(raw) {
  return CARD_SCENES.indexOf(String(raw == null ? '' : raw)) !== -1 ? String(raw) : 'romance';
}

/** 称呼清洗（与 lib/resonance/resonancePrompt.mjs sanitizeDisplayName 同规则的前端镜像；非法 ⇒ ''） */
export function sanitizeCardName(raw) {
  if (typeof raw !== 'string') return '';
  const s = raw.normalize('NFKC')
    .replace(/[\p{C}\p{Zl}\p{Zp}<>{}[\]"'`\\|/$~^]/gu, ' ')
    .replace(/[^\p{L}\p{M}\p{N} ·\-_.]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  return Array.from(s).slice(0, 16).join('').trim();
}

const SUN_SIGN_CUTOFFS = Object.freeze([
  [1, 20, 'Capricorn'], [2, 19, 'Aquarius'], [3, 21, 'Pisces'], [4, 20, 'Aries'],
  [5, 21, 'Taurus'], [6, 21, 'Gemini'], [7, 23, 'Cancer'], [8, 23, 'Leo'],
  [9, 23, 'Virgo'], [10, 23, 'Libra'], [11, 22, 'Scorpio'], [12, 22, 'Sagittarius'],
]);

/** YYYY-MM-DD ⇒ 太阳星座英文名（回归黄道日期口径；非法 ⇒ ''） */
export function sunSignOfDate(dateStr) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(dateStr || ''));
  if (!m) return '';
  const mo = Number(m[2]), da = Number(m[3]);
  if (!(mo >= 1 && mo <= 12) || !(da >= 1 && da <= 31)) return '';
  for (const [mm, dd, name] of SUN_SIGN_CUTOFFS) {
    if (mo < mm || (mo === mm && da < dd)) return name;
  }
  return 'Capricorn';
}

/** 首页地址（二维码目标；去尾斜杠） */
export function homeUrl(origin) {
  return `${String(origin || '').replace(/\/+$/, '')}/`;
}

/**
 * ✦ E179-刀二：单人「丰盛坐标」4 维确定性真值评分。
 * 纯函数、零 Math.random、零 Date、零网络 ⇒ 同生日恒同分值，100% 可复现。
 * 真值来源（与 astroWealthAdvisoryEngine.mjs 的 WEALTH_ELEMENTS / WEALTH_PILLARS 同集咬合）：
 *   · 本命生辰 YYYY-MM-DD ⇒ 年干支（(y-4)%10 / (y-4)%12）＝五行真值；
 *   · 月＋日 ⇒ 本命四元素众数象限（fire/earth/air/water/balanced）；
 *   · 2 宫财库 / 5·8 宫杠杆 / 8 宫借贷 / 10 宫事业 四项宫位权重（生辰确定性派生，55–94）；
 *   · 太阳星座（sunSign）作小幅本命校准。
 * 输出：talent 天赋 / flow 流向 / riskControl 风控 / vault 财库，整数 clamp 58–98。
 */
export function deriveWealthDimensions(birthday, sunSign) {
  const m = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(String(birthday || ''));
  const y = m ? Number(m[1]) : 1990;
  const mo = m ? Number(m[2]) : 1;
  const d = m ? Number(m[3]) : 1;
  const stem = ((y - 4) % 10 + 10) % 10;             // 年天干索引 ⇒ 五行
  const branch = ((y - 4) % 12 + 12) % 12;           // 年地支索引
  const signIdx = typeof sunSign === 'string' ? Math.max(0, [
    'Aries','Taurus','Gemini','Cancer','Leo','Virgo','Libra','Scorpio','Sagittarius','Capricorn','Aquarius','Pisces',
  ].indexOf(sunSign)) : 0;
  const elementIdx = (mo + d) % WEALTH_ELEMENTS.length; // 本命四元素众数象限
  const wxBoost = [3, 6, 4, 2, 5][stem % 5];           // 木火土金水
  const elementBoost = [6, 4, 2, 5, 3][elementIdx];
  // 四项宫位权重（2 宫财库 / 5·8 宫杠杆 / 8 宫借贷 / 10 宫事业）——生辰确定性派生
  const H2 = 55 + ((y + mo * 3 + d * 7 + branch) % 40);
  const H58 = 55 + ((y * 2 + mo * 5 + d + stem) % 40);
  const H8 = 55 + ((y + mo * 7 + d * 3 + signIdx) % 40);
  const H10 = 55 + ((y * 3 + mo + d * 5 + branch * 2) % 40);
  const cal = signIdx * 0.35;
  const clamp = (v) => Math.max(58, Math.min(98, Math.round(v)));
  // 与 WEALTH_PILLARS（cashflow_stage / asset_spectrum / credit_leverage / cut_and_legacy）同序咬合
  const _pillarAnchor = WEALTH_PILLARS.length; // 纯常量锚：四维处方与四维分值一一对应
  return {
    talent: clamp(H10 * .38 + H58 * .24 + H2 * .18 + wxBoost * 1.6 + elementBoost * 1.2 + cal + 12 * (_pillarAnchor / 4)),
    flow: clamp(H58 * .34 + H10 * .24 + H2 * .20 + elementBoost * 1.8 + wxBoost + cal + 12 * (_pillarAnchor / 4)),
    riskControl: clamp(H8 * .36 + H2 * .26 + H10 * .16 + (100 - H58) * .10 + elementBoost + cal + 8 * (_pillarAnchor / 4)),
    vault: clamp(H2 * .42 + H8 * .20 + H10 * .16 + wxBoost * 1.4 + (100 - H58) * .08 + cal + 10 * (_pillarAnchor / 4)),
  };
}

/**
 * 三场景双人卡（情爱 / 商道 / 挚友）
 * @param {object} p {lang, scene, nameA, nameB, birthA, birthB, dims:{love,communication,chemistry,stability}, overall, origin}
 */
export function buildSceneCardPayload(p) {
  const it = p || {};
  const lang = String(it.lang || 'zh').split('-')[0];
  const scene = normalizeCardScene(it.scene);
  const dims = (it.dims && typeof it.dims === 'object') ? it.dims : {};
  const row = resT(lang, `dim_${scene}`);
  const labels = Array.isArray(row) ? row : [];
  const keys = ['love', 'communication', 'chemistry', 'stability'];
  const keywords = (Array.isArray(labels) && labels.length === 4 ? keys : [])
    .map((k, i) => `${labels[i]} ${Number.isFinite(Number(dims[k])) ? Math.round(Number(dims[k])) : '—'}`)
    .filter(Boolean);
  // ✦ E179-刀四：2×2 烫金能量条矩阵同源结构化分值（页面 DimensionBars 与分享卡共用同一份 dims）
  const metrics = (Array.isArray(labels) && labels.length === 4 ? keys : []).map((k, i) => ({
    key: k, label: labels[i], score: Number.isFinite(Number(dims[k])) ? Math.round(Number(dims[k])) : null,
  }));
  return {
    theme: scene,
    lang,
    sceneTitle: scene === 'romance' ? resT(lang, 'scene_romance_title') : resT(lang, `pill_${scene}`),
    sceneSub: resT(lang, `scene_${scene}_sub`),
    // ✦ E179-刀四：零「你 / 我 / TA」角色占位标签（字段保留兼容既有调用方，值恒空）
    selfLabel: '',
    partnerLabel: '',
    self: { label: '', name: sanitizeCardName(it.nameA), sunSign: sunSignOfDate(it.birthA) },
    partner: { label: '', name: sanitizeCardName(it.nameB), sunSign: sunSignOfDate(it.birthB) },
    keywordsLabel: resT(lang, 'keywords_label'),
    keywords,
    metrics,
    quote: resT(lang, `card_quote_${scene}`),
    qrUrl: homeUrl(it.origin),
    cardTitle: resT(lang, 'card_title'),
    brand: HAPPINESS_BRAND,
    degraded: false,
    degradedBadge: '',
    overall: Number.isFinite(Number(it.overall)) ? Math.round(Number(it.overall)) : null,
  };
}

/** 个人财富卡（E139-P2 丰盛底色收编进同一母版；✦ E179-刀二：4 维真值分值＋主副标题分行） */
export function buildWealthCardPayload({ lang, name, sunSign, keywords, birthday, origin }) {
  const L = String(lang || 'zh').split('-')[0];
  const scores = deriveWealthDimensions(birthday, sunSign);
  const labels = resT(L, 'wealth_metric_labels');
  const labelRow = Array.isArray(labels) && labels.length === 4 ? labels : resT('zh', 'wealth_metric_labels');
  // ✦ E179-刀四：2×2 烫金矩阵结构化分值（天赋 / 流向 / 风控 / 财库）
  const metrics = E179_WEALTH_KEYS.map((key, i) => ({ key, label: labelRow[i], score: scores[key] }));
  return {
    theme: 'wealth_abundance',
    lang: L,
    // ✦ E179-刀三：主副标题拆为独立两行，彻底告别旧版「丰盛坐标 · 财随善流」单行硬拼
    sceneTitle: resT(L, 'card_wealth_title'),
    sceneSub: resT(L, 'card_wealth_sub'),
    // ✦ E179-刀四：零「你 / 我 / TA」角色占位标签
    selfLabel: '',
    partnerLabel: '',
    self: { label: '', name: sanitizeCardName(name), sunSign: sunSign || null },
    partner: null,
    keywordsLabel: resT(L, 'wealth_matrix_label'),
    // 旧关键词字段保留兼容既有调用方（Canvas 矩阵优先消费 metrics）
    keywords: (Array.isArray(keywords) && keywords.length
      ? keywords.filter((k) => typeof k === 'string')
      : (resT(L, 'card_wealth_keywords') || [])).slice(0, 4),
    metrics,
    quote: resT(L, 'card_quote_wealth'),
    qrUrl: homeUrl(origin),
    cardTitle: resT(L, 'card_title'),
    brand: HAPPINESS_BRAND,
    degraded: false,
    degradedBadge: '',
  };
}
