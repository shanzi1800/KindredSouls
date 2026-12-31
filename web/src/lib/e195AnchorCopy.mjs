// 🛡️ E195-A（主公军令 2026-12-29）：本人本命锚定六语文案词典 —— 纯数据 / 零 DOM / 零网络
//   键：anchorLockedHint / anchorConfirmTitle / anchorConfirmBody / anchorConfirmBtn / anchorCancelBtn / anchorMismatchError / anchorGentleReminder
//   {date} 占位符由 e195AnchorText 统一代入（单语纯净：除邮箱外不得混入英文）。
//   🛡️ E198（主公军令 2026-12-30）：新增 anchorGentleReminder（前端隐性核验不符时的温柔提醒，逐字对齐军令）；
//   anchorLockedHint / anchorConfirm* 自 E198 起不再被界面渲染（去只读锁与确认弹窗），仅作词典保留供历史审计引用。
//   🛡️ E199（主公军令 2026-12-31）：新增 wealthAnchorGentleReminder（财富密码对齐方案 A：财富输入页隐性本命核验 ＋ 财富接口 403 兜底共用，逐字对齐军令）。
export const E195_ANCHOR_COPY_KEYS = Object.freeze(['anchorLockedHint', 'anchorConfirmTitle', 'anchorConfirmBody', 'anchorConfirmBtn', 'anchorCancelBtn', 'anchorMismatchError', 'anchorGentleReminder', 'wealthAnchorGentleReminder']);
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
  // 🛡️ E198：前端隐性核验不符 ⇒ 温柔提醒（军令逐字；无 {date} 占位）
  anchorGentleReminder: Object.freeze({
    zh: '温馨提示：会员双人测算需包含您本人的出生日期，请核对上方「你的生日」是否有误。如需帮亲友单测，可退出当前账号或分享给亲友使用单次解锁；若本命档案确需更正，请联系 support@kindredsouls.online。',
    en: 'Gentle reminder: membership compatibility readings must include your own birth date—please check "Your Birthday" above for any typo. To run a reading for friends, please sign out or share the site with them to use a single unlock; if your natal date needs updating, contact support@kindredsouls.online.',
    fr: 'Petit rappel : les analyses de compatibilité de votre abonnement doivent inclure votre propre date de naissance — veuillez vérifier « Votre date de naissance » ci-dessus. Pour tester pour des proches, déconnectez-vous ou partagez le site avec eux pour utiliser un déblocage à l’unité ; pour corriger votre date natale, écrivez à support@kindredsouls.online.',
    es: 'Recordatorio amable: los informes de compatibilidad de tu membresía deben incluir tu propia fecha de nacimiento; revisa «Tu fecha de nacimiento» arriba por si hubo algún error. Para consultar por amigos, cierra sesión o compárteles el sitio para usar un desbloqueo individual; si necesitas corregir tu fecha natal, escribe a support@kindredsouls.online.',
    th: 'ข้อความแจ้งเตือนอย่างอ่อนโยน: การวิเคราะห์คู่สมพงษ์ของสมาชิกต้องระบุวันเกิดของคุณเอง กรุณาตรวจสอบช่อง «วันเกิดของคุณ» ด้านบนอีกครั้ง หากต้องการตรวจดวงให้เพื่อน สามารถออกจากระบบปัจจุบันหรือแชร์เว็บไซต์ให้เพื่อนใช้แบบปลดล็อกรายครั้งได้ หรือหากต้องการแก้ไขวันเกิดพื้นดวง กรุณาติดต่อ support@kindredsouls.online',
    vi: 'Lưu ý nhẹ nhàng: bài luận nhân duyên hội viên cần có ngày sinh của chính bạn — vui lòng kiểm tra lại mục «Ngày sinh của bạn» phía trên. Nếu muốn xem riêng cho bạn bè, bạn có thể đăng xuất tài khoản hiện tại hoặc chia sẻ trang web để họ dùng gói mở khóa từng lần; nếu cần chỉnh sửa ngày sinh bản mệnh, hãy liên hệ support@kindredsouls.online.',
  }),
  // 🛡️ E199：财富密码对齐方案 A —— 财富输入页隐性核验不符 / 财富接口 403 兜底 ⇒ 温柔提醒（军令逐字；无 {date} 占位）
  wealthAnchorGentleReminder: Object.freeze({
    zh: '温馨提示：会员财富测算仅限本人本命星盘，请核对上方「你的生日」是否有误。如需帮亲友单测，可退出当前账号或分享给亲友使用单次解锁；若本命档案确需更正，请联系 support@kindredsouls.online。',
    en: 'Gentle reminder: membership wealth readings are reserved for your own natal chart—please check "Your Birthday" above for any typo. To run a reading for friends, please sign out or share the site with them to use a single unlock; if your natal date needs updating, contact support@kindredsouls.online.',
    fr: 'Petit rappel : les analyses de richesse de votre abonnement sont réservées à votre propre thème natal — veuillez vérifier « Votre date de naissance » ci-dessus. Pour tester pour des proches, déconnectez-vous ou partagez le site avec eux pour utiliser un déblocage à l’unité ; pour corriger votre date natale, écrivez à support@kindredsouls.online.',
    es: 'Recordatorio amable: los informes de riqueza de tu membresía están reservados para tu propia carta natal; revisa «Tu fecha de nacimiento» arriba por si hubo algún error. Para consultar por amigos, cierra sesión o compárteles el sitio para usar un desbloqueo individual; si necesitas corregir tu fecha natal, escribe a support@kindredsouls.online.',
    th: 'ข้อความแจ้งเตือนอย่างอ่อนโยน: การวิเคราะห์รหัสความมั่งคั่งของสมาชิกสงวนไว้สำหรับดวงชะตาของคุณเอง กรุณาตรวจสอบช่อง «วันเกิดของคุณ» ด้านบนอีกครั้ง หากต้องการตรวจดวงให้เพื่อน สามารถออกจากระบบปัจจุบันหรือแชร์เว็บไซต์ให้เพื่อนใช้แบบปลดล็อกรายครั้งได้ หรือหากต้องการแก้ไขวันเกิดพื้นดวง กรุณาติดต่อ support@kindredsouls.online',
    vi: 'Lưu ý nhẹ nhàng: bài luận mật mã tài lộc hội viên chỉ áp dụng cho bản mệnh của chính bạn — vui lòng kiểm tra lại mục «Ngày sinh của bạn» phía trên. Nếu muốn xem riêng cho bạn bè, bạn có thể đăng xuất tài khoản hiện tại hoặc chia sẻ trang web để họ dùng gói mở khóa từng lần; nếu cần chỉnh sửa ngày sinh bản mệnh, hãy liên hệ support@kindredsouls.online.',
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
