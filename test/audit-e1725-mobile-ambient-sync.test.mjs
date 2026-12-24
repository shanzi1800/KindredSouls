/**
 * ═══════════════════════════════════════════════════════════════════════════
 * 🌌 E172.5（主公军令 2026-12-23）：全端统一——移动端（< 768px）同步
 *   「输入页 → 加载页 → 报告页」清晰静音星空（双端同实例零闪黑 × iOS Safari 深度护栏）
 *   定向审计闸门（纯静态源码断言 + 登记处纯逻辑单测；零 DOM / 零网络 / 零 LLM / 零支付）
 *   ① 全端挂载：背景组件无视口门控；登记处（App 三处 / /wealth / /wealth/report）与视口无关
 *   ② iOS Safari 护栏：<video> 恒 muted + autoPlay + loop + playsInline + webkit-playsinline + controls=false + 禁画中画，音量归零
 *   ③ 全端基础层（无媒体查询）：背景 / 托底 fixed · inset 0 · 100% · 100dvh · z0 · pointer-events none；
 *      前景视图 z10；静态星空兜底层隐藏；移动端托底 ≤ rgba(8,8,16,.22)
 *   ④ 移动端毛玻璃档：输入表单卡 .72、报告正文与财富结论卡 .78、均 blur(12px)（含 -webkit-）+ 白 9% 描边；
 *      桌面端档（≥768px）原值逐条保留（零回归）
 *   ⑤ 前景 / 作用域 / 玻璃类名全端挂载（不得残留按视口门控的三元类名）
 *   ⑥ 链位自保：接入 test:fast 与 test:astro 末段（链段数 134 不新增）
 * ═══════════════════════════════════════════════════════════════════════════
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { ambientAcquire, ambientIsAnnounced } from '../web/src/lib/ambientActive.ts';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => readFileSync(path.join(ROOT, p), 'utf8');

const APP = read('web/src/App.tsx');
const WEALTH = read('web/src/pages/WealthPage.tsx');
const WEALTH_REPORT = read('web/src/pages/WealthReportPage.tsx');
const DATA_GRID = read('web/src/components/WealthDataGrid.tsx');
const BACKDROP = read('web/src/components/AmbientBackdrop.tsx');
const CELESTIAL = read('web/src/components/CelestialBackground.tsx');
const APP_CSS = read('web/src/App.css');
const PKG = JSON.parse(read('package.json'));

const count = (hay, needle) => hay.split(needle).length - 1;
const tick = () => new Promise((r) => setTimeout(r, 5));

const BASE_MARK = 'E172.5（主公军令 2026-12-23）：全端统一';
const baseAt = APP_CSS.indexOf(BASE_MARK);
const base = baseAt >= 0 ? APP_CSS.slice(baseAt, APP_CSS.indexOf('/* ═══ 🌌 E172（主公军令 2026-12-23）：缘分密码')) : '';
const desktop = baseAt >= 0 ? APP_CSS.slice(APP_CSS.indexOf('/* ═══ 🌌 E172（主公军令 2026-12-23）：缘分密码')) : '';
const rule = (src, sel) => {
  const m = new RegExp(`${sel.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s*\\{([^}]*)\\}`).exec(src);
  return m ? m[1] : '';
};

/* ═══════════ ① 全端挂载 ═══════════ */

test('E172.5-①-a 背景组件无视口门控：不引用桌面端判据、不返回 null；三参全开', () => {
  assert.ok(!BACKDROP.includes('useIsDesktopViewport'), '背景组件不得按视口门控');
  assert.ok(!/return null;/.test(BACKDROP), '背景组件不得在移动端返回 null');
  assert.ok(/E172_AMBIENT_PROPS = \{\s*\n\s*disableAudio: true,\s*\n\s*hideAudioControls: true,\s*\n\s*disableAdPlaylist: true,\s*\n\s*\} as const;/.test(BACKDROP), '三参必须全为 true');
  assert.ok(BACKDROP.includes('<CelestialBackground {...E172_AMBIENT_PROPS} />'), '须整体复用首页背景组件（视频 + Canvas 星辰层）');
  assert.equal(count(APP, 'useAmbientActivation('), 3, 'App.tsx 登记恰三处：表单形态 / 加载过渡页 / 缘分报告页（均与视口无关）');
  assert.ok(WEALTH.includes('useAmbientActivation(true);') && WEALTH_REPORT.includes('useAmbientActivation(true);'), '/wealth 与 /wealth/report 全程登记');
  for (const [name, src] of [['App.tsx', APP], ['WealthReportPage.tsx', WEALTH_REPORT], ['WealthDataGrid.tsx', DATA_GRID], ['AmbientBackdrop.tsx', BACKDROP]]) {
    assert.ok(!src.includes('useIsDesktopViewport'), `${name} 不得再按视口门控氛围层 / 前景类`);
  }
  assert.equal(count(WEALTH, 'useIsDesktopViewport();'), 1, '/wealth 仅保留 1 处视口判据（只用于桌面 / 移动玻璃底色分档）');
});

test('E172.5-①-b 回首页防双视频（登记处与视口无关）：全部注销后背景即卸载', async () => {
  assert.equal(ambientIsAnnounced(), false);
  const rels = [ambientAcquire(), ambientAcquire(), ambientAcquire()];
  assert.equal(ambientIsAnnounced(), true);
  rels.forEach((r) => r());
  await tick();
  assert.equal(ambientIsAnnounced(), false, '离开报告页 / 输入页回首页后必须卸载根层背景（不残留第二支视频）');
  assert.ok(!/if \(mode === 'landing'\) \{[\s\S]{0,900}?useAmbientActivation/.test(APP), '首页落地页不得登记');
});

/* ═══════════ ② iOS Safari 护栏 ═══════════ */

test('E172.5-②-a <video> 移动端护栏：双槽 muted + playsInline + webkit-playsinline + controls=false + 禁画中画；A 槽 autoPlay + loop（E172.6：video 恒静音，音乐走根层 <audio> 单例）', () => {
  assert.equal(count(CELESTIAL, 'muted={effectiveMuted}'), 2);
  assert.equal(count(CELESTIAL, 'playsInline'), 2);
  assert.equal(count(CELESTIAL, 'webkit-playsinline="true"'), 2, '须带 webkit-playsinline="true"（旧版 iOS Safari 行内播放）');
  assert.equal(count(CELESTIAL, 'controls={false}'), 2, '须显式 controls={false}');
  assert.equal(count(CELESTIAL, 'disablePictureInPicture'), 2);
  assert.equal(count(CELESTIAL, 'autoPlay'), 1);
  assert.equal(count(CELESTIAL, 'loop'), 2);
  for (const m of CELESTIAL.matchAll(/<video[\s\S]*?>/g)) {
    for (const attr of ['muted={effectiveMuted}', 'playsInline', 'webkit-playsinline="true"', 'controls={false}', 'disablePictureInPicture']) {
      assert.ok(m[0].includes(attr), `<video> 缺少「${attr}」`);
    }
  }
  assert.ok(CELESTIAL.includes('const vol = 0;'), 'E172.6：双槽 volume 恒归零（video 永不发声）');
  assert.ok(CELESTIAL.includes('const effectiveMuted = true;'), 'E172.6：<video> muted 恒 true（解除静音会拉起 iOS 系统播放器，严禁）');
  assert.equal(count(CELESTIAL, '<video'), 2, '恰两处 <video>（A / B 双槽）；E172.6 音乐走根层 <audio> 单例');
});

test('E172.5-②-b 低电量 / 自动播放受限兜底：视频 opacity 由 onCanPlay 就绪态驱动（未就绪不显示破块），Canvas 星辰层独立常驻', () => {
  assert.ok(/onCanPlay=\{\(\) => setReadyA\(true\)\}/.test(CELESTIAL), 'A 槽须在 canplay 后才淡入');
  assert.ok(/opacity: visible === 'a' && readyA \? 1 : 0,/.test(CELESTIAL), 'A 槽未就绪时须 opacity 0（不露破损黑块 / 系统播放图标）');
  assert.ok(/opacity: visible === 'b' && readyB \? 1 : 0,/.test(CELESTIAL), 'B 槽未就绪时须 opacity 0');
  assert.ok(/<canvas\s+ref=\{canvasRef\}\s+style=\{\{[\s\S]*?zIndex: 1,[\s\S]*?pointerEvents: 'none',/.test(CELESTIAL), 'Canvas 星辰层独立于视频就绪态常驻');
  assert.ok(CELESTIAL.includes('requestAnimationFrame(animate)'), '星辰粒子须由 rAF 持续驱动');
  assert.ok(CELESTIAL.includes("background: 'radial-gradient(ellipse at 20% 50%, #0F0E26 0%, #0A0914 50%, #0A0914 100%)'"), '视频缺失 / 受限时须有暗色兜底（不露白）');
});

/* ═══════════ ③ 全端基础层 ═══════════ */

test('E172.5-③-a 基础层存在于媒体查询之外；背景 fixed · inset 0 · 100% · 100dvh · z0 · pointer-events none · 零模糊零降亮', () => {
  assert.ok(baseAt >= 0 && base.length > 0, 'App.css 缺少 E172.5 全端基础层');
  assert.ok(!/\.ks-(ambient|foreground|static-stars-hidden|report)[^{]*\{[^}]*\}\s*@media/.test(base.split('@media (max-width: 767.98px)')[0]), '基础层规则不得包在媒体查询内');
  const bg = rule(base, '.ks-ambient-bg');
  for (const decl of ['display: block', 'position: fixed', 'inset: 0', 'width: 100%', 'height: 100%', 'min-height: 100dvh', 'z-index: 0', 'pointer-events: none', 'overflow: hidden', '-webkit-filter: none', 'filter: none', 'opacity: 1']) {
    assert.ok(bg.includes(decl), `.ks-ambient-bg 基础层缺少「${decl}」`);
  }
  assert.ok(!/blur\(|brightness\(|backdrop-filter/.test(bg), '背景容器不得模糊 / 降亮');
});

test('E172.5-③-b 中心轻托底：全端 fixed · z0 · pointer-events none；移动端档 ≤ rgba(8,8,16,.22)，45% 处完全透明', () => {
  const veil = rule(base, '.ks-ambient-veil');
  for (const decl of ['position: fixed', 'inset: 0', 'width: 100%', 'height: 100%', 'min-height: 100dvh', 'z-index: 0', 'pointer-events: none']) {
    assert.ok(veil.includes(decl), `.ks-ambient-veil 基础层缺少「${decl}」`);
  }
  assert.ok(veil.includes('ellipse 46% 46% at 50% 50%'), '托底椭圆须收窄（两侧星海 0 压暗）');
  const alphas = [...veil.matchAll(/rgba\(8, 8, 16, ([\d.]+)\)\s+(\d+)%/g)].map((x) => [Number(x[1]), Number(x[2])]);
  assert.ok(alphas.length >= 4 && alphas.every(([a]) => a <= 0.22), `移动端托底不高于 0.22；实得 ${JSON.stringify(alphas)}`);
  const clearAt = alphas.find(([, stop]) => stop >= 45);
  assert.ok(clearAt && clearAt[0] === 0, '距中心 45% 处须完全透明');
});

test('E172.5-③-c 前景视图全端起层 z10；静态星空兜底层全端隐藏；.app:has 兜底全端生效', () => {
  assert.ok(base.includes('.ks-foreground { position: relative; z-index: 10; }'), '.ks-foreground 全端 z10');
  assert.ok(base.includes('.ks-foreground-fixed { z-index: 10; }'), '.ks-foreground-fixed 全端 z10（只给层级不改定位）');
  assert.ok(base.includes('.ks-static-stars-hidden { display: none; }'), '静态星空兜底层须全端隐藏');
  assert.ok(base.includes('.app:has(> .ks-ambient-bg) > *:not(.ks-ambient-bg):not(.ks-ambient-veil) { z-index: 10; }'), '.app:has 兜底起层铁律须全端生效');
  assert.ok(base.includes('.page.result-page { z-index: 10; }'), '缘分报告页外层容器全端显式 z10');
  assert.ok(base.includes('z-index: 10 !important;'), '表单主容器全端抬升至 z10（内联 zIndex 1 不动）');
});

/* ═══════════ ④ 移动端毛玻璃档 + 桌面端档零回归 ═══════════ */

test('E172.5-④-a 移动端毛玻璃档：输入表单卡 .72 / 报告正文与财富结论卡 .78，均 blur(12px)（含 -webkit-）+ 白 9% 描边', () => {
  const scope = rule(base, '.ks-ambient-scope');
  assert.ok(scope.includes('--ks-card-glass: rgba(14, 13, 24, 0.72);'), '输入表单卡底色须为 .72');
  assert.ok(scope.includes('--ks-card-glass-blur: blur(12px);'), '输入表单卡毛玻璃须为 blur(12px)');
  assert.ok(scope.includes('--ks-card-glass-border: 1px solid rgba(255, 255, 255, 0.09);'), '输入表单卡描边须为白 9%');
  const wealthCard = rule(base, '.ks-ambient-scope .ks-e172-glass-card');
  assert.ok(wealthCard.includes('-webkit-backdrop-filter: blur(12px);') && wealthCard.includes('backdrop-filter: blur(12px);'), '财富输入卡须含 -webkit- 前缀的 blur(12px)');
  const panel = rule(base, '.ks-report-glass,\n.page.result-page');
  for (const decl of ['background: rgba(14, 13, 24, 0.78)', '-webkit-backdrop-filter: blur(12px)', 'backdrop-filter: blur(12px)', 'border: 1px solid rgba(255, 255, 255, 0.09)']) {
    assert.ok(panel.includes(decl), `报告正文长卷移动端档缺少「${decl}」`);
  }
  assert.ok(/\.ks-report-card \{[\s\S]*?background: rgba\(14, 13, 24, 0\.78\) !important;[\s\S]*?-webkit-backdrop-filter: blur\(12px\);[\s\S]*?backdrop-filter: blur\(12px\);/.test(base), '财富四张结论卡移动端档须为 .78 + blur(12px)');
  assert.ok(base.includes('.page.result-page .ks-detail-toggle { background: rgba(14, 13, 24, 0.78); }'), '缘分报告内模块卡移动端档须为 .78');
  assert.ok(WEALTH.includes("background: isDesktopViewport ? 'rgba(14, 13, 24, 0.76)' : 'rgba(14, 13, 24, 0.72)'"), '财富输入卡 JSX 底色须桌面 .76 / 移动 .72');
});

test('E172.5-④-b 桌面端档（≥768px）零回归：托底 .28、表单卡 .76、报告 .82、blur(14px) 原值保留', () => {
  const mediaAt = desktop.indexOf('@media (min-width: 768px) {');
  assert.ok(mediaAt >= 0, '桌面端档须包在 ≥768px 媒体查询内');
  const media = desktop.slice(mediaAt);
  const veil = rule(media, '.ks-ambient-veil');
  assert.ok(veil.includes('rgba(8, 8, 16, 0.28)') && veil.includes('rgba(8, 8, 16, 0) 45%'), '桌面端托底须保持 .28');
  assert.ok(rule(media, '.ks-ambient-scope').includes('--ks-card-glass: rgba(14, 13, 24, 0.76);'), '桌面端表单卡须保持 .76');
  assert.ok(rule(media, '.ks-ambient-scope').includes('--ks-card-glass-blur: blur(14px);'), '桌面端表单卡须保持 blur(14px)');
  const panel = rule(media, '.ks-report-glass,\n  .page.result-page') || rule(media, '.ks-report-glass,\n.page.result-page');
  assert.ok(panel.includes('rgba(14, 13, 24, 0.82)') && panel.includes('backdrop-filter: blur(14px);'), '桌面端报告面板须保持 .82 + blur(14px)');
  assert.ok(/\.ks-report-card \{[\s\S]*?background: rgba\(14, 13, 24, 0\.82\) !important;/.test(media), '桌面端财富结论卡须保持 .82');
});

/* ═══════════ ⑤ 类名全端挂载 ═══════════ */

test('E172.5-⑤ 前景 / 作用域 / 玻璃类名全端挂载；外层不透明底撤除', () => {
  assert.ok(APP.includes('<div className="ks-foreground-fixed" data-testid="ks-romance-form-shell"'), '缘分表单壳');
  assert.ok(APP.includes('className="ks-static-stars-hidden"'), '缘分表单静态星空层');
  assert.ok(APP.includes('className="ks-ambient-scope"'), '缘分表单作用域');
  assert.ok(APP.includes('className="page loading-page ks-ambient-scope ks-foreground"'), '缘分加载页');
  assert.ok(WEALTH.includes('className="ks-foreground"\n      data-testid="e168-wealth-form-shell"'), '/wealth 壳层');
  assert.ok(/@media \(max-width: 767\.98px\) \{\s*\.app > \.ks-foreground\[data-testid="e168-wealth-form-shell"\] \{ background: transparent !important; \}/.test(base), '/wealth 壳层移动端须透明透出星空');
  assert.ok(WEALTH_REPORT.includes("background: 'transparent',"), '财富报告主容器须透明');
  assert.ok(WEALTH_REPORT.includes('<div className="ks-report-glass" style={{'), '财富报告玻璃面板');
  assert.ok(DATA_GRID.includes('className="ks-report-card"'), '财富结论卡玻璃类');
  const gated = /className=\{isDesktopViewport \? '(ks-foreground|ks-static-stars-hidden|ks-ambient-scope|ks-foreground-fixed|ks-report-glass|ks-report-card|ks-e172-glass-card|page loading-page)/;
  for (const [name, src] of [['App.tsx', APP], ['WealthPage.tsx', WEALTH], ['WealthReportPage.tsx', WEALTH_REPORT], ['WealthDataGrid.tsx', DATA_GRID]]) {
    assert.ok(!gated.test(src), `${name} 不得残留按视口门控的前景 / 作用域 / 玻璃类名`);
  }
});

/* ═══════════ ⑥ 链位自保 ═══════════ */

test('E172.5-⑥ 链位自保：接入 test:fast 与 test:astro 末段；链段数仍为 134 不新增', () => {
  const SELF = 'audit-e1725-mobile-ambient-sync.test.mjs';
  const fast = String(PKG.scripts['test:fast']);
  assert.ok(fast.includes(SELF), 'E172.5 闸门未接入 test:fast（写好不接线 = 永不运行）');
  for (const dep of ['audit-e172-desktop-ambient-input.test.mjs', 'audit-e1722-decoding-loading-bg.test.mjs', 'audit-e1724-report-ambient-bg.test.mjs']) {
    assert.ok(fast.includes(dep), `E172 系列专项审计须同在快检链：${dep}`);
  }
  const segs = String(PKG.scripts['test:astro']).split('&&').map((x) => x.trim()).filter(Boolean);
  assert.equal(segs.length, 134, `链段数须保持 134；实得 ${segs.length}`);
  const iSelf = segs.findIndex((s) => s.includes(SELF));
  assert.ok(iSelf >= 0 && segs[iSelf].includes('audit-e1724-report-ambient-bg.test.mjs'), 'E172.5 须与 E172 系列审计同处末段');
  assert.equal(segs.findIndex((s) => s.includes('python3')), segs.length - 1, 'python 段须仍居链尾');
});
