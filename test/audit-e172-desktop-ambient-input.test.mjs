/**
 * ═══════════════════════════════════════════════════════════════════════════
 * 🌌 E172（主公军令 2026-12-23）：桌面端专属——缘分密码 & 财富密码输入页复用首页静音氛围背景
 *   定向审计闸门（纯静态源码断言 + 纯逻辑单测；零 DOM / 零网络 / 零 LLM / 零支付）
 *   ① 背景组件显式控制参数（disableAudio / hideAudioControls / disableAdPlaylist）与绝对静音
 *   ② 首页无参调用逐字不变（默认态零回归）
 *   ③ AmbientBackdrop 全端挂载（🌌 E172.5：解除 < 768px 视口门控，移动端与桌面端共用根层同一实例）
 *   ④ CSS 全端基础层 + 桌面端档（🌌 E172.5 反转：原「移动端默认隐藏」已撤除）+ 层序 + 极轻中心托底 + 毛玻璃令牌
 *      （🌌 E172.1 主公军令 2026-12-23：撤除 blur / 降亮 / 全屏黑幕，背景画质与首页 1:1；星辰层来源锁定）
 *   ⑤ 两输入页接线（缘分密码表单 / /wealth）：背景层 + 表单容器 z10 + 毛玻璃（🌌 E172.5：全端挂载，桌面 .76 / 移动 .72）
 *      （🌌 E172.2：背景自各页面内部提升到 App 根层单实例挂载，输入页改为登记；加载过渡页断言见 audit-e1722）
 *   ⑥ 氛围锁定纯逻辑（ambientOnlyQueue）：story / ad 永久剔除
 *   ⑦ 链位自保：本闸门入编 test:astro（e40-compat 恒 len-2；链段数不增）
 * ═══════════════════════════════════════════════════════════════════════════
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { ambientOnlyQueue, BG_VIDEOS } from '../web/src/lib/bgQueue.ts';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => readFileSync(path.join(ROOT, p), 'utf8');

const CELESTIAL = read('web/src/components/CelestialBackground.tsx');
const BACKDROP = read('web/src/components/AmbientBackdrop.tsx');
const HOOK = read('web/src/hooks/useIsDesktopViewport.ts');
const APP_CSS = read('web/src/App.css');
const APP = read('web/src/App.tsx');
const WEALTH = read('web/src/pages/WealthPage.tsx');
const PKG = JSON.parse(read('package.json'));

const count = (hay, needle) => hay.split(needle).length - 1;

/* ═══════════ ① 背景组件控制参数与绝对静音 ═══════════ */

test('E172-①-a 显式控制参数：三参可选且默认 false（disableAudio / hideAudioControls / disableAdPlaylist）', () => {
  for (const p of ['disableAudio', 'hideAudioControls', 'disableAdPlaylist']) {
    assert.ok(CELESTIAL.includes(`${p}?: boolean;`), `CelestialBackgroundProps 缺少可选参数 ${p}`);
    assert.ok(CELESTIAL.includes(`${p} = false`), `参数 ${p} 默认值须为 false`);
  }
});

test('E172-①-b 绝对静音：不注册解除静音监听、双槽音量归零、<video> 恒 muted（🔊 E172.6：全站 video 恒静音，背景音乐归根层音频单例）', () => {
  assert.ok(!/setIsMuted|isMuted\b|const unmute = /.test(CELESTIAL), '组件内不得残留任何解除静音 / 静音切换逻辑（音频已归 lib/ambientAudio.ts 单例）');
  assert.ok(CELESTIAL.includes('const vol = 0;'), 'E172.6：双槽 volume 恒归零（与传参无关）');
  assert.ok(CELESTIAL.includes('const effectiveMuted = true;'), 'E172.6：<video> muted 恒 true（与传参无关）');
  assert.equal(count(CELESTIAL, 'muted={effectiveMuted}'), 2, 'A / B 双槽都必须绑定 effectiveMuted');
  assert.equal(count(CELESTIAL, 'autoPlay'), 1, 'A 槽 autoPlay 保持（强制 muted autoPlay loop playsInline）');
});

test('E172-①-c 音频开关：视频层无点击切换、pointer-events: none（零音量/静音按钮——全局静音键由根层单例提供，见 E172.6）', () => {
  assert.ok(CELESTIAL.includes('const noAudioControls = true;'), 'E172.6：视频层恒不接管点击（noAudioControls 恒 true）');
  assert.ok(!/onClick=/.test(CELESTIAL), 'E172.6：视频不得再有点击切换静音（全局静音键由根层单例提供）');
  assert.equal(count(CELESTIAL, '<video'), 2, '恰两处 <video>（A / B 双槽），不得新增任何媒体元素');
  assert.equal(count(CELESTIAL, "pointerEvents: noAudioControls ? 'none' :"), 2, '双槽 pointer-events 必须受控');
  assert.ok(!/<(button|audio)[\s\S]{0,200}(mute|volume)/i.test(CELESTIAL), '组件内不得渲染任何音量/静音按钮或 <audio>');
});

test('E172-①-d 广告解耦：disableAdPlaylist ⇒ 不拉取 bg-queue.json 且队列锁定 ambient', () => {
  assert.ok(/useEffect\(\(\) => \{\s*\n\s*if \(disableAdPlaylist\) return;\s*\n\s*let alive = true;/.test(CELESTIAL), 'disableAdPlaylist 必须在 fetch 前直接 return');
  assert.ok(CELESTIAL.includes('const baseQueue = disableAdPlaylist ? ambientOnlyQueue(BG_VIDEOS) : BG_VIDEOS;'), '基座队列必须经 ambientOnlyQueue 锁定');
  assert.ok(CELESTIAL.includes("from '../lib/bgQueue';") && CELESTIAL.includes('ambientOnlyQueue,'), '必须引入 ambientOnlyQueue');
});

/* ═══════════ ② 首页无参调用零回归 ═══════════ */

test('E172-② 首页落地页仍为无参 <CelestialBackground />（广告位逻辑不变；音频自 E172.6 起归根层单例）', () => {
  assert.equal(count(APP, '<CelestialBackground'), 1, 'App.tsx 仅首页落地页挂载一次 CelestialBackground');
  assert.ok(APP.includes('<CelestialBackground />'), '首页必须保持无参调用');
  assert.ok(APP.includes("import CelestialBackground from './components/CelestialBackground';"), '首页引入保持');
  assert.ok(!APP.includes('<CelestialBackground disableAudio'), '首页不得带 disableAudio');
  // 🔊 E172.6：背景音乐 = App 根层音频单例（lib/ambientAudio.ts），首页落地页自身零音频元素
  assert.equal(count(APP, '<audio'), 0, '首页落地页不得出现 <audio>（音乐由根层单例承载）');
});

/* ═══════════ ③ AmbientBackdrop 移动端条件渲染 ═══════════ */

test('E172-③-a 断点同源：Hook 媒体查询为 (min-width: 768px)，与 CSS 断点一致', () => {
  assert.ok(HOOK.includes("export const DESKTOP_MEDIA_QUERY = '(min-width: 768px)';"), 'Hook 断点必须为 min-width: 768px');
  assert.ok(HOOK.includes('useSyncExternalStore('), '须以 useSyncExternalStore 订阅（首帧取真值、跨断点同步）');
});

test('E172-③-b AmbientBackdrop：全端挂载，无任何视口门控（🌌 E172.5 反转旧「移动端返回 null」断言）', () => {
  assert.ok(!BACKDROP.includes('useIsDesktopViewport'), '背景组件不得再引用桌面端判据（移动端同样挂载根层星空）');
  assert.ok(!/return null;/.test(BACKDROP), '背景组件不得在移动端返回 null');
  assert.ok(!APP.includes('useIsDesktopViewport'), 'App.tsx 不得再按视口门控氛围层 / 前景类名');
});

test('E172-③-c AmbientBackdrop：三参全开（严格静音 + 广告解耦）', () => {
  assert.ok(/E172_AMBIENT_PROPS = \{\s*\n\s*disableAudio: true,\s*\n\s*hideAudioControls: true,\s*\n\s*disableAdPlaylist: true,\s*\n\s*\} as const;/.test(BACKDROP), '三参必须全为 true');
  assert.ok(BACKDROP.includes('<CelestialBackground {...E172_AMBIENT_PROPS} />'), '必须把三参透传给背景组件');
  assert.ok(BACKDROP.includes('className="ks-ambient-bg"') && BACKDROP.includes('className="ks-ambient-veil"'), '必须渲染背景层与压暗蒙版');
});

/* ═══════════ ④ CSS 移动端零侵入 + 层序 + 极轻中心托底 + 毛玻璃 ═══════════ */

const E172_MARK = '/* ═══ 🌌 E172（主公军令 2026-12-23）';
const e172Start = APP_CSS.indexOf(E172_MARK);
const e172Block = e172Start >= 0 ? APP_CSS.slice(e172Start) : '';
const [e172PreMedia = '', e172Media = ''] = e172Block.split('@media (min-width: 768px) {');

const E1725_MARK = 'E172.5（主公军令 2026-12-23）：全端统一';
const e1725Start = APP_CSS.indexOf(E1725_MARK);
const e1725Base = e1725Start >= 0 && e172Start > e1725Start ? APP_CSS.slice(e1725Start, e172Start) : '';

test('E172-④-a E172 样式块存在；🌌 E172.5 全端基础层在媒体查询之外（移动端同享），桌面端档只活在 @media (min-width: 768px) 内', () => {
  assert.ok(e172Start >= 0, 'App.css 缺少 E172 样式块');
  assert.ok(e172Media.length > 0, 'E172 样式块缺少 ≥768px 媒体查询');
  assert.ok(e1725Base.length > 0, '缺少 E172.5 全端基础层');
  assert.equal((e1725Base.match(/@media/g) || []).length, 1, '基础层只允许 1 个媒体查询（移动端 < 768px 的 /wealth 壳层透明覆写），其余规则全端生效');
  assert.ok(e1725Base.includes('@media (max-width: 767.98px)'), '移动端专属覆写须限定在 < 768px 断点');
  assert.ok(!/\.ks-ambient-bg,\s*\n\.ks-ambient-veil \{ display: none; \}/.test(APP_CSS), '不得残留「移动端默认隐藏氛围层」旧规则');
  for (const rule of ['position: fixed', 'z-index: 0', 'filter: none', 'opacity: 1', 'display: block']) {
    assert.ok(e1725Base.includes(rule), `全端基础层缺少规则「${rule}」`);
    assert.ok(e172Media.includes(rule), `桌面端档媒体查询内缺少规则「${rule}」`);
  }
});

test('E172-④-b 背景容器（E172.1 画质对齐首页）：固定视口 z0 · pointer-events 穿透 · overflow hidden · 零模糊零降亮', () => {
  const m = /\/\* 背景容器[\s\S]*?\.ks-ambient-bg \{([\s\S]*?)\n  \}/.exec(e172Media);
  assert.ok(m, '缺少 .ks-ambient-bg 展示态规则');
  const body = m[1];
  for (const decl of ['display: block', 'position: fixed', 'inset: 0', 'z-index: 0', 'pointer-events: none', 'overflow: hidden']) {
    assert.ok(body.includes(decl), `.ks-ambient-bg 缺少「${decl}」`);
  }
  assert.ok(body.includes('-webkit-filter: none;') && body.includes('filter: none;'), '须显式 filter: none（含 -webkit- 前缀）：严禁任何模糊与降亮');
  assert.ok(body.includes('opacity: 1;'), '背景层须 opacity: 1');
  for (const bad of ['blur(', 'brightness(', 'backdrop-filter', 'opacity: 0.']) {
    assert.ok(!body.includes(bad), `.ks-ambient-bg 不得出现「${bad}」（星辰粒度 1–2px，任何模糊/降亮都会让星辰消失）`);
  }
});

test('E172-④-c 中心局部托底（E172.1 / E172.3）：固定全屏 z0（永居底层）· 中心 ≤ rgba(8,8,16,.28) · 45% 处完全透明 · 左右两侧星海 0 压暗', () => {
  const m = /\/\* 降噪压暗蒙版[\s\S]*?\.ks-ambient-veil \{([\s\S]*?)\n  \}/.exec(e172Media);
  assert.ok(m, '缺少 .ks-ambient-veil 展示态规则');
  const body = m[1];
  for (const decl of ['position: fixed', 'inset: 0', 'z-index: 0', 'pointer-events: none', 'radial-gradient(']) {
    assert.ok(body.includes(decl), `.ks-ambient-veil 缺少「${decl}」`);
  }
  assert.ok(body.includes('ellipse 46% 46% at 50% 50%'), '托底椭圆横向半径须收窄（46% 视宽），不得覆盖左右两侧星海');
  const alphas = [...body.matchAll(/rgba\(8, 8, 16, ([\d.]+)\)\s+(\d+)%/g)].map((x) => [Number(x[1]), Number(x[2])]);
  assert.ok(alphas.length >= 4, '托底须以 rgba(8, 8, 16, α) 色标表达');
  assert.ok(alphas.every(([a]) => a <= 0.28), `中心托底不高于 0.28；实得 ${JSON.stringify(alphas)}`);
  const firstClear = alphas.find(([, stop]) => stop >= 45);
  assert.ok(firstClear && firstClear[0] === 0, '距中心 45% 处须衰减为 rgba(8, 8, 16, 0) 完全透明');
  assert.ok(!/rgba\(10, 10, 18/.test(body), 'E172 旧全屏黑幕 rgba(10,10,18,.45~.72) 必须彻底移除');
  assert.ok(alphas[alphas.length - 1][0] === 0, '渐变边缘（100%）须完全透明');
});

test('E172-④-e 星辰层来源锁定（E172.1）：首页动态星辰来自 CelestialBackground 内的 Canvas 粒子层，并随组件一并挂到输入页', () => {
  // 独立 Canvas 星辰层（置于流光视频之上）：z-index 1 · pointer-events: none
  assert.ok(/<canvas\s+ref=\{canvasRef\}\s+style=\{\{[\s\S]*?zIndex: 1,[\s\S]*?pointerEvents: 'none',[\s\S]*?\}\}/.test(CELESTIAL), 'CelestialBackground 须含固定全屏、不拦截指针的 Canvas 星辰层');
  for (const frag of ['const density = (W * H) / 3000;', "type: 'star' | 'dust' | 'sparkle' | 'nebula'", 'requestAnimationFrame(animate)']) {
    assert.ok(CELESTIAL.includes(frag), `星辰粒子引擎片段缺失：「${frag}」`);
  }
  assert.ok(count(CELESTIAL, '<canvas') === 1, '首页与输入页共用同一套星辰层，不得另起第二套粒子引擎（密度/速率/亮度与首页同源）');
  assert.ok(BACKDROP.includes('<CelestialBackground {...E172_AMBIENT_PROPS} />'), '输入页背景层须整体复用首页背景组件（视频 + Canvas 星辰层一并挂载）');
});

test('E172-④-d 暗色磨砂玻璃（E172.1）：氛围作用域内覆写令牌（rgba(14,13,24,.76) + blur(14px) + 白 9% 描边）', () => {
  const m = /\/\* 暗色磨砂玻璃卡片[\s\S]*?\.ks-ambient-scope \{([\s\S]*?)\n  \}/.exec(e172Media);
  assert.ok(m, '缺少 .ks-ambient-scope 令牌覆写');
  assert.ok(m[1].includes('z-index: 10 !important;'), '表单主容器须在断点内抬升至 z-index: 10');
  assert.ok(m[1].includes('--ks-card-glass: rgba(14, 13, 24, 0.76);'), '玻璃底色须为 rgba(14, 13, 24, 0.76)');
  assert.ok(m[1].includes('--ks-card-glass-blur: blur(14px);'), '毛玻璃须为 blur(14px)');
  assert.ok(m[1].includes('--ks-card-glass-border: 1px solid rgba(255, 255, 255, 0.09);'), '描边须为 1px solid rgba(255, 255, 255, 0.09)');
  assert.ok(/\.ks-ambient-scope \.ks-e172-glass-card \{[\s\S]*?-webkit-backdrop-filter: blur\(14px\);[\s\S]*?backdrop-filter: blur\(14px\);/.test(e172Media), '财富表单卡须含 -webkit- 前缀的 backdrop-filter blur(14px)');
  assert.ok(APP_CSS.includes('.ks-starcard {\n  background: var(--ks-card-glass);'), '.ks-starcard 必须仍由令牌驱动（作用域覆写才能生效）');
});

/* ═══════════ ⑤ 两输入页接线 ═══════════ */

const compatShellStart = APP.indexOf('data-testid="ks-romance-form-shell"');
const compatBlock = compatShellStart >= 0 ? APP.slice(compatShellStart, compatShellStart + 3000) : '';

test('E172-⑤-a 缘分密码表单页：登记氛围背景（App 根层单实例），作用域类名全端挂载（🌌 E172.5）', () => {
  assert.ok(compatShellStart >= 0, 'App.tsx 缺少缘分密码表单壳 ks-romance-form-shell');
  assert.ok(APP.includes("useAmbientActivation(mode === 'compatibility');"), '缘分密码表单形态必须登记氛围背景（E172.2 提升至 App 根层单实例）');
  assert.ok(!compatBlock.includes('<AmbientBackdrop />'), '表单壳内不得再各自挂载背景（否则输入态 → 加载态会卸载重建）');
  assert.equal(count(APP, '<AmbientBackdrop'), 1, 'App.tsx 仅保留根层一处 AmbientBackdrop 挂载');
  assert.ok(APP.includes('{ambientActive && <AmbientBackdrop />}'), '根层背景须由 ambientActive 登记态驱动');
  assert.ok(APP.includes("import AmbientBackdrop from './components/AmbientBackdrop';"), 'App.tsx 必须引入 AmbientBackdrop');
  // 内容层内联样式逐字不动（E168 防溢出基线 zIndex: 1 / min-w-0 被审计锁定）；桌面端 z-index: 10 由 CSS 在断点内抬升
  assert.ok(compatBlock.includes("style={{ position: 'relative', zIndex: 1, width: '100%', maxWidth: '420px', minWidth: 0, boxSizing: 'border-box', margin: '0 auto', padding: '24px 16px 60px' }}"), '内容层内联样式须逐字保留（E168 基线）');
  assert.ok(compatBlock.includes('className="ks-ambient-scope"'), '作用域类名须全端挂载（E172.5）');
  assert.ok(compatBlock.includes('data-testid="e172-compat-form-content"'), '测试锚点须全端挂载');
  assert.ok(APP.includes("if (mode === 'landing') {"), '首页落地页分支保持（切入输入页时首页背景组件卸载 ⇒ 音乐自然停止）');
});

test('E172-⑤-b 缘分密码表单页结构保持：静态星空层（全端隐藏类）+ 内容层尺寸内距 + 滚动容器', () => {
  assert.ok(compatBlock.includes("overflowX: 'clip'"), '滚动容器 overflowX clip 保持');
  assert.ok(compatBlock.includes("#080810', pointerEvents: 'none', zIndex: 0 }} />"), '移动端静态星空层保持');
  assert.ok(compatBlock.includes("padding: '24px 16px 60px'"), '内容层内距保持');
  assert.ok(compatBlock.includes("maxWidth: '420px', minWidth: 0, boxSizing: 'border-box', margin: '0 auto'"), '内容层尺寸保持');
  // 🌌 E172.3 层级铁律：根层氛围背景须早于各页面（.app 首批子节点、z-index 0 永居底层）；页面自带静态星空兜底层在桌面端由 .ks-static-stars-hidden 隐藏
  // DOM 序以 App 根组件 JSX 为准：背景须是 .app 的首批子节点，且早于任何页面组件挂载
  const appOpen = APP.indexOf('<div className="app">');
  const bgAt = APP.lastIndexOf('{ambientActive && <AmbientBackdrop />}');
  assert.ok(appOpen >= 0 && bgAt > appOpen && bgAt < appOpen + 900, '根层氛围层须挂在 .app 开头（背景永居底层；E172.2 把它放到末尾曾导致输入页被星空整屏盖住的 P0 事故）');
  assert.ok(!/<(WealthPage|InputPage|LoadingPage|ResultPage|PolicyPage|WealthReportPage)\b/.test(APP.slice(appOpen, bgAt)), '根层氛围层之前不得挂载任何页面组件');
});

test('E172-⑤-c 财富密码输入页（/wealth）：登记根层背景，作用域类全端挂载，表单卡毛玻璃（桌面 .76 / 移动 .72）', () => {
  assert.ok(WEALTH.includes('useAmbientActivation(true);'), '/wealth 必须登记氛围背景（E172.2 提升至 App 根层单实例）');
  assert.ok(!WEALTH.includes('<AmbientBackdrop'), '/wealth 不得再各自挂载背景');
  assert.ok(WEALTH.includes("style={{ position: 'relative', zIndex: 1, width: '100%', maxWidth: '420px' }}"), '/wealth 内容层内联样式须逐字保留（E168 基线；桌面 z10 由 CSS 抬升）');
  assert.ok(WEALTH.includes('className="ks-ambient-scope"'), '/wealth 作用域类名须全端挂载');
  assert.ok(WEALTH.includes("background: isDesktopViewport ? 'rgba(14, 13, 24, 0.76)' : 'rgba(14, 13, 24, 0.72)'"), '表单卡底色须为玻璃色（桌面 .76 / 移动 .72）');
  assert.ok(WEALTH.includes("dateError ? 'rgba(224,92,92,0.4)' : 'rgba(255,255,255,0.09)'"), '表单卡描边须为白 9%（报错态红描边）');
  assert.ok(WEALTH.includes('className="ks-e172-glass-card"'), '毛玻璃类名须全端挂载');
  assert.ok(APP_CSS.includes('@media (max-width: 767.98px)') && APP_CSS.includes('[data-testid="e168-wealth-form-shell"] { background: transparent !important; }'), '/wealth 壳层移动端须透明透出星空（E172.5），桌面端保持原深色长列');
});

test('E172-⑤-d 财富输入页结构保持：壳层尺寸 / 最小高 / 静态星空层 / 日期报错红描边 / 金色 CTA', () => {
  assert.ok(WEALTH.includes("minHeight: '100vh',"), '壳层 minHeight 100vh 保持');
  assert.ok(WEALTH.includes("#080810', pointerEvents: 'none', zIndex: 0 }} />"), '静态星空层保持');
  assert.ok(WEALTH.includes("dateError ? 'rgba(224,92,92,0.4)'"), '日期报错红描边保持');
  assert.ok(WEALTH.includes("background: 'linear-gradient(135deg, #D4AF37 0%, #F0D060 50%, #D4AF37 100%)'"), '金色 CTA 保持高亮权重');
  assert.ok(WEALTH.includes("padding: '56px 16px 60px'"), '壳层内距保持');
  assert.ok(WEALTH.includes("maxWidth: '448px'") && WEALTH.includes("maxWidth: '420px'"), 'E168 壳层 / 内容层宽度保持');
});

test('E172-⑤-e 两条输入页均不得挂载独立对话窗或音频/广告逻辑（全局交互唯一性红线）', () => {
  for (const [name, src] of [['App.tsx InputPage', compatBlock], ['WealthPage.tsx', WEALTH]]) {
    assert.ok(!/<audio[\s>]/i.test(src), `${name} 不得出现 <audio>（E172.6：背景音乐由根层音频单例统一承载，页面自身零音频元素）`);
    assert.ok(!/ambientAudio|bgmToggle/.test(src), `${name} 不得自建音频逻辑（统一走全局单例）`);
    assert.ok(!/bg-queue\.json/.test(src), `${name} 不得直接拉取广告队列配置`);
    assert.ok(!/FamiliarChatSheet|FamiliarOverlay/.test(src), `${name} 不得挂载独立对话窗`);
  }
});

/* ═══════════ ⑥ 氛围锁定纯逻辑 ═══════════ */

test('E172-⑥ ambientOnlyQueue：story / ad 永久剔除，空结果回落默认氛围素材', () => {
  const mixed = [
    { id: 'story-15', src: '/bg_story_15s.mp4', holdMs: 15_000, type: 'story' },
    { id: 'amb', src: '/cosmic_bg.mp4', holdMs: 30_000, type: 'ambient' },
    { id: 'ad-30', src: '/bg_ad_30s.mp4', holdMs: 30_000, type: 'ad' },
  ];
  assert.deepEqual(ambientOnlyQueue(mixed).map((i) => i.id), ['amb']);
  assert.deepEqual(ambientOnlyQueue([mixed[2]]), BG_VIDEOS, '无 ambient ⇒ 回落默认单支');
  assert.deepEqual(ambientOnlyQueue(BG_VIDEOS), BG_VIDEOS, '默认队列锁定后不变');
});

/* ═══════════ ⑦ 链位自保 ═══════════ */

test('E172-⑦ 链位自保：本闸门入编 test:astro（e40-compat 恒 len-2；链段数仍为 134 不新增）', () => {
  const segs = String(PKG.scripts['test:astro']).split('&&').map((x) => x.trim()).filter(Boolean);
  assert.ok(segs.some((s) => s.includes('audit-e172-desktop-ambient-input.test.mjs')), 'E172 闸门未入编 test:astro（写好不接线 = 永不运行）');
  assert.equal(segs.length, 134, `链段数须保持 134（本闸门并入既有末段，不新增链段）；实得 ${segs.length}`);
  const i40 = segs.findIndex((s) => s.includes('audit-e40-compat-synastry-tensor-fusion'));
  assert.equal(i40, segs.length - 2, 'e40-compat 须仍居倒数第二位');
  const iPy = segs.findIndex((s) => s.includes('python3'));
  assert.equal(iPy, segs.length - 1, 'python 段须仍居链尾');
  const iSelf = segs.findIndex((s) => s.includes('audit-e172-desktop-ambient-input.test.mjs'));
  assert.ok(iSelf < i40, 'E172 须排在 e40-compat 之前');
  assert.ok(segs[iSelf].includes('audit-e17110-memory-freshness-closure.test.mjs'), 'E172 须并入 E171.10 所在末段');
});
