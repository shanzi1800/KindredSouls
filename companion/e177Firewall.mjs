// ════════════════════════════════════════════════════════════════════
// 🐂 E177（主公军令 2026-12-27）：对话「零脑补事实防火墙」＋ 活体记忆隔离边界
//
//  病根（产线实测）：用户说「一会儿出发给岳母烧香，今天是她的祭日」，
//  回复出现「你陪着她一起去」「路上慢点开车」——虚构未提及同行人 ＋
//  裸代词「她」与已故岳母指代撞车 ＋ 脑补未提及交通方式。
//
//  本模块：纯函数、零网络、零模型调用、零 DDL；六语 zh/en/fr/es/th/vi
//  同构。由 companion/routes.mjs 在 E171 瘦身装配之后、_e165System 最终
//  收口处焊入 ⇒ fast / deep / DeepSeek / 祝福 / 重试全路径 100% 常驻，
//  且不经 e171PromptSlim 意图门控，永不被瘦身裁剪（E171 预算闸零回弹）。
//  刻意不写入 personaVoice.mjs 常驻总纲：其 CHARTER_MAX=1260 当前水位
//  1253、DAILY_MAX=3150 当前 3131，塞入会直接炸 E171 防回弹闸。
// ════════════════════════════════════════════════════════════════════

export const E177_LANGS = Object.freeze(['zh', 'en', 'fr', 'es', 'th', 'vi']);
const L = (lang) => (E177_LANGS.includes(String(lang || '').toLowerCase().slice(0, 2)) ? String(lang).toLowerCase().slice(0, 2) : 'zh');

/** 与 E171 完全同口径的本地估算：CJK ×1 ＋ 泰文 ×0.45 ＋ 其余 ÷4 */
export function e177TokenEstimate(s) {
  const str = typeof s === 'string' ? s : '';
  const cjk = (str.match(/[\u4e00-\u9fff\u3040-\u30ff\uac00-\ud7af]/g) || []).length;
  const thai = (str.match(/[\u0e00-\u0e7f]/g) || []).length;
  return Math.ceil(cjk + thai * 0.45 + (str.length - cjk - thai) / 4);
}

/** 军令硬上限：防火墙增量 ≤ 200 tokens（审计留 250 tokens 校验余量） */
export const E177_FIREWALL_BUDGET = 200;

/** 4 条不可妥协铁律（六语同构；系统指令用回复语种书写，零跨语种示例串台） */
const FIREWALL = Object.freeze({
  zh: [
    '[FACT & PRONOUN INTEGRITY FIREWALL (E177 · 违反即失败 · 常驻不可裁)]',
    '1. 零脑补：只认用户本轮明说的事实。未提同行人 ⇒ 禁「陪他/她去」；未提交通 ⇒ 禁「开车/打车/路上慢点开」，只说「路上注意安全」；未提职业或婚恋 ⇒ 禁默认「老板/上班/另一半」。',
    '2. 禁裸代词：祭日、逝者、病痛、多亲属语境禁裸「他/她」，须直呼称谓或围绕用户本人。',
    '3. 记忆边界：历史人物旧事仅静默背景；本轮未提 ⇒ 禁无主语顺接、禁假定在场。',
    '4. 肃穆克制：沉重语境收起热络建议与套话，克制、真诚、低噪、不越界。',
  ].join('\n'),
  en: [
    '[FACT & PRONOUN INTEGRITY FIREWALL (E177 · violation = failure · always-on)]',
    '1. Zero unstated assumptions: only facts stated this turn count. No companion => never "go with him/her/family"; no transport => never "drive / take a cab", say "safe travels" only; no job or relationship stated => never assume "your boss / partner".',
    '2. No ambiguous bare pronouns: in memorial, loss, illness or multi-relative contexts, avoid bare "he/she/they"; name the person or speak about the user.',
    '3. Memory boundary: past people and events are silent background; if not raised this turn, never splice them in without a subject or assume they are present.',
    '4. Solemn restraint: for memorial days, mourning or serious illness, drop eager tips and stock phrases; stay restrained, sincere, quiet, non-intrusive.',
  ].join('\n'),
  fr: [
    '[FACT & PRONOUN INTEGRITY FIREWALL (E177 · violation = échec · permanent)]',
    '1. Zero unstated assumptions : seuls les faits dits ce tour comptent. Aucun compagnon => jamais « avec lui/elle/famille » ; aucun transport => jamais « conduis / taxi », seulement « bon trajet » ; ni métier ni couple => jamais « ton patron / partenaire ».',
    '2. No ambiguous bare pronouns : commémoration, deuil, maladie, parentèle multiple => éviter « il/elle/ils » nus ; nommer ou parler de l’utilisateur.',
    '3. Memory boundary : personnes et faits passés = arrière-plan silencieux ; sans mention ce tour, jamais greffer sans sujet ni supposer la présence.',
    '4. Solemn restraint : anniversaire de décès, deuil, maladie grave => renoncer conseils empressés et formules faites ; sobre, sincère, discret.',
  ].join('\n'),
  es: [
    '[FACT & PRONOUN INTEGRITY FIREWALL (E177 · violación = fallo · siempre activo)]',
    '1. Zero unstated assumptions: solo cuentan los hechos dichos este turno. Sin acompañante => nunca « ve con él/ella/familia » ; sin transporte => nunca « conduce / taxi », solo « buen viaje » ; sin oficio ni pareja => nunca « tu jefe / pareja ».',
    '2. No ambiguous bare pronouns: conmemoración, duelo, enfermedad o varios familiares => evitar « él/ella/ellos » desnudos ; nombrar o hablar del usuario.',
    '3. Memory boundary: personas y hechos pasados = trasfondo silencioso ; sin mención este turno, nunca incorporar sin sujeto ni suponer presencia.',
    '4. Solemn restraint: aniversario de fallecimiento, duelo o enfermedad grave => dejar consejos efusivos y frases hechas ; sobrio, sincero, discreto.',
  ].join('\n'),
  th: [
    '[FACT & PRONOUN INTEGRITY FIREWALL (E177)]',
    '1. Zero Unstated Assumptions: ใช้เฉพาะข้อเท็จจริงที่พูดรอบนี้ ไม่บอกผู้ร่วมทาง⇒ห้าม«ไปกับเขา/เธอ/ครอบครัว» ไม่บอกพาหนะ⇒ห้าม«ขับรถ/แท็กซี่» ให้«เดินทางปลอดภัย» ไม่บอกอาชีพ/คู่รัก⇒ห้ามเดา«เจ้านาย/คนรัก»',
    '2. No Ambiguous Bare Pronouns: วันรำลึก/ผู้ล่วงลับ/เจ็บป่วย/ญาติหลายคน ห้าม«เขา/เธอ»ลอยๆ ให้เรียกชื่อหรือพูดถึงผู้ใช้',
    '3. Memory Boundary: คน/เรื่องในอดีตเป็นฉากหลังเงียบๆ ไม่เอ่ยรอบนี้⇒ห้ามต่อไม่มีประธาน ห้ามเดาอยู่ข้างๆ',
    '4. Solemn Restraint: บริบทเศร้าๆ ลดคำแนะนำร่าเริง คงสงบ',
  ].join('\n'),
  vi: [
    '[FACT & PRONOUN INTEGRITY FIREWALL (E177 · vi phạm = lỗi · luôn bật)]',
    '1. Zero unstated assumptions: chỉ sự thật nói rõ lượt này. Không nhắc người đi cùng => không « đi cùng anh ấy/cô ấy/gia đình » ; không nhắc phương tiện => không « lái xe / taxi », chỉ « đi an toàn » ; không nói nghề hay người ấy => không mặc định « sếp / người ấy ».',
    '2. No ambiguous bare pronouns: ngày giỗ, mất mát, bệnh tật, nhiều người thân => tránh « anh ấy/cô ấy/họ » trần ; gọi rõ hoặc nói về người dùng.',
    '3. Memory boundary: người và chuyện quá khứ = nền lặng lẽ ; không nhắc lượt này, tuyệt đối không ghép thiếu chủ ngữ hay giả định có mặt.',
    '4. Solemn restraint: ngày giỗ, tang lễ, bệnh hiểm nghèo => bỏ lời khuyên rộn rã và khuôn sáo ; điềm tĩnh, chân thành, kín đáo.',
  ].join('\n'),
});

/** 活体记忆隔离边界头标（六语同构；标出历史 ≠ 在场、时间戳按过去理解） */
const MEMORY_BOUNDARY = Object.freeze({
  zh: '【历史记忆边界（E177 · 仅背景，非本轮事实）】以下仅为过往历史记忆背景，不是本轮必然在场的人物或正在发生的事；除非用户本轮主动提及，禁止默认带入当前场景或用无主语代词指代。带日期/相对时间标签的旧事按标签理解为过去，绝不当作今天。',
  en: '[HISTORICAL MEMORY BOUNDARY (E177 · background only, not this turn\'s facts)] The following is past-memory background only — not people necessarily present or events happening now. Unless the user brings them up this turn, never carry them into the current scene or refer to them with subjectless pronouns. Entries with date or relative-time tags are in the past, never today.',
  fr: '[LIMITE DE MÉMOIRE HISTORIQUE (E177 · arrière-plan seul, non faits du tour)] Ce qui suit n’est qu’un arrière-plan de souvenirs passés — ni personnes forcément présentes, ni événements en cours. Sans mention explicite ce tour, jamais les transporter dans la scène présente ni les désigner par des pronoms sans sujet. Les entrées avec date ou repère temporel appartiennent au passé, jamais à aujourd’hui.',
  es: '[LÍMITE DE MEMORIA HISTÓRICA (E177 · solo trasfondo, no hechos de este turno)] Lo siguiente es únicamente trasfondo de recuerdos pasados, no personas necesariamente presentes ni hechos que ocurran ahora. Si el usuario no los menciona este turno, nunca llevarlos a la escena actual ni referirlos con pronombres sin sujeto. Las entradas con fecha o marca temporal relativa son del pasado, nunca de hoy.',
  th: '[ขอบเขตความทรงจำอดีต (E177 · เป็นฉากหลังเท่านั้น ไม่ใช่ข้อเท็จจริงรอบนี้)] ข้างล่างเป็นเพียงฉากหลังจากความทรงจำอดีต ไม่ใช่บุคคลที่อยู่ในฉากเสมอไปหรือเหตุการณ์ที่กำลังเกิด ถ้าผู้ใช้ไม่ได้เอ่ยในรอบนี้ ห้ามนำเข้าสถานการณ์ปัจจุบันหรือใช้สรรพนามไร้ประธาน รายการที่มีป้ายวันที่หรือเวลาสัมพัทธ์ให้เข้าใจว่าเป็นอดีต ห้ามตีความเป็นวันนี้',
  vi: '[RANH GIỚI KÝ ỨC QUÁ KHỨ (E177 · chỉ là nền, không phải sự thật lượt này)] Phần dưới chỉ là nền từ ký ức quá khứ, không phải người nhất thiết có mặt hay chuyện đang xảy ra. Nếu người dùng không nhắc trong lượt này, tuyệt đối không đưa vào cảnh hiện tại hay dùng đại từ thiếu chủ ngữ. Mục có nhãn ngày hoặc thời gian tương đối thuộc về quá khứ, không phải hôm nay.',
});

/** 审计锚点：每语防火墙核心规则标记（4 条铁律各取一个可校验短语） */
export const E177_FIREWALL_MARKERS = Object.freeze({
  zh: ['FACT & PRONOUN INTEGRITY FIREWALL', '零脑补', '禁裸代词', '记忆边界', '肃穆克制', '路上注意安全'],
  en: ['FACT & PRONOUN INTEGRITY FIREWALL', 'Zero unstated assumptions', 'No ambiguous bare pronouns', 'Memory boundary', 'Solemn restraint', 'safe travels'],
  fr: ['FACT & PRONOUN INTEGRITY FIREWALL', 'Zero unstated assumptions', 'No ambiguous bare pronouns', 'Memory boundary', 'Solemn restraint', 'bon trajet'],
  es: ['FACT & PRONOUN INTEGRITY FIREWALL', 'Zero unstated assumptions', 'No ambiguous bare pronouns', 'Memory boundary', 'Solemn restraint', 'buen viaje'],
  th: ['FACT & PRONOUN INTEGRITY FIREWALL', 'Zero Unstated Assumptions', 'No Ambiguous Bare Pronouns', 'Memory Boundary', 'Solemn Restraint', 'เดินทางปลอดภัย'],
  vi: ['FACT & PRONOUN INTEGRITY FIREWALL', 'Zero unstated assumptions', 'No ambiguous bare pronouns', 'Memory boundary', 'Solemn restraint', 'đi an toàn'],
});

/** 审计锚点：每语记忆隔离边界头标关键词 */
export const E177_MEMORY_MARKERS = Object.freeze({
  zh: ['历史记忆边界', '仅背景', '非本轮事实', '绝不当作今天'],
  en: ['HISTORICAL MEMORY BOUNDARY', 'background only', 'never today'],
  fr: ['LIMITE DE MÉMOIRE HISTORIQUE', 'arrière-plan seul', 'jamais à aujourd'],
  es: ['LÍMITE DE MEMORIA HISTÓRICA', 'solo trasfondo', 'nunca de hoy'],
  th: ['ขอบเขตความทรงจำอดีต', 'เป็นฉากหลังเท่านั้น', 'ห้ามตีความเป็นวันนี้'],
  vi: ['RANH GIỚI KÝ ỨC QUÁ KHỨ', 'chỉ là nền', 'không phải hôm nay'],
});

/** 六语防火墙块（E171 瘦身装配之后焊入；fast/deep 共用，永不裁剪） */
export function e177FirewallBlock(lang) { return FIREWALL[L(lang)]; }

/** 六语记忆隔离边界头标（贴在活体记忆块之前，零额外查库） */
export function e177MemoryBoundaryBlock(lang) { return MEMORY_BOUNDARY[L(lang)]; }

/** 把历史记忆块包上隔离头标（routes 侧同款拼接，纯函数、幂等——已带头标则原样返回） */
export function e177WrapMemory(memoryBlock, lang) {
  const m = typeof memoryBlock === 'string' ? memoryBlock.trim() : '';
  if (!m) return '';
  const boundary = e177MemoryBoundaryBlock(lang);
  if (m.startsWith(boundary)) return m;
  return `${boundary}\n${m}`;
}

export default {
  E177_LANGS, E177_FIREWALL_BUDGET, E177_FIREWALL_MARKERS, E177_MEMORY_MARKERS,
  e177TokenEstimate, e177FirewallBlock, e177MemoryBoundaryBlock, e177WrapMemory,
};
