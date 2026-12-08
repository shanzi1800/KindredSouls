// 🤝 E161（主公军令 2026-12-02）【E161 体验收官与支付回跳排雷军令】闸门 ——
//   刀一：切场景原子持久化（URL ?scene= 为回跳第一真理）＋场景版本号防旧回包覆盖 ＋ 解锁态直读存储（P0 根治）
//   刀二：支付回跳「零点击自动生成」状态机（/result 三场景＋财富页＋今日塔罗）：已付费未成稿自动生成＋平滑滚动＋暗奢加载态；阻塞前置按钮退役
//   刀三：前端单飞锁（useRef＋复合键）＋ 后端同键并发单飞 ＋ 定稿本地归档（刷新零请求秒开）
//   刀四：详盘第三卡外层标题恢复「易经智慧」；情爱 64 卦校准语系（零「凶。」零恐吓字眼）六语；情爱爻位指引升格
//   刀五：failed 态（仅非 2xx/断网/超时）⇒ 温和提示＋重试键；auto_gen_* 六语字典军令逐字
//   零网络 / 零 LLM / 零子进程；真页验收见 scripts/e161-verify.mjs。

import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createRequire } from 'node:module';

const REPO = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => readFileSync(resolve(REPO, p), 'utf8');
const mod = (p) => import(pathToFileURL(resolve(REPO, p)).href);

const SERVER = read('server.js');
const APP = read('web/src/App.tsx');
const TAROT = read('web/src/components/TarotDailyCard.tsx');
const WEALTH = read('web/src/pages/WealthReportPage.tsx');
const PKG = read('package.json');
const ICH = read('web/src/lib/algos/iching.ts');
const LANGS = ['zh', 'en', 'fr', 'es', 'th', 'vi'];
const AG = await mod('web/src/lib/autoGenI18n.mjs');
const CJK = /[\u3400-\u9fff]/;

/* ── 内存内 TS 算法层加载（沿 E160：algos 目录自包含，相对 import ⇒ 递归转译为 CJS） ── */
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
const count = (src, s) => src.split(s).length - 1;

/* ═══════ 一 · 刀一：切场景原子持久化 ＋ 恢复链版本号 ＋ 解锁态直读 ═══════ */
test('E161-1 刀一 · URL ?scene= 为回跳第一真理 ＋ 场景版本号丢弃旧回包 ＋ 解锁态每轮直读存储（P0 根治）', () => {
  for (const must of [
    'function e161SyncSceneUrl(scene: string)',
    'function e161SceneFromUrl(): string | null',
    'u.searchParams.set(\'scene\', normalizePairScene(scene));',
    'const e161SceneVerRef = React.useRef(0);',
    'e161SyncSceneUrl(e156Scene);',
    'e161SceneVerRef.current += 1;',
    'const fromUrl = e161SceneFromUrl();',
    'return fromUrl || e156BaseScene;',
    'const _e161Ver = e161SceneVerRef.current;',
    'if (_e161Ver !== e161SceneVerRef.current) return e161CheckPaidRef.current ? e161CheckPaidRef.current(_token) : undefined;',
    'return sessionSceneUnlocked(sessionStorage, e156Scene); } catch { return false; } })();',
    "if (_gPlan === 'compatibility_once' || E162_SESSION_SKUS.includes(_gPlan)) markSessionSceneUnlocked(sessionStorage, readPurchaseScene(sessionStorage) || e156SceneOfSavedResult());",   // 🔴 后继化 E162.5：onGranted 改按收银台回传的实际模拟档位 _gPlan 判   // 🔴 后继化 E162-刀一：三场景包/月卡/VIP 付讫同落场景解锁键
  ]) assert.ok(APP.includes(must), `App.tsx 缺锚：${must}`);
  // 解锁态不得再走 memo 缓存（memo 依赖值不变 ⇒ 不重算 ⇒ 付费墙常驻＝P0 根因）
  const i = APP.indexOf('const sessionUnlocked = (');
  assert.ok(i > 0, '解锁态直读声明缺失');
  const seg = APP.slice(i, i + 400);
  assert.equal(seg.includes('useMemo'), false, '解锁态仍走 useMemo（P0 复发）');
  // 场景切换效应内：persist → URL 同步 → 版本号递增，三者同序原子
  const a = APP.indexOf('e159PersistScene(e156Scene);');
  const b = APP.indexOf('e161SyncSceneUrl(e156Scene);');
  const c = APP.indexOf('e161SceneVerRef.current += 1;');
  assert.ok(a > 0 && b > a && c > b && c - a < 600, 'persist→URL→版本号 原子序漂移');
});

/* ═══════ 二 · 刀二/刀五：零点击自动生成状态机 ＋ failed 态 ＋ 六语字典 ═══════ */
test('E161-2 刀二/刀五 · 已付费未成稿零点击自动生成＋平滑滚动；阻塞前置按钮退役；failed 态温和提示＋重试键（/result＋财富＋塔罗）', () => {
  // 已付费定稿优先本地归档（零请求），否则自动触发——E159 自动效应
  const k = APP.indexOf("e159AutoRef.current = e156Scene;");
  assert.ok(k > 0 && APP.slice(k, k + 160).includes('if (e161RestoreOnce()) return;'), '自动效应未接归档回填');
  for (const must of [
    "el.scrollIntoView({ behavior: 'smooth', block: 'start' });",
    'data-testid="e161-autogen-loading"',
    "{autoGenT(lang, 'auto_gen_resonance')}",
    'data-testid="e161-autogen-failed"',
    "{autoGenT(lang, 'auto_gen_error_hint')}",
    'data-testid="e161-autogen-retry"',
    "{autoGenT(lang, 'auto_gen_retry_btn')}",
    "{sessionUnlocked && !insight && !loading && error && (",
    'data-testid="e161-report-failed"',
    'data-testid="e161-report-retry"',
    "setE161ReportFailed(type);",
    "{reportText && !e161ReportFailed && (",
  ]) assert.ok(APP.includes(must), `App.tsx 缺锚：${must}`);
  // 阻塞的「生成 AI 洞察」前置按钮退役：非 failed 态零按钮（旧字面零渲染消费）
  assert.equal(APP.includes('{TXT.genBtn[lang] || TXT.genBtn.en}'), false, '旧「生成 AI 洞察」按钮仍在渲染');
  assert.equal(count(APP, "{sessionUnlocked && !insight && !loading && error && ("), 2, 'failed 态门控须恰两处（提示＋重试键）');
  assert.ok(APP.includes("sessionStorage.removeItem('ks_e161_once_archive');"), '新测算须清本地归档');
  // 塔罗：付讫回跳零点击加载文案
  for (const must of ["import { autoGenT } from '../lib/autoGenI18n.mjs';", 'data-testid="e161-tarot-loading"', "{autoGenT(lang, 'auto_gen_tarot')}"]) assert.ok(TAROT.includes(must), `TarotDailyCard 缺锚：${must}`);
  assert.equal(TAROT.includes('L_LOADING['), false, '塔罗旧加载字典未退役（双源）');
  // 财富页：自动生成加载文案＋failed 提示＋按钮仅 failed 态
  for (const must of ["import { autoGenT } from '../lib/autoGenI18n.mjs';", 'data-testid="e161-wealth-loading"', "{autoGenT(currentLang, 'auto_gen_wealth')}", 'data-testid="e161-wealth-failed"', "{autoGenT(currentLang, 'auto_gen_error_hint')}", 'data-testid="e161-wealth-retry"', "{autoGenT(currentLang, 'auto_gen_retry_btn')}", '{isUnlocked && !!e161WealthFailed && !reportData?.insight', "setE161WealthFailed(type);", "setE161WealthFailed('');"]) assert.ok(WEALTH.includes(must), `WealthReportPage 缺锚：${must}`);
  assert.equal(WEALTH.includes("{t('wealthReport.generateAI')}"), false, '财富页旧「生成 AI 洞察」标签仍在');
  // 六语字典：5 键 × 6 语全非空；泰语行 overflow-wrap 由消费方内联（anywhere）
  assert.equal(AG.autoGenDictComplete(), true, 'auto_gen_* 字典不完备');
  assert.deepEqual([...AG.AUTO_GEN_KEYS], ['auto_gen_wealth', 'auto_gen_resonance', 'auto_gen_tarot', 'auto_gen_retry_btn', 'auto_gen_error_hint']);
  assert.equal(AG.autoGenT('zh', 'auto_gen_resonance'), '正在校准你们的专属关系坐标…');
  assert.equal(AG.autoGenT('zh', 'auto_gen_retry_btn'), '重新校准并生成报告');
  assert.equal(AG.autoGenT('zh', 'auto_gen_error_hint'), '星历连线短暂波动，已确认付费权益有效，请点击重试。');
  assert.equal(AG.autoGenT('xx', 'auto_gen_wealth'), AG.autoGenT('en', 'auto_gen_wealth'), '非法语种须英文兜底');
  for (const k of AG.AUTO_GEN_KEYS) {
    assert.equal(/[\u4e00-\u9fff]/.test(AG.autoGenT('en', k)), false, `${k} en 行含汉字`);
    assert.equal(/[\u4e00-\u9fff]/.test(AG.autoGenT('th', k)) || /[\u4e00-\u9fff]/.test(AG.autoGenT('vi', k)), false, `${k} th/vi 行含汉字`);
  }
});

/* ═══════ 三 · 刀三：前端单飞锁 ＋ 后端同键并发单飞 ＋ 本地归档 ═══════ */
test('E161-3 刀三 · 前端复合键单飞锁＋定稿归档；后端同键在途仅生成一次（VM 行为验证：等待逐字复用／失败放行／永不悬挂）', async () => {
  for (const must of [
    'const e161InflightRef = useRef(\'\');',
    'const e161DupCountRef = useRef(0);',
    'const _e161Key = e161OnceKey(d1, d2, t1, t2, lang, e156Scene) + \'|once\';',
    'if (insightLockRef.current) {',
    'e161DupCountRef.current += e161InflightRef.current === _e161Key ? 1 : 0;',
    "e161WriteOnce(_e161Key.slice(0, -5), String(data.insight), String(data.tarotLine || tarot.meaning || ''));",
    "e161InflightRef.current = ''; // 🤝 E161-刀三：单飞锁释放（失败态点重试 ⇒ 重新发起）",
    "const E161_ONCE_ARCHIVE_KEY = 'ks_e161_once_archive';",
    'function e161OnceKey(',
  ]) assert.ok(APP.includes(must), `App.tsx 缺锚：${must}`);
  // 归档回填须复算确定性牌面（与 triggerInsight 同源）且塔罗档同步
  const r = APP.slice(APP.indexOf('const e161RestoreOnce = (): boolean => {'), APP.indexOf('const e161RestoreOnce = (): boolean => {') + 1200);
  assert.ok(r.includes("getTarot(d1, d2, lang, 'insight', e156Scene)"), '归档回填塔罗非确定性重算');
  assert.ok(r.includes('markRecentReport('), '归档回填未同步「最近解锁报告」凭证');
  // 防黑屏：零 window.open（代码行；注释行不计）——回跳只清临时参数
  assert.equal(APP.split('\n').filter((l) => l.includes('window.open(') && !l.trim().startsWith('//')).length, 0, 'App.tsx 代码行不得出现 window.open');
  // 后端单飞原语：VM 抽取（纯逻辑，零网络）
  const from = SERVER.indexOf('const _e161OnceInflight = new Map();');
  const to = SERVER.indexOf('// 🤝 E160-刀四（主公军令 2026-11-29）：$4.99 单次深报（三场景）出生时空 DATA LOCK');
  assert.ok(from > 0 && to > from, '后端单飞原语块缺失');
  const block = SERVER.slice(from, to);
  const { join, wait, size } = new Function(`${block}\nreturn { join: e161OnceFlightJoin, wait: e161OnceFlightWait, size: () => _e161OnceInflight.size };`)();
  assert.equal(await wait('k0', 50), null, '无在途 ⇒ wait 返回 null');
  // ① 成稿广播：等待方逐字复用
  const f1 = join('k1');
  assert.equal(size(), 1, 'join 后在途表须有登记');
  const w1 = wait('k1', 500);
  f1.done('定稿全文'.repeat(40));
  assert.equal(await w1, '定稿全文'.repeat(40), '等待方未逐字复用首发结果');
  await new Promise((r) => setTimeout(r, 5));
  assert.equal(size(), 0, '成稿后在途登记须清除');
  // ② 失败放行：等待方得 null 自行生成
  const f2 = join('k2');
  const w2 = wait('k2', 500);
  f2.fail(new Error('x'));
  assert.equal(await w2, null, '首发失败须放行等待方');
  await new Promise((r) => setTimeout(r, 5));
  assert.equal(size(), 0);
  // ③ 超时放行：首发悬挂 ⇒ 等待方超时得 null（永不悬挂）
  join('k3');
  assert.equal(await wait('k3', 30), null, '首发悬挂须超时放行');
  // 后端两条 once 路径均接单飞
  assert.equal(count(SERVER, 'e161OnceFlightJoin('), 3 + 1, '单飞 join 调用须三处（商道/挚友＋情爱四章节＋旧情爱兜底）');   // 🔴 后继化（E161.5）：情爱四章节管线接入单飞 +1
  assert.equal(count(SERVER, 'await e161OnceFlightWait('), 3, '单飞 wait 调用须三处');   // 🔴 后继化（E161.5）：情爱四章节管线接入单飞 +1
  assert.ok(SERVER.includes('if (_e161Flight) _e161Flight.done(insight);'), '情爱成稿未广播');
  assert.ok(SERVER.includes('_e161Flight.done(_e156Text);'), '商道/挚友成稿未广播');
  assert.ok(count(SERVER, '_e161Flight.fail(') >= 4, '失败分支放行不足（情爱×2＋商道/挚友×2＋catch）');
});

/* ═══════ 四 · 刀四：易经外标题「易经智慧」＋ 情爱 64 卦校准语系 ＋ 爻位升格 ═══════ */
test('E161-4 刀四 · 详盘第三卡外层标题六语「易经智慧」；情爱 64 卦六语零「凶。」零恐吓字眼，开场等级与卦象等级同调；爻位指引升格', () => {
  // 外层标题：与 bazi/zodiac 同源 t('result.engines.iching')；内层【…解读】保留（不再重复）
  assert.ok(APP.includes("{ key: 'iching', label: t('result.engines.iching'), e: engines.iching }"), '外层标题未恢复易经智慧');
  assert.ok(ICH.includes("relation:     { zh:'【姻缘解读】'"), '内层【姻缘解读】丢失');
  assert.ok(ICH.includes("romanceHexReading(hexNum, lang) || getHexField(hex, 'relationshipMeaning', lang)"), '情爱未接校准词典');
  assert.ok(ICH.includes("romanceHexLineReading(changingLine, lang) || D_LABEL.changing[lang]"), '情爱爻位未升格');
  const load = makeLoader();
  const R = load('sceneHexRomance');
  const A = load('index');
  assert.equal(R.romanceHexDigestComplete(), true, '64 卦 × 6 语不完备');
  assert.equal(R.romanceHexLineComplete(), true, '爻位 6 × 6 语不完备');
  assert.deepEqual(R.romanceHexForbiddenHits(), [], '情爱校准语系命中恐吓字眼');
  // 非中文行零汉字（六语纯净）
  for (const n of [1, 7, 12, 23, 29, 36, 47, 54, 64]) for (const l of ['en', 'fr', 'es', 'th', 'vi']) assert.equal(CJK.test(R.romanceHexReading(n, l)), false, `${n}/${l} 含汉字`);
  for (let n = 1; n <= 6; n++) for (const l of ['en', 'fr', 'es', 'th', 'vi']) assert.equal(CJK.test(R.romanceHexLineReading(n, l)), false, `爻位 ${n}/${l} 含汉字`);
  // 全 64 卦实跑六语：旧「凶。」/恐吓字眼零残留；旧泛泛模板句零残留；开场等级 = 等级行
  const cats = [...ICH.matchAll(/category:\s*["']([^"']+)["']/g)].map((m) => m[1]).slice(1);
  const OP = { '上上之象': '大吉', '吉象': '吉', '中和之象': '中', '需静养之象': '小凶', '待变之象': '待变' };
  const seen = new Map();
  for (let i = 0; i < 60000 && seen.size < 64; i++) {
    const d = new Date(Date.UTC(1940, 0, 1) + i * 86400000);
    const d2 = new Date(Date.UTC(1975, 0, 1) + i * 7 * 86400000);
    const p1 = { year: d.getUTCFullYear(), month: d.getUTCMonth() + 1, day: d.getUTCDate() };
    const p2 = { year: d2.getUTCFullYear(), month: d2.getUTCMonth() + 1, day: d2.getUTCDate() };
    for (const lang of LANGS) {
      const r = A.calculateCompatibility(p1Iso(p1), p2Iso(p2), lang, 'romance');
      const det = r.engines.iching.detail;
      const n = +r.engines.iching.meta.find((x) => x.startsWith('HEXAGRAM_')).slice('HEXAGRAM_'.length);
      assert.equal(/凶。|大凶|背叛|欺骗|痛苦|两败俱伤|桃花劫|小人|同床异梦/.test(det), false, `${lang} 第${n}卦残留恐吓字眼`);
      assert.equal(det.includes('第1爻为动爻，显示关系中存在变化的契机') || /Line \d is changing — indicates a turning point/.test(det), false, `${lang} 第${n}卦仍用旧泛泛模板句`);
      if (lang === 'zh') assert.ok(det.includes('【姻缘解读】'), `${lang} 第${n}卦缺内层标题`);
      if (lang === 'zh') {
        const rel = det.split('【姻缘解读】')[1].split('\n')[1];
        const op = Object.keys(OP).find((kk) => rel.startsWith(kk + '。'));
        assert.ok(op, `第${n}卦开场非等级词：${rel.slice(0, 12)}`);
        assert.equal(OP[op], cats[n - 1], `第${n}卦开场等级(${op}) ≠ 卦象等级(${cats[n - 1]}) rel=${rel.slice(0, 30)}`);
        seen.set(n, true);
      }
    }
  }
  assert.equal(seen.size, 64, '64 卦未全覆盖');
});
const p1Iso = (p) => `${p.year}-${String(p.month).padStart(2, '0')}-${String(p.day).padStart(2, '0')}`;
const p2Iso = p1Iso;

/* ═══════ 五 · 门禁与入编 ═══════ */
test('E161-5 闸门接线：test:astro 含本闸门（127 段）＋入编位（e160 后、e40 前）＋真页验收脚本在场', () => {
  const segs = PKG.split('"test:astro":')[1].split('"test:')[0].split('&&').map((s) => s.trim()).filter(Boolean);
  assert.equal(segs.length, 134, `军规链段数须为 127（E161 入编后 126→127；实为 ${segs.length}）`);   // 🔴 后继化（E162 入编）：128→129   // 🔴 后继化（E162.5 入编）：129→130   // 🔴 后继化（E163 入编）：130→131   // 🔴 后继化（E163.5 入编）：131→132   // 🔴 后继化（E164 入编）：132→133   // 🔴 后继化（E165 入编，主公军令 2026-12-08）：全链 133→134（e165 居 audit-e164 后、audit-e40 前）
  const i = segs.findIndex((s) => s.includes('audit-e161-'));
  assert.ok(i > 0, '本闸门未入编');
  assert.ok(segs[i - 1].includes('audit-e160-'), '本闸门须插在 e160 之后');
  assert.ok(segs[i + 1].includes('audit-e1615-') && segs[i + 2].includes('audit-e162-') && segs[i + 3].includes('audit-e1625-') && segs[i + 4].includes('audit-e163-') && segs[i + 5].includes('audit-e1635-') && segs[i + 6].includes('audit-e164-') && segs[i + 7].includes('audit-e165-') && segs[i + 8].includes('audit-e40-'), '本闸门须插在 e40 之前（E161.5/E162/E162.5/E163/E163.5 入编后继化：后继依次为 e1615、e162、e1625、e163、e1635、e40）');   // 🔴 后继化（E163.5 入编）：e40 顺移至 i+6   // 🔴 后继化（E162.5 入编）   // 🔴 后继化（E161.5 入编）// 🔴 后继化（E162 入编）
  assert.equal(segs[i].includes('audit-e161-autogen-scene-pay.test.mjs'), true);
  assert.ok(read('scripts/e161-verify.mjs').includes('E161'), '真页验收脚本缺失');
});
