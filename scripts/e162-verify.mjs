/**
 * scripts/e162-verify.mjs —— 💰 E162（主公军令 2026-12-03）【商业化终局架构与全站体验收口】真页验收
 *   助手区沿 e1615-verify（agent-browser 封装 / 状态探针 / 沙盒收银台）；全程匿名沙盒链（E99 零阻力）。
 *   P · 六语 × 双视口（1440×900＋390×844）付费墙：四档在场（主 $4.99＋三并行档）＋标题/价签逐字＝e162Sku 真源＋
 *       旧零售价（$1.99/$2.99/$29.99/$99.99）零残留＋年鉴卡「关系星轨年鉴」零 🎂/💀/太阳返照＋塔罗会员锁（upsell＋🔒 月卡标题）＋
 *       沙盒收银台四档切换（single 默认 on ⇒ 点 VIP 翻转）＋Esc 复位＋零横向溢出（泰语行高）。
 *   W · 财富报告页：旧零售价零残留＋月/年按钮直呼 kindred_pass_monthly / kindred_vip_annual（收银台对应档 on）＋零横向溢出。
 *   D · 刀二默认折叠：付 $4.99 出稿后 reload ⇒ once 区折叠为黑金折叠条；点条原地重开逐字；再 reload AI 请求 0。
 *   运行：KS_BASE=http://127.0.0.1:4181 node scripts/e162-verify.mjs（KS_E162_QUICK=1 快跑；KS_E162_SEG=P,W,D 选段；KS_E162_LANGS=zh,en 选语）
 *   纪律：严禁向生产 Supabase 写探针行；密钥不落日志。
 */
import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import fs from 'node:fs';

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(REPO, 'dev-artifacts', 'e162-verify');
fs.mkdirSync(OUT, { recursive: true });
const AB_BIN = process.env.KS_AB_BIN || '/Users/apple/.workbuddy/binaries/node/workspace/node_modules/.bin';
const BASE = (process.env.KS_BASE || 'http://127.0.0.1:4181').replace(/\/$/, '');
const QUICK = process.env.KS_E162_QUICK === '1';
const SEG = (process.env.KS_E162_SEG || 'P,W,D').split(',').map((s) => s.trim()).filter(Boolean);
const want = (s) => SEG.includes(s);
const SKU = await import(pathToFileURL(path.join(REPO, 'web/src/lib/e162Sku.mjs')).href);
const I18N = await import(pathToFileURL(path.join(REPO, 'lib/i18n/e162I18n.mjs')).href);

const LANGS = ['zh', 'en', 'fr', 'es', 'th', 'vi'];
const UNLOCK_WORD = { zh: '立即解锁', en: 'Unlock Now', fr: 'Débloquer Maintenant', es: 'Desbloquear Ahora', th: 'ปลดล็อกเลย', vi: 'Mở khóa ngay' };
const ORDER = SKU.E162_PAYWALL_ORDER;
const WEALTH_QS = 'birth=1976-12-03&time=12:00&birthLat=22.5431&birthLon=114.0579&birthTz=Asia/Shanghai';
const RETIRED = /(?<![0-9.,])(?:1|2|29|99)[.,]99(?![0-9])/g;

let AB_SESSION = `kse162-${process.pid}-${Date.now().toString(36)}`;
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
async function openWealthAsTester(lang) {
  const sess = await mintTesterSession();
  if (!sess) return false;
  freshOpen(`${BASE}/?lang=${lang}`);
  injectSession(sess);
  ab('open', `${BASE}/wealth/report?${WEALTH_QS}&lang=${lang}`);
  waitForFn(() => abEval('!!document.body && document.body.innerText.length > 200'), 30000, 500);
  return true;
}
const HAS_UPGRADE_BTN = `!!document.querySelector('[data-testid="wealth-upgrade-open-monthly"]')`;

ab('close', '--all');
const _rt = Date.now();
const _dy = (base, yOff, mOff, dOff) => `${base + (yOff % 18)}${String(1 + (mOff % 12)).padStart(2, '0')}${String(1 + (dOff % 28)).padStart(2, '0')}`;
const SEQ = (process.env.KS_SEQ || `${_dy(1975, _rt, _rt >> 3, _rt >> 5)},${_dy(1988, (_rt >> 7), _rt >> 9, _rt >> 11)}`).split(',');
console.log('SEQ', SEQ.join(' × '));

/* ═══════════ P · 六语 × 双视口 付费墙 ═══════════ */
if (want('P')) {
  for (const [vname, w, h] of [['desktop', 1440, 900], ['mobile', 390, 844]]) {
    const langs = QUICK ? (vname === 'desktop' ? ['zh'] : ['th']) : (process.env.KS_E162_LANGS ? process.env.KS_E162_LANGS.split(',') : LANGS);
    ab('set', 'viewport', String(w), String(h));
    for (const lang of langs) {
      const tg = `${vname}/${lang} P`;
      const nm = lang === 'zh' ? ['山子', '北辰'] : ['Alex', 'Sam'];
      freshOpen(`${BASE}/?lang=${lang}&free_access=1`);
      let ok = toResultPage(tg, lang, nm, true, lang === 'zh' ? SEQ : undefined);
      if (!ok) { info(`${tg} 输入页未过（丢键偶发）⇒ 重走一次`, 'RETRY'); freshOpen(`${BASE}/?lang=${lang}&free_access=1`); ok = toResultPage(tg, lang, nm, true, lang === 'zh' ? SEQ : undefined); }
      if (!ok) { shot(`e162-P-FAIL-${vname}-${lang}.png`); check(`${tg} 结果页落定`, false, 'NO-RESULT'); continue; }
      if (!settlePaywall(30000)) { check(`${tg} 情爱付费墙初态`, false, JSON.stringify(abEval(STATE))); continue; }
      waitForFn(() => abEval(`!!document.querySelector('[data-testid="e162-tier-kindred_vip_annual"]')`) === true ? true : null, 8000, 300);
      const almWait = waitForFn(() => abEval(`!!document.querySelector('[data-testid="e158-tarot-gate-hint"]')`) === true ? true : null, 30000, 500);
      if (!almWait) info(`${tg} 塔罗门禁 30s 未落齐`, 'TIMEOUT');
      const p = abEval(PAYWALL_PROBE);
      if (process.env.KS_E162_DEBUG) {
        console.log('PW>> ' + norm(p.pw).slice(0, 700));
        for (const m of String(p.body).matchAll(/[🎂💀]|太阳返照|Solar Return|生日年鉴/g)) console.log('DIRTY>> …' + String(p.body).slice(Math.max(0, m.index - 30), m.index + 30).replace(/\s+/g, ' ') + '…');
        console.log('BODY>> ' + norm(p.body).slice(0, 500));
        shot(`e162-DEBUG-${vname}-${lang}.png`);
      }
      const title = (sku) => norm(SKU.e162SkuTitle(sku, lang));
      const price = (sku) => SKU.e162PriceLabel(sku, lang);
      const mainBtn = abEval(`(() => { const b = [...document.querySelectorAll('button')].find((x) => (x.innerText || '').includes(${q(UNLOCK_WORD[lang])})); return b ? (b.innerText || '').replace(/\\s+/g, ' ').trim() : null; })()`);
      const mainOk = !!mainBtn && norm(p.body).includes(price('single_report'));
      const tiersOk = p.tiers.slice(1).every((t) => !!t.txt && t.txt.includes(title(t.sku)) && t.txt.includes(price(t.sku)));
      check(`${tg} 四档付费墙在场：主键「${UNLOCK_WORD[lang]}」＋$4.99 单次价签＋三并行档标题/价签逐字＝e162Sku 真源`, mainOk && tiersOk && p.tiers.slice(1).every((t) => !!t.rect && t.rect.h >= 48),
        `main=${q(mainBtn)} tiers=${p.tiers.slice(1).map((t) => (t.txt || 'null').slice(0, 46)).join(' | ')} h=${p.tiers.slice(1).map((t) => t.rect && t.rect.h).join('/')}`);
      const retired = retiredHits(p.body);
      check(`${tg} 旧零售价零残留（$1.99 / $2.99 / $29.99 / $99.99）`, retired === '', `hits=${retired || '0'}`);
      const almWant = norm(I18N.e162T('almanac_card_title', lang));
      const almOk = p.almanac === null;   // 年鉴卡仅在成稿后渲染（D 段验收标题）
      const dirtyHits = [...new Set((p.body.match(/[🎂💀]/gu) || []).concat((p.body.match(/太阳返照|Solar Return|生日年鉴/g) || [])))].join(',');
      const dirty = dirtyHits !== '';
      check(`${tg} 付费墙页零旧抬头（零 🎂/💀/太阳返照/生日年鉴；年鉴卡未渲染＝付费墙态设计）`, almOk && dirty === false, `title=${q(p.almanac)} dirty=${dirtyHits || '0'} rect=${JSON.stringify(p.almanacRect)}`);
      check(`${tg} 塔罗门禁（$4.99 未解锁）：购买键置灰 🔒 ${title('kindred_pass_monthly')}＋门禁提示在场`, !!p.tb && p.tb.disabled === true && /🔒/.test(p.tb.txt) && p.tb.txt.includes(title('kindred_pass_monthly')) && p.gate === true && !p.upsell, `btn=${q(p.tb && p.tb.txt)} disabled=${p.tb && p.tb.disabled} gate=${p.gate} upsell=${q(p.upsell)}`);
      if (openCashier(tg, lang)) {
        const c0 = cashierOn();
        check(`${tg} 收银台四档切换器在场：默认 single_report on，四档价签逐字`, c0.length === 4 && c0.filter((x) => x.on).length === 1 && c0[0].on === true && c0.every((x) => !!x.txt && x.txt.includes(price(x.sku))), c0.map((x) => `${x.sku}:${x.on ? 'ON' : 'off'}:${x.txt}`).join(' | '));
        shot(`e162-P-${vname}-${lang}-cashier.png`);
        abEval(`(() => { document.querySelector('[data-testid="e162-sandbox-tier-kindred_vip_annual"]').click(); return 'OK'; })()`);
        const c1 = waitForFn(() => { const c = cashierOn(); return c && c[3].on === true && c.filter((x) => x.on).length === 1 ? c : null; }, 5000, 100);
        check(`${tg} 点 VIP 档 ⇒ 唯一 on 翻转为 kindred_vip_annual`, !!c1, c1 ? c1.map((x) => (x.on ? 'ON' : 'off')).join('/') : 'NO-FLIP');
        abEval(`(() => { document.querySelector('[data-testid="e162-sandbox-tier-kindred_pass_monthly"]').click(); return 'OK'; })()`);
        const c2 = waitForFn(() => { const c = cashierOn(); return c && c[2].on === true && c.filter((x) => x.on).length === 1 ? c : null; }, 5000, 100);
        check(`${tg} 点月卡档 ⇒ 唯一 on 翻转为 kindred_pass_monthly`, !!c2);
        shot(`e162-P-${vname}-${lang}-cashier-vip.png`);
        check(`${tg} Esc 关闭收银台`, !!closeCashier());
      }
      const ov = abEval(PAYWALL_PROBE);
      const inVp = ov.tiers.slice(1).every((t) => !!t.rect && t.rect.l >= 0 && t.rect.r <= ov.iw + 1 && !!t.rect.lh && parseFloat(t.rect.lh) / parseFloat(t.rect.fs) >= (lang === 'th' ? 1.3 : 1.2));
      check(`${tg} 零横向溢出（scrollWidth<=innerWidth）＋三档键在视口内＋行高受控（${lang === 'th' ? '泰语 ≥1.3' : '≥1.2'}）`, ov.sw <= ov.iw && ov.bw <= ov.iw && inVp, `sw=${ov.sw} bw=${ov.bw} iw=${ov.iw} lh=${ov.tiers.slice(1).map((t) => t.rect && t.rect.lh + '/' + t.rect.fs).join(' ')}`);
      if (lang === 'zh' || lang === 'th' || vname === 'mobile') shot(`e162-P-${vname}-${lang}-paywall.png`);
    }
  }
  ab('set', 'viewport', '1440', '900');
}

/* ═══════════ W · 财富报告页（测试会话登录态） ═══════════ */
const W_BTNS = `(() => [...document.querySelectorAll('button')].map((b) => (b.innerText || '').replace(/\\s+/g, ' ').trim()).filter(Boolean))()`;
const clickBtnHas = (needle) => abEval(`(() => { const b = [...document.querySelectorAll('button')].find((x) => (x.innerText || '').replace(/\\s+/g, ' ').includes(${q(needle)})); if (!b) return 'NO-EL'; b.scrollIntoView({ block: 'center' }); b.click(); return 'CLICKED'; })()`);
if (want('W')) {
  for (const [vname, w, h, lang] of [['desktop', 1440, 900, 'zh'], ['mobile', 390, 844, 'th'], ['desktop', 1440, 900, 'en'], ['mobile', 390, 844, 'vi']]) {
    if (QUICK && (lang === 'en' || lang === 'vi')) continue;
    const tg = `${vname}/${lang} W`;
    const title = (sku) => norm(SKU.e162SkuTitle(sku, lang));
    const price = (sku) => SKU.e162PriceLabel(sku, lang);
    ab('set', 'viewport', String(w), String(h));
    if (!(await openWealthAsTester(lang))) { check(`${tg} 测试会话铸造（沙盒白名单账号）`, false, 'NO-SESSION'); continue; }
    waitForFn(() => (abEval(W_BTNS) || []).some((t) => t.includes(price('kindred_pass_monthly'))) || abEval(HAS_UPGRADE_BTN) === true ? true : null, 60000, 800);
    let paywallStage = abEval(HAS_UPGRADE_BTN) !== true;   // 测试账号已持财富深报 ⇒ 跳过付费墙/once 付讫
    const bs0 = abEval(W_BTNS) || [];
    const body0 = abEval(BODY) || '';
    const m0 = bs0.find((t) => t.includes(price('kindred_pass_monthly')));
    const v0 = bs0.find((t) => t.includes(price('kindred_vip_annual')));
    const o0 = bs0.find((t) => t.includes(price('single_report')));
    const retired0 = retiredHits(body0);
    if (paywallStage) {
      check(`${tg} 登录态财富付费墙：once ${price('single_report')}＋${title('kindred_pass_monthly')}＋${title('kindred_vip_annual')} 在场、旧零售价零残留`, !!o0 && !!m0 && m0.includes(title('kindred_pass_monthly')) && !!v0 && v0.includes(title('kindred_vip_annual')) && retired0 === '', `once=${q(o0)} m=${q(m0)} v=${q(v0)} retired=${retired0 || 0}`);
      shot(`e162-W-${vname}-${lang}-paywall.png`);
      for (const [needle, wantSku, label] of [[price('kindred_pass_monthly'), 'kindred_pass_monthly', '月卡'], [price('kindred_vip_annual'), 'kindred_vip_annual', 'VIP 年卡']]) {
        if (clickBtnHas(needle) === 'CLICKED' && has(`${CASHIER} [data-testid="e162-sandbox-tiers"]`, 20000)) {
          const c = cashierOn();
          const idx = ORDER.indexOf(wantSku);
          check(`${tg} 付费墙点${label} ⇒ 沙盒收银台唤起且 ${wantSku} on`, !!c && c[idx].on === true && c.filter((x) => x.on).length === 1, c ? c.map((x) => (x.on ? 'ON' : 'off')).join('/') : 'null');
          closeCashier();
        } else { check(`${tg} 付费墙点${label} ⇒ 沙盒收银台唤起`, false, JSON.stringify(bs0.slice(0, 6))); }
      }
      // 付 once ⇒ 财富页解锁 ⇒ 年鉴区月/年购买键（刀一：月报归月卡、年报归 VIP）
      abEval(`(() => { window.__e162Nav = 1; return 'ARMED'; })()`);
      const clickOnce = clickBtnHas(price('single_report'));
      let unlocked = false;
      if (clickOnce === 'CLICKED' && has(`[data-testid="sandbox-cashier"] [data-testid="sandbox-pay-btn"]`, 20000)) {
        click('[data-testid="sandbox-pay-btn"]');
        waitForFn(() => abEval(`(() => !window.__e162Nav && ((document.body.innerText || '').length > 200))()`), 90000, 700);
        unlocked = !!waitForFn(() => abEval(HAS_UPGRADE_BTN) === true ? true : null, 240000, 1500);   // 付讫回场＋深报成稿后年鉴区才渲染
      }
      if (!unlocked) { shot(`e162-W-FAIL-${vname}-${lang}.png`); check(`${tg} once 付讫 ⇒ 财富页解锁、年鉴区月/年购买键在场`, false, 'click=' + clickOnce + ' state=' + JSON.stringify(abEval(W_BTNS)).slice(0, 240)); continue; }
      check(`${tg} once 付讫 ⇒ 财富页解锁、年鉴区月/年购买键在场`, true, 'UNLOCKED');
      paywallStage = false;
    } else { info(`${tg} 测试账号已持财富深报 ⇒ 跳过付费墙/once 付讫，直验年鉴区购买键`, 'PRE-UNLOCKED'); }
    const probe = abEval(`(() => { const t = (s) => { const el = document.querySelector('[data-testid="' + s + '"]'); return el ? (el.innerText || '').replace(/\\s+/g, ' ').trim() : null; }; return { body: document.body.innerText || '', m: t('wealth-upgrade-open-monthly'), y: t('wealth-upgrade-open-yearly'), fy: !!document.querySelector('[data-testid="e162-fy-rollover-badge"]'), bars: ['once', 'monthly', 'yearly'].filter((k) => !!document.querySelector('[data-testid="e162-wealth-bar-' + k + '"]')), sw: document.documentElement.scrollWidth, bw: document.body.scrollWidth, iw: window.innerWidth }; })()`);
    check(`${tg} 年鉴区月/年购买键直呼 ${title('kindred_pass_monthly')} / ${title('kindred_vip_annual')}`, !!probe.m && probe.m.includes(price('kindred_pass_monthly')) && !!probe.y && probe.y.includes(price('kindred_vip_annual')), `m=${q(probe.m)} y=${q(probe.y)}`);
    const retired = retiredHits(probe.body);
    check(`${tg} 解锁后全页旧零售价零残留（$2.99 / $29.99 / $99.99）`, retired === '', `hits=${retired || '0'} fyBadge=${probe.fy} bars=${probe.bars.join('+') || '0'}`);
    for (const [tid, wantSku, label] of [['wealth-upgrade-open-monthly', 'kindred_pass_monthly', '月报'], ['wealth-upgrade-open-yearly', 'kindred_vip_annual', '年报']]) {
      if (clickJs(`[data-testid="${tid}"]`) === 'CLICKED' && has(`${CASHIER} [data-testid="e162-sandbox-tiers"]`, 20000)) {
        const c = cashierOn();
        const idx = ORDER.indexOf(wantSku);
        check(`${tg} 年鉴区点${label} ⇒ 沙盒收银台唤起且 ${wantSku} on`, !!c && c[idx].on === true && c.filter((x) => x.on).length === 1, c ? c.map((x) => (x.on ? 'ON' : 'off')).join('/') : 'null');
        if (wantSku === 'kindred_pass_monthly') shot(`e162-W-${vname}-${lang}-cashier.png`);
        closeCashier();
      } else { check(`${tg} 年鉴区点${label} ⇒ 沙盒收银台唤起`, false); }
    }
    check(`${tg} 零横向溢出（scrollWidth<=innerWidth）`, probe.sw <= probe.iw && probe.bw <= probe.iw, `sw=${probe.sw} bw=${probe.bw} iw=${probe.iw}`);
    shot(`e162-W-${vname}-${lang}.png`);
  }
  ab('set', 'viewport', '1440', '900');
}

/* ═══════════ D · 刀二默认折叠（desktop/zh） ═══════════ */
if (want('D')) {
  const tg = 'desktop/zh D';
  ab('set', 'viewport', '1440', '900');
  freshOpen(`${BASE}/?lang=zh&free_access=1`);
  let ok = toResultPage(tg, 'zh', ['山子', '北辰'], true, SEQ);
  if (!ok) { freshOpen(`${BASE}/?lang=zh&free_access=1`); ok = toResultPage(tg, 'zh', ['山子', '北辰'], true, SEQ); }
  if (!ok) { check(`${tg} 结果页落定`, false, 'NO-RESULT'); }
  else if (!settlePaywall(30000)) { check(`${tg} 情爱付费墙初态`, false, JSON.stringify(abEval(STATE))); }
  else if (!openCashier(tg, 'zh') || !payViaCashier(tg, '$4.99 单场景深报')) { /* 已记红 */ }
  else {
    const txt = onceReady(300000) || '';
    const s1 = abEval(STATE);
    check(`${tg} 当次付讫回跳自动出稿 ⇒ once 区默认展开（成稿 ≥800 字）`, txt.length >= 800 && !!s1 && s1.frameVisible === true, `len=${txt.length} state=${JSON.stringify(s1)}`);
    shot('e162-D-just-paid-open.png');
    const upWait = waitForFn(() => abEval(`!!document.querySelector('[data-testid="e162-tarot-upsell"]')`) === true ? true : null, 40000, 800);
    const tb1 = abEval(`(() => { const b = document.querySelector('[data-testid="tarot-daily-buy"]'); const u = document.querySelector('[data-testid="e162-tarot-upsell"]'); return { btn: b ? (b.innerText || '').replace(/\\s+/g, ' ').trim() : null, disabled: b ? !!b.disabled : null, up: u ? (u.innerText || '').replace(/\\s+/g, ' ').trim() : null }; })()`);
    check(`${tg} 单场景付讫后塔罗转会员锁：upsell 文案逐字＋购买键（$19.99 月卡，可点）`, !!upWait && !!tb1.up && tb1.up.includes(norm(I18N.e162T('tarot_member_upsell', 'zh'))) && !!tb1.btn && tb1.disabled === false && tb1.btn.includes(norm(SKU.e162SkuTitle('kindred_pass_monthly', 'zh'))), JSON.stringify(tb1));
    shot('e162-D-tarot-upsell.png');
    const alm = abEval(`(() => { const t = (s) => { const el = document.querySelector('[data-testid="' + s + '"]'); return el ? (el.innerText || '').replace(/\\s+/g, ' ').trim() : null; }; const card = document.querySelector('[data-testid="e158-almanac"]'); const bs = card ? [...card.querySelectorAll('button')].map((b) => (b.innerText || '').replace(/\\s+/g, ' ').trim()) : []; return { title: t('e162-almanac-title'), sub: t('e162-almanac-subtitle'), sealed: !!document.querySelector('[data-testid="e162-annual-sealed"]'), bs }; })()`);
    const almWant = norm(I18N.e162T('almanac_card_title', 'zh'));
    check(`${tg} 成稿后年鉴卡标题逐字「${almWant}」＋月/年按钮直呼月卡/VIP 四档 SKU（零旧零售价）`, !!alm.title && alm.title.includes(almWant) && alm.bs.length === 2 && alm.bs[0].includes(norm(SKU.e162SkuTitle('kindred_pass_monthly', 'zh'))) && alm.bs[1].includes(norm(SKU.e162SkuTitle('kindred_vip_annual', 'zh'))) && retiredHits(alm.title + alm.bs.join(' ')) === '', `title=${q(alm.title)} sub=${q(alm.sub)} bs=${q(alm.bs)} sealed=${alm.sealed}`);
    if (clickJs('[data-testid="e158-almanac"] button') === 'CLICKED' && has(`${CASHIER} [data-testid="e162-sandbox-tiers"]`, 20000)) { const c = cashierOn(); check(`${tg} 年鉴卡月报按钮 ⇒ 沙盒收银台唤起且 kindred_pass_monthly on`, !!c && c[2].on === true); shot('e162-D-almanac-cashier.png'); closeCashier(); } else { check(`${tg} 年鉴卡月报按钮 ⇒ 沙盒收银台唤起`, false); }
    shot('e162-D-almanac.png');
    ab('reload');
    const s2 = waitForFn(() => { const s = abEval(STATE); return s && s.resultPage && s.bodyLen > 200 && s.bars.includes('once') ? s : null; }, 60000, 500);
    check(`${tg} reload ⇒ 已付费报告默认折叠（once 折叠条在场、正文不可见）`, !!s2 && s2.frameVisible === false, s2 ? JSON.stringify(s2) : 'TIMEOUT');
    shot('e162-D-reload-folded.png');
    if (s2) {
      const c0 = COUNT('/api/ai-advisor');
      clickJs('[data-testid="e158-bar-once"]');
      const s3 = waitForFn(() => { const s = abEval(STATE); return s && s.frameVisible === true && s.onceLen > 300 ? s : null; }, 20000, 300);
      const t3 = s3 ? (abEval(REPORT_STATE) || {}).t || '' : '';
      check(`${tg} 点折叠条 ⇒ 原地重开逐字（AI 请求 0）`, !!s3 && t3 === txt && COUNT('/api/ai-advisor') === c0, s3 ? `same=${t3 === txt} len=${t3.length}` : 'TIMEOUT');
      shot('e162-D-reopened.png');
      ab('reload');
      const s4 = waitForFn(() => { const s = abEval(STATE); return s && s.resultPage && s.bodyLen > 200 && s.bars.includes('once') ? s : null; }, 60000, 500);
      check(`${tg} 再次 reload ⇒ 仍默认折叠`, !!s4 && s4.frameVisible === false, s4 ? JSON.stringify(s4) : 'TIMEOUT');
    }
  }
}
ab('close', '--all');
const pass = results.filter((r) => r.ok).length;
const fails = results.filter((r) => !r.ok);
console.log(`\n${fails.length === 0 ? '✅' : '❌'} E162 真页验收：${pass}/${results.length}${QUICK ? '（QUICK）' : ''}`);
for (const r of fails) console.log(`   ✗ ${r.name}`);
fs.writeFileSync(path.join(OUT, `report${QUICK ? '-quick' : ''}.json`), JSON.stringify({ at: new Date().toISOString(), base: BASE, pass, total: results.length, results, infos }, null, 2));
console.log(`VERIFY_EXIT=${fails.length === 0 ? 0 : 1}`);
process.exit(fails.length === 0 ? 0 : 1);
