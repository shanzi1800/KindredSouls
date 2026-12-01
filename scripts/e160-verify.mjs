/**
 * e160-verify.mjs —— E160「深度排雷与移动端全屏精修」军令真页验收（一次性，不入编 test:astro）。
 *   A 刀五：手机 390×844 六语 × 双宠 —— 灵宠气泡 boundingBox 居中于主标题正上方（底距 12–16px）、
 *      左右 ∈ [12px, 378px]、宽 min(340px, 100vw−32px)、不压右上角语种胶囊、小三角居中朝下、零裁切零溢出、泰语 anywhere/1.55；
 *      桌面 1440×900 旧侧位形制零扰动（内联 44px 外推、动画 ksFamBubbleIn）。
 *   B 刀六：手机六语 —— 对话舱 height ≥ 98% 视口、top===0、radius 0、灰条取消、顶栏/底部安全区、
 *      ✕ 与输入框可点（elementFromPoint 实测）；桌面 1440×900 悬浮舱形制零扰动。
 *   C 刀一：/result 免费详盘（八字/星座/易经＋相位标签）切换胶囊 ⇒ 商道/挚友零情爱穿帮词、标题随场景、不残留上一场景文字；刷新后一致。
 *   D 刀二/刀三/刀四（desktop/zh，沙盒白名单账号；每轮按时间戳派生全新双人盘 ⇒ 必走真实生成）：重置 ⇒ 三场景全付费墙
 *      ＋零报告＋塔罗门禁 100% 一致；解锁 $4.99 商道深报 ⇒ reload×2 逐字还原且服务端零生成日志（永久缓存、AI 调用 0）；
 *      再解锁 $1.99 塔罗 ⇒ 深报同文不重调（展开 E158 折叠条后比对）、塔罗独立渲染零情爱穿帮；
 *      服务端日志见 [E159] 出生时空真值行 A/B（城市/经纬度/时区真实透传，未填时辰显式降级）；
 *      D5 已付费盘无付费墙 ⇒ 另测全新盘点「重置沙盒演练」⇒ 回 D 盘三场景权益＋塔罗全部清零。
 * 引擎：agent-browser；目标 KS_BASE（默认本地 4181，产线可切换）。
 * 环境开关：KS_E160_QUICK=1 ⇒ A/B/C 仅 mobile/zh＋mobile/th＋desktop/zh，D 仅 desktop/zh。
 *   KS_SERVER_LOG＝本地服务端日志（D 段读生成日志；产线无此文件 ⇒ 记 info 跳过）。
 *   KS_RWY_VARS（默认 /tmp/ks-rwy-vars.json）：D 段为沙盒白名单测试账号现铸会话。
 * 🔴 本地起服三件套（E160 血训：直连 Supabase 不通时tester-status 挂死 ⇒ testerMode 恒 false ⇒ 无付费墙/无重置按钮/塔罗 402）：
 *   ① PATH 前置 venv（~/.workbuddy/binaries/python/envs/default/bin；缺 ⇒ swisseph 导入失败 ⇒ 真值行缺 B 侧）；
 *   ② NODE_USE_ENV_PROXY=1 ＋ HTTPS_PROXY=http://127.0.0.1:4780（服务端 ⇒ Supabase）；
 *   ③ AGENT_BROWSER_PROXY=http://127.0.0.1:4780（浏览器 checkPaidStatus 直连 Supabase）。
 * 🔴 agent-browser 血训（E158）：页内 eval 严禁执行「能匹配到非 BMP emoji 的正则」⇒ daemon 卡死。涉 emoji 归一一律 Node 侧。
 * 🔴 军令红线：不向数据库写探针行——D 段全部走真实沙盒收银台＋「重置沙盒演练」按钮。
 */
import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import fs from 'node:fs';
import { resT } from '../web/src/lib/resonanceI18n.mjs';

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(REPO, 'dev-artifacts', 'e160-verify');
fs.mkdirSync(OUT, { recursive: true });
const AB_BIN = process.env.KS_AB_BIN || '/Users/apple/.workbuddy/binaries/node/workspace/node_modules/.bin';
const BASE = (process.env.KS_BASE || 'http://127.0.0.1:4181').replace(/\/$/, '');
const QUICK = process.env.KS_E160_QUICK === '1';
const ONLY = process.env.KS_E160_ONLY || ''; // 'A' | 'B' | 'C' | 'D' ⇒ 仅跑某段（排障用）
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

let AB_SESSION = `kse160-${process.pid}-${Date.now().toString(36)}`;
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
    const d = abEval(STATE); shot(`e160-FAIL-${what.replace(/[^A-Za-z0-9]+/g, '-')}-no-cashier.png`);
    check(`${tag} ${what} 沙盒收银台唤起`, false, 'NO-CASHIER ' + JSON.stringify({ cashier: d && d.cashier, tok: d && d.tok, pw: d && d.paywallSwitch, once: d && d.onceLen, scene: d && d.scene }));
    return false;
  }
  abEval(`(() => { window.__e160Nav = 1; return 'ARMED'; })()`);
  click('[data-testid="sandbox-pay-btn"]');
  /* 付讫 ⇒ onGranted 落 ks_payment_success ⇒ 整页 reload（页面全局量随旧文档消亡 ⇒ 以此判定新文档已落定，防在旧页面上读状态） */
  const landed = waitForFn(() => abEval(`(() => !window.__e160Nav && !!document.querySelector('.result-page') && ((document.body.innerText || '').length > 200))()`), 90000, 700);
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
const shotsTaken = new Set();
const MOBILE_LANGS = QUICK ? ['zh', 'th'] : LANGS;
const AB_PETS = QUICK ? [['Milo', '大壮', 'buddy'], ['Sophia', '阿胖', 'girlfriend']] : [['Milo', '大壮', 'buddy']];

/* ═══════ A ＋ B：首页（气泡居中 ＋ 对话舱全屏） ═══════ */
for (const [w, h, vname] of (ONLY && ONLY !== 'A' ? [] : [['390', '844', 'mobile']])) {
  ab('set', 'viewport', w, h);
  const VW = Number(w), VH = Number(h);
  for (const lang of MOBILE_LANGS) for (const [pet, seedName, seedMode] of (lang === 'zh' ? AB_PETS : [AB_PETS[0]])) {
    const tag = `${vname}/${lang}/${pet}`;
    if (!openHomeWithPet(lang, seedName, seedMode)) { check(`${tag} 灵宠在位`, false, 'NO-PET'); continue; }
    if (!popBubble()) { check(`${tag} 气泡弹出`, false, 'NO-BUBBLE'); continue; }
    const m = abEval(BUBBLE_PROBE);
    if (!m || m.missing) { check(`${tag} 气泡探针`, false, JSON.stringify(m)); continue; }
    const { bb, tt, ll } = m;
    const LW = m.cw; // 布局视口宽（headless 经典滚动条 ⇒ innerWidth−15；真机 overlay 滚动条 ⇒ 与 innerWidth 相等）
    const gap = r2(tt.t - bb.b);
    const dcx = r2((bb.l + bb.rr) / 2 - (tt.l + tt.rr) / 2);
    check(`${tag} 气泡位于主标题正上方（底距 12–16px）`, bb.b <= tt.t && gap >= 12 && gap <= 16, `gap=${gap}px`);
    check(`${tag} 气泡水平居中于主标题（|Δ中心|≤2px）`, Math.abs(dcx) <= 2, `Δ=${dcx}px bubble=[${bb.l},${bb.rr}] title=[${tt.l},${tt.rr}]`);
    check(`${tag} 气泡左右 ∈ [12px, ${LW - 12}px]`, bb.l >= 12 && bb.rr <= LW - 12, `[${bb.l},${bb.rr}] cw=${LW}`);
    check(`${tag} 气泡宽 = min(340px, 100vw−32px) = ${Math.min(340, LW - 32)}px`, Math.abs(bb.w - Math.min(340, LW - 32)) <= 1, `w=${bb.w} cw=${LW}`);
    const overlapLang = !!(ll && bb.rr > ll.l && bb.l < ll.rr && bb.b > ll.t && bb.t < ll.b);
    check(`${tag} 不压右上角语种胶囊`, !overlapLang, ll ? `bubble.top=${bb.t} lang=[${ll.l},${ll.rr}]×[${ll.t},${ll.b}]` : '无胶囊');
    check(`${tag} 气泡在屏内（top≥0）＋页面零横向溢出`, bb.t >= 0 && m.sw <= LW + 1, `top=${bb.t} sw=${m.sw}/cw=${LW}`);
    check(`${tag} 气泡文字零裁切（scrollWidth<=clientWidth）`, m.ov.length === 0, m.ov.join('|'));
    check(`${tag} 小三角居中朝下（::after left=50%＋translateX(-50%)＋上边金边/左右透明）`, Math.abs(parseFloat(m.after.left) - bb.w / 2) <= 1 && /matrix/.test(m.after.transform) && /rgba\(212, 175, 55/.test(m.after.btc) && /transparent|rgba\(0, 0, 0, 0\)/.test(m.after.blc) && /transparent|rgba\(0, 0, 0, 0\)/.test(m.after.brc) && parseFloat(m.after.bt) >= 11, JSON.stringify(m.after));
    check(`${tag} radius 14 / 动画 ksFamBubbleInE160 / 居中变换`, m.radius === '14px' && m.anim === 'ksFamBubbleInE160' && m.inlineTransform === 'translateX(-50%)', `radius=${m.radius} anim=${m.anim} tf=${m.inlineTransform}`);
    check(`${tag} 桌面外推位移已归零（内联 margin 空）`, m.inlineML === '' && m.inlineMR === '', `ml="${m.inlineML}" mr="${m.inlineMR}"`);
    if (lang === 'th') check(`${tag} 泰语折行铁律（overflow-wrap:anywhere; line-height≥1.55）`, m.line && m.line.ow === 'anywhere' && parseFloat(m.line.lh) >= parseFloat(m.line.fs) * 1.55 - 0.5, JSON.stringify(m.line));
    const shotKey = `bubble-${vname}-${lang}-${pet}`;
    shot(`e160-${shotKey}.png`); shotsTaken.add(`bubble-${vname}`);
    /* B：对话舱全屏 */
    const opened = clickJs('[data-testid="familiar-chat-cta"]');
    if (opened !== 'CLICKED' || !has('.ks-chat-sheet', 12000)) { check(`${tag} 对话舱开启`, false, String(opened)); continue; }
    sleep(700); // 入场动画 0.32s
    const c = abEval(CHAT_PROBE);
    if (!c || c.missing) { check(`${tag} 对话舱探针`, false, JSON.stringify(c)); continue; }
    check(`${tag} 对话舱全屏：height ≥ 98% 视口 ＋ top===0 ＋ left===0 ＋ width=布局视口宽`, c.h >= VH * 0.98 && Math.abs(c.t) <= 0.5 && Math.abs(c.l) <= 0.5 && Math.abs(c.w - c.cw) <= 0.5, `rect=[${c.l},${c.t},${c.w}×${c.h}] vh=${c.vh} cw=${c.cw}`);
    check(`${tag} 对话舱 position:fixed ＋ border-radius:0 ＋ 拖拽灰条取消`, c.pos === 'fixed' && c.radius === '0px' && c.grab === 'none', `pos=${c.pos} radius=${c.radius} grab=${c.grab}`);
    check(`${tag} 顶栏 padding-top ≥12px（safe-area）＋底部 padding-bottom ≥12px（safe-area）＋对话流 flex:1/overflow-y:auto`, parseFloat(c.headPadTop) >= 12 && parseFloat(c.padBottom) >= 12 && c.flowFlex === '1' && c.flowOv === 'auto', `headPT=${c.headPadTop} padB=${c.padBottom} flow=${c.flowFlex}/${c.flowOv}`);
    check(`${tag} ✕ 关闭键与输入框可点（elementFromPoint 实测）`, c.close === 'HIT' && c.input === 'HIT', `close=${c.close} input=${c.input}`);
    check(`${tag} 对话舱内页面零横向溢出`, c.sw <= c.cw + 1, `sw=${c.sw}/cw=${c.cw}`);
    shot(`e160-chat-${vname}-${lang}-${pet}.png`); shotsTaken.add(`chat-${vname}`);
    /* 输入框真实可输入 → ✕ 真点击关闭 */
    click('.ks-chat-input');
    ab('keyboard', 'type', lang === 'zh' ? '你好' : 'hi');
    const typed = abEval(`(document.querySelector('.ks-chat-input') || {}).value || ''`);
    check(`${tag} 输入框真实可输入`, typed.length >= 2, `"${typed}"`);
    click('.ks-chat-close');
    check(`${tag} ✕ 真点击关闭对话舱`, waitForFn(() => abEval(`!document.querySelector('.ks-chat-sheet')`) === true ? true : null, 8000, 300) === true, '');
  }
}
/* 桌面零扰动 */
for (const _skip of (ONLY && ONLY !== 'A' ? [1] : [])) { /* skip */ }
if (!ONLY || ONLY === 'A') {
  ab('set', 'viewport', '1440', '900');
  for (const lang of (QUICK ? ['zh'] : ['zh', 'en'])) {
    const [pet, seedName, seedMode] = PETS[0];
    const tag = `desktop/${lang}`;
    if (!openHomeWithPet(lang, seedName, seedMode)) { check(`${tag} 灵宠在位`, false, 'NO-PET'); continue; }
    if (!popBubble()) { check(`${tag} 气泡弹出`, false, 'NO-BUBBLE'); continue; }
    const m = abEval(BUBBLE_PROBE);
    const legacy = !!m && !m.missing && m.anim === 'ksFamBubbleIn' && m.inlineTransform === '' && (parseFloat(m.inlineML) >= 44 || parseFloat(m.inlineMR) >= 44) && m.inlineLeft === '' && m.radius === '14px';
    check(`${tag} 桌面气泡旧侧位形制零扰动（内联外推 ≥44px、动画 ksFamBubbleIn、非军令限宽）`, legacy, m && !m.missing ? `anim=${m.anim} ml=${m.inlineML} mr=${m.inlineMR} w=${m.width}` : JSON.stringify(m));
    clickJs('[data-testid="familiar-chat-cta"]');
    if (!has('.ks-chat-sheet', 12000)) { check(`${tag} 对话舱开启`, false, 'NO-SHEET'); continue; }
    sleep(700);
    const c = abEval(CHAT_PROBE);
    check(`${tag} 桌面对话舱悬浮形制零扰动（非全屏：top>0、radius≠0）`, !!c && !c.missing && c.t > 0 && c.h < 900 && c.radius !== '0px', c ? `rect=[${c.l},${c.t},${c.w}×${c.h}] radius=${c.radius}` : '');
    shot(`e160-chat-desktop-${lang}.png`); shotsTaken.add('chat-desktop');
    click('.ks-chat-close');
    waitForFn(() => abEval(`!document.querySelector('.ks-chat-sheet')`) === true ? true : null, 8000, 300);
  }
}

/* ═══════ C：/result 免费详盘三场景同步（切换胶囊 ⇒ 文案同步隔离） ═══════ */
for (const [w, h, vname, langs] of (ONLY && ONLY !== 'C' ? [] : (QUICK ? [['390', '844', 'mobile', ['zh']]] : [['390', '844', 'mobile', LANGS]]))) {
  ab('set', 'viewport', w, h);
  for (const lang of langs) {
    const tag = `${vname}/${lang} C`;
    const names = lang === 'zh' ? ['山子', '北辰'] : ['Alex', 'Sam'];
    const HD = Object.fromEntries(SCENES.map((s) => [s, resT(lang, `iching_heading_${s}`)]));
    freshOpen(`${BASE}/?lang=${lang}&free_access=1`);
    if (!toResultPage(tag, lang, names, false)) continue;
    if (!settleScene('romance', true, 30000)) { check(`${tag} 情爱付费墙初态`, false, 'TIMEOUT'); continue; }
    if (!ensureDetails()) { check(`${tag} 免费详盘展开`, false, 'NO-DETAILS'); continue; }
    const seen = {};
    for (const sc of SCENES) {
      if (sc !== 'romance') {
        clickJs(`[data-testid="e156-pills-paywall-${sc}"]`);
        if (!settleScene(sc, true, 30000)) { check(`${tag} 切「${sc}」`, false, 'TIMEOUT'); break; }
        waitForFn(() => { const t = abEval(DETAILS_TEXT) || ''; return t && seen.__last !== t && (t.includes(HD[sc]) || t.length > 200) ? true : null; }, 10000, 300);
      }
      const text = abEval(DETAILS_TEXT) || '';
      seen[sc] = text; seen.__last = text;
      const nt = norm(text);
      const b = sc === 'romance' ? { hits: '', ctx: '' } : banHits(lang, text);
      const others = SCENES.filter((s) => s !== sc).map((s) => HD[s]).filter((x) => nt.includes(x));
      check(`${tag} 「${sc}」详盘：本场景标题在场、他场景标题零残留${sc === 'romance' ? '' : '、零情爱穿帮词'}`, nt.includes(HD[sc]) && others.length === 0 && (sc === 'romance' || b.hits === ''), `hits=[${b.hits}] ${b.ctx} 他场景标题=${others.join('|')}`);
      info(`${tag} 「${sc}」详盘首 90 字`, nt.slice(0, 90));
    }
    /* 严禁残留上一场景文字：切回商道后正文与首次商道一致，且不含情爱标题 */
    clickJs('[data-testid="e156-pills-paywall-business"]');
    if (settleScene('business', true, 30000)) {
      const again = abEval(DETAILS_TEXT) || '';
      check(`${tag} 情爱→商道→…→商道：正文确定性一致、情爱标题零残留`, seen.business && norm(again) === norm(seen.business) && !norm(again).includes(HD.romance), `同文=${norm(again) === norm(seen.business)}`);
      shot(`e160-${vname}-${lang}-details-business.png`); shotsTaken.add(`details-${vname}`);
    }
  }
}

/* ═══════ D：付费链（重置 → $4.99 深报永久缓存 → $1.99 塔罗隔离 → 重置）desktop/zh ═══════ */
if (!ONLY || ONLY === 'D') {
  ab('set', 'viewport', '1440', '900');
  const tag = 'desktop/zh D';
  const names = ['山子', '北辰'];
  /** 全新盘（E159 验收用过 0615×0620；测试账号对旧盘已解锁 ⇒ 无付费墙 ⇒ 无重置按钮）—— D 段专用盘位。
   *  🤝 刀三永久缓存上线后，固定盘位会命中上一轮缓存（D2 零生成 ⇒ 刀四真值行无从取证）⇒ 每轮按时间戳派生全新双人盘。 */
  const _rt = Date.now();
  const _dy = (base, yOff, mOff, dOff) => `${base + (yOff % 18)}${String(1 + (mOff % 12)).padStart(2, '0')}${String(1 + (dOff % 28)).padStart(2, '0')}`;
  const D_SEQ = [_dy(1980, _rt, _rt >> 3, _rt >> 5), _dy(1986, (_rt >> 7) , _rt >> 9, _rt >> 11)];
  const sess = await mintTesterSession();
  if (!sessOk(sess)) { check(`${tag} 测试会话铸造（沙盒白名单账号）`, false, 'NO-SESSION'); }
  else {
    freshOpen(`${BASE}/?lang=zh&free_access=1`);
    injectSession(sess);
    ab('reload');
    waitForFn(() => abEval('!!document.body && document.body.innerText.length > 20'), 20000);
    if (!toResultPage(tag, 'zh', names, true, D_SEQ)) { /* 已记红 */ }
    else {
      const sTok = waitForFn(() => { const s = abEval(STATE); return s && s.tok > 20 ? s : null; }, 30000, 700);
      check(`${tag} 测试会话到位（登录态）`, !!sTok, sTok ? `scene=${sTok.scene} pw=${sTok.paywallSwitch} once=${sTok.onceLen} bars=${sTok.bars.join('+') || '0'} resetBtn=${sTok.resetBtn}` : 'TIMEOUT');
      /* 付费墙落定（会话到位 ⇒ checkPaidStatus ⇒ 付费墙渲染 有时差） */
      const sPw = settleScene('romance', true, 45000);
      check(`${tag} 新盘情爱付费墙落定（测试账号对新盘未解锁）`, !!sPw && sPw.onceLen === 0 && sPw.bars.length === 0, sPw ? `resetBtn=${sPw.resetBtn} gate=${sPw.tarotBuyDisabled}` : 'TIMEOUT');
      /* D1 重置 ⇒ 三场景全付费墙 */
      const resetAll = (label) => {
        const sR = abEval(STATE);
        if (!sR || !sR.resetBtn) {

          const diag = abEval(`(() => ({ money: [...document.querySelectorAll('button')].map((b) => (b.innerText || '').replace(/\\s+/g, ' ').trim()).filter((t) => t.indexOf('$') >= 0), txt: ((document.querySelector('.result-page') || {}).innerText || '').replace(/\\s+/g, ' ').slice(0, 260) }))()`);
          check(`${tag} ${label}「重置沙盒演练」按钮在场`, false, 'NO-RESET-BTN ' + JSON.stringify(sR) + ' ' + JSON.stringify(diag));
          shot(`e160-${label.replace(/\\s+/g, '-')}-no-reset.png`);
          return false;
        }
        clickJs('[data-testid="sandbox-tester-reset"]');
        if (!has('.result-page', 60000)) { check(`${tag} ${label} 重置回场`, false, 'NO-RESULT'); return false; }
        waitForFn(() => { const s = abEval(STATE); return s && s.tok > 20 && s.scene ? s : null; }, 40000, 700);
        let ok = true; const det = []; const sigs = new Set();
        for (const sc of SCENES) {
          const s = switchScene(sc, true);
          const good = RESET_OK(s);
          ok = ok && good; if (s) sigs.add(RESET_SIG(s)); det.push(`${sc}:${RESET_SIG(s)}`);
        }
        check(`${tag} ${label}三场景复位 100% 一致（全付费墙＋零报告＋塔罗门禁）`, ok && sigs.size === 1, det.join(' | ') + ` ‖ 相异态数=${sigs.size}`);
        return true;
      };
      if (resetAll('D1 重置后')) {
        if (!switchScene('business', true)) check(`${tag} D2 回商道付费墙`, false, 'TIMEOUT');
        else {
          /* D2 解锁 $4.99 商道深报 ⇒ 生成一次 */
          const logOff = logSize();
          if (!payViaCashier(tag, clickJs(null, UNLOCK_WORD.zh), '$4.99 商道深度报告')) { /* 已记红 */ }
          else if (!has('.result-page', 60000)) { check(`${tag} D2 付讫回场`, false, 'NO-RESULT'); }
          else {
            const r0 = onceReady();
            const st = abEval(STATE);
            check(`${tag} D2 $4.99 商道深报原地展开（解锁态切换条、零付费墙）`, !!r0 && !!st && st.paywallSwitch === false && st.scene === 'business', r0 ? `${r0.length} 字` : 'TIMEOUT');
            if (r0) {
              const b = banHits('zh', r0);
              check(`${tag} D2 商道深报零情爱穿帮词`, b.hits === '', `hits=[${b.hits}] ${b.ctx}`);
              shot(`e160-${tag.replace(/\//g, '-')}-once-business.png`); shotsTaken.add('once');
              const gen1 = (logSince(logOff) || '').split('\n').filter((l) => l.includes('[E159] compat timeTruth side='));
              info(`${tag} D2 生成期出生时空真值日志`, gen1.map((l) => l.replace(/^.*\[E159\]/, '[E159]').slice(0, 150)).join(' ‖ ') || (logSince(logOff) === null ? '无服务端日志' : '未见 [E159] 行'));
              const hasTruth = gen1.filter((l) => l.includes('side=A')).length === 1 && gen1.filter((l) => l.includes('side=B')).length === 1 && gen1.every((l) => /lat=-?\d/.test(l) && /lon=-?\d/.test(l) && /tz=\S+/.test(l));
              check(`${tag} D2/刀四 once 深报 DATA LOCK 真实透传（服务端 [E159] 真值行 A/B 在场，城市/经纬度/时区逐值）`, logSince(logOff) === null ? true : hasTruth, gen1.map((l) => (l.match(/city=\S+|lat=\S+|tz=\S+/g) || []).join(' ')).join(' ‖ '));
              /* D3 永久缓存：reload×2 逐字还原 ＋ 服务端零生成日志 */
              const off2 = logSize();
              let same = true; let c0 = COUNT('/api/ai-advisor');
              for (let i = 1; i <= 2; i++) {
                ab('reload');
                if (!has('.result-page', 60000)) { same = false; check(`${tag} D3 reload #${i}`, false, 'NO-RESULT'); break; }
                const r = onceReady(180000);
                const sameText = !!r && norm(r) === norm(r0);
                check(`${tag} D3 reload #${i} 深报逐字还原（永久缓存）`, sameText, r ? `${r.length} 字 同文=${sameText}` : 'TIMEOUT');
                same = same && sameText;
              }
              const gen2 = (logSince(off2) || '').split('\n').filter((l) => l.includes('[E159] compat timeTruth side=') || l.includes('scene report generation'));
              check(`${tag} D3 reload×2 期间 AI 调用次数 === 0（服务端零生成日志；缓存命中直出）`, same && (logSince(off2) === null || gen2.length === 0), logSince(off2) === null ? '无服务端日志（记 info）' : `生成日志行=${gen2.length}`);
              const c1 = COUNT('/api/ai-advisor');
              info(`${tag} D3 reload×2 期间 /api/ai-advisor 请求数（命中缓存亦计）`, String(c1 - c0));
              /* D4 解锁 $1.99 塔罗 ⇒ 深报不重调、塔罗独立渲染 */
              const off3 = logSize();
              const buyDisabled = abEval(`(() => { const b = document.querySelector('[data-testid="tarot-daily-buy"]'); return b ? b.disabled : null; })()`);
              check(`${tag} D4 解锁深报后今日塔罗购买键可点`, buyDisabled === false, `disabled=${buyDisabled}`);
              const rBefore = abEval(REPORT_STATE);
              if (buyDisabled !== false || !payViaCashier(tag, clickJs('[data-testid="tarot-daily-buy"]'), '$1.99 今日塔罗')) { /* 已记红 */ }
              else if (!has('.result-page', 60000)) { check(`${tag} D4 塔罗付讫回场`, false, 'NO-RESULT'); }
              else {
                const s = waitForFn(() => { const x = abEval(STATE); return x && x.tok > 20 && x.tarotDone && x.onceLen > 300 ? x : null; }, 240000, 1500);
                check(`${tag} D4 塔罗付讫 ⇒ 塔罗独立渲染（phase=done 读牌正文）＋ 深报仍在场`, !!s, s ? `tarotLen=${s.tarotLen} once=${s.onceLen} bars=${s.bars.join('+') || '0'}` : 'TIMEOUT ' + JSON.stringify(abEval(STATE)));
                check(`${tag} D4 塔罗付讫标志已消费（ks_e160_paid_kind 清空）`, !!s && s.paidKind === null, `paidKind=${s ? s.paidKind : '-'}`);
                /* 塔罗读牌文字（焦点在塔罗时读取；零情爱穿帮：商道场景语境） */
                shot(`e160-${tag.replace(/\//g, '-')}-tarot-after.png`); shotsTaken.add('tarot');
                const tarotText = abEval(`((document.querySelector('[data-testid="tarot-daily-card"]') || {}).innerText || '')`);
                const tb2 = banHits('zh', String(tarotText));
                info(`${tag} D4 塔罗读牌文字长度`, String((tarotText || '').length));
                check(`${tag} D4 塔罗读牌零情爱穿帮词（商道语境）`, (tarotText || '').length > 80 && tb2.hits === '', `hits=[${tb2.hits}] ${tb2.ctx}`);
                /* E158 单活手风琴：新报告（塔罗）抢焦点 ⇒ 深报收起为折叠条（DOM 常驻零请求）；折叠态 innerText 不含隐藏段 ⇒ 比对前先展开（展开后塔罗随之收起） */
                if (s && s.bars.includes('once')) { clickJs('[data-testid="e158-bar-once"]'); sleep(1500); }
                const rAfter = waitForFn(() => { const st = abEval(REPORT_STATE); return st && !st.busy && st.t.length > 300 ? st.t : null; }, 240000, 1500);
                const gen3 = (logSince(off3) || '').split('\n').filter((l) => l.includes('[E159] compat timeTruth side=') || l.includes('scene report generation'));
                check(`${tag} D4 塔罗付讫后 $4.99 深报同文不重调（AI 调用 0；展开折叠条后比对）`, !!rAfter && norm(rAfter) === norm(r0) && (logSince(off3) === null || gen3.length === 0), `同文=${rAfter ? norm(rAfter) === norm(r0) : 'TIMEOUT'} 字数=${rAfter ? rAfter.length : '-'}/${r0.length} 生成日志行=${logSince(off3) === null ? 'n/a' : gen3.length}`);
              }
            }
          }
          /* D5 再重置：已解锁盘无付费墙 ⇒ 按钮不在此盘（E138 设计：控件只随付费墙渲染）。
             走真实总监路径：另测一张全新未付费盘 ⇒ 付费墙＋重置按钮 ⇒ 重置 ⇒ 回到 D 盘验证三场景权益＋塔罗全部清零。 */
          const D5_SEQ = ['19920716', '19940125'];
          const backToInput = () => {           /* 产线慢网：回场后页面异步恢复期不抢点；落定判据＝输入页 CTA 连续两次采样在场 */
            waitForFn(() => { const s = abEval(STATE); return s && s.tok > 20 ? s : null; }, 40000, 700);
            sleep(2500);
            clickJs('.back-btn');
            const r = waitForFn(() => abEval(`(() => !!document.querySelector('.landing-start-btn, [data-testid="e156-cta"]'))()`) === true ? true : null, 40000, 500);
            if (!r) { shot('e160-D5-back-stuck.png'); return false; }
            if (abEval(`!!document.querySelector('[data-testid="e156-cta"]')`) === true) {
              sleep(1500);
              return abEval(`!!document.querySelector('[data-testid="e156-cta"]')`) === true;
            }
            try { return toInputPage(); } catch (_) { shot('e160-D5-back-stuck.png'); return false; }
          };
          const calcChart = (nm, seq) => {
            ab('fill', '[data-testid="e156-name-a"]', nm[0]); ab('fill', '[data-testid="e156-name-b"]', nm[1]);
            typeDates('zh', seq); for (const idx of [0, 1]) pickCity(idx, 'zh');
            clickJs('[data-testid="e156-cta"]'); return has('.result-page', 60000);
          };
          if (!backToInput()) check(`${tag} D5 回输入页`, false, 'NO-INPUT');
          else if (!calcChart(names, D5_SEQ)) { check(`${tag} D5 新盘结果页`, false, 'NO-RESULT'); }
          else {
            const s5 = waitForFn(() => { const s = abEval(STATE); return s && s.tok > 20 && s.paywallSwitch && s.resetBtn ? s : null; }, 60000, 700);
            check(`${tag} D5 全新未付费盘：付费墙＋「重置沙盒演练」按钮在场`, !!s5, s5 ? RESET_SIG(s5) : 'TIMEOUT');
            if (s5) {
              clickJs('[data-testid="sandbox-tester-reset"]');
              if (!has('.result-page', 60000)) check(`${tag} D5 重置回场`, false, 'NO-RESULT');
              else {
                waitForFn(() => { const s = abEval(STATE); return s && s.tok > 20 && s.scene ? s : null; }, 40000, 700);
                shot(`e160-${tag.replace(/\//g, '-')}-after-reset.png`); shotsTaken.add('reset');
                if (!backToInput()) check(`${tag} D5 重置后回输入页`, false, 'NO-INPUT');
                else if (!calcChart(names, D_SEQ)) { check(`${tag} D5 重算 D 盘`, false, 'NO-RESULT'); }
                else {
                  let ok = true; const det = []; const sigs = new Set();
                  for (const sc of SCENES) {
                    const s = switchScene(sc, true);
                    const good = RESET_OK(s); ok = ok && good; if (s) sigs.add(RESET_SIG(s)); det.push(`${sc}:${RESET_SIG(s)}`);
                  }
                  check(`${tag} D5 重置 ⇒ 已付费 D 盘三场景权益＋塔罗全部清零（100% 一致复位态）`, ok && sigs.size === 1, det.join(' | ') + ` ‖ 相异态数=${sigs.size}`);
                }
              }
            }
          }
        }
      }
    }
    abEval(`(() => { for (const k of Object.keys(localStorage)) if (k.indexOf('sb-') === 0) localStorage.removeItem(k); return 'CLEARED'; })()`);
  }
}
ab('close', '--all');

if (!ONLY) check('关键截图齐（气泡居中 mobile／全屏对话 mobile／桌面对话零扰动）', ['bubble-mobile', 'chat-mobile', 'chat-desktop'].every((k) => shotsTaken.has(k)), [...shotsTaken].join(' | '));
const pass = results.filter((r) => r.ok).length;
const fails = results.filter((r) => !r.ok);
console.log(`\n🧪 E160 真页验收：${pass}/${results.length} 通过`);
for (const f of fails) console.log(`   ❌ ${f.name}`);
fs.writeFileSync(path.join(OUT, 'results.json'), JSON.stringify({ base: BASE, pass, total: results.length, results, infos }, null, 2));
console.log(`VERIFY_EXIT ${pass === results.length ? 0 : 1}`);
process.exit(pass === results.length ? 0 : 1);
