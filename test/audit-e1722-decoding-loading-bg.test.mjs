/**
 * ═══════════════════════════════════════════════════════════════════════════
 * 🌌 E172.2（主公军令 2026-12-23）：桌面端专属——缘分密码 & 财富密码「开始解码」加载过渡页
 *   统一清晰静音星空（移动端零改动）
 *   定向审计闸门（纯静态源码断言 + 登记处纯逻辑单测；零 DOM / 零网络 / 零 LLM / 零支付）
 *   ① 背景单实例提升到 App 根层：输入页与加载过渡页「登记」而非各自挂载（切换零闪黑、星辰不重置）
 *   ② 双模块加载过渡态覆盖：缘分 LoadingPage / 财富 /wealth/report 加载态
 *   ③ 严格三参静音 / 禁广告；无模糊、无降亮、两侧星海 0 压暗
 *   ④ 移动端零挂载（< 768px）：背景组件返回 null；加载过渡页类名与内联样式逐字保留
 *   ⑤ 报告落地后隔离卸载：登记只跟随加载态，报告阅读页 / 支付解锁页不登记
 *   ⑥ 登记处纯逻辑：引用计数 + 归零延迟一拍（同帧先注销后登记不触发卸载）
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
const WEALTH = read('web/src/pages/WealthPage.tsx');
const WEALTH_REPORT = read('web/src/pages/WealthReportPage.tsx');
const BACKDROP = read('web/src/components/AmbientBackdrop.tsx');
const STORE = read('web/src/lib/ambientActive.ts');
const APP_CSS = read('web/src/App.css');
const PKG = JSON.parse(read('package.json'));

const count = (hay, needle) => hay.split(needle).length - 1;
const tick = () => new Promise((r) => setTimeout(r, 5));

/* ═══════════ ① 背景单实例提升到 App 根层 ═══════════ */

test('E172.2-①-a App 根层唯一挂载点：由登记态驱动，且 DOM 序晚于各输入页（完整覆盖页面自带静态星空层）', () => {
  assert.equal(count(APP, '<AmbientBackdrop'), 1, 'App.tsx 须且仅须保留根层一处 AmbientBackdrop');
  assert.ok(APP.includes('{ambientActive && <AmbientBackdrop />}'), '根层背景须由 ambientActive 驱动');
  assert.ok(APP.includes('const ambientActive = useAmbientActive();'), 'App 根层须订阅登记态');
  assert.ok(APP.lastIndexOf('<AmbientBackdrop') > APP.indexOf('data-testid="ks-romance-form-shell"'), '根层氛围层须晚于输入页（DOM 序即绘制序）');
  for (const [name, src] of [['WealthPage.tsx', WEALTH], ['WealthReportPage.tsx', WEALTH_REPORT]]) {
    assert.ok(!src.includes('<AmbientBackdrop'), `${name} 不得各自挂载背景（卸载重建会导致切换瞬间闪黑）`);
  }
});

test('E172.2-①-b 缘分密码：输入态与加载态先后登记 ⇒ 切换时同一实例持续渲染', () => {
  assert.ok(APP.includes("useAmbientActivation(mode === 'compatibility');"), '缘分密码表单形态必须登记');
  const lp = APP.indexOf('function LoadingPage()');
  assert.ok(lp >= 0, '缺少 LoadingPage');
  const lpBlock = APP.slice(lp, lp + 700);
  assert.ok(/function LoadingPage\(\) \{[\s\S]{0,400}useAmbientActivation\(true\);/.test(lpBlock), '解码加载过渡页必须登记氛围背景');
  assert.equal(count(APP, 'useAmbientActivation('), 2, 'App.tsx 仅表单形态与加载过渡页两处登记（首页落地页 / 报告页不登记）');
});

/* ═══════════ ② 财富模块加载过渡态 ═══════════ */

test('E172.2-② 财富：/wealth 输入页与 /wealth/report 加载态登记；加载容器桌面透出星空并抬升至前景', () => {
  assert.ok(WEALTH.includes('useAmbientActivation(true);'), '/wealth 输入页必须登记');
  assert.ok(WEALTH_REPORT.includes('useAmbientActivation(loading);'), '/wealth/report 加载态必须登记（且只跟随 loading）');
  const m = /if \(loading\) \{[\s\S]*?background: isDesktopViewport \? 'transparent' : 'linear-gradient\(180deg, #080810 0%, #0D0D1A 100%\)',/.exec(WEALTH_REPORT);
  assert.ok(m, '加载容器须在桌面端去掉不透明深色底，移动端保留原渐变');
  assert.ok(/if \(loading\) \{[\s\S]{0,500}className=\{isDesktopViewport \? 'ks-ambient-scope' : undefined\}/.test(WEALTH_REPORT), '加载容器须在桌面端挂作用域类（z-index 10，位于背景与托底之上）');
});

/* ═══════════ ③ 静音 / 禁广告 / 清晰星海 ═══════════ */

test('E172.2-③ 加载过渡页沿用同一背景组件：三参全开、无模糊无降亮、两侧星海 0 压暗', () => {
  assert.ok(/E172_AMBIENT_PROPS = \{\s*\n\s*disableAudio: true,\s*\n\s*hideAudioControls: true,\s*\n\s*disableAdPlaylist: true,\s*\n\s*\} as const;/.test(BACKDROP), '三参必须全为 true（零音频、零广告轮播）');
  const media = APP_CSS.slice(APP_CSS.indexOf('@media (min-width: 768px) {', APP_CSS.indexOf('E172')));
  const bg = /\.ks-ambient-bg \{([\s\S]*?)\n  \}/.exec(media);
  assert.ok(bg && bg[1].includes('filter: none;') && bg[1].includes('opacity: 1;'), '背景容器须 filter: none + opacity: 1');
  assert.ok(!/blur\(|brightness\(/.test(bg[1]), '背景容器不得有任何模糊或降亮');
  const veil = /\.ks-ambient-veil \{([\s\S]*?)\n  \}/.exec(media);
  assert.ok(veil && veil[1].includes('rgba(8, 8, 16, 0.28)') && veil[1].includes('rgba(8, 8, 16, 0) 45%'), '仅允许极轻中心托底（≤ .28，45% 处全透明）');
  assert.ok(!/rgba\(10, 10, 18/.test(veil[1]), '不得恢复全屏黑幕');
});

/* ═══════════ ④ 移动端零挂载 ═══════════ */

test('E172.2-④ 移动端零改动：背景组件返回 null；两个加载过渡页的类名与内联样式移动端逐字保留', () => {
  assert.ok(/const isDesktop = useIsDesktopViewport\(\);\s*\n\s*if \(!isDesktop\) return null;/.test(BACKDROP), 'AmbientBackdrop 在移动端必须返回 null');
  assert.ok(APP.includes("className={isDesktopViewport ? 'page loading-page ks-ambient-scope' : 'page loading-page'}"), '缘分加载页移动端类名须逐字为 page loading-page');
  assert.ok(APP.includes('className="spinner"') && APP.includes('className="loading-text"'), '缘分加载页结构保持');
  assert.ok(WEALTH_REPORT.includes("'linear-gradient(180deg, #080810 0%, #0D0D1A 100%)'"), '财富加载页移动端原渐变底须保留');
  assert.ok(WEALTH_REPORT.includes("className={isDesktopViewport ? 'ks-ambient-scope' : undefined}\n        data-testid={isDesktopViewport ? 'e1722-wealth-loading' : undefined}"), '财富加载页作用域类与测试锚点须仅桌面挂载');
});

/* ═══════════ ⑤ 报告落地后隔离卸载 ═══════════ */

test('E172.2-⑤ 报告落地后严格隔离：登记只跟随加载态，报告阅读页 / 支付解锁页不登记', () => {
  assert.equal(count(WEALTH_REPORT, 'useAmbientActivation('), 1, '/wealth/report 仅允许加载态一处登记');
  assert.ok(!/function ResultPage[\s\S]*?useAmbientActivation/.test(APP), '缘分报告页不得登记氛围背景');
  assert.ok(!/function PaywallCard[\s\S]*?useAmbientActivation/.test(APP), '支付解锁卡片不得登记氛围背景');
  assert.ok(!read('web/src/components/WealthPaywall.tsx').includes('useAmbientActivation'), '财富付费墙不得登记氛围背景');
});

/* ═══════════ ⑥ 登记处纯逻辑 ═══════════ */

test('E172.2-⑥-a 引用计数：全部注销后延迟一拍才公布卸载', async () => {
  assert.equal(ambientIsAnnounced(), false, '初始不公布');
  const rel1 = ambientAcquire();
  const rel2 = ambientAcquire();
  assert.equal(ambientIsAnnounced(), true, '登记后立即公布');
  rel1();
  assert.equal(ambientIsAnnounced(), true, '仍有登记方 ⇒ 保持');
  rel2();
  assert.equal(ambientIsAnnounced(), true, '归零当拍不得立刻卸载');
  await tick();
  assert.equal(ambientIsAnnounced(), false, '下一拍确认无登记方 ⇒ 卸载');
});

test('E172.2-⑥-b 同帧先注销后登记：背景原地保留，不发生卸载重建', async () => {
  const rel = ambientAcquire();
  rel();
  const relAgain = ambientAcquire(); // 同一帧内新页面登记
  await tick();
  assert.equal(ambientIsAnnounced(), true, '延迟一拍内被重新登记 ⇒ 不公布卸载');
  relAgain();
  await tick();
  assert.equal(ambientIsAnnounced(), false);
});

test('E172.2-⑥-c 归零延迟必须存在（去掉即闪黑）', () => {
  assert.ok(/if \(count > 0 \|\| pendingRelease !== null\) return;\s*\n\s*pendingRelease = setTimeout\(/.test(STORE), '归零后须经 setTimeout 延迟一拍再公布卸载');
});

/* ═══════════ ⑦ 链位自保 ═══════════ */

test('E172.2-⑦ 链位自保：接入 test:fast 与 test:astro 末段；链段数仍为 134 不新增', () => {
  const SELF = 'audit-e1722-decoding-loading-bg.test.mjs';
  const fast = String(PKG.scripts['test:fast']);
  assert.ok(fast.includes(SELF), 'E172.2 闸门未接入 test:fast（写好不接线 = 永不运行）');
  assert.ok(fast.includes('audit-e172-desktop-ambient-input.test.mjs'), 'E172 专项审计须同步纳入快检链');
  const segs = String(PKG.scripts['test:astro']).split('&&').map((x) => x.trim()).filter(Boolean);
  assert.equal(segs.length, 134, `链段数须保持 134；实得 ${segs.length}`);
  const iSelf = segs.findIndex((s) => s.includes(SELF));
  assert.ok(iSelf >= 0 && segs[iSelf].includes('audit-e172-desktop-ambient-input.test.mjs'), 'E172.2 须与 E172 审计同处末段');
  assert.equal(segs.findIndex((s) => s.includes('python3')), segs.length - 1, 'python 段须仍居链尾');
});
