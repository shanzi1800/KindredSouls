/**
 * ╔════════════════════════════════════════════════════════════════════════════════════╗
 * ║  audit-e1702-ttft-breaker —— 产线 30 秒卡顿溯源修复：权益/双塔罗回迁快通道 × 深思通道 6 秒首字熔断 ║
 * ║  主公军令 2026-12-15（入链：e170 段尾；test:fast 同步入编）                                 ║
 * ╚════════════════════════════════════════════════════════════════════════════════════╝
 *  ① 分流：付费权益答疑 / 双塔罗归属解惑 ⇒ 快通道 gemini-3.5-flash（关闭思考）；「塔罗/运势」字样与长句阈值不误伤；
 *     仅夹带情绪脆弱或深度决策拆解措辞时留深思；E169/E170.1 权益口语化·零价格·禁客服尾缀注入块照常（与通道无关）。
 *  ② 熔断（回环 mock，零外网零大模型）：深思通道逾窗未吐首个可见正文字符 ⇒ abort() 中止上游、零 delta 落盘、
 *     抛 E1702_DEEP_TTFT_TIMEOUT；首字窗内抵达 ⇒ 计时器清除、整段流式（即便总耗时超窗）完整输出不误熔断；
 *     思考片段不计首字；非流式同款；缺省窗 6000ms 且 DEEP_LANE_TTFT_TIMEOUT_MS 可配。
 *  ③ 接管：熔断后无感切 gemini-3.5-flash 正常输出正文并记 fallbackReason: deep_ttft_timeout / deepWaitMs；
 *     Hydrogen 恰好 1 次请求（严禁二次重试）；快通道亦异常 ⇒ 按既有链路降级 DeepSeek。
 *  ④ 真接线（E165.1 血训「纯核绿 ≠ 已接线」）：routes 解构熔断常量、五处深思调用挂窗、catch 链分支次序、完成日志字段。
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

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const ROUTES = fs.readFileSync(path.join(ROOT, 'companion/routes.mjs'), 'utf8');
const STREAM = fs.readFileSync(path.join(ROOT, 'companion/llmStream.mjs'), 'utf8');
const LANGS = ['zh', 'en', 'fr', 'es', 'th', 'vi'];
const CODE = 'E1702_DEEP_TTFT_TIMEOUT';
const pick = (text, lang, o) => ROUTE.e1701PickLane({ text, lang, ...(o || {}) });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/* ═══════════════ ① 分流：权益 / 双塔罗回迁快通道 ═══════════════ */

test('E170.2-①a 询问月通/年报权益与双塔罗差异 ⇒ 快通道 gemini-3.5-flash（关闭思考），六语', () => {
  const qs = {
    zh: ['月通包含什么权益', '年报里都有哪些内容？', '为什么有两张塔罗牌，有什么区别'],
    en: ['What does the monthly pass include?', 'Why are there two tarot cards?', "What's the difference between them?"],
    fr: ['Que comprend le pass mensuel ?', 'Pourquoi y a-t-il deux cartes de tarot ?'],
    es: ['¿Qué incluye el pase mensual?', '¿Por qué hay dos cartas de tarot?'],
    th: ['_pass_monthly_ รวมอะไรบ้าง', '_two_cards_ ต่างกันอย่างไร'],
    vi: ['Gói tháng bao gồm những gì?', 'Tại sao có hai lá bài tarot?'],
  };
  for (const lang of LANGS) for (const q of qs[lang]) {
    for (const intents of [{ entitlement: true }, { dualTarot: true }, { entitlement: true, dualTarot: true }]) {
      const r = pick(q, lang, { intents });
      assert.equal(r.lane, 'fast', `${lang} 权益/双塔罗问法须走快通道：${q}`);
      assert.equal(r.model, 'gemini-3.5-flash');
      assert.equal(r.thinkingLevel, 'off');
    }
  }
  // 真实 E169 意图探测（zh）端到端：问月通权益 / 双塔罗差异 ⇒ 快通道
  const real = ['月通到底包含哪些权益？', '年报和月通有什么区别，为什么值得开通', '为什么我的报告里有两个塔罗牌？它们有什么区别', '月通里的每日塔罗和报告主牌是一回事吗'];
  for (const q of real) {
    const it = E169.e169DetectIntents(q, 'zh');
    assert.ok(it.entitlement || it.dualTarot, `E169 须识别权益/双塔罗意图：${q}`);
    const r = pick(q, 'zh', { intents: it });
    assert.equal(r.lane, 'fast', `真实意图轮须走快通道：${q}`);
    assert.equal(r.model, 'gemini-3.5-flash');
    assert.ok(['ENTITLEMENT', 'DUAL_TAROT'].includes(r.reason), `reason 保留真值型标签便于日志对照：${r.reason}`);
  }
});

test('E170.2-①b 防误伤：权益/双塔罗句即便略长或夹带「塔罗/运势/星盘」字样仍走快通道；仅情绪脆弱或深度决策拆解留深思', () => {
  const long = '我前段时间开通了月通，想确认一下月通里面到底包含哪些权益，和年报比起来又有哪些不一样的地方，能帮我讲讲吗';
  assert.ok(ROUTE.e1701IsLongTurn(long, 'zh'), '样例须为长句（>28 字）');
  assert.equal(pick(long, 'zh', { intents: { entitlement: true } }).lane, 'fast', '长句阈值不得把权益句误判回深思');
  assert.equal(pick('月通的每日塔罗运势是怎么算的', 'zh', { intents: { dualTarot: true } }).reason, 'DUAL_TAROT', '「塔罗/运势」字样不得误伤双塔罗归属解惑');
  assert.equal(pick('年报里的本命星盘解读包含在权益里吗', 'zh', { intents: { entitlement: true } }).lane, 'fast', '「星盘」字样不得误伤权益答疑');
  assert.equal(pick('word '.repeat(30).trim(), 'en', { intents: { entitlement: true } }).lane, 'fast', 'en 长句阈值同样不误伤');
  // 仅当同句夹带明显情绪脆弱 / 委屈 ⇒ 深思
  assert.equal(pick('月通包含什么', 'zh', { intents: { entitlement: true, deepEmotion: true } }).reason, 'EMOTION');
  assert.equal(pick('月通包含什么', 'zh', { intents: { entitlement: true }, mood: 'melancholy' }).reason, 'EMOTION');
  assert.equal(pick('月通包含什么', 'zh', { intents: { dualTarot: true }, emotionIntent: 'emotional_support' }).reason, 'EMOTION');
  // 仅当同句夹带深度决策拆解措辞 ⇒ 深思（六语）
  const dec = {
    zh: '月通权益和我的本命星盘比起来我该怎么选',
    en: 'Given the monthly perks, should i choose the annual pass? help me decide',
    fr: 'Avec le pass mensuel, devrais-je choisir le rapport annuel ?',
    es: 'Con el pase mensual, ¿debería elegir el informe anual?',
    th: 'ด้วยสิทธิ์แพ็กเดือน ฉันควรเลือกอย่างไรดี',
    vi: 'Với gói tháng, tôi có nên chọn báo cáo năm không?',
  };
  for (const lang of LANGS) {
    const r = pick(dec[lang], lang, { intents: { entitlement: true } });
    assert.equal(r.lane, 'deep', `${lang} 夹带决策拆解须留深思`);
    assert.equal(r.reason, 'FACT_QA_DECISION');
    assert.equal(r.thinkingLevel, 'low');
  }
  // 仪式轮 / 一键回退不变
  assert.equal(pick('月通包含什么', 'zh', { intents: { entitlement: true }, ritual: true }).reason, 'RITUAL');
  assert.equal(pick('月通包含什么', 'zh', { intents: { entitlement: true }, disabled: true }).reason, 'DISABLED');
});

test('E170.2-①c 深思通道仍专注承接：情绪脆弱倾诉 / 复杂本命星盘·合盘拆解 / 长句深度倾诉', () => {
  const deep = {
    zh: ['今天好委屈，感觉谁都不理解我', '帮我看一下我的本命星盘，月亮星座说明什么', '我们俩合盘合适吗，帮我分析一下', '字'.repeat(29)],
    en: ['I feel so hurt and nobody gets me', 'Can you read my natal chart and explain my moon sign?', 'Is our synastry compatible? help me decide', 'word '.repeat(19).trim()],
    th: ['ฉันเศร้ามาก ไม่มีใครเข้าใจ', 'ช่วยดูดวงชะตาของฉันหน่อย', 'ดวงวันนี้เป็นอย่างไร'],
    vi: ['Tôi buồn lắm, không ai hiểu tôi', 'Xem lá số của tôi giúp', 'Hôm nay vận may thế nào?'],
  };
  // 情绪脆弱倾诉走真实 E169 意图（泪点探测 ⇒ deepEmotion）；星盘/合盘/长句走 TOPIC/LONG 规则
  for (const lang of Object.keys(deep)) for (const q of deep[lang]) {
    const r = pick(q, lang, { intents: E169.e169DetectIntents(q, lang) });
    assert.equal(r.lane, 'deep', `${lang} 须走深思：${q}（reason=${r.reason}）`);
  }
  assert.equal(pick('今天好委屈，感觉谁都不理解我', 'zh', { intents: E169.e169DetectIntents('今天好委屈，感觉谁都不理解我', 'zh') }).reason, 'EMOTION');
  // 无权益意图的句子：TOPIC / LONG 规则原样
  assert.equal(pick('今天的运势如何', 'zh').reason, 'TOPIC');
  assert.equal(pick('字'.repeat(29), 'zh').reason, 'LONG');
  assert.equal(pick('你好呀', 'zh').reason, 'CASUAL');
});

test('E170.2-①d E169/E170.1 权益注入块照常：口语化重述、零价格数字、禁客服尾缀；注入按意图而非通道', () => {
  for (const lang of LANGS) {
    const ent = E169.e169BuildEntitlementBlock(lang);
    const dual = E169.e169BuildDualTarotBlock(lang);
    assert.ok(ent.length > 100 && dual.length > 100, `${lang} 权益/双塔罗块缺失`);
    assert.equal(/\$\s?\d|\d+\s?%/.test(ent), false, `${lang} 权益块出现价格/折扣数字`);
    assert.ok(ent.trim().split('\n').pop().startsWith('- 客服尾缀黑名单'), `${lang} 末行须为客服尾缀黑名单`);
    for (const sku of E169.E169_TIER_ORDER) {
      assert.equal(E169.e169ChatPerks(sku, lang).length, E169.e169TierPerks(sku, lang).length, `${lang} ${sku} 口语化重述行数对齐真源`);
      assert.notEqual(E169.e169ChatPerks(sku, lang).join('\n'), E169.e169TierPerks(sku, lang).join('\n'), `${lang} ${sku} 须经口语化重述`);
    }
    if (lang === 'zh') assert.ok(/情爱、商道、挚友这三类双人深度报告/.test(ent) && /随时找我深聊和每日校准/.test(ent), 'zh 口语化重述在座');
  }
  // routes 注入块按 _e169It 意图注入，与分流通道无关 ⇒ 回迁快通道后 100% 照常注入
  const i0 = ROUTES.indexOf('// 🆕 E169（主公军令 2026-12-14）：按需答疑块');
  const i1 = ROUTES.indexOf('// 🆕 E164.1（主公军令 2026-12-07 定稿）', i0);
  assert.ok(i0 > 0 && i1 > i0, '缺 E169 注入块');
  const blk = ROUTES.slice(i0, i1);
  assert.ok(blk.includes('if (_e169It.entitlement)') && blk.includes('_e169.e169BuildEntitlementBlock(lang, { currentTier:'), '权益块按意图注入'); // 🛡️ E195-B 后继化：调用加账号档位透传（意图门控不变）
  assert.ok(blk.includes('if (_e169It.dualTarot)') && blk.includes('_e169.e169BuildDualTarotBlock(lang)'), '双塔罗块按意图注入');
  assert.equal(/_e1701Lane|_e1702Eff|lane ===/.test(blk), false, '注入块不得与分流通道耦合');
});

/* ═══════════════ ②③ 熔断与接管（回环 mock） ═══════════════ */

/** mock 服务：按模型名分流；hydrogen 路由由 h() 决定挂起/吐帧 */
async function withMock(h, fn) {
  const seen = [];
  const srv = http.createServer((req, res) => {
    let raw = '';
    req.on('data', (c) => { raw += c; });
    req.on('end', () => {
      const body = raw ? JSON.parse(raw) : null;
      const rec = { url: req.url, body, closed: false };
      seen.push(rec);
      res.on('close', () => { rec.closed = true; });
      h(rec, req, res, body);
    });
  });
  await new Promise((r) => srv.listen(0, '127.0.0.1', r));
  const { port } = srv.address();
  const prevBase = process.env.GEMINI_BASE_URL;
  process.env.GEMINI_BASE_URL = `http://127.0.0.1:${port}`;
  const L = createLlmStream({ getGeminiKey: () => 'unit-test-key', Buffer });
  try { return await fn(L, seen); } finally {
    if (prevBase === undefined) delete process.env.GEMINI_BASE_URL; else process.env.GEMINI_BASE_URL = prevBase;
    srv.closeAllConnections && srv.closeAllConnections();
    await new Promise((r) => srv.close(r));
  }
}
const isModel = (rec, m) => rec.url.startsWith(`/v1beta/models/${m}:`);
const sseHead = (res) => { res.writeHead(200, { 'Content-Type': 'text/event-stream' }); res.flushHeaders && res.flushHeaders(); };
const frame = (res, o) => res.write(`data: ${JSON.stringify({ candidates: [{ content: { parts: [o] }, index: 0 }] })}\n\n`);
const finish = (res) => { res.write(`data: ${JSON.stringify({ candidates: [{ finishReason: 'STOP', index: 0 }], usageMetadata: { promptTokenCount: 10, candidatesTokenCount: 3, thoughtsTokenCount: 0 } })}\n\n`); res.write('data: [DONE]\n\n'); res.end(); };
const W = 80; // 测试窗（毫秒）：远小于缺省 6000 以提速；缺省值另行断言

test('E170.2-②a 深思逾窗未吐首字 ⇒ abort() 中止上游、零 delta 落盘、抛 E1702_DEEP_TTFT_TIMEOUT（含 deepWaitMs）', async () => {
  await withMock((rec, req, res) => { sseHead(res); /* 挂起：不吐任何正文帧 */ }, async (L, seen) => {
    const deltas = [];
    const t0 = Date.now();
    await assert.rejects(L.streamFamiliarChatGemini({
      systemText: 'S', messages: [{ role: 'user', content: '权益' }], onDelta: (t) => deltas.push(t), model: 'gemini-4-hydrogen', ttftTimeoutMs: W,
    }), (e) => e.code === CODE && e.deepWaitMs >= W && /E1702_DEEP_TTFT_TIMEOUT/.test(e.message));
    assert.equal(deltas.length, 0, '熔断前严禁任何正文落盘');
    assert.ok(Date.now() - t0 < W * 6, '须在窗附近立即中止，不得拖到上游自行结束');
    await sleep(30);
    assert.equal(seen.length, 1, '流式层不得对 Hydrogen 发起二次请求');
    assert.equal(isModel(seen[0], 'gemini-4-hydrogen'), true);
    assert.equal(seen[0].closed, true, '上游连接须被 abort 中止');
  });
});

test('E170.2-②b 思考片段不计首字：仅收到 thought 帧（含带文字的思考摘要）仍熔断，且思考文字不出流口', async () => {
  await withMock((rec, req, res) => { sseHead(res); frame(res, { thought: true }); frame(res, { thought: true, text: '（思考摘要）' }); }, async (L, seen) => {
    const deltas = [];
    await assert.rejects(L.streamFamiliarChatGemini({
      systemText: 'S', messages: [{ role: 'user', content: 'hi' }], onDelta: (t) => deltas.push(t), model: 'gemini-4-hydrogen', ttftTimeoutMs: W,
    }), (e) => e.code === CODE);
    assert.equal(deltas.join(''), '', '思考片段严禁进入出流口');
  });
});

test('E170.2-②c 首字窗内抵达但整段流式总耗时超窗 ⇒ 计时器正确清除、不误熔断、整段完整输出', async () => {
  await withMock(async (rec, req, res) => {
    sseHead(res);
    frame(res, { thought: true });
    await sleep(W / 4);
    frame(res, { text: '主人，' });
    await sleep(W * 1.5); // 首字之后长时间慢吐
    frame(res, { text: '月通包含' });
    await sleep(W * 1.2);
    frame(res, { text: '每日塔罗与深度报告。' });
    finish(res);
  }, async (L) => {
    const deltas = [];
    const stats = [];
    const t0 = Date.now();
    const out = await L.streamFamiliarChatGemini({
      systemText: 'S', messages: [{ role: 'user', content: '权益' }], onDelta: (t) => deltas.push(t), model: 'gemini-4-hydrogen', ttftTimeoutMs: W, onStats: (s) => stats.push(s),
    });
    assert.equal(out, '主人，月通包含每日塔罗与深度报告。');
    assert.equal(deltas.join(''), out, '整段完整输出');
    assert.equal(stats.length, 1);
    assert.ok(stats[0].ttftMs < W, `首字须在窗内：${stats[0].ttftMs}`);
    assert.ok(stats[0].totalMs > W * 2, `整段总耗须显著超窗：${stats[0].totalMs}`);
    assert.ok(Date.now() - t0 > W * 2, '未被熔断提前中断');
  });
});

test('E170.2-②d 非流式路径同款：整包逾窗 ⇒ 熔断；窗内 ⇒ 正常；缺省窗 6000 且 DEEP_LANE_TTFT_TIMEOUT_MS 可配', async () => {
  await withMock(async (rec, req, res) => { await sleep(W * 2); res.writeHead(200, { 'Content-Type': 'application/json' }); res.end(JSON.stringify({ candidates: [{ content: { parts: [{ text: '好。' }] }, finishReason: 'STOP', index: 0 }] })); }, async (L) => {
    const deltas = [];
    await assert.rejects(L.fetchFamiliarChatGeminiOnce({ systemText: 'S', messages: [{ role: 'user', content: 'hi' }], onDelta: (t) => deltas.push(t), model: 'gemini-4-hydrogen', ttftTimeoutMs: W }), (e) => e.code === CODE);
    assert.equal(deltas.length, 0);
  });
  await withMock((rec, req, res) => { res.writeHead(200, { 'Content-Type': 'application/json' }); res.end(JSON.stringify({ candidates: [{ content: { parts: [{ thought: true, text: '思考' }, { text: '好。' }] }, finishReason: 'STOP', index: 0 }] })); }, async (L) => {
    const deltas = [];
    const out = await L.fetchFamiliarChatGeminiOnce({ systemText: 'S', messages: [{ role: 'user', content: 'hi' }], onDelta: (t) => deltas.push(t), model: 'gemini-4-hydrogen', ttftTimeoutMs: W });
    assert.equal(out, '好。');
    assert.equal(deltas.join(''), '好。', '伪流式切块阶段不受窗约束，整段完整');
  });
  // 缺省 / 环境变量（0 或非法 ⇒ 回落 6000）
  const prev = process.env.DEEP_LANE_TTFT_TIMEOUT_MS;
  try {
    delete process.env.DEEP_LANE_TTFT_TIMEOUT_MS;
    assert.equal(createLlmStream({}).E1702_DEEP_TTFT_TIMEOUT_MS, 6000, '缺省 6000ms');
    process.env.DEEP_LANE_TTFT_TIMEOUT_MS = '4500';
    assert.equal(createLlmStream({}).E1702_DEEP_TTFT_TIMEOUT_MS, 4500);
    process.env.DEEP_LANE_TTFT_TIMEOUT_MS = '0';
    assert.equal(createLlmStream({}).E1702_DEEP_TTFT_TIMEOUT_MS, 6000, '0 视为未设 ⇒ 缺省');
    process.env.DEEP_LANE_TTFT_TIMEOUT_MS = 'abc';
    assert.equal(createLlmStream({}).E1702_DEEP_TTFT_TIMEOUT_MS, 6000);
  } finally {
    if (prev === undefined) delete process.env.DEEP_LANE_TTFT_TIMEOUT_MS; else process.env.DEEP_LANE_TTFT_TIMEOUT_MS = prev;
  }
});

test('E170.2-②e 快通道零熔断：ttftTimeoutMs=0 ⇒ 透传原 signal，外层中止原样上抛而非熔断错误', async () => {
  await withMock((rec, req, res) => { sseHead(res); }, async (L) => {
    const ctl = new AbortController();
    setTimeout(() => ctl.abort(), W);
    await assert.rejects(L.streamFamiliarChatGemini({ systemText: 'S', messages: [{ role: 'user', content: 'hi' }], signal: ctl.signal, onDelta: () => {}, model: 'gemini-3.5-flash', genConfig: L.FAMILIAR_CHAT_GEN_CONFIG_FAST }), (e) => e.code !== CODE && e.name === 'AbortError');
    // 外层先中止时即便窗也到点，仍按外层中止上抛（客户端断连不得误记为熔断）
    await withMock((rec, req, res) => { sseHead(res); }, async (L2) => {
      const c2 = new AbortController();
      setTimeout(() => c2.abort(), Math.floor(W / 2));
      await assert.rejects(L2.streamFamiliarChatGemini({ systemText: 'S', messages: [{ role: 'user', content: 'hi' }], signal: c2.signal, onDelta: () => {}, model: 'gemini-4-hydrogen', ttftTimeoutMs: W }), (e) => e.code !== CODE && e.name === 'AbortError');
    });
  });
});

/** routes 接管函数源码切片实跑（依赖以参数注入；Gemini 走真实 llmStream + 回环 mock） */
function loadTakeover(deps) {
  const i0 = ROUTES.indexOf('const _e1702IsBreak = (e) =>');
  const i1 = ROUTES.indexOf('// 🆕 E170.1（主公军令 2026-12-15）：快慢双模分流纯核加载器', i0);
  assert.ok(i0 > 0 && i1 > i0, 'routes 缺快通道接管函数');
  const names = ['streamFamiliarChatGemini', 'fetchFamiliarChatGeminiOnce', 'streamFamiliarChatDeepSeek', 'FAMILIAR_CHAT_GEN_CONFIG_FAST', 'process', 'E1702_TTFT_CODE'];
  const fn = new Function(...names, `${ROUTES.slice(i0, i1)}\nreturn _e1702FastTakeover;`);
  return fn(...deps, CODE);
}

test('E170.2-③a 熔断 ⇒ 无重试立即切 gemini-3.5-flash 正常输出正文；记录 fallbackReason: deep_ttft_timeout / deepWaitMs；Hydrogen 恰 1 次请求', async () => {
  await withMock((rec, req, res) => {
    if (isModel(rec, 'gemini-4-hydrogen')) { sseHead(res); return; } // 深思：挂起不吐字
    if (isModel(rec, 'gemini-3.5-flash') && rec.url.includes('streamGenerateContent')) { sseHead(res); frame(res, { text: '月通包含' }); frame(res, { text: '每日塔罗与深度报告。' }); finish(res); return; }
    res.writeHead(500); res.end('nope');
  }, async (L, seen) => {
    const takeover = loadTakeover([L.streamFamiliarChatGemini, L.fetchFamiliarChatGeminiOnce, L.streamFamiliarChatDeepSeek, L.FAMILIAR_CHAT_GEN_CONFIG_FAST, process]);
    const deltas = [];
    const frames = [];
    const tk = { ctrl: new AbortController(), res: { write: (s) => frames.push(s) }, onDelta: (t) => deltas.push(t), onStats: () => {}, systemText: 'S', messages: [{ role: 'user', content: '月通包含什么' }], ip: 'Milo', name: '', onModel: (m) => { tk.model = m; } };
    // 复刻主链 catch：深思首字熔断 ⇒ _e1702OnBreak ⇒ _e1702FastTakeover
    const fallback = { fallbackReason: null, deepWaitMs: null };
    let broke = null;
    try {
      await L.streamFamiliarChatGemini({ systemText: tk.systemText, messages: tk.messages, signal: tk.ctrl.signal, onDelta: tk.onDelta, model: 'gemini-4-hydrogen', ttftTimeoutMs: W });
      assert.fail('深思挂起须抛熔断');
    } catch (e1) {
      broke = e1;
      assert.equal(e1.code, CODE);
      assert.equal(deltas.length, 0, '熔断严格先于任何正文落盘');
      Object.assign(fallback, { fallbackReason: 'deep_ttft_timeout', deepWaitMs: e1.deepWaitMs });
    }
    const text = await takeover(tk);
    assert.equal(text, '月通包含每日塔罗与深度报告。');
    assert.equal(deltas.join(''), text, '客户端仅收到快通道完整正文：零半截拼贴、零重复');
    assert.equal(tk.model, 'gemini-3.5-flash:ttft-fallback', '模型真值随接管');
    assert.deepEqual(fallback, { fallbackReason: 'deep_ttft_timeout', deepWaitMs: broke.deepWaitMs });
    assert.ok(fallback.deepWaitMs >= W);
    const hydrogen = seen.filter((r) => isModel(r, 'gemini-4-hydrogen')).length;
    const flash = seen.filter((r) => isModel(r, 'gemini-3.5-flash')).length;
    assert.equal(hydrogen, 1, '严禁对 4-hydrogen 再做二次重试');
    assert.equal(flash, 1, '快通道恰好接管一次');
    assert.equal(frames.length, 0, '正常接管不写降级 meta 帧');
  });
});

test('E170.2-③b 快通道亦异常 ⇒ 按既有链路降级 DeepSeek（先发 fallback meta 帧）', async () => {
  await withMock((rec, req, res) => { res.writeHead(500); res.end('nope'); }, async (L) => {
    const dsCalls = [];
    const fakeDs = async (o) => { dsCalls.push(o); o.onDelta('深答。'); return '深答。'; };
    const takeover = loadTakeover([L.streamFamiliarChatGemini, L.fetchFamiliarChatGeminiOnce, fakeDs, L.FAMILIAR_CHAT_GEN_CONFIG_FAST, process]);
    const deltas = [];
    const frames = [];
    const tk = { ctrl: new AbortController(), res: { write: (s) => frames.push(s) }, onDelta: (t) => deltas.push(t), onStats: () => {}, systemText: 'S', messages: [{ role: 'user', content: 'hi' }], ip: 'Sophia', name: 'Me', onModel: (m) => { tk.model = m; } };
    const text = await takeover(tk);
    assert.equal(text, '深答。');
    assert.equal(tk.model, 'deepseek-chat');
    assert.equal(dsCalls.length, 1);
    assert.equal(frames.length, 1);
    assert.equal(JSON.parse(frames[0].slice(6)).meta.fallback, true);
  });
});

/* ═══════════════ ④ 真接线 ═══════════════ */

test('E170.2-④a routes 真接线：解构熔断常量、仅深思通道挂窗、五处深思调用随窗、catch 链次序、辅助函数不占锚窗', () => {
  assert.ok(/E1702_TTFT_CODE, E1702_DEEP_TTFT_TIMEOUT_MS, _e137WellnessEngine,/.test(ROUTES), 'routes 须从 ctx 解构熔断常量');
  assert.ok(STREAM.includes('E1702_TTFT_CODE, E1702_DEEP_TTFT_TIMEOUT_MS,'), 'llmStream 须导出熔断常量（index.mjs 展开注入 ctx）');
  assert.ok(ROUTES.includes("const _e1702TtftMs = _e1701Lane.lane === 'deep' ? E1702_DEEP_TTFT_TIMEOUT_MS : 0;"), '仅深思通道挂窗，快通道零开销');
  assert.equal((ROUTES.match(/ttftTimeoutMs: _e1702TtftMs/g) || []).length, 4, '主答/违规重试/非流式兜底/出行纠偏四处挂窗');
  assert.equal((ROUTES.match(/ttftTimeoutMs: _e1702Eff\.ttft/g) || []).length, 1, '续写随生效通道挂窗（合计五处）');
  // 主 catch 链：违规重试 ⇒ 熔断接管 ⇒ 祝福 deadline ⇒ 断连 ⇒ 续写 ⇒ 非流式兜底
  const iRetry = ROUTES.indexOf('if ((pronViolated || _e1421NameViolated || _e163Violated) && !pronRetried && !_e1421NameRetried) {');
  const iBreak = ROUTES.indexOf('} else if (_e1702IsBreak(e1) && !ctrl.signal.aborted) {');
  const iDeadline = ROUTES.indexOf('} else if (_e1651TimedOut) {', iBreak);
  const iOnce = ROUTES.indexOf("console.warn('[E66] gemini 流式失败，改非流式兜底:'", iBreak);
  assert.ok(iRetry > 0 && iBreak > iRetry && iDeadline > iBreak && iOnce > iDeadline, '熔断分支须先于祝福 deadline 与非流式 Hydrogen 兜底');
  const breakBlk = ROUTES.slice(iBreak, iDeadline);
  assert.ok(breakBlk.includes('_e1702FastTakeover(_e1702Tk)') && breakBlk.includes('_e1702OnBreak(e1)'));
  assert.equal(/_e1701Mdl|_e1701Gen|streamFamiliarChatGemini\(/.test(breakBlk), false, '熔断分支严禁再碰 Hydrogen');
  // 辅助函数位于搬入体标记之外 ⇒ 不占 server.js 原位锚窗
  const iBodyEnd = ROUTES.indexOf('// @companion-body-end');
  assert.ok(ROUTES.indexOf('async function _e1702FastTakeover(o) {') > iBodyEnd && ROUTES.indexOf('const _e1702IsBreak = (e)') > iBodyEnd);
  assert.ok(ROUTES.includes("const _e1702FastMdl = () => (String(process.env.FAST_CHAT_MODEL || 'gemini-3.5-flash')"), '快通道模型可注入');
});

test('E170.2-④b 完成日志补齐 fallbackReason / deepWaitMs（零正文）；首字判定先于出流口', () => {
  const i = ROUTES.indexOf('[E170.1] chat done model=');
  assert.ok(i > 0);
  const line = ROUTES.slice(ROUTES.lastIndexOf('console.log(`', i), ROUTES.indexOf('\n', i));
  assert.ok(line.includes("fallbackReason=${_e1702Fallback ? _e1702Fallback.fallbackReason : 'none'}"), '缺 fallbackReason');
  assert.ok(line.includes("deepWaitMs=${_e1702Fallback ? _e1702Fallback.deepWaitMs : 'n/a'}"), '缺 deepWaitMs');
  assert.equal(/\$\{text\}|\$\{messages\}|\$\{_e164LastUserText\}/.test(line), false, '完成日志严禁打印用户聊天正文');
  assert.ok(ROUTES.includes("fallbackReason: 'deep_ttft_timeout'"), '熔断原因口径 deep_ttft_timeout');
  const warn = ROUTES.slice(ROUTES.indexOf('const _e1702OnBreak = (e) =>'), ROUTES.indexOf('\n', ROUTES.indexOf('const _e1702OnBreak = (e) =>')));
  assert.equal(/\$\{text\}|\$\{messages\}|\$\{_e164LastUserText\}/.test(warn), false, '熔断留痕严禁打印用户聊天正文');
  // llmStream：首个可见正文抵达 ⇒ 先解除计时再出流；ttft 计时起点在发请求之前
  const iFn = STREAM.indexOf('async function streamFamiliarChatGemini(');
  const iFnEnd = STREAM.indexOf('/** 🆕 E170.1：耗时与成本观测回传', iFn);
  const body = STREAM.slice(iFn, iFnEnd);
  assert.ok(body.indexOf('_e1702G.onFirstChar()') < body.indexOf('onDelta(txt);'), '首字解除计时须先于出流');
  assert.ok(body.indexOf('const _e1701T0 = Date.now();') < body.indexOf('let r = await post(_e1701Gen);'), 'ttft 计时起点须在发出请求之前（修复旧版起点落在响应头之后）');
  assert.ok(body.includes('.filter((p) => !p.thought)'), '思考片段不计首字、不出流');
  assert.ok(STREAM.includes("process.env.DEEP_LANE_TTFT_TIMEOUT_MS"), '熔断窗须可经环境变量配置');
});
