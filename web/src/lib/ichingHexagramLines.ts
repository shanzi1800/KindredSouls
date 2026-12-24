// ichingHexagramLines.ts —— 易经卦象「卦名 / 卦序 → 爻线」1:1 映射表（纯前端，无副依赖）
// 🔮 E172.7（主公军令 2026-12-24）：易经卦象 Logo 动态绘卦的数据层。
//
// 真值来源（两处，均只读、不改）：
//   · 六十四卦：web/src/lib/algos/iching.ts 的 HEXAGRAMS 表（卦序 1–64，文王卦序）的卦名——「天水讼」= 上天下水、
//     「乾为天」= 上乾下乾；卦名前两字可直接读出上下卦者按卦名取爻，其余（如「雷丰」）按引擎 symbol 取爻。
//     本表与引擎 symbol 仅 2 处不同（4 蒙、56 旅：引擎 symbol 与其自身卦名不符，此处以卦名 / 文王卦序为准）；
//     audit-e1727 逐卦交叉核对，差异集合超出这 2 处即红。
//   · 八卦：先天八卦爻画（自下而上）。/wealth/report 接口返回的 iching.hexName 即八卦卦名（按响应语种本地化）。
//
// 爻线编码：字符串自下而上（初爻在第 0 位），'1' = 阳爻（完整横线），'0' = 阴爻（居中断开）。

/** 八卦爻画（自下而上，初爻在前） */
export const TRIGRAM_LINES = { 'qian': '111', 'dui': '110', 'li': '101', 'zhen': '100', 'xun': '001', 'kan': '010', 'gen': '011', 'kun': '000' } as const;
export type TrigramId = keyof typeof TRIGRAM_LINES;

/** 六十四卦六爻（自下而上），键 = 文王卦序 1–64 */
export const HEXAGRAM_LINES: Record<number, string> = {
  1: '111111', // 乾为天（下卦 ☰ + 上卦 ☰）
  2: '000000', // 坤为地（下卦 ☷ + 上卦 ☷）
  3: '100010', // 水雷屯（下卦 ☳ + 上卦 ☵）
  4: '010011', // 山水蒙（下卦 ☵ + 上卦 ☶）；引擎 symbol 记为 ☶☳，此处以卦名为准
  5: '111010', // 水天需（下卦 ☰ + 上卦 ☵）
  6: '010111', // 天水讼（下卦 ☵ + 上卦 ☰）
  7: '010000', // 地水师（下卦 ☵ + 上卦 ☷）
  8: '000010', // 水地比（下卦 ☷ + 上卦 ☵）
  9: '111001', // 风天小畜（下卦 ☰ + 上卦 ☴）
  10: '110111', // 天泽履（下卦 ☱ + 上卦 ☰）
  11: '111000', // 地天泰（下卦 ☰ + 上卦 ☷）
  12: '000111', // 天地否（下卦 ☷ + 上卦 ☰）
  13: '101111', // 天火同人（下卦 ☲ + 上卦 ☰）
  14: '111101', // 火天大有（下卦 ☰ + 上卦 ☲）
  15: '011000', // 地山谦（下卦 ☶ + 上卦 ☷）
  16: '000100', // 雷地豫（下卦 ☷ + 上卦 ☳）
  17: '100110', // 泽雷随（下卦 ☳ + 上卦 ☱）
  18: '001011', // 山风蛊（下卦 ☴ + 上卦 ☶）
  19: '110000', // 地泽临（下卦 ☱ + 上卦 ☷）
  20: '000001', // 风地观（下卦 ☷ + 上卦 ☴）
  21: '100101', // 火雷噬嗑（下卦 ☳ + 上卦 ☲）
  22: '101011', // 山火贲（下卦 ☲ + 上卦 ☶）
  23: '000011', // 山地剥（下卦 ☷ + 上卦 ☶）
  24: '100000', // 地雷复（下卦 ☳ + 上卦 ☷）
  25: '100111', // 天雷无妄（下卦 ☳ + 上卦 ☰）
  26: '111011', // 山天大畜（下卦 ☰ + 上卦 ☶）
  27: '100011', // 山雷颐（下卦 ☳ + 上卦 ☶）
  28: '001110', // 泽风大过（下卦 ☴ + 上卦 ☱）
  29: '010010', // 坎为水（下卦 ☵ + 上卦 ☵）
  30: '101101', // 离为火（下卦 ☲ + 上卦 ☲）
  31: '011110', // 泽山咸（下卦 ☶ + 上卦 ☱）
  32: '001100', // 雷风恒（下卦 ☴ + 上卦 ☳）
  33: '011111', // 天山遁（下卦 ☶ + 上卦 ☰）
  34: '111100', // 雷天大壮（下卦 ☰ + 上卦 ☳）
  35: '000101', // 火地晋（下卦 ☷ + 上卦 ☲）
  36: '101000', // 地火明夷（下卦 ☲ + 上卦 ☷）
  37: '001101', // 火风鼎（下卦 ☴ + 上卦 ☲）
  38: '110101', // 火泽睽（下卦 ☱ + 上卦 ☲）
  39: '011010', // 水山蹇（下卦 ☶ + 上卦 ☵）
  40: '010100', // 雷水解（下卦 ☵ + 上卦 ☳）
  41: '110011', // 山泽损（下卦 ☱ + 上卦 ☶）
  42: '100001', // 风雷益（下卦 ☳ + 上卦 ☴）
  43: '111110', // 泽天夬（下卦 ☰ + 上卦 ☱）
  44: '001111', // 天风姤（下卦 ☴ + 上卦 ☰）
  45: '000110', // 泽地萃（下卦 ☷ + 上卦 ☱）
  46: '001000', // 地风升（下卦 ☴ + 上卦 ☷）
  47: '010110', // 泽水困（下卦 ☵ + 上卦 ☱）
  48: '001010', // 水风井（下卦 ☴ + 上卦 ☵）
  49: '101110', // 泽火革（下卦 ☲ + 上卦 ☱）
  50: '001101', // 火风鼎（下卦 ☴ + 上卦 ☲）
  51: '100100', // 震为雷（下卦 ☳ + 上卦 ☳）
  52: '011011', // 艮为山（下卦 ☶ + 上卦 ☶）
  53: '011001', // 风山渐（下卦 ☶ + 上卦 ☴）
  54: '110100', // 雷泽归妹（下卦 ☱ + 上卦 ☳）
  55: '101100', // 雷丰（下卦 ☲ + 上卦 ☳）
  56: '011101', // 火山旅（下卦 ☶ + 上卦 ☲）；引擎 symbol 记为 ☶☲，此处以卦名为准
  57: '001001', // 巽为风（下卦 ☴ + 上卦 ☴）
  58: '110110', // 兑为泽（下卦 ☱ + 上卦 ☱）
  59: '010001', // 风水涣（下卦 ☵ + 上卦 ☴）
  60: '110010', // 水泽节（下卦 ☱ + 上卦 ☵）
  61: '110001', // 风泽中孚（下卦 ☱ + 上卦 ☴）
  62: '011100', // 雷山小过（下卦 ☶ + 上卦 ☳）
  63: '101010', // 水火既济（下卦 ☲ + 上卦 ☵）
  64: '010101', // 火水未济（下卦 ☵ + 上卦 ☲）
};

/** 六十四卦中文卦名 → 卦序（含无歧义简称，如 泰 / 否） */
export const HEXAGRAM_BY_NAME: Record<string, number> = {
  '乾为天': 1,
  '坤为地': 2,
  '水雷屯': 3,
  '山水蒙': 4,
  '水天需': 5,
  '天水讼': 6,
  '地水师': 7,
  '水地比': 8,
  '风天小畜': 9,
  '天泽履': 10,
  '地天泰': 11,
  '天地否': 12,
  '天火同人': 13,
  '火天大有': 14,
  '地山谦': 15,
  '雷地豫': 16,
  '泽雷随': 17,
  '山风蛊': 18,
  '地泽临': 19,
  '风地观': 20,
  '火雷噬嗑': 21,
  '山火贲': 22,
  '山地剥': 23,
  '地雷复': 24,
  '天雷无妄': 25,
  '山天大畜': 26,
  '山雷颐': 27,
  '泽风大过': 28,
  '坎为水': 29,
  '离为火': 30,
  '泽山咸': 31,
  '雷风恒': 32,
  '天山遁': 33,
  '雷天大壮': 34,
  '火地晋': 35,
  '地火明夷': 36,
  '火泽睽': 38,
  '水山蹇': 39,
  '雷水解': 40,
  '山泽损': 41,
  '风雷益': 42,
  '泽天夬': 43,
  '天风姤': 44,
  '泽地萃': 45,
  '地风升': 46,
  '泽水困': 47,
  '水风井': 48,
  '泽火革': 49,
  '震为雷': 51,
  '艮为山': 52,
  '风山渐': 53,
  '雷泽归妹': 54,
  '雷丰': 55,
  '火山旅': 56,
  '巽为风': 57,
  '兑为泽': 58,
  '风水涣': 59,
  '水泽节': 60,
  '风泽中孚': 61,
  '雷山小过': 62,
  '水火既济': 63,
  '火水未济': 64,
  '屯': 3,
  '蒙': 4,
  '需': 5,
  '讼': 6,
  '师': 7,
  '比': 8,
  '小畜': 9,
  '履': 10,
  '泰': 11,
  '否': 12,
  '同人': 13,
  '大有': 14,
  '谦': 15,
  '豫': 16,
  '随': 17,
  '蛊': 18,
  '临': 19,
  '观': 20,
  '噬嗑': 21,
  '贲': 22,
  '剥': 23,
  '复': 24,
  '无妄': 25,
  '大畜': 26,
  '颐': 27,
  '大过': 28,
  '咸': 31,
  '恒': 32,
  '遁': 33,
  '大壮': 34,
  '晋': 35,
  '明夷': 36,
  '睽': 38,
  '蹇': 39,
  '解': 40,
  '损': 41,
  '益': 42,
  '夬': 43,
  '姤': 44,
  '萃': 45,
  '升': 46,
  '困': 47,
  '井': 48,
  '革': 49,
  '渐': 53,
  '归妹': 54,
  '旅': 56,
  '涣': 59,
  '节': 60,
  '中孚': 61,
  '小过': 62,
  '既济': 63,
  '未济': 64,
  '火风鼎': 50,
};

/** 八卦别称（中 / 拼音 / 英 / 西 / 法 / 泰 / 越，含服务端 HEXNAMES 与前端 BAGUA 两套译名）→ 八卦 Id */
const TRIGRAM_ALIASES: Record<string, string> = {
  qian: '乾 Qian Heaven Cielo Ciel Trờ Thiên สวรรค์ เชียน Càn 天',
  dui: '兑 Dui Lake Lago Lac Đầm บึง ตุย Đoài 泽',
  li: '离 Li Fire Fuego Feu Lửa ไฟ ลี่ Ly Hỏa 火',
  zhen: '震 Zhen Thunder Trueno Tonnerre Sấm ฟ้าร้อง ต้าน Chấn Lôi 雷',
  xun: '巽 Xun Wind Viento Vent Gió ลม ซุน Tốn Phong 风',
  kan: '坎 Kan Water Agua Eau Nước คัน น้ำ น้ํา Khảm Thủy 水', // 泰语「水」两种元音符写法并存（前端 BAGUA / 服务端 HEXNAMES）
  gen: '艮 Gen Mountain Montaña Montagne Núi ภูเขา เกิน Cấn Sơn 山',
  kun: '坤 Kun Earth Tierra Terre Đất ดิน คุน Khôn Địa 地',
};

const ALIAS_INDEX: Record<string, TrigramId> = {};
for (const [id, words] of Object.entries(TRIGRAM_ALIASES)) {
  for (const w of words.split(' ')) ALIAS_INDEX[w.normalize('NFC').toLowerCase()] = id as TrigramId;
}

const GLYPH_LINES: Record<string, string> = { '☰': '111', '☱': '110', '☲': '101', '☳': '100', '☴': '001', '☵': '010', '☶': '011', '☷': '000' };

/** 卦象解析结果 */
export interface HexagramResolution {
  /** 爻线（自下而上，'1' 阳爻 / '0' 阴爻）；长度 3 = 八卦，长度 6 = 六十四卦；空串 = 无合法卦象 */
  lines: string;
  /** 动爻序号（1–6，自下而上）；无则 null */
  changingLine: number | null;
  linesSource: 'explicit' | 'hexagram' | 'trigram' | 'hash' | 'none';
}

const norm = (v: unknown): string => String(v ?? '').normalize('NFC').trim().toLowerCase();

/**
 * 解析卦象：显式爻线 > 六十四卦（卦符对 / 卦名）> 八卦（卦名）> 卦序推八卦。
 *
 * ⚠️ /wealth/report 的 hexNum 不是文王卦序（服务端 = (年+月+日) % 64 + 1，仅用于取上卦），
 *    故**不会**拿它去查六十四卦表；仅在卦名无法识别时按服务端同一公式（上卦序 = ⌊(hexNum−1)/8⌋+1）推出八卦。
 */
export function resolveHexagram(input: { lines?: readonly (0 | 1)[] | null; hexName?: string | null; hexNum?: number | null; changingLine?: number | null }): HexagramResolution {
  const clampLine = (v: unknown): number | null => {
    const n = Number(v);
    return Number.isInteger(n) && n >= 1 && n <= 6 ? n : null;
  };
  if (Array.isArray(input.lines) && (input.lines.length === 6 || input.lines.length === 3) && input.lines.every((b) => b === 0 || b === 1)) {
    return { lines: input.lines.join(''), changingLine: clampLine(input.changingLine), linesSource: 'explicit' };
  }
  const raw = input.hexName;
  const name = typeof raw === 'string' ? raw.normalize('NFC').trim() : '';
  if (name) {
    // 卦符对（上卦符 + 下卦符，如 ☰☷）
    const glyphs = [...name].filter((ch) => GLYPH_LINES[ch]);
    if (glyphs.length === 2) {
      const upper = GLYPH_LINES[glyphs[0]];
      const lower = GLYPH_LINES[glyphs[1]];
      return { lines: lower + upper, changingLine: clampLine(input.changingLine), linesSource: 'hexagram' };
    }
    const stripped = name.replace(/\s*#\d+\s*$/, '').replace(/[（(].*?[)）]/g, '').trim();
    const head = norm(stripped.split(/[\s·|/]+/)[0]);
    if (HEXAGRAM_BY_NAME[stripped]) return { lines: HEXAGRAM_LINES[HEXAGRAM_BY_NAME[stripped]], changingLine: clampLine(input.changingLine), linesSource: 'hexagram' };
    if (HEXAGRAM_BY_NAME[head]) return { lines: HEXAGRAM_LINES[HEXAGRAM_BY_NAME[head]], changingLine: clampLine(input.changingLine), linesSource: 'hexagram' };
    const tri = ALIAS_INDEX[head] || ALIAS_INDEX[norm(stripped)];
    if (tri) return { lines: TRIGRAM_LINES[tri], changingLine: clampLine(input.changingLine), linesSource: 'trigram' };
  }
  const n = Number(input.hexNum);
  if (Number.isInteger(n) && n >= 1 && n <= 64) {
    const order: TrigramId[] = ['qian', 'dui', 'li', 'zhen', 'xun', 'kan', 'gen', 'kun'];
    return { lines: TRIGRAM_LINES[order[Math.floor((n - 1) / 8)]], changingLine: null, linesSource: 'hash' };
  }
  return { lines: '', changingLine: null, linesSource: 'none' };
}
