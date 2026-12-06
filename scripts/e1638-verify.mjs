/**
 * scripts/e1638-verify.mjs —— 🏁 E163.8（主公军令 2026-12-06）【「语种已永久锁定」提示卡片锚点校准】真页几何验收
 *   助手区逐行沿 e1637-verify（agent-browser 封装 / 输入页助手 / 测试会话铸造 / 复位）。
 *   L · 本地专用（需落锁）：+free 六语逐语「段首复位 → 该语首付 $4.99 → 落锁」真链 ⇒ 首页 🔒 胶囊（灵宠在场）→ 点开提示卡片
 *       × 三视口（1440×900 桌面 / 640×900 左置布局最窄档 / 390×844 手机）几何断言（getBoundingClientRect 真值）：
 *       ≥640：上沿平齐（≤2px）＋ 净间距 38px≈10mm（±2px）；<640：胶囊正下方 10px、右沿对齐；
 *       两侧沿不贴边（≥8px）、零横向溢出、文字不截断、不与主标题/副标/开始按钮/灵宠重叠、参考系＝胶囊宿主。
 *   P · 产线只读冒烟：+en（生产已锁 en）铸会话注入 ⇒ 仅读 /api/me 与页面渲染，零落库、零复位。
 *   运行：KS_BASE=http://127.0.0.1:4181 node scripts/e1638-verify.mjs（KS_E1638_SEG=L|P；KS_E1638_LANGS=zh,en,fr,es,th,vi；
 *         KS_E1638_TAG=before|after 截图前缀——before＝修复前旧 dist 摸底，预期几何项红）
 *   纪律：只动专用测试号（+free 本地落锁后收尾复位；+en 产线只读）；禁碰常驻账号；严禁向生产库写探针行。
 */
import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import fs from 'node:fs';

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(REPO, 'dev-artifacts', 'e1638-locale-lock-popover');
fs.mkdirSync(OUT, { recursive: true });
const AB_BIN = process.env.KS_AB_BIN || '/Users/apple/.workbuddy/binaries/node/workspace/node_modules/.bin';
const BASE = (process.env.KS_BASE || 'http://127.0.0.1:4181').replace(/\/$/, '');
const IS_PROD = /kindredsouls\.online/.test(BASE);
const SEG = (process.env.KS_E1638_SEG || (IS_PROD ? 'P' : 'L')).split(',').map((s) => s.trim()).filter(Boolean);
const want = (s) => SEG.includes(s) && (IS_PROD ? s === 'P' : s === 'L'); // 产线恒禁 L（落锁写库）
const LANGS = (process.env.KS_E1638_LANGS || 'zh,en,fr,es,th,vi').split(',').map((s) => s.trim()).filter(Boolean);
const VIEWPORTS = [[1440, 900, 'desktop'], [640, 900, 'narrow'], [390, 844, 'mobile']];
const TAG = process.env.KS_E1638_TAG || 'after';
const E1635 = await import(pathToFileURL(path.join(REPO, 'web/src/lib/e1635LocaleLock.mjs')).href);
const SKU = await import(pathToFileURL(path.join(REPO, 'web/src/lib/e162Sku.mjs')).href);
const FREE_EMAIL = process.env.KS_FREE_EMAIL || 'shanzi1800+free@gmail.com';
const EN_EMAIL = process.env.KS_EN_EMAIL || 'shanzi1800+en@gmail.com';

let AB_SESSION = `kse1638-${process.pid}-${Date.now().toString(36)}`;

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
const SIG = '1990-06-15|12:00|30.57|104.06|Asia/Shanghai';
function seedFamiliar(lang, mode) {
  const seed = asciiJs({ profile: { name: 'Luna', relation_mode: mode, sun: '狮子座', moon: '双子座', asc: '天蝎座' }, triad: { sun: '狮子座' }, persisted: true, adoptedAt: new Date().toISOString(), chartSig: SIG });
  abEval(`(() => { localStorage.setItem('ks_familiar', JSON.stringify(${seed})); return 'SEEDED'; })()`);
}
const _rt = Date.now();
const _dy = (base, yOff, mOff, dOff) => `${base + (yOff % 18)}${String(1 + (mOff % 12)).padStart(2, '0')}${String(1 + (dOff % 28)).padStart(2, '0')}`;
const SEQ = (process.env.KS_SEQ || `${_dy(1975, _rt, _rt >> 3, _rt >> 5)},${_dy(1988, (_rt >> 7), _rt >> 9, _rt >> 11)}`).split(',');
const NEW_BIRTH = 'birth=1988-08-08&time=09:30&birthLat=31.2304&birthLon=121.4737&birthTz=Asia/Shanghai';
const NAMES = (lang) => (lang === 'zh' ? ['山子', '北辰'] : lang === 'th' ? ['Mali', 'Somchai'] : ['Shanzi', 'North']);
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

/* ── E163.8 几何探针（纯 ASCII 投递；getBoundingClientRect 真值） ── */
const GEO_PROBE = `(() => {
  const rd = (b) => ({ l: Math.round(b.left * 100) / 100, r: Math.round(b.right * 100) / 100, t: Math.round(b.top * 100) / 100, b: Math.round(b.bottom * 100) / 100, w: Math.round(b.width * 100) / 100, h: Math.round(b.height * 100) / 100 });
  const r = (el) => (el ? rd(el.getBoundingClientRect()) : null);
  const vis = (el) => { if (!el) return false; const b = el.getBoundingClientRect(); const cs = getComputedStyle(el); return b.width > 0 && b.height > 0 && cs.visibility !== 'hidden' && cs.display !== 'none' && Number(cs.opacity) > 0.01; };
  const cap = document.querySelector('[data-testid="e1635-lang-locked"]');
  const tip = document.querySelector('[data-testid="e1635-lock-tooltip"]');
  const host = document.querySelector('[data-testid="e1635-lang-host"]');
  const sw = document.querySelector('button.lang-switch:not(.lang-switch-locked)');
  const txt = tip && tip.querySelector('.ks-e1635-lock-tip-text');
  const badge = tip && tip.querySelector('.ks-e1635-lock-tip-badge');
  const fit = (el) => (el ? { sw: el.scrollWidth, cw: el.clientWidth, sh: el.scrollHeight, ch: el.clientHeight } : null);
  const tr = r(tip);
  const hit = (a, b) => !!(a && b && a.l < b.r && b.l < a.r && a.t < b.b && b.t < a.b);
  const near = [
    ['title', document.querySelector('.input-page .title')], ['subtitle', document.querySelector('.input-page .subtitle')],
    ['start', document.querySelector('.landing-start-btn')], ['familiar', document.querySelector('.ks-fam-breakout')],
    ['familiarCard', document.querySelector('[data-testid="familiar-home-card"]')],
  ].filter(([, el]) => vis(el)).map(([k, el]) => [k, r(el)]);
  const hb = host && cap ? [host.getBoundingClientRect(), cap.getBoundingClientRect()] : null;
  return {
    landing: !!document.querySelector('.landing-start-btn'), lang: document.documentElement.lang, iw: innerWidth, ih: innerHeight,
    cw: document.documentElement.clientWidth, sw: document.documentElement.scrollWidth, bodySw: document.body ? document.body.scrollWidth : 0,
    cap: r(cap), host: r(host), switchRect: r(sw), switchVis: sw ? getComputedStyle(sw).visibility : null,
    tip: tr, tipVis: vis(tip), tipPos: tip ? getComputedStyle(tip).position : null, tipZ: tip ? getComputedStyle(tip).zIndex : null,
    hostPos: host ? getComputedStyle(host).position : null,
    hostEqCap: !!hb && Math.abs(hb[0].left - hb[1].left) < 0.5 && Math.abs(hb[0].right - hb[1].right) < 0.5,
    fit: fit(tip), fitText: fit(txt), fitBadge: fit(badge),
    lines: txt ? Math.round(txt.getBoundingClientRect().height / parseFloat(getComputedStyle(txt).lineHeight || '18')) : 0,
    text: txt ? (txt.innerText || '').replace(/\\s+/g, ' ').trim() : null,
    badgeText: badge ? (badge.innerText || '').replace(/\\s+/g, ' ').trim() : null,
    overlap: near.filter(([, b]) => hit(tr, b)).map(([k]) => k), near: Object.fromEntries(near),
    modal: !!document.querySelector('.lang-modal-option'), pill: !!document.querySelector('[data-testid="e1637-login-pill"]'),
  };
})()`;
const CAP_SEL = '[data-testid="e1635-lang-locked"]';
const bodyReady = () => waitForFn(() => abEval('!!document.body && document.body.innerText.length > 20'), 20000);
const waitLockedHome = (ms = 25000) => waitForFn(() => { const g = abEval(GEO_PROBE); return g && g.landing && g.cap ? g : null; }, ms, 400);
const fitOk = (f) => !!f && f.sw <= f.cw && f.sh <= f.ch;
const rx = (m) => Math.round(m * 100) / 100;

/** 单视口几何断言：点开提示卡片 ⇒ 逐项判读 ⇒ 截图 ⇒ 再点收起 */
function geoChecks(prefix, lang, vw, vh, vpName) {
  const tg = `${prefix}/${vpName}/${lang}`;
  ab('set', 'viewport', String(vw), String(vh));
  // 首页（灵宠在场 ⇒ 卡片不得与其重叠）；锁定胶囊随 /api/me 真值回填（异步）⇒ 等真值后**重读**探针（12-06 血训）
  ab('open', `${BASE}/?lang=${lang}`);
  bodyReady();
  seedFamiliar(lang, 'girlfriend');
  ab('reload');
  const t0 = Date.now();
  const g0 = waitLockedHome();
  info(`${tg} 锁定胶囊时延`, `${g0 ? ((Date.now() - t0) / 1000).toFixed(1) + 's' : '>25s'}`);
  check(`${tg} 🔒 锁定胶囊在场（原胶囊隐藏、语言弹窗缺席）`, !!g0 && g0.switchVis === 'hidden' && g0.modal === false, g0 ? q({ vis: g0.switchVis }) : 'NO-CAPSULE');
  // 灵宠随账号态回填后渐显 ⇒ 等其可见再点胶囊（重叠断言须以灵宠在场为前提）
  const gf = waitForFn(() => { const x = abEval(GEO_PROBE); return x && x.near && x.near.familiar ? x : null; }, 20000, 400);
  check(`${tg} 已付费 ⇒ 首页灵宠在场（重叠断言前提）`, !!gf, gf ? q(gf.near.familiar) : 'NO-FAMILIAR');
  const baseOk = !!g0 && !!g0.switchRect && !!g0.cap && ['l', 'r', 't'].every((k) => Math.abs(g0.cap[k] - g0.switchRect[k]) <= 0.6);
  check(`${tg} 容器基线零偏移（锁定胶囊 rect ＝ 原胶囊 rect）`, baseOk, g0 ? q({ cap: g0.cap, sw: g0.switchRect }) : '');
  if (clickJs(`document.querySelector(${q(CAP_SEL)})`) !== 'CLICKED') { check(`${tg} 点胶囊`, false, 'NO-EL'); return; }
  const g = waitForFn(() => { const x = abEval(GEO_PROBE); return x && x.tip && x.tipVis ? x : null; }, 6000, 200) || abEval(GEO_PROBE);
  const wantTip = E1635.e1635Text('locale_locked_tooltip', lang);
  const wantBadge = E1635.e1635Text('locale_locked_badge', lang);
  check(`${tg} 文案逐字＝权威字典（徽标＋正文）`, !!g && g.text === wantTip && !!g.badgeText && g.badgeText.includes(wantBadge), g ? q({ text: g.text, badge: g.badgeText }) : 'NO-TIP');
  const left = !!g && g.iw >= 640; // ≥640：左置（上沿平齐 × 间距 38px）；<640：回退正下方
  if (left) {
    check(`${tg} G1 上沿平齐：|popover.top − 胶囊.top| ≤ 2`, !!g && Math.abs(g.tip.t - g.cap.t) <= 2, g ? `Δtop=${rx(g.tip.t - g.cap.t)}` : '');
    check(`${tg} G2 间距 10mm：|(胶囊.left − popover.right) − 38| ≤ 2`, !!g && Math.abs((g.cap.l - g.tip.r) - 38) <= 2, g ? `gap=${rx(g.cap.l - g.tip.r)}` : '');
    check(`${tg} 卡片宽 260–300px`, !!g && g.tip.w >= 260 && g.tip.w <= 300, g ? `w=${g.tip.w}` : '');
  } else {
    check(`${tg} G1 手机回退：卡片在胶囊正下方（|top − 胶囊.bottom − 10| ≤ 2）`, !!g && Math.abs(g.tip.t - g.cap.b - 10) <= 2, g ? `Δ=${rx(g.tip.t - g.cap.b)}` : '');
    check(`${tg} G2 手机回退：卡片右沿与胶囊右沿对齐（≤2px）`, !!g && Math.abs(g.tip.r - g.cap.r) <= 2, g ? `Δr=${rx(g.tip.r - g.cap.r)}` : '');
  }
  check(`${tg} G3 左右沿不贴边：popover.left ≥ 8 且 right ≤ 视口 − 8`, !!g && g.tip.l >= 8 && g.tip.r <= g.cw - 8, g ? q({ l: g.tip.l, r: g.tip.r, cw: g.cw }) : '');
  check(`${tg} G4 零横向溢出（scrollWidth ≤ clientWidth）`, !!g && g.sw <= g.cw && g.bodySw <= g.cw + 0.5, g ? q({ sw: g.sw, bodySw: g.bodySw, cw: g.cw }) : '');
  check(`${tg} G5 文字不截断（卡片/正文/徽标 scrollWidth ≤ clientWidth 且 scrollHeight ≤ clientHeight）`, !!g && fitOk(g.fit) && fitOk(g.fitText) && fitOk(g.fitBadge), g ? q({ fit: g.fit, text: g.fitText, badge: g.fitBadge, lines: g.lines }) : '');
  check(`${tg} G6 不与主标题/副标/开始按钮/灵宠重叠`, !!g && g.overlap.length === 0, g ? q({ overlap: g.overlap, near: g.near, tip: g.tip }) : '');
  check(`${tg} G7 参考系＝胶囊宿主（宿主盒＝胶囊盒；卡片 absolute z≥9999；≥1024 宿主 fixed / 否则 absolute）`, !!g && g.hostEqCap === true && g.tipPos === 'absolute' && Number(g.tipZ) >= 9999 && g.hostPos === (g.iw >= 1024 ? 'fixed' : 'absolute'), g ? q({ hostEqCap: g.hostEqCap, tipPos: g.tipPos, tipZ: g.tipZ, hostPos: g.hostPos }) : '');
  shot(`${TAG}-${vpName}-${lang}-lock-popover.png`);
  clickJs(`document.querySelector(${q(CAP_SEL)})`);
  const gone = waitForFn(() => (abEval('!document.querySelector(\'[data-testid="e1635-lock-tooltip"]\')') === true ? true : null), 4000, 150);
  check(`${tg} 再点胶囊 ⇒ 卡片收起`, !!gone, '');
}

/** 逐语换盘：🔴 12-06 血训——上一语付讫＋复位后，同盘签名仍命中服务端短时权益缓存 ⇒ 结果页自动生成撞 401/402 ⇒ 前端 signOut 清会话 ⇒ 成匿名页；落锁只看账号与语种，与盘无关 ⇒ 每语换一对生辰 */
const seqFor = (lang) => { const i = Math.max(0, LANGS.indexOf(lang)); return [_dy(1975, _rt + 7 * i + 3, _rt >> 3, _rt >> 5), _dy(1988, (_rt >> 7) + 5 * i + 2, _rt >> 9, _rt >> 11)]; };

/** 已登录会话 ⇒ 走到 /result 付费墙（清存储→注入会话→重走输入页） */
function openResultAs(sess, lang) {
  const attempt = () => {
    // 先清旧页存储：上一语的账号快照（已锁）会让新页按锁语种纠偏 URL ?lang= ⇒ 目标语落不了地（首发即等满超时）
    abEval(`(() => { try { localStorage.clear(); sessionStorage.clear(); } catch (_) { return 'BLOCKED'; } return 'CLEARED'; })()`);
    ab('open', `${BASE}/?lang=${lang}`);
    if (!has('.landing-start-btn', 25000)) return false;
    // 🔴 12-06 血训：翻页未落地时清存储＋reload 会 reload 上一语旧地址 ⇒ 全程跑在上一语页面 ⇒ 落锁成上一语（fr→en、th→es 实测）
    //    ⇒ 须等「文档语种＋URL lang」皆为目标语再动存储
    if (!waitForFn(() => (abEval(`String(document.documentElement.lang || '').slice(0, 2) === ${q(lang)} && location.search.includes('lang=${lang}')`) === true ? true : null), 15000, 200)) { info(`openResultAs/${lang}`, '新页语种未落定'); return false; }
    abEval(`(() => { try { localStorage.clear(); sessionStorage.clear(); } catch (_) { return 'BLOCKED'; } return 'CLEARED'; })()`);
    injectSession(sess);
    abEval(`(() => { localStorage.setItem('i18nextLng', ${q(lang)}); return 'LNG'; })()`);
    ab('reload');
    if (!has('.landing-start-btn', 25000)) return false;
    if (!waitForFn(() => (abEval(`String(document.documentElement.lang || '').slice(0, 2) === ${q(lang)}`) === true ? true : null), 15000, 200)) { info(`openResultAs/${lang}`, 'reload 后语种漂移'); return false; }
    if (!waitForFn(() => (abEval(`!!localStorage.getItem(${q(SB_STORAGE_KEY)})`) === true ? true : null), 6000, 200)) { info(`openResultAs/${lang}`, '会话未驻留'); return false; }
    if (process.env.KS_E1638_TRACE === '1') abEval(`(() => { const K = ${q(SB_STORAGE_KEY)}; window.__e1638log = []; const rm = Storage.prototype.removeItem; Storage.prototype.removeItem = function (k) { if (k === K) { try { window.__e1638log.push('RM@' + location.pathname + ':' + String(new Error().stack || '').split(String.fromCharCode(10)).slice(1, 6).join('|').slice(0, 700)); } catch (_) {} } return rm.apply(this, arguments); }; const of = window.fetch.bind(window); window.fetch = async (i, init) => { const r = await of(i, init); try { if (r.status >= 400) window.__e1638log.push('HTTP ' + r.status + ' ' + String(typeof i === 'string' ? i : i.url).slice(0, 140)); } catch (_) {} return r; }; return 'ARMED'; })()`);
    const __ok = toResultPage(lang, NAMES(lang), seqFor(lang));
    if (process.env.KS_E1638_TRACE === '1') info('TRACE ' + lang, q({ doc: abEval('String(window.__e1638log && window.__e1638log.length)'), log: abEval('JSON.stringify((window.__e1638log || []).slice(0, 12))') }));
    return __ok;
  };
  let ok = attempt();
  if (!ok) ok = attempt();
  return ok;
}

/** 本地专用：+free 以 ${lang} 首付 $4.99 ⇒ 落锁（段首保障干净态） */
async function lockAsFree(sess, lang) {
  const tg = `L/lock-${lang}`;
  ab('set', 'viewport', '1440', '900');
  const before = await me(sess);
  if (before.lockedLocale || before.hasPaidEntitlement) await resetAccount(sess, '+free');
  const m0 = await me(sess);
  check(`${tg} 段首：+free 干净态（未付费、未锁）`, m0.hasPaidEntitlement === false && !m0.lockedLocale, q({ paid: m0.hasPaidEntitlement, lock: m0.lockedLocale }));
  if (!openResultAs(sess, lang)) { check(`${tg} 结果页落定`, false, 'NO-RESULT'); return false; }
  check(`${tg} 结果页语种＝${lang}（落锁钥匙＝页面语种）`, abEval(`String(document.documentElement.lang || '').slice(0, 2)`) === lang, String(abEval(`document.documentElement.lang + location.search`)));
  const sessDiag = () => q({ anon: abEval(`!localStorage.getItem(${q(SB_STORAGE_KEY)})`), tok: abEval(`(sessionStorage.getItem('ks_access_token') || '').length`), gate: abEval(`!!document.querySelector('[data-ks-login-gate]')`) });
  info(`${tg} 结果页会话态`, sessDiag());
  const pw = settlePaywall(45000);
  info(`${tg} 付费墙等待后`, sessDiag());
  check(`${tg} 付费墙落定（主 CTA 可点、零登录门、零收银台）`, !!pw, pw ? '' : q(abEval(RESULT_STATE)));
  if (!pw) { shot(`${TAG}-FAIL-paywall-${lang}.png`); return false; }
  check(`${tg} /result 不挂语言胶囊（内页右上角仅登录胶囊 ⇒ 无重叠之虞）`, abEval('!!document.querySelector(".lang-switch, .ks-e1635-lang-host")') === false && abEval('!!document.querySelector(\'[data-testid="e1637-login-pill"]\')') === true, '');
  clickJs(`document.querySelector('[data-testid="e1636-paywall-cta"]')`);
  const c = waitForFn(() => { const x = abEval(`(() => { const el = document.querySelector('[data-testid="sandbox-cashier"]'); return el ? { plan: el.getAttribute('data-sandbox-plan'), gate: !!document.querySelector('[data-ks-login-gate]') } : null; })()`); return x && x.gate === false ? x : null; }, 60000, 300);
  // 🔴 12-06 血训：收银台默认档 data-sandbox-plan＝旧档名（compatibility_once 等 single_report 别名）⇒ 须经 e162SkuOf 归一后判读
  const cSku = c ? SKU.e162SkuOf(c.plan) : null;
  check(`${tg} 已登录点 $4.99 ⇒ 直开沙盒收银台（single_report、零登录门）`, !!c && cSku === 'single_report', c ? `plan=${c.plan}` : 'NO-CASHIER ' + q(abEval(RESULT_STATE)));
  if (!c) shot(`${TAG}-FAIL-cashier-${lang}.png`);
  if (!c) return false;
  click('[data-testid="sandbox-pay-btn"]');
  const landed = waitForFn(() => abEval(`(() => !document.querySelector('[data-testid="sandbox-cashier"]') && !!document.querySelector('.result-page') && ((document.body.innerText || '').length > 200))()`), 90000, 700);
  check(`${tg} 模拟付讫 ⇒ 回场结果页`, !!landed, '');
  const m = await me(sess);
  check(`${tg} 付讫 ⇒ /api/me lockedLocale=${lang} ＋ hasPaidEntitlement=true`, m.lockedLocale === lang && m.hasPaidEntitlement === true, q({ lock: m.lockedLocale, paid: m.hasPaidEntitlement, sku: m.firstOrderSku }));
  return m.lockedLocale === lang && m.hasPaidEntitlement === true;
}

console.log(`E163.8 语种锁提示卡片锚点验收 | BASE ${BASE}${IS_PROD ? ' (PROD：只读)' : ''} | SEG ${SEG.join(',')} | LANGS ${LANGS.join(',')}`);

let freeSess = null;
let touched = false;
try {
  if (IS_PROD && SEG.some((s) => s !== 'P')) check('产线禁跑落锁段（L）', false, '已拦截');
  /* ═══════════ L · 本地：六语逐语落锁 ⇒ 三视口几何 ═══════════ */
  if (want('L')) {
    freeSess = await mintTesterSession(FREE_EMAIL);
    if (!freeSess) check('L +free 会话铸造', false, 'NO-SESSION');
    else {
      touched = true;
      for (const lang of LANGS) {
        // 🔴 12-06 血训：refresh token 一次性轮换——上一语流程中客户端已续期 ⇒ 旧副本再注入即撞 /token 400 ⇒ supabase 自清会话 ⇒ 结果页成匿名；每语重铸
        freeSess = await mintTesterSession(FREE_EMAIL) || freeSess;
        let ok = await lockAsFree(freeSess, lang);
        if (!ok) { info(`L/${lang}`, '落锁失败 ⇒ 跳过该语几何'); continue; }
        for (const [vw, vh, vpName] of VIEWPORTS) geoChecks('L', lang, vw, vh, vpName);
      }
    }
  }
  /* ═══════════ P · 产线只读：+en（已锁 en）铸会话注入 ⇒ 三视口几何（零落库、零复位） ═══════════ */
  if (want('P')) {
    const sess = await mintTesterSession(EN_EMAIL);
    if (!sess) check('P +en 会话铸造', false, 'NO-SESSION');
    else {
      const m = await me(sess);
      check('P 只读核账：+en 已付费且锁 en（零写）', m.lockedLocale === 'en' && m.hasPaidEntitlement === true, q({ paid: m.hasPaidEntitlement, lock: m.lockedLocale }));
      if (m.lockedLocale === 'en' && m.hasPaidEntitlement === true) {
        ab('open', `${BASE}/?lang=en`);
        bodyReady();
        injectSession(sess);
        for (const [vw, vh, vpName] of VIEWPORTS) geoChecks('P', 'en', vw, vh, vpName);
      }
    }
  }
} catch (e) {
  check('脚本异常中断', false, String(e && e.message).slice(0, 300));
} finally {
  /* ═══════════ 收口：+free 复位（仅本地 L 段动过账） ═══════════ */
  if (freeSess && touched) {
    await resetAccount(freeSess, '+free');
    const m = await me(freeSess);
    check('收口：+free 已复位为未付费未锁', m.hasPaidEntitlement === false && !m.lockedLocale, q({ paid: m.hasPaidEntitlement, lock: m.lockedLocale }));
  }
  try { ab('set', 'viewport', '1440', '900'); } catch (_) { /* noop */ }
  try { ab('close', '--all'); } catch (_) { /* noop */ }
}
const pass = results.filter((r) => r.ok).length;
const fail = results.length - pass;
fs.writeFileSync(path.join(OUT, `results-${TAG}-${SEG.join('')}.json`), JSON.stringify({ base: BASE, prod: IS_PROD, tag: TAG, langs: LANGS, seg: SEG, pass, fail, results }, null, 2));
console.log(`\n──── E163.8 语种锁提示卡片锚点验收 [${TAG}] ${pass}/${results.length}${fail ? ` ❌ ${fail} 红` : ' ✅ 全绿'} ────`);
process.exit(fail ? 1 : 0);
