/**
 * scripts/e1635-verify.mjs —— 🏁 E163.5（主公军令 2026-12-05）【账号级首次付费语种永久锁 × 未付费严禁显灵宠/对话框门禁】真页验收
 *   助手区沿 e163/e1625-verify（agent-browser 封装 / 状态探针 / 沙盒收银台 / 测试会话铸造）。
 *   U · 刀二：未付费双隐藏 —— 六语 × 1440×900 / 390×844：匿名＋未付费账号（本地种 ks_familiar ＋ URL free_access=1 两条旧放行道全封）
 *       ⇒ 首页零灵宠角色/零触发器/零对话舱；/result 与 /wealth/report 支付键下 locale_lock_prepay_notice 逐字＝权威字典；
 *       灵宠认领/对话/loops/mood-log 接口匿名与未付费皆 403 E1635_PAID_REQUIRED。
 *   L · 刀一/刀二：首付落锁 —— +free 账号 zh 首付 $4.99 ⇒ /api/me lockedLocale=zh；灵宠激活；胶囊 🔒 锁定态（容器基线零偏移）
 *       ＋ locale_locked_tooltip 逐字；?lang=en 篡改纠正；塔罗/灵宠接口 locale 覆写；Write-Once（二次 en 付费不覆盖）；沙盒重置同步清锁。
 *   T · 刀四：th 首付锁死 ⇒ 真跑 2 轮灵宠对话纯泰语。
 *   R · 刀四（补 E163 遗留物证）：+en 账号 en 首付 $9.99 三场景包 ⇒ 新会话三场景免墙、默认折叠、锁持续。
 *   X · 刀四（补 E163 遗留物证）：en 锁死 ⇒ 真跑 2 轮灵宠对话纯英语。
 *   运行：KS_BASE=http://127.0.0.1:4181 node scripts/e1635-verify.mjs（KS_E1635_QUICK=1 快跑；KS_E1635_SEG=U,L,T,R,X 选段；KS_E1635_LANGS=zh,en,th 选语）
 *   纪律：只动两个专用测试号（+free / +en）；每段起止皆 reset-purchase 复位；禁碰常驻双总监账号；
 *         严禁向生产 Railway 写探针行（写库验收只在本地起服；落锁走 E1635_LOCK_STORE=memory 内存栈）。
 */
import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import fs from 'node:fs';

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(REPO, 'dev-artifacts', 'e1635-verify');
fs.mkdirSync(OUT, { recursive: true });
const AB_BIN = process.env.KS_AB_BIN || '/Users/apple/.workbuddy/binaries/node/workspace/node_modules/.bin';
const BASE = (process.env.KS_BASE || 'http://127.0.0.1:4181').replace(/\/$/, '');
const QUICK = process.env.KS_E1635_QUICK === '1';
const SEG = (process.env.KS_E1635_SEG || 'U,L,T,R,X').split(',').map((s) => s.trim()).filter(Boolean);
const want = (s) => SEG.includes(s);
const LANGS = (process.env.KS_E1635_LANGS || (QUICK ? 'zh,en,th' : 'zh,en,fr,es,th,vi')).split(',').map((s) => s.trim()).filter(Boolean);
const E1635 = await import(pathToFileURL(path.join(REPO, 'web/src/lib/e1635LocaleLock.mjs')).href);
const SIG = '1990-06-15|12:00|30.57|104.06|Asia/Shanghai';
const ONCE_MS = Number(process.env.KS_E1635_ONCE_MS || 360000);
const KEEP = process.env.KS_E1635_KEEP === '1'; // =1 ⇒ 收口不复位（留态人工复查）
const FREE_EMAIL = process.env.KS_FREE_EMAIL || 'shanzi1800+free@gmail.com';
const EN_EMAIL = process.env.KS_EN_EMAIL || 'shanzi1800+en@gmail.com';

let AB_SESSION = `kse1635-${process.pid}-${Date.now().toString(36)}`;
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
const clickJs = (sel, text) => abEval(`(() => {
  let el = ${sel ? `document.querySelector(${JSON.stringify(sel)})` : `[...document.querySelectorAll('button')].find((x) => (x.innerText || '').includes(${JSON.stringify(text || '')}))`};
  if (!el) return 'NO-EL'; if (el.scrollIntoView) el.scrollIntoView({ block: 'center', inline: 'nearest' }); el.click(); return 'CLICKED';
})()`);
function freshOpen(url) {
  ab('open', url);
  waitForFn(() => abEval('!!document.body && document.body.innerText.length > 20'), 20000);
  abEval(`(() => { try { localStorage.clear(); sessionStorage.clear(); } catch (_) {} return 'CLEARED'; })()`);
  ab('open', url);
  waitForFn(() => abEval('!!document.body && document.body.innerText.length > 20'), 20000);
}
const results = [];
const transcript = [];
const check = (name, ok, detail) => {
  results.push({ name, ok: !!ok });
  console.log(`${ok ? '✅' : '❌'} ${name}${detail !== undefined && detail !== '' ? ' — ' + detail : ''}`);
};
const info = (name, detail) => console.log(`ℹ️ ${name} — ${detail}`);
const norm = (s) => String(s || '').replace(/\s+/g, ' ').trim();
const q = (s) => JSON.stringify(s);
const CJK = /[\u4e00-\u9fff]/g;
const THAI = /[\u0E00-\u0E7F]/g;

/* ── 页面助手（沿 e163/e1625） ── */
function tagDates(idx, key) {
  return abEval(`(() => { const all = document.querySelectorAll('.date-manual'); const el = all[${idx}]; if (!el) return 'MISSING'; el.querySelector('.date-part').setAttribute('data-e156', ${q(key)}); return 'OK'; })()`);
}
function typeDates(lang, seqIn) {
  // 🔴 E163：非 zh 日期段序＝DDMMYYYY（e1615 血训）；SEQ 源恒 YYYYMMDD
  // 🔴 12-05 血训（E163.5）：旧式 DD+YYYYMM 是错序（zh 段从未暴露）⇒ 改 DD+MM+YYYY
  const seq = lang === 'zh' ? [seqIn[0], seqIn[1]] : [seqIn[0].slice(6) + seqIn[0].slice(4, 6) + seqIn[0].slice(0, 4), seqIn[1].slice(6) + seqIn[1].slice(4, 6) + seqIn[1].slice(0, 4)];
  tagDates(0, 'dateA'); click('[data-e156="dateA"]'); ab('keyboard', 'type', seq[0]);
  waitForFn(() => tagDates(1, 'dateB') === 'OK', 8000);
  click('[data-e156="dateB"]'); ab('keyboard', 'type', seq[1]);
  sleep(400);
}
const dateDigitsOk = () => [0, 1].every((idx) => Number(abEval(`(() => { const el = document.querySelectorAll('.date-manual')[${idx}]; if (!el) return -1; return [...el.querySelectorAll('input')].map((i) => i.value || '').join('').replace(/\\D/g, '').length; })()`)) === 8);
function pickCity(idx, lang) {
  // 🔴 12-05 血训：前一折叠卡收起动画未完即点下一卡 ⇒ 卡「open 而 settled 恒 false」卡死（非 zh 语种连现）⇒ 开卡前等前卡收起；卡死则合拢重点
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
function toResultPage(lang, names, seq) {
  if (!toInputPage()) return false;
  ab('fill', '[data-testid="e156-name-a"]', names[0]);
  ab('fill', '[data-testid="e156-name-b"]', names[1]);
  typeDates(lang, seq);
  if (!dateDigitsOk()) { info('日期丢键', 'DROPPED-KEYS'); return false; }
  for (const idx of [0, 1]) { const r = pickCity(idx, lang); if (r !== 'OK') info(`${lang} 城市 #${idx + 1}`, String(r)); }
  const cta = clickJs('[data-testid="e156-cta"]');
  const landed = waitForFn(() => { const st = abEval(STATE); return st && st.resultPage === true ? true : null; }, 60000, 600);
  if (!landed) {
    const d = abEval(`(() => { const q = (s) => !!document.querySelector(s); const ts = [...document.querySelectorAll('.ks-fold-trigger')].map((x) => (x.innerText || '').replace(/\\s+/g, ' ').trim().slice(0, 60)); const c = document.querySelector('[data-testid="e156-cta"]'); return JSON.stringify({ cta: ${q(cta)}, ctaDisabled: c ? c.disabled : null, ctaTxt: c ? (c.innerText || '').trim() : null, folds: ts, dates: [...document.querySelectorAll('.date-manual')].map((el) => [...el.querySelectorAll('input')].map((i) => i.value || '').join('|')), names: ['e156-name-a', 'e156-name-b'].map((k) => (document.querySelector('[data-testid="' + k + '"]') || {}).value), url: location.href, resultPage: q('.result-page'), body: (document.body.innerText || '').replace(/\\s+/g, ' ').slice(0, 400) }); })()`);
    info(`${lang} 结果页未落定诊断`, String(d));
    shot(`e1635-FAIL-input-${lang}.png`);
  }
  return !!landed;
}
const STATE = `(() => {
  const q = (s) => document.querySelector(s);
  const vis = (el) => !!(el && el.offsetParent !== null);
  const frame = q('[data-testid="compat-once-metal-frame"]');
  const notice = q('[data-testid="e1635-prepay-notice"]');
  return {
    resultPage: !!q('.result-page'), bodyLen: (document.body.innerText || '').length,
    paywallSwitch: !!q('[data-testid="e159-scene-switch-paywall"]'),
    cashier: !!q('[data-testid="sandbox-cashier"]'),
    tok: (sessionStorage.getItem('ks_access_token') || '').length,
    bars: ['once', 'monthly', 'yearly', 'tarot'].filter((k) => !!q('[data-testid="e158-bar-' + k + '"]')),
    framePresent: !!frame, frameVisible: vis(frame), onceLen: frame ? (frame.innerText || '').length : 0,
    notice: notice ? (notice.innerText || '').replace(/\\s+/g, ' ').trim() : null,
    lang: document.documentElement.lang,
  };
})()`;
const REPORT_STATE = `(() => { const f = document.querySelector('[data-testid="compat-once-metal-frame"]'); return { t: f ? (f.innerText || '') : '', busy: !!(f && f.querySelector('.ks-report-cursor')) }; })()`;
function onceReady(ms = 300000) {
  const t0 = Date.now(); let last = -1; let stable = 0;
  while (Date.now() - t0 < ms) {
    let st = null; try { st = abEval(REPORT_STATE); } catch (_) { /* 导航中 */ }
    const len = st && typeof st.t === 'string' ? st.t.length : 0;
    if (len > 300 && !st.busy && len === last) { stable += 1; if (stable >= 2) return st.t; } else stable = 0;
    last = len; sleep(1500);
  }
  return null;
}
const settlePaywall = (ms = 45000) => waitForFn(() => { const s = abEval(STATE); return s && s.resultPage && s.paywallSwitch === true && s.cashier === false ? s : null; }, ms, 600);
const UNLOCK_WORD = { zh: '立即解锁', en: 'Unlock Now', fr: 'Débloquer Maintenant', es: 'Desbloquear Ahora', th: 'ปลดล็อกเลย', vi: 'Mở khóa ngay' };
const CASHIER = '[data-testid="sandbox-cashier"]';
const SCENE_TID = '[data-testid="e162-sandbox-tier-resonance_bundle_3"]';
const SKU = await import(pathToFileURL(path.join(REPO, 'web/src/lib/e162Sku.mjs')).href);
const ORDER = SKU.E162_PAYWALL_ORDER;
const cashierOn = () => abEval(`(() => (${q(ORDER)}.map((k) => { const b = document.querySelector('[data-testid="e162-sandbox-tier-' + k + '"]'); return b ? { sku: k, on: b.dataset.on === 'true' } : { sku: k, on: false }; })))()`);
const openCashier = (tg, lang) => {
  const r = clickJs(null, UNLOCK_WORD[lang]);
  if (r !== 'CLICKED') { check(`${tg} 购买入口可点`, false, String(r)); return false; }
  if (!has(`${CASHIER} [data-testid="e162-sandbox-tiers"]`, 20000)) { check(`${tg} 沙盒收银台唤起`, false, 'NO-CASHIER ' + JSON.stringify(abEval(STATE))); return false; }
  return true;
};
function payViaCashier(tg, what) {
  if (!has(`${CASHIER} [data-testid="sandbox-pay-btn"]`, 20000)) { check(`${tg} ${what} 沙盒收银台在场`, false, 'NO-CASHIER'); return false; }
  abEval(`(() => { window.__e1635Nav = 1; return 'ARMED'; })()`);
  click('[data-testid="sandbox-pay-btn"]');
  const landed = waitForFn(() => abEval(`(() => !window.__e1635Nav && !!document.querySelector('.result-page') && ((document.body.innerText || '').length > 200))()`), 90000, 700);
  if (!landed) { check(`${tg} ${what} 付讫回场`, false, 'NO-RELOAD'); return false; }
  return true;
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
const injectSession = (sess) => abEval(`(() => { localStorage.setItem(${q(SB_STORAGE_KEY)}, ${q(JSON.stringify(sess))}); ['ks_just_logged_in', 'ks_payment_success'].forEach((k) => { sessionStorage.removeItem(k); localStorage.removeItem(k); }); sessionStorage.removeItem('ks_e160_paid_kind'); return 'INJECTED'; })()`);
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
  const r = await fetch(`${BASE}/api/sandbox/reset-purchase`, { method: 'POST', headers: authed(sess), body: '{}', signal: AbortSignal.timeout(30000) }).catch(() => null);
  const b = r ? await r.json().catch(() => ({})) : {};
  info(`复位 ${label}`, `status=${r && r.status} success=${b.success}`);
  return !!(r && r.ok && b.success);
};
/** 段首保障干净态：锁＋权益皆清（专用测试号专用；禁用于常驻账号） */
async function cleanAccount(email, label) {
  const sess = await mintTesterSession(email);
  if (!sess) return null;
  const before = await me(sess);
  if (before.lockedLocale || before.hasPaidEntitlement) await resetAccount(sess, label);
  return sess;
}

/* ── 灵宠助手 ── */
const PET_NAME = { zh: '阿胖', en: 'Luna', fr: 'Lune', es: 'Luna', th: 'มะลิ', vi: 'Ngọc' };
const asciiJs = (v) => JSON.stringify(v).replace(/[\u0080-\uffff]/g, (c) => '\\u' + c.charCodeAt(0).toString(16).padStart(4, '0'));
function seedFamiliar(lang, mode) {
  const seed = asciiJs({ profile: { name: PET_NAME[lang] || 'Luna', relation_mode: mode, sun: '狮子座', moon: '双子座', asc: '天蝎座' }, triad: { sun: '狮子座' }, persisted: true, adoptedAt: new Date().toISOString(), chartSig: SIG });
  const r = abEval(`(() => { localStorage.setItem('ks_familiar', JSON.stringify(${seed})); return JSON.parse(localStorage.getItem('ks_familiar')).profile.relation_mode; })()`);
  if (r !== mode) info('灵宠播种', `异常回显 ${JSON.stringify(r)}`);
}
const HOME_PROBE = `(() => {
  const vis = (el) => !!(el && el.getBoundingClientRect().width > 0 && getComputedStyle(el).visibility !== 'hidden' && getComputedStyle(el).display !== 'none');
  const card = document.querySelector('[data-testid="familiar-home-card"]');
  const bo = document.querySelector('.ks-fam-breakout');
  const r = (el) => { if (!el) return null; const b = el.getBoundingClientRect(); return { l: Math.round(b.left * 100) / 100, r: Math.round(b.right * 100) / 100, w: Math.round(b.width * 100) / 100, t: Math.round(b.top * 100) / 100 }; };
  const sw = document.querySelector('button.lang-switch:not(.lang-switch-locked)');
  const lk = document.querySelector('[data-testid="e1635-lang-locked"]');
  const tip = document.querySelector('[data-testid="e1635-lock-tooltip"]');
  return {
    landing: !!document.querySelector('.landing-start-btn'), lang: document.documentElement.lang, url: location.href,
    card: !!card, cardVis: vis(card), cardKids: card ? card.children.length : -1, cardH: card ? Math.round(card.getBoundingClientRect().height * 100) / 100 : -1,
    lsSess: !!localStorage.getItem('sb-wfkxqhlcgrikxoofjvas-auth-token'),
    breakout: vis(bo), petImgs: [...document.querySelectorAll('img')].filter((i) => /familiar_(milo|sophia)/.test(i.src || '')).length,
    cta: !!document.querySelector('[data-testid="familiar-chat-cta"]'), sheet: !!document.querySelector('.ks-chat-sheet'),
    locked: !!lk, lockedRect: r(lk), switchRect: r(sw), switchVis: sw ? getComputedStyle(sw).visibility : null,
    tip: tip ? (tip.innerText || '').replace(/\\s+/g, ' ').trim() : null, tipRect: r(tip), modal: !!document.querySelector('.lang-modal-option'),
    tok: (sessionStorage.getItem('ks_access_token') || '').length, iw: innerWidth, sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth,
    btn: r(document.querySelector('.landing-start-btn')), petSide: (() => { const ip = document.querySelector('.ks-fam-breakout [class*="milo"], .ks-fam-breakout [class*="sophia"]'); return ip ? (ip.className.match(/milo|sophia/i) || [''])[0] : ''; })(),
  };
})()`;
const settleHome = (ms = 25000) => waitForFn(() => { const h = abEval(HOME_PROBE); return h && h.landing && h.switchRect ? h : null; }, ms, 500);
/** 已付费会话 ⇒ 种灵宠 ⇒ 刷新 ⇒ 点灵宠头 ⇒ 气泡 CTA ⇒ 对话舱 */
function openSheetAs(sess, lang, mode = 'girlfriend') {
  ab('open', `${BASE}/?lang=${lang}`);
  if (!has('.landing-start-btn', 25000)) return false;
  injectSession(sess);
  seedFamiliar(lang, mode);
  ab('reload');
  if (!has('.landing-start-btn', 25000)) return false;
  has('[data-testid="familiar-home-card"]', 15000);
  for (let attempt = 0; attempt < 6; attempt++) {
    abEval(`(() => { const z = document.querySelector('.ks-fam-breakout .ks-fam-zone-head'); if (!z) return 'NO-HEAD'; z.click(); return 'TAPPED'; })()`);
    if (has('[data-testid="familiar-chat-cta"]', 4000)) break;
  }
  if (clickJs('[data-testid="familiar-chat-cta"]') !== 'CLICKED') return false;
  return !!has('.ks-chat-sheet', 12000);
}
const CHAT_PROBE = `(() => { const sh = document.querySelector('.ks-chat-sheet'); if (!sh) return null; const as = [...sh.querySelectorAll('.ks-chat-flow .ks-chat-assistant')]; const lastEl = as[as.length - 1]; const typing = !!sh.querySelector('.ks-chat-typing'); return { n: as.length, t: lastEl ? (lastEl.innerText || '').replace(/\\s+/g, ' ').trim() : '', typing, lang: document.documentElement.lang }; })()`;
/** 页内注入式发送（泰语等非 ASCII 文本走原生 setter＋input 事件，绕开键盘丢键） */
function sendTurn(text) {
  const r = abEval(`(() => { const el = document.querySelector('.ks-chat-input'); if (!el) return 'NO-INPUT'; const proto = el.tagName === 'TEXTAREA' ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype; Object.getOwnPropertyDescriptor(proto, 'value').set.call(el, ${asciiJs(text)}); el.dispatchEvent(new Event('input', { bubbles: true })); return 'SET'; })()`);
  if (r !== 'SET') return r;
  sleep(300);
  let st = 'DISABLED';
  for (let i = 0; i < 24 && st === 'DISABLED'; i++) {
    if (i === 8) abEval(`(() => { const el = document.querySelector('.ks-chat-input'); if (!el) return 'NO-INPUT'; const proto = el.tagName === 'TEXTAREA' ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype; Object.getOwnPropertyDescriptor(proto, 'value').set.call(el, ${asciiJs(text)}); el.dispatchEvent(new Event('input', { bubbles: true })); return 'RESET'; })()`);
    st = abEval(`(() => { const b = document.querySelector('.ks-chat-send'); if (!b) return 'NO-BTN'; if (b.disabled) return 'DISABLED'; b.click(); return 'SENT'; })()`);
    if (st === 'DISABLED') sleep(500);
  }
  return st;
}
function chatTurn(text, ms = 120000) {
  let s = sendTurn(text);
  if (s !== 'SENT') info('发送', String(s));
  const t0 = Date.now(); let last = ''; let stable = 0; let started = false;
  while (Date.now() - t0 < ms) {
    let st = null;
    try { st = abEval(CHAT_PROBE); } catch (_) { /* noop */ }
    if (st && st.t && st.t.length > 4) started = true;
    if (started && st && !st.typing && st.t === last) { stable += 1; if (stable >= 3) return { user: text, assistant: st.t, turns: st.n, ms: Date.now() - t0, lang: st.lang, sent: s }; } else stable = 0;
    last = st ? st.t : '';
    sleep(1200);
  }
  return { user: text, assistant: last, turns: 0, ms: Date.now() - t0, timeout: true, sent: s };
}
const count = (s, re) => (String(s || '').match(re) || []).length;
const LATIN_WORD = /[A-Za-z]{3,}/g;

/* ── 接口探针 ── */
async function apiPost(pathname, sess, body, ms = 30000) {
  const r = await fetch(`${BASE}${pathname}`, { method: 'POST', headers: { 'Content-Type': 'application/json', ...(sess ? authed(sess) : {}) }, body: JSON.stringify(body || {}), signal: AbortSignal.timeout(ms) }).catch(() => null);
  if (!r) return { status: 0 };
  const raw = await r.text().catch(() => '');
  let json = null; try { json = JSON.parse(raw); } catch (_) { /* sse */ }
  return { status: r.status, raw, json };
}
const TAROT_BODY = (lang) => ({ lang, scene: 'romance', birthDate: '1990-06-15', birthTime: '12:00', lat: 30.57, lon: 104.06, tz: 'Asia/Shanghai', partner_birth_date: '1988-03-22' });

const _rt = Date.now();
const _dy = (base, yOff, mOff, dOff) => `${base + (yOff % 18)}${String(1 + (mOff % 12)).padStart(2, '0')}${String(1 + (dOff % 28)).padStart(2, '0')}`;
const SEQ = (process.env.KS_SEQ || `${_dy(1975, _rt, _rt >> 3, _rt >> 5)},${_dy(1988, (_rt >> 7), _rt >> 9, _rt >> 11)}`).split(',');
const NEW_BIRTH = 'birth=1988-08-08&time=09:30&birthLat=31.2304&birthLon=121.4737&birthTz=Asia/Shanghai';
const NAMES = (lang) => (lang === 'zh' ? ['山子', '北辰'] : lang === 'th' ? ['Mali', 'Somchai'] : ['Shanzi', 'North']);
console.log('SEQ', SEQ.join(' × '), '| BASE', BASE, '| SEG', SEG.join(','), '| QUICK', QUICK);
const baseline = {}; // 未锁定胶囊基线（按语种）

/* ═══════════ U · 刀二：未付费双隐藏 ＋ 首付提示条 ＋ 接口 403 ═══════════ */
if (want('U')) {
  const tg = 'U/unpaid';
  /* ① 接口硬门禁：匿名 / 未付费账号 */
  {
    const probes = [
      ['adopt', '/api/familiar/adopt', { birthDate: '1990-06-15', birthTime: '12:00', birthLat: 30.57, birthLon: 104.06, birthTz: 'Asia/Shanghai', relationMode: 'girlfriend' }],
      ['chat', '/api/familiar/chat', { locale: 'zh', messages: [{ role: 'user', content: '你好' }], relationMode: 'girlfriend', name: '阿胖' }],
      ['loops', '/api/familiar/loops', {}],
      ['mood-log', '/api/familiar/mood-log', {}],
    ];
    const free = await cleanAccount(FREE_EMAIL, '+free');
    if (!free) check(`${tg} +free 会话铸造`, false, 'NO-SESSION');
    const m0 = free ? await me(free) : {};
    check(`${tg} +free 初始态＝未付费未锁`, m0.hasPaidEntitlement === false && m0.lockedLocale === null, JSON.stringify({ paid: m0.hasPaidEntitlement, lock: m0.lockedLocale, sandbox: m0.sandbox }));
    for (const [name, pathname, body] of probes) {
      const anon = await apiPost(pathname, null, body, 60000);
      check(`${tg} 匿名调 ${name} ⇒ 403 E1635_PAID_REQUIRED`, anon.status === 403 && !!anon.json && anon.json.code === 'E1635_PAID_REQUIRED', `status=${anon.status} code=${anon.json && anon.json.code}`);
      if (free) {
        const unpaid = await apiPost(pathname, free, body, 60000);
        check(`${tg} 未付费账号调 ${name} ⇒ 403 E1635_PAID_REQUIRED`, unpaid.status === 403 && !!unpaid.json && unpaid.json.code === 'E1635_PAID_REQUIRED', `status=${unpaid.status} code=${unpaid.json && unpaid.json.code}`);
      }
    }
  }
  /* ② 真页：六语 × 双视口 —— 匿名＋未付费账号两条旧放行道全封；支付键下提示条逐字 */
  const free = await mintTesterSession(FREE_EMAIL);
  for (const [vw, vh, vname] of [[1440, 900, 'desktop'], [390, 844, 'mobile']]) {
    ab('set', 'viewport', String(vw), String(vh));
    for (const lang of LANGS) {
      const t = `${vname}/${lang} U`;
      // 匿名＋URL 绿道＋本地灵宠档 ⇒ 零灵宠零对话框
      freshOpen(`${BASE}/?lang=${lang}&free_access=1`);
      if (!has('.landing-start-btn', 25000)) { check(`${t} 首页落定`, false, 'NO-LANDING'); continue; }
      seedFamiliar(lang, 'girlfriend');
      ab('reload');
      const h1 = settleHome();
      const hidden = (h) => !!h && h.breakout === false && h.cta === false && h.sheet === false && h.petImgs === 0 && (h.card === false || (h.cardKids === 0 && h.cardH === 0)); // 灵宠卡只允许零高零子空壳（portal 宿主）
      const none1 = hidden(h1);
      check(`${t} 匿名（free_access=1＋本地灵宠档）⇒ 零灵宠/零触发器/零对话框`, none1 && h1.tok === 0, JSON.stringify(h1 && { card: h1.card, bo: h1.breakout, cta: h1.cta, sheet: h1.sheet, tok: h1.tok, imgs: h1.petImgs }));
      if (!baseline) baseline = {};
      if (h1 && h1.switchRect) baseline[`${vname}/${lang}`] = h1.switchRect;
      // 未付费账号会话 ⇒ 同样双隐藏
      if (!free) { check(`${t} +free 会话`, false, 'NO-SESSION'); continue; }
      injectSession(free);
      ab('open', `${BASE}/?lang=${lang}&free_access=1`);
      let h2 = settleHome();
      const none2 = hidden(h2);
      if (h2 && !(h2.tok > 0)) { waitForFn(() => { const x = abEval(HOME_PROBE); return x && x.tok > 0 ? x : null; }, 8000, 400); h2 = abEval(HOME_PROBE); }
      check(`${t} 未付费账号（free_access=1＋本地灵宠档）⇒ 零灵宠/零触发器/零对话框`, none2 && h2.lsSess === true && h2.locked === false, JSON.stringify(h2 && { card: h2.card, bo: h2.breakout, cta: h2.cta, sheet: h2.sheet, tok: h2.tok }));
      // /result 支付键下首付提示条
      ab('open', `${BASE}/?lang=${lang}`);
      waitForFn(() => abEval('!!document.body && document.body.innerText.length > 20'), 20000);
      let ok = toResultPage(lang, NAMES(lang), SEQ);
      if (!ok) { ab('open', `${BASE}/?lang=${lang}`); waitForFn(() => abEval('!!document.body && document.body.innerText.length > 20'), 20000); ok = toResultPage(lang, NAMES(lang), SEQ); }
      if (!ok) { check(`${t} /result 结果页落定`, false, 'NO-RESULT'); continue; }
      const pw = settlePaywall(45000);
      const wantNotice = E1635.e1635Text('locale_lock_prepay_notice', lang);
      const nRect = abEval(`(() => { const n = document.querySelector('[data-testid="e1635-prepay-notice"]'); if (!n) return null; const b = n.getBoundingClientRect(); const cs = getComputedStyle(n); return { l: Math.round(b.left * 100) / 100, r: Math.round(b.right * 100) / 100, vis: getComputedStyle(n).visibility, ow: cs.overflowWrap, lh: cs.lineHeight, fs: cs.fontSize, sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth }; })()`);
      check(`${t} /result 支付键下首付锁语提示条逐字＝权威字典`, !!pw && pw.notice === wantNotice, `pw=${!!pw} got=${q(pw && pw.notice)} want=${q(wantNotice)}`);
      check(`${t} 提示条在视口内（零横向溢出）`, !!nRect && nRect.l >= -0.5 && nRect.r <= vw + 0.5 && nRect.sw <= nRect.cw + 1, JSON.stringify(nRect) + ` iw=${vw}`);
      if (lang === 'th') check(`${t} 泰语提示条受控换行（overflow-wrap:anywhere）`, !!nRect && nRect.ow === 'anywhere', JSON.stringify(nRect));
      if (lang === 'zh' || vname === 'mobile' || QUICK) shot(`e1635-U-${vname}-${lang}-result.png`);
      // /wealth/report 支付键下首付提示条
      ab('open', `${BASE}/wealth/report?${NEW_BIRTH}&lang=${lang}`);
      const w = waitForFn(() => { const s = abEval(STATE); return s && s.notice !== null ? s : null; }, 40000, 600);
      check(`${t} /wealth/report 支付键下首付锁语提示条逐字`, !!w && w.notice === wantNotice, `got=${q(w && w.notice)}`);
      if (lang === 'zh' && vname === 'desktop') shot('e1635-U-wealth-zh.png');
    }
  }
  ab('set', 'viewport', '1440', '900');
  ab('close', '--all');
}

/* ═══════════ 通用：沙盒首付（指定语种；tier＝'single'｜'bundle'）═════════════ */
async function payFirst(sess, lang, tier, label) {
  const t = `${label} ${lang}`;
  freshOpen(`${BASE}/?lang=${lang}`);
  injectSession(sess);
  ab('open', `${BASE}/?lang=${lang}`);
  waitForFn(() => abEval('!!document.body && document.body.innerText.length > 20'), 20000);
  let ok = toResultPage(lang, NAMES(lang), SEQ);
  if (!ok) { ab('open', `${BASE}/?lang=${lang}`); waitForFn(() => abEval('!!document.body && document.body.innerText.length > 20'), 20000); ok = toResultPage(lang, NAMES(lang), SEQ); }
  if (!ok) { check(`${t} 结果页落定`, false, 'NO-RESULT'); return false; }
  const pw = settlePaywall(45000);
  check(`${t} 首付前：付费墙在场＋首付锁语提示条在场`, !!pw && typeof pw.notice === 'string' && pw.notice.length > 10, `pw=${!!pw} notice=${q(pw && pw.notice)}`);
  if (!pw) return false;
  if (!openCashier(t, lang)) return false;
  if (tier === 'bundle') {
    if (!has(SCENE_TID, 10000)) { check(`${t} 收银台三场景包档在场`, false, 'NO-BUNDLE-TIER'); return false; }
    abEval(`(() => { document.querySelector(${q(SCENE_TID)}).click(); return 'OK'; })()`);
    const c1 = waitForFn(() => { const c = cashierOn(); return c && c[1].on === true && c.filter((x) => x.on).length === 1 ? c : null; }, 5000, 100);
    check(`${t} 点 $9.99 同对三场景包 ⇒ 唯一 on 翻转为 resonance_bundle_3`, !!c1, c1 ? c1.map((x) => (x.on ? 'ON' : 'off')).join('/') : 'NO-FLIP');
  } else {
    const c0 = cashierOn();
    check(`${t} 收银台默认 on＝$4.99 single_report`, !!c0 && c0[0] && c0[0].on === true, c0 ? c0.map((x) => (x.on ? 'ON' : 'off')).join('/') : 'NO-CASHIER');
  }
  shot(`e1635-${label}-cashier-${lang}.png`);
  return payViaCashier(t, tier === 'bundle' ? '$9.99 三场景包' : '$4.99 单场景');
}

/* ═══════════ L · 刀一/刀二：首付落锁（+free · zh · $4.99）═════════════ */
if (want('L')) {
  const tg = 'L/lock-zh';
  ab('set', 'viewport', '1440', '900');
  const sess = await cleanAccount(FREE_EMAIL, '+free');
  if (!sess) { check(`${tg} +free 会话铸造`, false, 'NO-SESSION'); }
  else {
    // 未锁定胶囊基线（本段自测，不依赖 U 段）
    freshOpen(`${BASE}/?lang=zh`);
    injectSession(sess);
    ab('open', `${BASE}/?lang=zh`);
    const h0 = settleHome();
    if (h0 && h0.switchRect && !baseline['desktop/zh']) baseline['desktop/zh'] = h0.switchRect;
    info(`${tg} 未锁定胶囊基线`, JSON.stringify(h0 && h0.switchRect));
    if (await payFirst(sess, 'zh', 'single', 'L')) {
      const m = await me(sess);
      check(`${tg} 首付 ⇒ /api/me lockedLocale=zh、hasPaidEntitlement=true、firstOrderSku=single_report`, m.lockedLocale === 'zh' && m.hasPaidEntitlement === true && m.firstOrderSku === 'single_report', JSON.stringify({ lock: m.lockedLocale, sku: m.firstOrderSku, paid: m.hasPaidEntitlement, at: m.lockedAt }));
      /* 胶囊锁定态 ＋ 容器基线 */
      ab('open', `${BASE}/?lang=zh`);
      waitForFn(() => { const x = abEval(HOME_PROBE); return x && x.landing && x.locked === true ? x : null; }, 20000, 400);
      const h = abEval(HOME_PROBE);
      const base = baseline && baseline['desktop/zh'];
      check(`${tg} 首页 🔒 锁定胶囊在场（原胶囊隐藏）＋语言弹窗缺席`, !!h && h.locked === true && h.switchVis === 'hidden' && h.modal === false, JSON.stringify(h && { locked: h.locked, vis: h.switchVis, lang: h.lang }));
      check(`${tg} 胶囊容器基线零偏移（锁定前后 rect 逐像素）`, !!h && !!base && !!h.lockedRect && ['l', 'r', 'w', 't'].every((k) => Math.abs(h.lockedRect[k] - base[k]) <= 0.6), JSON.stringify({ base, now: h && h.lockedRect }));
      check(`${tg} 锁定胶囊无障碍标签＝locale_locked_badge`, abEval(`(() => { const b = document.querySelector('[data-testid="e1635-lang-locked"]'); return b ? b.getAttribute('aria-label') : null; })()`) === E1635.e1635Text('locale_locked_badge', 'zh'), '');
      // 点胶囊 ⇒ 暗金气泡逐字；语言弹窗不弹
      clickJs('[data-testid="e1635-lang-locked"]');
      const tip = waitForFn(() => { const x = abEval(HOME_PROBE); return x && x.tip ? x : null; }, 6000, 200);
      const wantTip = E1635.e1635Text('locale_locked_tooltip', 'zh');
      check(`${tg} 点锁定胶囊 ⇒ 气泡逐字＝权威字典（含徽标）`, !!tip && tip.tip.includes(wantTip) && tip.tip.includes(E1635.e1635Text('locale_locked_badge', 'zh')), `got=${q(tip && tip.tip)}`);
      check(`${tg} 点锁定胶囊 ⇒ 语言弹窗不弹`, !!tip && tip.modal === false, `modal=${tip && tip.modal}`);
      check(`${tg} 气泡在视口内`, !!tip && tip.tipRect && tip.tipRect.l >= 0 && tip.tipRect.r <= 1440.5, JSON.stringify(tip && tip.tipRect));
      shot('e1635-L-locked-tooltip.png');
      abEval(`(() => { document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); return 'ESC'; })()`);
      /* ?lang=en 篡改纠正 */
      ab('open', `${BASE}/?lang=en`);
      const fixed = waitForFn(() => { const x = abEval(HOME_PROBE); return x && x.landing && x.lang === 'zh' ? x : null; }, 20000, 400);
      check(`${tg} ?lang=en 篡改 ⇒ html.lang 纠正回 zh＋URL 同步 lang=zh`, !!fixed && /[?&]lang=zh(&|$)/.test(fixed.url), JSON.stringify(fixed && { lang: fixed.lang, url: fixed.url }));
      const local = abEval(`(() => { try { return (JSON.parse(localStorage.getItem('i18nextLng') || 'null')) || localStorage.getItem('i18nextLng'); } catch (_) { return localStorage.getItem('i18nextLng') || null; } })()`);
      info(`${tg} 本地语种留痕`, JSON.stringify(local));
      shot('e1635-L-tamper-fixed.png');
      /* 灵宠激活：首付后首页灵宠显现 ＋ 对话舱可开 */
      if (!openSheetAs(sess, 'zh', 'girlfriend')) check(`${tg} 首付后灵宠显现＋对话舱开启`, false, 'NO-SHEET');
      else {
        const hp = abEval(HOME_PROBE);
        check(`${tg} 首付后首页灵宠显现（Sophia 居按钮右侧）`, !!hp && hp.cardVis === true && hp.breakout === true && !!hp.btn && !!hp.lockedRect, JSON.stringify(hp && { card: hp.cardVis, bo: hp.breakout, btn: hp.btn }));
        shot('e1635-L-familiar-active.png');
        const T = chatTurn('今天想听听你的建议', 120000);
        transcript.push({ seg: 'L-zh', ...T });
        check(`${tg} 首付后对话舱 1 轮（中文回复）`, (T.assistant || '').length >= 6 && CJK.test(T.assistant || ''), `${T.ms}ms ${(T.assistant || '').slice(0, 60)}`);
      }
      /* 接口 locale 覆写：请求体带 en ⇒ 一律按锁定 zh 出稿 */
      const tarot = await apiPost('/api/tarot/daily', sess, TAROT_BODY('en'), 120000);
      check(`${tg} 塔罗接口请求 locale=en ⇒ 按锁定 zh 出稿（回包含汉字、零泰文）`, tarot.status === 200 && count(tarot.raw, CJK) > 20 && count(tarot.raw, THAI) === 0, `status=${tarot.status} cjk=${count(tarot.raw, CJK)} sample=${q(String(tarot.raw || '').slice(0, 160))}`);
      const chat = await apiPost('/api/familiar/chat', sess, { locale: 'en', messages: [{ role: 'user', content: 'Any advice for me today?' }], relationMode: 'buddy', name: 'Luna' }, 120000);
      check(`${tg} 灵宠接口请求 locale=en ⇒ 按锁定 zh 回复`, chat.status === 200 && count(chat.raw, CJK) > 10, `status=${chat.status} cjk=${count(chat.raw, CJK)} sample=${q(String(chat.raw || '').replace(/\s+/g, ' ').slice(-200))}`);
      /* Write-Once：二次付费（请求 en）不覆盖 */
      const second = await apiPost('/api/sandbox/complete', sess, { plan: 'single_report', locale: 'en', scene: 'business' }, 60000);
      const m2 = await me(sess);
      check(`${tg} Write-Once：二次付费携 locale=en ⇒ 锁仍 zh、首单 SKU 不变`, second.status === 200 && m2.lockedLocale === 'zh' && m2.firstOrderSku === 'single_report', `second=${second.status} ${JSON.stringify({ lock: m2.lockedLocale, sku: m2.firstOrderSku })}`);
      /* 沙盒重置 ⇒ 同步清锁/权益/灵宠 */
      const rs = await resetAccount(sess, '+free');
      const m3 = await me(sess);
      check(`${tg} 沙盒重置 ⇒ 锁清空＋权益清空`, rs && m3.lockedLocale === null && m3.hasPaidEntitlement === false, JSON.stringify({ rs, lock: m3.lockedLocale, paid: m3.hasPaidEntitlement }));
      ab('open', `${BASE}/?lang=zh`);
      waitForFn(() => abEval('!!document.body && document.body.innerText.length > 20'), 20000);
      ab('reload');
      // 服务端复位后本地快照仍带旧锁 ⇒ 首帧沿快照，/api/me 真值回填后解锁（等真值回填再判）
      waitForFn(() => { const x = abEval(HOME_PROBE); return x && x.landing && x.locked === false && x.tok > 0 ? x : null; }, 20000, 400);
      const h4 = abEval(HOME_PROBE);
      check(`${tg} 重置后首页灵宠复隐（会话仍在场）`, !!h4 && (h4.card === false || (h4.cardKids === 0 && h4.cardH === 0)) && h4.breakout === false && h4.locked === false && h4.lsSess === true, JSON.stringify(h4 && { card: h4.card, bo: h4.breakout, locked: h4.locked, tok: h4.tok }));
    }
  }
  ab('close', '--all');
}

/* ═══════════ T / X · 锁死后真跑 2 轮纯目标语对话 ═══════════ */
const CHAT_OPENERS = {
  th: ['วันนี้อยากได้คำแนะนำจากเธอหน่อย', 'วันหยุดนี้ควรทำอะไรดี'],
  en: ['Any advice for me today?', 'What should I do this weekend?'],
};
async function lockAndChat(email, lang, tier, label, mode) {
  const tg = `${label}/lock-${lang}`;
  ab('set', 'viewport', '1440', '900');
  const sess = await cleanAccount(email, label);
  if (!sess) { check(`${tg} 会话铸造`, false, 'NO-SESSION'); return null; }
  if (!(await payFirst(sess, lang, tier, label))) return sess;
  const m = await me(sess);
  check(`${tg} 首付 ⇒ /api/me lockedLocale=${lang}`, m.lockedLocale === lang, JSON.stringify({ lock: m.lockedLocale, sku: m.firstOrderSku }));
  ab('open', `${BASE}/?lang=${lang}`);
  waitForFn(() => { const x = abEval(HOME_PROBE); return x && x.landing && x.locked === true ? x : null; }, 20000, 400);
  const h = abEval(HOME_PROBE);
  info(`${tg} 首页锁定态`, JSON.stringify({ locked: h && h.locked, lang: h && h.lang }));
  clickJs('[data-testid="e1635-lang-locked"]');
  const tip = waitForFn(() => { const x = abEval(HOME_PROBE); return x && x.tip ? x : null; }, 6000, 200);
  const wantTip = E1635.e1635Text('locale_locked_tooltip', lang);
  check(`${tg} 锁定胶囊气泡逐字＝权威字典（{lang}=${E1635.E1635_LANG_SELF[lang]}）`, !!tip && tip.tip.includes(wantTip) && wantTip.includes(E1635.E1635_LANG_SELF[lang]), `got=${q(tip && tip.tip)}`);
  check(`${tg} 气泡在视口内零横向溢出`, !!tip && tip.tipRect && tip.tipRect.l >= 0 && tip.tipRect.r <= 1440.5 && tip.sw <= tip.cw + 1, JSON.stringify(tip && tip.tipRect));
  shot(`e1635-${label}-tooltip-${lang}.png`);
  if (!openSheetAs(sess, lang, mode)) { check(`${tg} 锁死后灵宠显现＋对话舱开启`, false, 'NO-SHEET'); return sess; }
  const hp = abEval(HOME_PROBE);
  info(`${tg} 灵宠几何`, JSON.stringify({ btn: hp.btn, side: hp.petSide, lang: hp.lang }));
  for (let i = 0; i < 2; i++) {
    const T = chatTurn(CHAT_OPENERS[lang][i], 150000);
    transcript.push({ seg: tg, ...T });
    const a = T.assistant || '';
    check(`${tg} 第 ${i + 1} 轮有回复`, a.length >= 6 && !T.timeout, `${T.ms}ms sent=${T.sent}`);
    const foreign = lang === 'th' ? [CJK] : [CJK, THAI];
    check(`${tg} 第 ${i + 1} 轮纯${E1635.E1635_LANG_SELF[lang]}（零汉字${lang === 'th' ? '' : '零泰文'}）`, a.length >= 6 && foreign.every((re) => count(a, re) === 0), a.slice(0, 90));
    if (lang === 'th') check(`${tg} 第 ${i + 1} 轮泰文为主体（泰文字符＞拉丁字母×2）`, count(a, THAI) > count(a, /[A-Za-z]/g) * 2 + 4, `th=${count(a, THAI)} latin=${count(a, /[A-Za-z]/g)}`);
    else check(`${tg} 第 ${i + 1} 轮英文为主体（拉丁词≥6）`, count(a, LATIN_WORD) >= 6, `words=${count(a, LATIN_WORD)}`);
    if (lang === 'en') check(`${tg} 第 ${i + 1} 轮词间空格保真（空格数≥字符数/8；E163.5 补刀前实锤词粘连）`, count(a, / /g) >= Math.max(4, a.length / 8), `spaces=${count(a, / /g)} len=${a.length}`);
    shot(`e1635-${label}-${lang}-turn${i + 1}.png`);
  }
  const mEnd = await me(sess);
  check(`${tg} 对话后锁持续`, mEnd.lockedLocale === lang, JSON.stringify({ lock: mEnd.lockedLocale }));
  return sess;
}

/* ═══════════ T · th 首付锁死 ⇒ 2 轮纯泰语（+free） ═══════════ */
if (want('T')) {
  const sess = await lockAndChat(FREE_EMAIL, 'th', 'single', 'T', 'girlfriend');
  if (sess && !KEEP) await resetAccount(sess, '+free');
  ab('close', '--all');
}

/* ═══════════ R · $9.99 后新会话三场景免墙默认折叠且锁持续（+en · en 首付）═════════════ */
if (want('R')) {
  const tg = 'R/bundle-cross-session';
  ab('set', 'viewport', '1440', '900');
  let sess = await cleanAccount(EN_EMAIL, '+en');
  if (!sess) { check(`${tg} +en 会话铸造`, false, 'NO-SESSION'); }
  else {
    if (await payFirst(sess, 'en', 'bundle', 'R')) {
      const m = await me(sess);
      check(`${tg} 首付 $9.99 ⇒ lockedLocale=en、firstOrderSku=resonance_bundle_3`, m.lockedLocale === 'en' && m.firstOrderSku === 'resonance_bundle_3' && m.hasPaidEntitlement === true, JSON.stringify({ lock: m.lockedLocale, sku: m.firstOrderSku }));
      // 全新会话（重铸令牌）＋全新浏览器上下文
      const sess2 = await mintTesterSession(EN_EMAIL);
      if (!sess2) check(`${tg} 新会话铸造`, false, 'NO-SESSION');
      else {
        for (const scene of ['romance', 'business', 'friendship']) {
          // 🔴 12-05 血训：新上下文清空本地出生数据 ⇒ /result 无盘即跳首页；首场景须重走输入页落盘（同一对生日 ⇒ 三场景包覆盖），其后场景直接切 URL
          if (scene === 'romance') {
            freshOpen(`${BASE}/?lang=en`);
            injectSession(sess2);
            ab('open', `${BASE}/?lang=en`);
            waitForFn(() => abEval('!!document.body && document.body.innerText.length > 20'), 20000);
            if (!toResultPage('en', NAMES('en'), SEQ)) { check(`${tg} 新会话输入页落定`, false, 'NO-RESULT'); continue; }
          } else {
            ab('open', `${BASE}/result?scene=${scene}&lang=en`);
          }
          const pwFree = waitForFn(() => { const s = abEval(STATE); return s && s.resultPage && s.paywallSwitch === false && s.cashier === false && s.tok > 0 && (s.bars.includes('once') || s.framePresent) ? s : null; }, ONCE_MS, 800);
          const txt = pwFree ? (onceReady(Number(process.env.KS_E1635_R_ONCE_MS || 240000)) || '') : '';
          fs.writeFileSync(path.join(OUT, `e1635-R-${scene}.txt`), txt);
          const s2 = abEval(STATE);
          const sceneWord = scene === 'romance' ? /love|romance|relationship|heart|partner|affection/i : scene === 'business' ? /business|partnership|career|collaborat|ally|venture|work|team|goal|profession/i : /friendship|friend|bond/i;
          check(`${tg} 新会话 ${scene} ⇒ 零付费墙＋零点击自动出稿（≥800 字英文）`, !!pwFree && txt.length >= 800 && sceneWord.test(txt) && count(txt, CJK) === 0, `len=${txt.length} cjk=${count(txt, CJK)} sceneWord=${sceneWord.test(txt)} pw=${s2 && s2.paywallSwitch} cashier=${s2 && s2.cashier}`);
          if (count(txt, CJK) > 0) info(`${tg} ${scene} 成稿汉字样本`, JSON.stringify((txt.match(/.{0,24}[\u4e00-\u9fff]+.{0,24}/g) || []).slice(0, 6)));
          check(`${tg} 新会话 ${scene} ⇒ 成稿默认折叠（折叠条在场、正文收起）`, !!s2 && s2.bars.includes('once') && s2.frameVisible === false && s2.onceLen >= 800, JSON.stringify(s2 && { bars: s2.bars, vis: s2.frameVisible, len: s2.onceLen }));
          const m2 = await me(sess2);
          check(`${tg} 新会话 ${scene} ⇒ 锁持续（lockedLocale=en）`, m2.lockedLocale === 'en' && s2 && s2.lang === 'en', JSON.stringify({ lock: m2.lockedLocale, lang: s2 && s2.lang }));
          shot(`e1635-R-${scene}.png`);
        }
      }
    }
    if (!KEEP) await resetAccount(sess, '+en');
  }
  ab('close', '--all');
}

/* ═══════════ X · en 锁死 ⇒ 2 轮纯英语（+en） ═══════════ */
if (want('X')) {
  const sess = await lockAndChat(EN_EMAIL, 'en', 'single', 'X', 'buddy');
  if (sess && !KEEP) await resetAccount(sess, '+en');
  ab('close', '--all');
}

/* ═══════════ 收口 ═══════════ */
ab('close', '--all');
const pass = results.filter((r) => r.ok).length;
const fail = results.length - pass;
console.log(`\n📊 E163.5 真页验收：${pass}/${results.length} 通过${fail ? `，${fail} 红` : ''}`);
for (const r of results.filter((x) => !x.ok)) console.log(`   ❌ ${r.name}`);
fs.writeFileSync(path.join(OUT, 'results.json'), JSON.stringify({ ts: new Date().toISOString(), seq: SEQ, results, transcript, baseline }, null, 2));
fs.writeFileSync(path.join(OUT, 'transcript.md'), `# E163.5 锁死后真实对话记录\n\n` + transcript.map((t, i) => `## ${t.seg} · 第 ${i + 1} 轮（${t.ms}ms）\n\n**主人：** ${t.user}\n\n**灵宠：** ${t.assistant}\n`).join('\n'));
process.exit(fail ? 1 : 0);
