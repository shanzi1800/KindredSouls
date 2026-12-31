// 🐂 E174（主公军令 2026-12-26）：首页按钮灵宠待机大动作 × 触发节律 × 伴音精修专项守卫
// 锁定：① Milo 双气泡 DOM/CSS 与远漂距离、破裂波纹、高可见金尘数、防裁切层级
//      ② Sophia 独立左右耳贴图与零四耳重影实现、±16~20° 错拍连抖
//      ③ scheduleIdle 新区间（首 4~6s / 后续 10~14s / 3.0s 动作窗）与防重入护栏
//      ④ 伴音 AudioContext 手势解封、ks_bgm_muted 联动、主增益 0.42＋限幅、reduced-motion 全静默
//      ⑤ 素材严格二值互补（去耳本体＋两片耳贴图）与视觉零回归红线、链段 134
// 说明：本审计只读源码与静态资产，零网络、零模型调用；全量 test:astro 的历史存量红不在本役范围。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync, statSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (rel) => readFileSync(path.join(ROOT, rel), 'utf8');
const PKG = createRequire(import.meta.url)('../package.json');
const CARD = read('web/src/components/FamiliarHomeCard.tsx');
const CSS = read('web/src/App.css');
const SFX = read('web/src/lib/familiarSfx.ts');
const SELF = 'test/audit-e174-familiar-idle-fx-audio.test.mjs';
const bare = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '');
const CSS_BARE = bare(CSS);
const CARD_BARE = bare(CARD);
const count = (s, sub) => s.split(sub).length - 1;

/** 纯 Node 读 WebP（VP8L / VP8 / VP8X）宽高，零依赖 */
function webpSize(rel) {
  const b = readFileSync(path.join(ROOT, rel));
  assert.equal(b.toString('ascii', 0, 4), 'RIFF');
  assert.equal(b.toString('ascii', 8, 12), 'WEBP');
  const chunk = b.toString('ascii', 12, 16);
  if (chunk === 'VP8L') {
    const v = b.readUInt32LE(21);
    return [1 + (v & 0x3fff), 1 + ((v >> 14) & 0x3fff)];
  }
  if (chunk === 'VP8 ') {
    const w = b.readUInt16LE(26) & 0x3fff, h = b.readUInt16LE(28) & 0x3fff;
    return [w, h];
  }
  if (chunk === 'VP8X') {
    return [1 + b.readUIntLE(24, 3), 1 + b.readUIntLE(27, 3)];
  }
  return null;
}
/** 抽规则体（取源序最后一个 —— E174 规则置于文件末尾，靠源序覆盖旧值） */
function rule(sel) {
  const esc = sel.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const all = [...CSS_BARE.matchAll(new RegExp(`(^|\\n)${esc}\\s*\\{([^}]*)\\}`, 'gm'))];
  return all.length ? all[all.length - 1][2] : null;
}
function decl(body, prop) {
  if (!body) return undefined;
  const m = new RegExp(`(?:^|;)\\s*${prop}\\s*:\\s*([^;]+)`).exec(body);
  return m ? m[1].trim() : undefined;
}
/** 取 @keyframes 正文 */
function frames(name) {
  const m = new RegExp(`@keyframes\\s+${name}\\s*\\{([\\s\\S]*?)\\n\\}`, 'm').exec(CSS_BARE);
  return m ? m[1] : null;
}
/** 取 TSX 中某个 className span 的正文（首个匹配） */
function spanOf(cls) {
  const m = new RegExp(`<span className="${cls}"[^>]*>([\\s\\S]*?)</span>`).exec(CARD_BARE);
  return m ? m[1] : null;
}

/* ═══════════ ① Milo 双星芒气泡 ═══════════ */
test('E174-① Milo 主副双气泡 DOM：主 30px / 副 20px，各自 ring＋金尘，零遮挡铁律', () => {
  const main = spanOf('ks-fam-pop ks-fam-pop-main');
  const sub = spanOf('ks-fam-pop ks-fam-pop-sub');
  assert.ok(main, '缺主气泡容器 .ks-fam-pop-main');
  assert.ok(sub, '缺副气泡容器 .ks-fam-pop-sub');
  for (const [name, s, n] of [['主泡', main, 8], ['副泡', sub, 6]]) {
    assert.equal(count(s, 'className="ks-fam-pop-bub"'), 1, `${name} 须恰 1 颗气泡本体`);
    assert.equal(count(s, 'className="ks-fam-pop-ring"'), 1, `${name} 须恰 1 圈破裂波纹`);
    assert.equal(count(s, 'className="ks-fam-pop-dust"'), n, `${name} 金尘须恰 ${n} 颗`);
  }
  assert.ok(CARD_BARE.includes('data-testid="familiar-spark"') && CARD_BARE.includes('data-testid="familiar-spark-sub"'));
  // 特效层物理穿透：气泡/金尘一律 pointer-events:none，绝不遮挡按钮点击或文字
  assert.equal(decl(rule('.ks-fam-pop'), 'pointer-events'), 'none', '气泡层须物理穿透');
  assert.equal(decl(rule('.ks-fam-pop'), 'overflow'), 'visible', '气泡层须强制 overflow:visible');
  assert.equal(decl(rule('.ks-fam-pop'), 'z-index'), '20', '气泡层 z-index 须严格居顶（根因：旧版 auto 被本体 z2 / 眨眼 z3 盖住）');
  assert.ok(Number(decl(rule('.ks-fam-pop'), 'z-index')) > 4, '气泡层须高于耳层 z4');
  assert.equal(decl(rule('.ks-fam-breakout'), 'overflow'), 'visible', '根容器同样不得裁断气泡');
  const dustRule = rule('.ks-fam-pop .ks-fam-pop-dust');
  assert.equal(decl(dustRule, 'pointer-events'), 'none', '金尘须物理穿透');
  assert.equal(decl(dustRule, 'animation-delay'), '0s', '须洗掉 E114 旧 nth-child 延迟残留');
});

test('E174-② 双泡规格与远漂距离：桌面主 ≥90px / 副 ≥68px，移动主 ≥70px / 副 ≥60px', () => {
  assert.match(rule('.ks-fam-pop') || '', /width:\s*30px/, '主泡直径须 28~32px');
  assert.match(rule('.ks-fam-pop') || '', /height:\s*30px/);
  assert.match(rule('.ks-fam-pop-sub') || '', /width:\s*20px/, '副泡直径须 18~22px');
  assert.match(rule('.ks-fam-pop-sub') || '', /height:\s*20px/);
  // 高通透晶蓝＋香槟金双层发光边＋4 角星芒核心
  assert.ok(/radial-gradient\(circle at 34% 28%/.test(rule('.ks-fam-pop .ks-fam-pop-bub') || ''), '缺高通透晶蓝径向渐变');
  assert.match(decl(rule('.ks-fam-pop .ks-fam-pop-bub'), 'border') || '', /2px solid/, '缺香槟金双层发光边');
  assert.ok(frames('ksFamPopMainBub') && frames('ksFamPopSubBub'), '缺主/副泡漂浮 keyframes');
  assert.ok(CSS_BARE.includes('clip-path: polygon(50% 0%, 58% 42%'), '缺 4 角星芒核心');
  const d = (dx, dy) => Math.hypot(dx, dy);
  // 从 keyframes 末尾位移取真值
  const mainEnd = /100%\s*\{[^}]*translate\(62px, -80px\)/.test(frames('ksFamPopMainBub') || '');
  const subEnd = /100%\s*\{[^}]*translate\(44px, -64px\)/.test(frames('ksFamPopSubBub') || '');
  assert.ok(mainEnd && subEnd, '桌面主/副泡终点位移须为 62,-80 / 44,-64');
  assert.ok(d(62, 80) >= 90 && d(62, 80) <= 110, '主泡桌面远漂须 90~110px');
  assert.ok(d(44, 64) >= 68 && d(44, 64) <= 85, '副泡桌面远漂须 68~85px');
  const mm = frames('ksFamPopMainBubMobile'), sm = frames('ksFamPopSubBubMobile');
  assert.ok(mm && /translate\(48px, -62px\)/.test(mm) && sm && /translate\(35px, -51px\)/.test(sm), '移动端须走缩放版 keyframes');
  assert.ok(d(48, 62) >= 70 && d(48, 62) <= 88, '主泡移动远漂须 70~88px');
  assert.ok(d(35, 51) >= 60, '副泡移动远漂须 ≥60px');
  assert.match(CSS_BARE, /@media \(max-width: 767px\)\s*\{[\s\S]*?ksFamPopMainBubMobile/);
  // 副泡延迟 9%×3s = 270ms（军令 220~320ms）
  assert.match(frames('ksFamPopSubBub') || '', /0%, 9%\s*\{ opacity: 0;/);
  // 破裂波纹与金尘放射
  assert.ok(frames('ksFamPopMainRing') && frames('ksFamPopSubRing'), '缺双泡破裂波纹 ring burst');
  assert.match(frames('ksFamPopDustBurst') || '', /84%\s*\{ opacity: 0\.92;/, '金尘须提前完成放射形成醒目峰值帧');
  const vec = (cls, i) => new RegExp(`\\.${cls}\\s+\\.ks-fam-pop-dust:nth-child\\(${i}\\)\\s*\\{[^}]*--dx`).test(CSS_BARE);
  for (let i = 3; i <= 10; i++) assert.ok(vec('ks-fam-pop-main', i), `缺主泡第 ${i - 2} 颗金尘放射向量`);
  for (let i = 3; i <= 8; i++) assert.ok(vec('ks-fam-pop-sub', i), `缺副泡第 ${i - 2} 颗金尘放射向量`);
});

test('E174-③ Milo 坏笑与尾巴幅度、3.0s 单源时间轴', () => {
  assert.match(rule('.ks-fam-milo.ks-fam-idle .ks-fam-breathe') || '', /animation:\s*ksFamMiloSmirkE174 3s/, '坏笑须走 E174 增强版 3s');
  const smirk = frames('ksFamMiloSmirkE174') || '';
  assert.match(smirk, /translateY\(-9px\) rotate\(-8deg\)/, '坏笑须上扬 8~10px＋侧倾 7~9°');
  assert.match(smirk, /translateY\(3px\)/, '坏笑须有蓄力微沉');
  const flick = frames('ksFamMiloTailFlickE174') || '';
  assert.match(flick, /rotate\(12deg\)/, '尾巴甩动峰值须 ±10~12°');
  assert.match(flick, /rotate\(-6deg\)/, '尾巴须弹性阻尼回摆');
  const blink = frames('ksFamIdleBlinkE174') || '';
  assert.match(blink, /28%, 70% \{ opacity: 1; \}/, '眯眼坏笑帧须稳定停留约 1.26s');
  for (const sel of ['.ks-fam-milo.ks-fam-idle .ks-fam-pop-main .ks-fam-pop-bub',
    '.ks-fam-milo.ks-fam-idle .ks-fam-pop-sub .ks-fam-pop-bub',
    '.ks-fam-sophia.ks-fam-idle .ks-fam-breathe',
    '.ks-fam-gemglow', '.ks-fam-gempulse']) {
    assert.match(rule(sel) || '', /animation:\s*[\w]+ 3s/, `${sel} 时长须统一 3s`);
  }
});

/* ═══════════ ② Sophia 独立双耳 ═══════════ */
test('E174-④ Sophia 去耳本体＋独立左右耳素材：严格二值互补、720×530 无损 WebP', () => {
  const assets = {
    'familiar_sophia_noears.webp': '去耳本体',
    'familiar_sophia_blink_noears.webp': '去耳眨眼帧',
    'familiar_sophia_ear_left.webp': '独立左耳',
    'familiar_sophia_ear_right.webp': '独立右耳',
  };
  for (const [f, label] of Object.entries(assets)) {
    const rel = `web/src/assets/${f}`;
    assert.ok(existsSync(path.join(ROOT, rel)), `缺 ${label} 素材 ${f}`);
    assert.deepEqual(webpSize(rel), [720, 530], `${label} 须 720×530 同画布`);
    assert.ok(statSync(path.join(ROOT, rel)).size > 1000, `${label} 不得为空图`);
  }
  assert.ok(CARD_BARE.includes("import sophiaNoEars from '../assets/familiar_sophia_noears.webp'"));
  assert.ok(CARD_BARE.includes("import sophiaBlinkNoEars from '../assets/familiar_sophia_blink_noears.webp'"));
  assert.ok(CARD_BARE.includes("import sophiaEarLeft from '../assets/familiar_sophia_ear_left.webp'"));
  assert.ok(CARD_BARE.includes("import sophiaEarRight from '../assets/familiar_sophia_ear_right.webp'"));
  assert.match(CARD_BARE, /className="ks-fam-img" src=\{ip === 'Milo' \? miloSprite : sophiaNoEars\}/, 'Sophia 本体须换去耳版');
  assert.match(CARD_BARE, /className="ks-fam-img-blink" src=\{ip === 'Milo' \? miloBlink : sophiaBlinkNoEars\}/, 'Sophia 眨眼帧须去耳');
  assert.ok(/(?=[\s\S]*familiar-ear-left)(?=[\s\S]*familiar-ear-right)[\s\S]*/.test(CARD_BARE));
  assert.ok(CARD_BARE.includes('data-testid="familiar-ear-left"') && CARD_BARE.includes('data-testid="familiar-ear-right"'));
  // 旧单块同源帧耳层视觉退役（e114/e153 静态契约保留，零新红）
  assert.equal(decl(rule('.ks-fam-ears'), 'display'), 'none', '旧 ears 同源帧层须 display:none 退役（防四耳重影）');
  assert.match(CARD_BARE, /data-e174-retired="1"/);
  const ear = rule('.ks-fam-ear');
  assert.equal(decl(ear, 'z-index'), '4', '独立耳层须压过本体 z2 / 眨眼 z3');
  assert.equal(decl(ear, 'pointer-events'), 'none');
  assert.equal(decl(rule('.ks-fam-ear-left'), 'transform-origin'), '20% 18%', '左耳须锚左耳根支点');
  assert.equal(decl(rule('.ks-fam-ear-right'), 'transform-origin'), '51% 18%', '右耳须锚右耳根支点');
});

test('E174-⑤ 双耳错拍连抖 ±16~20° 与 live 共鸣、reduced-motion 静止保真', () => {
  const l = frames('ksFamEarLeftShake') || '', r = frames('ksFamEarRightShake') || '';
  assert.ok(l && r, '缺左右耳独立 keyframes');
  const angles = (s) => [...s.matchAll(/rotate\((-?\d+(?:\.\d+)?)deg\)/g)].map((m) => Math.abs(Number(m[1])));
  assert.ok(Math.max(...angles(l)) >= 16 && Math.max(...angles(l)) <= 20, '左耳峰值须 16~20°');
  assert.ok(Math.max(...angles(r)) >= 16 && Math.max(...angles(r)) <= 20, '右耳峰值须 16~20°');
  assert.match(l, /12%\s*\{ transform: rotate\(-19deg\)/, '左耳须先向外俏皮一撇');
  assert.match(r, /18%\s*\{ transform: rotate\(18deg\)/, '右耳须错拍外撇');
  assert.ok(angles(l).filter((a) => a >= 10).length >= 3, '左耳须交替轻抖两下以上');
  assert.ok(angles(r).filter((a) => a >= 10).length >= 3, '右耳须交替轻抖两下以上');
  assert.match(rule('.ks-fam-sophia.ks-fam-idle .ks-fam-ear-left') || '', /animation:\s*ksFamEarLeftShake 3s/);
  assert.match(rule('.ks-fam-sophia.ks-fam-idle .ks-fam-ear-right') || '', /animation:\s*ksFamEarRightShake 3s/);
  assert.match(rule('.ks-fam-sophia.ks-fam-live .ks-fam-ear-left,\n.ks-fam-sophia.ks-fam-live .ks-fam-ear-right') || CSS_BARE, /ksFamEarLean/);
  const rm = /@media \(prefers-reduced-motion: reduce\)\s*\{([\s\S]*?)\n\}/g;
  const blocks = [...CSS_BARE.matchAll(rm)].map((m) => m[1]);
  const e174rm = blocks.find((b) => b.includes('.ks-fam-ear { animation: none !important; }'));
  assert.ok(e174rm, 'reduced-motion 须只停耳层动画、不隐藏耳层（去耳本体＋静止耳层仍合成完整一只猫）');
  assert.ok(e174rm.includes('.ks-fam-pop, .ks-fam-gemglow, .ks-fam-gempulse { display: none; }'), 'reduced-motion 须隐藏特效层');
});

/* ═══════════ ③ 调度节律 ═══════════ */
test('E174-⑥ scheduleIdle 新区间：首 4~6s / 后续 10~14s / 3.0s 动作窗 + 防重入护栏', () => {
  assert.match(CARD_BARE, /\? 4000 \+ Math\.floor\(Math\.random\(\) \* 2001\)/, '首次触发须 4000 + 0~2000ms');
  assert.match(CARD_BARE, /: 10000 \+ Math\.floor\(Math\.random\(\) \* 4001\)/, '后续静默间隔须 10000 + 0~4000ms');
  assert.match(CARD_BARE, /\}, FAMILIAR_IDLE_MS\);/, '回落计时器须走 3.0s 单源常量');
  assert.ok(CARD_BARE.includes('idleBusyRef'), '缺动作播放中防重入护栏');
  assert.match(CARD_BARE, /if \(idleBusyRef\.current\) return;/);
  assert.match(CARD_BARE, /idleBusyRef\.current = false;/);
  assert.ok(!/15000 \+ Math\.floor|25000 \+ Math\.floor|2400\);/.test(CARD_BARE), '旧 15~20s / 25~30s / 2.4s 参数须全数退役');
  assert.equal(SFX.match(/export const FAMILIAR_IDLE_MS = (\d+);/)?.[1], '3000');
  // E113 断链根因守备：回落终点才自续下一轮，触发回调内绝不清 idleOffTimer
  const sched = /const scheduleIdle = useCallback\(\(\) => \{([\s\S]*?)\n  \}, \[\]\);/.exec(CARD_BARE)?.[1] || '';
  assert.ok(!sched.slice(0, sched.indexOf('idleTimer.current = setTimeout')).includes('clearTimeout(idleOffTimer'), '不得在计程开头清回落计时器');
  assert.ok(sched.includes('scheduleIdle();'), '回落终点须自续下一轮');
});

/* ═══════════ ④ 伴音 ═══════════ */
test('E174-⑦ 伴音解封与静音联动：手势内 resume、主增益 0.42＋限幅、ks_bgm_muted 实时读', () => {
  assert.match(SFX, /export const FAMILIAR_SFX_MASTER_GAIN = 0\.42;/, '主增益须从 0.15 提至 0.42');
  assert.match(SFX, /export const FAMILIAR_SFX_MUTED_KEY = 'ks_bgm_muted';/, '须实时读 E172.6 全局静音键');
  assert.ok(SFX.includes('export function familiarSfxMuted()'), '缺静音守卫函数');
  assert.match(SFX, /window\.localStorage\.getItem\(FAMILIAR_SFX_MUTED_KEY\) === '1'/);
  assert.ok(SFX.includes('prefers-reduced-motion: reduce'), '静音守卫须并入 reduced-motion');
  assert.ok(/if \(familiarSfxMuted\(\)\) return;/.test(SFX) && count(SFX, 'if (familiarSfxMuted()) return;') === 2, '双伴音入口均须先过静音守卫');
  assert.ok(count(SFX, "ctx.state !== 'running'") === 2, '双伴音均须在 AudioContext 真正 running 时才发声');
  assert.ok(SFX.includes('export function unlockFamiliarAudio()'), '缺手势内解封导出');
  assert.match(SFX, /ctx\.state === 'suspended'.*resume\(\)/);
  assert.ok(/^bindUnlockOnce\(\);$/m.test(SFX), '模块加载即绑全局监听（根因：旧版只在 play 时绑定，非手势 resume 无效）');
  assert.match(SFX, /\['pointerdown', 'touchstart', 'keydown'\]/);
  assert.ok(CARD_BARE.includes('unlockFamiliarAudio()') && CARD_BARE.includes("window.addEventListener(ev, unlock"), '首页组件须显式接线全局交互解封');
  assert.ok(SFX.includes('createDynamicsCompressor()') && SFX.includes('limiter.threshold.value = -10'), '缺安全限幅防爆音');
  assert.ok(!/MASTER_GAIN = 0\.15|const MASTER_GAIN/.test(SFX), '旧 0.15 主增益须退役');
});

test('E174-⑧ 双伴音音色与双泡破裂帧对齐', () => {
  assert.equal(SFX.match(/export const FAMILIAR_POP_MAIN_S = ([\d.]+);/)?.[1], '1.95');
  assert.equal(SFX.match(/export const FAMILIAR_POP_SUB_S = ([\d.]+);/)?.[1], '2.25');
  // 3s 时间轴 65% / 75% 与 CSS ring/dust 峰值帧一致
  assert.match(frames('ksFamPopMainRing') || '', /65%\s*\{ opacity: 0\.98;/);
  assert.match(frames('ksFamPopSubRing') || '', /75%\s*\{ opacity: 0\.95;/);
  assert.ok(SFX.includes('playMiloBubblePop') && SFX.includes('playSophiaPurrChime'));
  assert.match(SFX, /\[1056, 0, 0\.62\], \[1584, 0\.09, 0\.40\], \[2112, 0\.18, 0\.26\]/, 'Sophia 须高八度泛音和弦多声部错落轻敲');
  assert.ok(SFX.includes('tone(ctx, out, \'sine\', 560, 1180'), 'Milo 须两段错峰咕噜上滑');
  assert.ok(count(SFX, "tone(ctx, out, 'triangle'") === 2, 'Milo 须两声清亮啵（主/副泡各一）');
  assert.equal(count(SFX, 'export function'), 4, '导出函数面须为 静音守卫/解封/双伴音 共 4 个');
});

/* ═══════════ ⑤ 红线与链段 ═══════════ */
test('E174-⑨ 全站红线零回归：支付沙箱、无 window.open 新增、E172/E173 零触碰', () => {
  assert.match(read('server.js'), /PAYMENT_MODE/, '支付模式仍由 server.js 定义（本役零触碰）');
  assert.ok(!/PAYMENT_MODE\s*=\s*['"]live/.test(CSS + CARD + SFX), '严禁切换真实扣款');
  assert.ok(!/window\.open/.test(CARD + SFX), '本役源码严禁 window.open');
  assert.ok(!/billing|commercial|stripe/i.test(CARD_BARE + SFX), '本役严禁触碰支付/订阅逻辑');
  // E172 星空/单实例音频与 E173.5 对话舱规则原文保真
  assert.ok(CSS_BARE.includes('.ks-chat-sheet'), 'E173 对话舱规则须零删除');
  assert.ok(CSS_BARE.includes('ksChatBreathe'), 'E173 头像呼吸动画须保留');
  assert.ok(CSS_BARE.includes('@media (min-width: 768px)'), 'E173.5 桌面断点须保留');
  assert.ok(CSS_BARE.includes('.ks-fam-breathe'), '常驻呼吸层须保留');
  assert.match(rule('.ks-fam-milo .ks-fam-img-blink') || '', /ksFamBlinkMilo 4\.7s/, '常驻瞬目互质错峰零改动');
  assert.match(rule('.ks-fam-sophia .ks-fam-img-blink') || '', /ksFamBlinkSophia 5\.3s/);
  assert.match(rule('.ks-fam-milo .ks-fam-tail') || '', /ksFamTailLeisurely 4\.8s/);
  assert.ok(CARD_BARE.includes('data-testid="familiar-chat-cta"') || CARD_BARE.includes('FamiliarChatSheet'), '对话舱接线须保留');
});

test('E174-⑩ 链位自保：接入 test:fast 与 test:astro 末段、链段仍 134、旧封存守卫顺延', () => {
  const fast = PKG.scripts['test:fast'], astro = PKG.scripts['test:astro'];
  assert.equal(count(fast, SELF), 1, 'test:fast 须接入且仅接入一次');
  assert.equal(count(astro, SELF), 1, 'test:astro 须接入且仅接入一次');
  assert.ok(fast.includes('test/audit-e173-familiar-avatar-tail.test.mjs ' + SELF), '须续接在 E173 审计之后（同一链段）');
  // 🔴 后继化 E175（入编 2026-12-26）：E175 专项审计续接同一末段 ⇒ 允许其后跟 E175 再接 && node --test
  // 🔴 后继化 E176（入编 2026-12-26）：E176 专项审计再续接同一末段 ⇒ 仅顺延链位白名单，不改业务逻辑
  // 🔴 后继化 E177（入编 2026-12-27）：E177 专项审计再续接同一末段 ⇒ 仅顺延链位白名单，不改业务逻辑
  // 🔴 后继化 E178（入编 2026-12-27）：E178 专项审计再续接同一末段 ⇒ 仅顺延链位白名单，不改业务逻辑
  // ✦ E179 后继化：E179 专项审计再续接同一末段 ⇒ 仅顺延链位白名单，不改业务逻辑
  // ✦ E180 后继化：E180 专项审计再续接同一末段 ⇒ 仅顺延链位白名单，不改业务逻辑
  assert.ok(astro.includes('test/audit-e173-familiar-avatar-tail.test.mjs ' + SELF + '&& node --test')
    || astro.includes('test/audit-e173-familiar-avatar-tail.test.mjs ' + SELF + ' test/audit-e175-soul-bond-v2.test.mjs&& node --test')
    || astro.includes('test/audit-e173-familiar-avatar-tail.test.mjs ' + SELF + ' test/audit-e175-soul-bond-v2.test.mjs test/audit-e176-chat-nonblocking-natal.test.mjs&& node --test')
    || astro.includes('test/audit-e173-familiar-avatar-tail.test.mjs ' + SELF + ' test/audit-e175-soul-bond-v2.test.mjs test/audit-e176-chat-nonblocking-natal.test.mjs test/audit-e177-chat-anti-assumption-thinking.test.mjs&& node --test')
  // 🔴 后继化（E189 入编 2026-12-28）：E189 专项审计续接 E188 之后、仍居同一末段 ⇒ 仅顺延链位白名单（业务断言不动）
  // 🔴 后继化（E190 入编 2026-12-28）：E190 专项审计续接 E189 之后、仍居同一末段 ⇒ 仅顺延链位白名单（业务断言不动）
  // 🔴 后继化（E191 入编 2026-12-29）：E191 专项审计续接 E190 之后、仍居同一末段 ⇒ 仅顺延链位白名单（业务断言不动）
    || astro.includes('test/audit-e173-familiar-avatar-tail.test.mjs ' + SELF + ' test/audit-e175-soul-bond-v2.test.mjs test/audit-e176-chat-nonblocking-natal.test.mjs test/audit-e177-chat-anti-assumption-thinking.test.mjs test/audit-e178-chat-compliance-safety.test.mjs test/audit-e179-coordinate-cards-and-three-tracks.test.mjs test/audit-e180-bundle3-scene-and-engine-triad.test.mjs test/audit-e181-bundle3-priority-and-cap3.test.mjs test/audit-e182-wealth-member-skip-paywall-and-back-nav.test.mjs test/audit-e183-wealth-once-autogen-unblock.test.mjs test/audit-e184-wealth-stream-cached-report-frame.test.mjs test/audit-e185-monthly-cross-month-isolation.test.mjs test/audit-e186-wealth-report-switcher.test.mjs test/audit-e187-wealth-once-preserve-and-cache-restore.test.mjs test/audit-e188-reopen-copy-and-companion-hygiene.test.mjs test/audit-e189-result-fold-scene-label-and-vip-cta.test.mjs test/audit-e190-tarot-shift-and-mobile-fullbleed.test.mjs test/audit-e191-pill-mirror-and-core-blocks-bleed.test.mjs test/audit-e192-companion-header-avatars.test.mjs test/audit-e193-companion-header-avatar-size.test.mjs test/audit-e194-header-spacing-and-wealth-pill.test.mjs test/audit-e195a-quota-and-natal-anchor.test.mjs test/audit-e195b-companion-truth-card.test.mjs test/audit-e196-chat-truncation-and-tier-authority.test.mjs test/audit-e197-anchor-auth-and-mobile-submit.test.mjs test/audit-e198-implicit-anchor-clean-input.test.mjs test/audit-e199-wealth-implicit-anchor.test.mjs&& node --test'), '须并入 test:astro 末段（不新开链段）');
  assert.equal(count(astro, '&&') + 1, 134, 'test:astro 链段数须保持 134');
  const guard = read('test/audit-e1726-global-bgm-sync.test.mjs');
  assert.ok(guard.includes('audit-e174-familiar-idle-fx-audio.test.mjs'), 'E172.6 链位白名单须按惯例顺延 E174 分支');
});
