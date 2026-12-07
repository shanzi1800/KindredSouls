/**
 * scripts/e164-verify.mjs —— 🐾 E164（主公军令 2026-12-07）【灵宠「活人感」与高频留存升级】真页验收
 *   助手区沿 e1635 / e1638-verify（agent-browser 封装 / 测试会话铸造 / 复位 / 灵宠开舱）。
 *   A · 本地真页 · 浏览器层拦截 Mock：页内 init script 接管 window.fetch 对 /api/familiar/chat 回放脚本化 SSE
 *       （含协议尾行与 done 帧契约）⇒ 两段式路书（首轮提案胶囊·零路书卡 → 点第 2 条 ⇒ 路书卡严格匹配）×
 *       意图徽章（问气温不挂 / 情绪倾诉才挂）× 常驻地写入；390×844 确认胶囊不破框。
 *   B · 本地真后端 · 真 Gemini 链路（仅打本机服务；x-forwarded-for 伪造公网 IP 验 IP 地理×气象）：
 *       问气温 ⇒ intent=practical_daily ＋ 回复含城市与气温 ＋ 零拒答；告知城市 ⇒ done.city 落常驻地；
 *       多方案 ⇒ routes≥2 且 roadbooks=0；点选 ⇒ roadbooks=1 且匹配。
 *   C · 多视口六语布局：6 语 × 晨(08)/日(14)/夜(22) × 1440×900 / 390×844 ⇒ 胶囊栏 3 颗单行横滚、
 *       零页面横向溢出、胶囊文案逐字＝军令字典；Milo / Sophia 锚位零回归。
 *   运行：KS_BASE=http://127.0.0.1:4181 node scripts/e164-verify.mjs（KS_E164_SEG=A,B,C；KS_E164_LANGS=zh,en,fr,es,th,vi）
 *   纪律：只动专用测试号 +free（本地；每语段首复位、收尾复位）；产线不跑（禁写生产库）；零表结构变更。
 */
import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import fs from 'node:fs';

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(REPO, 'dev-artifacts', 'e164-companion-intelligence');
fs.mkdirSync(OUT, { recursive: true });
const AB_BIN = process.env.KS_AB_BIN || '/Users/apple/.workbuddy/binaries/node/workspace/node_modules/.bin';
const BASE = (process.env.KS_BASE || 'http://127.0.0.1:4181').replace(/\/$/, '');
const IS_PROD = /kindredsouls\.online/.test(BASE);
const SEG = (process.env.KS_E164_SEG || (IS_PROD ? '' : 'A,B,C')).split(',').map((s) => s.trim()).filter(Boolean);
const LANGS = (process.env.KS_E164_LANGS || 'zh,en,fr,es,th,vi').split(',').map((s) => s.trim()).filter(Boolean);
const C = await import(pathToFileURL(path.join(REPO, 'web/src/lib/e164CompanionIntellect.mjs')).href);
// 🆕 E164.1：睿智内核 / 双层地理记忆 / 活体画像纯核（断言真源）＋ 双核心胶囊六语权威文案
const WI = await import(pathToFileURL(path.join(REPO, 'web/src/lib/e1641WisdomPrompt.mjs')).href);
const OUT1641 = path.join(REPO, 'dev-artifacts', 'e1641-wisdom-memory');
fs.mkdirSync(OUT1641, { recursive: true });
const CORE_PILLS = Object.fromEntries(['zh', 'en', 'fr', 'es', 'th', 'vi'].map((l) => [l, JSON.parse(fs.readFileSync(path.join(REPO, 'web/src/i18n/locales', l + '.json'), 'utf8')).familiar]));
const TW_IP = process.env.KS_E1641_PROXY_IP || '168.95.1.1'; // 模拟代理出口（中国台湾家网段）
const INIT_FILE = path.join(OUT, '_init.js');
const FREE_EMAIL = process.env.KS_FREE_EMAIL || 'shanzi1800+free@gmail.com';
const SIG = '1990-06-15|12:00|30.57|104.06|Asia/Shanghai';
const PET_NAME = { zh: '阿胖', en: 'Luna', fr: 'Lune', es: 'Luna', th: 'มะลิ', vi: 'Ngọc' };
const SLOTS = [[14, 'day']]; // 🆕 E164.1：双核心胶囊与时段无关 ⇒ 单时段复跑
const VIEWPORTS = [[1440, 900, 'desktop'], [390, 844, 'mobile']];
const ASK = {
  multi: { zh: '推荐 2 条周末周边自驾线路', en: 'Recommend 2 weekend road trip routes', fr: 'Recommande 2 itinéraires pour le week-end', es: 'Recomienda 2 rutas para el fin de semana', th: 'แนะนำเส้นทาง 2 เส้นสำหรับสุดสัปดาห์', vi: 'Gợi ý 2 tuyến phượt cuối tuần' },
  weather: { zh: '今天多少度啊？', en: 'What is the temperature today?', fr: 'Quelle température fait-il aujourd’hui ?', es: '¿Qué temperatura hace hoy?', th: 'วันนี้กี่องศา', vi: 'Hôm nay bao nhiêu độ?' },
  emotion: { zh: '我今天特别难过，想哭', en: 'I am feeling very sad today, I want to cry', fr: 'Je suis très triste aujourd’hui, j’ai envie de pleurer', es: 'Hoy estoy muy triste, quiero llorar', th: 'วันนี้ฉันเศร้ามากอยากร้องไห้', vi: 'Hôm nay tôi rất buồn, muốn khóc' },
};
const ROUTES = { zh: ['莫干山吸氧线', '太湖环岛线'], en: ['Moganshan Oxygen Loop', 'Taihu Lakeside Drive'], fr: ['Boucle de Moganshan', 'Route du lac Taihu'], es: ['Ruta Moganshan', 'Paseo Taihu'], th: ['เส้นทางโมกานซาน', 'เส้นทางทะเลสาบไถ่หู'], vi: ['Vòng Moganshan', 'Lộ trình Thái Hồ'] };

let AB_SESSION = `kse164-${process.pid}-${Date.now().toString(36)}`;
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
function waitForFn(fn, ms = 15000, step = 500) {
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

/* ── 会话铸造 / 权益（沿 e1635 / e1638-verify；仅专用测试号） ── */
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
/** 测试号 paid_plans 只读核验（service key 走本机 /tmp 变量文件；仅 +free 专用测试号；读为主，写仅用于还原测试初态） */
function sbUsers(userId, method = 'GET', patch = null) {
  const v = JSON.parse(fs.readFileSync(RWY_VARS, 'utf8'));
  const args = ['-sS', '-m', '30', '-x', (process.env.KS_PROXY || 'http://127.0.0.1:4780'), '-X', method,
    '-H', `apikey: ${v.SUPABASE_SERVICE_KEY}`, '-H', `Authorization: Bearer ${v.SUPABASE_SERVICE_KEY}`, '-H', 'Content-Type: application/json', '-H', 'Prefer: return=representation',
    `${v.SUPABASE_URL}/rest/v1/user_profiles?user_id=eq.${encodeURIComponent(userId)}&select=paid_plans`];
  if (patch) args.splice(args.length - 1, 0, '--data', JSON.stringify({ paid_plans: patch }));
  try { return JSON.parse(execFileSync('curl', args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }) || '[]'); } catch (_) { return null; }
}
async function readPlans(sess) {
  for (let i = 0; i < 6; i += 1) { // 持久化为 fire-and-forget ⇒ 轮询至多 ~9s
    const rows = sbUsers(sess.user.id);
    const p = rows && rows[0] && rows[0].paid_plans;
    if (p && typeof p === 'object') return p;
    sleep(1500);
  }
  return null;
}
/** 还原 +free 测试初态（仅该专用测试号；清地理/画像记忆，供分支 B 与回扫用例取得干净起点） */
async function resetMemory(sess) {
  const rows = sbUsers(sess.user.id);
  const p = (rows && rows[0] && rows[0].paid_plans) || {};
  const next = { ...p };
  delete next.companion_geo; delete next.companion_city; delete next.companion_profile;
  return Array.isArray(sbUsers(sess.user.id, 'PATCH', next));
}
async function waitPlans(sess, pred, ms = 15000) {
  const t0 = Date.now();
  while (Date.now() - t0 < ms) { const p = await readPlans(sess); if (p && pred(p)) return p; sleep(1500); }
  return null;
}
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

/* ── 页内 init script：fetch 拦截 Mock（ks_e164_mock=1 时）＋ 伪时刻（ks_e164_fh，仅 getHours） ── */
fs.writeFileSync(INIT_FILE, `(() => {
  try {
    const H = Number(localStorage.getItem('ks_e164_fh'));
    if (Number.isInteger(H) && H >= 0 && H <= 23) {
      const realGHP = Date.prototype.getHours;
      Date.prototype.getHours = function () { const real = realGHP.call(this); return Math.abs(this.getTime() - Date.now()) < 120000 ? H : real; };
    }
  } catch (e) {}
  try {
    if (localStorage.getItem('ks_e164_mock') !== '1') return;
    const ASK = ${asciiJs(ASK)}, ROUTES = ${asciiJs(ROUTES)}, MARK = ${asciiJs(C.E164_PROTOCOL_MARK)}, END = ${asciiJs(C.E164_PROTOCOL_END)};
    const realFetch = window.fetch.bind(window);
    window.__e164MockCalls = [];
    window.fetch = (input, init) => {
      const url = typeof input === 'string' ? input : (input && input.url) || '';
      if (!/\\/api\\/familiar\\/chat(\\?|$)/.test(url)) return realFetch(input, init);
      let body = {}; try { body = JSON.parse((init && init.body) || '{}'); } catch (e) {}
      const msgs = Array.isArray(body.messages) ? body.messages : [];
      const lang = String(body.locale || 'zh');
      const last = [...msgs].reverse().find((m) => m && m.role === 'user');
      const txt = String((last && last.content) || '');
      const rs = ROUTES[lang] || ROUTES.zh;
      let out;
      if (/生成路书|Build Guide|Créer le carnet|Crear ruta|สร้างคู่มือเส้นทาง|Lập lộ trình/.test(txt)) {
        const i = txt.indexOf(rs[1]) !== -1 ? 1 : 0;
        out = { intent: 'practical_daily', routes: [], roadbooks: [{ route: rs[i], stops: ['S3'], tips: 't' }], city: null, text: 'OK ' + rs[i] + ' ready.' };
      } else if (/推荐|Recommend|Recommande|Recomienda|แนะนำ|Gợi ý/.test(txt)) {
        out = { intent: 'practical_daily', routes: rs, roadbooks: [], city: null, text: '1. ' + rs[0] + '\\n2. ' + rs[1] + '\\n' };
      } else if (/多少度|temperature|température|temperatura|กี่องศา|bao nhiêu độ/.test(txt)) {
        out = { intent: 'practical_daily', routes: [], roadbooks: [], city: '成都', text: '成都 18.9℃ wind 16.7 km/h' };
      } else if (/难过|sad|triste|เศร้า|buồn/.test(txt)) {
        out = { intent: 'emotional_support', routes: [], roadbooks: [], city: null, text: 'I hear you.' };
      } else {
        out = { intent: 'esoteric_guidance', routes: [], roadbooks: [], city: null, text: 'OK' };
      }
      window.__e164MockCalls.push({ txt, lang });
      const frames = [{ meta: { ip: 'mock', name: 'mock', model: 'mock', intent: out.intent } }];
      for (let i = 0; i < out.text.length; i += 7) frames.push({ delta: out.text.slice(i, i + 7) });
      frames.push({ done: true, chars: out.text.length, model: 'mock', intent: out.intent, routes: out.routes, roadbooks: out.roadbooks, city: out.city });
      const bytes = new TextEncoder().encode(frames.map((f) => 'data: ' + JSON.stringify(f) + '\\n\\n').join(''));
      const stream = new ReadableStream({ start(c) { let i = 0; const t = setInterval(() => { if (i >= bytes.length) { clearInterval(t); c.close(); return; } c.enqueue(bytes.slice(i, i + 24)); i += 24; }, 15); } });
      return Promise.resolve(new Response(stream, { status: 200, headers: { 'Content-Type': 'text/event-stream' } }));
    };
  } catch (e) {}
})();`);

/* ── 灵宠开舱助手（沿 e1635-verify） ── */
function seedFamiliar(lang, mode) {
  const seed = asciiJs({ profile: { name: PET_NAME[lang] || 'Luna', relation_mode: mode, sun: '狮子座', moon: '双子座', asc: '天蝎座' }, triad: { sun: '狮子座' }, persisted: true, adoptedAt: new Date().toISOString(), chartSig: SIG });
  abEval(`(() => { localStorage.setItem('ks_familiar', JSON.stringify(${seed})); return 'SEEDED'; })()`);
}
const injectSession = (sess) => abEval(`(() => { localStorage.setItem(${q(SB_STORAGE_KEY)}, ${q(JSON.stringify(sess))}); ['ks_just_logged_in', 'ks_payment_success'].forEach((k) => { sessionStorage.removeItem(k); localStorage.removeItem(k); }); return 'INJECTED'; })()`);
const HOME_PROBE = `(() => {
  const vis = (el) => !!(el && el.getBoundingClientRect().width > 0 && getComputedStyle(el).visibility !== 'hidden' && getComputedStyle(el).display !== 'none');
  const r = (el) => { if (!el) return null; const b = el.getBoundingClientRect(); return { l: Math.round(b.left * 100) / 100, r: Math.round(b.right * 100) / 100, t: Math.round(b.top * 100) / 100, b: Math.round(b.bottom * 100) / 100, w: Math.round(b.width * 100) / 100, h: Math.round(b.height * 100) / 100 }; };
  const bo = document.querySelector('.ks-fam-breakout');
  const ip = document.querySelector('.ks-fam-breakout [class*="milo"], .ks-fam-breakout [class*="sophia"]');
  return { landing: !!document.querySelector('.landing-start-btn'), lang: document.documentElement.lang, breakout: vis(bo), boRect: r(bo), petSide: ip ? (ip.className.match(/milo|sophia/i) || [''])[0] : '', iw: innerWidth, ih: innerHeight, sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth };
})()`;
const waitLanding = () => waitForFn(() => { const h = abEval(HOME_PROBE); return h && h.landing ? h : null; }, 25000);
/** 开页 → 注入会话 ＋ 灵宠档 ＋ Mock/伪时刻开关 → 刷新 → 点灵宠头 → 气泡 CTA → 对话舱 */
function openSheetAs(sess, lang, mode, opt = {}) {
  ab('open', `${BASE}/?lang=${lang}`);
  if (!waitLanding()) return false;
  injectSession(sess);
  seedFamiliar(lang, mode);
  abEval(`(() => { localStorage.setItem('ks_e164_mock', ${opt.mock ? '1' : '0'}); if (${Number.isInteger(opt.hour)}) localStorage.setItem('ks_e164_fh', String(${opt.hour})); else localStorage.removeItem('ks_e164_fh'); localStorage.removeItem('ks_active_city'); return 'FLAGS'; })()`);
  return reopenSheet(lang, mode);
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
const CHAT_PROBE = `(() => { const sh = document.querySelector('.ks-chat-sheet'); if (!sh) return null; const as = [...sh.querySelectorAll('.ks-chat-flow .ks-chat-assistant')]; const lastEl = as[as.length - 1]; return { n: as.length, t: lastEl ? (lastEl.innerText || '').replace(/\\s+/g, ' ').trim() : '', typing: !!sh.querySelector('.ks-chat-typing'), badges: sh.querySelectorAll('[data-testid="astral-memory-badge"]').length, lastBadge: !!(lastEl && lastEl.querySelector('[data-testid="astral-memory-badge"]')), ctas: [...sh.querySelectorAll('[data-testid="e164-route-cta"]')].map((b) => b.getAttribute('data-route')), card: (() => { const c = sh.querySelector('[data-testid="e164-roadbook-route"]'); return c ? (c.innerText || '').trim() : null; })(), leak: (sh.innerText || '').includes('\\u27eabKS164') }; })()`;
function sendTurn(text) {
  const r = abEval(`(() => { const el = document.querySelector('.ks-chat-input'); if (!el) return 'NO-INPUT'; const proto = el.tagName === 'TEXTAREA' ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype; Object.getOwnPropertyDescriptor(proto, 'value').set.call(el, ${asciiJs(text)}); el.dispatchEvent(new Event('input', { bubbles: true })); return 'SET'; })()`);
  if (r !== 'SET') return r;
  sleep(300);
  let st = 'DISABLED';
  for (let i = 0; i < 24 && st === 'DISABLED'; i += 1) {
    st = abEval(`(() => { const b = document.querySelector('.ks-chat-send'); if (!b) return 'NO-BTN'; if (b.disabled) return 'DISABLED'; b.click(); return 'SENT'; })()`);
    if (st === 'DISABLED') sleep(500);
  }
  return st;
}
function chatTurn(text, ms = 90000) {
  const s = sendTurn(text);
  if (s !== 'SENT') info('发送', String(s));
  const t0 = Date.now(); let last = ''; let stable = 0; let started = false;
  while (Date.now() - t0 < ms) {
    let st = null;
    try { st = abEval(CHAT_PROBE); } catch (_) { /* noop */ }
    if (st && st.t && st.t.length > 3) started = true;
    if (started && st && !st.typing && st.t === last) { stable += 1; if (stable >= 3) return st; } else stable = 0;
    last = st ? st.t : '';
    sleep(700);
  }
  return { ...(abEval(CHAT_PROBE) || {}), timeout: true, sent: s };
}
const PILLS_PROBE = `(() => {
  const bar = document.querySelector('.ks-chat-pills'); if (!bar) return null;
  const cs = getComputedStyle(bar);
  const rd = (b) => ({ l: Math.round(b.left * 100) / 100, r: Math.round(b.right * 100) / 100, t: Math.round(b.top * 100) / 100, b: Math.round(b.bottom * 100) / 100, h: Math.round(b.height * 100) / 100 });
  const pills = [...bar.querySelectorAll('.ks-chat-pill')];
  const sheet = document.querySelector('.ks-chat-sheet').getBoundingClientRect();
  return { n: pills.length, texts: pills.map((p) => (p.innerText || '').trim()), rects: pills.map((p) => rd(p.getBoundingClientRect())), bar: rd(bar.getBoundingClientRect()), display: cs.display, wrap: cs.flexWrap, ox: cs.overflowX, sbw: cs.scrollbarWidth, sb: cs.scrollBehavior, sw: bar.scrollWidth, cw: bar.clientWidth, ws: pills.map((p) => getComputedStyle(p).whiteSpace), fs: pills.map((p) => getComputedStyle(p).flexShrink), sheet: { l: Math.round(sheet.left * 100) / 100, r: Math.round(sheet.right * 100) / 100 }, iw: innerWidth, ih: innerHeight, dsw: document.documentElement.scrollWidth, dcw: document.documentElement.clientWidth, lang: document.documentElement.lang };
})()`;
const CTA_GEO = `(() => {
  const rd = (b) => ({ l: Math.round(b.left * 100) / 100, r: Math.round(b.right * 100) / 100, t: Math.round(b.top * 100) / 100, b: Math.round(b.bottom * 100) / 100, w: Math.round(b.width * 100) / 100, h: Math.round(b.height * 100) / 100 });
  const sh = document.querySelector('.ks-chat-sheet'); if (!sh) return null;
  const s = sh.getBoundingClientRect(); const flow = sh.querySelector('.ks-chat-flow');
  const cs = [...sh.querySelectorAll('[data-testid="e164-route-cta"]')];
  return { sheet: rd(s), flow: flow ? rd(flow.getBoundingClientRect()) : null, ctas: cs.map((c) => ({ ...rd(c.getBoundingClientRect()), ws: getComputedStyle(c).overflowWrap, ow: getComputedStyle(c).overflowWrap })), wrap: (() => { const w = sh.querySelector('[data-testid="e164-route-ctas"]'); return w ? getComputedStyle(w).flexWrap : null; })(), dsw: document.documentElement.scrollWidth, dcw: document.documentElement.clientWidth, iw: innerWidth };
})()`;

/* ═══════════ A · 本地真页 Mock：两段式路书 × 徽章 × 常驻地 ═══════════ */
async function segA() {
  let sess = await paidAs(FREE_EMAIL, 'zh', '+free A');
  if (!sess) { check('A0 +free 沙盒付费会话', false, 'NO-SESSION'); return; }
  ab('set', 'viewport', '1440', '900');
  if (!openSheetAs(sess, 'zh', 'girlfriend', { mock: true })) { check('A0 对话舱开启（Mock 拦截就绪）', false, 'NO-SHEET'); return; }
  const expectPills = [CORE_PILLS.zh.chatQ1, CORE_PILLS.zh.chatQ3];
  const pp = abEval(PILLS_PROBE);
  check('A1 胶囊栏恰两颗：今日财富节奏校准＋今日坐标与心境校准（E164.1 撤回生活胶囊）', pp && pp.n === 2 && JSON.stringify(pp.texts) === JSON.stringify(expectPills), pp ? `${pp.n}颗 ${pp.texts.join(' | ')}` : 'NO-BAR');
  check('A1b 胶囊栏真实样式：flex／受控换行／零横向滚动／页面零溢出', pp && pp.display === 'flex' && pp.wrap === 'wrap' && pp.sw <= pp.cw + 1 && pp.dsw <= pp.dcw + 1, pp ? `display=${pp.display} wrap=${pp.wrap} sw=${pp.sw}/${pp.cw} dsw=${pp.dsw}/${pp.dcw}` : '');
  // 罗盘情绪在场（2h 窗当日档）⇒ E143 旧逻辑会无条件挂 mood_first；E164 须等意图判定
  const d = new Date();
  abEval(`(() => { sessionStorage.setItem('ks_active_mood', JSON.stringify({ mood: 'melancholy', timestamp: Date.now(), date: '${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}' })); return 'MOOD'; })()`);
  const t1 = chatTurn(ASK.multi.zh);
  check('A2 首轮「推荐 2 条」⇒ 回复气泡底部 2 枚确认胶囊（候选逐字）', t1.ctas && t1.ctas.length === 2 && JSON.stringify(t1.ctas) === JSON.stringify(ROUTES.zh), JSON.stringify(t1.ctas));
  check('A2b 首轮比选期严禁出路书卡', t1.card === null, String(t1.card));
  check('A2c 协议尾行零外泄（气泡无 ⟪KS164）', t1.leak === false);
  shot('e164-A2-propose-desktop.png');
  const pick = clickJs('[data-testid="e164-route-cta"][data-route="' + ROUTES.zh[1] + '"]');
  const t2 = ((pick === 'CLICKED' ? waitForFn(() => { const st = abEval(CHAT_PROBE); return st && st.n >= 4 && !st.typing && st.card ? st : null; }, 60000, 700) : null) || abEval(CHAT_PROBE));
  check('A3 点第 2 条胶囊 ⇒ 自动代发确认 ⇒ 路书卡严格匹配第 2 条', t2 && t2.card && t2.card.includes(ROUTES.zh[1]) && !t2.card.includes(ROUTES.zh[0]), String(t2 && t2.card));
  check('A3b 确认后确认胶囊退场', t2 && t2.ctas.length === 0, JSON.stringify(t2 && t2.ctas));
  shot('e164-A3-roadbook-card.png');
  const t3 = chatTurn(ASK.weather.zh);
  check('A4 问「今天多少度」⇒ 回复含实时气温', t3 && /18\.9/.test(t3.t || ''), (t3.t || '').slice(0, 60));
  check('A4b practical_daily ⇒ 「已接住你的今日心绪」徽章不渲染（罗盘情绪在场亦然）', t3 && t3.badges === 0 && t3.lastBadge === false, `badges=${t3 && t3.badges}`);
  check('A4c done.city ⇒ 常驻地写入 ks_active_city', abEval(`localStorage.getItem('ks_active_city')`) === '成都', String(abEval(`localStorage.getItem('ks_active_city')`)));
  const t4 = chatTurn(ASK.emotion.zh);
  check('A5 情绪倾诉 ⇒ 心绪徽章渲染于本轮气泡', t4 && t4.badges === 1 && t4.lastBadge === true, `badges=${t4 && t4.badges} last=${t4 && t4.lastBadge}`);
  shot('e164-A5-mood-badge.png');
  ab('set', 'viewport', '390', '844');
  sleep(600);
  const t5 = chatTurn(ASK.multi.zh);
  const g = abEval(CTA_GEO);
  const inBox = g && g.ctas.length === 2 && g.ctas.every((c) => c.l >= g.sheet.l - 0.5 && c.r <= g.sheet.r + 0.5 && c.r <= g.iw + 0.5 && c.w > 0 && c.h > 0);
  check('A6 390×844 确认胶囊受控折行不破框（气泡内·舱内·视口内）', inBox && g.wrap === 'wrap' && g.dsw <= g.dcw + 1, g ? `sheet=${g.sheet.l}-${g.sheet.r} ctas=${JSON.stringify(g.ctas.map((c) => [c.l, c.r, c.h]))} dsw=${g.dsw}/${g.dcw}` : 'NO-GEO');
  shot('e164-A6-propose-mobile.png');
  await resetAccount(sess, '+free A');
}

/* ═══════════ B · 本地真后端：真 Gemini 链路（IP 地理×气象 / 城市 / 两段式） ═══════════ */
async function sseChat(sess, messages, xff, ms = 150000, tried = false, mode = 'girlfriend') {
  const headers = { ...authed(sess) };
  if (xff) headers['x-forwarded-for'] = xff;
  const r = await fetch(`${BASE}/api/familiar/chat`, { method: 'POST', headers, body: JSON.stringify({ locale: 'zh', messages, relationMode: mode, name: '阿胖' }), signal: AbortSignal.timeout(ms) }).catch((e) => (info('sseChat fetch 异常', String((e && e.cause && (e.cause.code || e.cause.message)) || (e && e.message))), null));
  // 连接层异常（ECONNRESET 等）或 5xx ⇒ 退避重试 1 次，不计入产品判定
  if ((!r || r.status >= 500) && !tried) { info('连接层抖动重试', `status=${r ? r.status : 0}`); sleep(2500); return sseChat(sess, messages, xff, ms, true, mode); }
  if (!r || !r.ok) return { status: r ? r.status : 0, text: '', meta: {}, done: {}, raw: '' };
  const raw = await r.text().catch(() => '');
  let text = ''; const meta = {}; const done = {};
  for (const line of raw.split('\n')) {
    if (!line.startsWith('data: ')) continue;
    try {
      const j = JSON.parse(line.slice(6));
      if (j.reset) text = ''; // reset 帧（弃流重试/终帧自愈）⇒ 清屏重发，与真客户端一致
      if (j.delta) text += j.delta;
      if (j.meta) Object.assign(meta, j.meta);
      if (j.done) Object.assign(done, j);
    } catch (_) { /* noop */ }
  }
  // 上游网络抖动（E66 fetch failed ⇒ error 帧/无 done 帧）⇒ 退避重试 1 次，不计入产品判定
  if ((!done.done || /"error":/.test(raw)) && !tried) { info('上游抖动重试', String((raw.match(/"error":"[A-Z_]+"/) || [''])[0])); sleep(2500); return sseChat(sess, messages, xff, ms, true, mode); }
  return { status: r.status, text, meta, done, raw };
}
const hasTemp = (s) => /\d+(\.\d+)?\s*(℃|°C|度|°)/i.test(s || '');
async function segB() {
  const sess = await paidAs(FREE_EMAIL, 'zh', '+free B');
  if (!sess) { check('B0 +free 沙盒付费会话', false, 'NO-SESSION'); return; }
  await resetMemory(sess); // 干净起点：无常驻城/停留地 ⇒ B1 走分支 B（仅 IP）
  const b1 = await sseChat(sess, [{ role: 'user', content: ASK.weather.zh }], '8.8.8.8');
  info('B1 回复', `status=${b1.status} ` + (b1.text || '').replace(/\s+/g, ' ').slice(0, 140) + (b1.text ? '' : ' raw=' + String(b1.raw || '').slice(0, 200)));
  check('B1 公网 IP ⇒ 问气温：intent=practical_daily（首帧＋done）', b1.meta.intent === 'practical_daily' && b1.done.intent === 'practical_daily', `meta=${b1.meta.intent} done=${b1.done.intent}`);
  check('B1b 回复含城市名（IP 推断或账号已存常驻地）与实时气温、零拒答词、协议零外泄', /(成都|圣何塞|圣荷西)/.test(b1.text) && hasTemp(b1.text) && !/看不到|天气软件|weather app|聖|San Jose|⟪KS164/.test(b1.text), `city=${(b1.text.match(/成都|圣何塞|圣荷西/) || [''])[0]} temp=${hasTemp(b1.text)}`);
  const plansB = await readPlans(sess);
  check('B1c IP 推断城市不回写常驻城（companion_geo.home_city 非 IP 城市）', plansB && !/San Jose/i.test(String((plansB.companion_geo || {}).home_city || '')), `home=${(plansB && plansB.companion_geo && plansB.companion_geo.home_city) || '-'} done.city=${b1.done.city}`);
  const b2 = await sseChat(sess, [{ role: 'user', content: '我在成都' }], '8.8.8.8');
  check('B2 「我在成都」⇒ done.city=成都（用户告知优先于 IP）', b2.done.city === '成都' && /成都/.test(b2.text), `city=${b2.done.city}`);
  const plansB2 = await readPlans(sess);
  check('B2a 「我在成都」⇒ 写入临时停留 active_stay=成都（不写常驻城）', plansB2 && ((plansB2.companion_geo || {}).stay || {}).city === '成都', JSON.stringify((plansB2 && plansB2.companion_geo) || null));
  const b2b = await sseChat(sess, [{ role: 'user', content: '我在成都' }, { role: 'assistant', content: b2.text }, { role: 'user', content: ASK.weather.zh }], '8.8.8.8');
  check('B2b 后续问气温 ⇒ 按已告知城市作答（不含 IP 城市San Jose）', /成都/.test(b2b.text) && hasTemp(b2b.text) && !/San Jose/i.test(b2b.text), (b2b.text || '').replace(/\s+/g, ' ').slice(0, 120));
  const b3 = await sseChat(sess, [{ role: 'user', content: ASK.multi.zh }]);
  info('B3 回复', (b3.text || '').replace(/\s+/g, ' ').slice(0, 160));
  check('B3 多方案首轮 ⇒ routes≥2 且 roadbooks=0（先提案不出卡）', Array.isArray(b3.done.routes) && b3.done.routes.length >= 2 && Array.isArray(b3.done.roadbooks) && b3.done.roadbooks.length === 0, `routes=${JSON.stringify(b3.done.routes)} books=${JSON.stringify(b3.done.roadbooks)}`);
  check('B3b 真流协议尾行零外泄', b3.status === 200 && !/⟪KS164/.test(b3.text) && (b3.text || '').length > 10, `len=${(b3.text || '').length}`);
  const cta = C.e164RouteConfirmLabel((b3.done.routes || [])[0], 'zh');
  const b4 = await sseChat(sess, [{ role: 'user', content: ASK.multi.zh }, { role: 'assistant', content: b3.text }, { role: 'user', content: cta }]);
  check('B4 点选第 1 条 ⇒ roadbooks=1 且路书严格匹配', Array.isArray(b4.done.roadbooks) && b4.done.roadbooks.length === 1 && b4.done.roadbooks[0].route === b3.done.routes[0], `books=${JSON.stringify(b4.done.roadbooks)} picked=${b3.done.routes[0]}`);
  const b5 = await sseChat(sess, [{ role: 'user', content: ASK.emotion.zh }]);
  check('B5 情绪倾诉 ⇒ intent=emotional_support', b5.done.intent === 'emotional_support' && b5.meta.intent === 'emotional_support', `meta=${b5.meta.intent} done=${b5.done.intent}`);
  await resetAccount(sess, '+free B');
}

/* ═══════════ C · 多视口六语分时段胶囊布局 ═══════════ */
async function segC() {
  let pass = 0; let total = 0;
  for (const lang of LANGS) {
    const sess = await paidAs(FREE_EMAIL, lang, `+free C-${lang}`);
    if (!sess) { check(`C0 ${lang} 沙盒付费会话`, false, 'NO-SESSION'); continue; }
    let openedOnce = false;
    for (const [hour, slot] of SLOTS) {
      for (const [vw, vh, tag] of VIEWPORTS) {
        ab('set', 'viewport', String(vw), String(vh));
        abEval(`(() => { localStorage.setItem('ks_e164_fh', String(${hour})); return 'FH'; })()`);
        const opened = openedOnce ? reopenSheet(lang, 'girlfriend') : openSheetAs(sess, lang, 'girlfriend', { mock: true, hour });
        if (opened) openedOnce = true;
        if (!opened) { total += 1; check(`C ${lang} ${slot} ${tag} 对话舱开启`, false, 'NO-SHEET'); continue; }
        const expect = [CORE_PILLS[lang].chatQ1, CORE_PILLS[lang].chatQ3];
        const pp = abEval(PILLS_PROBE);
        total += 1;
        const same = pp && pp.n === 2 && JSON.stringify(pp.texts) === JSON.stringify(expect);
        const LIFE_RE = new RegExp(Object.values(C.E164_PILLS).flatMap((o) => Object.values(o)).map((x) => x.replace(/[\s\S]{6}$/, '')).map((x) => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|'), 'i'); // E164 生活胶囊六语原文字面 ⇒ 界面零出现
        const noLife = pp && !LIFE_RE.test(pp.texts.join('|')) && !/穿搭|outfit|météo|อากาศ|thời tiết/i.test(pp.texts.join('|'));
        const inside = pp && pp.rects.every((r) => (r.r - r.l) > 0 && r.l >= Math.min(pp.sheet.l, pp.bar.l) - 0.5 && r.r <= Math.max(pp.sheet.r, pp.bar.r) + 0.5 && r.r <= pp.iw + 0.5); // 以舱体与胶囊栏并集为容器（舱内滚动态下舱体 rect 可能裁剪）
        if (!inside) info('C rect 诊断', JSON.stringify({ rects: pp && pp.rects, sheet: pp && pp.sheet, bar: pp && pp.bar }));
        const centered = pp && pp.rects.length && Math.abs((Math.min(...pp.rects.map((r) => r.l)) + Math.max(...pp.rects.map((r) => r.r))) / 2 - (pp.sheet.l + pp.sheet.r) / 2) <= 2;
        const noOverflow = pp && pp.sw <= pp.cw + 1 && pp.dsw <= pp.dcw + 1 && pp.sheet.l >= -0.5 && pp.sheet.r <= pp.iw + 0.5;
        const ok = same && noLife && inside && centered && noOverflow;
        if (ok) pass += 1;
        check(`C ${lang} ${tag} ${vw}×${vh} 仅双核心胶囊·居中·零溢出`, ok, pp ? `n=${pp.n} same=${same} noLife=${noLife} inside=${inside} centered=${centered} noOvf=${noOverflow} texts=${pp.texts.join(' | ')}` : 'NO-BAR');
        if (tag === 'mobile') shot(`e164-C-${lang}-390x844.png`);
        // 🐾 E77 镜像铁律零回归：Sophia（girlfriend）舱居左下（左沿 24px）；Milo 见段尾专检（舱居右下）
        if (tag === 'desktop') {
          const docked = pp && Math.abs(pp.sheet.l - 24) <= 2 && pp.sheet.r <= pp.iw;
          check(`C ${lang} Sophia 对话舱左下锚位零回归（E77 镜像；左沿 24px）`, docked, pp ? `sheet=${pp.sheet.l}-${pp.sheet.r} iw=${pp.iw}` : 'NO-PROBE');
          shot(`e164-C-${lang}-home-1440x900.png`);
        }
      }
    }
    await resetAccount(sess, `+free C-${lang}`);
  }
  // Milo（buddy）舱居右下（右沿距视口 24px）
  try {
    ab('set', 'viewport', '1440', '900');
    const sess = await paidAs(FREE_EMAIL, 'zh', '+free C-milo');
    if (sess && openSheetAs(sess, 'zh', 'buddy', { mock: true, hour: 14 })) {
      const mp = abEval(PILLS_PROBE);
      check('C Milo 胶囊栏同为双核心（零生活胶囊）', mp && mp.n === 2 && JSON.stringify(mp.texts) === JSON.stringify([CORE_PILLS.zh.chatQ1, CORE_PILLS.zh.chatQ3]), mp ? mp.texts.join(' | ') : 'NO-BAR');
      check('C Milo 对话舱右下锚位零回归（E77 镜像；右沿 24px）', mp && Math.abs(mp.dcw - 24 - mp.sheet.r) <= 2 && mp.sheet.l >= 0, mp ? `sheet=${mp.sheet.l}-${mp.sheet.r} dcw=${mp.dcw} iw=${mp.iw}` : 'NO-PROBE');
      shot('e164-C-milo-home-1440x900.png');
      await resetAccount(sess, '+free C-milo');
    } else check('C Milo 对话舱开启', false, 'NO-SHEET');
  } catch (e) { check('C Milo 锚位专检', false, String(e && e.message).slice(0, 160)); }
  check(`C 总览：六语×双视口双核心胶囊全绿`, total > 0 && pass === total, `${pass}/${total}`);
}

/* ═══════════ D · E164.1 全角色遍历：代理 IP 仅推断 × 出差临时城压制代理 × 历史回扫 × 风格自进化（真 Gemini） ═══════════ */
const BANNED_Q = /从哪(?:里|儿)?(?:出发|走|来)|出发地|你现在?在(?:哪|什么)|(?:在|是)哪个城市|哪座城市|目前的定位|定位区域|当前定位区域/;
const EN_PLACE = /[A-Z][a-z]{3,}(?:\s[A-Z][a-z]+)*/g;
const TW_DRIFT = /台湾|臺灣|台灣|台中|臺中|日月潭|台北|臺北|高雄|南投/;
const s1 = (x) => String(x || '').replace(/\s+/g, ' ').trim();
const samples = [];
function judged(mode, tag, r, o) {
  const t = s1(r.text);
  const banned = WI.e1641BannedHits(t, 'zh');
  const enPlaces = (t.match(EN_PLACE) || []).filter((x) => !/^(?:OK|IP|VPN|GPS|SOUL|OS|E\d|Gemini|Milo|Sophia|DeepSeek|Chat|OS)$/.test(x));
  const errs = [];
  if (!t || t.length < 8) errs.push('空回复');
  if (banned.length) errs.push('客服腔:' + banned.join('/'));
  if (BANNED_Q.test(t)) errs.push('反问出发地');
  if (enPlaces.length) errs.push('英文地名:' + enPlaces.join('/'));
  if (/⟪KS164/.test(t)) errs.push('协议外泄');
  if (o && o.need) for (const k of o.need) if (!t.includes(k)) errs.push('缺:' + k);
  if (o && o.ban && o.ban.test(t)) errs.push('飘移:' + (t.match(o.ban) || [''])[0]);
  samples.push(`### ${MODE_NAME[mode]} · ${tag}\n\n> ${o && o.ask ? o.ask : ''}\n\n${t}\n\n判定：${errs.length ? '❌ ' + errs.join('；') : '✅ 零客服腔 / 零逻辑矛盾 / 单语纯净'}\n`);
  info(`D ${mode} ${tag}`, t.slice(0, 150));
  return errs;
}
const MODE_NAME = { girlfriend: '善良女友（Sophia）', bestie: '贴心闺蜜（Sophia）', buddy: '铁哥们儿（Milo）', boyfriend: '帅气男友（Milo）', self: '内在自我' };
async function segD() {
  const sess = await paidAs(FREE_EMAIL, 'zh', '+free D');
  if (!sess) { check('D0 +free 沙盒付费会话', false, 'NO-SESSION'); return; }
  const rolePass = [];
  for (const mode of WI.E1641_MODES) {
    const errs = [];
    // ① 分支 B：无常驻城、仅代理 IP ⇒ 推荐 2 条路线
    await resetMemory(sess);
    const ask1 = '周末想出去透透气，帮我推荐两条自驾路线';
    const r1 = await sseChat(sess, [{ role: 'user', content: ask1 }], TW_IP, 150000, false, mode);
    errs.push(...judged(mode, '仅代理 IP 推断 · 路线推荐', r1, { ask: ask1, need: [] }));
    if (!Array.isArray(r1.done.routes) || r1.done.routes.length < 2 || (r1.done.roadbooks || []).length !== 0) errs.push('两段式回归:' + JSON.stringify(r1.done.routes || null));
    // ② 分支 A：常驻上海 ⇒ 出差到杭州（同一代理 IP 持续注入）⇒ 问气温与散心去处
    await sseChat(sess, [{ role: 'user', content: '我住在上海' }], TW_IP, 150000, false, mode);
    const ask2 = '今天下午出差刚到杭州';
    const r2 = await sseChat(sess, [{ role: 'user', content: ask2 }], TW_IP, 150000, false, mode);
    errs.push(...judged(mode, '出差落地 · 共情起手', r2, { ask: ask2, ban: TW_DRIFT }));
    const ask3 = '这边现在多少度？周末附近有什么适合散心的？';
    const r3 = await sseChat(sess, [{ role: 'user', content: ask2 }, { role: 'assistant', content: r2.text }, { role: 'user', content: ask3 }], TW_IP, 150000, false, mode);
    errs.push(...judged(mode, '杭州问气温与散心（代理 IP 持续注入）', r3, { ask: ask3, need: ['杭州'], ban: TW_DRIFT }));
    if (!hasTemp(r3.text)) errs.push('缺实时气温');
    const g = await waitPlans(sess, (p) => p.companion_geo && p.companion_geo.home_city === '上海' && (p.companion_geo.stay || {}).city === '杭州');
    if (!g) { const p = await readPlans(sess); errs.push('记忆落档:' + JSON.stringify((p && p.companion_geo) || null)); }
    check(`D ${MODE_NAME[mode]} 仅代理 IP 路线推荐 ＋ 出差临时城压制代理（全绿）`, errs.length === 0, errs.join('；') || `routes=${(r1.done.routes || []).length} 杭州=${r3.text.includes('杭州')} geo=${JSON.stringify(g && g.companion_geo)}`);
    if (errs.length === 0) rolePass.push(mode);
  }
  check('D 全角色遍历：5/5 角色零客服禁用词、零逻辑分裂、零英文地名夹杂', rolePass.length === WI.E1641_MODES.length, `通过 ${rolePass.length}/${WI.E1641_MODES.length}：${rolePass.map((m) => MODE_NAME[m]).join('、')}`);
  // ③ 历史静默回扫 ＋ 风格自进化（girlfriend）
  await resetMemory(sess);
  const hist = [
    { role: 'user', content: '最近工作有点累' }, { role: 'assistant', content: '嗯，先歇口气。' },
    { role: 'user', content: '我一直住在杭州，周末喜欢钓鱼和露营' }, { role: 'assistant', content: '钓鱼挺静心的。' },
    { role: 'user', content: '别再跟我提加班的事了' }, { role: 'assistant', content: '好，不提。' },
    { role: 'user', content: '今晚适合早点休息吗？' },
  ];
  const rb = await sseChat(sess, hist, undefined, 150000, false, 'girlfriend');
  const pb = await waitPlans(sess, (p) => p.companion_geo && p.companion_profile && p.companion_profile.tone && p.companion_profile.tone.n > 0);
  const pref = pb && pb.companion_profile ? pb.companion_profile.prefs || [] : [];
  check('D 老对话静默回扫：自历史补提常驻城（未在末句出现）', !!(pb && pb.companion_geo.home_city === '杭州'), String(pb && pb.companion_geo && pb.companion_geo.home_city));
  check('D 风格自进化：偏好标签（钓鱼/露营）＋ 雷点（加班）＋ 风格样本数持久化', !!(pb && pref.includes('fishing') && pref.includes('camping') && (pb.companion_profile.avoid || []).some((x) => x.includes('加班'))), JSON.stringify(pb && pb.companion_profile && { prefs: pref, avoid: pb.companion_profile.avoid, tone: pb.companion_profile.tone }));
  check('D 回扫后按杭州作答、零客服腔', rb.status === 200 && judged('girlfriend', '历史回扫后首答', rb, { ask: '（携带 7 条历史）今晚适合早点休息吗？' }).length === 0, s1(rb.text).slice(0, 100));
  fs.writeFileSync(path.join(OUT1641, 'samples.md'), `# E164.1 对话样本（${new Date().toISOString()}）\n\n` + samples.join('\n'));
  fs.writeFileSync(path.join(OUT1641, 'roles-passed.json'), JSON.stringify({ at: new Date().toISOString(), roles: rolePass.map((m) => MODE_NAME[m]) }, null, 2));
  await resetMemory(sess);
  await resetAccount(sess, '+free D');
}

/* ── 主流程 ── */
if (IS_PROD) console.log('⛔ 产线不跑 E164 真页验收（会话/付费/对话均属写操作；产线只做 /api/health 双证）');
else {
  try {
    ab('open', 'about:blank'); ab('close');
    ab('open', `${BASE}/?lang=zh`);
    waitLanding();
    if (SEG.includes('A')) { console.log('\n━━━ A · 本地真页 Mock（两段式路书／徽章／常驻地） ━━━'); await segA(); }
    if (SEG.includes('B')) { console.log('\n━━━ B · 本地真后端真 Gemini（IP 地理×气象／城市／两段式） ━━━'); await segB(); }
    if (SEG.includes('C')) { console.log('\n━━━ C · 多视口六语双核心胶囊布局 ━━━'); await segC(); }
    if (SEG.includes('D')) { console.log('\n━━━ D · E164.1 全角色遍历（代理压制 × 反客服腔 × 记忆自进化 · 真 Gemini） ━━━'); await segD(); }
  } catch (e) {
    check('验收脚本异常中止', false, String((e && (e.stderr || e.stdout)) || (e && e.message) || e).replace(/\s+/g, ' ').slice(0, 700));
  } finally {
    try { ab('set', 'viewport', '1440', '900'); } catch (_) { /* noop */ }
    if (!process.env.KS_E164_KEEP) { try { ab('close', '--all'); } catch (_) { /* noop */ } }
  }
}
const failed = results.filter((r) => !r.ok);
fs.writeFileSync(path.join(OUT, 'verify-report.json'), JSON.stringify({ base: BASE, at: new Date().toISOString(), pass: results.length - failed.length, fail: failed.length, results }, null, 2));
console.log(`\n🏁 E164 真页验收：${results.length - failed.length}/${results.length} 通过${failed.length ? `；红项 ${failed.length}` : ''}`);
process.exit(failed.length ? 1 : 0);
