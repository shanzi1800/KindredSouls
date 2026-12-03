/**
 * romanceOnceI18n.mjs — 🤝 E161.5-刀二/刀四（主公军令 2026-12-02）：情爱 $4.99 单次深报「四章节轻奢长文」
 * ═══════════════════════════════════════════════════════════════════════════
 *   · 六语章节标题**唯一真源**（server Prompt 取词 ＋ web 渲染解析同源；语种序恒 [zh,en,fr,es,th,vi]）；
 *   · 四章逐一对齐情爱付费墙 4 大卖点（灵魂共鸣 / 情感能量 / 未来 6 个月走向 / 专属校准建议）；
 *   · 纯逻辑核：零网络 / 零 DOM / 零 LLM —— Node 可直接 import 单测。
 *   🔴 禁机翻：标题逐字取自军令钦定字典（test/audit-e1615 对账）。
 * ═══════════════════════════════════════════════════════════════════════════
 */
import { RESONANCE_LOCALES, normalizeResonanceLocale } from './resonanceCore.mjs';

export const ROMANCE_ONCE_KEYS = Object.freeze(['romance_sec_1', 'romance_sec_2', 'romance_sec_3', 'romance_sec_4']);
export const ROMANCE_ONCE_LOCALES = RESONANCE_LOCALES;

/** 缓存键版本后缀（刀三：定向作废旧 4 句缓存；商道/挚友/财富/月年报零触碰） */
export const ROMANCE_ONCE_CACHE_VER = '|e160|e1615v3'; // ✦ E162.5-刀五：v3 ⇒ 6 个月走势次月起算（旧「当月起算」缓存定向作废）
/** 成稿最短长度（低于即判空壳 ⇒ 500，零伪造） */
export const ROMANCE_ONCE_MIN_LEN = 200;

/** 军令钦定六语章节标题（语种序 [zh,en,fr,es,th,vi]） */
export const ROMANCE_ONCE_SECTIONS = Object.freeze({
  zh: Object.freeze(['灵魂共鸣与星盘底色', '情感能量与互动张力', '未来 6 个月关系走向', '专属关系校准建议']),
  en: Object.freeze(['Soul Resonance & Natal Chemistry', 'Emotional Flow & Relational Tension', '6-Month Relational Trajectory', 'Bespoke Calibration Insights (3 Steps)']),
  fr: Object.freeze(['Résonance des Âmes & Alchimie Natale', 'Flux Émotionnel & Tension Relationnelle', 'Trajectoire Relationnelle sur 6 Mois', "Clés d'Ajustement Sur Mesure (3 Pistes)"]),
  es: Object.freeze(['Resonancia del Alma y Alquimia Natal', 'Flujo Emocional y Tensión Relacional', 'Trayectoria Relacional a 6 Meses', 'Claves de Calibración a Medida (3 Pasos)']),
  th: Object.freeze(['คลื่นพ้องวิญญาณและพื้นดวงเชื่อมโยง', 'กระแสพลังอารมณ์และแรงดึงดูดต่างขั้ว', 'ทิศทางความสัมพันธ์ใน 6 เดือนข้างหน้า', 'คำแนะนำปรับจูนความสัมพันธ์เฉพาะคู่ (3 ข้อ)']),
  vi: Object.freeze(['Cộng Hưởng Tâm Hồn & Nền Tảng Bản Mệnh', 'Dòng Chảy Cảm Xúc & Độ Giằng Co Tương Tác', 'Diễn Biến Nhân Duyên 6 Tháng Tới', 'Gợi Ý Hiệu Chỉnh Riêng Cho Hai Bạn (3 Điểm)']),
});

/** 语种归一（'zh-CN' ⇒ 'zh'；白名单外 ⇒ 'zh'） */
export function romanceOnceLocale(raw) {
  return normalizeResonanceLocale(raw) || 'zh';
}

/** 指定语种的四个章节标题（逐字军令字典） */
export function romanceSectionTitles(locale) {
  return ROMANCE_ONCE_SECTIONS[romanceOnceLocale(locale)];
}

const HEADING_RE = /^\s*[【\[]\s*(.*?)\s*[】\]]\s*$/;
/** 章节序号前缀（模型偶发加「第一章 / Chapter 1 / 1.」⇒ 剥离后再比对；不剥离标题本体） */
const ORDINAL_RE = /^(?:第\s*[一二三四1-4]\s*章\s*[·:：\-—]?\s*|chapter\s*[1-4]\s*[·:：\-—]?\s*|chapitre\s*[1-4]\s*[·:：\-—]?\s*|cap[ií]tulo\s*[1-4]\s*[·:：\-—]?\s*|chương\s*[1-4]\s*[·:：\-—]?\s*|บทที่\s*[1-4]\s*[·:：\-—]?\s*|[1-4]\s*[.、)）]\s*)/i;

/**
 * 判断一行是否为某章节标题行；返回章节下标 0..3，非标题 ⇒ -1。
 *   容错：允许「第一章 ·」类序号前缀；标题本体须与字典逐字相等（大小写敏感）。
 */
export function romanceSectionIndex(line, locale) {
  const m = String(line == null ? '' : line).match(HEADING_RE);
  if (!m) return -1;
  const body = m[1].replace(ORDINAL_RE, '').trim();
  const titles = romanceSectionTitles(locale);
  const i = titles.indexOf(body);
  return i;
}

/** 正文缺失的章节下标（用于「缺章即重试」判定；空数组＝四章齐备） */
export function romanceSectionMissing(text, locale) {
  const lines = String(text == null ? '' : text).split(/\r?\n/);
  const found = [false, false, false, false];
  for (const ln of lines) { const i = romanceSectionIndex(ln, locale); if (i >= 0) found[i] = true; }
  return found.map((ok, i) => (ok ? -1 : i)).filter((i) => i >= 0);
}

/* ── 禁词锁（去凶＋反宿命论；仅侦测，改写见 romanceWash）── */
const FORBIDDEN = Object.freeze({
  zh: [/凶/, /必然(?:会|要|走向)|注定(?:会|要|以)|百分之百|100%\s*(?:会|必然|命中)|命中注定/],
  en: [/\b(?:doomed|cursed|jinxed|hexed|fatal|fatalistic)\b/i, /\b(?:100\s%|one hundred percent)\b/i],
  fr: [/\b(?:maudit|maudite|maudits|maudites|funeste|funestes)\b/i, /\bcent pour cent\b/i],
  es: [/\b(?:maldito|maldita|gafe|funesto|funesta|funestos|funestas)\b/i, /\bcien por ciento\b/i],
  th: [/แช่ง/, /ต้องแยกทางกันแน่นอน|หลีกเลี่ยงไม่ได้แน่นอน/],
  vi: [/\b(?:bị nguyền rủa|nguyền rủa|vô vọng)\b/i, /\btrăm phần trăm\b/i],
});

/** 禁词命中（返回命中片段数组；空数组＝零命中） */
export function romanceForbiddenHits(text, locale) {
  const s = String(text == null ? '' : text);
  const out = [];
  for (const re of FORBIDDEN[romanceOnceLocale(locale)]) {
    const g = new RegExp(re.source, re.flags.includes('g') ? re.flags : re.flags + 'g');
    let m;
    while ((m = g.exec(s)) !== null) { out.push(m[0].slice(0, 24)); if (out.length >= 12) return out; }
  }
  return out;
}

/**
 * 确定性去凶清洗（幂等）：命中禁词的**整句**剔除（按 。！？!? 与换行切句，保留段落骨架与其余句子）。
 *   零命中 ⇒ 原文逐字节返回。
 */
export function romanceWash(text, locale) {
  const s = String(text == null ? '' : text);
  if (!romanceForbiddenHits(s, locale).length) return s;
  return s.split(/(\n)/).map((ln) => {
    if (ln === '\n' || !ln.trim() || !romanceForbiddenHits(ln, locale).length) return ln;
    const parts = ln.split(/(?<=[。！？!?])\s*/);
    const kept = parts.filter((p) => !romanceForbiddenHits(p, locale).length);
    return kept.join('').replace(/\s{2,}/g, ' ').trim();
  }).join('');
}

const LANGUAGE_NAMES = Object.freeze({
  zh: 'Simplified Chinese (简体中文)', en: 'English', fr: 'French', es: 'Spanish', th: 'Thai', vi: 'Vietnamese',
});
/** 各语种篇幅契约（中文按字数；其余按词数——「同等深度自然展开」） */
const LENGTH = Object.freeze({
  zh: '900-1200 Chinese characters in total (about 200-300 characters per chapter)',
  en: '550-750 words in total (about 140-190 words per chapter)',
  fr: '600-800 mots au total (environ 150-200 mots par chapitre)',
  es: '600-800 palabras en total (unas 150-200 palabras por capítulo)',
  th: 'ความยาวรวม 900-1200 ตัวอักษร (แต่ละบทราว 200-300 ตัวอักษร)',
  vi: 'Tổng 700-950 từ (mỗi chương khoảng 170-240 từ)',
});

/**
 * 四章节 System 叠加层（追加在 LEGAL_COMPLIANCE_GUARDRAILS 之后）。
 * @param {object} p { nameA, nameB, named }
 */
export function buildRomanceOnceOverlay(locale, p) {
  const it = p || {};
  const loc = romanceOnceLocale(locale);
  const t = ROMANCE_ONCE_SECTIONS[loc];
  const nameA = String(it.nameA == null ? '' : it.nameA);
  const nameB = String(it.nameB == null ? '' : it.nameB);
  const lines = [
    '',
    '',
    '═══ ROMANCE ONCE DEEP REPORT — FOUR-CHAPTER CONTRACT (highest priority) ═══',
    'You are the senior relationship advisor of KindredSouls: secular, internationally minded, quiet-luxury tone. Speak of "coordinates", "alignment" and "calibration"; warm, specific, and never preachy.',
    `Write ENTIRELY in ${LANGUAGE_NAMES[loc]}. Plain text only — no JSON, no markdown fences, no bullet lists, no "#"/"*" markers, no preamble, no closing remark.`,
    'Exactly four chapters in this fixed order. Each chapter = one title line written EXACTLY as 【<title>】 (copy the title character-for-character from the list below — same script, same punctuation, no numbering prefix, no quotes), then one blank line, then one block of flowing prose:',
    `  1. 【${t[0]}】 — Soul resonance and natal foundations: the deep pull and the emotional keynote, grounded ONLY in the birth facts, synastry tensor, bazi and I Ching data supplied.`,
    `  2. 【${t[1]}】 — Emotional flow and relational tension: intimacy rhythm, how each person responds emotionally, and the blind spots — always as structural tension, never as a personality verdict.`,
    `  3. 【${t[2]}】 — The next six months: a clear stage-by-stage trajectory across EXACTLY the six calendar months supplied (they begin with the calendar month AFTER the reading month). You may open with one short transitional sentence about the remainder of the current month, then name each of the six months in order and its key turning windows; never add a seventh month, never count the current month as month one; tendencies with agency, never fixed outcomes.`,
    `  4. 【${t[3]}】 — Exactly 3 concrete, immediately actionable two-person calibration steps written inline in the prose and numbered exactly \"1)\", \"2)\", \"3)\" (no other list markers), closing with a natural echo of the tarot card drawn for this reading (name the card with its orientation). The echo MUST be written in your own words as a bridge back to the two of them — NEVER quote, repeat or lightly paraphrase the card's library meaning text sentence-by-sentence.`,
    // ✦ E162-刀七（主公军令 2026-12-03）：语系锁——双盘比对一律说「星盘合盘中」/ synastry，禁「经典配对表中」
    'VOCAB LOCK — When you refer to how the two charts match, speak of the synastry reading (zh 「星盘合盘中」). NEVER use the phrase 「经典配对表中」, "classic pairing table" or any equivalent "pairing table / compatibility table" wording in any language.',
    `Length: ${LENGTH[loc]}. Terse over padded. Start directly with the first 【${t[0]}】 line and end with the last sentence of chapter four.`,
    '',
    'DATA LOCK — cite ONLY the facts in the user block (birth dates, birth time-space truth, synastry tensor, bazi / zodiac / I Ching readings, aspect lists, scores, tarot). Never invent a placement, an Ascendant, a house, a birthplace or a birth time. If a birth time is marked unknown, say so in one plain sentence and do not mention Ascendant or houses.',
    'If a NAME LOCK block below is present it is a hard rule: one altered name fails the whole report.',
  ];
  if (it.named) {
    lines.push(
      'NAME LOCK — HARD RULE:',
      `- The reader's name is the exact string: ${nameA}`,
      `- The partner's name is the exact string: ${nameB}`,
      '- Weave both names naturally into the prose (each at least once). Every occurrence MUST be copied character-for-character: same letters, same script, same capitalization.',
      '- NEVER transliterate, romanize, respell, translate, localize, shorten or attach any honorific or title — even when the report language uses a different script.',
      '- Do not put the names in quotation marks. Address the reader as "you"; refer to the partner by name in the third person.',
    );
  } else {
    lines.push(
      'ADDRESS: address the reader as "you"; refer to the other person with the language\'s natural third-person partner term (never a made-up name).',
    );
  }
  lines.push(
    '',
    'COMPLIANCE LOCK: no negative personality, moral or fidelity verdict on either person; no fatalism, no fear-mongering, no absolute predictions, no promised outcomes; no religious or doctrinal language; no external authors, books or named frameworks. Never use a harsh-auspice word such as "凶" (and its equivalents in other languages). Single-language output only.',
  );
  return lines.join('\n');
}
