// ══════════════════════════════════════════════════════════════════════════
// 🐂 E177（主公军令 2026-12-27）：对话防脑补事实防火墙 × 记忆隔离 × 微思考策略专项审计
//
//   5 组硬核断言：
//     ① 防火墙永驻锁（六语 × fast/deep 共 12 组，经 E171 瘦身装配后 100% 常驻，增量 ≤200/≤250 tokens）
//     ② 记忆隔离边界锁（含伴侣/家人的历史记忆装配后含明确隔离标签，幂等、零额外查库）
//     ③ 思考预算与 400 剥离兜底锁（微思考 128、环境变量覆写、PLAIN 兜底完整生效）
//     ④ 既有分流与熔断守卫零回归（E170.1 / E170.2 / E164.1 / E171 锚点未受损）
//     ⑤ 文件越界守卫（server.js / billing/ / lib/commercial/ / web/src/ 零改动；链段仍 134）
//
//   说明：全部为本地纯源码断言 + 纯函数单测，零网络、零真实大模型调用、零 DDL。
// ══════════════════════════════════════════════════════════════════════════
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

import {
  E177_LANGS, E177_FIREWALL_BUDGET, E177_FIREWALL_MARKERS, E177_MEMORY_MARKERS,
  e177TokenEstimate, e177FirewallBlock, e177MemoryBoundaryBlock, e177WrapMemory,
} from '../companion/e177Firewall.mjs';
import { createPersonaVoice } from '../companion/personaVoice.mjs';
import { createLlmStream } from '../companion/llmStream.mjs';
import * as slim from '../companion/e171PromptSlim.mjs';
import * as e163 from '../web/src/lib/e163ChatIntellect.mjs';
import * as e1641wp from '../web/src/lib/e1641WisdomPrompt.mjs';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');
const PKG = JSON.parse(read('package.json'));
const SELF = 'test/audit-e177-chat-anti-assumption-thinking.test.mjs';
const count = (s, needle) => s.split(needle).length - 1;
const ROUTES = read('companion/routes.mjs');
const STREAM = read('companion/llmStream.mjs');
const FIREWALL_SRC = read('companion/e177Firewall.mjs');

// 与 E171 审计同款的四常量只读抽取（不执行其工厂）
const CC = read('companion/chatContext.mjs');
const grab = (n) => { const i = CC.indexOf(`const ${n} = {`); assert.ok(i !== -1, `chatContext 缺常量 ${n}`); const j = CC.indexOf('};', i) + 1; return (0, eval)(`(${CC.slice(i + `const ${n} = `.length, j)})`); };
const pv = createPersonaVoice({
  FAM_SIGN_ZH: grab('FAM_SIGN_ZH'), FAMILIAR_CHAT_PERSONA: grab('FAMILIAR_CHAT_PERSONA'),
  FAMILIAR_PERSONA_LOCK: grab('FAMILIAR_PERSONA_LOCK'), FAM_LANG_NAME: grab('FAM_LANG_NAME'),
});

/** 镜像 companion/routes.mjs 经 E171 瘦身装配后的 systemText，再焊入 E177 防火墙（final systemInstruction） */
function assemble(lang, text, profile) {
  const body = { clientLocalISO: '2026-12-27T10:00', clientTimeZone: 'Asia/Shanghai', currentCity: '上海' };
  const clientTime = { localISO: '2026-12-27T10:00', timezone: 'Asia/Shanghai', formattedLocalTime: '12月27日 周日 10:00' };
  const blocks = slim.e171DetectBlocks(text, lang, {});
  const rt = e163.e163ResolveRealtime(body, clientTime);
  const spaceLock = slim.e171BuildSpaceLock(lang, { rt, geoZone: 'CN', seasonLabel: e163.e163SeasonLabel(rt, lang) });
  const voiceCard = slim.e171BuildVoiceCard(lang, 'girlfriend', e1641wp.e1641Pack(lang));
  const memoryRaw = e1641wp.buildMemoryBlock(lang, {
    geo: { home_city: '上海', stay: null }, eff: { tier: 'home', branch: 'A', city: '上海' },
    profile: profile || null, now: Date.parse('2026-12-27T10:00:00+08:00'), ipRaw: '', toneBand: 'mid',
  });
  const memory = e177WrapMemory(memoryRaw, lang);
  const core = pv.buildFamiliarChatSystemPrompt({
    ip: 'Sophia', name: 'Sophia', lang, mode: 'girlfriend',
    natal: { sun: { sign: 'Capricorn', house: 1 }, moon: { sign: 'Cancer', house: 7 } },
    fortune: null, tarot: null, dailyTarot: null, trine: null, recentReport: null,
    genderCtx: null, displayName: null, activeMood: null, geoZone: 'CN', livingContext: null,
    wellnessRx: null, wealthBlockText: null, clientTime, nameQuotaUsed: 0, emotionSignal: null,
    lastMicroAction: null, realtimeLock: spaceLock, voiceCard, e171: blocks,
  });
  // routes.mjs 收口：记忆头 ＋ 瘦身总纲 ＋ 语种锁尾 ＋ E177 防火墙
  const full = [memory, core, e163.buildStrictLocaleLockTail(lang)].filter(Boolean).join('\n\n');
  return { core, memory, full, systemInstruction: `${full}\n\n${e177FirewallBlock(lang)}`, firewall: e177FirewallBlock(lang) };
}

/* ── ① 防火墙永驻锁 ───────────────────────────────────────────────────── */
test('E177-① 防火墙永驻锁：六语 × fast/deep 共 12 组经 E171 瘦身装配后 100% 常驻，增量 ≤200（审计 ≤250）', () => {
  const LANES = ['fast', 'deep'];
  const TEXT = { fast: '今天有点累，想随便聊聊', deep: '一会儿出发给岳母烧香，今天是她的祭日' };
  let combos = 0;
  for (const l of E177_LANGS) {
    const fw = e177FirewallBlock(l);
    const tok = e177TokenEstimate(fw);
    assert.ok(tok <= E177_FIREWALL_BUDGET, `${l} 防火墙 ${tok} est 超军令硬上限 ${E177_FIREWALL_BUDGET}`);
    assert.ok(tok <= 250, `${l} 防火墙 ${tok} est 超审计上限 250`);
    assert.equal(count(fw, /^\d\. /gm) >= 4 ? 1 : 0, 1, `${l} 须含 4 条编号铁律`);
    for (const m of E177_FIREWALL_MARKERS[l]) assert.ok(fw.includes(m), `${l} 防火墙缺核心规则标记「${m}」`);
    for (const lane of LANES) {
      combos += 1;
      const a = assemble(l, TEXT[lane]);
      // fast/deep 共用同一 _e165System ⇒ 两通道装配出的最终 systemInstruction 均须含全部核心规则
      for (const m of E177_FIREWALL_MARKERS[l]) {
        assert.ok(a.systemInstruction.includes(m), `${l}/${lane} 最终 systemInstruction 缺「${m}」`);
        assert.ok(!a.core.includes(m), `${l}/${lane} 防火墙不得混入 personaVoice 常驻总纲（E171 预算闸）`);
      }
      assert.ok(a.systemInstruction.indexOf(e177FirewallBlock(l)) > a.core.length, `${l}/${lane} 防火墙须在 E171 瘦身总纲之后`);
    }
  }
  assert.equal(combos, 12, '须覆盖 6 语 × 2 通道共 12 组');
  // 静态：焊入点在所有分流裁决 / SSE 建流之前，且不经 E171 意图门控
  const fwIdx = ROUTES.indexOf('e177FirewallBlock(lang)');
  const laneIdx = ROUTES.indexOf('const _e1701Rt = await _e1701RoutingCore();');
  const sseIdx = ROUTES.indexOf('// ④ SSE 建流'); // 聊天主 SSE 建流锚点（其余 handler 的 SSE 错误帧不计）
  assert.ok(fwIdx > 0 && fwIdx < laneIdx, '防火墙须焊在 E170.1 分流裁决之前（双通道共用）');
  assert.ok(fwIdx < sseIdx, '防火墙须焊在 SSE 建流之前');
  assert.equal(count(ROUTES, 'e177FirewallBlock(lang)'), 1, '防火墙仅一处收口焊入，零旁路');
  assert.ok(!read('companion/e171PromptSlim.mjs').includes('e177FirewallBlock'), '防火墙不得经 E171 瘦身门控');
  assert.ok(!read('companion/personaVoice.mjs').includes('FACT & PRONOUN INTEGRITY FIREWALL'), '不得塞进常驻总纲（CHARTER_MAX 水位仅剩 7）');
  assert.ok(ROUTES.includes("import { e177FirewallBlock, e177WrapMemory } from './e177Firewall.mjs';"), '顶层 import 须在 @companion-body 标记之外');
});

/* ── ② 记忆隔离边界锁 ─────────────────────────────────────────────────── */
test('E177-② 记忆隔离边界锁：含伴侣/家人的历史记忆装配后含明确隔离标签，幂等且零额外查库', () => {
  const profile = { prefs: ['hiking', 'coffee'], avoid: ['被催婚'], events: ['上周和妻子去寺庙', '岳母生前爱喝茉莉花茶'], wishes: [], tone: { q_rate: 0.6 } };
  for (const l of E177_LANGS) {
    const b = e177MemoryBoundaryBlock(l);
    for (const m of E177_MEMORY_MARKERS[l]) assert.ok(b.includes(m), `${l} 记忆边界缺标记「${m}」`);
    const a = assemble(l, '一会儿出发给岳母烧香，今天是她的祭日', profile);
    assert.ok(a.systemInstruction.includes(b), `${l} 最终 systemInstruction 须含历史记忆隔离标签`);
    assert.ok(a.memory.startsWith(b), `${l} 隔离标签须在活体记忆块之前`);
    assert.ok(a.systemInstruction.indexOf(b) < a.systemInstruction.indexOf(a.core.slice(0, 40)),
      `${l} 隔离标签须先于瘦身总纲（历史 ≠ 本轮事实置于最前）`);
    assert.ok(a.systemInstruction.includes(e1641wp.buildMemoryBlock(l, {
      geo: { home_city: '上海', stay: null }, eff: { tier: 'home', branch: 'A', city: '上海' },
      profile, now: Date.parse('2026-12-27T10:00:00+08:00'), ipRaw: '', toneBand: 'mid',
    }).trim()), `${l} 原记忆内容逐字保留（不改 web/src 表结构）`);
    // 幂等：重复 wrap 不叠加头标
    assert.equal(count(e177WrapMemory(e177WrapMemory('【活体记忆】\n- 近期大事：上周和妻子去寺庙。', l), l), b), 1, `${l} wrap 须幂等`);
  }
  // 静态：纯核零网络零 DDL；routes 两处记忆装配均经隔离包装
  assert.ok(!/fetch\(|safeFetch|CREATE TABLE|ALTER TABLE|supabase/i.test(FIREWALL_SRC), '防火墙纯核严禁任何网络 / DDL');
  assert.ok(ROUTES.includes('return e177WrapMemory(_e177MemRaw, lang);'), '常规对话记忆块须经隔离包装');
  assert.ok(ROUTES.includes('const _e1715OpenerHead = e177WrapMemory('), '祝福开场白记忆块须经隔离包装');
  assert.equal(count(ROUTES, 'e177WrapMemory('), 2, '两处记忆注入点各包装一次');
  assert.ok(ROUTES.indexOf('const _e1641Head =') < ROUTES.indexOf('const systemTextOut ='), '记忆头仍物理置顶');
  assert.ok(ROUTES.includes('const systemTextOut = _e1641Head ? `${_e1641Head}\\n\\n${systemText}` : systemText;'),
    'E164.1-20 既有接线锚点逐字保留');
});

/* ── ③ 思考预算与 400 剥离兜底锁 ──────────────────────────────────────── */
test('E177-③ 思考预算与 400 剥离兜底锁：微思考 128、环境变量覆写、PLAIN 自动摘 thinkingConfig 完整生效', () => {
  const ls = createLlmStream({ getGeminiKey: () => '', Buffer });
  const fast = ls.FAMILIAR_CHAT_GEN_CONFIG_FAST;
  assert.equal(fast.thinkingConfig.thinkingBudget, 128, '快通道缺省微思考预算须为 128（分支 B 实测最优档）');
  assert.equal(fast.maxOutputTokens, 1600, '快通道 maxOutputTokens 不得回弹（🔴 后继化 E196：800 ⇒ 1600，思考 token 计入输出防半句截断）');
  assert.deepEqual(ls.FAMILIAR_CHAT_GEN_CONFIG.thinkingConfig, { thinkingLevel: 'low' }, '深思 Hydrogen low 缺省逐字不动（E170.1/E170.2 零回归）');
  assert.equal(ls.E1702_DEEP_TTFT_TIMEOUT_MS, 6000, 'E170.2 缺省熔断窗 6000 不得改动');
  // 环境变量覆写（独立子进程重新求值模块常量）
  const code = `
    process.env.FAST_CHAT_THINKING_BUDGET = process.env.E177_TEST_BUDGET;
    const { createLlmStream } = await import('./companion/llmStream.mjs');
    console.log(JSON.stringify({ budget: createLlmStream({}).FAMILIAR_CHAT_GEN_CONFIG_FAST.thinkingConfig.thinkingBudget }));
  `;
  for (const v of ['256', '0', '1500']) {
    const out = execFileSync(process.execPath, ['--input-type=module', '-e', code],
      { cwd: ROOT, encoding: 'utf8', env: { ...process.env, E177_TEST_BUDGET: v } });
    const j = JSON.parse(out.trim().split('\n').pop());
    assert.equal(j.budget, Number(v), `FAST_CHAT_THINKING_BUDGET=${v} 须被运行时正确读取（设 0 ⇒ 一键回到裸奔档）`);
  }
  // 400 自动剥离兜底：流式 + 非流式两处，PLAIN 无 thinkingConfig
  assert.ok(STREAM.includes("thinkingConfig: { thinkingBudget: E177_FAST_THINKING_BUDGET }"), '微思考预算须由常量驱动');
  assert.ok(STREAM.includes('? Math.floor(n) : 128'), '缺省 128 可环境变量覆盖');
  assert.ok(STREAM.includes('r.status === 400'), '400 判定护栏须在场');
  assert.equal(count(STREAM, 'post(_e196PlainOf(_e1701Gen))'), 2, '流式 + 非流式两处均须 400 自动摘 thinkingConfig 重试一次'); // 🔴 后继化 E196：兼容壳由写死 PLAIN 改为按生效配置派生（上限随原档位，仍恰好一次）
  const plain = STREAM.slice(STREAM.indexOf('const FAMILIAR_CHAT_GEN_CONFIG_PLAIN'), STREAM.indexOf('// 🆕 E170.1'));
  assert.ok(!plain.includes('thinkingConfig'), 'PLAIN 兜底配置严禁含 thinkingConfig');
  assert.ok(STREAM.includes('[E66] gemini 400 with thinkingConfig, retry plain'), '兜底告警日志须保留');
  assert.equal(count(STREAM, 'retry plain'), 1, '重试严格一次，防循环');
});

/* ── ④ 既有分流与熔断守卫零回归 ───────────────────────────────────────── */
test('E177-④ 既有分流与熔断守卫零回归：E170.1 / E170.2 / E164.1 / E171 核心锚点未受损', () => {
  assert.ok(fs.existsSync(path.join(ROOT, 'web/src/lib/e1701ChatRouting.mjs')), '分流规则文件须在场');
  assert.ok(ROUTES.includes('e1701PickLane(') && ROUTES.includes("String(process.env.CHAT_DUAL_LANE || '') === '0'"), 'E170.1 分流裁决与 CHAT_DUAL_LANE 开关逐字保留');
  assert.ok(ROUTES.includes("const _e1701Gen = _e1701Lane.lane === 'fast' ? (_e196Fact ? FAMILIAR_CHAT_GEN_CONFIG_FACT : FAMILIAR_CHAT_GEN_CONFIG_FAST) : undefined;"), '快通道 genConfig 注入链路零改动'); // 🔴 后继化 E196：快通道按本轮命中切换权益专用档位（未命中仍为 FAMILIAR_CHAT_GEN_CONFIG_FAST）
  assert.ok(ROUTES.includes('E1702_DEEP_TTFT_TIMEOUT_MS') && ROUTES.includes('_e1702OnBreak'), 'E170.2 熔断与快通道接管零改动');
  assert.ok(ROUTES.includes('const _e164SenseP =') && ROUTES.includes('await Promise.race([_e164SenseP'), 'E167 感知并行前置零改动');
  assert.ok(ROUTES.includes('e171DetectBlocks(') && ROUTES.includes('e171BuildSpaceLock('), 'E171 瘦身门控仍生效');
  for (const f of [
    'test/audit-e1701-companion-lane.test.mjs', 'test/audit-e1702-ttft-breaker.test.mjs',
    'test/audit-e164-companion-intelligence.test.mjs', 'test/audit-e171-prompt-slimming.test.mjs',
    'test/audit-e176-chat-nonblocking-natal.test.mjs',
  ]) assert.ok(fs.existsSync(path.join(ROOT, f)), `核心审计 ${f} 须在场`);
  assert.equal(count(read('companion/index.mjs'), '...llmStream'), 1, 'llmStream 仍经 index.mjs 展开注入 routes ctx');
});

/* ── ⑤ 文件越界守卫 + 链段接入 ────────────────────────────────────────── */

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
  'web/src/lib/e195AnchorCopy.mjs', 'web/src/lib/e195AnchorCopy.d.mts', // 🛡️ E195-A 后继化：本人本命锚定六语词典（纯数据模块）
  'lib/commercial/e195NatalAnchor.mjs', 'lib/commercial/e162Quota.mjs', // 🛡️ E195-A 后继化：零 DDL 本人本命锚定纯核 + 配额矩阵 / 月报独立账本键
  'web/src/App.css', 'web/src/components/E158Fold.tsx', // ✦ E189 后继化：/result 折叠条排版锁（App.tsx / resonanceI18n 已在白名单）
  'web/src/assets/familiar_milo_avatar.webp', 'web/src/assets/familiar_sophia_avatar.webp', // ✦ E192 后继化：对话舱顶栏头像换正面无尾新版（纯静态资产）
  'lib/commercial/e162Kernel.mjs', 'lib/commercial/e162Quota.mjs', 'billing/entitlements.mjs', // ✦ E181 后继化：判权优先级 / 重置键 / 真 SKU 透传
  'web/src/i18n/locales/zh.json', 'web/src/i18n/locales/en.json', 'web/src/i18n/locales/fr.json',
  'web/src/i18n/locales/es.json', 'web/src/i18n/locales/th.json', 'web/src/i18n/locales/vi.json', // ✦ E182 后继化：顶部六语「返回」
  'web/src/lib/e1641GeoMemory.mjs', // 🩹 E188 后继化：城市误提封口 + 读档自愈（resonanceI18n 已在白名单）
  'web/src/lib/e169CompanionAnswer.mjs', // 🛡️ E195-B 后继化：灵宠付费权益唯一真源封口（纯函数 / 六语数据模块）
]);
const e179Outside = (raw) => String(raw || '').split('\n').map((s) => s.trim()).filter(Boolean)
  .filter((p) => !E179_ALLOWED_PATHS.has(p) && !p.startsWith('web/dist/') && p !== 'server.js'); // ✦ E180 军令特批 server.js 极窄外科（独立 ≤35 行守卫）

test('E177-⑤ 零越界文件守卫：server.js / billing/ / lib/commercial/ / web/src/ 零改动；链段仍 134', () => {
  const FORBIDDEN = ['server.js', 'billing/', 'lib/commercial/', 'web/src/'];
  for (const flag of [[], ['--cached']]) {
    const diff = execFileSync('git', ['diff', '--name-only', ...flag, '--', ...FORBIDDEN], { cwd: ROOT, encoding: 'utf8' }).trim();
    assert.deepEqual(e179Outside(diff), [], `越界改动（E179 白名单外 / ${flag.join(' ') || 'unstaged'}）：${e179Outside(diff).join(',')}`);
  }
  const untracked = execFileSync('git', ['ls-files', '--others', '--exclude-standard', '--', ...FORBIDDEN], { cwd: ROOT, encoding: 'utf8' }).trim();
  assert.deepEqual(e179Outside(untracked), [], `越界新增文件（E179 白名单外）：${e179Outside(untracked).join(',')}`);
  const _e180Num = execFileSync('git', ['diff', '--numstat', '--', 'server.js'], { cwd: ROOT, encoding: 'utf8' }).trim();
  const _e180Lines = _e180Num ? _e180Num.split('\n').reduce((a, l) => { const q = l.split('\t'); return a + Number(q[0]) + Number(q[1]); }, 0) : 0;
  assert.ok(_e180Lines <= 35, `✦ E180 军令特批：server.js 极窄外科须 ≤35 行（实为 ${_e180Lines}）`);
  const fast = PKG.scripts['test:fast'], astro = PKG.scripts['test:astro'];
  assert.equal(count(fast, SELF), 1, 'test:fast 须接入且仅接入一次');
  assert.equal(count(astro, SELF), 1, 'test:astro 须接入且仅接入一次');
  assert.equal(count(astro, '&&') + 1, 134, '链段数须保持 134');
  // 🔴 后继化 E178（入编 2026-12-27）：E178 专项审计续接同一末段 ⇒ 仅顺延链位，不改业务逻辑
  // 🔴 后继化（E189 入编 2026-12-28）：E189 专项审计续接 E188 之后、仍居同一末段 ⇒ 仅顺延链位白名单（业务断言不动）
  // 🔴 后继化（E190 入编 2026-12-28）：E190 专项审计续接 E189 之后、仍居同一末段 ⇒ 仅顺延链位白名单（业务断言不动）
  // 🔴 后继化（E191 入编 2026-12-29）：E191 专项审计续接 E190 之后、仍居同一末段 ⇒ 仅顺延链位白名单（业务断言不动）
  assert.ok(astro.includes('test/audit-e176-chat-nonblocking-natal.test.mjs ' + SELF + ' test/audit-e178-chat-compliance-safety.test.mjs test/audit-e179-coordinate-cards-and-three-tracks.test.mjs test/audit-e180-bundle3-scene-and-engine-triad.test.mjs test/audit-e181-bundle3-priority-and-cap3.test.mjs test/audit-e182-wealth-member-skip-paywall-and-back-nav.test.mjs test/audit-e183-wealth-once-autogen-unblock.test.mjs test/audit-e184-wealth-stream-cached-report-frame.test.mjs test/audit-e185-monthly-cross-month-isolation.test.mjs test/audit-e186-wealth-report-switcher.test.mjs test/audit-e187-wealth-once-preserve-and-cache-restore.test.mjs test/audit-e188-reopen-copy-and-companion-hygiene.test.mjs test/audit-e189-result-fold-scene-label-and-vip-cta.test.mjs test/audit-e190-tarot-shift-and-mobile-fullbleed.test.mjs test/audit-e191-pill-mirror-and-core-blocks-bleed.test.mjs test/audit-e192-companion-header-avatars.test.mjs test/audit-e193-companion-header-avatar-size.test.mjs test/audit-e194-header-spacing-and-wealth-pill.test.mjs test/audit-e195a-quota-and-natal-anchor.test.mjs test/audit-e195b-companion-truth-card.test.mjs test/audit-e196-chat-truncation-and-tier-authority.test.mjs test/audit-e197-anchor-auth-and-mobile-submit.test.mjs test/audit-e198-implicit-anchor-clean-input.test.mjs test/audit-e199-wealth-implicit-anchor.test.mjs&&')
    || astro.includes('test/audit-e176-chat-nonblocking-natal.test.mjs ' + SELF + '&&'), '须续接在 E176 审计之后同一末段');
  // 本审计 100% 纯静态/单测：零真实模型调用
  const SELF_SRC = read(SELF);
  // 拼接构造禁用词，避免断言字面量自指误判
  const MODEL_TOKENS = ['generative' + 'language', 'stream' + 'GenerateContent', 'GEMINI_' + 'API_KEY'];
  assert.ok(!MODEL_TOKENS.some((t) => SELF_SRC.includes(t)), '专项审计严禁任何真实模型调用');
  assert.ok(!SELF_SRC.includes('fetch(' + 'https://'), '专项审计严禁发起网络请求');
});
