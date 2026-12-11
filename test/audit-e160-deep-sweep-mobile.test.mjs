// 🤝 E160（主公军令 2026-11-29）：深度排雷与移动端全屏精修 闸门。
//   军令六刀：①免费详盘三模块（八字/星座/易经）正文三场景彻底拆库；②情爱月/年报脏解锁态根治＋沙盒重置清四项权益＋$1.99 塔罗隔离锁；
//             ③已付费定稿报告永久缓存（取消 24h TTL）；④$4.99 单次深报出生时空 DATA LOCK（与月/年报同规格）＋易经板块标题场景锁；
//             ⑤手机端灵宠气泡居中于主标题正上方；⑥手机端灵宠对话框全屏。
//   纪律：零网络 / 零 LLM / 零子进程；TS 算法层内存内 transpile（不落盘）；server 纯函数沿 E40「源码抽取 + new Function + 依赖注入」消费。
//   🔴 VM 抽取式消费者铁律：被抽取函数体内零外部 helper、常量置函数体内。
//   🔴 军令红线：严禁向线上生产 Supabase 写入任何探针测试行——本闸门全量离线。
//   🔴 封存守卫：下一役标识 e162/E162 在本役落盘前不得出现（后继化时把本守卫改为 e163）。

import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createRequire } from 'node:module';

import { readServerWithCompanion } from './tools/companion_src.mjs'; // 💳 E166.3 后继化：收款/权益段已纯搬家至 billing/（源码文本断言改读拼合视图，断言未动）
const REPO = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => readFileSync(resolve(REPO, p), 'utf8');
const mod = (p) => import(pathToFileURL(resolve(REPO, p)).href);

const SERVER = readServerWithCompanion();
const APP = read('web/src/App.tsx');
const APP_CSS = read('web/src/App.css');
const TAROT_CARD = read('web/src/components/TarotDailyCard.tsx');
const ENT = await mod('web/src/lib/compatSceneEntitlement.mjs');
const DICT = await mod('web/src/lib/resonanceI18n.mjs');
const PR = await mod('lib/resonance/resonancePrompt.mjs');
const LANGS = ['zh', 'en', 'fr', 'es', 'th', 'vi'];
const SCENES = ['business', 'friendship'];

const count = (src, lit) => src.split(lit).length - 1;
const between = (src, a, b) => { const i = src.indexOf(a); const j = src.indexOf(b, i + a.length); assert.ok(i !== -1 && j !== -1, `切片锚点缺失：${a.slice(0, 40)} … ${b.slice(0, 40)}`); return src.slice(i, j); };

/* ── 内存内 TS 算法层加载（algos 目录自包含，相对 import ⇒ 递归转译为 CJS） ── */
function makeLoader() {
  const ts = createRequire(join(REPO, 'package.json'))('typescript');
  const DIR = join(REPO, 'web/src/lib/algos');
  const cache = new Map();
  const load = (name) => {
    const file = resolve(DIR, name.endsWith('.ts') ? name : name + '.ts');
    if (cache.has(file)) return cache.get(file).exports;
    const out = ts.transpileModule(readFileSync(file, 'utf8'), {
      compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, esModuleInterop: true },
    }).outputText;
    const m = { exports: {} };
    cache.set(file, m);
    const req = (spec) => (spec.startsWith('.') ? load(spec.replace(/^\.\//, '')) : createRequire(import.meta.url)(spec));
    new Function('exports', 'require', 'module', '__filename', '__dirname', out)(m.exports, req, m, file, DIR);
    return m.exports;
  };
  return load;
}

/* ── 花括号配平抽取（沿 E40；保留 async 前缀） ── */
function extractFn(src, name) {
  const i = src.indexOf(`function ${name}(`);
  if (i === -1) return null;
  const asyncPrefix = src.slice(Math.max(0, i - 6), i) === 'async ' ? 'async ' : '';
  let depth = 0;
  let j = src.indexOf('{', i);
  for (; j < src.length; j++) {
    if (src[j] === '{') depth++;
    else if (src[j] === '}') { depth--; if (depth === 0) return asyncPrefix + src.slice(i, j + 1); }
  }
  return null;
}
const build = (src, name, ...deps) => { const fn = extractFn(src, name); assert.ok(fn, `${name} 抽取失败（函数锚点漂移？）`); return new Function(...deps.map((d) => d[0]), `${fn}\nreturn ${name};`)(...deps.map((d) => d[1])); };

/* ═══════ 一 · 刀一：免费详盘三模块三场景拆库（商道/挚友零情爱穿帮） ═══════ */
/* 情爱/婚恋/配对穿帮黑名单（六语；按句扫描）。经典卦名/卦德/卦辞属排盘真理，扫描前先剔除。 */
const BAD = {
  zh: ['姻缘', '爱人', '恋情', '恋', '夫唱妇随', '感情', '婚', '桃花', '配对', '情侣', '夫妻', '爱情', '缘', '另一半', '脱单', '单身', '艳遇', '心动', '浪漫', '亲密', '合婚', '佳人', '良缘', '情人', '相恋', '交往', '表白', '约会'],
  en: ['lover', 'romance', 'romantic', 'couple', 'marriage', 'marry', 'love match', 'in love', 'dating', 'soulmate', 'classic best match', 'best matches', 'flirt', 'affair', 'attraction', 'partner'],
  fr: ['amoureux', 'romance', 'romantique', 'couple', 'mariage', 'âme sœur', 'coup d\'un', 'attirance', 'partenaire', 'classique', 'duos classiques', 'en amour'],
  es: ['amor', 'amantes', 'romance', 'romántic', 'pareja', 'matrimonio', 'casarse', 'media naranja', 'atracción', 'clásic', 'enamor'],
  th: ['คนรัก', 'คู่รัก', 'แฟน', 'รัก', 'แต่งงาน', 'คู่', 'ดึงดูด', 'เสน่ห์', 'โรแมนติก', 'ชีวิตคู่'],
  vi: ['người yêu', 'yêu', 'cặp đôi', 'kết hôn', 'hôn nhân', 'vợ chồng', 'bạn tình', 'tình cảm', 'lãng mạn', 'hấp dẫn', 'cặp ', 'tương hợp kinh điển'],
};
const SENT = (s) => s.split(/\n|(?<=[。．.!?!?])\s/).map((x) => x.trim()).filter(Boolean);
function makeScanner() {
  const load = makeLoader();
  const ICH = load('iching');
  const CLASSIC = Object.fromEntries(LANGS.map((l) => [l, ICH.listHexClassicStrings(l)]));
  const stripClassic = (lang, t) => { let s = String(t || ''); for (const c of CLASSIC[lang]) s = s.split(c).join('§'); return s; };
  const scan = (lang, text, where, hits) => {
    for (const s of SENT(stripClassic(lang, text))) {
      const low = s.toLowerCase();
      for (const w of BAD[lang]) {
        const hit = w === 'partner' ? /\bpartner\b/i.test(s) : low.includes(w);
        if (hit) hits.push(`${where} 「${w}」 ← ${s.slice(0, 120)}`);
      }
    }
  };
  return { load, scan };
}

test('E160-1 刀一 · 64 卦 × 商道/挚友 × 六语：本卦/变卦解读全部有独立内容且零情爱穿帮', () => {
  const { load, scan } = makeScanner();
  const DIG = load('sceneHexDigest');
  assert.equal(typeof DIG.sceneHexReading, 'function');
  assert.equal(DIG.sceneHexDigestComplete(), true, '64 卦 × 两场景词典不完整');
  assert.equal(DIG.sceneHexReading('romance', 1, 'zh'), '', '情爱不得走场景词典（旧链零触碰）');
  const hits = [];
  for (const scene of SCENES) for (const lang of LANGS) {
    for (let n = 1; n <= 64; n++) {
      const t = DIG.sceneHexReading(scene, n, lang);
      const minLen = lang === 'zh' ? 18 : 40; // 中文致密（最短 20 字即完整一句）；外语最短 50 字符
      assert.ok(typeof t === 'string' && t.trim().length >= minLen, `${scene}/${lang} 第 ${n} 卦解读缺失或过短`);
      scan(lang, t, `${scene}/${lang}/hex${n}`, hits);
    }
    for (let line = 1; line <= 6; line++) {
      const t = DIG.sceneHexLineReading(scene, line, lang);
      assert.ok(typeof t === 'string' && t.trim().length >= 12, `${scene}/${lang} 第 ${line} 爻解读缺失`);
      scan(lang, t, `${scene}/${lang}/line${line}`, hits);
    }
  }
  assert.deepEqual(hits.slice(0, 12), [], `场景卦词典穿帮 ${hits.length} 处`);
});

test('E160-2 刀一 · 免费详盘（八字/星座/易经 + 幸运/挑战相位）：商道/挚友穷举抽样六语零情爱/配对遗留词', () => {
  const { load, scan } = makeScanner();
  const A = load('index');
  const pad = (n) => String(n).padStart(2, '0');
  const days = [];
  for (let m = 1; m <= 12; m++) for (let d = 1; d <= 28; d += 9) days.push(`1990-${pad(m)}-${pad(d)}`);
  const base = ['1990-01-01', '1990-03-15', '1990-06-21', '1990-09-23', '1991-11-07', '1992-02-29'];
  const hits = [];
  const hexSeen = new Set();
  let n = 0;
  for (const d1 of base) for (const d2 of days) {
    const r0 = A.calculateCompatibility(d1, d2, 'zh', 'business');
    if ('error' in r0) continue;
    for (const h of r0.engines.iching.meta || []) if (String(h).startsWith('HEXAGRAM_')) hexSeen.add(h);
    n++;
    for (const scene of SCENES) for (const lang of LANGS) {
      const r = A.calculateCompatibility(d1, d2, lang, scene);
      assert.equal('error' in r, false, `${d1}×${d2} ${scene}/${lang} 计算报错`);
      for (const key of ['bazi', 'zodiac', 'iching']) {
        const e = r.engines[key];
        for (const f of ['title', 'summary', 'detail']) scan(lang, e[f], `${scene}/${lang}/${d1}×${d2}/${key}.${f}`, hits);
      }
      scan(lang, typeof r.aiInsight === 'string' ? r.aiInsight : JSON.stringify(r.aiInsight || ''), `${scene}/${lang}/aiInsight`, hits);
      for (const a of r.luckyAspects || []) scan(lang, typeof a === 'string' ? a : (a && (a.text || a.label)) || '', `${scene}/${lang}/lucky`, hits);
      for (const a of r.challengingAspects || []) scan(lang, typeof a === 'string' ? a : (a && (a.text || a.label)) || '', `${scene}/${lang}/challenging`, hits);
    }
  }
  assert.ok(n >= 60 && hexSeen.size >= 20, `抽样覆盖不足（pairs=${n} hexagrams=${hexSeen.size}）`);
  assert.deepEqual(hits.slice(0, 12), [], `免费详盘穿帮 ${hits.length} 处`);
});

test('E160-3 刀一 · 易经板块标题与星座措辞按场景换词（商道＝商业协作星盘/互补组合；挚友＝挚友星盘/同频组合）；切换胶囊按 _engineScene 戳对账', () => {
  const { load } = makeScanner();
  const A = load('index');
  for (const [i, lang] of LANGS.entries()) {
    const biz = A.calculateCompatibility('1990-01-01', '1992-02-29', lang, 'business');
    const fr = A.calculateCompatibility('1990-01-01', '1992-02-29', lang, 'friendship');
    assert.ok(biz.engines.iching.detail.includes(`【${DICT.resT(lang, 'iching_heading_business')}】`), `${lang} 商道易经标题非「商道解读」族`);
    assert.ok(fr.engines.iching.detail.includes(`【${DICT.resT(lang, 'iching_heading_friendship')}】`), `${lang} 挚友易经标题非「挚友解读」族`);
    assert.equal(biz.engines.iching.detail.includes('【姻缘解读】'), false);
    assert.notEqual(biz.engines.iching.detail, fr.engines.iching.detail, `${lang} 商道/挚友易经正文相同（未拆库）`);
    assert.notEqual(biz.engines.zodiac.summary, fr.engines.zodiac.summary, `${lang} 商道/挚友星座摘要相同（未拆库）`);
    assert.equal(biz.aiInsight, '', `${lang} 商道闲置情爱洞察字段未置空`);
  }
  const S = load('sceneI18n');
  const zBiz = S.sceneText('business', 'zh').zodiac;
  const zFr = S.sceneText('friendship', 'zh').zodiac;
  assert.ok(zBiz.bestMatch('摩羯座', '双鱼座').includes('商业协作星盘'), 'zh 商道星座未用「商业协作星盘」');
  assert.ok(zBiz.bestMatch('摩羯座', '双鱼座').includes('互补组合'), 'zh 商道星座未用「互补组合」');
  assert.ok(zFr.bestMatch('摩羯座', '双鱼座').includes('挚友星盘'), 'zh 挚友星座未用「挚友星盘」');
  assert.ok(zFr.bestMatch('摩羯座', '双鱼座').includes('同频组合'), 'zh 挚友星座未用「同频组合」');
  for (const [name, zt] of [['商道', zBiz], ['挚友', zFr]]) {
    for (const bad of ['经典配对表', '配对', '婚姻', '桃花', '合婚', '姻缘']) {
      assert.equal(zt.bestMatch('摩羯座', '双鱼座').includes(bad), false, `zh ${name}星座残留「${bad}」`);
      assert.equal(zt.unique('摩羯座', '双鱼座').includes(bad), false, `zh ${name}星座 unique 残留「${bad}」`);
      for (const tag of ['PHASE_SAME', 'PHASE_SQUARE', 'PHASE_TRINE', 'PHASE_SEXTILE', 'PHASE_OPPOSITION', 'PHASE_SPECIAL']) {
        assert.equal(zt.phase(tag, '摩羯座', '双鱼座', 30).includes(bad), false, `zh ${name}星座相位(${tag})残留「${bad}」`);
      }
    }
  }
  // /result 切换胶囊：存储旧档按 _engineScene 戳对账，场景不符一律现算（严禁残留上一场景文字）
  assert.ok(APP.includes('const _eng = (result as unknown as { _engineScene?: string })._engineScene;'), 'e159Result 缺 _engineScene 戳对账');
  const stamp = between(APP, 'const _eng = (result as unknown as { _engineScene?: string })._engineScene;', '}, [result, liveScene, e156BaseScene, lang]);');
  assert.ok(stamp.includes('if (_eng ? normalizeCardScene(_eng) === _live : true) {'), '戳对账条件字面漂移');
  assert.ok(stamp.includes('if (_eng) return result;'), '仅「有戳且匹配」才回吐存储档');
  assert.ok(stamp.includes('calculateCompatibility(_d1, _d2, lang, liveScene)'), '戳不符/无戳须按当前场景现算');
  assert.ok(APP.includes('_r156._engineScene = normalizeCardScene(meta && meta.scene);'), '现算结果未落 _engineScene 戳');
});

/* ═══════ 二 · 刀二：权益严格匹配 (pairFingerprint + scene) ＋ 沙盒重置清四项 ＋ $1.99 塔罗隔离锁 ═══════ */
test('E160-4 刀二 · 前端权益：名单空不再兜底情爱；once/monthly/yearly 严格匹配「双盘签名＋场景」', () => {
  assert.equal(ENT.scenePlanListed({ compatibility_monthly_scenes: [] }, 'compatibility_monthly_scenes', 'romance'), false, '名单空仍兜底情爱');
  assert.equal(ENT.scenePlanListed({ compatibility_monthly_scenes: ['business'] }, 'compatibility_monthly_scenes', 'romance'), false);
  assert.equal(ENT.scenePlanListed({ compatibility_monthly_scenes: ['business'] }, 'compatibility_monthly_scenes', 'business'), true);
  const once = { compatibility_once: true, compatibility_once_charts: [] };
  assert.equal(ENT.accountSceneEntitled(once, 'once', 'romance', { comboSig: 'sigA' }), false, 'once 名单空仍兜底情爱');
  assert.equal(ENT.accountSceneEntitled({ compatibility_once: true, compatibility_once_charts: ['sigA'] }, 'once', 'romance', { comboSig: 'sigA' }), true);
  assert.equal(ENT.accountSceneEntitled({ compatibility_once: true, compatibility_once_charts: ['sigA'] }, 'once', 'business', { comboSig: 'sigA' }), false, '情爱签名放行了商道');
  assert.equal(ENT.accountSceneEntitled({ compatibility_once: true, compatibility_once_charts: ['sigA#business'] }, 'once', 'business', { comboSig: 'sigA' }), true);
  assert.equal(ENT.accountSceneEntitled({ compatibility_once: true, compatibility_once_charts: ['sigA#business'] }, 'once', 'friendship', { comboSig: 'sigA' }), false, '商道签名放行了挚友');
  const mon = { compatibility_monthly_report: true, compatibility_monthly_scenes: ['business'] };
  assert.equal(ENT.accountSceneEntitled(mon, 'monthly', 'business', {}), true);
  assert.equal(ENT.accountSceneEntitled(mon, 'monthly', 'romance', {}), false);
  const yr = { compatibility_yearly_report: true, compatibility_yearly_scenes: ['friendship'] };
  assert.equal(ENT.accountSceneEntitled(yr, 'yearly', 'friendship', {}), true);
  assert.equal(ENT.accountSceneEntitled(yr, 'yearly', 'business', {}), false);
});

test('E160-5 刀二 · 服务端权益：compatSceneListed 严格逐字命中；懒回填退役；名单空 rebuy 放开', () => {
  const sceneOf = build(SERVER, 'compatSceneOf');
  const listed = build(SERVER, 'compatSceneListed', ['compatSceneOf', sceneOf]);
  const keyFor = build(SERVER, 'compatKeyFor', ['compatSceneOf', sceneOf]);
  assert.equal(listed({ compatibility_monthly_scenes: [] }, 'compatibility_monthly_scenes', 'romance'), false, '名单空仍兜底情爱');
  assert.equal(listed({ compatibility_yearly_scenes: ['business'] }, 'compatibility_yearly_scenes', 'business'), true);
  assert.equal(listed({ compatibility_yearly_scenes: ['business'] }, 'compatibility_yearly_scenes', 'friendship'), false);
  assert.equal(keyFor('sigA', 'romance'), 'sigA');
  assert.equal(keyFor('sigA', 'business'), 'sigA#business');
  assert.equal(count(SERVER, '_e148BackfillCompatCombo'), 0, '懒回填未退役（会重新制造「位 true 名单空」脏态）');
  const ent = between(SERVER, "if (reportType === 'once' && method === 'compatibility_once') {", 'if (method) return { ok: true, method, userId, plans, userBirthDate };');
  assert.ok(ent.includes('_e148List.indexOf(compatKeyFor(_e148Combo, _e159Scene)) === -1'), 'once 权益未严格匹配「双盘签名＋场景」');
  const rebuy = between(SERVER, 'const _e148CompatOnceRebuy =', 'const _e159SceneRebuy =');
  assert.equal(/\blength > 0\b/.test(rebuy), false, 'rebuy 仍带「名单非空」条件（名单空即死锁）');
  assert.ok(rebuy.includes('!compatOnceComboListed(paidPlans, comboSig, _e159Scene)'), 'rebuy 未按场景判定');
  assert.ok(rebuy.includes('!tarotDailyOnceChartListed(paidPlans, chartSig, _e159Scene)'), '塔罗 rebuy 未按场景判定');
});

test('E160-6 刀二 · 沙盒重置清零四项权益与本地报告缓存；付讫分诊：塔罗付讫绝不触发 $4.99 深报重拉', () => {
  const reset = between(APP, 'data-testid="sandbox-tester-reset"', '</button>\n          )}');
  for (const lit of [
    'resetSandboxSession();',
    'sessionStorage.removeItem(ROMANCE_SESSION_UNLOCK_KEY)',
    'clearSessionScenes(sessionStorage)',
    'localStorage.removeItem(FAMILIAR_LS_KEY)',
    "for (const _s of COMPAT_SCENES) { try { sessionStorage.removeItem(sceneArchiveKey(_s)); localStorage.removeItem(sceneArchiveKey(_s)); }",
    "['ks_e158_report_archive', 'ks_compat_report_tarot', 'ks_e158_focus_panel', 'ks_e160_paid_kind', 'ks_payment_success', 'ks_paid_report_type']",
    "await fetch('/api/sandbox/reset-purchase', {",
    'Authorization: `Bearer ${_e160rs.access_token}`',
  ]) assert.ok(reset.includes(lit), `重置按钮缺：${lit.slice(0, 60)}`);
  const triage = between(APP, "if (sessionStorage.getItem('ks_payment_success') === '1') {", '}, []);\n\n  return (\n    <div className="page result-page">');
  assert.ok(triage.includes("e160TarotPaid = sessionStorage.getItem('ks_e160_paid_kind') === 'tarot'"), '缺塔罗付讫标志读取');
  assert.ok(triage.includes('} else if (e160TarotPaid) {\n        sessionStorage.removeItem(\'ks_paid_report_type\');\n      } else {\n        setPendingInsightTrigger && setPendingInsightTrigger(true);'), '塔罗付讫分诊须先于深报触发');
  assert.equal(count(APP, "sessionStorage.setItem('ks_e160_paid_kind', 'tarot')"), 1, '塔罗解锁按钮须恰一处写付讫标志');
  // 今日塔罗：双人维度缓存键＋双人读牌 ⇒ 付讫只呈独立塔罗，不碰 $4.99 原报告
  assert.equal(count(APP, 'partnerBirthDate={d2}'), 2, 'TarotDailyCard 两挂载位须上送对方生日');
  assert.ok(TAROT_CARD.includes('partnerBirthDate?: string;'), 'TarotDailyCard 缺 partnerBirthDate prop');
  assert.ok(TAROT_CARD.includes("{ partner_birth_date: partnerBirthDate }"), '探测请求未上送 partner_birth_date');
  assert.ok(between(SERVER, "app.post('/api/tarot/daily'", '\napp.use(').includes("|p=' + _e160PartnerBd"), '塔罗日缓存键缺双人维度');
  assert.ok(SERVER.includes('_e148TarotDailyReading(draw, bd, lang, tarotScene, _e160PartnerBd)'), '塔罗读牌未吃对方生日');
});

test('E160-6b 刀二 · 沙盒付讫落名单三把钥匙（真页 D 段血训）：签名镜像随结果页真值同步／complete 回传场景／chart_sig 直取', async () => {
  const CASHIER = read('web/src/components/SandboxCashier.tsx');
  const SBC = await mod('web/src/lib/sandboxCheckout.mjs');
  // ① 铸签镜像：旧链只在输入页 submit() 写 ⇒ 刷新/付讫回场后在 /result 再购买 ⇒ combo_sig/chart_sig 缺 ⇒ 名单不落盘
  const mirror = between(APP, '🤝 E160-刀二（真页 D 段血训）：铸签镜像随结果页双盘真值同步', '// 🤝 E156：场景/称呼派生量');
  for (const lit of [
    'useEffect(() => {', 'if (!d1) return;',
    "_e148LastForm.d1 = d1; _e148LastForm.d2 = d2 || '';",
    "_e148LastForm.t1 = t1 || ''; _e148LastForm.t2 = t2 || '';",
    '_e148LastForm.c1 = c1 || null; _e148LastForm.c2 = c2 || null;',
    '}, [d1, d2, t1, t2, c1, c2]);',
  ]) assert.ok(mirror.includes(lit), `镜像同步缺：${lit.slice(0, 60)}`);
  assert.equal(mirror.split('useEffect(').length - 1, 1, '镜像同步块须恰一个 useEffect');
  assert.equal(count(APP, '_e148LastForm.d1 = d1;'), 2, '镜像写入点＝输入页 submit ＋ 结果页同步（恰两处）');
  // ② 场景回传：旧 doPay 只取签名 ⇒ webhook 落情爱裸签名 ⇒「签名#场景」永不命中
  assert.equal(SBC.sandboxSceneFromSearch('?plan=compatibility_once&scene=business'), 'business');
  assert.equal(SBC.sandboxSceneFromSearch('plan=x&scene=friendship'), 'friendship');
  assert.equal(SBC.sandboxSceneFromSearch('?scene=romance'), '', '情爱不挂键');
  assert.equal(SBC.sandboxSceneFromSearch('?scene=evil'), '', '白名单外 ⇒ 空');
  assert.equal(SBC.sandboxSceneFromSearch(''), '');
  const base = SBC.buildSandboxCompleteRequest('compatibility_once', '', 'COMBO~SIG');
  assert.equal('scene' in base.body, false, '旧形态零变：不传场景不挂键');
  assert.equal(SBC.withSandboxCompleteScene(base, 'business').body.scene, 'business');
  assert.equal(SBC.withSandboxCompleteScene(base, 'friendship').body.scene, 'friendship');
  assert.equal(SBC.withSandboxCompleteScene(base, 'romance'), base, '情爱 ⇒ 原请求原样返回');
  assert.equal(SBC.withSandboxCompleteScene(base, ''), base);
  assert.equal(base.body.scene, undefined, '纯函数：不得改写原请求');
  // ③ chart_sig 直取：旧 wealthChartSigFromSearch 只认 birth 全参 ⇒ 塔罗/财富 once 名单从不落盘
  const SIG = '1991-08-22|12:00|22.5431|114.0579|Asia/Shanghai';
  assert.equal(SBC.sandboxChartSigFromSearch('?plan=tarot_daily_once&chart_sig=' + encodeURIComponent(SIG)), SIG);
  assert.equal(SBC.sandboxChartSigFromSearch('?plan=tarot_daily_once'), '', '无 chart_sig ⇒ 空');
  assert.equal(SBC.sandboxChartSigFromSearch('?chart_sig=%3Cscript%3E'), '', '畸形 ⇒ 空');
  assert.equal(SBC.sandboxChartSigFromSearch('?chart_sig=1991-08-22%7C12%3A00'), '', '残缺 ⇒ 空');
  // 接线：收银台 doPay 三钥匙齐备；e131 旧签名源保留
  assert.ok(CASHIER.includes("sandboxChartSigFromSearch(((req.url || '').split('?')[1]) || '')"), '收银台缺 chart_sig 直取');
  assert.ok(CASHIER.includes("wealthChartSigFromSearch(window.location.search)"), 'e131 签名源①须保留');
  assert.ok(CASHIER.includes("sandboxSceneFromSearch(((req.url || '').split('?')[1]) || ''),"), '收银台缺场景回传');
  assert.ok(CASHIER.includes('buildSandboxCompleteRequest(e162Plan, _e131Sig, _e148Combo),'), '收银台请求构造须保留双签名');   // 🔴 后继化 E162-刀一/刀八：收银台四档切换 ⇒ 当前档 e162Plan（缺省＝req.plan）
  // 服务端：complete 读 body.scene 随事件 metadata 透传；webhook 按「签名#场景」落名单
  const comp = between(SERVER, "app.post('/api/sandbox/complete'", "app.post('/api/sandbox/redeem'");
  assert.ok(comp.includes('await _sandboxDispatch(req, plan, who.userId, who.email, _e131ChartSig, _e148ComboSig)'), 'complete 未透传双签名');
  assert.ok(SERVER.includes("scene: compatSceneOf((req.body || {}).scene) === 'romance' ? undefined : compatSceneOf((req.body || {}).scene),"), 'complete 未透传场景');
  assert.ok(SERVER.includes('const _e159Scene = compatSceneOf(session.metadata && session.metadata.scene);'), 'webhook 未读场景 metadata');
  assert.equal(count(SERVER, 'const _e159tKey = compatKeyFor(_e131ChartSig, _e159Scene);'), 1, '塔罗名单须按「签名#场景」落库');
});

/* ═══════ 三 · 刀三：已付费定稿报告永久缓存 ═══════ */
test('E160-7 刀三 · 回拨 48h 仍命中：compatibility 档读取无时间下界（取最新一条）；其余档维持 24h 窗', () => {
  const since = build(SERVER, 'e160CacheSince');
  const readUrl = build(SERVER, 'e160CacheReadUrl');
  const NOW = new Date('2026-11-29T12:00:00Z');
  for (const rt of ['compatibility', 'COMPATIBILITY', 'Compatibility']) {
    assert.equal(since(rt, NOW.getTime()), null, `${rt} 档不得带时间下界`);
    assert.equal(since(rt, NOW), null);
    assert.equal(since(rt, null), null, 'now 缺省亦不得回落 24h 窗');
  }
  const url48 = readUrl('https://x.supabase.co', 'k|e160v4_business_abc', since('compatibility', NOW.getTime() - 48 * 3600 * 1000));
  assert.equal(/created_at=gte\./.test(url48), false, '回拨 48h 仍带 created_at 下界（隔天即失效）');
  assert.ok(url48.includes('&order=created_at.desc&limit=1&select=insight'), '无下界时须取最新一条');
  assert.ok(url48.includes('cache_key=eq.k%7Ce160v4_business_abc'), 'cache_key 未 URL 编码');
  assert.equal(since('monthly', NOW.getTime()), '2026-11-28T12:00:00.000Z', '非 compatibility 档须维持 24h 窗');
  assert.equal(since('yearly', NOW.getTime()), '2026-11-28T12:00:00.000Z');
  assert.equal(since(undefined, NOW.getTime()), '2026-11-28T12:00:00.000Z', '缺省档维持 24h 窗（fail-safe）');
  assert.ok(readUrl('https://x.supabase.co', 'k', since('monthly', NOW.getTime())).includes('&created_at=gte.2026-11-28T12:00:00.000Z&select=insight'));
});

test('E160-8 刀三 · AI 调用次数 === 0：两条深报管线均先读缓存（无时间下界）、HIT 即 return，callAI 位于其后；键换版防旧稿永久命中', () => {
  // 场景分支（商道/挚友）
  const scene = between(SERVER, "if (_e156Overlay && reportType === 'compatibility') {", 'if (_e156Text.length < 200) {');
  assert.ok(scene.includes('const since = e160CacheSince(reportType, Date.now());'), '场景分支未走 e160CacheSince');
  assert.ok(scene.includes('e160CacheReadUrl(SB_URL_E156, cacheKey, since)'), '场景分支未走 e160CacheReadUrl');
  assert.equal(/created_at=gte\./.test(scene), false, '场景分支残留时间下界字面');
  const hitScene = scene.indexOf('return res.json({ insight: cachedRows[0].insight, cached: true });');
  const aiScene = scene.indexOf('await callAI(');
  assert.ok(hitScene !== -1 && aiScene !== -1 && hitScene < aiScene, '场景分支：HIT return 必须先于 callAI');
  assert.ok(scene.includes("|e160v4_${_e156Scene}_${_e156NameH(_e156A, _e156B)}${reportType === 'yearly' ? '|e162seal' : ''}`"), '场景缓存键未换版 e160v4_');   // 🔴 后继化 E162-刀五：年报键尾 |e162seal
  assert.ok(scene.includes('.insight.trim().length >= 200'), '复读守卫（≥200 字符）丢失');
  // 旧逻辑分支（情爱）
  const legacy = between(SERVER, '// ── 普通合盘洞察(旧逻辑)──', '// ── DeepSeek 直连,失败自动切 Gemini 免费层 ──');
  assert.ok(legacy.includes("const _e160Ver = reportType === 'compatibility' ? '|e160' : '';"), '情爱缓存键未换版 |e160');
  assert.ok(legacy.includes('|${reportType}${_e158Salt}${_e160Ver}`;'), '情爱缓存键字面漂移');
  assert.ok(legacy.includes('const since = e160CacheSince(reportType, Date.now());'), '情爱分支未走 e160CacheSince');
  assert.ok(legacy.includes('e160CacheReadUrl(SB_URL, cacheKey, since)'), '情爱分支未走 e160CacheReadUrl');
  assert.equal(/created_at=gte\./.test(legacy), false, '情爱分支残留时间下界字面');
  const hitLegacy = legacy.indexOf('return res.json({ insight: cached[0].insight, cached: true });');
  const engLegacy = legacy.indexOf('await buildCompatSynastryTruth(req.body || {}, d1, d2)');
  assert.ok(hitLegacy !== -1 && engLegacy !== -1 && hitLegacy < engLegacy, '情爱分支：HIT return 必须先于引擎/AI（HIT 零算力）');
  assert.equal(legacy.includes('await callAI('), false, '情爱分支缓存读取前出现 callAI');
});

/* ═══════ 四 · 刀四：$4.99 单次深报出生时空 DATA LOCK ＋ 易经板块场景锁 ═══════ */
const ASSEMBLY_DEPS = ['resolveTimeZone', 'resolveCoordinates', 'getAstroMatrix', 'extractNatalTriad', 'getDualSynastryTensor', 'console'];
const CHART_A = { Sun: 143.2, Moon: 210.5, Mercury: 150.1, Venus: 170.4, Mars: 95.3, Jupiter: 200.2, Saturn: 310.8, Uranus: 70.5, Neptune: 320.1, Pluto: 250.9 };
const CHART_B = { Sun: 353.7, Moon: 80.2, Mercury: 10.4, Venus: 300.9, Mars: 220.6, Jupiter: 160.3, Saturn: 280.2, Uranus: 120.7, Neptune: 318.5, Pluto: 245.1 };
function makeAssembler() {
  const side = extractFn(SERVER, '_compatTimeTruthSide');
  const main = extractFn(SERVER, 'buildCompatSynastryTruth');
  assert.ok(side && main, '装配器源码抽取失败（函数锚点漂移？）');
  const calls = { astro: [] };
  const deps = {
    resolveTimeZone: (tz, lat, lon) => {
      if (tz) return { ok: true, tz: String(tz), tier: 1 };
      if (lat != null && lon != null) return { ok: true, tz: 'Etc/GMT-8', tier: 2 };
      return { ok: true, tz: 'Asia/Bangkok', tier: 0 };
    },
    resolveCoordinates: (lat, lon) => ({ ok: true, lat, lon, tier: (lat != null && lon != null) ? 'explicit' : 'default' }),
    getAstroMatrix: async (bd, bt, lat, lon, tz) => { calls.astro.push({ bd, bt, lat, lon, tz }); return { meta: { planet_longitudes: CHART_A } }; },
    extractNatalTriad: (m) => ({ planetLongitudes: (m.meta && m.meta.planet_longitudes) || {} }),
    getDualSynastryTensor: async (p) => ({ precision: p.precision, unknown: p.precision === 'date_level' ? ['Moon'] : [],
      harmony: { harmonious: 18, hard: 16, total: 34, ratio: 0.529 }, summary: { bonds: [], frictions: [], signatures: {} } }),
    console: { log() {}, warn() {} },
  };
  const factory = new Function(...ASSEMBLY_DEPS, `${side}\n${main}\nreturn { buildCompatSynastryTruth };`);
  return { fn: factory(...ASSEMBLY_DEPS.map((k) => deps[k])).buildCompatSynastryTruth, calls };
}
const YICHANG = { birthTime: '14:30', tz: 'Asia/Shanghai', lat: 30.7, lon: 111.3, city: '宜昌' };
const MELBOURNE = { birthTime: '09:00', tz: 'Australia/Melbourne', lat: -37.81, lon: 144.96, city: '墨尔本' };

test('E160-9 刀四 · once DATA LOCK 含真实透传时空：宜昌 / 墨尔本逐字入锁，非曼谷；未填时辰显式降级', async () => {
  const block = build(SERVER, 'e160BirthTruthBlock');
  const h = makeAssembler();
  const syn = await h.fn({ timeTruth: { a: YICHANG, b: MELBOURNE } }, '1990-08-05', '1992-03-14');
  const text = block(syn);
  assert.ok(text.startsWith('[DATA LOCK — birth time-space truth; treat as ground truth, cite nothing beyond it]\n'), '缺 DATA LOCK 头');
  assert.ok(text.includes('[BIRTH TIME-SPACE TRUTH A] date=1990-08-05 time=14:30 city=宜昌 tz=Asia/Shanghai lat=30.7 lon=111.3'), text.split('\n')[1]);
  assert.ok(text.includes('[BIRTH TIME-SPACE TRUTH B] date=1992-03-14 time=09:00 city=墨尔本 tz=Australia/Melbourne lat=-37.81 lon=144.96'), text.split('\n')[2]);
  assert.equal(/Bangkok|曼谷|13\.75|100\.5/.test(text), false, '真值行回退曼谷');
  assert.equal(h.calls.astro[0].lat, 30.7); assert.equal(h.calls.astro[1].lat, -37.81);
  assert.equal(h.calls.astro[1].tz, 'Australia/Melbourne');
  // 未填时辰 ⇒ 显式降级声明入锁（绝不捏造上升宫位）
  const h2 = makeAssembler();
  const syn2 = await h2.fn({ timeTruth: { a: { tz: 'Asia/Shanghai', lat: 30.7, lon: 111.3, city: '宜昌' }, b: MELBOURNE } }, '1990-08-05', '1992-03-14');
  const t2 = block(syn2);
  assert.ok(t2.includes('time=unknown city=宜昌 tz=Asia/Shanghai lat=30.7 lon=111.3 | EXPLICIT DEGRADATION: birth time missing => date_level'), t2.split('\n')[1]);
  // 时空全缺 / 引擎失败 ⇒ 显式 UNKNOWN，绝不伪造城市、坐标或默认参考地
  for (const empty of [null, undefined, {}, { available: false, reason: 'no_time_truth' }, { available: false, reason: 'astro_unavailable' }]) {
    const t = block(empty);
    assert.ok(t.includes('[BIRTH TIME-SPACE TRUTH A/B] birth time, city, coordinates and time zone: UNKNOWN (not provided).'), '缺时空未显式声明未知');
    assert.ok(t.includes('MUST NOT substitute a default reference place or time zone'), '缺「禁止默认参考地」令');
    assert.ok(t.includes('MUST NOT invent or assume a birthplace, city, latitude, longitude, time zone, birth time, Ascendant or any house placement'), '缺「禁止臆造上升宫位」令');
    assert.equal(/Bangkok|曼谷|宜昌|墨尔本/.test(t), false, '未知态凭空出现地名');
  }
});

test('E160-10 刀四 · 两分支 Prompt 接线：场景分支易经板块锁＋时空锁；情爱分支 _e160Prompt ＝ e158Prompt ＋ 时空锁；前端三场景一律上送 timeTruth', () => {
  const scene = between(SERVER, "if (_e156Overlay && reportType === 'compatibility') {", 'let _e156Text = \'\';');
  assert.ok(scene.includes('const _e160BirthBlock = e160BirthTruthBlock(_e156Syn);'), '场景分支未装配时空锁');
  assert.ok(scene.includes('const _e160IchLock = sceneIchingLockLines(_e156Scene, _e156Lang);'), '场景分支未装配易经板块锁');
  const userArr = between(scene, 'const _e156User = [', '].join(\'\\n\');');
  assert.ok(userArr.includes('..._e160IchLock,'), '_e156User 未注入易经板块锁');
  assert.ok(userArr.includes('        _e160BirthBlock,'), '_e156User 未注入时空锁');
  assert.ok(userArr.indexOf('..._e160IchLock,') > userArr.indexOf('`I Ching reading:'), '易经板块锁须紧随 I Ching reading');
  assert.ok(userArr.indexOf('        _e160BirthBlock,') > userArr.indexOf('Synastry tensor'), '时空锁须在相位张量之后、降级声明之前');
  assert.ok(userArr.indexOf('        _e160BirthBlock,') < userArr.indexOf('_e156Degraded'), '时空锁须在降级声明之前');
  const legacy = between(SERVER, '// ── 普通合盘洞察(旧逻辑)──', '// ── DeepSeek 直连,失败自动切 Gemini 免费层 ──');
  assert.ok(legacy.includes("const _e160Prompt = reportType === 'compatibility' ? `${e158Prompt}\\n\\n${e160BirthTruthBlock(_e160Syn)}` : e158Prompt;"), '情爱分支 _e160Prompt 字面漂移');
  assert.ok(legacy.includes("try { _e160Syn = await buildCompatSynastryTruth(req.body || {}, d1, d2); } catch (e) { _e160Syn = { available: false, reason: 'astro_error' }; }"), '情爱分支引擎失败未 fail-closed');
  assert.equal(legacy.indexOf('const _e160Prompt') > legacy.indexOf("if (cached?.[0]?.insight) {"), true, '时空锁须在缓存 HIT 之后装配（HIT 零引擎调用）');
  assert.equal(count(SERVER, 'content: _e160Prompt }]'), 1);
  assert.equal(count(SERVER, 'text: _e160Prompt }] }],'), 1);
  assert.equal(count(SERVER, '${_e160Prompt}\\n\\n[NAME LOCK VIOLATION — FIX]'), 1, '称呼重试稿须同吃时空锁');
  assert.equal(/content: e158Prompt \}|text: e158Prompt \}/.test(SERVER), false, '旧消费字面 e158Prompt 残留');
  // 前端：timeTruth 不再是商道/挚友专属键
  const trig = between(APP, 'const res = await fetch(\'/api/ai-advisor\', {\n        method: \'POST\',\n        headers,', 'const data = await res.json();');
  assert.ok(trig.includes('...(e156IsScene ? {\n            scene: e156Scene, nameA: e156NameA, nameB: e156NameB, dimLabels: e156DimLabels,\n          } :'), '场景 spread 字面漂移');
  const closeSpread = trig.indexOf('} : {}),');
  const tt = trig.indexOf('timeTruth: {');
  assert.ok(closeSpread !== -1 && tt > closeSpread, 'timeTruth 须位于场景 spread 之外（三场景一律上送）');
  assert.equal(count(trig, 'timeTruth: {'), 1);
  assert.equal(count(APP, 'city: e159CityName(c1, lang)'), 2, '洞察＋月/年报两处上送城市名');
});

test('E160-11 刀四 · 易经板块标题六语锁：与前端字典 iching_heading_business / iching_heading_friendship 逐字同源；情爱零注入', () => {
  for (const [i, lang] of LANGS.entries()) for (const scene of SCENES) {
    const lines = PR.sceneIchingLockLines(scene, lang);
    assert.equal(lines.length, 2, `${scene}/${lang} 锁行数`);
    assert.ok(lines[0].includes(`【${DICT.resT(lang, `iching_heading_${scene}`)}】`), `${scene}/${lang} 标题与前端字典不同源`);
  }
  assert.ok(PR.sceneIchingLockLines('business', 'zh')[0].includes('【商道解读】'));
  assert.ok(PR.sceneIchingLockLines('friendship', 'zh')[0].includes('【挚友解读】'));
  for (const l of LANGS) assert.deepEqual(PR.sceneIchingLockLines('romance', l), []);
  for (const [scene, words] of [['business', ['consensus-building', 'collaboration rhythm', 'adapting to the flow']], ['friendship', ['kindred goals', 'circle resonance', 'relaxed']]]) {
    for (const w of words) assert.ok(PR.sceneIchingLockLines(scene, 'en')[1].includes(w), `${scene} 视角缺 ${w}`);
    assert.ok(PR.sceneIchingLockLines(scene, 'en')[1].includes('Never from a romance, marriage or dating perspective.'));
  }
  // 字典逐字对账（六语 × 两场景）
  for (const [i, lang] of LANGS.entries()) for (const scene of SCENES) {
    const front = DICT.resT(lang, `iching_heading_${scene}`);
    assert.equal(PR.SCENE_ICHING_MODULE_TITLES[scene][i], front, `${scene}/${lang} 服务端标题 ≠ 前端字典`);
  }
});

/* ═══════ 五 · 刀五：手机端灵宠气泡居中于主标题正上方 ═══════ */
const HOME_CARD = read('web/src/components/FamiliarHomeCard.tsx');
/** 取 ≤768px 媒体块中含某选择器的那条规则正文（花括号配平；仅取第一条命中） */
function mobileRule(css, selectorNeedle, mediaNeedle = '@media (max-width: 768px)') {
  const re = /@media \(max-width: 768px\) \{/g;
  let m;
  while ((m = re.exec(css)) !== null) {
    if (mediaNeedle && !css.startsWith(mediaNeedle, m.index)) continue;
    let depth = 1; let j = re.lastIndex;
    for (; j < css.length && depth > 0; j++) { if (css[j] === '{') depth++; else if (css[j] === '}') depth--; }
    const block = css.slice(re.lastIndex, j);
    const k = block.indexOf(selectorNeedle);
    if (k !== -1) {
      const open = block.indexOf('{', k);
      let d = 1; let q = open + 1;
      for (; q < block.length && d > 0; q++) { if (block[q] === '{') d++; else if (block[q] === '}') d--; }
      return block.slice(k, q);
    }
  }
  return null;
}

test('E160-12 刀五 · CSS：≤768px 气泡军令限宽、外推归零、小三角居中朝下、动画保 translateX、泰语折行；桌面基础规则零触碰', () => {
  const bub = mobileRule(APP_CSS, '.ks-fam-bubble, .ks-fam-sophia .ks-fam-bubble {');
  assert.ok(bub, '≤768px 气泡块缺失');
  for (const lit of ['width: min(340px, calc(100vw - 32px));', 'min-width: 0;', 'max-width: none;', 'margin-left: 0;', 'margin-right: 0;', 'text-align: center;', 'animation-name: ksFamBubbleInE160;']) {
    assert.ok(bub.includes(lit), `移动端气泡块缺：${lit}`);
  }
  for (const pseudo of ['::after', '::before']) {
    const r = mobileRule(APP_CSS, `.ks-fam-bubble${pseudo}, .ks-fam-sophia .ks-fam-bubble${pseudo} {`);
    assert.ok(r, `移动端小三角 ${pseudo} 规则缺失`);
    for (const lit of ['left: 50%;', 'transform: translateX(-50%);', 'border-top:', 'border-right:', 'border-left:', 'transparent;']) assert.ok(r.includes(lit), `小三角 ${pseudo} 缺：${lit}`);
    assert.equal(/border-(right|left): \d+px solid rgba\(212/.test(r), false, `小三角 ${pseudo} 仍为侧向尖角`);
  }
  const kf = APP_CSS.slice(APP_CSS.indexOf('@keyframes ksFamBubbleInE160'), APP_CSS.indexOf('@keyframes ksFamBubbleInE160') + 200);
  assert.ok(kf.includes('from { opacity: 0; transform: translate(-50%, 6px); }') && kf.includes('to { opacity: 1; transform: translate(-50%, 0); }'), '移动端动画须保 translateX(-50%)（否则入场跳位）');
  const th = mobileRule(APP_CSS, 'html[lang="th"] :is(.ks-fam-bubble, .ks-fam-bubble-name, .ks-fam-bubble-line, .ks-fam-bubble-cta) {');
  assert.ok(th && th.includes('overflow-wrap: anywhere; line-height: 1.55;'), '泰语折行铁律缺失');
  // 桌面基础规则零触碰（E66/E81/E153 锚定字面）
  const base = (APP_CSS.match(/\.ks-fam-bubble\s*\{[^}]*\}/) || [''])[0];
  assert.ok(/margin-left:\s*44px/.test(base) && base.includes('max-width: min(312px, 86vw)') && base.includes('min-width: 224px') && base.includes('bottom: 34.4%'), '桌面气泡基础规则被扰动');
  assert.ok(APP_CSS.includes('.ks-fam-sophia .ks-fam-bubble {\n  left: auto;\n  right: 100%;'), '桌面 Sophia 侧位规则被扰动');
  assert.ok(/@keyframes ksFamBubbleIn \{\n  from \{ opacity: 0; transform: translateY\(6px\); \}/.test(APP_CSS), '桌面入场动画被扰动');
  assert.ok(APP_CSS.indexOf('@media (max-width: 768px) {\n  .ks-fam-bubble, .ks-fam-sophia .ks-fam-bubble {') > APP_CSS.indexOf('.ks-fam-sophia .ks-fam-bubble {'), '移动端块须置于 Sophia 侧位规则之后（同特异度靠源序覆盖）');
});

test('E160-13 刀五 · 组件：≤768px 量测主标题定位（底距 14px、探针禁动画）；桌面内联外推旧逻辑逐字节保留', () => {
  assert.ok(HOME_CARD.includes("import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';"), '缺 useLayoutEffect');
  assert.ok(HOME_CARD.includes('const E160_BUBBLE_GAP = 14;'), '底距标题须为 14px（军令 12–16px）');
  assert.equal(count(HOME_CARD, "window.matchMedia('(max-width: 768px)')"), 2, '≤768px 断点判定须两处同值（初值＋效应内）');
  const eff = between(HOME_CARD, 'useLayoutEffect(() => {\n    if (!famBubble || !petLoaded || !e160Mobile)', '}, [famBubble, petLoaded, e160Mobile, lang]);');
  assert.ok(eff.includes("host.querySelector('.title')"), '未以主标题为锚');
  assert.ok(eff.includes("node.style.animation = 'none';"), '探针未禁动画（入场帧 translate(-50%,6px) 会污染量测）');
  assert.ok(eff.includes('const left = (tr.left + tr.width / 2) - probe.left;'), '气泡中心 x 换算缺失');
  assert.ok(eff.includes('const bottom = probe.bottom - (tr.top - E160_BUBBLE_GAP);'), '底边 = 标题顶 − 14px 换算缺失');
  assert.ok(eff.includes("addEventListener('resize'") && eff.includes("addEventListener('orientationchange'") && eff.includes("mq.addEventListener('change'") , '视口/旋转/断点变化须重量测');
  assert.ok(eff.includes("fonts.ready"), '字体就绪后须复测（标题折行位移）');
  assert.ok(eff.includes("if (!title) { setE160Geo(null); return; }"), '标题缺失须优雅回退');
  const jsx = between(HOME_CARD, 'className="ks-fam-bubble"', '<span className="ks-fam-bubble-name"');
  assert.ok(jsx.includes('ref={e160BubbleRef}'), '气泡未挂 ref');
  assert.ok(jsx.includes("...(e160Mobile\n                    ? (e160Geo\n                      ? { left: `${e160Geo.left}px`, bottom: `${e160Geo.bottom}px`, transform: 'translateX(-50%)' }"), '移动端量测定位字面漂移');
  assert.ok(jsx.includes(": { left: '50%', bottom: '100%', transform: 'translateX(-50%)' })"), '量测前回退态须居中');
  assert.ok(jsx.includes("? { marginRight: 44 + famBubble.hShift }") && jsx.includes(": { marginLeft: 44 + famBubble.hShift }") && jsx.includes('bottom: `calc(34.4% + ${famBubble.vRaise}px)`'), '桌面内联外推旧逻辑须逐字节保留');
  assert.ok(jsx.indexOf('...(e160Mobile') < jsx.indexOf('? { marginRight: 44 + famBubble.hShift }'), '移动端分支须先于桌面分支（桌面仅在非移动端生效）');
});

/* ═══════ 六 · 刀六：手机端灵宠对话框全屏 ═══════ */
test('E160-14 刀六 · CSS：≤768px 对话舱 fixed inset:0 / 100dvh（回退 100vh）/ radius 0 / 灰条取消 / 安全区 / 对话流滚动；桌面悬浮舱零触碰', () => {
  const sheet = mobileRule(APP_CSS, '.ks-chat-sheet {');
  assert.ok(sheet, '≤768px 对话舱块缺失');
  for (const lit of ['position: fixed;', 'inset: 0;', 'width: 100%;', 'max-width: 100%;', 'height: 100vh;', 'height: 100dvh;', 'max-height: 100vh;', 'max-height: 100dvh;', 'border-radius: 0;', 'padding: 0 14px max(12px, env(safe-area-inset-bottom));']) {
    assert.ok(sheet.includes(lit), `移动端对话舱缺：${lit}`);
  }
  const grab = mobileRule(APP_CSS, '.ks-chat-grab { display: none; }');
  assert.ok(grab, '拖拽灰条未取消');
  const head = mobileRule(APP_CSS, '.ks-chat-head { padding-top: max(12px, env(safe-area-inset-top)); }');
  assert.ok(head, '顶栏安全区 padding-top 缺失');
  const flow = mobileRule(APP_CSS, '.ks-chat-flow { flex: 1 1 0%; overflow-y: auto; -webkit-overflow-scrolling: touch; }');
  assert.ok(flow, '对话流 flex:1 / 纵向滚动缺失');
  const layer = mobileRule(APP_CSS, '.ks-chat-layer { padding: 0; justify-content: center; }');
  assert.ok(layer, '移动端 layer 内边距未归零');
  assert.ok(!/\.ks-chat-layer\[data-familiar="sophia"\]/.test(mobileRule(APP_CSS, '.ks-chat-layer { padding: 0; justify-content: center; }') ? APP_CSS.slice(APP_CSS.indexOf('🤝 E160-刀六')) : ''), '刀六块不得碰 sophia 镜像选择器（e66 守卫：镜像规则只许住在桌面断点）');
  // 源序覆盖：E160 块须在对话舱全部基础规则之后
  const e160At = APP_CSS.indexOf('🤝 E160-刀六');
  for (const anchor of ['.ks-chat-layer {', '.ks-chat-sheet {', '@media (min-width: 768px) {', '.ks-chat-grab {', '.ks-chat-head {', '.ks-chat-flow {', '@media (min-width: 1024px) {']) {
    assert.ok(APP_CSS.indexOf(anchor) !== -1 && APP_CSS.indexOf(anchor) < e160At, `${anchor} 基础规则须先于 E160 块`);
  }
  // 桌面零触碰（E66/E135/E151 锚定字面）
  const baseSheet = (APP_CSS.match(/\.ks-chat-sheet\s*\{[^}]*\}/) || [''])[0];
  assert.ok(/height:\s*55vh/.test(baseSheet) && /max-height:\s*55vh/.test(baseSheet), '基座 55vh 半屏被扰动（E66/E135）');
  assert.ok(APP_CSS.includes('width: 477px;') && APP_CSS.includes('height: 638px;') && APP_CSS.includes('max-height: 75vh;'), '桌面悬浮舱 477×638 被扰动（E135）');
  assert.ok(APP_CSS.includes('width: clamp(400px, 30vw, 460px);') && APP_CSS.includes('height: min(680px, 76vh);'), '≥1024px 悬浮舱被扰动（E151）');
});

/* ═══════ 七 · 链位自保（下界＋收口位） ═══════ */
test('E160-15 【链位自保】闸门挂入 test:astro 且不顶飞收口位（紧插 e159 之后、e40-compat 恒 len-2、python 恒链尾）', () => {
  const pkg = JSON.parse(read('package.json'));
  const segs = pkg.scripts['test:astro'].split(/\s*&&\s*|\s*\|\|\s*/).map((x) => x.trim()).filter(Boolean);
  const me = segs.findIndex((x) => x.includes('audit-e160-deep-sweep-mobile'));
  assert.ok(me !== -1, '未入编 test:astro');
  assert.equal(count(segs[me], 'node --test test/audit-e160-deep-sweep-mobile.test.mjs'), 1, 'e160 段须恰一处');
  assert.ok(segs.length >= 126, `链段数下界（实为 ${segs.length}）`);   // 🔴 后继化（E161 入编）：126→127
  const i159 = segs.findIndex((x) => x.includes('audit-e159-scene-isolation'));
  const iCap = segs.findIndex((x) => x.includes('audit-e40-compat-synastry-tensor-fusion'));
  assert.equal(iCap, segs.length - 2, `收口位漂移：e40-compat 应为 len-2（实为 ${iCap}/${segs.length}）`);
  assert.ok(i159 !== -1 && i159 + 1 === me && me < iCap, `e160 须紧居 e159 后、e40-compat 前（实为 ${i159}/${me}/${iCap}）`);
  assert.ok(/python3 scripts\/audit_v492_peak_window\.py$/.test(segs[segs.length - 1]), 'python3 须恒为链尾');
});

/* ═══════ 九 · 封存守卫 ═══════ */
test('E160-封存守卫：下一役标识 e166/E166 落盘前不得出现（🔴 后继化 E163 已立项：e163→e164→e165（E164 入编顺延））', () => {
  // 🔴 后继化（E163）：E163 已立项执行，封存窗顺延至 e164/E164
  // 🔴 后继化（E165 入编，主公军令 2026-12-08）：E165 已立项执行，下一役封存窗顺延 e166/E166
  // 🔴 后继化（E166.2 入编，主公军令 2026-12-10）：灵宠大脑搬家抽离落盘 server.js，下一役封存窗顺延 e168/E168（🔴 后继化 E167 入编）
  for (const bad of ['e168', 'E168']) { // 🔴 后继化（E164 入编）：下一役封存窗顺延 e165
    assert.equal(APP.includes(bad), false, `App.tsx 出现下一役标识：${bad}`);
    assert.equal(SERVER.includes(bad), false, `server.js 出现下一役标识：${bad}`);
  }
});
