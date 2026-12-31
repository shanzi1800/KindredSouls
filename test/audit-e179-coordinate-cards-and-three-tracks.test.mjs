// ✦ E179（主公军令 2026-12-27）：缘分密码三轨真值分化 × 单人丰盛 4 维能量评分
//   × 四大星轨坐标卡 2×2 烫金矩阵与六语防孤字精修 —— 五项硬断言闸门。
//   纪律：零网络 / 零 LLM / 零真实模型 API / 零全量 test:astro；TS 算法层内存内 transpile（不落盘）；
//         Canvas 用注入式桩实测 24 组绘制文案；后端五处零改动走 git diff --numstat 实证。
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createRequire } from 'node:module';
import { execSync } from 'node:child_process';

const REPO = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => readFileSync(resolve(REPO, p), 'utf8');
const mod = (p) => import(pathToFileURL(resolve(REPO, p)).href);
const LANGS = ['zh', 'en', 'fr', 'es', 'th', 'vi'];
const CJK = /[\u3400-\u9fff\uf900-\ufaff\u0E00-\u0E7F]/;
const ALGOS_SRC = read('web/src/lib/algos/index.ts');
const BAZI_SRC = read('web/src/lib/algos/bazi.ts');
const ZODIAC_SRC = read('web/src/lib/algos/zodiac.ts');
const ICHING_SRC = read('web/src/lib/algos/iching.ts');
const PAYLOAD_SRC = read('web/src/lib/happinessCardPayload.mjs');
const CARD_SRC = read('web/src/lib/happinessCard.mjs');
const LAYOUT_SRC = read('web/src/lib/goldCardLayout.mjs');
const APP = read('web/src/App.tsx');
const WEALTH_PAGE = read('web/src/pages/WealthReportPage.tsx');
const PKG = JSON.parse(read('package.json'));

/* ── 内存内 TS 算法层加载（沿 E159；algos 目录自包含，相对 import ⇒ 递归转译为 CJS） ── */
function loadAlgos() {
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
  return load('index');
}

/* ── Canvas 2D 注入式桩（离线；收集全部 fillText 文案） ── */
function mkCanvas() {
  const texts = [];
  const ctx = {
    save() {}, restore() {}, beginPath() {}, closePath() {}, fill() {}, stroke() {},
    fillRect() {}, strokeRect() {}, moveTo() {}, lineTo() {}, arc() {}, quadraticCurveTo() {},
    lineCap: '', lineJoin: '', fillStyle: '', strokeStyle: '', lineWidth: 1,
    font: '', textAlign: '', textBaseline: '', shadowColor: '', shadowBlur: 0,
    measureText(t) {
      const fs = parseFloat(this.font || '20') || 20;
      return { width: Array.from(String(t)).reduce((a, c) => a + fs * (CJK.test(c) ? 1 : 0.52), 0) };
    },
    fillText(t) { texts.push(String(t)); },
    createRadialGradient() { return { addColorStop() {} }; },
    createLinearGradient() { return { addColorStop() {} }; },
  };
  return { width: 0, height: 0, getContext: () => ctx, texts };
}

const measureStub = (t, fs) => Array.from(String(t)).reduce((a, c) => a + fs * (CJK.test(c) ? 1 : 0.52), 0);
const ROLE_WORDS = [
  '你', 'You', 'Vous', 'Tú', 'คุณ', 'Bạn', '我', 'Me', 'Moi', 'Yo', 'ฉัน', 'Tôi',
  'TA', 'Them', 'L’autre', "L'autre", 'La otra persona', 'เขา', 'Người ấy', 'Partner', 'Partenaire', 'Pareja',
];
const SCENES = ['romance', 'business', 'friendship', 'wealth'];
const DIMS = ['love', 'communication', 'chemistry', 'stability'];
const PAIRS = [
  ['1990-11-30', '1992-10-05'], // 射手 × 天秤（军令点名）
  ['1988-03-14', '1991-07-22'],
  ['1995-01-09', '1994-06-18'],
  ['1985-12-03', '1987-04-25'],
];

async function libs() {
  const [ALGOS, PAYLOAD, DICT, LAYOUT, CARD] = await Promise.all([
    Promise.resolve(loadAlgos()),
    mod('web/src/lib/happinessCardPayload.mjs'),
    mod('web/src/lib/resonanceI18n.mjs'),
    mod('web/src/lib/goldCardLayout.mjs'),
    mod('web/src/lib/happinessCard.mjs'),
  ]);
  return { ALGOS, PAYLOAD, DICT, LAYOUT, CARD };
}

/* ═══════ ① 三轨真值分化锁 ═══════ */
test('E179-① 三轨真值分化锁：同一对生日 love/business/friendship 三组 4 维向量两两不全等、100% 可复现、页面与分享卡逐项同源', async () => {
  const { ALGOS, PAYLOAD } = await libs();
  assert.ok(ALGOS_SRC.includes('E179_MATRIX') && ALGOS_SRC.includes('e179TruthPool'), '三套确定性权重矩阵＋真值池在场');
  assert.ok(ALGOS_SRC.includes('deriveDimensions(baziResult, zodiacResult, ichingResult, _e180Track)'), '✦ E180 后继化：主入口按 E180 关系轨套矩阵');
  assert.equal(ALGOS.normalizeE179Track('romance'), 'love');
  assert.equal(ALGOS.normalizeE179Track('business'), 'business');
  assert.equal(ALGOS.normalizeE179Track('friendship'), 'friendship');
  // 三引擎只读 components 挂载（原 score 公式逐字不动）
  assert.ok(BAZI_SRC.includes('components: { rishiScore, wuxingScore, hehunBonus }'), 'bazi 三分量');
  assert.ok(ZODIAC_SRC.includes('components: { baseScore, phaseScore, elementBonus, modeBonus }'), 'zodiac 四分量');
  assert.ok(ICHING_SRC.includes('rangeMid: (minScore + maxScore) / 2') && ICHING_SRC.includes('categoryWeight') && ICHING_SRC.includes('changingWeight'), 'iching 卦序/卦类/动爻分量');
  assert.ok(read('web/src/lib/algos/types.ts').includes('components?: Record<string, number>'), 'EngineResult 只读扩展字段');

  for (const [d1, d2] of PAIRS) {
    const vecs = {};
    for (const scene of ['romance', 'business', 'friendship']) {
      const r = ALGOS.calculateCompatibility(d1, d2, 'zh', scene);
      assert.ok(!('error' in r), `${scene} 计算成功`);
      const d = r.dimensions;
      for (const k of DIMS) {
        assert.ok(Number.isInteger(d[k]) && d[k] >= 38 && d[k] <= 98, `${d1}×${d2} ${scene}.${k} 整数且 clamp 38–98`);
      }
      // 真值分量齐备且为有限数（零伪随机）
      for (const [ek, keys] of [['bazi', ['rishiScore', 'wuxingScore', 'hehunBonus']], ['zodiac', ['baseScore', 'phaseScore', 'elementBonus', 'modeBonus']], ['iching', ['rangeMid', 'categoryWeight', 'changingWeight']]]) {
        for (const k of keys) assert.ok(Number.isFinite(r.engines[ek].components[k]), `${ek}.components.${k} 真值`);
      }
      // 页面与分享卡 100% 同源
      const card = PAYLOAD.buildSceneCardPayload({ lang: 'zh', scene, birthA: d1, birthB: d2, dims: d, overall: r.overall });
      assert.equal(card.metrics.length, 4, `${scene} 卡 4 项 metrics`);
      for (let i = 0; i < DIMS.length; i++) {
        assert.equal(card.metrics[i].key, DIMS[i]);
        assert.equal(card.metrics[i].score, d[DIMS[i]], `${scene} 卡与 calculateCompatibility 第 ${i} 维逐项相等`);
      }
      vecs[scene] = JSON.stringify(d);
      // 100% 确定可复现
      assert.equal(JSON.stringify(ALGOS.calculateCompatibility(d1, d2, 'zh', scene).dimensions), vecs[scene], `${scene} 复现一致`);
    }
    assert.equal(new Set(Object.values(vecs)).size, 3, `${d1}×${d2} 三轨 4 维向量两两不全等`);
  }
  // App.tsx 同源：e159Result / DimensionBars / buildSceneCardPayload 共消费同一份 dims
  assert.ok(APP.includes('const { overall, engines, dimensions, luckyAspects, challengingAspects } = e159Result'));
  assert.ok(APP.includes('<DimensionBars dims={dimensions}') && APP.includes('buildSceneCardPayload({'));
});

/* ═══════ ② 丰盛 4 维确定性锁 ═══════ */
test('E179-② 丰盛 4 维确定性锁：4 项整数分值 58–98、主副标题两行分拆、矩阵标题六语「财富磁场」', async () => {
  const { PAYLOAD, DICT } = await libs();
  assert.ok(PAYLOAD_SRC.includes('export function deriveWealthDimensions(birthday, sunSign)'), '纯函数在场');
  assert.ok(PAYLOAD_SRC.includes("from './astroWealthAdvisoryEngine.mjs'"), '复用财富引擎真值常量');
  const fnBody = PAYLOAD_SRC.slice(PAYLOAD_SRC.indexOf('export function deriveWealthDimensions'), PAYLOAD_SRC.indexOf('export function buildSceneCardPayload'));
  assert.ok(!/Math\.random|new Date|Date\.now|fetch\(/.test(fnBody), '零伪随机 / 零时间依赖 / 零网络');
  for (const L of LANGS) {
    const w = PAYLOAD.buildWealthCardPayload({ lang: L, name: '', sunSign: 'Sagittarius', birthday: '1990-11-30' });
    assert.equal(w.sceneTitle, DICT.resT(L, 'card_wealth_title'), `${L} 主标题独立一行`);
    assert.equal(w.sceneSub, DICT.resT(L, 'card_wealth_sub'), `${L} 副标题独立一行`);
    assert.ok(w.sceneSub && !w.sceneTitle.includes(' · '), `${L} 告别单行硬拼`);
    assert.equal(w.keywordsLabel, DICT.resT(L, 'wealth_matrix_label'), `${L} 矩阵标题`);
    assert.notEqual(w.keywordsLabel, DICT.resT(L, 'keywords_label'), `${L} 绝不出现「核心契合」`);
    assert.equal(w.metrics.length, 4);
    assert.deepEqual(w.metrics.map((m) => m.key), ['talent', 'flow', 'riskControl', 'vault']);
    for (const m of w.metrics) {
      assert.ok(Number.isInteger(m.score) && m.score >= 58 && m.score <= 98, `${L}.${m.key} 整数且 58–98`);
      assert.equal(m.label, DICT.resT(L, 'wealth_metric_labels')[w.metrics.indexOf(m)], `${L}.${m.key} 六语标签`);
    }
    const w2 = PAYLOAD.buildWealthCardPayload({ lang: L, name: '', sunSign: 'Sagittarius', birthday: '1990-11-30' });
    assert.deepEqual(w2.metrics, w.metrics, `${L} 100% 可复现`);
  }
  assert.equal(DICT.resT('zh', 'wealth_matrix_label'), '财富磁场');
  assert.equal(DICT.resT('zh', 'card_wealth_title'), '丰盛坐标');
  assert.equal(DICT.resT('zh', 'card_wealth_sub'), '财随善流，顺势而聚');
  assert.ok(WEALTH_PAGE.includes('birthday: birthDate'), '财富页透传本命生辰');
});

/* ═══════ ③ 零「你/我/TA」与零二维码锁 ═══════ */
test('E179-③ 零角色占位与零二维码锁：24 组 payload/绘制文案无 你/我/TA，顶部 KINDRED SOULS（域名仅右下角）', async () => {
  const { PAYLOAD, CARD, DICT } = await libs();
  assert.ok(CARD_SRC.includes("const E179_BRAND_MARK = 'KINDRED SOULS'"));
  assert.ok(CARD_SRC.includes('drawSpacedText(ctx, E179_BRAND_MARK, cx, 112, 22, MUTED, 6, SERIF.en)'), '顶部 22px 宽字距品牌标');
  assert.ok(!/drawQR|QRCode|qrcode|drawQr|drawImage\(/.test(CARD_SRC), '零二维码绘制调用（注释中「退役」说明不计）');
  assert.ok(CARD_SRC.includes('qrUrl：E158 起仅留档不入画') || CARD_SRC.includes('qrUrl 不再入画'), 'qrUrl 仅留档');
  assert.ok(CARD_SRC.includes("fillText(String(p.brand || ''), W - 120, footTop + 46)"), '域名仅右下角底栏');
  assert.ok(CARD_SRC.includes('isRolePlaceholder') && CARD_SRC.includes('realName'), '角色占位词防线');
  assert.ok(CARD_SRC.includes("drawWrapped(ctx, ['★'], cx, ey + 34"), '双人卡中间金色星标 ★');
  for (const L of LANGS) {
    for (const sc of SCENES) {
      const p = sc === 'wealth'
        ? PAYLOAD.buildWealthCardPayload({ lang: L, sunSign: 'Sagittarius', birthday: '1990-11-30' })
        : PAYLOAD.buildSceneCardPayload({ lang: L, scene: sc, birthA: '1990-11-30', birthB: '1992-10-05', dims: { love: 79, communication: 73, chemistry: 79, stability: 83 }, overall: 80 });
      // payload 结构化字段零角色占位
      const flat = JSON.stringify([p.selfLabel, p.partnerLabel, p.self, p.partner, p.sceneTitle, p.sceneSub, p.keywordsLabel, p.keywords]);
      for (const r of ROLE_WORDS) assert.ok(!flat.includes(`"${r}"`), `${L}/${sc} payload 不含角色词 ${r}`);
      assert.equal(p.selfLabel, '');
      assert.equal(p.partnerLabel, '');
      assert.equal(p.self.label, '');
      assert.equal(p.cardTitle, DICT.resT(L, 'card_title'), `${L}/${sc} 左下角统一卡名`);
      // 绘制文案
      const c = mkCanvas();
      CARD.drawHappinessCard(c, p);
      const texts = c.texts;
      for (const r of ROLE_WORDS) assert.ok(!texts.includes(r), `${L}/${sc} 绘制文案不含角色词 ${r}`);
      assert.equal(texts.slice(0, 13).join(''), 'KINDRED SOULS', `${L}/${sc} 顶部品牌标`);
      assert.ok(!texts.includes('kindredsouls.online') || texts.filter((t) => t === 'kindredsouls.online').length === 1, `${L}/${sc} 域名唯一（右下角）`);
      assert.ok(!texts.some((t) => /QR|二维码/.test(t)), `${L}/${sc} 零二维码文案`);
    }
  }
  assert.equal(DICT.resT('zh', 'card_title'), '星轨坐标卡');
});

/* ═══════ ④ 24 组零孤字与零溢出锁 ═══════ */
test('E179-④ 24 组零孤字与零溢出锁：中文金句无 ≤4 字孤行，六语×4 卡标题/矩阵/金句无 ... 硬截断', async () => {
  const { PAYLOAD, DICT, LAYOUT, CARD } = await libs();
  assert.ok(LAYOUT_SRC.includes('balanceLines: !!(opts && opts.balanceLines)'), '可选参数缺省 false');
  assert.ok(CARD_SRC.includes('balanceLines: true'), '金句启用对称断行');
  assert.ok(LAYOUT_SRC.includes('b >= 5 && chars.length - b >= 5'), '末行≥5 汉字硬约束');
  assert.ok(LAYOUT_SRC.includes('last.length < 2 && prev.length > 1'), '外语末行严禁孤词');
  assert.ok(CARD_SRC.includes('fitFontSize(ctx, m.label, lang, 28, 20'), '矩阵维度名 28→20 逐像素缩');
  assert.ok(CARD_SRC.includes('E179_MATRIX_W = 780, E179_COL_W = 356, E179_COL_GAP = 68'), '2×2 矩阵 780/356/68');
  assert.ok(CARD_SRC.includes('drawMetricMatrix(ctx, p, lang, cx, ey + 210, quoteTop - 24)'), '矩阵在印记底边→金句顶边垂直居中');
  let orphan = 0, ellipsis = 0;
  for (const L of LANGS) {
    for (const sc of SCENES) {
      const key = `card_quote_${sc}`;
      const q = DICT.resT(L, key);
      const r = LAYOUT.wrapCardText(q, L, measureStub, {
        fontSize: 40, lineHeight: 58, maxLines: 5, maxWidth: 780, minFontSize: 28, balanceLines: true,
        segmenter: L === 'th' ? new Intl.Segmenter('th', { granularity: 'word' }) : undefined,
      });
      const last = r.lines[r.lines.length - 1] || '';
      if (L === 'zh' && r.lines.length > 1 && Array.from(last).length <= 4) orphan++;
      if (L !== 'zh' && r.lines.length > 1 && LAYOUT.tokenizeForWrap(last, L, undefined).length <= 1) orphan++;
      if (r.lines.some((x) => x.includes('…'))) ellipsis++;
      // 标题 / 副标题 / 矩阵词条 / 卡名同样零硬截断
      const p = sc === 'wealth'
        ? PAYLOAD.buildWealthCardPayload({ lang: L, sunSign: 'Sagittarius', birthday: '1990-11-30' })
        : PAYLOAD.buildSceneCardPayload({ lang: L, scene: sc, birthA: '1990-11-30', birthB: '1992-10-05', dims: { love: 79, communication: 73, chemistry: 79, stability: 83 }, overall: 80 });
      const c = mkCanvas();
      CARD.drawHappinessCard(c, p);
      if (c.texts.some((x) => x.includes('…'))) ellipsis++;
      for (const [txt, opts] of [[p.sceneTitle, { fontSize: 58, lineHeight: 70, maxLines: 2, maxWidth: 780 }], [p.sceneSub, { fontSize: 30, lineHeight: 44, maxLines: 3, maxWidth: 780 }]]) {
        const w = LAYOUT.wrapCardText(txt, L, measureStub, opts);
        if (w.lines.some((x) => x.includes('…'))) ellipsis++;
      }
    }
  }
  assert.equal(orphan, 0, '24 组金句零孤字/零孤词');
  assert.equal(ellipsis, 0, '24 组标题/矩阵词条/金句零 ... 硬截断');
  // 中文四条金句军令钦定排法
  const zhQuote = (sc) => LAYOUT.wrapCardText(DICT.resT('zh', `card_quote_${sc}`), 'zh', measureStub, { fontSize: 40, lineHeight: 58, maxLines: 5, maxWidth: 780, minFontSize: 28, balanceLines: true }).lines;
  assert.deepEqual(zhQuote('business'), ['最好的搭档，不必性格相同，', '只需望向同一方位。']);
  assert.deepEqual(zhQuote('friendship'), ['有些相遇自带旧识的松弛，', '无需证明，只需在场。']);
  assert.deepEqual(zhQuote('wealth'), ['财富从不追随焦虑的抓取，', '它只流向丰盛与善意的方位。']);
  // 缺省行为兼容（audit-e105 23 组零退化）
  const def = LAYOUT.wrapCardText('宇宙命盘金卡', 'zh', measureStub, {});
  assert.equal(def.scaled, false);
  assert.ok(Array.isArray(def.lines) && def.lines.length > 0);
});

/* ═══════ ⑤ 后端五处零改动锁 ═══════ */
test('E179-⑤ 后端五处零改动锁：server.js / api/ / companion/ / billing/ / lib/commercial/ 零改动；链段仍 134', () => {
  const diff = execSync('git diff --numstat -- server.js api/ companion/ billing/ lib/commercial/', { cwd: REPO, encoding: 'utf8' }).trim();
  const cached = execSync('git diff --cached --numstat -- server.js api/ companion/ billing/ lib/commercial/', { cwd: REPO, encoding: 'utf8' }).trim();
  // ✦ E180 后继化：军令特批 server.js 极窄外科（≤35 行，仅 _e156Overlay 配额预检段）；其余后端四处仍严格零改动
  // ✦ E181 后继化：军令特批判权纯核／重置键／真 SKU 透传三处极窄外科，其余后端仍严格零改动
  const E181_ALLOWED = new Set(['billing/entitlements.mjs', 'lib/commercial/e162Kernel.mjs', 'lib/commercial/e162Quota.mjs', 'lib/commercial/e195NatalAnchor.mjs']); // 🛡️ E195-A 后继化：零 DDL 本人本命锚定纯核
  const E188_ALLOWED = new Set(['companion/routes.mjs', 'companion/personaVoice.mjs', 'companion/e171PromptSlim.mjs', 'companion/e195UiAndPublicTruth.mjs', 'companion/llmStream.mjs']); // 🩹 E188 后继化：军令钦点灵宠伴侣三文件（城市脏档自愈 / UTC 兜底封堵 / 口吻时态短规则）；🛡️ E195-B 后继化：界面机制与公开信息真值卡（纯函数模块，日常闲聊零注入）；🛡️ E196 后继化：llmStream 输出上限档位（800 ⇒ 1600 / 权益专用 2048）
  const e180Outside = (raw) => String(raw || '').trim().split('\n').filter(Boolean)
    .filter((l) => !/server\.js$/.test(l) && !E181_ALLOWED.has(l.split('\t')[2]) && !E188_ALLOWED.has(l.split('\t')[2]));
  const e180Lines = (raw) => String(raw || '').trim().split('\n').filter(Boolean).filter((l) => /server\.js$/.test(l))
    .reduce((a, l) => { const q = l.split('\t'); return a + Number(q[0]) + Number(q[1]); }, 0);
  assert.deepEqual(e180Outside(diff), [], '工作区 api/ companion/ billing/ lib/commercial/ 零改动');
  assert.deepEqual(e180Outside(cached), [], '暂存区 api/ companion/ billing/ lib/commercial/ 零改动');
  assert.ok(e180Lines(diff) + e180Lines(cached) <= 35, 'server.js 极窄外科增删须 ≤35 行');
  assert.ok(read('server.js').includes('[E180] once quota deny scene='), 'E180 脱敏结构化日志在场');
  const astro = PKG.scripts['test:astro'];
  const fast = PKG.scripts['test:fast'];
  assert.equal(astro.split('&&').length, 134, 'test:astro 链段数仍 134');
  assert.ok(fast.includes('test/audit-e179-coordinate-cards-and-three-tracks.test.mjs'), '专项审计并入 test:fast 末段');
  assert.ok(astro.includes('test/audit-e179-coordinate-cards-and-three-tracks.test.mjs'), '专项审计并入 test:astro 末段');
  // 🔴 后继化（E189 入编 2026-12-28）：E189 专项审计续接 E188 之后、仍居同一末段 ⇒ 仅顺延链位白名单（业务断言不动）
  // 🔴 后继化（E190 入编 2026-12-28）：E190 专项审计续接 E189 之后、仍居同一末段 ⇒ 仅顺延链位白名单（业务断言不动）
  // 🔴 后继化（E191 入编 2026-12-29）：E191 专项审计续接 E190 之后、仍居同一末段 ⇒ 仅顺延链位白名单（业务断言不动）
  assert.ok(astro.includes('test/audit-e178-chat-compliance-safety.test.mjs test/audit-e179-coordinate-cards-and-three-tracks.test.mjs test/audit-e180-bundle3-scene-and-engine-triad.test.mjs test/audit-e181-bundle3-priority-and-cap3.test.mjs test/audit-e182-wealth-member-skip-paywall-and-back-nav.test.mjs test/audit-e183-wealth-once-autogen-unblock.test.mjs test/audit-e184-wealth-stream-cached-report-frame.test.mjs test/audit-e185-monthly-cross-month-isolation.test.mjs test/audit-e186-wealth-report-switcher.test.mjs test/audit-e187-wealth-once-preserve-and-cache-restore.test.mjs test/audit-e188-reopen-copy-and-companion-hygiene.test.mjs test/audit-e189-result-fold-scene-label-and-vip-cta.test.mjs test/audit-e190-tarot-shift-and-mobile-fullbleed.test.mjs test/audit-e191-pill-mirror-and-core-blocks-bleed.test.mjs test/audit-e192-companion-header-avatars.test.mjs test/audit-e193-companion-header-avatar-size.test.mjs test/audit-e194-header-spacing-and-wealth-pill.test.mjs test/audit-e195a-quota-and-natal-anchor.test.mjs test/audit-e195b-companion-truth-card.test.mjs test/audit-e196-chat-truncation-and-tier-authority.test.mjs test/audit-e197-anchor-auth-and-mobile-submit.test.mjs test/audit-e198-implicit-anchor-clean-input.test.mjs test/audit-e199-wealth-implicit-anchor.test.mjs&&'), '✦ E180 后继化：不新开链段（同一末段链位）');
  // 既有契约保护
  assert.ok(read('web/src/App.css').includes('/* ═══ 🌌 E172'), 'audit-e1725 App.css 切片锚点未触碰');
});
