/**
 * ═══════════════════════════════════════════════════════════════════════════
 * 🔊 E172.6（主公军令 2026-12-23）：全端背景音乐无缝同步——首页 → 输入页 → 加载页 → 报告页
 *   根层单实例连播（全局静音记忆 × 入页柔和降音 × 广告声轨严格隔离）
 *   定向审计闸门（纯静态源码断言 + 音频单例最小 DOM 桩行为单测；零网络 / 零 LLM / 零支付）
 *   ① 根层单实例：背景音乐抽离为唯一 <audio>（lib/ambientAudio.ts），全站 <video> 恒 muted + volume 0；
 *      页面自身零音频元素；初始化幂等、实例号恒定（切页不卸载重建）
 *   ② 防双轨叠音：任意时刻活跃音乐轨 ≤ 1（video 永不发声 + <audio> 恒 1 个）
 *   ③ 全局静音键：portal 到 body 的迷你开关常驻；偏好 ks_bgm_muted 跨页持久化；层级高于前景、低于弹窗
 *   ④ 场景音量：首页 100% / 输入·加载·报告页 65%，300–500ms 平滑过渡；Web Audio GainNode 优先、
 *      <audio>.volume 降级（赋值静默容错，iOS 只读属性绝不抛错）
 *   ⑤ 空降兜底：无手势 play() 的 NotAllowedError 静默捕获；首次手势 / 点击开关唤醒
 *   ⑥ 广告隔离锁：背景音乐音源恒取氛围素材（ambientOnlyQueue），disableAdPlaylist 三参全开不变
 *   ⑦ 链位自保：接入 test:fast 与 test:astro 末段（链段数 134 不新增）
 * ═══════════════════════════════════════════════════════════════════════════
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => readFileSync(path.join(ROOT, p), 'utf8');
const count = (hay, needle) => hay.split(needle).length - 1;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const MAIN = read('web/src/main.tsx');
const APP = read('web/src/App.tsx');
const CELESTIAL = read('web/src/components/CelestialBackground.tsx');
const BACKDROP = read('web/src/components/AmbientBackdrop.tsx');
const AUDIO = read('web/src/lib/ambientAudio.ts');
const ROOT_CPT = read('web/src/components/AmbientAudioRoot.tsx');
const APP_CSS = read('web/src/App.css');
const PKG = JSON.parse(read('package.json'));

const AUDIO_LIB = await import(`../web/src/lib/ambientAudio.ts?e1726=${Date.now()}`);
const BG = await import('../web/src/lib/bgQueue.ts');

/** 遍历 web/src 全部源码（ts / tsx） */
function walkSources(dir = 'web/src', out = []) {
  for (const name of readdirSync(path.join(ROOT, dir))) {
    const rel = `${dir}/${name}`;
    if (statSync(path.join(ROOT, rel)).isDirectory()) walkSources(rel, out);
    else if (/\.(ts|tsx)$/.test(name) && !name.endsWith('.d.ts')) out.push(rel);
  }
  return out;
}
const rule = (src, sel) => {
  const m = new RegExp(`${sel.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s*\\{([^}]*)\\}`).exec(src);
  return m ? m[1] : '';
};

/* ═══════════ ① 根层单实例 ═══════════ */

test('E172.6-①-a 根层挂载：<AmbientAudioRoot /> 为 App 兄弟位且仅挂一次（全生命周期不随页面卸载）', () => {
  assert.equal(count(MAIN, '<AmbientAudioRoot />'), 1, 'main.tsx 须且仅须挂载一次');
  assert.ok(MAIN.includes("import AmbientAudioRoot from './components/AmbientAudioRoot"), '须从 components/AmbientAudioRoot 引入');
  const i = MAIN.indexOf('<App />');
  assert.ok(i > 0 && MAIN.indexOf('<AmbientAudioRoot />') > i, '须与 App 同级（兄弟节点），不得嵌入任何页面组件');
  for (const rel of walkSources().filter((p) => !/\/main\.tsx$|\/AmbientAudioRoot\.tsx$/.test(p))) {
    assert.ok(!read(rel).replace(/^\s*(\/\/|\/\*|\*).*$/gm, '').includes('AmbientAudioRoot'), `${path.basename(rel)} 不得各自挂载音频根（必须是全站单实例）`);
  }
});

test('E172.6-①-b 全站 video 恒静音：双槽 muted + volume 0、无点击切换、无解除静音监听', () => {
  assert.equal(count(CELESTIAL, '<video'), 2, '恰两处 <video>（A / B 双槽）');
  assert.equal(count(CELESTIAL, 'muted={effectiveMuted}'), 2);
  assert.ok(CELESTIAL.includes('const effectiveMuted = true;'), '<video> muted 须恒 true（与传参无关）');
  assert.ok(CELESTIAL.includes('const vol = 0;'), '双槽 volume 须恒 0');
  assert.ok(!/setIsMuted|isMuted\b|const unmute = |onClick=/.test(CELESTIAL), '不得残留任何 video 自发声 / 点击切换逻辑');
  assert.ok(CELESTIAL.includes("pointerEvents: noAudioControls ? 'none' :"), '视频层不得接管点击');
  // 全仓库：<video muted> 仅出现在 CelestialBackground；其它任何源码不得自建媒体元素
  for (const rel of walkSources()) {
    const src = read(rel);
    if (/CelestialBackground\.tsx$/.test(rel)) continue;
    assert.ok(!/<(video|audio)[\s>]/i.test(src.replace(/^\s*(\/\/|\/\*|\*).*$/gm, '')), `${rel} 不得出现 <video> / <audio>（媒体元素统一由背景组件与根层音频单例承载）`);
    assert.ok(!/new Audio\(/.test(src), `${rel} 不得自建 Audio 对象`);
  }
});

test('E172.6-①-c 唯一 <audio> 由音频单例创建：带稳定实例标记、loop、挂 body、初始化幂等', () => {
  assert.ok(AUDIO.includes("document.createElement('audio');"), '须由音频单例创建 <audio>');
  assert.equal(count(AUDIO, "createElement('audio')"), 1, '全站仅此一处创建 <audio>');
  assert.ok(AUDIO.includes('export const BGM_ELEMENT_ID = \'ks-bgm-root-singleton\';'), '须有稳定实例标记');
  assert.ok(AUDIO.includes('el.setAttribute(BGM_ELEMENT_ATTR, BGM_ELEMENT_ID);') && AUDIO.includes('el.loop = true;'), '须打实例标记并循环播放');
  assert.ok(AUDIO.includes('document.body.appendChild(el);'), '须挂在 body（不随页面组件卸载）');
  assert.ok(/export function bgmInit\(\): void \{\s*\n\s*if \(engine \|\|/.test(AUDIO), 'bgmInit 必须幂等（重复调用不重建实例）');
  assert.ok(AUDIO.includes("instanceId: BGM_INSTANCE_ID") && count(AUDIO, 'instanceId: BGM_INSTANCE_ID') >= 2, '快照实例号须恒定（切页前后可据此比对未重建）');
});

/* ═══════════ ② 防双轨叠音 ═══════════ */

test('E172.6-② 防双轨叠音：视频永不发声 + 音频元素恒 1 个 ⇒ 活跃音乐轨物理上 ≤ 1', () => {
  assert.ok(!/e\.el\.muted = false;[\s\S]{0,80}slotARef/.test(AUDIO), '不得对背景视频解除静音');
  for (const m of CELESTIAL.matchAll(/<video[\s\S]*?\n\s*\/?>/g)) {
    assert.ok(m[0].includes('muted={effectiveMuted}'), '<video> 必须绑定恒静音的 effectiveMuted');
    assert.ok(!/muted=\{false\}|muted="false"/.test(m[0]), '<video> 不得显式解除静音');
  }
  assert.ok(AUDIO.includes('el.muted = true;') && AUDIO.includes('e.el.muted = true;'), '待播 / 静音态须回置 muted（恒不出现第二发声轨）');
});

/* ═══════════ ③ 全局静音键 ═══════════ */

test('E172.6-③-a 迷你静音开关：portal 到 body、常驻可点、六语单语文案、带开关标记', () => {
  assert.ok(ROOT_CPT.includes('createPortal(') && ROOT_CPT.includes('document.body,'), '开关须 portal 到 body（独立于各页面层级）');
  assert.ok(ROOT_CPT.includes('data-ks-bgm-switch='), '开关须带 data-ks-bgm-switch 标记（手势唤醒时据此避让）');
  assert.ok(ROOT_CPT.includes('onClick={bgmToggle}'), '点击须走全局单例 bgmToggle');
  assert.ok(ROOT_CPT.includes('aria-label={label}'), '须提供无障碍文案');
  for (const w of ['开启背景音乐', 'Play background music', 'Activer la musique de fond', 'Reproducir la música de fondo', 'เปิดเพลงพื้นหลัง', 'Bật nhạc nền']) {
    assert.ok(ROOT_CPT.includes(w), `六语「开启」文案缺失：${w}`);
  }
  for (const w of ['关闭背景音乐', 'Mute background music', 'Couper la musique de fond', 'Silenciar la música de fondo', 'ปิดเพลงพื้นหลัง', 'Tắt nhạc nền']) {
    assert.ok(ROOT_CPT.includes(w), `六语「关闭」文案缺失：${w}`);
  }
});

test('E172.6-③-b 开关定位与层级：左上安全区固定 · z-index 50（高于前景 z10、低于弹窗 ≥ 900）', () => {
  const r = rule(APP_CSS, '.ks-bgm-switch');
  assert.ok(r.includes('position: fixed;'), '开关须固定定位');
  assert.ok(r.includes('top: calc(10px + env(safe-area-inset-top, 0px));'), '须避让刘海 / 安全区（上）');
  assert.ok(r.includes('left: calc(12px + env(safe-area-inset-left, 0px));'), '须避让安全区（左）');
  const z = Number(/z-index:\s*(\d+);/.exec(r)?.[1]);
  assert.equal(z, 50, '开关 z-index 须为 50');
  const fg = Number(/z-index:\s*(\d+)/.exec(rule(APP_CSS, '.ks-foreground'))?.[1]);
  const chat = Number(/z-index:\s*(\d+)/.exec(rule(APP_CSS, '.ks-chat-layer'))?.[1]);
  assert.ok(fg === 10 && z > fg, '开关须高于前景层 z10');
  assert.ok(chat >= 900 && z < chat, '开关须低于灵宠抽屉 .ks-chat-layer');
  assert.ok(z < 9000, '开关须低于登录 / 付费解锁弹窗（≥ 9000）');
});

test('E172.6-③-c 静音偏好持久化：ks_bgm_muted 读写（存储不可用静默容错）', () => {
  assert.ok(AUDIO.includes("export const BGM_MUTED_KEY = 'ks_bgm_muted';"), '偏好键须为 ks_bgm_muted');
  assert.ok(AUDIO.includes("localStorage.getItem(BGM_MUTED_KEY) === '1'") && AUDIO.includes('localStorage.setItem(BGM_MUTED_KEY,'), '须读写本地存储');
  assert.ok(/function writePref\(muted: boolean\): void \{\s*\n\s*try \{[\s\S]{0,200}\} catch \{/, '写入须 try/catch 容错');
  assert.ok(AUDIO.includes("window.addEventListener('storage', onStorage);"), '须监听跨标签页同步');
});

/* ═══════════ ④ 场景音量 ═══════════ */

test('E172.6-④ 场景音量曲线：首页 100% / 输入·加载·报告页 65%，过渡 300–500ms，Web Audio 优先', () => {
  assert.ok(AUDIO.includes('export const BGM_SCENE_VOLUME = { home: 1, focus: 0.65 } as const;'), '音量曲线须为 home 1 / focus .65');
  assert.ok(AUDIO.includes('export const BGM_RAMP_MS = 400;'), '过渡时长须 400ms（军令 300–500ms 区间）');
  assert.ok(AUDIO.includes('const AC = w.AudioContext || w.webkitAudioContext;'), '须兼容 WebKit 前缀 AudioContext');
  assert.ok(AUDIO.includes('ctx.createGain()') && AUDIO.includes('ctx.createMediaElementSource(e.el);') && AUDIO.includes('gain.connect(ctx.destination);'), '须建链：媒体源 → 增益 → 输出');
  assert.ok(AUDIO.includes('p.linearRampToValueAtTime(target, now + ms / 1000);'), '须用线性斜坡平滑过渡');
  assert.ok(/降级路径[\s\S]{0,400}try \{\s*\n\s*e\.el\.volume = Math\.max\(0, Math\.min\(1,/.test(AUDIO), '降级路径须 try/catch 包裹 .volume 赋值（iOS 只读属性不抛错）');
  assert.ok(AUDIO.includes("if (e.ctx.state === 'suspended') e.ctx.resume().catch("), '上下文挂起须在手势内 resume');
  assert.ok(ROOT_CPT.includes('useAmbientActive()') && ROOT_CPT.includes("bgmSetScene(focus ? 'focus' : 'home')"), '场景须由氛围背景登记处派生（输入 / 加载 / 报告页 = 65%）');
});

/* ═══════════ ⑤ 空降兜底 ═══════════ */

test('E172.6-⑤ 空降兜底：NotAllowedError 静默捕获、首次手势唤醒、开关点击避让', () => {
  assert.ok(/await e\.el\.play\(\);[\s\S]{0,400}\} catch \{/.test(AUDIO), 'play() 必须被 catch（控制台零未捕获异常）');
  assert.ok(!/throw /.test(AUDIO), '音频单例任何路径都不得抛错');
  for (const type of ["'pointerup'", "'touchend'", "'click'", "'keydown'"]) {
    assert.ok(AUDIO.includes(type), `须监听用户手势 ${type}`);
  }
  assert.ok(AUDIO.includes("t.closest('[data-ks-bgm-switch]')"), '手势唤醒须避让开关自身点击（防止先唤醒再翻转）');
  assert.ok(/export function bgmToggle\(\): void \{[\s\S]{0,260}if \(e\.prefMuted\) unmute\(true\);\s*\n\s*else if \(!e\.playing\) \{\s*\n\s*writePref\(false\);[\s\S]{0,120}void play\(true\);/.test(AUDIO), '待播态点击开关＝唤醒并同步偏好为播放（不误翻成静音）');
});

/* ═══════════ ⑥ 广告隔离锁 ═══════════ */

test('E172.6-⑥ 广告隔离锁：背景音乐音源恒为氛围素材；disableAdPlaylist 三参全开不变', () => {
  assert.ok(/E172_AMBIENT_PROPS = \{\s*\n\s*disableAudio: true,\s*\n\s*hideAudioControls: true,\s*\n\s*disableAdPlaylist: true,\s*\n\s*\} as const;/.test(BACKDROP), '三参必须全为 true');
  assert.ok(BACKDROP.includes('<CelestialBackground {...E172_AMBIENT_PROPS} />'), '子页面须整体复用背景组件');
  assert.ok(AUDIO.includes('export const BGM_SRC: string = (ambientOnlyQueue(BG_VIDEOS)[0] || BG_VIDEOS[0]).src;'), '音乐音源须取氛围素材首支');
  const mixed = [
    { id: 'ad-30', src: '/bg_ad_30s.mp4', holdMs: 30_000, type: 'ad' },
    { id: 'amb', src: '/cosmic_bg.mp4', holdMs: 30_000, type: 'ambient' },
  ];
  assert.equal(BG.ambientOnlyQueue(mixed).every((i) => i.type === 'ambient'), true, 'ambientOnlyQueue 须剔除广告');
  assert.equal(AUDIO_LIB.BGM_SRC, '/cosmic_bg.mp4');
  assert.ok(!/bg_ad|bg_story|type: 'ad'|type: 'story'/.test(AUDIO), '音频单例不得出现任何广告 / 短剧素材');
});

/* ═══════════ ⑦ 纯前端边界与链位自保 ═══════════ */

test('E172.6-⑦ 纯前端边界：零后端依赖、零 window.open、零支付 / 订阅触碰', () => {
  for (const src of [AUDIO, ROOT_CPT]) {
    assert.ok(!/window\.open\(/.test(src), '不得使用 window.open');
    assert.ok(!/fetch\(|XMLHttpRequest|\/api\//.test(src), '音频单例不得发起任何接口请求');
    assert.ok(!/billing|commercial|stripe|PAYMENT_MODE/i.test(src), '不得触碰支付 / 订阅逻辑');
  }
});

test('E172.6-⑧ 链位自保：接入 test:fast 与 test:astro 末段，test:astro 链段仍为 134', () => {
  const SELF = 'test/audit-e1726-global-bgm-sync.test.mjs';
  const fast = PKG.scripts['test:fast'];
  const astro = PKG.scripts['test:astro'];
  assert.equal(count(fast, SELF), 1, 'test:fast 须接入且仅接入一次');
  assert.equal(count(astro, SELF), 1, 'test:astro 须接入且仅接入一次');
  // 🔮 E172.7（主公军令 2026-12-24）：本审计之后在同一链段末尾续接 E172.7 专项审计（链段数不变）
  // 🐂 E173（主公军令 2026-12-25）：E172.7 之后再续接 E173 专项审计（同一链段末尾，链段数仍 134）—— 仅顺延链位白名单，不改业务逻辑
  // 🐂 E174（主公军令 2026-12-26）：E173 之后再续接 E174 专项审计（同一链段末尾，链段数仍 134）—— 仅顺延链位白名单，不改业务逻辑
  // 🐂 E175（主公军令 2026-12-26）：E174 之后再续接 E175 专项审计（同一链段末尾，链段数仍 134）—— 仅顺延链位白名单，不改业务逻辑
  // 🐂 E176（主公军令 2026-12-26）：E175 之后再续接 E176 专项审计（同一链段末尾，链段数仍 134）—— 仅顺延链位白名单，不改业务逻辑
  // 🐂 E177（主公军令 2026-12-27）：E176 之后再续接 E177 专项审计（同一链段末尾，链段数仍 134）—— 仅顺延链位白名单，不改业务逻辑
  // 🐂 E178（主公军令 2026-12-27）：E177 之后再续接 E178 专项审计（同一链段末尾，链段数仍 134）—— 仅顺延链位白名单，不改业务逻辑
  // ✦ E179（主公军令 2026-12-27）：E178 之后再续接 E179 专项审计（同一链段末尾，链段数仍 134）—— 仅顺延链位白名单，不改业务逻辑
  // ✦ E180（主公军令 2026-12-27）：E179 之后再续接 E180 专项审计 ⇒ 仅顺延链位白名单
  // 🔴 后继化（E189 入编 2026-12-28）：E189 专项审计续接 E188 之后、仍居同一末段 ⇒ 仅顺延链位白名单（业务断言不动）
  // 🔴 后继化（E190 入编 2026-12-28）：E190 专项审计续接 E189 之后、仍居同一末段 ⇒ 仅顺延链位白名单（业务断言不动）
  // 🔴 后继化（E191 入编 2026-12-29）：E191 专项审计续接 E190 之后、仍居同一末段 ⇒ 仅顺延链位白名单（业务断言不动）
  assert.ok(astro.trim().endsWith(`${SELF}&& node --test test/audit-e40-compa`) || astro.includes(`${SELF}&& node --test`) || astro.includes(`${SELF} test/audit-e1727-mobile-wealth-layout-iching.test.mjs&& node --test`) || astro.includes(`${SELF} test/audit-e1727-mobile-wealth-layout-iching.test.mjs test/audit-e173-familiar-avatar-tail.test.mjs&& node --test`) || astro.includes(`${SELF} test/audit-e1727-mobile-wealth-layout-iching.test.mjs test/audit-e173-familiar-avatar-tail.test.mjs test/audit-e174-familiar-idle-fx-audio.test.mjs&& node --test`) || astro.includes(`${SELF} test/audit-e1727-mobile-wealth-layout-iching.test.mjs test/audit-e173-familiar-avatar-tail.test.mjs test/audit-e174-familiar-idle-fx-audio.test.mjs test/audit-e175-soul-bond-v2.test.mjs&& node --test`) || astro.includes(`${SELF} test/audit-e1727-mobile-wealth-layout-iching.test.mjs test/audit-e173-familiar-avatar-tail.test.mjs test/audit-e174-familiar-idle-fx-audio.test.mjs test/audit-e175-soul-bond-v2.test.mjs test/audit-e176-chat-nonblocking-natal.test.mjs&& node --test`) || astro.includes(`${SELF} test/audit-e1727-mobile-wealth-layout-iching.test.mjs test/audit-e173-familiar-avatar-tail.test.mjs test/audit-e174-familiar-idle-fx-audio.test.mjs test/audit-e175-soul-bond-v2.test.mjs test/audit-e176-chat-nonblocking-natal.test.mjs test/audit-e177-chat-anti-assumption-thinking.test.mjs&& node --test`) || astro.includes(`${SELF} test/audit-e1727-mobile-wealth-layout-iching.test.mjs test/audit-e173-familiar-avatar-tail.test.mjs test/audit-e174-familiar-idle-fx-audio.test.mjs test/audit-e175-soul-bond-v2.test.mjs test/audit-e176-chat-nonblocking-natal.test.mjs test/audit-e177-chat-anti-assumption-thinking.test.mjs test/audit-e178-chat-compliance-safety.test.mjs test/audit-e179-coordinate-cards-and-three-tracks.test.mjs test/audit-e180-bundle3-scene-and-engine-triad.test.mjs test/audit-e181-bundle3-priority-and-cap3.test.mjs test/audit-e182-wealth-member-skip-paywall-and-back-nav.test.mjs test/audit-e183-wealth-once-autogen-unblock.test.mjs test/audit-e184-wealth-stream-cached-report-frame.test.mjs test/audit-e185-monthly-cross-month-isolation.test.mjs test/audit-e186-wealth-report-switcher.test.mjs test/audit-e187-wealth-once-preserve-and-cache-restore.test.mjs test/audit-e188-reopen-copy-and-companion-hygiene.test.mjs test/audit-e189-result-fold-scene-label-and-vip-cta.test.mjs test/audit-e190-tarot-shift-and-mobile-fullbleed.test.mjs test/audit-e191-pill-mirror-and-core-blocks-bleed.test.mjs test/audit-e192-companion-header-avatars.test.mjs test/audit-e193-companion-header-avatar-size.test.mjs test/audit-e194-header-spacing-and-wealth-pill.test.mjs test/audit-e195a-quota-and-natal-anchor.test.mjs test/audit-e195b-companion-truth-card.test.mjs test/audit-e196-chat-truncation-and-tier-authority.test.mjs test/audit-e197-anchor-auth-and-mobile-submit.test.mjs test/audit-e198-implicit-anchor-clean-input.test.mjs test/audit-e199-wealth-implicit-anchor.test.mjs&& node --test`), '须并入 test:astro 末段（不新开链段）');
  assert.equal(count(astro, '&&') + 1, 134, 'test:astro 链段数须保持 134');
});

/* ═══════════ 行为单测：音频单例最小 DOM 桩 ═══════════ */

class FakeAudio {
  constructor() {
    this.muted = true; this.paused = true; this.volume = 1; this.currentTime = 0;
    this.style = {}; this.attrs = {}; this.listeners = {}; this.playCalls = []; this.pausedByApp = 0;
    this.__pending = [];
  }
  setAttribute(k, v) { this.attrs[k] = v; }
  getAttribute(k) { return this.attrs[k] ?? null; }
  addEventListener(t, f) { (this.listeners[t] ||= []).push(f); }
  play() {
    this.playCalls.push({ muted: this.muted, volume: this.volume });
    return new Promise((res, rej) => this.__pending.push({ res, rej }));
  }
  pause() { this.paused = true; this.pausedByApp++; (this.listeners.pause || []).forEach((f) => f()); }
  __ok() { this.paused = false; this.currentTime += 0.3; const p = this.__pending.shift(); p.res(); (this.listeners.playing || []).forEach((f) => f()); }
  __notAllowed() { const p = this.__pending.shift(); const e = new Error('play() failed because the user didn\'t interact with the document first.'); e.name = 'NotAllowedError'; p.rej(e); }
}

test('E172.6-行为 音频单例：待播兜底 → 手势唤醒 → 65% 降音 → 静音记忆 → 续播不归零（最小 DOM 桩）', async () => {
  const created = [];
  const docListeners = {};
  const store = new Map();
  const rafQueue = new Set();
  globalThis.localStorage = { getItem: (k) => (store.has(k) ? store.get(k) : null), setItem: (k, v) => store.set(k, String(v)) };
  globalThis.requestAnimationFrame = (cb) => { const id = setTimeout(() => { rafQueue.delete(id); cb(performance.now()); }, 16); rafQueue.add(id); return id; };
  globalThis.cancelAnimationFrame = (id) => { rafQueue.delete(id); clearTimeout(id); };
  globalThis.window = globalThis;
  globalThis.addEventListener = () => {};
  globalThis.removeEventListener = () => {};
  globalThis.document = {
    createElement: (tag) => { const el = new FakeAudio(); created.push({ tag, el }); return el; },
    body: { appendChild: () => {} },
    documentElement: { dataset: {} },
    addEventListener: (type, fn) => { (docListeners[type] ||= []).push(fn); },
    removeEventListener: () => {},
  };

  const A = AUDIO_LIB;
  // ① 初始化：幂等 + 唯一实例
  A.bgmInit(); A.bgmInit();
  assert.equal(created.length, 1, 'bgmInit 重复调用不得重建实例');
  const el = created[0].el;
  assert.equal(created[0].tag, 'audio');
  assert.equal(el.loop, true, '须循环播放');
  assert.equal(el.paused, true, '初始化后无手势 ⇒ 不出声');

  // ② 空降兜底：自动播放被拦截 ⇒ NotAllowedError 静默捕获，状态如实「待播」
  assert.equal(el.playCalls.length, 1, '须做过一次播放尝试');
  el.__notAllowed();
  await sleep(20);
  assert.equal(A.bgmSnapshot().state, 'blocked', '被拦截后须如实为待播态');
  assert.equal(el.muted, true, '待播态须回置 muted');
  assert.equal(el.paused, true, '待播态不得出声');

  // ③ 待播态点击开关＝唤醒（不翻转偏好）
  A.bgmToggle();
  assert.equal(el.playCalls.length, 2, '点击开关须发起播放');
  el.__ok();
  await sleep(450);
  assert.equal(A.bgmSnapshot().state, 'playing', '点击开关后须播放');
  assert.equal(store.get('ks_bgm_muted'), '0', '取消静音须写入偏好 0');

  // ④ 场景降音：输入 / 加载 / 报告页 65%，降级为 .volume 平滑过渡
  A.bgmSetScene('focus');
  assert.equal(A.bgmSnapshot().target, 0.65);
  assert.equal(A.bgmSnapshot().scene, 'focus');
  await sleep(600);
  assert.ok(Math.abs(el.volume - 0.65) < 0.02, `.volume 须平滑收敛到 65%（实际 ${el.volume}）`);
  const before = el.currentTime;
  // 返回首页：回升 100%
  A.bgmSetScene('home');
  await sleep(600);
  assert.ok(Math.abs(el.volume - 1) < 0.02, `回首页须平滑回升 100%（实际 ${el.volume}）`);

  // ⑤ 全局静音：暂停出声 + 偏好 1；再点开关：续播且时间不归零
  A.bgmToggle();
  assert.equal(store.get('ks_bgm_muted'), '1');
  await sleep(300);
  assert.equal(A.bgmSnapshot().state, 'muted', '静音后状态须为 muted');
  assert.equal(el.muted, true, '静音须由元素兜底闭音');
  assert.equal(el.paused, false, '静音不暂停（时间轴照常推进，取消静音原地续播）');
  assert.ok(Math.abs(el.volume) < 0.02, `静音须淡出到 0（实际 ${el.volume}）`);
  A.bgmToggle();
  el.__ok();
  await sleep(500);
  assert.equal(A.bgmSnapshot().state, 'playing');
  assert.equal(store.get('ks_bgm_muted'), '0');
  assert.ok(el.currentTime > before, '续播时间须持续推进（不归零）');
  assert.equal(A.bgmSnapshot().instanceId, 'ks-bgm-root-singleton-v1', '实例号须恒定');

  // ⑥ 首次页面手势（非开关点击）唤醒：待播态下任意交互即播放
  A.bgmToggle(); // 静音
  await sleep(300);
  el.__pending.length = 0;
  A.bgmToggle(); // 取消静音 → play 待决
  await sleep(30);
  assert.equal(el.playCalls.length, 4);
  el.__notAllowed(); // 这次被拦截 ⇒ 待播
  await sleep(30);
  assert.equal(A.bgmSnapshot().state, 'blocked');
  const gestures = docListeners.click || [];
  assert.equal(gestures.length, 1, '须注册 click 手势监听');
  gestures[0]({ target: { closest: () => null } });
  assert.equal(el.playCalls.length, 5, '首次页面交互须唤醒播放');
  el.__ok();
  await sleep(30);
  assert.equal(A.bgmSnapshot().state, 'playing');

  // ⑦ 开关自身点击须被手势监听避让（防止先唤醒再翻转）
  A.bgmToggle(); await sleep(300);
  assert.equal(A.bgmSnapshot().state, 'muted');
  el.__pending.length = 0;
  A.bgmToggle(); // unmute → play 待决
  el.__ok();
  await sleep(30);
  assert.equal(A.bgmSnapshot().state, 'playing', '取消静音后须恢复播放');
  // ⑦ 手势避让：开关自身的 pointerup 不得触发额外 play
  (docListeners.pointerup[0])({ target: { closest: (sel) => (sel === '[data-ks-bgm-switch]' ? {} : null) } });
  assert.equal(el.playCalls.length, 6, '开关自身点击不得被手势监听重复唤醒');
});

test('E172.6-行为 iOS 兼容：.volume 只读（赋值抛错）时静默容错，不致崩溃也不误静音', async () => {
  const created = [];
  globalThis.localStorage = { getItem: () => '0', setItem: () => {} };
  globalThis.document = {
    createElement: () => { const el = new FakeAudio(); Object.defineProperty(el, 'volume', { get: () => 1, set: () => { throw new TypeError('volume is read-only'); } }); created.push(el); return el; },
    body: { appendChild: () => {} },
    documentElement: { dataset: {} },
    addEventListener: () => {},
  };
  // 换一个全新模块实例做隔离（单例状态不串台）
  const B = await import(`../web/src/lib/ambientAudio.ts?ios=${Date.now()}`);
  B.bgmInit();
  const el = created[0];
  el.__ok();
  await sleep(30);
  assert.equal(B.bgmSnapshot().state, 'playing', 'volume 只读不得阻断播放');
  B.bgmSetScene('focus');
  await sleep(120);
  assert.equal(B.bgmSnapshot().target, 0.65, '目标音量照常 65%（实际音量由系统决定，绝不抛错）');
  B.bgmToggle();
  await sleep(320);
  assert.equal(B.bgmSnapshot().state, 'muted', '静音照常生效');
  assert.equal(el.muted, true);
});
