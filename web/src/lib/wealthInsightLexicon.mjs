/**
 * ═══════════════════════════════════════════════════════════════════════════
 *  E168-P0 · 财富四卡「灵魂释义」六语词库（纯数据 · 零逻辑）
 *  底色：丰盛校准 / 天赋价值——零暴富话术、零收益承诺、零投资指令、零宗教与外部专名。
 *  消费方：wealthInsightEngine.mjs（服务端 server.js 与浏览器端同源）。
 * ═══════════════════════════════════════════════════════════════════════════
 */

/** 名词表：天干(10) / 五行(5：金木水火土) / 星座(12：白羊→双鱼) / 八卦(8：乾兑离震巽坎艮坤) */
export const NAMES = Object.freeze({
  zh: {
    stem: ['甲', '乙', '丙', '丁', '戊', '己', '庚', '辛', '壬', '癸'],
    elem: ['金', '木', '水', '火', '土'],
    sign: ['白羊座', '金牛座', '双子座', '巨蟹座', '狮子座', '处女座', '天秤座', '天蝎座', '射手座', '摩羯座', '水瓶座', '双鱼座'],
    tri: ['乾', '兑', '离', '震', '巽', '坎', '艮', '坤'],
  },
  en: {
    stem: ['Jia', 'Yi', 'Bing', 'Ding', 'Wu', 'Ji', 'Geng', 'Xin', 'Ren', 'Gui'],
    elem: ['Metal', 'Wood', 'Water', 'Fire', 'Earth'],
    sign: ['Aries', 'Taurus', 'Gemini', 'Cancer', 'Leo', 'Virgo', 'Libra', 'Scorpio', 'Sagittarius', 'Capricorn', 'Aquarius', 'Pisces'],
    tri: ['Qian', 'Dui', 'Li', 'Zhen', 'Xun', 'Kan', 'Gen', 'Kun'],
  },
  fr: {
    stem: ['Jia', 'Yi', 'Bing', 'Ding', 'Wu', 'Ji', 'Geng', 'Xin', 'Ren', 'Gui'],
    elem: ['Métal', 'Bois', 'Eau', 'Feu', 'Terre'],
    sign: ['Bélier', 'Taureau', 'Gémeaux', 'Cancer', 'Lion', 'Vierge', 'Balance', 'Scorpion', 'Sagittaire', 'Capricorne', 'Verseau', 'Poissons'],
    tri: ['Qian', 'Dui', 'Li', 'Zhen', 'Xun', 'Kan', 'Gen', 'Kun'],
  },
  es: {
    stem: ['Jia', 'Yi', 'Bing', 'Ding', 'Wu', 'Ji', 'Geng', 'Xin', 'Ren', 'Gui'],
    elem: ['Metal', 'Madera', 'Agua', 'Fuego', 'Tierra'],
    sign: ['Aries', 'Tauro', 'Géminis', 'Cáncer', 'Leo', 'Virgo', 'Libra', 'Escorpio', 'Sagitario', 'Capricornio', 'Acuario', 'Piscis'],
    tri: ['Qian', 'Dui', 'Li', 'Zhen', 'Xun', 'Kan', 'Gen', 'Kun'],
  },
  th: {
    stem: ['เจีย', 'อี้', 'ปิง', 'ติง', 'อู๋', 'จี', 'เกิง', 'ซิน', 'เหริน', 'กุ่ย'],
    elem: ['โลหะ', 'ไม้', 'น้ำ', 'ไฟ', 'ดิน'],
    sign: ['เมษ', 'พฤษภา', 'เมถุน', 'กรกฎ', 'สิงห์', 'กันย์', 'ตุลย์', 'พิจิก', 'ธนู', 'มังกร', 'กุมภ์', 'มีน'],
    tri: ['เฉียน', 'ตุ้ย', 'หลี่', 'เจิ้น', 'ซุน', 'ขั้น', 'เคิ่น', 'คุ่น'],
  },
  vi: {
    stem: ['Giáp', 'Ất', 'Bính', 'Đinh', 'Mậu', 'Kỷ', 'Canh', 'Tân', 'Nhâm', 'Quý'],
    elem: ['Kim', 'Mộc', 'Thủy', 'Hỏa', 'Thổ'],
    sign: ['Bạch Dương', 'Kim Ngưu', 'Song Tử', 'Cự Giải', 'Sư Tử', 'Xử Nữ', 'Thiên Bình', 'Bọ Cạp', 'Nhân Mã', 'Ma Kết', 'Bảo Bình', 'Song Ngư'],
    tri: ['Càn', 'Đoái', 'Ly', 'Chấn', 'Tốn', 'Khảm', 'Cấn', 'Khôn'],
  },
});

/** 日主十干(10) → 财富节奏 */
export const STEM_TRAIT = Object.freeze({
  zh: [
    '你像向上生长的树，专业越深，价值越厚',
    '你以柔韧见长，能在缝隙里把资源盘活',
    '你的价值先被看见、再被定价，舞台越大越发光',
    '你是恒温的灯，靠持续深耕积累信任',
    '你是承重的地基，稳住节奏就能托住大局',
    '你擅长培育与整合，让资源在你手里生根',
    '你是一把待开刃的剑，越经打磨越值钱',
    '你以精准与审美取胜，细节就是你的溢价',
    '你是奔流的江，视野与流动带来机会',
    '你以洞察与耐心见长，润物无声地积聚',
  ],
  en: [
    'You grow like an upward tree: the deeper the craft, the greater the value',
    'Your strength is resilience: you bring dormant resources back to life',
    'Your value is seen first, then priced: the bigger the stage, the brighter you shine',
    'You are a steady lamp, compounding trust through patient depth',
    'You are the load-bearing foundation: hold your rhythm and you can carry the whole',
    'You nurture and integrate, letting resources take root in your hands',
    'You are a blade waiting to be honed: the more you refine, the more you are worth',
    'You win through precision and taste; the details are your premium',
    'You are a flowing river: vision and movement bring opportunity',
    'Insight and patience are your gifts, gathering quietly and surely',
  ],
  fr: [
    'Tu grandis comme un arbre : plus le métier est profond, plus la valeur s\'épaissit',
    'Ta force est la souplesse : tu fais revivre les ressources endormies',
    'Ta valeur se voit d\'abord, se chiffre ensuite : plus la scène est vaste, plus tu rayonnes',
    'Tu es une lampe constante : la confiance se construit par la profondeur patiente',
    'Tu es le socle porteur : garde ton rythme et tu soutiens l\'ensemble',
    'Tu sais cultiver et relier, faire s\'enraciner les ressources entre tes mains',
    'Tu es une lame à affûter : plus tu t\'affines, plus tu vaux',
    'Tu l\'emportes par la précision et le goût ; le détail est ta valeur ajoutée',
    'Tu es une rivière : la vision et le mouvement t\'apportent des occasions',
    'L\'intuition et la patience sont tes dons, qui accumulent en silence',
  ],
  es: [
    'Creces como un árbol hacia arriba: cuanto más hondo el oficio, más valor acumulas',
    'Tu fuerza es la flexibilidad: haces florecer recursos dormidos',
    'Tu valor se ve primero y se valora después: cuanto más grande el escenario, más brillas',
    'Eres una lámpara constante: la confianza crece con la profundidad paciente',
    'Eres la base que sostiene: guarda tu ritmo y cargarás con el conjunto',
    'Sabes cultivar e integrar: los recursos echan raíces en tus manos',
    'Eres una hoja por afilar: cuanto más te pules, más vales',
    'Ganas por precisión y buen gusto; el detalle es tu valor añadido',
    'Eres un río caudaloso: la visión y el movimiento te traen oportunidades',
    'La intuición y la paciencia son tus dones, que acumulan en silencio',
  ],
  th: [
    'คุณเติบโตดั่งต้นไม้ ยิ่งฝึกฝนลึกซึ้ง คุณค่ายิ่งหนาแน่น',
    'จุดแข็งของคุณคือความยืดหยุ่น ฟื้นทรัพยากรที่หลับใหลให้กลับมามีชีวิต',
    'คุณค่าของคุณถูกมองเห็นก่อน แล้วจึงถูกกำหนดราคา ยิ่งเวทีกว้าง ยิ่งเปล่งประกาย',
    'คุณคือดวงประทีนที่คงที่ สร้างความไว้วางใจด้วยความลึกซึ้งอย่างใจเย็น',
    'คุณคือฐานรากที่แบกรับ รักษาจังหวะไว้ แล้วคุณจะรับภาระใหญ่ได้',
    'คุณเก่งการบ่มเพาะและเชื่อมโยง ให้ทรัพยากรหยั่งรากในมือ',
    'คุณคือดาบที่รอลับคม ยิ่งขัดเกลา ยิ่งมีค่า',
    'คุณชนะด้วยความแม่นยำและรสนิยม รายละเอียดคือมูลค่าเพิ่ม',
    'คุณคือแม่น้ำที่ไหล วิสัยทัศน์และการเคลื่อนไหวนำโอกาสมา',
    'ความเข้าใจลึกซึ้งและความอดทนคือของขวัญ สั่งสมอย่างเงียบขรึมแต่มั่นคง',
  ],
  vi: [
    'Bạn lớn lên như một cái cây: nghề càng sâu, giá trị càng dày',
    'Thế mạnh của bạn là sự mềm dẻo, biết đánh thức những nguồn lực đang ngủ quên',
    'Giá trị của bạn được nhìn thấy trước, được định giá sau — sân khấu càng rộng, bạn càng tỏa sáng',
    'Bạn là ngọn đèn ổn định, tích lũy niềm tin bằng sự bền bỉ sâu sắc',
    'Bạn là nền móng chịu lực: giữ vững nhịp độ là gánh được đại cục',
    'Bạn giỏi vun trồng và kết nối, để nguồn lực bén rễ trong tay mình',
    'Bạn là lưỡi kiếm chờ rèn: càng mài càng có giá',
    'Bạn thắng bằng sự chính xác và gu thẩm mỹ; chi tiết là phần giá trị gia tăng',
    'Bạn là dòng sông chảy: tầm nhìn và sự di chuyển mang đến cơ hội',
    'Sự thấu hiểu và kiên nhẫn là món quà của bạn, tích lũy lặng lẽ mà chắc chắn',
  ],
});

/** 五行最旺(5：金木水火土) → 底层杠杆 */
export const ELEM_TRAIT = Object.freeze({
  zh: [
    '执行与决断是你的杠杆——把标准立起来，价值自然被看见',
    '生长与创造是你的节奏——深耕一技，财富随之抽枝',
    '流动与洞察是你的优势——读懂走势，是你的护城河',
    '热情与表达是你的燃料——先被记住，再被选择',
    '承载与积累是你的底盘——慢，但每一步都算数',
  ],
  en: [
    'Discipline and decisiveness are your leverage: set the standard and your value shows',
    'Growth and creation are your rhythm: master one craft and abundance branches out',
    'Flow and insight are your edge: reading the current is your moat',
    'Warmth and expression are your fuel: be remembered first, chosen next',
    'Bearing and accumulation are your foundation: slow, but every step counts',
  ],
  fr: [
    'Rigueur et décisions sont ton levier : pose le standard et ta valeur apparaît',
    'Croissance et création sont ton rythme : cultive un art et l\'abondance ramifie',
    'Flux et perspicacité sont ton atout : lire le courant est ta protection',
    'Chaleur et expression sont ton carburant : on se souvient de toi, puis on te choisit',
    'Endurance et accumulation sont ton socle : lent, mais chaque pas compte',
  ],
  es: [
    'Disciplina y decisión son tu palanca: fija el estándar y tu valor se muestra',
    'Crecimiento y creación son tu ritmo: domina un oficio y la abundancia se ramifica',
    'Fluir y perspicacia son tu ventaja: leer la corriente es tu foso defensivo',
    'Calor y expresión son tu combustible: primero te recuerdan, después te eligen',
    'Sostén y acumulación son tu base: lento, pero cada paso cuenta',
  ],
  th: [
    'วินัยและการตัดสินใจคือกุญแจของคุณ ตั้งมาตรฐานไว้ คุณค่าจึงปรากฏ',
    'การเติบโตและการสร้างสรรค์คือจังหวะของคุณ ฝึกฝนให้ลึก ความมั่งคั่งจึงแตกกิ่ง',
    'การปรับตัวและความเข้าใจคือจุดแข็ง การอ่านกระแสคือแนวป้องกันของคุณ',
    'ความอบอุ่นและการแสดงออกคือเชื้อเพลิง ถูกจดจำก่อน แล้วถูกเลือก',
    'การรับใส่และการสั่งสมคือรากฐาน ช้า แต่ทุกก้าวมีค่า',
  ],
  vi: [
    'Kỷ luật và quyết đoán là đòn bẩy: đặt chuẩn mực, giá trị tự hiển hiện',
    'Tăng trưởng và sáng tạo là nhịp điệu: tinh thông một nghề, sự sung túc sẽ đơm nhánh',
    'Linh hoạt và thấu hiểu là lợi thế: đọc được dòng chảy là hào nước của bạn',
    'Nhiệt huyết và biểu đạt là nhiên liệu: được nhớ đến trước, được chọn sau',
    'Chịu đựng và tích lũy là nền móng: chậm, nhưng mỗi bước đều có giá trị',
  ],
});

/** 星座 12 天赋短语 [head, tail]：head 用于太阳 / 上升 / 木星；tail 仅太阳 */
export const SIGN_GIFT = Object.freeze({
  zh: [
    ['敢为人先的开拓力', '你适合打头阵'],
    ['稳健的建造力', '你擅长把价值沉淀下来'],
    ['灵动的连接力', '信息与人脉是你的放大器'],
    ['细腻的守护力', '你懂得让资源有安全感'],
    ['明亮的感染力', '你天生能让价值被看见'],
    ['精密的打磨力', '你的严谨就是品质背书'],
    ['优雅的平衡力', '你擅长把关系炼成议价力'],
    ['深邃的洞察力', '你能在复杂局面里看见本质'],
    ['开阔的远见力', '你的格局带来更多可能'],
    ['沉稳的建构力', '你擅长把目标拆成台阶'],
    ['独立的原创力', '你总能找到不一样的解法'],
    ['丰沛的共感力', '你的直觉是稀缺的软实力'],
  ],
  en: [
    ['the courage to go first', 'you are built to open the way'],
    ["a builder's steadiness", 'you turn value into lasting ground'],
    ['a nimble gift for connection', 'information and people are your amplifiers'],
    ['a caring instinct to protect', 'you know how to make resources feel safe'],
    ['a bright, magnetic presence', 'you naturally let value be seen'],
    ['a precise gift for refinement', 'your rigor is your quality mark'],
    ['an elegant sense of balance', 'you turn relationships into fair value'],
    ['a penetrating insight', 'you see the essence inside complexity'],
    ['an expansive sense of vision', 'your horizons open more possibilities'],
    ['a calm gift for building', 'you turn goals into steps'],
    ['an independent streak of originality', 'you keep finding a different way'],
    ['a deep well of empathy', 'your intuition is a rare, gentle strength'],
  ],
  fr: [
    ['le courage d\'ouvrir la voie', 'tu es fait pour avancer le premier'],
    ['la constance d\'un bâtisseur', 'tu fais de la valeur un sol durable'],
    ['le don souple de la connexion', 'l\'information et les personnes sont tes amplificateurs'],
    ['un instinct attentif qui protège', 'tu sais rendre les ressources sûres'],
    ['une présence lumineuse et magnétique', 'tu laisses naturellement la valeur se voir'],
    ['le don précis de la finition', 'ta rigueur est ta signature de qualité'],
    ['un sens élégant de l\'équilibre', 'tu transformes les relations en valeur juste'],
    ['une perspicacité qui pénètre', 'tu vois l\'essence au cœur de la complexité'],
    ['une vision ouverte et large', 'tes horizons ouvrent plus de possibles'],
    ['un calme talent de constructeur', 'tu transformes les objectifs en marches'],
    ['une originalité indépendante', 'tu trouves toujours une autre voie'],
    ['un puits profond d\'empathie', 'ton intuition est une force douce et rare'],
  ],
  es: [
    ['el valor de abrir camino', 'estás hecho para ir primero'],
    ['la constancia de un constructor', 'conviertes el valor en terreno duradero'],
    ['el don ágil de la conexión', 'la información y las personas son tus amplificadores'],
    ['un instinto atento que protege', 'sabes dar seguridad a los recursos'],
    ['una presencia luminosa y magnética', 'dejas que el valor se vea con naturalidad'],
    ['el don preciso del acabado', 'tu rigor es tu sello de calidad'],
    ['un sentido elegante del equilibrio', 'conviertes las relaciones en valor justo'],
    ['una perspicacia que penetra', 'ves la esencia en medio de la complejidad'],
    ['una visión abierta y amplia', 'tus horizontes abren más posibilidades'],
    ['un talento sereno para construir', 'conviertes las metas en escalones'],
    ['una originalidad independiente', 'siempre encuentras otra manera'],
    ['un pozo profundo de empatía', 'tu intuición es una fuerza suave y escasa'],
  ],
  th: [
    ['ความกล้านำหน้า', 'คุณเหมาะเป็นผู้เปิดทาง'],
    ['ความมั่นคงแบบผู้สร้าง', 'คุณเปลี่ยนคุณค่าให้เป็นรากฐานที่ยั่งยืน'],
    ['ความคล่องแคล่วในการเชื่อมต่อ', 'ข้อมูลและผู้คนคือตัวขยายพลังของคุณ'],
    ['สัญชาตญาณที่ปกป้องอย่างละเอียดอ่อน', 'คุณรู้วิธีทำให้ทรัพยากรมั่นคงปลอดภัย'],
    ['ความน่าดึงดูดที่ส่องสว่าง', 'คุณทำให้คุณค่าถูกมองเห็นได้โดยธรรมชาติ'],
    ['ความประณีตในการขัดเกลา', 'ความพิถีพิถันคือเครื่องการันตีคุณภาพของคุณ'],
    ['ความรู้สึกสมดุลอันงดงาม', 'คุณเปลี่ยนความสัมพันธ์ให้เป็นมูลค่าที่เป็นธรรม'],
    ['ความเข้าใจที่ลึกซึ้ง', 'คุณมองเห็นแก่นแท้ท่ามกลางความซับซ้อน'],
    ['วิสัยทัศน์ที่กว้างไกล', 'มุมมองของคุณเปิดประตูสู่โอกาสมากมาย'],
    ['ความสุขุมในการสร้าง', 'คุณแบ่งเป้าหมายให้เป็นขั้นบันได'],
    ['ความเป็นต้นฉบับอย่างอิสระ', 'คุณมักพบทางเลือกที่ไม่เหมือนใคร'],
    ['ความเห็นใจที่ลึกและเอ่อล้น', 'สัญชาตญาณของคุณคือพลังอ่อนโยนที่หายาก'],
  ],
  vi: [
    ['bản lĩnh đi đầu', 'bạn sinh ra để mở đường'],
    ['sự vững chãi của người kiến tạo', 'bạn biến giá trị thành nền móng bền lâu'],
    ['khả năng kết nối linh hoạt', 'thông tin và con người là bộ khuếch đại của bạn'],
    ['trực giác che chở tinh tế', 'bạn biết cách để nguồn lực an toàn'],
    ['sức hút rực rỡ', 'bạn khiến giá trị được nhìn thấy một cách tự nhiên'],
    ['khả năng tinh chỉnh chính xác', 'sự nghiêm cẩn là bảo chứng chất lượng của bạn'],
    ['cảm giác cân bằng thanh lịch', 'bạn biến các mối quan hệ thành giá trị công bằng'],
    ['con mắt thấu suốt', 'bạn nhìn ra bản chất trong muôn vẻ phức tạp'],
    ['tầm nhìn rộng mở', 'cái nhìn của bạn mang đến nhiều khả năng hơn'],
    ['tài xây dựng điềm tĩnh', 'bạn biến mục tiêu thành từng bậc thang'],
    ['chất riêng độc lập', 'bạn luôn tìm ra cách riêng'],
    ['nguồn cảm thông sâu nặng', 'trực giác của bạn là một sức mạnh dịu dàng và hiếm có'],
  ],
});

/** 八卦(8) → 卦性 */
export const TRIGRAM_TRAIT = Object.freeze({
  zh: ['刚健自强，宜主动立规矩', '以沟通悦人，宜谈合作', '明察秋毫，宜打磨品牌与光亮', '行动力强，宜在变动中开局', '渗透力强，宜以柔克刚', '深藏险中有机遇，宜先做足功课', '知止而后定，宜先稳住再推进', '厚道能承载，宜以可靠换信任'],
  en: [
    'strength that sets the rule — lead with initiative',
    'the art of glad communication — good for partnership talks',
    'clarity that brightens — good for polishing your craft',
    'startling motion — good for opening amid change',
    'gentle penetration — softness that works patiently',
    'depth with hidden opportunity — do the homework first',
    'knowing when to stop — steady first, then advance',
    'the capacity to carry — reliability earns trust',
  ],
  fr: [
    'la force qui pose la règle — avance avec initiative',
    'l\'art de la communication joyeuse — propice aux entretiens de partenariat',
    'la clarté qui illumine — propice à polir ton art',
    'le mouvement qui réveille — propice pour ouvrir en pleine transition',
    'la pénétration douce — la souplesse qui agit patiemment',
    'la profondeur et son occasion cachée — fais tes devoirs d\'abord',
    'savoir s\'arrêter — affermis d\'abord, puis avance',
    'la capacité à porter — la fiabilité gagne la confiance',
  ],
  es: [
    'la fuerza que fija la norma — lidera con iniciativa',
    'el arte de la comunicación alegre — propicio para hablar de alianzas',
    'la claridad que ilumina — propicio para pulir tu oficio',
    'el movimiento que despierta — propicio para abrir en pleno cambio',
    'la penetración suave — la flexibilidad que actúa con paciencia',
    'la profundidad y su oportunidad oculta — haz la tarea primero',
    'saber detenerse — afianza primero y luego avanza',
    'la capacidad de sostener — la fiabilidad gana confianza',
  ],
  th: [
    'พลังที่วางกติกา นำด้วยความคิดริเริ่ม',
    'ศิลปะของการสื่อสารอย่างเบิกบาน เหมาะกับการหารือร่วมมือ',
    'ความกระจ่างใสที่ส่องสว่าง เหมาะกับการขัดเกลาฝีมือ',
    'การเคลื่อนไหวที่ปลุกตื่น เหมาะกับการเริ่มต้นท่ามกลางการเปลี่ยนแปลง',
    'การเข้าถึงอย่างนุ่มนวล ความยืดหยุ่นที่ลงมืออย่างใจเย็น',
    'ความลึกที่ซ่อนโอกาส ทำการบ้านให้ดีก่อน',
    'รู้จักหยุด มั่นคงก่อน แล้วค่อยก้าวต่อ',
    'ความสามารถในการรับใส่ ความน่าเชื่อถือนำมาซึ่งความไว้วางใจ',
  ],
  vi: [
    'sức mạnh đặt ra chuẩn mực — hãy dẫn dắt bằng chủ động',
    'nghệ thuật giao tiếp vui vẻ — thuận để đàm phán hợp tác',
    'sự sáng tỏ rực rỡ — thuận để tôi luyện tay nghề',
    'chuyển động thức tỉnh — thuận để khởi đầu giữa lúc biến đổi',
    'thâm nhập nhẹ nhàng — sự mềm dẻo hành động kiên nhẫn',
    'chiều sâu ẩn cơ hội — hãy chuẩn bị kỹ trước',
    'biết điểm dừng — vững vàng trước rồi mới tiến',
    'khả năng gánh vác — sự đáng tin mang lại niềm tin',
  ],
});

/** 第 2 宫（进账节奏）按四元素(4：火土风水) */
export const HOUSE2_TRAIT = Object.freeze({
  zh: ['进账靠主动出击', '进账靠稳扎稳打', '进账靠连接与信息', '进账靠信任与洞察'],
  en: ['income follows initiative', 'income follows steady building', 'income follows connection and information', 'income follows trust and insight'],
  fr: ['les revenus suivent l\'initiative', 'les revenus suivent une construction régulière', 'les revenus suivent la relation et l\'information', 'les revenus suivent la confiance et l\'intuition'],
  es: ['los ingresos siguen la iniciativa', 'los ingresos siguen una construcción constante', 'los ingresos siguen la conexión y la información', 'los ingresos siguen la confianza y la intuición'],
  th: ['รายได้ตามหลังความคิดริเริ่ม', 'รายได้ตามหลังการสร้างอย่างมั่นคง', 'รายได้ตามหลังการเชื่อมต่อและข้อมูล', 'รายได้ตามหลังความไว้วางใจและความเข้าใจ'],
  vi: ['thu nhập theo sự chủ động', 'thu nhập theo sự xây dựng bền bỉ', 'thu nhập theo kết nối và thông tin', 'thu nhập theo niềm tin và sự thấu hiểu'],
});

/** 第 8 宫（深度合作）按四元素(4：火土风水) */
export const HOUSE8_TRAIT = Object.freeze({
  zh: ['你是合作里的点火人', '你适合长期可靠的合作', '你是深度合作的沟通桥', '你靠洞察赢得深度合作'],
  en: ['you are the spark in a partnership', 'you thrive in long, dependable partnerships', 'you are the bridge in deep collaboration', 'you win deep partnership through insight'],
  fr: ['tu es l\'étincelle d\'un partenariat', 'tu t\'épanouis dans les partenariats longs et fiables', 'tu es le pont d\'une collaboration profonde', 'tu gagnes les partenariats profonds par ta perspicacité'],
  es: ['eres la chispa de una asociación', 'floreces en alianzas largas y fiables', 'eres el puente de una colaboración profunda', 'ganas las alianzas profundas por tu perspicacia'],
  th: ['คุณคือประกายไฟของความร่วมมือ', 'คุณเติบโตในความร่วมมือที่ยาวนานและเชื่อถือได้', 'คุณคือสะพานของความร่วมมือเชิงลึก', 'คุณชนะความร่วมมือเชิงลึกด้วยความเข้าใจ'],
  vi: ['bạn là tia lửa trong sự cộng tác', 'bạn phát triển trong các mối hợp tác lâu dài, đáng tin', 'bạn là cây cầu của sự cộng tác sâu sắc', 'bạn chinh phục sự hợp tác sâu sắc bằng sự thấu hiểu'],
});

/** 土星功课按三态(3：基本 / 固定 / 变动) */
export const MODE_LESSON = Object.freeze({
  zh: ['先立方向再出发', '先守住已有的积累', '先给习惯划一道边界'],
  en: ['to set direction before setting out', 'to protect what you have already built', 'to draw a boundary around habit'],
  fr: ['de poser le cap avant de partir', 'de protéger ce que tu as déjà bâti', 'de tracer une limite à tes habitudes'],
  es: ['fijar el rumbo antes de partir', 'proteger lo que ya construiste', 'trazar un límite a tus hábitos'],
  th: ['การตั้งทิศทางก่อนออกเดินทาง', 'การปกป้องสิ่งที่สร้างไว้แล้ว', 'การกำหนดขอบเขตให้กับความเคยชิน'],
  vi: ['định hướng trước khi bước đi', 'bảo vệ những gì mình đã xây dựng', 'vạch ra ranh giới cho thói quen'],
});

/** 显式降级声明：noTime＝缺出生分钟（不出具上升与宫位）；noMatrix＝本命盘整体缺席（仅日期派生） */
export const DEGRADE_NOTE = Object.freeze({
  zh: { noTime: '上升待校准（缺出生分钟，不臆造宫位）。', noMatrix: '本命盘待校准（暂按生日推演）。' },
  en: { noTime: 'Rising sign pending (birth minute unknown — no house is invented).', noMatrix: 'Natal chart pending calibration (derived from birth date for now).' },
  fr: { noTime: 'Ascendant à préciser (minute de naissance inconnue — aucune maison n\'est inventée).', noMatrix: 'Thème natal à calibrer (déduit de la date de naissance pour l\'instant).' },
  es: { noTime: 'Ascendente pendiente (minuto de nacimiento desconocido — no se inventa ninguna casa).', noMatrix: 'Carta natal pendiente de calibrar (deducida por ahora de la fecha de nacimiento).' },
  th: { noTime: 'อัสนียังรอปรับเทียบ (ไม่ทราบนาทีเกิด จึงไม่กำหนดบ้านใด ๆ)', noMatrix: 'แผนภูมิเกิดยังรอปรับเทียบ (ชั่วคราวคำนวณจากวันเกิด)' },
  vi: { noTime: 'Mọc đang chờ hiệu chỉnh (không rõ phút sinh — không bịa ra cung nào).', noMatrix: 'Lá số gốc đang chờ hiệu chỉnh (tạm suy từ ngày sinh).' },
});
