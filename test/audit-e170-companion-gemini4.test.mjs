/**
 * ╔════════════════════════════════════════════════════════════════════════════════════╗
 * ║  audit-e170-companion-gemini4 —— 首页灵宠对话框升级 Gemini 4 Hydrogen（gemini-4-hydrogen） ║
 * ║  主公军令 2026-12-15（入链：e165 段尾，全链 134 段不变；test:fast 同步入编）                 ║
 * ╚════════════════════════════════════════════════════════════════════════════════════╝
 *  ① 模型真源：旗舰缺省 gemini-4-hydrogen（LITE 未设则随旗舰）；流式 / 非流式缺省同名。
 *  ② 生成配置：thinkingLevel:'low'（Gemini 4 弃用 thinkingBudget）＋ maxOutputTokens 1600（思考 token 计入输出）；
 *     兼容壳（400 重试）同样 1600。
 *  ③ 留痕标签随真实模型（不再硬编码 gemini-3.5-flash:）。
 *  ④ 行为（本地 mock，零外网、零大模型）：请求打到 gemini-4-hydrogen；思考部件不漏进正文；400 ⇒ 摘 thinkingConfig 重试。
 *  🔴 纪律：零网络、零 DDL；本文件不启任何对外服务（仅回环 mock）。
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

import { createLlmStream } from '../companion/llmStream.mjs';
import { readServerWithCompanion } from './tools/companion_src.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const ROUTES = fs.readFileSync(path.join(ROOT, 'companion/routes.mjs'), 'utf8');
const STREAM = fs.readFileSync(path.join(ROOT, 'companion/llmStream.mjs'), 'utf8');
const SERVER = readServerWithCompanion();

test('E170-① 模型真源：旗舰缺省 gemini-4-hydrogen，流式/非流式缺省同名', () => {
  assert.ok(ROUTES.includes("process.env.PRO_CHAT_MODEL || 'gemini-4-hydrogen'"), '旗舰缺省模型须为 gemini-4-hydrogen');
  assert.ok(ROUTES.includes("String(process.env.LITE_CHAT_MODEL || 'gemini-3.5-flash').trim()"), 'LITE 未设 ⇒ 回落快通道 gemini-3.5-flash（E170.6：不再随旗舰 Hydrogen）');
  assert.ok(STREAM.includes("model || 'gemini-4-hydrogen'}:streamGenerateContent"), '流式缺省模型');
  assert.ok(STREAM.includes("model || 'gemini-4-hydrogen'}:generateContent"), '非流式缺省模型');
  assert.ok(!/model \|\| 'gemini-3\.5-flash'/.test(STREAM), '流通道不得残留旧缺省 gemini-3.5-flash');
});

test('E170-② 生成配置：thinkingLevel low ＋ maxOutputTokens 1600；零 thinkingBudget', () => {
  assert.ok(STREAM.includes('thinkingConfig: { thinkingLevel: \'low\' }'), '须显式 thinkingLevel: low（不设则默认 high，拖慢首字且挤占输出上限）');
  const main = STREAM.slice(STREAM.indexOf('const FAMILIAR_CHAT_GEN_CONFIG = {'), STREAM.indexOf('const FAMILIAR_CHAT_GEN_CONFIG_PLAIN'));
  assert.ok(!/thinkingConfig:\s*\{\s*thinkingBudget/.test(main), 'Gemini 4 缺省配置弃用 thinkingBudget（不报错但不生效）'); // 🔴 后继化（E170.1 入编）：快通道配置另含 thinkingBudget:0，仅 gemini-3.5-flash 使用
  const caps = [...main.matchAll(/maxOutputTokens: (\d+)/g)].map((m) => Number(m[1]));
  const plainCap = Number((STREAM.match(/FAMILIAR_CHAT_GEN_CONFIG_PLAIN = \{[^}]*maxOutputTokens: (\d+)/) || [])[1]);
  for (const n of [...caps, plainCap]) assert.ok(n >= 1600, `maxOutputTokens 须 ≥1600（思考 token 计入输出），实际 ${n}`);
});

test('E170-③ 留痕标签随真实模型：routes 不得硬编码 gemini-3.5-flash:', () => { // 🔴 后继化（E170.1 入编）：标签改随分流模型 _e1701Mdl
  assert.ok(!ROUTES.includes("'gemini-3.5-flash:"), 'done 帧 / 日志的模型标签须随分流模型');
  for (const tail of ["':' + (_e1641CityVio", "':resumed'", "':once'", "':e1653-travel-ip-retry'"]) {
    assert.ok(ROUTES.includes(`model = _e1701Mdl + ${tail}`), `标签 ${tail} 须由 _e1701Mdl 派生`);
  }
});

// ── 本地回环 mock：零外网、零大模型 ──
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

test('E170-④a 流式：打到 gemini-4-hydrogen；低档思考配置随行；思考部件不漏进正文', async () => {
  await withMock((req, res) => {
    sse(res, [
      part({ thought: true }), // 思考部件（无正文）
      part({ text: '主人，' , thoughtSignature: 'sig' }),
      part({ text: '辛苦啦。' }),
      { candidates: [{ finishReason: 'STOP', index: 0 }], usageMetadata: { thoughtsTokenCount: 254, candidatesTokenCount: 5 } },
    ]);
  }, async (L, seen) => {
    let deltas = '';
    const out = await L.streamFamiliarChatGemini({
      systemText: 'SYS', messages: [{ role: 'user', content: '今天好累' }], onDelta: (t) => { deltas += t; },
    });
    assert.equal(seen.length, 1);
    assert.ok(seen[0].url.startsWith('/v1beta/models/gemini-4-hydrogen:streamGenerateContent?alt=sse&key=unit-test-key'), seen[0].url);
    assert.deepEqual(seen[0].body.generationConfig, { temperature: 0.9, topP: 0.95, maxOutputTokens: 1600, thinkingConfig: { thinkingLevel: 'low' } });
    assert.equal(seen[0].body.systemInstruction.parts[0].text, 'SYS');
    assert.deepEqual(seen[0].body.contents, [{ role: 'user', parts: [{ text: '今天好累' }] }]);
    assert.equal(out, '主人，辛苦啦。');
    assert.equal(deltas, out, '增量与正文一致');
  });
});

test('E170-④b 兼容壳：thinkingConfig 被拒（400）⇒ 摘字段重试，输出上限仍 1600', async () => {
  await withMock((req, res, body) => {
    if (body.generationConfig.thinkingConfig) { res.writeHead(400, { 'Content-Type': 'application/json' }); res.end('{"error":{"code":400}}'); return; }
    sse(res, [part({ text: '好。' }), { candidates: [{ finishReason: 'STOP', index: 0 }] }]);
  }, async (L, seen) => {
    const out = await L.streamFamiliarChatGemini({ systemText: 'S', messages: [{ role: 'user', content: 'hi' }], onDelta: () => {} });
    assert.equal(out, '好。');
    assert.equal(seen.length, 2, '须恰好重试一次');
    assert.ok(seen[0].body.generationConfig.thinkingConfig, '首发带 thinkingConfig');
    assert.equal(seen[1].body.generationConfig.thinkingConfig, undefined, '重试摘掉 thinkingConfig');
    assert.equal(seen[1].body.generationConfig.maxOutputTokens, 1600);
  });
});

test('E170-④c 非流式兜底：打到 gemini-4-hydrogen 且带低档思考配置', async () => {
  await withMock((req, res) => {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ candidates: [{ content: { parts: [{ text: '主人辛苦啦。' }] }, finishReason: 'STOP', index: 0 }] }));
  }, async (L, seen) => {
    let deltas = '';
    const out = await L.fetchFamiliarChatGeminiOnce({ systemText: 'S', messages: [{ role: 'user', content: 'hi' }], onDelta: (t) => { deltas += t; } });
    assert.ok(seen[0].url.startsWith('/v1beta/models/gemini-4-hydrogen:generateContent?key='));
    assert.deepEqual(seen[0].body.generationConfig.thinkingConfig, { thinkingLevel: 'low' });
    assert.equal(seen[0].body.generationConfig.maxOutputTokens, 1600);
    assert.equal(out, '主人辛苦啦。');
    assert.equal(deltas, out);
  });
});

test('E170-⑤ 全仓封存守卫同步：对话链内零旧缺省残留（声明性 sanity）', () => {
  const epIdx = SERVER.indexOf("app.post('/api/familiar/chat'");
  const ep = SERVER.slice(epIdx, epIdx + 60000);
  assert.ok(ep.includes("process.env.PRO_CHAT_MODEL || 'gemini-4-hydrogen'"), '处理器内旗舰缺省已升级');
});
