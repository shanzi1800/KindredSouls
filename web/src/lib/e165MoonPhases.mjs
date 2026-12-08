/**
 * 🌒 E165（主公军令 2026-12-08）：2026–2030 新月/满月时刻表 —— SwissEph 真值
 * 真源：astro/gen_lunar_calendar.py 同款算法（pyswisseph 2.10.03 · Moshier 模式 · 日月黄经差
 * 0°=新月 / 180°=满月，6h 步进扫描＋二分收敛 <2s）；时刻取整到分钟（UTC）。
 * 运行时零外部 API 依赖：±12h 触发窗按用户当地时区换算判定。
 * 形状：[ 'UTC YYYY-MM-DD HH:MM', 'new' | 'full' ]（升序）
 */
export const E165_MOON_PHASES = Object.freeze([
  ['2026-01-03 10:02', 'full'], // cancer
  ['2026-01-18 19:52', 'new'], // capricorn
  ['2026-02-01 22:09', 'full'], // leo
  ['2026-02-17 12:01', 'new'], // aquarius
  ['2026-03-03 11:37', 'full'], // virgo
  ['2026-03-19 01:23', 'new'], // pisces
  ['2026-04-02 02:12', 'full'], // libra
  ['2026-04-17 11:51', 'new'], // aries
  ['2026-05-01 17:23', 'full'], // scorpio
  ['2026-05-16 20:01', 'new'], // taurus
  ['2026-05-31 08:45', 'full'], // sagittarius
  ['2026-06-15 02:54', 'new'], // gemini
  ['2026-06-29 23:56', 'full'], // capricorn
  ['2026-07-14 09:43', 'new'], // cancer
  ['2026-07-29 14:35', 'full'], // aquarius
  ['2026-08-12 17:36', 'new'], // leo
  ['2026-08-28 04:18', 'full'], // pisces
  ['2026-09-11 03:27', 'new'], // virgo
  ['2026-09-26 16:49', 'full'], // aries
  ['2026-10-10 15:50', 'new'], // libra
  ['2026-10-26 04:11', 'full'], // taurus
  ['2026-11-09 07:02', 'new'], // scorpio
  ['2026-11-24 14:53', 'full'], // gemini
  ['2026-12-09 00:51', 'new'], // sagittarius
  ['2026-12-24 01:28', 'full'], // cancer
  ['2027-01-07 20:24', 'new'], // capricorn
  ['2027-01-22 12:17', 'full'], // leo
  ['2027-02-06 15:56', 'new'], // aquarius
  ['2027-02-20 23:23', 'full'], // virgo
  ['2027-03-08 09:29', 'new'], // pisces
  ['2027-03-22 10:43', 'full'], // libra
  ['2027-04-06 23:51', 'new'], // aries
  ['2027-04-20 22:27', 'full'], // scorpio
  ['2027-05-06 10:58', 'new'], // taurus
  ['2027-05-20 10:59', 'full'], // scorpio
  ['2027-06-04 19:40', 'new'], // gemini
  ['2027-06-19 00:44', 'full'], // sagittarius
  ['2027-07-04 03:02', 'new'], // cancer
  ['2027-07-18 15:44', 'full'], // capricorn
  ['2027-08-02 10:05', 'new'], // leo
  ['2027-08-17 07:28', 'full'], // aquarius
  ['2027-08-31 17:41', 'new'], // virgo
  ['2027-09-15 23:03', 'full'], // pisces
  ['2027-09-30 02:36', 'new'], // libra
  ['2027-10-15 13:46', 'full'], // aries
  ['2027-10-29 13:36', 'new'], // scorpio
  ['2027-11-14 03:25', 'full'], // taurus
  ['2027-11-28 03:24', 'new'], // sagittarius
  ['2027-12-13 16:08', 'full'], // gemini
  ['2027-12-27 20:12', 'new'], // capricorn
  ['2028-01-12 04:03', 'full'], // cancer
  ['2028-01-26 15:12', 'new'], // aquarius
  ['2028-02-10 15:03', 'full'], // leo
  ['2028-02-25 10:37', 'new'], // pisces
  ['2028-03-11 01:06', 'full'], // virgo
  ['2028-03-26 04:31', 'new'], // aries
  ['2028-04-09 10:26', 'full'], // libra
  ['2028-04-24 19:46', 'new'], // taurus
  ['2028-05-08 19:48', 'full'], // scorpio
  ['2028-05-24 08:16', 'new'], // gemini
  ['2028-06-07 06:08', 'full'], // sagittarius
  ['2028-06-22 18:27', 'new'], // cancer
  ['2028-07-06 18:10', 'full'], // capricorn
  ['2028-07-22 03:01', 'new'], // cancer
  ['2028-08-05 08:09', 'full'], // aquarius
  ['2028-08-20 10:43', 'new'], // leo
  ['2028-09-03 23:47', 'full'], // pisces
  ['2028-09-18 18:23', 'new'], // virgo
  ['2028-10-03 16:25', 'full'], // aries
  ['2028-10-18 02:56', 'new'], // libra
  ['2028-11-02 09:17', 'full'], // taurus
  ['2028-11-16 13:18', 'new'], // scorpio
  ['2028-12-02 01:40', 'full'], // gemini
  ['2028-12-16 02:06', 'new'], // sagittarius
  ['2028-12-31 16:48', 'full'], // cancer
  ['2029-01-14 17:24', 'new'], // capricorn
  ['2029-01-30 06:03', 'full'], // leo
  ['2029-02-13 10:31', 'new'], // aquarius
  ['2029-02-28 17:10', 'full'], // virgo
  ['2029-03-15 04:19', 'new'], // pisces
  ['2029-03-30 02:26', 'full'], // libra
  ['2029-04-13 21:40', 'new'], // aries
  ['2029-04-28 10:36', 'full'], // scorpio
  ['2029-05-13 13:42', 'new'], // taurus
  ['2029-05-27 18:37', 'full'], // sagittarius
  ['2029-06-12 03:50', 'new'], // gemini
  ['2029-06-26 03:22', 'full'], // capricorn
  ['2029-07-11 15:51', 'new'], // cancer
  ['2029-07-25 13:35', 'full'], // aquarius
  ['2029-08-10 01:55', 'new'], // leo
  ['2029-08-24 01:51', 'full'], // pisces
  ['2029-09-08 10:44', 'new'], // virgo
  ['2029-09-22 16:29', 'full'], // pisces
  ['2029-10-07 19:14', 'new'], // libra
  ['2029-10-22 09:27', 'full'], // aries
  ['2029-11-06 04:24', 'new'], // scorpio
  ['2029-11-21 04:02', 'full'], // taurus
  ['2029-12-05 14:52', 'new'], // sagittarius
  ['2029-12-20 22:46', 'full'], // gemini
  ['2030-01-04 02:49', 'new'], // capricorn
  ['2030-01-19 15:54', 'full'], // cancer
  ['2030-02-02 16:07', 'new'], // aquarius
  ['2030-02-18 06:19', 'full'], // leo
  ['2030-03-04 06:34', 'new'], // pisces
  ['2030-03-19 17:56', 'full'], // virgo
  ['2030-04-02 22:02', 'new'], // aries
  ['2030-04-18 03:20', 'full'], // libra
  ['2030-05-02 14:12', 'new'], // taurus
  ['2030-05-17 11:19', 'full'], // scorpio
  ['2030-06-01 06:21', 'new'], // gemini
  ['2030-06-15 18:41', 'full'], // sagittarius
  ['2030-06-30 21:34', 'new'], // cancer
  ['2030-07-15 02:11', 'full'], // capricorn
  ['2030-07-30 11:11', 'new'], // leo
  ['2030-08-13 10:44', 'full'], // aquarius
  ['2030-08-28 23:07', 'new'], // virgo
  ['2030-09-11 21:17', 'full'], // pisces
  ['2030-09-27 09:54', 'new'], // libra
  ['2030-10-11 10:46', 'full'], // aries
  ['2030-10-26 20:16', 'new'], // scorpio
  ['2030-11-10 03:30', 'full'], // taurus
  ['2030-11-25 06:46', 'new'], // sagittarius
  ['2030-12-09 22:40', 'full'], // gemini
  ['2030-12-24 17:32', 'new'], // capricorn
]);

const peakOf = (i) => Date.parse(E165_MOON_PHASES[i][0].replace(' ', 'T') + ':00Z');

/** 就近月相：|now − peak| ≤ windowMs 的唯一新月/满月（升序表二分；无 ⇒ null） */
export function e165MoonNear(now, windowMs) {
  const t = Number(now);
  const n = E165_MOON_PHASES.length;
  let lo = 0, hi = n - 1, best = -1;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    const p = peakOf(mid);
    if (Math.abs(t - p) <= windowMs) best = mid;
    if (p < t) lo = mid + 1; else hi = mid - 1;
  }
  if (best < 0) return null;
  let pick = best;
  for (const k of [best - 1, best + 1]) {
    if (k >= 0 && k < n && Math.abs(t - peakOf(k)) <= windowMs && Math.abs(t - peakOf(k)) < Math.abs(t - peakOf(pick))) pick = k;
  }
  return { kind: E165_MOON_PHASES[pick][1], peak: peakOf(pick) };
}
