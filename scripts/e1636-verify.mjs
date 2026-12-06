/**
 * scripts/e1636-verify.mjs —— 🏁 E163.6（主公军令 2026-12-06）【/result 付费墙被语种锁提示挤压成左右分栏 · Flexbox 排版热修】真页几何验收
 *   助手区沿 e1635-verify（agent-browser 封装 / 输入页助手）。全程匿名访问：不铸会话、不落库、不碰任何账号。
 *   覆盖：/result 三场景（情爱 romance / 商道 business / 挚友 friendship）＋ /wealth/report
 *         × 双视口（1440×900 desktop / 390×844 mobile）× 六语（zh/en/fr/es/th/vi）。
 *   几何断言（getBoundingClientRect＋getComputedStyle 真值）：
 *     G1 /result 付费墙栈容器 computed flex-direction === 'column'（根因闸：横向 flex 即红）
 *     G2 宽度对齐：付费墙主卡实渲染宽 ≥ 上方「切换坐标」容器宽 × 90%
 *     G3 满宽居中：主卡水平中心与「切换坐标」中心偏差 ≤ 1.5px（不偏左、右侧无大片空白）
 *     G4 垂直堆叠：语种锁提示 top ≥ 主卡 bottom（严禁左右并排）
 *     G5 提示居中落于主卡正下方：中心偏差 ≤ 1.5px 且横向完全落在主卡边界内
 *     G6 防断字：主 CTA 与信任条各项折行数受控（zh/en 桌面单行；长语种桌面 ≤2 行；手机 ≤3 行）＋ 元素自身零溢出
 *     G7 页面零横向溢出（scrollWidth ≤ clientWidth）
 *     G8 /wealth/report 同构参照：主卡在宿主内居中、提示在卡正下方居中、提示宽度 ≤ 主卡、字号 12px（/result 与之同源同值）
 *   运行：KS_BASE=http://127.0.0.1:4181 node scripts/e1636-verify.mjs
 *         KS_E1636_PHASE=before|after（截图子目录；默认 after）；KS_E1636_QUICK=1 ⇒ 六语但仅 romance＋wealth；
 *         KS_E1636_LANGS=zh,en,th 选语；KS_E1636_SCENES=romance,business,friendship 选场景
 *   探测式选择器：修复前构建无 e1636-* 标识 ⇒ 回退「提示条父容器／首子元素」，保证修复前同样可量可拍（闸门须红）。
 *   物证：dev-artifacts/e1636-paywall-layout/<phase>/{<视口>-<语>-<场景>.png, results.json}
 */
import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import fs from 'node:fs';

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PHASE = process.env.KS_E1636_PHASE === 'before' ? 'before' : 'after';
const OUT = path.join(REPO, 'dev-artifacts', 'e1636-paywall-layout', PHASE);
fs.mkdirSync(OUT, { recursive: true });
const AB_BIN = process.env.KS_AB_BIN || '/Users/apple/.workbuddy/binaries/node/workspace/node_modules/.bin';
const BASE = (process.env.KS_BASE || 'http://127.0.0.1:4181').replace(/\/$/, '');
const QUICK = process.env.KS_E1636_QUICK === '1';
const LANGS = (process.env.KS_E1636_LANGS || 'zh,en,fr,es,th,vi').split(',').map((s) => s.trim()).filter(Boolean);
const SCENES = (process.env.KS_E1636_SCENES || (QUICK ? 'romance' : 'romance,business,friendship')).split(',').map((s) => s.trim()).filter(Boolean);
const VIEWPORTS = [[1440, 900, 'desktop'], [390, 844, 'mobile']];
const LONG = new Set(['fr', 'es', 'th', 'vi']);

let AB_SESSION = `kse1636-${process.pid}-${Date.now().toString(36)}`;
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
const results = [];
const check = (name, ok, detail) => {
  results.push({ name, ok: !!ok, detail: detail === undefined ? '' : String(detail) });
  console.log(`${ok ? '✅' : '❌'} ${name}${detail !== undefined && detail !== '' ? ' — ' + detail : ''}`);
};
const info = (name, detail) => console.log(`ℹ️ ${name} — ${detail}`);
const q = (s) => JSON.stringify(s);

/* ── 输入页助手（沿 e1635-verify） ── */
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
  // 🔴 12-05 血训：前一折叠卡收起动画未完即点下一卡 ⇒ 卡「open 而 settled 恒 false」卡死 ⇒ 开卡前等前卡收起；卡死则合拢重点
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
const RESULT_STATE = `(() => { const q = (s) => document.querySelector(s); const cta = document.querySelector('[data-testid="e1636-paywall-cta"]') || (() => { const n = q('[data-testid="e1635-prepay-notice"]'); const st = n && n.parentElement; const c = st && st.children[0]; return c ? c.querySelector('button') : null; })(); return { resultPage: !!q('.result-page'), paywallSwitch: !!q('[data-testid="e159-scene-switch-paywall"]'), notice: !!q('[data-testid="e1635-prepay-notice"]'), busy: !!(cta && cta.disabled), lang: document.documentElement.lang }; })()`;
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
const settlePaywall = (ms = 60000) => waitForFn(() => { const s = abEval(RESULT_STATE); return s && s.resultPage && s.paywallSwitch === true && s.notice === true && s.busy === false ? s : null; }, ms, 600);

/* ── 几何探针（纯 ASCII 投递；非 ASCII 文案经 JSON 回读） ── */
const GEOM_HEAD = `(() => {
  const f = (n) => Math.round(n * 100) / 100;
  const R = (el) => { if (!el) return null; const b = el.getBoundingClientRect(); return { l: f(b.left), r: f(b.right), t: f(b.top), b: f(b.bottom), w: f(b.width), h: f(b.height), c: f((b.left + b.right) / 2) }; };
  const lines = (el) => { if (!el) return null; const rg = document.createRange(); rg.selectNodeContents(el); const rs = [...rg.getClientRects()].filter((x) => x.width > 0.5); return new Set(rs.map((x) => Math.round(x.top / 4))).size; };
  const fit = (el) => (el ? { lines: lines(el), sw: el.scrollWidth, cw: el.clientWidth } : null);
  const trustOf = (card, sel) => document.querySelector(sel) || [...(card ? card.querySelectorAll('div') : [])].filter((d) => d.children.length >= 3 && [...d.children].every((c) => (c.innerText || '').trim().length > 0 && (c.innerText || '').trim().length < 40)).pop() || null;
  const items = (el) => (el ? [...el.children].filter((x) => (x.innerText || '').trim() && !/^\\s*[·|•]\\s*$/.test(x.innerText || '')).map((x) => Object.assign({ t: (x.innerText || '').replace(/\\s+/g, ' ').trim() }, R(x), fit(x))) : []);
  const notice = document.querySelector('[data-testid="e1635-prepay-notice"]');
  const ncs = notice ? getComputedStyle(notice) : null;
  const out = { lang: document.documentElement.lang, url: location.href, iw: innerWidth,
    notice: R(notice), noticeTA: ncs ? ncs.textAlign : null, noticeFS: ncs ? ncs.fontSize : null,
    dSw: document.documentElement.scrollWidth, dCw: document.documentElement.clientWidth };
`;
const GEOM_RESULT = `${GEOM_HEAD}
  const stack = document.querySelector('[data-testid="e1636-paywall-stack"]') || (notice && notice.parentElement);
  const card = (stack && stack.children[0]) || null;
  const scs = stack ? getComputedStyle(stack) : null;
  const content = card && card.firstElementChild;
  const cta = document.querySelector('[data-testid="e1636-paywall-cta"]') || (card && card.querySelector('button')) || null;
  const trust = trustOf(card, '[data-testid="e1636-paywall-trust"]');
  return Object.assign(out, {
    page: 'result', scene: (new URLSearchParams(location.search).get('scene') || ''),
    display: scs ? scs.display : null, dir: scs ? scs.flexDirection : null, align: scs ? scs.alignItems : null,
    host: R(stack && stack.parentElement), card: R(card), switchBar: R(document.querySelector('[data-testid="e159-scene-switch-paywall"]')),
    cta: R(cta), ctaFit: fit(cta), trust: items(trust),
  });
})()`;
const GEOM_WEALTH = `${GEOM_HEAD}
  const hostEl = notice && notice.parentElement;
  const card = document.querySelector('[data-testid="e1636-wealth-paywall-card"]') || (() => { const root = notice && notice.previousElementSibling; const ov = root && root.children[1]; return ov ? ov.children[0] : null; })();
  const cta = (card && card.querySelector('button')) || null;
  const trust = trustOf(card, '[data-testid="e1636-wealth-paywall-trust"]');
  return Object.assign(out, {
    page: 'wealth', host: R(hostEl), card: R(card), cta: R(cta), ctaFit: fit(cta), trust: items(trust),
  });
})()`;
const inView = (sel) => abEval(`(() => { const n = document.querySelector('[data-testid="e1635-prepay-notice"]'); if (!n) return 'NO-NOTICE'; const st = n.parentElement; const host = st.parentElement || st; host.scrollIntoView({ block: 'center', inline: 'nearest' }); return 'SCROLLED'; })()`);

/* ── 判据 ── */
const near = (a, b, tol) => typeof a === 'number' && typeof b === 'number' && Math.abs(a - b) <= tol;
const fmt = (r) => (r ? `l${r.l} r${r.r} w${r.w} t${r.t} b${r.b}` : 'null');
/** 防断字：zh/en 桌面单行；长语种桌面 ≤2 行；手机 zh/en ≤2、长语种 ≤3；元素自身零溢出、各项横向落在主卡内 */
function wrapChecks(t, g, vname, ctaLines) {
  const long = LONG.has(g.lang);
  const ctaMax = vname === 'desktop' ? (long ? 2 : 1) : (long ? 3 : 2);
  const trustMax = vname === 'desktop' ? (long ? 2 : 1) : 2;
  const cf = g.ctaFit;
  check(`${t} 主 CTA 折行受控（≤${ctaLines ? ctaMax : '设计多行'} 行）＋自身零溢出`, !!cf && (!ctaLines || (cf.lines >= 1 && cf.lines <= ctaMax)) && cf.sw <= cf.cw + 1, cf ? `${cf.lines} 行 sw${cf.sw}/cw${cf.cw}` : 'NO-CTA');
  const card = g.card;
  const bad = g.trust.filter((x) => !(x.lines >= 1 && x.lines <= trustMax && x.sw <= x.cw + 1 && card && x.l >= card.l - 0.5 && x.r <= card.r + 0.5));
  check(`${t} 信任条 ${g.trust.length} 项折行受控（≤${trustMax} 行）＋零逐字折断＋落卡内`, g.trust.length >= 3 && bad.length === 0, `${g.trust.length} 项 [${g.trust.map((x) => x.lines).join('/')}] 行${bad.length ? ' 违规=' + q(bad.map((x) => x.t)) : ''}`);
}
function resultChecks(t, g, vname) {
  const c = g.card, n = g.notice, s = g.switchBar;
  check(`${t} G1 付费墙栈容器 flex-direction＝column（根因闸）`, g.dir === 'column', `display=${g.display} dir=${g.dir} align=${g.align}`);
  check(`${t} G2 主卡实渲染宽 ≥ 切换坐标容器 × 90%`, !!c && !!s && c.w >= s.w * 0.9, `card.w=${c && c.w} switch.w=${s && s.w}`);
  check(`${t} G3 主卡与切换坐标同中心（满宽居中，偏差 ≤1.5px）`, !!c && !!s && near(c.c, s.c, 1.5), `card.c=${c && c.c} switch.c=${s && s.c} Δl=${c && s ? +(c.l - s.l).toFixed(2) : '-'} Δr=${c && s ? +(c.r - s.r).toFixed(2) : '-'}`);
  check(`${t} G4 语种锁提示垂直堆叠于主卡正下方（top ≥ 卡 bottom）`, !!c && !!n && n.t >= c.b - 0.5, `card=[${fmt(c)}] notice=[${fmt(n)}]`);
  check(`${t} G5 提示居中且横向完全落在主卡边界内`, !!c && !!n && near(n.c, c.c, 1.5) && n.l >= c.l - 0.5 && n.r <= c.r + 0.5 && g.noticeTA === 'center', `Δc=${c && n ? +(n.c - c.c).toFixed(2) : '-'} textAlign=${g.noticeTA}`);
  wrapChecks(t, g, vname, true);
  check(`${t} G7 页面零横向溢出`, g.dSw <= g.dCw + 1, `scrollW=${g.dSw} clientW=${g.dCw}`);
}
function wealthChecks(t, g, vname) {
  const c = g.card, n = g.notice, h = g.host;
  check(`${t} 主卡在宿主内水平居中（偏差 ≤1.5px）且不溢出宿主`, !!c && !!h && near(c.c, h.c, 1.5) && c.w <= h.w + 1 && c.l >= h.l - 0.5 && c.r <= h.r + 0.5, `card=[${fmt(c)}] host=[${fmt(h)}]`);
  // 财富付费墙设计常量：遮罩层 padding 32px 20px ＋ 主卡 maxWidth 380 ⇒ 主卡宽＝min(宿主宽 − 40, 380)
  const designW = c && h ? Math.min(h.w - 40, 380) : 0;
  check(`${t} 主卡宽达设计满宽（＝min(宿主宽−40, 380)，±1.5px）`, !!c && !!h && near(c.w, designW, 1.5), `card.w=${c && c.w} 设计=${+designW.toFixed(2)} host.w=${h && h.w}`);
  check(`${t} 提示垂直堆叠于主卡正下方（top ≥ 卡 bottom）`, !!c && !!n && n.t >= c.b - 0.5, `card=[${fmt(c)}] notice=[${fmt(n)}]`);
  check(`${t} 提示居中且宽度 ≤ 宿主（块级铺满，参照页既有设计）`, !!c && !!h && !!n && near(n.c, c.c, 1.5) && n.w <= h.w + 1 && g.noticeTA === 'center', `Δc=${c && n ? +(n.c - c.c).toFixed(2) : '-'} notice.w=${n && n.w} card.w=${c && c.w}`);
  wrapChecks(t, g, vname, false);
  check(`${t} 页面零横向溢出`, g.dSw <= g.dCw + 1, `scrollW=${g.dSw} clientW=${g.dCw}`);
}

const _rt = Date.now();
const _dy = (base, yOff, mOff, dOff) => `${base + (yOff % 18)}${String(1 + (mOff % 12)).padStart(2, '0')}${String(1 + (dOff % 28)).padStart(2, '0')}`;
const SEQ = (process.env.KS_SEQ || `${_dy(1975, _rt, _rt >> 3, _rt >> 5)},${_dy(1988, (_rt >> 7), _rt >> 9, _rt >> 11)}`).split(',');
const NEW_BIRTH = 'birth=1988-08-08&time=09:30&birthLat=31.2304&birthLon=121.4737&birthTz=Asia/Shanghai';
const NAMES = (lang) => (lang === 'zh' ? ['山子', '北辰'] : lang === 'th' ? ['Mali', 'Somchai'] : ['Shanzi', 'North']);
console.log(`E163.6 几何验收 | BASE ${BASE} | PHASE ${PHASE} | LANGS ${LANGS.join(',')} | SCENES ${SCENES.join(',')} | SEQ ${SEQ.join(' × ')}`);

const geomLog = [];
const noticeFsRef = {};
try {
  for (const [vw, vh, vname] of VIEWPORTS) {
    ab('set', 'viewport', String(vw), String(vh));
    for (const lang of LANGS) {
      /* ── /result ── */
      ab('open', `${BASE}/?lang=${lang}`);
      waitForFn(() => abEval('!!document.body && document.body.innerText.length > 20'), 20000);
      abEval(`(() => { try { localStorage.clear(); sessionStorage.clear(); } catch (_) {} return 'CLEARED'; })()`);
      ab('open', `${BASE}/?lang=${lang}`);
      waitForFn(() => abEval('!!document.body && document.body.innerText.length > 20'), 20000);
      let ok = toResultPage(lang, NAMES(lang), SEQ);
      if (!ok) { ab('open', `${BASE}/?lang=${lang}`); waitForFn(() => abEval('!!document.body && document.body.innerText.length > 20'), 20000); ok = toResultPage(lang, NAMES(lang), SEQ); }
      if (!ok) { check(`${vname}/${lang} /result 结果页落定`, false, 'NO-RESULT'); shot(`${vname}-${lang}-NO-RESULT.png`); continue; }
      const first = settlePaywall(60000);
      if (!first) { check(`${vname}/${lang} /result 付费墙落定`, false, 'NO-PAYWALL ' + q(abEval(RESULT_STATE))); shot(`${vname}-${lang}-NO-PAYWALL.png`); continue; }
      for (const scene of SCENES) {
        const t = `${vname}/${lang} /result?scene=${scene}`;
        const pill = `[data-testid="e156-pills-paywall-${scene}"]`;
        if (abEval(`(() => { const p = document.querySelector(${q(pill)}); return p ? p.dataset.on === 'true' : null; })()`) !== true) {
          const sw = abEval(`(() => { const p = document.querySelector(${q(pill)}); if (!p) return 'NO-PILL'; p.click(); return 'CLICKED'; })()`);
          if (sw !== 'CLICKED') { check(`${t} 场景切换键在场`, false, String(sw)); continue; }
        }
        const st = waitForFn(() => { const s = abEval(RESULT_STATE); return s && s.paywallSwitch === true && s.notice === true && s.busy === false && abEval(`(() => { const p = document.querySelector(${q(pill)}); return p ? p.dataset.on === 'true' : false; })()`) === true ? s : null; }, 90000, 600);
        if (!st) { check(`${t} 场景付费墙落定`, false, q(abEval(RESULT_STATE))); shot(`${vname}-${lang}-${scene}-UNSETTLED.png`); continue; }
        inView();
        sleep(700);
        let g = null; try { g = abEval(GEOM_RESULT); } catch (_) { /* noop */ }
        if (!g || !g.card || !g.notice) { check(`${t} 几何可量（主卡＋提示条在场）`, false, 'NO-GEOM ' + q(g && { card: !!g.card, notice: !!g.notice })); continue; }
        geomLog.push({ vname, lang, scene, g });
        resultChecks(t, g, vname);
        shot(`${vname}-${lang}-${scene}.png`);
      }
      /* ── /wealth/report ── */
      ab('open', `${BASE}/wealth/report?${NEW_BIRTH}&lang=${lang}`);
      const wt = `${vname}/${lang} /wealth/report`;
      const wok = waitForFn(() => (abEval(GEOM_WEALTH)?.notice ? true : null), 45000, 600);
      if (!wok) { check(`${wt} 付费墙落定`, false, 'NO-PAYWALL'); shot(`${vname}-${lang}-wealth-NO-PAYWALL.png`); continue; }
      inView();
      sleep(700);
      let wg = null; try { wg = abEval(GEOM_WEALTH); } catch (_) { /* noop */ }
      if (!wg || !wg.card || !wg.notice) { check(`${wt} 几何可量（主卡＋提示条在场）`, false, 'NO-GEOM'); continue; }
      geomLog.push({ vname, lang, page: 'wealth', g: wg });
      noticeFsRef[`${vname}/${lang}`] = wg.noticeFS;
      wealthChecks(wt, wg, vname);
      shot(`${vname}-${lang}-wealth.png`);
      if (SCENES.includes('romance')) {
        const rg = geomLog.find((x) => x.vname === vname && x.lang === lang && x.scene === 'romance');
        check(`${vname}/${lang} G8 提示条字号 /result ＝ /wealth/report（同源 12px）`, !!rg && rg.g.noticeFS === wg.noticeFS && wg.noticeFS === '12px', `/result=${rg && rg.g.noticeFS} /wealth=${wg.noticeFS}`);
      }
    }
  }
} catch (e) {
  check('脚本异常中断', false, String(e && e.message).slice(0, 300));
} finally {
  try { ab('set', 'viewport', '1440', '900'); } catch (_) { /* noop */ }
  try { ab('close', '--all'); } catch (_) { /* noop */ }
}
const pass = results.filter((r) => r.ok).length;
const fail = results.length - pass;
fs.writeFileSync(path.join(OUT, 'results.json'), JSON.stringify({ phase: PHASE, base: BASE, langs: LANGS, scenes: SCENES, pass, fail, results, geom: geomLog }, null, 2));
console.log(`\n──── E163.6 几何验收【${PHASE}】 ${pass}/${results.length}${fail ? ` ❌ ${fail} 红` : ' ✅ 全绿'} ────`);
process.exit(fail ? 1 : 0);
