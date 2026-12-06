/**
 * scripts/e1637-verify.mjs —— 🏁 E163.7（主公军令 2026-12-06）【全档位支付前强制登录门（前后端双锁）× 邮箱验证码入口显性化】真页验收
 *   助手区沿 e1635/e1636-verify（agent-browser 封装 / 输入页助手 / 测试会话铸造 / 沙盒收银台）。
 *   A · 刀一/刀三：匿名强制登录门 —— 六语 × 1440×900 / 390×844：
 *       /result 三场景 × 四档（$4.99 单次 / $9.99 三场景包 / $19.99 月卡 / $119.99 年卡）＋ /wealth/report 全部付费键
 *       ⇒ 100% 唤出登录门；邮箱输入框与发码键**直接可见**；Google 一键登录同屏；沙盒收银台不得出现；
 *       门体在视口内、零横向溢出；关闭后回到付费墙、支付锁复位。
 *   B · 刀二：匿名直打 /api/sandbox/complete（四档）· /api/sandbox/redeem · /api/create-checkout（四档）⇒ 401 AUTH_REQUIRED；
 *       失效 token 同拒；匿名报告生成（/api/ai-advisor）被拒。失效 token 用伪造串（不铸会话）。
 *   C · 刀一：登录后无感续接 —— +free（zh · 挚友场景）点 $9.99 ⇒ 登录门 ⇒ 邮箱验证码页内验证（发码/验码网络层以
 *       admin generate_link 铸得的**真实会话**回填，零邮件外发）⇒ 自动续接 $9.99 沙盒收银台 ⇒ 模拟付讫
 *       ⇒ /api/me lockedLocale=zh＋hasPaidEntitlement=true；首页 🔒 锁定胶囊；灵宠显现；跨会话（清空会话存储）三场景报告持久化。
 *   D · 刀三：内页顶栏登录胶囊 —— 未登录「登录」入口在位（右上角锚位、可点、不被遮挡）；已登录账号态（脱敏邮箱）；
 *       胶囊唤起纯登录门；关闭后不留陈年购买意图。
 *   E · 收口：+free reset-purchase 复位为未付费未锁，并回读 /api/me 确认。
 *   运行：KS_BASE=http://127.0.0.1:4181 node scripts/e1637-verify.mjs
 *         KS_E1637_SEG=A,B,C,D（默认 A,B,C,D；E 恒跑）；KS_E1637_LANGS=zh,en,th 选语；KS_E1637_QUICK=1 ⇒ 仅 romance＋zh/en
 *   纪律：A/B/D 纯匿名只读；C 段只动专用测试号 +free（起止皆复位），禁碰常驻账号；本地起服须 E1635_LOCK_STORE=memory（落锁走内存栈）。
 *   物证：dev-artifacts/e1637-auth-gate/{<视口>-<语>-<场景>.png, e1637-C-*.png, results.json}
 */
import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import fs from 'node:fs';

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(REPO, 'dev-artifacts', 'e1637-auth-gate');
fs.mkdirSync(OUT, { recursive: true });
const AB_BIN = process.env.KS_AB_BIN || '/Users/apple/.workbuddy/binaries/node/workspace/node_modules/.bin';
const BASE = (process.env.KS_BASE || 'http://127.0.0.1:4181').replace(/\/$/, '');
const QUICK = process.env.KS_E1637_QUICK === '1';
const SEG = (process.env.KS_E1637_SEG || 'A,B,C,D').split(',').map((s) => s.trim()).filter(Boolean);
const want = (s) => SEG.includes(s);
const LANGS = (process.env.KS_E1637_LANGS || (QUICK ? 'zh,en' : 'zh,en,fr,es,th,vi')).split(',').map((s) => s.trim()).filter(Boolean);
const SCENES = (process.env.KS_E1637_SCENES || (QUICK ? 'romance' : 'romance,business,friendship')).split(',').map((s) => s.trim()).filter(Boolean);
const VIEWPORTS = [[1440, 900, 'desktop'], [390, 844, 'mobile']];
const SKU = await import(pathToFileURL(path.join(REPO, 'web/src/lib/e162Sku.mjs')).href);
const GATE_CORE = await import(pathToFileURL(path.join(REPO, 'web/src/lib/loginGate.mjs')).href);
const IS_PROD = /kindredsouls\.online/.test(BASE);
const FREE_EMAIL = process.env.KS_FREE_EMAIL || 'shanzi1800+free@gmail.com';

let AB_SESSION = `kse1637-${process.pid}-${Date.now().toString(36)}`;
function ab(...args) {
  let lastErr;
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      return execFileSync(path.join(AB_BIN, 'agent-browser'), ['--session', AB_SESSION, ...args], {
        encoding: 'utf8', env: { ...process.env, PATH: `${AB_BIN}:${process.env.PATH}` },
        stdio: ['ignore', 'pipe', 'pipe'], maxBuffer: 64 * 1024 * 1024, timeout: 60000,
      }).trim();
    } catch (e) {
      lastErr = e;
      const idempotent = ['eval', 'screenshot', 'set', 'get'].includes(args[0]);
      if (!idempotent || !/ETIMEDOUT|ECONNRESET|EPIPE/.test(String(e.code || e.message))) throw e;
    }
  }
  throw lastErr;
}
function abEval(js) {
  const out = ab('eval', js);
  if (!out) return null;
  try { return JSON.parse(out); } catch (_) { return out; }
}
const sleep = (ms) => { try { execFileSync('sleep', [String(ms / 1000)]); } catch (_) { /* noop */ } };
function waitForFn(fn, ms = 15000, step = 500) {
  const t0 = Date.now();
  while (Date.now() - t0 < ms) {
    try { const v = fn(); if (v) return v; } catch (_) { /* retry */ }
    sleep(step);
  }
  return null;
}
const has = (sel, ms = 15000) => waitForFn(() => (abEval(`!!document.querySelector(${JSON.stringify(sel)})`) === true ? true : null), ms);
function shot(name) {
  try { ab('screenshot', path.join(OUT, name)); console.log(`📸 ${name}`); } catch (e) { console.log(`📸 ${name} 失败: ${e.message}`); }
}
const click = (sel) => ab('click', sel);
const clickJs = (jsEl) => abEval(`(() => { const el = ${jsEl}; if (!el) return 'NO-EL'; if (el.scrollIntoView) el.scrollIntoView({ block: 'center', inline: 'nearest' }); el.click(); return 'CLICKED'; })()`);
const results = [];
const check = (name, ok, detail) => {
  results.push({ name, ok: !!ok, detail: detail === undefined ? '' : String(detail) });
  console.log(`${ok ? '✅' : '❌'} ${name}${detail !== undefined && detail !== '' ? ' — ' + detail : ''}`);
};
const info = (name, detail) => console.log(`ℹ️ ${name} — ${detail}`);
const q = (s) => JSON.stringify(s);
const CJK = /[\u4e00-\u9fff]/g;
const asciiJs = (v) => JSON.stringify(v).replace(/[\u0080-\uffff]/g, (c) => '\\u' + c.charCodeAt(0).toString(16).padStart(4, '0'));

/* ── 输入页助手（沿 e1635/e1636-verify） ── */
function tagDates(idx, key) {
  return abEval(`(() => { const all = document.querySelectorAll('.date-manual'); const el = all[${idx}]; if (!el) return 'MISSING'; el.querySelector('.date-part').setAttribute('data-e156', ${q(key)}); return 'OK'; })()`);
}
function typeDates(lang, seqIn) {
  // 🔴 非 zh 日期段序＝DDMMYYYY（e1615 / 12-05 血训）；SEQ 源恒 YYYYMMDD
  const seq = lang === 'zh' ? [seqIn[0], seqIn[1]] : [seqIn[0].slice(6) + seqIn[0].slice(4, 6) + seqIn[0].slice(0, 4), seqIn[1].slice(6) + seqIn[1].slice(4, 6) + seqIn[1].slice(0, 4)];
  tagDates(0, 'dateA'); click('[data-e156="dateA"]'); ab('keyboard', 'type', seq[0]);
  waitForFn(() => tagDates(1, 'dateB') === 'OK', 8000);
  click('[data-e156="dateB"]'); ab('keyboard', 'type', seq[1]);
  sleep(400);
}
const dateDigitsOk = () => [0, 1].every((idx) => Number(abEval(`(() => { const el = document.querySelectorAll('.date-manual')[${idx}]; if (!el) return -1; return [...el.querySelectorAll('input')].map((i) => i.value || '').join('').replace(/\\D/g, '').length; })()`)) === 8);
function pickCity(idx, lang) {
  const query = lang === 'zh' ? '深圳' : 'Shenzhen';
  const fold = `[...document.querySelectorAll('.ks-fold')][${idx}]`;
  const trig = `[...document.querySelectorAll('.ks-fold-trigger')][${idx}]`;
  if (idx > 0) waitForFn(() => abEval(`(() => { const p = [...document.querySelectorAll('.ks-fold')][${idx - 1}]; return !p || p.dataset.open === 'false'; })()`) === true ? true : null, 8000, 150);
  const settledStr = `(() => { const f = ${fold}; return !!(f && f.dataset.settled === 'true' && f.dataset.open === 'true'); })()`;
  const opened = abEval(`(() => { const t = ${trig}; if (!t) return 'NO-TRIG'; if (t.getAttribute('aria-expanded') !== 'true') t.click(); return 'OK'; })()`);
  if (opened !== 'OK') return opened;
  let ready = waitForFn(() => abEval(settledStr) === true ? true : null, 6000, 200);
  if (!ready) {
    abEval(`(() => { const t = ${trig}; if (t && t.getAttribute('aria-expanded') === 'true') t.click(); return 'RECLOSE'; })()`);
    waitForFn(() => abEval(`(() => { const f = ${fold}; return !f || f.dataset.open === 'false'; })()`) === true ? true : null, 6000, 150);
    abEval(`(() => { const t = ${trig}; if (t && t.getAttribute('aria-expanded') !== 'true') t.click(); return 'REOPEN'; })()`);
    ready = waitForFn(() => abEval(settledStr) === true ? true : null, 10000, 200);
    if (!ready) return 'NOT-SETTLED';
  }
  const foc = waitForFn(() => abEval(`(() => { const i = ${fold}.querySelector('.ks-fold-inner input'); if (!i) return 'NO-INPUT'; i.scrollIntoView({ block: 'center' }); i.focus(); return document.activeElement === i ? 'FOCUSED' : 'NOT-FOCUSED'; })()`) === 'FOCUSED' ? 'FOCUSED' : null, 6000, 200);
  if (foc !== 'FOCUSED') return 'NOT-FOCUSED';
  ab('keyboard', 'type', query);
  const opt = waitForFn(() => abEval(`(() => { const o = (${fold}.querySelector('.ks-fold-inner .celestial-scrollbar > div')); return o ? o.innerText : null; })()`), 10000, 300);
  if (!opt) { abEval(`(() => { const i = ${fold}.querySelector('.ks-fold-inner input'); if (i) i.value=''; return 'CLR'; })()`); return 'NO-DROPDOWN'; }
  abEval(`(() => { const o = ${fold}.querySelector('.ks-fold-inner .celestial-scrollbar > div'); if (!o) return 'NO-OPT'; o.click(); return 'OK'; })()`);
  waitForFn(() => abEval(`!${fold}.querySelector('.ks-fold-inner .celestial-scrollbar')`) === true ? true : null, 5000, 200);
  abEval(`(() => { const t = ${trig}; if (t && t.getAttribute('aria-expanded') === 'true') t.click(); return 'OK'; })()`);
  waitForFn(() => abEval(`(() => { const f = ${fold}; return !f || f.dataset.open === 'false'; })()`) === true ? true : null, 6000, 150);
  const picked = abEval(`(() => { const t = ${trig}; const v = (${fold}.querySelector('.ks-fold-inner input') || {}).value || ''; return (t ? (t.innerText || '') : '').includes(${JSON.stringify(query)}) || v.includes(${JSON.stringify(query)}); })()`);
  return picked === true ? 'OK' : 'NOT-PICKED';
}
function toInputPage() {
  has('.landing-start-btn', 20000);
  click('.landing-start-btn');
  if (!has('.mode-option', 10000)) return false;
  click('.mode-option');
  return !!has('[data-testid="e156-cta"]', 15000);
}
const RESULT_STATE = `(() => { const q = (s) => document.querySelector(s); const cta = q('[data-testid="e1636-paywall-cta"]'); return { resultPage: !!q('.result-page'), paywallSwitch: !!q('[data-testid="e159-scene-switch-paywall"]'), notice: !!q('[data-testid="e1635-prepay-notice"]'), busy: !!(cta && cta.disabled), cashier: !!q('[data-testid="sandbox-cashier"]'), gate: !!q('[data-ks-login-gate]'), anon: !localStorage.getItem('sb-wfkxqhlcgrikxoofjvas-auth-token'), url: location.href }; })()`;
function toResultPage(lang, names, seq) {
  if (!toInputPage()) return false;
  ab('fill', '[data-testid="e156-name-a"]', names[0]);
  ab('fill', '[data-testid="e156-name-b"]', names[1]);
  typeDates(lang, seq);
  if (!dateDigitsOk()) { info('日期丢键', 'DROPPED-KEYS'); return false; }
  for (const idx of [0, 1]) { const r = pickCity(idx, lang); if (r !== 'OK') info(`${lang} 城市 #${idx + 1}`, String(r)); }
  click('[data-testid="e156-cta"]');
  return !!waitForFn(() => { const st = abEval(RESULT_STATE); return st && st.resultPage === true ? true : null; }, 60000, 600);
}
const settlePaywall = (ms = 60000) => waitForFn(() => { const s = abEval(RESULT_STATE); return s && s.resultPage && s.paywallSwitch === true && s.notice === true && s.busy === false && s.cashier === false && s.gate === false ? s : null; }, ms, 600);

/* ── 登录门探针（纯 ASCII 投递） ── */
const GATE_SEL = '[data-ks-login-gate], [data-testid="wealth-login-gate"]';
const GATE_PROBE = `(() => {
  const f = (n) => Math.round(n * 100) / 100;
  const vis = (el) => !!(el && el.getBoundingClientRect().width > 0 && el.getBoundingClientRect().height > 0 && getComputedStyle(el).visibility !== 'hidden' && getComputedStyle(el).display !== 'none');
  const R = (el) => { if (!el) return null; const b = el.getBoundingClientRect(); return { l: f(b.left), r: f(b.right), t: f(b.top), b: f(b.bottom), w: f(b.width), h: f(b.height) }; };
  const g = document.querySelector(${q(GATE_SEL)});
  const card = g ? g.firstElementChild : null;
  const email = g ? g.querySelector('[data-testid="gate-email"]') : null;
  const send = g ? g.querySelector('[data-testid="gate-send-code"]') : null;
  const google = g ? g.querySelector('[data-testid="gate-google"]') : null;
  const inCard = (el) => { if (!el || !card) return false; const a = el.getBoundingClientRect(), c = card.getBoundingClientRect(); return a.left >= c.left - 0.5 && a.right <= c.right + 0.5 && a.top >= c.top - 0.5 && a.bottom <= c.bottom + 0.5; };
  const topmost = (el) => { if (!el) return false; const b = el.getBoundingClientRect(); const x = document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2); return !!x && (x === el || el.contains(x) || (x && x.contains(el))); };
  return { gate: !!g, mode: g ? g.getAttribute('data-ks-login-gate') : null, role: g ? g.getAttribute('role') : null,
    card: R(card), cardSw: card ? card.scrollWidth : null, cardCw: card ? card.clientWidth : null,
    email: R(email), emailVis: vis(email), emailIn: inCard(email), emailTop: topmost(email), send: R(send), sendVis: vis(send), sendIn: inCard(send), sendTop: topmost(send),
    google: R(google), googleVis: vis(google), cash: !!document.querySelector('[data-testid="sandbox-cashier"]'),
    iw: innerWidth, ih: innerHeight, dSw: document.documentElement.scrollWidth, dCw: document.documentElement.clientWidth };
})()`;
const PILL_PROBE = `(() => {
  const f = (n) => Math.round(n * 100) / 100;
  const p = document.querySelector('[data-testid="e1637-login-pill"]');
  if (!p) return { pill: false, iw: innerWidth };
  const b = p.getBoundingClientRect();
  const cs = getComputedStyle(p);
  const x = document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2);
  return { pill: true, state: p.getAttribute('data-state'), tag: p.tagName, txt: (p.innerText || '').replace(/\\s+/g, ' ').trim(), title: p.getAttribute('title') || '', aria: p.getAttribute('aria-label') || '',
    r: { l: f(b.left), r: f(b.right), t: f(b.top), b: f(b.bottom), w: f(b.width), h: f(b.height) }, pos: cs.position, top: (x === p || p.contains(x)), iw: innerWidth, ih: innerHeight, dSw: document.documentElement.scrollWidth, dCw: document.documentElement.clientWidth };
})()`;
const waitGate = (ms = 15000) => waitForFn(() => { const g = abEval(GATE_PROBE); return g && g.gate === true && g.emailVis === true ? g : null; }, ms, 250);
const waitGateGone = (ms = 15000) => waitForFn(() => { const s = abEval(RESULT_STATE); return s && s.gate === false ? s : null; }, ms, 250);
const closeGate = () => clickJs(`[...document.querySelectorAll(${q(GATE_SEL + ' button')})].pop()`);
const inView = () => abEval(`(() => { const n = document.querySelector('[data-testid="e1635-prepay-notice"]'); if (!n) return 'NO-NOTICE'; const st = n.parentElement; const host = st.parentElement || st; host.scrollIntoView({ block: 'center', inline: 'nearest' }); return 'SCROLLED'; })()`);

/** 登录门断言（A/D 共用）：门唤出＋邮箱输入框/发码键直接可见可点＋Google 同屏＋收银台缺席＋门体在视口内零溢出 */
function gateChecks(t, g, tgMode) {
  check(`${t} A1 匿名点付费键 ⇒ 登录门唤出（${tgMode || 'purchase'}）`, !!g && g.gate === true && g.role === 'dialog' && (!tgMode || g.mode === tgMode), g ? `mode=${g.mode} role=${g.role}` : 'NO-GATE ' + q(abEval(RESULT_STATE)));
  check(`${t} A2 邮箱输入框与发码键直接可见可点（同屏于门卡内、未被遮挡）`, !!g && g.emailVis === true && g.emailIn === true && g.emailTop === true && g.sendVis === true && g.sendIn === true && g.sendTop === true, g ? `email=${q(g.email)} send=${q(g.send)}` : '');
  check(`${t} Google 一键登录同屏直出`, !!g && g.googleVis === true && !!g.card && g.google && g.google.t < g.email.t, g && g.google ? `google.top=${g.google.t} email.top=${g.email.t}` : '');
  check(`${t} A3 沙盒收银台不得出现`, !!g && g.cash === false, g ? `cashier=${g.cash}` : '');
  check(`${t} 门卡在视口内＋零横向溢出`, !!g && !!g.card && g.card.l >= -0.5 && g.card.r <= g.iw + 0.5 && g.card.t >= -0.5 && g.card.b <= g.ih + 0.5 && g.cardSw <= g.cardCw + 1 && g.dSw <= g.dCw + 1, g && g.card ? `card=${q(g.card)} viewport=${g.iw}x${g.ih} sw${g.cardSw}/cw${g.cardCw}` : '');
}
/** 关门后断言：门消失＋付费墙在场＋主 CTA 支付锁复位 */
function closedChecks(t, sel) {
  const s = waitForFn(() => { const x = abEval(RESULT_STATE); return x && x.gate === false && x.cashier === false ? x : null; }, 15000, 250);
  const dis = abEval(`(() => { const el = document.querySelector(${q(sel)}); return el ? el.disabled : null; })()`);
  check(`${t} 关闭登录门 ⇒ 门消失、收银台缺席、付费键支付锁复位`, !!s && dis === false, `state=${s ? 'closed' : 'STILL-OPEN'} disabled=${dis}`);
}

/* ── 匿名接口 401（B 段；纯 Node fetch，零会话） ── */
async function apiStatus(pathname, body, headers) {
  const r = await fetch(`${BASE}${pathname}`, { method: 'POST', headers: { 'Content-Type': 'application/json', ...(headers || {}) }, body: JSON.stringify(body), signal: AbortSignal.timeout(30000) }).catch(() => null);
  if (!r) return { status: 0, body: null };
  return { status: r.status, body: await r.json().catch(() => null) };
}

/* ── 测试会话铸造（admin generate_link；密钥只进子进程参数，不落日志） ── */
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
    } catch (e) { return null; }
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
const injectSession = (sess) => abEval(`(() => { localStorage.setItem(${q(SB_STORAGE_KEY)}, ${q(JSON.stringify(sess))}); ['ks_just_logged_in', 'ks_payment_success'].forEach((k) => { sessionStorage.removeItem(k); localStorage.removeItem(k); }); return 'INJECTED'; })()`);
const authed = (sess) => ({ Authorization: `Bearer ${sess.access_token}`, 'Content-Type': 'application/json' });
const me = async (sess) => {
  for (let i = 0; i < 4; i++) {
    const r = await fetch(`${BASE}/api/me`, { headers: authed(sess), signal: AbortSignal.timeout(30000) }).catch(() => null);
    if (r && r.ok) { const j = await r.json().catch(() => null); if (j && typeof j.hasPaidEntitlement === 'boolean') return j; }
    sleep(1500);
  }
  return {};
};
const resetAccount = async (sess, label) => {
  // 🔴 12-06 血训：keep-alive 连接被服务端回收后复用 POST ⇒ fetch 直接 reject（status=null）⇒ 带退避重试 3 次
  let status = null; let b = {};
  for (let attempt = 0; attempt < 3; attempt++) {
    const r = await fetch(`${BASE}/api/sandbox/reset-purchase`, { method: 'POST', headers: authed(sess), body: '{}', signal: AbortSignal.timeout(30000) }).catch(() => null);
    status = r ? r.status : null;
    b = r ? await r.json().catch(() => ({})) : {};
    if (r && r.ok && b.success) break;
    sleep(1500);
  }
  info(`复位 ${label}`, `status=${status} success=${b.success}`);
  return !!(status === 200 && b.success);
};
/** 段首保障干净态：锁＋权益皆清（专用测试号专用；禁用于常驻账号） */
async function cleanAccount(email, label) {
  const sess = await mintTesterSession(email);
  if (!sess) return null;
  const before = await me(sess);
  if (before.lockedLocale || before.hasPaidEntitlement) await resetAccount(sess, label);
  return sess;
}

/* ── 灵宠助手（沿 e1635-verify） ── */
const SIG = '1990-06-15|12:00|30.57|104.06|Asia/Shanghai';
const HOME_PROBE = `(() => {
  const vis = (el) => !!(el && el.getBoundingClientRect().width > 0 && getComputedStyle(el).visibility !== 'hidden' && getComputedStyle(el).display !== 'none');
  const card = document.querySelector('[data-testid="familiar-home-card"]');
  const bo = document.querySelector('.ks-fam-breakout');
  const lk = document.querySelector('[data-testid="e1635-lang-locked"]');
  return { landing: !!document.querySelector('.landing-start-btn'), lang: document.documentElement.lang, url: location.href,
    card: !!card, cardVis: vis(card), breakout: vis(bo), cta: !!document.querySelector('[data-testid="familiar-chat-cta"]'), sheet: !!document.querySelector('.ks-chat-sheet'),
    locked: !!lk, tok: (sessionStorage.getItem('ks_access_token') || '').length, pillIn: !!document.querySelector('[data-testid="e1637-login-pill"]') };
})()`;
/** 首页账号态诊断（登录态/快照/页内 /api/me 真值；不打印令牌） */
const HOME_DIAG = `(async () => {
  let tok = ''; let uid = '';
  try { const s = JSON.parse(localStorage.getItem(${q(SB_STORAGE_KEY)} || 'null')); tok = (s && s.access_token) || ''; uid = (s && s.user && s.user.id) || ''; } catch (_) {}
  let me = null;
  if (tok) { try { const r = await fetch('/api/me', { headers: { Authorization: 'Bearer ' + tok } }); me = r.ok ? await r.json() : { status: r.status }; } catch (e) { me = { err: String(e) }; } }
  let snap = null; try { snap = JSON.parse(localStorage.getItem('ks_e1635_account') || 'null'); } catch (_) {}
  return { tok: tok.length, uid, me: me && { userId: me.userId, paid: me.hasPaidEntitlement, lock: me.lockedLocale, status: me.status }, snap: snap && { userId: snap.userId, lock: snap.lockedLocale }, lang: document.documentElement.lang };
})()`;
const settleHome = (ms = 25000) => waitForFn(() => { const h = abEval(HOME_PROBE); return h && h.landing ? h : null; }, ms, 500);
function seedFamiliar(lang, mode) {
  const seed = asciiJs({ profile: { name: 'Luna', relation_mode: mode, sun: '狮子座', moon: '双子座', asc: '天蝎座' }, triad: { sun: '狮子座' }, persisted: true, adoptedAt: new Date().toISOString(), chartSig: SIG });
  abEval(`(() => { localStorage.setItem('ks_familiar', JSON.stringify(${seed})); return 'SEEDED'; })()`);
}
/** 已付费会话 ⇒ 种灵宠 ⇒ 刷新 ⇒ 点灵宠头 ⇒ 气泡 CTA ⇒ 对话舱 */
function openSheetAs(lang, mode = 'girlfriend') {
  ab('open', `${BASE}/?lang=${lang}`);
  if (!has('.landing-start-btn', 25000)) return false;
  seedFamiliar(lang, mode);
  ab('reload');
  if (!has('.landing-start-btn', 25000)) return false;
  has('[data-testid="familiar-home-card"]', 15000);
  for (let attempt = 0; attempt < 6; attempt++) {
    abEval(`(() => { const z = document.querySelector('.ks-fam-breakout .ks-fam-zone-head'); if (!z) return 'NO-HEAD'; z.click(); return 'TAPPED'; })()`);
    if (has('[data-testid="familiar-chat-cta"]', 4000)) break;
  }
  if (clickJs(`document.querySelector('[data-testid="familiar-chat-cta"]')`) !== 'CLICKED') return false;
  return !!has('.ks-chat-sheet', 12000);
}

/* ═══════════════ 主流程 ═══════════════ */
const _rt = Date.now();
const _dy = (base, yOff, mOff, dOff) => `${base + (yOff % 18)}${String(1 + (mOff % 12)).padStart(2, '0')}${String(1 + (dOff % 28)).padStart(2, '0')}`;
const SEQ = (process.env.KS_SEQ || `${_dy(1975, _rt, _rt >> 3, _rt >> 5)},${_dy(1988, (_rt >> 7), _rt >> 9, _rt >> 11)}`).split(',');
const NEW_BIRTH = 'birth=1988-08-08&time=09:30&birthLat=31.2304&birthLon=121.4737&birthTz=Asia/Shanghai';
const NAMES = (lang) => (lang === 'zh' ? ['山子', '北辰'] : lang === 'th' ? ['Mali', 'Somchai'] : ['Shanzi', 'North']);
// /result 四档：主 CTA＝$4.99 单次；其余三档走 e162-tier-<sku>
const RESULT_TIERS = [{ sel: '[data-testid="e1636-paywall-cta"]', label: '$4.99' }, ...SKU.E162_PAYWALL_ORDER.slice(1).map((k) => ({ sel: `[data-testid="e162-tier-${k}"]`, label: `$${({ resonance_bundle_3: '9.99', kindred_pass_monthly: '19.99', kindred_vip_annual: '119.99' })[k]}` }))];
const WEALTH_TIERS = [0, 1, 2].map((i) => ({ sel: `[data-testid="e1636-wealth-paywall-card"] button:nth-of-type(${i + 1})`, label: ['wealth $4.99', '$19.99', '$119.99'][i] }));
const byIdx = (sel, i) => `[...document.querySelectorAll(${q(sel)})][${i}]`;
const openResult = (lang) => {
  ab('open', `${BASE}/?lang=${lang}`);
  waitForFn(() => abEval('!!document.body && document.body.innerText.length > 20'), 20000);
  abEval(`(() => { try { localStorage.clear(); sessionStorage.clear(); } catch (_) { return 'BLOCKED'; } return 'CLEARED'; })()`);
  ab('open', `${BASE}/?lang=${lang}`);
  waitForFn(() => abEval('!!document.body && document.body.innerText.length > 20'), 20000);
  let ok = toResultPage(lang, NAMES(lang), SEQ);
  if (!ok) { ab('open', `${BASE}/?lang=${lang}`); waitForFn(() => abEval('!!document.body && document.body.innerText.length > 20'), 20000); ok = toResultPage(lang, NAMES(lang), SEQ); }
  return ok;
};
const toScene = (scene) => {
  const pill = `[data-testid="e156-pills-paywall-${scene}"]`;
  if (abEval(`(() => { const p = document.querySelector(${q(pill)}); return p ? p.dataset.on === 'true' : null; })()`) !== true) {
    if (clickJs(`document.querySelector(${q(pill)})`) !== 'CLICKED') return false;
  }
  return !!waitForFn(() => { const s = abEval(RESULT_STATE); return s && s.paywallSwitch === true && s.notice === true && s.busy === false && s.gate === false && abEval(`(() => { const p = document.querySelector(${q(pill)}); return p ? p.dataset.on === 'true' : false; })()`) === true ? s : null; }, 90000, 600);
};
console.log(`E163.7 强制登录门验收 | BASE ${BASE}${IS_PROD ? ' (PROD：只跑匿名只读段)' : ''} | SEG ${SEG.join(',')} | LANGS ${LANGS.join(',')} | SCENES ${SCENES.join(',')} | SEQ ${SEQ.join(' × ')}`);

let freeSess = null;
try {
  /* ═══════════ A · 匿名强制登录门（/result 三场景 × 四档 ＋ /wealth/report）＋ D1 顶栏登录胶囊 ═══════════ */
  if (want('A')) {
    for (const [vw, vh, vname] of VIEWPORTS) {
      ab('set', 'viewport', String(vw), String(vh));
      for (const lang of LANGS) {
        const ok = openResult(lang);
        if (!ok) { check(`${vname}/${lang} /result 结果页落定`, false, 'NO-RESULT'); shot(`${vname}-${lang}-NO-RESULT.png`); continue; }
        /* D1：顶栏登录胶囊（未登录） */
        const pill = waitForFn(() => { const p = abEval(PILL_PROBE); return p && p.pill === true && p.state === 'out' ? p : null; }, 20000, 400);
        check(`${vname}/${lang} D1 顶栏「登录」入口在位（右上角锚位、可点、未被遮挡、未登录态）`, !!pill && pill.tag === 'BUTTON' && pill.top === true && pill.pos === 'fixed' && Math.abs(pill.dCw - 28 - pill.r.r) <= 1.5 && pill.r.t >= 20 && pill.r.t <= 30 && pill.r.l > pill.iw * 0.5 && pill.dSw <= pill.dCw + 1, pill ? `${q({ state: pill.state, txt: pill.txt, r: pill.r, iw: pill.iw })}` : 'NO-PILL');
        check(`${vname}/${lang} D1 登录胶囊文案＝六语字典 signIn`, !!pill && pill.txt.endsWith(GATE_CORE.loginGateText('signIn', lang)), pill ? `got=${q(pill.txt)} want=${q(GATE_CORE.loginGateText('signIn', lang))}` : '');
        for (const scene of SCENES) {
          if (!toScene(scene)) { check(`${vname}/${lang} /result?scene=${scene} 场景付费墙落定`, false, q(abEval(RESULT_STATE))); shot(`${vname}-${lang}-${scene}-UNSETTLED.png`); continue; }
          check(`${vname}/${lang} /result?scene=${scene} 匿名态付费墙在场（未点前：零登录门、零收银台）`, (() => { const s = abEval(RESULT_STATE); return !!(s && s.anon === true && s.gate === false && s.cashier === false); })(), '');
          if (scene === SCENES[0]) shot(`${vname}-${lang}-pill-top.png`);
          inView();
          RESULT_TIERS.forEach((tier, ti) => {
            const t = `${vname}/${lang} /result?scene=${scene} ${tier.label}`;
            const before = abEval(`(() => { const el = document.querySelector(${q(tier.sel)}); return el ? { n: el.innerText.length, dis: el.disabled } : null; })()`);
            if (!before) { check(`${t} 付费键在场`, false, 'NO-BUTTON ' + tier.sel); return; }
            const r = clickJs(`document.querySelector(${q(tier.sel)})`);
            const g = waitGate(15000);
            gateChecks(t, g);
            check(`${t} 点击前收银台缺席`, true, `btn=${before.n}ch disabled=${before.dis} click=${r}`);
            if (ti === 0 && scene === SCENES[0]) {
              // 首档：填入合法邮箱 ⇒ 发码键由禁用转可用（不点击：零邮件外发）
              ab('fill', '[data-ks-login-gate] [data-testid="gate-email"]', 'qa-e1637@example.com');
              const sendDis = abEval(`(() => { const b = document.querySelector('[data-ks-login-gate] [data-testid="gate-send-code"]'); return b ? b.disabled : null; })()`);
              check(`${t} 填入邮箱 ⇒ 发码键转为可点`, sendDis === false, `disabled=${sendDis}`);
              shot(`${vname}-${lang}-${scene}-gate.png`);
            }
            closeGate();
            closedChecks(t, tier.sel);
          });
        }
        /* /wealth/report */
        ab('open', `${BASE}/wealth/report?${NEW_BIRTH}&lang=${lang}`);
        const wt = `${vname}/${lang} /wealth/report`;
        const wok = has('[data-testid="e1636-wealth-paywall-card"]', 45000) && abEval(GATE_PROBE)?.cash === false;
        if (!wok) { check(`${wt} 付费墙落定`, false, 'NO-PAYWALL'); shot(`${vname}-${lang}-wealth-NO-PAYWALL.png`); continue; }
        const wpill = waitForFn(() => { const p = abEval(PILL_PROBE); return p && p.pill === true && p.state === 'out' ? p : null; }, 15000, 400);
        check(`${wt} D1 顶栏「登录」入口在位（右上角锚位、可点、未被遮挡）`, !!wpill && wpill.tag === 'BUTTON' && wpill.top === true && Math.abs(wpill.dCw - 28 - wpill.r.r) <= 1.5 && wpill.r.t >= 20 && wpill.r.t <= 30, wpill ? q(wpill.r) : 'NO-PILL');
        inView();
        const wbuttons = abEval(`(() => [...document.querySelectorAll('[data-testid="e1636-wealth-paywall-card"] button')].map((b, i) => ({ i, dis: b.disabled, txt: (b.innerText || '').replace(/\\s+/g, ' ').trim().slice(0, 40) })))()`);
        info(`${wt} 财富付费键`, q(wbuttons));
        WEALTH_TIERS.forEach((tier, idx) => {
          const t = `${wt} ${tier.label}`;
          const r = clickJs(byIdx('[data-testid="e1636-wealth-paywall-card"] button', idx));
          const g = waitGate(15000);
          gateChecks(t, g);
          if (idx === 0) shot(`${vname}-${lang}-wealth-gate.png`);
          closeGate();
          closedChecks(t, '[data-testid="e1636-wealth-paywall-card"] button');
          info(`${t} 点击`, String(r));
        });
        shot(`${vname}-${lang}-wealth.png`);
      }
    }
  }

  /* ═══════════ B · 匿名接口强鉴权 ═══════════ */
  if (want('B')) {
    const stale = { Authorization: 'Bearer e1637-stale-token' };
    for (const plan of ['single_report', 'resonance_bundle_3', 'kindred_pass_monthly', 'kindred_vip_annual']) {
      const a = await apiStatus('/api/sandbox/complete', { plan });
      check(`B1 匿名 /api/sandbox/complete ${plan} ⇒ 401 AUTH_REQUIRED`, a.status === 401 && a.body && a.body.code === 'AUTH_REQUIRED' && a.body.granted === undefined, `status=${a.status} body=${q(a.body)}`);
      const c = await apiStatus('/api/create-checkout', { plan });
      check(`B3 匿名 /api/create-checkout ${plan} ⇒ 401 AUTH_REQUIRED`, c.status === 401 && c.body && c.body.code === 'AUTH_REQUIRED', `status=${c.status} body=${q(c.body)}`);
      const c2 = await apiStatus('/api/create-checkout', { plan }, stale);
      check(`B3 失效 token /api/create-checkout ${plan} ⇒ 401 AUTH_REQUIRED`, c2.status === 401 && c2.body && c2.body.code === 'AUTH_REQUIRED', `status=${c2.status} body=${q(c2.body)}`);
    }
    const a2 = await apiStatus('/api/sandbox/complete', { plan: 'single_report' }, stale);
    check(`B1 失效 token /api/sandbox/complete ⇒ 401 AUTH_REQUIRED`, a2.status === 401 && a2.body && a2.body.code === 'AUTH_REQUIRED', `status=${a2.status} body=${q(a2.body)}`);
    const b = await apiStatus('/api/sandbox/redeem', { code: 'E1637-PROBE' });
    check(`B2 匿名 /api/sandbox/redeem ⇒ 401 AUTH_REQUIRED`, b.status === 401 && b.body && b.body.code === 'AUTH_REQUIRED', `status=${b.status} body=${q(b.body)}`);
    const b2 = await apiStatus('/api/sandbox/redeem', { code: 'E1637-PROBE' }, stale);
    check(`B2 失效 token /api/sandbox/redeem ⇒ 401 AUTH_REQUIRED`, b2.status === 401 && b2.body && b2.body.code === 'AUTH_REQUIRED', `status=${b2.status} body=${q(b2.body)}`);
    // 匿名报告生成被拒（沙盒匿名豁免已封）：401/402 皆算闭合，绝不可 200
    const d = await apiStatus('/api/ai-advisor', { d1: SEQ[0], d2: SEQ[1], lang: 'zh', reportType: 'monthly', scene: 'romance', stream: false });
    check(`B4 匿名 /api/ai-advisor（月报）被拒（非 200；沙盒匿名豁免 sandbox_anonymous 已封）`, d.status === 401 || d.status === 402, `status=${d.status} body=${q(d.body).slice(0, 160)}`);
    const st = await apiStatus('/api/sandbox/status', {});
    info('沙盒态探测（仍匿名可用，仅供 UI 判别）', `status=${st.status} sandbox=${st.body && st.body.sandbox}`);
  }

  /* ═══════════ C · 登录后无感续接 ＋ D2 已登录账号态（仅本地；产线禁写） ═══════════ */
  if (want('C') && !IS_PROD) {
    const tg = 'C/login-resume';
    ab('set', 'viewport', '1440', '900');
    freeSess = await cleanAccount(FREE_EMAIL, '+free');
    if (!freeSess) { check(`${tg} +free 会话铸造`, false, 'NO-SESSION'); }
    else {
      const m0 = await me(freeSess);
      check(`${tg} 段首：+free 干净态（未付费、未锁）`, m0.hasPaidEntitlement === false && !m0.lockedLocale, q({ paid: m0.hasPaidEntitlement, lock: m0.lockedLocale }));
      const ok = openResult('zh');
      if (!ok) { check(`${tg} 结果页落定`, false, 'NO-RESULT'); }
      else if (!toScene('friendship')) { check(`${tg} 挚友场景付费墙落定`, false, q(abEval(RESULT_STATE))); }
      else {
        inView();
        clickJs(`document.querySelector('[data-testid="e162-tier-resonance_bundle_3"]')`);
        const g0 = waitGate(15000);
        check(`${tg} C1 匿名点 $9.99 ⇒ 登录门（purchase）`, !!g0 && g0.mode === 'purchase' && g0.emailVis === true && g0.cash === false, g0 ? `mode=${g0.mode}` : 'NO-GATE');
        check(`${tg} C1 购买意图已落 E72 意图键（供 Google 回跳冷启动续单）`, abEval(`localStorage.getItem('ks_pending_checkout_plan')`) === 'resonance_bundle_3', String(abEval(`localStorage.getItem('ks_pending_checkout_plan')`)));
        // 页内邮箱验证码通道：发码/验码网络层回填（otp ⇒ 空成功；verify ⇒ admin 铸得的真实会话）⇒ 零邮件外发、走组件真实 signInWithOtp → verifyOtp 代码路径
        abEval(`(() => {
          const orig = window.fetch.bind(window);
          const sess = ${asciiJs(freeSess)}; // 🔴 12-06 血训：须投递对象字面量（曾误投 JSON 字符串 ⇒ 回包体成字符串 ⇒ verifyOtp 无 session ⇒ 门内报「登录未完成」）
          const js = (b) => new Response(JSON.stringify(b), { status: 200, headers: { 'Content-Type': 'application/json' } });
          window.fetch = async (input, init) => {
            const url = typeof input === 'string' ? input : (input && input.url) || '';
            if (/\\/auth\\/v1\\/otp(\\?|$)/.test(url)) return js({});
            if (/\\/auth\\/v1\\/verify(\\?|$)/.test(url)) return js(sess);
            return orig(input, init);
          };
          return 'FETCH-PATCHED';
        })()`);
        ab('fill', '[data-testid="gate-email"]', FREE_EMAIL);
        clickJs(`document.querySelector('[data-testid="gate-send-code"]')`);
        const codeStep = has('[data-testid="gate-code"]', 15000);
        check(`${tg} C1 邮箱 ${FREE_EMAIL} 发码 ⇒ 进入验证码步骤`, codeStep === true, '');
        shot('e1637-C-gate-code.png');
        ab('fill', '[data-testid="gate-code"]', '123456');
        clickJs(`document.querySelector('[data-testid="gate-verify"]')`);
        const cashier = waitForFn(() => { const c = abEval(`(() => { const el = document.querySelector('[data-testid="sandbox-cashier"]'); return el ? { plan: el.getAttribute('data-sandbox-plan'), gate: !!document.querySelector(${q(GATE_SEL)}) } : null; })()`); return c && c.plan === 'resonance_bundle_3' && c.gate === false ? c : null; }, 30000, 300);
        check(`${tg} C1 验证通过 ⇒ 登录门自动关闭 ＋ 无感续接原所选 $9.99 沙盒收银台`, !!cashier, cashier ? `plan=${cashier.plan}` : 'NO-CASHIER ' + q(abEval(RESULT_STATE)));
        check(`${tg} C1 续单后购买意图键已清（不留陈年意图）`, abEval(`localStorage.getItem('ks_pending_checkout_plan')`) === null, String(abEval(`localStorage.getItem('ks_pending_checkout_plan')`)));
        shot('e1637-C-cashier-resumed.png');
        if (cashier) {
          abEval(`(() => { window.__e1637Nav = 1; return 'ARMED'; })()`);
          click('[data-testid="sandbox-pay-btn"]');
          const landed = waitForFn(() => abEval(`(() => !window.__e1637Nav && !!document.querySelector('.result-page') && ((document.body.innerText || '').length > 200))()`), 90000, 700);
          check(`${tg} 模拟付讫 ⇒ 回场结果页`, !!landed, '');
          const m = await me(freeSess);
          check(`${tg} C2 付讫 ⇒ /api/me lockedLocale=zh ＋ hasPaidEntitlement=true（首付语种锁已落）`, m.lockedLocale === 'zh' && m.hasPaidEntitlement === true, q({ lock: m.lockedLocale, paid: m.hasPaidEntitlement, sku: m.firstOrderSku }));
          /* D2：已登录账号态胶囊 */
          const p = waitForFn(() => { const x = abEval(PILL_PROBE); return x && x.pill === true && x.state === 'in' ? x : null; }, 20000, 400);
          const mask = String(FREE_EMAIL).slice(0, 2) + '•••' + String(FREE_EMAIL).slice(String(FREE_EMAIL).lastIndexOf('@'));
          check(`${tg} D2 已登录 ⇒ 顶栏胶囊转账号态（脱敏邮箱；title＝完整邮箱）`, !!p && p.txt.includes(mask) && p.title === FREE_EMAIL, p ? q({ txt: p.txt, title: p.title }) : 'NO-PILL');
          shot('e1637-C-pill-in.png');
          /* C3：首页 🔒 锁定胶囊 */
          ab('open', `${BASE}/?lang=zh`);
          // 锁定胶囊随 /api/me 真值回填（异步）⇒ 须等真值（12-06 血训：首帧即判 ⇒ 假红）
          // 🔴 12-06 血训：等锁之后必须**重读**探针（曾沿用等锁前的旧快照 ⇒ 胶囊已在场仍判红）
          waitForFn(() => { const x = abEval(HOME_PROBE); return x && x.landing ? x : null; }, 20000, 400);
          const _t0 = Date.now();
          const hl = waitForFn(() => { const x = abEval(HOME_PROBE); return x && x.landing && x.locked === true ? x : null; }, 25000, 400);
          info(`${tg} C3 锁定胶囊时延`, `${hl ? ((Date.now() - _t0) / 1000).toFixed(1) + 's' : '>25s'}`);
          const h = hl || abEval(HOME_PROBE);
          info(`${tg} C3 首页诊断`, q(abEval(HOME_DIAG)));
          check(`${tg} C3 首页 🔒 锁定胶囊在场（右上角胶囊变锁定态）`, !!h && h.locked === true, q(h && { locked: h.locked, lang: h.lang }));
          check(`${tg} 首页保持极简：不挂登录胶囊`, !!h && h.pillIn === false, '');
          shot('e1637-C-home-locked.png');
          /* C4：首页解锁灵宠认领 */
          const sheet = openSheetAs('zh', 'girlfriend');
          const hp = abEval(HOME_PROBE);
          check(`${tg} C4 首页解锁灵宠（灵宠显现 ＋ 对话舱可开）`, sheet === true && !!hp && hp.cardVis === true && hp.breakout === true, q(hp && { card: hp.cardVis, bo: hp.breakout, sheet: hp.sheet }));
          shot('e1637-C-familiar-active.png');
          /* C5：跨会话持久化 —— 清空会话存储（仅留登录态），重走同盘 ⇒ 三场景免付费墙 */
          ab('open', `${BASE}/?lang=zh`);
          waitForFn(() => abEval('!!document.body && document.body.innerText.length > 20'), 20000);
          abEval(`(() => { try { sessionStorage.clear(); const keep = localStorage.getItem(${q(SB_STORAGE_KEY)}); localStorage.clear(); if (keep) localStorage.setItem(${q(SB_STORAGE_KEY)}, keep); localStorage.setItem('i18nextLng', 'zh'); } catch (_) {} return 'WIPED'; })()`);
          let re = toResultPage('zh', NAMES('zh'), SEQ);
          if (!re) { ab('open', `${BASE}/?lang=zh`); waitForFn(() => abEval('!!document.body && document.body.innerText.length > 20'), 20000); re = toResultPage('zh', NAMES('zh'), SEQ); }
          if (!re) { check(`${tg} C5 新会话结果页落定`, false, 'NO-RESULT'); }
          else {
            for (const scene of ['romance', 'business', 'friendship']) {
              if (scene !== 'romance') { ab('open', `${BASE}/result?scene=${scene}&lang=zh`); }
              // 会话存储已清 ⇒ 免墙只能来自账号级权益（/api/me 回填）；免墙须连续稳定（防付费墙先出后撤）
              let stable = 0; let s = null;
              waitForFn(() => { const x = abEval(RESULT_STATE); s = x; if (x && x.resultPage === true && x.paywallSwitch === false) { stable++; return stable >= 3 ? true : null; } stable = 0; return null; }, 45000, 600);
              check(`${tg} C5 跨会话 ${scene} 报告持久化（新会话同盘免付费墙、零登录门、零收银台）`, !!s && s.anon === false && s.paywallSwitch === false && s.gate === false && s.cashier === false, s ? q({ anon: s.anon, paywall: s.paywallSwitch, url: s.url }) : 'NO-RESULT ' + q(abEval(RESULT_STATE)));
              if (scene === 'friendship') shot('e1637-C-cross-session.png');
            }
          }
        }
      }
    }
  }

  /* ═══════════ D · 顶栏登录胶囊唤起纯登录门（匿名；本地与产线皆只读） ═══════════ */
  if (want('D')) {
    ab('set', 'viewport', '1440', '900');
    const ok = openResult('zh');
    if (!ok) check('D/zh 结果页落定', false, 'NO-RESULT');
    else {
      abEval(`(() => { localStorage.setItem('ks_pending_checkout_plan', 'resonance_bundle_3'); return 'STALE-SET'; })()`);
      const r = clickJs(`document.querySelector('[data-testid="e1637-login-pill"][data-state="out"]')`);
      const g = waitGate(15000);
      check('D/zh 胶囊唤起纯登录门（mode=login；邮箱输入框与发码键直接可见；收银台缺席）', r === 'CLICKED' && !!g && g.mode === 'login' && g.emailVis === true && g.sendVis === true && g.cash === false, g ? `mode=${g.mode}` : 'NO-GATE');
      shot('e1637-D-login-gate.png');
      closeGate();
      waitGateGone();
      const ctaDis = abEval(`(() => { const el = document.querySelector('[data-testid="e1636-paywall-cta"]'); return el ? el.disabled : null; })()`);
      check('D/zh 关闭纯登录门 ⇒ 回到付费墙（支付键可点）', ctaDis === false, `disabled=${ctaDis}`);
    }
  }
} catch (e) {
  check('脚本异常中断', false, String(e && e.message).slice(0, 300));
} finally {
  /* ═══════════ E · 收口：+free 复位（仅本地 C 段动过账） ═══════════ */
  if (freeSess && !IS_PROD) {
    await resetAccount(freeSess, '+free');
    const m = await me(freeSess);
    check('E 收口：+free 已复位为未付费未锁', m.hasPaidEntitlement === false && !m.lockedLocale, q({ paid: m.hasPaidEntitlement, lock: m.lockedLocale }));
  }
  try { ab('set', 'viewport', '1440', '900'); } catch (_) { /* noop */ }
  try { ab('close', '--all'); } catch (_) { /* noop */ }
}
const pass = results.filter((r) => r.ok).length;
const fail = results.length - pass;
fs.writeFileSync(path.join(OUT, 'results.json'), JSON.stringify({ base: BASE, prod: IS_PROD, langs: LANGS, scenes: SCENES, seg: SEG, pass, fail, results }, null, 2));
console.log(`\n──── E163.7 强制登录门验收 ${pass}/${results.length}${fail ? ` ❌ ${fail} 红` : ' ✅ 全绿'} ────`);
process.exit(fail ? 1 : 0);
