/**
 * scripts/e161-verify.mjs —— 🤝 E161（主公军令 2026-12-02）【体验收官与支付回跳排雷军令】真页验收
 *   助手区沿 e160-verify（agent-browser 封装 / 状态探针 / 测试会话铸造 / 沙盒收银台）；验收段见文末 E161 注释块。
 *   运行：KS_BASE=http://127.0.0.1:4181 node scripts/e161-verify.mjs（KS_E161_QUICK=1 快跑；KS_E161_SEG=P,S,R,F,I 选段）
 *   纪律：严禁向生产 Supabase 写探针行（测试账号走服务端沙盒重置/落库链，只读 DB 仅限名单查询）。
 */
import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import fs from 'node:fs';
import os from 'node:os';
import { resT } from '../web/src/lib/resonanceI18n.mjs';

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(REPO, 'dev-artifacts', 'e161-verify');
fs.mkdirSync(OUT, { recursive: true });
const AB_BIN = process.env.KS_AB_BIN || '/Users/apple/.workbuddy/binaries/node/workspace/node_modules/.bin';
const BASE = (process.env.KS_BASE || 'http://127.0.0.1:4181').replace(/\/$/, '');
const QUICK = process.env.KS_E161_QUICK === '1';
const ONLY = process.env.KS_E161_ONLY || ''; // 'A' | 'B' | 'C' | 'D' ⇒ 仅跑某段（排障用）
const SERVER_LOG = process.env.KS_SERVER_LOG || '';

const LANGS = ['zh', 'en', 'fr', 'es', 'th', 'vi'];
const SCENES = ['romance', 'business', 'friendship'];
const UNLOCK_WORD = { zh: '立即解锁', en: 'Unlock Now', fr: 'Débloquer Maintenant', es: 'Desbloquear Ahora', th: 'ปลดล็อกเลย', vi: 'Mở khóa ngay' };
const BAN = {
  zh: /感情|恋|爱人|伴侣|情侣|婚姻|情人|浪漫|另一半|桃花|姻缘|合婚|夫妻|爱情|配对/,
  en: /\b(romance|romantic|love|loves|loved|lover|lovers|soulmate|valentine|flirt|affair|marriage|married|dating|couple|couples|beloved|intimate|intimacy|matchmaking)\b/i,
  fr: /\b(amour|amoureux|amoureuse|romance|romantique|couple|couples|mariage|amant|valentin|flirt)\b/i,
  es: /\b(amor|amores|enamora\w*|romance|romantic\w*|pareja\b|matrimonio|novio|novia|amante|flirt\w*|alma gemela)\b/i,
  th: /ความรัก|คู่รัก|แฟน|คนรัก|คู่ครอง|แต่งงาน|วิวาห์|ชอบกัน|จับคู่/,
  vi: /\b(tình yêu|người yêu|hôn nhân|luyến du|luyến ái|bạn tình|đôi lứa|vợ chồng|say đắm)\b/i,
};
const SIG = '1976-12-03|12:00|22.5431|114.0579|Asia/Shanghai';
const PETS = [['Milo', '大壮', 'buddy'], ['Sophia', '阿胖', 'girlfriend']];

let AB_SESSION = `kse161-${process.pid}-${Date.now().toString(36)}`;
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
      console.log(`   ⚠️ agent-browser ${args[0]} 超时，第 ${attempt + 1} 次重试…`);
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
const f1 = (n) => Math.round(n * 10) / 10;
const r2 = (n) => Math.round(n * 100) / 100;
const banHits = (lang, text) => {
  const re = new RegExp(BAN[lang].source, 'gi'); const m = new Map(); const ctx = [];
  for (const x of String(text || '').matchAll(re)) {
    m.set(x[0], (m.get(x[0]) || 0) + 1);
    if (ctx.length < 3) ctx.push('…' + String(text).slice(Math.max(0, x.index - 14), x.index + x[0].length + 14).replace(/\s+/g, ' ') + '…');
  }
  return { hits: [...m.entries()].map(([w, n]) => w + '×' + n).join(','), ctx: ctx.join(' / ') };
};

/* ── A：气泡探针 ── */
const BUBBLE_PROBE = `(() => {
  const bub = document.querySelector('.ks-fam-bubble'); const t = document.querySelector('.landing-container > .title'); const ls = document.querySelector('.lang-switch');
  if (!bub || !t) return { missing: !bub ? 'bubble' : 'title' };
  const r = (el) => { const b = el.getBoundingClientRect(); return { l: r2(b.left), rr: r2(b.right), t: r2(b.top), b: r2(b.bottom), w: r2(b.width), h: r2(b.height) }; };
  function r2(x) { return Math.round(x * 100) / 100; }
  const bb = r(bub), tt = r(t), ll = ls ? r(ls) : null;
  const cs = getComputedStyle(bub);
  const kids = [...bub.querySelectorAll('.ks-fam-bubble-name, .ks-fam-bubble-line, .ks-fam-bubble-cta')];
  const ov = kids.filter((el) => el.scrollWidth > el.clientWidth + 1).map((el) => el.className + ':' + el.scrollWidth + '>' + el.clientWidth);
  const line = bub.querySelector('.ks-fam-bubble-line'); const lineCs = line ? getComputedStyle(line) : null;
  const after = getComputedStyle(bub, '::after'); const before = getComputedStyle(bub, '::before');
  return { vw: innerWidth, cw: document.documentElement.clientWidth, vh: innerHeight, sw: document.documentElement.scrollWidth, bb, tt, ll, ov,
    width: cs.width, radius: cs.borderRadius, anim: cs.animationName, textAlign: cs.textAlign,
    inlineLeft: bub.style.left, inlineBottom: bub.style.bottom, inlineTransform: bub.style.transform, inlineML: bub.style.marginLeft, inlineMR: bub.style.marginRight,
    line: lineCs ? { lh: lineCs.lineHeight, fs: lineCs.fontSize, ow: lineCs.overflowWrap } : null,
    after: { left: after.left, bottom: after.bottom, transform: after.transform, bt: after.borderTopWidth, btc: after.borderTopColor, blc: after.borderLeftColor, brc: after.borderRightColor },
    before: { left: before.left, bottom: before.bottom, transform: before.transform },
    text: (bub.innerText || '').replace(/\\s+/g, ' ').trim() };
})()`;
function seedFamiliar(name, mode) {
  abEval(`localStorage.setItem('ks_familiar', JSON.stringify({profile:{name:'${name}',relation_mode:'${mode}',sun:'狮子座',moon:'双子座',asc:'天蝎座'},triad:{sun:'狮子座'},persisted:true,adoptedAt:new Date().toISOString(),chartSig:'${SIG}'})); 'SEEDED'`);
}
function openHomeWithPet(lang, name, mode) {
  ab('open', `${BASE}/?lang=${lang}&free_access=1`);
  waitForFn(() => abEval(`!!document.querySelector('.landing-start-btn')`) === true ? true : null, 20000);
  seedFamiliar(name, mode);
  ab('reload');
  waitForFn(() => abEval(`!!document.querySelector('.landing-start-btn')`) === true ? true : null, 20000);
  const petReady = has('.ks-fam-breakout', 12000);
  if (petReady) sleep(900); // webp 首帧解码
  return petReady;
}
function popBubble() {
  clickJs('.ks-fam-zone-head');
  const ok = has('.ks-fam-bubble', 6000);
  abEval("(() => { window.scrollTo(0, 0); return 'TOP'; })()"); // clickJs 会 scrollIntoView ⇒ 回顶后再量（语种胶囊在视口内）
  return ok;
}

/* ── B：对话舱探针 ── */
const CHAT_PROBE = `(() => {
  const sh = document.querySelector('.ks-chat-sheet'); if (!sh) return { missing: true };
  const b = sh.getBoundingClientRect();
  function r2(x) { return Math.round(x * 100) / 100; }
  const cs = getComputedStyle(sh);
  const grab = document.querySelector('.ks-chat-grab'); const head = document.querySelector('.ks-chat-head'); const flow = document.querySelector('.ks-chat-flow');
  const close = document.querySelector('.ks-chat-close'); const input = document.querySelector('.ks-chat-input');
  const hit = (el) => { if (!el) return 'NO-EL'; const r = el.getBoundingClientRect(); const e = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return !!e && (e === el || el.contains(e)) ? 'HIT' : 'BLOCKED:' + (e ? (e.className || e.tagName) : 'null'); };
  return { vw: innerWidth, cw: document.documentElement.clientWidth, vh: innerHeight, l: r2(b.left), t: r2(b.top), w: r2(b.width), h: r2(b.height), b: r2(b.bottom),
    pos: cs.position, radius: cs.borderRadius, padTop: cs.paddingTop, padBottom: cs.paddingBottom,
    grab: grab ? getComputedStyle(grab).display : 'absent', headPadTop: head ? getComputedStyle(head).paddingTop : null,
    flowFlex: flow ? getComputedStyle(flow).flexGrow : null, flowOv: flow ? getComputedStyle(flow).overflowY : null,
    close: hit(close), input: hit(input), sw: document.documentElement.scrollWidth };
})()`;

/* ── C/D：/result 页面状态 ── */
const STATE = `(() => {
  const q = (s) => document.querySelector(s);
  const on = (p) => { const b = q('[data-testid="' + p + '"]'); return !!(b && b.dataset.on === 'true'); };
  const scene = ['romance', 'business', 'friendship'];
  const txt = (s) => ((q(s) || {}).innerText || '');
  const nb = (b) => (b.innerText || '').replace(/\\s+/g, ' ').trim();
  const tb = q('[data-testid="tarot-daily-buy"]');
  return {
    resultPage: !!q('.result-page'), bodyLen: (document.body.innerText || '').length,
    paywallSwitch: !!q('[data-testid="e159-scene-switch-paywall"]'),
    resultSwitch: !!q('[data-testid="e156-scene-switch"]'),
    scene: scene.find((k) => on('e156-pills-result-' + k)) || scene.find((k) => on('e156-pills-paywall-' + k)) || null,
    tarotBuyDisabled: !!(tb && tb.disabled),
    onceLen: txt('[data-testid="compat-once-metal-frame"]').length,
    bars: ['once', 'monthly', 'yearly', 'tarot'].filter((k) => !!q('[data-testid="e158-bar-' + k + '"]')),
    tarotCard: !!q('[data-testid="tarot-daily-card"]'),
    cashier: !!q('[data-testid="sandbox-cashier"]'),
    tok: (sessionStorage.getItem('ks_access_token') || '').length,
    resetBtn: !!q('[data-testid="sandbox-tester-reset"]'),
    tb: !!tb, tarotMount: !!q('[data-testid="tarot-daily-card"], [data-testid="tarot-daily-buy"], [data-testid="e158-tarot-gate-hint"]'), gateHint: !!q('[data-testid="e158-tarot-gate-hint"]'),
    paidKind: sessionStorage.getItem('ks_e160_paid_kind'),
    tarotLen: txt('[data-testid="tarot-daily-card"]').length,
    tarotDone: txt('[data-testid="tarot-daily-card"]').length > 80 && !q('[data-testid="tarot-daily-buy"]'),
  };
})()`;
/** 复位态判据（刀二）：付费墙＋零报告＋塔罗门禁（gate 态＝$4.99 未解锁 ⇒ 购买键置灰＋🔒 提示；卡体本身按 E158 设计常驻） */
const RESET_OK = (s) => !!s && s.paywallSwitch === true && s.onceLen === 0 && s.bars.length === 0 && s.tarotBuyDisabled === true && s.gateHint === true;
const RESET_SIG = (s) => (s ? `pw=${s.paywallSwitch} once=${s.onceLen} bars=${s.bars.join('+') || '0'} lock=${s.tarotBuyDisabled} gate=${s.gateHint} card=${s.tarotCard} tlen=${s.tarotLen}` : '-');
const REPORT_STATE = `(() => {
  const f = document.querySelector('[data-testid="compat-once-metal-frame"]');
  const t = f ? (f.innerText || '') : '';
  return { t, busy: !!(f && f.querySelector('.ks-report-cursor')) };
})()`;
const DETAILS_TEXT = `(() => { const t = document.querySelector('.ks-detail-toggle'); return t && t.parentElement ? t.parentElement.textContent : ''; })()`;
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
const settleScene = (scene, wantPaywall, ms = 60000) => waitForFn(() => {
  const s = abEval(STATE);
  return s && s.resultPage && s.scene === scene && s.paywallSwitch === wantPaywall ? s : null;
}, ms, 600);
/** 场景胶囊切换：先等胶囊在场 ⇒ eval 内 click ⇒ 落定；产线慢网落空 ⇒ 诊断＋重试一次（UI 幂等） */
function switchScene(scene, wantPaywall, ms = 45000) {
  const pill = `e156-pills-${wantPaywall ? 'paywall' : 'result'}-${scene}`;
  waitForFn(() => abEval(`!!document.querySelector('[data-testid="${pill}"]')`) === true ? true : null, 20000, 400);
  let last = null;
  for (let i = 0; i < 2; i++) {
    clickJs(`[data-testid="${pill}"]`);
    last = settleScene(scene, wantPaywall, ms);
    if (last) return last;
    info(`switchScene ${scene} 第 ${i + 1} 次未落定（重试）`, JSON.stringify(abEval(STATE)));
  }
  return null;
}
function ensureDetails() {
  abEval(`(() => { const t = document.querySelector('.ks-detail-toggle'); if (t && !t.classList.contains('ks-detail-open')) t.click(); return 'OK'; })()`);
  waitForFn(() => abEval(`(() => { const t = document.querySelector('.ks-detail-toggle'); return !!(t && document.querySelector('.engine-cards')); })()`) === true ? true : null, 8000, 300);
  return waitForFn(() => abEval(`(document.querySelectorAll('.engine-cards .engine-card, .engine-cards > *').length)`) >= 3 ? true : null, 8000, 300);
}
function tagDates(idx, key) {
  return abEval(`(() => { const all = document.querySelectorAll('.date-manual'); const el = all[${idx}]; if (!el) return 'MISSING'; el.querySelector('.date-part').setAttribute('data-e156', ${JSON.stringify(key)}); return 'OK'; })()`);
}
function typeDates(lang, seqOverride) {
  const seq = seqOverride || (lang === 'zh' ? ['19900615', '19920620'] : ['15061990', '20061992']);
  tagDates(0, 'dateA'); click('[data-e156="dateA"]'); ab('keyboard', 'type', seq[0]);
  waitForFn(() => tagDates(1, 'dateB') === 'OK', 8000);
  click('[data-e156="dateB"]'); ab('keyboard', 'type', seq[1]);
}
function pickCity(idx, lang) {
  const q = lang === 'zh' ? '深圳' : 'Shenzhen';
  const fold = `[...document.querySelectorAll('.ks-fold')][${idx}]`;
  const opened = abEval(`(() => { const t = [...document.querySelectorAll('.ks-fold-trigger')][${idx}]; if (!t) return 'NO-TRIG'; if (t.getAttribute('aria-expanded') !== 'true') t.click(); return 'OK'; })()`);
  if (opened !== 'OK') return opened;
  waitForFn(() => abEval(`(() => { const f = ${fold}; return !!(f && f.dataset.settled === 'true' && f.dataset.open === 'true'); })()`) === true ? true : null, 8000);
  abEval(`(() => { const i = ${fold}.querySelector('.ks-fold-inner input'); if (!i) return 'NO-INPUT'; i.scrollIntoView({ block: 'center' }); i.focus(); return document.activeElement === i ? 'FOCUSED' : 'NOT-FOCUSED'; })()`);
  ab('keyboard', 'type', q);
  const opt = waitForFn(() => abEval(`(() => { const o = (${fold}.querySelector('.ks-fold-inner .celestial-scrollbar > div')); return o ? o.innerText : null; })()`), 10000, 300);
  if (!opt) return 'NO-DROPDOWN';
  const picked = abEval(`(() => { const o = ${fold}.querySelector('.ks-fold-inner .celestial-scrollbar > div'); if (!o) return 'NO-OPT'; o.click(); return 'OK'; })()`);
  waitForFn(() => abEval(`!${fold}.querySelector('.ks-fold-inner .celestial-scrollbar')`) === true ? true : null, 5000, 200);
  abEval(`(() => { const t = [...document.querySelectorAll('.ks-fold-trigger')][${idx}]; if (t && t.getAttribute('aria-expanded') === 'true') t.click(); return 'OK'; })()`);
  return picked;
}
function toInputPage() {
  has('.landing-start-btn', 20000);
  click('.landing-start-btn');
  if (!has('.mode-option', 10000)) return false;
  click('.mode-option');
  return !!has('[data-testid="e156-cta"]', 15000);
}
/** 走到 /result（情爱付费墙初态）。pickCities ⇒ 同时选出生城市（今日塔罗卡挂载前置）。 */
function toResultPage(tag, lang, names, pickCities, seqOverride) {
  if (!toInputPage()) { check(`${tag} 双人输入页`, false, 'NO-CTA'); return false; }
  ab('fill', '[data-testid="e156-name-a"]', names[0]);
  ab('fill', '[data-testid="e156-name-b"]', names[1]);
  typeDates(lang, seqOverride);
  if (pickCities) for (const idx of [0, 1]) pickCity(idx, lang);
  clickJs('[data-testid="e156-cta"]');
  if (!has('.result-page', 60000)) { check(`${tag} 结果页`, false, 'NO-RESULT'); return false; }
  return true;
}
function payViaCashier(tag, clickRes, what) {
  check(`${tag} ${what} 购买入口可点`, clickRes === 'CLICKED', String(clickRes));
  if (clickRes !== 'CLICKED') return false;
  if (!has('[data-testid="sandbox-cashier"] [data-testid="sandbox-pay-btn"]', 20000)) {
    const d = abEval(STATE); shot(`e161-FAIL-${what.replace(/[^A-Za-z0-9]+/g, '-')}-no-cashier.png`);
    check(`${tag} ${what} 沙盒收银台唤起`, false, 'NO-CASHIER ' + JSON.stringify({ cashier: d && d.cashier, tok: d && d.tok, pw: d && d.paywallSwitch, once: d && d.onceLen, scene: d && d.scene }));
    return false;
  }
  abEval(`(() => { window.__e161Nav = 1; return 'ARMED'; })()`);
  click('[data-testid="sandbox-pay-btn"]');
  /* 付讫 ⇒ onGranted 落 ks_payment_success ⇒ 整页 reload（页面全局量随旧文档消亡 ⇒ 以此判定新文档已落定，防在旧页面上读状态） */
  const landed = waitForFn(() => abEval(`(() => !window.__e161Nav && !!document.querySelector('.result-page') && ((document.body.innerText || '').length > 200))()`), 90000, 700);
  if (!landed) { check(`${tag} ${what} 付讫回场`, false, 'NO-RELOAD'); return false; }
  waitForFn(() => { const s = abEval(STATE); return s && s.tok > 20 && s.paidKind === null && s.cashier === false ? s : null; }, 40000, 600);
  return true;
}
const COUNT = (needle) => Number(abEval(`performance.getEntriesByType('resource').filter((e) => e.name.includes(${JSON.stringify(needle)})).length`));
/* ── D 段：服务端日志（生成 ⇒ buildCompatSynastryTruth 打 [E159] 行；HIT 不打） ── */
const logSize = () => { try { return SERVER_LOG && fs.existsSync(SERVER_LOG) ? fs.statSync(SERVER_LOG).size : -1; } catch (_) { return -1; } };
function logSince(off) {
  if (off < 0 || !SERVER_LOG || !fs.existsSync(SERVER_LOG)) return null;
  const fd = fs.openSync(SERVER_LOG, 'r');
  const size = fs.statSync(SERVER_LOG).size;
  const buf = Buffer.alloc(Math.max(0, size - off));
  fs.readSync(fd, buf, 0, buf.length, off); fs.closeSync(fd);
  return String(buf);
}
const SB_STORAGE_KEY = 'sb-wfkxqhlcgrikxoofjvas-auth-token';
const RWY_VARS = process.env.KS_RWY_VARS || '/tmp/ks-rwy-vars.json';
const TESTER_EMAIL = process.env.KS_TESTER_EMAIL || 'northgu916@gmail.com';
/** POST JSON：Node fetch 直连失败 ⇒ 回退 curl 走本地代理 KS_PROXY（默认 http://127.0.0.1:4780；直连 Supabase 偶发超时）。密钥只进子进程参数，不落日志。 */
async function postJson(url, headers, body) {
  const payload = JSON.stringify(body);
  try {
    const r = await fetch(url, { method: 'POST', headers: { ...headers, 'Content-Type': 'application/json' }, body: payload, signal: AbortSignal.timeout(5000) });
    return { ok: r.ok, status: r.status, body: await r.json().catch(() => ({})) };
  } catch (e) {
    const proxy = process.env.KS_PROXY || 'http://127.0.0.1:4780';
    try {
      const args = ['-sS', '-m', '20', '-x', proxy, '-X', 'POST', '-H', 'Content-Type: application/json', '--data', payload];
      for (const [k, v] of Object.entries(headers)) args.push('-H', `${k}: ${v}`);
      args.push(url);
      const out = execFileSync('curl', args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
      const b = JSON.parse(out || '{}');
      return { ok: !b.error && !b.msg && !b.code, status: b.error || b.code ? 400 : 200, body: b };
    } catch (_) { return null; }
  }
}
const sessOk = (x) => !!(x && x.access_token && x.refresh_token && Number(x.expires_at) * 1000 > Date.now() + 15 * 60 * 1000);
async function mintTesterSession() {
  try {
    const v = JSON.parse(fs.readFileSync(RWY_VARS, 'utf8'));
    const SB = v.SUPABASE_URL, SK = v.SUPABASE_SERVICE_KEY;
    if (!SB || !SK) { console.log('   ⚠️ 会话铸造：缺 SUPABASE_URL/SERVICE_KEY'); return null; }
    const j1 = await postJson(`${SB}/auth/v1/admin/generate_link`, { apikey: SK, Authorization: `Bearer ${SK}` }, { type: 'magiclink', email: TESTER_EMAIL });
    if (!j1 || !j1.ok || !j1.body.hashed_token) { console.log(`   ⚠️ 会话铸造 generate_link 失败：${j1 ? 'HTTP ' + j1.status : 'NETWORK'}`); return null; }
    const j2 = await postJson(`${SB}/auth/v1/verify`, { apikey: SK }, { type: 'magiclink', token_hash: j1.body.hashed_token });
    const b2 = (j2 && j2.body) || {};
    if (!b2.access_token) { console.log(`   ⚠️ 会话铸造 verify 失败：${j2 ? 'HTTP ' + j2.status : 'NETWORK'}`); return null; }
    return { access_token: b2.access_token, refresh_token: b2.refresh_token, expires_at: b2.expires_at, expires_in: b2.expires_in, token_type: b2.token_type, user: b2.user };
  } catch (e) { console.log('   ⚠️ 会话铸造异常：' + String((e && e.message) || e).slice(0, 160)); return null; }
}
const injectSession = (sess) => abEval(`(() => { localStorage.setItem(${JSON.stringify(SB_STORAGE_KEY)}, ${JSON.stringify(JSON.stringify(sess))}); sessionStorage.removeItem('ks_just_logged_in'); localStorage.removeItem('ks_just_logged_in'); sessionStorage.removeItem('ks_payment_success'); sessionStorage.removeItem('ks_e160_paid_kind'); return 'INJECTED'; })()`);

ab('close', '--all');

/* ═══════════════════════════════════════════════════════════════════════════
 * E161 真页验收段（主公军令 2026-12-02）
 *   P · P0 专项：情爱→商道→挚友 各仅点 1 次 $4.99 ⇒ 回跳仍停目标场景、一次解锁、零点击自动生成、
 *       自动生成接口恰触发 1 次、URL ?scene= 同步。
 *   S · 慢网抢点：重置回场链路延迟 800ms（init script 包 fetch），付费墙胶囊在场 300ms 内抢点 ⇒ 旧回包不覆盖场景。
 *   R · 防黑屏：page.reload() × 3 零黑屏、报告逐字秒开、AI 接口请求 0。
 *   F · failed 态：注入 /api/ai-advisor 500 ⇒ 隐藏加载态、露温和提示＋重试键；解除后点重试可恢复。
 *   I · 易经：详盘第三卡外层标题六语「易经智慧」；情爱零「凶。」；六语零横向溢出（1440×900＋390×844）。
 * 环境开关：KS_E161_QUICK=1 ⇒ I 段仅 desktop/zh＋mobile/th；KS_E161_SEG=P,S,R,F,I 选段；KS_BASE 切产线。
 * ═══════════════════════════════════════════════════════════════════════════ */
const SEG = (process.env.KS_E161_SEG || 'P,S,R,F,I').split(',').map((s) => s.trim()).filter(Boolean);
const want = (s) => SEG.includes(s);
const ICH_TITLE = Object.fromEntries(LANGS.map((l) => [l, JSON.parse(fs.readFileSync(path.join(REPO, 'web/src/i18n/locales', `${l}.json`), 'utf8')).result.engines.iching]));
ab('set', 'viewport', '1440', '900');
const tag = 'desktop/zh E161';
const names = ['山子', '北辰'];
/** 每轮按时间戳派生全新双人盘（永久缓存下固定盘位会秒回上一轮稿，验收不到自动生成链）。 */
const _rt = Date.now();
const _dy = (base, yOff, mOff, dOff) => `${base + (yOff % 18)}${String(1 + (mOff % 12)).padStart(2, '0')}${String(1 + (dOff % 28)).padStart(2, '0')}`;
const SEQ = (process.env.KS_SEQ || `${_dy(1975, _rt, _rt >> 3, _rt >> 5)},${_dy(1988, (_rt >> 7), _rt >> 9, _rt >> 11)}`).split(',');
console.log('SEQ', SEQ.join(' × '));
const URL_SCENE = `new URL(location.href).searchParams.get('scene')`;
const pillState = (sc) => abEval(`(() => !!document.querySelector('[data-testid="e156-pills-result-${sc}"]') ? 'result' : (!!document.querySelector('[data-testid="e156-pills-paywall-${sc}"]') ? 'paywall' : 'none'))()`);
const clickPill = (sc) => { const p = pillState(sc); if (p === 'none') return false; clickJs(`[data-testid="e156-pills-${p}-${sc}"]`); return true; };
const aiCount = () => COUNT('/api/ai-advisor');
const failedState = `(() => { const q = (s) => document.querySelector(s); const vis = (el) => !!(el && el.offsetParent !== null); return { failed: vis(q('[data-testid="e161-autogen-failed"]')), retry: vis(q('[data-testid="e161-autogen-retry"]')), loading: vis(q('[data-testid="e161-autogen-loading"]')), hint: ((q('[data-testid="e161-autogen-failed"]') || {}).innerText || '').replace(/\\s+/g, ' ').slice(0, 60), btn: ((q('[data-testid="e161-autogen-retry"]') || {}).innerText || '').replace(/\\s+/g, ' ').trim(), body: (document.body.innerText || '').length }; })()`;
const thirdTitle = `(() => { const c = document.querySelectorAll('.engine-cards .engine-card'); const n = c[2] && c[2].querySelector('.engine-name'); return n ? (n.innerText || '').trim() : ''; })()`;
const thirdText = `(() => { const c = document.querySelectorAll('.engine-cards .engine-card'); return c[2] ? (c[2].innerText || '') : ''; })()`;
const overflowX = `(() => ({ sw: document.documentElement.scrollWidth, iw: window.innerWidth, bw: document.body.scrollWidth }))()`;
/** init script：fetch 包一层——按 window.__ksDelay 规则延迟指定 URL 的回包；__ksFailOnce 命中 ⇒ 500 一次（幂等标记，重复注入不重复计数） */
const INIT_HOOK = `(() => {
  if (window.__ksE161Hooked) return; window.__ksE161Hooked = true;
  const apply = (f) => { if (!f) return; window.__ksDelay = f.delay || []; window.__ksFail = !f.fail ? null : f.fail === 'persist' ? (() => true) : (() => { if (window.__ksFailDone) return false; window.__ksFailDone = true; return true; });
    if (f.race) { window.__ksRace = null; const iv = setInterval(() => { const el = document.querySelector(f.race); if (!el) return; clearInterval(iv); el.scrollIntoView({ block: 'center' }); const t0 = Date.now(); el.click(); window.__ksRace = { lag: Date.now() - t0, at: t0 }; }, 20); } };
  const _f = window.fetch.bind(window);
  window.fetch = async (input, init) => {
    const url = typeof input === 'string' ? input : (input && input.url) || '';
    const delay = (window.__ksDelay || []).find((r) => url.includes(r));
    const fail = window.__ksFail ? window.__ksFail(url) : false;
    if (fail && url.includes('/api/ai-advisor')) { return new Response(JSON.stringify({ error: 'E161 injected failure' }), { status: 500, headers: { 'Content-Type': 'application/json' } }); }
    const res = await _f(input, init);
    if (delay) await new Promise((r) => setTimeout(r, 800));
    return res;
  };
  const _so = sessionStorage.setItem.bind(sessionStorage);
  sessionStorage.setItem = (k, v) => { if (k === 'ks_e161_init_flags') { try { apply(JSON.parse(v)); } catch (e) {} } return _so(k, v); };
  try { apply(JSON.parse(sessionStorage.getItem('ks_e161_init_flags') || 'null')); } catch (e) {}
})();`;
const INIT_FILE = path.join(os.tmpdir(), `e161-init-${process.pid}.js`);
fs.writeFileSync(INIT_FILE, INIT_HOOK);
process.env.AGENT_BROWSER_INIT_SCRIPTS = INIT_FILE;   // 守护进程随 ab('close','--all') 后首条命令重启时读取
console.log('ℹ️ init script — 已落盘 ' + INIT_FILE + '（AGENT_BROWSER_INIT_SCRIPTS；fetch 延迟/失败注入，幂等）');
const sess = await mintTesterSession();
if (!sessOk(sess)) { check(`${tag} 测试会话铸造（沙盒白名单账号）`, false, 'NO-SESSION'); }
else {
  // 守护进程冷启动首航不载 init script（实测：首次 open 后钩子恒缺；close→再 open 即在场）⇒ 预热一次
  try { ab('open', 'about:blank'); ab('close'); info('init script', '预热完成（首次冷启动浏览器不载 init script）'); } catch (e) { info('init script', '预热异常：' + String(e.message).slice(0, 80)); }
  freshOpen(`${BASE}/?lang=zh&free_access=1`);
  // 守护进程冷启动首航竞态：init script 可能漏注入首个文档 ⇒ 钩子不在场则 reload 一次（注册已落页目标）
  for (let _k = 0; _k < 2 && abEval('!!window.__ksE161Hooked') !== true; _k++) { info('init script', '首航未注入 ⇒ reload'); ab('reload'); waitForFn(() => abEval('!!document.body && document.body.innerText.length > 20'), 20000); }
  { const probe = abEval('!!window.__ksE161Hooked'); check(`${tag} init script 生效（fetch 钩子在场）`, probe === true, 'hooked=' + probe + ' file=' + fs.existsSync(INIT_FILE) + ' env=' + String(process.env.AGENT_BROWSER_INIT_SCRIPTS).slice(-24) + ' href=' + abEval('location.href'));
    if (process.env.KS_E161_SMOKE === '1') {
      try { fs.unlinkSync(INIT_FILE); } catch (_) { /* noop */ } ab('close', '--all'); console.log('SMOKE_EXIT probe=' + probe); process.exit(probe === true ? 0 : 1); } }
  injectSession(sess);
  ab('reload');
  waitForFn(() => abEval('!!document.body && document.body.innerText.length > 20'), 20000);
  if (!toResultPage(tag, 'zh', names, true, SEQ)) { /* 已记红 */ }
  else {
    const sTok = waitForFn(() => { const s = abEval(STATE); return s && s.tok > 20 ? s : null; }, 30000, 700);
    check(`${tag} 测试会话到位（登录态）`, !!sTok, sTok ? `scene=${sTok.scene} pw=${sTok.paywallSwitch} once=${sTok.onceLen}` : 'TIMEOUT');
    const sPw = settleScene('romance', true, 45000);
    check(`${tag} 新盘情爱付费墙落定`, !!sPw && sPw.onceLen === 0 && sPw.bars.length === 0, sPw ? `resetBtn=${sPw.resetBtn} gate=${sPw.tarotBuyDisabled} urlScene=${abEval(URL_SCENE)}` : 'TIMEOUT');

    /* ── S · 慢网抢点（重置回场链路 800ms 延迟；付费墙胶囊在场 300ms 内抢点商道） ── */
    if (want('S')) {
      abEval(`(() => { sessionStorage.setItem('ks_e161_init_flags', JSON.stringify({ delay: ['/api/sandbox/tester-status', '/rest/v1/user_profiles', '/rest/v1/auth/v1', '/api/health'], race: '[data-testid="e156-pills-paywall-business"]' })); return 'SET'; })()`);
      const sR = abEval(STATE);
      if (!sR || !sR.resetBtn) { check(`${tag} S 重置按钮在场（新盘未解锁态）`, false, 'NO-RESET-BTN'); }
      else {
        abEval('(() => { window.__ksPreReset = 1; return 1; })()');   // 跨 reload 标记：旧文档在场 ⇒ 不计时不抢点
        clickJs('[data-testid="sandbox-tester-reset"]');   // 真按钮：清场＋reset-purchase＋reload
        // 等新文档落地（标记消失＋正文已出）再计时；慢网下付费墙随延迟回包迟到
        const landed = waitForFn(() => abEval('!!document.body && !window.__ksPreReset && document.body.innerText.length > 50'), 60000, 50);
        if (!landed) { check(`${tag} S 重置回场`, false, 'NO-RESULT'); }
        else {
          // 页内 20ms 定时器抢点（init script 布防，跨 reload 生效）：lag＝胶囊出现→点击的页内真实延迟
          const race = waitForFn(() => { const r = abEval('window.__ksRace'); return r && r.lag >= 0 ? r : null; }, 30000, 200);
          if (!race) { check(`${tag} S 重置后付费墙胶囊在场＋抢点`, false, 'TIMEOUT pill=' + pillState('business')); }
          else {
            const clickedAt = race.lag;
            const trace = [];
            for (let k = 0; k < 12; k++) { sleep(250); const s = abEval(STATE); trace.push(`${s && s.scene}${s && s.paywallSwitch ? '/pw' : '/rs'}`); }
            const end = abEval(STATE);
            const allBiz = trace.every((x) => x.startsWith('business'));
            check(`${tag} S 慢网（800ms）重置后 ${clickedAt}ms 内抢点商道 ⇒ 旧回包不覆盖`, clickedAt <= 300 && !!end && end.scene === 'business' && end.paywallSwitch === true && allBiz && abEval(URL_SCENE) === 'business', `click@${clickedAt}ms trace=${trace.join('>')} urlScene=${abEval(URL_SCENE)}`);
            shot('e161-S-after-race.png');
          }
        }
      }
      abEval(`(() => { sessionStorage.removeItem('ks_e161_init_flags'); return 'CLR'; })()`);
    }

    /* ── P · P0 专项 ── */
    const onceTexts = {};
    if (want('P')) {
      // S 段抢点后停商道付费墙 ⇒ 先切回情爱（P0 链路：情爱→商道→挚友 各付一次）
      if (!clickPill('romance') || !settleScene('romance', true, 30000)) check(`${tag} P 回情爱付费墙`, false, JSON.stringify(abEval(STATE)));
      for (const sc of SCENES) {
        const t0 = Date.now();
        if (sc !== 'romance') {
          if (!clickPill(sc) || !settleScene(sc, true, 30000)) { check(`${tag} P 切「${sc}」落专属付费墙`, false, `pill=${pillState(sc)} state=${JSON.stringify(abEval(STATE))}`); break; }
          check(`${tag} P 切「${sc}」落专属付费墙（情爱已解锁不串台）`, true, `urlScene=${abEval(URL_SCENE)} once=${(abEval(STATE) || {}).onceLen}`);
        }
        const before = aiCount();
        if (!payViaCashier(tag, clickJs(null, UNLOCK_WORD.zh), `$4.99 ${sc} 深度报告（仅点 1 次）`)) { /* 已记红 */ break; }
        if (!has('.result-page', 60000)) { check(`${tag} P ${sc} 付讫回场`, false, 'NO-RESULT'); break; }
        // 零点击：回场后不点任何按钮，等报告自己出现
        const r0 = onceReady(240000);
        const st = abEval(STATE);
        const failed = abEval(failedState);
        const cnt = aiCount();
        const txt = r0 || '';
        onceTexts[sc] = txt;
        check(`${tag} P ${sc} 一次 $4.99 ⇒ 仍停「${sc}」＋零付费墙＋零点击自动成稿`, !!r0 && !!st && st.scene === sc && st.paywallSwitch === false && st.resultSwitch === true && !st.cashier && !failed.failed,
          r0 ? `${txt.length} 字 · ${Math.round((Date.now() - t0) / 1000)}s · urlScene=${abEval(URL_SCENE)} · 无需第二次支付` : `TIMEOUT failed=${JSON.stringify(failed)}`);
        check(`${tag} P ${sc} 自动生成接口仅触发 1 次`, cnt === 1, `performance 计数 ai-advisor=${cnt}（回场前=${before}）`);
        shot(`e161-P-${sc}.png`);
      }
      const sEnd = abEval(STATE);
      check(`${tag} P 三场景解锁名单齐（一次 $4.99 各解锁一场景，零二次支付）`, !!sEnd && sEnd.scene === 'friendship' && sEnd.paywallSwitch === false && Object.keys(onceTexts).length === 3 && Object.values(onceTexts).every((t) => t.length > 300), `scenes=${Object.keys(onceTexts).join('+')} lens=${Object.values(onceTexts).map((t) => t.length).join('/')}`);
    }

    /* ── R · 防黑屏：reload × 3 ── */
    if (want('R') && onceTexts.friendship) {
      const base = onceTexts.friendship;
      for (let i = 1; i <= 3; i++) {
        ab('reload');
        const ok = waitForFn(() => { try { const s = abEval(STATE); return s && s.resultPage && s.bodyLen > 200 && s.tok > 20 && s.onceLen > 300 ? s : null; } catch (_) { return null; } }, 60000, 500);
        const t = ok ? (abEval(REPORT_STATE) || {}).t || '' : '';
        const cnt = aiCount();
        const f = abEval(failedState);
        check(`${tag} R reload#${i} 零黑屏＋报告逐字秒开＋AI 请求 0`, !!ok && t === base && cnt === 0 && !f.failed && !f.loading, ok ? `bodyLen=${ok.bodyLen} once=${ok.onceLen} scene=${ok.scene} ai-req=${cnt} same=${t === base} urlScene=${abEval(URL_SCENE)}` : `TIMEOUT ${JSON.stringify(abEval(STATE))}`);
      }
    }

    /* ── F · failed 态注入（/api/ai-advisor ⇒ 500 一次） ── */
    if (want('F')) {
      // 清本场景本地归档 ⇒ 刷新后须自动生成 ⇒ 注入持续 500（组件随权益同步重挂载会静默重试一次，一次性注入测不到 failed 态）⇒ failed 态
      abEval(`(() => { sessionStorage.removeItem('ks_e161_once_archive'); sessionStorage.setItem('ks_e161_init_flags', JSON.stringify({ fail: 'persist' })); return 'SET'; })()`);
      ab('reload');
      const f = waitForFn(() => { const x = abEval(failedState); return x && x.failed ? x : null; }, 60000, 400);
      check(`${tag} F 自动生成接口 500 ⇒ failed 态：隐藏加载态＋温和提示＋重试键`, !!f && f.loading === false && f.retry === true && /星历连线短暂波动/.test(f.hint) && /重新校准并生成报告/.test(f.btn), f ? `hint="${f.hint}" btn="${f.btn}" loading=${f.loading}` : 'TIMEOUT diag=' + JSON.stringify({ st: abEval(STATE), fs: abEval(failedState), ai: aiCount(), hk: abEval('({ hooked: !!window.__ksE161Hooked, fail: !!window.__ksFail, done: !!window.__ksFailDone, flags: sessionStorage.getItem("ks_e161_init_flags"), arch: (sessionStorage.getItem("ks_e161_once_archive") || "").length })') }));
      shot('e161-F-failed.png');
      abEval(`(() => { sessionStorage.removeItem('ks_e161_init_flags'); window.__ksFail = null; return 'CLR'; })()`);   // 重试前撤钩子 ⇒ 真请求
      // 重试（单飞锁重置 ⇒ 重新发起 ⇒ 接口恢复 ⇒ 报告成稿）
      if (f) {
        clickJs('[data-testid="e161-autogen-retry"]');
        const r = onceReady(240000);
        const f2 = abEval(failedState);
        check(`${tag} F 点重试 ⇒ 报告恢复（单飞锁重置、失败态消失）`, !!r && r.length > 300 && f2.failed === false, r ? `${r.length} 字` : 'TIMEOUT');
      }
    }

    /* ── I · 易经外标题六语＋情爱零凶＋六语零横向溢出（双视口） ── */
    if (want('I')) {
      const VIEWPORTS = QUICK ? [['desktop', 1440, 900], ['mobile', 390, 844]] : [['desktop', 1440, 900], ['mobile', 390, 844]];
      for (const [vname, w, h] of VIEWPORTS) {
        const langs = QUICK ? (vname === 'desktop' ? ['zh'] : ['th']) : LANGS;
        ab('set', 'viewport', String(w), String(h));
        for (const lang of langs) {
          const tg = `${vname}/${lang} I`;
          const nm = lang === 'zh' ? ['山子', '北辰'] : ['Alex', 'Sam'];
          freshOpen(`${BASE}/?lang=${lang}&free_access=1`);
          if (!toResultPage(tg, lang, nm, false)) continue;
          if (!settleScene('romance', true, 30000)) { check(`${tg} 情爱付费墙初态`, false, 'TIMEOUT'); continue; }
          if (!ensureDetails()) { check(`${tg} 免费详盘展开`, false, 'NO-DETAILS'); continue; }
          const seen = {};
          let allOk = true; const det = [];
          for (const sc of SCENES) {
            if (sc !== 'romance') {
              clickJs(`[data-testid="e156-pills-paywall-${sc}"]`);
              if (!settleScene(sc, true, 30000)) { allOk = false; det.push(`${sc}:TIMEOUT`); break; }
              waitForFn(() => { const t = abEval(thirdText) || ''; return t && seen.__last !== t && t.length > 200 ? true : null; }, 10000, 300);
            }
            const title = abEval(thirdTitle);
            const text = abEval(thirdText) || '';
            seen.__last = text;
            const inner = { romance: /【姻缘解读】/, business: /【商道解读】/, friendship: /【挚友解读】/ }[lang === 'zh' ? sc : null];
            const titleOk = title === ICH_TITLE[lang];
            const dupOk = !title.includes({ zh: '解读', en: 'Reading', fr: 'Lecture', es: 'Lectura', th: 'คำทำนาย', vi: 'Luận Giải' }[lang]);
            const ban = lang === 'zh' ? (text.match(/凶。|大凶|背叛|欺骗|痛苦|两败俱伤|桃花劫/g) || []) : (text.match(/betrayal|trahison|traición|การทรยศ|phản bội|doomed|maudit|maldito|đáng nguyền rủa/gi) || []);
            const oldLine = lang === 'zh' ? /第[1-6]爻为动爻，显示关系中存在变化的契机/.test(text) : /Line [1-6] is changing — indicates a turning point/.test(text);
            const ok = titleOk && dupOk && ban.length === 0 && !oldLine;
            allOk = allOk && ok;
            det.push(`${sc}:title="${title}"${titleOk ? '' : '≠' + ICH_TITLE[lang]}${dupOk ? '' : ' 外层含场景词'}${ban.length ? ' 凶词×' + ban.length : ''}${oldLine ? ' 旧模板爻位' : ''}`);
            if (lang === 'zh' && vname === 'desktop') shot(`e161-I-${vname}-${lang}-${sc}.png`);
          }
          check(`${tg} 详盘第三卡外层标题＝「${ICH_TITLE[lang]}」（三场景一致、不与内层【…】重复）＋情爱零「凶。」＋爻位升格`, allOk, det.join(' | '));
          const ov = abEval(overflowX);
          check(`${tg} 六语零横向溢出`, !!ov && ov.sw <= ov.iw && ov.bw <= ov.iw, `scrollWidth=${ov && ov.sw} bodyScrollWidth=${ov && ov.bw} innerWidth=${ov && ov.iw}`);
        }
      }
      ab('set', 'viewport', '1440', '900');
    }
  }
}
ab('close', '--all');
try { fs.unlinkSync(INIT_FILE); } catch (_) { /* noop */ }
const pass = results.filter((r) => r.ok).length;
const fails = results.filter((r) => !r.ok);
console.log(`\n${fails.length === 0 ? '✅' : '❌'} E161 真页验收：${pass}/${results.length}${QUICK ? '（QUICK）' : ''}`);
for (const r of fails) console.log(`   ✗ ${r.name} — ${r.detail}`);
fs.mkdirSync(OUT, { recursive: true });
fs.writeFileSync(path.join(OUT, `report${QUICK ? '-quick' : ''}.json`), JSON.stringify({ at: new Date().toISOString(), base: BASE, pass, total: results.length, results, infos }, null, 2));
console.log(`VERIFY_EXIT=${fails.length === 0 ? 0 : 1}`);
process.exit(fails.length === 0 ? 0 : 1);

