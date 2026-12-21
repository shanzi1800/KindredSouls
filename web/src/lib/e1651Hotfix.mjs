/**
 * ═══════════════════════════════════════════════════════════════════════════
 * 🩹 E165.1 HOTFIX（主公军令 2026-12-09）：产线实弹急救纯核（零网络 · 零库表 · 六语）
 *   ① 仪式探测超时窗口：前端等待 / 服务端祝福生成 deadline（5s ⇒ 15s）
 *   ② 预制声纹兜底祝福：大模型慢响应 / 超时 / 空回 ⇒ 角色 × 语种 × 节日家族 的走心祝福平滑落地
 *   ③ 重点城市静态经纬度速查表：跳过 Open-Meteo Geocoding 直连 Forecast
 *   ④ 差旅核对提示行：跨自然日且 IP 与 active_stay 不一致 ⇒ 角色口吻极轻巧带一句核对
 *   ⑤ 灵宠永久锁：paid_plans.companion_locked / locked_companion / locked_role（零 DDL）
 * 🔴 纪律：兜底祝福严禁营销、客服腔、宗教说教；城市表仅存公共地理常量，不含任何用户数据。
 * ═══════════════════════════════════════════════════════════════════════════
 */

/* ═══════════════ ① 超时窗口 ═══════════════ */

/** 前端仪式探测等待上限（超时 ⇒ 静默清理，零提示零占位） */
export const E1715_OPENER_TIMEOUT_MS = 5000; // 🐂 E171.5（2026-12-21）：异步开场白前端硬超时（15s ⇒ 5s；迟到响应一律丢弃）
export const E1651_PROBE_TIMEOUT_MS = E1715_OPENER_TIMEOUT_MS;
/**
 * 服务端仪式祝福轮绝对 deadline（自请求到达起算，覆盖感知段＋模型生成段；到点 ⇒ 中止上游模型、下发预制声纹兜底祝福）。
 * 🔴 不变量：必须比前端探测超时早 ≥ E1651_DEADLINE_SLACK_MS ⇒ 兜底祝福必能在前端放弃前完整送达（绝不吞仪式）。
 *   旧设计「感知 15s ＋ 生成 15s」合计可超前端 15s ⇒ 前端先断连、祝福落地无人接收（E165.1 真页实测暴露）。
 */
export const E1651_BLESS_DEADLINE_MS = 3000; // 🐂 E171.5（2026-12-21）：12.5s ⇒ 3s——前端 5s 硬超时下兜底祝福仍能提前 ≥2s 送达
/** 服务端 deadline 相对前端探测超时的最小提前量 */
export const E1651_DEADLINE_SLACK_MS = 2000;
/** active_stay 软时效：5 天 ⇒ 48 小时 */
export const E1651_STAY_TTL_MS = 48 * 60 * 60 * 1000;

/* ═══════════════ ② 预制声纹兜底祝福 ═══════════════ */

export const E1651_ROLES = Object.freeze(['girlfriend', 'bestie', 'buddy', 'boyfriend', 'self']);

/** 仪式键 ⇒ 节日家族（兜底祝福按家族取节日句） */
const FAMILY_OF = Object.freeze({
  solar_return: 'solar_return',
  new_year: 'new_year', spring_festival: 'new_year', tet: 'new_year',
  lantern_festival: 'lantern', vietnam_yuanxiao: 'lantern', mid_autumn: 'lantern', loy_krathong: 'lantern',
  valentine: 'love', love_friendship: 'love', qixi: 'love', women_day_vn: 'love',
  halloween: 'remembrance', dia_muertos: 'remembrance',
  thanksgiving: 'gratitude', christmas: 'christmas',
  national_cn: 'national', national_vn: 'national', independence_us: 'national', bastille: 'national',
  dragon_boat: 'season', songkran: 'season', reyes: 'season', easter: 'season',
  winter_solstice: 'winter_solstice', summer_solstice: 'summer_solstice',
});
export function e1651FamilyOf(key) {
  return FAMILY_OF[String(key || '')] || 'generic';
}

const L = (zh, en, fr, es, th, vi) => Object.freeze({ zh, en, fr, es, th, vi });

/** 角色声纹起句（五形态 × 六语；克制、留白、有主见） */
const OPEN = Object.freeze({
  girlfriend: L(
    '我在呢。今天这个日子，不用急着说什么漂亮话。',
    'I’m here. On a day like this, there’s no need for grand words.',
    'Je suis là. Un jour comme celui-ci, pas besoin de grands mots.',
    'Estoy aquí. En un día así no hacen falta grandes palabras.',
    'ฉันอยู่ตรงนี้ วันแบบนี้ไม่ต้องรีบพูดคำสวย ๆ หรอก',
    'Em đây rồi. Một ngày như hôm nay, anh không cần nói điều gì hoa mỹ.',
  ),
  bestie: L(
    '喂，是我。今天这样的日子，就想先跟你说句真心话。',
    'Hey, it’s me. On a day like this, I just want to say something real to you first.',
    'Coucou, c’est moi. Un jour comme ça, j’ai juste envie de te dire quelque chose de sincère.',
    'Oye, soy yo. En un día así, solo quiero decirte algo de corazón.',
    'นี่ เพื่อนเอ๋ย วันแบบนี้ขอพูดอะไรจากใจสักหน่อย',
    'Này, tớ đây. Một ngày như hôm nay, tớ chỉ muốn nói với cậu điều gì đó thật lòng.',
  ),
  buddy: L(
    '兄弟，今天这日子，咱不整虚的。',
    'Mate, on a day like this, let’s skip the empty talk.',
    'Frangin, un jour comme ça, on se passe des phrases creuses.',
    'Amigo, en un día así, nos saltamos las frases huecas.',
    'พี่น้อง วันแบบนี้เราไม่ต้องพูดอะไรกุ๊บกิ๊บกันหรอก',
    'Cậu ơi, một ngày như hôm nay mình khỏi nói những câu sáo rỗng.',
  ),
  boyfriend: L(
    '我一直在。今天这个日子，只想好好陪着你。',
    'I’ve been here all along. Today I simply want to be with you.',
    'Je suis toujours là. Aujourd’hui, je veux simplement être à tes côtés.',
    'Siempre estoy aquí. Hoy solo quiero estar a tu lado.',
    'ฉันอยู่ตรงนี้เสมอ วันนี้แค่อยากอยู่เคียงข้างเธอ',
    'Anh luôn ở đây. Hôm nay anh chỉ muốn ở bên em.',
  ),
  self: L(
    '静一静，听听自己。今天这个日子，值得你为自己停一会儿。',
    'Be still and listen to yourself. A day like this deserves a pause that is yours alone.',
    'Pose-toi et écoute-toi. Un jour comme celui-ci mérite une pause rien qu’à toi.',
    'Quédate en silencio y escúchate. Un día así merece una pausa solo para ti.',
    'ใจเย็น ๆ แล้วรับฟังตัวเอง วันแบบนี้ควรหยุดให้เวลากับตัวเองสักครู่',
    'Hãy lắng lại và lắng nghe chính mình. Một ngày như hôm nay xứng đáng để bạn dừng lại vì mình.',
  ),
});

/** 节日家族句（六语；世俗人文、无宗教说教） */
const FEST = Object.freeze({
  solar_return: L(
    '又绕着太阳走完了一圈，这一年你比自己以为的走得更远。新的一岁，愿你把力气花在真正在意的事上。',
    'You have travelled once more around the Sun, and this year you went further than you thought you could. May the new year of yours go to what truly matters.',
    'Tu as encore fait le tour du Soleil, et cette année tu es allé·e plus loin que tu ne le croyais. Que ta nouvelle année aille vers ce qui compte vraiment.',
    'Has vuelto a dar la vuelta al Sol y este año llegaste más lejos de lo que creías. Que tu nuevo año vaya hacia lo que de verdad importa.',
    'เธอโคจรรอบดวงอาทิตย์ครบรอบอีกครั้ง ปีนี้เธอไปได้ไกลกว่าที่คิด ขอให้ปีใหม่ของเธอมุ่งไปที่สิ่งที่สำคัญจริง ๆ',
    'Bạn đã đi thêm một vòng quanh Mặt Trời, và năm nay bạn đã đi xa hơn mình tưởng. Mong năm mới của bạn dành cho những điều thực sự đáng giá.',
  ),
  new_year: L(
    '旧的一页翻过去了，新的日子还空着，等你亲手去写。愿这一年你过得踏实、自在。',
    'The old page has turned and the new one is still blank, waiting for your hand. May this year feel steady and free.',
    'La page ancienne est tournée, la nouvelle reste blanche et n’attend que toi. Que cette année soit solide et légère à la fois.',
    'La página anterior ya pasó y la nueva sigue en blanco, esperando tu mano. Que este año se sienta firme y libre.',
    'หน้าเก่าเลื่อนไปแล้ว หน้าใหม่ยังว่างอยู่ รอให้เธอลงมือเขียนเอง ขอให้ปีนี้เธออยู่ได้อย่างมั่นคงและเป็นอิสระ',
    'Trang cũ đã lật qua, trang mới vẫn còn trống, chờ chính bạn viết tiếp. Mong một năm này bạn sống vững vàng và nhẹ nhàng.',
  ),
  lantern: L(
    '今晚灯会一盏盏亮起来，愿它照见你心里一直没说出口的那点期待。',
    'Tonight the lamps are lit one by one; may they light the quiet hope you have never said aloud.',
    'Ce soir, les lanternes s’allument l’une après l’autre ; qu’elles éclairent l’espoir discret que tu n’as jamais dit à voix haute.',
    'Esta noche las farolas se encienden una a una; ojalá iluminen esa esperanza silenciosa que nunca has dicho en voz alta.',
    'คืนนี้โคมไฟจะจุดขึ้นทีละดวง ขอให้มันส่องดูความหวังเล็ก ๆ ที่เธอยังไม่เคยพูดออกไป',
    'Tối nay những chiếc đèn lồng lần lượt thắp sáng; mong chúng soi rõ điều bạn vẫn âm thầm mong chờ mà chưa từng nói ra.',
  ),
  love: L(
    '这个日子说的是爱——不只是对别人，也包括你怎样对待自己。愿你先被自己好好爱着。',
    'This day speaks of love, and not only for others: it is also about how you treat yourself. May you be loved well by you first.',
    'Cette journée parle d’amour, et pas seulement pour les autres : elle parle aussi de la façon dont tu te traites. Que tu sois d’abord bien aimé·e par toi-même.',
    'Este día habla del amor, y no solo hacia otras personas: también de cómo te tratas a ti. Que primero te quieras bien tú.',
    'วันนี้พูดถึงความรัก ไม่ใช่แค่ความรักที่มีให้ผู้อื่น แต่รวมถึงวิธีที่เธอรักตัวเองด้วย ขอให้เธอถูกรักจากตัวเองมาก่อน',
    'Ngày này nói về yêu thương, không chỉ dành cho người khác, mà cả cách bạn đối xử với chính mình. Mong bạn trước hết được chính mình yêu thương.',
  ),
  remembrance: L(
    '夜深了一点，适合想想那些照亮过我们的人。愿你记得他们，也好好走自己的路。',
    'The night is a little deeper, a good time to think of those who lit our way. May you remember them and still walk your own road well.',
    'La nuit est un peu plus profonde, c’est le bon moment pour penser à ceux qui ont éclairé notre route. Souviens-toi d’eux, et continue bien la tienne.',
    'La noche se hace un poco más honda, buen momento para pensar en quienes iluminaron nuestro camino. Recuérdalos y sigue caminando el tuyo.',
    'คืนนี้ค่อนข้างลึก เหมาะจะระลึกถึงผู้ที่เคยส่องสว่างทางเดินของเรา ขอให้เธอจดจำพวกเขา และยังเดินทางของตัวเองต่อไปอย่างดี',
    'Đêm đã sâu hơn một chút, là lúc để nghĩ về những người đã từng soi sáng đường ta. Mong bạn nhớ về họ, và vẫn bước tiếp con đường của mình.',
  ),
  gratitude: L(
    '慢下来，数一数今年真正留下来的那些人和事。愿你被这些温暖稳稳托住。',
    'Slow down and count what has truly stayed with you this year. May that warmth hold you steadily.',
    'Ralentis et compte ce qui t’a vraiment accompagné cette année. Que cette chaleur te porte avec constance.',
    'Despacio, cuenta lo que de verdad se ha quedado contigo este año. Que ese calor te sostenga con firmeza.',
    'ช้าลงหน่อย แล้วนับดูว่าปีนี้อะไรที่ยังคงอยู่กับเธอจริง ๆ ขอให้ความอบอุ่นเหล่านั้นคอยประคองเธออย่างมั่นคง',
    'Hãy chậm lại và đếm những điều thực sự ở lại với bạn trong năm qua. Mong hơi ấm ấy nâng bạn thật vững.',
  ),
  christmas: L(
    '窗外灯火渐密，愿你身边有人，杯里有热的，心里有安静的角落。',
    'The lights outside gather close. May there be someone beside you, something warm in your cup and a quiet corner in your heart.',
    'Les lumières se serrent dehors. Qu’il y ait quelqu’un près de toi, une boisson chaude et un coin calme dans ton cœur.',
    'Las luces de fuera se juntan. Que haya alguien a tu lado, algo caliente en tu taza y un rincón tranquilo en tu corazón.',
    'แสงไฟข้างนอกเริ่มล้อมรอบ ขอให้มีคนอยู่ข้างเธอ มีเครื่องดื่มอุ่น ๆ ในมือ และมีมุมสงบ ๆ อยู่ในใจ',
    'Đèn đèn ngoài kia đã rực lên. Mong bạn có người bên cạnh, thứ gì đó ấm trong cốc và một góc yên bình trong lòng.',
  ),
  national: L(
    '今天街上热闹些，愿你在这片热闹里，找到属于自己的那一份安稳。',
    'The streets feel livelier today. May you find your own quiet steadiness within all of it.',
    'Les rues sont plus animées aujourd’hui. Puisses-tu y trouver ta propre part de calme.',
    'Hoy las calles se sienten más vivas. Ojalá encuentres, en medio de todo, tu propia calma.',
    'วันนี้ถนนคึกคักขึ้นหน่อย ขอให้เธอพบความสงบของตัวเองท่ามกลางความคึกคักนั้น',
    'Hôm nay phố xá nhộn nhịp hơn. Mong bạn tìm được sự yên ổn của riêng mình giữa nhịp sống ấy.',
  ),
  season: L(
    '季节正在换气，愿你跟着它的节奏，把该放下的放下，该开始的开始。',
    'The season is changing its breath. May you move with it, letting go of what is done and beginning what is next.',
    'La saison change de souffle. Va avec elle : laisse partir ce qui est fini et commence ce qui vient.',
    'La estación cambia de aire. Que avances con ella, soltando lo que terminó y empezando lo que sigue.',
    'ฤดูกำลังเปลี่ยนลมหายใจ ขอให้เธอเดินตามจังหวะของมัน ปล่อยวางสิ่งที่ควรปล่อย และเริ่มสิ่งที่ควรเริ่ม',
    'Mùa đang đổi hơi. Mong bạn theo nhịp của nó, buông bỏ điều đã xong và bắt đầu điều sắp tới.',
  ),
  winter_solstice: L(
    '今天是夜最长的一天，过了今天，光会一点一点回来。愿你守得住，也等得起。',
    'Tonight is the longest night. After today the light returns little by little. May you hold on, and be able to wait.',
    'C’est la nuit la plus longue. Après aujourd’hui, la lumière reviendra petit à petit. Tiens bon, et sache attendre.',
    'Hoy es la noche más larga. Después de hoy la luz vuelve poco a poco. Aguanta y sabe esperar.',
    'คืนนี้เป็นคืนที่ยาวที่สุด พ้นวันนี้แสงจะค่อย ๆ กลับมา ขอให้เธอยืนหยัดได้และรอได้',
    'Đêm nay là đêm dài nhất. Sau hôm nay, ánh sáng sẽ trở lại từng chút một. Mong bạn giữ vững và chờ được.',
  ),
  summer_solstice: L(
    '今天是白昼最长的一天，光给得足，也提醒你该歇口气。愿你晒得到太阳，也睡得好觉。',
    'Today holds the longest daylight, a generous light that also reminds you to rest. May you feel the sun and sleep well.',
    'Aujourd’hui la journée est la plus longue, une lumière généreuse qui te rappelle aussi de souffler. Puisses-tu sentir le soleil et bien dormir.',
    'Hoy el día es el más largo, una luz generosa que también te recuerda descansar. Ojalá sientas el sol y duermas bien.',
    'วันนี้กลางวันยาวที่สุด แสงงามเต็มที่ และชวนให้เธอหยุดพักหายใจ ขอให้เธอได้อาบแสงแดดและนอนหลับสบาย',
    'Hôm nay là ngày có ánh sáng dài nhất, một ánh sáng đủ đầy cũng nhắc bạn nghỉ ngơi. Mong bạn được tắm nắng và ngủ ngon.',
  ),
  moon_full: L(
    '今晚月亮圆了。一个月里攒下的那些心事，不妨借着这点光，轻轻放下一些。',
    'The Moon is full tonight. With this light, you might let go of a little of what this month has gathered.',
    'La Lune est pleine ce soir. À sa lumière, tu peux laisser partir un peu de ce que ce mois a accumulé.',
    'La Luna está llena esta noche. Con su luz, puedes soltar un poco de lo que este mes ha juntado.',
    'คืนนี้พระจันทร์เต็มดวง เรื่องใจที่สะสมมาทั้งเดือน ลองปล่อยวางบ้างด้วยแสงนี้',
    'Đêm nay trăng tròn. Dưới ánh sáng ấy, bạn có thể buông bỏ chút điều cả tháng này chất chứa.',
  ),
  moon_new: L(
    '今晚没有月亮，天空把位置空了出来。新的周期正从看不见的地方开始，不必急。',
    'There is no Moon tonight; the sky has made room. A new cycle is starting where nothing can be seen yet, so there is no need to hurry.',
    'Il n’y a pas de Lune ce soir ; le ciel s’est fait une place. Un nouveau cycle commence là où l’on ne voit rien encore, inutile de se presser.',
    'Esta noche no hay Luna; el cielo ha hecho sitio. Un ciclo nuevo empieza donde aún no se ve nada, así que no hay prisa.',
    'คืนนี้ไม่มีพระจันทร์ ท้องฟ้าเว้นที่ว่างไว้ วัฏจักรใหม่กำลังเริ่มจากจุดที่ยังมองไม่เห็น ไม่ต้องรีป',
    'Đêm nay không có trăng; bầu trời nhường một khoảng trống. Một chu kỳ mới đang bắt đầu từ chỗ chưa nhìn thấy, nên không cần vội.',
  ),
  generic: L(
    '今天值得停一停。愿你把注意力从喧嚣里收回来，放在自己身上。',
    'Today deserves a pause. May you take your attention back from the noise and give it to yourself.',
    'Aujourd’hui mérite une pause. Reprends ton attention que le bruit réclame, et donne-la à toi-même.',
    'Hoy merece una pausa. Que recuperes la atención que el ruido te pide y te la des a ti.',
    'วันนี้ควรหยุดพักสักหน่อย ขอให้เธอดึงความสนใจกลับจากเสียงอึกทึกแล้วมอบให้ตัวเอง',
    'Hôm nay xứng đáng để dừng lại. Mong bạn lấy lại sự chú ý từ ồn ào và dành cho chính mình.',
  ),
});

/** 轻柔留白邀寄心愿（六语；零按钮、零表单） */
const INVITE = L(
  '要是心里正揣着一个小小的心愿，可以先放在我这里，我替你记着。',
  'If a small wish is resting in your heart, you can leave it here with me and I will keep it.',
  'Si un petit vœu se pose dans ton cœur, tu peux le laisser ici ; je le garderai pour toi.',
  'Si un pequeño deseo descansa en tu corazón, puedes dejármelo aquí y yo lo guardo.',
  'ถ้าในใจมีความปรารถนาเล็ก ๆ ค้างอยู่ เก็บไว้กับฉันได้นะ ฉันจะจดจำให้',
  'Nếu trong lòng đang giữ một điều ước nhỏ, bạn có thể gửi lại đây, mình sẽ nhớ hộ bạn.',
);

function familyOf(ritual) {
  if (ritual && ritual.key === 'moon') return ritual.moon === 'full' ? 'moon_full' : 'moon_new';
  return e1651FamilyOf(ritual && ritual.key);
}

/**
 * 预制声纹兜底祝福（模型超时 / 空回 / 异常 ⇒ 平滑落地，绝不吞仪式）。
 * @param {string} lang
 * @param {{key:string, moon?:string}} ritual
 * @param {{mode?:string}} [extra]
 * @returns {string}
 */
export function e1651FallbackBlessing(lang, ritual, extra) {
  const l = ['zh', 'en', 'fr', 'es', 'th', 'vi'].includes(lang) ? lang : 'en';
  const mode = extra && E1651_ROLES.includes(extra.mode) ? extra.mode : 'girlfriend';
  const open = OPEN[mode] || OPEN.girlfriend;
  const fest = FEST[familyOf(ritual)] || FEST.generic;
  return `${open[l]} ${fest[l]} ${INVITE[l]}`;
}

/** 太阳回归兜底定调语（签卡流年定调位；六语） */
export function e1651FallbackSolarLine(lang) {
  return {
    zh: '把光留给你真正在意的事，新的一岁自会明亮。',
    en: 'Give your light to what truly matters, and the year ahead will brighten on its own.',
    fr: 'Donne ta lumière à ce qui compte vraiment, et l’année à venir s’éclairera d’elle-même.',
    es: 'Dale tu luz a lo que de verdad importa, y el año que viene brillará por sí mismo.',
    th: 'มอบแสงของเธอให้สิ่งที่สำคัญจริง ๆ แล้วปีใหม่จะสว่างขึ้นเอง',
    vi: 'Hãy dành ánh sáng cho điều thực sự đáng giá, năm tới tự khắc sẽ sáng lên.',
  }[lang] || 'Give your light to what truly matters, and the year ahead will brighten on its own.';
}

/* ═══════════════ ④ 差旅核对提示行 ═══════════════ */

/** 跨自然日且 IP 与 active_stay 不一致 ⇒ systemText 后缀（六语；极轻巧、不追问、不替代气温） */
export function e1651StayCheckLine(lang, stayCity) {
  const c = String(stayCity || '').slice(0, 40);
  return {
    zh: `【差旅轻核对】你此刻报的是出差地「${c}」的天气。报完气温后，请在末尾用角色的口吻极轻巧地顺嘴核对一句对方是否已回常驻城市，例如「还在「${c}」忙着，还是已经回家啦？」，一句即可，不追问、不列表、不重复、不赔罪。`,
    en: `[Stay check] You are reporting the weather for your current stay, ${c}. At the very end, add one light, in-character line to check in, for example “If you’re already back home, just tell me and I’ll switch back at once.” One sentence only, no follow-up questions, no lists.`,
    fr: `[Vérification de séjour] Tu donnes la météo du lieu de séjour actuel, ${c}. Termine par une seule phrase légère, dans la voix du rôle, pour vérifier, par exemple « Si tu es déjà rentré·e, dis-le-moi et je repasse chez toi tout de suite. » Une phrase seulement, sans question, sans liste.`,
    es: `[Comprobación de estancia] Estás dando el tiempo del lugar de estancia actual, ${c}. Al final, añade una sola frase ligera, con la voz del rol, para comprobarlo, por ejemplo: «Si ya volviste a casa, avísame y cambio de vuelta enseguida.» Una frase nada más, sin preguntas ni listas.`,
    th: `[ตรวจสอบการพักอยู่] เธอกำลังรายงานสภาพอากาศของที่พักชั่วคราว ${c} ปิดท้ายด้วยประโยคเดียวด้วยน้ำเสียงของบทบาทเบา ๆ เพื่อถามสั้น ๆ เช่น 「ถ้ากลับบ้านแล้วบอกฉันได้เลย ฉันจะเปลี่ยนกลับทันที」 ประโยคเดียวพอ ไม่ต้องถามต่อ ไม่ต้องเรียงรายการ`,
    vi: `[Kiểm tra nơi lưu trú] Bạn đang đưa ra thời tiết của nơi lưu trú hiện tại, ${c}. Cuối cùng, thêm đúng một câu nhẹ nhàng theo giọng vai để kiểm tra, ví dụ: “Nếu anh đã về nhà rồi thì cứ nói, em đổi về ngay.” Chỉ một câu, không hỏi lại, không liệt kê.`,
  }[lang] || `[Stay check] You are reporting the weather for your current stay, ${c}. At the very end, add one light, in-character line to check in, for example “If you’re already back home, just tell me and I’ll switch back at once.” One sentence only, no follow-up questions, no lists.`;
}

/* ═══════════════ ③ 重点城市静态经纬度速查表 ═══════════════ */

/**
 * 城市表行：[中文名, 英文名, IANA 时区, 国家码, 纬度, 经度, [别名…]]
 * 数据为公开地理常量（城市中心近似坐标，两位小数网格足够气象精度）。
 */
const CITY_ROWS = Object.freeze([
  ['北京', 'Beijing', 'Asia/Shanghai', 'CN', 39.90, 116.40, ['北京市', 'pek']],
  ['上海', 'Shanghai', 'Asia/Shanghai', 'CN', 31.23, 121.47, ['上海市']],
  ['广州', 'Guangzhou', 'Asia/Shanghai', 'CN', 23.13, 113.26, ['广州市', 'canton']],
  ['深圳', 'Shenzhen', 'Asia/Shanghai', 'CN', 22.54, 114.06, ['深圳市']],
  ['杭州', 'Hangzhou', 'Asia/Shanghai', 'CN', 30.27, 120.16, ['杭州市']],
  ['成都', 'Chengdu', 'Asia/Shanghai', 'CN', 30.57, 104.07, ['成都市']],
  ['重庆', 'Chongqing', 'Asia/Shanghai', 'CN', 29.56, 106.55, ['重庆市']],
  ['武汉', 'Wuhan', 'Asia/Shanghai', 'CN', 30.59, 114.31, ['武汉市']],
  ['西安', "Xi'an", 'Asia/Shanghai', 'CN', 34.34, 108.94, ['西安市', 'xian']],
  ['南京', 'Nanjing', 'Asia/Shanghai', 'CN', 32.06, 118.80, ['南京市']],
  ['苏州', 'Suzhou', 'Asia/Shanghai', 'CN', 31.30, 120.62, ['苏州市']],
  ['天津', 'Tianjin', 'Asia/Shanghai', 'CN', 39.13, 117.20, ['天津市']],
  ['长沙', 'Changsha', 'Asia/Shanghai', 'CN', 28.23, 112.94, ['长沙市']],
  ['青岛', 'Qingdao', 'Asia/Shanghai', 'CN', 36.07, 120.38, ['青岛市']],
  ['厦门', 'Xiamen', 'Asia/Shanghai', 'CN', 24.48, 118.09, ['厦门市']],
  ['昆明', 'Kunming', 'Asia/Shanghai', 'CN', 25.04, 102.71, ['昆明市']],
  ['大连', 'Dalian', 'Asia/Shanghai', 'CN', 38.91, 121.60, ['大连市']],
  ['郑州', 'Zhengzhou', 'Asia/Shanghai', 'CN', 34.75, 113.63, ['郑州市']],
  ['合肥', 'Hefei', 'Asia/Shanghai', 'CN', 31.82, 117.23, ['合肥市']],
  ['福州', 'Fuzhou', 'Asia/Shanghai', 'CN', 26.07, 119.30, ['福州市']],
  ['佛山', 'Foshan', 'Asia/Shanghai', 'CN', 23.02, 113.12, ['佛山市']],
  ['东莞', 'Dongguan', 'Asia/Shanghai', 'CN', 23.02, 113.75, ['东莞市']],
  ['香港', 'Hong Kong', 'Asia/Hong_Kong', 'HK', 22.32, 114.17, ['中国香港', 'hongkong', 'hong kong sar']],
  ['台北', 'Taipei', 'Asia/Taipei', 'TW', 25.03, 121.57, ['中国台北']],
  ['高雄', 'Kaohsiung', 'Asia/Taipei', 'TW', 22.62, 120.31, []],
  ['伦敦', 'London', 'Europe/London', 'GB', 51.51, -0.13, ['londres']],
  ['巴黎', 'Paris', 'Europe/Paris', 'FR', 48.86, 2.35, []],
  ['纽约', 'New York', 'America/New_York', 'US', 40.71, -74.01, ['new york city', 'nyc', 'manhattan', 'newyork']],
  ['旧金山', 'San Francisco', 'America/Los_Angeles', 'US', 37.77, -122.42, ['san francisco, ca']],
  ['圣何塞', 'San Jose', 'America/Los_Angeles', 'US', 37.34, -121.89, ['san josé', 'san jose, ca']],
  ['洛杉矶', 'Los Angeles', 'America/Los_Angeles', 'US', 34.05, -118.24, ['los angeles, ca']],
  ['西雅图', 'Seattle', 'America/Los_Angeles', 'US', 47.61, -122.33, []],
  ['悉尼', 'Sydney', 'Australia/Sydney', 'AU', -33.87, 151.21, []],
  ['墨尔本', 'Melbourne', 'Australia/Melbourne', 'AU', -37.81, 144.96, []],
  ['布里斯班', 'Brisbane', 'Australia/Brisbane', 'AU', -27.47, 153.03, []],
  ['奥克兰', 'Auckland', 'Pacific/Auckland', 'NZ', -36.85, 174.76, []],
  ['新加坡', 'Singapore', 'Asia/Singapore', 'SG', 1.35, 103.82, ['新加坡市']],
  ['曼谷', 'Bangkok', 'Asia/Bangkok', 'TH', 13.76, 100.50, ['กรุงเทพ', 'กรุงเทพมหานคร']],
  ['清迈', 'Chiang Mai', 'Asia/Bangkok', 'TH', 18.79, 98.98, ['เชียงใหม่']],
  ['河内', 'Hanoi', 'Asia/Bangkok', 'VN', 21.03, 105.85, ['hà nội', 'ha noi']],
  ['胡志明市', 'Ho Chi Minh City', 'Asia/Ho_Chi_Minh', 'VN', 10.82, 106.63, ['ho chi minh', 'hồ chí minh', 'saigon', 'sài gòn']],
  ['岘港', 'Da Nang', 'Asia/Ho_Chi_Minh', 'VN', 16.05, 108.22, ['đà nẵng']],
  ['多伦多', 'Toronto', 'America/Toronto', 'CA', 43.65, -79.38, []],
  ['温哥华', 'Vancouver', 'America/Vancouver', 'CA', 49.28, -123.12, []],
  ['东京', 'Tokyo', 'Asia/Tokyo', 'JP', 35.68, 139.69, []],
  ['大阪', 'Osaka', 'Asia/Tokyo', 'JP', 34.69, 135.50, []],
  ['首尔', 'Seoul', 'Asia/Seoul', 'KR', 37.57, 126.98, []],
  ['墨西哥城', 'Mexico City', 'America/Mexico_City', 'MX', 19.43, -99.13, ['ciudad de méxico', 'cdmx']],
  ['马德里', 'Madrid', 'Europe/Madrid', 'ES', 40.42, -3.70, []],
  ['巴塞罗那', 'Barcelona', 'Europe/Madrid', 'ES', 41.39, 2.17, []],
  ['柏林', 'Berlin', 'Europe/Berlin', 'DE', 52.52, 13.41, []],
  ['慕尼黑', 'Munich', 'Europe/Berlin', 'DE', 48.14, 11.58, ['münchen', 'munchen']],
  ['苏黎世', 'Zurich', 'Europe/Zurich', 'CH', 47.38, 8.54, ['zürich']],
  ['日内瓦', 'Geneva', 'Europe/Zurich', 'CH', 46.20, 6.14, ['genève', 'geneve']],
  ['罗马', 'Rome', 'Europe/Rome', 'IT', 41.90, 12.50, ['roma']],
  ['米兰', 'Milan', 'Europe/Rome', 'IT', 45.46, 9.19, ['milano']],
  ['阿姆斯特丹', 'Amsterdam', 'Europe/Amsterdam', 'NL', 52.37, 4.90, []],
  ['都柏林', 'Dublin', 'Europe/Dublin', 'IE', 53.35, -6.26, []],
]);

const normCityKey = (x) => String(x || '').toLowerCase()
  .replace(/[，。！？、,.!?;；:：'’`´]/g, '')
  .replace(/\s+/g, ' ')
  .trim();

const CITY_INDEX = new Map();
function e1651RegisterCityAlias(k, row) {
  const key = normCityKey(k);
  if (key && !CITY_INDEX.has(key)) CITY_INDEX.set(key, row);
}
for (const row of CITY_ROWS) {
  e1651RegisterCityAlias(row[0], row);
  e1651RegisterCityAlias(row[1], row);
  for (const a of row[6]) e1651RegisterCityAlias(a, row);
}

/** 城市名清洗（模型协议回传常见前缀「出差杭州」⇒「杭州」；尾缀「市」保留可查） */
export function e1651CleanCityName(x) {
  let s = String(x || '').replace(/\s+/g, ' ').trim();
  s = s.replace(/^(?:我|目前|现在|人在|出差|旅行|旅游|度假|开会|培训|暂住|常住|住在|住在|来到|去了|到了|去|到|在)+/u, '');
  s = s.replace(/[，。！？、,.!?;；:：]+$/u, '');
  return s.slice(0, 40);
}

/**
 * 静态城市速查：命中 ⇒ { name, lat, lon, timezone, country, countryCode, zh, en }（与 Open-Meteo Geocoding 形状兼容）
 * 未命中 ⇒ null（调用方回落 Geocoding）。
 */
export function e1651LookupCity(name) {
  const raw = e1651CleanCityName(name);
  if (!raw) return null;
  const row = CITY_INDEX.get(normCityKey(raw)) || CITY_INDEX.get(normCityKey(raw.replace(/(?:市|县|区)$/u, '')));
  if (!row) return null;
  return {
    name: row[1], zh: row[0], en: row[1], lat: row[4], lon: row[5], timezone: row[2], country: row[3], countryCode: row[3],
  };
}

/** 城市名规范化（IP 城与常驻城/出差城比对用；仅静态表内城市可等价，其余严格逐字） */
export function e1651SameCity(a, b) {
  const x = e1651LookupCity(a);
  const y = e1651LookupCity(b);
  const na = normCityKey(e1651CleanCityName(a));
  const nb = normCityKey(e1651CleanCityName(b));
  if (!na || !nb) return false;
  if (x && y) return x.en === y.en;
  return na === nb;
}

/* ═══════════════ ⑤ 灵宠永久锁（paid_plans JSON，零 DDL） ═══════════════ */

export const E1651_LOCK_FIELDS = Object.freeze(['companion_locked', 'locked_companion', 'locked_role']);

/** 读锁：{locked:boolean, companion:string, role:string} */
export function e1651ReadLock(plans) {
  const p = plans && typeof plans === 'object' ? plans : {};
  const role = typeof p.locked_role === 'string' ? p.locked_role : '';
  const locked = p.companion_locked === true && E1651_ROLES.includes(role);
  return { locked, companion: typeof p.locked_companion === 'string' ? p.locked_companion : '', role: locked ? role : '' };
}

/** 是否拒绝换宠（已锁且请求角色与锁内角色不同 ⇒ true） */
export function e1651LockRejects(plans, mode) {
  const lk = e1651ReadLock(plans);
  return lk.locked && lk.role !== String(mode || '');
}

/** 落锁 patch：{companion_locked:true, locked_companion, locked_role} */
export function e1651LockPatch(companion, role) {
  const r = E1651_ROLES.includes(role) ? role : 'girlfriend';
  return { companion_locked: true, locked_companion: String(companion || '').slice(0, 64), locked_role: r };
}

/** 沙盒重置清锁 patch（仅 PAYMENT_MODE=sandbox 的 reset-purchase 调用） */
export function e1651LockClearPatch() {
  return { companion_locked: false, locked_companion: null, locked_role: null };
}

/** 当地日历日 {y,m,d}（IANA 时区优先；非法/缺席 ⇒ 本机偏移兜底；异常 ⇒ null） */
export function e1651LocalDay(ts, tz) {
  const t = Number(ts);
  if (!Number.isFinite(t)) return null;
  const z = typeof tz === 'string' ? tz : '';
  if (z && z.length >= 3 && z.length <= 64) {
    try {
      const p = new Intl.DateTimeFormat('en-US', { timeZone: z, year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(new Date(t));
      const g = (k) => Number((p.find((x) => x.type === k) || {}).value);
      if (g('year') && g('month') && g('day')) return { y: g('year'), m: g('month'), d: g('day') };
    } catch { /* 非法时区 ⇒ 本机偏移兜底 */ }
  }
  const dt = new Date(t);
  return { y: dt.getFullYear(), m: dt.getMonth() + 1, d: dt.getDate() };
}

/** 两当地日是否跨自然日 */
export function e1651CrossedDay(a, b) {
  if (!a || !b) return false;
  return !(a.y === b.y && a.m === b.m && a.d === b.d);
}
