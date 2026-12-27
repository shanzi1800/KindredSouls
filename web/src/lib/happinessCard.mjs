// 🤝 E155-刀三（主公军令 2026-11-25）：统一高定 Canvas「幸福坐标卡」
//   同一母版兼容四主题：romance / business / friendship / wealth_abundance。
//   规格：1080×1920（9:16 @2x）PNG；深空暗奢丝绒黑金＋金缮刻度＋动态主题徽标；
//   要素：顶部场景坐标标 → 双人/个人星历坐标印记 → 核心契合关键词 → 底部印刻金句
//        → 品牌水印 → 底栏（卡片名 / 防伪哈希 / 品牌网址）。
//   🔴 折行复用金卡引擎 wrapCardText（zh 逐字避头尾 / 空格语种按词 / 泰语 Intl.Segmenter
//      字簇折行）；金句块自底栏上沿向上排版 ⇒ 永不撞底栏。
//   🔴 纯离线：零 fetch/XHR/远程图（Canvas 永不 Tainted）。
// ✦ E158-刀三（主公军令 2026-11-26）：二维码绘制与其排版区整体退役（卡片底栏已印品牌网址
//   kindredsouls.online）⇒ 下半部重排：金句块放宽（safe 全宽、至多 5 行）锚于底栏上方，
//   品牌网址右下对齐铭刻；payload.qrUrl 字段保留（E156 payload 双向锁零扰动；不再入画）。

import { wrapCardText, chartHash } from './goldCardLayout.mjs';
import { RES_SIGNS } from './resonanceI18n.mjs';

export const HAPPINESS_CARD_WIDTH = 1080;
export const HAPPINESS_CARD_HEIGHT = 1920;

const GOLD = '#D4AF37';
const CHAMPAGNE = '#F3E5AB';
const IVORY = '#FAF4E4';
const MUTED = 'rgba(243,229,171,0.62)';

const SERIF = {
  zh: '"Noto Serif SC","Songti SC","STSong","SimSun",serif',
  en: '"Cinzel","Times New Roman",Georgia,serif',
  fr: '"Cinzel","Times New Roman",Georgia,serif',
  es: '"Cinzel","Times New Roman",Georgia,serif',
  th: '"Noto Serif Thai","Noto Sans Thai","Sukhumvit Set",serif',
  vi: '"Cinzel","Times New Roman",Georgia,serif',
};

export const HAPPINESS_THEMES = Object.freeze(['romance', 'business', 'friendship', 'wealth_abundance']);

// ✦ E165：以下基础件导出供「太阳回归黑金签卡」(solarReturnCard.mjs) 复用同一离线引擎母版
export function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function thSegmenter() {
  try { return new Intl.Segmenter('th', { granularity: 'word' }); } catch (e) { return undefined; }
}

/* ── 动态主题徽标（纯 Canvas 矢量线稿，金线勾边）── */
function drawEmblem(ctx, cx, cy, theme) {
  ctx.save();
  ctx.strokeStyle = GOLD;
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.shadowColor = 'rgba(212,175,55,0.45)';
  ctx.shadowBlur = 18;
  const r = 78;
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.stroke();
  ctx.lineWidth = 3;
  ctx.shadowBlur = 0;
  if (theme === 'romance') {
    // 两圆相交（面对面）＋ 交叠处一颗星
    ctx.beginPath(); ctx.arc(cx - 30, cy, 42, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.arc(cx + 30, cy, 42, 0, Math.PI * 2); ctx.stroke();
    star(ctx, cx, cy, 9, 4.2, GOLD, true);
  } else if (theme === 'business') {
    // 两条平行射线指向同一方位
    for (const dy of [-18, 18]) {
      ctx.beginPath(); ctx.moveTo(cx - 46, cy + dy); ctx.lineTo(cx + 40, cy + dy); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(cx + 22, cy + dy - 14); ctx.lineTo(cx + 40, cy + dy); ctx.lineTo(cx + 22, cy + dy + 14); ctx.stroke();
    }
    star(ctx, cx + 50, cy, 5, 2.2, CHAMPAGNE, true);
  } else if (theme === 'friendship') {
    // 两个相扣六边形（无需设防的旧识）
    for (const dx of [-22, 22]) {
      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const a = Math.PI / 6 + (Math.PI / 3) * i;
        const x = cx + dx + Math.cos(a) * 38, y = cy + Math.sin(a) * 38;
        if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.closePath(); ctx.stroke();
    }
  } else {
    // wealth_abundance：三道同心波纹向外舒展（财随善流）＋ 中心实心点
    for (const rr of [18, 34, 50]) {
      ctx.beginPath(); ctx.arc(cx, cy, rr, Math.PI * 0.15, Math.PI * 0.85); ctx.stroke();
      ctx.beginPath(); ctx.arc(cx, cy, rr, Math.PI * 1.15, Math.PI * 1.85); ctx.stroke();
    }
    ctx.fillStyle = CHAMPAGNE; ctx.beginPath(); ctx.arc(cx, cy, 6, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

export function star(ctx, cx, cy, ro, ri, color, fill) {
  ctx.save();
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const rr = i % 2 === 0 ? ro : ri;
    const a = -Math.PI / 2 + (Math.PI / 5) * i;
    const x = cx + Math.cos(a) * rr, y = cy + Math.sin(a) * rr;
    if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  ctx.closePath();
  if (fill) { ctx.fillStyle = color; ctx.fill(); } else { ctx.strokeStyle = color; ctx.lineWidth = 3; ctx.stroke(); }
  ctx.restore();
}

/* ── 金缮刻度（内外框之间的 72 道刻度；四角为长刻度）── */
export function drawFrame(ctx, W, H) {
  const o = 46, i = 66;
  ctx.strokeStyle = GOLD; ctx.lineWidth = 3;
  ctx.strokeRect(o, o, W - o * 2, H - o * 2);
  ctx.strokeStyle = CHAMPAGNE; ctx.lineWidth = 1.2;
  ctx.strokeRect(i, i, W - i * 2, H - i * 2);
  ctx.strokeStyle = 'rgba(212,175,55,0.55)';
  ctx.lineWidth = 1.5;
  const N = 72;
  for (let k = 0; k < N; k++) {
    const long = k % 18 === 0;
    const len = long ? 12 : 6;
    const t = k / N;
    ctx.beginPath();
    if (t < 0.25) { const x = o + (W - 2 * o) * (t / 0.25); ctx.moveTo(x, o); ctx.lineTo(x, o + len); }
    else if (t < 0.5) { const y = o + (H - 2 * o) * ((t - 0.25) / 0.25); ctx.moveTo(W - o, y); ctx.lineTo(W - o - len, y); }
    else if (t < 0.75) { const x = W - o - (W - 2 * o) * ((t - 0.5) / 0.25); ctx.moveTo(x, H - o); ctx.lineTo(x, H - o - len); }
    else { const y = H - o - (H - 2 * o) * ((t - 0.75) / 0.25); ctx.moveTo(o, y); ctx.lineTo(o + len, y); }
    ctx.stroke();
  }
}

function wrap(ctx, text, locale, opts) {
  const measure = (t, fs) => { ctx.font = `${fs}px ${SERIF[locale] || SERIF.en}`; return ctx.measureText(t).width; };
  return wrapCardText(String(text == null ? '' : text), locale, measure, Object.assign({ segmenter: locale === 'th' ? thSegmenter() : undefined, minFontSize: 20 }, opts));
}

export function drawWrapped(ctx, lines, x, y, lineHeight, font, color, align) {
  ctx.save();
  ctx.font = font; ctx.fillStyle = color; ctx.textAlign = align || 'center'; ctx.textBaseline = 'top';
  lines.forEach((ln, k) => ctx.fillText(ln, x, y + k * lineHeight));
  ctx.restore();
  return y + lines.length * lineHeight;
}

/* ═══ ✦ E179-刀四：藏品级排版基础件（零二维码；零「你 / 我 / TA」角色标签） ═══ */
const E179_BRAND_MARK = 'KINDRED SOULS';
const E179_GOLD_BRIGHT = '#F3D27A';
const E179_IVORY = '#EAE2D3';
const E179_MATRIX_W = 780, E179_COL_W = 356, E179_COL_GAP = 68;

/** 克制宽字距品牌标（逐字绘制，居中；不依赖 ctx.letterSpacing 兼容性） */
function drawSpacedText(ctx, text, cx, y, fontSize, color, spacing, font) {
  ctx.save();
  ctx.font = `${fontSize}px ${font}`; ctx.fillStyle = color;
  ctx.textAlign = 'left'; ctx.textBaseline = 'top';
  const chars = Array.from(String(text));
  const w = chars.reduce((a, c) => a + ctx.measureText(c).width, 0) + spacing * Math.max(0, chars.length - 1);
  let x = cx - w / 2;
  for (const c of chars) { ctx.fillText(c, x, y); x += ctx.measureText(c).width + spacing; }
  ctx.restore();
}

/** 44px 衬线 ☉ 星座名（克制发光） */
function drawGlowText(ctx, text, x, y, fontSize, font, color) {
  ctx.save();
  ctx.font = `${fontSize}px ${font}`; ctx.fillStyle = color;
  ctx.textAlign = 'center'; ctx.textBaseline = 'top';
  ctx.shadowColor = 'rgba(243,210,122,0.42)'; ctx.shadowBlur = 14;
  ctx.fillText(text, x, y);
  ctx.restore();
}

/** 六语角色占位词黑名单（payload 已不产生；Canvas 侧再加一道防线） */
const E179_ROLE_PLACEHOLDERS = new Set([
  '你', 'You', 'Vous', 'Tú', 'คุณ', 'Bạn',
  '我', 'Me', 'Moi', 'Yo', 'ฉัน', 'Tôi',
  'TA', 'Them', 'L’autre', "L'autre", 'La otra persona', 'เขา', 'Người ấy',
  'Partner', 'Partenaire', 'Pareja',
]);
function isRolePlaceholder(name) {
  return E179_ROLE_PLACEHOLDERS.has(String(name == null ? '' : name).trim());
}
/** 实名（空 / 占位词一律视为未填） */
function realName(x) {
  const n = x && typeof x.name === 'string' ? x.name.trim() : '';
  return n && !isRolePlaceholder(n) ? n : '';
}

/** 逐像素缩字号至 maxWidth 内（保单行零省略号、零与分值撞车） */
function fitFontSize(ctx, text, lang, base, min, maxWidth) {
  for (let fs = base; fs >= min; fs--) {
    ctx.font = `${fs}px ${SERIF[lang] || SERIF.en}`;
    if (ctx.measureText(String(text)).width <= maxWidth) return fs;
  }
  return min;
}

function pathRoundRect(ctx, x, y, w, h, r) {
  const rr = Math.min(r, h / 2, w / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.lineTo(x + w - rr, y); ctx.quadraticCurveTo(x + w, y, x + w, y + rr);
  ctx.lineTo(x + w, y + h - rr); ctx.quadraticCurveTo(x + w, y + h, x + w - rr, y + h);
  ctx.lineTo(x + rr, y + h); ctx.quadraticCurveTo(x, y + h, x, y + h - rr);
  ctx.lineTo(x, y + rr); ctx.quadraticCurveTo(x, y, x + rr, y);
  ctx.closePath();
}

/**
 * 2×2 烫金能量条矩阵：总宽 780（两列各 356／中缝 68），在「星历印记底边 → 金句顶边」
 * 区间内垂直居中；上排维度名＋右对齐分值，下排 6px 圆角能量条，最高分亮皇金＋微光星点。
 */
function drawMetricMatrix(ctx, p, lang, cx, availTop, availBottom) {
  const metrics = (Array.isArray(p.metrics) ? p.metrics : [])
    .filter((m) => m && typeof m.label === 'string' && Number.isFinite(Number(m.score)))
    .slice(0, 4);
  if (metrics.length < 4) return false;
  const labelH = 34, ruleH = 18, baseCell = 88, baseGap = 124;
  const avail = Math.max(120, availBottom - availTop);
  const base = labelH + ruleH + 2 * baseCell + baseGap;
  const k = Math.min(1, avail / base);
  const cellH = Math.max(46, Math.floor(baseCell * k));
  const rowGap = Math.max(48, Math.floor(baseGap * k));
  const totalH = labelH + ruleH + 2 * cellH + rowGap;
  const top = availTop + Math.max(0, (avail - totalH) / 2);
  const leftX = cx - E179_MATRIX_W / 2;
  const rightX = leftX + E179_COL_W + E179_COL_GAP;
  const maxScore = Math.max(...metrics.map((m) => Number(m.score)));
  // 矩阵标题（核心契合 / 财富磁场）＋极淡星轨隔线
  if (p.keywordsLabel) {
    const fs = fitFontSize(ctx, p.keywordsLabel, lang, 24, 20, E179_MATRIX_W);
    drawWrapped(ctx, [String(p.keywordsLabel)], cx, top, labelH, `${fs}px ${SERIF[lang]}`, MUTED);
  }
  const ry = top + labelH + ruleH / 2;
  ctx.save();
  ctx.strokeStyle = 'rgba(212,175,55,0.16)'; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(leftX + 60, ry); ctx.lineTo(cx - 34, ry); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(cx + 34, ry); ctx.lineTo(leftX + E179_MATRIX_W - 60, ry); ctx.stroke();
  star(ctx, cx, ry, 3, 1.4, 'rgba(212,175,55,0.45)', true);
  ctx.restore();
  for (let i = 0; i < 4; i++) {
    const m = metrics[i];
    const col = i % 2, row = Math.floor(i / 2);
    const x = col === 0 ? leftX : rightX;
    const y = top + labelH + ruleH + row * (cellH + rowGap);
    const score = Math.max(12, Math.min(100, Number(m.score)));
    const hot = Number(m.score) === maxScore;
    const tone = hot ? E179_GOLD_BRIGHT : E179_IVORY;
    // 分值（34px 衬线等宽数字，右对齐）
    ctx.save();
    ctx.font = `34px ${SERIF[lang]}`; ctx.fillStyle = tone;
    ctx.textAlign = 'right'; ctx.textBaseline = 'top';
    if (hot) { ctx.shadowColor = 'rgba(243,210,122,0.55)'; ctx.shadowBlur = 10; }
    ctx.fillText(String(Math.round(Number(m.score))), x + E179_COL_W, y);
    ctx.restore();
    // 维度名（28px 基准 → 最小 20px，单行零省略号、零与分值撞车）
    ctx.save();
    ctx.font = `34px ${SERIF[lang]}`;
    const scoreW = ctx.measureText('98').width;
    ctx.restore();
    const fs = fitFontSize(ctx, m.label, lang, 28, 20, E179_COL_W - scoreW - 22);
    ctx.save();
    ctx.font = `${fs}px ${SERIF[lang]}`; ctx.fillStyle = tone;
    ctx.textAlign = 'left'; ctx.textBaseline = 'top';
    if (hot) { ctx.shadowColor = 'rgba(243,210,122,0.45)'; ctx.shadowBlur = 8; }
    ctx.fillText(String(m.label), x, y + 2);
    ctx.restore();
    // 6px 圆角烫金能量条
    const by = y + Math.max(40, cellH - 18);
    ctx.save();
    ctx.fillStyle = 'rgba(212,175,55,0.16)';
    pathRoundRect(ctx, x, by, E179_COL_W, 6, 3); ctx.fill();
    const fillW = E179_COL_W * score / 100;
    const grad = ctx.createLinearGradient(x, by, x + E179_COL_W, by);
    grad.addColorStop(0, '#B88E38'); grad.addColorStop(1, '#F3D27A');
    ctx.fillStyle = grad;
    pathRoundRect(ctx, x, by, fillW, 6, 3); ctx.fill();
    if (hot) {
      ctx.shadowColor = 'rgba(243,210,122,0.85)'; ctx.shadowBlur = 12;
      ctx.fillStyle = E179_GOLD_BRIGHT;
      ctx.beginPath(); ctx.arc(x + fillW - 2, by + 3, 4, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }
  return true;
}

function signText(lang, person, t) {
  const sign = person && person.sunSign ? resSign(t, person.sunSign) : '';
  return sign;
}
// 字典取词（避免循环依赖：仅取星座名）
function resSign(t, signEn) {
  const idx = RES_SIGNS.en.indexOf(String(signEn || ''));
  const L = RES_SIGNS[t.lang] ? t.lang : 'zh';
  return idx === -1 ? '' : RES_SIGNS[L][idx];
}

/**
 * 绘制主入口。
 * @param {HTMLCanvasElement} canvas 1080×1920
 * @param {object} p {theme, lang, sceneTitle, sceneSub, self:{label,name,sunSign}, partner:{label,name,sunSign}|null,
 *                    keywordsLabel, keywords:[], quote, qrUrl, cardTitle, brand, degraded:boolean}（qrUrl：E158 起仅留档不入画）
 */
export function drawHappinessCard(canvas, p) {
  const W = HAPPINESS_CARD_WIDTH, H = HAPPINESS_CARD_HEIGHT;
  const lang = SERIF[p.lang] ? p.lang : 'en';
  const theme = HAPPINESS_THEMES.indexOf(p.theme) !== -1 ? p.theme : 'romance';
  canvas.width = W; canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('canvas2d_unavailable');

  // ① 丝绒黑底＋星尘
  const g = ctx.createRadialGradient(W / 2, H * 0.38, 80, W / 2, H * 0.5, H * 0.75);
  g.addColorStop(0, '#12101A'); g.addColorStop(0.55, '#0A090F'); g.addColorStop(1, '#05050A');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  const rnd = mulberry32(chartHash(`${p.sceneTitle}|${p.self && p.self.name}|${p.partner && p.partner.name}|${theme}`));
  for (let k = 0; k < 220; k++) {
    const x = rnd() * W, y = rnd() * H, rr = rnd() * 1.6 + 0.3, a = rnd() * 0.5 + 0.08;
    ctx.fillStyle = `rgba(243,229,171,${a.toFixed(3)})`;
    ctx.beginPath(); ctx.arc(x, y, rr, 0, Math.PI * 2); ctx.fill();
  }
  drawFrame(ctx, W, H);

  const cx = W / 2;
  const safe = W - 2 * 150;
  const t = { lang };

  // ② 顶部去重品牌标（✦ E179-刀四：KINDRED SOULS 宽字距；域名仅保留在右下角底栏，绝不加二维码）
  drawSpacedText(ctx, E179_BRAND_MARK, cx, 112, 22, MUTED, 6, SERIF.en);
  ctx.strokeStyle = 'rgba(212,175,55,0.5)'; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(cx - 120, 150); ctx.lineTo(cx + 120, 150); ctx.stroke();

  // ③ 场景坐标标（四卡统一主副标题层级：主标 58px / 副标 30px）
  const title = wrap(ctx, p.sceneTitle, lang, { fontSize: 58, lineHeight: 70, maxLines: 2, maxWidth: safe });
  let y = drawWrapped(ctx, title.lines, cx, 196, title.lineHeight, `${title.fontSize}px ${SERIF[lang]}`, IVORY);
  const sub = wrap(ctx, p.sceneSub, lang, { fontSize: 30, lineHeight: 44, maxLines: 3, maxWidth: safe });
  y = drawWrapped(ctx, sub.lines, cx, y + 14, sub.lineHeight, `${sub.fontSize}px ${SERIF[lang]}`, MUTED);

  // ④ 动态主题徽标
  const emblemCy = Math.max(y + 110, 560);
  drawEmblem(ctx, cx, emblemCy, theme);

  // ⑤ 星历坐标印记（✦ E179-刀四：彻底去除「你 / 我 / TA」角色与占位标签）
  const ey = emblemCy + 78 + 92;
  const self = p.self || {};
  const partner = p.partner || null;
  if (partner) {
    for (const [side, person] of [[-1, self], [1, partner]]) {
      const x = cx + side * 250;
      const nm = realName(person);
      const sg = signText(lang, person, t);
      if (nm) {
        const w = wrap(ctx, nm, lang, { fontSize: 40, lineHeight: 50, maxLines: 2, maxWidth: 380 });
        const ny = drawWrapped(ctx, w.lines, x, ey, w.lineHeight, `${w.fontSize}px ${SERIF[lang]}`, IVORY);
        if (sg) drawWrapped(ctx, [`☉ ${sg}`], x, ny + 6, 44, `34px ${SERIF[lang]}`, CHAMPAGNE);
      } else if (sg) {
        // 未填实名 ⇒ 该侧直接居中放大展示 ☉ 星座名（克制发光）
        drawGlowText(ctx, `☉ ${sg}`, x, ey + 10, 44, SERIF[lang], CHAMPAGNE);
      }
    }
    // 中间保留金色星标 ★
    drawWrapped(ctx, ['★'], cx, ey + 34, 44, `34px ${SERIF[lang]}`, GOLD);
  } else {
    const nm = realName(self);
    const sg = signText(lang, self, t);
    if (nm) {
      const w = wrap(ctx, nm, lang, { fontSize: 44, lineHeight: 56, maxLines: 2, maxWidth: 700 });
      const ny = drawWrapped(ctx, w.lines, cx, ey, w.lineHeight, `${w.fontSize}px ${SERIF[lang]}`, IVORY);
      if (sg) drawWrapped(ctx, [`☉ ${sg}`], cx, ny + 6, 48, `38px ${SERIF[lang]}`, CHAMPAGNE);
    } else if (sg) {
      drawGlowText(ctx, `☉ ${sg}`, cx, ey + 6, 44, SERIF[lang], CHAMPAGNE);
    }
  }

  // ⑥ 底栏发丝金线（✦ E158-刀三：二维码退役 ⇒ 左列卡片名＋防伪哈希、右列品牌网址）
  const footTop = H - 300;
  ctx.strokeStyle = 'rgba(212,175,55,0.35)'; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(120, footTop); ctx.lineTo(W - 120, footTop); ctx.stroke();

  // ⑦ 底部印刻金句（✦ E179-刀四：balanceLines 对称断行 ⇒ 零「方位。」/「在场。」孤字、零 ... 截断）
  const quote = wrap(ctx, p.quote, lang, { fontSize: 40, lineHeight: 58, maxLines: 5, maxWidth: safe, minFontSize: 28, balanceLines: true });
  const quoteTop = footTop - 64 - quote.lines.length * quote.lineHeight;
  drawWrapped(ctx, quote.lines, cx, quoteTop, quote.lineHeight, `${quote.fontSize}px ${SERIF[lang]}`, IVORY);

  // ⑧ 2×2 烫金能量条矩阵（填平中下部留白；星历印记底边 → 金句顶边垂直居中）
  const matrixDrawn = drawMetricMatrix(ctx, p, lang, cx, ey + 210, quoteTop - 24);
  if (!matrixDrawn) {
    // 旧版 payload 兜底（无 metrics 时沿用单行 · 拼接，绝不崩）
    const kws = Array.isArray(p.keywords) ? p.keywords.filter((k) => typeof k === 'string' && k.trim()).slice(0, 6) : [];
    if (kws.length > 0) {
      const kw = wrap(ctx, kws.join('  ·  '), lang, { fontSize: 34, lineHeight: 50, maxLines: 3, maxWidth: safe, minFontSize: 26 });
      const ky = Math.min(quoteTop - 44 - kw.lines.length * kw.lineHeight, ey + 250);
      drawWrapped(ctx, kw.lines, cx, ky, kw.lineHeight, `${kw.fontSize}px ${SERIF[lang]}`, CHAMPAGNE);
      if (p.keywordsLabel) drawWrapped(ctx, [String(p.keywordsLabel)], cx, ky - 46, 34, `22px ${SERIF[lang]}`, MUTED);
    }
  }

  // ⑨ 底栏（qrUrl 不再入画——品牌网址取 p.brand，右下对齐）
  const hash = chartHash(`${theme}|${p.sceneTitle}|${self.sunSign || ''}|${partner && partner.sunSign}|${p.qrUrl || ''}`);
  ctx.textBaseline = 'top';
  ctx.textAlign = 'left';
  ctx.font = `22px ${SERIF[lang]}`; ctx.fillStyle = MUTED;
  ctx.fillText(String(p.cardTitle || ''), 120, footTop + 38);
  ctx.font = `20px ${SERIF[lang]}`; ctx.fillStyle = 'rgba(243,229,171,0.5)';
  ctx.fillText('HASH · ' + hash, 120, footTop + 80);
  ctx.textAlign = 'right';
  ctx.font = `36px ${SERIF[lang]}`; ctx.fillStyle = CHAMPAGNE;
  ctx.fillText(String(p.brand || ''), W - 120, footTop + 46);
  ctx.textAlign = 'left';
  return { width: W, height: H, hash };
}

/** 导出 PNG Blob（调用前须 `await document.fonts.ready`） */
export function happinessCardToBlob(p) {
  const canvas = document.createElement('canvas');
  drawHappinessCard(canvas, p);
  return new Promise((resolve, reject) => {
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('encode_failed'))), 'image/png');
  });
}
