// ═══ E196 专项审计：快通道截断根治 × 系统档位权威纠偏 × 软顶对账日志 × 七大禁区零改动 ═══
// 军令基线：main @ 2307fd8（E195-B 提交）。纯本地断言：零网络（Gemini 走 127.0.0.1 回环 mock、DeepSeek 走 fetch 桩）、零真实模型调用、零 build。
//   ① 快通道与真值卡输出上限锁（实跑请求体）＋ 续写 / 熔断接管 / DeepSeek 兜底同随新上限
//   ② 系统档位权威纠偏锁（currentTier = once / free 且用户自称年度 VIP ⇒ 真实档位 + 纠偏纪律 + 完整五档对比）
//   ③ 软顶日志字段锁（触顶日志实跑输出档位与已用 / 上限，零聊天正文）
//   ④ 七大禁区零改动守卫（提交区间版）＋ 入编两链、链段仍 134
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { createLlmStream } from '../companion/llmStream.mjs';
import * as E169 from '../web/src/lib/e169CompanionAnswer.mjs';
import { E162_QUOTA_MATRIX, e162OnceChatKey } from '../lib/commercial/e162Quota.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');
const PKG = createRequire(import.meta.url)('../package.json');
const SELF = 'test/audit-e196-chat-truncation-and-tier-authority.test.mjs';
const BASE = '2307fd8'; // 军令基线（E195-B 提交）
const END = 'HEAD'; // 🔴 后继化：E197+ 入编时钉到本役提交哈希（见 E188–E195-B 惯例）
const git = (...args) => execFileSync('git', args, { cwd: ROOT, encoding: 'utf8' });
/** 区间为空（提交前）⇒ 量暂存区相对基线；区间内已有提交 ⇒ 恒按 BASE..END 核算，不再回落暂存区 */
const pick = (kind) => (...paths) => { const r = git('diff', kind, `${BASE}..${END}`, '--', ...paths); return r.trim() ? r : git('diff', '--cached', kind, BASE, '--', ...paths); };
const rg = pick('--numstat'); const names = pick('--name-only');
const numLines = (raw) => String(raw || '').trim().split('\n').filter(Boolean).reduce((a, l) => a + Number(l.split('\t')[0]) + Number(l.split('\t')[1]), 0);
const LANGS = ['zh', 'en', 'fr', 'es', 'th', 'vi'];
const STREAM = read('companion/llmStream.mjs');
const ROUTES = read('companion/routes.mjs');
const count = (s, lit) => s.split(lit).length - 1;

/* ── 回环 mock：Gemini 请求打到 127.0.0.1 本地 http 服务（零外网、零真实模型调用） ── */
async function withMock(handler, fn) {
  const seen = [];
  const srv = http.createServer((req, res) => {
    let raw = '';
    req.on('data', (c) => { raw += c; });
    req.on('end', () => { seen.push({ url: req.url, body: raw ? JSON.parse(raw) : null }); handler(req, res, seen[seen.length - 1]); });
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

/* ═══════════ ① 快通道与真值卡输出上限锁 ═══════════ */
test('E196-① 快通道与真值卡输出上限锁：快通道 ≥1600、权益/真值卡/塔罗专用档 ≥2048（请求体实跑）、DeepSeek 兜底 900 / 缺省 512、续写与熔断接管同随新上限', async () => {
  const L = createLlmStream({ getGeminiKey: () => '', Buffer });
  const fast = L.FAMILIAR_CHAT_GEN_CONFIG_FAST;
  const fact = L.FAMILIAR_CHAT_GEN_CONFIG_FACT;
  assert.ok(fast.maxOutputTokens >= 1600, `快通道 maxOutputTokens 须 ≥1600，实际 ${fast.maxOutputTokens}`);
  assert.ok(fact.maxOutputTokens >= 2048, `权益/真值卡/塔罗专用档须 ≥2048，实际 ${fact.maxOutputTokens}`);
  assert.deepEqual(fast.thinkingConfig, { thinkingBudget: 128 }, '快通道微思考字段保留（零 400 风险；产线实测该模型不按预算封顶）');
  assert.deepEqual(fact.thinkingConfig, { thinkingBudget: 128 }, '专用档思考字段与快通道同款');
  assert.equal(L.E196_DEEPSEEK_FACT_MAX_TOKENS, 900, 'DeepSeek 兜底在权益 / 真值卡 / 塔罗轮放宽至 900');
  // 请求体实跑：专用档经 Gemini 主通道 / 非流式续写通道 ⇒ generationConfig.maxOutputTokens = 2048
  await withMock((req, res, rec) => {
    if (rec.url.includes('streamGenerateContent')) { sse(res, [part({ text: '主人，' }), part({ text: '好。' }), { candidates: [{ finishReason: 'STOP', index: 0 }], usageMetadata: { promptTokenCount: 10, candidatesTokenCount: 2, totalTokenCount: 12 } }]); return; }
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ candidates: [{ content: { parts: [{ text: '好。' }] }, finishReason: 'STOP', index: 0 }], usageMetadata: { promptTokenCount: 10, candidatesTokenCount: 1, totalTokenCount: 11 } }));
  }, async (M, seen) => {
    await M.streamFamiliarChatGemini({ systemText: 'S', messages: [{ role: 'user', content: 'hi' }], onDelta: () => {}, model: 'gemini-3.5-flash', genConfig: fact });
    await M.fetchFamiliarChatGeminiOnce({ systemText: 'S', messages: [{ role: 'user', content: 'hi' }], onDelta: () => {}, model: 'gemini-3.5-flash', genConfig: fact });
    assert.equal(seen.length, 2);
    for (const r of seen) assert.equal(r.body.generationConfig.maxOutputTokens, 2048, '专用档请求体上限须为 2048');
    assert.equal(seen[0].body.generationConfig.thinkingConfig.thinkingBudget, 128);
  });
  // 400 兼容壳：按生效配置剥离 thinkingConfig，上限随原档位（不得一律回落旧值）
  assert.equal(count(STREAM, 'post(_e196PlainOf(_e1701Gen))'), 2, '流式 + 非流式两处 400 兼容壳须随生效档位');
  const iFn = STREAM.indexOf('function _e196PlainOf(');
  const plainSrc = STREAM.slice(iFn, STREAM.indexOf('\n', iFn));
  const plainOf = new Function('FAMILIAR_CHAT_GEN_CONFIG', `${plainSrc}\nreturn _e196PlainOf;`)(L.FAMILIAR_CHAT_GEN_CONFIG);
  const pf = plainOf(fact);
  assert.equal(pf.maxOutputTokens, 2048); assert.equal('thinkingConfig' in pf, false, '兼容壳须摘 thinkingConfig');
  assert.equal(plainOf(undefined).maxOutputTokens, 1600, '缺省仍为旗舰 1600 兼容壳');
  // DeepSeek 兜底：maxTokens 注入 ⇒ 900；缺省 512（fetch 桩，零外网）
  const bodies = [];
  const prevFetch = globalThis.fetch; const prevKey = process.env.DEEPSEEK_API_KEY;
  globalThis.fetch = async (url, init) => {
    bodies.push(JSON.parse(init.body));
    const enc = new TextEncoder();
    const rs = new ReadableStream({ start(c) { c.enqueue(enc.encode('data: {"choices":[{"delta":{"content":"好"}}]}\n\ndata: [DONE]\n\n')); c.close(); } });
    return new Response(rs, { status: 200 });
  };
  process.env.DEEPSEEK_API_KEY = 'unit-test-key';
  try {
    const base = { systemText: 'S', messages: [{ role: 'user', content: 'hi' }], onDelta: () => {} };
    await L.streamFamiliarChatDeepSeek({ ...base, maxTokens: L.E196_DEEPSEEK_FACT_MAX_TOKENS });
    await L.streamFamiliarChatDeepSeek(base);
  } finally {
    globalThis.fetch = prevFetch;
    if (prevKey === undefined) delete process.env.DEEPSEEK_API_KEY; else process.env.DEEPSEEK_API_KEY = prevKey;
  }
  assert.equal(bodies.length, 2, 'DeepSeek 两轮均须由 fetch 桩接住');
  assert.equal(bodies[0].max_tokens, 900, '权益 / 真值卡 / 塔罗轮 DeepSeek 上限 900');
  assert.equal(bodies[1].max_tokens, 512, '日常闲聊 DeepSeek 缺省 512 零行为变更');
  // routes 接线：命中权益答疑 / 真值卡 / 塔罗 ⇒ 专用档；熔断切快、续写、快通道接管、DeepSeek 兜底全部随生效档位
  assert.ok(ROUTES.includes('const _e196Fact = !!(_e169It.entitlement || _e169It.dualTarot || _e195UiHit || _e109Tarot);'), '须按本轮命中裁决专用档');
  assert.ok(ROUTES.includes("const _e1701Gen = _e1701Lane.lane === 'fast' ? (_e196Fact ? FAMILIAR_CHAT_GEN_CONFIG_FACT : FAMILIAR_CHAT_GEN_CONFIG_FAST) : undefined;"), '快通道须按命中切换专用档');
  assert.ok(ROUTES.includes('_e1702OnBreak = (e) => { _e1702Eff = { mdl: _e1702FastMdl(), gen: _e196Fact ? FAMILIAR_CHAT_GEN_CONFIG_FACT : FAMILIAR_CHAT_GEN_CONFIG_FAST, ttft: 0 };'), '熔断切快须随本轮档位');
  assert.ok(ROUTES.includes('_e1702Tk.gen = _e196Fact ? FAMILIAR_CHAT_GEN_CONFIG_FACT : FAMILIAR_CHAT_GEN_CONFIG_FAST; _e1702Tk.maxTokens = _e196Fact ? E196_DEEPSEEK_FACT_MAX_TOKENS : undefined;'), '接管入参须随本轮档位');
  assert.equal(count(ROUTES, 'genConfig: _e1702Eff.gen'), 2, '续写两处（正常 + 熔断后）均随生效通道上限');
  const i0 = ROUTES.indexOf('async function _e1702FastTakeover(o) {');
  const i1 = ROUTES.indexOf('// 🆕 E170.1（主公军令 2026-12-15）：快慢双模分流纯核加载器', i0);
  const tk = ROUTES.slice(i0, i1);
  assert.ok(i0 > 0 && i1 > i0, '缺快通道接管函数');
  assert.equal(count(tk, 'genConfig: _e196Gen'), 2, '接管函数流式 + 非流式均随本轮档位上限');
  assert.ok(tk.includes('return streamFamiliarChatDeepSeek({ ...base, maxTokens: o.maxTokens });'), '接管函数 DeepSeek 兜底须随本轮档位');
  assert.equal(/genConfig: FAMILIAR_CHAT_GEN_CONFIG_FAST/.test(tk), false, '接管函数不得写死快通道旧配置');
  assert.ok(ROUTES.includes('maxTokens: _e196Fact ? E196_DEEPSEEK_FACT_MAX_TOKENS : undefined,'), '主链 DeepSeek 兜底须随本轮档位');
  assert.ok(ROUTES.includes("if (_e195Ui) { console.log(`[E195-B] ui/public truth block lang=${lang}`); _b.push(_e195Ui); _e195UiHit = true; }"), '真值卡命中须置位');
  // 分流裁决段源码切片实跑（依赖以参数注入；轻量档 ⇒ forceFastLane，恒落快通道）：
  //   日常闲聊 ⇒ 快通道通用档；权益答疑 / 真值卡 / 塔罗命中 ⇒ 专用档；熔断切快与续写生效通道同随
  const segStart = ROUTES.indexOf('  const _e1701Rt = await _e1701RoutingCore();');
  const logIdx = ROUTES.indexOf('console.log(`[E170.1] lane=', segStart);
  const src = ROUTES.slice(segStart, ROUTES.indexOf('\n', ROUTES.indexOf('const _e1702OnBreak', logIdx)));
  const CORE = await import('../web/src/lib/e1701ChatRouting.mjs'); // 分流纯核真源（轻量档 ⇒ forceFastLane，恒落快通道）
  const run = async (o) => {
    const nm = ['_e1701RoutingCore', '_e164LastUserText', 'lang', '_e169It', '_e123Mood', '_e164IntentPre', '_e165Bless', 'process', '_e162Mdl', 'FAMILIAR_CHAT_GEN_CONFIG_FAST', 'console', '_e162Route', 'FAMILIAR_CHAT_GEN_CONFIG_FACT', '_e195UiHit', '_e109Tarot', 'E1702_DEEP_TTFT_TIMEOUT_MS', 'E1702_TTFT_CODE', '_e1702FastMdl'];
    const vals = [async () => CORE, o.text, 'zh', o.intents || {}, null, null, false, { env: {} }, 'gemini-4-hydrogen', fast, { log: () => {}, warn: () => {} }, { model: 'lite' }, fact, !!o.ui, !!o.tarot, 6000, 'E1702_TTFT', () => 'gemini-3.5-flash'];
    return new Function(...nm, `return (async () => { ${src}\n return { gen: _e1701Gen, get eff() { return _e1702Eff; }, onBreak: _e1702OnBreak }; })();`)(...vals);
  };
  const casual = await run({ text: '今天天气怎么样', intents: {} });
  assert.equal(casual.gen, fast, '日常闲聊沿用快通道通用档（≥1600）');
  assert.equal(casual.eff.gen, fast, '续写生效通道同随快通道通用档');
  for (const [o, why] of [[{ text: '月度通行证和 VIP 有什么区别', intents: { entitlement: true } }, '权益答疑轮'], [{ text: '帮我们看看塔罗', intents: { dualTarot: true } }, '双人塔罗轮'], [{ text: '默契等级怎么升', intents: {}, ui: true }, '真值卡命中轮'], [{ text: '今日塔罗', intents: {}, tarot: true }, '塔罗解读轮']]) {
    const r = await run(o);
    assert.equal(r.gen, fact, `${why}须启用专用档（≥2048）`);
    assert.equal(r.eff.gen, fact, `${why}续写生效通道须沿用专用档`);
    r.onBreak({ deepWaitMs: 1500 });
    assert.equal(r.eff.gen, fact, `${why}熔断切快后仍沿用专用档`);
    assert.equal(r.eff.mdl, 'gemini-3.5-flash');
  }
  // 未命中 ⇒ 熔断切快回落通用档
  const c2 = await run({ text: '今天天气怎么样', intents: {} });
  c2.onBreak({ deepWaitMs: 1500 });
  assert.equal(c2.eff.gen, fast, '日常闲聊熔断切快回落快通道通用档');
});

/* ═══════════ ② 系统档位权威纠偏锁 ═══════════ */
test('E196-② 系统档位权威纠偏锁：currentTier = once / free 且用户自称「我现在是年度 VIP」⇒ 输出块含真实当前档位、权威纠偏纪律与完整五档对比（六语；zh 零英文泄露）', () => {
  // 用户口头自称年度 VIP 的提问须命中权益意图（进入权益块）
  for (const q of ['我现在是年度 VIP，每月能做几份深度报告', 'I am an annual VIP now, how many reports do I get']) {
    assert.equal(E169.e169DetectIntents(q, 'zh').entitlement, true, `自称 VIP 的权益提问须命中权益意图：${q}`);
  }
  const selfClaim = { single_report: '单次', free: '免费' };
  for (const lang of LANGS) {
    for (const tier of ['single_report', 'free']) {
      const blk = E169.e169BuildEntitlementBlock(lang, { currentTier: tier });
      const name = tier === 'free' ? E169.E195_FREE_NAME[lang] : E169.E169_TIER_NAMES[tier][lang];
      const cur = E169.E195_CURRENT_TIER_LINE[lang](name);
      const auth = E169.E196_TIER_AUTHORITY[lang](name);
      assert.ok(blk.includes(cur), `${lang}/${tier} 须含真实当前档位行`);
      assert.ok(blk.includes(auth), `${lang}/${tier} 须含权威纠偏纪律`);
      assert.equal(blk.indexOf(cur) < blk.indexOf(auth), true, `${lang}/${tier} 纠偏纪律须紧随当前档位行`);
      // 完整五档真值与对比行全部在座（保活 E195-B 五档断言）
      for (const t of E169.E195_CURRENT_TIERS) {
        const tag = t === 'free' ? E169.E195_FREE_NAME[lang] : E169.E169_TIER_NAMES[t][lang];
        assert.ok(blk.includes(`- ${tag}：${E169.E195_TIER_TRUTH[t][lang]}`), `${lang} 五档真值须完整：${t}`);
      }
      for (const sku of E169.E169_TIER_ORDER) assert.ok(blk.includes(E169.E169_TIER_NAMES[sku][lang]), `${lang} 五档对比行须在座：${sku}`);
      assert.ok(!/\$\s?\d|\d+\s?%/.test(blk), `${lang} 权益块不得出现价格数字`);
    }
  }
  const zh = E169.e169BuildEntitlementBlock('zh', { currentTier: 'single_report' });
  assert.ok(/档位权威纪律/.test(zh) && /唯一真实的账号状态/.test(zh), 'zh 须写明系统档位为唯一真实账号状态');
  assert.ok(/口头自称是 VIP、月度通行证或其他档位，也严禁顺着附和/.test(zh), 'zh 须禁止附和口头自称档位');
  assert.ok(zh.includes('我这边看到你当前生效的是【' + E169.E169_TIER_NAMES.single_report.zh + '】'), 'zh 核实话术须点名系统真实档位（单次），而非 VIP');
  assert.ok(/刷新页面或联系 support@kindredsouls\.online 核查/.test(zh), 'zh 须给出刷新 / 客服核查路径');
  assert.ok(/再按主人的追问，如实解答其关心的档位权益与对比/.test(zh), 'zh 须保留追问后的档位权益与对比解答');
  assert.equal(zh.includes('当前生效的是【' + E169.E169_TIER_NAMES.kindred_vip_annual.zh + '】'), false, '单次档不得被纠偏成 VIP');
  assert.equal(/[A-Za-z]{2,}/.test(zh.replace(/support@kindredsouls\.online/g, '').replace(/VIP/g, '')), false, 'zh 权益块不得夹杂英文词（客服邮箱与 VIP 称号除外）');
  // 未传 currentTier（历史调用面）⇒ 不凭空捏造当前档位，纠偏纪律随当前档位行一并缺席
  const noTier = E169.e169BuildEntitlementBlock('zh');
  assert.equal(noTier.includes('档位权威纪律'), false, '无当前档位时不得捏造档位');
  assert.equal(noTier.includes('主人当前档位：'), false);
  // 中文六语齐备：纠偏纪律六语均含客服邮箱与「严禁附和」语义锚点
  assert.ok(/never play along/.test(E169.E196_TIER_AUTHORITY.en('X')));
  assert.ok(/ne le suivez jamais/.test(E169.E196_TIER_AUTHORITY.fr('X')));
  assert.ok(/nunca le siga la corriente/.test(E169.E196_TIER_AUTHORITY.es('X')));
  assert.ok(/ห้ามเห็นตามเจ้าของเด็ดขาด/.test(E169.E196_TIER_AUTHORITY.th('X')));
  assert.ok(/tuyệt đối không đi theo lời tự xưng/.test(E169.E196_TIER_AUTHORITY.vi('X')));
});

/* ═══════════ ③ 软顶日志字段锁 ═══════════ */
test('E196-③ 软顶日志字段锁：触顶日志实跑输出 sku / tier / used / cap（已用 / 上限），单次与会员档口径正确，零聊天正文', () => {
  const i0 = ROUTES.indexOf('const _e196Mx = ');
  const endLit = "daily_chat_pro_used) || 0) : 0));";
  const i1 = ROUTES.indexOf(endLit, i0);
  assert.ok(i0 > 0 && i1 > i0, 'routes 缺软顶对账日志段');
  const src = ROUTES.slice(i0, i1 + endLit.length);
  const run = (sku, tier, row, reason) => {
    const logs = [];
    new Function('E162_QUOTA_MATRIX', 'e162OnceChatKey', '_e162Sku', '_e162Tier', '_e162Row', 'auth', '_e162Route', 'console', `${src}`)(E162_QUOTA_MATRIX, e162OnceChatKey, sku, tier, row, { userId: 'c1612ba0-aaaa-bbbb' }, { reason }, { log: (s) => logs.push(s) });
    return logs;
  };
  const today = new Date().toISOString().slice(0, 10);
  const once = run('single_report', 'lite', { chat_pro_turns_used: 10 }, 'SINGLE_HARD_CAP');
  assert.equal(once.length, 1);
  assert.ok(once[0].startsWith('[E162] chat soft-cap user=c1612ba0 reason=SINGLE_HARD_CAP'), '须保留原日志前缀（既有日志检索不破）');
  assert.ok(once[0].includes(' sku=single_report tier=lite used=10 cap=10 '), `单次档：已用 10 / 上限 10 ⇒ ${once[0]}`);
  assert.ok(once[0].includes(' liteUsed=0 dailyUsed=0'), `单次档日限字段缺省 0 ⇒ ${once[0]}`);
  const vipDaily = run('kindred_vip_annual', 'pro', { chat_pro_turns_used: 180, chat_lite_turns_used: 100, daily_date: today, daily_chat_pro_used: 25 }, 'PRO_DAILY_CAP');
  assert.ok(vipDaily[0].includes(' sku=kindred_vip_annual tier=pro used=280 cap=' + E162_QUOTA_MATRIX.kindred_vip_annual.chat_total + ' '), `会员档：已用 = 旗舰 + 轻量，上限 = 月合计 ⇒ ${vipDaily[0]}`);
  assert.ok(vipDaily[0].includes(' liteUsed=100 dailyUsed=25'), `会员档须输出当日已用 25 ⇒ ${vipDaily[0]}`);
  const stale = run('kindred_pass_monthly', 'pro', { chat_pro_turns_used: 180, daily_date: '2000-01-01', daily_chat_pro_used: 25 }, 'PRO_MONTHLY_CAP');
  assert.ok(stale[0].includes(' dailyUsed=0'), `非当日日限行不得计入 ⇒ ${stale[0]}`);
  const none = run(null, null, null, 'NO_SKU');
  assert.ok(none[0].includes(' sku=none tier=none used=0 cap=n/a'), `无档位 ⇒ sku=none / cap=n/a ⇒ ${none[0]}`);
  // 零正文：日志段不得引用任何聊天正文变量
  assert.equal(/\$\{text\}|\$\{messages\}|\$\{_e164LastUserText\}|\$\{_e165System\}/.test(src), false, '软顶日志严禁打印用户聊天正文或系统提示词');
  assert.ok(ROUTES.includes("let _e162Row = null; // 🛡️ E196：账本行提升到处理器作用域（软顶对账日志读取已用轮数）"), '账本行须提升到处理器作用域供日志读取');
  assert.ok(ROUTES.includes("import { E162_QUOTA_MATRIX } from '../lib/commercial/e162Quota.mjs'; // 🛡️ E196：软顶对账日志读取上限（只读引用，lib/commercial 零改动）"), '上限须只读引用配额真源（不得在 routes 另立数字）');
});

/* ═══════════ ④ 七大禁区零改动守卫（提交区间版）＋ 入编两链 ═══════════ */
test('E196-④ 七大禁区零改动守卫：personaVoice / e178Compliance / server.js / api / billing / lib/commercial / db 在 BASE..END（提交前按暂存区）0 字节；入编两链、链段仍 134', () => {
  const FORBIDDEN = ['companion/personaVoice.mjs', 'companion/e178Compliance.mjs', 'server.js', 'api/', 'billing/', 'lib/commercial/', 'db/'];
  for (const p of FORBIDDEN) {
    assert.equal(numLines(rg(p)), 0, `${p} 须 0 字节改动（BASE ${BASE}..${END}）`);
    assert.equal(names(p).trim(), '', `${p} 不得新增 / 删除 / 改名文件`);
  }
  // 五档完整真值不得删减（E195-B 数字保活）
  for (const lang of LANGS) {
    const blk = E169.e169BuildEntitlementBlock(lang, { currentTier: 'kindred_vip_annual' });
    for (const n of ['15', '180']) assert.ok(blk.includes(n), `${lang} VIP 深报 15/月・180/年 数字须保留`);
    for (const n of ['9']) assert.ok(blk.includes(n), `${lang} 月通深报 9/月 数字须保留`);
  }
  // 入编两链（e195b 之后、同一链段末尾；不新开链段）
  for (const k of ['test:fast', 'test:astro']) {
    const s = PKG.scripts[k];
    const iPrev = s.indexOf('test/audit-e195b-companion-truth-card.test.mjs');
    const i = s.indexOf(SELF);
    assert.ok(iPrev > 0 && i > iPrev, `${k} 中 e196 须居 e195b 之后`);
    assert.equal((s.match(new RegExp(SELF.replace(/[.]/g, '\\.'), 'g')) || []).length, 1, `${k} 中 e196 须恰一次`);
  }
  assert.strictEqual(PKG.scripts['test:astro'].split('&&').map((x) => x.trim()).filter(Boolean).length, 134, '军规链段数漂移');
});
