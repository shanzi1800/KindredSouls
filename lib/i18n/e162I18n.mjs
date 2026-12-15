// ═══════════════════════════════════════════════════════════════════════════
// 🌐 E162-刀八（主公军令 2026-12-03）：6 语种权威轻奢字典（严禁机翻；主公钦定逐字）
//   纯 JS 单源（server 与 web 共用）；类型面见 e162I18n.d.mts。
//   渲染纪律：法/西/泰/越文本列强制受控多行换行（.ks-e162-copy ⇒ overflow-wrap:anywhere）；
//   泰语 html[lang="th"] 全局 overflow-wrap:anywhere; line-height:1.55（App.css 既有惯例）。
// ═══════════════════════════════════════════════════════════════════════════

export const E162_I18N_KEYS = Object.freeze([
  'sku_single_title', 'sku_bundle_title', 'sku_monthly_title', 'sku_vip_title',
  'tarot_member_upsell', 'annual_vip_only_hint', 'annual_sealed_banner', 'wealth_fy_rollover_badge',
  'quota_report_soft_cap', 'quota_once_exhausted', 'quota_chat_soft_cap', 'chat_cap_daily', 'chat_cap_monthly', 'chat_cap_once_exhausted',
  'almanac_card_title', 'almanac_card_subtitle',
]);
export const E162_I18N_LOCALES = Object.freeze(['zh', 'en', 'fr', 'es', 'th', 'vi']);

export const E162_I18N = Object.freeze({
  sku_single_title: Object.freeze({
    zh: '单场景深度报告 · $4.99', en: 'Single-Scene Report · $4.99', fr: 'Rapport Unique · $4,99', es: 'Informe Único · $4,99',
    th: 'รายงานเจาะลึก 1 มิติ · $4.99', vi: 'Báo Cáo Chuyên Sâu 1 Chiều · $4.99',
  }),
  sku_bundle_title: Object.freeze({
    zh: '同对三场景全解包 · $9.99（省 33%）', en: '3-Scene Pair Bundle · $9.99 (Save 33%)', fr: 'Pack 3 Dimensions · $9,99 (-33 %)',
    es: 'Pack 3 Dimensiones · $9,99 (Ahorra 33%)', th: 'แพ็กครบ 3 มิติคู่เดียวกัน · $9.99 (ประหยัด 33%)', vi: 'Gói Trọn 3 Chiều Cùng Cặp · $9.99 (Tiết kiệm 33%)',
  }),
  sku_monthly_title: Object.freeze({
    zh: '全站月度通行证 · $19.99/月', en: 'Kindred Pass Monthly · $19.99/mo', fr: 'Pass Mensuel Intégral · $19,99/mois',
    es: 'Pase Mensual Total · $19,99/mes', th: 'สมาชิกรายเดือนครบทุกมิติ · $19.99/เดือน', vi: 'Thẻ Toàn Quyền Tháng · $19.99/tháng',
  }),
  sku_vip_title: Object.freeze({
    zh: 'VIP 年度全通 · $119.99/年（5 折）', en: 'VIP Annual All-Access · $119.99/yr (50% Off)', fr: 'VIP Annuel Intégral · $119,99/an (-50 %)',
    es: 'VIP Anual Total · $119,99/año (50% Dto.)', th: 'สมาชิก VIP รายปี · $119.99/ปี (ลด 50%)', vi: 'VIP Toàn Quyền Năm · $119.99/năm (Giảm 50%)',
  }),
  tarot_member_upsell: Object.freeze({
    // 🛠️ E170.8（主公军令 2026-12-15 · E2）：锁定文案对齐后端 requiredSku: 'single_report'——单次体验包或会员通行证均可开启
    zh: '开启每日塔罗：单次体验包或会员通行证均可解锁，任选其一即可每日抽牌',
    en: 'Unlock Daily Tarot with a single reading pack or a membership pass—either opens your daily draw',
    fr: 'Le Tarot du jour s\'ouvre avec une lecture unique ou un pass membre — au choix, pour tirer chaque jour',
    es: 'El Tarot diario se abre con un pack de lectura única o un pase de membresía: elige uno y roba cada día',
    th: 'เปิดไพ่ทาโรต์ประจำวันได้ด้วยแพ็กอ่านครั้งเดียวหรือบัตรสมาชิก เลือกอย่างใดอย่างหนึ่งเพื่อเปิดไพ่ได้ทุกวัน',
    vi: 'Mở Tarot mỗi ngày với gói đọc một lần hoặc thẻ hội viên — chọn một trong hai để rút bài mỗi ngày',
  }),
  annual_vip_only_hint: Object.freeze({
    zh: '年度全息蓝图为 VIP 年度全通专属，升级立享 5 折',
    en: 'Annual Blueprints are exclusive to VIP Annual—upgrade and save 50%',
    fr: 'Les Bilans Annuels sont exclusifs au VIP Annuel (-50 %)',
    es: 'Los Mapas Anuales son exclusivos del VIP Anual (ahorra 50%)',
    th: 'แผนที่ดวงรายปีเป็นสิทธิ์เฉพาะสมาชิก VIP รายปี อัปเกรดรับส่วนลด 50%',
    vi: 'Bản Đồ Vận Trình Năm dành riêng cho VIP Năm — nâng cấp giảm 50%',
  }),
  annual_sealed_banner: Object.freeze({
    zh: '本卷 12 个月年度蓝图已封卷归档，随时免费重温；捕捉本月最新微调，请开启当月月报。',
    en: "This 12-month blueprint is sealed in your archive for unlimited reading. Open this month's report for live monthly shifts.",
    fr: 'Ce bilan de 12 mois est scellé dans vos archives. Ouvrez le rapport mensuel pour les ajustements du mois en cours.',
    es: 'Este mapa de 12 meses está sellado en su archivo. Abre el informe mensual para ver los matices de este mes.',
    th: 'รายงานรายปี 12 เดือนนี้ถูกบันทึกถาวรแล้ว เปิดอ่านได้ตลอดเวลา หากต้องการดูจังหวะประจำเดือน โปรดเปิดรายงานรายเดือน',
    vi: 'Bản đồ 12 tháng này đã được niêm phong lưu trữ vĩnh viễn. Hãy mở báo cáo tháng để nắm bắt biến chuyển mới nhất.',
  }),
  wealth_fy_rollover_badge: Object.freeze({
    zh: '已自动为您对齐新财年完整蓝图，并附 5–6 月收官衔接指引',
    en: 'Auto-aligned to the upcoming financial year, including a May–June transition guide',
    fr: 'Aligné automatiquement sur le nouvel exercice, avec guide de transition mai–juin',
    es: 'Alineado automáticamente al nuevo año fiscal, con guía de transición mayo–junio',
    th: 'ปรับเข้าสู่ปีงบประมาณใหม่โดยอัตโนมัติ พร้อมคำแนะนำช่วงรอยต่อ พ.ค.–มิ.ย.',
    vi: 'Đã tự động đồng bộ sang năm tài chính mới, kèm chỉ dẫn chuyển giao tháng 5–6',
  }),
  quota_report_soft_cap: Object.freeze({
    zh: '本周期星历深算配额已达巅峰，下周期自动刷新；已解锁报告永久免费重温。',
    en: 'You have reached this cycle\'s deep-reading peak. Quota refreshes next cycle; unlocked reports remain yours forever.',
    fr: 'Vous avez atteint le plafond d\'analyses de ce cycle. Renouvellement au cycle suivant ; vos rapports restent accessibles.',
    es: 'Has alcanzado el límite de informes de este ciclo. Se renueva el próximo ciclo; tus informes siguen disponibles.',
    th: 'โควตารายงานเชิงลึกของรอบนี้ครบแล้ว ระบบจะรีเซ็ตในรอบถัดไป รายงานที่ปลดล็อกแล้วยังอ่านซ้ำได้ตลอด',
    vi: 'Bạn đã dùng hết hạn mức luận giải chu kỳ này. Hạn mức sẽ làm mới kỳ sau; các báo cáo đã mở vẫn xem lại vĩnh viễn.',
  }),
  // 🛠️ E170.8（主公军令 2026-12-15 · E1）：一次性档位报告/塔罗触顶专属话术——终身键永不刷新，严禁「下周期自动刷新」；零价格数字
  quota_once_exhausted: Object.freeze({
    zh: '本次一次性体验的深度推演次数已圆满用完，已解锁内容可随时重温；如需持续解锁深度推演与每日塔罗，可前往会员方案了解月度通行证。',
    en: 'The readings included with this one-time experience are complete, and everything you unlocked remains yours to revisit. For ongoing deep readings and daily tarot, explore the Monthly Pass in membership options.',
    fr: 'Les lectures incluses dans cette expérience unique sont arrivées à terme ; tout ce que vous avez débloqué reste accessible. Pour poursuivre les analyses profondes et le tarot quotidien, découvrez le Pass Mensuel dans les formules d\'abonnement.',
    es: 'Las lecturas incluidas en esta experiencia única se han completado; todo lo desbloqueado sigue disponible para ti. Para continuar con lecturas profundas y el tarot diario, explora el Pase Mensual en las opciones de membresía.',
    th: 'รอบการอ่านเชิงลึกที่มาพร้อมประสบการณ์ครั้งเดียวนี้ครบสมบูรณ์แล้ว เนื้อหาที่ปลดล็อกแล้วยังเปิดอ่านซ้ำได้ตลอด หากต้องการอ่านเชิงลึกต่อเนื่องพร้อมไพ่ทาโรต์ประจำวัน สามารถดูรายละเอียดบัตรผ่านรายเดือนได้ในหน้าสิทธิ์สมาชิก',
    vi: 'Số lượt luận giải chuyên sâu kèm theo trải nghiệm một lần này đã trọn vẹn; mọi nội dung đã mở vẫn xem lại bất cứ lúc nào. Nếu muốn tiếp tục luận giải chuyên sâu cùng Tarot mỗi ngày, bạn có thể xem Gói Tháng trong mục hội viên.',
  }),
  quota_chat_soft_cap: Object.freeze({
    zh: '星轨需要静置沉淀，今日倾谈先告一段落，明日再续长谈。',
    en: 'The stars call for quiet reflection—let\'s pause here and continue our conversation tomorrow.',
    fr: 'Les astres invitent au calme — faisons une pause et poursuivons demain.',
    es: 'Los astros piden una pausa serena; retomemos nuestra conversación mañana.',
    th: 'ดวงดาวชวนให้พักใจสักครู่ วันนี้พอเท่านี้ก่อน พรุ่งนี้ค่อยมาคุยกันต่อนะ',
    vi: 'Các vì sao khuyên nên tĩnh lặng đôi chút — hẹn trò chuyện tiếp cùng bạn vào ngày mai nhé.',
  }),
  // 🛠️ E170.6：对话触顶话术三态（零价格数字、零机械客服尾缀）
  chat_cap_daily: Object.freeze({
    zh: '星轨需要片刻沉淀，今日倾谈先告一段落，明日再续长谈。',
    en: 'The stars need a quiet pause—our conversation rests for today and resumes tomorrow.',
    fr: 'Les astres réclament une pause sereine : notre échange s\'achève pour aujourd\'hui et reprendra demain.',
    es: 'Los astros piden una pausa serena: nuestra conversación descansa por hoy y continuará mañana.',
    th: 'ดวงดาวต้องการความสงบสักครู่ การสนทนาวันนี้ขอพักไว้เพียงเท่านี้ แล้วพบกันใหม่พรุ่งนี้นะ',
    vi: 'Tinh quỹ cần đôi phút lắng đọng, cuộc trò chuyện hôm nay tạm khép lại tại đây và hẹn gặp lại bạn vào ngày mai.',
  }),
  // 🛠️ E170.6：对话触顶话术三态（零价格数字、零机械客服尾缀）
  chat_cap_monthly: Object.freeze({
    zh: '本月星轨倾谈已达圆满上限，下月初将自动焕新，届时再与你深聊。',
    en: 'You have reached this month\'s full companion dialogue allowance. It refreshes automatically at the start of next month.',
    fr: 'Votre quota mensuel d\'échanges est atteint. Il se renouvellera automatiquement au début du mois prochain.',
    es: 'Has alcanzado el límite mensual de conversaciones. Se renovará automáticamente al inicio del próximo mes.',
    th: 'สิทธิ์การสนทนาประจำเดือนนี้ครบตามกำหนดแล้ว ระบบจะรีเฟรชอัตโนมัติในต้นเดือนถัดไป แล้วกลับมาคุยกันใหม่นะ',
    vi: 'Hạn mức trò chuyện tháng này đã trọn vẹn, hệ thống sẽ tự động làm mới vào đầu tháng sau để tiếp tục đồng hành cùng bạn.',
  }),
  // 🛠️ E170.6：对话触顶话术三态（零价格数字、零机械客服尾缀）
  chat_cap_once_exhausted: Object.freeze({
    zh: '本次专属体验的倾谈轮次已圆满用完；若想随时继续深聊与每日校准，可前往会员方案了解月度通行证。',
    en: 'The companion turns included with this one-time reading are complete. To continue anytime with daily calibration, you can explore the Monthly Pass in membership options.',
    fr: 'Les échanges inclus dans cette lecture unique sont arrivés à terme. Pour poursuivre librement avec le calibrage quotidien, découvrez le Pass Mensuel dans les formules d\'abonnement.',
    es: 'Los turnos de conversación incluidos en esta lectura única se han completado. Para seguir charlando con calibración diaria, puedes explorar el Pase Mensual en las opciones de membresía.',
    th: 'รอบการสนทนาที่มาพร้อมรายงานครั้งเดียวนี้ครบสมบูรณ์แล้ว หากต้องการคุยต่อได้ทุกเมื่อพร้อมการปรับจังหวะรายวัน สามารถดูรายละเอียดบัตรผ่านรายเดือนได้ในหน้าสิทธิ์สมาชิก',
    vi: 'Số lượt trò chuyện đi kèm bản giải mã một lần này đã hoàn tất. Nếu muốn tiếp tục trò chuyện bất cứ lúc nào cùng nhịp điều chỉnh mỗi ngày, bạn có thể xem Gói Tháng trong mục hội viên.',
  }),
  almanac_card_title: Object.freeze({
    zh: '关系星轨年鉴', en: 'Relational Orbit Almanac', fr: 'Almanach des Orbites Relationnelles', es: 'Almanaque de Órbitas Relacionales',
    th: 'บันทึกวงโคจรความสัมพันธ์', vi: 'Niên Giám Quỹ Đạo Quan Hệ',
  }),
  almanac_card_subtitle: Object.freeze({
    zh: '基于双盘流月行运与易经卦象，推演未来 12 个月关系节律',
    en: 'Mapping your 12-month relational rhythm through synastry transits and I Ching hexagrams',
    fr: 'Cartographie de votre rythme relationnel sur 12 mois via les transits de synastrie et les hexagrammes du Yi Jing',
    es: 'Trazando el ritmo de su vínculo a 12 meses mediante tránsitos de sinastría y hexagramas del I Ching',
    th: 'ถอดจังหวะความสัมพันธ์ตลอด 12 เดือนข้างหน้า ผ่านดาวจรคู่ดวงและศาสตร์อี้จิง',
    vi: 'Luận giải nhịp điệu quan hệ 12 tháng tới qua lưu nguyệt hợp bàn và quẻ Kinh Dịch',
  }),
});

export function e162Locale(raw) {
  const l = String(raw || '').slice(0, 2).toLowerCase();
  return E162_I18N_LOCALES.indexOf(l) >= 0 ? l : 'en';
}

/** fail-closed 取值：未知 key ⇒ null（绝不臆造）；坏 lang ⇒ en 兜底 */
export function e162T(key, lang) {
  const row = E162_I18N[key];
  if (!row) return null;
  return row[e162Locale(lang)] || row.en;
}

export default { E162_I18N_KEYS, E162_I18N_LOCALES, E162_I18N, e162Locale, e162T };
