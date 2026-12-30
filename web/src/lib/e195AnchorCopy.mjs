// 🛡️ E195-A（主公军令 2026-12-29）：本人本命锚定六语文案词典 —— 纯数据 / 零 DOM / 零网络
//   键：anchorLockedHint / anchorConfirmTitle / anchorConfirmBody / anchorConfirmBtn / anchorCancelBtn / anchorMismatchError
//   {date} 占位符由 e195AnchorText 统一代入（单语纯净：除邮箱外不得混入英文）。
export const E195_ANCHOR_COPY_KEYS = Object.freeze(['anchorLockedHint', 'anchorConfirmTitle', 'anchorConfirmBody', 'anchorConfirmBtn', 'anchorCancelBtn', 'anchorMismatchError']);
export const E195_ANCHOR_LANGS = Object.freeze(['zh', 'en', 'fr', 'es', 'th', 'vi']);

export const E195_ANCHOR_COPY = Object.freeze({
  anchorLockedHint: Object.freeze({
    zh: '已锚定本命星盘，如需更正请联系 support@kindredsouls.online',
    en: 'Natal chart anchored. Contact support@kindredsouls.online for corrections.',
    fr: 'Thème natal ancré. Contactez support@kindredsouls.online pour toute correction.',
    es: 'Carta natal anclada. Escribe a support@kindredsouls.online para corregirla.',
    th: 'ผูกผังดวงชะตาของคุณแล้ว หากต้องการแก้ไขโปรดติดต่อ support@kindredsouls.online',
    vi: 'Đã neo lá số bản mệnh. Liên hệ support@kindredsouls.online nếu cần chỉnh sửa.',
  }),
  anchorConfirmTitle: Object.freeze({
    zh: '确认锚定本人本命星盘',
    en: 'Confirm Your Natal Chart Anchor',
    fr: 'Confirmer l’ancrage de votre thème natal',
    es: 'Confirmar anclaje de tu carta natal',
    th: 'ยืนยันการผูกผังดวงชะตาของคุณ',
    vi: 'Xác nhận neo lá số bản mệnh',
  }),
  anchorConfirmBody: Object.freeze({
    zh: '确认将 {date} 设为您的本人本命星盘吗？月度通行证与 VIP 双人报告须包含本人；如不慎填错，可联系 support@kindredsouls.online 协助更正。',
    en: 'Anchor {date} as your personal natal chart? Monthly Pass & VIP compatibility reports must include yourself. If entered by mistake, contact support@kindredsouls.online.',
    fr: 'Ancrer le {date} comme votre thème natal personnel ? Les analyses à deux du Pass Mensuel et VIP doivent vous inclure. En cas d’erreur, écrivez à support@kindredsouls.online.',
    es: '¿Anclar {date} como tu carta natal personal? Los informes de afinidad del Pase Mensual y VIP deben incluirte. Si hubo un error, escribe a support@kindredsouls.online.',
    th: 'ยืนยันผูกวันที่ {date} เป็นผังดวงชะตาของคุณหรือไม่? รายงานคู่ของแพ็กเกจรายเดือนและ VIP ต้องมีตัวคุณร่วมด้วย หากกรอกผิดโปรดติดต่อ support@kindredsouls.online',
    vi: 'Xác nhận neo ngày {date} làm lá số bản mệnh của bạn? Báo cáo hợp duyên Gói Tháng và VIP bắt buộc có bạn. Nếu nhập nhầm, hãy liên hệ support@kindredsouls.online.',
  }),
  anchorConfirmBtn: Object.freeze({
    zh: '确认锚定', en: 'Confirm Anchor', fr: 'Confirmer l’ancrage', es: 'Confirmar anclaje', th: 'ยืนยันการผูกดวง', vi: 'Xác nhận neo',
  }),
  anchorCancelBtn: Object.freeze({
    zh: '返回修改', en: 'Go Back', fr: 'Modifier', es: 'Volver a editar', th: 'กลับไปแก้ไข', vi: 'Quay lại sửa',
  }),
  anchorMismatchError: Object.freeze({
    zh: '月度通行证与 VIP 双人报告须包含您已锚定的本人星盘（{date}）。如需帮朋友单次测算，可使用单次解锁；若本人日期有误请联系 support@kindredsouls.online。',
    en: 'Monthly Pass & VIP compatibility reports must include your anchored natal chart ({date}). Use single-report unlock for others, or contact support@kindredsouls.online to update your date.',
    fr: 'Les analyses à deux du Pass Mensuel et VIP doivent inclure votre thème natal ancré ({date}). Utilisez un déblocage unique pour un proche, ou contactez support@kindredsouls.online.',
    es: 'Los informes de afinidad del Pase Mensual y VIP deben incluir tu carta natal anclada ({date}). Usa un desbloqueo individual para terceros o escribe a support@kindredsouls.online.',
    th: 'รายงานคู่ของแพ็กเกจรายเดือนและ VIP ต้องมีผังดวงที่คุณผูกไว้ ({date}) หากต้องการดูให้ผู้อื่นโปรดใช้การปลดล็อกรายครั้ง หรือติดต่อ support@kindredsouls.online',
    vi: 'Báo cáo hợp duyên Gói Tháng và VIP phải bao gồm lá số bản mệnh đã neo ({date}). Hãy dùng gói mở khóa lẻ cho người khác hoặc liên hệ support@kindredsouls.online.',
  }),
});

/** 取词：未知语种回退英文；未知键回退空串（调用方按「无文案」处理，不抛错） */
export function e195AnchorText(key, lang, vars) {
  const row = E195_ANCHOR_COPY[key];
  if (!row) return '';
  const l = E195_ANCHOR_LANGS.indexOf(String(lang || '').split('-')[0]) !== -1 ? String(lang).split('-')[0] : 'en';
  let s = row[l] || row.en || '';
  if (vars && typeof vars.date === 'string' && vars.date) s = s.split('{date}').join(vars.date);
  return s;
}
