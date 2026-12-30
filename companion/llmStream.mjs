// ════════════════════════════════════════════════════════════════════
// 🧠 E166.2 · 灵宠大脑 / 对话模型通道（Gemini 流式主通道 ＋ DeepSeek 降级）
//    原 server.js 第 23187–23373 行纯搬家（主公军令 2026-12-10）。
//    · 共享基础设施一律由 server.js 经 ctx 显式注入（见下方解构行）；companion/ 内任何文件严禁反向 import server.js。
//    · 搬入代码保持原缩进、逐字未改（仅动态 import 相对路径 ./web → ../web），便于逐行比对「零行为变更」。
// ════════════════════════════════════════════════════════════════════
export function createLlmStream(ctx) {
  const { getGeminiKey, Buffer } = ctx; // ← E166.2 显式注入
// @companion-body-begin
// 🆕 E170（主公军令 2026-12-15）：灵宠对话升级 Gemini 4 Hydrogen（gemini-4-hydrogen）。
//    · Gemini 4 的思考 token 计入 maxOutputTokens；旧 thinkingBudget:0 已弃用（不报错但不生效，产线实测仍耗 321 思考 token）。
//    · ⇒ 显式 thinkingLevel:'low'（产线实测 254～393 思考 token；不设则默认 high，实测 612）。
//    · ⇒ maxOutputTokens 800 ⇒ 1600：思考＋正文共用上限，留足余量防正文被截断（正文长短仍由提示词约束）。
//    · temperature/topP 处于允许区间，Gemini 4 由模型自管采样（服务端忽略），保留以兼容旧模型回退。
const FAMILIAR_CHAT_GEN_CONFIG = {
  temperature: 0.9,
  topP: 0.95,
  maxOutputTokens: 1600,
  thinkingConfig: { thinkingLevel: 'low' },
};
/** 兼容壳：未来模型版本若不接受 thinkingConfig（400），摘掉该字段重试 */
const FAMILIAR_CHAT_GEN_CONFIG_PLAIN = { temperature: 0.9, topP: 0.95, maxOutputTokens: 1600 };
// 🆕 E170.1（主公军令 2026-12-15）：快慢双模分流——快通道生成配置（gemini-3.5-flash · 关闭思考）。
//    · 容器探针实测：Hydrogen 最低只支持 thinkingLevel:'low'（minimal ⇒ 400），low 档首字 4.5s / 730 思考 token
//      ⇒ 日常短寒暄走 gemini-3.5-flash＋thinkingBudget:0（探针首字 0.76s / 0 思考 token），深思轮仍走 Hydrogen low。
//    · 仅由 routes 按分流裁决显式传入 genConfig；缺省仍为 Hydrogen low（零行为变更）。
// 🐂 E177（主公军令 2026-12-27 · E176-DIAG 分支 B）：快通道「微思考」升级 —— 消除
//    「白等 1.5s 掐断 Hydrogen 再掉回 thinkingBudget:0 裸奔 Flash」的负优化。
//    · 阶段一实证：gemini-4-hydrogen thinkingLevel:'minimal' 物理 400（API 明示 "Thinking level MINIMAL
//      is not supported for this model"），low 档容器探针首字 4.5s / 730 思考 token ⇒ 深思通道缺省逐字不动，
//      不破坏 E170.1 / E170.2 既有审计；Railway 侧 DEEP_LANE_TTFT_TIMEOUT_MS 交由主公单独裁决。
//    · 产线近期真实聊天全为 lane=fast / CASUAL / gemini-3.5-flash / thinkingLevel=off / thoughtTokens=0
//      ⇒ 给快通道 128 微思考预算，吐第一颗字前具备事实与代词自检，ttft 仍守 1–2s 级。
//    · FAST_CHAT_THINKING_BUDGET 可覆盖（设 0 ⇒ 一键回到裸奔档）；遇 400 自动剥离 thinkingConfig 的
//      FAMILIAR_CHAT_GEN_CONFIG_PLAIN 重试护栏 100% 保留 ⇒ 未来模型不接受该字段也零 API 报错风险。
const E177_FAST_THINKING_BUDGET = (() => { const n = Number(process.env.FAST_CHAT_THINKING_BUDGET); return Number.isFinite(n) && n >= 0 ? Math.floor(n) : 128; })();
// 🛡️ E196（主公军令 2026-12-30）：快通道输出硬上限 800 ⇒ 1600。
//    · 产线实证（部署 c3823bc5）：权益答疑轮 thoughtTokens=764 / outputTokens=32，二者合计 796 ≈ 800 ⇒ 思考 token 把正文挤到只剩
//      几十个 token，用户看到「双人深度报告每月 15 份、双人月报每月」半句截断。
//    · thinkingBudget:128 对产线快通道模型 gemini-3.5-flash 实测未生效（三轮实测思考 528 / 764 / 1156 token），
//      字段层级（generationConfig.thinkingConfig.thinkingBudget）与官方请求体一致，无放错位置问题 ⇒ 判定该模型按需动态思考、
//      不接受固定预算上限（与本文件第 11 行「Gemini 4 弃用 thinkingBudget」同理）。字段保留（零 400 风险），
//      治本改为「提示词控长 ＋ Token 上限兜底」：思考最多吃掉约 1200 token 时，正文仍有 400 token 余量。
const FAMILIAR_CHAT_GEN_CONFIG_FAST = { temperature: 0.9, topP: 0.95, maxOutputTokens: 1600, thinkingConfig: { thinkingBudget: E177_FAST_THINKING_BUDGET } };
// 🛡️ E196：权益答疑 / 公开真值卡 / 塔罗解读专用高预算档位（五档对比 ＋ 锚定说明 ＋ 硬纪律的长答疑，防长答断尾）。
const FAMILIAR_CHAT_GEN_CONFIG_FACT = { temperature: 0.9, topP: 0.95, maxOutputTokens: 2048, thinkingConfig: { thinkingBudget: E177_FAST_THINKING_BUDGET } };
/** 🛡️ E196：400 兼容壳按生效配置剥离 thinkingConfig 派生（各档位上限随原配置，不再一律回落 1600） */
function _e196PlainOf(gen) { const g = Object.assign({}, gen || FAMILIAR_CHAT_GEN_CONFIG); delete g.thinkingConfig; return g; }
// 🆕 E170.2（主公军令 2026-12-15）：深思通道「首字超时熔断」。
//    · 产线实证（Railway 441a6936）：权益答疑轮被裁进 Hydrogen low ⇒ 单次调用 totalMs=47674（感知段 ≤455ms、零重试零降级）⇒ 用户干等近 30 秒。
//    · DEEP_LANE_TTFT_TIMEOUT_MS（缺省 6000）：自「发出请求」起算（旧 ttftMs 计时起点在响应头之后 ⇒ 四轮实测恒为 0/1，无法反映真实首字），
//      逾时仍未收到首个可见正文字符（非思考片段、非空）⇒ AbortController 立即中止上游，抛出带 code 的 E1702_DEEP_TTFT_TIMEOUT；
//      熔断严格先于任何 delta 落盘 ⇒ 前端零半截拼贴；首字抵达即清计时器 ⇒ 后续整段流式无中断。
//    · 仅当调用方显式传入 ttftTimeoutMs>0 时启用（routes 仅对深思通道传入）⇒ 快通道 / DeepSeek 零开销；设 0 可一键关闭熔断。
const E1702_TTFT_CODE = 'E1702_DEEP_TTFT_TIMEOUT';
const E1702_DEEP_TTFT_TIMEOUT_MS = (() => { const n = Number(process.env.DEEP_LANE_TTFT_TIMEOUT_MS); return Number.isFinite(n) && n > 0 ? Math.floor(n) : 6000; })();
function _e1702TtftError(deepWaitMs) { const e = new Error(`${E1702_TTFT_CODE} ${deepWaitMs}ms`); e.code = E1702_TTFT_CODE; e.deepWaitMs = deepWaitMs; return e; }
/** 首字熔断守护：返回 { signal, fired, onFirstChar, dispose }；ttftTimeoutMs<=0 ⇒ 透传原 signal 零开销 */
function _e1702TtftGuard(signal, ttftTimeoutMs) {
  const ms = Number(ttftTimeoutMs) > 0 ? Number(ttftTimeoutMs) : 0;
  if (!ms) return { signal, fired: () => false, onFirstChar: () => {}, dispose: () => {} };
  const ctl = new AbortController();
  let hit = false;
  let tm = null;
  const relay = () => { try { ctl.abort(signal && signal.reason); } catch { /* noop */ } };
  if (signal) { if (signal.aborted) relay(); else signal.addEventListener('abort', relay, { once: true }); }
  tm = setTimeout(() => { hit = true; try { ctl.abort(); } catch { /* noop */ } }, ms);
  if (tm.unref) tm.unref();
  return {
    signal: ctl.signal,
    fired: () => hit,
    onFirstChar: () => { if (tm) { clearTimeout(tm); tm = null; } },
    dispose: () => { if (tm) { clearTimeout(tm); tm = null; } if (signal) { try { signal.removeEventListener('abort', relay); } catch { /* noop */ } } },
  };
}
/** 首字熔断裁决：外层 signal 已中止（客户端断连 / 守卫弃流 / 祝福 deadline）⇒ 原样上抛；否则命中熔断且零可见正文落盘 ⇒ 熔断错误 */
function _e1702Rethrow(e, g, signal, out, t0) {
  if (signal && signal.aborted) throw e;
  if (g.fired() && !out) throw _e1702TtftError(Date.now() - t0);
  throw e;
}

/** 🐾 E66：Gemini 流式（主通道，alt=sse 原生流）
 *  🆕 E170.1：genConfig 可注入（快通道配置；缺省 Hydrogen low）；onStats 回传 { ttftMs, thoughtTokens, outputTokens, inputTokens }（仅计数，绝不含正文）
 *  🆕 E170.2：ttftTimeoutMs 首字熔断（见 _e1702TtftGuard）；思考片段（parts[].thought）不计首字、不进出流口 */
async function streamFamiliarChatGemini({ systemText, messages, signal, onDelta, model, genConfig, onStats, ttftTimeoutMs }) { // 🛍️ E162-刀四：model 可注入（旗舰/轻量双层）
  const key = getGeminiKey();
  if (!key) throw new Error('GEMINI_API_KEY not configured');
  // 🧪 GEMINI_BASE_URL 仅用于本地离线验真（mock SSE），生产不设 ⇒ 默认官方端点
  const base = process.env.GEMINI_BASE_URL || 'https://generativelanguage.googleapis.com';
  const url = `${base}/v1beta/models/${model || 'gemini-4-hydrogen'}:streamGenerateContent?alt=sse&key=${key}`; // 🆕 E170：缺省模型 gemini-3.5-flash ⇒ gemini-4-hydrogen
  const _e1701Gen = genConfig || FAMILIAR_CHAT_GEN_CONFIG; // 🆕 E170.1：分流裁决后的生成配置
  const buildBody = (gen) => JSON.stringify({
    systemInstruction: { parts: [{ text: systemText }] },
    contents: messages.map((m) => ({
      role: m.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: m.content }],
    })),
    generationConfig: gen,
    safetySettings: [
      { category: 'HARM_CATEGORY_HARASSMENT', threshold: 'BLOCK_ONLY_HIGH' },
      { category: 'HARM_CATEGORY_HATE_SPEECH', threshold: 'BLOCK_ONLY_HIGH' },
      { category: 'HARM_CATEGORY_SEXUALLY_EXPLICIT', threshold: 'BLOCK_ONLY_HIGH' },
      { category: 'HARM_CATEGORY_DANGEROUS_CONTENT', threshold: 'BLOCK_ONLY_HIGH' },
    ],
  });
  const _e1701T0 = Date.now(); // 🆕 E170.1：首字计时起点（🩹 E170.2：修正为「发出请求前」——旧版落在响应头之后，实测恒为 0/1）
  const _e1702G = _e1702TtftGuard(signal, ttftTimeoutMs); // 🆕 E170.2：首字熔断守护（快通道 ttftTimeoutMs=0 ⇒ 零开销透传）
  const post = (gen) => fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    signal: _e1702G.signal,
    body: buildBody(gen),
  });
  let out = '';
  try {
  let r = await post(_e1701Gen);
  if (r.status === 400) {
    console.warn('[E66] gemini 400 with thinkingConfig, retry plain');
    r = await post(_e196PlainOf(_e1701Gen)); // 🛡️ E196：兼容壳随生效档位上限
  }
  if (!r.ok) {
    const errText = await r.text().catch(() => '');
    throw new Error(`gemini http ${r.status} ${errText.slice(0, 160)}`);
  }
  const reader = r.body.getReader();
  const dec = new TextDecoder();
  let buf = '';
  let lastFinish = '';
  let _e1701Ttft = null;
  let _e1701Usage = null;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    buf += dec.decode(value, { stream: true });
    const lines = buf.split('\n');
    buf = lines.pop() || '';
    for (const ln of lines) {
      const s = ln.trim();
      if (!s.startsWith('data:')) continue;
      const payload = s.slice(5).trim();
      if (!payload || payload === '[DONE]') continue;
      try {
        const j = JSON.parse(payload);
        if (j?.candidates?.[0]?.finishReason) lastFinish = j.candidates[0].finishReason;
        if (j?.usageMetadata) _e1701Usage = j.usageMetadata; // 🆕 E170.1：末帧 usageMetadata（thoughts/candidates/prompt token 计数）
        const txt = (j?.candidates?.[0]?.content?.parts || []).filter((p) => !p.thought).map((p) => p.text || '').join(''); // 🆕 E170.2：思考片段不出流、不计首字
        if (txt) {
          out += txt;
          if (_e1701Ttft === null) { _e1701Ttft = Date.now() - _e1701T0; _e1702G.onFirstChar(); } // 🆕 E170.2：首个可见正文抵达 ⇒ 解除熔断计时
          onDelta(txt);
        }
      } catch { /* 半包忽略，下一轮补齐 */ }
    }
  }
  // E69：非正常收流（SAFETY/RECITATION 等会砍半截正文）必须留痕
  if (out && lastFinish && lastFinish !== 'STOP' && lastFinish !== 'MAX_TOKENS') {
    console.warn(`[E69] gemini 流 finishReason=${lastFinish}（非 STOP）len=${out.length}`);
  }
  _e1701EmitStats(onStats, { ttftMs: _e1701Ttft, totalMs: Date.now() - _e1701T0, usage: _e1701Usage, finishReason: lastFinish });
  return out;
  } catch (e) {
    return _e1702Rethrow(e, _e1702G, signal, out, _e1701T0);
  } finally {
    _e1702G.dispose();
  }
}

/** 🆕 E170.1：耗时与成本观测回传（仅计数；回调异常/缺席 ⇒ 静默零破坏） */
function _e1701EmitStats(onStats, o) {
  if (typeof onStats !== 'function') return;
  try {
    const u = o && o.usage;
    onStats({
      ttftMs: (o && Number.isFinite(o.ttftMs)) ? o.ttftMs : null,
      totalMs: (o && Number.isFinite(o.totalMs)) ? o.totalMs : null,
      thoughtTokens: (u && Number.isFinite(Number(u.thoughtsTokenCount))) ? Number(u.thoughtsTokenCount) : (u ? 0 : null),
      outputTokens: (u && Number.isFinite(Number(u.candidatesTokenCount))) ? Number(u.candidatesTokenCount) : null,
      inputTokens: (u && Number.isFinite(Number(u.promptTokenCount))) ? Number(u.promptTokenCount) : null,
      finishReason: (o && o.finishReason) || null,
    });
  } catch { /* fail-soft */ }
}

/** E69：句子完整性守卫——正文不以终止符收尾 ⇒ 视为半句（触发断点续写） */
function _e69IsCompleteSentence(t) {
  if (!t) return true;
  const raw = String(t);
  if (/\s$/.test(raw)) return true; // th/vi 以空格断句：空白收尾视为完整，防过度续写
  const s = raw.replace(/\s+$/, '');
  if (!s) return true;
  // 终止符：中英标点＋常见装饰/表情收尾（年报与对话 UI 常态）；星平面 emoji 必须带 u 标志（E23/R11q4）
  return /[。！？…!?~～.；;："'"'）)\]】」』》%°✦✧☆★💫✨🌙☀️🔥❤️💜🖤]$/u.test(s);
}

/** E69：断点续写指令（按语种；以 user 轮次注入，禁止重复已说内容） */
const E69_CONTINUE_HINT = {
  zh: '（系统提示：你上一条回复被传输截断了。请从断点处直接无缝继续说完剩余内容——禁止重复任何已说过的字、禁止重新打招呼或另起话头，只输出后续正文。）',
  en: "(System note: your previous reply was cut off mid-transmission. Continue seamlessly from the exact break point — do NOT repeat any words already said, do NOT greet again or restart; output only the remaining part.)",
  es: "(Nota del sistema: tu respuesta anterior se cortó a mitad. Continúa sin costuras desde el punto exacto — NO repitas lo ya dicho, NO saludes de nuevo; escribe solo la parte restante.)",
  fr: "(Note système : votre réponse précédente a été coupée en plein milieu. Reprenez sans couture là où elle s'est arrêtée — ne répétez rien de ce qui a été dit, ne saluez pas à nouveau ; écrivez uniquement la suite.)",
  th: "(System note: คำตอบก่อนหน้าของคุณถูกตัดกลางคัน ให้เชื่อมต่อต่อจากจุดที่ขาดทันที — ห้ามพูดซ้ำ ห้ามทักใหม่ ให้เขียนเฉพาะส่วนที่เหลือ)",
  vi: "(Ghi chú hệ thống: câu trả lời trước của bạn bị cắt giữa chừng. Hãy nối tiếp mượt mà từ điểm đứt — KHÔNG lặp lại chữ đã nói, KHÔNG chào lại; chỉ viết phần còn lại.)",
};

/** 🐾 E66：Gemini 非流式兜底（复用既有线上验证形态 generateContent → 切块伪流式）
 *  🆕 E170.2：ttftTimeoutMs 同步守护（整包可见正文须在窗内抵达，否则熔断中止；伪流式切块阶段不受计时约束） */
async function fetchFamiliarChatGeminiOnce({ systemText, messages, signal, onDelta, model, genConfig, onStats, ttftTimeoutMs }) { // 🛍️ E162-刀四：model 可注入（旗舰/轻量双层）；🆕 E170.1：genConfig/onStats 随流式同款
  const key = getGeminiKey();
  if (!key) throw new Error('GEMINI_API_KEY not configured');
  const base = process.env.GEMINI_BASE_URL || 'https://generativelanguage.googleapis.com';
  const url = `${base}/v1beta/models/${model || 'gemini-4-hydrogen'}:generateContent?key=${key}`;
  const _e1701Gen = genConfig || FAMILIAR_CHAT_GEN_CONFIG; // 🆕 E170.1：分流裁决后的生成配置
  const buildBody = (gen) => JSON.stringify({
    systemInstruction: { parts: [{ text: systemText }] },
    contents: messages.map((m) => ({
      role: m.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: m.content }],
    })),
    generationConfig: gen,
  });
  const _e1701T0 = Date.now();
  const _e1702G = _e1702TtftGuard(signal, ttftTimeoutMs); // 🆕 E170.2：非流式同款首字熔断
  try {
  const post = (gen) => fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    signal: _e1702G.signal,
    body: buildBody(gen),
  });
  let r = await post(_e1701Gen);
  if (r.status === 400) r = await post(_e196PlainOf(_e1701Gen)); // 🛡️ E196：兼容壳随生效档位上限
  if (!r.ok) throw new Error(`gemini once http ${r.status}`);
  const j = await r.json();
  _e1702G.onFirstChar(); // 🆕 E170.2：整包抵达 ⇒ 解除熔断计时（后续切块伪流式不再受窗约束）
  const _e1701Total = Date.now() - _e1701T0;
  const text = (j?.candidates?.[0]?.content?.parts || []).filter((p) => !p.thought).map((p) => p.text || '').join(''); // 🆕 E170.2：思考片段不入正文
  if (!text) throw new Error('gemini once empty');
  // 伪流式：按 12 字切块，18ms 间隔（保留逐句质感，非真流但观感连续）
  for (let i = 0; i < text.length; i += 12) {
    if (signal && signal.aborted) break;
    onDelta(text.slice(i, i + 12));
    // eslint-disable-next-line no-await-in-loop
    await new Promise((res) => setTimeout(res, 18));
  }
  // 🆕 E170.1：非流式无「首字」概念 ⇒ ttftMs 记为整包到达耗时，token 计数取响应 usageMetadata
  _e1701EmitStats(onStats, { ttftMs: _e1701Total, totalMs: _e1701Total, usage: j?.usageMetadata || null, finishReason: j?.candidates?.[0]?.finishReason || null });
  return text;
  } catch (e) {
    return _e1702Rethrow(e, _e1702G, signal, '', _e1701T0);
  } finally {
    _e1702G.dispose();
  }
}

/** 🐾 E66：DeepSeek 流式（降级通道，OpenAI 兼容 sse）🆕 E170.1：onStats 回传首字耗时与 token 计数（与 Gemini 主通道同款） */
async function streamFamiliarChatDeepSeek({ systemText, messages, signal, onDelta, onStats, maxTokens }) { // 🛡️ E196：maxTokens 可注入（权益答疑 / 真值卡 / 塔罗解读轮放宽至 900）
  const key = process.env.DEEPSEEK_API_KEY;
  if (!key) throw new Error('DEEPSEEK_API_KEY not configured');
  const _e1701T0 = Date.now();
  const r = await fetch('https://api.deepseek.com/v1/chat/completions', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${Buffer.from(key).toString('ascii')}` },
    signal,
    body: JSON.stringify({
      model: 'deepseek-chat',
      messages: [{ role: 'system', content: systemText }, ...messages],
      temperature: 0.9,
      max_tokens: Number(maxTokens) > 0 ? Math.floor(Number(maxTokens)) : 512, // 🛡️ E196：缺省 512 零行为变更
      stream: true,
    }),
  });
  if (!r.ok) throw new Error(`deepseek http ${r.status}`);
  const reader = r.body.getReader();
  const dec = new TextDecoder();
  let buf = '';
  let out = '';
  let _e1701Ttft = null;
  let _e1701Usage = null;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    buf += dec.decode(value, { stream: true });
    const lines = buf.split('\n');
    buf = lines.pop() || '';
    for (const ln of lines) {
      const s = ln.trim();
      if (!s.startsWith('data:')) continue;
      const payload = s.slice(5).trim();
      if (!payload || payload === '[DONE]') continue;
      try {
        const j = JSON.parse(payload);
        if (j?.usage) _e1701Usage = j.usage; // 🆕 E170.1：末帧 usage（OpenAI 形制）
        const txt = j?.choices?.[0]?.delta?.content || '';
        if (txt) { out += txt; if (_e1701Ttft === null) _e1701Ttft = Date.now() - _e1701T0; onDelta(txt); }
      } catch { /* 半包忽略 */ }
    }
  }
  // 🆕 E170.1：DeepSeek usage 为 prompt_tokens/completion_tokens（无思考 token）⇒ 映射为 Gemini 同形
  _e1701EmitStats(onStats, {
    ttftMs: _e1701Ttft, totalMs: Date.now() - _e1701T0, finishReason: null,
    usage: _e1701Usage ? { promptTokenCount: _e1701Usage.prompt_tokens, candidatesTokenCount: _e1701Usage.completion_tokens } : null,
  });
  return out;
}

// ═══ 🌿 E137-刀二（主公军令 2026-11-12）：三级供应链软植入承接路由 /go/:remedyId ═══
//   白名单唯一真源＝astroSeasonalWellnessEngine.mjs WELLNESS_SUPPLY_SLOTS（23 枚
//   rx-* 前缀处方 ID）。军令铁律：当前 sponsorBrand 恒 null（零外链品牌零佣金）
//   ⇒ 全部 302 平滑落地至高品位健康生活方式指引页（站内首页 rx 锚，零死链零
//   弹窗）；非白名单 slug ⇒ 404 fail-closed（严禁开放重定向）。安全合规响应头
//   沿军规（Referrer-Policy no-referrer ＋ no-store）。
// @companion-body-end
  return {
    FAMILIAR_CHAT_GEN_CONFIG,
    FAMILIAR_CHAT_GEN_CONFIG_PLAIN,
    FAMILIAR_CHAT_GEN_CONFIG_FAST, // 🆕 E170.1：快通道生成配置（经 index.mjs 展开注入 routes ctx）
    FAMILIAR_CHAT_GEN_CONFIG_FACT, // 🛡️ E196：权益答疑 / 真值卡 / 塔罗解读专用高预算档位（经 index.mjs 展开注入 routes ctx）
    E196_DEEPSEEK_FACT_MAX_TOKENS: 900, // 🛡️ E196：DeepSeek 兜底在上述场景的输出上限
    E1702_TTFT_CODE, E1702_DEEP_TTFT_TIMEOUT_MS, // 🆕 E170.2：首字熔断错误码与缺省窗（经 index.mjs 展开注入 routes ctx）
    streamFamiliarChatGemini,
    _e69IsCompleteSentence,
    E69_CONTINUE_HINT,
    fetchFamiliarChatGeminiOnce,
    streamFamiliarChatDeepSeek,
  };
}
