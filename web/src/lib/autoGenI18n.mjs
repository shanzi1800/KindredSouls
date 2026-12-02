/**
 * autoGenI18n.mjs — 🤝 E161-刀五（主公军令 2026-12-02）：全站支付回跳「零点击自动生成」加载/重试/失败字典
 *   覆盖：财富密码 WealthReportPage ＋ 缘分密码 /result 三场景（单次深报 / 月报 / 年报 / 今日塔罗）。
 *   · 词条＝军令原文逐字六语（zh/en/fr/es/th/vi），严禁机翻；键名即军令 Key（auto_gen_*）。
 *   · 内联字典零键数扰动（沿 E156 resonanceI18n.mjs 先例：不动 astro_terms_dict.json / i18n 基线 142）。
 *   · 纯 JS 形制（零 TS 语法；类型面见 autoGenI18n.d.mts）——沿 resonanceI18n.mjs 先例。
 *   · 纯逻辑核纪律：零 DOM / 零 React / 零网络 —— 前后端与闸门皆可直接消费。
 *   · 泰语消费方须以 `html[lang="th"]` 惯例挂 overflow-wrap:anywhere; line-height:1.55（全局规则已在 App.css）。
 */

export const AUTO_GEN_KEYS = Object.freeze(['auto_gen_wealth', 'auto_gen_resonance', 'auto_gen_tarot', 'auto_gen_retry_btn', 'auto_gen_error_hint']);
export const AUTO_GEN_LANGS = Object.freeze(['zh', 'en', 'fr', 'es', 'th', 'vi']);

export const AUTO_GEN_I18N = Object.freeze({
  auto_gen_wealth: {
    zh: '正在校准你的先天财库坐标…',
    en: 'Calibrating your natal wealth coordinates…',
    fr: 'Calibrage de vos coordonnées de prospérité natale…',
    es: 'Calibrando tus coordenadas de prosperidad natal…',
    th: 'กำลังปรับพิกัดคลังสมบัติพื้นดวงของคุณ…',
    vi: 'Đang hiệu chỉnh tọa độ kho tài lộc bẩm sinh của bạn…',
  },
  auto_gen_resonance: {
    zh: '正在校准你们的专属关系坐标…',
    en: 'Calibrating your bespoke relationship coordinates…',
    fr: 'Calibrage de vos coordonnées relationnelles dédiées…',
    es: 'Calibrando las coordenadas de tu vínculo…',
    th: 'กำลังปรับพิกัดความสัมพันธ์เฉพาะตัวของคุณ…',
    vi: 'Đang hiệu chỉnh tọa độ nhân duyên dành riêng cho hai bạn…',
  },
  auto_gen_tarot: {
    zh: '正在为你翻开今日双人塔罗启示…',
    en: "Drawing today's shared tarot insight…",
    fr: 'Tirage de votre arcane du jour partagé…',
    es: 'Revelando tu arcano compartido de hoy…',
    th: 'กำลังเปิดคำทำนายไพ่ทาโรต์ประจำวันสำหรับคุณสองคน…',
    vi: 'Đang mở lời nhắn Tarot hôm nay cho hai bạn…',
  },
  auto_gen_retry_btn: {
    zh: '重新校准并生成报告',
    en: 'Recalibrate & Generate Report',
    fr: 'Recalibrer et générer le rapport',
    es: 'Recalibrar y generar informe',
    th: 'ปรับพิกัดและสร้างรายงานอีกครั้ง',
    vi: 'Hiệu chỉnh lại & Tạo báo cáo',
  },
  auto_gen_error_hint: {
    zh: '星历连线短暂波动，已确认付费权益有效，请点击重试。',
    en: 'A brief signal interruption occurred. Your paid access is secured—tap to retry.',
    fr: 'Brève interruption du signal. Votre accès payé est sécurisé — cliquez pour réessayer.',
    es: 'Breve interrupción de señal. Tu acceso pagado está asegurado; pulsa para reintentar.',
    th: 'การเชื่อมต่อขัดข้องชั่วคราว สิทธิ์การชำระเงินของคุณปลอดภัยดี กดเพื่อลองอีกครั้ง',
    vi: 'Kết nối tạm thời gián đoạn. Quyền lợi đã thanh toán của bạn vẫn nguyên vẹn — nhấn để thử lại.',
  },
});

function _lang(raw) {
  const s = String(raw || '').split('-')[0];
  return s === 'zh' || s === 'en' || s === 'fr' || s === 'es' || s === 'th' || s === 'vi' ? s : 'en';
}

/** 取词（非法键/语种 ⇒ 英文兜底；绝不回显原始入参） */
export function autoGenT(lang, key) {
  const row = AUTO_GEN_I18N[key];
  if (!row) return '';
  return row[_lang(lang)] || row.en || '';
}

/** 词典完备性自检（闸门用）：5 键 × 6 语 全非空 */
export function autoGenDictComplete() {
  for (const k of AUTO_GEN_KEYS) {
    const row = AUTO_GEN_I18N[k];
    if (!row) return false;
    for (const l of AUTO_GEN_LANGS) if (!row[l] || !row[l].trim()) return false;
  }
  return true;
}
