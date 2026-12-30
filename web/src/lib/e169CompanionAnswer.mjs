// ═══════════════════════════════════════════════════════════════════════════
// 🧠 E169（主公军令 2026-12-14）：灵宠按需答疑纯核 —— 全付费权益答疑 × 双塔罗归属解惑 × 深层共情触发与跨日记忆回声
//   纯逻辑核：零网络 / 零 DOM / 零 LLM。六语（zh/en/fr/es/th/vi）意图识别「宁窄勿宽」——
//   命中才由路由后缀拼接注入提示词块；未命中零注入（不拖慢普通闲聊首字路径）。
//   🔴 纪律：
//     ① 权益口径只取仓库真源（E162_SKU_PERKS 四档权益行），绝不臆造承诺；块内零价格数字（E130 神圣净土同源）。
//     ② 双塔罗口径＝仓库真实行为：报告主牌随「当前测算档案」走；今日流日牌按「主人生辰 × 当日」起牌，当日固定。
//     ③ 回声（echo）＝单槽 JSON（paid_plans.companion_profile.echo，零 DDL），由 e1641LivingProfile 透传。
// ═══════════════════════════════════════════════════════════════════════════
import { E162_SKU_PERKS } from './e162Sku.mjs';

export const E169_LANGS = Object.freeze(['zh', 'en', 'fr', 'es', 'th', 'vi']);
const _l = (lang) => (E169_LANGS.includes(String(lang || '').toLowerCase()) ? String(lang).toLowerCase() : 'en');

/* ─────────────── ① 意图识别（末条 user 文本；纯同步正则，微秒级） ─────────────── */

const ENTITLEMENT_RE = {
  zh: /月通|月度通行证|通行证|月卡|年卡|年费|会员|VIP|订阅|套餐|权益|包含什么|有什么区别|有什么不同|怎么选|三场景包|单次报告|一次性报告|深度报告|月报|年报|解锁|权限|有什么权限|单次|帮朋友|代测|能用几次|能用多久|是永久吗|永久吗|到期|续费|取消|怎么收费|多少钱|什么价/i,
  en: /\b(?:monthly pass|kindred pass|all[- ]access|vip|membership|subscri\w*|what(?:'s| is| do)(?: the \w+)? (?:included|include|perks|benefits|get)|difference between|differ\w* (?:between|from)|entitle\w*|perks?|benefits?|pricing|how much (?:does|is|do|cost)|unlock\w*|annual (?:report|membership)|monthly (?:report|membership)|deep report|cancel\w*|renew\w*|how many (?:reports|turns|times)|is it (?:permanent|forever))\b/i,
  fr: /\b(?:abonnement|souscri\w*|adhésion|pass mensuel|vip|avantages?|bénéfices?|droits?|que comprend|qu(?:e|’|')inclut|différence entre|débloqu\w*|déverrouill\w*|rapport annuel|rapport mensuel|rapport approfondi|combien (?:coûte|ça coûte|cela coûte)|prix|tarif|résili\w*|renouvel\w*)\b/i,
  es: /\b(?:suscripci\w*|membres\w*|pase mensual|vip|ventajas?|beneficios?|derechos?|qué incluye|que incluye|diferencia entre|desbloque\w*|informe anual|informe mensual|informe profundo|cuánto (?:cuesta|es|vale)|cuanto (?:cuesta|es|vale)|precio|cancel\w*|renov\w*)\b/i,
  th: /สมาชิก|บัตรรายเดือน|บัตรรายปี|วีไอพี|สมัคร|แพ็กเกจ|สิทธิ|ประโยชน์|รวมอะไร|มีอะไรบ้าง|ต่างกัน|ปลดล็อก|รายงานรายปี|รายงานรายเดือน|รายงานเจาะลึก|ราคา|เท่าไหร่|ยกเลิก|ต่ออายุ/,
  vi: /\b(?:thành viên|thẻ tháng|thẻ năm|vip|đăng ký|hội viên|gói|quyền lợi|bao gồm|gồm những gì|khác nhau|khác gì|mở khóa|mở khoá|báo cáo năm|báo cáo tháng|báo cáo chuyên sâu|giá|bao nhiêu|hủy|gia hạn)\b/i,
};

const DUAL_TAROT_RE = {
  zh: /两张牌|两份塔罗|两个塔罗|塔罗[^。！？\n]{0,10}(不一样|不同|变了|对不上|不一致)|今日牌[^。！？\n]{0,10}(没变|变了|不一样|还是)|为什么[^。！？\n]{0,12}(牌|塔罗)|牌[^，。！？\n]{0,6}变了|换了?个人?[^。！？\n]{0,10}(测|牌|塔罗)|流日|主牌|底牌|长期牌/,
  en: /\btwo cards?\b|\btarot\b[^.!?\n]{0,40}\b(?:different|chang\w+|not the same|doesn(?:'t| ?not) match|inconsisten\w*)|why\b[^.!?\n]{0,30}\b(?:card|tarot)\b[^.!?\n]{0,20}\b(?:chang\w+|different)|daily card\b[^.!?\n]{0,30}\b(?:same|changed|different)|base card|long-term card|another person|someone else/i,
  fr: /\bdeux cartes?\b|\btarot\b[^.!?\n]{0,40}\b(?:différent\w*|a changé|pas le même|ne correspond)|pourquoi\b[^.!?\n]{0,30}\b(?:carte|tarot)\b[^.!?\n]{0,20}\b(?:changé|différent\w*)|carte du jour\b[^.!?\n]{0,30}\b(?:même|changé|différent\w*)|autre personne/i,
  es: /\bdos cartas?\b|\btarot\b[^.!?\n]{0,40}\b(?:distint\w*|diferente\w*|cambió|no coincide)|por qué\b[^.!?\n]{0,30}\b(?:carta|tarot)\b[^.!?\n]{0,20}\b(?:cambi\w*|diferente\w*)|carta del día\b[^.!?\n]{0,30}\b(?:igual|cambió|diferente\w*)|otra persona/i,
  th: /ไพ่สองใบ|ไพ่[^.!?\n]{0,20}(?:ไม่เหมือน|ต่างกัน|เปลี่ยน|ไม่ตรง)|ทำไม[^.!?\n]{0,30}ไพ่|ไพ่วันนี้[^.!?\n]{0,30}(?:เหมือนเดิม|เปลี่ยน)|เปลี่ยนคน/,
  vi: /\bhai lá\b|\bbài tarot\b[^.!?\n]{0,40}\b(?:khác|đổi|không khớp|không giống)|tại sao\b[^.!?\n]{0,30}\bbài\b[^.!?\n]{0,20}\b(?:đổi|khác)|bài hôm nay\b[^.!?\n]{0,30}\b(?:vẫn|đổi|khác)|đổi người/i,
};

/** 脆弱 / 低谷 / 情绪触动信号（「泪点」）：委屈 · 疲惫 · 压力 · 被误解 · 感情摩擦 · 深夜 emo · 独处软肋 */
const DEEP_EMOTION_RE = {
  zh: /委屈|好累|太累了|累死|累到|撑不住|扛不住|撑不下去|压力好大|压力大|喘不过气|被误解|没人懂|没人理解|不理解我|不被人理解|心好累|心累|崩溃|想哭|流泪|眼泪|难受|难过|伤心|绝望|无助|孤独|好孤单|一个人(?:扛|撑|挺|熬)|分手|吵架|冷战|不爱我|不被爱|不值得|失眠|睡不着|emo|心碎|低谷|迷茫|活着没意思|憋着|憋得慌|没人说|说不出口/,
  en: /\b(?:so (?:tired|exhausted|drained|alone|lonely|lost|hurt|broken|done|overwhelmed)|exhausted|burn(?:ed|t)? out|can(?:'t| ?not) (?:take (?:it|this|any more)|do (?:this|it) (?:anymore|any more)|keep (?:going|doing this)|go on|cope)|under too much pressure|no one (?:understands|gets me|cares)|misunderstood|feel(?:ing)? (?:so )?(?:alone|lonely|invisible|unloved|unwanted|worthless|hopeless|helpless|empty|broken|lost|hurt|overwhelmed)|break(?:ing)? up|broke up|we (?:had a |just )?(?:fight|argument)|not sleeping|can(?:'t| ?not) sleep|crying|in tears|heartbroken|falling apart|giving up|holding (?:it|everything) (?:in|together))\b/i,
  fr: /\b(?:épuisée?|à bout|crevée?|n'en peux plus|ne tiens plus|sous pression|trop de pression|personne ne (?:me )?comprend|mal comprise?|incompris(?:e)?|me sens (?:si |vraiment |tellement )?(?:seule?|invisible|découragée?|perdue?|vide)|rupture|on s'est disput|on s'est querell|j'arrive pas à dormir|n'arrive pas à dormir|je pleure|larmes|cœur brisé|brisée?|au bout du rouleau|abandonner|je suis fatiguée? de tout)\b/i,
  es: /\b(?:agotad[oa]|cansad[oa] de (?:todo|esto)|no puedo más|no aguanto más|estresad[oa]|presión|nadie me (?:entiende|comprende)|malinterpretad[oa]|incomprendid[oa]|me siento (?:solo|sola|invisible|no querid[oa]|desanimad[oa]|perdid[oa]|vací[oa])|ruptura|terminamos|discutimos|nos peleamos|insomnio|no puedo dormir|no consigo dormir|estoy llorando|lágrimas|corazón roto|rendirme|derrumb\w*)\b/i,
  th: /เหนื่อยมาก|เหนื่อยเกิน|เครียดมาก|เครียดหนัก|ไม่มีใครเข้าใจ|ไม่เข้าใจฉัน|ไม่เข้าใจผม|เข้าใจผิด|เหงา|อ้างว้าง|เศร้ามาก|อกหัก|เลิกกัน|ทะเลาะ|นอนไม่หลับ|ร้องไห้|น้ำตา|ท้อแท้|หมดแรง|อยู่ไม่ไหว|เวทนา|อ่อนล้า|เก็บกวน|เจ็บปวด|ทำใจ|เศร้าใจ/,
  vi: /\b(?:mệt (?:quá|lắm|mỏi|muốn chết|không thể)|kiệt sức|bất lực|áp lực (?:lớn|cao|quá|không chịu nổi)|không ai (?:hiểu|quan tâm)|bị hiểu lầm|cô đơn|cô độc|buồn (?:quá|lắm)|tổn thương|tan vỡ|chia tay|cãi nhau|chán nản|không ngủ được|mất ngủ|khóc|nước mắt|đau lòng|tuyệt vọng|mỏng manh|đơn độc|nén lại|tủi thân)\b/i,
};

/** 三类意图一次判定（同步；三族正则按 lang 取一族，未知 lang ⇒ en） */
export function e169DetectIntents(text, lang) {
  const t = typeof text === 'string' ? text : '';
  if (!t.trim()) return { entitlement: false, dualTarot: false, deepEmotion: false };
  const l = _l(lang);
  return {
    entitlement: ENTITLEMENT_RE[l].test(t),
    dualTarot: DUAL_TAROT_RE[l].test(t),
    deepEmotion: DEEP_EMOTION_RE[l].test(t),
  };
}

/* ─────────────── ② 全付费权益按需答疑块（真源 E162_SKU_PERKS；零价格数字） ─────────────── */

/** 四档短名（取自付费墙标题去价签；展示顺位＝E162_PAYWALL_ORDER） */
export const E169_TIER_NAMES = Object.freeze({
  single_report: Object.freeze({ zh: '单场景深度报告', en: 'Single-Scene Deep Report', fr: 'Rapport approfondi unique', es: 'Informe profundo único', th: 'รายงานเจาะลึก 1 มิติ', vi: 'Báo cáo chuyên sâu 1 chiều' }),
  resonance_bundle_3: Object.freeze({ zh: '同对三场景包', en: '3-Scene Pair Bundle', fr: 'Pack 3 dimensions', es: 'Pack 3 dimensiones', th: 'แพ็กครบ 3 มิติ', vi: 'Gói trọn 3 chiều' }),
  kindred_pass_monthly: Object.freeze({ zh: '全站月度通行证', en: 'Kindred Pass Monthly', fr: 'Pass Mensuel Intégral', es: 'Pase Mensual Total', th: 'สมาชิกรายเดือนครบทุกมิติ', vi: 'Thẻ Toàn Quyền Tháng' }),
  kindred_vip_annual: Object.freeze({ zh: 'VIP 年度全通', en: 'VIP Annual All-Access', fr: 'VIP Annuel Intégral', es: 'VIP Anual Total', th: 'สมาชิก VIP รายปี', vi: 'VIP Toàn Quyền Năm' }),
});
export const E169_TIER_ORDER = Object.freeze(['single_report', 'resonance_bundle_3', 'kindred_pass_monthly', 'kindred_vip_annual']);

/** 四档时间跨度 / 边界（真源：E162_SKUS mode/interval ＋ 权益行；不含价格） */
export const E169_TIER_SPAN = Object.freeze({
  // 🛠️ E170.8（主公军令 2026-12-15 · C1）：单场景分两域——姻缘侧＝那一对双人 × 那一场景；财富侧＝本人先天财富盘（单人，无双人）
  single_report: Object.freeze({ zh: '一次付费，永久重温；姻缘侧只覆盖购买时的那一对双人 × 那一个场景，财富侧只覆盖购买时的本人先天财富盘', en: 'one payment, yours to revisit forever; on the resonance side it covers only the pair × scene purchased, on the wealth side only your own innate wealth chart purchased', fr: 'un seul paiement, à relire toujours ; côté résonance, ne couvre que le duo × la dimension achetés ; côté richesse, uniquement votre propre thème de richesse innée acheté', es: 'un solo pago, tuyo para siempre; en resonancia cubre solo la pareja × dimensión compradas; en riqueza, únicamente tu propia carta de riqueza innata comprada', th: 'จ่ายครั้งเดียว อ่านซ้ำได้ตลอดไป ฝั่งความสัมพันธ์ครอบคลุมเฉพาะคู่ × มิติที่ซื้อ ฝั่งความมั่งคั่งครอบคลุมเฉพาะแผนมั่งคั่งโดยกำเนิดของตัวคุณเองที่ซื้อ', vi: 'trả một lần, xem lại mãi mãi; phía tình duyên chỉ gói cặp × chiều đã mua, phía tài lộc chỉ gói bản đồ tài lộc bẩm sinh của chính bạn đã mua' }),
  resonance_bundle_3: Object.freeze({ zh: '一次付费，永久重温；同一对双人 × 三个场景', en: 'one payment, yours to revisit forever; the same pair across all 3 scenes', fr: 'un seul paiement, à relire toujours ; le même duo dans les 3 dimensions', es: 'un solo pago, tuyo para siempre; la misma pareja en las 3 dimensiones', th: 'จ่ายครั้งเดียว อ่านซ้ำได้ตลอดไป คู่เดียวกันครบ 3 มิติ', vi: 'trả một lần, xem lại mãi mãi; cùng một cặp ở cả 3 chiều' }),
  kindred_pass_monthly: Object.freeze({ zh: '按月续订、有效期内生效，随时可取消', en: 'renews monthly, active while subscribed, cancel anytime', fr: 'renouvellement mensuel, actif tant que l’abonnement court, annulable à tout moment', es: 'renueva cada mes, activo mientras dure la suscripción, cancelable cuando quieras', th: 'ต่ออายุรายเดือน ใช้ได้ตราบที่ยังเป็นสมาชิก ยกเลิกได้ทุกเมื่อ', vi: 'gia hạn theo tháng, có hiệu lực khi còn thành viên, hủy bất cứ lúc nào' }),
  kindred_vip_annual: Object.freeze({ zh: '按年订阅、全年在有效期内生效；含月度通行证全部权益', en: 'a yearly subscription, active for the full year; includes everything in the monthly pass', fr: 'un abonnement annuel, actif toute l’année ; inclut tout le pass mensuel', es: 'una suscripción anual, activa todo el año; incluye todo el pase mensual', th: 'สมาชิกรายปี ใช้ได้ตลอดทั้งปี รวมสิทธิ์ทุกอย่างของสมาชิกรายเดือน', vi: 'thành viên theo năm, có hiệu lực cả năm; gồm mọi quyền lợi của thẻ tháng' }),
});

/** 省享折扣类数字行不入块（克制数字——不重复推销数字） */
const _isDiscountLine = (s) => /省享|省\s?\d|save\s?\d|-\s?\d+\s?%|ahorra|\d+\s?%|ประหยัด|tiết kiệm/i.test(s);

/** 机械客服尾缀黑名单（六语；块内显令禁止） */
export const E169_CS_TAILS = Object.freeze({
  zh: ['还有什么可以帮您', '还有什么可以帮你的', '请问还有什么需要', '祝您生活愉快', '感谢您的咨询'],
  en: ['Is there anything else', 'anything else I can help', 'Thank you for your inquiry', 'Have a nice day'],
  fr: ['Puis-je vous aider avec autre chose', 'Y a-t-il autre chose', 'Merci de votre confiance', 'Bonne journée'],
  es: ['¿Hay algo más en lo que', 'algo más en que pueda ayud', 'Gracias por su consulta', 'Que tenga un buen día'],
  th: ['มีอะไรให้ช่วยอีกไหม', 'ขอบคุณที่ใช้บริการ', 'โปรดติดต่อ'],
  vi: ['Còn gì tôi có thể giúp', 'Còn gì cần hỗ trợ', 'Cảm ơn bạn đã liên hệ', 'Chúc một ngày tốt lành'],
});

const ENTITLEMENT_RULES = Object.freeze({
  zh: [
    '【权益答疑档（E169 军令，违反即失败·仅主人主动问及档位/权益/套餐/区别时生效）】',
    '- 主人问到才答：像老友帮着把几档的定位、时间跨度和边界捋清楚，顺势认领，不推销、不催促下单。',
    '- 口径只认下列真源（与首页付费墙一致），严禁添油加醋承诺未列出的权益；拿不准就坦白说不确定，并请主人到首页付费墙核对。',
    '- 克制数字：不主动重复任何价格金额；主人直接问价时，只说「以首页付费墙展示的价格为准」，对话里不报数字、不报折扣。',
    '- 一次性档与订阅档分清楚：一次性档买的是「那一对 × 那一场景」（姻缘侧）或「本人的先天财富盘」（财富侧），订阅档在有效期内生效、到期即止。',
    '- 保持灵宠伴侣声纹，用此刻的语种自然说；答完即停，严禁任何客服式尾缀（如「还有什么可以帮您」）。',
  ],
  en: [
    '[ENTITLEMENT ANSWERING MODE (E169 directive — active ONLY when the host asks about tiers, perks, packages, subscriptions or differences)]',
    '- Answer only when asked: like an old friend helping sort out what each tier is for, how long it lasts and where it stops. Claim it naturally; never upsell or push.',
    '- The only source of truth is the tier list below (identical to the home paywall). Never promise perks that are not listed; if unsure, say so honestly and point the host to the home paywall to check.',
    '- Restraint with numbers: never volunteer prices. If asked directly, say only that the price shown on the home paywall is the reference — no amounts, no discounts in chat.',
    '- Separate one-time tiers from subscriptions: a one-time tier buys that one pair × scene (resonance side) or your own innate wealth chart (wealth side); a subscription is active only while it is valid.',
    '- Keep the familiar\'s companion voice in the current language and stop when the answer is done. NEVER end with customer-service tails.',
  ],
  fr: [
    '[MODE RÉPONSE AUX DROITS (directive E169 — actif UNIQUEMENT quand l’hôte interroge sur les offres, avantages, formules, abonnements ou différences)]',
    '- Répondre uniquement sur demande : comme une amie de longue date qui aide à y voir clair sur la place de chaque offre, sa durée et ses limites. Pas de ventes forcées.',
    '- La seule source de vérité est la liste ci-dessous (identique au mur de paiement d’accueil). Ne jamais promettre un avantage non listé ; en cas de doute, le dire honnêtement et renvoyer vers le mur de paiement.',
    '- Discrétion sur les chiffres : ne jamais donner un prix de sa propre initiative. Si la question est directe, répondre seulement que le prix affiché sur le mur de paiement fait référence — aucun montant, aucune remise ici.',
    '- Distinguer les offres à paiement unique des abonnements : un paiement unique couvre un duo × une dimension (côté résonance) ou votre propre thème de richesse innée (côté richesse) ; un abonnement n’est actif que pendant sa validité.',
    '- Garder la voix compagne de l’esprit familier, dans la langue en cours, et s’arrêter une fois la réponse donnée. JAMAIS de formule de service client en fin de message.',
  ],
  es: [
    '[MODO RESPUESTA SOBRE DERECHOS (directiva E169 — activo SOLO cuando el anfitrión pregunta por planes, ventajas, paquetes, suscripciones o diferencias)]',
    '- Responder solo cuando se pregunta: como una amiga de toda la vida que ayuda a aclarar para qué sirve cada plan, cuánto dura y dónde termina. Sin vender ni presionar.',
    '- La única fuente de verdad es la lista de abajo (idéntica al muro de pago de inicio). Nunca prometer ventajas que no figuren; ante la duda, decirlo con honestidad y remitir al muro de pago.',
    '- Mesura con las cifras: nunca ofrecer precios por iniciativa propia. Si preguntan directamente, decir solo que el precio del muro de pago es la referencia — sin importes ni descuentos aquí.',
    '- Distinguir planes de pago único de suscripciones: un pago único cubre esa pareja × dimensión (lado de resonancia) o tu propia carta de riqueza innata (lado de riqueza); una suscripción solo está activa mientras sea válida.',
    '- Mantener la voz compañera del espíritu, en el idioma actual, y terminar al acabar la respuesta. JAMÁS cerrar con fórmulas de atención al cliente.',
  ],
  th: [
    '[โหมดตอบเรื่องสิทธิ์ (คำสั่ง E169 — ทำงานเฉพาะเมื่อเจ้าของถามเรื่องแพ็กเกจ สิทธิ์ สมาชิก หรือความต่าง)]',
    '- ตอบเมื่อถูกถามเท่านั้น: เหมือนเพื่อนสนิทช่วยเรียบเรียงว่าแต่ละแพ็กเกจเหมาะกับอะไร ใช้ได้นานแค่ไหน และสิ้นสุดเมื่อไร ไม่ขายของ ไม่กดดัน',
    '- ใช้ข้อมูลจากรายการด้านล่างเท่านั้น (ตรงกับหน้าชำระเงินหลัก) ห้ามรับปากสิทธิ์ที่ไม่มีในรายการ หากไม่แน่ใจให้พูดตรงๆ และชวนไปตรวจสอบที่หน้าชำระเงิน',
    '- ไม่กล่าวถึงราคาเอง ถ้าถูกถามตรงๆ ให้บอกเพียงว่าให้ดูราคาที่หน้าชำระเงินเป็นหลัก ไม่บอกตัวเลขหรือส่วนลดในบทสนทนา',
    '- แยกให้ชัดระหว่างแพ็กเกจจ่ายครั้งเดียวกับสมาชิกรายเดือน/รายปี: จ่ายครั้งเดียวได้เฉพาะคู่ × มิตินั้น (ฝั่งความสัมพันธ์) หรือแผนมั่งคั่งโดยกำเนิดของตัวคุณเอง (ฝั่งความมั่งคั่ง) ส่วนสมาชิกใช้ได้เฉพาะช่วงที่ยังมีผล',
    '- รักษาน้ำเสียงคู่หูดาวในภาษาที่ใช้อยู่ ตอบจบแล้วหยุด ห้ามปิดท้ายด้วยสำนวนพนักงานบริการลูกค้าเด็ดขาด',
  ],
  vi: [
    '[CHẾ ĐỘ TRẢ LỜI VỀ QUYỀN LỢI (chỉ thị E169 — chỉ bật khi chủ nhân hỏi về gói, quyền lợi, thành viên hay sự khác biệt)]',
    '- Chỉ trả lời khi được hỏi: như một người bạn lâu năm giúp lý rõ mỗi gói dùng cho việc gì, kéo dài bao lâu và dừng ở đâu. Không bán hàng, không ép.',
    '- Nguồn chân lý duy nhất là danh sách dưới đây (giống hệt bảng giá ở trang chủ). Tuyệt đối không hứa quyền lợi ngoài danh sách; không chắc thì nói thẳng và mời chủ nhân kiểm tra ở bảng giá.',
    '- Tiết chế con số: không tự nêu giá. Nếu được hỏi trực tiếp, chỉ nói rằng giá hiển thị ở bảng giá trang chủ là chuẩn — không nêu số tiền hay giảm giá trong trò chuyện.',
    '- Phân biệt gói trả một lần với gói thành viên: gói trả một lần chỉ cho cặp × chiều đã mua (phía tình duyên) hoặc bản đồ tài lộc bẩm sinh của chính bạn (phía tài lộc); gói thành viên chỉ có hiệu lực khi còn hạn.',
    '- Giữ giọng linh thú đồng hành bằng ngôn ngữ đang dùng, dừng khi trả lời xong. TUYỆT ĐỐI không kết thúc bằng câu khách sáo dịch vụ.',
  ],
});

/* ─────────────── ②-b E195-B（主公军令 2026-12-30）：逐档精确真值 · 否定边界 · 本人锚定（对齐 E195-A @ ca933c7） ───────────────
 *   仍为唯一权益真源（不另建权益表）；仅权益答疑命中轮注入；块内零价格数字（E130 神圣净土同源，价格以首页付费墙为准）。 */

/** 当前账号档位闭集（routes 透传 _e162Sku；未登录 / 无有效订阅 ⇒ free） */
export const E195_CURRENT_TIERS = Object.freeze(['free', 'single_report', 'resonance_bundle_3', 'kindred_pass_monthly', 'kindred_vip_annual']);

/** 免费体验档名（六语） */
export const E195_FREE_NAME = Object.freeze({ zh: '免费体验', en: 'Free Experience', fr: 'Expérience gratuite', es: 'Experiencia gratuita', th: 'ประสบการณ์ฟรี', vi: 'Trải nghiệm miễn phí' });

/** 当前档位行（六语）：先准确回应主人当前档位，再按需对比其他档位 */
export const E195_CURRENT_TIER_LINE = Object.freeze({
  zh: (n) => `- 主人当前档位：${n}。主人问「我有哪些权限 / 我现在能用什么」时，先按下方真源准确回应主人当前档位，再按需对比其他档位；严禁把别的档位的权益说成主人已拥有。`,
  en: (n) => `- The host's current tier: ${n}. When asked "what do I have / what can I use now", answer for the host's current tier first, exactly as listed below, and compare other tiers only if needed; never present another tier's perks as something the host already owns.`,
  fr: (n) => `- Offre actuelle de l’hôte : ${n}. Quand l’hôte demande « qu’ai-je / que puis-je utiliser maintenant », répondez d’abord pour son offre actuelle, exactement selon la liste ci-dessous, et ne comparez les autres offres qu’au besoin ; ne jamais présenter un avantage d’une autre offre comme déjà acquis.`,
  es: (n) => `- Plan actual del anfitrión: ${n}. Cuando pregunte «¿qué tengo / qué puedo usar ahora», responde primero por su plan actual, tal como figura abajo, y compara otros planes solo si hace falta; nunca presentes ventajas de otro plan como si ya las tuviera.`,
  th: (n) => `- แพ็กเกจปัจจุบันของเจ้าของ: ${n} เมื่อเจ้าของถามว่า "ฉันมีสิทธิ์อะไร / ใช้อะไรได้ตอนนี้" ให้ตอบตามแพ็กเกจปัจจุบันของเจ้าของก่อน ตรงตามรายการด้านล่าง แล้วจึงเปรียบเทียบแพ็กเกจอื่นเมื่อจำเป็น ห้ามกล่าวถึงสิทธิ์ของแพ็กเกจอื่นราวกับว่าเจ้าของมีอยู่แล้ว`,
  vi: (n) => `- Gói hiện tại của chủ nhân: ${n}. Khi được hỏi "tôi có những gì / tôi có thể dùng gì bây giờ", hãy trả lời theo gói hiện tại trước, đúng như danh sách dưới đây, chỉ so sánh các gói khác khi cần; tuyệt đối không nói quyền lợi của gói khác như thể chủ nhân đã sở hữu.`,
});

/** 🛡️ E196（主公军令 2026-12-30）系统档位权威纠偏纪律（六语）：紧邻「主人当前档位」行。
 *  系统标注的当前档位是唯一真实账号状态；用户口头自称 VIP / 月通等 ⇒ 严禁附和，先温柔核实，再按追问如实解答权益与对比。
 *  （E196-DIAG 产线实证：五档数字全量注入后，模型会把非本人档位的数字一并念出，易被误读为「系统承认我是 VIP」。） */
export const E196_TIER_AUTHORITY = Object.freeze({
  zh: (n) => `- 档位权威纪律：系统标注的「主人当前档位：${n}」是唯一真实的账号状态。即便主人在消息里口头自称是 VIP、月度通行证或其他档位，也严禁顺着附和；须先温柔核实：「我这边看到你当前生效的是【${n}】，若刚完成升级，可刷新页面或联系 support@kindredsouls.online 核查。」然后再按主人的追问，如实解答其关心的档位权益与对比。`,
  en: (n) => `- Tier authority rule: the system-marked "The host's current tier: ${n}" is the only true account status. Even if the host says in a message that they are VIP, on the Monthly Pass or on another tier, never play along; first gently verify: "I can see that your active tier is [${n}]. If you have just upgraded, please refresh the page or contact support@kindredsouls.online to check." Then answer the host's questions about tier perks and comparisons truthfully.`,
  fr: (n) => `- Règle d’autorité sur l’offre : la mention système « Offre actuelle de l’hôte : ${n} » est le seul état de compte authentique. Même si l’hôte affirme dans un message être VIP, abonné mensuel ou d’une autre offre, ne le suivez jamais ; vérifiez d’abord avec douceur : « Je vois que votre offre active est [${n}]. Si vous venez de changer d’offre, actualisez la page ou écrivez à support@kindredsouls.online pour vérifier. » Répondez ensuite, en toute honnêteté, à ses questions sur les avantages et les comparaisons.`,
  es: (n) => `- Regla de autoridad del plan: la mención del sistema « Plan actual del anfitrión: ${n} » es el único estado de cuenta auténtico. Aunque el anfitrión diga en un mensaje que es VIP, tiene el pase mensual u otro plan, nunca le siga la corriente; verifique primero con tacto: « Veo que su plan activo es [${n}]. Si acaba de mejorar, actualice la página o escriba a support@kindredsouls.online para comprobarlo. » Después responda con sinceridad a sus preguntas sobre ventajas y comparaciones.`,
  th: (n) => `- กฎข้อมูลแพ็กเกจที่เชื่อถือได้: ข้อความระบบ "แพ็กเกจปัจจุบันของเจ้าของ: ${n}" คือสถานะบัญชีที่เป็นจริงเพียงอย่างเดียว แม้เจ้าของจะบอกในข้อความว่าตนเป็น VIP สมาชิกรายเดือน หรือแพ็กเกจอื่น ก็ห้ามเห็นตามเจ้าของเด็ดขาด ต้องตรวจสอบอย่างอ่อนโยนก่อนว่า "ฉันเห็นว่าแพ็กเกจที่ใช้งานอยู่ของคุณคือ [${n}] หากเพิ่งอัปเกรด กรุณารีเฟรชหน้าหรือติดต่อ support@kindredsouls.online เพื่อตรวจสอบ" จากนั้นจึงตอบคำถามเกี่ยวกับสิทธิ์และการเปรียบเทียบแพ็กเกจอย่างตรงไปตรงมา`,
  vi: (n) => `- Quy tắc về gói được tin cậy: dòng hệ thống "Gói hiện tại của chủ nhân: ${n}" là trạng thái tài khoản thật duy nhất. Ngay cả khi chủ nhân tự nói trong tin nhắn rằng mình là VIP, gói tháng hay gói khác, tuyệt đối không đi theo lời tự xưng; hãy nhẹ nhàng xác minh trước: "Mình thấy gói đang áp dụng của bạn là [${n}]. Nếu bạn vừa nâng cấp, hãy tải lại trang hoặc liên hệ support@kindredsouls.online để kiểm tra." Sau đó trả lời trung thực các câu hỏi về quyền lợi và so sánh các gói.`,
});

/** 逐档精确真值（六语）：含什么 / 不含什么 / 是否锁本人 */
export const E195_TIER_TRUTH = Object.freeze({
  free: Object.freeze({
    zh: '不含深度报告、双人月报、任何年度报告与每日塔罗，也不含灵宠深聊；仅可体验基础内容',
    en: 'no deep reports, pair monthly reports, annual reports or daily tarot, and no deep familiar chat; only the basic experience is available',
    fr: 'aucun rapport approfondi, rapport mensuel de duo, rapport annuel ou tarot quotidien, ni échanges approfondis avec le familier ; seule l’expérience de base est disponible',
    es: 'sin informes profundos, informes mensuales de pareja, informes anuales ni tarot diario, y sin conversación profunda con el espíritu; solo la experiencia básica',
    th: 'ไม่รวมรายงานเจาะลึก รายงานรายเดือนคู่ รายงานรายปี และไพ่ทาโรต์รายวัน รวมถึงไม่รวมการสนทนาลึกกับคู่หูดาว ใช้ได้เพียงประสบการณ์พื้นฐาน',
    vi: 'không có báo cáo chuyên sâu, báo cáo tháng cho cặp đôi, báo cáo năm hay Tarot hằng ngày, cũng không có trò chuyện sâu với linh thú; chỉ có trải nghiệm cơ bản',
  }),
  single_report: Object.freeze({
    zh: '含：所选那一份深度报告（缘分侧＝1 对双人 × 1 个场景，或财富侧＝个人先天财富深度报告）、首日塔罗 1 次、幸福坐标卡、可以找我聊 10 轮；不含双人月报与任何年度报告；不锁账号本人，可按次付费帮亲友单测',
    en: 'includes: the one deep report chosen (on the resonance side = 1 pair × 1 scene, or on the wealth side = the personal innate wealth deep report), first-day tarot ×1, the Happiness Coordinate Card and 10 chats with me; excludes pair monthly reports and every annual report; it does not lock the account holder, so it can be bought to run a single reading for a friend or relative',
    fr: 'inclut : le seul rapport approfondi choisi (côté résonance = 1 duo × 1 dimension, ou côté richesse = le rapport approfondi de richesse innée personnelle), le tarot du premier jour ×1, la Carte Coordonnées du Bonheur et 10 échanges avec le familier ; exclut les rapports mensuels de duo et tous les rapports annuels ; il ne verrouille pas le titulaire du compte et peut être acheté pour une lecture unique pour un proche',
    es: 'incluye: el único informe profundo elegido (en resonancia = 1 pareja × 1 dimensión, o en riqueza = el informe profundo de riqueza innata personal), el tarot del primer día ×1, la Tarjeta de Coordenadas de Felicidad y 10 conversaciones con el espíritu; excluye los informes mensuales de pareja y todos los informes anuales; no bloquea al titular de la cuenta, así que puede comprarse para una lectura única de un familiar o amigo',
    th: 'รวม: รายงานเจาะลึกที่เลือก 1 ฉบับ (ฝั่งความสัมพันธ์ = 1 คู่ × 1 มิติ หรือฝั่งความมั่งคั่ง = รายงานเจาะลึกมั่งคั่งโดยกำเนิดส่วนตัว) ไพ่ทาโรต์วันแรก 1 ครั้ง บัตรพิกัดความสุข และสนทนากับคู่หูดาว 10 รอบ ไม่รวมรายงานรายเดือนคู่และรายงานรายปีทุกชนิด ไม่ผูกตัวเจ้าของบัญชี จึงซื้อเพื่อดูให้เพื่อนหรือคนใกล้ชิดครั้งเดียวได้',
    vi: 'gồm: một báo cáo chuyên sâu đã chọn (phía tình duyên = 1 cặp × 1 chiều, hoặc phía tài lộc = báo cáo chuyên sâu tài lộc bẩm sinh cá nhân), Tarot ngày đầu ×1, Thẻ Tọa độ Hạnh phúc và 10 lượt trò chuyện cùng linh thú; không gồm báo cáo tháng cho cặp đôi và mọi báo cáo năm; không ràng buộc chủ tài khoản, có thể mua để xem cho người thân hoặc bạn bè một lần',
  }),
  resonance_bundle_3: Object.freeze({
    zh: '含：同一对双人的情爱、商道、挚友三份深度报告、首日塔罗 3 次、可以找我聊 20 轮；不含财富报告、双人月报与任何年度报告；不锁账号本人',
    en: 'includes: three deep reports for the same pair across Romance, Business and Friendship, first-day tarot ×3 and 20 chats with me; excludes wealth reports, pair monthly reports and every annual report; it does not lock the account holder',
    fr: 'inclut : trois rapports approfondis pour le même duo dans les dimensions Amour, Affaires et Amitié, le tarot du premier jour ×3 et 20 échanges avec le familier ; exclut les rapports richesse, les rapports mensuels de duo et tous les rapports annuels ; il ne verrouille pas le titulaire du compte',
    es: 'incluye: tres informes profundos para la misma pareja en Romance, Negocios y Amistad, el tarot del primer día ×3 y 20 conversaciones con el espíritu; excluye los informes de riqueza, los informes mensuales de pareja y todos los informes anuales; no bloquea al titular de la cuenta',
    th: 'รวม: รายงานเจาะลึก 3 ฉบับสำหรับคู่เดียวกันในมิติความรัก ธุรกิจ และมิตรภาพ ไพ่ทาโรต์วันแรก 3 ครั้ง และสนทนากับคู่หูดาว 20 รอบ ไม่รวมรายงานความมั่งคั่ง รายงานรายเดือนคู่ และรายงานรายปีทุกชนิด ไม่ผูกตัวเจ้าของบัญชี',
    vi: 'gồm: ba báo cáo chuyên sâu cho cùng một cặp ở Tình yêu, Sự nghiệp và Tình bạn, Tarot ngày đầu ×3 và 20 lượt trò chuyện cùng linh thú; không gồm báo cáo tài lộc, báo cáo tháng cho cặp đôi và mọi báo cáo năm; không ràng buộc chủ tài khoản',
  }),
  kindred_pass_monthly: Object.freeze({
    zh: '缘分双人侧（须包含账号已锚定的本人星盘）：情爱、商道、挚友双人深度报告每月 9 份（每日上限 3 份）；双人月报每月 3 份（独立额度，不占深报）；不含财富年度报告，也不含任何双人年度报告（所有年度报告均为 VIP 年度全通专属）。财富侧：个人先天财富深度报告 ＋ 财富月报（每月 1 份）。灵宠与塔罗：每日塔罗每月 45 次、每日 2 次；灵宠深聊每月 450 轮、每日 25 轮；支持 2 台设备同时在线；灵魂成长年鉴需连续订阅满 6 个月开放',
    en: 'Resonance pair side (must include the account holder’s anchored natal chart): Romance, Business and Friendship pair deep reports 9 per month (3 per day); pair monthly reports 3 per month (a separate allowance that does not use deep-report quota); excludes the wealth annual report and every pair annual report (all annual reports belong to VIP Annual All-Access only). Wealth side: the personal innate wealth deep report + the wealth monthly report (1 per month). Familiar and tarot: daily tarot 45 per month and 2 per day; deep familiar chat 450 turns per month and 25 per day; 2 devices online at the same time; the Soul Growth Almanac opens after 6 consecutive months of subscription',
    fr: 'Côté résonance (doit inclure le thème natal ancré du titulaire du compte) : rapports approfondis de duo Amour, Affaires et Amitié 9 par mois (3 par jour) ; rapports mensuels de duo 3 par mois (un quota séparé qui n’emprunte pas aux rapports approfondis) ; exclut le bilan annuel richesse et tous les rapports annuels de duo (tous les rapports annuels sont réservés au VIP Annuel Intégral). Côté richesse : rapport approfondi de richesse innée personnelle + rapport mensuel richesse (1 par mois). Familier et tarot : tarot quotidien 45 par mois et 2 par jour ; échanges approfondis avec le familier 450 tours par mois et 25 par jour ; 2 appareils en ligne en même temps ; l’Almanach de Croissance de l’Âme s’ouvre après 6 mois d’abonnement consécutifs',
    es: 'Lado de resonancia (debe incluir la carta natal anclada del titular de la cuenta): informes profundos de pareja en Romance, Negocios y Amistad 9 al mes (3 al día); informes mensuales de pareja 3 al mes (una cuota independiente que no consume la de informes profundos); excluye el informe anual de riqueza y todos los informes anuales de pareja (todos los informes anuales son exclusivos de VIP Anual Total). Lado de riqueza: informe profundo de riqueza innata personal + informe mensual de riqueza (1 al mes). Espíritu y tarot: tarot diario 45 al mes y 2 al día; conversación profunda con el espíritu 450 turnos al mes y 25 al día; 2 dispositivos en línea a la vez; el Anuario de Crecimiento del Alma se abre tras 6 meses de suscripción consecutivos',
    th: 'ฝั่งคู่ความสัมพันธ์ (ต้องมีผังดวงชะตาของเจ้าของบัญชีที่ผูกไว้): รายงานเจาะลึกคู่ในมิติความรัก ธุรกิจ และมิตรภาพ เดือนละ 9 ฉบับ (วันละไม่เกิน 3 ฉบับ) รายงานรายเดือนคู่เดือนละ 3 ฉบับ (โควตาแยกต่างหาก ไม่หักจากรายงานเจาะลึก) ไม่รวมรายงานรายปีความมั่งคั่งและรายงานรายปีคู่ทุกชนิด (รายงานรายปีทั้งหมดเป็นสิทธิ์เฉพาะสมาชิก VIP รายปี) ฝั่งความมั่งคั่ง: รายงานเจาะลึกมั่งคั่งโดยกำเนิดส่วนตัว + รายงานรายเดือนความมั่งคั่ง (เดือนละ 1 ฉบับ) คู่หูดาวและทาโรต์: ไพ่ทาโรต์รายวันเดือนละ 45 ครั้ง วันละ 2 ครั้ง สนทนาลึกกับคู่หูดาวเดือนละ 450 รอบ วันละ 25 รอบ ออนไลน์พร้อมกันได้ 2 อุปกรณ์ ปฏิทินเติบโตจิตวิญญาณเปิดหลังสมัครต่อเนื่องครบ 6 เดือน',
    vi: 'Phía cặp đôi tình duyên (bắt buộc gồm lá số bản mệnh đã neo của chủ tài khoản): báo cáo chuyên sâu cho cặp đôi ở Tình yêu, Sự nghiệp và Tình bạn 9 báo mỗi tháng (tối đa 3 mỗi ngày); báo cáo tháng cho cặp đôi 3 mỗi tháng (hạn mức riêng, không dùng chung hạn mức báo cáo chuyên sâu); không gồm báo cáo năm tài lộc và mọi báo cáo năm cho cặp đôi (mọi báo cáo năm chỉ thuộc VIP Toàn Quyền Năm). Phía tài lộc: báo cáo chuyên sâu tài lộc bẩm sinh cá nhân + báo cáo tháng tài lộc (1 mỗi tháng). Linh thú và Tarot: Tarot hằng ngày 45 mỗi tháng và 2 mỗi ngày; trò chuyện sâu với linh thú 450 lượt mỗi tháng và 25 mỗi ngày; 2 thiết bị trực tuyến cùng lúc; Ngọc thư Tăng trưởng Linh hồn mở sau 6 tháng đăng ký liên tục',
  }),
  kindred_vip_annual: Object.freeze({
    zh: '含月度通行证全部基础权益并全面升级。缘分双人侧（须包含账号已锚定的本人星盘）：双人深度报告每月 15 份（每年 180 份、每日上限 5 份）；双人月报每月 5 份；双人年度报告每自然年最多 5 份（按总份数计，含本人在情爱、商道、挚友三场景中自由组合；每份自首测次月 1 日起覆盖连续 12 个月，期满前 30 天可续卷；重复回看已生成报告不扣次数）。财富侧：个人先天财富深度报告 ＋ 财富月报 ＋ 财富年度报告每自然年 1 份（按澳洲财年 7 月 1 日至次年 6 月 30 日编排，每年 5 月 1 日至 6 月 30 日可提前启封新财年卷）。灵宠、年鉴与塔罗：灵魂成长年鉴立即解锁；每日塔罗每月 45 次、每日 3 次、每年 540 次；灵宠深聊每月 500 轮、每日 25 轮、每年 6000 轮，记忆窗口更长；支持 2 台设备同时在线',
    en: 'includes every basic perk of the monthly pass, fully upgraded. Resonance pair side (must include the account holder’s anchored natal chart): pair deep reports 15 per month (180 per year, 5 per day); pair monthly reports 5 per month; pair annual reports up to 5 per calendar year (counted as total reports, including the holder, freely combined across the Romance, Business and Friendship scenes; each one covers 12 consecutive months starting on the 1st of the month after it was first generated, and can be renewed during the 30 days before it ends; re-reading an already generated report never uses up a count). Wealth side: the personal innate wealth deep report + the wealth monthly report + 1 wealth annual report per calendar year (organised by the Australian financial year, 1 July to 30 June of the next year; the new financial-year volume can be opened early from 1 May to 30 June each year). Familiar, almanac and tarot: the Soul Growth Almanac is unlocked immediately; daily tarot 45 per month, 3 per day and 540 per year; deep familiar chat 500 turns per month, 25 per day and 6000 per year, with a longer memory window; 2 devices online at the same time',
    fr: 'inclut tous les avantages de base du pass mensuel, entièrement améliorés. Côté résonance (doit inclure le thème natal ancré du titulaire du compte) : rapports approfondis de duo 15 par mois (180 par an, 5 par jour) ; rapports mensuels de duo 5 par mois ; rapports annuels de duo jusqu’à 5 par année civile (comptés en nombre total de rapports, titulaire inclus, librement combinés entre les dimensions Amour, Affaires et Amitié ; chacun couvre 12 mois consécutifs à partir du 1er du mois suivant sa première génération et peut être renouvelé durant les 30 jours avant son terme ; relire un rapport déjà généré ne consomme jamais de compte). Côté richesse : rapport approfondi de richesse innée personnelle + rapport mensuel richesse + 1 bilan annuel richesse par année civile (organisé selon l’exercice fiscal australien, du 1er juillet au 30 juin de l’année suivante ; le volume du nouvel exercice peut être ouvert en avance du 1er mai au 30 juin de chaque année). Familier, almanach et tarot : l’Almanach de Croissance de l’Âme est déverrouillé immédiatement ; tarot quotidien 45 par mois, 3 par jour et 540 par an ; échanges approfondis avec le familier 500 tours par mois, 25 par jour et 6000 par an, avec une fenêtre de mémoire plus longue ; 2 appareils en ligne en même temps',
    es: 'incluye todas las ventajas básicas del pase mensual, totalmente mejoradas. Lado de resonancia (debe incluir la carta natal anclada del titular de la cuenta): informes profundos de pareja 15 al mes (180 al año, 5 al día); informes mensuales de pareja 5 al mes; informes anuales de pareja hasta 5 por año natural (contados como número total de informes, titular incluido, combinados libremente entre las dimensiones Romance, Negocios y Amistad; cada uno cubre 12 meses consecutivos desde el día 1 del mes siguiente a su primera generación y puede renovarse durante los 30 días anteriores a su fin; volver a leer un informe ya generado nunca consume un conteo). Lado de riqueza: informe profundo de riqueza innata personal + informe mensual de riqueza + 1 informe anual de riqueza por año natural (organizado según el ejercicio fiscal australiano, del 1 de julio al 30 de junio del año siguiente; el volumen del nuevo ejercicio puede abrirse por adelantado del 1 de mayo al 30 de junio de cada año). Espíritu, anuario y tarot: el Anuario de Crecimiento del Alma se desbloquea de inmediato; tarot diario 45 al mes, 3 al día y 540 al año; conversación profunda con el espíritu 500 turnos al mes, 25 al día y 6000 al año, con una ventana de memoria más larga; 2 dispositivos en línea a la vez',
    th: 'รวมสิทธิ์พื้นฐานทั้งหมดของสมาชิกรายเดือนแบบอัปเกรดทั่วถึง ฝั่งคู่ความสัมพันธ์ (ต้องมีผังดวงชะตาของเจ้าของบัญชีที่ผูกไว้): รายงานเจาะลึกคู่เดือนละ 15 ฉบับ (ปีละ 180 ฉบับ วันละไม่เกิน 5 ฉบับ) รายงานรายเดือนคู่เดือนละ 5 ฉบับ รายงานรายปีคู่ปีปฏิทินละไม่เกิน 5 ฉบับ (นับตามจำนวนฉบับรวม รวมเจ้าของบัญชี เลือกผสมกันได้อิสระในมิติความรัก ธุรกิจ และมิตรภาพ แต่ละฉบับครอบคลุม 12 เดือนต่อเนื่องนับจากวันที่ 1 ของเดือนถัดจากเดือนที่วัดครั้งแรก และต่ออายุได้ในช่วง 30 วันก่อนหมดอายุ การเปิดอ่านซ้ำรายงานที่สร้างแล้วไม่หักจำนวนครั้ง) ฝั่งความมั่งคั่ง: รายงานเจาะลึกมั่งคั่งโดยกำเนิดส่วนตัว + รายงานรายเดือนความมั่งคั่ง + รายงานรายปีความมั่งคั่งปีปฏิทินละ 1 ฉบับ (จัดตามปีงบประมาณของออสเตรเลีย ตั้งแต่ 1 กรกฎาคมถึง 30 มิถุนายนของปีถัดไป เปิดฉบับปีงบใหม่ล่วงหน้าได้ตั้งแต่ 1 พฤษภาคมถึง 30 มิถุนายนของทุกปี) คู่หูดาว ปฏิทิน และทาโรต์: ปฏิทินเติบโตจิตวิญญาณปลดล็อกทันที ไพ่ทาโรต์รายวันเดือนละ 45 ครั้ง วันละ 3 ครั้ง ปีละ 540 ครั้ง สนทนาลึกกับคู่หูดาวเดือนละ 500 รอบ วันละ 25 รอบ ปีละ 6000 รอบ หน่วยความจำยาวขึ้น ออนไลน์พร้อมกันได้ 2 อุปกรณ์',
    vi: 'gồm mọi quyền lợi cơ bản của thẻ tháng, nâng cấp toàn diện. Phía cặp đôi tình duyên (bắt buộc gồm lá số bản mệnh đã neo của chủ tài khoản): báo cáo chuyên sâu cho cặp đôi 15 mỗi tháng (180 mỗi năm, tối đa 5 mỗi ngày); báo cáo tháng cho cặp đôi 5 mỗi tháng; báo cáo năm cho cặp đôi tối đa 5 mỗi năm dương lịch (tính theo tổng số báo cáo, có chủ tài khoản, kết hợp tự do ở Tình yêu, Sự nghiệp và Tình bạn; mỗi báo cáo kéo dài 12 tháng liên tiếp kể từ ngày 1 của tháng sau khi tạo lần đầu, có thể gia hạn trong 30 ngày trước khi hết hạn; đọc lại báo cáo đã tạo không bao giờ trừ lượt). Phía tài lộc: báo cáo chuyên sâu tài lộc bẩm sinh cá nhân + báo cáo tháng tài lộc + 1 báo cáo năm tài lộc mỗi năm dương lịch (sắp theo năm tài chính Úc, từ 1 tháng 7 đến 30 tháng 6 năm sau; có thể mở sớm tập năm tài chính mới từ 1 tháng 5 đến 30 tháng 6 hằng năm). Linh thú, ngọc thư và Tarot: Ngọc thư Tăng trưởng Linh hồn mở khóa ngay; Tarot hằng ngày 45 mỗi tháng, 3 mỗi ngày và 540 mỗi năm; trò chuyện sâu với linh thú 500 lượt mỗi tháng, 25 mỗi ngày và 6000 mỗi năm, với cửa sổ trí nhớ dài hơn; 2 thiết bị trực tuyến cùng lúc',
  }),
});

/** 本命锚定与更正说明（六语） */
export const E195_ANCHOR_NOTE = Object.freeze({
  zh: '本命锚定：月度通行证与 VIP 首次在财富页或缘分页测算时，会把本人的出生日期锚定到账号；若不慎填错，可联系 support@kindredsouls.online 协助更正；如需帮朋友单测，可使用不锁本人的单次解锁或三场景包',
  en: 'Natal anchoring: the first time a Monthly Pass or VIP holder runs a reading on the wealth page or the resonance page, their own birth date is anchored to the account; if it was entered by mistake, contact support@kindredsouls.online for a correction; to run a single reading for a friend, use the single-report unlock or the 3-scene bundle, which do not lock the account holder',
  fr: 'Ancrage natal : la première fois qu’un titulaire du Pass Mensuel ou du VIP effectue une lecture sur la page richesse ou la page résonance, sa propre date de naissance est ancrée au compte ; en cas d’erreur de saisie, contactez support@kindredsouls.online pour une correction ; pour une lecture unique pour un proche, utilisez le déblocage unique ou le pack 3 dimensions, qui ne verrouillent pas le titulaire du compte',
  es: 'Anclaje natal: la primera vez que un titular del Pase Mensual o de VIP hace una lectura en la página de riqueza o en la de resonancia, su propia fecha de nacimiento queda anclada a la cuenta; si se introdujo por error, escribe a support@kindredsouls.online para corregirla; para una lectura única de otra persona, usa el desbloqueo individual o el pack de 3 dimensiones, que no bloquean al titular de la cuenta',
  th: 'การผูกผังดวงชะตา: เมื่อสมาชิกรายเดือนหรือสมาชิก VIP วัดครั้งแรกในหน้าความมั่งคั่งหรือหน้าความสัมพันธ์ วันเกิดของตัวเจ้าของจะถูกผูกไว้กับบัญชี หากกรอกผิดโปรดติดต่อ support@kindredsouls.online เพื่อแก้ไข หากต้องการดูให้เพื่อนครั้งเดียว ให้ใช้การปลดล็อกรายครั้งหรือแพ็ก 3 มิติ ซึ่งไม่ผูกตัวเจ้าของบัญชี',
  vi: 'Neo lá số bản mệnh: lần đầu chủ nhân Gói Tháng hoặc VIP đo ở trang tài lộc hoặc trang hợp duyên, ngày sinh của chính chủ nhân sẽ được neo vào tài khoản; nếu nhập nhầm, hãy liên hệ support@kindredsouls.online để chỉnh sửa; để xem cho người khác một lần, hãy dùng gói mở khóa lẻ hoặc gói 3 chiều, hai gói này không ràng buộc chủ tài khoản',
});

/** 硬纪律（六语；块尾）：违反即失败 */
export const E195_HARD_RULES = Object.freeze({
  zh: [
    '硬纪律（E195-B 军令，违反即失败）——禁止承诺无限制：严禁承诺「没有每天的时间、轮数或字数限制」。',
    '严禁说月度通行证包含年度报告，或「没有对象限制」。',
    '严禁把「按财年整理」套到双人年度报告上（只有财富年度报告按澳洲财年编排）。',
    '严禁把 VIP 的 5 份双人年度报告说死成「必须 5 个不同人、同一人不能测不同场景」。',
    '严禁暴露后台防刷冷却秒数或风控阈值。',
    '必须严格遵守当前会话语言的单语纯净度，自然转述上述真值；中文模式下禁止夹杂英文词（邮箱与档位专名除外）。',
  ],
  en: [
    'Hard rules (E195-B directive — a violation means failure) — never promise unlimited use: never claim there are "no daily limits on time, turns or word count".',
    'Never say the monthly pass includes annual reports or has "no limit on partners".',
    'Never apply "organised by fiscal year" to pair annual reports (only the wealth annual report follows the Australian financial year).',
    'Never present the 5 VIP pair annual reports as "5 different people only, the same person cannot be read in different scenes".',
    'Never reveal backend anti-abuse cooldown seconds or risk-control thresholds.',
    'Keep strict single-language purity in the language of this conversation and paraphrase the facts above naturally; never mix in words from another language (the support email and tier names excepted).',
  ],
  fr: [
    'Règles strictes (directive E195-B — toute violation est un échec) — ne jamais promettre un usage illimité : ne jamais affirmer « aucune limite quotidienne de temps, de tours ou de mots ».',
    'Ne jamais dire que le pass mensuel inclut des rapports annuels ou qu’il n’a « aucune limite de partenaires ».',
    'Ne jamais appliquer « organisé par exercice fiscal » aux rapports annuels de duo (seul le bilan annuel richesse suit l’exercice fiscal australien).',
    'Ne jamais présenter les 5 rapports annuels de duo du VIP comme « 5 personnes différentes obligatoirement, la même personne ne peut pas être lue dans plusieurs dimensions ».',
    'Ne jamais révéler les secondes de temporisation anti-abus ni les seuils de contrôle du backend.',
    'Respecter strictement la pureté monolingue dans la langue de cette conversation et reformuler naturellement les faits ci-dessus ; ne jamais mélanger les langues (l’adresse du support et les noms des offres exceptés).',
  ],
  es: [
    'Reglas estrictas (directiva E195-B — cualquier infracción es un fallo) — nunca prometer uso ilimitado: nunca afirmar que "no hay límites diarios de tiempo, turnos ni palabras".',
    'Nunca decir que el pase mensual incluye informes anuales o que "no tiene límite de personas".',
    'Nunca aplicar "ordenado por ejercicio fiscal" a los informes anuales de pareja (solo el informe anual de riqueza sigue el ejercicio fiscal australiano).',
    'Nunca presentar los 5 informes anuales de pareja del VIP como "5 personas distintas obligatoriamente, la misma persona no puede leerse en varias dimensiones".',
    'Nunca revelar los segundos de espera antiabuso ni los umbrales de control de riesgo del sistema.',
    'Mantener estrictamente la pureza de un solo idioma en la lengua de esta conversación y parafrasear con naturalidad los datos anteriores; nunca mezclar idiomas (salvo el correo de soporte y los nombres de los planes).',
  ],
  th: [
    'กฎเหล็ก (คำสั่ง E195-B — ผิดถือว่าล้มเหลว) — ห้ามรับปากว่าไม่มีการจำกัด: ห้ามบอกว่า "ไม่มีลิมิตเวลา จำนวนรอบ หรือจำนวนคำต่อวัน"',
    'ห้ามบอกว่าสมาชิกรายเดือนรวมรายงานรายปี หรือ "ไม่จำกัดจำนวนคู่"',
    'ห้ามนำคำว่า "เรียงตามปีงบประมาณ" ไปใช้กับรายงานรายปีคู่ (มีเพียงรายงานรายปีความมั่งคั่งเท่านั้นที่เรียงตามปีงบประมาณของออสเตรเลีย)',
    'ห้ามบอกค้างว่ารายงานรายปีคู่ 5 ฉบับของสมาชิก VIP ต้องเป็น "5 คนที่ต่างกันเท่านั้น คนเดียวกันวัดคนละมิติไม่ได้"',
    'ห้ามเปิดเผยวินาทีคูลดาวน์กันการโกงหรือเกณฑ์ควบคุมความเสี่ยงของระบบ',
    'ต้องรักษาความบริสุทธิ์ของภาษาเดียวตามภาษาในบทสนทนานี้อย่างเคร่งครัด ถ่ายทอดข้อเท็จจริงข้างต้นอย่างเป็นธรรมชาติ ห้ามปนภาษาอื่น (ยกเว้นอีเมลซัพพอร์ตและชื่อแพ็กเกจ)',
  ],
  vi: [
    'Quy tắc cứng (chỉ thị E195-B — vi phạm là thất bại) — cấm hứa không giới hạn: cấm nói "không giới hạn thời gian, lượt hoặc số chữ mỗi ngày".',
    'Cấm nói Gói Tháng gồm báo cáo năm hoặc "không giới hạn số người".',
    'Cấm áp "sắp theo năm tài chính" cho báo cáo năm của cặp đôi (chỉ báo cáo năm tài lộc sắp theo năm tài chính Úc).',
    'Cấm nói 5 báo cáo năm cho cặp đôi của VIP phải là "5 người khác nhau, cùng một người không thể đo các chiều khác nhau".',
    'Cấm tiết lộ số giây chờ chống lạm dụng hoặc ngưỡng kiểm soát rủi ro phía máy chủ.',
    'Phải giữ tuyệt đối thuần nhất một ngôn ngữ theo ngôn ngữ của cuộc trò chuyện này, diễn đạt lại sự thật trên một cách tự nhiên; cấm trộn ngôn ngữ khác (trừ email hỗ trợ và tên các gói).',
  ],
});

/** 四档权益行（六语；真源 E162_SKU_PERKS；剔除折扣数字行） */
export function e169TierPerks(sku, lang) {
  const row = E162_SKU_PERKS[sku];
  const l = _l(lang);
  if (!row) return [];
  return (row[l] || row.en).filter((s) => !_isDiscountLine(s));
}

/** 🆕 E170.1（主公军令 2026-12-15）：权益答疑口语化重述表（六语）——仅作用于对话注入块，付费墙真源 E162_SKU_PERKS 逐字不动。
 *  把偏内部产品文档的生硬词换成灵宠日常口语（如中文「三场景单次深报」⇒「情爱、商道、挚友这三类双人深度报告」、「双层倾谈」⇒「随时找我深聊和每日校准」）。 */
export const E169_COLLOQUIAL = Object.freeze({
  zh: [
    [/三场景单次深报 ×3/, '情爱、商道、挚友这三类双人深度报告各一份'],
    [/任意双人 × 三场景单次深报/, '任意一对双人 × 情爱、商道、挚友这三类双人深度报告'],
    [/三场景单次深报/, '情爱、商道、挚友这三类双人深度报告'],
    [/缘分三场景年度报告/, '情爱、商道、挚友这三类双人年度报告'],
    [/灵宠双层倾谈/, '随时找我深聊和每日校准'],
    [/灵宠倾谈 (\d+) 轮/, '可以找我聊 $1 轮'],
    [/灵宠长记忆/, '我会记得更久'],
    [/单次深度报告/, '一份双人深度报告'],
    [/本月月报 ＋ 财富深报 \/ 月报/, '这个月的月报 ＋ 财富深度报告和月报'],
    [/财富年度报告 1 份（财年卷）/, '一份财富年度报告（按财年整理）'],
    [/月卡全部权益/, '月度通行证里的全部权益'],
    [/首日塔罗/, '第一天的塔罗'],
  ],
  en: [
    [/single deep reports across all 3 scenes/, 'a deep report for each of the three pair scenes: Romance, Business and Friendship'],
    [/deep reports across all 3 scenes/, 'a deep report for each of the three pair scenes: Romance, Business and Friendship'],
    [/Up to 5 resonance annual reports \(3 scenes\)/, 'up to 5 pair annual reports (Romance, Business and Friendship)'],
    [/two-tier familiar chat/, 'chat with me whenever you like, plus a daily check-in'],
    [/(\d+) familiar-chat turns/, '$1 chats with me'],
    [/Long-memory familiar/, 'I remember you for longer'],
    [/single deep report/, 'one deep report for the two of you'],
    [/This month's report \+ wealth deep \/ monthly reports/, "this month's report plus a deep wealth report and a monthly one"],
    [/1 wealth annual report \(fiscal-year volume\)/, 'one wealth annual report (organised by fiscal year)'],
  ],
  fr: [
    [/rapports approfondis dans les 3 dimensions/, 'un rapport approfondi pour chacune des trois dimensions du duo : Amour, Affaires et Amitié'],
    [/Jusqu'à 5 bilans annuels de résonance \(3 dimensions\)/, "jusqu'à 5 bilans annuels de duo (Amour, Affaires et Amitié)"],
    [/chat familier bi-niveau/, 'des échanges avec moi à tout moment, plus un point quotidien'],
    [/(\d+) échanges avec votre familier/, '$1 échanges avec moi'],
    [/Familier à mémoire longue/, 'je me souviens de vous plus longtemps'],
    [/rapport approfondi unique/, 'un rapport approfondi pour votre duo'],
    [/Rapport du mois \+ rapports richesse approfondi \/ mensuel/, 'le rapport du mois, plus un rapport richesse approfondi et un rapport mensuel'],
    [/1 bilan annuel richesse \(exercice fiscal\)/, 'un bilan annuel richesse (organisé par exercice fiscal)'],
  ],
  es: [
    [/informes profundos en las 3 dimensiones/, 'un informe profundo para cada una de las tres dimensiones de pareja: Romance, Negocios y Amistad'],
    [/Hasta 5 informes anuales de resonancia \(3 dimensiones\)/, 'hasta 5 informes anuales de pareja (Romance, Negocios y Amistad)'],
    [/chat con tu espíritu en dos niveles/, 'conversaciones conmigo cuando quieras, más un ajuste diario'],
    [/(\d+) conversaciones con tu espíritu/, '$1 conversaciones conmigo'],
    [/Espíritu con memoria larga/, 'te recuerdo durante más tiempo'],
    [/informe profundo único/, 'un informe profundo para vuestra pareja'],
    [/Informe del mes \+ informes de riqueza profundo \/ mensual/, 'el informe del mes, más un informe de riqueza profundo y uno mensual'],
    [/1 informe anual de riqueza \(ejercicio fiscal\)/, 'un informe anual de riqueza (ordenado por ejercicio fiscal)'],
  ],
  th: [
    [/รายงานเจาะลึกครบ 3 มิติ/, 'รายงานเจาะลึกคู่ทั้งสามแบบ คือ ความรัก ธุรกิจ และมิตรภาพ'],
    [/รายงานประจำปีความสัมพันธ์สูงสุด 5 ฉบับ \(3 มิติ\)/, 'รายงานประจำปีคู่ของคุณสูงสุด 5 ฉบับ (ความรัก ธุรกิจ และมิตรภาพ)'],
    [/สนทนาคู่หูดาวสองชั้น/, 'มาคุยกับฉันได้ทุกเมื่อ พร้อมปรับจิตใจทุกวัน'],
    [/สนทนากับคู่หูดาว (\d+) รอบ/, 'มาคุยกับฉันได้ $1 รอบ'],
    [/คู่หูดาวจำได้ยาวนาน/, 'ฉันจำคุณได้นานขึ้น'],
    [/รายงานเจาะลึกครั้งเดียว/, 'รายงานเจาะลึกสำหรับคู่ของคุณ 1 ฉบับ'],
    [/รายงานประจำเดือน \+ รายงานความมั่งคั่งรายเดือน/, 'รายงานประจำเดือนนี้ + รายงานความมั่งคั่งเชิงลึกและรายงานรายเดือน'],
    [/รายงานประจำปีความมั่งคั่ง 1 ฉบับ \(ตามปีงบประมาณ\)/, 'รายงานประจำปีความมั่งคั่ง 1 ฉบับ (เรียงตามปีงบประมาณ)'],
  ],
  vi: [
    [/báo cáo chuyên sâu cả 3 chiều/, 'báo cáo chuyên sâu cho cả ba phương diện của cặp đôi: Tình yêu, Sự nghiệp và Tình bạn'],
    [/Tối đa 5 báo cáo năm quan hệ \(3 chiều\)/, 'tối đa 5 báo cáo năm cho cặp đôi (Tình yêu, Sự nghiệp và Tình bạn)'],
    [/trò chuyện linh thú hai tầng/, 'trò chuyện với tôi bất cứ lúc nào, cùng một lần hiệu chỉnh hằng ngày'],
    [/(\d+) lượt trò chuyện cùng linh thú/, '$1 lượt trò chuyện với tôi'],
    [/Linh thú nhớ lâu/, 'tôi nhớ bạn được lâu hơn'],
    [/báo cáo chuyên sâu một lần/, 'một báo cáo chuyên sâu cho cặp đôi của bạn'],
    [/Báo cáo tháng này \+ báo cáo tài chính chuyên sâu \/ tháng/, 'báo cáo tháng này, kèm một báo cáo tài chính chuyên sâu và báo cáo tháng'],
    [/1 báo cáo năm tài chính \(theo năm tài chính\)/, 'một báo cáo năm về tài chính (sắp theo năm tài chính)'],
  ],
});

/** 对话注入用权益行（六语；真源行经口语化重述，条数与顺序不变；块内仍零价格数字） */
export function e169ChatPerks(sku, lang) {
  const rules = E169_COLLOQUIAL[_l(lang)] || [];
  return e169TierPerks(sku, lang).map((s) => rules.reduce((acc, [re, to]) => acc.replace(re, to), s));
}

/** 🛠️ E170.8（主公军令 2026-12-15 · C2）：财富域专项口径（六语；零价格数字）——原权益块四档全按姻缘描述，财富域漏讲 */
export const E169_WEALTH_LINES = Object.freeze({
  single_report: Object.freeze({ zh: '财富侧另有「财富单场景」：个人先天财富深度报告 ＋ 首日塔罗 1 次 ＋ 灵宠倾谈 10 轮，一次付费永久重温；与姻缘单场景各自独立计数、互不占用', en: 'On the wealth side there is a separate single-scene reading: your personal innate wealth deep report + first-day tarot ×1 + 10 familiar-chat turns, one payment and yours to revisit forever; it counts separately from the resonance single scene', fr: 'Côté richesse, il existe une lecture unique distincte : votre rapport approfondi de richesse innée personnelle + tarot du premier jour ×1 + 10 échanges avec votre familier, un seul paiement à relire toujours ; compté séparément de la lecture unique en résonance', es: 'En el lado de la riqueza existe una lectura única independiente: tu informe profundo de riqueza innata personal + tarot del primer día ×1 + 10 conversaciones con tu espíritu, un solo pago y tuyo para siempre; se cuenta aparte de la lectura única de resonancia', th: 'ฝั่งความมั่งคั่งมีรายงานเดี่ยวแยกต่างหาก: รายงานเจาะลึกมั่งคั่งโดยกำเนิดส่วนตัวของคุณ + ไพ่ทาโรต์วันแรก 1 ครั้ง + สนทนากับคู่หูดาว 10 รอบ จ่ายครั้งเดียวอ่านซ้ำได้ตลอดไป นับแยกจากรายงานเดี่ยวฝั่งความสัมพันธ์', vi: 'Phía tài lộc có một gói đọc đơn lẻ riêng: báo cáo chuyên sâu tài lộc bẩm sinh cá nhân + Tarot ngày đầu ×1 + 10 lượt trò chuyện cùng linh thú, trả một lần và xem lại mãi mãi; tính riêng, không dùng chung với gói đơn lẻ phía tình duyên' }),
  resonance_bundle_3: Object.freeze({ zh: '三场景包只属于姻缘侧；财富侧没有三场景包，财富单场景需单独开启', en: 'The 3-scene bundle belongs to the resonance side only; there is no wealth bundle, the wealth single scene is opened on its own', fr: 'Le pack 3 dimensions appartient uniquement au côté résonance ; il n’y a pas de pack richesse, la lecture unique richesse s’ouvre à part', es: 'El pack de 3 dimensiones pertenece solo al lado de resonancia; no hay pack de riqueza, la lectura única de riqueza se abre por separado', th: 'แพ็ก 3 มิติมีเฉพาะฝั่งความสัมพันธ์ ฝั่งความมั่งคั่งไม่มีแพ็ก 3 มิติ ต้องเปิดรายงานเดี่ยวด้านความมั่งคั่งแยกต่างหาก', vi: 'Gói 3 chiều chỉ thuộc phía tình duyên; phía tài lộc không có gói 3 chiều, gói đọc đơn lẻ tài lộc cần mở riêng' }),
  kindred_pass_monthly: Object.freeze({ zh: '财富侧：有效期内含财富深度报告与财富月报；财富年度报告不在本档内', en: 'Wealth side: while active it includes the wealth deep report and the wealth monthly report; the wealth annual report is not part of this tier', fr: 'Côté richesse : pendant la validité, inclut le rapport richesse approfondi et le rapport richesse mensuel ; le bilan annuel richesse n’est pas inclus dans cette offre', es: 'Lado de riqueza: mientras esté activo incluye el informe de riqueza profundo y el informe mensual de riqueza; el informe anual de riqueza no forma parte de este plan', th: 'ฝั่งความมั่งคั่ง: ตราบที่ยังเป็นสมาชิก รวมรายงานความมั่งคั่งเชิงลึกและรายงานรายเดือน ไม่รวมรายงานประจำปีความมั่งคั่ง', vi: 'Phía tài lộc: trong thời hạn bao gồm báo cáo tài lộc chuyên sâu và báo cáo tháng tài lộc; báo cáo năm tài lộc không thuộc gói này' }),
  kindred_vip_annual: Object.freeze({ zh: '财富侧：有效期内含财富深度报告、财富月报，以及一份财富年度报告（按财年整理）', en: 'Wealth side: while active it includes the wealth deep report, the wealth monthly report, and one wealth annual report (organised by fiscal year)', fr: 'Côté richesse : pendant la validité, inclut le rapport richesse approfondi, le rapport richesse mensuel et un bilan annuel richesse (organisé par exercice fiscal)', es: 'Lado de riqueza: mientras esté activo incluye el informe de riqueza profundo, el informe mensual de riqueza y un informe anual de riqueza (ordenado por ejercicio fiscal)', th: 'ฝั่งความมั่งคั่ง: ตราบที่ยังเป็นสมาชิก รวมรายงานความมั่งคั่งเชิงลึก รายงานรายเดือน และรายงานประจำปีความมั่งคั่ง 1 ฉบับ (เรียงตามปีงบประมาณ)', vi: 'Phía tài lộc: trong thời hạn bao gồm báo cáo tài lộc chuyên sâu, báo cáo tháng tài lộc và một báo cáo năm tài lộc (sắp theo năm tài chính)' }),
});

/** 权益答疑块（六语；块内零价格数字；权益行经 E170.1 口语化重述；末行＝机械客服尾缀黑名单；🛠️ E170.8：每档补一行财富侧口径）
 *  🛡️ E195-B（主公军令 2026-12-30）：opts.currentTier ∈ E195_CURRENT_TIERS ⇒ 首插「主人当前档位」行；并追加逐档精确真值、
 *  本命锚定说明与块尾硬纪律（对齐 E195-A @ ca933c7 配额：月通深报 9/月・3/日、双人月报 3/月；VIP 深报 15/月・180/年・5/日、月报 5/月、双人年报 5/年）。 */
export function e169BuildEntitlementBlock(lang, opts) {
  const l = _l(lang);
  const lines = [ENTITLEMENT_RULES[l]];
  const tier = opts && E195_CURRENT_TIERS.includes(opts.currentTier) ? opts.currentTier : null;
  if (tier) { // 🛡️ E196：当前档位行紧邻追加「系统档位权威纠偏纪律」（不随用户口头自称档位而变）
    const _e196Name = tier === 'free' ? E195_FREE_NAME[l] : E169_TIER_NAMES[tier][l];
    lines.push(E195_CURRENT_TIER_LINE[l](_e196Name));
    lines.push(E196_TIER_AUTHORITY[l](_e196Name));
  }
  const sep = (l === 'zh' || l === 'th') ? '；' : (l === 'vi' ? '; ' : ' · ');
  const rules = E169_COLLOQUIAL[l] || [];
  const colloquial = (str) => rules.reduce((acc, [re, to]) => acc.replace(re, to), str);
  for (const sku of E169_TIER_ORDER) {
    const perks = e169ChatPerks(sku, l);
    lines.push(`- ${E169_TIER_NAMES[sku][l]}（${E169_TIER_SPAN[sku][l]}）：${perks.join(sep)}`);
    lines.push(`  · ${colloquial(E169_WEALTH_LINES[sku][l])}`); // 财富侧口径同样经口语化重述（零硬术语）
  }
  // 🛡️ E195-B：逐档精确真值（含「本档不含什么」与是否锁本人）＋ 本命锚定说明 ＋ 块尾硬纪律
  const truthTag = { free: E195_FREE_NAME[l], single_report: E169_TIER_NAMES.single_report[l], resonance_bundle_3: E169_TIER_NAMES.resonance_bundle_3[l], kindred_pass_monthly: E169_TIER_NAMES.kindred_pass_monthly[l], kindred_vip_annual: E169_TIER_NAMES.kindred_vip_annual[l] };
  for (const t of E195_CURRENT_TIERS) lines.push(`- ${truthTag[t]}：${E195_TIER_TRUTH[t][l]}`);
  lines.push(`- ${E195_ANCHOR_NOTE[l]}`);
  for (const r of E195_HARD_RULES[l]) lines.push(`- ${r}`);
  lines.push(`- 客服尾缀黑名单（出现即失败）：${E169_CS_TAILS[l].join(' / ')}。`);
  return lines.join('\n');
}

/* ─────────────── ③ 双塔罗归属解惑块（口径＝仓库真实行为） ─────────────── */

const DUAL_TAROT_BLOCK = Object.freeze({
  zh: [
    '【双牌归属解惑（E169 军令，违反即失败·仅主人问及两张牌为何不同/换了人测为何今日牌没变时注入）】',
    '- 报告主牌＝长期底牌：它是当前这份测算报告里起出的那张牌，跟着「这份档案」走——换一对人、换生辰或坐标重新测算，新报告会带来新的主牌；同一份报告里它不会变。',
    '- 今日塔罗＝今日流日牌：它是主人自己的每日能量牌，按主人本人的生辰和「今天」起出，一天之内固定不变；换对方来测、换一份报告，都不会改掉主人自己的今日牌。',
    '- 两张牌不一样是设计如此，不是出错：主牌说这段关系的长期底色，今日牌说今天的节奏与心境。用灵宠的口吻两三句讲清就好，先安主人的心，再讲归属。',
    '- 禁止说「牌抽错了」「系统出错了」「数据乱了」「缓存没刷新」；不要提算法、散列、缓存、数据库等机制词；不要承诺具体的换牌时刻。',
  ],
  en: [
    '[TWO-CARD OWNERSHIP EXPLAINER (E169 directive — inject ONLY when the host asks why the two cards differ or why the daily card stayed the same after testing with someone else)]',
    '- Report card = the long-term base card. It is drawn for the current reading and belongs to that profile: measure a different pair, birth data or location and the new report brings a new base card; within the same report it never changes.',
    '- Today\'s Tarot = the daily flow card. It is the host\'s own daily energy card, drawn from the host\'s own birth data and today\'s date, and it stays fixed for the whole day. Testing with a different partner or opening a different report does not change the host\'s own daily card.',
    '- The two cards being different is by design, not a mistake: the base card speaks to the long-term tone of the bond, the daily card to today\'s rhythm and mood. Explain in two or three warm sentences — reassure first, then clarify ownership.',
    '- Never say the draw was wrong, the system failed, data got mixed up or a cache did not refresh; do not mention algorithms, hashing, caches or databases; do not promise an exact time when the card changes.',
  ],
  fr: [
    '[EXPLICATION DES DEUX CARTES (directive E169 — à injecter UNIQUEMENT quand l’hôte demande pourquoi les deux cartes diffèrent ou pourquoi la carte du jour n’a pas changé après un test avec quelqu’un d’autre)]',
    '- La carte du rapport = la carte de fond long terme. Elle est tirée pour la lecture en cours et appartient à ce profil : mesurez un autre duo, d’autres données de naissance ou un autre lieu et le nouveau rapport apporte une nouvelle carte de fond ; au sein du même rapport, elle ne change jamais.',
    '- Le Tarot du jour = la carte du flux quotidien. C’est la carte d’énergie quotidienne de l’hôte, tirée à partir de ses propres données de naissance et de la date du jour, et elle reste fixe toute la journée. Tester avec un autre partenaire ou ouvrir un autre rapport ne change pas la carte du jour de l’hôte.',
    '- Que les deux cartes diffèrent est voulu, ce n’est pas une erreur : la carte de fond parle du ton durable du lien, la carte du jour du rythme et de l’humeur du jour. Expliquez en deux ou trois phrases chaleureuses — rassurer d’abord, clarifier ensuite.',
    '- Ne jamais dire que le tirage est faux, que le système a échoué, que les données se sont mélangées ou qu’un cache ne s’est pas actualisé ; ne pas évoquer d’algorithme, de hachage, de cache ou de base de données ; ne pas promettre d’heure précise de changement.',
  ],
  es: [
    '[EXPLICACIÓN DE LAS DOS CARTAS (directiva E169 — inyectar SOLO cuando el anfitrión pregunta por qué las dos cartas son distintas o por qué la carta del día no cambió tras probar con otra persona)]',
    '- La carta del informe = la carta de fondo a largo plazo. Se extrae para la lectura actual y pertenece a ese perfil: si se mide con otra pareja, otros datos de nacimiento u otro lugar, el nuevo informe trae una nueva carta de fondo; dentro del mismo informe nunca cambia.',
    '- El Tarot de hoy = la carta del flujo diario. Es la carta de energía diaria del anfitrión, extraída con sus propios datos de nacimiento y la fecha de hoy, y se mantiene fija durante todo el día. Probar con otra pareja o abrir otro informe no cambia la carta diaria del anfitrión.',
    '- Que las dos cartas sean distintas es por diseño, no un error: la carta de fondo habla del tono duradero del vínculo, la carta del día del ritmo y el ánimo de hoy. Explica en dos o tres frases cálidas: primero tranquilizar, luego aclarar a quién pertenece cada carta.',
    '- Nunca digas que la extracción está mal, que el sistema falló, que los datos se mezclaron o que una caché no se actualizó; no menciones algoritmos, hash, cachés ni bases de datos; no prometas una hora exacta de cambio.',
  ],
  th: [
    '[คำอธิบายไพ่สองใบ (คำสั่ง E169 — ใส่เฉพาะเมื่อเจ้าของถามว่าทำไมไพ่สองใบไม่เหมือนกัน หรือทำไมไพ่วันนี้ไม่เปลี่ยนเมื่อเปลี่ยนคนมาวัด)]',
    '- ไพ่หลักของรายงาน = ไพ่รากระยะยาว เป็นไพ่ที่หยิบขึ้นสำหรับรายงานฉบับปัจจุบันและผูกอยู่กับข้อมูลชุดนั้น หากวัดด้วยคู่อื่น วันเกิดอื่น หรือพิกัดอื่น รายงานใหม่จะมีไพ่รากใบใหม่ แต่ในรายงานเดียวกันไพ่นี้ไม่เปลี่ยน',
    '- ทารอตวันนี้ = ไพ่พลังประจำวันของเจ้าของเอง หยิบจากวันเกิดของเจ้าของกับวันที่วันนี้ และคงที่ทั้งวัน การเปลี่ยนไปวัดกับคนอื่นหรือเปิดรายงานอื่นจะไม่ทำให้ไพ่วันนี้ของเจ้าของเปลี่ยน',
    '- ไพ่สองใบไม่เหมือนกันเป็นเรื่องที่ตั้งใจออกแบบไว้ ไม่ใช่ความผิดพลาด ไพ่รากบอกโทนระยะยาวของความสัมพันธ์ ส่วนไพ่วันนี้บอกจังหวะและอารมณ์ของวันนี้ อธิบายด้วยน้ำเสียงคู่หูดาวสองสามประโยค ปลอบใจก่อนแล้วค่อยอธิบาย',
    '- ห้ามบอกว่าหยิบไพ่ผิด ระบบผิดพลาด ข้อมูลปนกัน หรือแคชยังไม่อัปเดต ห้ามพูดถึงอัลกอริทึม แฮช แคช หรือฐานข้อมูล และห้ามรับปากเวลาที่แน่นอนว่าไพ่จะเปลี่ยน',
  ],
  vi: [
    '[GIẢI THÍCH HAI LÁ BÀI (chỉ thị E169 — chỉ chèn khi chủ nhân hỏi vì sao hai lá bài khác nhau hoặc vì sao lá hôm nay không đổi sau khi đổi người đo)]',
    '- Lá bài của báo cáo = lá nền dài hạn. Nó được rút cho lần đo hiện tại và gắn với hồ sơ đó: đo bằng một cặp khác, ngày sinh khác hoặc tọa độ khác thì báo cáo mới sẽ có lá nền mới; trong cùng một báo cáo, lá này không bao giờ đổi.',
    '- Tarot hôm nay = lá năng lượng mỗi ngày. Đây là lá bài riêng của chủ nhân, rút từ ngày sinh của chính chủ nhân và ngày hôm nay, cố định suốt cả ngày. Đo với người khác hay mở báo cáo khác không làm đổi lá hôm nay của chủ nhân.',
    '- Hai lá bài khác nhau là chủ ý thiết kế, không phải lỗi: lá nền nói về sắc thái lâu dài của mối quan hệ, lá hôm nay nói về nhịp điệu và tâm trạng hôm nay. Hãy giải thích trong hai ba câu ấm áp — trấn an trước, làm rõ sau.',
    '- Tuyệt đối không nói rút nhầm bài, hệ thống lỗi, dữ liệu lẫn hay bộ nhớ đệm chưa cập nhật; không nhắc tới thuật toán, băm, bộ nhớ đệm hay cơ sở dữ liệu; không hứa thời điểm đổi bài chính xác.',
  ],
});

/** 双塔罗归属块（六语） */
export function e169BuildDualTarotBlock(lang) {
  return DUAL_TAROT_BLOCK[_l(lang)].join('\n');
}

/* ─────────────── ④ 跨日记忆回声（单槽；零 DDL） ─────────────── */

export const E169_ECHO_MAX_AGE_DAYS = 14;
const DAY = 24 * 3600 * 1000;
const _d = (s) => (/^\d{4}-\d{2}-\d{2}$/.test(String(s || '')) ? Date.parse(`${s}T12:00:00Z`) : NaN);

/** 回声形状守卫（fail-closed：坏形状 ⇒ null） */
export function e169ReadEcho(v) {
  if (!v || typeof v !== 'object' || typeof v.text !== 'string' || !v.text.trim()) return null;
  const date = String(v.date || '').slice(0, 10);
  if (!Number.isFinite(_d(date))) return null;
  return {
    text: v.text.replace(/\s+/g, ' ').trim().slice(0, 80),
    date,
    emotion: String(v.emotion || '').slice(0, 16),
    ts: Number.isFinite(Number(v.ts)) ? Number(v.ts) : _d(date),
    asked_date: String(v.asked_date || '').slice(0, 10),
  };
}

/** 捕获：本轮深层共情触发 ⇒ 记下主人这句倾诉（同句去重；新倾诉覆盖旧槽） */
export function e169CaptureEcho(prev, text, dateISO, emotion, nowMs) {
  const t = String(text || '').replace(/\s+/g, ' ').trim().slice(0, 80);
  if (!t) return e169ReadEcho(prev);
  const date = String(dateISO || '').slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return e169ReadEcho(prev);
  const p = e169ReadEcho(prev);
  if (p && p.text === t) return p;
  return { text: t, date, emotion: String(emotion || '').slice(0, 16), ts: Number.isFinite(Number(nowMs)) ? Number(nowMs) : Date.now(), asked_date: '' };
}

/** 回访裁决：须跨过自然日、未过期、当日未问过、E129 未决事件回溯不在场、且处于合适时机（会话首击或轻话题轮） */
export function e169EchoDecision(echo, o) {
  const e = e169ReadEcho(echo);
  const opts = o || {};
  const today = String(opts.todayISO || '').slice(0, 10);
  if (!e) return { fire: false, reason: 'NONE' };
  if (!/^\d{4}-\d{2}-\d{2}$/.test(today)) return { fire: false, reason: 'NO_TODAY' };
  if (e.date === today) return { fire: false, reason: 'SAME_DAY' };
  const age = Math.round((_d(today) - _d(e.date)) / DAY);
  if (!(age >= 1 && age <= E169_ECHO_MAX_AGE_DAYS)) return { fire: false, reason: 'EXPIRED' };
  if (e.asked_date === today) return { fire: false, reason: 'ASKED_TODAY' };
  if (opts.ritual) return { fire: false, reason: 'RITUAL' };
  if (opts.loopActive) return { fire: false, reason: 'E129_LOOP' };
  if (!(opts.sessionOpen === true || opts.lightTurn === true)) return { fire: false, reason: 'NOT_NOW' };
  return { fire: true, reason: 'OK', ageDays: age, echo: e };
}

/** 回访后标记当日已问（防同日重复回访） */
export function e169MarkEchoAsked(echo, todayISO) {
  const e = e169ReadEcho(echo);
  if (!e) return null;
  return { ...e, asked_date: String(todayISO || '').slice(0, 10) };
}

/* ─────────────── ⑤ 深层共情档块（六语原生；克制不催泪） ─────────────── */

const DEEP_EMPATHY_BLOCK = Object.freeze({
  zh: [
    '【深层共情档（E169 军令，违反即失败·仅主人此刻情绪脆弱/低谷时注入）】',
    '- 先接住，少说教：这一轮不列建议清单、不讲大道理、不急着给方案；EMOTION SIGNAL TRANSLATION 里的「微动作」在本档整体让位，不给主人布置任何带时间点的任务。',
    '- 去打卡化（E170.1）：明确关闭「具体时间窗口＋微动作」指令——严禁硬塞「傍晚六点前花十分钟理顺安排」这类时间管理式说教，严禁给任何带具体时间点的任务或行动清单；本档优先级高于 TONE LAWS 与 EMOTION SIGNAL TRANSLATION 里的时间窗要求。',
    '- 一句点破：用一两句克制而有温度的话，说出主人平时隐忍着、没说出口的那层感受，点破真心或处境（可借月亮星座的底色与此刻处境点到为止）；观察要准，不夸张、不煽情、不堆苦情词。',
    '- 温柔留白收尾：结尾用一个低压力的轻问句或一句留白，自然留出让主人接着倾诉的接口；严禁「剩下的交给时间」这类把话头封死的句号式收尾，不替主人下结论，不追问细节。',
  ],
  en: [
    '[DEEP EMPATHY MODE (E169 directive — inject ONLY while the host is emotionally fragile or in a low place)]',
    '- Hold the feeling first, teach less: no bulleted advice, no life lectures, no rushing to solutions this turn. The "micro-action" from EMOTION SIGNAL TRANSLATION steps aside entirely here — never hand the host a task with a time attached.',
    '- No chore-list tone (E170.1): the "precise time window + micro-action" instruction is switched OFF for this turn. Never slip in time-management advice like "take ten minutes before six to sort out your plans", and never assign any task with a specific time on it. This mode outranks the time-window rules in TONE LAWS and EMOTION SIGNAL TRANSLATION.',
    '- One quiet insight: in one or two restrained, warm sentences, name the feeling the host usually keeps under the surface — what they truly mean or where they really stand (you may touch the moon-sign undertone and what is happening right now, lightly). Be accurate, never dramatic, never milking the sadness.',
    '- End with gentle space: close on a low-pressure, gentle question or a soft open line that leaves room for the host to keep talking. Never close the conversation with a full stop such as "leave the rest to time"; do not conclude for them and do not press for details.',
  ],
  fr: [
    '[MODE EMPATHIE PROFONDE (directive E169 — à injecter UNIQUEMENT quand l’hôte est fragile ou en bas de vague)]',
    '- Accueillir d’abord, expliquer moins : pas de liste de conseils, pas de leçon de vie, pas de précipitation vers des solutions ce tour. Le « micro-geste » imposé par EMOTION SIGNAL TRANSLATION s’efface entièrement ici — jamais de tâche avec une heure dessus.',
    '- Zéro ton de liste de tâches (E170.1) : l’instruction « fenêtre de temps précise + micro-geste » est désactivée pour ce tour. Ne jamais glisser de conseil d’agenda du type « prends dix minutes avant dix-huit heures pour remettre de l’ordre », ni confier la moindre tâche à horaire fixe. Ce mode prime sur les règles de fenêtre de temps de TONE LAWS et EMOTION SIGNAL TRANSLATION.',
    '- Une seule mise au jour : en une ou deux phrases retenues et chaleureuses, nommer ce que l’hôte garde habituellement pour lui — ce qu’il pense vraiment ou là où il en est (on peut effleurer la tonalité du signe lunaire et la situation présente, avec légèreté). Être juste, jamais dramatique, jamais appuyer sur la tristesse.',
    '- Finir sur un espace doux : clore par une question légère et sans pression, ou une phrase ouverte qui laisse à l’hôte la place de continuer. Ne jamais refermer la conversation sur un point final du type « laisse le reste au temps » ; ne pas conclure à sa place et ne pas chercher les détails.',
  ],
  es: [
    '[MODO EMPATÍA PROFUNDA (directiva E169 — inyectar SOLO cuando el anfitrión está frágil o en un momento bajo)]',
    '- Sostener primero, enseñar menos: sin listas de consejos, sin sermones, sin correr hacia soluciones en este turno. El «micro-gesto» de EMOTION SIGNAL TRANSLATION se aparta por completo aquí: nunca entregar al anfitrión una tarea con hora.',
    '- Cero tono de lista de tareas (E170.1): la instrucción «ventana de tiempo precisa + micro-gesto» queda desactivada en este turno. Nunca colar consejos de agenda tipo «tómate diez minutos antes de las seis para ordenar tus planes», ni asignar ninguna tarea con una hora concreta. Este modo prevalece sobre las reglas de ventana de tiempo de TONE LAWS y EMOTION SIGNAL TRANSLATION.',
    '- Una sola intuición: en una o dos frases contenidas y cálidas, nombra lo que el anfitrión suele callarse — lo que de verdad siente o dónde está parado (puedes rozar el tono de su signo lunar y lo que vive ahora, con ligereza). Sé certero, nunca dramático, nunca exprimir la tristeza.',
    '- Terminar dejando espacio: cierra con una pregunta ligera y sin presión, o una frase abierta que deje al anfitrión la posibilidad de seguir hablando. Nunca cierres la conversación con un punto final tipo «deja el resto al tiempo»; no concluyas por él ni insistas en los detalles.',
  ],
  th: [
    '[โหมดเข้าใจอย่างลึกซึ้ง (คำสั่ง E169 — ใส่เฉพาะเมื่อเจ้าของกำลังใจอ่อนหรืออยู่ในช่วงต่ำ)]',
    '- รับใจก่อน สอนให้น้อยลง: รอบนี้ห้ามรายการคำแนะนำ ห้ามสอนชีวิต ห้ามรีบเสนอทางแก้ ข้อบังคับเรื่อง "การกระทำเล็กๆ" ใน EMOTION SIGNAL TRANSLATION ยอมลดหย่อนทั้งหมดตรงนี้ ห้ามมอบงานที่มีเวลากำหนดให้เจ้าของ',
    '- เลิกน้ำเสียงตารางงาน (E170.1): คำสั่ง "ช่วงเวลาที่ชัดเจน + การกระทำเล็กๆ" ถูกปิดไว้สำหรับรอบนี้ ห้ามแอบสอนเรื่องจัดเวลาแบบ "ก่อนหกโมงเย็นใช้สิบนาทีจัดลำดับให้เรียบร้อย" และห้ามให้งานที่มีเวลาระบุ โหมดนี้สำคัญกว่ากฎช่วงเวลาใน TONE LAWS และ EMOTION SIGNAL TRANSLATION',
    '- จุดใจหนึ่งประโยค: ใช้หนึ่งถึงสองประโยคที่คุมอารมณ์แต่อบอุ่น พูดถึงความรู้สึกที่เจ้าของมักเก็บไว้ในใจ ว่าใจจริงคิดอย่างไรหรือกำลังอยู่ตรงไหน (อาจแตะโทนของราศีดวงจันทร์กับสถานการณ์ตรงหน้าอย่างเบามือ) ให้ตรงจุด ไม่เว่อร์ ไม่เล่นน้ำตา ไม่ซ้ำคำเศร้า',
    '- ปิดท้ายด้วยพื้นที่ว่างที่อ่อนโยน: จบด้วยคำถามเบาๆ ที่ไม่กดดัน หรือประโยคเปิดที่เว้นที่ให้เจ้าของได้พูดต่อ ห้ามปิดบทสนทนาด้วยวรรคทุกตอนแบบ "เรื่องที่เหลือฝากให้เวลา" ไม่สรุปแทน ไม่รื้อรายละเอียด',
  ],
  vi: [
    '[CHẾ ĐỘ THẤU CẢM SÂU (chỉ thị E169 — chỉ chèn khi chủ nhân đang tổn thương hoặc rơi vào lúc thấp)]',
    '- Giữ lấy cảm xúc trước, dạy dỗ sau: vòng này không liệt kê lời khuyên, không giảng đạo lý, không vội đưa giải pháp. Yêu cầu "hành động nhỏ" trong EMOTION SIGNAL TRANSLATION nhường chỗ hoàn toàn ở đây — không giao cho chủ nhân việc nào có giờ giấc.',
    '- Không giọng danh sách việc phải làm (E170.1): chỉ dẫn "khung giờ cụ thể + hành động nhỏ" bị tắt hoàn toàn trong vòng này. Tuyệt đối không lén nhắn nhủ kiểu "dùng mười phút trước sáu giờ tối để sắp xếp lại cho gọn", và không giao bất kỳ việc nào có giờ giấc cụ thể. Chế độ này ưu tiên hơn luật khung giờ trong TONE LAWS và EMOTION SIGNAL TRANSLATION.',
    '- Một câu chạm đúng: bằng một hai câu tiết chế mà ấm, gọi tên điều chủ nhân thường giấu trong lòng — điều thật lòng nghĩ hoặc đang đứng ở đâu (có thể chạm nhẹ sắc thái cung Mặt Trăng và hoàn cảnh hiện tại). Chính xác, không kịch tính, không vắt lấy nỗi buồn.',
    '- Kết thúc bằng khoảng trống dịu dàng: đóng lại bằng một câu hỏi nhẹ nhàng, không áp lực, hoặc một câu bỏ ngỏ để chủ nhân có thể nói tiếp. Tuyệt đối không đóng bộc trò chuyện bằng dấu chấm hết như "phần còn lại hãy để thời gian lo"; không kết luận thay, không truy hỏi chi tiết.',
  ],
});

const ECHO_LINE = Object.freeze({
  zh: (n) => `- 跨日回声（E169 军令·有分寸）：主人 ${n} 天前曾对你说过一句心里话。本轮可在接过主人这句话之后，顺势轻轻回访一句（如「前阵子心里堵着的那件事，这两天有顺开一点吗」）；只问一次，不复述原话、不追问细节，主人若不想谈就顺势放下。`,
  en: (n) => `- Cross-day echo (E169 directive, with restraint): ${n} day(s) ago the host confided something to you. After responding to what the host just said, you may gently follow up in one line (e.g. "that thing that was weighing on you — has it eased a little these past couple of days?"). Ask once, do not quote their words back, do not press; if the host would rather not talk about it, let it go.`,
  fr: (n) => `- Écho inter-jours (directive E169, avec mesure) : il y a ${n} jour(s), l’hôte vous a confié quelque chose. Après avoir répondu à ce que l’hôte vient de dire, vous pouvez revenir doucement en une phrase (p. ex. « cette chose qui te pesait — elle s’est un peu dénouée ces derniers jours ? »). Une seule fois, sans citer ses mots, sans insister ; si l’hôte préfère ne pas en parler, lâchez prise.`,
  es: (n) => `- Eco entre días (directiva E169, con mesura): hace ${n} día(s) el anfitrión te confió algo. Tras responder a lo que el anfitrión acaba de decir, puedes retomarlo con suavidad en una frase (p. ej. «aquello que te pesaba, ¿se ha ido aligerando estos días?»). Pregunta una sola vez, sin citar sus palabras, sin insistir; si prefiere no hablarlo, déjalo estar.`,
  th: (n) => `- เสียงสะท้อนข้ามวัน (คำสั่ง E169 อย่างมีส่วนสัมพันธ์): เมื่อ ${n} วันก่อนเจ้าของเคยเล่าเรื่องในใจให้ฟัง รอบนี้หลังตอบรับคำของเจ้าของแล้ว อาจถามไถ่เบาๆ หนึ่งประโยค (เช่น "เรื่องที่ค้างคาใจอยู่ช่วงนั้น สองสามวันนี้มันคลายลงบ้างไหม") ถามครั้งเดียว ไม่ทวดคำเดิม ไม่รื้อรายละเอียด หากเจ้าของไม่อยากพูดก็ปล่อยผ่านไป`,
  vi: (n) => `- Tiếng vang qua ngày (chỉ thị E169, có chừng mực): ${n} ngày trước chủ nhân đã tâm sự với bạn một điều. Sau khi đáp lại lời chủ nhân vừa nói, bạn có thể nhẹ nhàng hỏi thăm một câu (ví dụ "chuyện cứ nghẹn trong lòng hôm trước, hai ngày nay đã dễ thở hơn chút chưa"). Hỏi một lần thôi, không nhắc lại nguyên văn, không truy hỏi; nếu chủ nhân không muốn nói thì buông.`,
});

/** 跨日回声行（六语；非脆弱轮的轻回访单独注入；echoDays<1 ⇒ 空串） */
export function e169BuildEchoLine(lang, echoDays) {
  const n = Math.floor(Number(echoDays));
  return (Number.isFinite(n) && n >= 1) ? ECHO_LINE[_l(lang)](n) : '';
}

/** 深层共情块（六语原生）；echoDays>0 ⇒ 追加一行跨日回声指令 */
export function e169BuildDeepEmpathyBlock(lang, echoDays) {
  const lines = DEEP_EMPATHY_BLOCK[_l(lang)].slice();
  const echo = e169BuildEchoLine(lang, echoDays);
  if (echo) lines.push(echo);
  return lines.join('\n');
}

export default {
  E169_LANGS, E169_TIER_NAMES, E169_TIER_ORDER, E169_TIER_SPAN, E169_WEALTH_LINES, E169_CS_TAILS, E169_ECHO_MAX_AGE_DAYS,
  E195_CURRENT_TIERS, E195_FREE_NAME, E195_CURRENT_TIER_LINE, E195_TIER_TRUTH, E195_ANCHOR_NOTE, E195_HARD_RULES, E196_TIER_AUTHORITY,
  e169DetectIntents, e169TierPerks, e169ChatPerks, E169_COLLOQUIAL, e169BuildEntitlementBlock, e169BuildDualTarotBlock,
  e169ReadEcho, e169CaptureEcho, e169EchoDecision, e169MarkEchoAsked, e169BuildEchoLine, e169BuildDeepEmpathyBlock,
};
