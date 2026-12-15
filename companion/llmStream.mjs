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

/** 🐾 E66：Gemini 流式（主通道，alt=sse 原生流） */
async function streamFamiliarChatGemini({ systemText, messages, signal, onDelta, model }) { // 🛍️ E162-刀四：model 可注入（旗舰/轻量双层）
  const key = getGeminiKey();
  if (!key) throw new Error('GEMINI_API_KEY not configured');
  // 🧪 GEMINI_BASE_URL 仅用于本地离线验真（mock SSE），生产不设 ⇒ 默认官方端点
  const base = process.env.GEMINI_BASE_URL || 'https://generativelanguage.googleapis.com';
  const url = `${base}/v1beta/models/${model || 'gemini-4-hydrogen'}:streamGenerateContent?alt=sse&key=${key}`; // 🆕 E170：缺省模型 gemini-3.5-flash ⇒ gemini-4-hydrogen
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
  const post = (gen) => fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    signal,
    body: buildBody(gen),
  });
  let r = await post(FAMILIAR_CHAT_GEN_CONFIG);
  if (r.status === 400) {
    console.warn('[E66] gemini 400 with thinkingConfig, retry plain');
    r = await post(FAMILIAR_CHAT_GEN_CONFIG_PLAIN);
  }
  if (!r.ok) {
    const errText = await r.text().catch(() => '');
    throw new Error(`gemini http ${r.status} ${errText.slice(0, 160)}`);
  }
  const reader = r.body.getReader();
  const dec = new TextDecoder();
  let buf = '';
  let out = '';
  let lastFinish = '';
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
        const txt = (j?.candidates?.[0]?.content?.parts || []).map((p) => p.text || '').join('');
        if (txt) { out += txt; onDelta(txt); }
      } catch { /* 半包忽略，下一轮补齐 */ }
    }
  }
  // E69：非正常收流（SAFETY/RECITATION 等会砍半截正文）必须留痕
  if (out && lastFinish && lastFinish !== 'STOP' && lastFinish !== 'MAX_TOKENS') {
    console.warn(`[E69] gemini 流 finishReason=${lastFinish}（非 STOP）len=${out.length}`);
  }
  return out;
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

/** 🐾 E66：Gemini 非流式兜底（复用既有线上验证形态 generateContent → 切块伪流式） */
async function fetchFamiliarChatGeminiOnce({ systemText, messages, signal, onDelta, model }) { // 🛍️ E162-刀四：model 可注入（旗舰/轻量双层）
  const key = getGeminiKey();
  if (!key) throw new Error('GEMINI_API_KEY not configured');
  const base = process.env.GEMINI_BASE_URL || 'https://generativelanguage.googleapis.com';
  const url = `${base}/v1beta/models/${model || 'gemini-4-hydrogen'}:generateContent?key=${key}`;
  const buildBody = (gen) => JSON.stringify({
    systemInstruction: { parts: [{ text: systemText }] },
    contents: messages.map((m) => ({
      role: m.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: m.content }],
    })),
    generationConfig: gen,
  });
  let r = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    signal,
    body: buildBody(FAMILIAR_CHAT_GEN_CONFIG),
  });
  if (r.status === 400) {
    r = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal,
      body: buildBody(FAMILIAR_CHAT_GEN_CONFIG_PLAIN),
    });
  }
  if (!r.ok) throw new Error(`gemini once http ${r.status}`);
  const j = await r.json();
  const text = (j?.candidates?.[0]?.content?.parts || []).map((p) => p.text || '').join('');
  if (!text) throw new Error('gemini once empty');
  // 伪流式：按 12 字切块，18ms 间隔（保留逐句质感，非真流但观感连续）
  for (let i = 0; i < text.length; i += 12) {
    if (signal && signal.aborted) break;
    onDelta(text.slice(i, i + 12));
    // eslint-disable-next-line no-await-in-loop
    await new Promise((res) => setTimeout(res, 18));
  }
  return text;
}

/** 🐾 E66：DeepSeek 流式（降级通道，OpenAI 兼容 sse） */
async function streamFamiliarChatDeepSeek({ systemText, messages, signal, onDelta }) {
  const key = process.env.DEEPSEEK_API_KEY;
  if (!key) throw new Error('DEEPSEEK_API_KEY not configured');
  const r = await fetch('https://api.deepseek.com/v1/chat/completions', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${Buffer.from(key).toString('ascii')}` },
    signal,
    body: JSON.stringify({
      model: 'deepseek-chat',
      messages: [{ role: 'system', content: systemText }, ...messages],
      temperature: 0.9,
      max_tokens: 512,
      stream: true,
    }),
  });
  if (!r.ok) throw new Error(`deepseek http ${r.status}`);
  const reader = r.body.getReader();
  const dec = new TextDecoder();
  let buf = '';
  let out = '';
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
        const txt = j?.choices?.[0]?.delta?.content || '';
        if (txt) { out += txt; onDelta(txt); }
      } catch { /* 半包忽略 */ }
    }
  }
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
    streamFamiliarChatGemini,
    _e69IsCompleteSentence,
    E69_CONTINUE_HINT,
    fetchFamiliarChatGeminiOnce,
    streamFamiliarChatDeepSeek,
  };
}
