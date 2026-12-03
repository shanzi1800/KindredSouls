/**
 * scripts/e1625-verify.mjs —— 🏁 E162.5（主公军令 2026-12-03）【商业化终局全量收口】真页验收
 *   助手区沿 e162-verify（agent-browser 封装 / 状态探针 / 沙盒收银台 / 测试会话铸造）。
 *   B · 刀一：全新组合 $9.99 同对三场景包 ⇒ 付讫回跳情爱 once 零点击出稿 ⇒ 切商道 / 挚友零付费墙零点击出稿；
 *       月报 / 年报仍锁定（匿名链：无 monthly/yearly 折叠条＋年鉴卡月卡/VIP 购买键在场）；reload 付费墙不回闪。
 *   S · 刀五：复用 B 段情爱深报第三章 ⇒ 六个月＝次月起连续 6 个月；当月仅过渡句 ≤1 次；禁第七个月。
 *   W · 刀二：财富页任意新生日 ⇒ 四张基础盘即时落卡（零「--」≤30s）＋生日提示条＋沙盒悬浮重置钮；六语 × 双视口零溢出。
 *   L · 刀三：/terms-of-service 退款政策六语对齐新四档＋旧价签零残留＋ACL；六语 × 双视口零溢出。
 *   Y · 刀六：商道年报（VIP 测试账号：当次会话解锁 ⇒ 点击「已解锁」键成稿）⇒ 第一章标题 / 第四节小标题 / 原型牌串联句一次 / 零英文串入。
 *   F · 刀六：财富年报（VIP 测试账号以「已按盘付讫」的盘入页——刀二按盘持久化直通；点击「年报」键成稿）⇒ 澳洲财年窗 × 四财季 Q1＝7–9 月（严禁自然年 Q1）× 合规语系锁。
 *   运行：KS_BASE=http://127.0.0.1:4181 node scripts/e1625-verify.mjs（KS_E1625_QUICK=1 快跑；KS_E1625_SEG=B,S,W,L,Y 选段；KS_E1625_LANGS=zh,th 选语）
 *   纪律：严禁向生产 Supabase 写探针行（只铸既有沙盒白名单账号会话；禁调 reset-purchase —— 会清零常驻 VIP）。
 */
import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import fs from 'node:fs';

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(REPO, 'dev-artifacts', 'e1625-verify');
fs.mkdirSync(OUT, { recursive: true });
const AB_BIN = process.env.KS_AB_BIN || '/Users/apple/.workbuddy/binaries/node/workspace/node_modules/.bin';
const BASE = (process.env.KS_BASE || 'http://127.0.0.1:4181').replace(/\/$/, '');
const QUICK = process.env.KS_E1625_QUICK === '1';
const SEG = (process.env.KS_E1625_SEG || 'P,W,D').split(',').map((s) => s.trim()).filter(Boolean);
const want = (s) => SEG.includes(s);
const SKU = await import(pathToFileURL(path.join(REPO, 'web/src/lib/e162Sku.mjs')).href);
const ROM = await import(pathToFileURL(path.join(REPO, 'lib/resonance/romanceOnceI18n.mjs')).href);
const LT = await import(pathToFileURL(path.join(REPO, 'web/src/i18n/legalTerms.mjs')).href);
const REFUND_H = { zh: ['退款政策'], en: ['Refund Policy'], fr: ['remboursement'], es: ['reembolso'], th: ['การคืนเงิน'], vi: ['Hoàn tiền'] };
const I18N = await import(pathToFileURL(path.join(REPO, 'lib/i18n/e162I18n.mjs')).href);

const LANGS = ['zh', 'en', 'fr', 'es', 'th', 'vi'];
const UNLOCK_WORD = { zh: '立即解锁', en: 'Unlock Now', fr: 'Débloquer Maintenant', es: 'Desbloquear Ahora', th: 'ปลดล็อกเลย', vi: 'Mở khóa ngay' };
const ORDER = SKU.E162_PAYWALL_ORDER;
const WEALTH_QS = 'birth=1976-12-03&time=12:00&birthLat=22.5431&birthLon=114.0579&birthTz=Asia/Shanghai';
const RETIRED = /(?<![0-9.,])(?:1|2|29|99)[.,]99(?![0-9])/g;

let AB_SESSION = `kse1625-${process.pid}-${Date.now().toString(36)}`;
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
const infos = [];
const check = (name, ok, detail) => {
  results.push({ name, ok: !!ok });
  console.log(`${ok ? '✅' : '❌'} ${name}${detail !== undefined && detail !== '' ? ' — ' + detail : ''}`);
};
const info = (name, detail) => { infos.push({ name, detail }); console.log(`ℹ️ ${name} — ${detail}`); };
const norm = (s) => String(s || '').replace(/\s+/g, ' ').trim();
const q = (s) => JSON.stringify(s);

/* ── 页面助手（沿 e1615） ── */
function tagDates(idx, key) {
  return abEval(`(() => { const all = document.querySelectorAll('.date-manual'); const el = all[${idx}]; if (!el) return 'MISSING'; el.querySelector('.date-part').setAttribute('data-e156', ${q(key)}); return 'OK'; })()`);
}
function typeDates(lang, seqOverride) {
  const seq = seqOverride || (lang === 'zh' ? ['19900615', '19920620'] : ['15061990', '20061992']);
  tagDates(0, 'dateA'); click('[data-e156="dateA"]'); ab('keyboard', 'type', seq[0]);
  waitForFn(() => tagDates(1, 'dateB') === 'OK', 8000);
  click('[data-e156="dateB"]'); ab('keyboard', 'type', seq[1]);
  sleep(400);
}
const dateDigitsOk = () => [0, 1].every((idx) => Number(abEval(`(() => { const el = document.querySelectorAll('.date-manual')[${idx}]; if (!el) return -1; return [...el.querySelectorAll('input')].map((i) => i.value || '').join('').replace(/\\D/g, '').length; })()`)) === 8);
function pickCity(idx, lang) {
  const query = lang === 'zh' ? '深圳' : 'Shenzhen';
  const fold = `[...document.querySelectorAll('.ks-fold')][${idx}]`;
  const opened = abEval(`(() => { const t = [...document.querySelectorAll('.ks-fold-trigger')][${idx}]; if (!t) return 'NO-TRIG'; if (t.getAttribute('aria-expanded') !== 'true') t.click(); return 'OK'; })()`);
  if (opened !== 'OK') return opened;
  waitForFn(() => abEval(`(() => { const f = ${fold}; return !!(f && f.dataset.settled === 'true' && f.dataset.open === 'true'); })()`) === true ? true : null, 8000);
  abEval(`(() => { const i = ${fold}.querySelector('.ks-fold-inner input'); if (!i) return 'NO-INPUT'; i.scrollIntoView({ block: 'center' }); i.focus(); return document.activeElement === i ? 'FOCUSED' : 'NOT-FOCUSED'; })()`);
  ab('keyboard', 'type', query);
  const opt = waitForFn(() => abEval(`(() => { const o = (${fold}.querySelector('.ks-fold-inner .celestial-scrollbar > div')); return o ? o.innerText : null; })()`), 10000, 300);
  if (!opt) return 'NO-DROPDOWN';
  abEval(`(() => { const o = ${fold}.querySelector('.ks-fold-inner .celestial-scrollbar > div'); if (!o) return 'NO-OPT'; o.click(); return 'OK'; })()`);
  waitForFn(() => abEval(`!${fold}.querySelector('.ks-fold-inner .celestial-scrollbar')`) === true ? true : null, 5000, 200);
  abEval(`(() => { const t = [...document.querySelectorAll('.ks-fold-trigger')][${idx}]; if (t && t.getAttribute('aria-expanded') === 'true') t.click(); return 'OK'; })()`);
  return 'OK';
}
function toInputPage() {
  has('.landing-start-btn', 20000);
  click('.landing-start-btn');
  if (!has('.mode-option', 10000)) return false;
  click('.mode-option');
  return !!has('[data-testid="e156-cta"]', 15000);
}
function toResultPage(tag, lang, names, pickCities, seqOverride) {
  if (!toInputPage()) { check(`${tag} 双人输入页`, false, 'NO-CTA'); return false; }
  ab('fill', '[data-testid="e156-name-a"]', names[0]);
  ab('fill', '[data-testid="e156-name-b"]', names[1]);
  typeDates(lang, seqOverride);
  if (!dateDigitsOk()) { info(`${tag} 日期丢键（${lang}）`, 'DROPPED-KEYS'); return false; }
  if (pickCities) for (const idx of [0, 1]) pickCity(idx, lang);
  clickJs('[data-testid="e156-cta"]');
  return !!has('.result-page', 60000);
}
const STATE = `(() => {
  const q = (s) => document.querySelector(s);
  const vis = (el) => !!(el && el.offsetParent !== null);
  const frame = q('[data-testid="compat-once-metal-frame"]');
  return {
    resultPage: !!q('.result-page'), bodyLen: (document.body.innerText || '').length,
    paywallSwitch: !!q('[data-testid="e159-scene-switch-paywall"]'),
    cashier: !!q('[data-testid="sandbox-cashier"]'),
    tok: (sessionStorage.getItem('ks_access_token') || '').length,
    bars: ['once', 'monthly', 'yearly', 'tarot'].filter((k) => !!q('[data-testid="e158-bar-' + k + '"]')),
    framePresent: !!frame, frameVisible: vis(frame), onceLen: frame ? (frame.innerText || '').length : 0,
  };
})()`;
const REPORT_STATE = `(() => {
  const f = document.querySelector('[data-testid="compat-once-metal-frame"]');
  return { t: f ? (f.innerText || '') : '', busy: !!(f && f.querySelector('.ks-report-cursor')) };
})()`;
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
function payViaCashier(tg, what) {
  if (!has('[data-testid="sandbox-cashier"] [data-testid="sandbox-pay-btn"]', 20000)) { check(`${tg} ${what} 沙盒收银台在场`, false, 'NO-CASHIER'); return false; }
  abEval(`(() => { window.__e162Nav = 1; return 'ARMED'; })()`);
  click('[data-testid="sandbox-pay-btn"]');
  const landed = waitForFn(() => abEval(`(() => !window.__e162Nav && !!document.querySelector('.result-page') && ((document.body.innerText || '').length > 200))()`), 90000, 700);
  if (!landed) { check(`${tg} ${what} 付讫回场`, false, 'NO-RELOAD'); return false; }
  return true;
}
const COUNT = (needle) => Number(abEval(`performance.getEntriesByType('resource').filter((e) => e.name.includes(${q(needle)})).length`));
const CASHIER = '[data-testid="sandbox-cashier"]';
const CLOSE_BTN = '[data-testid="sandbox-close-btn"]';

/* ── E162 探针 ── */
const BODY = `((document.body && document.body.innerText) || '')`;
const PAYWALL_PROBE = `(() => {
  const t = (s) => { const el = document.querySelector('[data-testid="' + s + '"]'); return el ? (el.innerText || '').replace(/\\s+/g, ' ').trim() : null; };
  const rect = (s) => { const el = document.querySelector('[data-testid="' + s + '"]'); if (!el) return null; const r = el.getBoundingClientRect(); return { l: Math.round(r.left), r: Math.round(r.right), w: Math.round(r.width), h: Math.round(r.height), lh: getComputedStyle(el).lineHeight, fs: getComputedStyle(el).fontSize }; };
  const almanac = t('e162-almanac-title');
  const upsell = t('e162-tarot-upsell');
  const tb = document.querySelector('[data-testid="tarot-daily-buy"]');
  return {
    body: (document.body.innerText || ''),
    tiers: ${q(ORDER)}.map((k) => ({ sku: k, txt: t('e162-tier-' + k), rect: rect('e162-tier-' + k) })),
    almanac, almanacRect: rect('e162-almanac-title'),
    pw: ((document.querySelector('[data-testid="e159-scene-switch-paywall"]') || {}).innerText || ''),
    gate: !!document.querySelector('[data-testid="e158-tarot-gate-hint"]'),
    upsell, tb: tb ? { txt: (tb.innerText || '').replace(/\\s+/g, ' ').trim(), disabled: !!tb.disabled } : null,
    sw: document.documentElement.scrollWidth, bw: document.body.scrollWidth, iw: window.innerWidth,
  };
})()`;
const retiredHits = (text) => [...new Set(String(text || '').match(RETIRED) || [])].join(',');
const openCashier = (tg, lang) => {
  const r = clickJs(null, UNLOCK_WORD[lang]);
  if (r !== 'CLICKED') { check(`${tg} $4.99 购买入口可点`, false, String(r)); return false; }
  if (!has(`${CASHIER} [data-testid="e162-sandbox-tiers"]`, 20000)) { check(`${tg} 沙盒收银台唤起（四档切换器在场）`, false, 'NO-CASHIER ' + JSON.stringify(abEval(STATE))); return false; }
  return true;
};
const cashierOn = () => abEval(`(() => (${q(ORDER)}.map((k) => { const b = document.querySelector('[data-testid="e162-sandbox-tier-' + k + '"]'); return b ? { sku: k, on: b.dataset.on === 'true', txt: (b.innerText || '').replace(/\\s+/g, ' ').trim() } : { sku: k, on: false, txt: null }; })))()`);
const closeCashier = () => { abEval(`(() => { window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); return 'ESC'; })()`); return waitForFn(() => abEval(`!document.querySelector(${q(CASHIER)})`) === true ? true : null, 5000, 50); };

/* ── 测试会话铸造（沙盒白名单账号；密钥只进子进程参数，不落日志） ── */
const SB_STORAGE_KEY = 'sb-wfkxqhlcgrikxoofjvas-auth-token';
const RWY_VARS = process.env.KS_RWY_VARS || '/tmp/ks-rwy-vars.json';
const TESTER_EMAIL = process.env.KS_TESTER_EMAIL || 'northgu916@gmail.com';
async function postJson(url, headers, body) {
  const payload = JSON.stringify(body);
  try {
    const r = await fetch(url, { method: 'POST', headers: { ...headers, 'Content-Type': 'application/json' }, body: payload, signal: AbortSignal.timeout(6000) });
    return { ok: r.ok, body: await r.json().catch(() => ({})) };
  } catch (_) {
    try {
      const args = ['-sS', '-m', '20', '-x', (process.env.KS_PROXY || 'http://127.0.0.1:4780'), '-X', 'POST', '-H', 'Content-Type: application/json', '--data', payload];
      for (const [k, v] of Object.entries(headers)) args.push('-H', `${k}: ${v}`);
      args.push(url);
      const b = JSON.parse(execFileSync('curl', args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }) || '{}');
      return { ok: !b.error && !b.msg && !b.code, body: b };
    } catch (e) { return null; }
  }
}
async function mintTesterSession() {
  try {
    const v = JSON.parse(fs.readFileSync(RWY_VARS, 'utf8'));
    const SB = v.SUPABASE_URL, SK = v.SUPABASE_SERVICE_KEY;
    if (!SB || !SK) return null;
    const j1 = await postJson(`${SB}/auth/v1/admin/generate_link`, { apikey: SK, Authorization: `Bearer ${SK}` }, { type: 'magiclink', email: TESTER_EMAIL });
    if (!j1 || !j1.ok || !j1.body.hashed_token) return null;
    const j2 = await postJson(`${SB}/auth/v1/verify`, { apikey: SK }, { type: 'magiclink', token_hash: j1.body.hashed_token });
    const b2 = (j2 && j2.body) || {};
    return b2.access_token ? { access_token: b2.access_token, refresh_token: b2.refresh_token, expires_at: b2.expires_at, expires_in: b2.expires_in, token_type: b2.token_type, user: b2.user } : null;
  } catch (_) { return null; }
}
const injectSession = (sess) => abEval(`(() => { localStorage.setItem(${q(SB_STORAGE_KEY)}, ${q(JSON.stringify(sess))}); ['ks_just_logged_in', 'ks_payment_success'].forEach((k) => { sessionStorage.removeItem(k); localStorage.removeItem(k); }); sessionStorage.removeItem('ks_e160_paid_kind'); return 'INJECTED'; })()`);
/** 财富页（登录态）：全新存储 ⇒ 注入会话 ⇒ 开 wealth/report（匿名财富页购买 ⇒ 登录门，验不到收银台） */
async function openWealthAsTester(lang, qs) {
  const sess = await mintTesterSession();
  if (!sess) return false;
  freshOpen(`${BASE}/?lang=${lang}`);
  injectSession(sess);
  ab('open', `${BASE}/wealth/report?${qs || WEALTH_QS}&lang=${lang}`);
  waitForFn(() => abEval('!!document.body && document.body.innerText.length > 200'), 30000, 500);
  return true;
}
const HAS_UPGRADE_BTN = `!!document.querySelector('[data-testid="wealth-upgrade-open-monthly"]')`;

ab('close', '--all');
const _rt = Date.now();
const _dy = (base, yOff, mOff, dOff) => `${base + (yOff % 18)}${String(1 + (mOff % 12)).padStart(2, '0')}${String(1 + (dOff % 28)).padStart(2, '0')}`;
const SEQ = (process.env.KS_SEQ || `${_dy(1975, _rt, _rt >> 3, _rt >> 5)},${_dy(1988, (_rt >> 7), _rt >> 9, _rt >> 11)}`).split(',');
console.log('SEQ', SEQ.join(' × '));

/* ═══════════ B · 刀一 $9.99 同对三场景包（全新组合）═══════════ */
const SCENE_QS = { romance: 'romance', business: 'business', friendship: 'friendship' };
const SCENE_TID = '[data-testid="e162-sandbox-tier-resonance_bundle_3"]';
const ALMANAC_PROBE = `(() => { const card = document.querySelector('[data-testid="e158-almanac"]'); return { present: !!card, bs: card ? [...card.querySelectorAll('button')].map((b) => (b.innerText || '').replace(/\\s+/g, ' ').trim()) : [] }; })()`;
const BARS = `(() => ['once', 'monthly', 'yearly', 'tarot'].filter((k) => !!document.querySelector('[data-testid="e158-bar-' + k + '"]')))()`;
let bundleText = '';
let bundleMode = 'anonymous';
if (want('B')) {
  const tg = 'desktop/zh B';
  ab('set', 'viewport', '1440', '900');
  const sess = await mintTesterSession();
  freshOpen(`${BASE}/?lang=zh&free_access=1`);
  if (sess) { injectSession(sess); ab('open', `${BASE}/?lang=zh`); waitForFn(() => abEval('!!document.body && document.body.innerText.length > 20'), 20000); bundleMode = 'tester'; }
  let ok = toResultPage(tg, 'zh', ['山子', '北辰'], true, SEQ);
  if (!ok) { freshOpen(`${BASE}/?lang=zh&free_access=1`); ok = toResultPage(tg, 'zh', ['山子', '北辰'], true, SEQ); }
  if (!ok) { shot('e1625-B-FAIL-input.png'); check(`${tg} 结果页落定`, false, 'NO-RESULT'); }
  else {
    const pw = settlePaywall(40000);
    if (!pw && bundleMode === 'tester') {
      // VIP 测试账号直达（无付费墙）⇒ 退回匿名沙盒链验 bundle
      // ✦ E162.5 会员会话桥：会员账号（paid_plans 在期）恒无墙 ⇒ 退匿名前须清掉已注入的会话（否则桥仍生效）
      info(`${tg} 测试账号 VIP 直达无付费墙 ⇒ 退回匿名沙盒链`, 'VIP-BYPASS');
      bundleMode = 'anonymous';
      abEval(`(() => { localStorage.removeItem(${q(SB_STORAGE_KEY)}); sessionStorage.clear(); return 'CLEARED'; })()`);
      freshOpen(`${BASE}/?lang=zh&free_access=1`);
      ok = toResultPage(tg, 'zh', ['山子', '北辰'], true, SEQ);
    }
    const pw2 = ok ? settlePaywall(40000) : null;
    if (!pw2) { shot('e1625-B-FAIL-paywall.png'); check(`${tg} 情爱付费墙初态（全新组合）`, false, JSON.stringify(abEval(STATE))); }
    else if (!openCashier(tg, 'zh')) { /* 已记红 */ }
    else if (!has(SCENE_TID, 10000)) { check(`${tg} 收银台三场景包档在场`, false, 'NO-BUNDLE-TIER'); }
    else {
      abEval(`(() => { document.querySelector(${q(SCENE_TID)}).click(); return 'OK'; })()`);
      const c1 = waitForFn(() => { const c = cashierOn(); return c && c[1].on === true && c.filter((x) => x.on).length === 1 ? c : null; }, 5000, 100);
      check(`${tg} 点 $9.99 同对三场景包 ⇒ 唯一 on 翻转为 resonance_bundle_3`, !!c1, c1 ? c1.map((x) => (x.on ? 'ON' : 'off')).join('/') : 'NO-FLIP');
      shot('e1625-B-cashier-bundle.png');
      if (!payViaCashier(tg, '$9.99 三场景包')) { /* 已记红 */ }
      else {
        const txt = onceReady(360000) || '';
        bundleText = txt;
        const s1 = abEval(STATE);
        check(`${tg} 付讫回跳 ⇒ 情爱 once 零点击自动出稿（≥800 字）`, txt.length >= 800 && !!s1 && s1.frameVisible === true, `len=${txt.length} pw=${s1 && s1.paywallSwitch} mode=${bundleMode}`);
        shot('e1625-B-romance-once.png');
        for (const scene of ['business', 'friendship']) {
          ab('open', `${BASE}/result?scene=${scene}&lang=zh`);
          const landed = waitForFn(() => abEval(STATE), 60000, 500);
          const pwFree = waitForFn(() => { const s = abEval(STATE); return s && s.resultPage && s.paywallSwitch === false && s.cashier === false && (s.bars.includes('once') || s.frameVisible) ? s : null; }, 60000, 500);
          const t2 = onceReady(360000) || '';
          const s2 = abEval(STATE);
          check(`${tg} 切至 ${scene} ⇒ 零付费墙＋零点击自动出稿（≥800 字、正文含本场景语系）`, !!landed && !!pwFree && t2.length >= 800 && !!s2 && s2.bars.includes('once') && s2.paywallSwitch === false && s2.cashier === false && (scene === 'business' ? /商道|共频|同盟|合作|事业|协作/ : /挚友|朋友|友谊|友情/).test(t2), `len=${t2.length} pw=${s2 && s2.paywallSwitch} cashier=${s2 && s2.cashier} bars=${s2 && s2.bars.join('+')}`);
          shot(`e1625-B-${scene}-once.png`);
          {
            const alm = abEval(ALMANAC_PROBE);
            const bars = abEval(BARS) || [];
            const mTitle = norm(SKU.e162SkuTitle('kindred_pass_monthly', 'zh')), vTitle = norm(SKU.e162SkuTitle('kindred_vip_annual', 'zh'));
            check(`${tg} ${scene} 月报/年报仍锁定（无 monthly/yearly 折叠条；年鉴卡月卡/VIP 购买键在场）`, !bars.includes('monthly') && !bars.includes('yearly') && alm.present && alm.bs.length === 2 && alm.bs[0].includes(mTitle) && alm.bs[1].includes(vTitle), `bars=${bars.join('+')} alm=${JSON.stringify(alm.bs)}`);
          }
        }
        const retired = retiredHits((abEval(BODY) || ''));
        check(`${tg} 三场景全程旧零售价零残留`, retired === '', `hits=${retired || 0}`);
        ab('reload');
        const s3 = waitForFn(() => { const s = abEval(STATE); return s && s.resultPage && s.bodyLen > 200 ? s : null; }, 60000, 500);
        check(`${tg} 挚友 reload ⇒ 付费墙不回闪（三场景会话解锁稳定）`, !!s3 && s3.paywallSwitch === false && s3.cashier === false, s3 ? JSON.stringify(s3) : 'TIMEOUT');
      }
    }
  }
  ab('set', 'viewport', '1440', '900');
}

/* ═══════════ S · 刀五 情爱 once 深报：6 个月走势次月起算（复用 B 段成稿） ═══════════ */
if (want('S')) {
  const tg = 'desktop/zh S';
  if (!bundleText) { check(`${tg} 复用 B 段情爱深报成稿`, false, 'NO-TEXT（须同跑 B 段）'); }
  else {
    const titles = ROM.romanceSectionTitles('zh') || [];
    const i3 = bundleText.indexOf(titles[2] || '未来 6 个月关系走向');
    const i4 = bundleText.indexOf(titles[3] || '专属关系校准建议', i3 + 1);
    const ch3 = i3 >= 0 ? bundleText.slice(i3, i4 > i3 ? i4 : i3 + 6000) : '';
    const now = new Date();
    const curM = now.getMonth() + 1;
    const expect = Array.from({ length: 6 }, (_, i) => ((curM + i) % 12) + 1);
    const CN = { 一: 1, 二: 2, 三: 3, 四: 4, 五: 5, 六: 6, 七: 7, 八: 8, 九: 9, 十: 10, 十一: 11, 十二: 12 };
    const seen = [];
    for (const m of ch3.matchAll(/(?:(?:20\d{2})\s*年\s*)?(十[一二]?|[一二三四五六七八九])?\s*(\d{1,2})\s*月/g)) {
      const v = m[2] ? Number(m[2]) : (CN[m[1]] || null);
      if (v && !seen.includes(v)) seen.push(v);
    }
    for (const m of ch3.matchAll(/(十[一二]?|[一二三四五六七八九])月/g)) { const v = CN[m[1]]; if (v && !seen.includes(v)) seen.push(v); }
    const curHits = (ch3.match(new RegExp('(?:(?:20\\d{2})\\s*年\\s*)?' + curM + '\\s*月', 'g')) || []).length + (ch3.match(new RegExp('(' + Object.keys(CN).find((k) => CN[k] === curM) + ')月', 'g')) || []).length;
    // 当月允许「≤1 次过渡句」（另有一项断言把守）⇒ 严格月序比对剔除当月后须恰为「次月起连续 6 个月」
    check(`${tg} 第三章点名六个月＝次月起连续 6 个月（今 ${curM} 月 ⇒ 期望 ${expect.join('/')}）`, ch3.length > 200 && expect.every((m) => seen.includes(m)) && seen.filter((m) => m !== curM).slice(0, 6).join(',') === expect.join(','), `ch3Len=${ch3.length} seen=${seen.slice(0, 8).join(',')} curMonthHits=${curHits}`);
    check(`${tg} 当月仅在过渡句出现（≤1 次）、禁第七个月（${expect[5] === 12 ? 1 : expect[5] + 1} 月不在前六）`, curHits <= 1 && !seen.slice(0, 6).includes(expect[5] === 12 ? 1 : expect[5] + 1), `curHits=${curHits} seen=${seen.slice(0, 7).join(',')}`);
    fs.writeFileSync(path.join(OUT, 'e1625-S-ch3.txt'), ch3);
  }
}

/* ═══════════ W · 刀二 财富页任意新生日：四张基础盘即时落卡（零「--」）＋生日提示条六语 × 双视口 ═══════════ */
const DASH_LEAVES = `(() => [...document.querySelectorAll('.page, main, #root, body')].reduce((n, root) => n + [...root.querySelectorAll('*')].filter((el) => el.children.length === 0 && (el.textContent || '').trim() === '--').length, 0))()`;
const W_PROBE = `(() => { const t = (s) => { const el = document.querySelector('[data-testid="' + s + '"]'); const r = el.getBoundingClientRect(); return el ? { txt: (el.innerText || '').replace(/\\s+/g, ' ').trim(), vis: r.width > 0 && r.height > 0 && getComputedStyle(el).visibility !== 'hidden' && getComputedStyle(el).display !== 'none', r } : null; }; const h = t('e1625-birth-mismatch-hint'); const f = t('sandbox-tester-reset-floating'); return { body: document.body.innerText || '', dash: ${DASH_LEAVES}, hint: h ? { txt: h.txt, vis: h.vis, w: Math.round(h.r.width), l: Math.round(h.r.left), rr: Math.round(h.r.right) } : null, fab: f ? { txt: f.txt, vis: f.vis, r: Math.round(f.r.right), b: Math.round(f.r.bottom) } : null, sw: document.documentElement.scrollWidth, bw: document.body.scrollWidth, iw: window.innerWidth, ih: window.innerHeight, paywall: !!document.querySelector('[data-testid="wealth-upgrade-open-monthly"]'), loginGate: !!document.querySelector('[data-testid="wealth-login-gate"]') }; })()`;
const NEW_BIRTH = 'birth=1988-08-08&time=09:30&birthLat=31.2304&birthLon=121.4737&birthTz=Asia/Shanghai';
if (want('W')) {
  for (const [vname, w, h] of [['desktop', 1440, 900], ['mobile', 390, 844]]) {
    const langs = QUICK ? (vname === 'desktop' ? ['zh'] : ['th']) : (process.env.KS_E1625_LANGS ? process.env.KS_E1625_LANGS.split(',') : LANGS);
    ab('set', 'viewport', String(w), String(h));
    for (const lang of langs) {
      const tg = `${vname}/${lang} W`;
      if (!(await openWealthAsTester(lang, NEW_BIRTH))) { check(`${tg} 测试会话铸造`, false, 'NO-SESSION'); continue; }
      const t0 = Date.now();
      let zeroAt = null; let last = null;
      while (Date.now() - t0 < 45000) {
        last = abEval(W_PROBE);
        if (last && last.dash === 0 && (last.body || '').length > 300) { zeroAt = Date.now() - t0; break; }
        sleep(500);
      }
      const p = last || {};
      check(`${tg} 任意新生日 ⇒ 四张基础盘即时落卡（零「--」，≤30s）`, zeroAt !== null && zeroAt <= 30000 && !p.loginGate, `zeroAt=${zeroAt} dash=${p.dash} bodyLen=${(p.body || '').length} loginGate=${p.loginGate}`);
      const hintOk = !!p.hint && p.hint.vis === true && p.hint.txt.length >= 6 && !/\$|USD|price/i.test(p.hint.txt);
      check(`${tg} 非本人档案生日温和提示条在场（可见、非价签）`, hintOk, `hint=${q(p.hint && p.hint.txt)} vis=${p.hint && p.hint.vis}`);
      check(`${tg} 沙盒「重置全部沙盒测试态」悬浮钮（仅 testerMode）`, !!p.fab && p.fab.vis === true, `fab=${q(p.fab && p.fab.txt)}`);
      const inVp = (!p.hint || (p.hint.l >= 0 && p.hint.rr <= p.iw + 1)) && (!p.fab || (p.fab.r <= p.iw + 1 && p.fab.b <= p.ih + 1));
      check(`${tg} 零横向溢出（scrollWidth<=innerWidth）＋提示条/悬浮钮在视口内`, p.sw <= p.iw && p.bw <= p.iw && inVp, `sw=${p.sw} bw=${p.bw} iw=${p.iw}`);
      shot(`e1625-W-${vname}-${lang}.png`);
    }
  }
  ab('set', 'viewport', '1440', '900');
}

/* ═══════════ L · 刀三 法务条款退款政策六语 × 双视口（匿名） ═══════════ */
const L_PROBE = `(() => { const page = document.querySelector('.policy-page'); return { present: !!page, body: (document.body.innerText || ''), sw: document.documentElement.scrollWidth, bw: document.body.scrollWidth, iw: window.innerWidth }; })()`;
const ACL = { zh: /ACL|澳大利亚消费者法/, en: /ACL|Australian Consumer Law/, fr: /ACL|consommation australien|droits.{0,40}consomm/i, es: /ACL|consumidor australiano|derechos del consumidor/i, th: /ACL|ผู้บริโภคออสเตรเลีย|กฎหมายคุ้มครองผู้บริโภค/, vi: /ACL|người tiêu dùng Úc|Luật Bảo vệ Người tiêu dùng Úc/i };
if (want('L')) {
  for (const [vname, w, h] of [['desktop', 1440, 900], ['mobile', 390, 844]]) {
    const langs = QUICK ? (vname === 'desktop' ? ['zh'] : ['fr']) : (process.env.KS_E1625_LANGS ? process.env.KS_E1625_LANGS.split(',') : LANGS);
    ab('set', 'viewport', String(w), String(h));
    for (const lang of langs) {
      const tg = `${vname}/${lang} L`;
      freshOpen(`${BASE}/terms-of-service?lang=${lang}`);
      const ok = waitForFn(() => { const p = abEval(L_PROBE); return p && p.present && (p.body || '').length > 300 ? p : null; }, 20000, 400);
      if (!ok) { shot(`e1625-L-FAIL-${vname}-${lang}.png`); check(`${tg} 条款页渲染`, false, 'NO-POLICY-PAGE'); continue; }
      const comma = lang === 'fr' || lang === 'es';
      const wantP = comma ? ['$4,99', '$9,99', '$19,99', '$119,99'] : ['$4.99', '$9.99', '$19.99', '$119.99'];
      const doc = LT.getLegalTermsDoc('terms', lang);
      const sec = doc.sections.find((s) => REFUND_H[lang].some((k) => s.h.includes(k)));
      const refundOnPage = !!sec && norm(ok.body).includes(norm(sec.p).slice(0, 60));
      const retired = retiredHits(ok.body);
      check(`${tg} 退款政策六语对齐新四档（${wantP.join(' ')}）＋旧价签零残留＋ACL 在位`, refundOnPage && wantP.every((x) => ok.body.includes(x)) && retired === '' && ACL[lang].test(ok.body), `refundOnPage=${refundOnPage} missing=${wantP.filter((x) => !ok.body.includes(x)).join(',') || 0} retired=${retired || 0} acl=${ACL[lang].test(ok.body)}`);
      check(`${tg} 零横向溢出`, ok.sw <= ok.iw && ok.bw <= ok.iw, `sw=${ok.sw} bw=${ok.bw} iw=${ok.iw}`);
      if (lang === 'zh' || vname === 'mobile') shot(`e1625-L-${vname}-${lang}.png`);
    }
  }
  ab('set', 'viewport', '1440', '900');
}

/* ═══════════ Y · 刀六 商道年报（VIP 测试账号：点击「已解锁」键成稿；定稿文本取自场景归档槽）═══════════ */
const ARCH_KEY = 'ks_e158_report_archive_e159_business';
const ARCH_PROBE = `(() => { try { const a = JSON.parse(sessionStorage.getItem(${q(ARCH_KEY)}) || 'null'); return { y: a && typeof a.yearly === 'string' ? a.yearly : '', m: a && typeof a.monthly === 'string' ? a.monthly : '', last: a ? a.last : null }; } catch (_) { return { y: '', m: '', last: null }; } })()`;
const VIP_TID = '[data-testid="e162-sandbox-tier-kindred_vip_annual"]';
if (want('Y')) {
  const tg = 'desktop/zh Y';
  ab('set', 'viewport', '1440', '900');
  const sess = await mintTesterSession();
  if (!sess) { check(`${tg} 测试会话铸造`, false, 'NO-SESSION'); }
  else {
    let vip = await testerIsVip(sess);
    if (!vip && process.env.KS_E1625_BUY_VIP !== '1') { info(`${tg} 测试账号非 VIP 在期 ⇒ 年报前提不成立（跳过；KS_E1625_BUY_VIP=1 可经沙盒收银台购 VIP 后再验）`, 'NOT-VIP'); }
    else {
      freshOpen(`${BASE}/?lang=zh&free_access=1`);
      let ok = toResultPage(tg, 'zh', ['山子', '北辰'], true, SEQ);
      if (!ok) { freshOpen(`${BASE}/?lang=zh&free_access=1`); ok = toResultPage(tg, 'zh', ['山子', '北辰'], true, SEQ); }
      if (!ok) { check(`${tg} 结果页落定`, false, 'NO-RESULT'); }
      else {
        injectSession(sess);
        ab('open', `${BASE}/result?scene=business&lang=zh`);
        waitForFn(() => abEval(STATE), 60000, 500);
        if (!vip) {
          // 沙盒购 VIP（$119.99 年卡，测试账号；可用「重置全部沙盒测试态」还原）
          if (settlePaywall(40000) && openCashier(tg, 'zh') && has(VIP_TID, 10000)) {
            abEval(`(() => { document.querySelector(${q(VIP_TID)}).click(); return 'OK'; })()`);
            const c = waitForFn(() => { const x = cashierOn(); return x && x[3].on === true && x.filter((z) => z.on).length === 1 ? x : null; }, 5000, 100);
            check(`${tg} 沙盒购 VIP：收银台 kindred_vip_annual on`, !!c);
            payViaCashier(tg, '$119.99 VIP 年卡');
            sleep(3000);
            vip = await testerIsVip(sess);
            check(`${tg} 沙盒购 VIP 付讫 ⇒ 账号 VIP 在期`, vip);
            ab('open', `${BASE}/result?scene=business&lang=zh`);
            waitForFn(() => abEval(STATE), 60000, 500);
          } else { check(`${tg} 沙盒购 VIP（收银台唤起）`, false, 'NO-CASHIER'); }
        }
        if (vip) {
          // ✦ 前端契约：非会员 once 沿 E85-① 当次会话契约；会员（VIP / 月卡）走 E162.5 会员会话桥。
          //    年报 / 月报键＝「✓ 已解锁 · 点击查看」（点击生成；封卷期内复读原卷）——前端无年报自动生成效应，验收按点击生成走。
          // ✦ E162.5 根治：会员档 ⇒ 当次会话视作已解锁（App.tsx sessionUnlocked 会员桥）⇒ 新会话首屏零付费墙、once 零点击自动出稿。
          const r0 = String(onceReady(300000) || '');
          const s0 = waitForFn(() => { const s = abEval(STATE); return s && s.resultPage && s.paywallSwitch === false && s.cashier === false ? s : null; }, 60000, 500);
          check(`${tg} VIP 新会话首屏 ⇒ 零付费墙＋once 零点击自动出稿（≥800 字；会员会话桥）`, !!s0 && r0.length >= 800, `pw=${s0 && s0.paywallSwitch} len=${r0.length}`);
          const ALM = `(() => { const c = document.querySelector('[data-testid="e158-almanac"]'); if (!c) return null; const bs = [...c.querySelectorAll('button')].filter((b) => !b.getAttribute('data-testid')); return bs.map((b) => (b.innerText || '').trim()); })()`;
          const alm = waitForFn(() => { const b = abEval(ALM); return b && b.length >= 2 ? b : null; }, 60000, 500);
          check(`${tg} 年鉴区月/年键＝「✓ 已解锁 · 点击查看」（零价签）`, !!alm && /已解锁/.test(alm[0]) && /已解锁/.test(alm[1]) && !/\$/.test(alm.join(' ')), alm ? alm.join(' | ') : 'TIMEOUT');
          const CLICK = `(() => { const c = document.querySelector('[data-testid="e158-almanac"]'); if (!c) return 'NO-ALM'; const bs = [...c.querySelectorAll('button')].filter((b) => !b.getAttribute('data-testid')); if (bs.length < 2) return 'NO-BTN'; bs[1].click(); return 'OK:' + (bs[1].innerText || '').slice(0, 40); })()`;
          info(`${tg} 点击年报键`, String(abEval(CLICK)));
          const t0 = Date.now();
          const a = waitForFn(() => { const x = abEval(ARCH_PROBE); return x && x.y.length >= 2000 ? x : null; }, 900000, 3000);
          const txt = a ? a.y : '';
          const busyNow = abEval(`!!document.querySelector('.ks-report-cursor')`);
          const failedNow = abEval(`!!document.querySelector('[data-testid="e161-autogen-failed"]')`);
          info(`${tg} 年报归档等待 ${Math.round((Date.now() - t0) / 1000)}s`, `len=${txt.length} monthly=${a ? a.m.length : 0} busy=${busyNow} failed=${failedNow}`);
          shot('e1625-Y-business-page.png');
          check(`${tg} 商道年报成稿（VIP 点击「已解锁」键生成，≥2000 字）`, txt.length >= 2000, `len=${txt.length} failed=${failedNow}`);
          if (txt.length >= 2000) {
            const ch1 = txt.indexOf('第一章');
            check(`${tg} 第一章标题「第一章 · 年度双盘星轨总括」且零「宇宙天机总括」`, txt.includes('第一章 · 年度双盘星轨总括') && !txt.includes('宇宙天机总括'), q(txt.slice(ch1, ch1 + 40)));
            const s4 = (txt.match(/同盟羁绊与共同成长/g) || []).length;
            check(`${tg} 第三章第四节小标题「同盟羁绊与共同成长」（恰一次）`, s4 === 1, `hits=${s4}`);
            check(`${tg} 零情爱语系（缘分羁绊 / 姻缘 / 恋人 / 感情中）`, !/缘分羁绊|姻缘|恋人|感情中/.test(txt), '');
            const thr = (txt.match(/年度灵魂原型牌/g) || []).length;
            check(`${tg} 年度灵魂原型牌串联句全文只出现一次`, thr === 1, `hits=${thr}`);
            const cjk = (txt.match(/[一-龥]/g) || []).length;
            const eng = (txt.match(/\b(one-line|caution|lucky|Solar Return)\b/g) || []).length;
            check(`${tg} 中文正文零英文串入（one-line / caution / lucky / Solar Return）`, eng === 0 && cjk > 500, `eng=${eng} cjk=${cjk}`);
            const q4 = (txt.match(/第[一二三四]季度|Q[1-4]/g) || []).length;
            info(`${tg} 季度标记数`, String(q4));
            fs.writeFileSync(path.join(OUT, 'e1625-Y-business-yearly.txt'), txt);
          }
        }
      }
    }
  }
  ab('set', 'viewport', '1440', '900');
}

/* ═══════════ F · 刀六 财富年报：澳洲财年 × 四财季（VIP 测试账号点击「年报」键成稿；桌面 zh）═══════════ */
const WY_CLICK = `(() => { const all = [...document.querySelectorAll('button')]; const bs = all.filter((b) => !b.getAttribute('data-testid') && !b.disabled && !/⏳/.test(b.innerText || '') && /年报/.test(b.innerText || '') && (b.innerText || '').length < 40); if (!bs.length) return 'NO-BTN:' + all.map((b) => (b.innerText || '').replace(/\\s+/g, ' ').trim().slice(0, 14)).filter(Boolean).join('|').slice(0, 360); bs[bs.length - 1].click(); return 'OK:' + (bs[bs.length - 1].innerText || '').trim().slice(0, 40); })()`;
const WY_TEXT = `(() => { const bar = document.querySelector('[data-testid="e162-wealth-bar-yearly"]'); const busy = [...document.querySelectorAll('button')].some((b) => /⏳/.test(b.innerText || '')); return { bar: !!bar, busy, body: (document.body.innerText || ''), seal: !!document.querySelector('[data-testid="e162-wealth-annual-seal"],[data-testid="e162-annual-sealed"]') }; })()`;
if (want('F')) {
  const tg = 'desktop/zh F';
  ab('set', 'viewport', '1440', '900');
  const sess = await mintTesterSession();
  const vip = sess ? await testerIsVip(sess) : false;
  if (!sess) { check(`${tg} 测试会话铸造`, false, 'NO-SESSION'); }
  else if (!vip) { info(`${tg} 测试账号非 VIP 在期 ⇒ 财富年报前提不成立（跳过）`, 'NOT-VIP'); }
  else if (!(await openWealthAsTester('zh', 'birth=1976-12-03&time=12:00&birthLat=13.7500&birthLon=100.5000&birthTz=Asia/Shanghai' /* 测试账号已按盘付讫名单内的盘签名 ⇒ 刀二按盘持久化直通（真 token；绿道服务端只认测试生日） */))) { check(` 财富页落定`, false, 'NO-PAGE'); }
  else {
    waitForFn(() => abEval(WY_TEXT).body.length > 800, 60000, 500);
    const up = abEval(`[!!document.querySelector('[data-testid="wealth-upgrade-open-yearly"]'), !!document.querySelector('[data-testid="wealth-upgrade-open-monthly"]')]`);
    check(`${tg} VIP 财富页：月/年购买键退役（零价签购买入口）`, up[0] === false && up[1] === false, JSON.stringify(up));
    const clicked = String(abEval(WY_CLICK));
    info(`${tg} 点击年报键`, clicked);
    const t0 = Date.now();
    const done = waitForFn(() => { const s = abEval(WY_TEXT); return !s.busy && (s.bar || (s.body.length > 5000 && /财季|季度/.test(s.body))) ? s : null; }, 900000, 3000);
    const st = done || abEval(WY_TEXT);
    if (st.bar) { abEval(`(() => { document.querySelector('[data-testid="e162-wealth-bar-yearly"]').click(); return 'OK'; })()`); sleep(1500); }
    const body = String(abEval(`(document.body.innerText || '')`));
    const qIdx = body.search(/🌌|年度|年报/);
    const txt = qIdx > 0 ? body.slice(Math.max(0, qIdx - 200)) : body;
    const qHits = (txt.match(/Q\s?[1-4]|第[一二三四]财季|第[一二三四]季度/g) || []).length;
    info(`${tg} 财富年报成稿等待 ${Math.round((Date.now() - t0) / 1000)}s`, `len=${txt.length} qHits=${qHits} bar=${!!st.bar} seal=${st.seal}`);
    shot('e1625-F-wealth-yearly.png');
    // 月序标题（「2026年7月:」形）：首月＝2026年7月、末月＝2027年6月、且按财年顺序单调（严禁自然年 1 月起排）
    const months = [...txt.matchAll(/(2026|2027)年(\d{1,2})月\s*[:：]/g)].map((m) => (Number(m[1]) * 100 + Number(m[2])));
    const order = (v) => (v < 202701 ? v - 202607 : v - 202700 + 5); // 财年序：2026-07 ⇒ 0 … 2027-06 ⇒ 11
    const mono = months.length >= 6 && months.every((v, i) => i === 0 || order(v) >= order(months[i - 1])) && months.every((v) => order(v) >= 0 && order(v) <= 11);
    check(`${tg} 财富年报成稿（VIP 点击生成，≥2000 字）`, !!done && txt.length >= 2000, `len=${txt.length}`);
    if (done && txt.length >= 2000) {
      const fy = /2026\s*[年.]?\s*7\s*月?\s*[–\-—~至到到]\s*2027\s*[年.]?\s*6\s*月?|2026-07-01|FY\s?2026[_\-/ ]?2027|2026\.7\s*[–\-—~]\s*2027\.6/.test(txt) || /澳洲财年/.test(txt);
      const q1Fy = /Q\s?1\s*[（(：:]?[^Q\n]{0,14}(7|七)\s*月?\s*[–\-—~至到]\s*(9|九)/.test(txt) || /第一财季[^第\n]{0,20}(7|七)/.test(txt);
      const q4Fy = /Q\s?4\s*[（(：:]?[^Q\n]{0,14}(4|四)\s*月?\s*[–\-—~至到]\s*(6|六)/.test(txt) || /第四财季[^第\n]{0,20}(4|四)/.test(txt);
      const natQ1 = /Q\s?1\s*[（(：:]?[^Q\n]{0,14}(1|一)\s*月?\s*[–\-—~至到]\s*(3|三)/.test(txt) || /Q\s?4\s*[（(：:]?[^Q\n]{0,14}(10|十)/.test(txt);
      check(`${tg} 财年窗＝澳洲财年 2026-07-01 ~ 2027-06-30`, fy, `fy=${fy}`);
      // 成稿形态＝逐月时间轴（财年 7 月起排；Q 标签非必出）：月序首＝2026年7月 / 末＝2027年6月 / 财年单调；若出现 Q 标签 ⇒ 必须 Q1＝7–9 月、Q4＝4–6 月
      check(`${tg} 四财季编排：月序首月＝2026年7月、末月＝2027年6月、财年单调（严禁自然年 1 月起排）`, months.length >= 6 && months[0] === 202607 && months[months.length - 1] === 202706 && mono, `months=${months.length} first=${months[0]} last=${months[months.length - 1]} mono=${mono}`);
      check(`${tg} 季度标签零错季（Q1 必＝7–9 月；零自然年 Q1 1–3 月）`, !natQ1 && (qHits === 0 || (q1Fy && q4Fy)), `qHits=${qHits} q1Fy=${q1Fy} q4Fy=${q4Fy} natQ1=${natQ1}`);
      const red = (txt.match(/专业财富建议|稳赚|偏财暴发|破财|保证盈利/g) || []).join(',');
      check(`${tg} 合规语系锁：零无牌金融建议红线词`, red === '', red || '0');
      fs.writeFileSync(path.join(OUT, 'e1625-F-wealth-yearly.txt'), txt);
    }
  }
  ab('set', 'viewport', '1440', '900');
}

/** 测试账号 VIP 在期？（只读：service key 直读 user_profiles.paid_plans；禁写） */
async function testerIsVip(sess) {
  try {
    const v = JSON.parse(fs.readFileSync(RWY_VARS, 'utf8'));
    const r = await fetch(v.SUPABASE_URL + '/rest/v1/user_profiles?select=paid_plans&user_id=eq.' + encodeURIComponent(sess.user.id), { headers: { apikey: v.SUPABASE_SERVICE_KEY, Authorization: 'Bearer ' + v.SUPABASE_SERVICE_KEY }, signal: AbortSignal.timeout(8000) });
    const rows = await r.json();
    const pl = (Array.isArray(rows) && rows[0] && rows[0].paid_plans) || {};
    return !!(pl.kindred_vip_annual === true && (!pl.kindred_vip_annual_expires_at || new Date(pl.kindred_vip_annual_expires_at).getTime() > Date.now()));
  } catch (_) { return false; }
}

ab('close', '--all');
const pass = results.filter((r) => r.ok).length;
const fails = results.filter((r) => !r.ok);
console.log(`\n${fails.length === 0 ? '✅' : '❌'} E162.5 真页验收：${pass}/${results.length}${QUICK ? '（QUICK）' : ''}`);
for (const r of fails) console.log(`   ✗ ${r.name}`);
fs.writeFileSync(path.join(OUT, `report${QUICK ? '-quick' : ''}.json`), JSON.stringify({ at: new Date().toISOString(), base: BASE, pass, total: results.length, results, infos }, null, 2));
console.log(`VERIFY_EXIT=${fails.length === 0 ? 0 : 1}`);
process.exit(fails.length === 0 ? 0 : 1);
