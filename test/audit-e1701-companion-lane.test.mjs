/**
 * ╔════════════════════════════════════════════════════════════════════════════════════╗
 * ║  audit-e1701-companion-lane —— 首字延迟压进 3 秒（快慢双模分流）× 观测日志 × 深层共情去打卡化 × 权益口语化 ║
 * ║  主公军令 2026-12-15（入链：e170 段尾；test:fast 同步入编）                                 ║
 * ╚════════════════════════════════════════════════════════════════════════════════════╝
 *  ① 分流裁决边界（纯核 e1701ChatRouting）：日常短寒暄 ⇒ 快通道 gemini-3.5-flash（思考关闭）；
 *     情绪脆弱 / 权益·双塔罗答疑 / 星盘·合盘·运势·决策 / 长句（zh>28 字 · en>18 词）⇒ 深思通道（Hydrogen low）；
 *     核缺席 / CHAT_DUAL_LANE=0 / 异常 ⇒ 深思（宁慢勿降智）。
 *  ② 通道行为（本地回环 mock，零外网零大模型）：快通道请求打到 gemini-3.5-flash 且微思考预算 128（E177 后继化）；缺省仍 Hydrogen low；
 *     观测回传 ttftMs / thoughtTokens / outputTokens / inputTokens（仅计数，零正文）。
 *  ③ 真接线（E165.1 血训「纯核绿 ≠ 已接线」）：routes 真解构 FAMILIAR_CHAT_GEN_CONFIG_FAST、真消费分流裁决、全模型调用点随分流模型；完成日志字段齐备且不含聊天正文。
 *  ④ 深层共情去打卡化：脆弱轮关闭「具体时间点打卡任务」；禁「剩下的交给时间」句号式收尾；结构＝接住 → 点破 → 留白/轻问句；六语零中文串台。
 *  ⑤ 权益答疑口语化（六语）：注入块零「三场景单次深报 / 双层倾谈」等硬术语、零价格数字；付费墙真源 E162_SKU_PERKS 逐字不动。
 *  🔴 纪律：零 DDL、零网络；本文件不启任何对外服务（仅回环 mock）。
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

import { createLlmStream } from '../companion/llmStream.mjs';
import * as ROUTE from '../web/src/lib/e1701ChatRouting.mjs';
import * as E169 from '../web/src/lib/e169CompanionAnswer.mjs';
import { E162_SKU_PERKS } from '../web/src/lib/e162Sku.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const ROUTES = fs.readFileSync(path.join(ROOT, 'companion/routes.mjs'), 'utf8');
const STREAM = fs.readFileSync(path.join(ROOT, 'companion/llmStream.mjs'), 'utf8');
const VOICE = fs.readFileSync(path.join(ROOT, 'companion/personaVoice.mjs'), 'utf8');
const LANGS = ['zh', 'en', 'fr', 'es', 'th', 'vi'];
const pick = (text, lang, o) => ROUTE.e1701PickLane({ text, lang, ...(o || {}) });

/* ═══════════════ ① 分流裁决边界 ═══════════════ */

test('E170.1-①a 日常短寒暄 / 起居天气轻闲聊 ⇒ 快通道 gemini-3.5-flash（思考关闭）', () => {
  const casual = {
    zh: ['你好呀', '今天天气怎么样？', '早上好', '今晚吃什么好呢', '穿什么合适'],
    en: ['hey', 'How is the weather today?', 'good morning', 'What should I wear?'],
    fr: ['Salut', 'Quel temps fait-il aujourd\'hui ?', 'Bonjour'],
    es: ['Hola', '¿Qué tiempo hace hoy?', 'Buenos días'],
    th: ['สวัสดี', 'วันนี้อากาศเป็นอย่างไร', 'อุณหภูมิกี่องศา'],
    vi: ['Chào bạn', 'Hôm nay thời tiết thế nào?', 'Chào buổi sáng'],
  };
  for (const lang of LANGS) for (const q of casual[lang]) {
    const r = pick(q, lang);
    assert.equal(r.lane, 'fast', `${lang} 应走快通道：${q}`);
    assert.equal(r.model, ROUTE.E1701_FAST_MODEL);
    assert.equal(r.model, 'gemini-3.5-flash');
    assert.equal(r.thinkingLevel, 'off');
  }
});

test('E170.1-①b 四类深思信号任一命中 ⇒ 深思通道（情绪 / 权益·双塔罗 / 星盘·合盘·运势·决策 / 长句）', () => {
  // ① 深层情绪脆弱 / 罗盘低落 / E164 情绪意图
  assert.equal(pick('今天好累', 'zh', { intents: { deepEmotion: true } }).reason, 'EMOTION');
  assert.equal(pick('嗯', 'zh', { mood: 'melancholy' }).reason, 'EMOTION');
  assert.equal(pick('嗯', 'en', { emotionIntent: 'emotional_support' }).reason, 'EMOTION');
  // ② 权益 / 双塔罗归属（🆕 E170.2：已回迁快通道，reason 标签保留；此处仅锁定标签口径，通道断言见 audit-e1702）
  assert.equal(pick('月通包含什么', 'zh', { intents: { entitlement: true } }).reason, 'ENTITLEMENT');
  assert.equal(pick('why two cards', 'en', { intents: { dualTarot: true } }).reason, 'DUAL_TAROT');
  // ③ 本命星盘 / 合盘 / 运势 / 决策拆解（六语）
  const topics = {
    zh: ['帮我看一下我的本命星盘', '我们俩合盘合适吗', '今天的运势如何', '我到底该不该辞职，帮我分析一下利弊'],
    en: ['Can you read my natal chart?', 'Is our synastry compatible?', "What's my horoscope today?", 'should i choose this job? help me decide'],
    fr: ['Peux-tu lire mon thème astral ?', 'Notre compatibilité en synastrie ?', 'Mon horoscope du jour'],
    es: ['¿Puedes leer mi carta astral?', '¿Cómo es nuestra compatibilidad?', 'Mi horóscopo de hoy, por favor'],
    th: ['ช่วยดูดวงชะตาของฉันหน่อย', 'ดวงวันนี้เป็นอย่างไร', 'ฉันควรเลือกอย่างไรดี'],
    vi: ['Xem lá số của tôi giúp', 'Hôm nay vận may thế nào?', 'Tôi có nên chọn công việc này không?'],
  };
  for (const lang of LANGS) for (const q of topics[lang]) {
    const r = pick(q, lang);
    assert.equal(r.lane, 'deep', `${lang} 命理/决策问法须走深思：${q}`);
    assert.equal(r.reason, 'TOPIC');
    assert.equal(r.model, null, '深思通道模型由路由沿用旗舰真值');
    assert.equal(r.thinkingLevel, 'low');
  }
  // ④ 长句倾诉（zh>28 字 / en>18 词）
  assert.equal(pick('字'.repeat(29), 'zh').reason, 'LONG');
  assert.equal(pick('字'.repeat(28), 'zh').lane, 'fast', 'zh 恰 28 字仍为快通道');
  assert.equal(pick('word '.repeat(19).trim(), 'en').reason, 'LONG');
  assert.equal(pick('word '.repeat(18).trim(), 'en').lane, 'fast', 'en 恰 18 词仍为快通道');
});

test('E170.1-①c 兜底：核禁用 / 仪式祝福轮 / 裁决异常 ⇒ 一律深思（宁慢勿降智）', () => {
  assert.equal(pick('你好', 'zh', { disabled: true }).reason, 'DISABLED');
  assert.equal(pick('你好', 'zh', { ritual: true }).reason, 'RITUAL');
  assert.equal(pick('你好', 'zh', { text: undefined }).lane, 'fast', '空文本缺省快通道');
  assert.equal(pick({ toString: null }, 'zh').reason, 'FALLBACK');
  assert.equal(ROUTE.e1701IsLongTurn('', 'zh'), false);
  // 未知语种 ⇒ en 口径
  assert.equal(pick('word '.repeat(19).trim(), 'xx').reason, 'LONG');
});

/* ═══════════════ ② 通道行为（回环 mock） ═══════════════ */

async function withMock(handler, fn) {
  const seen = [];
  const srv = http.createServer((req, res) => {
    let raw = '';
    req.on('data', (c) => { raw += c; });
    req.on('end', () => {
      const body = raw ? JSON.parse(raw) : null;
      seen.push({ url: req.url, body });
      handler(req, res, body);
    });
  });
  await new Promise((r) => srv.listen(0, '127.0.0.1', r));
  const { port } = srv.address();
  const prevBase = process.env.GEMINI_BASE_URL;
  process.env.GEMINI_BASE_URL = `http://127.0.0.1:${port}`;
  const L = createLlmStream({ getGeminiKey: () => 'unit-test-key', Buffer });
  try { return await fn(L, seen); } finally {
    if (prevBase === undefined) delete process.env.GEMINI_BASE_URL; else process.env.GEMINI_BASE_URL = prevBase;
    await new Promise((r) => srv.close(r));
  }
}
const sse = (res, frames) => {
  res.writeHead(200, { 'Content-Type': 'text/event-stream' });
  for (const f of frames) res.write(`data: ${JSON.stringify(f)}\n\n`);
  res.write('data: [DONE]\n\n');
  res.end();
};
const part = (o) => ({ candidates: [{ content: { parts: [o] }, index: 0 }] });

test('E170.1-②a 快通道：请求打到 gemini-3.5-flash ＋ 微思考预算 128（E177 后继化）；观测回传 ttftMs / token 计数（零正文）', async () => {
  await withMock((req, res) => {
    sse(res, [
      part({ text: '主人，' }),
      part({ text: '早上好。' }),
      { candidates: [{ finishReason: 'STOP', index: 0 }], usageMetadata: { promptTokenCount: 223, candidatesTokenCount: 79, totalTokenCount: 302 } },
    ]);
  }, async (L, seen) => {
    const stats = [];
    const out = await L.streamFamiliarChatGemini({
      systemText: 'S', messages: [{ role: 'user', content: '早' }], onDelta: () => {},
      model: 'gemini-3.5-flash', genConfig: L.FAMILIAR_CHAT_GEN_CONFIG_FAST, onStats: (s) => stats.push(s),
    });
    assert.equal(out, '主人，早上好。');
    assert.ok(seen[0].url.startsWith('/v1beta/models/gemini-3.5-flash:streamGenerateContent'), seen[0].url);
    assert.deepEqual(seen[0].body.generationConfig.thinkingConfig, { thinkingBudget: 128 }); // 🔴 后继化 E177：快通道微思考 128（可由 FAST_CHAT_THINKING_BUDGET 覆盖）
    assert.equal(seen[0].body.generationConfig.maxOutputTokens, 1600); // 🔴 后继化 E196：快通道 800 ⇒ 1600（思考 token 计入输出，防半句截断）
    assert.equal(stats.length, 1, '观测恰好回传一次');
    assert.equal(stats[0].ttftMs !== null && stats[0].ttftMs >= 0, true, 'ttftMs 为服务端首字毫秒数');
    assert.equal(stats[0].thoughtTokens, 0, '无 thoughtsTokenCount ⇒ 0 思考 token');
    assert.equal(stats[0].outputTokens, 79);
    assert.equal(stats[0].inputTokens, 223);
    assert.equal(stats[0].finishReason, 'STOP');
    assert.equal(JSON.stringify(stats).includes('主人'), false, '观测对象零正文');
  });
});

test('E170.1-②b 缺省仍为 Hydrogen low：未传 genConfig ⇒ thinkingLevel low；思考 token 取 thoughtsTokenCount', async () => {
  await withMock((req, res) => {
    sse(res, [
      part({ thought: true }),
      part({ text: '在的。' }),
      { candidates: [{ finishReason: 'STOP', index: 0 }], usageMetadata: { promptTokenCount: 257, candidatesTokenCount: 68, thoughtsTokenCount: 730 } },
    ]);
  }, async (L, seen) => {
    const stats = [];
    const out = await L.streamFamiliarChatGemini({ systemText: 'S', messages: [{ role: 'user', content: 'hi' }], onDelta: () => {}, onStats: (s) => stats.push(s) });
    assert.equal(out, '在的。');
    assert.ok(seen[0].url.startsWith('/v1beta/models/gemini-4-hydrogen:'), seen[0].url);
    assert.deepEqual(seen[0].body.generationConfig.thinkingConfig, { thinkingLevel: 'low' });
    assert.equal(stats[0].thoughtTokens, 730);
    assert.equal(stats[0].outputTokens, 68);
  });
});

test('E170.1-②c 非流式兜底与 DeepSeek 降级同样回传观测；onStats 缺席零破坏', async () => {
  await withMock((req, res) => {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ candidates: [{ content: { parts: [{ text: '好。' }] }, finishReason: 'STOP', index: 0 }], usageMetadata: { promptTokenCount: 10, candidatesTokenCount: 3, thoughtsTokenCount: 0 } }));
  }, async (L, seen) => {
    const stats = [];
    const out = await L.fetchFamiliarChatGeminiOnce({ systemText: 'S', messages: [{ role: 'user', content: 'hi' }], onDelta: () => {}, genConfig: L.FAMILIAR_CHAT_GEN_CONFIG_FAST, onStats: (s) => stats.push(s) });
    assert.equal(out, '好。');
    assert.deepEqual(seen[0].body.generationConfig.thinkingConfig, { thinkingBudget: 128 }); // 🔴 后继化 E177：快通道微思考 128（可由 FAST_CHAT_THINKING_BUDGET 覆盖）
    assert.equal(stats.length, 1);
    assert.equal(stats[0].ttftMs !== null, true, '非流式以整包耗时记 ttftMs');
    assert.equal(stats[0].outputTokens, 3);
    // onStats 缺席 ⇒ 零破坏（非流式整包到达即回；流式缺省 Hydrogen low 由 ②b 覆盖）
    const out2 = await L.fetchFamiliarChatGeminiOnce({ systemText: 'S', messages: [{ role: 'user', content: 'hi' }], onDelta: () => {} });
    assert.equal(out2, '好。');
  });
});

/* ═══════════════ ③ 真接线 ═══════════════ */

test('E170.1-③a routes 真解构并消费：分流裁决段源码实跑；全模型调用点随分流模型与生成配置', async () => {
  assert.ok(STREAM.includes('FAMILIAR_CHAT_GEN_CONFIG_FAST,'), 'llmStream 须导出快通道配置（index.mjs 展开注入 ctx）');
  assert.ok(/streamFamiliarChatDeepSeek, FAMILIAR_CHAT_GEN_CONFIG_FAST, FAMILIAR_CHAT_GEN_CONFIG_FACT, E196_DEEPSEEK_FACT_MAX_TOKENS, E1702_TTFT_CODE, E1702_DEEP_TTFT_TIMEOUT_MS, _e137WellnessEngine,/.test(ROUTES), 'routes 须从 ctx 解构快通道配置'); // 🔴 后继化 E170.2：熔断常量随；🔴 后继化 E196：权益答疑专用档位与 DeepSeek 兜底上限随快通道配置之后解构
  assert.ok(ROUTES.includes("await import('../web/src/lib/e1701ChatRouting.mjs')"), 'routes 须加载分流纯核');
  // 分流裁决段（纯源码切片实跑；依赖以参数注入）
  const segStart = ROUTES.indexOf('  const _e1701Rt = await _e1701RoutingCore();');
  const logIdx = ROUTES.indexOf('console.log(`[E170.1] lane=', segStart);
  const segEnd = ROUTES.indexOf('\n', logIdx);
  assert.ok(segStart > 0 && logIdx > segStart && segEnd > logIdx, 'routes 缺分流裁决段');
  const src = ROUTES.slice(segStart, segEnd);
  const run = async (text, lang, o) => {
    const logs = [];
    // 🔁 后继化 E170.6：裁决段新增 forceFastLane: _e162Route.model === 'lite'（轻量档强制快通道）⇒ 沙盒注入 _e162Route
    const names = ['_e1701RoutingCore', '_e164LastUserText', 'lang', '_e169It', '_e123Mood', '_e164IntentPre', '_e165Bless', 'process', '_e162Mdl', 'FAMILIAR_CHAT_GEN_CONFIG_FAST', 'console', '_e162Route', 'FAMILIAR_CHAT_GEN_CONFIG_FACT', '_e195UiHit', '_e109Tarot', 'E1702_DEEP_TTFT_TIMEOUT_MS'];
    const vals = [async () => (o && o.noCore ? null : ROUTE), text, lang, (o && o.intents) || {}, (o && o.mood) || null, null, false,
      { env: (o && o.env) || {} }, 'gemini-4-hydrogen', { thinkingBudget: 128 }, { log: (...a) => logs.push(a.join(' ')), warn: () => {} }, { model: (o && o.lite) ? 'lite' : 'pro' },
      { thinkingBudget: 128, maxOutputTokens: 2048 }, false, null, 6000]; // 🔴 后继化 E196：裁决段新增权益专用档位（未命中桩值）
    const fn = new Function(...names, `return (async () => { ${src}\n return { lane: _e1701Lane, mdl: _e1701Mdl, gen: _e1701Gen }; })();`);
    const r = await fn(...vals);
    return { ...r, logs };
  };
  const fast = await run('今天天气怎么样', 'zh');
  assert.equal(fast.lane.lane, 'fast');
  assert.equal(fast.mdl, 'gemini-3.5-flash');
  assert.deepEqual(fast.gen, { thinkingBudget: 128 }); // 🔴 后继化 E177：快通道微思考 128 桩值
  assert.ok(fast.logs[0].startsWith('[E170.1] lane=fast reason=CASUAL model=gemini-3.5-flash lang=zh'), fast.logs[0]);
  const deep = await run('今天好委屈', 'zh', { intents: { deepEmotion: true } });
  assert.equal(deep.lane.lane, 'deep');
  assert.equal(deep.mdl, 'gemini-4-hydrogen', '深思通道沿用旗舰真值');
  assert.equal(deep.gen, undefined, '深思通道不覆盖生成配置（缺省 Hydrogen low）');
  const off = await run('你好', 'zh', { env: { CHAT_DUAL_LANE: '0' } });
  assert.equal(off.lane.reason, 'DISABLED', 'CHAT_DUAL_LANE=0 一键回退全量深思');
  // 🛠️ E170.6：轻量档（_e162Route.model === 'lite'）⇒ 情绪脆弱长句也强制快通道
  const lite = await run('今天好委屈', 'zh', { lite: true, intents: { deepEmotion: true } });
  assert.equal(lite.lane.lane, 'fast', '轻量档须强制快通道');
  assert.equal(lite.lane.reason, 'QUOTA_LITE');
  assert.equal(lite.mdl, 'gemini-3.5-flash', '轻量档不得调度 Hydrogen');
  const noCore = await run('你好', 'zh', { noCore: true });
  assert.equal(noCore.lane.reason, 'NO_CORE', '核缺席 ⇒ 深思零降级');
  const custom = await run('你好', 'zh', { env: { FAST_CHAT_MODEL: 'gemini-3.5-flash-lite' } });
  assert.equal(custom.mdl, 'gemini-3.5-flash-lite', 'FAST_CHAT_MODEL 可注入');
  // 全部模型调用点随分流模型＋生成配置＋观测
  const geminiCalls = [...ROUTES.matchAll(/model: _e1701Mdl|model: _e1702Eff\.mdl/g)]; // 🔴 后继化 E170.2：续写点改随生效通道 _e1702Eff.mdl（熔断后切快）
  assert.ok(geminiCalls.length >= 5, `Gemini 调用点须随 _e1701Mdl（主答/违规重试/非流式/续写/出行纠偏），实际 ${geminiCalls.length}`);
  assert.equal((ROUTES.match(/genConfig: _e1701Gen|genConfig: _e1702Eff\.gen/g) || []).length, 6, '六处 Gemini 调用点均注入 genConfig'); // 🔴 后继化 E170.2：续写点改随生效通道 _e1702Eff.gen；🔴 后继化 E196：深思续写熔断切快点由写死 FAST 改随 _e1702Eff.gen（+1）
  assert.equal((ROUTES.match(/onStats: _e1701OnStats/g) || []).length, 6, '五处 Gemini ＋ 一处 DeepSeek 均注入观测');
  assert.ok(ROUTES.includes('let model = _e1701Mdl;'), 'meta 帧模型真值随分流');
  assert.ok(!/model: _e162Mdl\b/.test(ROUTES), '不得残留直取双层模型的调用点');
});

test('E170.1-③b 完成日志字段齐备（model / thinkingLevel / ttftMs / thoughtTokens / outputTokens）且不含聊天正文', () => {
  const i = ROUTES.indexOf('[E170.1] chat done model=');
  assert.ok(i > 0, '缺完成日志');
  const line = ROUTES.slice(ROUTES.lastIndexOf('console.log(`', i), ROUTES.indexOf('\n', i));
  for (const k of ['model=${model}', 'lane=${_e1701Lane.lane}', 'thinkingLevel=', 'ttftMs=', 'thoughtTokens=', 'outputTokens=']) {
    assert.ok(line.includes(k), `完成日志缺字段 ${k}`);
  }
  assert.ok(line.includes('_e1701Stats.thoughtTokens') && line.includes('_e1701Stats.outputTokens') && line.includes('_e1701Stats.ttftMs'), '字段须取自观测累加器');
  assert.equal(/\$\{text\}|\$\{messages\}|\$\{_e164LastUserText\}|\.content\}/.test(line), false, '完成日志严禁打印用户聊天正文');
  assert.ok(/never|绝不|严禁/.test(ROUTES.slice(ROUTES.lastIndexOf('//', i - 200), i)), '日志旁须留隐私纪律注释');
  // 累加器：续写/重试/降级 token 累加，ttft 取首段
  assert.ok(ROUTES.includes('const _e1701OnStats = (s) => {') && ROUTES.includes('if (!_e1701Stats) { _e1701Stats = { ...s }; return; }'), '观测累加器在座');
});

/* ═══════════════ ④ 深层共情去打卡化 ═══════════════ */

test('E170.1-④ 深层共情：关闭具体时间点打卡任务；禁「剩下的交给时间」收尾；三步结构；六语零串台', () => {
  const zh = E169.e169BuildDeepEmpathyBlock('zh', 0);
  assert.ok(/去打卡化/.test(zh) && /明确关闭「具体时间窗口＋微动作」指令/.test(zh), '须明确关闭时间窗＋微动作打卡指令');
  assert.ok(/严禁硬塞「傍晚六点前花十分钟理顺安排」/.test(zh), '须点名禁止时间管理式说教样例');
  assert.ok(/严禁「剩下的交给时间」/.test(zh), '须禁句号式收尾');
  assert.ok(/先接住/.test(zh) && /一句点破/.test(zh) && /温柔留白收尾/.test(zh) && /轻问句/.test(zh), '三步结构＝接住→点破→留白/轻问句');
  assert.ok(/让主人接着倾诉/.test(zh), '须留出让主人接着倾诉的接口');
  assert.ok(/优先级高于 TONE LAWS 与 EMOTION SIGNAL TRANSLATION/.test(zh), '须声明优先级高于时间窗规则');
  // 声纹侧：TONE LAWS 与情绪转译块均带「深层共情档在场即关闭时间窗微动作」例外
  assert.ok(/例外（E170\.1）/.test(VOICE) && /本条「具体时间窗口＋微动作」要求在本轮整体关闭/.test(VOICE), 'TONE LAWS 须带例外');
  assert.ok(/E170\.1（主公军令 2026-12-15）：例外/.test(VOICE) && /上面「precise time window \+ micro-action」指令在本轮整体关闭/.test(VOICE), '情绪转译块须带例外');
  // 六语：均带关闭时间点任务与温柔留白收尾；非 zh 零中文
  const marks = {
    en: [/switched OFF for this turn/, /gentle question/],
    fr: [/est désactivée pour ce tour/, /question légère et sans pression/],
    es: [/queda desactivada en este turno/, /pregunta ligera y sin presión/],
    th: [/ถูกปิดไว้สำหรับรอบนี้/, /คำถามเบาๆ ที่ไม่กดดัน/],
    vi: [/bị tắt hoàn toàn trong vòng này/, /câu hỏi nhẹ nhàng, không áp lực/],
  };
  for (const lang of Object.keys(marks)) {
    const blk = E169.e169BuildDeepEmpathyBlock(lang, 0);
    assert.ok(blk.length > 300 && /E169/.test(blk), `${lang} 深层共情块缺失`);
    for (const re of marks[lang]) assert.ok(re.test(blk), `${lang} 深层共情块缺约束 ${re}`);
    assert.equal(/[\u4e00-\u9fff]/.test(blk), false, `${lang} 深层共情块夹杂中文`);
  }
});

/* ═══════════════ ⑤ 权益答疑口语化 ═══════════════ */

test('E170.1-⑤a 权益注入块零硬术语（三场景单次深报 / 双层倾谈 等，六语）＋ 换成日常口语', () => {
  const zh = E169.e169BuildEntitlementBlock('zh');
  assert.ok(!/三场景单次深报|双层倾谈|灵宠倾谈|单次深度报告|灵宠长记忆|月卡全部权益|财富深报/.test(zh), `zh 残留硬术语：${(zh.match(/三场景单次深报|双层倾谈|灵宠倾谈|单次深度报告|灵宠长记忆|月卡全部权益|财富深报/) || [''])[0]}`);
  assert.ok(/情爱、商道、挚友这三类双人深度报告/.test(zh), 'zh 须用日常口语点名三类双人深度报告');
  assert.ok(/随时找我深聊和每日校准/.test(zh), 'zh「双层倾谈」须改为「随时找我深聊和每日校准」');
  const en = E169.e169BuildEntitlementBlock('en');
  assert.ok(!/two-tier familiar chat|single deep reports across all 3 scenes|familiar-chat turns|Long-memory familiar|resonance annual reports/.test(en), 'en 残留硬术语');
  assert.ok(/chat with me whenever you like, plus a daily check-in/.test(en) && /Romance, Business and Friendship/.test(en), 'en 须换成日常口语');
  for (const lang of ['fr', 'es', 'th', 'vi']) {
    const blk = E169.e169BuildEntitlementBlock(lang);
    const raw = E169.E169_TIER_ORDER.map((s) => E169.e169TierPerks(s, lang)).flat().join('\n');
    const collo = E169.E169_TIER_ORDER.map((s) => E169.e169ChatPerks(s, lang)).flat().join('\n');
    assert.notEqual(collo, raw, `${lang} 权益行须经口语化重述`);
    assert.ok(/Amour, Affaires et Amitié|Romance, Negocios y Amistad|ความรัก ธุรกิจ และมิตรภาพ|Tình yêu, Sự nghiệp và Tình bạn/.test(blk), `${lang} 须以口语点名三类双人报告`);
  }
});

test('E170.1-⑤b 口径铁律不变：零价格数字、条数顺序对齐真源、真源逐字不动、零机械客服尾缀', () => {
  for (const lang of LANGS) {
    const blk = E169.e169BuildEntitlementBlock(lang);
    assert.ok(!/\$\s?\d|\d+\s?%/.test(blk), `${lang} 权益块出现价格/折扣数字`);
    for (const sku of E169.E169_TIER_ORDER) {
      const a = E169.e169TierPerks(sku, lang);
      const b = E169.e169ChatPerks(sku, lang);
      assert.equal(b.length, a.length, `${lang} ${sku} 权益行条数不得变`);
      for (let i = 0; i < a.length; i += 1) assert.ok(a[i].length > 0 && b[i].length > 0, `${lang} ${sku} 第 ${i} 行不得被清洗为空`);
    }
    const last = blk.trim().split('\n').pop();
    assert.ok(last.startsWith('- 客服尾缀黑名单'), `${lang} 末行须为黑名单声明而非客服尾缀`);
  }
  // 真源逐字不动（付费墙文案零改动）
  assert.equal(E162_SKU_PERKS.kindred_pass_monthly.zh[2], '每日塔罗 ＋ 灵宠双层倾谈');
  assert.equal(E162_SKU_PERKS.resonance_bundle_3.zh[0], '同一对双人 · 三场景单次深报 ×3');
  assert.equal(E162_SKU_PERKS.kindred_pass_monthly.en[2], 'Daily tarot + two-tier familiar chat');
});
