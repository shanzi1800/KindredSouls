// 🤝 E161-刀四（主公军令 2026-12-02）：情爱 64 卦「高定校准语系」六语词典（索引＋爻位）
//   · 取代旧 relationshipMeaning 的「凶。/大凶。」与恐吓字眼——挑战卦一律改写为校准语系（如实指出课题、给方向与温度）。
//   · 纯函数、零外部依赖（前后端与闸门皆可直接消费；与 sceneHexDigest.ts 同形制）。
//   · 情爱爻位指引补强：与商道/挚友同深度（中位得正／转折点／尊位定调…），退役泛泛模板句。
//   · 缺卦/缺语 ⇒ 空串（iching.ts 兜底旧字典，绝不空白）。

import type { SceneLang } from './sceneI18n';
import { HEX_SCENE_ROMANCE_A } from './sceneHexRomance_A';
import { HEX_SCENE_ROMANCE_B } from './sceneHexRomance_B';
import { HEX_SCENE_ROMANCE_C } from './sceneHexRomance_C';
import { HEX_SCENE_ROMANCE_D } from './sceneHexRomance_D';

export type SceneHexRow = Record<SceneLang, string>;

const TABLE: Record<number, SceneHexRow> = Object.assign({}, HEX_SCENE_ROMANCE_A, HEX_SCENE_ROMANCE_B, HEX_SCENE_ROMANCE_C, HEX_SCENE_ROMANCE_D);

/** 六语白名单（非法 ⇒ en） */
function _lang(raw: unknown): SceneLang {
  return raw === 'zh' || raw === 'en' || raw === 'fr' || raw === 'es' || raw === 'th' || raw === 'vi' ? raw : 'en';
}

/** 情爱分卦校准解读（64 卦 × 六语）；非法卦序/缺语 ⇒ ''（调用方兜底旧字典） */
export function romanceHexReading(hexNum: number, lang: unknown): string {
  const row = TABLE[hexNum];
  return row ? String(row[_lang(lang)] || row.en || '') : '';
}

/** 词典完备性自检（闸门用）：64 卦 × 6 语 全非空 */
export function romanceHexDigestComplete(): boolean {
  for (let n = 1; n <= 64; n++) {
    const row = TABLE[n];
    if (!row) return false;
    for (const l of ['zh', 'en', 'fr', 'es', 'th', 'vi'] as SceneLang[]) if (!row[l] || !row[l].trim()) return false;
  }
  return true;
}

/** 恐吓字眼黑名单（闸门用）：情爱校准语系六语零命中 */
export const ROMANCE_FORBIDDEN: Record<SceneLang, string[]> = {
  zh: ['凶', '背叛', '欺骗', '痛苦', '伤害', '危机', '小人', '分手', '两败俱伤', '桃花劫', '不可告人', '崩溃', '绝境'],
  en: ['betrayal', 'deceit', 'break-up', 'misery', 'toxic', 'doomed'],
  fr: ['trahison', 'tromperie', 'rupture', 'misère', 'maudit'],
  es: ['traición', 'engaño', 'ruptura', 'miseria', 'maldito'],
  th: ['การทรยศ', 'การหลอกลวง', 'เลิกรา', 'ทุกข์ทรมาน', 'ซวยโซ'],
  vi: ['phản bội', 'lừa dối', 'chia tay', 'đau khổ', 'đáng nguyền rủa'],
};
export function romanceHexForbiddenHits(): string[] {
  const hits: string[] = [];
  for (let n = 1; n <= 64; n++) {
    const row = TABLE[n];
    if (!row) { hits.push(`missing:${n}`); continue; }
    for (const l of ['zh', 'en', 'fr', 'es', 'th', 'vi'] as SceneLang[]) {
      const t = String(row[l] || '').toLowerCase();
      for (const w of ROMANCE_FORBIDDEN[l]) if (t.includes(w.toLowerCase())) hits.push(`${n}:${l}:${w}`);
    }
  }
  return hits;
}

/* ── 情爱爻位指引（初/二/三/四/五/上 × 六语）——与商道/挚友同深度 ── */
const ROMANCE_LINE_ROWS: Record<number, SceneHexRow> = {
  1: {
    zh: '初爻动：根基在变，关系的地基正在重新夯实——多点耐心，把安全感先养起来',
    en: 'Line 1 changes: the foundation is shifting and the ground of the bond is being relaid — be patient and let a sense of safety grow first',
    fr: 'La ligne 1 change : les fondations bougent et la base du lien se refait — soyez patients et laissez d’abord grandir le sentiment de sécurité',
    es: 'La línea 1 cambia: la base se mueve y el terreno del vínculo se está rehaciendo; tengan paciencia y dejen crecer primero la seguridad',
    th: 'เส้นแรกเคลื่อน รากฐานกำลังเปลี่ยน พื้นฐานของความสัมพันธ์กำลังวางใหม่ ใจเย็นขึ้น บ่มความรู้สึกปลอดภัยให้เติบโตก่อน',
    vi: 'Hào 1 động: nền móng đang chuyển, nền tảng của mối quan hệ đang được đặt lại — thêm kiên nhẫn, nuôi cảm giác an toàn trước đã',
  },
  2: {
    zh: '二爻动：中位得正，是相处里最舒服的位置——守住本分与温柔，感情稳步加深',
    en: 'Line 2 changes: a centred, correct position — the most comfortable place in the bond; hold your role with gentleness and affection deepens steadily',
    fr: 'La ligne 2 change : position centrée et juste — la place la plus confortable du lien ; tenez votre rôle avec douceur et l’affection s’approfondit',
    es: 'La línea 2 cambia: posición centrada y correcta, el lugar más cómodo del vínculo; mantengan su papel con ternura y el cariño se profundiza',
    th: 'เส้นที่สองเคลื่อน ตำแหน่งกลางที่ถูกต้อง เป็นตำแหน่งที่สบายใจที่สุดในการอยู่ด้วยกัน รักษาหน้าที่และความอ่อนโยน ความรู้สึกจะลึกซึ้งขึ้นอย่างมั่นคง',
    vi: 'Hào 2 động: vị trí trung chính — chỗ dễ chịu nhất khi ở bên nhau; giữ đúng vai và sự dịu dàng, tình cảm sẽ sâu thêm vững vàng',
  },
  3: {
    zh: '三爻动：转折点，小摩擦或情绪容易在此浮现——及时说开，别让它积成疙瘩',
    en: 'Line 3 changes: a turning point where small friction or emotion tends to surface — clear it up promptly before it hardens',
    fr: 'La ligne 3 change : un tournant où petites frictions et émotions remontent facilement — clarifiez sans attendre avant que cela ne durcisse',
    es: 'La línea 3 cambia: un punto de inflexión donde la pequeña fricción o la emoción tienden a aparecer; aclárenlo pronto antes de que se endurezca',
    th: 'เส้นที่สามเคลื่อน จุดเปลี่ยน ความขัดแย้งเล็ก ๆ หรืออารมณ์มักปรากฏตรงนี้ รีบพูดคุยกันให้จบก่อนที่มันจะสะสมเป็นปมใจ',
    vi: 'Hào 3 động: bước ngoặt, ma sát nhỏ hoặc cảm xúc dễ nổi lên ở đây — nói rõ kịp thời, đừng để tích thành khúc mắc',
  },
  4: {
    zh: '四爻动：走近彼此生活与圈子的阶段——多了解对方的世界，少替对方下判断',
    en: 'Line 4 changes: the stage of entering each other’s lives and circles — learn the other’s world and judge less',
    fr: 'La ligne 4 change : la phase d’entrée dans la vie et les cercles de l’autre — découvrez le monde de l’autre et jugez moins',
    es: 'La línea 4 cambia: la etapa de entrar en la vida y los círculos del otro; conozcan el mundo del otro y juzguen menos',
    th: 'เส้นที่สี่เคลื่อน ขั้นของการเข้าไปในชีวิตและวงการของกันและกัน ทำความรู้จักโลกของอีกฝ่ายให้มากขึ้น ลดการตัดสินแทนกันลง',
    vi: 'Hào 4 động: giai đoạn bước vào cuộc sống và vòng bạn bè của nhau — hiểu thế giới của người kia nhiều hơn, phán xét thay họ ít hơn',
  },
  5: {
    zh: '五爻动：尊位，关系的方向感在此定调——把认真与承诺说出口，让彼此安心',
    en: 'Line 5 changes: the honoured seat — the direction of the bond is set here; say your seriousness and commitment out loud and put each other at ease',
    fr: 'La ligne 5 change : le siège honoré — la direction du lien se décide ici ; dites à voix haute votre sérieux et votre engagement pour rassurer l’autre',
    es: 'La línea 5 cambia: el asiento honrado; la dirección del vínculo se fija aquí; digan en voz alta su seriedad y compromiso y tranquilícense el uno al otro',
    th: 'เส้นที่ห้าเคลื่อน ตำแหน่งสูงสุด ทิศทางของความสัมพันธ์ถูกกำหนดที่นี่ พูดความจริงจังและคำมั่นออกมา ให้ทั้งสองสบายใจ',
    vi: 'Hào 5 động: vị trí tôn quý — hướng đi của mối quan hệ được định ở đây; hãy nói ra sự nghiêm túc và cam kết để cả hai yên lòng',
  },
  6: {
    zh: '上爻动：一段相处画上句点或进入新篇——好好道别，也好好开始',
    en: 'Line 6 changes: one chapter closes or a new one opens — say goodbye well, and begin well too',
    fr: 'La ligne 6 change : un chapitre se ferme ou un autre s’ouvre — dites au revoir avec grâce, et commencez bien aussi',
    es: 'La línea 6 cambia: un capítulo se cierra o uno nuevo se abre; despídanse bien y comiencen bien también',
    th: 'เส้นบนสุดเคลื่อน บทหนึ่งจบลงหรือบทใหม่เริ่มขึ้น บอกลากันอย่างดี และเริ่มต้นใหม่อย่างดีเช่นกัน',
    vi: 'Hào 6 động: một chương khép lại hoặc chương mới mở ra — tạm biệt cho tử tế, và bắt đầu cho đàng hoàng',
  },
};

/** 情爱爻位指引（1–6 × 六语；非法 ⇒ ''） */
export function romanceHexLineReading(line: number, lang: unknown): string {
  const row = ROMANCE_LINE_ROWS[line];
  return row ? String(row[_lang(lang)] || row.en || '') : '';
}
export function romanceHexLineComplete(): boolean {
  for (let n = 1; n <= 6; n++) {
    const row = ROMANCE_LINE_ROWS[n];
    if (!row) return false;
    for (const l of ['zh', 'en', 'fr', 'es', 'th', 'vi'] as SceneLang[]) if (!row[l] || !row[l].trim()) return false;
  }
  return true;
}
