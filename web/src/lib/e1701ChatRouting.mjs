// ═══════════════════════════════════════════════════════════════════════════
// 🧠 E170.1（主公军令 2026-12-15）：灵宠对话快慢双模分流纯核
//   纯逻辑核：零网络 / 零 DOM / 零 LLM。微秒级同步正则裁决——不拖慢首字路径。
//   · 快通道 gemini-3.5-flash（关闭思考）：日常短寒暄、简单起居/天气/轻闲聊等无需深推理的普通轮次，
//     ＋ 🆕 E170.2（主公军令 2026-12-15 产线实证：权益轮 Hydrogen 单次卡 47.7s）回迁的「付费权益答疑」与「双塔罗归属解惑」
//     ——两类真值型问答无需深推理，注入块（E169/E170.1 权益口语化·双塔罗真值·零价格·禁客服尾缀）与通道无关，照常 100% 注入。
//   · 深思通道 gemini-4-hydrogen（低档思考）专注承接：① 深层情绪脆弱/委屈/矛盾倾诉 ② 复杂本命星盘、合盘与人生决策拆解
//     ③ 长句深度倾诉（中文 >28 字 / 英文 >18 词）。
//   · 权益/双塔罗句防误伤：即便略长或夹带「塔罗/运势/星盘」字样仍优先快通道；仅当同句夹带明显情绪脆弱（①）或深度决策拆解措辞时才留深思。
//   · 两条通道共用同一套 DeepSeek 降级兜底与流式防攒包响应头（由路由层统一收口，本核只裁决）。
//   🔴 纪律：深思信号命中即走深思（宁慢勿降智）；核缺席/异常 ⇒ 深思通道（零降级）。深思通道首字超时由路由层熔断守护（E170.2）。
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

/** 🆕 E170.2：权益/双塔罗句的「深度决策拆解」窄判（仅决策权衡措辞；不含 塔罗/运势/星盘 等软词——纯问权益即便夹带这些字样仍走快通道） */
const FACT_QA_DECISION_RE = {
  zh: /该怎么选|怎么选|要不要(?:辞职|分手|复合|表白|换|去|买|投资)|该不该|值得吗|帮我决定|帮我选|帮我分析|决策|抉择|权衡|利弊|怎么做决定/,
  en: new RegExp(`${_B0}(?:should i (?:choose|take|accept|leave|stay|go|quit|break|text|ask)|whether to|help me (?:decide|choose)|decision|weigh(?:ing)? (?:up|the)|pros and cons|trade-?offs?|which (?:one|option))${_B1}`, 'iu'),
  fr: new RegExp(`${_B0}(?:devrais-je|faut-il (?:que je|choisir)|m'aider [àa] d[ée]cider|d[ée]cision|peser|avantages et inconv[ée]nients|lequel choisir)${_B1}`, 'iu'),
  es: new RegExp(`${_B0}(?:deber[ií]a|me conviene|ayúdame a decidir|decisión|sopesar|pros y contras|cuál (?:elegir|opción))${_B1}`, 'iu'),
  th: /ควรเลือก|ควรจะ|จะเลือก|ควรทำ|ช่วยตัดสินใจ|ตัดสินใจ|ชั่งน้ำหนัก/,
  vi: new RegExp(`${_B0}(?:nên (?:chọn|nhận|đi|ở|nói|chia tay)|có nên|giúp tôi (?:quyết định|chọn)|quyết định|cân nhắc|nên chọn)${_B1}`, 'iu'),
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
 *   mood?: string|null, emotionIntent?: string|null, ritual?: boolean, disabled?: boolean, forceFastLane?: boolean }} o
 * @returns {{ lane: 'fast'|'deep', model: string|null, thinkingLevel: string, reason: string }}
 *   model：fast ⇒ E1701_FAST_MODEL；deep ⇒ null（由路由沿用旗舰/轻量双层真值 _e162Mdl）
 *   🆕 E170.2：权益答疑 / 双塔罗归属 ⇒ 快通道（reason 仍记 ENTITLEMENT / DUAL_TAROT，便于日志对照）；
 *   仅当同句夹带情绪脆弱（EMOTION）或深度决策拆解措辞（FACT_QA_DECISION）时留深思。
 *   🆕 E170.6：forceFastLane（配额已降入 chat_lite 桶）⇒ 无视情绪 / 星盘 / 字数阈值，一律快通道（reason=QUOTA_LITE）。
 */
export function e1701PickLane(o) {
  const l = _l(o && o.lang);
  const it = (o && o.intents) || {};
  const deep = (reason) => ({ lane: 'deep', model: null, thinkingLevel: E1701_DEEP_THINKING, reason });
  const fast = (reason) => ({ lane: 'fast', model: E1701_FAST_MODEL, thinkingLevel: E1701_FAST_THINKING, reason });
  try {
    const text = String((o && o.text) || '').trim();
    if (o && o.disabled) return deep('DISABLED');
    if (o && o.forceFastLane) return fast('QUOTA_LITE');
    if (o && o.ritual) return deep('RITUAL');
    // ① 深层情绪脆弱/委屈/矛盾倾诉（E169 泪点 / 罗盘低落 / E164 情绪意图）
    if (it.deepEmotion || (o && o.mood) === 'melancholy' || (o && o.emotionIntent) === 'emotional_support') return deep('EMOTION');
    // ② 真值型问答（付费权益 / 双塔罗归属）⇒ 快通道（E170.2 回迁；先于 TOPIC/LONG 判定 ⇒ 「塔罗/运势」字样与长句阈值均不误伤）
    if (it.entitlement || it.dualTarot) {
      if (FACT_QA_DECISION_RE[l].test(text)) return deep('FACT_QA_DECISION');
      return fast(it.entitlement ? 'ENTITLEMENT' : 'DUAL_TAROT');
    }
    // ③ 明确涉及本命星盘、合盘、运势与决策拆解
    if (DEEP_TOPIC_RE[l].test(text)) return deep('TOPIC');
    // ④ 长句深度倾诉
    if (e1701IsLongTurn(text, l)) return deep('LONG');
    return fast('CASUAL');
  } catch {
    return deep('FALLBACK');
  }
}

export default {
  E1701_LANGS, E1701_FAST_MODEL, E1701_FAST_THINKING, E1701_DEEP_THINKING, E1701_ZH_LONG_CHARS, E1701_EN_LONG_WORDS,
  e1701IsLongTurn, e1701PickLane,
};
