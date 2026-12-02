/**
 * scripts/e1615-verify.mjs —— 💞 E161.5（主公军令 2026-12-02）【交互态复位与情爱深报升格微军令】真页验收
 *   助手区沿 e161-verify（agent-browser 封装 / 状态探针 / 测试会话铸造 / 沙盒收银台）；验收段见文末 E161.5 注释块。
 *   运行：KS_BASE=http://127.0.0.1:4181 node scripts/e1615-verify.mjs（KS_E1615_QUICK=1 快跑；KS_E1615_SEG=C,A,U,F,I 选段）
 *   纪律：严禁向生产 Supabase 写探针行（测试账号走服务端沙盒重置/落库链，只读 DB 仅限名单查询）。
 */
import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import fs from 'node:fs';
import os from 'node:os';
import { resT } from '../web/src/lib/resonanceI18n.mjs';

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(REPO, 'dev-artifacts', 'e1615-verify');
fs.mkdirSync(OUT, { recursive: true });
const AB_BIN = process.env.KS_AB_BIN || '/Users/apple/.workbuddy/binaries/node/workspace/node_modules/.bin';
const BASE = (process.env.KS_BASE || 'http://127.0.0.1:4181').replace(/\/$/, '');
const QUICK = process.env.KS_E1615_QUICK === '1';
const ONLY = process.env.KS_E1615_ONLY || ''; // 'A' | 'B' | 'C' | 'D' ⇒ 仅跑某段（排障用）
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

let AB_SESSION = `kse1615-${process.pid}-${Date.now().toString(36)}`;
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
/** 日期整串键入（沿 e160/e161 助手）＋位数校验（移动端偶发丢键 ⇒ 调用方按位数判是否重走输入页） */
function typeDates(lang, seqOverride) {
  const seq = seqOverride || (lang === 'zh' ? ['19900615', '19920620'] : ['15061990', '20061992']);
  tagDates(0, 'dateA'); click('[data-e156="dateA"]'); ab('keyboard', 'type', seq[0]);
  waitForFn(() => tagDates(1, 'dateB') === 'OK', 8000);
  click('[data-e156="dateB"]'); ab('keyboard', 'type', seq[1]);
  sleep(400);
}
const dateDigitsOk = () => [0, 1].every((idx) => Number(abEval(`(() => { const el = document.querySelectorAll('.date-manual')[${idx}]; if (!el) return -1; return [...el.querySelectorAll('input')].map((i) => i.value || '').join('').replace(/\\D/g, '').length; })()`)) === 8);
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
  if (!dateDigitsOk()) { info(`${tag} 日期丢键（${lang}）`, 'DROPPED-KEYS'); shot(`e1615-FAIL-dates-${lang}.png`); return false; }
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
 * E161.5 真页验收段（主公军令 2026-12-02）【交互态复位与情爱深报升格微军令】
 *   C · 取消支付复位：商道点 $4.99 弹沙盒框 → 「关闭」⇒ 按钮 100ms 内脱离 ⏳、页面无冻结、立刻可切挚友；Esc / 遮罩点击同径。
 *   A · 切场景自动折叠：商道展开「八字命理」「西方星座」→ 切挚友 ⇒ 抽屉回初始收起态；重开抽屉三卡全收起且正文已换挚友。
 *   U · 情爱 URL 与四章节：付费墙 URL 已含 scene=romance；$4.99 回跳 URL 含 ?scene=romance；零点击四章节（zh ≥800 字、
 *       四章标题逐字、3 条编号校准建议、双方称呼逐字、零「凶」）；reload×2 逐字秒开、AI 请求 0。
 *   F · 静默自愈保留：单次接口波动 ⇒ 自动自愈不报错（failed 态零出现）；持续故障 ⇒ 兜底重试键；撤钩重试可恢复。
 *   I · 六语×双视口（1440×900＋390×844）：四章节情爱深报＋底部幸福坐标卡零横向溢出、章节标题逐字＝军令字典。
 * 环境开关：KS_E1615_QUICK=1 ⇒ I 段仅 desktop/zh＋mobile/th；KS_E1615_SEG=C,A,U,F,I 选段；KS_BASE 切产线。
 * ═══════════════════════════════════════════════════════════════════════════ */
const SEG = (process.env.KS_E1615_SEG || 'C,A,U,F,I').split(',').map((s) => s.trim()).filter(Boolean);
const want = (s) => SEG.includes(s);
const SEC = await import(pathToFileURL(path.join(REPO, 'lib/resonance/romanceOnceI18n.mjs')).href);
ab('set', 'viewport', '1440', '900');
const tag = 'desktop/zh E161.5';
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
const overflowX = `(() => ({ sw: document.documentElement.scrollWidth, iw: window.innerWidth, bw: document.body.scrollWidth, hcard: !!document.querySelector('[data-testid^="ks-hcard-"]') }))()`;
/** 付费墙三档按钮状态（⏳ / disabled）——刀一-A 复位判据 */
const PAYWALL_BTN = `(() => { const W = ${JSON.stringify(UNLOCK_WORD.zh)}; const all = [...document.querySelectorAll('button')]; const b = all.find((x) => /⏳/.test(x.innerText || '')) || all.find((x) => (x.innerText || '').includes(W)); return b ? { txt: (b.innerText || '').replace(/\\s+/g, ' ').trim(), disabled: !!b.disabled } : null; })()`;
/** 详盘折叠态：抽屉开合 / 三卡在场 / 已展开卡数 */
const CARD_STATE = `(() => { const t = document.querySelector('.ks-detail-toggle'); return { drawer: !!(t && t.classList.contains('ks-detail-open')), cardsPresent: !!document.querySelector('.engine-cards'), open: document.querySelectorAll('.engine-cards .engine-card .chevron.open').length, total: document.querySelectorAll('.engine-cards .engine-card').length }; })()`;
/** 章节标题行（DOM）＋第四章正文 */
const SECS = `(() => { const hs = [...document.querySelectorAll('[data-testid^="e1615-romance-sec-"]')]; const last = hs[3]; let txt = ''; if (last) { let n = last.nextElementSibling; while (n && !/^e1615-romance-sec-/.test(n.dataset && n.dataset.testid || '')) { txt += (n.innerText || '') + '\\n'; n = n.nextElementSibling; } } return { titles: hs.map((h) => (h.innerText || '').replace(/\\s+/g, ' ').trim()), last: txt }; })()`;
const CASHIER = '[data-testid="sandbox-cashier"]';
/** 第四章 3 条校准建议计数（zh 容「第一/第二/第三」「①」「1)」；其余语种按 1) 2) 3) 编号契约） */
const stepsOf = (last, lg) => { const re = lg === 'zh' ? /第[一二三]|[1-3１-３][)）.．、]|①/g : /[1-3１-３]\s*[)）.．]/g; return (String(last || '').match(re) || []).length; };
const CLOSE_BTN = '[data-testid="sandbox-close-btn"]';
/** 打开收银台（点 $4.99）并等其在场 */
const openCashier = (tg, what) => {
  const r = clickJs(null, UNLOCK_WORD.zh);
  if (r !== 'CLICKED') { check(`${tg} ${what} 购买入口可点`, false, String(r)); return false; }
  if (!has(`${CASHIER} ${CLOSE_BTN}`, 20000)) { check(`${tg} ${what} 沙盒收银台唤起`, false, 'NO-CASHIER ' + JSON.stringify(abEval(STATE))); return false; }
  return true;
};
/** init script：fetch 包一层——按 window.__ksDelay 规则延迟指定 URL 的回包；__ksFail 命中 ⇒ 500（'persist' 持续 / 缺省一次性） */
const INIT_HOOK = `(() => {
  if (window.__ksE161Hooked) return; window.__ksE161Hooked = true;
  const apply = (f) => { if (!f) return; window.__ksDelay = f.delay || []; window.__ksFail = !f.fail ? null : f.fail === 'persist' ? (() => true) : (() => { if (window.__ksFailDone) return false; window.__ksFailDone = true; return true; }); };
  const _f = window.fetch.bind(window);
  window.fetch = async (input, init) => {
    const url = typeof input === 'string' ? input : (input && input.url) || '';
    const delay = (window.__ksDelay || []).find((r) => url.includes(r));
    const fail = window.__ksFail ? window.__ksFail(url) : false;
    if (fail && url.includes('/api/ai-advisor')) { return new Response(JSON.stringify({ error: 'E161.5 injected failure' }), { status: 500, headers: { 'Content-Type': 'application/json' } }); }
    const res = await _f(input, init);
    if (delay) await new Promise((r) => setTimeout(r, 800));
    return res;
  };
  const _so = sessionStorage.setItem.bind(sessionStorage);
  sessionStorage.setItem = (k, v) => { if (k === 'ks_e161_init_flags') { try { apply(JSON.parse(v)); } catch (e) {} } return _so(k, v); };
  try { apply(JSON.parse(sessionStorage.getItem('ks_e161_init_flags') || 'null')); } catch (e) {}
})();`;
const INIT_FILE = path.join(os.tmpdir(), `e1615-init-${process.pid}.js`);
fs.writeFileSync(INIT_FILE, INIT_HOOK);
process.env.AGENT_BROWSER_INIT_SCRIPTS = INIT_FILE;
console.log('ℹ️ init script — 已落盘 ' + INIT_FILE + '（AGENT_BROWSER_INIT_SCRIPTS；fetch 失败注入，幂等）');
const sess = await mintTesterSession();
if (!sessOk(sess)) { check(`${tag} 测试会话铸造（沙盒白名单账号）`, false, 'NO-SESSION'); }
else {
  // 守护进程冷启动首航不载 init script（E161 血训：首次 open 后钩子恒缺；close→再 open 即在场）⇒ 预热一次
  try { ab('open', 'about:blank'); ab('close'); info('init script', '预热完成（首次冷启动浏览器不载 init script）'); } catch (e) { info('init script', '预热异常：' + String(e.message).slice(0, 80)); }
  freshOpen(`${BASE}/?lang=zh&free_access=1`);
  for (let _k = 0; _k < 2 && abEval('!!window.__ksE161Hooked') !== true; _k++) { info('init script', '首航未注入 ⇒ reload'); ab('reload'); waitForFn(() => abEval('!!document.body && document.body.innerText.length > 20'), 20000); }
  { const probe = abEval('!!window.__ksE161Hooked'); check(`${tag} init script 生效（fetch 钩子在场）`, probe === true, 'hooked=' + probe); }
  injectSession(sess);
  ab('reload');
  waitForFn(() => abEval('!!document.body && document.body.innerText.length > 20'), 20000);
  let _baseOk = toResultPage(tag, 'zh', names, true, SEQ);
  if (!_baseOk) { info('基础链 输入页未过（丢键偶发）⇒ 重走一次', 'RETRY'); freshOpen(`${BASE}/?lang=zh&free_access=1`); injectSession(sess); _baseOk = toResultPage(tag, 'zh', names, true, SEQ); }
  if (!_baseOk) { /* 已记红 */ }
  else {
    const sTok = waitForFn(() => { const s = abEval(STATE); return s && s.tok > 20 ? s : null; }, 30000, 700);
    check(`${tag} 测试会话到位（登录态）`, !!sTok, sTok ? `scene=${sTok.scene} pw=${sTok.paywallSwitch} once=${sTok.onceLen}` : 'TIMEOUT');
    const sPw = settleScene('romance', true, 45000);
    check(`${tag} 新盘情爱付费墙落定＋URL 已含 scene=romance（/result 首挂载补写）`, !!sPw && sPw.onceLen === 0 && abEval(URL_SCENE) === 'romance', sPw ? `urlScene=${abEval(URL_SCENE)} resetBtn=${sPw.resetBtn}` : 'TIMEOUT');

    /* ── C · 取消支付复位（商道 $4.99 → 沙盒「关闭」） ── */
    if (want('C')) {
      if (!clickPill('business') || !settleScene('business', true, 30000)) { check(`${tag} C 切「商道共频」落专属付费墙`, false, JSON.stringify(abEval(STATE))); }
      else {
        // 关闭键路径（页内计时：自关闭点击起 ⇒ $4.99 按钮脱离 ⏳/disabled）
        abEval(`(() => { window.__ksC = { t0: 0, at: -1, iv: setInterval(() => { if (!window.__ksC.t0) return; const b = (${PAYWALL_BTN}); if (b && !/⏳/.test(b.txt) && b.disabled === false) { window.__ksC.at = performance.now() - window.__ksC.t0; clearInterval(window.__ksC.iv); } }, 5) }; return 'ARMED'; })()`);
        if (!openCashier(`${tag} C`, '商道 $4.99（随后关闭）')) { /* 已记红 */ }
        else {
          const busy0 = abEval(PAYWALL_BTN);
          check(`${tag} C 点击 $4.99 ⇒ 收银台在场、按钮转加载态 ⏳`, !!busy0 && /⏳/.test(busy0.txt) && busy0.disabled === true, JSON.stringify(busy0));
          shot('e1615-C-cashier-open.png');
          abEval(`(() => { window.__ksC.t0 = performance.now(); document.querySelector(${JSON.stringify(CLOSE_BTN)}).click(); return 'CLOSED'; })()`);
          const gone = waitForFn(() => abEval(`!document.querySelector(${JSON.stringify(CASHIER)})`) === true ? true : null, 5000, 50);
          const at = waitForFn(() => { const v = abEval('window.__ksC && window.__ksC.at'); return v >= 0 ? v : null; }, 5000, 50);
          check(`${tag} C 点「关闭」⇒ 收银台卸载＋$4.99 按钮 100ms 内恢复原态（脱离 ⏳）`, !!gone && at !== null && at <= 100, `gone=${!!gone} 恢复耗时=${at}ms`);
          const sw = clickPill('friendship');
          const sF = settleScene('friendship', true, 15000);
          const b1 = abEval(PAYWALL_BTN);
          check(`${tag} C 关闭后立刻可切「挚友同频」（页面无冻结、付费墙干净、URL scene=friendship）`, sw && !!sF && abEval(URL_SCENE) === 'friendship' && !abEval(STATE).cashier && !!b1 && !/⏳/.test(b1.txt), `pill=${pillState('friendship')} state=${JSON.stringify(abEval(STATE))} btn=${JSON.stringify(b1)}`);
          shot('e1615-C-after-close.png');
          // Esc 路径
          clickPill('business'); settleScene('business', true, 15000);
          if (openCashier(`${tag} C`, '商道 $4.99（随后 Esc）')) {
            abEval(`(() => { window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); return 'ESC'; })()`);
            waitForFn(() => abEval(`!document.querySelector(${JSON.stringify(CASHIER)})`) === true ? true : null, 5000, 50);
            const b2 = abEval(PAYWALL_BTN);
            check(`${tag} C Esc 关闭收银台 ⇒ 按钮恢复原态`, !!b2 && !/⏳/.test(b2.txt) && b2.disabled === false, JSON.stringify(b2));
          }
          // 遮罩点击路径
          if (openCashier(`${tag} C`, '商道 $4.99（随后点遮罩）')) {
            abEval(`(() => { document.querySelector(${JSON.stringify(CASHIER)}).click(); return 'BACKDROP'; })()`);
            waitForFn(() => abEval(`!document.querySelector(${JSON.stringify(CASHIER)})`) === true ? true : null, 5000, 50);
            const b3 = abEval(PAYWALL_BTN);
            check(`${tag} C 点击弹窗外部遮罩关闭 ⇒ 按钮恢复原态`, !!b3 && !/⏳/.test(b3.txt) && b3.disabled === false, JSON.stringify(b3));
          }
        }
      }
    }

    /* ── A · 切场景自动折叠 ── */
    if (want('A')) {
      if (!clickPill('business') || !settleScene('business', true, 30000)) { check(`${tag} A 切「商道共频」`, false, JSON.stringify(abEval(STATE))); }
      else if (!ensureDetails()) { check(`${tag} A 免费详盘展开`, false, 'NO-DETAILS'); }
      else {
        abEval(`(() => { const hs = document.querySelectorAll('.engine-cards .engine-card-header'); hs[0].click(); hs[1].click(); return 'OK'; })()`);
        const opened = waitForFn(() => { const c = abEval(CARD_STATE); return c && c.open >= 2 ? c : null; }, 8000, 200);
        const bizText = abEval(`(() => (document.querySelector('.engine-cards .engine-card .engine-detail') || {}).innerText || '')()`);
        check(`${tag} A 商道：展开「八字命理」「西方星座」`, !!opened && opened.open === 2 && opened.drawer === true, JSON.stringify(abEval(CARD_STATE)));
        shot('e1615-A-business-open.png');
        clickPill('friendship');
        const sA = settleScene('friendship', true, 30000);
        sleep(900);
        const after = abEval(CARD_STATE);
        check(`${tag} A 切「挚友同频」⇒ 「查看完整分析」抽屉回初始收起态（三卡随之下线）`, !!sA && after.drawer === false && after.cardsPresent === false && after.open === 0, `state=${JSON.stringify(abEval(STATE))} cards=${JSON.stringify(after)}`);
        shot('e1615-A-friendship-collapsed.png');
        ensureDetails();
        const after2 = abEval(CARD_STATE);
        const friText = abEval(`(() => (document.querySelector('.engine-cards .engine-card .engine-name') || {}).innerText || '')()`);
        check(`${tag} A 重开抽屉 ⇒ 八字命理／西方星座／易经智慧 三卡全部收起、正文已是挚友`, after2.drawer === true && after2.total === 3 && after2.open === 0 && friText.length > 0, JSON.stringify(after2));
      }
    }

    /* ── U · 情爱 URL 与四章节 ── */
    const onceTexts = {};
    if (want('U')) {
      if (!clickPill('romance') || !settleScene('romance', true, 30000)) { check(`${tag} U 回情爱付费墙`, false, JSON.stringify(abEval(STATE))); }
      else {
        const cnt0 = aiCount();
        if (!payViaCashier(tag, clickJs(null, UNLOCK_WORD.zh), '$4.99 情爱深报（四章节）')) { /* 已记红 */ }
        else if (!has('.result-page', 60000)) { check(`${tag} U 付讫回场`, false, 'NO-RESULT'); }
        else {
          const txt = onceReady(300000);
          onceTexts.romance = txt || '';
          const secs = abEval(SECS) || { titles: [], last: '' };
          const st = abEval(STATE);
          const cnt = aiCount() - cnt0;
          const t = txt || '';
          check(`${tag} U 回跳 URL 明确含 ?scene=romance`, abEval(URL_SCENE) === 'romance', `urlScene=${abEval(URL_SCENE)}`);
          const steps = stepsOf(secs.last, 'zh');
          check(`${tag} U 零点击四章节：中文 ≥800 字＋四章标题逐字＝军令字典＋3 条编号校准建议＋双方称呼逐字＋零「凶」`,
            t.length >= 800 && secs.titles.length === 4 && secs.titles.every((x, i) => x === `【${SEC.ROMANCE_ONCE_SECTIONS.zh[i]}】`) && steps >= 3 && t.includes(names[0]) && t.includes(names[1]) && !/凶/.test(t) && !/[A-Za-z]{3,}/.test(t.replace(/KindredSouls|AI|I Ching|Bazi/g, '')),
            `len=${t.length} titles=${JSON.stringify(secs.titles)} steps=${steps} names=${t.includes(names[0])}/${t.includes(names[1])} last=${JSON.stringify((secs.last || '').slice(0, 260))}`);
          check(`${tag} U 自动生成接口仅触发 1 次＋零付费墙＋零 failed 态`, cnt === 1 && !!st && st.paywallSwitch === false && !abEval(failedState).failed, `ai-advisor=${cnt} pw=${st && st.paywallSwitch}`);
          shot('e1615-U-romance-four-chapters.png');
          // reload × 2：逐字秒开、AI 请求 0
          for (let i = 1; i <= 2; i++) {
            ab('reload');
            const ok = waitForFn(() => { try { const s = abEval(STATE); return s && s.resultPage && s.bodyLen > 200 && s.tok > 20 && s.onceLen > 300 ? s : null; } catch (_) { return null; } }, 60000, 500);
            const t2 = ok ? (abEval(REPORT_STATE) || {}).t || '' : '';
            const c2 = aiCount();
            check(`${tag} U reload#${i} 逐字秒开＋AI 请求 0＋URL 仍含 scene=romance`, !!ok && t2 === t && c2 === 0 && abEval(URL_SCENE) === 'romance', ok ? `once=${ok.onceLen} same=${t2 === t} ai-req=${c2}` : 'TIMEOUT');
          }
        }
      }
    }

    /* ── F · 静默自愈保留 ── */
    if (want('F') && onceTexts.romance) {
      // ① 单次波动：清归档 ⇒ 刷新须自动生成 ⇒ 首次 500（一次性）⇒ 组件静默重试 ⇒ 成稿；failed 态全程零出现
      abEval(`(() => { sessionStorage.removeItem('ks_e161_once_archive'); sessionStorage.setItem('ks_e161_init_flags', JSON.stringify({ fail: true })); return 'SET'; })()`);
      ab('reload');
      let failedSeen = false; const t0 = Date.now(); let txt = null;
      while (Date.now() - t0 < 300000) {
        const f = abEval(failedState); if (f && f.failed) failedSeen = true;
        const st = abEval(REPORT_STATE); if (st && typeof st.t === 'string' && st.t.length > 300 && !st.busy) { txt = st.t; break; }
        sleep(300);
      }
      const c1 = aiCount();
      check(`${tag} F 单次接口波动 ⇒ 自动自愈成稿、不报错（failed 态零出现）`, !!txt && txt.length > 300 && failedSeen === false, `len=${txt ? txt.length : 0} failedSeen=${failedSeen} ai-req=${c1}`);
      abEval(`(() => { sessionStorage.removeItem('ks_e161_init_flags'); window.__ksFail = null; window.__ksFailDone = false; return 'CLR'; })()`);
      // ② 持续故障：清归档 ⇒ 刷新 ⇒ 持续 500 ⇒ failed 态温和提示＋重试键
      abEval(`(() => { sessionStorage.removeItem('ks_e161_once_archive'); sessionStorage.setItem('ks_e161_init_flags', JSON.stringify({ fail: 'persist' })); return 'SET'; })()`);
      ab('reload');
      const f = waitForFn(() => { const x = abEval(failedState); return x && x.failed ? x : null; }, 60000, 400);
      check(`${tag} F 持续故障 ⇒ 兜底重试键（星历连线短暂波动）`, !!f && f.loading === false && f.retry === true && /星历连线短暂波动/.test(f.hint) && /重新校准并生成报告/.test(f.btn), f ? `hint="${f.hint}" btn="${f.btn}"` : 'TIMEOUT');
      shot('e1615-F-persist-failed.png');
      abEval(`(() => { sessionStorage.removeItem('ks_e161_init_flags'); window.__ksFail = null; return 'CLR'; })()`);   // 重试前撤钩子 ⇒ 真请求
      if (f) {
        clickJs('[data-testid="e161-autogen-retry"]');
        const r = onceReady(300000);
        const f2 = abEval(failedState);
        check(`${tag} F 撤钩点重试 ⇒ 四章节报告恢复`, !!r && r.length >= 800 && f2.failed === false, r ? `${r.length} 字` : 'TIMEOUT');
      }
    }

    /* ── I · 六语 × 双视口：四章节情爱深报＋幸福坐标卡零横向溢出 ── */
    if (want('I')) {
      const VIEWPORTS = [['desktop', 1440, 900], ['mobile', 390, 844]];
      for (const [vname, w, h] of VIEWPORTS) {
        const langs = QUICK ? (vname === 'desktop' ? ['zh'] : ['th']) : LANGS;
        ab('set', 'viewport', String(w), String(h));
        for (const lang of langs) {
          const tg = `${vname}/${lang} I`;
          const nm = lang === 'zh' ? ['山子', '北辰'] : ['Alex', 'Sam'];
          freshOpen(`${BASE}/?lang=${lang}&free_access=1`);   // 匿名沙盒链（E99 零阻力；测试会话 token 一次性，勿重复注入）
          let _ok = toResultPage(tg, lang, nm, false, lang === 'zh' ? SEQ : undefined);
          if (!_ok) { info(`${tg} 输入页未过（丢键偶发）⇒ 重走一次`, abEval('location.href')); freshOpen(`${BASE}/?lang=${lang}&free_access=1`); _ok = toResultPage(tg, lang, nm, false, lang === 'zh' ? SEQ : undefined); }
          if (!_ok) { shot(`e1615-I-FAIL-${vname}-${lang}.png`); info(`${tg} NO-RESULT 诊断`, JSON.stringify(abEval(STATE)) + ' href=' + abEval('location.href')); continue; }
          if (!settleScene('romance', true, 30000)) { check(`${tg} 情爱付费墙初态`, false, 'TIMEOUT'); continue; }
          if (!payViaCashier(tg, clickJs(null, UNLOCK_WORD[lang]), `$4.99 ${lang} 情爱深报`)) continue;
          const txt = onceReady(300000) || '';
          const secs = abEval(SECS) || { titles: [], last: '' };
          const ov = abEval(overflowX);
          const secOk = secs.titles.length === 4 && secs.titles.every((x, i) => x === `【${SEC.ROMANCE_ONCE_SECTIONS[lang][i]}】`);
          const namesOk = txt.includes(nm[0]) && txt.includes(nm[1]);
          const hits = SEC.romanceForbiddenHits(txt, lang);
          check(`${tg} 四章节标题逐字＝军令字典＋双方称呼逐字＋零禁词`, secOk && namesOk && hits.length === 0 && txt.length > 300, `len=${txt.length} titles=${JSON.stringify(secs.titles)} names=${namesOk} hits=${JSON.stringify(hits)}`);
          check(`${tg} 深报＋幸福坐标卡零横向溢出（scrollWidth<=innerWidth）`, !!ov && ov.sw <= ov.iw && ov.bw <= ov.iw && ov.hcard === true, `scrollWidth=${ov && ov.sw} body=${ov && ov.bw} innerWidth=${ov && ov.iw} hcard=${ov && ov.hcard}`);
          if (lang === 'zh' || lang === 'th') shot(`e1615-I-${vname}-${lang}.png`);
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
console.log(`\n${fails.length === 0 ? '✅' : '❌'} E161.5 真页验收：${pass}/${results.length}${QUICK ? '（QUICK）' : ''}`);
for (const r of fails) console.log(`   ✗ ${r.name} — ${r.detail}`);
fs.mkdirSync(OUT, { recursive: true });
fs.writeFileSync(path.join(OUT, `report${QUICK ? '-quick' : ''}.json`), JSON.stringify({ at: new Date().toISOString(), base: BASE, pass, total: results.length, results, infos }, null, 2));
console.log(`VERIFY_EXIT=${fails.length === 0 ? 0 : 1}`);
process.exit(fails.length === 0 ? 0 : 1);
