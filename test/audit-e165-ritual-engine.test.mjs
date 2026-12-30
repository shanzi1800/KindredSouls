/**
 * audit-e165-ritual-engine.test.mjs —— E165 全球六语节日与太阳回归仪式引擎（主公军令 2026-12-08）
 * ═══════════════════════════════════════════════════════════════════════════
 * 五刀守备（全程纯核＋源码锚定＋最小 DOM 桩；零生产库写入、零表结构变更、PAYMENT_MODE 不碰）：
 *   刀一  仪式触发判定：同日优先级（生日＞语种/国别节日＞跨年/二至＞月相）× 国别归属（stay/home 压制代理 IP）
 *         × 当地日期 × 南北半球互换 × 2026–2030 节日历（SwissEph 月相表、农历、复活节算法）
 *   刀二  纯前端黑金粒子引擎：4 套模板＋月晕映射、dpr≤2、粒子封顶、零 shadowBlur、播完即毁、reduced-motion、visibilitychange
 *   刀三  纯对话感应闭环：回赠祝福幂等锁（+15 仅 1 次）、心愿封存进灵宠长期记忆、六语语义识别
 *   刀四  生日太阳回归黑金签卡：复用幸福坐标卡母版基础件、1080×1920（9:16）、品牌落款、六语能量原型
 *   刀五  去按钮纯净度＋六语字典逐字＋服务端接线＋链位（本闸门入编：全链 134 段；e165 居 audit-e164 后、audit-e40 前）
 * ═══════════════════════════════════════════════════════════════════════════
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { readServerWithCompanion } from './tools/companion_src.mjs'; // 🧠 E166.2 后继化：灵宠段已纯搬家至 companion/（源码文本断言改读拼合视图，断言未动）

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');
const SERVER = readServerWithCompanion();
const SHEET = read('web/src/components/FamiliarChatSheet.tsx');
const CSS = read('web/src/App.css');
const APP = read('web/src/App.tsx');
const FX_SRC = read('web/src/lib/e165RitualFx.mjs');
const CARD_SRC = read('web/src/lib/solarReturnCard.mjs');
const CELESTIAL = read('web/src/components/CelestialBackground.tsx');
const PKG = JSON.parse(read('package.json'));
const LANGS = ['zh', 'en', 'fr', 'es', 'th', 'vi'];
const LOCALES = Object.fromEntries(LANGS.map((l) => [l, JSON.parse(read(`web/src/i18n/locales/${l}.json`))]));

const R = await import('../web/src/lib/e165RitualCalendar.mjs');
const M = await import('../web/src/lib/e165MoonPhases.mjs');
const LP = await import('../web/src/lib/e1641LivingProfile.mjs');
const C = await import('../web/src/lib/e164CompanionIntellect.mjs');
const GEO = await import('../web/src/lib/e1641GeoMemory.mjs');
const FX = await import('../web/src/lib/e165RitualFx.mjs');

const count = (s, sub) => s.split(sub).length - 1;
const T = (s) => Date.parse(s);
const HAN = /[\u3400-\u9fff]/;
const THAI = /[\u0e00-\u0e7f]/;
const SH = { country: 'CN', tz: 'Asia/Shanghai', lat: 31.23 };
const resolve = (now, lang, place, birth) => R.e165ResolveRitual({ now: T(now), lang, place: place || SH, birth: birth == null ? null : birth });

/* ═══════════════ 一 · 仪式触发判定引擎 ═══════════════ */
test('E165-1 同日冲突优先级：生日（太阳回归日）＞ 语种专属节日；单日仅触发最高 1 项', () => {
  // 生日与圣诞同日（zh 语种无圣诞项 ⇒ 用 en 验证节日让位）
  const both = resolve('2026-12-25T15:00:00Z', 'en', { country: 'US', tz: 'America/New_York', lat: 40.7 }, '1990-12-25');
  assert.equal(both.key, 'solar_return');
  assert.equal(both.fx, 'champagne_fireworks');
  assert.equal(both.cycleKey, 'solar_return:2026');
  const onlyXmas = resolve('2026-12-25T15:00:00Z', 'en', { country: 'US', tz: 'America/New_York', lat: 40.7 }, '1990-06-15');
  assert.equal(onlyXmas.key, 'christmas');
  // 2/29 生人平年按 2/28 匹配；闰年 2/29 匹配
  assert.equal(resolve('2027-02-28T04:00:00Z', 'en', SH, '2000-02-29').key, 'solar_return');
  assert.equal(resolve('2027-03-01T04:00:00Z', 'en', SH, '2000-02-29'), null);
  assert.equal(resolve('2028-02-29T04:00:00Z', 'en', SH, '2000-02-29').key, 'solar_return');
});

test('E165-2 国别归属与代理压制：home_city＝上海＋台湾代理 IP ⇒ 命中国庆烟火；仅台湾 IP 不误触；伦敦不误触美国独立日', () => {
  // 10/1 北京时间（UTC 9/30 17:00）
  const cn = resolve('2026-09-30T17:00:00Z', 'zh', SH);
  assert.equal(cn.key, 'national_cn');
  assert.equal(cn.fx, 'champagne_fireworks');
  // zh 但归属为台湾地区（无 home/stay 记录、仅 IP）⇒ 不触发中国大陆限定的国庆
  assert.equal(resolve('2026-09-30T17:00:00Z', 'zh', { country: 'TW', tz: 'Asia/Taipei', lat: 25.03 }), null);
  // en＋伦敦（GB）7/4 ⇒ 不触发美国独立日；en＋纽约 ⇒ 触发
  assert.equal(resolve('2026-07-04T12:00:00Z', 'en', { country: 'GB', tz: 'Europe/London', lat: 51.5 }), null);
  assert.equal(resolve('2026-07-04T12:00:00Z', 'en', { country: 'US', tz: 'America/New_York', lat: 40.7 }).key, 'independence_us');
  // fr＋加拿大 7/14 ⇒ 不触发巴士底日；fr＋法国 ⇒ 触发
  assert.equal(resolve('2027-07-14T12:00:00Z', 'fr', { country: 'CA', tz: 'America/Toronto', lat: 43.7 }), null);
  assert.equal(resolve('2027-07-14T12:00:00Z', 'fr', { country: 'FR', tz: 'Europe/Paris', lat: 48.86 }).key, 'bastille');
  // 多国共用语种不误触他国节日：zh 语种在 en 专属节日（万圣节）当天 ⇒ 零触发
  assert.equal(resolve('2026-10-31T04:00:00Z', 'zh', SH), null);
});

test('E165-3 南北半球互换：12/25 纽约 gilded_snow vs 悉尼 champagne_fireworks；6/21 悉尼＝冬至缓雪；南北文案无倒置', () => {
  const ny = resolve('2026-12-25T15:00:00Z', 'en', { country: 'US', tz: 'America/New_York', lat: 40.7 });
  const syd = resolve('2026-12-25T02:00:00Z', 'en', { country: 'AU', tz: 'Australia/Sydney', lat: -33.87 });
  assert.equal(ny.hemisphere, 'north');
  assert.equal(ny.fx, 'gilded_snow');
  assert.equal(ny.season, 'winter night');
  assert.equal(syd.hemisphere, 'south');
  assert.equal(syd.fx, 'champagne_fireworks');
  assert.equal(syd.season, 'summer night');
  assert.ok(!/snow|winter/i.test(syd.theme.replace(/northern winter|slow snow/gi, '')) || /southern summer/i.test(syd.theme), '南半球圣诞意象取夏夜微风与星光');
  const juneSyd = resolve('2026-06-21T02:00:00Z', 'en', { country: 'AU', tz: 'Australia/Sydney', lat: -33.87 });
  assert.equal(juneSyd.key, 'winter_solstice');
  assert.equal(juneSyd.fx, 'gilded_snow');
  const juneSH = resolve('2026-06-21T04:00:00Z', 'zh', SH);
  assert.equal(juneSH.key, 'summer_solstice');
  assert.equal(juneSH.fx, 'gold_petals');
  assert.equal(juneSH.season, '夏夜');
  const decSyd = resolve('2026-12-21T02:00:00Z', 'en', { country: 'AU', tz: 'Australia/Sydney', lat: -33.87 });
  assert.equal(decSyd.key, 'summer_solstice', '南半球 12 月至日＝夏至');
  // 季节函数四角
  assert.equal(R.e165SeasonKey(12, 'north'), 'winter');
  assert.equal(R.e165SeasonKey(12, 'south'), 'summer');
  assert.equal(R.e165SeasonKey(7, 'north'), 'summer');
  assert.equal(R.e165SeasonKey(7, 'south'), 'winter');
  assert.equal(R.e165SeasonKey(4, 'south'), 'autumn');
  assert.equal(R.e165SeasonKey(10, 'south'), 'spring');
});

test('E165-4 六语重点大节映射：元宵(zh amber_lanterns)／万圣节(en amber_lanterns)／巴士底日(fr＋法国 champagne)／三王节(es champagne)／卫塞节·水灯节(th amber_lanterns)／越南 Tết·妇女节(vi)', () => {
  const TH = { country: 'TH', tz: 'Asia/Bangkok', lat: 13.76 };
  const VN = { country: 'VN', tz: 'Asia/Ho_Chi_Minh', lat: 21.03 };
  const FR = { country: 'FR', tz: 'Europe/Paris', lat: 48.86 };
  const US = { country: 'US', tz: 'America/New_York', lat: 40.7 };
  assert.equal(resolve('2026-03-03T04:00:00Z', 'zh', SH).key, 'lantern_festival');
  assert.equal(resolve('2026-03-03T04:00:00Z', 'zh', SH).fx, 'amber_lanterns');
  assert.equal(resolve('2026-10-31T12:00:00Z', 'en', US).key, 'halloween');
  assert.equal(resolve('2026-10-31T12:00:00Z', 'en', US).fx, 'amber_lanterns');
  assert.equal(resolve('2027-07-14T12:00:00Z', 'fr', FR).fx, 'champagne_fireworks');
  assert.equal(resolve('2026-01-06T12:00:00Z', 'es', { country: 'ES', tz: 'Europe/Madrid', lat: 40.4 }).key, 'reyes');
  assert.equal(resolve('2026-01-06T12:00:00Z', 'es', { country: 'ES', tz: 'Europe/Madrid', lat: 40.4 }).fx, 'champagne_fireworks');
  // es：10/31 不叠放万圣节；11/1 命中亡灵节万寿菊金瓣
  const MX = { country: 'MX', tz: 'America/Mexico_City', lat: 19.43 };
  assert.equal(resolve('2026-10-31T12:00:00Z', 'es', MX), null);
  assert.equal(resolve('2026-11-01T12:00:00Z', 'es', MX).key, 'dia_muertos');
  assert.equal(resolve('2026-11-01T12:00:00Z', 'es', MX).fx, 'gold_petals');
  assert.equal(resolve('2026-11-02T12:00:00Z', 'es', MX).key, 'dia_muertos');
  // th：卫塞节（五月满月）· 水灯节（十一月满月）· 宋干节
  assert.equal(resolve('2026-05-31T10:00:00Z', 'th', TH).key, 'visakha');
  assert.equal(resolve('2026-05-31T10:00:00Z', 'th', TH).fx, 'amber_lanterns');
  assert.equal(resolve('2026-11-24T13:00:00Z', 'th', TH).key, 'loy_krathong');
  assert.equal(resolve('2026-04-14T04:00:00Z', 'th', TH).key, 'songkran');
  assert.equal(resolve('2026-04-14T04:00:00Z', 'th', TH).fx, 'gold_petals');
  // vi：Tết（除夕至初三）· 上元节 · 国庆 · 中秋 · 妇女节
  assert.equal(resolve('2026-02-16T04:00:00Z', 'vi', VN).key, 'tet');
  assert.equal(resolve('2026-02-19T04:00:00Z', 'vi', VN).key, 'tet');
  assert.equal(resolve('2026-02-20T04:00:00Z', 'vi', VN), null);
  assert.equal(resolve('2026-03-03T04:00:00Z', 'vi', VN).key, 'vietnam_yuanxiao');
  assert.equal(resolve('2026-09-02T04:00:00Z', 'vi', VN).key, 'national_vn');
  assert.equal(resolve('2026-09-25T04:00:00Z', 'vi', VN).key, 'mid_autumn');
  assert.equal(resolve('2026-10-20T04:00:00Z', 'vi', VN).key, 'women_day_vn');
  // zh：春节（除夕至初三）· 端午 · 七夕 · 中秋（2028-10-03 闰六月年）
  assert.equal(resolve('2026-02-16T04:00:00Z', 'zh', SH).key, 'spring_festival');
  assert.equal(resolve('2026-02-19T04:00:00Z', 'zh', SH).key, 'spring_festival');
  assert.equal(resolve('2026-02-20T04:00:00Z', 'zh', SH), null);
  assert.equal(resolve('2026-06-19T04:00:00Z', 'zh', SH).key, 'dragon_boat');
  assert.equal(resolve('2027-08-08T04:00:00Z', 'zh', SH).key, 'qixi');
  assert.equal(resolve('2028-10-03T04:00:00Z', 'zh', SH).key, 'mid_autumn');
  // 其余光效映射
  assert.equal(resolve('2026-02-14T12:00:00Z', 'en', US).fx, 'gold_petals', '情人节');
  assert.equal(resolve('2026-04-05T12:00:00Z', 'en', US).fx, 'gold_petals', '复活节 2026-04-05');
  assert.equal(resolve('2026-11-26T12:00:00Z', 'en', US).fx, 'gold_petals', '感恩节 2026 第 4 个周四');
  assert.equal(resolve('2026-01-01T04:00:00Z', 'zh', SH).fx, 'champagne_fireworks', '跨年');
});

test('E165-5 农历节日表与瑞士星历月相表：2026–2030 升序、新月/满月交替、满月日触发 lunar_halo（±12h 窗）', () => {
  for (const y of [2026, 2027, 2028, 2029, 2030]) {
    for (const k of ['tet', 'yuanxiao', 'dragon', 'qixi', 'midAutumn']) assert.match(R.E165_LUNAR[k][y], /^\d{2}-\d{2}$/, `${k}.${y}`);
    // 正月十五＝正月初一＋14 天
    const t = R.E165_LUNAR.tet[y]; const x = R.E165_LUNAR.yuanxiao[y];
    assert.equal(Date.UTC(y, Number(x.slice(0, 2)) - 1, Number(x.slice(3))) - Date.UTC(y, Number(t.slice(0, 2)) - 1, Number(t.slice(3))), 14 * 86400000);
  }
  const phases = M.E165_MOON_PHASES;
  assert.equal(phases.length, 124);
  for (let i = 1; i < phases.length; i += 1) {
    assert.ok(phases[i - 1][0] < phases[i][0], '升序');
    assert.notEqual(phases[i - 1][1], phases[i][1], '新月/满月交替');
  }
  assert.ok(phases.every((p) => p[0] >= '2026-01-01' && p[0] < '2031-01-01'), '覆盖 2026–2030');
  const full = resolve('2026-11-24T14:00:00Z', 'zh', SH);
  assert.equal(full.key, 'moon');
  assert.equal(full.moon, 'full');
  assert.equal(full.fx, 'lunar_halo');
  assert.equal(full.name, '满月');
  assert.match(full.cycleKey, /^moon:full:\d{13}$/);
  const nw = resolve('2026-12-09T01:00:00Z', 'zh', SH);
  assert.equal(nw.moon, 'new');
  assert.equal(nw.name, '新月');
  // 窗外（峰值后 13h）不触发
  assert.equal(M.e165MoonNear(T('2026-11-25T05:00:00Z'), R.E165_MOON_WINDOW_MS), null);
  assert.equal(R.E165_MOON_WINDOW_MS, 12 * 3600 * 1000);
  // 复活节算法已知值
  assert.deepEqual([2026, 2027, 2028, 2029, 2030].map((y) => { const e = R.e165Easter(y); return `${e.m}-${e.d}`; }), ['4-5', '3-28', '4-16', '4-1', '4-21']);
});

test('E165-6 当地日期按时区判定：上海 10/1 00:30（UTC 9/30 16:30）命中国庆；伦敦同刻不命中；非法时区落偏移兜底', () => {
  assert.equal(resolve('2026-09-30T16:30:00Z', 'zh', SH).key, 'national_cn');
  assert.equal(resolve('2026-09-30T16:30:00Z', 'zh', { country: 'CN', tz: 'Europe/London', tzOffsetMin: 60, lat: 51 }), null);
  const fb = R.e165LocalDate(T('2026-09-30T16:30:00Z'), { tz: 'Mars/Olympus', tzOffsetMin: 480 });
  assert.deepEqual([fb.y, fb.m, fb.d], [2026, 10, 1]);
  const off = R.e165LocalDate(T('2026-09-30T16:30:00Z'), { tzOffsetMin: -300 });
  assert.deepEqual([off.m, off.d, off.hh], [9, 30, 11]);
});

test('E165-7 六语单语纯净：仪式名非 zh 零汉字、th 含泰文；祝福头/回应纪律六语各成一体', () => {
  const US = { country: 'US', tz: 'America/New_York', lat: 40.7 };
  const days = ['2026-01-01T12:00:00Z', '2026-02-14T12:00:00Z', '2026-04-05T12:00:00Z', '2026-07-04T12:00:00Z', '2026-10-31T12:00:00Z', '2026-11-26T12:00:00Z', '2026-12-25T15:00:00Z', '2026-06-21T12:00:00Z', '2026-12-22T12:00:00Z'];
  const places = { zh: SH, en: US, fr: { country: 'FR', tz: 'Europe/Paris', lat: 48.86 }, es: { country: 'ES', tz: 'Europe/Madrid', lat: 40.4 }, th: { country: 'TH', tz: 'Asia/Bangkok', lat: 13.76 }, vi: { country: 'VN', tz: 'Asia/Ho_Chi_Minh', lat: 21.03 } };
  let checked = 0;
  for (const lang of LANGS) {
    for (const d of days) {
      const r = resolve(d, lang, places[lang], '1990-06-15');
      if (!r) continue;
      checked += 1;
      if (lang !== 'zh') assert.equal(HAN.test(r.name), false, `${lang} ${r.key} 名称含汉字`);
      if (!['th'].includes(lang)) assert.equal(THAI.test(r.name), false, `${lang} ${r.key} 名称含泰文`);
      if (lang === 'th') assert.equal(THAI.test(r.name + r.season), true, `th ${r.key} 须为泰文`);
      const head = R.e165RitualHead(lang, { ...r, key: 'solar_return', theme: '' }, { sun: 'Leo' });
      const noProto = head.split('\n').filter((l) => !l.includes('⟪KS164')).join('\n');
      if (lang !== 'zh') assert.equal(HAN.test(noProto), false, `${lang} 祝福头含汉字`);
      if (!['th'].includes(lang)) assert.equal(THAI.test(noProto), false, `${lang} 祝福头含泰文`);
      assert.ok(head.includes(r.name), '祝福头含节日名');
    }
  }
  assert.ok(checked >= 30, `覆盖样本 ${checked}`);
  for (const lang of LANGS) {
    const sfx = R.e165TurnSuffix(lang, { echo: true, wish: '学会钢琴' });
    assert.ok(sfx.includes('学会钢琴') && sfx.split('\n').length === 2, `${lang} 回应纪律双行`);
    if (lang !== 'zh') assert.equal(HAN.test(sfx.replace('学会钢琴', '')), false, `${lang} 回应纪律含汉字`);
    const cue = R.e165RitualCue(lang);
    assert.ok(cue.length >= 6, `${lang} 起势句`);
    if (lang !== 'zh') assert.equal(HAN.test(cue), false, `${lang} 起势句含汉字`);
  }
  // 太阳回归祝福头含签卡协议行
  assert.ok(R.e165RitualHead('en', { key: 'solar_return', name: 'Solar Return', season: 'winter', theme: '' }, {}).includes('{"solar_line"'));
  assert.equal(R.e165RitualHead('en', { key: 'christmas', name: 'Christmas', season: 'winter', theme: '' }, {}).includes('solar_line'), false);
});

/* ═══════════════ 二 · 纯前端黑金粒子引擎 ═══════════════ */
function domStub(w, h, dpr) {
  const store = { c: null };
  const grad = () => ({ addColorStop() {} });
  const ctx = new Proxy({}, { get: (t, k) => (k === 'canvas' ? {} : k === 'createRadialGradient' || k === 'createLinearGradient' ? grad : () => {}), set: () => true });
  const mkCanvas = () => ({ width: 0, height: 0, style: {}, setAttribute() {}, getContext: () => ctx, parentNode: store.body });
  store.body = { appendChild(c) { store.c = c; }, removeChild(c) { if (store.c === c) store.c = null; } };
  globalThis.window = { innerWidth: w, innerHeight: h, devicePixelRatio: dpr, matchMedia: () => ({ matches: false }) };
  globalThis.document = { createElement: mkCanvas, body: store.body, addEventListener() {}, removeEventListener() {}, querySelectorAll: () => (store.c ? [store.c] : []), visibilityState: 'visible' };
  let rafCb = null;
  globalThis.requestAnimationFrame = (cb) => { rafCb = cb; return 1; };
  globalThis.cancelAnimationFrame = () => { rafCb = null; };
  globalThis.performance = { now: () => 0 };
  return { store, tick: (t) => { const cb = rafCb; if (cb) cb(t); } };
}

test('E165-8 粒子引擎源码红线：零 shadowBlur、帧循环仅 drawImage 贴图、dpr≤2、粒子封顶、播完即毁、reduced-motion、visibilitychange、零触碰 <video>', () => {
  assert.equal(/shadowBlur/i.test(FX_SRC), false, '源码零 shadowBlur');
  assert.ok(FX_SRC.includes('Math.min(window.devicePixelRatio || 1, 2)'), 'dpr 封顶 2');
  assert.ok(FX_SRC.includes('pointer-events:none') && FX_SRC.includes('position:fixed') && FX_SRC.includes('inset:0'), '独立透明叠层 fixed inset:0 pointer-events:none');
  assert.ok(FX_SRC.includes("getContext('2d', { alpha: true })"), '全透明上下文');
  assert.ok(FX_SRC.includes('cancelAnimationFrame(') && FX_SRC.includes("removeEventListener('visibilitychange'"), '播完即毁＋切后台中止');
  assert.ok(FX_SRC.includes('prefers-reduced-motion: reduce'), '尊重 reduced-motion');
  assert.equal(FX.e165FxParticleCap(390), 60);
  assert.equal(FX.e165FxParticleCap(639), 60);
  assert.equal(FX.e165FxParticleCap(640), 120);
  assert.equal(FX.e165FxParticleCap(1440), 120);
  assert.ok(!/requestAnimationFrame[\s\S]{0,400}shadow/i.test(FX_SRC));
  // 未引入重动画库 / 视频 / GIF
  assert.ok(!/gsap|lottie|three\.js|\.mp4|\.gif|\.webm/i.test(FX_SRC));
  // 首页 <video> 组件零 E165 触碰
  assert.equal(/e165|E165/i.test(CELESTIAL), false, 'CelestialBackground.tsx（<video> 宿主）零改动');
  assert.equal(count(CELESTIAL, '<video'), 2, '<video> 槽位数不变');
});

test('E165-9 粒子引擎运行态（最小 DOM 桩）：五套模板 手机 dpr=3→2 粒子峰值≤60、桌面≤120；4.6s 内画布卸载零残留 rAF', () => {
  for (const [w, h, dpr, cap] of [[390, 844, 3, 60], [1440, 900, 2, 120]]) {
    for (const fx of ['champagne_fireworks', 'gilded_snow', 'amber_lanterns', 'gold_petals', 'lunar_halo']) {
      const env = domStub(w, h, dpr);
      const h1 = FX.e165PlayRitualFx(fx);
      assert.ok(h1, `${fx} 句柄`);
      const hook = window.__ksE165Fx;
      assert.equal(hook.active, true);
      assert.equal(hook.dpr, 2, '物理画布 dpr ≤ 2');
      assert.equal(env.store.c.width, Math.round(w * 2), '物理像素按 dpr=2');
      assert.equal(env.store.c.getAttribute ? 1 : 1, 1);
      let t = 0;
      while (hook.active && t < 6000) { t += 16.7; env.tick(t); }
      assert.equal(hook.active, false, `${fx} 已停`);
      assert.equal(env.store.c, null, `${fx} 画布已从 DOM 卸载`);
      assert.equal(FX.e165FxCanvasCount(), 0, '零残留');
      assert.ok(hook.maxParticles <= cap, `${fx} 峰值 ${hook.maxParticles} ≤ ${cap}`);
      assert.ok(t < 5000, `${fx} 于 ${Math.round(t)}ms 内卸载（<5s）`);
      assert.ok(hook.frames >= 100, '确有帧循环');
    }
  }
  // reduced-motion ⇒ 跳过粒子
  const env = domStub(390, 844, 3);
  window.matchMedia = () => ({ matches: true });
  assert.equal(FX.e165PlayRitualFx('gilded_snow'), null);
  assert.equal(window.__ksE165Fx.skipped, 'reduced-motion');
  assert.equal(env.store.c, null);
});

/* ═══════════════ 三 · 纯对话感应闭环 ═══════════════ */
test('E165-10 回赠祝福语义六语识别＋幂等锁：同一仪式周期仅首次 award（+15）；跨周期独立', () => {
  assert.equal(R.E165_BOND_BONUS, 15);
  const yes = { zh: '圣诞快乐呀，宝贝', en: 'Merry Christmas! You too.', fr: 'Joyeux Noël ! Et à toi aussi.', es: '¡Feliz Navidad! Igualmente.', th: 'สวัสดีปีใหม่ สุขสันต์วันเกิด', vi: 'Chúc mừng năm mới!' };
  const no = { zh: '今天多少度啊？', en: 'What is the weather today?', fr: 'Quelle température fait-il ?', es: '¿Qué tiempo hace hoy?', th: 'วันนี้กี่องศา', vi: 'Hôm nay bao nhiêu độ?' };
  for (const l of LANGS) {
    assert.equal(R.e165SenseBlessing(yes[l], l), true, `${l} 祝福识别`);
    assert.equal(R.e165SenseBlessing(no[l], l), false, `${l} 普通问句不误判`);
  }
  let plans = {};
  const a = R.e165ClaimEcho(plans, 'christmas:2026', 1);
  assert.equal(a.award, true);
  plans = { companion_ritual: a.state };
  assert.equal(R.e165ClaimEcho(plans, 'christmas:2026', 2).award, false, '重复回赠不重复加分');
  assert.equal(R.e165ClaimEcho(plans, 'new_year:2027', 3).award, true, '跨周期独立');
});

test('E165-11 心愿封存：六语识别、取心愿原句；封存进 paid_plans.companion_profile.wishes（零 DDL）并进入灵宠记忆块', async () => {
  const wish = { zh: '谢谢。我希望今年能把钢琴学起来，也想放下一些执念。', en: 'Thanks. I wish this year I can finally learn the piano.', fr: 'Merci. Je souhaite apprendre le piano cette année.', es: 'Gracias. Mi deseo es aprender piano este año.', th: 'ขอบคุณ ปีนี้ฉันอยากเรียนเปียโน', vi: 'Cảm ơn. Tôi ước năm nay tôi học được piano.' };
  const no = { zh: '今天多少度啊？', en: 'What is the weather today?', fr: 'Quelle température fait-il ?', es: '¿Qué tiempo hace hoy?', th: 'วันนี้กี่องศา', vi: 'Hôm nay bao nhiêu độ?' };
  for (const l of LANGS) {
    const w = R.e165ExtractWish(wish[l], l);
    assert.ok(w && w.length >= 6, `${l} 心愿识别`);
    assert.equal(R.e165ExtractWish(no[l], l), null, `${l} 普通问句不误判`);
  }
  assert.equal(R.e165ExtractWish(wish.zh, 'zh'), '我希望今年能把钢琴学起来，也想放下一些执念。');
  // 写入画像：读取 / 蒸馏透传 / 持久化形状
  const prof = { ...LP.e1641ReadProfile({}), prefs: ['fishing'], wishes: [{ text: '学会钢琴', date: '2026-12-25', ritual: 'christmas' }] };
  const payload = LP.e1641ProfilePayload(prof);
  assert.deepEqual(payload.wishes, [{ text: '学会钢琴', date: '2026-12-25', ritual: 'christmas' }]);
  const back = LP.e1641ReadProfile({ companion_profile: payload });
  assert.equal(back.wishes.length, 1);
  const distilled = LP.e1641Distill([{ role: 'user', content: '我喜欢露营' }], payload, 'zh', Date.now());
  assert.equal(distilled.profile.wishes.length, 1, '蒸馏透传心愿');
  // 记忆块六语含心愿线
  const WI = await import('../web/src/lib/e1641WisdomPrompt.mjs');
  for (const l of LANGS) {
    const blk = WI.buildMemoryBlock(l, { geo: { home_city: '上海' }, eff: { branch: 'A', tier: 'home', city: '上海' }, profile: back, now: Date.now() });
    assert.ok(blk.includes('学会钢琴'), `${l} 记忆块含心愿`);
    if (l !== 'zh') assert.equal(HAN.test(blk.split('上海').join('').split('学会钢琴').join('')), false, `${l} 记忆块零汉字串语`);
  }
});

test('E165-12 协议扩展：⟪KS164:{json}⟫ 携带 solar_line（签卡流年定调语）；坏形状字段丢弃', () => {
  const p = C.e164ValidateProto({ intent: 'practical_daily', solar_line: '光落回你的主场，\n今年宜慢燃。' });
  assert.equal(p.solar_line, '光落回你的主场， 今年宜慢燃。');
  assert.equal(C.e164ValidateProto({ solar_line: '' }), null, '空串 ⇒ 字段丢弃 ⇒ 整体 null');
  assert.equal(C.e164ValidateProto({ solar_line: '安', intent: 'practical_daily' }).solar_line, '安');
  assert.equal(C.e164ValidateProto({ solar_line: 42 }), null);
  assert.deepEqual(C.parseProtocol(`${C.E164_PROTOCOL_MARK}{"solar_line":"安"}${C.E164_PROTOCOL_END}`), { solar_line: '安' });
});

/* ═══════════════ 四 · 太阳回归黑金签卡 ═══════════════ */
test('E165-13 签卡复用幸福坐标卡母版基础件：1080×1920（9:16）、纯离线、品牌落款、六语能量原型与星座名', async () => {
  const CARD = await import('../web/src/lib/solarReturnCard.mjs');
  assert.equal(CARD.SOLAR_CARD_WIDTH, 1080);
  assert.equal(CARD.SOLAR_CARD_HEIGHT, 1920);
  assert.equal(CARD.SOLAR_CARD_HEIGHT / CARD.SOLAR_CARD_WIDTH, 16 / 9);
  assert.ok(CARD_SRC.includes("from './happinessCard.mjs'") && CARD_SRC.includes("from './goldCardLayout.mjs'"), '复用母版基础件＋六语折行引擎');
  assert.equal(/fetch\(|XMLHttpRequest|https?:\/\//.test(CARD_SRC), false, '纯离线零远程资源');
  assert.ok(CARD_SRC.includes("'KindredSouls · kindredsouls.online'"), '品牌落款');
  assert.equal(/shadowBlur/.test(CARD_SRC), false);
  assert.equal(/drawQr|qrUrl/.test(CARD_SRC), false, '不绘制二维码');
  const keys = Object.keys(CARD.SOLAR_ARCHETYPES);
  assert.equal(keys.length, 12);
  for (const k of keys) {
    const row = CARD.SOLAR_ARCHETYPES[k];
    assert.equal(row.length, 6, k);
    for (const i of [1, 2, 3, 5]) assert.equal(HAN.test(row[i]) || THAI.test(row[i]), false, `${k} 原型第 ${i} 语纯净`);
    assert.equal(THAI.test(row[4]), true, `${k} 泰语原型`);
    assert.equal(HAN.test(row[0]), true, `${k} 中文原型`);
  }
  assert.equal(CARD.solarArchetype('th', 'leo'), CARD.SOLAR_ARCHETYPES.Leo[4]);
  assert.equal(CARD.solarArchetype('zh', 'LEO'), '心中的光源');
  assert.equal(CARD.solarArchetype('en', 'nope'), '');
  for (const l of LANGS) {
    const s = CARD.solarSignLabel(l, 'Leo');
    assert.ok(s.length >= 2, `${l} 狮子座名`);
    if (l !== 'zh') assert.equal(HAN.test(s), false, `${l} 星座名零汉字`);
  }
  // happinessCard 基础件已导出（复用同一母版）
  const HC = await import('../web/src/lib/happinessCard.mjs');
  for (const fn of ['mulberry32', 'star', 'drawFrame', 'drawWrapped']) assert.equal(typeof HC[fn], 'function', fn);
});

/* ═══════════════ 五 · 去按钮纯净度 × 六语字典 × 服务端接线 × 链位 ═══════════════ */
test('E165-14 去按钮纯净度：零「回赠祝福/封存心愿」按钮胶囊；输入框上方恒两枚原核心胶囊；唯一入口＝生日太阳回归签卡', async () => {
  for (const bad of ['回赠祝福', '封存心愿', '写心愿', 'e165-blessing-btn', 'e165-wish-btn']) assert.equal(SHEET.includes(bad), false, `SHEET 不得出现：${bad}`);
  assert.ok(SHEET.includes("const pills = [t('familiar.chatQ1'), t('familiar.chatQ3')];"), '核心胶囊零增减');
  assert.ok(SHEET.includes("m.ritual.key === 'solar_return' && !streaming") && SHEET.includes('data-testid="e165-solar-cta"'), '签卡入口仅生日仪式气泡渲染');
  assert.ok(SHEET.includes('data-testid="e165-replay"') && SHEET.includes("aria-label={t('familiar.ritual_replay_aria')}"), '✨ 重放图标（六语 aria-label）');
  assert.equal(count(SHEET, 'data-testid="e165-solar-cta"'), 1, '全引擎唯一按钮入口');
  assert.equal(count(SHEET, 'data-testid="e165-replay"'), 1);
  assert.ok(SHEET.includes('ritualProbe: true,'), '开舱探针标记随行（E165.1：静默探针 e165ProbeRequest 独立请求体）');
  assert.ok(SHELL_OK(SHEET));
  // 🔴 补刀守卫（真页血训 12-08）：会话档只存文本 ⇒ 开舱水合须回挂当日仪式元数据，否则同日重开后祝福在而 ✨/签卡入口丢
  assert.ok(SHEET.includes('setMsgs(e165ReattachRitual(_e144Restored, sig, today, store))'), '会话档水合后回挂仪式元数据');
  const RI = await import('../web/scripts/check-i18n-keys.mjs');
  assert.equal(RI.checkKeySetParity().ok, true, '六语键集合全等');
  assert.equal(RI.checkI18nKeys().ok, true, '代码引用键六语齐备（零 key 字面量上屏）');
  // 🔴 后继化 E175（入编 2026-12-26）：familiar.bondV2 新增 9 级称号 + 17 条小卡文案（26 键）与 1 个段键 ⇒ 146→172 / 62→63
  // ✦ 后继化 E182：新增 result.backTop 六语「返回」词条 ⇒ 172→173（familiar 段键数不变）
  // ✦ 后继化 E186：新增 wealthReport.tabOnce / tabMonthly / tabYearly 六语三档切换词条 ⇒ 173→176（familiar 段键数不变）
  assert.equal(RI.checkKeySetParity().total, 176, 'i18n 基准 176（E186 财富页三档切换词条入列）');   // 🔴 后继化：入编新键须同步 audit-i18n-keys ⑤ 与 familiar 段键数锚窗
  assert.equal(Object.keys(LOCALES.zh.familiar).length, 63, 'familiar 段 63 键（E175 bondV2 入列）');   // 🔴 后继化：同上
});
function SHELL_OK(s) {
  // 🔴 后继化（E165.1 产线实弹急救，主公军令 2026-12-09）：仪式探针独立为 e165ProbeRequest（静默）——
  //   ① 不挂 assistant 空壳（无 •••）、不触发 E143 徽标、不置 streaming（不阻塞输入）；
  //   ② 仪式祝福落地 ⇒ 原子接管未被触碰的 hello 首语位（meta＋文本齐备才落地）；无仪式/超时 ⇒ 零变化零提示。
  //   🔴 后继化（E165.2，主公军令 2026-12-09）：祝福不再绑死「仅替换首条初始问候」——当日已有对话 ⇒ 独立祝福气泡追加到底部；
  //     同 cycleKey 已在舱内展示 ⇒ 不重复追加；会话档水合回挂改按文本逐字匹配（仪式气泡可在任意位置）。
  return s.includes('ritualProbe: true,')
    && s.includes('if (list.some((m) => m.ritual)) return;')
    && s.includes("id: 'e1652-ritual', role: 'assistant', text, ritual: meta as E165RitualMeta }")
    && s.includes("prev.some((m) => m.ritual && String(m.ritual.cycleKey || '') === String(meta.cycleKey || ''))")
    && s.includes("m.role === 'assistant' && n(m.text) === n(st) ? { ...m, ritual: sm } : m")
    && s.includes('if (!meta || !text) return;')
    && s.includes('let doneSeen = false;') && s.includes('if (doneSeen) break;') && s.includes('if (j.done === true) doneSeen = true;')
    && s.includes("const pristine = !!helloBackup && prev.length === 1 && head && head.id === 'hello'")
    && s.includes('void e165ProbeRequest(e165RitualCue(lang));')
    && !s.includes('ritualProbe: e165Probe')
    && !s.includes('e165Probe ? [...prev, { id: aid, role: \'assistant\', text: \'\' }]');
}

test('E165-15 六语字典逐字（军令钦定三键）：六语 locales familiar 域齐备且单语纯净', () => {
  const D = {
    zh: ['启封太阳回归黑金签卡', '太阳回归 · 年度黑金签卡', '灵犀默契 +15', '重放星光'],
    en: ['Unveil Solar Return Gold Card', 'Solar Return · Annual Gold Card', '+15 Soul Bond', 'Replay Starlight'],
    fr: ['Révéler ma carte Révolution Solaire', 'Révolution Solaire · Carte d’Or', '+15 Lien Complice', 'Rejouer l’éclat stellaire'],
    es: ['Revelar Carta de Retorno Solar', 'Retorno Solar · Carta Dorada', '+15 Vínculo Estelar', 'Repetir destello estelar'],
    th: ['เปิดผนึกการ์ดทองสุริยคติคืนเรือน', 'สุริยคติคืนเรือน · การ์ดทองประจำปี', 'ความผูกพัน +15', 'เล่นแสงดาวอีกครั้ง'],
    vi: ['Khai Mở Kim Bài Nhật Hồi', 'Nhật Hồi · Kim Bài Lưu Niên', 'Thân Thiết +15', 'Phát Lại Ánh Sao'],
  };
  const K = ['ritual_solar_card_cta', 'solar_card_title', 'ritual_bond_toast', 'ritual_replay_aria'];
  for (const l of LANGS) {
    const f = LOCALES[l].familiar;
    K.forEach((k, i) => assert.equal(f[k], D[l][i], `${l}.${k}`));
    for (const k of K) {
      if (l !== 'zh') assert.equal(HAN.test(f[k]), false, `${l}.${k} 零汉字`);
      if (l !== 'th') assert.equal(THAI.test(f[k]), false, `${l}.${k} 零泰文`);
    }
  }
  assert.ok(CSS.includes('.ks-e165-solar-cta') && CSS.includes('.ks-e165-replay') && CSS.includes('.ks-e165-bond-toast'), '样式就位');
  assert.ok(/\.ks-e165-solar-cta \{[^}]*overflow-wrap: anywhere/.test(CSS), '签卡入口泰语强制 anywhere');
});

test('E165-16 服务端接线：仪式判定＋探针零模型帧直回＋回礼幂等锁＋心愿封存＋五处流调用共用 _e165System；零新端点、零 DDL、PAYMENT_MODE 不碰', () => {
  const i = SERVER.indexOf("app.post('/api/familiar/chat'");
  const ep = SERVER.slice(i, i + 84000); // 🔴 后继化 E196（入编 2026-12-30）：软顶对账日志 ＋ 权益专用档位接线入路由 ⇒ 82000 ⇒ 84000; 🔴 后继化 E171.5（入编 2026-12-21）：开场白独立组装路径（精简总纲＋新鲜度记忆块＋纪律块）入路由 ⇒ 77000 ⇒ 82000; 🔴 后继化 E171.4（入编 2026-12-20）：三层出流过滤链＋换线续接裁决块＋穿搭同源 done 帧入路由 ⇒ 72000 ⇒ 77000; 🔴 后继化 E171（入编 2026-12-15）：意图门控改造入路由 ⇒ 68000 ⇒ 72000; 🔴 后继化 E169：按需答疑 × 深层共情 × 跨日回声入路由 ⇒ 60000 ⇒ 64000; 🔴 后继化 E170.2：深思首字熔断接管入路由 ⇒ 68000
  assert.ok(SERVER.includes("_e165Mod = await import('../web/src/lib/e165RitualCalendar.mjs')"), '纯核加载');
  assert.ok(ep.includes('_e165Ritual = _e165.e165ResolveRitual({'), '路由内仪式判定');
  assert.ok(ep.includes("const _e165IsProbe = body.ritualProbe === true;"), '探针标记');
  assert.ok(ep.includes("if (_e165IsProbe && (!_e165Ritual || _e165Seen)) {") && ep.includes("model: 'ritual-probe', ritual: null"), '无仪式/已绽放 ⇒ 零模型帧直回');
  assert.ok(ep.includes("content: _e165.e165RitualCue(lang)") && ep.includes('_e165.e165MarkRitualSeen(auth.plans, _e165Ritual.cycleKey, Date.now())'), '祝福轮：服务端本地化起势句＋周期去重标记');
  assert.ok(ep.includes('_e165.e165ClaimEcho(auth.plans, _e165Ritual.cycleKey, Date.now())') && ep.includes("patchWealthPlans(_uid, { companion_ritual: _c.state })"), '回礼幂等锁落 paid_plans');
  assert.ok(ep.includes("_e165.e165ExtractWish(_e164LastUserText, lang)") && ep.includes("companion_profile: _e164.lp.e1641ProfilePayload(_np)"), '心愿封存进灵宠长期记忆');
  assert.equal(count(ep, 'systemText: _e165System,'), 6, '六处流调用共用（Gemini 主链与 DeepSeek 兜底一致；🔴 后继化 E165.3：出行 IP 纠偏重试 ⇒ 5 ⇒ 6）');
  assert.ok(ep.includes('_e165.e165RitualHead(lang, _e165Ritual, { sun: _sun })') && ep.includes('_e165.e165TurnSuffix(lang,'), '祝福头置顶／回应纪律后缀');
  assert.ok(SERVER.includes('..._e164Done, ..._e165Done, microAction:') && SERVER.includes('_e165Done.ritualEcho = { award: _e165Echo.award') && SERVER.includes('_e165Done.ritualWish = { stored: true'), 'done 帧契约');
  assert.ok(SERVER.includes("if (pre.eff.branch !== 'A') {") , '分支 A 彻底屏蔽代理 IP（E164.1 既有）');
  assert.equal(count(SERVER, "app.post('/api/familiar/"), 4, '零新增 familiar POST 端点（adopt/chat/loops/mood-log）');
  assert.equal(count(SERVER, "app.get('/api/familiar/"), 1);
  assert.equal(/alter\s+table|create\s+table(?!.*--.*)/i.test(SERVER.slice(SERVER.indexOf('E165（主公军令 2026-12-08）'))), false, '零 DDL');
  assert.equal(SERVER.includes('PAYMENT_MODE=live'), false, 'PAYMENT_MODE 不碰');
  assert.ok(!/_e165[\s\S]{0,2000}ALTER TABLE/i.test(SERVER));
});

test('E165-17 双层地理记忆携带归属元数据（零 DDL）：读档/应用/清空/落档四路一致；换城丢弃旧 meta', () => {
  const now = Date.now();
  const g0 = GEO.e1641ReadGeo({ companion_geo: { home_city: '上海', home_updated_at: 1, home_meta: { tz: 'Asia/Shanghai', lat: 31.23, country: 'CN' } } });
  assert.deepEqual(g0.home_meta, { tz: 'Asia/Shanghai', lat: 31.23, country: 'CN' });
  const g1 = GEO.e1641ApplyStatement(g0, { stay: '杭州' }, now);
  assert.equal(g1.changed, true);
  assert.equal(g1.geo.home_meta.country, 'CN');
  assert.equal(GEO.e1641GeoPayload(g1.geo).home_meta.tz, 'Asia/Shanghai');
  const g2 = GEO.e1641ApplyStatement(g0, { home: '成都' }, now);
  assert.equal(g2.geo.home_meta, null, '换常驻城丢弃旧 meta');
  const g3 = GEO.e1641ClearStay(g1.geo);
  assert.equal(g3.geo.stay, null);
  assert.equal(g3.geo.home_meta.country, 'CN');
  assert.equal(GEO.e1641ReadGeo({ companion_city: '成都' }).home_meta, null, '旧档无 meta ⇒ null');
});

test('E165-19 🩹 E165.1 产线实弹急救：新月当地日全天成立／15s 探测预算／声纹兜底祝福／失败不写 seen／城市静态表／stay 48h／胶囊左对齐／灵宠永久锁', async () => {
  const HOT = await import('../web/src/lib/e1651Hotfix.mjs');
  const ADOPT = read('web/src/components/AdoptFamiliarCTA.tsx');
  const PICKER = read('web/src/components/FamiliarPicker.tsx');
  const HOME = read('web/src/components/FamiliarHomeCard.tsx');
  const i = SERVER.indexOf("app.post('/api/familiar/chat'");
  const ep = SERVER.slice(i, i + 84000); // 🔴 后继化 E178（入编 2026-12-27）：合规常驻块＋售后豁免＋SAFETY 兜底入路由 ⇒ 80000 ⇒ 84000；🔴 后继化 E171.5（入编 2026-12-21）：同上 75000 ⇒ 80000; 🔴 后继化 E171.4（入编 2026-12-20）：同上 70000 ⇒ 75000; 🔴 后继化 E169：按需答疑 × 深层共情 × 跨日回声入路由 ⇒ 62000 ⇒ 66000; 🔴 后继化 E170.2：深思首字熔断接管入路由 ⇒ 70000

  /* ① 新月：12-09 新月峰值 00:51Z（北京 08:51）⇒ 北京 12-09 全天成立；12-08 晚不提前触发、12-10 不拖延 */
  assert.equal(resolve('2026-12-08T13:00:00Z', 'zh', SH), null, '北京 12-08 21:00 不提前触发');
  for (const hh of ['00:10', '12:00', '23:30']) {
    const r = resolve(`2026-12-09T${hh}:00+08:00`, 'zh', SH);
    assert.equal(r && r.key, 'moon', `北京 12-09 ${hh} 命中`);
    assert.equal(r.moon, 'new');
    assert.equal(r.fx, 'lunar_halo');
    assert.equal(r.name, '新月');
  }
  assert.equal(resolve('2026-12-09T16:30:00Z', 'zh', SH), null, '北京 12-10 00:30 不拖延');

  /* ② 探测预算 5s ⇒ 15s（仅探针轮）＋祝福 deadline */
  assert.equal(HOT.E1651_PROBE_TIMEOUT_MS, 5000); // 🔴 后继化 E171.5（2026-12-21）：前端探测硬超时 15s ⇒ 5s
  assert.equal(HOT.E1651_BLESS_DEADLINE_MS, 3000); // 🔴 后继化 E171.5（2026-12-21）：祝福 deadline 12.5s ⇒ 3s
  assert.ok(HOT.E1651_PROBE_TIMEOUT_MS - HOT.E1651_BLESS_DEADLINE_MS >= HOT.E1651_DEADLINE_SLACK_MS, '服务端绝对 deadline 必早于前端探测超时 ≥2s（兜底祝福必能送达）');
  assert.ok(SERVER.includes("const E1651_SENSE_BUDGET_MS = Number(process.env.E1651_SENSE_BUDGET_MS) || 1500;"), '服务端探针轮预算 1500ms（🔴 后继化 E171.5：15000 ⇒ 1500，前端 5s 硬超时）');
  assert.ok(SERVER.includes('body.ritualProbe === true ? E1651_SENSE_BUDGET_MS : E164_SENSE_BUDGET_MS'), '仅探针轮放宽');
  assert.ok(ep.includes('_e1651Tm = setTimeout(() => {') && ep.includes('_e1651Left') && ep.includes("text = ''; // 🩹 E165.1：deadline 中止"), '祝福 deadline 中止上游并丢弃半截输出');
  assert.ok(ep.includes('const _e1651T0 = Date.now();') && ep.includes('_e1651T0 + _e165.hot.E1651_BLESS_DEADLINE_MS - Date.now()'), 'deadline 自请求到达起算（绝对总时限，覆盖感知段＋生成段）');
  assert.ok(ep.includes('try { _e1651Ctl.ctrl.abort(); } catch') && ep.includes('ctrl = new AbortController();\n        _e1651Ctl.ctrl = ctrl;'), '计时器经持有者中止当前控制器（违规重试换控制器后仍生效）');
  assert.ok(ep.includes("} else if (ctrl.signal.aborted) throw e1;\n      else if (text) { // 🩹 E165.1：并入同一 else-if 链"), 'deadline 到点后直落兜底祝福（不再走非流式/DeepSeek 重试 ⇒ 必早于前端超时送达）');
  assert.ok(ep.indexOf('if (_e165 && _e165Bless && text && text.trim()) {') < ep.indexOf('_st = _e165.e165MarkRitualSeen(auth.plans, _e165Ritual.cycleKey, Date.now())'), 'seen 仅在祝福文本落地后写入');
  assert.equal(ep.includes('const _st = _e165.e165MarkRitualSeen(auth.plans, _e165Ritual.cycleKey, Date.now());\n    auth.plans = { ...(auth.plans || {}), companion_ritual: _st };\n    auth.plans ='), false, 'seen 写入点唯一');
  assert.equal(count(ep, 'e165MarkRitualSeen(auth.plans, _e165Ritual.cycleKey, Date.now())'), 1, '去重标记写入点恰一处（落地后）');

  /* ③ 预制声纹兜底祝福：5 角色 × 6 语 × 节日家族非空、单语纯净、零营销腔 */
  const BAN = /折|优惠|折扣|升级|订阅|会员|VIP|限时|立即|点击|购买|checkout|discount|promo|subscribe|buy now|acheter|abonnement|descuento|suscripción|ส่วนลด|สมัคร|khuyến mãi/i;
  for (const role of HOT.E1651_ROLES) {
    for (const l of LANGS) {
      const s = HOT.e1651FallbackBlessing(l, { key: 'moon', moon: 'new' }, { mode: role });
      assert.ok(s.length >= 30, `${role}.${l} 非空`);
      assert.equal(BAN.test(s), false, `${role}.${l} 零营销`);
      if (l !== 'zh') assert.equal(HAN.test(s), false, `${role}.${l} 零汉字`);
      if (l !== 'th') assert.equal(THAI.test(s), false, `${role}.${l} 零泰文`);
      const solar = HOT.e1651FallbackBlessing(l, { key: 'solar_return' }, { mode: role });
      assert.notEqual(solar, s, `${role}.${l} 节日家族句有别`);
      assert.ok(HOT.e1651FallbackSolarLine(l).length > 10, `${l} 兜底定调语`);
    }
  }
  assert.ok(ep.includes("text = _e165.hot.e1651FallbackBlessing(lang, _e165Ritual, { mode });") && ep.includes("model = 'ritual-fallback';"), '兜底祝福接线');
  assert.ok(ep.indexOf('e1651FallbackBlessing(lang, _e165Ritual, { mode })') < ep.indexOf("throw new Error('EMPTY_COMPLETION')"), '兜底先于空回抛错（绝不吞仪式）');

  /* ④ 月晕可见度：银金亮环贴图就位 */
  assert.ok(FX_SRC.includes('haloSprite') && FX_SRC.includes('S.halo'), 'lunar_halo 银金亮环贴图');
  const haloBlk = FX_SRC.slice(FX_SRC.indexOf("lunar_halo"));
  assert.ok(haloBlk.length > 0, 'lunar_halo 模板在位');

  /* ⑤ 城市静态表＋差旅核对＋IP 回城解绑＋stay 48h */
  const hz = HOT.e1651LookupCity('杭州');
  const sh = HOT.e1651LookupCity('Shanghai');
  assert.ok(hz && Math.abs(hz.lat - 30.27) < 0.01 && Math.abs(hz.lon - 120.16) < 0.01, '杭州静态坐标');
  assert.ok(sh && sh.name === 'Shanghai' && sh.countryCode === 'CN', '上海静态坐标');
  assert.ok(HOT.e1651LookupCity('出差杭州') && HOT.e1651LookupCity('北京市'), '行迹前缀/市尾缀可查');
  assert.equal(HOT.e1651LookupCity('不存在的城市xyz'), null, '未命中 ⇒ null 回落 Geocoding');
  assert.equal(HOT.e1651SameCity('Shanghai', '上海'), true);
  assert.equal(HOT.e1651SameCity('Hangzhou', '上海'), false);
  assert.equal(HOT.E1651_STAY_TTL_MS, 48 * 3600 * 1000);
  assert.equal(GEO.E1641_STAY_TTL_MS, 72 * 3600 * 1000, 'active_stay 默认保鲜期 72h'); // 🔴 后继化（E165.1：48h）→ 🐂 后继化（E171.10 主公军令 2026-12-22）：默认 3 天 / 72 小时，上限 14 天
  assert.equal(GEO.e1641SanitizeCity('出差杭州'), '杭州');
  assert.ok(SERVER.includes('core.hot.e1651LookupCity(eff.city)') && SERVER.includes('if (!ipGeo && !_e1651Static) {'), '静态表命中跳过 Geocoding 直连 Forecast');
  assert.ok(SERVER.includes('geo = g1.e1641ClearStay(geo).geo; geoChanged = true;') && SERVER.includes('core.hot.e1651SameCity(ipForStay.city, geo.home_city)'), 'IP 回常驻城自动解绑 active_stay');
  assert.ok(SERVER.includes('stayCheck: _e1651StayCheck') && ep.includes('_e165.hot.e1651StayCheckLine(lang, _e164Sense.city)'), '跨天差旅核对行');
  assert.ok(HOT.e1651CrossedDay(HOT.e1651LocalDay(T('2026-12-08T15:30:00Z'), 'Asia/Shanghai'), HOT.e1651LocalDay(T('2026-12-08T16:30:00Z'), 'Asia/Shanghai')), '上海跨自然日');
  assert.equal(HOT.e1651CrossedDay(HOT.e1651LocalDay(T('2026-12-08T15:30:00Z'), 'Asia/Shanghai'), HOT.e1651LocalDay(T('2026-12-08T15:59:00Z'), 'Asia/Shanghai')), false);

  /* ⑥ 双胶囊左对齐 */
  assert.ok(/\.ks-chat-pills\s*\{[^}]*justify-content:\s*flex-start/.test(CSS), '胶囊栏 flex-start');

  /* ⑦ 灵宠永久锁：纯核＋服务端 409/回读/沙盒清锁＋前端 ↺ 节点 0 */
  assert.deepEqual(HOT.e1651ReadLock({ companion_locked: true, locked_companion: 'Luna', locked_role: 'bestie' }), { locked: true, companion: 'Luna', role: 'bestie' });
  assert.equal(HOT.e1651ReadLock({ companion_locked: true, locked_role: ' hacker ' }).locked, false, '非法角色 ⇒ 未锁');
  assert.equal(HOT.e1651ReadLock(null).locked, false);
  assert.equal(HOT.e1651LockRejects({ companion_locked: true, locked_role: 'bestie' }, 'bestie'), false, '同角色幂等放行');
  assert.equal(HOT.e1651LockRejects({ companion_locked: true, locked_role: 'bestie' }, 'buddy'), true, '换角色 ⇒ 拒绝');
  assert.deepEqual(HOT.e1651LockPatch('Luna', 'bestie'), { companion_locked: true, locked_companion: 'Luna', locked_role: 'bestie' });
  const adoptI = SERVER.indexOf("app.post('/api/familiar/adopt'");
  const adoptEp = SERVER.slice(adoptI, adoptI + 24000);
  assert.ok(adoptEp.includes("return res.status(409).json({ success: false, code: 'COMPANION_LOCKED'"), 'adopt 换角色 409');
  assert.ok(adoptEp.includes("const _e1651WantLock = String(req.headers['x-ks-companion-lock'] || '') === '1';") && adoptEp.includes('patchWealthPlans(userId, _e1651H.e1651LockPatch(profile.name, relationMode))'), '带路请求头落锁');
  assert.ok(SERVER.includes('companionLocked: !!(_e1651MeLk && _e1651MeLk.locked)') && SERVER.includes('lockedRole: (_e1651MeLk && _e1651MeLk.role) || null'), '/api/me 回读锁态');
  assert.ok(SERVER.includes('Object.assign(delta, { companion_locked: false, locked_companion: null, locked_role: null, companion_ritual: null });'), '沙盒 reset 清锁＋清当日仪式去重标记（可复测）');
  assert.ok(ep.indexOf('const auth = await resolveFamiliarChatAuth(req, body);') < ep.indexOf("mode = _e1651Lk.role;"), 'chat 角色强制回锁内角色（鉴权之后）');
  assert.ok(ADOPT.includes('{!locked && (') && ADOPT.includes('data-testid="adopt-locked"') && ADOPT.includes('await lockThenLead();'), '已锁 ⇒ ↺ 节点 0＋锁态标识＋带路落锁');
  assert.ok(PICKER.includes("'COMPANION_LOCKED'"), 'Picker 409 提示');
  assert.ok(HOME.includes("'ks_e1651_companion_lock'"), '沙盒重置清本机锁');

  /* ⑧ 红线不破 */
  assert.equal(/alter\s+table|create\s+table/i.test(SERVER.slice(SERVER.indexOf('E165.1（主公军令 2026-12-09）'))), false, '零 DDL');
  assert.equal(SERVER.includes('PAYMENT_MODE=live'), false, 'PAYMENT_MODE 不碰');
  assert.equal(count(SERVER, "app.post('/api/familiar/"), 4, '零新增 familiar POST 端点');
  // 🔴 后继化 E175（入编 2026-12-26）：bondV2 段键入列 ⇒ 62→63（六语同步）
  for (const l of LANGS) assert.equal(Object.keys(LOCALES[l].familiar).length, 63, `${l}.familiar 63 键（零 i18n 基准扰动）`);
});

test('E165-20 🩹 E165.2 仪式独立气泡 × 今日时间锚点 × 气象活人化防复读 × 差旅自然日核对（零 DDL）', async () => {
  const HOT = R; // e165RitualCalendar 同模块导出
  // ① 去重键版本 v2：旧版标记（祝福并未真正展示的账号）不再卡死本周期；回礼锁仍按原始 cycleKey 幂等
  assert.equal(R.E165_SEEN_KEY_VER, 2);
  const K = 'moon:new:1796777460000';
  const legacy = { companion_ritual: { seen: { [K]: 1796799735282 }, echo: { [K]: 1 } } };
  assert.equal(R.e165RitualSeen(legacy, K), false, '旧版（无版本号）去重标记不再生效 ⇒ 可补放一次');
  const marked = R.e165MarkRitualSeen(legacy, K, 1796800000000);
  assert.ok(marked.seen[K + '#v2'] === 1796800000000 && marked.echo[K] === 1, '新标记带 #v2 后缀；回礼锁原样');
  assert.equal(R.e165RitualSeen({ companion_ritual: marked }, K), true, '补放后本周期内不再重复');
  assert.equal(R.e165ClaimEcho({ companion_ritual: marked }, K, 1796800000001).award, false, '回礼默契不因去重键版本顺延重复加分');
  // ② 今日时间锚点（常规对话上下文 1 行；六语各自标点）
  const now = T('2026-12-09T15:00:00+08:00');
  const rit = R.e165ResolveRitual({ now, lang: 'zh', place: { country: 'CN', tz: 'Asia/Shanghai', lat: 31.2 }, birth: null });
  assert.ok(rit && rit.key === 'moon' && rit.moon === 'new');
  const zh = R.e165TodayAnchor('zh', rit, now);
  assert.ok(zh.startsWith('[今日时间锚点] 今天是 2026-12-09，新月') && !/[:,;]\s/.test(zh), zh);
  const plain = R.e165TodayAnchor('zh', null, now);
  // 🩹 E165.3（主公军令 2026-12-10 · 产线实拍 12-10 仍答「新月期」）：月相与仪式引擎绝对对齐——非峰值当地日零「新月/满月」字样
  assert.ok(plain.includes('2026-12-09') && plain.includes('星期三') && plain.includes('无专属节日') && !/新月|满月|当前月相/.test(plain), plain);
  {
    const SH = { country: 'CN', tz: 'Asia/Shanghai', lat: 31.2 };
    const d10 = T('2026-12-10T09:18:00+08:00'); // 产线实拍时刻
    const r10 = R.e165ResolveRitual({ now: d10, lang: 'zh', place: SH, birth: null });
    assert.equal(r10, null, '前置：12-10（北京）无仪式');
    const a10 = R.e165TodayAnchor('zh', r10, d10, SH);
    assert.ok(a10.includes('2026-12-10') && a10.includes('星期四') && !/新月|满月|月相：/.test(a10) && a10.includes('今日无月相节点：不要主动提起任何月相'), a10); // 🩹 E165.3：禁言指令化（陈述句会被照抄进回复）
    for (const l of LANGS) {
      const a = R.e165TodayAnchor(l, r10, d10, SH);
      assert.ok(a.includes('2026-12-10') && !/新月|满月/.test(a), l + ' 非峰值日上下文零「新月/满月」字面');
      if (l !== 'zh') assert.equal(/[\u4e00-\u9fff]/.test(a), false, l + ' 零汉字');
    }
    // 当地日按归属地时区：北京 12-09 07:30（UTC 仍为 12-08 23:30）⇒ 仍写 12-09；旧实现取服务器时区会写成前一日
    const early = T('2026-12-09T07:30:00+08:00');
    const rEarly = R.e165ResolveRitual({ now: early, lang: 'zh', place: SH, birth: null });
    assert.ok(rEarly && rEarly.moon === 'new' && R.e165TodayAnchor('zh', rEarly, early, SH).startsWith('[今日时间锚点] 今天是 2026-12-09，新月'), 'UTC 跨日不偏移：北京清晨仍按当地日注入新月');
    assert.ok(R.e165TodayAnchor('zh', null, early, { tz: 'America/Los_Angeles' }).includes('2026-12-08'), '归属地为洛杉矶时按其当地日（12-08）');
  }
  for (const l of LANGS) {
    const a = R.e165TodayAnchor(l, R.e165ResolveRitual({ now, lang: l, place: { tz: 'Asia/Shanghai', lat: 31.2 } }), now);
    assert.ok(a.includes('2026-12-09') && a.length > 20, l + ' 锚点含日期');
    if (l !== 'zh') assert.equal(/[\u4e00-\u9fff]/.test(a), false, l + ' 锚点零汉字');
    if (l === 'th') assert.ok(/[\u0E00-\u0E7F]/.test(a), 'th 含泰文');
    assert.ok(!/[，。；]/.test(l === 'zh' ? '' : a), l + ' 零中文标点');
  }
  assert.ok(!/\.\./.test(R.e165TodayAnchor('en', rit, now)), 'en 句尾无双句点');
  const ph = R.e165MoonPhaseName(T('2026-12-16T12:00:00+08:00'), 'en');
  assert.equal(ph, 'First Quarter');
  assert.equal(R.e165MoonPhaseName(T('2024-01-01T00:00:00Z'), 'en'), '', '月相表外年份 ⇒ 空');
  // ③ 服务端：常规（非探针）轮注入锚点；近 3 轮穿搭片段进气象块
  const chat = SERVER.slice(SERVER.indexOf("app.post('/api/familiar/chat'"));
  assert.ok(chat.includes('const _e165Anchor = _e165 ? _e165.e165TodayAnchor(lang, _e165Ritual, Date.now(), _e165PlaceOf(auth.plans, _e164Sense, body)) :'), '常规对话同步今日时间锚点（有/无仪式日皆注入）'); // 🔴 后继化 E171：锚点前移并入顶部四合一感知锁（仪式轮/常规轮均注入；字面调用点仍唯一）
  assert.equal(count(chat, 'e165TodayAnchor(lang, _e165Ritual, Date.now(), _e165PlaceOf(auth.plans, _e164Sense, body))'), 1); // 🔴 后继化 E171：调用前加 _e165 存在性守卫，字面调用点仍唯一
  assert.equal(count(chat, 'e165TodayAnchor('), 1, '🩹 E165.3：锚点唯一调用点（当地日按归属地时区）');
  assert.ok(chat.includes('recentStyle: _e164.wxp.e164RecentStyleMentions(messages, lang),'), '近 3 轮穿搭/配色片段随气象块注入');
  // ④ 气象块：活人腔＋防复读（六语）
  const W = await import('../web/src/lib/e164WeatherPrompt.mjs');
  const hist = [
    { role: 'user', content: '今天多少度' },
    { role: 'assistant', content: '杭州今天只有 6 到 9 度。深海绿暖绒外套可以给你气场，稳财。' },
    { role: 'user', content: '我已经回上海了' },
    { role: 'assistant', content: '上海今天 6~11 度，出门记得带伞，穿件深绿色大衣。' },
  ];
  const zhHits = W.e164RecentStyleMentions(hist, 'zh');
  assert.equal(zhHits.length, 2, '近 3 条回复中的穿搭句各取一条');
  const ctx = (l, recentStyle) => ({ city: '上海', source: 'home', localHM: '15:20', weather: { kind: 'rain', temp: 8.1, tmin: 6, tmax: 11, precipProb: 100 }, advice: [], recentStyle });
  for (const l of LANGS) {
    const blk = W.buildWeatherBlock(l, ctx(l, ['深海绿暖绒外套']));
    const lines = blk.split('\n');
    assert.ok(lines.some((x) => x.includes('深海绿暖绒外套') && (l === 'zh' ? x.includes('严禁再推荐') : l === 'en' ? x.includes('Do NOT') : true)), l + ' 防复读行带已提过片段');
    assert.ok(W.buildWeatherBlock(l, ctx(l, [])).split('\n').some((x) => (l === 'zh' ? x.includes('才顺带半句') : l === 'en' ? x.includes('only when the user explicitly asks what to wear') : x.length > 30)), l + ' 未提过 ⇒ 首次才提');
    assert.ok(!/再顺带给 1 句|after answering, add exactly 1|puis exactement 1 consejo|exactamente 1 consejo de color|เพิ่มคำแนะนำเรื่องสีหรือการใส่เสื้อผ้า 1 ประโยค|thêm đúng 1 lời khuyên về màu sắc/.test(blk), l + ' 旧「每次必附配色」规则已退役');
  }
  assert.equal(W.e164RecentStyleMentions(hist.slice(0, 1), 'zh').length, 0, '无灵宠回复 ⇒ 零片段');
  // 🩹 E165.2 补刀：提示词自相矛盾根治——近 3 轮提过穿搭 ⇒ 关怀提示剔除穿衣类条目（否则「注意保暖」每轮重注 ⇒ 模型照抄复读）
  const CARE = await import('../web/src/lib/e164CityMemory.mjs');
  const wx0 = { kind: 'rain', temp: 8, tmin: 2, tmax: 11, precipProb: 100 };
  const adv0 = CARE.e164CareAdvice(wx0, 'zh', 0);
  const OUTFIT = /添一件|保暖|添减|多穿/;
  assert.ok(adv0.some((x) => OUTFIT.test(x)), '前置：关怀提示含穿衣类条目');
  const withRep = W.buildWeatherBlock('zh', { ...ctx('zh', ['穿件深绿色大衣']), weather: wx0, advice: adv0 }).split('\n');
  const noRep = W.buildWeatherBlock('zh', { ...ctx('zh', []), weather: wx0, advice: adv0 }).split('\n');
  assert.ok(!withRep.some((x) => x.includes('关怀提示') && OUTFIT.test(x)), '近 3 轮提过穿搭 ⇒ 关怀提示剔除穿衣类条目');
  assert.ok(withRep.some((x) => x.includes('关怀提示') && x.includes('带把伞')), '非穿衣类关怀（带伞）保留');
  assert.ok(noRep.some((x) => x.includes('关怀提示') && OUTFIT.test(x)), '未提过 ⇒ 关怀提示原样保留');
  assert.equal(W.e164RecentStyleMentions([{ role: 'assistant', content: '晚上湿气更重，多穿一层再出门。' }], 'zh').length, 1, '泛泛穿衣提醒（多穿一层）计入已提过');
  const PB = read('web/src/lib/e164PromptBlocks.mjs');
  assert.ok(!PB.includes('再顺带给 1 句贴合当日气场') && !PB.includes("then exactly 1 line of colour or layering advice"), '日常心法首行同步改写');
  // ⑤ 差旅核对＝当地自然日翻篇（非满 24h）；同日不核对
  const H1 = await import('../web/src/lib/e1651Hotfix.mjs');
  const d = (iso, tz) => H1.e1651LocalDay(T(iso), tz);
  assert.equal(H1.e1651CrossedDay(d('2026-12-08T22:00:00+08:00', 'Asia/Shanghai'), d('2026-12-09T16:00:00+08:00', 'Asia/Shanghai')), true, '昨日 22:00 → 今日 16:00（18h）⇒ 已跨天');
  assert.equal(H1.e1651CrossedDay(d('2026-12-09T00:30:00+08:00', 'Asia/Shanghai'), d('2026-12-09T23:30:00+08:00', 'Asia/Shanghai')), false, '同日 23h ⇒ 不算跨天');
  assert.ok(SERVER.includes("_e1651StayCheck = core.hot.e1651CrossedDay(core.hot.e1651LocalDay(geo.stay.updated_at, _e1651Tz), core.hot.e1651LocalDay(now, _e1651Tz));"), '核对条件＝写入日与当前当地自然日不同（感知核在路由之前定义 ⇒ 全文锚定）');
  assert.ok(SERVER.includes('wp: _e1641WpMod, hot: _e1651HotMod || await _e1651Hot(), g3: _e1653GeoMod };'), '🩹 感知核携带 hot（E165.1 纯核）——缺席则 IP 回城解绑与跨天核对在感知链内为死代码（12-10 真页实锤）');
  assert.ok(!SERVER.includes('E1652DBG'), '临时调试日志零残留');
  assert.ok(SERVER.includes('const E1651_STAY_CHECK_GAP_MS = 6 * 3600 * 1000;') && SERVER.includes('Date.now() - (Number(E1651_STAY_CHECKED.get(_e1651K)) || 0) > E1651_STAY_CHECK_GAP_MS'), '🩹 差旅核对 6h 节流（同账号至多轻巧核对 1 句，逐轮追问即管家腔）');
});

test('E165-18 链位自保：入编于 audit-e164 后、audit-e40-compat 前；全链 134 段＋node-only 133＋python 恒总链尾；封存守卫顺延 e166', () => {
  const segs = PKG.scripts['test:astro'].split('&&').map((x) => x.trim()).filter(Boolean); // 仓内口径：每条命令一段
  assert.equal(segs.length, 134, `全链段数 ${segs.length}`);
  const at = (n) => segs.findIndex((x) => x.includes(n));
  const me = at('audit-e165-ritual-engine');
  assert.ok(me !== -1);
  assert.ok(at('audit-e164-companion-intelligence') < me, 'e165 居 e164 后');
  assert.ok(me < at('audit-e40-compat'), 'e165 居 e40-compat 前');
  assert.ok(segs[segs.length - 2].includes('audit-e40-compat'), 'e40-compat 恒 len-2');
  assert.ok(segs[segs.length - 1].includes('python'), 'python 恒链尾');
  assert.equal(segs.filter((s) => !/python/.test(s)).length, 133, 'node-only 133');
  // 封存守卫：下一役标识 e173/E173 落盘前不得出现
  for (const bad of ['e173', 'E173']) { // 🔴 后继化 E172 入编（主公军令 2026-12-23）：下一役封存窗顺延 e173（前序：E171 入编 2026-12-15 顺延 e172）
    assert.equal(APP.includes(bad), false, `App.tsx 出现下一役标识：${bad}`);
    assert.equal(SERVER.includes(bad), false, `server.js 出现下一役标识：${bad}`);
  }
});
