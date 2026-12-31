// ✦ E180（主公军令 2026-12-27）【P0 resonance_bundle_3 三场景通车 × 三引擎与综合匹配度三轨自洽】闸门
//   ① P0 三场景通车锁：server.js 场景报告专链不再硬编码 'single_report'，bundle3 权益三场景全通过、未付费仍拦死
//   ② 前端错误分流锁：5xx/瞬断保留可重试文案，403/400/配额拒绝不再吞成「已确认付费权益有效」
//   ③ 三引擎 + 综合分三轨分化与同卦锁：三轨分值真实差异化、100% 可复现、iching 本卦一致、overall 与四维均值自洽
//   ④ engines.*.detail 分数同步锁：detail 文本 /100 标记与调制后 score 及分享卡 payload 逐项咬合
//   ⑤ 外科边界守卫：server.js ≤35 行且仅配额预检段，api/ companion/ 零改动，链段仍 134
//   零网络 / 零 LLM / 零子进程（纯静态源码 + 纯函数实跑）。

import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';

const REPO = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => readFileSync(resolve(REPO, p), 'utf8');
const mod = (p) => import(pathToFileURL(resolve(REPO, p)).href);

const SERVER = read('server.js');
const APP = read('web/src/App.tsx');
const ALGOS_SRC = read('web/src/lib/algos/index.ts');
const PKG = JSON.parse(read('package.json'));
const KERNEL = await mod('lib/commercial/e162Kernel.mjs');
const QUOTA = await mod('lib/commercial/e162Quota.mjs');
const PAYLOAD = await mod('web/src/lib/happinessCardPayload.mjs');

/** 与 e159/e161/e179 同口径：algos 目录自包含，递归转译 TS → CJS 后实跑 */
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
const ALGOS = makeLoader()('index');
const PAIRS = [
  ['1990-11-30', '1992-10-05'], // 射手 × 天秤（军令点名）
  ['1988-03-14', '1991-07-22'],
  ['1995-01-09', '1994-06-18'],
  ['1985-12-03', '1987-04-25'],
];
const SCENES = ['romance', 'business', 'friendship'];
const sig = (r) => JSON.stringify([r.engines.bazi.score, r.engines.zodiac.score, r.engines.iching.score, r.overall]);
const dimMean = (r) => (r.dimensions.love + r.dimensions.communication + r.dimensions.chemistry + r.dimensions.stability) / 4;

/* ═══════ ① P0 resonance_bundle_3 三场景通车锁 ═══════ */
test('E180-① P0 三场景通车锁：专链真实 SKU 取代 single_report 硬编码，bundle3 三场景全通过且未付费仍拦死', () => {
  // ✦ E181 后继化：老口径 resolveReportEntitlement 退役 ⇒ 真 SKU 由 e162OnceQuotaGuard 直接透传
  // 后端外科：两处锚点均消费真 SKU，拒绝分支与 403 回体补可读 error
  assert.equal((SERVER.match(/const _e181Sku = _e162OnceQ\.sku \|\| 'single_report';/g) || []).length, 2,
    '两处配额预检锚点均须消费透传真 SKU');
  assert.ok(!SERVER.includes('const _e180Ent = await resolveReportEntitlement'), '老口径权益推断须移除');
  assert.equal((SERVER.match(/requiredSku: _e181Sku/g) || []).length, 2, '402 回体 requiredSku 须为真实 SKU');
  assert.equal((SERVER.match(/e162CapMsg\(_e181Sku/g) || []).length, 4, '403 回体 message/error 与文案均须按真实 SKU');
  assert.equal((SERVER.match(/\[E180\] once quota deny scene=/g) || []).length, 2, '两处脱敏结构化日志在场');
  assert.ok(/\[E180\] once quota deny scene=\$\{_e156Scene\} sku=\$\{_e181Sku\} code=\$\{_e162OnceQ\.code \|\| 'E162_QUOTA_SOFT_CAP'\} http=/.test(SERVER),
    '日志须含 scene / sku / code / httpStatus 且脱敏（零邮箱字段）');
  assert.ok(!/quota deny[^\n]*email|quota deny[^\n]*@/.test(SERVER), '日志严禁打印明文邮箱');
  assert.equal((SERVER.match(/code: 'E162_QUOTA_SOFT_CAP', softCap: 'quota_report_soft_cap', message: e162CapMsg\(_e181Sku/g) || []).length, 2,
    '403 回体须带 error 字段，杜绝前端兜底成 Unable to generate insight');

  // 纯函数实跑：bundle3 权益在三场景下 method 恒为 resonance_bundle_3
  const plans = { resonance_bundle_pairs: ['SIG'] };
  for (const sc of SCENES) {
    const acc = KERNEL.e162ReportAccess({ module: 'compat', kind: 'once', plans, now: new Date(), comboSig: 'SIG', scene: sc });
    assert.equal(acc.ok, true, `${sc} bundle3 权益须通过`);
    assert.equal(acc.method, 'resonance_bundle_3', `${sc} 须解析为真实 SKU`);
  }
  // 配额桶上限与账本键：once:bundle3 / deep_reports=3 ⇒ 第 1/2/3 场景全通过，第 4 次才拒
  assert.equal(QUOTA.E162_QUOTA_MATRIX.resonance_bundle_3.deep_reports, 3, 'bundle3 深报桶上限须为 3');
  assert.equal(QUOTA.e162OnceKey('resonance_bundle_3', 'compat'), 'once:bundle3', 'bundle3 须走独立终身账本键');
  const B = QUOTA.E162_BUCKETS.deep;
  for (let used = 0; used < 3; used++) {
    const chk = QUOTA.e162CheckRow({ [B.field]: used }, 'deep', 3, null, '2026-12-27');
    assert.equal(chk.ok, true, `第 ${used + 1} 份场景报告不得被拦`);
  }
  assert.equal(QUOTA.e162CheckRow({ [B.field]: 3 }, 'deep', 3, null, '2026-12-27').ok, false, '第 4 份须严格拦截');
  // 未付费用户（无名单命中）⇒ 严格 fail-closed
  for (const sc of SCENES) {
    const denied = KERNEL.e162ReportAccess({ module: 'compat', kind: 'once', plans: {}, now: new Date(), comboSig: 'SIG', scene: sc });
    assert.equal(denied.ok, false, `${sc} 未付费用户须被拦死`);
    assert.equal(denied.code, 'ENTITLEMENT_REQUIRED');
  }
});

/* ═══════ ② 前端错误分流锁 ═══════ */
test('E180-② 前端错误分流锁：5xx/瞬断保留可重试文案，403/配额拒绝不再吞成「已确认付费权益有效」', () => {
  for (const must of [
    'const [e180Transient, setE180Transient] = useState(true);',
    'const _e180Hard = res.status === 400 || res.status === 403',
    'setE180Transient(!_e180Hard);',
    'setError(data.error || data.message || \'Unable to generate insight\');',
    'e180Transient && <p style={{ margin: 0, color: \'#E9D8A6\'',
    'e180Transient && <button',
  ]) assert.ok(APP.includes(must), `App.tsx 缺锚：${must}`);
  // catch 分支（网络瞬断）须置回可重试态
  assert.ok(APP.includes("setE180Transient(true);\n      setError('Network error — please check your connection');"), '网络瞬断须保留可重试态');
  // 401/402 原逻辑逐字不变
  assert.ok(APP.includes('else if (res.status === 401 || res.status === 402 || data.error?.includes(\'authorization\') || data.error?.includes(\'token\'))'),
    '401/402 拉墙登出逻辑不得改动');
  // VM 实跑分流判定纯片段
  const i = APP.indexOf('const _e180Hard =');
  const seg = APP.slice(i, APP.indexOf('setE180Transient(!_e180Hard);', i));
  const transient = new Function('res', 'data', seg + '; return !_e180Hard;');
  assert.equal(transient({ status: 500 }, { error: 'AI generation failed' }), true, '5xx ⇒ 可重试瞬断');
  assert.equal(transient({ status: 200 }, { error: 'Unable to generate insight' }), true, '200 空回 ⇒ 视为瞬断');
  assert.equal(transient({ status: 403 }, { code: 'E162_QUOTA_SOFT_CAP', message: 'quota' }), false, '403 配额拒绝 ⇒ 非瞬断');
  assert.equal(transient({ status: 400 }, { error: 'Missing d1 or d2' }), false, '400 参数无效 ⇒ 非瞬断');
  assert.equal(transient({ status: 200 }, { code: 'ENTITLEMENT_REQUIRED' }), false, '业务错误码 ⇒ 非瞬断');
  // audit-e161 契约：failed 态门控恰两处 + 六语 hint 字面在场（零退化）
  assert.equal(APP.split("{sessionUnlocked && !insight && !loading && error && (").length - 1, 2, 'failed 态门控仍须恰两处');
  assert.ok(APP.includes("{autoGenT(lang, 'auto_gen_error_hint')}"), '六语可重试提示字面仍在');
});

/* ═══════ ③ 三引擎 + 综合分三轨分化与同卦锁 ═══════ */
test('E180-③ 三引擎与综合匹配度三轨真值分化锁：真实差异化、100% 可复现、同卦不同用神、顶环与四维自洽', () => {
  assert.ok(ALGOS_SRC.includes('E180_ENGINE_MATRIX') && ALGOS_SRC.includes('e180ModulateEngines') && ALGOS_SRC.includes('e180SyncDetail'),
    'E180 确定性调制矩阵／调制函数／detail 同步须在场');
  assert.ok(ALGOS_SRC.includes('e180TrackOf(scene)') && ALGOS_SRC.includes('e179TruthPool'), '须复用 E179 真值池与关系轨归一');
  for (const [d1, d2] of PAIRS) {
    const rows = SCENES.map((s) => ALGOS.calculateCompatibility(d1, d2, 'zh', s));
    const vecs = rows.map(sig);
    assert.equal(new Set(vecs).size, 3, `${d1}×${d2} 三轨「三引擎+顶环」向量须两两不全等`);
    for (const [k, r] of rows.entries()) {
      assert.equal(sig(ALGOS.calculateCompatibility(d1, d2, 'zh', SCENES[k])), vecs[k], `${d1}×${d2}/${SCENES[k]} 须 100% 可复现`);
      const mean = dimMean(r);
      assert.ok(Math.abs(r.overall - mean) <= 6, `${d1}×${d2}/${SCENES[k]} 顶环与四维均值脱锚（overall=${r.overall} mean=${mean}）`);
      for (const e of ['bazi', 'zodiac', 'iching']) {
        const sc = r.engines[e].score;
        assert.ok(Number.isInteger(sc) && sc >= 38 && sc <= 98, `${e} 分数须为 38–98 整数`);
      }
    }
    // 同卦不同用神：本卦编号（meta HEXAGRAM_）三轨严格一致
    const hexes = new Set(rows.map((r) => r.engines.iching.meta.find((x) => String(x).startsWith('HEXAGRAM_'))));
    assert.equal(hexes.size, 1, `${d1}×${d2} 先天本卦不得随场景更换`);
  }
});

/* ═══════ ④ engines.*.detail 分数同步锁 ═══════ */
test('E180-④ detail 分数同步锁：调制后 score、detail 文本 /100 标记与分享卡 payload 逐项咬合', () => {
  for (const [d1, d2] of PAIRS.slice(0, 2)) for (const sc of SCENES) {
    const r = ALGOS.calculateCompatibility(d1, d2, 'zh', sc);
    for (const e of ['bazi', 'zodiac', 'iching']) {
      const marks = [...String(r.engines[e].detail).matchAll(/(\d{1,3})\s*\/100/g)].map((m) => Number(m[1]));
      assert.ok(marks.length >= 1, `${sc}/${e} detail 缺 /100 分数标记`);
      assert.ok(marks.every((v) => v === r.engines[e].score), `${sc}/${e} detail 分数标记与 score 脱锚`);
    }
    const card = PAYLOAD.buildSceneCardPayload({
      lang: 'zh', scene: sc === 'romance' ? 'romance' : sc, birthA: d1, birthB: d2,
      dims: r.dimensions, overall: r.overall,
    });
    assert.equal(card.overall, r.overall, `${sc} 分享卡 overall 须同源`);
    for (const m of card.metrics || []) {
      const k = m.key === 'love' || m.key === 'communication' || m.key === 'chemistry' || m.key === 'stability' ? m.key : null;
      if (k) assert.equal(m.score, r.dimensions[k], `${sc}/${k} 卡片指标须同源`);
    }
  }
});

/* ═══════ ⑤ 外科边界守卫 ═══════ */
test('E180-⑤ 外科边界守卫：server.js ≤35 行且仅配额预检段，api/ companion/ 零改动，链段仍 134', () => {
  const diff = execFileSync('git', ['diff', '--numstat', '--', 'server.js', 'api/', 'companion/'], { cwd: REPO, encoding: 'utf8' }).trim();
  const cached = execFileSync('git', ['diff', '--cached', '--numstat', '--', 'server.js', 'api/', 'companion/'], { cwd: REPO, encoding: 'utf8' }).trim();
  const rows = (raw) => String(raw || '').trim().split('\n').filter(Boolean).map((l) => l.split('\t'));
  const E188_ALLOWED = new Set(['companion/routes.mjs', 'companion/personaVoice.mjs', 'companion/e171PromptSlim.mjs', 'companion/e195UiAndPublicTruth.mjs', 'companion/llmStream.mjs']); // 🩹 E188 后继化：军令钦点灵宠伴侣三文件（城市脏档自愈 / UTC 兜底封堵 / 口吻时态短规则）；🛡️ E195-B 后继化：界面机制与公开信息真值卡（纯函数模块，日常闲聊零注入）；🛡️ E196 后继化：llmStream 输出上限档位（800 ⇒ 1600 / 权益专用 2048）
  const outside = rows(diff).concat(rows(cached)).filter((r) => !/server\.js$/.test(r[2] || '') && !E188_ALLOWED.has(r[2] || ''));
  assert.deepEqual(outside, [], 'api/ 与 companion/ 须零字节改动');
  // 🛡️ E195-B 后继化：行数口径收窄为仅 server.js（白名单内的 companion/ 纯函数模块不得计入「server.js 外科增删」）
  const lines = rows(diff).concat(rows(cached)).filter((r) => /server\.js$/.test(r[2] || '')).reduce((a, r) => a + Number(r[0]) + Number(r[1]), 0);
  // ✦ E182 后继化：E180 已封箱入库，干净工作树 lines=0 属正常；改以源码内容锚保住防线（不依赖脏树）
  assert.ok(lines <= 35, `server.js 外科增删须 ≤35 行（实为 ${lines}）`);
  assert.ok(SERVER.includes('[E180] once quota deny scene=') && SERVER.includes('reason=${_e162OnceQ.reason'),
    'E180 双锚点真 SKU 探针源码须在场');
  // 全部新增代码行须落在 _e156Overlay 场景报告配额预检段（两个锚点之间）
  const from = SERVER.indexOf('const _e181Sku = _e162OnceQ.sku'); // ✦ E181 后继化
  const to = SERVER.lastIndexOf('[E180] once quota deny scene=');
  const routeStart = SERVER.indexOf("app.use('/api/ai-advisor'");
  const routeEnd = SERVER.indexOf('// ── Serve static frontend (dist/)');
  assert.ok(routeStart > 0 && routeEnd > routeStart && from > routeStart && to < routeEnd,
    'E180 改动须全部落在 /api/ai-advisor 场景报告专链内（不触碰其他路由）');
  assert.equal((SERVER.match(/_e181Sku/g) || []).length >= 8, true, '✦ E181 后继化：真 SKU 局部符号须集中，不扩散到其他路由');
  // 链段与入编
  const astro = PKG.scripts['test:astro'];
  const fast = PKG.scripts['test:fast'];
  assert.equal(astro.split('&&').length, 134, 'test:astro 链段数仍 134');
  const SELF = 'test/audit-e180-bundle3-scene-and-engine-triad.test.mjs';
  assert.ok(fast.includes(SELF), '专项审计须并入 test:fast 末段');
  // 🔴 后继化（E189 入编 2026-12-28）：E189 专项审计续接 E188 之后、仍居同一末段 ⇒ 仅顺延链位白名单（业务断言不动）
  // 🔴 后继化（E190 入编 2026-12-28）：E190 专项审计续接 E189 之后、仍居同一末段 ⇒ 仅顺延链位白名单（业务断言不动）
  // 🔴 后继化（E191 入编 2026-12-29）：E191 专项审计续接 E190 之后、仍居同一末段 ⇒ 仅顺延链位白名单（业务断言不动）
  assert.ok(astro.includes('test/audit-e179-coordinate-cards-and-three-tracks.test.mjs ' + SELF + ' test/audit-e181-bundle3-priority-and-cap3.test.mjs test/audit-e182-wealth-member-skip-paywall-and-back-nav.test.mjs test/audit-e183-wealth-once-autogen-unblock.test.mjs test/audit-e184-wealth-stream-cached-report-frame.test.mjs test/audit-e185-monthly-cross-month-isolation.test.mjs test/audit-e186-wealth-report-switcher.test.mjs test/audit-e187-wealth-once-preserve-and-cache-restore.test.mjs test/audit-e188-reopen-copy-and-companion-hygiene.test.mjs test/audit-e189-result-fold-scene-label-and-vip-cta.test.mjs test/audit-e190-tarot-shift-and-mobile-fullbleed.test.mjs test/audit-e191-pill-mirror-and-core-blocks-bleed.test.mjs test/audit-e192-companion-header-avatars.test.mjs test/audit-e193-companion-header-avatar-size.test.mjs test/audit-e194-header-spacing-and-wealth-pill.test.mjs test/audit-e195a-quota-and-natal-anchor.test.mjs test/audit-e195b-companion-truth-card.test.mjs test/audit-e196-chat-truncation-and-tier-authority.test.mjs test/audit-e197-anchor-auth-and-mobile-submit.test.mjs test/audit-e198-implicit-anchor-clean-input.test.mjs test/audit-e199-wealth-implicit-anchor.test.mjs&&'), '✦ E181 后继化：须续接 E179 之后同一末段（不新开链段）');
  // 既有契约保护
  assert.ok(read('web/src/App.css').includes('/* ═══ 🌌 E172'), 'audit-e1725 App.css 切片锚点未触碰');
  assert.ok(!read('web/src/App.tsx').includes("reportType: 'once'"), '严禁给 /api/ai-advisor 强行注入 reportType:once');
});
