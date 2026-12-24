/**
 * ═══════════════════════════════════════════════════════════════════════════
 * 🌌 E172.2（主公军令 2026-12-23）：桌面端专属——缘分密码 & 财富密码「开始解码」加载过渡页
 *   统一清晰静音星空（移动端零改动）
 *   定向审计闸门（纯静态源码断言 + 登记处纯逻辑单测；零 DOM / 零网络 / 零 LLM / 零支付）
 *   ① 背景单实例提升到 App 根层：输入页与加载过渡页「登记」而非各自挂载（切换零闪黑、星辰不重置）
 *   ② 双模块加载过渡态覆盖：缘分 LoadingPage / 财富 /wealth/report 加载态
 *   ③ 严格三参静音 / 禁广告；无模糊、无降亮、两侧星海 0 压暗
 *   ④ 全端挂载（🌌 E172.5 反转旧「移动端零挂载」）：背景组件无视口门控；加载过渡页全端透出星空并挂前景类
 *   ⑤ 报告落地后保持同实例星空（🌌 E172.4 改写：两页报告页全程登记），离开报告页干净卸载、首页不残留双视频
 *   ⑥ 登记处纯逻辑：引用计数 + 归零延迟一拍（同帧先注销后登记不触发卸载）
 *   ⑦ 链位自保：接入 test:fast 与 test:astro 末段（链段数 134 不新增）
 *   ⑧ 🌌 E172.3（主公军令 2026-12-23）层级铁律防遮挡闸：根层背景永居底层 + 全部前景视图外层容器显式 z10
 *      （P0 事故：E172.2 上线后桌面端缘分密码输入页被星空背景整屏盖住——表单 DOM 在、命中在表单，但绘制序在背景之下）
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

test('E172.2-①-a App 根层唯一挂载点：由登记态驱动，且为 .app 首批子节点（E172.3：背景永居底层）', () => {
  assert.equal(count(APP, '<AmbientBackdrop'), 1, 'App.tsx 须且仅须保留根层一处 AmbientBackdrop');
  assert.ok(APP.includes('{ambientActive && <AmbientBackdrop />}'), '根层背景须由 ambientActive 驱动');
  assert.ok(APP.includes('const ambientActive = useAmbientActive();'), 'App 根层须订阅登记态');
  // DOM 序以 App 根组件 JSX 为准：背景须是 .app 的首批子节点，且早于任何页面组件挂载（E172.3 层级铁律：背景永居底层）
  const appOpen = APP.indexOf('<div className="app">');
  const bgAt = APP.lastIndexOf('{ambientActive && <AmbientBackdrop />}');
  assert.ok(appOpen >= 0 && bgAt > appOpen && bgAt < appOpen + 900, '根层氛围层须挂在 .app 开头（背景永居底层）');
  assert.ok(!/<(WealthPage|InputPage|LoadingPage|ResultPage|PolicyPage|WealthReportPage)\b/.test(APP.slice(appOpen, bgAt)), '根层氛围层之前不得挂载任何页面组件');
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
  // 🌌 E172.4：登记处扩至三处（表单形态 / 加载过渡页 / 缘分报告页）；首页落地页仍不登记（自带原生背景与音频）
  assert.equal(count(APP, 'useAmbientActivation('), 3, 'App.tsx 登记须且仅须三处：表单形态 / 加载过渡页 / 缘分报告页（首页落地页不登记）');
});

/* ═══════════ ② 财富模块加载过渡态 ═══════════ */

test('E172.2-② 财富：/wealth 输入页登记；/wealth/report 全程登记（🌌 E172.4：加载态 + 报告阅读态）；加载容器全端透出星空并抬升至前景', () => {
  assert.ok(WEALTH.includes('useAmbientActivation(true);'), '/wealth 输入页必须登记');
  assert.ok(WEALTH_REPORT.includes('useAmbientActivation(true);'), '/wealth/report 必须全程登记（E172.4：由加载态扩展至报告阅读态，同一实例零闪黑）');
  const m = /if \(loading\) \{[\s\S]*?background: 'transparent',/.exec(WEALTH_REPORT);
  assert.ok(m, '加载容器须去掉不透明深色底（E172.5：全端透出星空）');
  assert.ok(/if \(loading\) \{[\s\S]{0,500}className="ks-ambient-scope ks-foreground"\s*\n\s*data-testid="e1722-wealth-loading"/.test(WEALTH_REPORT), '加载容器须全端挂作用域类 + 前景类（z-index 10，位于背景与托底之上）');
});

/* ═══════════ ③ 静音 / 禁广告 / 清晰星海 ═══════════ */

test('E172.2-③ 加载过渡页沿用同一背景组件：三参全开（视频恒静音 · 广告隔离；背景音乐自 E172.6 起由根层音频单例承载）、无模糊无降亮、两侧星海 0 压暗', () => {
  assert.ok(/E172_AMBIENT_PROPS = \{\s*\n\s*disableAudio: true,\s*\n\s*hideAudioControls: true,\s*\n\s*disableAdPlaylist: true,\s*\n\s*\} as const;/.test(BACKDROP), '三参必须全为 true（视频零发声、零广告轮播；全局静音键与音乐见 audit-e1726）');
  const media = APP_CSS.slice(APP_CSS.indexOf('@media (min-width: 768px) {', APP_CSS.indexOf('E172')));
  const bg = /\.ks-ambient-bg \{([\s\S]*?)\n  \}/.exec(media);
  assert.ok(bg && bg[1].includes('filter: none;') && bg[1].includes('opacity: 1;'), '背景容器须 filter: none + opacity: 1');
  assert.ok(!/blur\(|brightness\(/.test(bg[1]), '背景容器不得有任何模糊或降亮');
  const veil = /\.ks-ambient-veil \{([\s\S]*?)\n  \}/.exec(media);
  assert.ok(veil && veil[1].includes('rgba(8, 8, 16, 0.28)') && veil[1].includes('rgba(8, 8, 16, 0) 45%'), '仅允许极轻中心托底（≤ .28，45% 处全透明）');
  assert.ok(!/rgba\(10, 10, 18/.test(veil[1]), '不得恢复全屏黑幕');
});

/* ═══════════ ④ 移动端零挂载 ═══════════ */

test('E172.2-④ 全端挂载（🌌 E172.5 反转旧「移动端零改动」）：背景组件无视口门控；两个加载过渡页全端挂前景 / 作用域类并透出星空', () => {
  assert.ok(!/return null;/.test(BACKDROP) && !BACKDROP.includes('useIsDesktopViewport'), 'AmbientBackdrop 不得在移动端返回 null（全端共用根层单实例）');
  assert.ok(APP.includes('className="page loading-page ks-ambient-scope ks-foreground"'), '缘分加载页须全端挂作用域类 + 前景类');
  assert.ok(APP.includes('className="spinner"') && APP.includes('className="loading-text"'), '缘分加载页结构保持');
  assert.ok(/if \(loading\) \{[\s\S]{0,400}background: 'transparent',/.test(WEALTH_REPORT), '财富加载页须全端透明透出星空（不得残留不透明渐变底）');
  assert.ok(WEALTH_REPORT.includes('data-testid="e1722-wealth-loading"'), '财富加载页测试锚点须全端挂载');
});

/* ═══════════ ⑤ 报告落地后隔离卸载 ═══════════ */

test('E172.2-⑤ 报告页保持同实例星空；离开报告页干净卸载、首页不残留双视频（🌌 E172.4 改写）', () => {
  assert.equal(count(WEALTH_REPORT, 'useAmbientActivation('), 1, '/wealth/report 仅允许组件级一处登记（全程有效）');
  const _rp = APP.indexOf('function ResultPage(');
  assert.ok(_rp >= 0 && APP.indexOf('useAmbientActivation(true);', _rp) < APP.indexOf('\n  return (', _rp), '缘分报告页必须登记氛围背景（输入页 → 加载页 → 报告页同一实例）');
  assert.ok(!/if \(mode === 'landing'\) \{[\s\S]{0,900}?useAmbientActivation/.test(APP), '首页落地页不得登记（自带原生背景与音频；两支视频绝不并存）');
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

/* ═══════════ ⑧ 🌌 E172.3 层级铁律：防遮挡硬闸 ═══════════ */

const E1723_MARK = 'E172.3（主公军令 2026-12-23）：层级铁律';
const e1723Start = APP_CSS.indexOf(E1723_MARK);
const e1723Block = e1723Start >= 0 ? APP_CSS.slice(e1723Start) : '';
const e1723Media = e1723Block.slice(e1723Block.indexOf('@media (min-width: 768px) {'));

test('E172.3-⑧-a 根层背景永居底层：.ks-ambient-bg / .ks-ambient-veil 均 fixed · inset 0 · z-index 0 · pointer-events none（🌌 E172.5：全端基础层 + 桌面端档）', () => {
  const e1725At = APP_CSS.indexOf('E172.5（主公军令 2026-12-23）：全端统一');
  const e1725Base = e1725At >= 0 ? APP_CSS.slice(e1725At, APP_CSS.indexOf('E172（主公军令 2026-12-23）：缘分密码')) : '';
  assert.ok(e1725Base.length > 0 && (e1725Base.match(/@media/g) || []).length === 1 && e1725Base.includes('@media (max-width: 767.98px)'), 'E172.5 基础层须存在于媒体查询之外（移动端同样永居底层）；仅允许 1 个 < 768px 的移动端覆写');
  for (const [name, sel] of [['背景容器', '.ks-ambient-bg'], ['中心托底', '.ks-ambient-veil']]) {
    // 展示态规则活在 E172 样式块（≥768px 媒体查询）内
    const media = APP_CSS.slice(APP_CSS.indexOf('@media (min-width: 768px) {', APP_CSS.indexOf('E172（主公军令 2026-12-23）')));
    const m = new RegExp(`${sel.replace('.', '\\.')} \\{([\\s\\S]*?)\\n  \\}`).exec(media);
    assert.ok(m, `缺少 ${name} 展示态规则`);
    for (const decl of ['position: fixed', 'inset: 0', 'z-index: 0', 'pointer-events: none']) {
      assert.ok(m[1].includes(decl), `${name} 缺少「${decl}」（背景一旦高于 z0 或拦截指针即会盖住 / 阻断前景）`);
    }
  }
  for (const [name, sel] of [['背景容器', '.ks-ambient-bg'], ['中心托底', '.ks-ambient-veil']]) {
    const m = new RegExp(`${sel.replace('.', '\\.')} \\{([\\s\\S]*?)\\n\\}`).exec(e1725Base);
    assert.ok(m, `E172.5 基础层缺少 ${name} 规则`);
    for (const decl of ['position: fixed', 'inset: 0', 'z-index: 0', 'pointer-events: none', 'width: 100%', 'height: 100%', 'min-height: 100dvh', ...(sel === '.ks-ambient-bg' ? ['overflow: hidden'] : [])]) {
      assert.ok(m[1].includes(decl), `基础层 ${name} 缺少「${decl}」`);
    }
    if (sel === '.ks-ambient-bg') assert.ok(m[1].includes('-webkit-filter: none;') && m[1].includes('filter: none;') && m[1].includes('opacity: 1;'), '背景容器须零模糊零降亮');
    assert.ok(!/blur\(|brightness\(/.test(m[1]), `${name} 不得有任何模糊或降亮`);
  }
  assert.ok(!/\.ks-ambient-bg,\s*\n\.ks-ambient-veil \{ display: none; \}/.test(APP_CSS), '不得残留「移动端默认隐藏氛围层」旧规则');
});

test('E172.3-⑧-b 前景视图统一起层：全部外层容器自身显式 z-index 10（fixed 容器只给层级不改定位）', () => {
  assert.ok(e1723Start >= 0, 'App.css 缺少 E172.3 层级铁律块');
  for (const decl of ['.ks-foreground { position: relative; z-index: 10; }', '.ks-foreground-fixed { z-index: 10; }', '.ks-static-stars-hidden { display: none; }']) {
    assert.ok(e1723Media.includes(decl), `E172.3 媒体查询内缺少规则「${decl}」`);
  }
  // 兜底铁律：背景挂载期间，.app 的每个直接子节点一律显式 z10（任何状态切换下前景都不可能被根层背景覆盖）
  assert.ok(e1723Media.includes('.app:has(> .ks-ambient-bg) > *:not(.ks-ambient-bg):not(.ks-ambient-veil) { z-index: 10; }'), '缺少 .app:has 兜底起层铁律');
  // 缘分输入页（P0 事故页）：fixed 壳自身 z10 + 静态星空兜底层隐藏（E172.5 全端）
  assert.ok(APP.includes('<div className="ks-foreground-fixed" data-testid="ks-romance-form-shell" style={{ position:'), '缘分表单壳须挂 .ks-foreground-fixed（事故页根治点，E172.5 全端）');
  assert.ok(APP.includes('<div className="ks-static-stars-hidden" style={{ position:'), '缘分表单壳内静态星空兜底层须全端隐藏（E172.5）');
  assert.ok(APP.includes('className="page loading-page ks-ambient-scope ks-foreground"'), '缘分加载页外层容器须挂 .ks-foreground');
  assert.ok(WEALTH.includes('className="ks-foreground"\n      data-testid="e168-wealth-form-shell"'), '/wealth 输入页壳层须挂 .ks-foreground');
  assert.ok(WEALTH.includes('<div className="ks-static-stars-hidden" style={{ position:'), '/wealth 静态星空兜底层须全端隐藏');
  assert.equal(count(WEALTH_REPORT, 'className="ks-foreground" style={{'), 3, '/wealth/report 加载态 / 两个错误态·主报告页外层容器均须挂 .ks-foreground');
  assert.ok(WEALTH_REPORT.includes('className="ks-ambient-scope ks-foreground"'), '财富加载页外层容器须挂 .ks-foreground');
});

test('E172.3-⑧-c 全端生效（🌌 E172.5 反转旧「移动端零侵入」）：前景起层 / 静态星空隐藏类名全端挂载，不得残留按视口门控的类名', () => {
  assert.equal(count(APP, 'className="ks-foreground-fixed"'), 1, 'ks-foreground-fixed 恰 1 处且全端挂载');
  assert.equal(count(APP, 'className="ks-static-stars-hidden"'), 1);
  for (const [name, src] of [['App.tsx', APP], ['WealthPage.tsx', WEALTH], ['WealthReportPage.tsx', WEALTH_REPORT]]) {
    assert.ok(!/className=\{isDesktopViewport \? '(ks-foreground|ks-static-stars-hidden|ks-ambient-scope|ks-foreground-fixed|ks-report-glass)/.test(src), `${name} 不得残留按视口门控的前景 / 作用域类名`);
  }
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
