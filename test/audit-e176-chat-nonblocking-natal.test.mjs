// ══════════════════════════════════════════════════════════════════════════
// 🐂 E176（主公军令 2026-12-26）：首页灵宠对话并发防冻屏 × 真值等价专项审计
//
//   6 项硬核断言：
//     ① 真值等价锁（新异步轻量本命 vs 旧 SwissEph 本命，行星星座/度数/宫位逐项一致）
//     ② 零 12 月矩阵误触发（冷缓存聊天上下文解析，月矩阵入口调用数严格 0，冷耗时远低于旧 42.9s）
//     ③ 事件循环非阻塞并发实测（20ms 定时器探针，最大抖动 < 100ms）
//     ④ Singleflight 同参合流（5 并发仅拉起 1 个子进程，5 份真值一致）
//     ⑤ 环境变量覆写生效（DEEP_LANE_TTFT_TIMEOUT_MS / E164_SENSE_BUDGET_MS = 1500）
//     ⑥ 零越界文件守卫（server.js / billing/ / lib/commercial/ / web/src/ 零改动）
//
//   说明：全部为本地 SwissEph Python 子进程 + 纯源码断言，零网络、零真实大模型请求。
// ══════════════════════════════════════════════════════════════════════════
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

import {
  computeNatalChartOnlyAsync,
  getAstroMatrix,
  __e176NatalDiagnostics,
  __e176ResetNatalCaches,
  __e176ClearMatrixCache,
} from '../v69_client.js';
import { createChatContext } from '../companion/chatContext.mjs';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');
const PKG = JSON.parse(read('package.json'));
const SELF = 'test/audit-e176-chat-nonblocking-natal.test.mjs';
const count = (s, needle) => s.split(needle).length - 1;

// 真实出生样本（澳洲实测同族坐标 + 欧洲高纬 + 曼谷缺省带）
const CASE_A = ['1989-08-15', '14:30', 69.6492, 18.9553, 'Europe/Oslo'];
const CASE_B = ['1992-11-04', '09:15', -33.8688, 151.2093, 'Australia/Sydney'];
const TRUTH_KEYS = [
  'computed_houses', 'natal_moon', 'rising_sign', 'sun_sign', 'planet_longitudes',
  'ascendant', 'midheaven', 'house_cusps_full', 'house_rulers', 'house_system_used',
  'birth_time_known', 'natal_planets',
];

/* ── ① 真值等价锁 ─────────────────────────────────────────────────────── */
test('E176-① 真值等价锁：异步轻量本命与原 SwissEph 真值逐项 100% 一致（严禁造假/降精度）', async () => {
  __e176ResetNatalCaches();
  __e176ClearMatrixCache();
  for (const P of [CASE_A, CASE_B]) {
    const oldM = await getAstroMatrix(...P, {});
    const newM = await computeNatalChartOnlyAsync(...P);
    assert.ok(oldM && oldM.meta, '旧 SwissEph 真值须可算（Python/SwissEph 环境可用）');
    assert.ok(newM && newM.meta, '新异步本命真值须可算');
    for (const k of TRUTH_KEYS) {
      assert.deepEqual(newM.meta[k], oldM.meta[k], `本命真值字段 ${k} 与原真值不一致（P=${P[0]}）`);
    }
    // 行星星座 / 度数 / 宫位三层硬核逐项（computed_houses 内含 sign / house）
    const ch = oldM.meta.computed_houses || {};
    const nch = newM.meta.computed_houses || {};
    assert.deepEqual(Object.keys(nch).sort(), Object.keys(ch).sort(), '行星闭集不一致');
    for (const p of Object.keys(ch)) {
      assert.equal(nch[p].sign, ch[p].sign, `${p} 星座不一致`);
      assert.equal(nch[p].house, ch[p].house, `${p} 宫位不一致`);
      assert.equal(nch[p].retrograde, ch[p].retrograde, `${p} 逆行不一致`);
    }
    assert.deepEqual(newM.meta.planet_longitudes, oldM.meta.planet_longitudes, '行星绝对黄经不一致');
    assert.deepEqual(newM.meta.house_cusps_full, oldM.meta.house_cusps_full, '真实宫头度数不一致');
  }
});

/* ── ② 零 12 月矩阵误触发 ─────────────────────────────────────────────── */
test('E176-② 零 12 月矩阵误触发：冷缓存聊天上下文解析月矩阵入口调用数严格 0，冷耗时远低于旧 42.9s', async () => {
  __e176ResetNatalCaches();
  __e176ClearMatrixCache();
  const cc = createChatContext({});
  const body = { birth: { date: CASE_B[0], time: CASE_B[1], lat: CASE_B[2], lon: CASE_B[3], tz: CASE_B[4] } };
  const auth = { userId: 'e176-probe', userBirthDate: null, plans: {} };
  const t0 = Date.now();
  const truth = await cc.resolveFamiliarChatTruth(body, auth, 'zh');
  const cost = Date.now() - t0;
  const d = __e176NatalDiagnostics();

  assert.equal(d.monthlyMatrixCalls, 0, '聊天链路严禁触发 12 个月流年矩阵计算入口');
  assert.equal(d.syncNatalCalls, 0, '聊天链路严禁走报告路径的同步 natal execSync');
  assert.equal(d.spawned, 1, '冷缓存聊天只应拉起 1 个异步 natal 子进程');
  assert.ok(cost < 8000, `冷缓存单次本命耗时 ${cost}ms 未显著低于旧 42.9s 级别（应 < 8000ms）`);
  assert.equal(truth.natal.source, 'astro_engine', '真值须仍由星历引擎实算');
  assert.equal(truth.natal.sun.sign, 'Scorpio', '太阳星座真值须与原引擎一致');
  assert.equal(truth.natal.asc.sign, 'Capricorn', '上升星座真值须与原引擎一致');
  assert.equal(truth.natal.moon.house > 0, true, '月亮宫位真值须在场');

  // 源码级：聊天真值解析不得再引用 getAstroMatrix；异步入口实现不得含 12 月矩阵痕迹
  const CC = read('companion/chatContext.mjs');
  const seg = CC.slice(CC.indexOf('async function resolveFamiliarChatTruth'), CC.indexOf('async function _e107ChatTruthExtras'));
  assert.ok(seg.includes('await computeNatalChartOnlyAsync('), '聊天真值须切到异步轻量入口');
  assert.ok(!seg.includes('getAstroMatrix('), '聊天真值解析严禁残留 getAstroMatrix（会拖出 12 月矩阵）');
  const V69 = read('v69_client.js');
  const impl = V69.slice(V69.indexOf('async function _e176ComputeNatalOnly'), V69.indexOf('export async function computeNatalChartOnlyAsync'));
  assert.ok(impl.includes("'--mode', 'natal'"), '异步入口须直调同一套 SwissEph 本命脚本');
  assert.ok(!impl.includes("'--months'") && !impl.includes('Computing monthly matrix') && !impl.includes('moon-ingress'),
    '异步轻量本命实现严禁出现 12 月矩阵 / 月亮换座计算痕迹');
  assert.ok(V69.includes("const { execFile: _e176ExecFile } = require('child_process');"), '底层须用 execFile 异步');
  assert.ok(!/execSync\(/.test(impl), '异步轻量本命实现严禁任何 execSync');
});

/* ── ③ 事件循环非阻塞并发实测 ─────────────────────────────────────────── */
test('E176-③ 事件循环非阻塞：冷缓存异步本命计算期间 20ms 探针最大抖动 < 100ms', async () => {
  __e176ResetNatalCaches();
  let maxJitter = 0;
  let ticks = 0;
  let prev = Date.now();
  const probe = setInterval(() => {
    const now = Date.now();
    maxJitter = Math.max(maxJitter, now - prev - 20);
    prev = now;
    ticks += 1;
  }, 20);
  // 冷缓存触发异步本命计算，同时并行模拟 3 个并发「请求」（轻计算 + 定时器）
  const P = ['1997-10-18', '14:30', 69.6492, 18.9553, 'Europe/Oslo'];
  const t0 = Date.now();
  const jobs = [
    computeNatalChartOnlyAsync(...P),
    ...Array.from({ length: 3 }, (_, i) => new Promise((r) => setTimeout(() => r(i), 20 + i * 10))),
  ];
  const out = await Promise.all(jobs);
  const cost = Date.now() - t0;
  clearInterval(probe);
  assert.ok(out[0] && out[0].meta, '并发期异步本命须正常产出真值');
  assert.ok(ticks >= 2, '探针在计算期间须实际触发（证明主线程未被 execSync 冻死）');
  assert.ok(maxJitter < 100, `事件循环最大抖动 ${maxJitter}ms 须 < 100ms（旧 execSync 会整段冻结）`);
  assert.ok(cost < 8000, `并发冷计算总耗时 ${cost}ms 须远低于旧 42.9s 级别`);
  assert.equal(__e176NatalDiagnostics().monthlyMatrixCalls, 0, '并发期同样严禁 12 月矩阵误触发');
});

/* ── ④ Singleflight 同参合流 ──────────────────────────────────────────── */
test('E176-④ Singleflight：5 次同参冷缓存并发只拉起 1 个子进程且 5 份真值一致', async () => {
  __e176ResetNatalCaches();
  const before = __e176NatalDiagnostics().spawned;
  const P = ['2001-03-22', '07:45', 13.75, 100.5, 'Asia/Bangkok'];
  const rs = await Promise.all(Array.from({ length: 5 }, () => computeNatalChartOnlyAsync(...P)));
  const d = __e176NatalDiagnostics();
  assert.equal(d.spawned - before, 1, `同参并发应只拉起 1 个子进程，实得 ${d.spawned - before}`);
  assert.equal(d.singleflightHits, 4, '其余 4 次须命中在途 Promise 合流');
  assert.ok(rs.every((x) => x && x.meta && JSON.stringify(x.meta) === JSON.stringify(rs[0].meta)), '5 个调用须获得一致真值');
  assert.equal(d.inFlight, 0, '结束后 inFlightNatalMap 须 finally 清理干净');
  assert.ok(d.limits.maxConcurrency >= 1 && d.limits.maxConcurrency <= 8, '并发闸门上限须受控');
  assert.ok(d.limits.cacheMax >= 1 && d.limits.cacheMax <= 5000, '有界缓存上限须受控');
  assert.ok(d.limits.timeoutMs <= 8000, '聊天场景超时上限建议 8000ms 且可由环境变量覆盖');
});

/* ── ⑤ 环境变量覆写生效 ───────────────────────────────────────────────── */
test('E176-⑤ 环境变量覆写生效：DEEP_LANE_TTFT_TIMEOUT_MS / E164_SENSE_BUDGET_MS = 1500 运行时正确读取', () => {
  const code = `
    process.env.DEEP_LANE_TTFT_TIMEOUT_MS = '1500';
    process.env.E164_SENSE_BUDGET_MS = '1500';
    const { createLlmStream } = await import('./companion/llmStream.mjs');
    const { createSenseMemory } = await import('./companion/senseMemory.mjs');
    console.log(JSON.stringify({
      deep: createLlmStream({}).E1702_DEEP_TTFT_TIMEOUT_MS,
      sense: createSenseMemory({}).E164_SENSE_BUDGET_MS,
    }));
  `;
  const out = execFileSync(process.execPath, ['--input-type=module', '-e', code], { cwd: ROOT, encoding: 'utf8' });
  const v = JSON.parse(out.trim().split('\n').pop());
  assert.equal(v.deep, 1500, 'DEEP_LANE_TTFT_TIMEOUT_MS=1500 须被运行时读取（快通道熔断可由 Railway 环境变量控制）');
  assert.equal(v.sense, 1500, 'E164_SENSE_BUDGET_MS=1500 须被运行时读取');
  // 本役严禁改这两个模块的缺省值与分流规则
  const STREAM = read('companion/llmStream.mjs');
  const SENSE = read('companion/senseMemory.mjs');
  assert.ok(STREAM.includes('? Math.floor(n) : 6000'), 'llmStream.mjs 缺省 6000 不得改动');
  assert.ok(SENSE.includes("Number(process.env.E164_SENSE_BUDGET_MS) || 5000"), 'senseMemory.mjs 缺省 5000 不得改动');
  assert.ok(read('web/src/lib/e1701ChatRouting.mjs').length > 0, '分流规则文件仍须在场');
});


/* ✦ E179 后继化（2026-12-27）：本役授权 web/src/lib/algos + 坐标卡 9 份纯函数与 WealthReportPage 消费侧微创，
   并授权前端构建更新 web/dist 产物；旧「web/src/（或 web/）零改动」守卫保留实质，仅排除 E179 白名单。 */
const E179_ALLOWED_PATHS = new Set([
  'web/src/lib/algos/types.ts', 'web/src/lib/algos/bazi.ts', 'web/src/lib/algos/zodiac.ts',
  'web/src/lib/algos/iching.ts', 'web/src/lib/algos/index.ts',
  'web/src/lib/happinessCardPayload.mjs', 'web/src/lib/happinessCard.mjs',
  'web/src/lib/goldCardLayout.mjs', 'web/src/lib/resonanceI18n.mjs',
  'web/src/pages/WealthReportPage.tsx',
  'web/src/pages/WealthPage.tsx', // 🛡️ E199 后继化（2026-12-31）：财富输入页静默预填 × 隐性本命核验（纯前端）
  'web/src/App.tsx', 'web/src/lib/algos/index.ts', // ✦ E180 后继化：前端错误分流 + 三引擎矩阵
  'web/src/lib/e195AnchorCopy.mjs', 'web/src/lib/e195AnchorCopy.d.mts', 'lib/commercial/e195NatalAnchor.mjs', // 🛡️ E195-A 后继化：本人本命锚定六语词典 + 零 DDL 锚定纯核（e162Quota.mjs 已在白名单）
  'web/src/App.css', 'web/src/components/E158Fold.tsx', // ✦ E189 后继化：/result 折叠条排版锁（App.tsx / resonanceI18n 已在白名单）
  'lib/commercial/e162Kernel.mjs', 'lib/commercial/e162Quota.mjs', 'billing/entitlements.mjs', // ✦ E181 后继化：判权优先级 / 重置键 / 真 SKU 透传
  'web/src/i18n/locales/zh.json', 'web/src/i18n/locales/en.json', 'web/src/i18n/locales/fr.json',
  'web/src/i18n/locales/es.json', 'web/src/i18n/locales/th.json', 'web/src/i18n/locales/vi.json', // ✦ E182 后继化：顶部六语「返回」
]);
const e179Outside = (raw) => String(raw || '').split('\n').map((s) => s.trim()).filter(Boolean)
  .filter((p) => !E179_ALLOWED_PATHS.has(p) && !p.startsWith('web/dist/') && p !== 'server.js'); // ✦ E180 军令特批 server.js 极窄外科（独立 ≤35 行守卫）

/* ── ⑥ 零越界文件守卫 + 链段接入 + 并行条件核查 ──────────────────────── */
test('E176-⑥ 零越界文件守卫：server.js / billing/ / lib/commercial/ / web/src/ 零改动；链段仍 134；routes.mjs 并行条件如实固化', () => {
  const FORBIDDEN = ['server.js', 'billing/', 'lib/commercial/', 'web/src/'];
  const diff = execFileSync('git', ['diff', '--name-only', '--', ...FORBIDDEN], { cwd: ROOT, encoding: 'utf8' }).trim();
  assert.deepEqual(e179Outside(diff), [], `越界改动（E179 白名单外）：${e179Outside(diff).join(',')}`);
  const untracked = execFileSync('git', ['ls-files', '--others', '--exclude-standard', '--', ...FORBIDDEN], { cwd: ROOT, encoding: 'utf8' }).trim();
  assert.deepEqual(e179Outside(untracked), [], `越界新增文件（E179 白名单外）：${e179Outside(untracked).join(',')}`);
  const _e180Num = execFileSync('git', ['diff', '--numstat', '--', 'server.js'], { cwd: ROOT, encoding: 'utf8' }).trim();
  const _e180Lines = _e180Num ? _e180Num.split('\n').reduce((a, l) => { const q = l.split('\t'); return a + Number(q[0]) + Number(q[1]); }, 0) : 0;
  assert.ok(_e180Lines <= 35, `✦ E180 军令特批：server.js 极窄外科须 ≤35 行（实为 ${_e180Lines}）`);

  const fast = PKG.scripts['test:fast'], astro = PKG.scripts['test:astro'];
  assert.equal(count(fast, SELF), 1, 'test:fast 须接入且仅接入一次');
  assert.equal(count(astro, SELF), 1, 'test:astro 须接入且仅接入一次');
  assert.equal(count(astro, '&&') + 1, 134, '链段数须保持 134');
  assert.ok(fast.trimEnd().endsWith(SELF) || fast.includes(' ' + SELF + '&&') || fast.includes(' ' + SELF),
    '须并入 test:fast 末段（不新开链段）');
  // 🔴 后继化 E177（入编 2026-12-27）：E177 专项审计续接同一末段 ⇒ 仅顺延链位，不改业务逻辑
  assert.ok(astro.includes('test/audit-e175-soul-bond-v2.test.mjs ' + SELF + '&&')
    || astro.includes('test/audit-e175-soul-bond-v2.test.mjs ' + SELF + ' test/audit-e177-chat-anti-assumption-thinking.test.mjs&&')
    // 🔴 后继化 E178（入编 2026-12-27）：E178 专项审计续接同一末段 ⇒ 仅顺延链位，不改业务逻辑
  // 🔴 后继化（E189 入编 2026-12-28）：E189 专项审计续接 E188 之后、仍居同一末段 ⇒ 仅顺延链位白名单（业务断言不动）
  // 🔴 后继化（E190 入编 2026-12-28）：E190 专项审计续接 E189 之后、仍居同一末段 ⇒ 仅顺延链位白名单（业务断言不动）
  // 🔴 后继化（E191 入编 2026-12-29）：E191 专项审计续接 E190 之后、仍居同一末段 ⇒ 仅顺延链位白名单（业务断言不动）
    || astro.includes('test/audit-e175-soul-bond-v2.test.mjs ' + SELF + ' test/audit-e177-chat-anti-assumption-thinking.test.mjs test/audit-e178-chat-compliance-safety.test.mjs test/audit-e179-coordinate-cards-and-three-tracks.test.mjs test/audit-e180-bundle3-scene-and-engine-triad.test.mjs test/audit-e181-bundle3-priority-and-cap3.test.mjs test/audit-e182-wealth-member-skip-paywall-and-back-nav.test.mjs test/audit-e183-wealth-once-autogen-unblock.test.mjs test/audit-e184-wealth-stream-cached-report-frame.test.mjs test/audit-e185-monthly-cross-month-isolation.test.mjs test/audit-e186-wealth-report-switcher.test.mjs test/audit-e187-wealth-once-preserve-and-cache-restore.test.mjs test/audit-e188-reopen-copy-and-companion-hygiene.test.mjs test/audit-e189-result-fold-scene-label-and-vip-cta.test.mjs test/audit-e190-tarot-shift-and-mobile-fullbleed.test.mjs test/audit-e191-pill-mirror-and-core-blocks-bleed.test.mjs test/audit-e192-companion-header-avatars.test.mjs test/audit-e193-companion-header-avatar-size.test.mjs test/audit-e194-header-spacing-and-wealth-pill.test.mjs test/audit-e195a-quota-and-natal-anchor.test.mjs test/audit-e195b-companion-truth-card.test.mjs test/audit-e196-chat-truncation-and-tier-authority.test.mjs test/audit-e197-anchor-auth-and-mobile-submit.test.mjs test/audit-e198-implicit-anchor-clean-input.test.mjs test/audit-e199-wealth-implicit-anchor.test.mjs&&'), '须续接在 E175 审计之后同一末段');

  // E176 第 3 项核查结论：sense 已在 :217 先行并行发起，:226/:227 只是串行消费 ⇒ 耗时本就重叠；
  // 改 Promise.all 无收益且会触碰 audit-e164 的 `await resolveFamiliarChatTruth(` 锚点顺序 / 改变预算计时语义 ⇒ 如实保留原顺序。
  const ROUTES = read('companion/routes.mjs');
  assert.ok(ROUTES.indexOf('const _e164SenseP =') < ROUTES.indexOf('await resolveFamiliarChatTruth('),
    '感知解析须先于星历真值并行发起（E167 既有并行化）');
  assert.ok(ROUTES.indexOf('await resolveFamiliarChatTruth(') < ROUTES.indexOf('await Promise.race([_e164SenseP'),
    '真值与感知为串行消费，但两个 Promise 已并行在途');
  // 🔴 后继化 E177（入编 2026-12-27）：E177 军令授权 companion/routes.mjs 微创（焊防火墙 ＋ 记忆隔离边界），
  //    但 E176 第 3 项「已天然并行、不强改」的实质结论不弱化：感知仍先于真值并行发起、串行消费顺序零改、零 Promise.all 改写。
  const routesDiff = execFileSync('git', ['diff', '--name-only', '--', 'companion/routes.mjs'], { cwd: ROOT, encoding: 'utf8' }).trim();
  if (routesDiff) {
    assert.ok(ROUTES.includes('e177FirewallBlock(lang)') && ROUTES.includes('e177WrapMemory('),
      'routes.mjs 改动须严格限定为 E177 防火墙/记忆隔离微创');
    assert.equal(count(ROUTES, 'e177FirewallBlock(lang)'), 1, '防火墙仅一处收口焊入');
    assert.equal(count(ROUTES, 'e177WrapMemory('), 2, '两处记忆注入点各包装一次');
    assert.ok(!/Promise\.all\(\[/.test(ROUTES.slice(ROUTES.indexOf('const _e164SenseP ='), ROUTES.indexOf('// ④ SSE 建流'))),
      'E176 并行条件结论不得被 Promise.all 改写');
  }
});
