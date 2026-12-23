/**
 * ═══════════════════════════════════════════════════════════════════════════
 * 🌌 E172.4（主公军令 2026-12-23）：桌面端专属——缘分密码 & 财富密码「报告页」同步清晰静音星空
 *   定向审计闸门（纯静态源码断言 + 登记处纯逻辑单测；零 DOM / 零网络 / 零 LLM / 零支付）
 *   ① 两页报告页桌面端登记根层星空（输入页 → 加载页 → 报告页同一实例）；首页落地页不登记（绝不并存两支视频）
 *   ② 报告页外层撤除全屏不透明底 + 静态兜底星空层（桌面端）；移动端原样
 *   ③ 正文长卷暗色磨砂玻璃面板（rgba(14,13,24,.82) + blur(14px) + 白 9% 描边），仅 ≥768px
 *   ④ 层级沿 E172.3 铁律：背景 / 托底 z0 永居底层，报告页外层容器显式 z10
 *   ⑤ 静音三参锁定不变（disableAudio / hideAudioControls / disableAdPlaylist）
 *   ⑥ 移动端零挂载：类名仅桌面挂载、CSS 仅活在断点内
 *   ⑦ 链位自保：接入 test:fast 与 test:astro 末段（链段数 134 不新增）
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
const WEALTH_REPORT = read('web/src/pages/WealthReportPage.tsx');
const DATA_GRID = read('web/src/components/WealthDataGrid.tsx');
const BACKDROP = read('web/src/components/AmbientBackdrop.tsx');
const APP_CSS = read('web/src/App.css');
const PKG = JSON.parse(read('package.json'));

const count = (hay, needle) => hay.split(needle).length - 1;
const tick = () => new Promise((r) => setTimeout(r, 5));

const E1724_MARK = 'E172.4（主公军令 2026-12-23）：报告页桌面端清晰静音星空';
const e1724Start = APP_CSS.indexOf(E1724_MARK);
const e1724Block = e1724Start >= 0 ? APP_CSS.slice(e1724Start) : '';
const e1724MediaAt = e1724Block.indexOf('@media (min-width: 768px) {');
const e1724PreMedia = e1724MediaAt >= 0 ? e1724Block.slice(0, e1724MediaAt).replace(/\/\*[\s\S]*?\*\//g, '') : '';
const e1724Media = e1724MediaAt >= 0 ? e1724Block.slice(e1724MediaAt) : '';

/* ═══════════ ① 两页报告页登记 ═══════════ */

test('E172.4-①-a 缘分报告页登记：输入页 → 解码加载页 → 报告页共用根层同一实例（含付费后深度解读生成加载态）', () => {
  const rp = APP.indexOf('function ResultPage(');
  assert.ok(rp >= 0, '缺少 ResultPage');
  const firstHook = APP.indexOf('useAmbientActivation(true);', rp); // ResultPage 入参签名很长，按首个 Hook 位置判定（须先于任何 return）
  assert.ok(firstHook >= 0 && firstHook < APP.indexOf('\n  return (', rp) && APP.slice(rp, firstHook).split('\n').length < 12, '缘分报告页必须在组件级全程登记（报告页内所有生成 / 解锁过渡态随之覆盖）');
  assert.equal(count(APP, 'useAmbientActivation('), 3, 'App.tsx 登记恰三处：表单形态 / 加载过渡页 / 缘分报告页');
});

test('E172.4-①-b 财富报告页登记：由加载态扩展至完整报告阅读态（/wealth 输入页 → 加载态 → 报告正文同一实例）', () => {
  assert.ok(WEALTH_REPORT.includes('useAmbientActivation(true);'), '/wealth/report 须全程登记');
  assert.ok(!WEALTH_REPORT.includes('useAmbientActivation(loading);'), '不得回退为仅加载态登记（否则报告正文瞬间卸载重建背景 = 闪黑 + 二次下载）');
});

test('E172.4-①-c 回首页防双视频护栏：首页落地页不登记；全部注销后背景即卸载', async () => {
  assert.ok(!/if \(mode === 'landing'\) \{[\s\S]{0,900}?useAmbientActivation/.test(APP), '首页落地页不得登记（自带原生背景 + 音频；两支背景视频绝不并存）');
  assert.equal(ambientIsAnnounced(), false, '初始不公布');
  const rels = [ambientAcquire(), ambientAcquire(), ambientAcquire()]; // 输入页 / 加载页 / 报告页
  assert.equal(ambientIsAnnounced(), true);
  rels.forEach((r) => r()); // 离开报告页回首页 ⇒ 同帧全部注销
  await tick();
  assert.equal(ambientIsAnnounced(), false, '全部注销后必须卸载背景（不残留第二支视频）');
});

/* ═══════════ ② 外层不透明底 / 静态兜底星空层 ═══════════ */

test('E172.4-② 财富报告页主容器：桌面端 transparent + 静态兜底星空层桌面隐藏；移动端原渐变与结构逐字保留', () => {
  assert.ok(WEALTH_REPORT.includes("background: isDesktopViewport ? 'transparent' : 'linear-gradient(180deg, #080810 0%, #0D0D1A 100%)'"), '财富报告页主容器桌面端须透明（撤除全屏不透明纯黑底）');
  assert.ok(WEALTH_REPORT.includes("<div className={isDesktopViewport ? 'ks-static-stars-hidden' : undefined} style={{\n        position: 'fixed',\n        inset: 0,"), '财富报告页静态兜底星空层须在桌面端隐藏');
  assert.ok(WEALTH_REPORT.includes("className={isDesktopViewport ? 'ks-foreground' : undefined} style={{\n      minHeight: '100vh',"), '财富报告页根容器须保持 E172.3 前景层级类');
  assert.ok(WEALTH_REPORT.includes("<div className={isDesktopViewport ? 'ks-report-glass' : undefined} style={{ position: 'relative', zIndex: 1, width: '100%', maxWidth: '420px', margin: '0 auto' }}>"), '财富报告正文长卷列须在桌面端挂毛玻璃面板类');
});

/* ═══════════ ③ 正文长卷毛玻璃 ═══════════ */

test('E172.4-③-a 玻璃面板：rgba(14,13,24,.82) + blur(14px)（含 -webkit-）+ 白 9% 描边，覆盖缘分报告页与财富报告长卷', () => {
  assert.ok(e1724Start >= 0, 'App.css 缺少 E172.4 样式块');
  const m = /\.ks-report-glass,\s*\n\s*\.page\.result-page \{([\s\S]*?)\n  \}/.exec(e1724Media);
  assert.ok(m, '缺少 .ks-report-glass / .page.result-page 玻璃面板规则');
  for (const decl of ['background: rgba(14, 13, 24, 0.82)', '-webkit-backdrop-filter: blur(14px)', 'backdrop-filter: blur(14px)', 'border: 1px solid rgba(255, 255, 255, 0.09)', 'border-radius: 22px']) {
    assert.ok(m[1].includes(decl), `玻璃面板缺少「${decl}」`);
  }
  assert.ok(/\.ks-report-card \{[\s\S]*?background: rgba\(14, 13, 24, 0\.82\) !important;[\s\S]*?backdrop-filter: blur\(14px\);/.test(e1724Media), '财富四张结论卡须覆写为磨砂玻璃');
  assert.ok(DATA_GRID.includes("className={isDesktopViewport ? 'ks-report-card' : undefined}"), 'WealthDataGrid 结论卡须仅在桌面端挂玻璃类');
  for (const sel of ['.page.result-page .dim-section', '.page.result-page .engine-card', '.page.result-page .ks-detail-toggle']) {
    assert.ok(e1724Media.includes(sel), `缺少模块卡遮盖度提升规则「${sel}」`);
  }
});

/* ═══════════ ④ 层级铁律 ═══════════ */

test('E172.4-④ 层级：背景 / 托底仍 z0 · pointer-events none 永居底层；缘分报告页外层容器显式 z10', () => {
  assert.ok(APP_CSS.includes('E172.3（主公军令 2026-12-23）：层级铁律'), 'E172.3 层级铁律块须保留');
  assert.ok(APP_CSS.includes('.app:has(> .ks-ambient-bg) > *:not(.ks-ambient-bg):not(.ks-ambient-veil) { z-index: 10; }'), 'E172.3 兜底起层铁律须保留');
  const media = APP_CSS.slice(APP_CSS.indexOf('@media (min-width: 768px) {', APP_CSS.indexOf('E172（主公军令 2026-12-23）')));
  for (const sel of ['.ks-ambient-bg', '.ks-ambient-veil']) {
    const m = new RegExp(`${sel.replace('.', '\\.')} \\{([\\s\\S]*?)\\n  \\}`).exec(media);
    assert.ok(m && m[1].includes('z-index: 0') && m[1].includes('pointer-events: none') && m[1].includes('position: fixed'), `${sel} 须 fixed · z0 · pointer-events none`);
  }
  assert.ok(e1724Media.includes('.page.result-page { z-index: 10; }'), '缘分报告页外层容器须显式 z-index 10（前景）');
  assert.ok(APP.includes('{ambientActive && <AmbientBackdrop />}'), '根层背景仍由 ambientActive 驱动');
});

/* ═══════════ ⑤ 静音 / 禁广告 ═══════════ */

test('E172.4-⑤ 背景画质与静音锁定不变：三参全开、无模糊无降亮、两侧星海 0 压暗', () => {
  assert.ok(/E172_AMBIENT_PROPS = \{\s*\n\s*disableAudio: true,\s*\n\s*hideAudioControls: true,\s*\n\s*disableAdPlaylist: true,\s*\n\s*\} as const;/.test(BACKDROP), '三参必须全为 true');
  assert.ok(BACKDROP.includes('<CelestialBackground {...E172_AMBIENT_PROPS} />'), '背景组件须整体复用首页组件');
  const media = APP_CSS.slice(APP_CSS.indexOf('@media (min-width: 768px) {', APP_CSS.indexOf('E172（主公军令 2026-12-23）')));
  const bg = /\.ks-ambient-bg \{([\s\S]*?)\n  \}/.exec(media);
  assert.ok(bg && bg[1].includes('filter: none;') && bg[1].includes('opacity: 1;') && !/blur\(|brightness\(/.test(bg[1]), '背景须 filter: none + opacity: 1');
  const veil = /\.ks-ambient-veil \{([\s\S]*?)\n  \}/.exec(media);
  assert.ok(veil && veil[1].includes('rgba(8, 8, 16, 0.28)') && veil[1].includes('rgba(8, 8, 16, 0) 45%'), '仅允许极轻中心托底');
});

/* ═══════════ ⑥ 移动端零挂载 ═══════════ */

test('E172.4-⑥ 移动端零侵入：E172.4 规则仅活在 ≥768px 断点内；类名仅桌面挂载', () => {
  assert.ok(e1724MediaAt >= 0, 'E172.4 样式块必须包在 ≥768px 媒体查询内');
  assert.ok(!/\{[^}]*\}/.test(e1724PreMedia), 'E172.4 不得在媒体查询之外写任何展示态规则');
  assert.equal(count(WEALTH_REPORT, "'ks-report-glass' : undefined"), 1);
  assert.equal(count(DATA_GRID, "'ks-report-card' : undefined"), 1);
  assert.ok(/const isDesktop = useIsDesktopViewport\(\);\s*\n\s*if \(!isDesktop\) return null;/.test(BACKDROP), 'AmbientBackdrop 在移动端必须返回 null');
});

/* ═══════════ ⑦ 链位自保 ═══════════ */

test('E172.4-⑦ 链位自保：接入 test:fast 与 test:astro 末段；链段数仍为 134 不新增', () => {
  const SELF = 'audit-e1724-report-ambient-bg.test.mjs';
  assert.ok(String(PKG.scripts['test:fast']).includes(SELF), 'E172.4 闸门未接入 test:fast（写好不接线 = 永不运行）');
  const segs = String(PKG.scripts['test:astro']).split('&&').map((x) => x.trim()).filter(Boolean);
  assert.equal(segs.length, 134, `链段数须保持 134；实得 ${segs.length}`);
  const iSelf = segs.findIndex((s) => s.includes(SELF));
  assert.ok(iSelf >= 0 && segs[iSelf].includes('audit-e1722-decoding-loading-bg.test.mjs') && segs[iSelf].includes('audit-e172-desktop-ambient-input.test.mjs'), 'E172.4 须与 E172 / E172.2 审计同处末段');
});
