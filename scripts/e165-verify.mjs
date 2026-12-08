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
 */
import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import fs from 'node:fs';

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(REPO, 'dev-artifacts', 'e165-ritual-engine');
fs.mkdirSync(OUT, { recursive: true });
const AB_BIN = process.env.KS_AB_BIN || '/Users/apple/.workbuddy/binaries/node/workspace/node_modules/.bin';
const BASE = (process.env.KS_BASE || 'http://127.0.0.1:4181').replace(/\/$/, '');
const IS_PROD = /kindredsouls\.online/.test(BASE);
const SEG = (process.env.KS_E165_SEG || (IS_PROD ? '' : 'A,B,C')).split(',').map((s) => s.trim()).filter(Boolean);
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

let AB_SESSION = `kse165-${process.pid}-${Date.now().toString(36)}`;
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
        if (!CS) return sse([{ done: true, chars: 0, model: 'ritual-probe', ritual: null }]);
        const text = CS.text || TEXT[lang] || TEXT.zh;
        return sse([...deltas(text), { done: true, chars: text.length, model: 'mock', intent: 'esoteric_guidance', routes: [], roadbooks: [], city: null, ritual: CS.ritual }]);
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
  const sc = await waitForFn(() => { const p = abEval(E165_PROBE); return p && p.ritualCls && p.cta ? p : null; }, 15000);
  check('A11 生日太阳回归：气泡下唯一暗金签卡入口（文案逐字＝「' + I18N.zh.ritual_solar_card_cta + '」、overflow-wrap:anywhere、在舱内不破框）', !!sc && sc.ctaCount === 1 && sc.cta.text === I18N.zh.ritual_solar_card_cta && sc.cta.ws === 'anywhere' && sc.ctaIn && sc.bubbleOvf <= 1 && sc.sw <= sc.cw + 1, sc ? `text=${sc.cta.text} ws=${sc.cta.ws} ovf=${sc.bubbleOvf}` : 'NO-CTA');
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
    const second = await waitForFn(() => { const a = abEval(`(() => (window.__e165Real || []).map((r) => ({ probe: r.probe, frames: r.frames })))()`); return a && a[1] && a[1].frames ? a[1] : null; }, 30000, 600);
    check('B1c 周期去重：同周期再次探针 ⇒ 零模型帧直回 ritual:null', !!(second && second.frames.length === 1 && second.frames[0].ritual === null && !second.frames.some((f) => f.delta)), second ? `frames=${second.frames.length}` : 'NO-SECOND-PROBE');
  } else {
    check('B1b 当日无仪式 ⇒ 零模型帧直回：仅 1 帧、model=ritual-probe、ritual=null、零 delta', fr.length === 1 && done.model === 'ritual-probe' && done.ritual === null && deltas === 0, `frames=${fr.length} model=${done && done.model} deltas=${deltas}`);
    check('B1c 零模型帧直回（本机含感知网络段等待，<45s）', rec.ms < 45000, `${rec.ms}ms`);
  }
  const p = await waitForFn(() => { const x = abEval(E165_PROBE); return x && x.firstText ? x : null; }, 15000);
  check('B2 无仪式 ⇒ 静态问候原样复原（零仪式气泡、零画布、零签卡入口）、双核心胶囊不变', !!p && !p.ritualCls && p.nMounts === 0 && p.ctaCount === 0 && p.pills.length === 2, p ? `text=${p.firstText.slice(0, 24)} mounts=${p.nMounts}` : 'NO-HELLO');
  shot('e165-B2-probe-none.png');
  const helloBefore = p ? p.firstText : '';
  reopenSheet('zh');
  const p2 = await waitForFn(() => { const x = abEval(E165_PROBE); return x && x.firstText ? x : null; }, 15000);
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
  } catch (e) {
    check('验收脚本异常中止', false, String((e && (e.stderr || e.stdout)) || (e && e.message) || e).replace(/\s+/g, ' ').slice(0, 700));
  } finally {
    try { ab('set', 'viewport', '1440', '900'); } catch (_) { /* noop */ }
    if (!process.env.KS_E165_KEEP) { try { ab('close', '--all'); } catch (_) { /* noop */ } }
  }
}
const failed = results.filter((r) => !r.ok);
fs.writeFileSync(path.join(OUT, 'verify-report.json'), JSON.stringify({ base: BASE, at: new Date().toISOString(), pass: results.length - failed.length, fail: failed.length, results }, null, 2));
console.log(`\n🏁 E165 真页验收：${results.length - failed.length}/${results.length} 通过${failed.length ? `；红项 ${failed.length}` : ''}`);
process.exit(failed.length ? 1 : 0);
