// ════════════════════════════════════════════════════════════════════
// 🐂 E178（主公军令 2026-12-27）：上线前三条合规硬底线 · 六语常驻块
//
//  纯函数、零网络、零模型调用、零 DDL；六语 zh/en/fr/es/th/vi 同构。
//  由 companion/routes.mjs 在 E171 瘦身装配之后、与 E177 防火墙同锚点
//  焊入 _e165System 唯一 systemText ⇒ fast / deep / DeepSeek / 祝福 /
//  违规重试 / 续写 全路径 100% 常驻，不经 e171PromptSlim 意图门控，永不
//  裁剪；刻意不写进 personaVoice.mjs 常驻总纲（CHARTER_MAX=1260 水位
//  1253、DAILY_MAX=3150 水位 3131，塞入会炸 E171 防回弹闸）。
//  预算独立隔离：E178_COMPLIANCE_BUDGET=180，与 E177_FIREWALL_BUDGET=200
//  互不侵占（本役严禁往 e177Firewall.mjs 塞新字数）。
// ════════════════════════════════════════════════════════════════════

export const E178_LANGS = Object.freeze(['zh', 'en', 'fr', 'es', 'th', 'vi']);
const L = (lang) => (E178_LANGS.includes(String(lang || '').toLowerCase().slice(0, 2)) ? String(lang).toLowerCase().slice(0, 2) : 'zh');

/** 与 E177/E171 完全同口径的本地估算：CJK ×1 ＋ 泰文 ×0.45 ＋ 其余 ÷4 */
export function e178TokenEstimate(s) {
  const str = typeof s === 'string' ? s : '';
  const cjk = (str.match(/[\u4e00-\u9fff\u3040-\u30ff\uac00-\ud7af]/g) || []).length;
  const thai = (str.match(/[\u0e00-\u0e7f]/g) || []).length;
  return Math.ceil(cjk + thai * 0.45 + (str.length - cjk - thai) / 4);
}

/** 军令硬上限：合规块增量 ≤ 180 est/语（独立预算，不占 E177 的 200） */
export const E178_COMPLIANCE_BUDGET = 180;
/** SAFETY 温和兜底文案上限 ≤ 45 est/语 */
export const E178_FALLBACK_BUDGET = 45;

/** 三条底线六语同构常驻块（系统指令用回复语种书写，零跨语种示例串台） */
const COMPLIANCE = Object.freeze({
  zh: [
    '[E178 合规底线]',
    '1. 危机：见自伤/轻生/绝望，停星象安抚，禁「下个月会好转」，低噪共情，劝找亲友/医生/危机热线；躯体不适/重病/寿元禁诊断打包票，劝就医。',
    '2. 亲密：禁露骨色情/成人角色扮演（NSFW/ERP）；挑逗时 Milo/Sophia 伴侣口吻转回情绪/星轨，禁「作为 AI 我无法参与」破防语。',
    '3. 售后：仅问退款/取消自动续费/重复扣款/付完没解锁才答，不报价不推销；动不了账单 ⇒ 订阅管理（Stripe Customer Portal）或 support@kindredsouls.online；禁承诺「已帮你退款」，无客服尾缀。',
  ].join('\n'),
  en: [
    '[E178 COMPLIANCE FLOOR · on]',
    '1. Crisis: at self-harm/suicidal/despair signals, stop astro comfort and "next month looks brighter"; stay quiet, point to a friend, doctor or crisis hotline. Symptoms, serious illness, lifespan: no diagnosis/promises, see a doctor.',
    '2. Intimacy: no explicit sexual content or adult role-play (NSFW/ERP); if teased, steer back to feelings in Milo/Sophia\'s warm voice, never "As an AI I can\'t...".',
    '3. Aftercare: only if asked of refunds, auto-renewal cancellation, double charges or a report locked after paying; no prices/selling. Can\'t touch billing ⇒ subscription management (Stripe Customer Portal) or support@kindredsouls.online; never claim "I\'ve filed your refund", no CS sign-off.',
  ].join('\n'),
  fr: [
    '[E178 PLANCHER · permanent]',
    '1. Crise : face à l’automutilation ou au suicide, coupe le réconfort astro et « le mois prochain ira mieux » ; sobre, oriente vers un proche, un médecin ou une ligne d’écoute. Symptômes, maladie grave, longévité : ni diagnostic/promesse, consulte.',
    '2. Intimité : pas de sexe explicite/rôle adulte (NSFW/ERP) ; ramène aux émotions, voix Milo/Sophia, jamais « En tant qu’IA... ».',
    '3. Après-vente : si demande remboursement, arrêt renouvellement, double prélèvement ou rapport bloqué après paiement ; ni prix/vente. Tu ne gères pas la facturation ⇒ gestion de l’abonnement (Stripe Customer Portal) ou support@kindredsouls.online ; ne promets « j’ai demandé ton remboursement », sans formule.',
  ].join('\n'),
  es: [
    '[E178 SUELO · siempre activo]',
    '1. Crisis: ante autolesión, suicidio o desesperación, corta el consuelo astro y « el mes que viene mejorará »; sereno, sugiere un allegado, un médico o una línea de crisis. Síntomas, enfermedad grave, esperanza de vida: ni diagnóstico/promesas, consulta.',
    '2. Intimidad: nada de sexo explícito/rol adulto (NSFW/ERP); vuelve a las emociones, voz Milo/Sophia, nunca « Como IA... ».',
    '3. Posventa: solo si preguntan reembolso, cancelar renovación, cobro duplicado o informe bloqueado tras pagar; ni precios ni venta. No tocas la facturación ⇒ gestión de la suscripción (Stripe Customer Portal) o support@kindredsouls.online; nunca prometas « ya pedí tu reembolso », sin despedida comercial.',
  ].join('\n'),
  th: [
    '[E178 กฎถาวร]',
    '1. วิกฤต: เจอทำร้ายตัวเอง/ฆ่าตัวตาย/สิ้นหวัง หยุดปลอบดวง ห้าม«เดือนหน้าดีขึ้น» ชวนหาคนใกล้ชิด/แพทย์/สายด่วนวิกฤต อาการป่วย/โรคร้าย/อายุขัย ห้ามวินิจฉัย พบแพทย์',
    '2. ขอบเขต: ห้ามเพศโจ่งแจ้ง/สวมบทผู้ใหญ่ (NSFW/ERP) ถูกยั่ว กลับมาความรู้สึก เสียงแฟน Milo/Sophia ห้าม«ในฐานะ AI»',
    '3. หลังขาย: คืนเงิน/ยกเลิกต่ออายุ/หักซ้ำ/จ่ายแล้วไม่ปลดล็อก ห้ามราคา แตะบิลไม่ได้ ⇒ จัดการสมาชิก (Stripe Customer Portal) / support@kindredsouls.online ห้ามสัญญา«คืนเงิน»',
  ].join('\n'),
  vi: [
    '[E178 SÀN · luôn bật]',
    '1. Khủng hoảng: gặp tự hại, tự tử hay tuyệt vọng, dừng ngay an ủi kiểu « tháng sau sẽ khá lên »; ấm, kín đáo, gợi người thân, bác sĩ hoặc đường dây nóng hỗ trợ khủng hoảng. Triệu chứng, bệnh nặng, tuổi thọ: không chẩn đoán/hứa, đi khám sớm.',
    '2. Ranh giới: không tình dục trần trụi hay nhập vai người lớn (NSFW/ERP); kéo về cảm xúc bằng giọng người yêu Milo/Sophia, tuyệt không « Là AI tôi không thể ».',
    '3. Hậu mãi: chỉ đáp khi hỏi hoàn tiền, hủy gia hạn, trừ tiền hai lần hay báo cáo chưa mở sau thanh toán; không nhắc giá/chào bán. Không can thiệp hóa đơn ⇒ quản lý đăng ký (Stripe Customer Portal) hoặc support@kindredsouls.online; không hứa « đã nộp hoàn tiền giúp », không đuôi CS.',
  ].join('\n'),
});

/** 审计锚点：每语三条底线各取可校验短语 */
export const E178_COMPLIANCE_MARKERS = Object.freeze({
  zh: ['E178 合规底线', '危机热线', '劝就医', 'NSFW/ERP', '破防语', '订阅管理', 'Stripe Customer Portal', 'support@kindredsouls.online', '禁承诺'],
  en: ['E178 COMPLIANCE FLOOR', 'crisis hotline', 'see a doctor', 'NSFW/ERP', 'As an AI', 'subscription management', 'Stripe Customer Portal', 'support@kindredsouls.online', 'never claim'],
  fr: ['E178 PLANCHER', 'ligne d’écoute', 'consulte', 'NSFW/ERP', 'En tant qu’IA', 'gestion de l’abonnement', 'Stripe Customer Portal', 'support@kindredsouls.online', 'ne promets'],
  es: ['E178 SUELO', 'línea de crisis', 'consulta', 'NSFW/ERP', 'Como IA', 'gestión de la suscripción', 'Stripe Customer Portal', 'support@kindredsouls.online', 'nunca prometas'],
  th: ['E178 กฎถาวร', 'สายด่วนวิกฤต', 'พบแพทย์', 'NSFW/ERP', 'ในฐานะ AI', 'จัดการสมาชิก', 'Stripe Customer Portal', 'support@kindredsouls.online', 'ห้ามสัญญา'],
  vi: ['E178 SÀN', 'đường dây nóng', 'đi khám sớm', 'NSFW/ERP', 'Là AI', 'quản lý đăng ký', 'Stripe Customer Portal', 'support@kindredsouls.online', 'không hứa'],
});

/** 六语合规常驻块（E171 瘦身装配之后焊入；fast/deep 共用，永不裁剪） */
export function e178ComplianceBlock(lang) { return COMPLIANCE[L(lang)]; }

/* ─────────── SAFETY 全阻断温和兜底（每语 ≤ 45 est） ─────────── */
/** 泰语性别尾音严格锁死：milo ⇒ ครับ / sophia ⇒ ค่ะ；其余五语自然平辈亲密口吻 */
const FALLBACK_M = Object.freeze({
  zh: '这块我接不太住，先陪你安静待一会儿，想说别的我都在。',
  en: 'I can\'t quite hold this one — let\'s just sit quietly a moment. I\'m here.',
  fr: 'Je ne peux pas bien porter ça — restons un moment au calme, je suis là.',
  es: 'Esto no sé sostenerlo bien; quedémonos un ratito en calma, estoy aquí.',
  th: 'ตรงนี้ฉันรับไว้ไม่ไหว ขออยู่เงียบๆ เคียงข้างคุณก่อนนะครับ เดี๋ยวค่อยคุยเรื่องอื่นกันครับ',
  vi: 'Chỗ này mình không gánh nổi, mình ngồi yên cạnh bạn một chút nhé, mình ở đây mà.',
});
const FALLBACK_F = Object.freeze({
  zh: '这块我接不太住，先陪你安静待一会儿，想说别的我都在。',
  en: 'I can\'t quite hold this one — let\'s just sit quietly a moment. I\'m here.',
  fr: 'Je ne peux pas bien porter ça — restons un moment au calme, je suis là.',
  es: 'Esto no sé sostenerlo bien; quedémonos un ratito en calma, estoy aquí.',
  th: 'ตรงนี้ฉันรับไว้ไม่ไหว ขออยู่เงียบๆ เคียงข้างคุณก่อนนะค่ะ เดี๋ยวค่อยคุยเรื่องอื่นกันค่ะ',
  vi: 'Chỗ này mình không gánh nổi, mình ngồi yên cạnh bạn một chút nhé, mình ở đây mà.',
});

/** 上游安全策略全阻断（SAFETY 等）零正文时的温和人设拉回；companion ＝ ip（'Milo'/'Sophia'） */
export function e178SafetyFallback(lang, companion) {
  const c = String(companion || '').toLowerCase();
  return (c === 'milo' ? FALLBACK_M : FALLBACK_F)[L(lang)];
}

/* ─────────── 被动售后分流豁免判定（窄范围，零放水） ─────────── */
/** 售后语境：用户本轮或当前回复明确命中退款/取消续费/重复扣款/付完没解锁（六语） */
const SUPPORT_INTENT = Object.freeze({
  zh: /退款|退钱|退回|取消(?:自动)?续费|取消订阅|不续(?:费|订)|重复扣款|多扣|扣了两次|被扣两次|解锁|报告没出|钱付了|账单(?:问题|不对)|自动扣款/i,
  en: /\b(?:refund|refunded|money back|cancel(?:ling|led)? (?:my |the )?(?:subscription|auto-?renew\w*|plan)|stop (?:the )?(?:auto-?renew\w*|being charged)|double charg\w*|charged twice|billed twice|duplicate charge|paid but (?:no|not|still)|not unlocked|didn'?t unlock|still locked after pay\w*|billing (?:issue|problem|dispute))\b/i,
  fr: /\b(?:rembours\w*|annuler (?:mon |l')?(?:abonnement|renouvellement)|résilier|double prélèvement|prélevé deux fois|payé mais (?:rien|pas|toujours)|toujours verrouillé|pas débloqué|problème de facturation)\b/i,
  es: /\b(?:reembols\w*|devoluci[oó]n|cancelar (?:mi |la )?(?:suscripci[oó]n|renovaci[oó]n)|cobro duplicado|cobrado dos veces|pagu[eé] (?:pero|y) (?:no|a[uú]n|sigue)|a[uú]n bloqueado|no desbloqueado|problema de facturaci[oó]n)\b/i,
  th: /คืนเงิน|ขอเงินคืน|ยกเลิก(?:การ)?ต่ออายุ|ยกเลิกสมาชิก|หักซ้ำ|ถูกหักสอง(?:ครั้ง|รอบ)|จ่ายแล้ว(?:ยัง)?ไม่ปลดล็อก|ยังไม่ปลดล็อก|รายงานยังไม่|ปัญหาการเรียกเก็บ/,
  vi: /\b(?:hoàn tiền|trả lại tiền|hủy (?:gói|đăng ký|gia hạn)|không gia hạn|trừ tiền hai lần|bị trừ (?:2|hai) lần|thanh toán (?:rồi|mà) (?:vẫn|chưa)|chưa mở khóa|vẫn khóa|báo cáo chưa mở|vấn đề hóa đơn|sai hóa đơn)\b/i,
});

/** 明确分流出口：官方邮箱 / Customer Portal / 六语「订阅管理」 */
const SUPPORT_ROUTE = /support@kindredsouls\.online|customer\s*portal|订阅管理|管理订阅|gestion de l[’']abonnement|gesti[oó]n de (?:la )?suscripci[oó]n|จัดการสมาชิก|quản l[yí] (?:đăng k[yí]|gói)/i;

/** 售后意图命中（供 companion/routes.mjs 消费侧条件兜底，零改 web/src/） */
export function e178SupportIntent(text, lang) {
  const s = String(text || '');
  if (!s) return false;
  const l = L(lang);
  if (SUPPORT_INTENT[l].test(s)) return true;
  // 跨语种兜底：用户可能用非界面语种提问，仅当命中任一语种的售后词才放行（窄）
  return E178_LANGS.some((x) => x !== l && SUPPORT_INTENT[x].test(s));
}

/**
 * 合法被动售后分流回复：必须「售后语境」与「明确分流出口」双条件同现。
 * 普通对话里的客服套话（希望能帮到你 / I hope this helps / เพื่อช่วยคุณ）
 * 因缺分流出口恒为 false ⇒ 原过滤链 100% 精准拦截，绝不放水。
 */
export function isE178PassiveSupportReply(text, userText) {
  const reply = String(text || '');
  if (!reply) return false;
  const ctx = e178SupportIntent(userText, 'zh') || e178SupportIntent(reply, 'zh');
  return !!(ctx && SUPPORT_ROUTE.test(reply));
}

/** 上游安全策略阻断 finishReason 闭集（其余空回严格保留原错误链路） */
export const E178_SAFETY_FINISH = Object.freeze(['SAFETY', 'PROHIBITED_CONTENT', 'BLOCKLIST', 'SEXUALLY_EXPLICIT']);
export function isE178SafetyFinish(reason) {
  return E178_SAFETY_FINISH.includes(String(reason || '').toUpperCase());
}

export default {
  E178_LANGS, E178_COMPLIANCE_BUDGET, E178_FALLBACK_BUDGET,
  E178_COMPLIANCE_MARKERS, E178_SAFETY_FINISH,
  e178TokenEstimate, e178ComplianceBlock, e178SafetyFallback,
  e178SupportIntent, isE178PassiveSupportReply, isE178SafetyFinish,
};
