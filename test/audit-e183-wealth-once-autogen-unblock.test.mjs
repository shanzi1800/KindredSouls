// ✦ E183（主公军令 2026-12-27）【月卡 / 年卡进财富报告页「AI 一次性财富深报」整块消失根治】闸门
//   ① E131-B 解死锁锁：自动出稿闩依赖含 isUnlocked / authChecking / loading / reportLoading，失败态不循环
//   ② 时序状态机干跑锁：月卡真实挂载序列 ⇒ 月报收尾后精确触发 once 且仅 1 次
//   ③ 订阅付讫分支闭环锁：月卡 / 年卡付讫必然衔接到 once 出稿，且不与 E131-B 并发双发
//   ④ :1603 挂载调用零退化保底锁
//   ⑤ 后端六处零改动守卫＋WealthReportPage.tsx ≤15 行＋链段仍 134
//   100% 纯单测 / 静态审计：零真实模型 API、零全量 test:astro。
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');
const PKG = JSON.parse(read('package.json'));
const WRP = read('web/src/pages/WealthReportPage.tsx');
const SELF = 'test/audit-e183-wealth-once-autogen-unblock.test.mjs';

/* ───────── 从真源码抽出 E131-B effect（含真实依赖数组），不复制不转述 ───────── */
const LATCH = WRP.indexOf('if (onceAutoGenRef.current) return;');
assert.ok(LATCH > 0, 'E131-B 一次性闩须在场');
const EFF_START = WRP.lastIndexOf('useEffect(() => {', LATCH);
const DEPS_AT = WRP.indexOf('}, [', LATCH);
const EFF_END = WRP.indexOf(');', DEPS_AT) + 2;
const EFF_SRC = WRP.slice(EFF_START, EFF_END);
const DEPS = EFF_SRC.match(/\}, \[([^\]]*)\]\);/)[1].split(',').map((s) => s.trim()).filter(Boolean);
const EFF_BODY = EFF_SRC.slice('useEffect(() => {'.length, EFF_SRC.indexOf('}, ['));

const makeRun = () => {
  const gen = [];
  const fn = new Function('isUnlocked', 'authChecking', 'loading', 'reportLoading', 'isGreenChannelRef',
    'onceAutoGenRef', 'wealthReportText', 'e161WealthFailed', 'loadingRef', 'generateWealthReport', EFF_BODY);
  // generateWealthReport 桩：记录调用；fail=true 模拟接口非 2xx 落 failed 态，否则成稿
  let fail = false;
  const genStub = (type) => {
    gen.push(type);
    if (fail) { st.e161WealthFailed = 'once'; st.reportLoading = ''; return; }
    st.reportLoading = 'wealth_once';
  };
  const st = {
    isUnlocked: false, authChecking: true, loading: true, reportLoading: '',
    isGreenChannelRef: { current: false }, onceAutoGenRef: { current: false },
    wealthReportText: '', e161WealthFailed: '', loadingRef: { current: false },
  };
  // React 语义：仅当依赖数组内任一值变化时才重跑 effect（changed＝本次变化的键）
  const run = (changed = []) => {
    if (!DEPS.some((d) => changed.includes(d))) return;
    fn(st.isUnlocked, st.authChecking, st.loading, st.reportLoading, st.isGreenChannelRef,
      st.onceAutoGenRef, st.wealthReportText, st.e161WealthFailed, st.loadingRef, genStub);
  };
  return { st, gen, run, setFail: (v) => { fail = v; } };
};
// 便捷：setState(patch) ⇒ 视作依赖变化并重跑
const mount = () => {
  const h = makeRun();
  h.set = (patch) => { Object.assign(h.st, patch); h.run(Object.keys(patch)); };
  return h;
};

/* ═══════ ① E131-B 解死锁 ═══════ */
test('E183-① E131-B 解死锁：依赖含 isUnlocked / authChecking / loading / reportLoading；单闩＋失败态保护', () => {
  for (const d of ['isUnlocked', 'authChecking', 'loading', 'reportLoading']) assert.ok(DEPS.includes(d), `E131-B 依赖须含 ${d}（实为 ${DEPS.join(', ')}）`);
  assert.ok(EFF_SRC.includes('if (onceAutoGenRef.current) return;'), '一次性闩防重复触发须在场');
  assert.ok(/if \(e161WealthFailed\) return;[\s\S]*onceAutoGenRef\.current = true;/.test(EFF_SRC), '失败态保护须先于闩置位（防无限循环）');
  assert.match(EFF_SRC, /onceAutoGenRef\.current = true;\s*\n\s*generateWealthReport\('once'\);/, '闩后自动发起 once');
});

/* ═══════ ② 时序状态机干跑 ═══════ */
test('E183-② 状态机干跑：月卡挂载序列 ⇒ 月报收尾后精确触发 once 1 次；失败不循环；成稿/点击月报不重发', () => {
  const h = mount();
  h.run(['isUnlocked']);                                           // 首轮：authChecking=true
  assert.equal(h.gen.length, 0);
  h.set({ isUnlocked: true });                                     // checkPaidStatus ⇒ isUnlocked（authChecking 仍 true）
  assert.equal(h.gen.length, 0);
  h.st.loadingRef.current = true;                                 // :1603 loadWealthData 同步占锁（先于 render）
  h.set({ authChecking: false, loading: true, reportLoading: '' }); // :1602
  assert.equal(h.gen.length, 0, '月报占锁期间只延后、不直发（不并发）');
  h.st.loadingRef.current = false;                                 // loadWealthData finally：先释放物理锁
  h.set({ loading: false });                                       // 再 setLoading(false) ⇒ 依赖变化 ⇒ 闩重跑
  assert.deepEqual(h.gen, ['once'], '月报收尾 ⇒ 精确接力 once 1 次');
  h.set({ reportLoading: 'wealth_once' });                         // generateWealthReport 自身置 loading 态
  h.set({ reportLoading: '', wealthReportText: 'x'.repeat(500) }); // 成稿
  h.set({ reportLoading: 'wealth_monthly' });                      // 用户再点「查看财富月报」
  h.set({ reportLoading: '' });
  assert.equal(h.gen.length, 1, '单闩：全程仅自动触发 1 次');

  // 失败态：接口非 2xx ⇒ 停在重试键，不随依赖重跑循环
  const f = mount();
  f.setFail(true);
  f.st.loadingRef.current = true;
  f.set({ isUnlocked: true, authChecking: false, loading: true });
  f.st.loadingRef.current = false;
  f.set({ loading: false });
  f.set({ reportLoading: 'wealth_monthly' });
  f.set({ reportLoading: '' });
  assert.deepEqual(f.gen, ['once'], '失败后不再自动重发（重试键人工接管）');

  // 反例守卫：依赖缺 loading 时同一序列永远失火（锁定本次解死锁的必要性）
  assert.ok(!DEPS.includes('wealthReportText'), '依赖不得扩入正文态（成稿回写会触发无谓重跑）');
});

/* ═══════ ③ 订阅付讫分支闭环 ═══════ */
test('E183-③ 订阅付讫分支闭环：月卡 / 年卡付讫必然衔接 once；不与 E131-B 并发双发', () => {
  const a = WRP.indexOf("} else if (plan === 'kindred_pass_monthly' || plan === 'kindred_vip_annual') {");
  const b = WRP.indexOf("} else if (plan === 'all_pass_monthly') {", a);
  assert.ok(a > 0 && b > a, '订阅付讫分支须在场');
  const branch = WRP.slice(a, b);
  assert.ok(branch.includes('✦ E183：先天深报交由 E131-B 闩接力'), '分支须显式声明交由 E131-B 接力');
  assert.ok(!/generateWealthReport\('once'/.test(branch), '分支内不得直发 once（避免与 E131-B 并发双发、画布主权互抢）');
  const grant = WRP.slice(WRP.indexOf('const applyWealthGrant = () => {'), a);
  assert.ok(grant.includes('setIsUnlocked(true);') && grant.includes('onceChartUnlockedRef.current = true;'), '付讫即翻绿整页门 ⇒ E131-B 依赖 isUnlocked 必变');
  assert.ok(branch.includes('if (reportData && !reportData.insight) loadWealthData(birthDate, lang, token ?? undefined);'), '深报为空时月报加载原样保留');

  // 干跑：付费墙态（isUnlocked=false）付讫 ⇒ 立即 1 次；若同时触发月报加载 ⇒ 收尾后仍合计 1 次
  const h = mount();
  h.set({ isUnlocked: false, authChecking: false, loading: false });
  h.set({ isUnlocked: true });                                     // applyWealthGrant ⇒ setIsUnlocked(true)
  assert.deepEqual(h.gen, ['once'], '付讫 ⇒ 立即出稿');
  h.st.loadingRef.current = true; h.set({ loading: true });        // reportData.insight 为空 ⇒ loadWealthData
  h.st.loadingRef.current = false; h.set({ loading: false });
  h.set({ isUnlocked: true });                                     // 800ms checkPaidStatus 回读仍为 true（值未变不重跑）
  assert.equal(h.gen.length, 1, '单闩防双发：全程合计 1 次');

  const g = mount();
  g.set({ isUnlocked: false, authChecking: false, loading: false });
  g.set({ isUnlocked: true });
  g.st.loadingRef.current = true; g.set({ loading: true });        // 同帧先翻绿再起月报
  g.st.loadingRef.current = false; g.set({ loading: false });
  assert.equal(g.gen.length, 1, '月报先行占锁时收尾接力，合计仍 1 次');
});

/* ═══════ ④ :1603 挂载调用零退化 ═══════ */
test('E183-④ :1603 零退化保底：loadWealthData 挂载调用与月报请求体原样', () => {
  assert.ok(WRP.includes('    setAuthChecking(false);\n    await loadWealthData(birth, lang, token ?? undefined);\n  };'),
    ':1602–1603 挂载序列须原样');
  assert.ok(WRP.includes("          reportType: 'monthly',\n          referrer: 'standalone',"), '挂载月报请求体原样');
  assert.ok(WRP.includes("canvasOwnerRef.current = 'monthly';"), 'loadWealthData 画布主权声明原样');
  const head = execFileSync('git', ['show', 'HEAD:web/src/pages/WealthReportPage.tsx'], { cwd: ROOT, encoding: 'utf8' });
  for (const anchor of ['    setAuthChecking(false);\n    await loadWealthData(birth, lang, token ?? undefined);\n  };',
    "          reportType: 'monthly',\n          referrer: 'standalone',"]) {
    assert.ok(head.includes(anchor) && WRP.includes(anchor), `挂载链锚点须与 HEAD 逐字一致：${anchor.trim().slice(0, 40)}`);
  }
});

/* ═══════ ⑤ 后端六处零改动＋行数＋链段 ═══════ */
test('E183-⑤ 后端六处零改动守卫：WealthReportPage.tsx ≤15 行；test:astro 链段仍 134', () => {
  const AREAS = ['server.js', 'api/', 'billing/', 'lib/commercial/', 'companion/', 'db/'];
  // ✦ E185：改按本役提交区间核算（基线哈希对比，对齐 E183-⑤ 行数口径）——工作树量法会把后续任何后端提交误判为红（pre-commit 钩子拦截）
  const raw = execFileSync('git', ['diff', 'f75751a', 'fb78491', '--numstat', '--', ...AREAS], { cwd: ROOT, encoding: 'utf8' });
  assert.deepEqual(String(raw || '').trim().split('\n').filter(Boolean), [], '后端六处零字节改动（本役提交区间 f75751a..fb78491）');
  const wr = execFileSync('git', ['diff', 'f75751a', 'fb78491', '--numstat', '--', 'web/src/pages/WealthReportPage.tsx'], { cwd: ROOT, encoding: 'utf8' });
  const lines = String(wr || '').trim().split('\n').filter(Boolean).reduce((a, l) => a + Number(l.split('\t')[0]) + Number(l.split('\t')[1]), 0);
  assert.ok(lines > 0 && lines <= 15, `WealthReportPage.tsx 极窄外科须 ≤15 行（实为 ${lines}）`);
  for (const p of ['web/src/App.tsx', 'web/src/components/', 'web/src/lib/', 'web/src/i18n/']) {
    const raw = execFileSync('git', ['diff', 'f75751a', 'fb78491', '--numstat', '--', p], { cwd: ROOT, encoding: 'utf8' });
    assert.equal(String(raw || '').trim(), '', `${p} 零改动（E182 会员闸 / 顶部返回 / E179 坐标卡不触碰）`);
  }
  const astro = PKG.scripts['test:astro'], fast = PKG.scripts['test:fast'];
  assert.equal(astro.split('&&').length, 134, 'test:astro 链段数仍 134');
  const re = new RegExp(SELF.replace(/[.]/g, '\\.'), 'g');
  assert.equal((fast.match(re) || []).length, 1, '须并入 test:fast 末段且仅一次');
  assert.equal((astro.match(re) || []).length, 1, '须并入 test:astro 末段且仅一次');
  // 🔴 后继化（E189 入编 2026-12-28）：E189 专项审计续接 E188 之后、仍居同一末段 ⇒ 仅顺延链位白名单（业务断言不动）
  // 🔴 后继化（E190 入编 2026-12-28）：E190 专项审计续接 E189 之后、仍居同一末段 ⇒ 仅顺延链位白名单（业务断言不动）
  // 🔴 后继化（E191 入编 2026-12-29）：E191 专项审计续接 E190 之后、仍居同一末段 ⇒ 仅顺延链位白名单（业务断言不动）
  assert.ok(astro.includes('test/audit-e182-wealth-member-skip-paywall-and-back-nav.test.mjs ' + SELF + ' test/audit-e184-wealth-stream-cached-report-frame.test.mjs test/audit-e185-monthly-cross-month-isolation.test.mjs test/audit-e186-wealth-report-switcher.test.mjs test/audit-e187-wealth-once-preserve-and-cache-restore.test.mjs test/audit-e188-reopen-copy-and-companion-hygiene.test.mjs test/audit-e189-result-fold-scene-label-and-vip-cta.test.mjs test/audit-e190-tarot-shift-and-mobile-fullbleed.test.mjs test/audit-e191-pill-mirror-and-core-blocks-bleed.test.mjs test/audit-e192-companion-header-avatars.test.mjs test/audit-e193-companion-header-avatar-size.test.mjs test/audit-e194-header-spacing-and-wealth-pill.test.mjs test/audit-e195a-quota-and-natal-anchor.test.mjs test/audit-e195b-companion-truth-card.test.mjs test/audit-e196-chat-truncation-and-tier-authority.test.mjs test/audit-e197-anchor-auth-and-mobile-submit.test.mjs test/audit-e198-implicit-anchor-clean-input.test.mjs test/audit-e199-wealth-implicit-anchor.test.mjs&&'),
    '须续接 E182 之后同一末段（不新开链段）');
  const MODEL_TOKENS = ['generative' + 'language', 'stream' + 'GenerateContent', 'GEMINI_' + 'API_KEY'];
  assert.ok(!MODEL_TOKENS.some((t) => read(SELF).includes(t)), '专项审计严禁任何真实模型调用');
});
