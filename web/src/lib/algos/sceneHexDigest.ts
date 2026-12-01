// 🤝 E160-刀一（主公军令 2026-11-29）：64 卦 × 商道/挚友 分卦解读六语词典（纯函数，零外部依赖）
//   · 情爱（romance）＝既有 relationshipMeaning 逐字节不变；商道/挚友＝本词典按卦序逐卦给出独立解读。
//   · 词条为权威手写六语（zh/en/fr/es/th/vi），严禁机翻；严禁情爱/配对穿帮词（姻缘/感情/婚/恋/配对/缘分/attraction/classique/pareja…）。
//   · 占位符：${L} 爻位序号。缺卦/缺语 ⇒ 空串（由 sceneI18n 兜底到等级通读，绝不回显情爱文案）。

import type { PairScene, SceneLang } from './sceneI18n';
import { HEX_SCENE_BUSINESS_A, HEX_SCENE_BUSINESS_B, HEX_SCENE_BUSINESS_C, HEX_SCENE_BUSINESS_D } from './sceneHexBusiness';
import { HEX_SCENE_FRIENDSHIP_A, HEX_SCENE_FRIENDSHIP_B, HEX_SCENE_FRIENDSHIP_C, HEX_SCENE_FRIENDSHIP_D } from './sceneHexFriendship';

export type SceneHexRow = Record<SceneLang, string>;

const TABLE: Record<PairScene, Record<number, SceneHexRow>> = {
  business: Object.assign({}, HEX_SCENE_BUSINESS_A, HEX_SCENE_BUSINESS_B, HEX_SCENE_BUSINESS_C, HEX_SCENE_BUSINESS_D),
  friendship: Object.assign({}, HEX_SCENE_FRIENDSHIP_A, HEX_SCENE_FRIENDSHIP_B, HEX_SCENE_FRIENDSHIP_C, HEX_SCENE_FRIENDSHIP_D),
};

/** 六语白名单（非法 ⇒ en） */
function _lang(raw: unknown): SceneLang {
  return raw === 'zh' || raw === 'en' || raw === 'fr' || raw === 'es' || raw === 'th' || raw === 'vi' ? raw : 'en';
}

/** 分卦场景解读：商道/挚友 ⇒ 逐卦文案；情爱/非法场景或缺卦 ⇒ ''（调用方走原字典/兜底） */
export function sceneHexReading(scene: unknown, hexNum: number, lang: unknown): string {
  if (scene !== 'business' && scene !== 'friendship') return '';
  const row = TABLE[scene][hexNum];
  return row ? String(row[_lang(lang)] || row.en || '') : '';
}

/** 词典完备性自检（闸门用）：64 卦 × 2 场景 × 6 语 全非空 */
export function sceneHexDigestComplete(): boolean {
  for (const sc of ['business', 'friendship'] as PairScene[]) {
    for (let n = 1; n <= 64; n++) {
      const row = TABLE[sc][n];
      if (!row) return false;
      for (const l of ['zh', 'en', 'fr', 'es', 'th', 'vi'] as SceneLang[]) if (!row[l] || !row[l].trim()) return false;
    }
  }
  return true;
}

/* ── 爻位场景解读（初/二/三/四/五/上 × 商道/挚友 × 六语）── */
const LINE_ROWS: Record<PairScene, Record<number, SceneHexRow>> = {
  business: {
    1: { zh: '初爻动：根基在变，合作的地基需要重新夯实——先把共识与规则立稳', en: 'Line 1 changes: the foundation is shifting — re-solidify consensus and rules first', fr: 'La ligne 1 change : les fondations bougent — consolidez d\'abord consensus et règles', es: 'La línea 1 cambia: la base se mueve — consoliden primero consenso y reglas', th: 'เส้น 1 เปลี่ยน: รากฐานกำลังขยับ ต้องวางฉันทามติและกติกาให้มั่นก่อน', vi: 'Hào 1 động: nền móng đang đổi — củng cố lại đồng thuận và nguyên tắc trước' },
    2: { zh: '二爻动：中位得正，是稳住合作节奏的好位置——守住本分，循序推进', en: 'Line 2 changes: a centred position — good for steadying the working rhythm; hold your role and advance in order', fr: 'La ligne 2 change : position centrée — bonne pour stabiliser le rythme ; tenez votre rôle et avancez en ordre', es: 'La línea 2 cambia: posición centrada — buena para estabilizar el ritmo; sostengan su rol y avancen en orden', th: 'เส้น 2 เปลี่ยน: ตำแหน่งกลาง เหมาะกับการคุมจังหวะให้มั่น ยึดหน้าที่และก้าวไปตามลำดับ', vi: 'Hào 2 động: vị trí trung chính — tốt để giữ nhịp hợp tác; giữ đúng vai và tiến theo trình tự' },
    3: { zh: '三爻动：转折点，内部分歧容易在此浮现——把话摆到台面上，别让它发酵', en: 'Line 3 changes: a turning point where internal differences surface — put them on the table before they fester', fr: 'La ligne 3 change : un tournant où les différences internes apparaissent — mettez-les sur la table avant qu\'elles n\'enveniment', es: 'La línea 3 cambia: punto de inflexión donde afloran diferencias internas — pónganlas sobre la mesa antes de que se agraven', th: 'เส้น 3 เปลี่ยน: จุดเปลี่ยนที่ความเห็นต่างภายในมักโผล่ออกมา พูดกันให้เปิดเผยก่อนที่มันจะบานปลาย', vi: 'Hào 3 động: bước ngoặt, bất đồng nội bộ dễ lộ ra — hãy bày ra trước khi nó mưng mủ' },
    4: { zh: '四爻动：近尊位，进入决策层与外部协调的阶段——多倾听、慎表态', en: 'Line 4 changes: close to the decision seat — the stage of coordination and external liaison; listen more, commit carefully', fr: 'La ligne 4 change : proche du siège décisionnel — phase de coordination et de liaison externe ; écoutez plus, engagez-vous prudemment', es: 'La línea 4 cambia: cerca del puesto de decisión — fase de coordinación y enlace externo; escuchen más, comprométanse con cuidado', th: 'เส้น 4 เปลี่ยน: ใกล้ตำแหน่งผู้ตัดสิน เป็นช่วงประสานงานและต่อประสานภายนอก ฟังมาก รับปากอย่างระมัดระวัง', vi: 'Hào 4 động: gần ghế quyết sách — giai đoạn điều phối và kết nối bên ngoài; nghe nhiều, cam kết thận trọng' },
    5: { zh: '五爻动：尊位，主导权与方向感在此定调——谁牵头谁负责，把节奏拿稳', en: 'Line 5 changes: the leading seat — direction and ownership are set here; whoever leads owns the rhythm', fr: 'La ligne 5 change : le siège directeur — direction et responsabilité se décident ici ; qui dirige tient le rythme', es: 'La línea 5 cambia: el puesto de mando — dirección y responsabilidad se definen aquí; quien dirige marca el ritmo', th: 'เส้น 5 เปลี่ยน: ตำแหน่งผู้นำ ทิศทางและความรับผิดชอบถูกกำหนดที่นี่ ใครเป็นหัวหน้าคนนั้นคุมจังหวะ', vi: 'Hào 5 động: ngôi chủ đạo — hướng đi và trách nhiệm được định ở đây; người cầm lái giữ nhịp' },
    6: { zh: '上爻动：阶段收尾，旧局将尽——该收官的收官，新合作留待下一程', en: 'Line 6 changes: the phase is closing out — wrap up what is done and leave the next collaboration for the next leg', fr: 'La ligne 6 change : la phase se termine — clôturez ce qui est fait et gardez la suite pour l\'étape suivante', es: 'La línea 6 cambia: la fase llega a su cierre — cierren lo hecho y dejen la próxima colaboración para el siguiente tramo', th: 'เส้น 6 เปลี่ยน: ช่วงนี้กำลังปิดฉาก เก็บกวาดสิ่งที่เสร็จแล้ว ความร่วมมือใหม่ไว้รอบหน้า', vi: 'Hào 6 động: giai đoạn khép lại — chốt những gì đã xong, hợp tác mới để hành trình sau' },
  },
  friendship: {
    1: { zh: '初爻动：友情的地基在松动或重建——多点耐心，把信任重新养起来', en: 'Line 1 changes: the base of the friendship is settling or rebuilding — be patient and rebuild trust', fr: 'La ligne 1 change : la base de l\'amitié se pose ou se reconstruit — soyez patients et rebâtissez la confiance', es: 'La línea 1 cambia: la base de la amistad se asienta o se reconstruye — tengan paciencia y reconstruyan la confianza', th: 'เส้น 1 เปลี่ยน: รากฐานของมิตรภาพกำลังปรับตัวหรือสร้างใหม่ อดทนหน่อย และบ่มความไว้ใจกันใหม่', vi: 'Hào 1 động: nền của tình bạn đang lắng hoặc dựng lại — hãy kiên nhẫn, dựng lại niềm tin' },
    2: { zh: '二爻动：中位得正，相处找到舒服的节奏——顺其自然，情谊稳步加深', en: 'Line 2 changes: a centred position — you have found a comfortable rhythm; let it be and the bond deepens steadily', fr: 'La ligne 2 change : position centrée — vous avez trouvé un rythme confortable ; laissez faire et le lien s\'approfondit', es: 'La línea 2 cambia: posición centrada — han encontrado un ritmo cómodo; déjenlo ser y el vínculo se profundiza', th: 'เส้น 2 เปลี่ยน: ตำแหน่งกลาง อยู่กันได้ตามจังหวะที่สบาย ปล่อยให้เป็นไปตามธรรมชาติ มิตรภาพจะลึกซึ้งขึ้นอย่างมั่นคง', vi: 'Hào 2 động: vị trí trung chính — hai bạn đã có nhịp dễ chịu; cứ để tự nhiên, tình bạn sâu dần' },
    3: { zh: '三爻动：转折点，小摩擦或误会容易在此出现——及时说开，别让它积成疙瘩', en: 'Line 3 changes: a turning point where small friction or misunderstanding shows up — clear it up before it hardens', fr: 'La ligne 3 change : un tournant où de petits frottements ou malentendus apparaissent — éclairez-les avant qu\'ils ne durcissent', es: 'La línea 3 cambia: punto de inflexión donde aparecen roces o malentendidos — aclárenlos antes de que se endurezcan', th: 'เส้น 3 เปลี่ยน: จุดเปลี่ยนที่มักมีความเสียดทานหรือความเข้าใจผิดเล็กๆ พูดคุยกันให้จบก่อนที่จะกลายเป็นปม', vi: 'Hào 3 động: bước ngoặt, va chạm hoặc hiểu lầm nhỏ dễ xuất hiện — nói rõ trước khi thành khúc mắc' },
    4: { zh: '四爻动：走近彼此圈子的阶段——多了解对方的世界，少替对方下判断', en: 'Line 4 changes: the stage of entering each other\'s circles — learn the other\'s world and judge less', fr: 'La ligne 4 change : la phase d\'entrée dans les cercles de l\'autre — découvrez son monde et jugez moins', es: 'La línea 4 cambia: la fase de entrar en los círculos del otro — conozcan su mundo y juzguen menos', th: 'เส้น 4 เปลี่ยน: ช่วงเข้าใกล้วงของกันและกัน ทำความรู้จักโลกของอีกฝ่ายให้มาก และตัดสินให้น้อยลง', vi: 'Hào 4 động: giai đoạn bước vào vòng quay của nhau — hiểu thế giới của người kia nhiều hơn, phán xét ít hơn' },
    5: { zh: '五爻动：友情进入核心位，彼此成为重要的人——以真心回应这份分量', en: 'Line 5 changes: the friendship moves to a central place — you matter to each other; answer that weight with sincerity', fr: 'La ligne 5 change : l\'amitié prend une place centrale — vous comptez l\'un pour l\'autre ; répondez à ce poids par la sincérité', es: 'La línea 5 cambia: la amistad pasa a un lugar central — son importantes el uno para el otro; respondan a ese peso con sinceridad', th: 'เส้น 5 เปลี่ยน: มิตรภาพเข้าสู่ตำแหน่งหัวใจ กลายเป็นคนสำคัญของกัน ตอบแทนความสำคัญนี้ด้วยความจริงใจ', vi: 'Hào 5 động: tình bạn vào vị trí trung tâm — hai bạn trở nên quan trọng với nhau; đáp lại bằng chân thành' },
    6: { zh: '上爻动：一段相处画上句点或进入新篇——好好道别，也好好开始', en: 'Line 6 changes: one chapter ends or a new one opens — say goodbye well, and begin well too', fr: 'La ligne 6 change : un chapitre se termine ou un autre s\'ouvre — dites au revoir comme il faut, et commencez bien aussi', es: 'La línea 6 cambia: un capítulo termina o se abre otro — despídanse bien y empiecen bien también', th: 'เส้น 6 เปลี่ยน: บทหนึ่งจบลงหรือบทใหม่กำลังเปิด บอกลากันให้ดี และเริ่มต้นให้ดีเช่นกัน', vi: 'Hào 6 động: một chương khép lại hoặc chương mới mở ra — tạm biệt cho tử tế, và bắt đầu cho tử tế' },
  },
};

/** 爻位场景解读（商道/挚友；情爱/非法 ⇒ ''） */
export function sceneHexLineReading(scene: unknown, line: number, lang: unknown): string {
  if (scene !== 'business' && scene !== 'friendship') return '';
  const row = LINE_ROWS[scene][line];
  return row ? String(row[_lang(lang)] || row.en || '') : '';
}
