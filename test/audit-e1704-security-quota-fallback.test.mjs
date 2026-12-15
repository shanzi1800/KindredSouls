/**
 * ╔════════════════════════════════════════════════════════════════════════════════════╗
 * ║  audit-e1704-security-quota-fallback —— 精准止血军令（主公 2026-12-15）                   ║
 * ║  ① 封死裸奔/废弃旧接口 × ② 修复 E162 额度账本 RPC 键名 × ③ 报告 Gemini 兜底统一关思考      ║
 * ║  入链：e170 段尾；test:fast 同步入编。全 Mock：零真模型、零外网、零 DDL。                   ║
 * ╚════════════════════════════════════════════════════════════════════════════════════╝
 *  纪律：测试输出不含任何 Key / Token / 连接串；子进程环境一律哨兵值；Supabase 配置显式清空（产线禁写）。
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

import { createSupabaseLedgerStore, e162QuotaGate } from '../lib/commercial/e162Quota.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');
const SERVER = read('server.js');
const SQL = read('db/e162_pricing_quota_and_annual_locks.sql');

/* ═════════════════ 一 · 封死两个旧接口 ═════════════════ */

test('E1704-①a 源码：/api/compare-llm 已整段删除，server.js 与前端零引用', () => {
  assert.equal(SERVER.includes('compare-llm'), false, 'server.js 仍残留 compare-llm（裸奔 DeepSeek/Groq 密钥调用后门）');
  assert.equal(SERVER.includes('groq_key'), false, '仍残留 query 传入第三方 key 的后门');
  // 前端零调用（删路由不得破坏任何在用入口）
  const webSrc = path.join(ROOT, 'web/src');
  const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]);
  for (const f of walk(webSrc)) {
    if (!/\.(m?js|ts|tsx|astro)$/.test(f)) continue;
    assert.equal(fs.readFileSync(f, 'utf8').includes('compare-llm'), false, `前端仍引用 compare-llm：${path.relative(ROOT, f)}`);
  }
});

test('E1704-①b 源码：/api/wealth-oracle/v2 为 410 墓碑 —— 处理体内零 LLM 触达', () => {
  const i = SERVER.indexOf("app.post('/api/wealth-oracle/v2'");
  assert.ok(i > 0, 'v2 路由字面量缺失（墓碑兼作历史测试切片边界，必须保留）');
  const j = SERVER.indexOf('\n});', i); // 墓碑以自身的 `});` 收口，不圈入其后的 Gemini 辅助函数
  assert.ok(j > 0, 'v2 墓碑未闭合');
  const fn = SERVER.slice(i, j + 4);
  assert.ok(/res\.status\(410\)\.json\(/.test(fn), 'v2 未硬拦截 410');
  assert.ok(/ENDPOINT_RETIRED/.test(fn), 'v2 缺退役码 ENDPOINT_RETIRED');
  for (const bad of ['callAI(', 'streamGemini', 'generateContent', 'fetch(', 'safeFetch(', 'resolveWealthEntitlement(', 'res.setHeader']) {
    assert.equal(fn.includes(bad), false, `v2 墓碑处理体不得含「${bad}」（死代码后门）`);
  }
  // 旧 V116「4×Gemini 32768 实时流」引擎体必须已整体移除
  assert.equal(/V116: \/api\/wealth-oracle\/v2 - 分片滚动年报引擎/.test(SERVER), false, 'v2 旧引擎注释头残留');
  assert.equal((SERVER.match(/maxOutputTokens: 32768/g) || []).some(Boolean), true, 'sanity：streamGeminiChunk（月报降级）应仍在'); // 月报降级通道须未被误删
});

test('E1704-①c 真启服：两旧接口 404 / 410，且全程零 LLM 出站（绊线）', async () => {
  const PORT = 39871;
  const LOG = path.join(ROOT, '.e1704-tripwire.log');
  try { fs.unlinkSync(LOG); } catch (_) {}
  const SENTINEL = 'E1704_SENTINEL_NOT_A_REAL_KEY';
  const proc = spawn(process.execPath, ['--import', './test/tools/e1704_tripwire.mjs', 'server.js'], {
    cwd: ROOT,
    env: {
      ...process.env,
      PORT: String(PORT), HOST: '127.0.0.1',
      E1704_TRIPWIRE_LOG: LOG,
      DEEPSEEK_API_KEY: SENTINEL, GEMINI_API_KEY: SENTINEL, GROQ_API_KEY: SENTINEL, GROQ_KEY: SENTINEL,
      // 产线禁写：Supabase 配置显式清空（无配置 ⇒ 各权益闸走 no_supabase_configured 分支）
      SUPABASE_URL: '', SUPABASE_SERVICE_KEY: '', SUPABASE_SERVICE_ROLE_KEY: '', SUPABASE_ANON_KEY: '',
      E1635_LOCK_STORE: 'memory',
    },
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  let out = '';
  proc.stdout.on('data', (d) => { out += d; });
  proc.stderr.on('data', (d) => { out += d; });
  const ready = await new Promise((res) => {
    const hard = setTimeout(() => res(false), 60000);
    const iv = setInterval(() => {
      if (out.includes('Railway server running on port')) { clearInterval(iv); clearTimeout(hard); res(true); }
    }, 150);
    proc.on('exit', () => { clearInterval(iv); clearTimeout(hard); res(false); });
  });
  try {
    assert.ok(ready, 'server.js 未能在 60s 内监听');
    // 启动期的出站（预热/探活）不计入；只审计下面两次请求
    try { fs.unlinkSync(LOG); } catch (_) {}
    const base = `http://127.0.0.1:${PORT}`;
    const r1 = await fetch(`${base}/api/compare-llm?prompt=probe`, { method: 'GET' });
    const r2 = await fetch(`${base}/api/wealth-oracle/v2`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ birthDate: '1990-01-01', birthTime: '12:00', tz: 'Asia/Shanghai', lat: 31.2, lon: 121.5, lang: 'zh' }),
    });
    const t2 = await r2.text();
    assert.ok([404, 410].includes(r1.status), `GET /api/compare-llm 应 404/410，实得 ${r1.status}`);
    assert.ok([404, 410].includes(r2.status), `POST /api/wealth-oracle/v2 应 404/410，实得 ${r2.status}`);
    assert.equal(r2.status, 410, 'v2 应为显式 410 Gone（非静默 404）');
    assert.ok(/ENDPOINT_RETIRED/.test(t2), 'v2 响应体缺 ENDPOINT_RETIRED');
    // 绊线：两次请求期间对 LLM 域名的出站必须为零
    let trip = '';
    try { trip = fs.readFileSync(LOG, 'utf8'); } catch (_) {}
    assert.equal(trip.trim(), '', `旧接口仍触发 LLM 出站：\n${trip}`);
  } finally {
    proc.kill('SIGTERM');
    await new Promise((r) => { proc.on('exit', r); setTimeout(r, 3000); });
    try { fs.unlinkSync(LOG); } catch (_) {}
  }
});

/* ═════════════════ 二 · E162 额度账本 RPC 键名映射 ═════════════════ */

// 从 SQL 真源解析形参（按声明顺序），并剔除带 default 的可选参
const sqlParams = (fn) => {
  const m = SQL.match(new RegExp(`create or replace function public\\.${fn}\\(([\\s\\S]*?)\\)\\s*returns`));
  assert.ok(m, `SQL 真源缺函数 ${fn}`);
  return m[1].split(',').map((s) => s.trim()).filter(Boolean)
    .map((s) => ({ name: s.match(/^(p_[a-z_]+)/)[1], opt: /\bdefault\b/i.test(s) }));
};

test('E1704-②a consume / rollback 发往 PostgREST 的请求体键名 100% 匹配 SQL p_* 形参，零裸驼峰', async () => {
  const bodies = [];
  const fetchImpl = async (url, o) => { bodies.push({ fn: url.split('/').pop(), body: JSON.parse(o.body) }); return { ok: true, json: async () => ({ ok: true }) }; };
  const store = createSupabaseLedgerStore(fetchImpl, 'https://e1704.invalid', 'k');
  const today = '2026-12-15';
  await store.consume({ userId: 'u1', cycleKey: '2026-12', bucket: 'annual', limit: 5, dailyLimit: 1, today });
  await store.rollback({ userId: 'u1', cycleKey: '2026-12', bucket: 'annual', dailyLimit: 1, today });
  await store.reset('u1');

  const expectKeys = (fn) => sqlParams(fn).filter((p) => !p.opt).map((p) => p.name);
  for (const [fn, sqlFn] of [['e162_quota_consume', 'e162_quota_consume'], ['e162_quota_rollback', 'e162_quota_rollback']]) {
    const b = bodies.find((x) => x.fn === fn);
    assert.ok(b, `未捕获 ${fn} 请求`);
    const keys = Object.keys(b.body);
    assert.deepEqual(keys, expectKeys(sqlFn), `${fn} 请求体键名须与 SQL 非默认形参逐一对应（含顺序）`);
    for (const k of keys) assert.match(k, /^p_[a-z_]+$/, `${fn} 含非 p_* 键：${k}`);
    assert.equal(keys.some((k) => /[A-Z]/.test(k)), false, `${fn} 含裸驼峰键`);
  }
  // 值逐键搬运无丢失
  assert.deepEqual(bodies[0].body, { p_user_id: 'u1', p_cycle_key: '2026-12', p_bucket: 'annual', p_limit: 5, p_daily_limit: 1, p_today: today });
  assert.deepEqual(bodies[1].body, { p_user_id: 'u1', p_cycle_key: '2026-12', p_bucket: 'annual', p_daily_limit: 1, p_today: today });
  // rollback 不得夹带 p_limit（SQL 无此形参 ⇒ 多余键同样触发 PGRST202）
  assert.equal('p_limit' in bodies[1].body, false, 'rollback 不得发送 p_limit');
  // reset 既有写法不变
  assert.deepEqual(bodies[2].body, { p_user_id: 'u1' });
  // consume 含 p_limit、rollback 不含 —— 与 SQL 真源一致
  assert.ok(expectKeys('e162_quota_consume').includes('p_limit') && !expectKeys('e162_quota_rollback').includes('p_limit'), 'SQL 真源形参漂移：须同步本测试与映射器');
});

test('E1704-②b 兜底韧性不变：真实存储故障仍 STORE_UNAVAILABLE → fail-open；业务拒绝不 fail-open', async () => {
  const down = createSupabaseLedgerStore(async () => ({ ok: false, status: 404, text: async () => '{"code":"PGRST202","message":"Could not find the function"}' }), 'https://x.invalid', 'k');
  const r1 = await e162QuotaGate(down, { userId: 'u1', sku: 'kindred_vip_annual', bucket: 'annual', now: new Date('2026-12-15T00:00:00Z'), hitCache: false });
  assert.deepEqual({ ok: r1.ok, reason: r1.reason }, { ok: true, reason: 'STORE_UNAVAILABLE_FAIL_OPEN' });

  // 函数在场但业务拒绝（如超限）⇒ 必须 ok:false（不得被误判 fail-open）
  const refuse = createSupabaseLedgerStore(async () => ({ ok: true, json: async () => ({ ok: false, reason: 'QUOTA_EXCEEDED' }) }), 'https://x.invalid', 'k');
  const r2 = await e162QuotaGate(refuse, { userId: 'u1', sku: 'kindred_vip_annual', bucket: 'annual', now: new Date('2026-12-15T00:00:00Z'), hitCache: false });
  assert.equal(r2.ok, false, '业务拒绝不得放行');
});

/* ═════════════════ 三 · 报告 Gemini 兜底关思考 × 财富流式级联收口 ═════════════════ */

const NO_THINK = /thinkingConfig:\s*\{\s*thinkingBudget:\s*0\s*\}/;

test('E1704-③a server.js 全部报告 Gemini 兜底调用点显式携带 thinkingBudget: 0', () => {
  const lines = SERVER.split('\n');
  const hits = [];
  lines.forEach((l, i) => { if (/gemini-3\.5-flash:(generate|streamGenerate)Content/.test(l)) hits.push(i); });
  assert.ok(hits.length >= 5, `gemini-3.5-flash 调用点应 ≥5，实得 ${hits.length}`);
  const naked = [];
  for (const i of hits) {
    const win = lines.slice(i, i + 12).join('\n');
    if (!NO_THINK.test(win)) naked.push(i + 1);
  }
  // 唯一允许不开思考配置的：/api/test-gemini 的 'hi' 探活（maxOutputTokens: 50，非报告兜底）
  for (const ln of naked) {
    const win = lines.slice(ln - 1, ln + 11).join('\n');
    assert.ok(/parts: \[\{ text: 'hi' \}\]/.test(win) && /maxOutputTokens: 50/.test(win), `L${ln} gemini-3.5-flash 调用未显式关思考（非探活端点不得豁免）`);
  }
  // 军令点名的四处 + 补列的月报流式降级，逐一钉死
  const mustHave = (anchor, label) => {
    const i = SERVER.indexOf(anchor); assert.ok(i > 0, `未定位：${label}`);
    assert.ok(NO_THINK.test(SERVER.slice(i, i + 900)), `${label} 的 Gemini 兜底缺 thinkingConfig.thinkingBudget: 0`);
  };
  mustHave('const res = await safeFetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash:generateContent?key=${geminiKey}`, {\n        method: \'POST\',', 'callAI 兜底');
  mustHave('systemInstruction: { parts: [{ text: LEGAL_COMPLIANCE_GUARDRAILS', '/api/ai-advisor 缺省档四句洞察兜底');
  mustHave('DeepSeek 两掷均不合格 → Gemini 后备通道', '/api/wealth-oracle/stream 年报完整度后备');
  mustHave('→ Gemini fallback (non-stream, 30s timeout)', '/api/wealth-oracle/stream 异常兜底');
  mustHave('非流式 generateContent，maxOutputTokens 真正生效', 'streamGeminiChunk 月报流式降级');
  // 主通道不变：deepseek-flash 思考关闭的字面量仍在（严禁改动）
  assert.ok((SERVER.match(/model: 'deepseek-flash', thinking: \{ type: 'disabled' \}/g) || []).length >= 3, 'deepseek-flash 主通道关思考字面量丢失');
});

test('E1704-③b 财富流式：callAI 已落 Gemini 时跳过年报二次 Gemini（单请求 ≤1 次 Gemini，无级联）', () => {
  const i = SERVER.indexOf("app.post('/api/wealth-oracle/stream'");
  const j = SERVER.indexOf("app.post('/api/wealth-oracle/v2'");
  const route = SERVER.slice(i, j);
  // 钩子：callAI 兜底前回调一次
  const callAI = SERVER.indexOf('async function callAI(');
  const fn = SERVER.slice(callAI, callAI + 6000);
  assert.ok(/onGeminiFallback \} = options/.test(fn), 'callAI 未解构 onGeminiFallback');
  const g = fn.indexOf('// 兜底 Gemini（澳洲付费通道）');
  assert.ok(g > 0 && /if \(typeof onGeminiFallback === 'function'\) \{ try \{ onGeminiFallback\(\); \} catch \(_\) \{\} \}/.test(fn.slice(g, g + 200)), 'callAI 未在 Gemini 兜底前回调钩子');
  // 年报链：callAI 挂钩 → ③ 守卫
  assert.ok(/onGeminiFallback: \(\) => \{ _yrGeminiUsed = true; \} \}\);/.test(route), '财富年报链 callAI 未挂 onGeminiFallback');
  assert.ok(/if \(!_verdict\.ok && !_yrGeminiUsed && getGeminiKey\(\)\) \{/.test(route), '年报 ③ Gemini 后备缺 _yrGeminiUsed 守卫（级联未收口）');
  assert.ok(/let _yrGeminiUsed = false;/.test(route), '缺 _yrGeminiUsed 声明');
  // 财富流式路由体内，显式 Gemini 调用点恰为：年报完整度后备 + 异常兜底 + callAI 内部兜底(经钩子去重)，不得再多
  const geminiCalls = (route.match(/gemini-3\.5-flash:(generate|streamGenerate)Content/g) || []).length;
  assert.equal(geminiCalls, 2, `财富流式路由体内显式 Gemini 调用应为 2 处（后备 + 异常兜底），实得 ${geminiCalls}`);
});
