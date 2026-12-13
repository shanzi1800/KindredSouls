/**
 * ═══════════════════════════════════════════════════════════════════════════
 * 🏆 E120-刀四（主公军令 2026-11-03）：伴生状态机 FSM v2.0 意图代写触发器
 * ═══════════════════════════════════════════════════════════════════════════
 * 军令锚：检测用户在对话中出现的僵局关键词正则
 *   /(吵架|冷战|不理我|不知怎么说|怎么开口|尴尬|想他|想她|道歉)/i
 * 命中意图后灵宠不说教，追加微缩卡片插槽气泡：
 *   「看着你们彼此拉扯，Sophia 心里也很着急呢。借着星轨的吉时，
 *    我替你拟好了一张《${amuletName}》[点此预览并保存]。」
 * 点击一键呼出全屏高清 Canvas 预览层（AmuletPlayground 同源引擎）。
 * 🔴 fail-closed：非僵局语料（如「今天天气不错」）一律返回 null，
 *    严禁无意图强推密函（打扰红线）；apology 优先级高于 longing
 *    （「吵架…想他」复合句以破冰为第一诉求）。
 *
 * 🩹 E167.1（主公军令 2026-12-13）：解冻密函触发疏通——
 *   · 根因：原触发器只有 zh 子串词表（「和女友闹矛盾了」零命中），且非中文五语种零覆盖；
 *     本链路从不挂月相峰值日限制（密函卡片纯前端触发，与 E165 仪式去重无关），亦从无冷却。
 *   · 修法：zh 情感冲突词面扩充＋六语同义表达；情感急救类解冻密函（apology）任何日期可触发，
 *     仅加「同账号同自然日」幂等防重（同一天不重复刷屏，隔日再遇矛盾照常出卡）。
 * ═══════════════════════════════════════════════════════════════════════════
 */

/** 军令钦定僵局关键词正则（zh——E120 分支语料面）
 *  🏆 E122-刀五：破冰语义网泛化——「有沟通渴望、但苦于破冰切入点」的情感迟疑语料全量纳入。
 *  🏆 E122-刀五（主公军令 2026-11-03）：破冰语义网泛化——「有沟通渴望、
 *  但苦于破冰切入点」的情感迟疑语料（不知道怎么开口/怎么说第一句话/想找
 *  他和好/想发消息又不敢/怎么破冰/怕尴尬/僵持不知道说什么）全量纳入，
 *  杜绝「不知道怎么跟他说第一句话」被当普通闲聊吞掉（主公实弹实锤）。 */
export const SCRIBE_INTENT_REGEX = /(吵架|冷战|不理我|不知怎么说|不知道怎么说|不知道怎么开口|怎么开口|怎么说第一句|第一句话|怎么破冰|破冰|怕尴尬|尴尬|想他|想她|和好|想发消息又不敢|僵持|不知道说什么|道歉|闹矛盾|闹别扭|闹掰|吵了架|拌嘴|怄气|赌气|置气|生闷气|不理我了|惹她生气|惹他生气|惹女朋友生气|惹男朋友生气|惹女友生气|惹男友生气|惹对象生气|惹老婆生气|惹老公生气|哄不好|哄不了|哄不回来|怎么哄|咋哄|怎么道歉|求原谅|不肯原谅|怎么和好)/i;

/** 意图 → 密函类型映射（apology 优先——复合句以解冻为第一诉求）
 *  🏆 E122-刀五：apology 词面扩容＝破冰/和解迟疑语料（军令钦定清单
 *  「包含但不限于」全量收录）；longing 维持想念引力语义面。 */
export const SCRIBE_INTENT_RULES = Object.freeze([
  Object.freeze({
    type: 'apology',
    keywords: Object.freeze([
      // E120 原始僵局词面（沿袭不动）
      '吵架', '冷战', '不理我', '不知怎么说', '怎么开口', '尴尬', '道歉',
      // E122 破冰语义网（军令 2026-11-03 钦定扩充）
      '不知道怎么开口', '不知怎么说第一句话', '不知道怎么说', '不知道怎么跟他说', '不知道怎么跟她说',
      '怎么说第一句话', '第一句话', '怎么破冰', '破冰', '怕尴尬',
      '想找他和好', '想找她和好', '和好', '想发消息又不敢', '僵持不知道说什么', '不知道说什么',
      // E167.1 中文情感冲突词面（军令 2026-12-13 钦定扩充：温和说法＋直白说法）
      '闹矛盾', '闹别扭', '闹掰', '吵了架', '拌嘴', '怄气', '赌气', '置气', '生闷气', '不理我了',
      '惹她生气', '惹他生气', '惹女朋友生气', '惹男朋友生气', '惹女友生气', '惹男友生气', '惹对象生气', '惹老婆生气', '惹老公生气',
      '哄不好', '哄不了', '哄不回来', '怎么哄', '咋哄', '怎么道歉', '求原谅', '不肯原谅', '怎么和好',
    ]),
  }),
  Object.freeze({
    type: 'longing',
    keywords: Object.freeze(['想他', '想她']),
  }),
]);

/** 🩹 E167.1：非中文五语种同义表达（此前零覆盖——英/法/西/泰/越用户永远不出卡）。apology 类＝情感冲突/破冰/和解迟疑 */
export const SCRIBE_APOLOGY_RE = Object.freeze({
  en: /\b(?:had|having) (?:a )?(?:huge |big |bad |nasty )?(?:fight|argument|row|blowout|falling[- ]out)\b|\b(?:we|they) (?:keep |always )?(?:argu(?:e|ed|ing)|fight(?:ing)?|bicker(?:ing)?|quarrel(?:led|ling)?)\b|\bfell out\b|\b(?:argued|fought) with\b|\bnot talking (?:to (?:me|each other|him|her)|anymore)\b|\bignoring me\b|cold shoulder|silent treatment|\bapologi[sz](?:e|ed|es|ing)\b|\bhow (?:do|can|should|could) i (?:say|apologi[sz]e|reach out|break the ice|make it up)\b|\bbreak the ice\b|\bmake (?:it up to|things right|amends)\b|\b(?:he|she) (?:is|was) (?:upset|mad|angry) (?:with|at) me\b/i,
  fr: /\b(?:on|nous) (?:s['’]?est|avons) (?:disputé|enguelé|engueulés|querellés)\b|\bdispute\b|\bquerelle\b|\bengueulade\b|\b(?:il|elle) (?:est|était) fâché|\bfâchés? (?:contre|avec)\b|\bne (?:me )?parle plus\b|\bm['’]?ignore\b|\bprésente?r? des excuses\b|\bm['’]?excuser\b|\bdemander pardon\b|\b(?:me|se|nous) réconcilier\b|\bfaire la paix\b|\brompre la glace\b|\bje (?:devrais|dois) (?:lui )?dire\b|\bfaire amende honorable\b/i,
  es: /\b(?:tuvimos|tiene|hay) (?:una )?(?:discusión|discusion|pelea|riña)\b|\bnos discutimos\b|\bdiscutimos\b|\bnos peleamos\b|\bpeleamos\b|\b(?:está|estoy|estamos) (?:enojad[oa]s?|furios[oa]s?)\b|\bno me habla\b|\bme está ignorando\b|\btrato silencioso\b|\bpedirle perdón\b|\bpedir perdón\b|\bdisculparme\b|\b(?:cómo|como) (?:disculparme|pedirle perdón|reconciliarme|hacer las paces)\b|\breconciliarnos\b|\bhacer las paces\b|\bromper el hielo\b/i,
  th: /ทะเลาะ|โต้เถียง|งอนกัน|ทำตัวเงียบ|ไม่คุยกัน|ไม่คุยกับฉัน|เงียบหาย|ขอโทษ|ขออภัย|ขอคืนดี|คืนดี|ปรับความเข้าใจ|ประนีประนอม|โกรธฉัน|โมโหฉัน|ทำให้เขาโกรธ|ทำให้เธอโกรธ|ง้อเขา|ง้อเธอ|ง้อไม่ได้/,
  vi: /\b(?:cãi nhau|cãi vã|đánh nhau|dỗi nhau|giận nhau|giận dỗi)\b|\bgiận (?:anh ấy|cô ấy|người ấy|người ta)\b|\bkhông nói chuyện\b|\bim lặng với nhau\b|\bxin lỗi\b|\blàm hòa\b|\bhòa giải\b|\bcách (?:xin lỗi|làm hòa|hòa giải)\b|\blàm sao (?:xin lỗi|làm hòa|hòa giải|dỗ)\b|\bdỗ (?:anh ấy|cô ấy|người ấy) (?:hoài )?không(?: được| nỗi| xong)\b/i,
});
/** 🩹 E167.1：非中文五语「想念」同义表达（longing 类） */
export const SCRIBE_LONGING_RE = Object.freeze({
  en: /\bmiss (?:him|her|them)\b|\bthinking about (?:him|her)\b|\bcan'?t stop thinking about (?:him|her)\b/i,
  fr: /\b(?:il|elle) me manque\b|\bje pense (?:à lui|à elle|souvent à lui|souvent à elle)\b|\bpenser à (?:lui|elle)\b/i,
  es: /\b(?:lo|la) extraño\b|\bpienso en (?:él|ella)\b|\bno dejo de pensar en (?:él|ella)\b/i,
  th: /คิดถึงเขา|คิดถึงเธอ|คิดถึงเค้า/,
  vi: /\bnhớ (?:anh ấy|cô ấy)\b|\bnhớ (?:anh|cô) (?:lắm|nhiều|ghê)\b|\bkhông ngừng nghĩ về (?:anh ấy|cô ấy)\b/i,
});

/** 密函展示名（六语——推荐气泡《${amuletName}》插值用） */
export const AMULET_DISPLAY_NAMES = Object.freeze({
  apology: Object.freeze({ zh: '解冻道歉密函', en: 'Lunar Apology Amulet', fr: 'Amulette de Dégel Lunaire', es: 'Amuleto de Deshielo Lunar', th: 'เครื่องรางละลายใจใต้แสงจันทร์', vi: 'Mật Thư Giải Băng Ánh Trăng' }),
  longing: Object.freeze({ zh: '想念引力密函', en: 'Gravitational Longing Amulet', fr: 'Amulette d\'Attraction Gravitationnelle', es: 'Amuleto de Atracción Gravitacional', th: 'เครื่องรางแรงดึงดูดแห่งห้วงคิดถึง', vi: 'Mật Thư Lực Hút Nỗi Nhớ' }),
  support: Object.freeze({ zh: '旭日庇佑密函', en: 'Solar Empowering Amulet', fr: 'Amulette de Bénédiction Solaire', es: 'Amuleto de Bendición Solar', th: 'เครื่องรางสุริยันเปี่ยมพลัง', vi: 'Mật Thư Ánh Dương Tiếp Sức' }),
  weather: Object.freeze({ zh: '关系晴雨密函', en: 'Celestial Synergy Weather', fr: 'Amulette de Météo Relationnelle', es: 'Amuleto de Clima Vincular', th: 'เครื่องรางพยากรณ์บรรยากาศสองใจ', vi: 'Mật Thư Thời Tiết Tình Cảm' }),
});

/**
 * 意图识别（fail-closed——未命中返回 null，严禁默认回退推荐）
 * @param {string} text 用户对话文本
 * @returns {{ type: string, keyword: string, lang?: string } | null}
 */
export function detectScribeIntent(text) {
  const s = String(text || '');
  if (!s.trim()) return null;
  for (const rule of SCRIBE_INTENT_RULES) {
    for (const kw of rule.keywords) {
      if (s.includes(kw)) return { type: rule.type, keyword: kw };
    }
  }
  // 🩹 E167.1：非中文五语同义表达（apology 先于 longing——解冻为第一诉求）
  for (const [lang, re] of Object.entries(SCRIBE_APOLOGY_RE)) {
    const m = re.exec(s);
    if (m) return { type: 'apology', keyword: m[0], lang };
  }
  for (const [lang, re] of Object.entries(SCRIBE_LONGING_RE)) {
    const m = re.exec(s);
    if (m) return { type: 'longing', keyword: m[0], lang };
  }
  return null;
}

/* ═══════════════ 🩹 E167.1：解冻密函单自然日幂等冷却（同账号同一天只出一次卡） ═══════════════ */

/** 受冷却约束的密函类型（仅情感急救类解冻密函；longing 等沿旧例不设冷却） */
export const SCRIBE_COOLDOWN_TYPE = 'apology';
/** 冷却存档键前缀（localStorage；值＝出卡当日的本地自然日 YYYY-MM-DD） */
export const SCRIBE_COOLDOWN_KEY_PREFIX = 'ks_scribe_cool_v1';

/** 本地自然日键（按设备本地时区；坏输入 ⇒ ''） */
export function scribeDayKey(now) {
  const t = Number(now);
  if (!Number.isFinite(t)) return '';
  const d = new Date(t);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

/** 冷却存档键（账号维度；匿名 ⇒ 设备档 anon） */
export function scribeCooldownKey(accountId, type) {
  const id = String(accountId || 'anon').replace(/[^\w.-]/g, '').slice(0, 64) || 'anon';
  return `${SCRIBE_COOLDOWN_KEY_PREFIX}:${String(type || SCRIBE_COOLDOWN_TYPE)}:${id}`;
}

/**
 * 是否处于冷却中（同账号同自然日内已出过卡）。纯读、零抛出；
 * 存储不可用/坏值 ⇒ 视为未冷却（宁可多出一次卡，也不吞掉情感急救）。
 * @param {{getItem?: Function}|null} store localStorage 形状
 */
export function scribeIsCoolingDown(store, accountId, type, now) {
  try {
    const v = store && typeof store.getItem === 'function' ? store.getItem(scribeCooldownKey(accountId, type)) : null;
    const day = scribeDayKey(now);
    return !!day && !!v && String(v) === day;
  } catch {
    return false;
  }
}

/** 记录出卡（写当日自然日键；零抛出） */
export function scribeMarkShown(store, accountId, type, now) {
  try {
    const day = scribeDayKey(now);
    if (day && store && typeof store.setItem === 'function') store.setItem(scribeCooldownKey(accountId, type), day);
  } catch { /* 隐私模式 fail-soft */ }
}

/**
 * 账号标识（冷却分档用）：登录令牌 JWT 的 sub（账号 uid）优先，其次设备档 ks_user_id，再退 anon。
 * 只做本地解码读 sub，零网络零抛出。
 */
export function scribeAccountId(sessionStore, localStore) {
  try {
    const tok = sessionStore && typeof sessionStore.getItem === 'function' ? String(sessionStore.getItem('ks_access_token') || '') : '';
    const seg = tok.split('.')[1];
    if (seg) {
      const bin = atob(seg.replace(/-/g, '+').replace(/_/g, '/'));
      const m = /"sub":"([^"]+)"/.exec(bin);
      if (m && m[1]) return m[1];
    }
  } catch { /* 非法令牌 ⇒ 落设备档 */ }
  try {
    const dev = localStore && typeof localStore.getItem === 'function' ? String(localStore.getItem('ks_user_id') || '') : '';
    if (dev) return dev;
  } catch { /* 隐私模式 ⇒ anon */ }
  return 'anon';
}

/**
 * 代写推荐气泡文案（军令钦定句式——命中最优密函后注入微缩卡片插槽）
 * @param {string} amuletName 密函展示名（AMULET_DISPLAY_NAMES 取值）
 * @param {string} [companionName] 灵宠名（缺省 Sophia）
 * @returns {string}
 */
export function scribeSuggestionLine(amuletName, companionName = 'Sophia') {
  const name = String(amuletName || '').trim();
  if (!name) return '';
  return `看着你们彼此拉扯，${companionName} 心里也很着急呢。借着星轨的吉时，我替你拟好了一张《${name}》，点此预览并保存。`;
}
