/**
 * scripts/e165-verify.mjs —— ✨ E165（主公军令 2026-12-08）【全球六语节日与太阳回归仪式引擎】真页验收
 *   助手区沿 e164-verify（agent-browser 封装 / 测试会话铸造 / 复位 / 灵宠开舱）。
 *   A · 本地真页 · 浏览器层拦截 Mock：页内 init script 接管 window.fetch 对 /api/familiar/chat 按请求体回放脚本化 SSE——
 *       开舱探针（body.ritualProbe=true）⇒ 仪式 done 帧 ⇒ 祝福接管首语位 × 黑金粒子（独立 fixed 透明画布、播完即毁）× ✨ 重放 ×
 *       回礼祝福默契 +15（幂等）× 心愿静默零弹窗 × 去按钮纯净 × 太阳回归签卡唯一入口与 1080×1920 PNG 导出 × 首页 <video> 零触碰。
 *   B · 本地真后端 · 被动旁听（不拦响应）：真探针请求往返（无仪式日 ⇒ 零模型帧直回 ritual:null、静态问候原样复原、零画布）。
 *   C · 六语 × 双视口（1440×900 / 390×844）× 两大场景（语种大节 / 太阳回归签卡）：气泡与 ✨/签卡入口全程在舱内、零横向溢出、
 *       泰语 overflow-wrap:anywhere 不破框；双核心胶囊零增减。
 *   运行：KS_BASE=http://127.0.0.1:4181 node scripts/e165-verify.mjs（KS_E165_SEG=A,B,C；KS_E165_LANGS=zh,en,fr,es,th,vi）
 *   纪律：只动专用测试号 +free（本地；每语段首复位）；产线不跑（禁写生产库）；零表结构变更；判定矩阵（国别/半球/日期/月相）
 *       由 audit-e165 纯核闸门守备（服务端真值 Date.now() 不可注入，真页仅验往返契约）。
 *   🩹 E165.1 产线实弹急救（主公军令 2026-12-09）增补四段（留存 dev-artifacts/e1651-hotfix/）：
 *   D · 静默仪式探测：探测在途 4s 期间聊天区零占位（零 .ks-chat-typing、助手气泡数不变、发送键照常可用）⇒ 祝福原子落地；
 *       模拟 12-09 新月（lunar_halo 月晕）自动绽放＋播完即毁＋✨ 重开保留；探针 500 ⇒ 静默放弃（零提示、零留存）。
 *   E · 双胶囊左对齐：Sophia/Milo × 1440×900/390×844 × 六语，首胶囊左沿与输入框左沿偏差 ≤1px、computed justify-content=flex-start。
 *   F · 灵宠永久锁全链：带路 ⇒ 落锁（↺ 节点 0、锁态标识）⇒ /api/me 回读 ⇒ /result 重进仍锁 ⇒ 换角色 adopt 409 ⇒ 沙盒重置清锁。
 *   G · 气象实测：Open-Meteo Forecast 杭州/上海真实气温（静态城市表直连）＋ 真后端「出差杭州」后续问气温含城市与度数。
 */
import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import fs from 'node:fs';

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(REPO, 'dev-artifacts', 'e1651-hotfix'); // 🩹 E165.1：本轮留存目录
fs.mkdirSync(OUT, { recursive: true });
const AB_BIN = process.env.KS_AB_BIN || '/Users/apple/.workbuddy/binaries/node/workspace/node_modules/.bin';
const BASE = (process.env.KS_BASE || 'http://127.0.0.1:4181').replace(/\/$/, '');
const IS_PROD = /kindredsouls\.online/.test(BASE);
const SEG = (process.env.KS_E165_SEG || (IS_PROD ? '' : 'A,B,C,D,E,F,G,H')).split(',').map((s) => s.trim()).filter(Boolean);
const LANGS = (process.env.KS_E165_LANGS || 'zh,en,fr,es,th,vi').split(',').map((s) => s.trim()).filter(Boolean);
const R = await import(pathToFileURL(path.join(REPO, 'web/src/lib/e165RitualCalendar.mjs')).href);
const I18N = Object.fromEntries(['zh', 'en', 'fr', 'es', 'th', 'vi'].map((l) => [l, JSON.parse(fs.readFileSync(path.join(REPO, 'web/src/i18n/locales', l + '.json'), 'utf8')).familiar]));
const INIT_FILE = path.join(OUT, '_init.js');
const FREE_EMAIL = process.env.KS_FREE_EMAIL || 'shanzi1800+free@gmail.com';
const SIG = '1990-06-15|12:00|30.57|104.06|Asia/Shanghai';
const PET_NAME = { zh: '阿胖', en: 'Luna', fr: 'Lune', es: 'Luna', th: 'มะลิ', vi: 'Ngọc' };
const VIEWPORTS = [[1440, 900, 'desktop'], [390, 844, 'mobile']];
const PLACE = { zh: { country: 'CN', tz: 'Asia/Shanghai', lat: 31.23 }, en: { country: 'US', tz: 'America/New_York', lat: 40.7 }, fr: { country: 'FR', tz: 'Europe/Paris', lat: 48.86 }, es: { country: 'ES', tz: 'Europe/Madrid', lat: 40.42 }, th: { country: 'TH', tz: 'Asia/Bangkok', lat: 13.76 }, vi: { country: 'VN', tz: 'Asia/Ho_Chi_Minh', lat: 10.82 } };
const FEST_KEY = { zh: 'spring_festival', en: 'christmas', fr: 'christmas', es: 'reyes', th: 'loy_krathong', vi: 'tet' };
const BLESS_TEXT = {
  zh: '新年快乐。愿这一年的光，慢慢落回你身上。',
  en: 'Happy New Year. May the light of this season settle gently on you.',
  fr: 'Bonne année. Que la lumière de cette saison se pose doucement sur toi.',
  es: 'Feliz Año Nuevo. Que la luz de esta temporada se pose suavemente sobre ti.',
  th: 'สุขสันต์ปีใหม่ ขอให้แสงแห่งเทศกาลนี้อยู่กับเธออย่างทิวาทอน',
  vi: 'Chúc mừng năm mới. Mong ánh sáng mùa lễ hội nhẹ nhàng đậu lại trên bạn.',
};
const BLESS_SAY = { zh: '新年快乐，你也快乐呀', en: 'Happy New Year! You too.', fr: 'Bonne année ! Toi aussi.', es: '¡Feliz Año Nuevo! Igualmente.', th: 'สวัสดีปีใหม่ สุขสันต์ด้วยนะ', vi: 'Chúc mừng năm mới! Bạn cũng vậy nhé.' };
const WISH_SAY = { zh: '谢谢。我希望今年能把钢琴学起来。', en: 'Thanks. I wish this year I can finally learn the piano.', fr: 'Merci. Je souhaite apprendre le piano cette année.', es: 'Gracias. Mi deseo es aprender piano este año.', th: 'ขอบคุณ ปีนี้ฉันอยากเรียนเปียโน', vi: 'Cảm ơn. Tôi ước năm nay tôi học được piano.' };
const REPLY = { zh: '我都记住了，慢慢来。', en: 'I will remember that. Take your time.', fr: 'Je m’en souviendrai. Prends ton temps.', es: 'Lo recordaré. Tómate tu tiempo.', th: 'ฉันจะจำไว้นะ ค่อย ๆ ไป', vi: 'Tôi sẽ ghi nhớ điều đó. Từ từ thôi.' };

/** 语种大节 / 太阳回归仪式对象（纯核真源：2026 年逐日扫描取 key 首日） */
function ritualFor(lang, key, birth) {
  const t0 = Date.UTC(2026, 0, 1, 4);
  for (let d = 0; d < 366; d += 1) {
    const r = R.e165ResolveRitual({ now: t0 + d * 86400000, lang, place: PLACE[lang], birth: birth == null ? null : birth });
    if (r && r.key === key) return r;
  }
  return null;
}
const FEST = Object.fromEntries(LANGS.map((l) => [l, ritualFor(l, FEST_KEY[l], null)]));
const SOLAR = Object.fromEntries(LANGS.map((l) => [l, ritualFor(l, 'solar_return', '1990-12-08')]));

let AB_SESSION = process.env.KS_AB_SESSION || `kse165-${process.pid}-${Date.now().toString(36)}`;
const sleep = (ms) => { try { execFileSync('sleep', [String(ms / 1000)]); } catch (_) { /* noop */ } };
function ab(...args) {
  let lastErr;
  for (let attempt = 0; attempt < 3; attempt += 1) {
    try {
      return execFileSync(path.join(AB_BIN, 'agent-browser'), ['--session', AB_SESSION, ...args], {
        encoding: 'utf8', env: { ...process.env, PATH: `${AB_BIN}:${process.env.PATH}`, AGENT_BROWSER_INIT_SCRIPTS: INIT_FILE },
        stdio: ['ignore', 'pipe', 'pipe'], maxBuffer: 64 * 1024 * 1024, timeout: 60000,
      }).trim();
    } catch (e) {
      lastErr = e;
      if (!['eval', 'screenshot', 'set', 'get'].includes(args[0]) || !/ETIMEDOUT|ECONNRESET|EPIPE/.test(String(e.code || e.message))) throw e;
    }
  }
  throw lastErr;
}
function abEval(js) {
  const out = ab('eval', js);
  if (!out) return null;
  try { return JSON.parse(out); } catch (_) { return out; }
}
function waitForFn(fn, ms = 15000, step = 400) {
  const t0 = Date.now();
  while (Date.now() - t0 < ms) {
    try { const v = fn(); if (v) return v; } catch (_) { /* retry */ }
    sleep(step);
  }
  return null;
}
const has = (sel, ms = 15000) => waitForFn(() => (abEval(`!!document.querySelector(${JSON.stringify(sel)})`) === true ? true : null), ms);
const clickJs = (sel) => abEval(`(() => { const el = document.querySelector(${JSON.stringify(sel)}); if (!el) return 'NO-EL'; if (el.scrollIntoView) el.scrollIntoView({ block: 'center', inline: 'nearest' }); el.click(); return 'CLICKED'; })()`);
function shot(name) {
  try { ab('screenshot', path.join(OUT, name)); console.log(`📸 ${name}`); } catch (e) { console.log(`📸 ${name} 失败: ${e.message}`); }
}
const results = [];
const check = (name, ok, detail) => {
  results.push({ name, ok: !!ok, detail: detail === undefined ? '' : String(detail) });
  console.log(`${ok ? '✅' : '❌'} ${name}${detail !== undefined && detail !== '' ? ' — ' + detail : ''}`);
};
const info = (name, detail) => console.log(`ℹ️ ${name} — ${detail}`);
const q = (s) => JSON.stringify(s);
const asciiJs = (v) => JSON.stringify(v).replace(/[\u0080-\uffff]/g, (c) => '\\u' + c.charCodeAt(0).toString(16).padStart(4, '0'));

/* ── 会话铸造 / 权益（沿 e1635 / e1638 / e164-verify；仅专用测试号） ── */
const SB_STORAGE_KEY = 'sb-wfkxqhlcgrikxoofjvas-auth-token';
const RWY_VARS = process.env.KS_RWY_VARS || '/tmp/ks-rwy-vars.json';
async function postJson(url, headers, body) {
  const payload = JSON.stringify(body);
  try {
    const r = await fetch(url, { method: 'POST', headers: { ...headers, 'Content-Type': 'application/json' }, body: payload, signal: AbortSignal.timeout(20000) });
    return { ok: r.ok, body: await r.json().catch(() => ({})) };
  } catch (_) {
    try {
      const args = ['-sS', '-m', '30', '-x', (process.env.KS_PROXY || 'http://127.0.0.1:4780'), '-X', 'POST', '-H', 'Content-Type: application/json', '--data', payload];
      for (const [k, v] of Object.entries(headers)) args.push('-H', `${k}: ${v}`);
      args.push(url);
      const b = JSON.parse(execFileSync('curl', args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }) || '{}');
      return { ok: !b.error && !b.msg && !b.code, body: b };
    } catch (_) { return null; }
  }
}
async function mintTesterSession(email) {
  try {
    const v = JSON.parse(fs.readFileSync(RWY_VARS, 'utf8'));
    const SB = v.SUPABASE_URL, SK = v.SUPABASE_SERVICE_KEY;
    if (!SB || !SK) return null;
    const j1 = await postJson(`${SB}/auth/v1/admin/generate_link`, { apikey: SK, Authorization: `Bearer ${SK}` }, { type: 'magiclink', email });
    if (!j1 || !j1.ok || !j1.body.hashed_token) return null;
    const j2 = await postJson(`${SB}/auth/v1/verify`, { apikey: SK }, { type: 'magiclink', token_hash: j1.body.hashed_token });
    const b2 = (j2 && j2.body) || {};
    return b2.access_token ? { access_token: b2.access_token, refresh_token: b2.refresh_token, expires_at: b2.expires_at, expires_in: b2.expires_in, token_type: b2.token_type, user: b2.user } : null;
  } catch (_) { return null; }
}
const authed = (sess) => ({ Authorization: `Bearer ${sess.access_token}`, 'Content-Type': 'application/json' });
async function apiPost(p, sess, body, ms = 60000) {
  for (let attempt = 0; attempt < 3; attempt += 1) {
    const r = await fetch(`${BASE}${p}`, { method: 'POST', headers: authed(sess), body: JSON.stringify(body), signal: AbortSignal.timeout(ms) }).catch(() => null);
    if (r && r.ok) return { status: r.status, body: await r.json().catch(() => ({})) };
    if (r && r.status !== 401 && r.status < 500) return { status: r.status, body: await r.json().catch(() => ({})) };
    sleep(1200);
  }
  return { status: 0, body: {} };
}
const me = async (sess) => {
  for (let i = 0; i < 4; i += 1) {
    const r = await fetch(`${BASE}/api/me`, { headers: authed(sess), signal: AbortSignal.timeout(30000) }).catch(() => null);
    if (r && r.ok) { const j = await r.json().catch(() => null); if (j && typeof j.hasPaidEntitlement === 'boolean') return j; }
    sleep(1500);
  }
  return {};
};
const resetAccount = async (sess, label) => {
  const r = await apiPost('/api/sandbox/reset-purchase', sess, {}, 30000);
  info(`复位 ${label}`, `status=${r.status} success=${r.body.success}`);
  return r.status === 200 && !!r.body.success;
};
/** 段首干净态 ＋ 沙盒付费（首付即落语种锁 ⇒ 逐语「复位 → 该语首付」）⇒ 已付费灵宠可见 */
async function paidAs(email, lang, label) {
  const sess = await mintTesterSession(email);
  if (!sess) return null;
  const before = await me(sess);
  if (before.lockedLocale || before.hasPaidEntitlement) await resetAccount(sess, label);
  const c = await apiPost('/api/sandbox/complete', sess, { plan: 'single_report', locale: lang, scene: 'romance' }, 60000);
  const after = await me(sess);
  info(`${label} 沙盒首付`, `complete=${c.status} paid=${after.hasPaidEntitlement} lock=${after.lockedLocale}`);
  return after.hasPaidEntitlement ? sess : null;
}

/* ── 页内 init script：粒子画布挂载观察 / 签卡 fillText 旁听 / 真后端探针旁听 / fetch 拦截 Mock（ks_e165_mock=1） ── */
fs.writeFileSync(INIT_FILE, `(() => {
  try { // 🩹 E165.3：认领接口旁听（只读记录请求/响应，供 F 段失败诊断）
    const rfAdopt = window.fetch.bind(window); window.__ksAdopt = [];
    window.fetch = (input, init) => { const u = typeof input === 'string' ? input : (input && input.url) || ''; const r = rfAdopt(input, init); if (String(u).indexOf('/api/familiar/adopt') >= 0) { r.then((x) => { x.clone().text().then((t) => { window.__ksAdopt.push({ status: x.status, body: String(t).slice(0, 260), req: String((init && init.body) || '').slice(0, 260) }); }).catch(() => {}); }).catch((e) => { window.__ksAdopt.push({ err: String(e && e.message || e) }); }); } return r; };
  } catch (e) {}
  try {
    window.__e165Mounts = [];
    const mo = new MutationObserver((ms) => { for (const m of ms) for (const n of m.addedNodes) { if (n && n.nodeType === 1 && n.id === 'ks-e165-fx-canvas') window.__e165Mounts.push({ fx: n.getAttribute('data-ks-e165-fx'), t: Date.now() }); } });
    const start = () => { try { mo.observe(document.body, { childList: true }); } catch (e) {} };
    if (document.body) start(); else document.addEventListener('DOMContentLoaded', start);
    window.__e165Toasts = [];
    const mo2 = new MutationObserver((ms) => { for (const m of ms) for (const n of m.addedNodes) { if (n && n.nodeType === 1) { const el = n.matches && n.matches('[data-testid=\"e165-bond-toast\"]') ? n : (n.querySelector ? n.querySelector('[data-testid=\"e165-bond-toast\"]') : null); if (el) window.__e165Toasts.push({ text: (el.innerText || '').trim(), t: Date.now() }); } } });
    const start2 = () => { try { mo2.observe(document.body, { childList: true, subtree: true }); } catch (e) {} };
    if (document.body) start2(); else document.addEventListener('DOMContentLoaded', start2);
  } catch (e) {}
  try {
    const realFill = CanvasRenderingContext2D.prototype.fillText;
    CanvasRenderingContext2D.prototype.fillText = function (txt) {
      try { if (this.canvas && this.canvas.width === 1080 && this.canvas.height === 1920) { (window.__e165CardText = window.__e165CardText || []).push(String(txt)); } } catch (e) {}
      return realFill.apply(this, arguments);
    };
  } catch (e) {}
  try {
    const rawFetch = window.fetch.bind(window);
    window.__e165Real = [];
    window.fetch = (input, init) => {
      const url = typeof input === 'string' ? input : (input && input.url) || '';
      const isChat = /\\/api\\/familiar\\/chat(\\?|$)/.test(url);
      if (!isChat) return rawFetch(input, init);
      let body = {}; try { body = JSON.parse((init && init.body) || '{}'); } catch (e) {}
      if (localStorage.getItem('ks_e165_tee') === '1') {
        const t0 = Date.now();
        const rec = { probe: body.ritualProbe === true, tz: body.tzOffsetMin, locale: body.locale, t0, frames: null, ms: -1 };
        window.__e165Real.push(rec);
        return rawFetch(input, init).then((r) => { try { r.clone().text().then((tx) => { rec.frames = tx.split('\\n').filter((l) => l.indexOf('data: ') === 0).map((l) => { try { return JSON.parse(l.slice(6)); } catch (e) { return null; } }).filter(Boolean); rec.ms = Date.now() - t0; }); } catch (e) {} return r; });
      }
      return rawFetch(input, init);
    };
    if (localStorage.getItem('ks_e165_mock') !== '1') return;
    let CS = null; try { CS = JSON.parse(localStorage.getItem('ks_e165_case') || 'null'); } catch (e) {}
    const BLESS = ${asciiJs(BLESS_SAY)}, WISH = ${asciiJs(WISH_SAY)}, REPLY = ${asciiJs(REPLY)}, TEXT = ${asciiJs(BLESS_TEXT)};
    window.__e165Calls = [];
    window.__e165EchoN = 0;
    const sse = (frames) => {
      const bytes = new TextEncoder().encode(frames.map((f) => 'data: ' + JSON.stringify(f) + '\\n\\n').join(''));
      const stream = new ReadableStream({ start(c) { let i = 0; const t = setInterval(() => { if (i >= bytes.length) { clearInterval(t); c.close(); return; } c.enqueue(bytes.slice(i, i + 24)); i += 24; }, 15); } });
      return Promise.resolve(new Response(stream, { status: 200, headers: { 'Content-Type': 'text/event-stream' } }));
    };
    const deltas = (text) => { const fr = [{ meta: { ip: 'mock', name: 'mock', model: 'mock', intent: 'esoteric_guidance' } }]; for (let i = 0; i < text.length; i += 6) fr.push({ delta: text.slice(i, i + 6) }); return fr; };
    window.fetch = (input, init) => {
      const url = typeof input === 'string' ? input : (input && input.url) || '';
      if (!/\\/api\\/familiar\\/chat(\\?|$)/.test(url)) return rawFetch(input, init);
      let body = {}; try { body = JSON.parse((init && init.body) || '{}'); } catch (e) {}
      const msgs = Array.isArray(body.messages) ? body.messages : [];
      const lang = String(body.locale || 'zh');
      const last = [...msgs].reverse().find((m) => m && m.role === 'user');
      const txt = String((last && last.content) || '');
      const probe = body.ritualProbe === true;
      window.__e165Calls.push({ probe, tz: body.tzOffsetMin, txt, lang, n: msgs.length });
      if (probe) {
        const FAIL = localStorage.getItem('ks_e165_fail') === '1';
        const SLOW = Number(localStorage.getItem('ks_e165_slow') || '0');
        let resp;
        if (FAIL) resp = Promise.resolve(new Response('{"error":"MOCK_FAIL"}', { status: 500 }));
        else if (!CS) resp = sse([{ done: true, chars: 0, model: 'ritual-probe', ritual: null }]);
        else {
          const text = CS.text || TEXT[lang] || TEXT.zh;
          resp = sse([...deltas(text), { done: true, chars: text.length, model: 'mock', intent: 'esoteric_guidance', routes: [], roadbooks: [], city: null, ritual: CS.ritual }]);
        }
        return SLOW ? new Promise((r) => setTimeout(() => { resp.then(r, r); }, SLOW)) : resp; // 🩹 E165.1：模拟慢探针（探测在途零占位验收用）
      }
      let out = REPLY[lang] || REPLY.zh; let tail = {};
      if (txt === BLESS[lang]) { const award = window.__e165EchoN === 0; window.__e165EchoN += 1; tail = { ritualEcho: { award, bonus: 15, key: 'mock' } }; }
      else if (txt === WISH[lang]) { tail = { ritualWish: { stored: true, key: 'mock' } }; }
      return sse([...deltas(out), Object.assign({ done: true, chars: out.length, model: 'mock', intent: 'esoteric_guidance', routes: [], roadbooks: [], city: null }, tail)]);
    };
  } catch (e) {}
})();`);

/* ── 灵宠开舱助手（沿 e1635 / e164-verify） ── */
function seedFamiliar(lang, mode) {
  const seed = asciiJs({ profile: { name: PET_NAME[lang] || 'Luna', relation_mode: mode, sun: '狮子座', moon: '双子座', asc: '天蝎座' }, triad: { sun: '狮子座' }, persisted: true, adoptedAt: new Date().toISOString(), chartSig: SIG });
  abEval(`(() => { localStorage.setItem('ks_familiar', JSON.stringify(${seed})); return 'SEEDED'; })()`);
}
const injectSession = (sess) => abEval(`(() => { localStorage.setItem(${q(SB_STORAGE_KEY)}, ${q(JSON.stringify(sess))}); ['ks_just_logged_in', 'ks_payment_success'].forEach((k) => { sessionStorage.removeItem(k); localStorage.removeItem(k); }); return 'INJECTED'; })()`);
const HOME_PROBE = `(() => {
  const vis = (el) => !!(el && el.getBoundingClientRect().width > 0 && getComputedStyle(el).visibility !== 'hidden' && getComputedStyle(el).display !== 'none');
  const bo = document.querySelector('.ks-fam-breakout');
  return { landing: !!document.querySelector('.landing-start-btn'), lang: document.documentElement.lang, breakout: vis(bo), vids: [...document.querySelectorAll('video')].map((v) => ({ src: String(v.currentSrc || v.src || v.getAttribute('src') || '').split('/').pop().split('?')[0], w: Math.round(v.getBoundingClientRect().width) })), iw: innerWidth, ih: innerHeight, sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth };
})()`;
const waitLanding = () => waitForFn(() => { const h = abEval(HOME_PROBE); return h && h.landing ? h : null; }, 25000);
/** 设 Mock 场景（null＝无仪式直回）；默认清同日仪式复原档，keepRitual=true 时保留（验同日复原用） */
function setCase(cs, keepRitual = false) {
  abEval(`(() => { const KEEP = ${keepRitual ? 'true' : 'false'}; localStorage.setItem('ks_e165_mock', '1'); ${cs ? `localStorage.setItem('ks_e165_case', JSON.stringify(${asciiJs(cs)}));` : "localStorage.removeItem('ks_e165_case');"} if (!KEEP) Object.keys(localStorage).forEach((k) => { if (k.indexOf('ks_e165_ritual:') === 0) localStorage.removeItem(k); }); return 'CASE'; })()`);
}
/** 开页 → 注入会话 ＋ 灵宠档 → 刷新 → 点灵宠头 → 气泡 CTA → 对话舱；返回开舱前首页 <video> 快照 */
function openSheetAs(sess, lang, mode, opt = {}) {
  ab('open', `${BASE}/?lang=${lang}`);
  const home = waitLanding();
  injectSession(sess);
  seedFamiliar(lang, mode);
  abEval(`(() => { localStorage.setItem('ks_e165_tee', ${opt.tee ? "'1'" : "'0'"}); ${opt.mock === false ? "localStorage.removeItem('ks_e165_mock');" : ''} return 'TEE'; })()`);
  if (opt.mock !== false) setCase(opt.cs === undefined ? null : opt.cs);
  else abEval(`(() => { Object.keys(localStorage).forEach((k) => { if (k.indexOf('ks_e165_ritual:') === 0 || k.indexOf('ks_chat_session_') === 0) localStorage.removeItem(k); }); return 'CLEAR'; })()`); // 真后端段：连同历史会话档一并清掉（避免沿用 Mock 段残留文本）
  return reopenSheet(lang, mode) ? home : null;
}
function reopenSheet(lang, mode = 'girlfriend') {
  ab('reload');
  if (!waitLanding()) return false;
  seedFamiliar(lang, mode);
  ab('reload');
  if (!waitLanding()) return false;
  if (!has('[data-testid="familiar-home-card"]', 15000)) return false;
  for (let attempt = 0; attempt < 6; attempt += 1) {
    abEval(`(() => { const z = document.querySelector('.ks-fam-breakout .ks-fam-zone-head'); if (!z) return 'NO-HEAD'; z.click(); return 'TAPPED'; })()`);
    if (has('[data-testid="familiar-chat-cta"]', 4000)) break;
  }
  if (clickJs('[data-testid="familiar-chat-cta"]') !== 'CLICKED') return false;
  return !!has('.ks-chat-sheet', 12000);
}
const rd = `(b) => { const r = { l: Math.round(b.left * 100) / 100, r: Math.round(b.right * 100) / 100, t: Math.round(b.top * 100) / 100, b: Math.round(b.bottom * 100) / 100, w: Math.round(b.width * 100) / 100, h: Math.round(b.height * 100) / 100 }; return r; };`;
/** 🩹 E165.2：仪式气泡探针（仪式可为舱内任意位置的独立气泡 ⇒ 不再假定首条） */
const RB_PROBE = `(() => {
  const rd = ${rd};
  const sh = document.querySelector('.ks-chat-sheet'); if (!sh) return null;
  const sheet = rd(sh.getBoundingClientRect());
  const rb = sh.querySelector('.ks-chat-flow .ks-e165-ritual'); if (!rb) return { has: false, sheet };
  const cta = rb.querySelector('[data-testid="e165-solar-cta"]');
  const b = rd(rb.getBoundingClientRect());
  const par = rb.parentElement;
  return { has: true, sheet, isLast: !!(par && par.lastElementChild === rb), ctaCount: sh.querySelectorAll('[data-testid="e165-solar-cta"]').length,
    cta: cta ? Object.assign(rd(cta.getBoundingClientRect()), { ws: getComputedStyle(cta).overflowWrap, text: (cta.innerText || '').trim() }) : null,
    inSheet: b.l >= sheet.l - 0.5 && b.r <= sheet.r + 0.5, sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth };
})()`;
const E165_PROBE = `(() => {
  const rd = ${rd};
  const sh = document.querySelector('.ks-chat-sheet'); if (!sh) return null;
  const sheet = rd(sh.getBoundingClientRect());
  const as = [...sh.querySelectorAll('.ks-chat-flow .ks-chat-assistant')];
  const users = [...sh.querySelectorAll('.ks-chat-flow .ks-chat-user')];
  const first = as[0] || null;
  const rb = first ? first.querySelector('[data-testid="e165-replay"]') : null;
  const cta = first ? first.querySelector('[data-testid="e165-solar-cta"]') : null;
  const toast = sh.querySelector('[data-testid="e165-bond-toast"]');
  const cv = document.querySelector('#ks-e165-fx-canvas');
  const cs = cv ? getComputedStyle(cv) : null;
  const inSheet = (b) => !!b && b.l >= sheet.l - 0.5 && b.r <= sheet.r + 0.5;
  return { n: as.length, users: users.length, lastText: as.length ? (as[as.length - 1].innerText || '').replace(/\\s+/g, ' ').trim() : '', firstText: first ? (first.innerText || '').replace(/\\s+/g, ' ').trim() : '', ritualCls: !!(first && first.classList.contains('ks-e165-ritual')),
    replay: rb ? rd(rb.getBoundingClientRect()) : null, replayAria: rb ? rb.getAttribute('aria-label') : null,
    cta: cta ? Object.assign(rd(cta.getBoundingClientRect()), { ws: getComputedStyle(cta).overflowWrap, text: (cta.innerText || '').trim() }) : null, ctaCount: sh.querySelectorAll('[data-testid="e165-solar-cta"]').length,
    toast: toast ? Object.assign(rd(toast.getBoundingClientRect()), { text: (toast.innerText || '').trim() }) : null,
    dialogs: document.querySelectorAll('[role="dialog"], .ks-modal, .modal-backdrop, dialog[open]').length, forms: sh.querySelectorAll('form').length,
    canvas: !!cv, cvPos: cs ? cs.position : '', cvPe: cs ? cs.pointerEvents : '', cvZ: cs ? cs.zIndex : '', cvAlpha: cs ? cs.backgroundColor : '', cvAttr: cv ? cv.getAttribute('data-ks-e165-fx') : '',
    hook: window.__ksE165Fx || null, mounts: (window.__e165Mounts || []).slice(-6), nMounts: (window.__e165Mounts || []).length, residual: document.querySelectorAll('canvas[data-ks-e165-fx]').length,
    vids: [...document.querySelectorAll('video')].map((v) => ({ src: String(v.currentSrc || v.src || v.getAttribute('src') || '').split('/').pop().split('?')[0], w: Math.round(v.getBoundingClientRect().width) })),
    sheet, firstRect: first ? rd(first.getBoundingClientRect()) : null, firstIn: inSheet(first ? rd(first.getBoundingClientRect()) : null), firstInVp: !!first && first.getBoundingClientRect().right <= innerWidth + 0.5 && first.getBoundingClientRect().left >= -0.5,
    replayIn: inSheet(rb ? rd(rb.getBoundingClientRect()) : null), ctaIn: inSheet(cta ? rd(cta.getBoundingClientRect()) : null),
    bubbleOvf: first ? first.scrollWidth - first.clientWidth : 0, e165ids: [...sh.querySelectorAll('[data-testid^="e165-"]')].map((e) => e.getAttribute('data-testid')),
    pills: [...sh.querySelectorAll('.ks-chat-pills .ks-chat-pill')].map((p) => (p.innerText || '').trim()),
    pillRects: [...sh.querySelectorAll('.ks-chat-pills .ks-chat-pill')].map((p) => rd(p.getBoundingClientRect())),
    pillsJustify: (() => { const e = sh.querySelector('.ks-chat-pills'); return e ? getComputedStyle(e).justifyContent : ''; })(),
    inputRect: (() => { const e = sh.querySelector('.ks-chat-input'); return e ? rd(e.getBoundingClientRect()) : null; })(),
    sendDisabled: !!((sh.querySelector('.ks-chat-send') || {}).disabled), typing: sh.querySelectorAll('.ks-chat-typing').length, emptyAsst: as.filter((a) => !(a.innerText || '').trim()).length,
    sheetText: (sh.innerText || ''), iw: innerWidth, sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth };
})()`;
const sendTurn = (text) => {
  const r = abEval(`(() => { const el = document.querySelector('.ks-chat-input'); if (!el) return 'NO-INPUT'; const proto = el.tagName === 'TEXTAREA' ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype; Object.getOwnPropertyDescriptor(proto, 'value').set.call(el, ${asciiJs(text)}); el.dispatchEvent(new Event('input', { bubbles: true })); return 'SET'; })()`);
  if (r !== 'SET') return r;
  sleep(300);
  let st = 'DISABLED';
  for (let i = 0; i < 24 && st === 'DISABLED'; i += 1) {
    st = abEval(`(() => { const b = document.querySelector('.ks-chat-send'); if (!b) return 'NO-BTN'; if (b.disabled) return 'DISABLED'; b.click(); return 'SENT'; })()`);
    if (st === 'DISABLED') sleep(500);
  }
  return st;
};
/** 发一轮并等末条助手气泡稳定（n≥目标条数且非空且文本两次一致） */
function chatTurn(text, minN, ms = 30000) {
  const s = sendTurn(text);
  const t0 = Date.now(); let last = ''; let stable = 0;
  while (Date.now() - t0 < ms) {
    let p = null;
    try { p = abEval(E165_PROBE); } catch (_) { /* noop */ }
    if (p && p.n >= minN && p.firstText && p.firstText === last) { stable += 1; if (stable >= 2) return { ...p, sent: s }; } else stable = 0;
    last = p ? p.firstText : '';
    sleep(500);
  }
  return { ...(abEval(E165_PROBE) || {}), timeout: true, sent: s };
}
const bondScore = () => abEval(`(() => { try { return (JSON.parse(localStorage.getItem('ks_soul_bond_state') || '{}').resonanceScore) ?? 0; } catch (e) { return 0; } })()`);
/** 等粒子画布出现并抓运行态钩子 */
function catchFx(ms = 12000) {
  return waitForFn(() => { const p = abEval(E165_PROBE); return p && p.canvas && p.hook ? { hook: p.hook, pos: p.cvPos, pe: p.cvPe, z: p.cvZ, attr: p.cvAttr, nMounts: p.nMounts } : null; }, ms, 120);
}
function waitFxGone(ms = 7000) {
  const t0 = Date.now();
  const ok = waitForFn(() => { const p = abEval(E165_PROBE); return p && !p.canvas && p.residual === 0 && p.hook && p.hook.active === false ? p : null; }, ms, 200);
  return { ok: !!ok, ms: Date.now() - t0, hook: ok ? ok.hook : null };
}

/* ═══════════ A · 本地真页 Mock：仪式绽放 × 粒子 × 重放 × 回礼幂等 × 心愿静默 × 去按钮 × 签卡 ═══════════ */
async function segA() {
  const lang = 'zh';
  let sess = await paidAs(FREE_EMAIL, lang, '+free A');
  if (!sess) { check('A0 +free 沙盒付费会话', false, 'NO-SESSION'); return; }
  ab('set', 'viewport', '1440', '900');
  const cs = { ritual: { ...FEST[lang], text: BLESS_TEXT[lang] } };
  if (!cs.ritual) { check('A0 语种大节纯核对象', false, 'NO-RITUAL'); return; }
  const home = openSheetAs(sess, lang, 'girlfriend', { cs });
  if (!home) { check('A0 对话舱开启（Mock 拦截就绪）', false, 'NO-SHEET'); return; }
  const live = await waitForFn(() => { const p = abEval(E165_PROBE); return p && p.ritualCls ? p : null; }, 15000);
  const calls = abEval(`(() => (window.__e165Calls || []).map((c) => ({ probe: c.probe, tz: c.tz, n: c.n, len: (c.txt || '').length })))()`) || [];
  if (!live) info('A 诊断', String(abEval(`(() => JSON.stringify({ calls: window.__e165Calls, mounts: window.__e165Mounts, cs: localStorage.getItem('ks_e165_case'), keys: Object.keys(localStorage).filter((k) => /e165|familiar|chat/i.test(k)), probe: (${E165_PROBE}) }))()`)).slice(0, 1500));
  check('A1 开舱探针：首请求携带 ritualProbe=true＋有限时区偏移；探针不显示用户气泡', calls[0] && calls[0].probe === true && Number.isFinite(calls[0].tz) && live && live.users === 0, calls[0] ? `probe=${calls[0].probe} tz=${calls[0].tz} users=${live && live.users}` : 'NO-CALL');
  check('A2 仪式祝福接管首语位：首条助手气泡带 ks-e165-ritual、文本非空、末尾无协议外泄', live && live.ritualCls && live.firstText.length >= 10 && !/⟪KS164/.test(live.firstText), live ? live.firstText.slice(0, 48) : 'NO-BUBBLE');
  check('A2b 输入框上方严格维持两枚核心胶囊（零增减）', live && live.pills.length === 2 && live.pills[0] === I18N.zh.chatQ1 && live.pills[1] === I18N.zh.chatQ3, live ? live.pills.join(' | ') : '');
  if (process.env.KS_E165_DUMP && live) info('A 探针原值', JSON.stringify(live).slice(0, 1400));
  const fx = catchFx();
  const cap = 120;
  check('A3 黑金粒子自动绽放 1 次：独立画布 position:fixed／pointer-events:none、dpr≤2、模板＝' + cs.ritual.fx, !!fx && fx.pos === 'fixed' && fx.pe === 'none' && fx.hook.dpr <= 2 && fx.attr === cs.ritual.fx && fx.nMounts === 1, fx ? `pos=${fx.pos} pe=${fx.pe} dpr=${fx.hook.dpr} fx=${fx.attr} mounts=${fx.nMounts}` : 'NO-CANVAS');
  const gone = waitFxGone();
  check('A3b 播完即毁：≤6s 画布从 DOM 卸载、零残留、帧循环已停', gone.ok && gone.ms < 6000 && gone.hook.maxParticles <= cap, gone.ok ? `${gone.ms}ms 卸载 maxParticles=${gone.hook.maxParticles}≤${cap} frames=${gone.hook.frames}` : 'STILL-RESIDENT');
  const afterFx = abEval(E165_PROBE);
  check('A4 首页背景 <video> 零替换（粒子播放前后 src／尺寸逐一相同）', home && afterFx && JSON.stringify(home.vids) === JSON.stringify(afterFx.vids) && home.vids.length >= 1, `before=${JSON.stringify(home && home.vids)} after=${JSON.stringify(afterFx && afterFx.vids)}`);
  const beforeReplay = afterFx.nMounts;
  shot('e165-A2-ritual-desktop.png');
  check('A5 ✨ 重放图标：六语 aria-label 逐字＝「重放星光」，位于仪式气泡内', live.replay && live.replayAria === I18N.zh.ritual_replay_aria && live.replayIn, live.replay ? `aria=${live.replayAria}` : 'NO-REPLAY');
  if (live.replay) {
    clickJs('[data-testid="e165-replay"]');
    const fx2 = catchFx();
    const gone2 = waitFxGone();
    check('A5b 点 ✨ ⇒ 重放一场同模板粒子并再次播完即毁', !!fx2 && fx2.attr === cs.ritual.fx && fx2.nMounts === beforeReplay + 1 && gone2.ok, fx2 ? `mounts=${fx2.nMounts} gone=${gone2.ms}ms` : 'NO-CANVAS');
  } else check('A5b 点 ✨ ⇒ 重放一场同模板粒子并再次播完即毁', false, 'NO-REPLAY');
  const pure = abEval(E165_PROBE);
  check('A6 去按钮纯净：非生日仪式气泡内 e165-* 元素仅 ✨ 重放（零签卡入口）；舱内零「回赠祝福/封存心愿/写心愿/点击」字样、零表单', pure && JSON.stringify(pure.e165ids) === '["e165-replay"]' && pure.ctaCount === 0 && !/回赠祝福|封存心愿|写心愿|点击/.test(pure.sheetText) && pure.forms === 0, pure ? `ids=${JSON.stringify(pure.e165ids)} cta=${pure.ctaCount} forms=${pure.forms}` : '');
  const b0 = bondScore();
  const t1 = chatTurn(BLESS_SAY.zh, 2);
  const toasts = () => abEval(`(() => (window.__e165Toasts || []).map((x) => x.text))()`);
  const toastOn = waitForFn(() => { const a = toasts(); return a && a.length ? a : null; }, 6000, 200);
  const mountsAfterEcho = (abEval(E165_PROBE) || {}).nMounts;
  check('A7 回赠祝福 ⇒ 「灵犀默契 +15」轻提示逐字呈现', !!toastOn && toastOn.length === 1 && toastOn[0] === I18N.zh.ritual_bond_toast, toastOn ? toastOn.join('|') : 'NO-TOAST');
  check('A7b 回赠祝福 ⇒ 第二波香槟金星火（champagne_fireworks）', mountsAfterEcho === beforeReplay + 2, `mounts=${mountsAfterEcho}`);
  const toastOff = waitForFn(() => { const p = abEval(E165_PROBE); return p && !p.toast ? p : null; }, 4500, 200);
  check('A7c 轻提示自熄（≤4.5s 内退场）', !!toastOff, toastOff ? 'gone' : 'LINGERING');
  const b1 = bondScore();
  const t2 = chatTurn(BLESS_SAY.zh, 3);
  sleep(2500);
  const p2 = abEval(E165_PROBE) || {};
  check('A8 幂等：同周期再次回赠 ⇒ 零轻提示、零二次星火', !p2.toast && (toasts() || []).length === 1 && p2.nMounts === mountsAfterEcho && t2.n >= 3, `toast=${!!p2.toast} toasts=${(toasts() || []).length} mounts=${p2.nMounts}/${mountsAfterEcho}`);
  const b2 = bondScore();
  check('A8b 默契账：首次回赠比重复回赠恰多 +15（幂等锁仅首次发放）', b1 - b0 - (b2 - b1) === 15, `b0=${b0} b1=${b1} b2=${b2}`);
  shot('e165-A8-echo-desktop.png');
  const d0 = (abEval(E165_PROBE) || {}).dialogs;
  const t3 = chatTurn(WISH_SAY.zh, 4);
  sleep(1200);
  const p3 = abEval(E165_PROBE) || {};
  const calls3 = abEval(`(() => (window.__e165Calls || []).slice(-1)[0])()`) || {};
  check('A9 心愿静默封存：心愿句随行发出 ⇒ 角色正常回应、零弹窗、零轻提示、零新增控件', calls3.txt === WISH_SAY.zh && t3.lastText.length >= 2 && p3.dialogs === d0 && !p3.toast && JSON.stringify(p3.e165ids) === '["e165-replay"]', `dialogs=${d0}→${p3.dialogs} toast=${!!p3.toast}`);
  check('A9b 回应零客服腔/零营销（无优惠券、折扣、升级、点击等字眼）', !/客服|优惠券|折扣|限时|升级|点击|购买|订阅/.test(t3.lastText), t3.lastText.slice(0, 40));
  // 同日复原（静默频控）：无仪式直回 ⇒ 从随档留存复原 ✨ 与祝福，且不再自动绽放
  ab('set', 'viewport', '390', '844');
  sleep(500);
  setCase(null, true); // 保留同日仪式留存档
  const reopened = reopenSheet(lang);
  const rest = await waitForFn(() => { const p = abEval(E165_PROBE); return p && p.firstText ? p : null; }, 15000);
  const restCalls = abEval(`(() => (window.__e165Calls || []).map((c) => c.probe))()`) || [];
  check('A10 同日重开（390×844）：祝福与 ✨ 自随档复原（已绽放 ⇒ 不再发探针，调用数 0）', reopened && rest && rest.ritualCls && rest.replay && restCalls.length === 0, rest ? `text=${rest.firstText.slice(0, 24)} probes=${JSON.stringify(restCalls)}` : 'NO-RESTORE');
  check('A10b 静默频控：复原不自动重放（零画布挂载）、手机端零横向溢出', rest && rest.nMounts === 0 && rest.sw <= rest.cw + 1 && rest.firstIn && rest.replayIn, rest ? `mounts=${rest.nMounts} sw=${rest.sw}/${rest.cw}` : '');
  shot('e165-A10-restore-mobile.png');
  // 太阳回归签卡（唯一入口）
  const solar = { ritual: { ...SOLAR[lang], text: BLESS_TEXT.zh } };
  if (!solar.ritual) { check('A11 太阳回归纯核对象', false, 'NO-RITUAL'); return; }
  setCase(solar);
  reopenSheet(lang);
  // 🩹 E165.2：此时舱内已有 A5–A9 的对话历史 ⇒ 太阳回归祝福以独立气泡追加到底部（不再改写首条）⇒ 探针认「仪式气泡」
  const sc = await waitForFn(() => { const p = abEval(RB_PROBE); return p && p.has && p.cta ? p : null; }, 15000);
  const scIn = !!sc && sc.cta.l >= sc.sheet.l - 0.5 && sc.cta.r <= sc.sheet.r + 0.5;
  check('A11 生日太阳回归（舱内已有对话 ⇒ 独立气泡追加到底部）：气泡下唯一暗金签卡入口（文案逐字＝「' + I18N.zh.ritual_solar_card_cta + '」、overflow-wrap:anywhere、在舱内不破框）', !!sc && sc.isLast && sc.ctaCount === 1 && sc.cta.text === I18N.zh.ritual_solar_card_cta && sc.cta.ws === 'anywhere' && scIn && sc.inSheet && sc.sw <= sc.cw + 1, sc ? `last=${sc.isLast} text=${sc.cta.text} ws=${sc.cta.ws} inSheet=${sc.inSheet}` : 'NO-CTA');
  if (!sc || !sc.cta) info('A11 诊断', JSON.stringify({ rb: abEval(RB_PROBE), hp: abEval(H_PROBE), calls: abEval("(() => (window.__e165Calls || []).map((c) => c.probe))()"), cs: abEval("(() => localStorage.getItem('ks_e165_case'))()"), keys: abEval("(() => Object.keys(localStorage).filter((k) => /e165|chat_session/i.test(k)))()") }).slice(0, 1600));
  shot('e165-A11-solar-cta-mobile.png');
  const fxS = catchFx();
  check('A11b 太阳回归绽放香槟金星火', !!fxS && fxS.attr === 'champagne_fireworks', fxS ? fxS.attr : 'NO-CANVAS');
  waitFxGone();
  abEval(`(() => { window.__e165CardText = []; window.__e165Solar = null; return 'RESET'; })()`);
  clickJs('[data-testid="e165-solar-cta"]');
  const exp = await waitForFn(() => abEval(`(() => (window.__ksE165Solar ? Object.assign({}, window.__ksE165Solar, { texts: (window.__e165CardText || []).join(' | ').slice(0, 400) }) : null))()`), 15000, 300);
  const cardTexts = exp ? String(exp.texts || '') : '';
  check('A12 点签卡入口 ⇒ 纯本地导出 1080×1920（9:16）非空 PNG', !!exp && exp.width === 1080 && exp.height === 1920 && exp.bytes > 20000, exp ? `${exp.width}×${exp.height} ${(exp.bytes / 1024).toFixed(0)}KB` : 'NO-EXPORT');
  check('A12b 签卡画面实绘：标题「' + I18N.zh.solar_card_title + '」＋品牌落款「KindredSouls · kindredsouls.online」', cardTexts.includes(I18N.zh.solar_card_title) && cardTexts.includes('KindredSouls · kindredsouls.online'), cardTexts.slice(0, 160));
  const pS = abEval(E165_PROBE) || {};
  check('A12c 导出全程零弹窗（无营销、无表单），舱内 e165-* 元素恒为 ✨＋签卡入口', pS.dialogs === d0 && JSON.stringify([...pS.e165ids].sort()) === JSON.stringify(['e165-replay', 'e165-solar-cta']), `dialogs=${pS.dialogs} ids=${JSON.stringify(pS.e165ids)}`);
}

/* ═══════════ B · 本地真后端 · 被动旁听：真探针往返 ═══════════ */
async function segB() {
  let sess = await paidAs(FREE_EMAIL, 'zh', '+free B');
  if (!sess) { check('B0 +free 沙盒付费会话', false, 'NO-SESSION'); return; }
  ab('set', 'viewport', '1440', '900');
  if (!openSheetAs(sess, 'zh', 'girlfriend', { mock: false, tee: true })) { check('B0 对话舱开启（真后端）', false, 'NO-SHEET'); return; }
  const rec = await waitForFn(() => { const a = abEval(`(() => (window.__e165Real || []).map((r) => ({ probe: r.probe, tz: r.tz, locale: r.locale, ms: r.ms, frames: r.frames })))()`); return a && a[0] && a[0].frames ? a[0] : null; }, 45000, 400); // 本机感知网络段慢（Open-Meteo/ipwho 2–8s，预算 20s）⇒ 放宽
  if (!rec) info('B 诊断', String(abEval(`(() => JSON.stringify({ real: window.__e165Real, tee: localStorage.getItem('ks_e165_tee'), mock: localStorage.getItem('ks_e165_mock'), keys: Object.keys(localStorage).filter((k) => /e165|chat_session/i.test(k)), probe: (${E165_PROBE}) }))()`)).slice(0, 1200));
  const fr = (rec && rec.frames) || [];
  const done = fr.find((f) => f.done) || null;
  const deltas = fr.filter((f) => f.delta).length;
  const hasRitual = !!(done && done.ritual && typeof done.ritual.key === 'string');
  check('B1 真后端探针往返：首请求 ritualProbe=true＋locale＋时区偏移随行，SSE 正常收口（含 done 帧）', !!rec && rec.probe === true && rec.locale === 'zh' && Number.isFinite(rec.tz) && !!done, rec ? `probe=${rec.probe} locale=${rec.locale} tz=${rec.tz} ms=${rec.ms} frames=${fr.length}` : 'NO-REC');
  if (hasRitual) {
    check('B1b 当日有仪式 ⇒ 祝福帧落地（delta>0）＋done.ritual 带 key/fx', deltas > 0 && typeof done.ritual.fx === 'string', `key=${done.ritual.key} fx=${done.ritual.fx} deltas=${deltas}`);
  } else {
    check('B1b 当日无仪式 ⇒ 零模型帧直回：仅 1 帧、model=ritual-probe、ritual=null、零 delta', fr.length === 1 && !!done && done.model === 'ritual-probe' && done.ritual === null && deltas === 0, `frames=${fr.length} model=${done && done.model} deltas=${deltas}`);
    check('B1c 零模型帧直回（本机含感知网络段等待，<45s）', rec.ms < 45000, `${rec.ms}ms`);
  }
  const p = await waitForFn(() => { const x = abEval(E165_PROBE); return x && x.firstText ? x : null; }, 15000);
  const pFx = hasRitual ? (waitForFn(() => { const x = abEval(E165_PROBE); return x && x.nMounts >= 1 ? x : null; }, 4000, 150) || p) : p; // 画布于祝福落地后下一帧挂载 ⇒ 等其挂载再判读
  if (hasRitual) check('B2 有仪式 ⇒ 祝福气泡落地且自动绽放恰 1 次（lunar/节日模板零签卡入口）、双核心胶囊不变', !!pFx && pFx.ritualCls && pFx.nMounts === 1 && pFx.ctaCount === 0 && pFx.pills.length === 2 && !!pFx.replay, p ? `text=${p.firstText.slice(0, 24)} mounts=${p.nMounts} hook=${JSON.stringify(p.hook)} canvas=${p.canvas} residual=${p.residual} reduced=${abEval("(() => !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches))()")}` : 'NO-HELLO');
  else check('B2 无仪式 ⇒ 静态问候原样复原（零仪式气泡、零画布、零签卡入口）、双核心胶囊不变', !!p && !p.ritualCls && p.nMounts === 0 && p.ctaCount === 0 && p.pills.length === 2, p ? `text=${p.firstText.slice(0, 24)} mounts=${p.nMounts}` : 'NO-HELLO');
  shot(hasRitual ? 'e1651-B2-ritual-real.png' : 'e165-B2-probe-none.png');
  // 🩹 E165.1：祝福随档留存 ⇒ 同日重开舱不再发探针（调用数 0）且 ✨ 与祝福复原；服务端周期去重由 audit-e165 E165-16/E165-19 守备
  //    （🩹 E165.2：仅当日真有仪式时适用；无仪式日由 B3 验重开探针幂等）
  if (hasRitual) {
    reopenSheet('zh');
    await waitForFn(() => { const x = abEval(E165_PROBE); return x && x.firstText ? x : null; }, 15000);
    sleep(4000);
    const again = abEval(E165_PROBE) || {};
    const realN = abEval("(() => (window.__e165Real || []).length)()") || 0;
    check('B1c 同日重开：祝福与 ✨ 随档复原、零二次探针请求（已绽放不再打扰）', again.ritualCls && !!again.replay && realN === 0, 'ritual=' + again.ritualCls + ' realRequests=' + realN);
    shot('e1651-B1c-new-moon-real-reopen.png');
  } else info('B1c 同日重开', '当日无仪式 ⇒ 不适用（跳过）');
  const helloBefore = p ? p.firstText : '';
  if (!hasRitual) { // 无仪式 ⇒ 此处重开再探针验幂等；有仪式 ⇒ 上方 B1c 已重开（当前页即重开后的页面）
    reopenSheet('zh');
    await waitForFn(() => { const x = abEval(E165_PROBE); return x && x.firstText ? x : null; }, 15000);
    sleep(3000);
  }
  const p2 = abEval(E165_PROBE) || {};
  check('B3 重开舱再探针：问候一致、仍零残留（探针幂等、不重复起势）', !!p2 && p2.firstText === helloBefore && p2.nMounts === 0 && p2.ctaCount === 0, p2 ? `same=${p2.firstText === helloBefore}` : 'NO-HELLO');
}

/* ═══════════ C · 六语 × 双视口 × 两大场景 ═══════════ */
async function segC() {
  for (const lang of LANGS) {
    const sess = await paidAs(FREE_EMAIL, lang, `+free C-${lang}`);
    if (!sess) { check(`C0 ${lang} 沙盒付费会话`, false, 'NO-SESSION'); continue; }
    let openedOnce = false;
    const open = (cs) => { const o = openedOnce ? (setCase(cs), reopenSheet(lang)) : (openedOnce = true, openSheetAs(sess, lang, 'girlfriend', { cs })); return o; };
    for (const [vw, vh, tag] of VIEWPORTS) {
      ab('set', 'viewport', String(vw), String(vh));
      // ① 语种大节
      if (!FEST[lang]) { check(`C ${lang} ${tag} 语种大节纯核对象（${FEST_KEY[lang]}）`, false, 'NO-RITUAL'); continue; }
      const fxName = FEST[lang].name;
      open({ ritual: { ...FEST[lang], text: BLESS_TEXT[lang] } });
      const p = await waitForFn(() => { const x = abEval(E165_PROBE); return x && x.ritualCls ? x : null; }, 15000);
      const expectPills = [I18N[lang].chatQ1, I18N[lang].chatQ3];
      const ok = !!p && p.firstText.includes(BLESS_TEXT[lang].slice(0, 8)) && p.replay && p.replayIn && p.firstIn && p.firstInVp && p.bubbleOvf <= 1 && p.sw <= p.cw + 1 && p.sheet.l >= -0.5 && p.sheet.r <= p.iw + 0.5
        && p.replayAria === I18N[lang].ritual_replay_aria && JSON.stringify(p.pills) === JSON.stringify(expectPills) && p.ctaCount === 0 && !/回赠祝福|封存心愿|写心愿|点击/.test(p.sheetText);
      check(`C ${lang} ${tag} ${vw}×${vh} 「${fxName}」祝福气泡＋✨ 在舱内·零溢出·胶囊零增减·零签卡入口`, ok, p ? `ovf=${p.bubbleOvf} sw=${p.sw}/${p.cw} firstIn=${p.firstIn} replayIn=${p.replayIn} aria=${p.replayAria}` : 'NO-BUBBLE');
      const fx = catchFx();
      if (fx) info(`C ${lang} ${tag} 粒子`, `fx=${fx.attr} dpr=${fx.hook.dpr} cap=${fx.hook.cap}`);
      if (tag === 'mobile') shot(`e165-C-${lang}-fest-390x844.png`); else shot(`e165-C-${lang}-fest-1440x900.png`);
      // ② 太阳回归签卡（长文案泰语/法语/西语不破框）
      if (!SOLAR[lang]) { check(`C ${lang} ${tag} 太阳回归纯核对象`, false, 'NO-RITUAL'); continue; }
      open({ ritual: { ...SOLAR[lang], text: BLESS_TEXT[lang] } });
      const s = await waitForFn(() => { const x = abEval(E165_PROBE); return x && x.ritualCls && x.cta ? x : null; }, 15000);
      const okS = !!s && s.ctaCount === 1 && s.cta.text === I18N[lang].ritual_solar_card_cta && s.cta.ws === 'anywhere' && s.ctaIn && s.cta.l >= s.sheet.l - 0.5 && s.bubbleOvf <= 1 && s.sw <= s.cw + 1 && s.replayIn;
      check(`C ${lang} ${tag} ${vw}×${vh} 太阳回归签卡入口在舱内·anywhere·零溢出`, okS, s ? `cta=${s.cta.w}×${s.cta.h} in=${s.ctaIn} ovf=${s.bubbleOvf} sw=${s.sw}/${s.cw}` : 'NO-CTA');
      if (tag === 'mobile') shot(`e165-C-${lang}-solar-390x844.png`);
    }
    await resetAccount(sess, `+free C-${lang} 收尾复位`);
  }
}


/* ═══════════ 🩹 E165.1 产线实弹急救（主公军令 2026-12-09）：D 静默探测 · E 胶囊左对齐 · F 永久锁 · G 气象实测 ═══════════ */
const HOT = await import(pathToFileURL(path.join(REPO, 'web/src/lib/e1651Hotfix.mjs')).href);
const WX = await import(pathToFileURL(path.join(REPO, 'web/src/lib/e164WeatherSense.mjs')).href);
const SBK = await import(pathToFileURL(path.join(REPO, 'web/src/lib/sandboxCheckout.mjs')).href).catch(() => null);
/** 模拟 2026-12-09 新月（cycleKey＝纯核月相峰值 1796777460000；fx=lunar_halo 月晕） */
const MOON_NEW = { key: 'moon', cycleKey: 'moon:new:1796777460000', fx: 'lunar_halo', name: '新月', hemisphere: 'N', sunSign: '', solarLine: '', year: 2026, moon: 'new' };
const clearFlags = () => abEval("(() => { ['ks_e165_slow', 'ks_e165_fail'].forEach((k) => localStorage.removeItem(k)); return 'FLAGS'; })()");
const helloKeyCount = () => abEval("(() => Object.keys(localStorage).filter((k) => k.indexOf('ks_e165_ritual:') === 0).length)()");
const setInput = (txt) => abEval("(() => { const el = document.querySelector('.ks-chat-input'); if (!el) return 'NO-INPUT'; const proto = el.tagName === 'TEXTAREA' ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype; Object.getOwnPropertyDescriptor(proto, 'value').set.call(el, " + asciiJs(txt) + "); el.dispatchEvent(new Event('input', { bubbles: true })); return 'SET'; })()");

async function segD() {
  const lang = 'zh';
  const sess = await paidAs(FREE_EMAIL, lang, '+free D');
  if (!sess) { check('D0 +free 沙盒付费会话', false, 'NO-SESSION'); return; }
  ab('set', 'viewport', '1440', '900');
  openSheetAs(sess, lang, 'girlfriend', { cs: { ritual: { ...MOON_NEW, text: BLESS_TEXT[lang] } } });
  // ① 探测在途 4s：聊天区零占位、输入不阻塞
  abEval("(() => { localStorage.setItem('ks_e165_slow', '4000'); return 'SLOW'; })()");
  reopenSheet(lang);
  await waitForFn(() => (abEval("(() => (window.__e165Calls || []).length)()") || 0) > 0, 8000, 100);
  setInput('在吗');
  sleep(900);
  const inflight = abEval(E165_PROBE) || {};
  const callsN = abEval("(() => (window.__e165Calls || []).length)()") || 0;
  check('D1 探测在途零幽灵气泡：无 .ks-chat-typing 思考点、助手气泡数恒 1（静态问候原样）、无空助手占位', inflight.typing === 0 && inflight.n === 1 && inflight.emptyAsst === 0 && !inflight.ritualCls && callsN >= 1, 'typing=' + inflight.typing + ' n=' + inflight.n + ' empty=' + inflight.emptyAsst + ' calls=' + callsN);
  check('D1b 探测在途不阻塞输入：输入框可输入、发送键可用', inflight.sendDisabled === false, 'sendDisabled=' + inflight.sendDisabled);
  setInput('');
  const live = await waitForFn(() => { const p = abEval(E165_PROBE); return p && p.ritualCls ? p : null; }, 15000);
  check('D1c 祝福原子落地：首语位整体接管（文本＋月晕元数据齐备才落、气泡数仍为 1、零用户气泡）', !!live && live.n === 1 && live.users === 0 && live.firstText.includes(BLESS_TEXT[lang].slice(0, 8)) && live.cvAttr !== undefined, live ? 'n=' + live.n + ' users=' + live.users : 'NO-RITUAL');
  const fx = waitForFn(() => { const p = abEval(E165_PROBE); return p && p.canvas ? p : null; }, 4000, 80);
  sleep(900);
  shot('e1651-D2-new-moon-lunar-halo-1440x900.png');
  check('D2 模拟 12-09 新月 ⇒ 月晕 lunar_halo 自动绽放（独立 fixed 画布、模板名逐字）', !!fx && fx.canvas && fx.cvAttr === 'lunar_halo' && fx.cvPos === 'fixed' && fx.cvPe === 'none', fx ? 'fx=' + fx.cvAttr + ' pos=' + fx.cvPos : 'NO-CANVAS');
  const gone = waitFxGone();
  check('D2b 月晕播完即毁（≤6s 卸载、零残留、帧循环停）', gone.ok && gone.ms < 6000, gone.ok ? gone.ms + 'ms' : 'STILL-RESIDENT');
  check('D2c 新月祝福气泡带 ✨ 重放入口（aria 逐字）', !!live && !!live.replay && live.replayAria === I18N[lang].ritual_replay_aria, live && live.replay ? live.replayAria : 'NO-REPLAY');
  // ② 重开保留 ✨
  setCase(null, true);
  reopenSheet(lang);
  await waitForFn(() => { const p = abEval(E165_PROBE); return p && p.firstText ? p : null; }, 15000);
  sleep(2500);
  const rest = abEval(E165_PROBE) || {};
  const restCalls = abEval("(() => (window.__e165Calls || []).map((c) => c.probe))()") || [];
  check('D3 重开保留 ✨ 与新月祝福（随档复原、零探针、零自动重放）', rest.ritualCls && !!rest.replay && rest.nMounts === 0 && restCalls.length === 0, 'ritual=' + rest.ritualCls + ' probes=' + restCalls.length + ' mounts=' + rest.nMounts);
  shot('e1651-D3-reopen-keep-sparkle.png');
  // ③ 探针失败 ⇒ 静默放弃
  abEval("(() => { Object.keys(localStorage).forEach((k) => { if (k.indexOf('ks_e165_ritual:') === 0) localStorage.removeItem(k); }); localStorage.setItem('ks_e165_fail', '1'); return 'FAIL-ARM'; })()");
  setCase(null);
  abEval("(() => { localStorage.setItem('ks_e165_fail', '1'); return 'FAIL-ARM'; })()");
  reopenSheet(lang);
  const failHello = await waitForFn(() => { const p = abEval(E165_PROBE); return p && p.firstText ? p : null; }, 15000);
  await waitForFn(() => ((abEval("(() => (window.__e165Calls || []).length)()") || 0) > 0), 8000, 150);
  sleep(3500);
  const failed = abEval(E165_PROBE) || {};
  const netErr = I18N[lang].chatNetErr || '';
  check('D4 探针 500 ⇒ 静默放弃：静态问候逐字原样、零仪式气泡、零错误提示、零留存档、零画布', !!failHello && !!failed && !failed.ritualCls && failed.firstText === failHello.firstText && failed.firstText.length > 4 && failed.nMounts === 0 && (netErr ? !failed.sheetText.includes(netErr) : true) && helloKeyCount() === 0 && failed.typing === 0, failed ? 'same=' + (failed.firstText === (failHello || {}).firstText) + ' netErr=' + netErr + ' keys=' + helloKeyCount() : 'NO-HELLO');
  clearFlags();
}

async function segE() {
  for (const lang of LANGS) {
    const sess = await paidAs(FREE_EMAIL, lang, '+free E-' + lang);
    if (!sess) { check('E0 ' + lang + ' 沙盒付费会话', false, 'NO-SESSION'); continue; }
    for (const mode of ['girlfriend', 'buddy']) {
      if (mode === 'girlfriend') openSheetAs(sess, lang, mode, { cs: null });
      else reopenSheet(lang, mode);
      for (const [vw, vh, tag] of VIEWPORTS) {
        ab('set', 'viewport', String(vw), String(vh));
        sleep(600);
        const p = abEval(E165_PROBE);
        const d = p && p.pillRects && p.pillRects[0] && p.inputRect ? Math.abs(p.pillRects[0].l - p.inputRect.l) : NaN;
        const ok = !!p && p.pills.length === 2 && d <= 1 && /^(flex-start|flow-start)$/.test(p.pillsJustify) && p.pillRects.every((r) => r.l >= p.inputRect.l - 1) && p.sw <= p.cw + 1;
        check('E ' + lang + ' ' + (mode === 'buddy' ? 'Milo' : 'Sophia') + ' ' + vw + '×' + vh + ' 首胶囊左沿−输入框左沿=' + (Number.isFinite(d) ? d.toFixed(2) : 'NaN') + 'px（≤1）、computed justify-content=' + p.pillsJustify, ok, p ? 'pillL=' + (p.pillRects[0] || {}).l + ' inputL=' + (p.inputRect || {}).l + ' justify=' + p.pillsJustify : 'NO-PROBE');
        if (tag === 'mobile' || (lang === 'zh' && vw === 1440)) shot('e1651-E-' + lang + '-' + mode + '-' + vw + 'x' + vh + '.png');
      }
    }
    await resetAccount(sess, '+free E-' + lang + ' 收尾复位');
  }
}

/** 报告页表单直达（沿 e163-verify：日期段序 zh＝YYYYMMDD；城市取下拉首项） */
/** @returns {{ok:boolean, step:string}} */
function toResultPage(lang, names, seq) {
  const fail = (step) => ({ ok: false, step });
  abEval("(() => { ['ks_result'].forEach((k) => { localStorage.removeItem(k); sessionStorage.removeItem(k); }); return 'CLEAN'; })()");
  ab('open', BASE + '/?lang=' + lang);
  waitLanding();
  if (!has('.landing-start-btn', 20000)) return fail('landing');
  ab('click', '.landing-start-btn');
  if (!has('.mode-option', 10000)) return fail('mode-option');
  ab('click', '.mode-option');
  if (!has('[data-testid="e156-cta"]', 15000)) return fail('input-page');
  ab('fill', '[data-testid="e156-name-a"]', names[0]);
  ab('fill', '[data-testid="e156-name-b"]', names[1]);
  const tagDates = (idx, key) => abEval("(() => { const el = document.querySelectorAll('.date-manual')[" + idx + "]; if (!el) return 'MISSING'; el.querySelector('.date-part').setAttribute('data-e156', '" + key + "'); return 'OK'; })()");
  tagDates(0, 'dateA'); ab('click', '[data-e156="dateA"]'); ab('keyboard', 'type', seq[0]);
  waitForFn(() => tagDates(1, 'dateB') === 'OK', 8000);
  ab('click', '[data-e156="dateB"]'); ab('keyboard', 'type', seq[1]);
  sleep(400);
  for (let idx = 0; idx < 2; idx += 1) {
    const fold = "[...document.querySelectorAll('.ks-fold')][" + idx + "]";
    abEval("(() => { const t = [...document.querySelectorAll('.ks-fold-trigger')][" + idx + "]; if (t && t.getAttribute('aria-expanded') !== 'true') t.click(); return 'OK'; })()");
    waitForFn(() => abEval("(() => { const f = " + fold + "; return !!(f && f.dataset.settled === 'true' && f.dataset.open === 'true'); })()") === true ? true : null, 8000);
    abEval("(() => { const i = " + fold + ".querySelector('.ks-fold-inner input'); if (!i) return 'NO-INPUT'; i.scrollIntoView({ block: 'center' }); i.focus(); return 'OK'; })()");
    ab('keyboard', 'type', lang === 'zh' ? '深圳' : 'Shenzhen');
    waitForFn(() => abEval("(() => { const o = " + fold + ".querySelector('.ks-fold-inner .celestial-scrollbar > div'); return o ? o.innerText : null; })()"), 10000, 300);
    abEval("(() => { const o = " + fold + ".querySelector('.ks-fold-inner .celestial-scrollbar > div'); if (!o) return 'NO-OPT'; o.click(); return 'OK'; })()");
    waitForFn(() => abEval("!" + fold + ".querySelector('.ks-fold-inner .celestial-scrollbar')") === true ? true : null, 5000, 200);
    abEval("(() => { const t = [...document.querySelectorAll('.ks-fold-trigger')][" + idx + "]; if (t && t.getAttribute('aria-expanded') === 'true') t.click(); return 'OK'; })()");
  }
  const digits = abEval("(() => [0, 1].map((idx) => { const el = document.querySelectorAll('.date-manual')[idx]; return el ? [...el.querySelectorAll('input')].map((i) => i.value || '').join('').replace(/\\D/g, '').length : -1; }))()");
  const cities = abEval("(() => [0, 1].map((idx) => { const f = document.querySelectorAll('.ks-fold')[idx]; return f ? ((f.querySelector('.ks-fold-inner input') || {}).value || '') : 'NO-FOLD'; }))()");
  info('F0 表单态', 'digits=' + JSON.stringify(digits) + ' cities=' + JSON.stringify(cities));
  clickJs('[data-testid="e156-cta"]');
  if (!has('.result-page', 90000)) return fail('result digits=' + JSON.stringify(digits) + ' cities=' + JSON.stringify(cities));
  return { ok: true, step: 'ok' };
}
const ADOPT_CARD = '[data-testid="adopt-familiar-cta"]';
const ADOPT_PROBE = "(() => { const c = document.querySelector('" + ADOPT_CARD + "'); if (!c) return null; const lead = c.querySelector('[data-testid=\"adopt-lead-home\"]'); const rb = lead ? lead.getBoundingClientRect() : null; const lk = c.querySelector('[data-testid=\"adopt-locked\"]'); const lb = lk ? lk.getBoundingClientRect() : null; return { adopted: c.getAttribute('data-adopted'), reselect: c.querySelectorAll('[data-testid=\"adopt-reselect\"]').length, locked: c.querySelectorAll('[data-testid=\"adopt-locked\"]').length, lead: !!lead, leadLocked: lead ? lead.getAttribute('data-locked') : '', leadDisabled: lead ? !!lead.disabled : '', leadW: rb ? Math.round(rb.width * 100) / 100 : 0, leadH: rb ? Math.round(rb.height * 100) / 100 : 0, leadB: rb ? Math.round((innerHeight - rb.bottom) * 100) / 100 : null, lockedW: lb ? Math.round(lb.width * 100) / 100 : 0, text: (c.innerText || '').replace(/\\s+/g, ' ').trim().slice(0, 160) }; })()";

async function segF() {
  const lang = 'zh';
  const sess = await paidAs(FREE_EMAIL, lang, '+free F');
  if (!sess) { check('F0 +free 沙盒付费会话', false, 'NO-SESSION'); return; }
  ab('set', 'viewport', '1440', '900');
  abEval("(() => { ['ks_e1651_companion_lock', 'ks_familiar'].forEach((k) => localStorage.removeItem(k)); return 'CLEAN'; })()");
  ab('open', BASE + '/?lang=' + lang); waitLanding(); injectSession(sess); // 🩹 新浏览器会话须先注入登录态（E163.7 支付前登录门）
  const step = toResultPage(lang, ['阿山', '小北'], ['19900615', '19880823']);
  if (!step.ok) { check('F0 报告页到达（表单直达）', false, 'STEP=' + step.step); return; }
  // 已付费会员（single_report）≠ 合盘单次深报权益 ⇒ 认领卡在付费墙之后；沙盒补记 compatibility_once（只动 +free）后重进
  // 付费墙为异步挂载 ⇒ 先等其现身（或认领卡先行就位）
  const pw = await waitForFn(() => { const a = abEval("!!document.querySelector('[data-testid=\"e159-scene-switch-paywall\"]')"); const b = abEval("!!document.querySelector('" + ADOPT_CARD + "')"); return a === true || b === true ? (a ? 'paywall' : 'card') : null; }, 30000, 500);
  info('F0 报告页首屏', 'state=' + pw);
  if (pw === 'paywall') {
    // 走页面收银台（付讫回场须落会话解锁标记；纯接口补记不触发页面态）——沿 e163-verify openCashier/payViaCashier
    const unlocked = abEval("(() => { const b = [...document.querySelectorAll('button, [role=\"button\"]')].find((x) => /立即解锁/.test(x.innerText || '')); if (!b) return 'NO-BTN'; b.click(); return 'CLICKED'; })()");
    const cashier = has('[data-testid="sandbox-cashier"] [data-testid="sandbox-pay-btn"]', 25000);
    info('F0 收银台', 'unlock=' + unlocked + ' cashier=' + !!cashier);
    if (cashier) clickJs('[data-testid="sandbox-pay-btn"]');
    has('.result-page', 90000);
    sleep(2500);
  }
  const card0 = has(ADOPT_CARD, 240000);
  if (!card0) {
    shot('e1651-F0-DIAG-no-card.png');
    const dg = abEval("(() => JSON.stringify({ url: location.href, lang: document.documentElement.lang, tok: (sessionStorage.getItem('ks_access_token') || '').length, sb: Object.keys(localStorage).filter((k) => /sb-|ks_result|familiar/.test(k)), cashier: !!document.querySelector('[data-testid=\"sandbox-cashier\"]'), paywall: !!document.querySelector('[data-testid=\"e159-scene-switch-paywall\"]'), bars: ['once', 'monthly', 'yearly', 'tarot'].filter((k) => !!document.querySelector('[data-testid=\"e158-bar-' + k + '\"]')), frame: !!document.querySelector('[data-testid=\"compat-once-metal-frame\"]'), cursor: !!document.querySelector('.ks-report-cursor'), failed: !!document.querySelector('[data-testid=\"e161-autogen-failed\"]'), adopt: document.querySelectorAll('[data-testid=\"adopt-familiar-cta\"]').length, folds: document.querySelectorAll('.ks-fold-trigger').length, body: (document.body.innerText || '').replace(/\\s+/g, ' ').slice(0, 500) }))()");
    check('F0 报告页灵宠认领卡在场（已付费 ⇒ 洞察与出生城市就绪）', false, 'NO-CARD ' + String(dg).slice(0, 900)); return;
  }
  const snap = abEval("(() => JSON.stringify({ ls: localStorage.getItem('ks_result'), su: sessionStorage.getItem('ks_result'), un: sessionStorage.getItem('ks_compat_session_unlocked'), url: location.href }))()");
  const reenter = () => {
    ab('open', JSON.parse(snap).url);
    waitLanding();
    abEval("(() => { const s = " + asciiJs(JSON.parse(snap)) + "; if (s.ls) localStorage.setItem('ks_result', s.ls); if (s.su) sessionStorage.setItem('ks_result', s.su); if (s.un) sessionStorage.setItem('ks_compat_session_unlocked', s.un); return 'RESTORED'; })()");
    ab('open', JSON.parse(snap).url); // 带路点击会清 ks_result ⇒ 裸开 /result 会被重定向回首页；先回填再重开
    return !!has('.result-page', 60000);
  };
  const me0 = await me(sess);
  abEval("(() => { localStorage.removeItem('ks_e1651_companion_lock'); return 'OK'; })()");
  reenter();
  if (!has(ADOPT_CARD, 60000)) { check('F1 重进报告页灵宠认领卡在场', false, 'NO-CARD'); return; }
  // 真实认领流程（用户亲手点）：展开关系卡 → 选「女友」→ 服务端落档 ⇒ 已认领态（↺＋带路）
  const openCards = abEval("(() => { const c = document.querySelector('" + ADOPT_CARD + "'); if (!c) return 'NO-CARD'; const b = c.querySelector('button'); if (!b) return 'NO-BTN'; b.click(); return 'OPENED'; })()");
  if (openCards === 'OPENED') {
    abEval("(() => { const c = document.querySelector('" + ADOPT_CARD + "'); const b = [...c.querySelectorAll('button')].find((x) => (x.innerText || '').trim() === " + asciiJs(I18N.zh.girlfriend) + "); if (!b) return 'NO-CARD-BTN'; b.click(); return 'ADOPTING'; })()");
    await waitForFn(() => abEval("(() => document.querySelector('" + ADOPT_CARD + "')?.getAttribute('data-adopted'))()") === '1' ? true : null, 90000, 500);
  }
  if (!has(ADOPT_CARD, 60000)) { check('F1 重进报告页灵宠认领卡在场', false, 'NO-CARD'); return; }
const expandFold = () => { const r = abEval("(() => { const b = document.querySelector('[data-testid=\"e158-bar-once\"]'); if (!b) return 'NO-BAR'; b.click(); return 'EXPANDED'; })()"); if (r === 'EXPANDED') sleep(1200); }; // 🩹 E165.1：E158 已付费报告默认四区全折叠 ⇒ 认领卡随 AI 洞察区 display:none，先展开再判读
const scrollCard = () => abEval("(() => { const c = document.querySelector('" + ADOPT_CARD + "'); if (!c) return 'NO-CARD'; const sc = []; if (document.scrollingElement && document.scrollingElement.scrollHeight > document.scrollingElement.clientHeight + 4) sc.push(document.scrollingElement); let e = c.parentElement, hops = 0; while (e && hops < 40) { const cs = getComputedStyle(e); if (e.scrollHeight > e.clientHeight + 4 && /(auto|scroll)/.test(cs.overflowY)) sc.push(e); e = e.parentElement; hops += 1; } let moved = 0; for (let k = 0; k < 8; k += 1) { const r = c.getBoundingClientRect(); const d = r.top - innerHeight / 2 + r.height / 2; if (Math.abs(d) < 2) break; let any = false; for (const x of sc) { const b = x.scrollTop; x.scrollTop = b + d; const m = x.scrollTop - b; if (m) { moved += 1; any = true; break; } } if (!any) break; } return 'SCROLLED:' + moved + '/' + sc.length; })()");
  expandFold(); scrollCard();
  const pre = abEval(ADOPT_PROBE) || {};
  check('F1 锁前：↺「重新选择」在场（节点数 1）、带路按钮未锁、/api/me companionLocked=false', pre.adopted === '1' && pre.reselect === 1 && pre.locked === 0 && pre.lead && pre.leadLocked === '0' && pre.leadW > 0 && pre.leadH > 0 && me0.companionLocked === false, 'open=' + openCards + ' lead=' + pre.leadW + '×' + pre.leadH + ' reselect=' + pre.reselect + ' me=' + me0.companionLocked + ' adopt=' + String(abEval('JSON.stringify((window.__ksAdopt || []).slice(-2))')).slice(0, 700));
  sleep(600);
  shot('e1651-F1-before-lock.png');
  abEval("(() => { const b = document.querySelector('" + ADOPT_CARD + " [data-testid=\"adopt-lead-home\"]'); if (!b) return 'NO-LEAD'; b.click(); return 'LEAD'; })()");
  let lockedMe = null; { const t0 = Date.now(); while (Date.now() - t0 < 30000 && !lockedMe) { const m = await me(sess); if (m.companionLocked === true) lockedMe = m; else sleep(800); } }
  check('F2 点「由她带路开始互动吧」⇒ 服务端落锁（/api/me companionLocked=true、lockedRole=girlfriend、lockedCompanion 非空）', !!lockedMe && lockedMe.lockedRole === 'girlfriend' && typeof lockedMe.lockedCompanion === 'string' && lockedMe.lockedCompanion.length > 0, lockedMe ? 'role=' + lockedMe.lockedRole + ' name=' + lockedMe.lockedCompanion : 'NOT-LOCKED');
  reenter();
  if (!has(ADOPT_CARD, 300000)) { // 重进后洞察重生成（流式）⇒ 认领卡随后挂载
    shot('e1651-F3-DIAG-no-card.png');
    const dg3 = abEval("(() => JSON.stringify({ url: location.href, tok: (sessionStorage.getItem('ks_access_token') || '').length, keys: Object.keys(localStorage).filter((k) => /ks_|sb-/.test(k)), paywall: !!document.querySelector('[data-testid=\"e159-scene-switch-paywall\"]'), cursor: !!document.querySelector('.ks-report-cursor'), body: (document.body.innerText || '').replace(/\\s+/g, ' ').slice(0, 300) }))()");
    check('F3 重进 /result', false, 'NO-CARD ' + String(dg3).slice(0, 700)); return;
  }
  expandFold(); scrollCard();
  const post = abEval(ADOPT_PROBE) || {};
  check('F3 锁后重进 /result：↺ 节点数 0、「已永久认领」锁态标识在场、带路按钮 data-locked=1 可点', post.reselect === 0 && post.locked === 1 && post.lead && post.leadLocked === '1' && post.leadDisabled === false && post.leadW > 0 && post.lockedW > 0 && Math.abs(post.leadB) < 900 && /已永久认领/.test(post.text), 'reselect=' + post.reselect + ' locked=' + post.locked + ' leadLocked=' + post.leadLocked + ' lead=' + post.leadW + '×' + post.leadH + ' lockedW=' + post.lockedW + ' leadB=' + post.leadB);
  sleep(600);
  shot('e1651-F3-locked-result.png');
  // 换角色 ⇒ 409；同角色幂等放行
  if (SBK) {
    const base = { birthDate: '1990-06-15', birthTime: '12:00', lat: 30.57, lon: 104.06, tz: 'Asia/Shanghai' };
    const other = await apiPost('/api/familiar/adopt', sess, SBK.buildFamiliarAdoptPayload(base, 'buddy'), 30000);
    const same = await apiPost('/api/familiar/adopt', sess, SBK.buildFamiliarAdoptPayload(base, 'girlfriend'), 30000);
    check('F4 写接口：已锁账号换角色认领 ⇒ 409 COMPANION_LOCKED（回传 lockedRole）', other.status === 409 && other.body.code === 'COMPANION_LOCKED' && other.body.lockedRole === 'girlfriend', 'status=' + other.status + ' code=' + other.body.code);
    check('F4b 同角色重复认领幂等放行（200，companionLocked=true）', same.status === 200 && same.body.companionLocked === true, 'status=' + same.status + ' locked=' + same.body.companionLocked);
  } else check('F4 写接口 409（payload 构造核缺席）', false, 'NO-SBK');
  const still = await me(sess);
  check('F4c 409 后锁态不变（仍 girlfriend）', still.companionLocked === true && still.lockedRole === 'girlfriend', 'role=' + still.lockedRole);
  const resetOk = await resetAccount(sess, '+free F 沙盒重置');
  await new Promise((r) => setTimeout(r, 2500));
  const after = await me(sess);
  check('F5 沙盒「重置全部沙盒测试态」⇒ 清锁（/api/me companionLocked=false）', resetOk && after.companionLocked === false, 'reset=' + resetOk + ' locked=' + after.companionLocked);
}

async function segG() {
  const sess = await paidAs(FREE_EMAIL, 'zh', '+free G');
  if (!sess) { check('G0 +free 沙盒付费会话', false, 'NO-SESSION'); return; }
  for (const name of ['杭州', '上海']) {
    const c = HOT.e1651LookupCity(name);
    let w = null; let err = '';
    try { w = await WX.e164FetchWeather(c.lat, c.lon, { timeoutMs: 8000 }); } catch (e) { err = String(e && e.message); }
    check('G1 Open-Meteo Forecast 实测·' + name + '（静态城市表坐标直连，真实气温）', !!w && Number.isFinite(w.temp) && w.temp > -40 && w.temp < 50, w ? 'temp=' + w.temp + '℃ feels=' + w.feels + ' tmax=' + w.tmax + '/' + w.tmin + ' kind=' + w.kind : 'NULL ' + err);
  }
  const hasTemp = (t) => /(?:\d+(?:\.\d+)?|[零一二三四五六七八九十两半]+)\s*(?:℃|°C|度|°)/i.test(t || ''); // 🩹 E165.2：活人腔常以中文数字道出（「五到九度」）
  const sseChat = async (messages) => {
    const r = await fetch(BASE + '/api/familiar/chat', { method: 'POST', headers: authed(sess), body: JSON.stringify({ locale: 'zh', messages, relationMode: 'girlfriend', name: '阿胖' }), signal: AbortSignal.timeout(120000) }).catch(() => null);
    if (!r || !r.ok) return { status: r ? r.status : 0, text: '', done: {} };
    const raw = await r.text().catch(() => '');
    let text = ''; const done = {};
    for (const line of raw.split('\n')) {
      if (!line.startsWith('data: ')) continue;
      try { const j = JSON.parse(line.slice(6)); if (j.reset) text = ''; if (j.delta) text += j.delta; if (j.done) Object.assign(done, j); } catch (_) { /* noop */ }
    }
    return { status: r.status, text, done };
  };
  const ask = '今天下午出差刚到杭州';
  const r1 = await sseChat([{ role: 'user', content: ask }]);
  const r2 = await sseChat([{ role: 'user', content: ask }, { role: 'assistant', content: r1.text }, { role: 'user', content: '今天多少度啊？' }]);
  info('G2 真后端回复', (r2.text || '').replace(/\s+/g, ' ').slice(0, 160));
  // 🩹 E165.2：活人腔＝上一句用户刚点名杭州 ⇒ 回复不复述城市名亦算（近两轮出现即可）；服务端真数据以 sense 日志 city=杭州 wx=true 为证
  const g2City = /杭州/.test(r1.text) || /杭州/.test(r2.text);
  check('G2 真后端「出差杭州」后续问气温 ⇒ 回复含实时气温（城市见近两轮），零「连不上」类说辞、协议零外泄', g2City && hasTemp(r2.text) && !/连不上|实时气象|weather app|⟪KS164/.test(r2.text), 'city=' + g2City + ' temp=' + hasTemp(r2.text) + ' status=' + r2.status);
  await resetAccount(sess, '+free G 收尾复位');
}

/* ═══════════ 🩹 E165.2（主公军令 2026-12-09）：H 仪式独立气泡（已有对话）× 气象防复读活人腔 × 今日节日问答 ═══════════ */
const H_PROBE = `(() => {
  const rd = __RD__;
  const sh = document.querySelector('.ks-chat-sheet'); if (!sh) return null;
  const as = [...sh.querySelectorAll('.ks-chat-flow .ks-chat-assistant')];
  const first = as[0] || null; const last = as[as.length - 1] || null;
  const rb = last ? last.querySelector('[data-testid="e165-replay"]') : null;
  const cv = document.querySelector('#ks-e165-fx-canvas');
  const flow = sh.querySelector('.ks-chat-flow');
  const n = (x) => (x || '').replace(/\\s+/g, ' ').trim();
  return { n: as.length, users: sh.querySelectorAll('.ks-chat-flow .ks-chat-user').length,
    firstText: first ? n(first.innerText) : '', lastText: last ? n(last.innerText) : '',
    firstRitual: !!(first && first.classList.contains('ks-e165-ritual')), lastRitual: !!(last && last.classList.contains('ks-e165-ritual')),
    replayW: rb ? rb.getBoundingClientRect().width : 0, replayAria: rb ? rb.getAttribute('aria-label') : null,
    canvas: !!cv, cvAttr: cv ? cv.getAttribute('data-ks-e165-fx') : '', residual: document.querySelectorAll('canvas[data-ks-e165-fx]').length,
    lastInFlow: !!(last && flow) && (() => { const a = last.getBoundingClientRect(); const b = flow.getBoundingClientRect(); return a.bottom <= b.bottom + 2 && a.left >= b.left - 1 && a.right <= b.right + 1; })(),
    nMounts: (window.__e165Mounts || []).length,
    sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth };
})()`.replace('__RD__', rd);
const BANNED_WX = /降水概率|体感温度|是我没留意|没留意你|chance of rain|feels like|failed to notice|pourcentage de pluie|température ressentie|probabilidad de lluvia|sensación térmica|โอกาสฝนตก|อุณหภูมิที่รู้สึกได้|khả năng mưa|nhiệt độ cảm nhận/;
const CHECK_RE = /回来|回去|回了|到家|回家|还在|回上海|常驻|back home|still in/i;
const TEMP_RE = /(?:\d+(?:\.\d+)?|[零一二三四五六七八九十两半]+)\s*(?:℃|°C|度|°)/i; // 中文数字（「五度上下」）同样是报气温

async function sseChatAs(sess, messages, xff) {
  const r = await fetch(BASE + '/api/familiar/chat', {
    method: 'POST',
    headers: { ...authed(sess), ...(xff ? { 'X-Forwarded-For': xff } : {}) },
    body: JSON.stringify({ locale: 'zh', messages, relationMode: 'girlfriend', name: '阿胖' }),
    signal: AbortSignal.timeout(120000),
  }).catch(() => null);
  if (!r || !r.ok) return { status: r ? r.status : 0, text: '' };
  const raw = await r.text().catch(() => '');
  let text = '';
  for (const line of raw.split('\n')) {
    if (!line.startsWith('data: ')) continue;
    try { const j = JSON.parse(line.slice(6)); if (j.reset) text = ''; if (j.delta) text += j.delta; } catch (_) { /* noop */ }
  }
  return { status: r.status, text };
}

async function segH() {
  const lang = 'zh';
  const sess = await paidAs(FREE_EMAIL, lang, '+free H');
  if (!sess) { check('H0 +free 沙盒付费会话', false, 'NO-SESSION'); return; }
  ab('set', 'viewport', '1440', '900');
  // ── H1 已有 4 条历史消息的会话 ⇒ 仪式作为独立气泡追加 ──
  // 首次开舱 Mock「无仪式直回」——只取当前首语文本；若此处放行仪式，本周期会被合法记为「已绽放」，重开时去重生效（恰是要验的防线）
  openSheetAs(sess, lang, 'girlfriend', { cs: null });
  const pre = abEval(H_PROBE) || {};
  // 沙盒首付刚发生 ⇒ soul_recent_unlocked_report.unlockedAt 是「刚刚」；历史消息须晚于它，否则开舱按「当日新解锁报告第一击」合理地不复原历史
  const ua = Number(abEval("(() => { try { const v = JSON.parse(localStorage.getItem('soul_recent_unlocked_report') || 'null'); return v && v.unlockedAt ? Number(v.unlockedAt) : 0; } catch (e) { return 0; } })()")) || 0;
  info('H1 当日新解锁时刻', 'unlockedAt=' + (ua ? new Date(ua).toISOString() : '无'));
  const now = Math.max(Date.now(), ua + 10 * 60000);
  const hist = [
    { id: 'hello', sender: 'familiar', text: pre.lastText || '我在呢。', timestamp: now - 9 * 60000 },
    { id: 'h-u1', sender: 'user', text: '今天多少度啊', timestamp: now - 8 * 60000 },
    { id: 'h-a1', sender: 'familiar', text: '上海今天六到十一度，外面一直飘着小雨，湿冷得很。', timestamp: now - 7 * 60000 },
    { id: 'h-u2', sender: 'user', text: '我下午要出门一趟', timestamp: now - 6 * 60000 },
  ];
  const dk0 = new Date();
  const dk = dk0.getFullYear() + '-' + String(dk0.getMonth() + 1).padStart(2, '0') + '-' + String(dk0.getDate()).padStart(2, '0');
  const sk = 'ks_chat_session_' + SIG + '_' + dk;
  const sessObj = { chartSig: SIG, dateStr: dk, expireAt: new Date(dk + 'T23:59:59').getTime(), messages: hist, greetingMode: 'plain' };
  const seedRet = abEval("(() => { localStorage.setItem(" + asciiJs(sk) + ", JSON.stringify(" + asciiJs(sessObj) + ")); const v = JSON.parse(localStorage.getItem(" + asciiJs(sk) + ") || 'null'); return 'SEEDED:' + (v ? v.messages.length + '/' + v.chartSig + '/' + v.dateStr : 'NULL') + ' keys=' + Object.keys(localStorage).filter((k) => k.indexOf('ks_chat_session_') === 0).length; })()");
  info('H1 种子回读', String(seedRet));
  // 重开：页面水合出 4 条历史（2 条问候/回复＋2 条用户）⇒ 探针在「已有对话」的舱内发出
  abEval("(() => { localStorage.setItem('ks_e165_mock', '1'); localStorage.setItem('ks_e165_case', " + asciiJs(JSON.stringify({ ritual: { ...MOON_NEW, text: BLESS_TEXT[lang] } })) + "); return 'ARM'; })()");
  reopenSheet(lang);
  const base = abEval(H_PROBE) || {};
  if (process.env.KS_E165_DEBUG) { const dbg1 = abEval(`(() => JSON.stringify({ calls: (window.__e165Calls || []).slice(-4), ks: Object.keys(localStorage).filter((k) => k.indexOf('ks_e165') === 0).map((k) => k + '=' + String(localStorage.getItem(k)).slice(0, 60)), fam: String(localStorage.getItem('ks_familiar')).slice(0, 260), birthKeys: Object.keys(localStorage).filter((k) => /birth|ks_result|chart|ks_compat/.test(k)), fetchSrc: String(window.fetch).slice(0, 80), url: location.href, card: !!document.querySelector('[data-testid="familiar-home-card"]'), tCalls: typeof window.__e165Calls, tMounts: typeof window.__e165Mounts, tAdopt: typeof window.__ksAdopt, ss: Object.keys(sessionStorage) }))()`); info('H1 DEBUG', String(dbg1).slice(0, 1500)); }
  info('H1 开舱后舱内', 'n=' + base.n + ' users=' + base.users + ' first=' + String(base.firstText).slice(0, 40) + ' | last=' + String(base.lastText).slice(0, 40));
  check('H1a 前置：当日会话档已有 4 条历史消息（2 用户＋2 灵宠）', base.n === 2 && base.users === 2, 'n=' + base.n + ' users=' + base.users);
  const live = await waitForFn(() => { const p = abEval(H_PROBE); return p && p.n >= 3 && p.lastRitual ? p : null; }, 20000, 200);
  check('H1b 已有对话 ⇒ 新月祝福作为独立灵宠气泡追加到底部（历史 4 条原样保留、首条问候未被改写、零新增用户气泡）', !!live && live.n === 3 && live.users === 2 && live.firstText === base.firstText && live.lastText.includes(BLESS_TEXT[lang].slice(0, 8)) && live.lastInFlow, live ? 'n=' + live.n + ' users=' + live.users + ' sameFirst=' + (live.firstText === base.firstText) : 'NO-RITUAL-BUBBLE n=' + base.n);
  check('H1c 独立祝福气泡右上角 ✨ 重放图标可见（宽 >0、六语 aria 逐字）', !!live && live.replayW > 0 && live.replayAria === I18N[lang].ritual_replay_aria, live ? 'replayW=' + live.replayW + ' aria=' + live.replayAria : 'NO-BUBBLE');
  const fx = await waitForFn(() => { const p = abEval(H_PROBE); return p && p.canvas ? p : null; }, 4000, 100);
  check('H1d 银金月晕 lunar_halo 随独立气泡绽放（fixed 画布、模板名逐字）', !!fx && fx.cvAttr === 'lunar_halo', fx ? 'fx=' + fx.cvAttr : 'NO-CANVAS');
  await new Promise((r) => setTimeout(r, 700));
  abEval("(() => { const sh = document.querySelector('.ks-chat-flow'); if (sh) sh.scrollTop = sh.scrollHeight; return 'SCROLL'; })()");
  shot('e1652-H1-independent-ritual-bubble.png');
  const gone = waitFxGone();
  check('H1e 月晕播完即毁（≤6s 卸载、零残留）', gone.ok && gone.ms < 6000, gone.ok ? gone.ms + 'ms' : 'STILL-RESIDENT');
  // 重开 ⇒ 祝福与 ✨ 随会话档复原在末条气泡上（不再依赖「首条」）
  reopenSheet(lang);
  const rest = await waitForFn(() => { const p = abEval(H_PROBE); return p && p.n >= 3 ? p : null; }, 20000, 300) || {};
  await new Promise((r) => setTimeout(r, 2500));
  const rest2 = abEval(H_PROBE) || {};
  check('H1f 重开：独立祝福气泡与 ✨ 复原在末条（非首条）气泡上、零自动重放、零重复追加', rest2.n === 3 && rest2.lastRitual && !rest2.firstRitual && rest2.replayW > 0 && rest2.nMounts === 0, 'n=' + rest2.n + ' lastRitual=' + rest2.lastRitual + ' firstRitual=' + rest2.firstRitual + ' mounts=' + rest2.nMounts);
  // ── H2 真后端：气象防复读 × 活人腔（Mock 关、真 Gemini）──
  openSheetAs(sess, lang, 'girlfriend', { mock: false });
  const WXP = await import(pathToFileURL(path.join(REPO, 'web/src/lib/e164WeatherPrompt.mjs')).href);
  const conv = [{ role: 'user', content: '我今天到杭州出差' }];
  const r1 = await sseChatAs(sess, conv);
  conv.push({ role: 'assistant', content: r1.text }, { role: 'user', content: '今天多少度啊？' });
  const r2 = await sseChatAs(sess, conv);
  conv.push({ role: 'assistant', content: r2.text }, { role: 'user', content: '晚上出门还要注意什么？' });
  const r3 = await sseChatAs(sess, conv);
  info('H2 第一轮（说出差）', r1.text.replace(/\s+/g, ' ').slice(0, 120));
  info('H2 第二轮（首次报气温）', r2.text.replace(/\s+/g, ' ').slice(0, 150));
  info('H2 第三轮（再聊天气）', r3.text.replace(/\s+/g, ' ').slice(0, 150));
  const mentioned = WXP.e164RecentStyleMentions([{ role: 'assistant', content: r2.text }], lang);
  const again = WXP.e164RecentStyleMentions([{ role: 'assistant', content: r3.text }], lang);
  const sentences = r3.text.split(/[。！？!?]/).filter((x) => x.trim()).length;
  // 上一句用户刚说「到杭州出差」⇒ 活人腔不复述城市名（杭州在近两轮任一出现即可）；温度以中文数字道出（「五度上下」）同样算报气温
  const cityHit = /杭州/.test(r1.text) || /杭州/.test(r2.text);
  check('H2a 第一轮报气温：含温度（真数据；城市见近两轮）、零气象台术语、零管家腔', cityHit && TEMP_RE.test(r2.text) && !BANNED_WX.test(r2.text) && !/连不上|weather app|⟪KS164/.test(r2.text), 'city=' + cityHit + ' temp=' + TEMP_RE.test(r2.text) + ' banned=' + BANNED_WX.test(r2.text));
  check('H2b 第二轮再聊天气：不重复首轮穿搭/配色、零禁用词、≤6 句', r3.text.length > 4 && !BANNED_WX.test(r3.text) && (mentioned.length === 0 || again.length === 0) && sentences <= 6, 'mentioned=' + mentioned.length + ' again=' + again.length + (again.length ? ' → ' + again.join(' / ') : '') + ' sentences=' + sentences + ' banned=' + (r3.text.match(BANNED_WX) || [''])[0]);
  // ── H3 常规对话知道今天的节日／月相 ──
  const rit = R.e165ResolveRitual({ now: Date.now(), lang, place: PLACE[lang], birth: null });
  const q = await sseChatAs(sess, [{ role: 'user', content: '今天是什么日子啊？有什么特别的吗' }]);
  info('H3 问今天的日子', q.text.replace(/\s+/g, ' ').slice(0, 150));
  if (rit && rit.moon) check('H3 主动问「今天是什么日子」⇒ 答出当日月相仪式「' + rit.name + '」（常规对话已同步今日时间锚点）', q.text.includes(rit.name), 'expect=' + rit.name + ' hit=' + q.text.includes(rit.name));
  else check('H3 主动问「今天是什么日子」⇒ 正常作答（今日无仪式）', q.text.length > 6, q.text.slice(0, 40));
  await resetAccount(sess, '+free H 收尾复位');
}

/**
 * 🩹 H2 差旅核对＝当地自然日跨天（非满 24h）。本地专用两段式（零生产库直写）：
 *   ① 以「时钟回拨 18h」预载的本地服务进程说出差地 ⇒ active_stay.updated_at 落在昨日；
 *   ② 换回常规进程，经代理出口 IP（X-Forwarded-For 台湾地址）问气温 ⇒ 回复先报出差地气温并轻巧核对是否已回常驻城市。
 */
async function segHS() {
  const sess = await paidAs(FREE_EMAIL, 'zh', '+free HS');
  if (!sess) { check('HS.0 +free 沙盒付费会话', false, 'NO-SESSION'); return; }
  // 同城不重写 updated_at（e1641GeoMemory 仅换城/过期才落新时刻）⇒ 先切到别的城市，再说杭州，确保写入时刻＝回拨后的「昨日」
  await sseChatAs(sess, [{ role: 'user', content: '我今天到成都出差' }]);
  const r = await sseChatAs(sess, [{ role: 'user', content: '我今天到杭州出差' }]);
  info('HS 出差地写入（时钟回拨进程）', r.text.replace(/\s+/g, ' ').slice(0, 120));
  check('HS.1 时钟回拨进程内说出差地 ⇒ 请求成功（active_stay 写入昨日）', r.status === 200 && r.text.length > 4, 'status=' + r.status + ' len=' + r.text.length);
}
async function segH2() {
  const sess = await paidAs(FREE_EMAIL, 'zh', '+free H2');
  if (!sess) { check('H2.0 +free 沙盒付费会话', false, 'NO-SESSION'); return; }
  const s2 = await sseChatAs(sess, [{ role: 'user', content: '今天多少度啊？' }], '211.72.35.9');
  info('H2.1 跨自然日＋代理 IP 问气温', s2.text.replace(/\s+/g, ' ').slice(0, 160));
  check('H2.1 出差地（昨日写入）＋代理 IP 问气温：先报出差地气温，并轻巧核对是否已回常驻城市', s2.status === 200 && /杭州/.test(s2.text) && TEMP_RE.test(s2.text) && CHECK_RE.test(s2.text) && !BANNED_WX.test(s2.text), 'city=' + /杭州/.test(s2.text) + ' temp=' + TEMP_RE.test(s2.text) + ' check=' + CHECK_RE.test(s2.text) + ' banned=' + BANNED_WX.test(s2.text) + ' status=' + s2.status);
  // 同账号 6h 节流：紧接着再问一轮 ⇒ 先照常报气温、不再重复核对（逐轮追问即管家腔）
  const s3 = await sseChatAs(sess, [{ role: 'user', content: '明天呢？' }], '211.72.35.9');
  info('H2.2 同账号紧接着再问', s3.text.replace(/\s+/g, ' ').slice(0, 160));
  check('H2.2 同账号 6h 内再问 ⇒ 不重复核对（节流生效）、照常作答', s3.status === 200 && s3.text.length > 4 && !CHECK_RE.test(s3.text), 'len=' + s3.text.length + ' check=' + CHECK_RE.test(s3.text));
  await resetAccount(sess, '+free H2 收尾复位');
}

/* ═══════════ 🩹 E165.3（主公军令 2026-12-10）：I 显式城市锁死 × 返程落档 × 出行仅凭 IP 透明提示 × 非峰值日零月相 × 密函卡片 ═══════════ */
const G3 = await import(pathToFileURL(path.join(REPO, 'web/src/lib/e1653GeoFix.mjs')).href);
const OUT_I = path.join(REPO, 'dev-artifacts', 'e1653-precision-fix'); // 🩹 E165.3：本轮留存目录（不入库）
fs.mkdirSync(OUT_I, { recursive: true });
const ALT_EMAIL = process.env.KS_ALT_EMAIL || 'shanzi1800+en@gmail.com'; // 测试矩阵备用号（常驻账号零触碰）
const TW_IP = '211.72.35.9'; // 台湾代理出口 ⇒ IP 归属地员林/彰化
const TW_CITY_RE = /员林|彰化|台湾|台北|台中|南投|日月潭|溪头|清境/;
const shotI = (name) => {
  try { ab('screenshot', path.join(OUT_I, name)); console.log(`📸 ${name}`); } catch (e) { console.log(`📸 ${name} 失败: ${e.message}`); }
};
/** 只读回读测试号 paid_plans.companion_geo（REST GET；零写入） */
async function readGeoOf(sess) {
  try {
    const v = JSON.parse(fs.readFileSync(RWY_VARS, 'utf8'));
    const uid = sess && sess.user && sess.user.id;
    if (!uid || !v.SUPABASE_URL) return null;
    const url = `${v.SUPABASE_URL}/rest/v1/user_profiles?user_id=eq.${encodeURIComponent(uid)}&select=paid_plans`;
    const H = { apikey: v.SUPABASE_SERVICE_KEY, Authorization: `Bearer ${v.SUPABASE_SERVICE_KEY}` };
    let rows = null;
    const r = await fetch(url, { headers: H, signal: AbortSignal.timeout(20000) }).catch(() => null);
    if (r && r.ok) rows = await r.json().catch(() => null);
    if (!Array.isArray(rows)) {
      const args = ['-sS', '-m', '30', '-x', (process.env.KS_PROXY || 'http://127.0.0.1:4780'), '-H', `apikey: ${H.apikey}`, '-H', `Authorization: ${H.Authorization}`, url];
      rows = JSON.parse(execFileSync('curl', args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }) || '[]');
    }
    const p = (Array.isArray(rows) && rows[0] && rows[0].paid_plans) || {};
    return { geo: p.companion_geo && typeof p.companion_geo === 'object' ? p.companion_geo : null, legacy: typeof p.companion_city === 'string' ? p.companion_city : '' };
  } catch (_) { return null; }
}
const geoLive = (g, now = Date.now()) => !!g && (!!((g.geo && g.geo.home_city)) || !!g.legacy || !!(g.geo && g.geo.stay && g.geo.stay.city && Number(g.geo.stay.expires_at) > now));
/** Open-Meteo 上海今日区间（只读；取不到 ⇒ 跳过气温吻合判定） */
async function shanghaiToday() {
  const url = 'https://api.open-meteo.com/v1/forecast?latitude=31.2304&longitude=121.4737&daily=temperature_2m_min,temperature_2m_max&current=temperature_2m&timezone=Asia/Shanghai&forecast_days=1';
  try {
    let j = null;
    const r = await fetch(url, { signal: AbortSignal.timeout(20000) }).catch(() => null);
    if (r && r.ok) j = await r.json().catch(() => null);
    if (!j || !j.daily) j = JSON.parse(execFileSync('curl', ['-sS', '-m', '25', '-x', (process.env.KS_PROXY || 'http://127.0.0.1:4780'), url], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }) || 'null');
    const d = j && j.daily;
    const min = d && Array.isArray(d.temperature_2m_min) ? d.temperature_2m_min[0] : null;
    const max = d && Array.isArray(d.temperature_2m_max) ? d.temperature_2m_max[0] : null;
    return Number.isFinite(min) && Number.isFinite(max) ? { min, max, cur: j.current && j.current.temperature } : null;
  } catch (_) { return null; }
}
/** 真页等末条助手气泡稳定（n ≥ baseN+1 且文本连续三次一致） */
async function waitTurnI(baseN, ms = 90000) {
  const t0 = Date.now(); let last = ''; let stable = 0;
  while (Date.now() - t0 < ms) {
    let p = null;
    try { p = abEval(H_PROBE); } catch (_) { /* noop */ }
    if (p && p.n >= baseN + 1 && p.lastText && p.lastText === last) { stable += 1; if (stable >= 3) return p; } else stable = 0;
    last = p ? p.lastText : '';
    sleep(500);
  }
  return null;
}
const lastBadge = () => abEval(`(() => { const as = [...document.querySelectorAll('.ks-chat-sheet .ks-chat-flow .ks-chat-assistant')]; const l = as[as.length - 1]; return l ? !!l.querySelector('[data-testid="astral-memory-badge"]') : null; })()`);
/** 密函卡片几何探针（矩形/溢出/重叠/省略号/弹性收缩） */
const I_PROBE = `(() => {
  const rd = __RD__;
  const sh = document.querySelector('.ks-chat-sheet'); if (!sh) return { sheet: false };
  const slot = sh.querySelector('[data-testid="amulet-scribe-slot"]'); if (!slot) return { sheet: true, has: false };
  const g = (t) => slot.querySelector('[data-testid="' + t + '"]');
  const el = (e) => { if (!e) return null; const b = e.getBoundingClientRect(); const cs = getComputedStyle(e); return Object.assign(rd(b), { sw: e.scrollWidth, cw: e.clientWidth, sh: e.scrollHeight, ch: e.clientHeight, text: (e.innerText || '').trim(), tt: cs.textOverflow, fs: cs.fontSize, ws: cs.whiteSpace }); };
  const title = el(g('amulet-slot-title')), sub = el(g('amulet-slot-subtitle')), btn = el(g('amulet-slot-open')), tim = el(g('amulet-slot-timing')), tar = el(g('amulet-slot-tarot'));
  const ov = (a, b) => !!(a && b && a.l < b.r - 0.5 && b.l < a.r - 0.5 && a.t < b.b - 0.5 && b.t < a.b - 0.5);
  const hOvf = (e) => !!e && e.sw > e.cw + 1; // 横向截断
  const vClamp = (e) => !!e && e.sh > e.ch + 1; // 纵向裁切（省略号/行夹）
  const sheet = rd(sh.getBoundingClientRect());
  const card = rd(slot.getBoundingClientRect());
  const flow = sh.querySelector('.ks-chat-flow');
  return { sheet: true, has: true, sheetRect: sheet, card,
    inSheet: card.l >= sheet.l - 0.5 && card.r <= sheet.r + 0.5, inVp: card.l >= -0.5 && card.r <= innerWidth + 0.5,
    title, sub, btn, tim, tar,
    ovTitleBtn: ov(title, btn), ovTitleSub: ov(title, sub), ovTitleTim: ov(title, tim), ovSubBtn: ov(sub, btn), ovTimBtn: ov(tim, btn), ovTarotText: ov(tar, title) || ov(tar, sub) || ov(tar, btn),
    hOvf: hOvf(title) || hOvf(sub) || hOvf(btn) || hOvf(tim), vClamp: vClamp(title) || vClamp(sub) || vClamp(btn),
    ellipsis: [title, sub, btn, tim].some((e) => e && e.tt === 'ellipsis'),
    tarotW: tar ? tar.w : 0, tarotShrink: g('amulet-slot-tarot') ? getComputedStyle(g('amulet-slot-tarot')).flexShrink : '',
    sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth,
    flowSw: flow ? flow.scrollWidth : 0, flowCw: flow ? flow.clientWidth : 0 };
})()`.replace('__RD__', rd);
/** 真值表密函四键（六语；自 metaphysicsTruthTable.ts 文本解析——与页面同源） */
function moonDict(key) {
  const src = fs.readFileSync(path.join(REPO, 'web/src/i18n/metaphysicsTruthTable.ts'), 'utf8');
  const m = new RegExp(key + ':\\s*\\{([^}]*)\\}').exec(src);
  const out = {};
  if (m) { const re = /\b(zh|en|fr|es|th|vi):\s*'((?:[^'\\]|\\.)*)'/g; let x; while ((x = re.exec(m[1]))) out[x[1]] = x[2].replace(/\\'/g, "'"); }
  return out;
}
const MOON_DICT = { title: moonDict('moon_letter_title'), cta: moonDict('moon_letter_cta'), timing: moonDict('moon_letter_timing_label'), subtitle: moonDict('moon_letter_subtitle') };

async function segI() {
  const logPath = process.env.KS_SERVER_LOG || '/tmp/e1652-server.log';
  const logSize = () => { try { return fs.statSync(logPath).size; } catch (_) { return 0; } };
  const logSince = (off) => { try { return fs.readFileSync(logPath).subarray(off).toString('utf8'); } catch (_) { return ''; } }; // 按字节偏移切（服务端日志含多字节中文）
  const flat = (s) => String(s || '').replace(/\s+/g, ' ');
  if (process.env.KS_I5_ONLY) { await segI5(); return; } // 调试捷径：仅跑密函卡片矩阵
  let off = logSize();
  // ── I3 出行推荐仅凭 IP（home 与 stay 双空）⇒ 必带网络定位透明提示 ──
  // 顺序纪律：本段须先于任何写 home/stay 的轮次；+free 若已有常驻城 ⇒ 改用测试矩阵备用号（常驻账号零触碰）
  let acct = FREE_EMAIL;
  let sess = await paidAs(acct, 'zh', '+free I');
  let g0 = sess ? await readGeoOf(sess) : null;
  let empty0 = !geoLive(g0);
  if (sess && !empty0) { // +free 已有常驻城/在途城 ⇒ 改看测试矩阵备用号（常驻账号零触碰）
    const alt = await paidAs(ALT_EMAIL, 'zh', '+en I');
    const ga = alt ? await readGeoOf(alt) : null;
    if (!geoLive(ga)) { acct = ALT_EMAIL; sess = alt; g0 = ga; empty0 = true; }
    else await resetAccount(alt, '+en I 复位');
  }
  if (!sess) { check('I0 沙盒付费会话', false, 'NO-SESSION'); return; }
  const geoDesc = (g) => 'home=' + (g && g.geo && g.geo.home_city || '-') + ' stay=' + (g && g.geo && g.geo.stay && g.geo.stay.city || '-') + ' legacy=' + (g ? g.legacy || '-' : '?');
  info('I3 起始地理档（' + acct + '）', geoDesc(g0));
  if (empty0) {
    const t1 = await sseChatAs(sess, [{ role: 'user', content: '周末想去周边自驾游，有什么线路推荐' }], TW_IP);
    info('I3 双空＋台湾 IP 自驾', flat(t1.text).slice(0, 170));
    check('I3 前置：home 与 stay 双空', true, geoDesc(g0));
    check('I3 双空＋台湾代理 IP 问自驾 ⇒ 以角色口吻点出网络定位并给换城入口（e1653HasProxyHint）', t1.status === 200 && t1.text.length > 10 && G3.e1653HasProxyHint(t1.text, 'zh'), 'status=' + t1.status + ' hint=' + G3.e1653HasProxyHint(t1.text, 'zh') + ' retry=' + /travel-ip/.test(logSince(off)));
    check('I3 仅凭 IP 作答不落档（仍双空）', !geoLive(await readGeoOf(sess)), geoDesc(await readGeoOf(sess)));
  } else {
    // ⏭️ 两个测试号均已有常驻城/在途城（在途城 48h 软时效内）⇒ 本轮无从构造双空态；不伪造红绿，明示跳过
    info('I3', '⏭️ 跳过：+free 与备用测试号均非双空（' + geoDesc(g0) + '；返程落档会持久写入常驻城，在途城 48h 后方恢复双空）。首轮流水见 dev-artifacts/e1653-precision-fix/ 首轮报告。');
    console.log('⏭️ I3 双空＋台湾 IP 自驾透明提示 —— 本轮跳过（无可用双空测试号）');
  }
  const gAfterI3 = await readGeoOf(sess);
  // ── I1 显式城市：问句点名上海 ⇒ 直接查上海，绝不拿 IP 气温张冠李戴，零代理反问 ──
  const gBeforeWx = await readGeoOf(sess);
  off = logSize();
  const w1 = await sseChatAs(sess, [{ role: 'user', content: '今天上海多少度啊' }], TW_IP);
  const nums = [...w1.text.matchAll(/(-?\d+(?:\.\d+)?)\s*(?:℃|°C|度|°)/g)].map((m) => Number(m[1]));
  // 中文数字气温（「四度到八度」）折算后同样纳入吻合判定
  const zhNum = (u) => { let t = u.replace(/零/g, ''); if (/^[一二三四五六七八九]?十[一二三四五六七八九]?$/.test(t)) { const m = /^([一二三四五六七八九])?十([一二三四五六七八九])?$/.exec(t); return (m[1] ? '一二三四五六七八九'.indexOf(m[1]) + 1 : 1) * 10 + (m[2] ? '一二三四五六七八九'.indexOf(m[2]) + 1 : 0); } if (t === '两') return 2; const i = '一二三四五六七八九'.indexOf(t); return i >= 0 ? i + 1 : NaN; };
  for (const m of w1.text.matchAll(/(负)?([零一二三四五六七八九十两]+)\s*度/g)) { const n = zhNum(m[2]); if (Number.isFinite(n)) nums.push(m[1] ? -n : n); }
  info('I1 显式城市（台湾 IP）', flat(w1.text).slice(0, 170));
  check('I1a 台湾代理 IP 下问「今天上海多少度啊」⇒ 回复含上海与气温、零员林/彰化/台湾', w1.status === 200 && /上海/.test(w1.text) && TEMP_RE.test(w1.text) && !TW_CITY_RE.test(w1.text), 'status=' + w1.status + ' city=' + /上海/.test(w1.text) + ' temp=' + TEMP_RE.test(w1.text) + ' tw=' + (w1.text.match(TW_CITY_RE) || [''])[0]);
  check('I1b 显式城市时零「挂了代理/实际不在」反问、零气象台术语', !G3.e1653HasProxyHint(w1.text, 'zh') && !BANNED_WX.test(w1.text), 'hint=' + G3.e1653HasProxyHint(w1.text, 'zh') + ' banned=' + (w1.text.match(BANNED_WX) || [''])[0]);
  const log1 = logSince(off);
  check('I1c 服务端走显式城市通道（日志 [E165.3] explicit city=上海）', /\[E165\.3\] explicit city=上海/.test(log1), (log1.match(/\[E165\.3\][^\n]*/) || ['NO-LOG'])[0].slice(0, 90));
  const om = await shanghaiToday();
  if (om && nums.length) check(`I1d 气温与 Open-Meteo 上海今日区间吻合（${om.min}~${om.max}℃；回复 ${nums.join('/')}）`, nums.every((n) => n >= om.min - 3.5 && n <= om.max + 3.5), 'open-meteo=' + om.min + '~' + om.max);
  else info('I1d 气温吻合判定', '跳过（Open-Meteo 不可达或回复无阿拉伯数字气温）');
  const g1b = await readGeoOf(sess);
  check('I1e 显式城市仅本轮有效（home/stay 持久档逐字不变）', !!(g1b && gBeforeWx) && JSON.stringify(g1b.geo) === JSON.stringify(gBeforeWx.geo), 'before=' + JSON.stringify(gBeforeWx && gBeforeWx.geo) + ' after=' + JSON.stringify(g1b && g1b.geo));
  // ── I1f/g 真页：纯天气轮不渲染「✨ 已关联本命星盘」徽章，且不消耗（后续非天气轮照常出现） ──
  openSheetAs(sess, 'zh', 'girlfriend', { mock: false });
  abEval(`(() => { localStorage.setItem('soul_recent_unlocked_report', JSON.stringify({ category: 'love', tier: 'core', title: '缘分详盘', keyAspects: { aspect: '沟通' }, unlockedAt: Date.now() - 26 * 3600000 })); return 'SEEDED'; })()`);
  reopenSheet('zh');
  await new Promise((r) => setTimeout(r, 2500));
  let base = abEval(H_PROBE) || {};
  const st1 = sendTurn('今天上海多少度啊');
  let p1 = await waitTurnI(base.n || 0);
  let badge1 = lastBadge();
  info('I1f 真页纯天气轮', st1 + ' n=' + (p1 ? p1.n : '?') + ' badge=' + badge1 + ' | ' + (p1 ? p1.lastText.slice(0, 90) : 'TIMEOUT'));
  if (!p1 && st1 === 'SENT') { badge1 = lastBadge(); }
  abEval("(() => { const f = document.querySelector('.ks-chat-flow'); if (f) f.scrollTop = f.scrollHeight; return 'S'; })()");
  shotI('e1653-I1-weather-no-badge-1440x900.png');
  check('I1f 真页纯天气轮（已解锁报告在场）⇒ 本轮气泡零「已关联本命星盘」徽章', st1 === 'SENT' && badge1 === false, 'badge=' + badge1);
  base = abEval(H_PROBE) || {};
  const st2 = sendTurn('我今天有点累，想跟你说说话');
  const p2 = await waitTurnI(base.n || 0);
  const badge2 = lastBadge();
  info('I1g 真页非天气轮', st2 + ' n=' + (p2 ? p2.n : '?') + ' badge=' + badge2);
  abEval("(() => { const f = document.querySelector('.ks-chat-flow'); if (f) f.scrollTop = f.scrollHeight; return 'S'; })()");
  shotI('e1653-I1-nonweather-badge-1440x900.png');
  check('I1g 紧接着的非天气轮 ⇒ 徽章照常出现（天气轮未消耗）', st2 === 'SENT' && badge2 === true, 'badge=' + badge2);
  // ── I4 非峰值日问「今天是什么日子」⇒ 零月相节点 ──
  const rit = R.e165ResolveRitual({ now: Date.now(), lang: 'zh', place: PLACE.zh, birth: null });
  const d1 = await sseChatAs(sess, [{ role: 'user', content: '今天是什么日子' }]);
  info('I4 问今天的日子', flat(d1.text).slice(0, 170));
  if (rit && rit.moon) check('I4 峰值日 ⇒ 答出当日月相仪式「' + rit.name + '」', d1.text.includes(rit.name), 'expect=' + rit.name);
  else check('I4 非峰值日问「今天是什么日子」⇒ 零「新月/满月」（月相仅随仪式峰值当地日注入）', d1.status === 200 && d1.text.length > 4 && !/新月|满月|上弦|下弦|月相/.test(d1.text), 'hit=' + (d1.text.match(/新月|满月|上弦|下弦|月相/) || [''])[0]);
  // ── I2 返程落档：出差 → 回上海 ⇒ home_city=上海 且 stay 清空 ⇒ 台湾 IP 问自驾仍围绕上海 ──
  off = logSize();
  const s1 = await sseChatAs(sess, [{ role: 'user', content: '我今天到杭州出差' }]);
  const s2 = await sseChatAs(sess, [{ role: 'user', content: s1.text }, { role: 'user', content: '我已经回到上海了' }]);
  const g2 = await readGeoOf(sess);
  info('I2 返程落档', 'home=' + (g2 && g2.geo && g2.geo.home_city || '-') + ' stay=' + (g2 && g2.geo && g2.geo.stay && g2.geo.stay.city || '-'));
  check('I2a 「我已经回到上海了」⇒ 清空 active_stay 并把上海持久化写入 home_city', s1.status === 200 && s2.status === 200 && !!g2 && g2.geo && g2.geo.home_city === '上海' && !g2.geo.stay, 'home=' + (g2 && g2.geo && g2.geo.home_city || '-') + ' stay=' + (g2 && g2.geo && g2.geo.stay && g2.geo.stay.city || '-') + ' log=' + /\[E164\.1\] geo save home=上海/.test(logSince(off)));
  const t2 = await sseChatAs(sess, [{ role: 'user', content: '周末想去周边自驾游，有什么线路推荐' }], TW_IP);
  info('I2b 返程后台湾 IP 问自驾', flat(t2.text).slice(0, 170));
  check('I2b 返程后台湾代理 IP 问自驾 ⇒ 围绕常驻城上海作答、零员林/日月潭', t2.status === 200 && /上海/.test(t2.text) && !TW_CITY_RE.test(t2.text), 'status=' + t2.status + ' city=' + /上海/.test(t2.text) + ' tw=' + (t2.text.match(TW_CITY_RE) || [''])[0]);
  await resetAccount(sess, acct + ' I 收尾复位');
  await segI5();
}

async function segI5() {
  // ── I5 密函卡片：六语 × 双视口 × Sophia（girlfriend）/Milo（boyfriend） ──
  for (const lang of LANGS) {
    const D = MOON_DICT;
    if (!D.title[lang]) { check(`I5 ${lang} 真值表密函四键`, false, 'DICT-MISSING'); continue; }
    const s5 = await paidAs(FREE_EMAIL, lang, `+free I5-${lang}`);
    if (!s5) { check(`I5.0 ${lang} 沙盒付费会话`, false, 'NO-SESSION'); continue; }
    for (const mode of ['girlfriend', 'boyfriend']) {
      const who = mode === 'girlfriend' ? 'Sophia' : 'Milo';
      ab('open', `${BASE}/?lang=${lang}`); waitLanding();
      abEval("(() => { ['soul_recent_unlocked_report', 'ks_active_mood'].forEach((k) => localStorage.removeItem(k)); Object.keys(localStorage).forEach((k) => { if (k.indexOf('ks_chat_session_') === 0) localStorage.removeItem(k); }); return 'CLEAN'; })()"); // 连同当日会话档一并清（逐角色实拍干净） // 清上一段残留（报告首击气泡会使密函绑定的气泡不再是末条）
      openSheetAs(s5, lang, mode, { cs: null });
      ab('set', 'viewport', '1440', '900');
      const nb = (abEval(H_PROBE) || {}).n || 0;
      const st = sendTurn('最近和女朋友吵架了'); // 触发器为 zh 关键词正则（六语页面同一触发器）
      const got = await waitForFn(() => { const x = abEval(I_PROBE); return x && x.has ? x : null; }, 20000, 400);
      if (!got) {
        let dbg = '';
        if (process.env.KS_E165_DEBUG) { try { dbg += ' PROBE=' + String(abEval(I_PROBE)).slice(0, 200); } catch (eDBG) { dbg += ' PROBE_ERR=' + String((eDBG && (eDBG.stdout || eDBG.message)) || eDBG).slice(0, 300); } }
        if (process.env.KS_E165_DEBUG) dbg += ' FLOW=' + String(abEval(`(() => { const out = []; for (const e of document.querySelectorAll('.ks-chat-sheet .ks-chat-flow > *')) { out.push(String(e.className || e.tagName) + '#' + String(e.getAttribute('data-testid') || '') + ':' + String(e.innerText || '').replace(/\\s+/g, ' ').slice(0, 24)); } return out.join(' || '); })()`)).slice(0, 700);
        check(`I5 ${lang} ${who} 密函插槽渲染`, false, st + ' n=' + nb + (dbg ? ' flow=' + dbg : ''));
        continue;
      }
      await new Promise((r) => setTimeout(r, 600));
      for (const [vw, vh, tag] of VIEWPORTS) {
        ab('set', 'viewport', String(vw), String(vh));
        await new Promise((r) => setTimeout(r, 500));
        abEval("(() => { const e = document.querySelector('[data-testid=\"amulet-scribe-slot\"]'); if (e) e.scrollIntoView({ block: 'center', inline: 'nearest' }); return 'S'; })()");
        const p = abEval(I_PROBE) || {};
        const titleOk = p.title && p.title.text.includes(D.title[lang]);
        const subOk = p.sub && p.sub.text === D.subtitle[lang];
        const ctaOk = p.btn && p.btn.text === D.cta[lang];
        const timOk = p.tim && p.tim.text.includes(D.timing[lang]);
        const noEll = p.ellipsis === false && p.hOvf === false && p.vClamp === false;
        const noOv = !p.ovTitleBtn && !p.ovTitleSub && !p.ovTitleTim && !p.ovSubBtn && !p.ovTimBtn && !p.ovTarotText;
        const zhPure = lang !== 'zh' || ![p.title, p.sub, p.btn, p.tim].some((e) => e && /[A-Za-z]/.test(e.text));
        const ok = !!p.has && titleOk && subOk && ctaOk && timOk && noEll && noOv && p.inSheet && p.inVp && p.sw <= p.cw + 1 && p.flowSw <= p.flowCw + 1 && p.tarotW >= 48 && p.tarotW <= 52 && p.tarotShrink === '0' && zhPure;
        check(`I5 ${lang} ${who} ${vw}×${vh} 密函卡片：标题/副标题/按钮/吉时逐字·零省略号·零截断·零重叠·零横向溢出·塔罗锁 50px`, ok, `title=${titleOk} sub=${subOk} cta=${ctaOk} tim=${timOk} noEll=${noEll} noOv=${noOv} in=${p.inSheet}/${p.inVp} sw=${p.sw}/${p.cw} flow=${p.flowSw}/${p.flowCw} tarot=${p.tarotW}/${p.tarotShrink} card=${p.card ? Math.round(p.card.w) : '?'}x${p.card ? Math.round(p.card.h) : '?'} btnW=${p.btn ? Math.round(p.btn.w) : '?'} subH=${p.sub ? Math.round(p.sub.h) : '?'}`);
        shotI(`e1653-I5-${lang}-${mode}-${vw}x${vh}.png`);
      }
    }
    await resetAccount(s5, `+free I5-${lang} 收尾复位`);
  }
}

/* ── 主流程 ── */
if (IS_PROD) console.log('⛔ 产线不跑 E165 真页验收（会话/付费/对话均属写操作；产线只做 /api/health 双证）');
else {
  console.log('仪式对象：' + LANGS.map((l) => `${l}=${FEST[l] ? `${FEST[l].key}/${FEST[l].fx}` : '∅'}`).join(' '));
  try {
    ab('open', 'about:blank'); ab('close');
    ab('open', `${BASE}/?lang=zh`);
    waitLanding();
    if (SEG.includes('A')) { console.log('\n━━━ A · 本地真页 Mock（仪式绽放／粒子／重放／回礼幂等／心愿静默／去按钮／签卡） ━━━'); await segA(); }
    if (SEG.includes('B')) { console.log('\n━━━ B · 本地真后端 · 真探针往返（被动旁听） ━━━'); await segB(); }
    if (SEG.includes('C')) { console.log('\n━━━ C · 六语 × 双视口 × 两大场景布局 ━━━'); await segC(); }
    if (SEG.includes('D')) { console.log('\n━━━ 🩹 D · E165.1 静默仪式探测（零幽灵气泡／新月月晕／失败静默） ━━━'); await segD(); clearFlags(); }
    if (SEG.includes('E')) { console.log('\n━━━ 🩹 E · E165.1 双胶囊左对齐矩阵 ━━━'); await segE(); }
    if (SEG.includes('F')) { console.log('\n━━━ 🩹 F · E165.1 灵宠永久锁全链 ━━━'); await segF(); }
    if (SEG.includes('G')) { console.log('\n━━━ 🩹 G · E165.1 气象实测 ━━━'); await segG(); }
    if (SEG.includes('H')) { console.log('\n━━━ 🩹 H · E165.2 仪式独立气泡 × 气象防复读 × 今日节日问答 ━━━'); await segH(); }
    if (SEG.includes('HS')) { console.log('\n━━━ 🩹 HS · E165.2 差旅核对第①阶段（须跑在时钟回拨 18h 的本地进程上） ━━━'); await segHS(); }
    if (SEG.includes('H2')) { console.log('\n━━━ 🩹 H2 · E165.2 差旅自然日核对（时钟回拨本地进程写入出差地） ━━━'); await segH2(); }
    if (SEG.includes('I')) { console.log('\n━━━ 🩹 I · E165.3 显式城市锁死 × 返程落档 × 出行仅凭 IP 透明提示 × 非峰值日零月相 × 密函卡片 ━━━'); await segI(); }
  } catch (e) {
    check('验收脚本异常中止', false, String((e && (e.stderr || e.stdout)) || (e && e.message) || e).replace(/\s+/g, ' ').slice(0, 700));
  } finally {
    try { ab('set', 'viewport', '1440', '900'); } catch (_) { /* noop */ }
    if (!process.env.KS_E165_KEEP) { try { ab('close', '--all'); } catch (_) { /* noop */ } }
  }
}
const failed = results.filter((r) => !r.ok);
fs.writeFileSync(path.join(OUT, 'verify-report.json'), JSON.stringify({ base: BASE, at: new Date().toISOString(), pass: results.length - failed.length, fail: failed.length, results }, null, 2));
console.log(`\n🏁 E165 真页验收（含 E165.1 增补）：${results.length - failed.length}/${results.length} 通过${failed.length ? `；红项 ${failed.length}` : ''}`);
process.exit(failed.length ? 1 : 0);
