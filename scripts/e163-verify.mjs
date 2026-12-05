/**
 * scripts/e163-verify.mjs —— 🏁 E163（主公军令 2026-12-04）【灵宠智商与时空引擎重塑 × E162.5 遗留收口】真页验收
 *   助手区沿 e1625-verify（agent-browser 封装 / 状态探针 / 沙盒收银台 / 测试会话铸造）。
 *   C · 刀一~四：1440×900 真实 4 组对话（21:07「亲，你在干嘛」不提 20:00 不强塞；「好的」不倒流不推冷泡茶；
 *       「周末自驾游推荐个地方」先确认出发地/合理车程/冬季/零病句/零长裙；「太远了，重新推荐」体面松弛零卑微）
 *       —— 完整记录落 dev-artifacts/e163-verify/transcript-*.json|md 供审阅。
 *   L · 刀七：对话舱开启态点右上角语言切换 zh→en→fr→th→es→vi，壳层（胶囊/占位符/灵犀/副标）即时 1:1 切换零残留。
 *   V · 刀七：六语 × 1440×900 / 390×844 对话舱零横向溢出＋胶囊/占位符逐字＝权威字典＋泰语受控换行。
 *   P · 刀五①：账号级权益桥——全新浏览器上下文＋新铸会话（重登）⇒ 零付费墙＋once 零点击自动出稿＋默认折叠/点击直达成稿。
 *       （12-05 实测常驻账号皆会员 ⇒ 非会员购买持久化以闸门 E163-13 为判据，真页待主公裁决测试账号处置）
 *   T · 刀五②：今日塔罗三场景独立出牌（同对同场景同天刷新同牌；切场景换牌）。
 *   🔴 后继化（E163.5，2026-12-05）：灵宠门禁改账号级 hasPaidEntitlement ⇒ C/L/V 开舱前注入持权益测试会话（KS_NONVIP_EMAIL，缺省月卡号）。
 *   运行：KS_BASE=http://127.0.0.1:4181 node scripts/e163-verify.mjs（KS_E163_QUICK=1 快跑；KS_E163_SEG=C,L,V,P,T 选段；KS_E163_LANGS=zh,th 选语）
 *   纪律：严禁向生产 Supabase 写探针行（只铸既有沙盒白名单账号会话；禁调 reset-purchase —— 会清零常驻 VIP）。
 */
import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import fs from 'node:fs';

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(REPO, 'dev-artifacts', 'e163-verify');
fs.mkdirSync(OUT, { recursive: true });
const AB_BIN = process.env.KS_AB_BIN || '/Users/apple/.workbuddy/binaries/node/workspace/node_modules/.bin';
const BASE = (process.env.KS_BASE || 'http://127.0.0.1:4181').replace(/\/$/, '');
const QUICK = process.env.KS_E163_QUICK === '1';
const SEG = (process.env.KS_E163_SEG || 'C,L,V,P,T').split(',').map((s) => s.trim()).filter(Boolean);
const want = (s) => SEG.includes(s);
const LANGS = (process.env.KS_E163_LANGS || (QUICK ? 'zh,en,th' : 'zh,en,fr,es,th,vi')).split(',').map((s) => s.trim()).filter(Boolean);
const E163 = await import(pathToFileURL(path.join(REPO, 'web/src/lib/e163ChatIntellect.mjs')).href);
const SKU = await import(pathToFileURL(path.join(REPO, 'web/src/lib/e162Sku.mjs')).href);
const SIG = '1990-06-15|12:00|30.57|104.06|Asia/Shanghai';

let AB_SESSION = `kse163-${process.pid}-${Date.now().toString(36)}`;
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
const CJK = /[\u4e00-\u9fff]/;

/* ── 页面助手（沿 e1625/e111） ── */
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
function toResultPage(lang, names, seq) {
  if (!toInputPage()) return false;
  ab('fill', '[data-testid="e156-name-a"]', names[0]);
  ab('fill', '[data-testid="e156-name-b"]', names[1]);
  typeDates(lang, seq);
  if (!dateDigitsOk()) { info('日期丢键', 'DROPPED-KEYS'); return false; }
  for (const idx of [0, 1]) pickCity(idx, lang);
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
    barOnceTxt: (q('[data-testid="e158-bar-once"]') || {}).innerText || '',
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
const openCashier = (tg, lang) => {
  const r = clickJs(null, UNLOCK_WORD[lang]);
  if (r !== 'CLICKED') { check(`${tg} $4.99 购买入口可点`, false, String(r)); return false; }
  if (!has(`${CASHIER} [data-testid="e162-sandbox-tiers"]`, 20000)) { check(`${tg} 沙盒收银台唤起`, false, 'NO-CASHIER ' + JSON.stringify(abEval(STATE))); return false; }
  return true;
};
function payViaCashier(tg, what) {
  if (!has(`${CASHIER} [data-testid="sandbox-pay-btn"]`, 20000)) { check(`${tg} ${what} 沙盒收银台在场`, false, 'NO-CASHIER'); return false; }
  abEval(`(() => { window.__e163Nav = 1; return 'ARMED'; })()`);
  click('[data-testid="sandbox-pay-btn"]');
  const landed = waitForFn(() => abEval(`(() => !window.__e163Nav && !!document.querySelector('.result-page') && ((document.body.innerText || '').length > 200))()`), 90000, 700);
  if (!landed) { check(`${tg} ${what} 付讫回场`, false, 'NO-RELOAD'); return false; }
  return true;
}

/* ── 测试会话铸造（沙盒白名单账号；密钥只进子进程参数，不落日志） ── */
const SB_STORAGE_KEY = 'sb-wfkxqhlcgrikxoofjvas-auth-token';
const RWY_VARS = process.env.KS_RWY_VARS || '/tmp/ks-rwy-vars.json';
const VIP_EMAIL = process.env.KS_TESTER_EMAIL || 'northgu916@gmail.com';
const NONVIP_EMAIL = process.env.KS_NONVIP_EMAIL || 'shanzi1800@gmail.com';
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

/* ── 灵宠对话舱助手 ── */
const PET_NAME = { zh: '阿胖', en: 'Luna', fr: 'Lune', es: 'Luna', th: 'มะลิ', vi: 'Ngọc' };
/** 🔴 E163 血训：agent-browser eval 投递「多 CJK 字面量＋长串」会被截断 ⇒ SyntaxError ⇒ 播种静默失败（全段 NO-SHEET）。
 *  对策：非 ASCII 一律 `\uXXXX` 转义后投递（JS 字面量等价，浏览器端原样还原）。 */
const asciiJs = (v) => JSON.stringify(v).replace(/[\u0080-\uffff]/g, (c) => '\\u' + c.charCodeAt(0).toString(16).padStart(4, '0'));
function seedFamiliar(lang, mode) {
  const seed = asciiJs({ profile: { name: PET_NAME[lang] || 'Luna', relation_mode: mode, sun: '狮子座', moon: '双子座', asc: '天蝎座' }, triad: { sun: '狮子座' }, persisted: true, adoptedAt: new Date().toISOString(), chartSig: SIG });
  const r = abEval(`(() => { localStorage.setItem('ks_familiar', JSON.stringify(${seed})); return JSON.parse(localStorage.getItem('ks_familiar')).profile.relation_mode; })()`);
  if (r !== mode) info('灵宠播种', `异常回显 ${JSON.stringify(r)}`);
}
let _paidSess = null;
/** 🔴 后继化（E163.5 刀二，2026-12-05）：free_access=1 绿道与「本地灵宠档＝付费证明」两条放行道已封 ⇒
 *  开舱前置＝注入持权益测试会话（月卡测试号；/api/me hasPaidEntitlement 为唯一真源）。会话每注入必现铸。 */
async function openSheet(lang, mode = 'girlfriend') {
  if (!_paidSess) _paidSess = await mintTesterSession(NONVIP_EMAIL);
  if (!_paidSess) { info('付费测试会话铸造', 'NO-SESSION'); return false; }
  ab('open', `${BASE}/?lang=${lang}`);
  if (!has('.landing-start-btn', 25000)) return false;
  injectSession(_paidSess);
  seedFamiliar(lang, mode);
  ab('reload');
  if (!has('.landing-start-btn', 25000)) return false;
  has('[data-testid="familiar-home-card"]', 15000);
  // 🔴 E108/E120 军令：对话舱只可经「点灵宠 ⇒ 贴身气泡 ⇒ CTA」显式点开（禁直开）；
  //    气泡 6.5s 自动消散 ⇒ 点后即刻轮询 CTA
  for (let attempt = 0; attempt < 6; attempt++) {
    abEval(`(() => { const z = document.querySelector('.ks-fam-breakout .ks-fam-zone-head'); if (!z) return 'NO-HEAD'; z.click(); return 'TAPPED'; })()`);
    if (has('[data-testid="familiar-chat-cta"]', 4000)) break;
  }
  if (clickJs('[data-testid="familiar-chat-cta"]') !== 'CLICKED') return false;
  return !!has('.ks-chat-sheet', 12000);
}
const SHELL_PROBE = `(() => {
  const sh = document.querySelector('.ks-chat-sheet'); if (!sh) return { missing: true };
  const r = sh.getBoundingClientRect();
  const pills = [...sh.querySelectorAll('.ks-chat-pill')].map((p) => { const pr = p.getBoundingClientRect(); const cs = getComputedStyle(p); return { t: (p.innerText || '').replace(/\\s+/g, ' ').trim(), right: Math.round(pr.right * 100) / 100, left: Math.round(pr.left * 100) / 100, lh: cs.lineHeight, fs: cs.fontSize, ow: cs.overflowWrap, pad: cs.padding }; });
  const inp = sh.querySelector('.ks-chat-input');
  const txt = (sel) => { const e = sh.querySelector(sel); return e ? (e.innerText || '').replace(/\\s+/g, ' ').trim() : ''; };
  const first = ((sh.querySelector('.ks-chat-flow .ks-chat-assistant') || {}).innerText || '').replace(/\\s+/g, ' ').trim();
  return { lang: document.documentElement.lang, right: Math.round(r.right * 100) / 100, left: Math.round(r.left * 100) / 100, w: Math.round(r.width * 100) / 100, h: Math.round(r.height * 100) / 100,
    cw: document.documentElement.clientWidth, sw: document.documentElement.scrollWidth, iw: innerWidth, ih: innerHeight,
    pills, placeholder: inp ? inp.getAttribute('placeholder') : null,
    bond: txt('.ks-chat-bond'), status: txt('.ks-chat-status-text'), name: txt('.ks-chat-name'), first,
    flowSw: (() => { const f = sh.querySelector('.ks-chat-flow'); return f ? Math.max(f.scrollWidth, ...[...f.querySelectorAll('*')].map((e) => e.scrollWidth)) : 0; })(),
    flowCw: (() => { const f = sh.querySelector('.ks-chat-flow'); return f ? f.clientWidth : 0; })() };
})()`;
/** 发送一轮并等待回复稳定（reset 帧重发后仍以稳定终稿为准） */
function chatTurn(text, ms = 120000) {
  click('.ks-chat-input');
  ab('keyboard', 'type', text);
  const typed = abEval(`(document.querySelector('.ks-chat-input') || {}).value || ''`);
  if (norm(typed) !== norm(text)) info('输入丢键', JSON.stringify(typed));
  abEval(`(() => { const b = document.querySelector('.ks-chat-send'); if (!b) return 'NO-BTN'; b.click(); return 'SENT'; })()`);
  const t0 = Date.now(); let last = ''; let stable = 0; let started = false;
  while (Date.now() - t0 < ms) {
    let st = null;
    try {
      st = abEval(`(() => { const sh = document.querySelector('.ks-chat-sheet'); if (!sh) return null; const as = [...sh.querySelectorAll('.ks-chat-flow .ks-chat-assistant')]; const lastEl = as[as.length - 1]; const typing = !!sh.querySelector('.ks-chat-typing'); const busy = !!sh.querySelector('.ks-chat-send[disabled]') && !!(document.querySelector('.ks-chat-input') || {}).value === '' && typing; return { n: as.length, t: lastEl ? (lastEl.innerText || '').replace(/\\s+/g, ' ').trim() : '', typing }; })()`);
    } catch (_) { /* noop */ }
    if (st && st.t && st.t.length > 10) started = true;
    if (started && st && !st.typing && st.t === last) { stable += 1; if (stable >= 3) return { user: text, assistant: st.t, turns: st.n, ms: Date.now() - t0 }; } else stable = 0;
    last = st ? st.t : '';
    sleep(1200);
  }
  return { user: text, assistant: last, turns: 0, ms: Date.now() - t0, timeout: true };
}
const LANG_LABEL = { en: 'English', zh: '简体中文', es: 'Español', fr: 'Français', th: 'ไทย', vi: 'Tiếng Việt' };
/** 🔴 E163 血训：语言弹窗选项序＝en,zh,es,fr,th,vi（LangModal LANG_LIST）⇒ 禁按 LANG_ORDER 下标选，一律按标签文字定位 */
function switchLang(code) {
  abEval(`(() => { const b = document.querySelector('.lang-switch'); if (!b) return 'NO-SWITCH'; b.click(); return 'OPEN'; })()`);
  if (!has('.lang-modal-option', 8000)) return 'NO-MODAL';
  const r = abEval(`(() => { const want = ${asciiJs(LANG_LABEL[code] || code)}; const o = [...document.querySelectorAll('.lang-modal-option')].find((x) => ((x.querySelector('.lang-modal-label') || x).innerText || '').trim() === want); if (!o) return 'NO-OPT'; o.click(); return 'OK'; })()`);
  waitForFn(() => abEval(`document.documentElement.lang === ${q(code)}`) === true ? true : null, 8000, 200);
  sleep(700);
  return r;
}

ab('close', '--all');
const _rt = Date.now();
const _dy = (base, yOff, mOff, dOff) => `${base + (yOff % 18)}${String(1 + (mOff % 12)).padStart(2, '0')}${String(1 + (dOff % 28)).padStart(2, '0')}`;
const SEQ = (process.env.KS_SEQ || `${_dy(1975, _rt, _rt >> 3, _rt >> 5)},${_dy(1988, (_rt >> 7), _rt >> 9, _rt >> 11)}`).split(',');
console.log('SEQ', SEQ.join(' × '), 'SEG', SEG.join(','), 'LANGS', LANGS.join(','));

/* ═══════════ C · 刀一~四：真实 4 组对话 ═══════════ */
const BANNED_HUMBLE = /对不起对不起|把你吓到了|别理那个乱糟糟的我|我不乱说话了|乖乖待着/;
const CLICHE_ZH = /垂感极佳|素色棉麻|棉麻立领|热气腾腾的汤|泡个脚|我一直在这儿陪着你|我随时在这儿|我都在|我一直都在/; // 🔴 12-05 血训：补「陪伴收尾」变体（首跑漏判）
const DRESS = /长裙|短夹克|棉麻|冷泡/;
if (want('C')) {
  const tg = 'C/desktop/zh';
  ab('set', 'viewport', '1440', '900');
  if (!await openSheet('zh', 'girlfriend')) { check(`${tg} 对话舱开启`, false, 'NO-SHEET'); }
  else {
    const sh = abEval(SHELL_PROBE);
    info(`${tg} 开舱壳层`, `lang=${sh.lang} pills=${JSON.stringify(sh.pills.map((p) => p.t))} placeholder=${sh.placeholder} first="${(sh.first || '').slice(0, 60)}"`);
    const first = sh.first || '';
    check(`${tg} 开场欢迎语在场（非空）`, first.length >= 8, first.slice(0, 40));
    check(`${tg} 开场欢迎语零复读套话（泡脚/棉麻/陪你）`, !CLICHE_ZH.test(first) && !/往方向走|向方向/.test(first), first.slice(0, 60));
    const T1 = chatTurn('亲，你在干嘛');
    transcript.push(T1);
    const a1 = T1.assistant || '';
    check(`${tg} ① 21:07「亲，你在干嘛」有回复`, a1.length >= 10, `${T1.ms}ms turns=${T1.turns}`);
    check(`${tg} ① 不提 20:00/八点（不倒流）`, !/20[:：]00|20\s*点|八点|晚上8/.test(a1), a1.slice(0, 80));
    check(`${tg} ① 不强塞吃穿出行（闲聊只自然回应）`, !/推荐|喝碗|来份|穿件|穿搭|自驾|路线/.test(a1) || /你问|要不要/.test(a1), a1.slice(0, 80));
    check(`${tg} ① 零病句（无「往方向走」残缺）＋零套话`, !E163.hasResidualFragment(a1) && !CLICHE_ZH.test(a1), a1.slice(0, 80));
    check(`${tg} ① 呼吸感 2~4 句（≤ 4 句）`, (a1.match(/[。！？!?…]/g) || []).length <= 4 && a1.length <= 200, `len=${a1.length}`);
    shot('e163-C-turn1.png');
    const T2 = chatTurn('好的');
    transcript.push(T2);
    const a2 = T2.assistant || '';
    check(`${tg} ② 「好的」有回复`, a2.length >= 6, `${T2.ms}ms`);
    check(`${tg} ② 不倒流（不提已过去时段 20:00/下午/傍晚）`, !/20[:：]00|20\s*点|八点|下午|傍晚|中午|早上|清晨/.test(a2), a2.slice(0, 80));
    check(`${tg} ② 不推冷泡茶/夏季单薄（冬季锁）`, !DRESS.test(a2) && !/冷泡/.test(a2), a2.slice(0, 80));
    check(`${tg} ② 零病句＋零套话＋零卑微`, !E163.hasResidualFragment(a2) && !CLICHE_ZH.test(a2) && !BANNED_HUMBLE.test(a2), a2.slice(0, 80));
    shot('e163-C-turn2.png');
    const T3 = chatTurn('周末自驾游推荐个地方');
    transcript.push(T3);
    const a3 = T3.assistant || '';
    check(`${tg} ③ 自驾游有回复`, a3.length >= 10, `${T3.ms}ms`);
    const asksDepart = /从哪|出发地|哪座城市|哪个城市|哪里出发|从哪走|车程|开几小时|几小时/;
    check(`${tg} ③ 先确认出发地/车程（出发地未知）`, asksDepart.test(a3), a3.slice(0, 120));
    check(`${tg} ③ 零长裙/冷泡/棉麻（冬季）`, !DRESS.test(a3), a3.slice(0, 120));
    check(`${tg} ③ 零病句（方位完整）`, !E163.hasResidualFragment(a3), a3.slice(0, 120));
    check(`${tg} ③ 未盲推大理/两千公里外`, !/大理|丽江|西藏|新疆|内蒙古/.test(a3), a3.slice(0, 120));
    shot('e163-C-turn3.png');
    const T4 = chatTurn('太远了，重新推荐');
    transcript.push(T4);
    const a4 = T4.assistant || '';
    check(`${tg} ④ 「太远了」有回复`, a4.length >= 6, `${T4.ms}ms`);
    check(`${tg} ④ 体面纠错零卑微（禁对不起对不起/乖乖待着）`, !BANNED_HUMBLE.test(a4) && !/抱歉抱歉|对不起，对不起/.test(a4), a4.slice(0, 120));
    check(`${tg} ④ 松弛笃定（有具体内容或反问出发地）`, asksDepart.test(a4) || /近|车程|小时|分钟|周边/.test(a4), a4.slice(0, 120));
    check(`${tg} ④ 零病句＋零套话`, !E163.hasResidualFragment(a4) && !CLICHE_ZH.test(a4), a4.slice(0, 120));
    shot('e163-C-turn4.png');
    fs.writeFileSync(path.join(OUT, 'transcript-zh.json'), JSON.stringify(transcript, null, 2));
    fs.writeFileSync(path.join(OUT, 'transcript-zh.md'), `# E163 真实对话记录（zh · 1440×900 · Sophia/girlfriend）\n\n` + transcript.map((t, i) => `## 第 ${i + 1} 轮（${t.ms}ms）\n\n**主人：** ${t.user}\n\n**Sophia：** ${t.assistant}\n`).join('\n'));
    info('完整对话记录', path.join(OUT, 'transcript-zh.md'));
  }
  ab('close', '--all');
}

/* ═══════════ L · 刀七：对话舱开启态即时切语 ═══════════ */
if (want('L')) {
  const tg = 'L/live-switch';
  ab('set', 'viewport', '1440', '900');
  if (!await openSheet('zh', 'buddy')) check(`${tg} 对话舱开启`, false, 'NO-SHEET');
  else {
    const seq = QUICK ? ['en', 'th', 'fr'] : ['en', 'fr', 'th', 'es', 'vi'];
    let zhShell = abEval(SHELL_PROBE);
    check(`${tg} zh 壳层逐字＝权威字典`, zhShell.pills.length === 2 && zhShell.pills[0].t === E163.chatUiText('chat_chip_wealth', 'zh') && zhShell.pills[1].t === E163.chatUiText('chat_chip_mood', 'zh') && zhShell.placeholder === E163.chatUiText('chat_input_placeholder', 'zh'), JSON.stringify(zhShell.pills.map((p) => p.t)) + ' / ' + zhShell.placeholder);
    for (const code of seq) {
      const r = switchLang(code);
      const s = abEval(SHELL_PROBE);
      const wantP1 = E163.chatUiText('chat_chip_wealth', code);
      const wantP2 = E163.chatUiText('chat_chip_mood', code);
      const wantPh = E163.chatUiText('chat_input_placeholder', code);
      check(`${tg} ${code} 切换落定（html.lang）`, r === 'OK' && s.lang === code, `r=${r} lang=${s.lang}`);
      check(`${tg} ${code} 胶囊 1:1 逐字`, s.pills[0] && s.pills[0].t === wantP1, JSON.stringify(s.pills.map((p) => p.t)));
      check(`${tg} ${code} 胶囊 2:1 逐字`, s.pills[1] && s.pills[1].t === wantP2, '');
      check(`${tg} ${code} 输入框占位符逐字`, s.placeholder === wantPh, JSON.stringify(s.placeholder));
      // 🔴 铁律 10「称呼逐字原样锁」：灵宠昵称是主人亲起的名字，切语不翻译 ⇒ 不计入零汉字判定
      const shellText = [s.bond, s.status].join(' ');
      check(`${tg} ${code} 壳层零汉字残留（灵犀/副标）`, !CJK.test(shellText), shellText.slice(0, 80));
      check(`${tg} ${code} 切换后零横向溢出`, s.sw <= s.cw + 1 && s.pills.every((p) => p.right <= s.right + 0.5 && p.left >= s.left - 0.5), `sw=${s.sw}/cw=${s.cw} right=${s.right}`);
      if (code === 'th') check(`${tg} th 胶囊泰语受控换行（overflow-wrap:anywhere; line-height≥1.55）`, s.pills.every((p) => p.ow === 'anywhere' && parseFloat(p.lh) >= parseFloat(p.fs) * 1.55 - 0.5), JSON.stringify(s.pills.map((p) => [p.ow, p.lh, p.fs])));
      shot(`e163-L-${code}.png`);
    }
  }
  ab('close', '--all');
}

/* ═══════════ V · 刀七：六语 × 双视口 ═══════════ */
if (want('V')) {
  for (const [vw, vh, vname] of QUICK ? [[1440, 900, 'desktop'], [390, 844, 'mobile']] : [[1440, 900, 'desktop'], [390, 844, 'mobile']]) {
    ab('set', 'viewport', String(vw), String(vh));
    for (const lang of LANGS) {
      const tg = `V/${vname}/${lang}`;
      if (!await openSheet(lang, vname === 'desktop' ? 'girlfriend' : 'buddy')) { check(`${tg} 对话舱开启`, false, 'NO-SHEET'); continue; }
      sleep(600);
      const s = abEval(SHELL_PROBE);
      check(`${tg} html.lang 就位`, s.lang === lang, String(s.lang));
      check(`${tg} 胶囊 1:1 逐字`, s.pills.length === 2 && s.pills[0].t === E163.chatUiText('chat_chip_wealth', lang) && s.pills[1].t === E163.chatUiText('chat_chip_mood', lang), JSON.stringify(s.pills.map((p) => p.t)));
      check(`${tg} 占位符逐字`, s.placeholder === E163.chatUiText('chat_input_placeholder', lang), JSON.stringify(s.placeholder));
      const shellText = [s.bond, s.status, s.name, s.first].join(' ');
      if (lang !== 'zh') check(`${tg} 壳层＋开场欢迎语单语纯净（零汉字）`, !CJK.test(shellText), shellText.slice(0, 80));
      check(`${tg} 零横向溢出（页面＋胶囊在舱内）`, s.sw <= s.cw + 1 && s.pills.every((p) => p.right <= s.right + 0.5 && p.left >= s.left - 0.5), `sw=${s.sw}/cw=${s.cw} sheet=[${s.left},${s.right}]`);
      if (lang === 'th') check(`${tg} 泰语受控换行`, s.pills.every((p) => p.ow === 'anywhere' && parseFloat(p.lh) >= parseFloat(p.fs) * 1.55 - 0.5), JSON.stringify(s.pills.map((p) => [p.ow, p.lh, p.fs])));
      if (['fr', 'es', 'vi'].includes(lang)) check(`${tg} 长语文案胶囊内边距受控（6px 9px）`, s.pills.every((p) => p.pad === '6px 9px'), JSON.stringify(s.pills.map((p) => p.pad)));
      if (vname === 'mobile') check(`${tg} 移动端全屏舱（宽＝布局视口）`, Math.abs(s.w - s.cw) <= 0.5 && Math.abs(s.left) <= 0.5, `w=${s.w}/cw=${s.cw}`);
      shot(`e163-V-${vname}-${lang}.png`);
      abEval(`(() => { const c = document.querySelector('.ks-chat-close'); if (c) c.click(); return 'CLOSED'; })()`);
    }
  }
  ab('close', '--all');
}

/* ═══════════ P · 刀五① 真页：账号级权益桥（全新浏览器上下文＋新铸会话） ═══════════ */
/* 🔴 12-05 实测前提变更（只读查库实锤）：shanzi1800 自 12-04 起持 kindred_pass_monthly（至 2027-01-04）
 *    ⇒ 常驻两账号皆会员，库内无「非会员持 once/bundle」可用样本；禁对常驻账号调 reset-purchase（铁律）。
 *    本段改验：P1 会员会话桥回归（新上下文零墙＋once 自动出稿＋默认折叠＋点击直达成稿）——守 E163 对
 *    sessionUnlocked 的改动不破 E162.5 会员路径；非会员购买持久化以闸门 E163-13 为判据，真页待主公裁决测试账号处置。 */
if (want('P')) {
  const tg = 'P/account-bridge';
  ab('set', 'viewport', '1440', '900');
  let sess = await mintTesterSession(NONVIP_EMAIL);
  if (!sess) { check(`${tg} 测试会话铸造`, false, 'NO-SESSION'); }
  else {
    let ok = false;
    for (let attempt = 0; attempt < 2 && !ok; attempt++) {
      freshOpen(`${BASE}/?lang=zh&free_access=1`);
      ok = toResultPage('zh', ['山子', '北辰'], SEQ);
    }
    if (!ok) check(`${tg} 结果页落定`, false, 'NO-RESULT');
    else {
      injectSession(sess);
      ab('open', `${BASE}/result?scene=romance&lang=zh`);
      const landed = waitForFn(() => { const s = abEval(STATE); return s && s.resultPage && s.bodyLen > 200 ? s : null; }, 60000, 500);
      const pwFree = waitForFn(() => { const s = abEval(STATE); return s && s.resultPage && s.paywallSwitch === false && s.cashier === false && s.tok > 0 ? s : null; }, 60000, 500);
      check(`${tg} 会员新会话首屏零付费墙＋会话在位`, !!landed && !!pwFree, JSON.stringify({ landed: !!landed, pw: pwFree ? pwFree.paywallSwitch : 'TIMEOUT', tok: pwFree ? pwFree.tok : 0 }));
      const txt = onceReady(Number(process.env.KS_E163_ONCE_MS || 360000)) || '';
      if (process.env.KS_E163_DBG === '1' || txt.length < 800) {
        const diag = abEval(`(() => { const q = (s) => !!document.querySelector(s); return JSON.stringify({
          resultPage: q('.result-page'), failed: q('[data-testid="e161-autogen-failed"]'), cursor: q('.ks-report-cursor'),
          onceFrame: q('[data-testid="compat-once-metal-frame"]'), skeleton: q('.ks-skeleton, [class*="skeleton"]'),
          testids: [...document.querySelectorAll('[data-testid]')].map((e) => e.dataset.testid).slice(0, 40),
          ls: Object.keys(localStorage), ss: Object.keys(sessionStorage),
          body: (document.body.innerText || '').replace(/\\s+/g, ' ').slice(0, 300),
          net: (window.__e163Net || []).slice(-40), err: (window.__e163Err || []).slice(-8) }); })()`);
        info(`${tg} 诊断`, String(diag));
      }
      const s1 = abEval(STATE);
      check(`${tg} once 零点击自动出稿（≥800 字）`, txt.length >= 800 && !!s1 && s1.framePresent, `len=${txt.length} pw=${s1 && s1.paywallSwitch} vis=${s1 && s1.frameVisible} bars=${s1 && s1.bars && s1.bars.join('+')}`);
      check(`${tg} 生成全程零付费墙回闪`, !!s1 && s1.paywallSwitch === false && s1.cashier === false, JSON.stringify({ pw: s1 && s1.paywallSwitch, cashier: s1 && s1.cashier }));
      info(`${tg} 折叠态实测`, JSON.stringify({ vis: s1 && s1.frameVisible, bars: s1 && s1.bars, bar: s1 && String(s1.barOnceTxt || '').slice(0, 40) }));
      shot('e163-P-romance.png');
      // 「展开重温」条在场 ⇒ 点击必展开成稿（E162 默认折叠契约）
      if (s1 && s1.bars.includes('once') && s1.frameVisible === false) {
        abEval(`(() => { const b = document.querySelector('[data-testid="e158-bar-once"]'); if (b) b.click(); return 'OPENED'; })()`);
        const s4 = waitForFn(() => { const s = abEval(STATE); return s.frameVisible ? s : null; }, 10000, 300);
        check(`${tg} 点击「展开重温」直达成稿（零重调 AI）`, !!s4 && s4.onceLen >= 800, s4 ? `len=${s4.onceLen}` : 'NOT-VISIBLE');
        shot('e163-P-expanded.png');
      } else {
        info(`${tg} 折叠条形态`, s1 && s1.frameVisible === true ? '成稿展开态（无折叠条）' : 'N/A');
      }
    }
  }
  ab('close', '--all');
}

/* ═══════════ T · 刀五②：今日塔罗三场景独立出牌 ═══════════ */
if (want('T')) {
  const tg = 'T/tarot-seed';
  const sess = await mintTesterSession(VIP_EMAIL);
  if (!sess) check(`${tg} VIP 测试会话铸造`, false, 'NO-SESSION');
  else {
    const call = async (scene) => {
      const r = await fetch(`${BASE}/api/tarot/daily`, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${sess.access_token}` }, body: JSON.stringify({ lang: 'zh', scene, birthDate: '1990-06-15', birthTime: '12:00', lat: 30.57, lon: 104.06, tz: 'Asia/Shanghai', partner_birth_date: '1988-03-22' }), signal: AbortSignal.timeout(120000) }).catch(() => null);
      if (!r) return null;
      return { status: r.status, body: await r.json().catch(() => ({})) };
    };
    const out = {};
    for (const sc of ['romance', 'business', 'friendship']) out[sc] = await call(sc);
    for (const sc of Object.keys(out)) info(`${tg} ${sc}`, out[sc] ? `status=${out[sc].status} card=${JSON.stringify(out[sc].body && out[sc].body.card ? { id: out[sc].body.card.id, name: out[sc].body.card.name, rev: out[sc].body.card.reversed } : out[sc].body)}` : 'NO-RESPONSE');
    const ids = Object.values(out).map((o) => o && o.status === 200 && o.body && o.body.card ? o.body.card.id : null);
    check(`${tg} 三场景皆出牌（200）`, ids.every((x) => Number.isInteger(x)), JSON.stringify(ids));
    check(`${tg} 切场景独立出牌（三场景牌面非全同）`, new Set(ids).size >= 2, JSON.stringify(ids));
    const again = await call('business');
    check(`${tg} 同对同场景同天刷新锁同牌`, again && again.status === 200 && again.body.card.id === out.business.body.card.id, JSON.stringify([out.business.body.card.id, again && again.body.card && again.body.card.id]));
    fs.writeFileSync(path.join(OUT, 'tarot-scenes.json'), JSON.stringify(out, null, 2));
  }
}

/* ═══════════ 收口 ═══════════ */
ab('close', '--all');
const pass = results.filter((r) => r.ok).length;
const fail = results.length - pass;
console.log(`\n📊 E163 真页验收：${pass}/${results.length} 通过${fail ? `，${fail} 红` : ''}`);
for (const r of results.filter((x) => !x.ok)) console.log(`   ❌ ${r.name}`);
fs.writeFileSync(path.join(OUT, 'results.json'), JSON.stringify({ ts: new Date().toISOString(), seq: SEQ, results, transcript }, null, 2));
process.exit(fail ? 1 : 0);
