// ═══════════════════════════════════════════════════════════════════════════
// 🧠 E170.1（主公军令 2026-12-15）：灵宠对话快慢双模分流纯核
//   纯逻辑核：零网络 / 零 DOM / 零 LLM。微秒级同步正则裁决——不拖慢首字路径。
//   · 快通道 gemini-3.5-flash（关闭思考）：日常短寒暄、简单起居/天气/轻闲聊等无需深推理的普通轮次。
//   · 深思通道 gemini-4-hydrogen（低档思考）：① 深层情绪脆弱/委屈/矛盾倾诉 ② 付费权益或双塔罗归属答疑
//     ③ 明确涉及本命星盘、合盘、运势与决策拆解 ④ 长句倾诉（中文 >28 字 / 英文 >18 词）。
//   · 两条通道共用同一套 DeepSeek 降级兜底与流式防攒包响应头（由路由层统一收口，本核只裁决）。
//   🔴 纪律：任一信号命中即走深思（宁慢勿降智）；核缺席/异常 ⇒ 深思通道（零降级）。
// ═══════════════════════════════════════════════════════════════════════════
export const E1701_LANGS = Object.freeze(['zh', 'en', 'fr', 'es', 'th', 'vi']);
export const E1701_FAST_MODEL = 'gemini-3.5-flash';
export const E1701_FAST_THINKING = 'off'; // 快通道 thinkingLevel 口径（thinkingBudget:0 ⇒ 零思考 token）
export const E1701_DEEP_THINKING = 'low'; // 深思通道 thinkingLevel 口径（Hydrogen 支持的最低档；minimal ⇒ 400）
export const E1701_ZH_LONG_CHARS = 28; // 中文（含泰文等无空格文字）长句阈值
export const E1701_EN_LONG_WORDS = 18; // 英文（含法/西/越等空格分词文字）长句阈值

const _l = (lang) => (E1701_LANGS.includes(String(lang || '').toLowerCase()) ? String(lang).toLowerCase() : 'en');

/** ③ 本命星盘 / 合盘 / 运势 / 决策拆解信号（六语；宁窄勿宽——仅明确涉及命理推演或决策权衡的问法） */
// 注：\b 仅识别 ASCII 字母 ⇒ 法/西/越文带重音词尾（é/ão/ố…）会失配，故统一用 Unicode 字母/数字边界（u 标志）
const _B0 = '(?<![\\p{L}\\p{N}])';
const _B1 = '(?![\\p{L}\\p{N}])';
const DEEP_TOPIC_RE = {
  zh: /星盘|本命|合盘|双人盘|比较盘|组合盘|运势|流日|流月|流年|财运|事业运|感情运|桃花运|八字|命理|上升星座|月亮星座|水逆|行星|宫位|塔罗|抽牌|占卜|该怎么选|怎么选|要不要(?:辞职|分手|复合|表白|换|去|买|投资)|该不该|值得吗|帮我决定|帮我选|帮我分析|帮我看看|决策|抉择|权衡|利弊|怎么做决定/,
  en: new RegExp(`${_B0}(?:natal chart|birth chart|synastry|composite chart|compatibility|horoscope|fortune|transits?|mercury retrograde|tarot|zodiac|rising sign|moon sign|should i (?:choose|take|accept|leave|stay|go|quit|break|text|ask)|whether to|help me (?:decide|choose)|decision|weigh(?:ing)? (?:up|the)|pros and cons|trade-?offs?|which (?:one|option))${_B1}`, 'iu'),
  fr: new RegExp(`${_B0}(?:th[èe]me (?:astral|natal)|synastrie|compatibilit[ée]|horoscope|transits?|r[ée]trograde|tarot|signe (?:lunaire|ascendant)|devrais-je|faut-il (?:que je|choisir)|m'aider [àa] d[ée]cider|d[ée]cision|peser|avantages et inconv[ée]nients|lequel choisir)${_B1}`, 'iu'),
  es: new RegExp(`${_B0}(?:carta (?:astral|natal)|sinastria|compatibilidad|horóscopo|tránsitos|retrograd|tarot|signo (?:lunar|ascendente)|deber[ií]a|me conviene|ayúdame a decidir|decisión|sopesar|pros y contras|cuál (?:elegir|opción))${_B1}`, 'iu'),
  th: /ดวงชะตา|ผังดาว|ราศี|สนามดาว|ไพ่ทาโรต์|ดวงวันนี้|ดวงเดือนนี้|ดวงปีนี้|โชคลาภ|ควรเลือก|ควรจะ|จะเลือก|ควรทำ|ช่วยตัดสินใจ|ตัดสินใจ|ชั่งน้ำหนัก/,
  vi: new RegExp(`${_B0}(?:lá số|cung hoàng đạo|horoscope|tử vi|vận (?:may|số)|duyên|tarot|nên (?:chọn|nhận|đi|ở|nói|chia tay)|có nên|giúp tôi (?:quyết định|chọn)|quyết định|cân nhắc|nên chọn)${_B1}`, 'iu'),
};

/** 长句判定：中文/泰文等无空格文字按字（>28）；英文/法/西/越等按词（>18）；任一超限即长句 */
export function e1701IsLongTurn(text, lang) {
  const t = String(text || '').trim();
  if (!t) return false;
  const cjk = (t.match(/[\u3400-\u9FFF\u0E00-\u0E7F]/g) || []).length;
  const words = t.replace(/[\u3400-\u9FFF\u0E00-\u0E7F]+/g, ' ').split(/\s+/).filter(Boolean).length;
  return cjk > E1701_ZH_LONG_CHARS || words > E1701_EN_LONG_WORDS;
}

/**
 * 快慢分流裁决（纯同步）。
 * @param {{ text: string, lang: string, intents?: { entitlement?: boolean, dualTarot?: boolean, deepEmotion?: boolean },
 *   mood?: string|null, emotionIntent?: string|null, ritual?: boolean, disabled?: boolean }} o
 * @returns {{ lane: 'fast'|'deep', model: string|null, thinkingLevel: string, reason: string }}
 *   model：fast ⇒ E1701_FAST_MODEL；deep ⇒ null（由路由沿用旗舰/轻量双层真值 _e162Mdl）
 */
export function e1701PickLane(o) {
  const l = _l(o && o.lang);
  const it = (o && o.intents) || {};
  const deep = (reason) => ({ lane: 'deep', model: null, thinkingLevel: E1701_DEEP_THINKING, reason });
  try {
    const text = String((o && o.text) || '').trim();
    if (o && o.disabled) return deep('DISABLED');
    if (o && o.ritual) return deep('RITUAL');
    // ① 深层情绪脆弱/委屈/矛盾倾诉（E169 泪点 / 罗盘低落 / E164 情绪意图）
    if (it.deepEmotion || (o && o.mood) === 'melancholy' || (o && o.emotionIntent) === 'emotional_support') return deep('EMOTION');
    // ② 付费权益或双塔罗归属答疑
    if (it.entitlement) return deep('ENTITLEMENT');
    if (it.dualTarot) return deep('DUAL_TAROT');
    // ③ 明确涉及本命星盘、合盘、运势与决策拆解
    if (DEEP_TOPIC_RE[l].test(text)) return deep('TOPIC');
    // ④ 长句倾诉
    if (e1701IsLongTurn(text, l)) return deep('LONG');
    return { lane: 'fast', model: E1701_FAST_MODEL, thinkingLevel: E1701_FAST_THINKING, reason: 'CASUAL' };
  } catch {
    return deep('FALLBACK');
  }
}

export default {
  E1701_LANGS, E1701_FAST_MODEL, E1701_FAST_THINKING, E1701_DEEP_THINKING, E1701_ZH_LONG_CHARS, E1701_EN_LONG_WORDS,
  e1701IsLongTurn, e1701PickLane,
};
