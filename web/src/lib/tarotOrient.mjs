// ═══════════════════════════════════════════════════════════════════════════
// 🃏 E162-刀七（主公军令 2026-12-03）：塔罗牌库正位 / 逆位物理拆分 —— 纯逻辑核（六语）
//   病灶：静态牌库每条牌义把「正位牌义＋逆位牌义」写进同一字符串；实抽正位时整段下发 ⇒
//         正位「死神」卡里混入「逆位时，提示你抗拒变化……」穿帮（主公实测）。
//   治法：按方位标记把牌义**物理拆分**为独立 upright / reversed 字段，渲染只取与实抽方位
//         一致的一半；tarotPurityHits 供闸门抽检全六语牌库零交叉污染。
//   🔴 fail-soft：无方位标记 ⇒ 正逆同文（旧牌义零丢失），绝不臆造。
// ═══════════════════════════════════════════════════════════════════════════

export const TAROT_ORIENT_LOCALES = Object.freeze(['zh', 'en', 'es', 'fr', 'th', 'vi']);

/** 六语「逆位」分句标记（首次出现即分界） */
export const TAROT_REVERSED_MARK = Object.freeze({
  zh: /逆位[时]?[，,:：]\s*/,
  en: /\bReversed,\s*/,
  es: /\bInvertid[ao],\s*/,
  fr: /\bInversée?,\s*/,
  th: /เมื่อ(?:อยู่ใน)?ตำแหน่งกลับด้าน\s*|เมื่อกลับด้าน\s*/,
  vi: /Nếu xuất hiện ngược,\s*/,
});

/** 交叉污染探测词（正位文本中严禁出现的逆位段落词） */
export const TAROT_REVERSED_LEAK = Object.freeze({
  zh: [/逆位时/],
  en: [/\bReversed\b/],
  es: [/\bInvertid[ao]\b/],
  fr: [/\bInversée?\b/],
  th: [/กลับด้าน/],
  vi: [/xuất hiện ngược/i],
});

function _L(lang) {
  const l = String(lang || 'en').slice(0, 2).toLowerCase();
  return TAROT_ORIENT_LOCALES.indexOf(l) >= 0 ? l : 'en';
}

/**
 * 牌义拆分。
 * @returns {{upright:string, reversed:string, split:boolean}}
 */
export function splitTarotMeaning(text, lang) {
  const t = String(text == null ? '' : text);
  const L = _L(lang);
  const m = TAROT_REVERSED_MARK[L];
  const idx = t.search(m);
  if (idx < 0) return { upright: t, reversed: t, split: false };
  const upright = t.slice(0, idx).trim();
  const reversed = t.slice(idx).replace(m, '').trim();
  return { upright, reversed, split: upright.length > 0 && reversed.length > 0 };
}

/** 按实抽方位取牌义（reversed 非布尔 ⇒ 整段原样，旧调用形态零变） */
export function tarotMeaningFor(text, lang, reversed) {
  const t = String(text == null ? '' : text);
  if (reversed !== true && reversed !== false) return t;
  const p = splitTarotMeaning(t, lang);
  return reversed === true ? p.reversed : p.upright;
}

/** 交叉污染探测：给定方位的文本中出现对侧段落词 ⇒ 返回命中数组（空数组＝纯净） */
export function tarotPurityHits(text, lang, reversed) {
  const t = String(text == null ? '' : text);
  const L = _L(lang);
  const out = [];
  for (const re of TAROT_REVERSED_LEAK[L]) {
    const m = t.match(re);
    if (m) out.push(m[0]);
  }
  void reversed;
  return Array.from(new Set(out));
}

/** 全牌库纯度审计：cards=[{id, meaning:{zh,en,es,fr,th,vi}}] ⇒ {ok, issues:[...]} */
export function auditTarotLibrary(cards) {
  const issues = [];
  const list = Array.isArray(cards) ? cards : [];
  for (const c of list) {
    const meaning = (c && c.meaning) || {};
    for (const L of TAROT_ORIENT_LOCALES) {
      const raw = meaning[L];
      if (typeof raw !== 'string' || !raw) { issues.push({ id: c && c.id, lang: L, reason: 'MISSING' }); continue; }
      const p = splitTarotMeaning(raw, L);
      if (!p.split) { issues.push({ id: c && c.id, lang: L, reason: 'NO_ORIENT_MARK' }); continue; }
      const u = tarotPurityHits(p.upright, L, false);
      if (u.length) issues.push({ id: c && c.id, lang: L, reason: 'UPRIGHT_LEAK', hits: u });
      const len = Math.min(p.upright.length, p.reversed.length);
      if (len <= 0) issues.push({ id: c && c.id, lang: L, reason: 'EMPTY_HALF' });
    }
  }
  return { ok: issues.length === 0, issues };
}

export default { TAROT_ORIENT_LOCALES, TAROT_REVERSED_MARK, TAROT_REVERSED_LEAK, splitTarotMeaning, tarotMeaningFor, tarotPurityHits, auditTarotLibrary };
