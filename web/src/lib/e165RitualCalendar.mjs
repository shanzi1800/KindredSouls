/**
 * ═══════════════════════════════════════════════════════════════════════════
 * 🌒 E165（主公军令 2026-12-08）：全球六语节日与太阳回归仪式引擎 —— 纯核（零 DOM / 零网络）
 *   ① 仪式触发判定：同日冲突优先级（单日仅触发最高 1 项）
 *        生日（太阳回归日）＞ 语种/国别专属重大节日 ＞ 全球跨年/二至日 ＞ SwissEph 满月/新月
 *   ② 空间优先级承接 E164.1：active_stay ＞ home_city ＞ IP；国别限定节日按归属国判定
 *      （多国共用语种不误触他国国庆；代理 IP 被常驻/差旅记忆压制）
 *   ③ 当地日期按解析出的时区判定（IANA → 固定偏移 → 调用方兜底偏移）；纬度 lat<0 ⇒ 南半球，
 *      圣诞/二至日自动互换冬夏意象
 *   ④ 2026–2030 全六语节日历内置（零外部 API 依赖；月相真源＝e165MoonPhases.mjs SwissEph 表）
 *   ⑤ 语义感应：回赠祝福（ritual_blessing_returned）/ 心愿封存（ritual_wish_expressed）六语识别
 *   ⑥ 频控/幂等纯函数：仪式绽放去重（每周期 1 次）、回礼默契锁（同节日仅计分 1 次）
 * ═══════════════════════════════════════════════════════════════════════════
 */
import { e165MoonNear, E165_MOON_PHASES } from './e165MoonPhases.mjs';

export const E165_FX = Object.freeze(['champagne_fireworks', 'gilded_snow', 'amber_lanterns', 'lunar_halo', 'gold_petals']);
export const E165_LANGS = Object.freeze(['zh', 'en', 'fr', 'es', 'th', 'vi']);
/** 月相触发窗：峰值 ±12 小时 */
export const E165_MOON_WINDOW_MS = 12 * 3600 * 1000;
/** 回礼默契加分（同一仪式周期仅计 1 次） */
export const E165_BOND_BONUS = 15;
/** 心愿封存上限（随活体画像持久化；超出丢弃最旧） */
export const E165_WISH_CAP = 12;

const L = (zh, en, fr, es, th, vi) => Object.freeze({ zh, en, fr, es, th, vi });
const DAY = 86400000;
const pad = (n) => String(n).padStart(2, '0');

/* ── 农历节日公历日期（北京时间新月真值推算：2028 闰六月，其余年无闰月）──
 * 键＝该年春节所在公历年；tet＝正月初一（除夕＝tet−1，初三＝tet+2） */
export const E165_LUNAR = Object.freeze({
  tet: { 2026: '02-17', 2027: '02-06', 2028: '01-26', 2029: '02-13', 2030: '02-03' },
  yuanxiao: { 2026: '03-03', 2027: '02-20', 2028: '02-09', 2029: '02-27', 2030: '02-17' },
  dragon: { 2026: '06-19', 2027: '06-09', 2028: '05-28', 2029: '06-16', 2030: '06-05' },
  qixi: { 2026: '08-19', 2027: '08-08', 2028: '08-26', 2029: '08-16', 2030: '08-05' },
  midAutumn: { 2026: '09-25', 2027: '09-15', 2028: '10-03', 2029: '09-22', 2030: '09-12' },
});

const isLeap = (y) => (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;
const md = (d) => `${pad(d.m)}-${pad(d.d)}`;

/** 复活节（匿名格列高利历算法；精确） */
export function e165Easter(y) {
  const a = y % 19, b = Math.floor(y / 100), c = y % 100;
  const d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451);
  return { m: Math.floor((h + l - 7 * m + 114) / 31), d: ((h + l - 7 * m + 114) % 31) + 1 };
}
/** 某年某月第 n 个星期几（0=周日） */
export function e165NthWeekday(y, m, weekday, n) {
  const dt = new Date(Date.UTC(y, m - 1, 1));
  const first = dt.getUTCDay();
  const day = 1 + ((weekday - first + 7) % 7) + (n - 1) * 7;
  return { m, d: day };
}

const TZ_FMT = new Map();
/** 当地日期：{y,m,d,hh}（IANA 时区优先 → 固定偏移分钟 → 调用方兜底偏移） */
export function e165LocalDate(now, place) {
  const t = Number(now);
  const tz = place && typeof place.tz === 'string' ? place.tz : '';
  if (tz && tz.length >= 3 && tz.length <= 64) {
    try {
      let f = TZ_FMT.get(tz);
      if (!f) {
        f = new Intl.DateTimeFormat('en-US', { timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', hourCycle: 'h23' });
        TZ_FMT.set(tz, f);
      }
      const p = f.formatToParts(new Date(t));
      const g = (k) => Number((p.find((x) => x.type === k) || {}).value);
      if (g('year') && g('month') && g('day')) return { y: g('year'), m: g('month'), d: g('day'), hh: g('hour') || 0 };
    } catch { /* 非法时区 ⇒ 落偏移兜底 */ }
  }
  const off = place && Number.isFinite(Number(place.tzOffsetMin)) ? Number(place.tzOffsetMin) : -(new Date(t).getTimezoneOffset());
  const dt = new Date(t + off * 60000);
  return { y: dt.getUTCFullYear(), m: dt.getUTCMonth() + 1, d: dt.getUTCDate(), hh: dt.getUTCHours() };
}

/** 月相峰值是否落在「此刻的当地日」（两地同一时区下的日历日相等；E165.1） */
export function e1651PeakIsToday(now, peak, place) {
  const a = e165LocalDate(now, place);
  const b = e165LocalDate(peak, place);
  return !!a && !!b && a.y === b.y && a.m === b.m && a.d === b.d;
}

/** 时区偏移分钟（IANA 时区在某时刻的偏移；非法 ⇒ null） */
export function e165TzOffsetMin(now, tz) {
  const p = e165LocalDate(now, { tz, tzOffsetMin: NaN });
  const asUtc = Date.UTC(p.y, p.m - 1, p.d, p.hh, 0, 0);
  const base = Math.floor(Number(now) / 60000) * 60000;
  return Number.isFinite(asUtc) ? Math.round((asUtc - base) / 60000) : null;
}

const DAY_OF = (y, mdStr) => Date.UTC(y, Number(mdStr.slice(0, 2)) - 1, Number(mdStr.slice(3, 5)));
const withinDays = (d, startUtc, span) => {
  const x = Date.UTC(d.y, d.m - 1, d.d);
  return x >= startUtc && x < startUtc + span * DAY;
};

const SEASON = Object.freeze({
  winter: L('冬夜', 'winter night', "nuit d'hiver", 'noche de invierno', 'ค่ำคืนฤดูหนาว', 'đêm mùa đông'),
  summer: L('夏夜', 'summer night', "nuit d'été", 'noche de verano', 'ค่ำคืนฤดูร้อน', 'đêm mùa hè'),
  spring: L('春夜', 'spring night', "nuit de printemps", 'noche de primavera', 'ค่ำคืนฤดูใบไม้ผลิ', 'đêm mùa xuân'),
  autumn: L('秋夜', 'autumn night', "nuit d'automne", 'noche de otoño', 'ค่ำคืนฤดูใบไม้ร่วง', 'đêm mùa thu'),
});
/** 季节意象：北半球 12–2 冬 / 3–5 春 / 6–8 夏 / 9–11 秋；南半球互换 */
export function e165SeasonKey(month, hemisphere) {
  const north = month === 12 || month <= 2 ? 'winter' : month <= 5 ? 'spring' : month <= 8 ? 'summer' : 'autumn';
  if (hemisphere !== 'south') return north;
  return { winter: 'summer', summer: 'winter', spring: 'autumn', autumn: 'spring' }[north];
}

/* ═══════════════ 节日定义（tier 升序＝优先级降序；同 tier 按列出顺序） ═══════════════ */
const DEFS = Object.freeze([
  /* ── tier 1：太阳回归日（生日；匹配档案出生月日，2/29 生人平年按 2/28） ── */
  { key: 'solar_return', tier: 1, cycle: 'year', fx: () => 'champagne_fireworks',
    name: L('太阳回归日 · 生日', 'Solar Return · Birthday', 'Révolution Solaire · Anniversaire', 'Retorno Solar · Cumpleaños', 'วันเกิด · วันครบรอบดวงอาทิตย์', 'Nhật Hồi · Sinh nhật'),
    theme: { zh: '太阳回归：一年的星轨重新对齐出生时的坐标。寄语围绕「新的一岁」与内在节奏，不提年龄焦虑、不提礼物。', en: 'Solar return: the sun realigns with the birth coordinates. Speak of a new personal year and inner rhythm; no age anxiety, no gifts.' } },

  /* ── tier 2：语种/国别专属重大节日 ── */
  { key: 'spring_festival', tier: 2, cycle: 'year', langs: ['zh'], fx: () => 'champagne_fireworks',
    match: (d) => withinDays(d, DAY_OF(d.y, E165_LUNAR.tet[d.y]) - DAY, 4),
    name: L('春节', 'Lunar New Year', 'Nouvel An lunaire', 'Año Nuevo lunar', 'ตรุษจีน', 'Tết Nguyên Đán'),
    theme: { zh: '春节（除夕至初三）：团圆、辞旧迎新、灯火与爆竹的暖意；不谈加班与业绩。', en: 'Lunar New Year: reunion, renewal, lantern light; no work talk.' } },
  { key: 'tet', tier: 2, cycle: 'year', langs: ['vi'], fx: () => 'champagne_fireworks',
    match: (d) => withinDays(d, DAY_OF(d.y, E165_LUNAR.tet[d.y]) - DAY, 4),
    name: L('越南春节', 'Tết', 'Têt', 'Tết', 'เต็ต', 'Tết Nguyên Đán'),
    theme: { zh: 'Tết：阖家团圆、迎春、桃花与粽子；祝福围绕新一年的安康与顺遂。', en: 'Tet: family reunion, spring blossoms, wishes for a peaceful new year.' } },
  { key: 'lantern_festival', tier: 2, cycle: 'year', langs: ['zh'], fx: () => 'amber_lanterns',
    match: (d) => md(d) === E165_LUNAR.yuanxiao[d.y],
    name: L('元宵节', 'Lantern Festival', 'Fête des Lanternes', 'Festival de los Faroles', 'เทศกาลโคมไฟ', 'Tết Nguyên Tiêu'),
    theme: { zh: '元宵节：满街花灯、汤圆的甜、月圆人圆。', en: 'Lantern Festival: glowing lanterns, sweet rice balls, the first full moon.' } },
  { key: 'vietnam_yuanxiao', tier: 2, cycle: 'year', langs: ['vi'], fx: () => 'amber_lanterns',
    match: (d) => md(d) === E165_LUNAR.yuanxiao[d.y],
    name: L('上元节', 'Tết Nguyên Tiêu', 'Fête de la Première Pleine Lune', 'Tết Nguyên Tiêu', 'เทศกาลโคมไฟเวียดนาม', 'Tết Nguyên Tiêu'),
    theme: { zh: 'Tết Nguyên Tiêu（正月十五）：灯月、祈福、一年顺遂。', en: 'Tet Nguyen Tieu: lanterns, the first full moon, blessings for the year.' } },
  { key: 'dragon_boat', tier: 2, cycle: 'year', langs: ['zh'], fx: () => 'gold_petals',
    match: (d) => md(d) === E165_LUNAR.dragon[d.y],
    name: L('端午节', 'Dragon Boat Festival', 'Fête des Bateaux-Dragons', 'Festival de los Barcos Dragón', 'เทศกาลไฉ่โต๋ง', 'Tết Đoan Ngọ'),
    theme: { zh: '端午：艾草、粽叶、江上鼓声；说「端午安康」而非「快乐」。', en: 'Dragon Boat Festival: mugwort, zongzi, river drums; wish well-being rather than "happy".' } },
  { key: 'qixi', tier: 2, cycle: 'year', langs: ['zh'], fx: () => 'gold_petals',
    match: (d) => md(d) === E165_LUNAR.qixi[d.y],
    name: L('七夕节', 'Qixi Festival', 'Fête de Qixi', 'Festival de Qixi', 'เทศกาลชีซี', 'Thất Tịch'),
    theme: { zh: '七夕：银河、鹊桥、含蓄的思念与陪伴。', en: 'Qixi: the Milky Way, magpies, quiet longing and companionship.' } },
  { key: 'mid_autumn', tier: 2, cycle: 'year', langs: ['zh', 'vi'], fx: () => 'amber_lanterns',
    match: (d) => md(d) === E165_LUNAR.midAutumn[d.y],
    name: L('中秋节', 'Mid-Autumn Festival', 'Fête de la Mi-Automne', 'Festival del Medio Otoño', 'เทศกาลไหว้พระจันทร์', 'Tết Trung Thu'),
    theme: { zh: '中秋：一轮满月、月饼、千里共婵娟的牵挂。', en: 'Mid-Autumn: a full moon, mooncakes, longing shared across distances.' } },
  { key: 'national_cn', tier: 2, cycle: 'year', langs: ['zh'], countries: ['CN'], fx: () => 'champagne_fireworks',
    match: (d) => md(d) === '10-01',
    name: L('国庆节', 'National Day of China', 'Fête nationale de la Chine', 'Día Nacional de China', 'วันชาติจีน', 'Quốc khánh Trung Quốc'),
    theme: { zh: '国庆节：秋高气爽、长假、家国同庆。', en: 'National Day: autumn air, a long holiday, celebration.' } },
  { key: 'national_vn', tier: 2, cycle: 'year', langs: ['vi'], countries: ['VN'], fx: () => 'champagne_fireworks',
    match: (d) => md(d) === '09-02',
    name: L('越南国庆日', 'Vietnam National Day', 'Fête nationale du Vietnam', 'Día Nacional de Vietnam', 'วันชาติเวียดนาม', 'Quốc khánh Việt Nam'),
    theme: { zh: 'Quốc khánh 2/9：秋日、金星红旗、家国情怀。', en: 'Vietnam National Day: autumn, the red flag, national pride.' } },
  { key: 'valentine', tier: 2, cycle: 'year', langs: ['en', 'fr', 'th'], fx: () => 'gold_petals',
    match: (d) => md(d) === '02-14',
    name: L('情人节', "Valentine's Day", 'Saint-Valentin', 'Día de San Valentín', 'วันวาเลนไทน์', 'Ngày Valentine'),
    theme: { zh: '情人节：玫瑰、含蓄的爱意与陪伴；单身者亦温柔以对（不预设关系状态）。', en: "Valentine's Day: roses, quiet affection, companionship; never assume relationship status." } },
  { key: 'love_friendship', tier: 2, cycle: 'year', langs: ['es'], fx: () => 'gold_petals',
    match: (d) => md(d) === '02-14',
    name: L('爱与友谊日', 'Day of Love and Friendship', 'Journée de l’Amour et de l’Amitié', 'Día del Amor y la Amistad', 'วันความรักและมิตรภาพ', 'Ngày Tình yêu và Hữu nghị'),
    theme: { zh: 'Día del Amor y la Amistad：爱与友谊同庆（含友人），不预设恋人关系。', en: 'Day of Love and Friendship: celebrates friends as well as partners; never assume relationship status.' } },
  { key: 'easter', tier: 2, cycle: 'year', langs: ['en', 'fr'], fx: () => 'gold_petals',
    match: (d) => { const e = e165Easter(d.y); return d.m === e.m && d.d === e.d; },
    name: L('复活节', 'Easter', 'Pâques', 'Pascua', 'เทศกาลอีสเตอร์', 'Phục sinh'),
    theme: { zh: '复活节：春日新生、彩蛋、光重返大地（世俗化表达，不布道）。', en: 'Easter: spring renewal, eggs, light returning (secular tone, no preaching).' } },
  { key: 'independence_us', tier: 2, cycle: 'year', langs: ['en'], countries: ['US'], fx: () => 'champagne_fireworks',
    match: (d) => md(d) === '07-04',
    name: L('美国独立日', 'Independence Day', 'Fête de l’Indépendance américaine', 'Día de la Independencia de EE. UU.', 'วันประกาศเอกราชสหรัฐอเมริกา', 'Ngày Độc lập Hoa Kỳ'),
    theme: { zh: 'Independence Day：夏夜烟火、烧烤、朋友相聚。', en: 'Independence Day: summer fireworks, barbecues, friends.' } },
  { key: 'bastille', tier: 2, cycle: 'year', langs: ['fr'], countries: ['FR'], fx: () => 'champagne_fireworks',
    match: (d) => md(d) === '07-14',
    name: L('法国国庆日', 'Bastille Day', 'Fête Nationale', 'Fiesta Nacional de Francia', 'วันชาติฝรั่งเศส', 'Quốc khánh Pháp'),
    theme: { zh: 'Fête Nationale：七月十四日的烟火、香槟、塞纳河畔的夏夜。', en: 'Fete Nationale: July 14th fireworks, champagne, a summer night by the Seine.' } },
  { key: 'halloween', tier: 2, cycle: 'year', langs: ['en', 'fr'], fx: () => 'amber_lanterns',
    match: (d) => md(d) === '10-31',
    name: L('万圣节前夜', 'Halloween', 'Halloween', 'Halloween', 'วันฮาโลวีน', 'Halloween'),
    theme: { zh: 'Halloween：南瓜灯的幽微烛光、俏皮的夜色。', en: 'Halloween: flickering pumpkin candles, playful night.' } },
  { key: 'thanksgiving', tier: 2, cycle: 'year', langs: ['en'], countries: ['US', 'CA'], fx: () => 'gold_petals',
    match: (d) => d.m === 11 && md(e165NthWeekday(d.y, 11, 4, 4)) === md(d),
    name: L('感恩节', 'Thanksgiving', 'Action de grâce', 'Día de Acción de Gracias', 'วันขอบคุณ', 'Lễ Tạ ơn'),
    theme: { zh: 'Thanksgiving：炉火、丰盛的餐桌、感恩与相聚。', en: 'Thanksgiving: hearth, a generous table, gratitude and gathering.' } },
  { key: 'christmas', tier: 2, cycle: 'year', langs: ['en', 'fr', 'es'],
    fx: (h) => (h === 'south' ? 'champagne_fireworks' : 'gilded_snow'),
    match: (d) => md(d) === '12-24' || md(d) === '12-25',
    name: L('圣诞节', 'Christmas', 'Noël', 'Navidad', 'วันคริสต์มาส', 'Giáng sinh'),
    theme: { zh: '圣诞：按所在半球取意象——北半球冬夜暖意与缓雪，南半球夏夜微风与星光（世俗化表达，不布道）。', en: 'Christmas: match the hemisphere — northern winter warmth and slow snow, or southern summer breeze and starlight (secular tone).' } },
  { key: 'reyes', tier: 2, cycle: 'year', langs: ['es'], fx: () => 'champagne_fireworks',
    match: (d) => md(d) === '01-06',
    name: L('三王节', 'Three Kings’ Day', 'Épiphanie', 'Día de Reyes', 'วันสามกษัตริย์', 'Lễ Ba Vua'),
    theme: { zh: 'Día de Reyes：三王来朝、礼物、节日季的收束。', en: 'Día de Reyes: the three kings, gifts, the close of the holiday season.' } },
  { key: 'dia_muertos', tier: 2, cycle: 'year', langs: ['es'], fx: () => 'gold_petals',
    match: (d) => md(d) === '11-01' || md(d) === '11-02',
    name: L('亡灵节', 'Day of the Dead', 'Jour des Morts', 'Día de los Muertos', 'วันแห่งความตาย', 'Ngày Người đã khuất'),
    theme: { zh: 'Día de los Muertos：万寿菊金瓣、烛光、温柔地记得所爱之人（不渲染悲伤）。', en: 'Día de los Muertos: marigold petals, candlelight, tenderly remembering loved ones (no melodrama).' } },
  { key: 'songkran', tier: 2, cycle: 'year', langs: ['th'], fx: () => 'gold_petals',
    match: (d) => d.m === 4 && d.d >= 13 && d.d <= 15,
    name: L('宋干节', 'Songkran', 'Songkran', 'Songkran', 'สงกรานต์', 'Songkran'),
    theme: { zh: 'สงกรานต์：清水、祝福、炎夏里的一整年轻盈。', en: 'Songkran: water, blessings, lightness in the summer heat.' } },
  { key: 'visakha', tier: 2, cycle: 'year', langs: ['th'], fx: () => 'amber_lanterns',
    match: (d, ctx) => ctx.thFullMoonMonth === 5,
    name: L('卫塞节', 'Visakha Bucha', 'Visakha Bucha', 'Visakha Bucha', 'วันวิสาขบูชา', 'Lễ Phật Đản'),
    theme: { zh: 'วันวิสาขบูชา：月圆之夜的巡烛星灯，安静、庄重、澄明。', en: 'Visakha Bucha: a full-moon night of candlelit procession; quiet, solemn, clear.' } },
  { key: 'loy_krathong', tier: 2, cycle: 'year', langs: ['th'], fx: () => 'amber_lanterns',
    match: (d, ctx) => ctx.thFullMoonMonth === 11,
    name: L('水灯节', 'Loy Krathong', 'Loy Krathong', 'Loy Krathong', 'ลอยกระทง', 'Lễ thả đèn lồng Loy Krathong'),
    theme: { zh: 'ลอยกระทง：放走水灯、放下旧事、河面上的灯火。', en: 'Loy Krathong: floating kratongs, letting go, lantern light on the river.' } },
  { key: 'women_day_vn', tier: 2, cycle: 'year', langs: ['vi'], fx: () => 'gold_petals',
    match: (d) => md(d) === '10-20',
    name: L('越南妇女节', 'Vietnamese Women’s Day', 'Journée des femmes vietnamiennes', 'Día de la Mujer Vietnamita', 'วันสตรีเวียดนาม', 'Ngày Phụ nữ Việt Nam'),
    theme: { zh: 'Ngày Phụ nữ Việt Nam 20/10：致谢生命中温柔而坚韧的女性（不预设性别）。', en: 'Vietnamese Women’s Day: honouring the gentle, resilient women in one’s life (never assume gender).' } },

  /* ── tier 3：全球跨年 / 二至日（南北半球互换） ── */
  { key: 'new_year', tier: 3, cycle: 'year', fx: () => 'champagne_fireworks',
    match: (d) => md(d) === '01-01',
    name: L('新年', 'New Year', 'Nouvel An', 'Año Nuevo', 'ปีใหม่', 'Năm mới'),
    theme: { zh: '新年：旧年收束、新一年徐徐展开；留白多于期许。', en: 'New Year: the old year closes, a new one unfolds slowly; more spaciousness than resolutions.' } },
  { key: 'winter_solstice', tier: 3, cycle: 'year', fx: () => 'gilded_snow',
    match: (d, ctx) => (ctx.hemisphere === 'south'
      ? (d.m === 6 && d.d >= 20 && d.d <= 22)
      : (d.m === 12 && d.d >= 21 && d.d <= 23)),
    name: L('冬至', 'Winter Solstice', 'Solstice d’hiver', 'Solsticio de invierno', 'วันเหมายัน', 'Đông chí'),
    theme: { zh: '冬至（按所在半球）：一年中最长的夜；此后光一点点回来。', en: 'Winter Solstice (by hemisphere): the longest night; light returns slowly after.' } },
  { key: 'summer_solstice', tier: 3, cycle: 'year', fx: () => 'gold_petals',
    match: (d, ctx) => (ctx.hemisphere === 'south'
      ? (d.m === 12 && d.d >= 21 && d.d <= 23)
      : (d.m === 6 && d.d >= 20 && d.d <= 22)),
    name: L('夏至', 'Summer Solstice', 'Solstice d’été', 'Solsticio de verano', 'วันครีษมายัน', 'Hạ chí'),
    theme: { zh: '夏至（按所在半球）：一年中最长的白昼、丰盛与盛放。', en: 'Summer Solstice (by hemisphere): the longest day, abundance and bloom.' } },

  /* ── tier 4：SwissEph 满月 / 新月（峰值 ±12h） ── */
  { key: 'moon', tier: 4, cycle: 'lunar', fx: () => 'lunar_halo',
    name: { full: L('满月', 'Full Moon', 'Pleine Lune', 'Luna Llena', 'วันเพ็ญ', 'Trăng tròn'), new: L('新月', 'New Moon', 'Nouvelle Lune', 'Luna Nueva', 'วันเดือนดับ', 'Sóc trăng') },
    theme: { full: { zh: '满月：看见、释放、收束；月晕银金。', en: 'Full moon: seeing, releasing, closing; silver-gold halo.' }, new: { zh: '新月：留白、播种、开始之前。', en: 'New moon: spaciousness, planting, the moment before beginning.' } } },
]);

/**
 * 仪式判定（单日仅触发最高优先级 1 项）。
 * @param {{now:number, lang:string, place?:{country?:string, tz?:string, tzOffsetMin?:number, lat?:number}, birth?:string|null}} o
 *   birth＝'YYYY-MM-DD'（档案出生日；仅取月日）
 * @returns {null | {key:string, cycleKey:string, tier:number, fx:string, hemisphere:'north'|'south', name:string, season:string, theme:string, moon?:'full'|'new'}}
 */
export function e165ResolveRitual(o) {
  const now = Number(o && o.now);
  if (!Number.isFinite(now)) return null;
  const lang = E165_LANGS.includes(o && o.lang) ? o.lang : 'zh';
  const place = (o && o.place) || {};
  const hemisphere = Number.isFinite(Number(place.lat)) && Number(place.lat) < 0 ? 'south' : 'north';
  const d = e165LocalDate(now, place);
  const country = String(place.country || '').toUpperCase().slice(0, 2);
  const ctx = { hemisphere, country, lang, now };
  // 泰历满月月令（Asia/Bangkok）：卫塞节＝五月满月、水灯节＝十一月满月
  const near = e165MoonNear(now, Math.max(E165_MOON_WINDOW_MS, 36 * 3600 * 1000));
  ctx.thFullMoonMonth = near ? e165LocalDate(near.peak, { tz: 'Asia/Bangkok' }).m : 0;
  // 生日（太阳回归日）
  const bd = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String((o && o.birth) || '').slice(0, 10));
  if (bd) {
    let bm = Number(bd[2]), bdd = Number(bd[3]);
    if (bm === 2 && bdd === 29 && !isLeap(d.y)) bdd = 28;
    if (d.m === bm && d.d === bdd) return finish(DEFS[0], d, lang, ctx, now);
  }
  for (let i = 1; i < DEFS.length; i += 1) {
    const def = DEFS[i];
    if (def.langs && !def.langs.includes(lang)) continue;
    if (def.countries && !def.countries.includes(country)) continue;
    if (def.key === 'moon') {
      // 🩹 E165.1（主公军令 2026-12-09）：月相仪式＝「峰值所在当地日」全天成立（旧 ±12h 滑窗会把 12-09 00:51Z
      //    的新月提前到北京 12-08 20:51 触发并占用当日去重位 ⇒ 12-09 当天反而静默）。当地日按仪式归属地时区裁决。
      if (!near || !e1651PeakIsToday(now, near.peak, place)) continue;
      const r = finish(def, d, lang, ctx, now);
      r.moon = near.kind;
      r.name = def.name[near.kind][lang];
      const th = def.theme[near.kind];
      r.theme = th ? (lang === 'zh' ? th.zh : th.en) : '';
      r.cycleKey = `moon:${near.kind}:${near.peak}`;
      return r;
    }
    if (def.match(d, ctx)) return finish(def, d, lang, ctx, now);
  }
  return null;
}

function finish(def, d, lang, ctx, now) {
  const seasonKey = e165SeasonKey(d.m, ctx.hemisphere);
  return {
    key: def.key,
    cycleKey: `${def.key}:${def.cycle === 'lunar' ? now : d.y}`,
    tier: def.tier,
    fx: def.fx(ctx.hemisphere),
    hemisphere: ctx.hemisphere,
    name: (typeof def.name === 'function' ? def.name(lang) : def.name[lang]) || def.name.en,
    season: SEASON[seasonKey][lang],
    theme: def.theme ? (lang === 'zh' ? def.theme.zh : def.theme.en) : '',
    localDate: `${d.y}-${pad(d.m)}-${pad(d.d)}`,
  };
}

/* ═══════════════ 语义感应（六语） ═══════════════ */
const BLESS = Object.freeze({
  zh: /(也祝|祝你也|祝你|同乐|新年好|新年快乐|圣诞快乐|春节快乐|新春快乐|中秋快乐|端午安康|生日快乐|节日快乐|元宵节快乐|七夕快乐|快乐哟|快乐呀)/i,
  en: /\b(happy|joyous|merry)\s+(new\s+year|christmas|xmas|halloween|easter|birthday|holiday\w*|hanukkah|mid[- ]autumn|lunar\s+new\s+year)|merry\s+christmas|(same\s+to\s+you|you\s+too|and\s+you\s+too|right\s+back\s+at\s+you|wishing\s+you\s+(the\s+same|all\s+the\s+best)|blessings\s+to\s+you\s+too)\b/i,
  fr: /\b(joyeux|joyeuse|bonne|bon|heureux|heureuse|meilleurs)\s+(no[ëe]l|anniversaire|ann[ée]e|f[êe]tes|p[âa]ques|nouvel\s+an|f[êe]te| saint[- ]valentin)|bonne\s+ann[ée]e\b|[àa]\s+toi\s+aussi|je\s+te\s+le\s+redis/i,
  es: /\b(feliz|pr[óo]spero|felices|buen)\s+(navidad|a[ñn]o\s+nuevo|cumplea[ñn]os|pascua|d[íi]a|fiestas|sant\s+jordi|d[íi]a\s+de\s+reyes|amor)|igualmente\b|que\s+t[úu]\s+tambi[ée]n\b/i,
  th: /(สวัสดีปีใหม่|สุขสันต์|เช่นกัน|สาธุ|ยินดี|ขอให้|มีความสุข)/,
  vi: /(ch[úu]c\s+m[ừu]ng|ch[úu]c\s+b[ạa]n|vui\s+vẻ|hạnh\s+ph[úu]c|c[ũu]ng\s+nh[ưu]|nh[ưu]\s+b[ạa]n|merry\s+christmas|gi[áa]ng\s+sinh\s+vui\s+vẻ)/i,
});
const WISH = Object.freeze({
  zh: /(我的心愿|心愿是|愿望是|我的愿望|我希望|我盼望|我期待|我想(?:在)?(?:今年|新的一年|新的一年里)?|今年(?:想|要|希望|打算)|新的一年(?:想|要|希望)|我想放下|想放下|放下.{0,6}(?:执念|执著|牵挂|遗憾)|许个?愿|但愿|期许)/,
  en: /\b(i\s+wish|i\s+hope\s+(?:this\s+year|in\s+the\s+coming|to\s+|that\s+this)|my\s+(?:new\s+year'?s\s+|birthday\s+)?(?:wish|resolution|intention)|this\s+year\s+i\s+(?:want|hope|wish|intend|plan|would\s+like|aim)|i(?:'d|\s+would)\s+(?:love|like)\s+to|i\s+want\s+to\s+(?:finally|learn|let|be|start|finish|travel|move|write|read|become)|i\s+dream\s+of|i(?:'m|\s+am)\s+ready\s+to\s+let\s+go|let\s+go\s+of)\b/i,
  fr: /\b(je\s+(?:souhaite|voudrais|aimerais|r[êe]ve\s+de|veux\s+(?:enfin|apprendre|l[âa]cher| [êe]tre|commencer|terminer|voyager)|suis\s+pr[êe]t(e)?\s+[àa]\s+l[âa]cher)|j'esp[èe]re\s+(?:que\s+)?cette\s+ann[ée]e|mon\s+v[œo]u|cette\s+ann[ée]e\s+je\s+(?:veux|voudrais|aimerais|compte)|l[âa]cher\s+prise)\b/i,
  es: /\b(mi\s+(?:deseo|prop[óo]sito|intenci[óo]n)|me\s+gustar[íi]a|espero\s+que\s+este\s+a[ñn]o|deseo\s+(?:que\s+)?(?:con\s+toda|de\s+todo|poder|lograr|aprender|viajar)|quiero\s+(?:lograr|aprender|conseguir|dejar|empezar|terminar|viajar|ser\s+m[áa]s)|me\s+propongo|este\s+a[ñn]o\s+(?:quiero|espero|me\s+propongo)|soltar\s+(?:eso|lo\s+que|mi\s+miedo)|sue[ñn]o\s+con)\b/i,
  th: /(ขอให้|ฉันขอ|ดิฉันขอ|ปรารถนา|หวังว่าปีนี้|ปีนี้ฉันอยาก|ปีนี้อยาก|อยากให้ปีนี้|ตั้งใจว่า|ตั้งเป้า|ขอพร|ปล่อยวาง|ปล่อยใจ)/,
  vi: /(điều\s+ước|ước\s+mơ|tôi\s+ước|tôi\s+mong|mong\s+rằng|hy\s+vọng\s+rằng|năm\s+nay\s+tôi\s+(?:muốn|mong|hy\s+vọng|định)|tôi\s+muốn\s+(?:được|học|du\s+lịch|bỏ|trở\s+thành|bắt\s+đầu)|tôi\s+hy\s+vọng|buông\s+bỏ)/i,
});

/** 回赠祝福语义（当日仪式上下文中用户自然回复节日/生日祝福） */
export function e165SenseBlessing(text, lang) {
  const re = BLESS[lang] || BLESS.zh;
  return re.test(String(text || '').slice(0, 600));
}

/** 心愿语义 ⇒ 心愿原句（取命中所在句；≤160 字）；未命中 ⇒ null */
export function e165ExtractWish(text, lang) {
  const s = String(text || '').slice(0, 600);
  const re = WISH[lang] || WISH.zh;
  if (!re.test(s)) return null;
  const parts = s.split(/(?<=[。！？!?…\n])|\.(?=\s)/).map((x) => x.trim()).filter(Boolean);
  const hit = parts.find((p) => re.test(p)) || s;
  return hit.replace(/\s+/g, ' ').slice(0, 160);
}

/* ═══════════════ 频控 / 幂等（paid_plans JSON 内；零 DDL） ═══════════════ */
const RITUAL_FIELD = 'companion_ritual';
function readRitualState(plans) {
  const p = plans && typeof plans === 'object' ? plans : {};
  const r = p[RITUAL_FIELD] && typeof p[RITUAL_FIELD] === 'object' ? p[RITUAL_FIELD] : {};
  return {
    seen: r.seen && typeof r.seen === 'object' ? { ...r.seen } : {},
    echo: r.echo && typeof r.echo === 'object' ? { ...r.echo } : {},
  };
}
/** 🩹 E165.2（主公军令 2026-12-09）：「已绽放」去重键版本号——E165/E165.1 初版把祝福绑死在「仅替换首条初始问候」，
 *    已有对话的账号会被服务端记为已绽放、前端却展示不出来。去重键带版本号后缀 ⇒ 这些账号在当前周期可补放一次
 *    （回礼默契锁 e165ClaimEcho 仍按原始 cycleKey 幂等，不因版本顺延重复加分）。零 DDL。 */
export const E165_SEEN_KEY_VER = 2;
const seenKeyOf = (cycleKey) => `${String(cycleKey)}#v${E165_SEEN_KEY_VER}`;
/** 该仪式周期是否已自动绽放过（按当前版本的去重键判定；旧版本标记不再生效） */
export function e165RitualSeen(plans, cycleKey) {
  return !!readRitualState(plans).seen[seenKeyOf(cycleKey)];
}
/** 标记已绽放（保留最近 40 条防膨胀）⇒ 新 companion_ritual 对象 */
export function e165MarkRitualSeen(plans, cycleKey, now) {
  const st = readRitualState(plans);
  st.seen[seenKeyOf(cycleKey)] = Number(now) || Date.now();
  const keys = Object.keys(st.seen).sort((a, b) => st.seen[a] - st.seen[b]);
  while (keys.length > 40) delete st.seen[keys.shift()];
  return { ...st };
}
/** 回礼默契锁：首次 ⇒ {award:true, state}；重复 ⇒ {award:false} */
export function e165ClaimEcho(plans, cycleKey, now) {
  const st = readRitualState(plans);
  const k = String(cycleKey);
  if (st.echo[k]) return { award: false, state: null };
  st.echo[k] = Number(now) || Date.now();
  const keys = Object.keys(st.echo).sort((a, b) => st.echo[a] - st.echo[b]);
  while (keys.length > 40) delete st.echo[keys.shift()];
  return { award: true, state: { ...st } };
}

/** 祝福生成提示头（服务端注入；与 E164.1 角色声纹卡叠加，六语单语纯净） */
export function e165RitualHead(lang, ritual, extra) {
  const e = extra || {};
  const sun = String(e.sun || '');
  const moon = ritual.moon === 'full' ? 1 : ritual.moon === 'new' ? 0 : null;
  const sunLine = {
    zh: sun ? `主人的本命太阳在${sun}。` : '', en: sun ? `The user's natal Sun is in ${sun}.` : '',
    fr: sun ? `Le Soleil natal de l'utilisateur est en ${sun}.` : '', es: sun ? `El Sol natal del usuario está en ${sun}.` : '',
    th: sun ? `ดวงอาทิตย์ในดวงชะตาเกิดของเจ้าของอยู่ที่ราศี${sun}` : '', vi: sun ? `Mặt Trời cung Mệnh của chủ nhân ở cung ${sun}.` : '',
  }[lang];
  const lines = {
    zh: [
      `【今日仪式：${ritual.name} · ${ritual.season}】${ritual.theme}`,
      `${sunLine}请以你此刻所扮演角色的声纹，送上一条 2–4 句、克制留白的走心祝福：听懂未说出口的部分，有主见，不说教、不堆列表、不复读群发祝福。`,
      '末尾自然抛出一句轻柔留白，邀对方把一个心愿先寄存在你这里（不要任何按钮、表单、优惠券、折扣或催促）。',
    ],
    en: [
      `[Today's ritual: ${ritual.name} · ${ritual.season}] ${ritual.theme}`,
      `${sunLine}Speak in the voice of the role you are playing now and offer a heartfelt blessing in 2–4 restrained sentences: hear what is unsaid, hold a point of view, no lecturing, no lists, no generic greetings.`,
      'Close with one gentle open line inviting the user to entrust a wish to you (no buttons, forms, coupons, discounts or urgency).',
    ],
    fr: [
      `[Rituel du jour : ${ritual.name} · ${ritual.season}] ${ritual.theme}`,
      `${sunLine}Parle dans la voix du rôle que tu incarnes et offre une bénédiction sincère en 2 à 4 phrases retenues : entendre ce qui n'est pas dit, garder un point de vue, sans sermon, sans liste, sans message générique.`,
      'Termine par une ligne douce invitant à confier un vœu (aucun bouton, formulaire, coupon, remise ni urgence).',
    ],
    es: [
      `[Ritual de hoy: ${ritual.name} · ${ritual.season}] ${ritual.theme}`,
      `${sunLine}Habla con la voz del rol que encarnas y ofrece una bendición sincera en 2–4 frases contenidas: escucha lo no dicho, mantén un punto de vista, sin sermonear, sin listas, sin saludos genéricos.`,
      'Cierra con una línea suave que invite a confiar un deseo (sin botones, formularios, cupones, descuentos ni prisa).',
    ],
    th: [
      `[พิธีวันนี้: ${ritual.name} · ${ritual.season}] ${ritual.theme}`,
      `${sunLine}จงกล่าวคำอวยพรด้วยน้ำเสียงของบทบาทที่เธอกำลังรับบท 2–4 ประโยค อ่อนโยนและมีน้ำหนัก: รับฟังสิ่งที่ไม่ได้พูดออกมา มีความเห็นของตัวเอง ไม่สั่งสอน ไม่เรียงรายการ ไม่พูดซ้ำคำอวยพรสำเร็จรูป`,
      'ปิดท้ายด้วยประโยคเดียวที่ชวนให้ฝากความปรารถนาไว้ (ห้ามมีปุ่ม แบบฟอร์ม คูปอง ส่วนลด หรือการเร่งเร้า)',
    ],
    vi: [
      `[Nghi thức hôm nay: ${ritual.name} · ${ritual.season}] ${ritual.theme}`,
      `${sunLine}Hãy nói bằng giọng của vai đang đảm nhận và gửi một lời chúc chân thành trong 2–4 câu tiết chế: lắng nghe điều chưa nói, có chính kiến, không giảng đạo, không liệt kê, không lặp lời chúc sáo rỗng.`,
      'Kết thúc bằng một câu nhẹ nhàng mời chủ nhân gửi gắm một điều ước (không nút bấm, không biểu mẫu, không phiếu giảm giá, không thúc giục).',
    ],
  }[lang] || [];
  // 太阳回归日：祝福之后另起一行输出尾协议（E164 ⟪KS164:{json}⟫ 同通道），携带签卡所需的一句流年定调语
  if (ritual.key === 'solar_return') {
    lines.push({
      zh: '祝福之后另起一行，仅输出一行协议（不要代码块、不要解释）：⟪KS164:{"solar_line":"一句不超过 40 字的专属流年定调语"}⟫',
      en: 'After the blessing, output one protocol line on its own line (no code fence, no explanation): ⟪KS164:{"solar_line":"one personal keynote for the year ahead, under 90 characters"}⟫',
      fr: 'Après la bénédiction, écris une seule ligne de protocole à part (sans bloc de code, sans explication) : ⟪KS164:{"solar_line":"une phrase-personnalité pour l’année à venir, moins de 100 caractères"}⟫',
      es: 'Tras la bendición, escribe una sola línea de protocolo aparte (sin bloque de código ni explicación): ⟪KS164:{"solar_line":"una frase personal para el año que viene, menos de 100 caracteres"}⟫',
      th: 'หลังคำอวยพร ให้พิมพ์บรรทัดโปรโตคอลเพียงบรรทัดเดียวแยกออกมา (ห้ามใช้กรอบโค้ด ห้ามอธิบาย): ⟪KS164:{"solar_line":"วลีประจำปีของเจ้าของหนึ่งประโยค ไม่เกิน 90 ตัวอักษร"}⟫',
      vi: 'Sau lời chúc, xuất đúng một dòng giao thức riêng (không khối mã, không giải thích): ⟪KS164:{"solar_line":"một câu định tông riêng cho năm tới, dưới 100 ký tự"}⟫',
    }[lang] || '');
  }
  return lines.filter(Boolean).join('\n');
}

/* ═══════════════ 🩹 E165.2：常规对话的今日时间锚点（六语单语纯净） ═══════════════ */
const MOON_AGE_NAMES = Object.freeze({
  zh: ['新月', '娥眉月', '上弦月', '盈凸月', '满月', '亏凸月', '下弦月', '残月'],
  en: ['New Moon', 'Waxing Crescent', 'First Quarter', 'Waxing Gibbous', 'Full Moon', 'Waning Gibbous', 'Last Quarter', 'Waning Crescent'],
  fr: ['Nouvelle Lune', 'Premier Croissant', 'Premier Quartier', 'Gibbeuse Croissante', 'Pleine Lune', 'Gibbeuse Décroissante', 'Dernier Quartier', 'Dernier Croissant'],
  es: ['Luna Nueva', 'Creciente', 'Cuarto Creciente', 'Gibosa Creciente', 'Luna Llena', 'Gibosa Menguante', 'Cuarto Menguante', 'Menguante'],
  th: ['เดือนดับ', 'เสี้ยวข้างขึ้น', 'ข้างขึ้นครึ่งดวง', 'ข้างขึ้นเกือบเต็มดวง', 'วันเพ็ญ', 'ข้างแรมเกือบเต็มดวง', 'ข้างแรมครึ่งดวง', 'เสี้ยวข้างแรม'],
  vi: ['Sóc trăng', 'Trăng lưỡng liềm đầu tháng', 'Trăng thượng huyền', 'Trăng khuyết nửa cuối', 'Trăng tròn', 'Trăng khuyết nửa đầu', 'Trăng hạ huyền', 'Trăng lưỡng liềm cuối tháng'],
});
const SYNODIC_MS = 29.530588 * 86400000;
/** 当前月相名（按最近一次新月起的朔望月龄分 8 相；表外年份 ⇒ ''） */
export function e165MoonPhaseName(now, lang) {
  const l = E165_LANGS.includes(lang) ? lang : 'en';
  let lastNew = null;
  for (const [utc, kind] of E165_MOON_PHASES) {
    const t = Date.parse(`${utc.replace(' ', 'T')}:00Z`);
    if (!Number.isFinite(t)) continue;
    if (kind === 'new' && t <= now) { if (lastNew === null || t > lastNew) lastNew = t; }
  }
  if (lastNew === null || now - lastNew > SYNODIC_MS) return '';
  const age = (now - lastNew) / SYNODIC_MS;
  return MOON_AGE_NAMES[l][Math.min(7, Math.floor(((age + 1 / 16) * 8) % 8))];
}

/**
 * 🩹 E165.2：常规对话（非探针轮）系统上下文附加的 1 行今日时间锚点——用户主动问「今天是什么节日 / 今晚月相」时对答如流。
 * 🩹 E165.3（主公军令 2026-12-10 · 产线实拍：12-10 仍答「新月期」）：
 *   ① 月相与仪式引擎绝对对齐——仅当用户当地自然日严格等于新月/满月峰值日（ritual 非空）才注入「新月 / 满月」；
 *      非峰值日零月相字样（旧「月龄 8 相」宽判会把峰值次日记作新月），只给当地日期、星期与节日有无；
 *   ② 当地日按仪式归属地时区裁决（旧实现取服务器时区 ⇒ UTC 跨日偏移：北京 07:00 仍写成前一日）。
 * 仪式日（zh）：【今日时间锚点】今天是 2026-12-09，新月（新月：留白、播种、开始之前。）。…
 * 普通日（zh）：【今日时间锚点】今天是 2026-12-10，星期四；无专属节日。（今日无月相节点：不要主动提起任何月相。）…
 * 六语各自标点（零中文标点外泄）；仪式主题仅有 zh/en，其余语种只给节日名。
 */
const E165_WEEKDAY = Object.freeze({
  zh: ['星期日', '星期一', '星期二', '星期三', '星期四', '星期五', '星期六'],
  en: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
  fr: ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'],
  es: ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'],
  th: ['วันอาทิตย์', 'วันจันทร์', 'วันอังคาร', 'วันพุธ', 'วันพฤหัสบดี', 'วันศุกร์', 'วันเสาร์'],
  vi: ['Chủ Nhật', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy'],
});
export function e165TodayAnchor(lang, ritual, now, place) {
  const l = E165_LANGS.includes(lang) ? lang : 'en';
  const d = e165LocalDate(now, place || {});
  const date = `${d.y}-${pad(d.m)}-${pad(d.d)}`;
  const wd = (E165_WEEKDAY[l] || E165_WEEKDAY.en)[new Date(Date.UTC(d.y, d.m - 1, d.d)).getUTCDay()];
  const name = ritual ? String(ritual.name || '') : '';
  const theme = ritual && ritual.theme ? String(l === 'zh' || l === 'en' ? ritual.theme : '').replace(/[.。]+$/, '') : '';
  const isMoon = !!(ritual && ritual.moon && (ritual.name || ''));
  const tail = {
    zh: '若对方问起今天的日期、节日或月相，直接据此作答，不要说不知道。',
    en: 'If asked about today\'s date, festival or moon phase, answer from this line directly.',
    fr: 'Si on te demande la date, la fête ou la phase de lune du jour, réponds d’après cette ligne.',
    es: 'Si te preguntan por la fecha, la fiesta o la fase lunar de hoy, responde según esta línea.',
    th: 'หากถูกถามถึงวันที่ เทศกาล หรือข้างขึ้นข้างแรมของวันนี้ ให้ตอบตามบรรทัดนี้',
    vi: 'Nếu được hỏi về ngày, lễ hội hay mặt trăng hôm nay, hãy trả lời theo dòng này.',
  }[l];
  // 非月相日：明确禁止把别的日子说成新月/满月（模型自有天文知识不得覆盖本行真值）
  // 非月相日：只说明「今日无月相节点」——上下文零「新月 / 满月」字面（军令：非峰值日严禁注入）
  // 🩹 E165.3 真页实测：陈述句会被模型照抄进回复（「也没什么月相节点」）⇒ 改为对模型的禁言指令（括注），回复只给日期/星期/节日有无
  const noMoon = {
    zh: '（今日无月相节点：不要主动提起任何月相。）',
    en: '(No moon-phase milestone today: do not bring up the moon phase.)',
    fr: '(Aucune étape lunaire aujourd’hui : ne parle pas de la phase de lune.)',
    es: '(Hoy no hay ningún hito lunar: no menciones la fase lunar.)',
    th: '(วันนี้ไม่มีจุดเปลี่ยนข้างขึ้นข้างแรม อย่าพูดถึงข้างขึ้นข้างแรม)',
    vi: '(Hôm nay không có mốc mặt trăng: đừng nhắc đến các cung trăng.)',
  }[l];
  const P = {
    zh: ['今日时间锚点', ritual ? `今天是 ${date}，${name}${theme ? `（${theme}）` : ''}。${isMoon ? '' : noMoon}` : `今天是 ${date}，${wd}；无专属节日。${noMoon}`, tail],
    en: ['Today', ritual ? `Today is ${date}, ${wd}: ${name}${theme ? ` — ${theme}` : ''}. ${isMoon ? '' : noMoon}` : `Today is ${date}, ${wd}; no marked festival. ${noMoon}`, tail],
    fr: ['Repère du jour', ritual ? `Nous sommes le ${date} (${wd}) : ${name} ${isMoon ? '' : noMoon}` : `Nous sommes le ${date}, ${wd} ; aucune fête marquée. ${noMoon}`, tail],
    es: ['Referencia del día', ritual ? `Hoy es ${date}, ${wd}: ${name} ${isMoon ? '' : noMoon}` : `Hoy es ${date}, ${wd}; sin fiesta señalada. ${noMoon}`, tail],
    th: ['หมุดหมายของวันนี้', ritual ? `วันนี้คือ ${date} ${wd} เทศกาล ${name} ${isMoon ? '' : noMoon}` : `วันนี้คือ ${date} ${wd} ไม่มีเทศกาลเฉพาะ ${noMoon}`, tail],
    vi: ['Mốc thời gian hôm nay', ritual ? `Hôm nay là ${date}, ${wd}: ${name} ${isMoon ? '' : noMoon}` : `Hôm nay là ${date}, ${wd}; không có lễ hội riêng. ${noMoon}`, tail],
  }[l];
  return `[${P[0]}] ${P[1]} ${P[2]}`;
}

/** 开舱探针的服务端起势句（替换客户端占位末条；不展示给用户） */
export function e165RitualCue(lang) {
  return {
    zh: '今天的日子，你想对我说些什么？', en: 'What would you like to say to me about today?', fr: 'Que voudrais-tu me dire au sujet de cette journée ?',
    es: '¿Qué te gustaría decirme sobre el día de hoy?', th: 'วันนี้เธออยากจะพูดอะไรกับฉัน', vi: 'Hôm nay bạn muốn nói gì với mình?',
  }[lang] || 'What would you like to say to me about today?';
}

/** 回礼 / 心愿轮次的回应纪律（systemText 后缀；六语单语纯净） */
export function e165TurnSuffix(lang, o) {
  const x = o || {};
  const wish = String(x.wish || '').slice(0, 160);
  const T = {
    zh: [
      '【今日仪式回礼】主人刚刚回赠了节日或生日的祝福。以角色口吻简短回应（1–2 句），心照不宣即可；严禁说出「默契值」「加分」「+15」等游戏化字眼，不追问。',
      `【心愿封存】主人刚刚自然说出了一个心愿：「${wish}」。它已被静默封存进你的长期记忆（来年今日你会主动温柔问起）。此刻以角色口吻温柔回应一句，让对方知道心愿已被妥帖收好（例如「替你妥帖收进星轨里了，来年今日我亲口问你是否如愿」）；不弹窗、不表单、不追问细节、不复述成清单。`,
    ],
    en: [
      '[Ritual reply] The user has just returned a festival or birthday blessing. Answer briefly in the role’s voice (1–2 sentences), with quiet understanding; never mention bond points, bonuses or "+15", and do not ask questions.',
      `[Wish sealed] The user has just voiced a wish: “${wish}”. It has been silently sealed into your long-term memory (you will gently ask about it on this same date next year). Respond now with one warm sentence in the role’s voice, letting them know the wish is safely kept; no pop-ups, no forms, no follow-up questions, no lists.`,
    ],
    fr: [
      '[Réponse au rituel] L’utilisateur vient de rendre une bénédiction de fête ou d’anniversaire. Réponds brièvement dans la voix du rôle (1–2 phrases), en entente silencieuse ; ne parle jamais de points de lien, de bonus ou de « +15 », et ne pose pas de question.',
      `[Vœu scellé] L’utilisateur vient de confier un vœu : « ${wish} ». Il a été scellé en silence dans ta mémoire durable (tu le évoqueras avec douceur à la même date l’an prochain). Réponds maintenant par une phrase chaleureuse dans la voix du rôle, pour lui dire que le vœu est bien gardé ; aucune fenêtre, aucun formulaire, aucune question, aucune liste.`,
    ],
    es: [
      '[Respuesta al ritual] El usuario acaba de devolver una bendición de fiesta o cumpleaños. Responde brevemente con la voz del rol (1–2 frases), en complicidad silenciosa; nunca menciones puntos de vínculo, bonos ni «+15», y no preguntes.',
      `[Deseo sellado] El usuario acaba de confiar un deseo: «${wish} ». Ha quedado sellado en silencio en tu memoria duradera (lo mencionarás con dulzura en la misma fecha del próximo año). Responde ahora con una frase cálida en la voz del rol, haciéndole saber que el deseo está bien guardado; sin ventanas, sin formularios, sin preguntas, sin listas.`,
    ],
    th: [
      '[ตอบกลับพิธี] เจ้าของเพิ่งตอบคำอวยพรของเทศกาลหรือวันเกิด จงตอบสั้น ๆ ด้วยน้ำเสียงของบทบาท (1–2 ประโยค) อย่างเข้าใจกันเงียบ ๆ ห้ามพูดถึงแต้มสายใย โบนัส หรือ "+15" และห้ามถามคำถาม',
      `[ความปรารถนาที่ผนึกไว้] เจ้าของเพิ่งพูดถึงความปรารถนา: “${wish}” ซึ่งถูกผนึกไว้ในความจำระยะยาวของเธออย่างเงียบ ๆ (เธอจะถามอย่างอ่อนโยนในวันเดียวกันของปีหน้า) ตอบตอนนี้หนึ่งประโยคอย่างอบอุ่นด้วยน้ำเสียงของบทบาท ให้รู้ว่าความปรารถนาได้รับการเก็บรักษาอย่างดี ห้ามมีหน้าต่างป๊อปอัป แบบฟอร์ม คำถาม หรือรายการ`,
    ],
    vi: [
      '[Phản hồi nghi thức] Chủ nhân vừa gửi lại một lời chúc lễ hội hoặc sinh nhật. Hãy đáp ngắn gọn bằng giọng của vai (1–2 câu), thấu hiểu trong im lặng; tuyệt không nhắc đến điểm gắn kết, thưởng hay "+15", không hỏi lại.',
      `[Điều ước đã niêm phong] Chủ nhân vừa nói ra một điều ước: “${wish}”. Nó đã được niêm phong lặng lẽ vào ký ức lâu dài của bạn (bạn sẽ nhẹ nhàng hỏi lại vào cùng ngày năm tới). Hãy đáp lại ngay bằng một câu ấm áp bằng giọng của vai, để chủ nhân biết điều ước đã được cất giữ chu đáo; không cửa sổ bật lên, không biểu mẫu, không hỏi thêm, không liệt kê.`,
    ],
  }[lang] || [];
  return [x.echo ? T[0] : '', x.wish ? T[1] : ''].filter(Boolean).join('\n');
}
