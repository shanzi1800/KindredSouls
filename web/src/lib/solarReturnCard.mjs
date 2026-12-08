// ☀️ E165（主公军令 2026-12-08）：太阳回归 · 年度黑金签卡 —— 纯前端离线导出
//   复用统一高定 Canvas「幸福坐标卡」母版基础件（1080×1920 = 9:16 @2x；金缮刻度框 / 衬线字体阶梯 /
//   wrapCardText 六语折行 / 防伪哈希）；深空丝绒黑金，高定留白。
//   要素：品牌水印 → 年度太阳回归标题 → 太阳徽记 → 本命太阳星座＋能量原型 → 一句流年定调语 →
//        底栏（卡片名 / 防伪哈希 / KindredSouls · kindredsouls.online）。
//   🔴 纯离线：零 fetch/XHR/远程图（Canvas 永不 Tainted）；泰语经 wrapCardText 字簇折行零裁切。

import { wrapCardText, chartHash } from './goldCardLayout.mjs';
import { RES_SIGNS } from './resonanceI18n.mjs';
import { HAPPINESS_CARD_WIDTH, HAPPINESS_CARD_HEIGHT, mulberry32, star, drawFrame, drawWrapped } from './happinessCard.mjs';

export const SOLAR_CARD_WIDTH = HAPPINESS_CARD_WIDTH; // 1080
export const SOLAR_CARD_HEIGHT = HAPPINESS_CARD_HEIGHT; // 1920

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

/** 十二星座能量原型（六语） */
export const SOLAR_ARCHETYPES = Object.freeze({
  Aries: ['点火者', 'The Igniter', 'L’étincelle', 'El encendedor', 'ผู้จุดไฟ', 'Kẻ khởi lửa'],
  Taurus: ['沉静的耕耘者', 'The Steady Cultivator', 'Le cultivateur tranquille', 'El cultivador sereno', 'ผู้บ่มเพาะสุขุม', 'Người canh tác điềm tĩnh'],
  Gemini: ['灵动的译者', 'The Nimble Translator', 'Le traducteur agile', 'El traductor ágil', 'ผู้แปลความหมาย', 'Người phiên dịch linh hoạt'],
  Cancer: ['温柔的守望者', 'The Tender Keeper', 'Le gardien tendre', 'El guardián tierno', 'ผู้พิทักษ์อ่อนโยน', 'Người giữ gìn dịu dàng'],
  Leo: ['心中的光源', 'The Inner Light', 'La lumière intérieure', 'La luz interior', 'แสงในใจ', 'Ngọn sáng trong tim'],
  Virgo: ['精微的炼金师', 'The Refined Alchemist', 'L’alchimiste précis', 'El alquimista preciso', 'นักแปรธาตุอันประณีต', 'Nhà giả kim tinh tế'],
  Libra: ['和弦的调音师', 'The Harmonic Tuner', 'L’accordeur d’harmonie', 'El afinador de armonía', 'ผู้ปรับสมดุลเสียง', 'Người điều hòa âm sắc'],
  Scorpio: ['深处的潜行者', 'The Deep Diver', 'Le plongeur des profondeurs', 'El buzo profundo', 'ผู้ดำดิ่งสู่เบื้องลึก', 'Người lặn sâu'],
  Sagittarius: ['远方的求索者', 'The Far Seeker', 'Le chercheur d’horizons', 'El buscador de horizontes', 'ผู้แสวงหาขอบฟ้า', 'Người tìm kiếm chân trời'],
  Capricorn: ['登顶的筑路者', 'The Summit Builder', 'Le bâtisseur de sommets', 'El constructor de cimas', 'ผู้สร้างเส้นทางสู่ยอดเขา', 'Người kiến tạo đỉnh cao'],
  Aquarius: ['未来的播种者', 'The Future Sower', 'Le semeur d’avenir', 'El sembrador de futuro', 'ผู้หว่านเมล็ดแห่งอนาคต', 'Người gieo mầm tương lai'],
  Pisces: ['梦境的摆渡人', 'The Dream Ferryman', 'Le passeur de rêves', 'El barquero de sueños', 'ผู้พายเรือข้ามความฝัน', 'Người chèo đò qua giấc mơ'],
});
const SIGN_KEYS = ['Aries', 'Taurus', 'Gemini', 'Cancer', 'Leo', 'Virgo', 'Libra', 'Scorpio', 'Sagittarius', 'Capricorn', 'Aquarius', 'Pisces'];

function thSegmenter() {
  try { return new Intl.Segmenter('th', { granularity: 'word' }); } catch (e) { return undefined; }
}

/** 太阳徽记：金线圆盘＋十二道光芒（纯矢量） */
function drawSun(ctx, cx, cy, r) {
  ctx.save();
  ctx.strokeStyle = GOLD;
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.beginPath(); ctx.arc(cx, cy, r * 0.46, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = CHAMPAGNE; ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.arc(cx, cy, r * 0.6, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = 'rgba(212,175,55,0.8)'; ctx.lineWidth = 3;
  for (let i = 0; i < 12; i += 1) {
    const a = (Math.PI * 2 * i) / 12 - Math.PI / 2;
    const long = i % 3 === 0;
    const r0 = r * 0.68, r1 = r * (long ? 1 : 0.86);
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0);
    ctx.lineTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1);
    ctx.stroke();
  }
  star(ctx, cx, cy, r * 0.2, r * 0.085, GOLD, true);
  ctx.restore();
}

/**
 * 绘制主入口。
 * @param {HTMLCanvasElement} canvas 1080×1920
 * @param {object} p {lang, title, sign(英文星座名), signLabel, archetype, line, cardTitle, brand, year}
 * @returns {{width:number, height:number, hash:string}}
 */
export function drawSolarReturnCard(canvas, p) {
  const W = SOLAR_CARD_WIDTH, H = SOLAR_CARD_HEIGHT;
  const lang = SERIF[p.lang] ? p.lang : 'en';
  canvas.width = W; canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('canvas2d_unavailable');

  const measure = (t, fs) => { ctx.font = `${fs}px ${SERIF[lang]}`; return ctx.measureText(t).width; };
  const wrap = (text, opts) => wrapCardText(String(text == null ? '' : text), lang, measure,
    Object.assign({ segmenter: lang === 'th' ? thSegmenter() : undefined, minFontSize: 24 }, opts));

  // ① 丝绒黑底＋确定性星尘
  const g = ctx.createRadialGradient(W / 2, H * 0.36, 80, W / 2, H * 0.5, H * 0.75);
  g.addColorStop(0, '#12101A'); g.addColorStop(0.55, '#0A090F'); g.addColorStop(1, '#05050A');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  const rnd = mulberry32(chartHash(`solar|${p.sign || ''}|${p.year || ''}|${p.line || ''}`));
  for (let k = 0; k < 240; k += 1) {
    const x = rnd() * W, y = rnd() * H, rr = rnd() * 1.6 + 0.3, a = rnd() * 0.5 + 0.08;
    ctx.fillStyle = `rgba(243,229,171,${a.toFixed(3)})`;
    ctx.beginPath(); ctx.arc(x, y, rr, 0, Math.PI * 2); ctx.fill();
  }
  drawFrame(ctx, W, H);

  const cx = W / 2;
  const safe = W - 2 * 150;

  // ② 品牌水印
  drawWrapped(ctx, ['KINDREDSOULS'], cx, 112, 30, `22px ${SERIF[lang]}`, MUTED);
  ctx.strokeStyle = 'rgba(212,175,55,0.5)'; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(cx - 120, 150); ctx.lineTo(cx + 120, 150); ctx.stroke();

  // ③ 年度太阳回归标题（≤2 行，自适应缩字）
  const title = wrap(p.title, { fontSize: 58, lineHeight: 70, maxLines: 2, maxWidth: safe });
  let y = drawWrapped(ctx, title.lines, cx, 196, title.lineHeight, `${title.fontSize}px ${SERIF[lang]}`, IVORY);
  if (p.year != null && p.year !== '') {
    drawWrapped(ctx, [String(p.year)], cx, y + 8, 40, `30px ${SERIF[lang]}`, MUTED);
  }

  // ④ 太阳徽记
  const sunY = 640;
  drawSun(ctx, cx, sunY, 150);

  // ⑤ 本命太阳星座＋能量原型
  const signName = (p.signLabel || '').trim() || '';
  if (signName) {
    const sn = wrap(signName, { fontSize: 52, lineHeight: 64, maxLines: 2, maxWidth: safe });
    drawWrapped(ctx, sn.lines, cx, sunY + 200, sn.lineHeight, `${sn.fontSize}px ${SERIF[lang]}`, CHAMPAGNE);
  }
  const ar = wrap(p.archetype, { fontSize: 30, lineHeight: 44, maxLines: 3, maxWidth: safe });
  drawWrapped(ctx, ar.lines, cx, sunY + 276, ar.lineHeight, `${ar.fontSize}px ${SERIF[lang]}`, MUTED);

  // ⑥ 底栏（发丝金线压顶；左列卡片名＋防伪哈希、右列品牌落款）
  const footTop = H - 300;
  ctx.strokeStyle = 'rgba(212,175,55,0.35)'; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(120, footTop); ctx.lineTo(W - 120, footTop); ctx.stroke();

  // ⑦ 流年定调语（自底栏上沿向上排版 ⇒ 永不撞底栏；≤5 行）
  const line = wrap(p.line, { fontSize: 40, lineHeight: 58, maxLines: 5, maxWidth: safe, minFontSize: 28 });
  const lineTop = footTop - 64 - line.lines.length * line.lineHeight;
  drawWrapped(ctx, line.lines, cx, lineTop, line.lineHeight, `${line.fontSize}px ${SERIF[lang]}`, IVORY);

  // ⑧ 底栏
  const hash = chartHash(`solar_return|${p.sign || ''}|${p.year || ''}|${p.line || ''}`);
  ctx.textBaseline = 'top';
  ctx.textAlign = 'left';
  ctx.font = `22px ${SERIF[lang]}`; ctx.fillStyle = MUTED;
  ctx.fillText(String(p.cardTitle || ''), 120, footTop + 38);
  ctx.font = `20px ${SERIF[lang]}`; ctx.fillStyle = 'rgba(243,229,171,0.5)';
  ctx.fillText('HASH · ' + hash, 120, footTop + 80);
  ctx.textAlign = 'right';
  ctx.font = `30px ${SERIF[lang]}`; ctx.fillStyle = CHAMPAGNE;
  ctx.fillText(String(p.brand || 'KindredSouls · kindredsouls.online'), W - 120, footTop + 48);
  ctx.textAlign = 'left';
  return { width: W, height: H, hash };
}

/** 本命太阳星座名（六语；英文星座名索引 RES_SIGNS） */
export function solarSignLabel(lang, signEn) {
  const idx = RES_SIGNS.en.indexOf(String(signEn || ''));
  const L = RES_SIGNS[lang] ? lang : 'en';
  return idx === -1 ? '' : RES_SIGNS[L][idx];
}
/** 能量原型（六语；未知星座 ⇒ 空串） */
export function solarArchetype(lang, signEn) {
  const row = SOLAR_ARCHETYPES[SIGN_KEYS.find((k) => k.toLowerCase() === String(signEn || '').toLowerCase()) || ''];
  const i = ['zh', 'en', 'fr', 'es', 'th', 'vi'].indexOf(lang);
  return row ? row[i === -1 ? 1 : i] : '';
}

/** 导出 PNG Blob（调用前须 `await document.fonts.ready`） */
export function solarReturnCardToBlob(p) {
  const canvas = document.createElement('canvas');
  drawSolarReturnCard(canvas, p);
  return new Promise((resolve, reject) => {
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('encode_failed'))), 'image/png');
  });
}

/** 导出并触发保存（桌面下载 / 移动端 Safari·Chrome 新标签打开长按保存） */
export async function exportSolarReturnCard(p) {
  if (typeof document !== 'undefined' && document.fonts && document.fonts.ready) {
    try { await document.fonts.ready; } catch { /* noop */ }
  }
  const blob = await solarReturnCardToBlob(p);
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `KindredSouls-SolarReturn-${p.year || ''}.png`;
  a.style.display = 'none';
  document.body.appendChild(a);
  let downloadErr = null;
  try { a.click(); } catch (e) { downloadErr = e; }
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 4000);
  return { blob, url, width: SOLAR_CARD_WIDTH, height: SOLAR_CARD_HEIGHT, downloadErr };
}
