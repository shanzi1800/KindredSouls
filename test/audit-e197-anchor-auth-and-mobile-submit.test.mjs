// ═══ E197 专项审计：会员锚定只认登录账号 ID × 日期校验显式报错与滚回 × 移动端安全区留白 × 禁区零改动 ═══
// 军令基线：main @ 0f1a28f（E196 提交）。纯本地断言：零网络、零模型调用、零 DDL。
//   ① 真实登录账号 ID 锁（严禁 ks_user_id 查 user_profiles；登录态切换重拉 / 退出清空；natal_anchor 缺失回退 birth_date 预填）
//   ② 日期校验显式渲染与滚回锁（报错条居按钮上方；shake 触发 scrollIntoView；修改日期自动清错）
//   ③ 移动端安全区留白锁（输入页表单容器 env(safe-area-inset-bottom) 底部留白）
//   ④ 七大禁区零改动守卫（提交区间版）＋ 入编两链、链段仍 134
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import path from 'node:path';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => readFileSync(path.join(ROOT, p), 'utf8');
const PKG = createRequire(import.meta.url)('../package.json');
const SELF = 'test/audit-e197-anchor-auth-and-mobile-submit.test.mjs';
const BASE = '0f1a28f'; // 军令基线（E196 提交）
const END = 'dc1e8c9'; // 🔴 后继化：E198 入编（2026-12-30）钉到本役（E197）提交哈希
const git = (...args) => execFileSync('git', args, { cwd: ROOT, encoding: 'utf8' });
/** 区间为空（提交前）⇒ 量暂存区相对基线；区间内已有提交 ⇒ 恒按 BASE..END 核算，不再回落暂存区 */
// 🛡️ E198 后继化（2026-12-30）：区间终点已钉哈希封箱 ⇒ 不再回落量暂存区（后续役对同路径的合法改动由各自专项审计把关）
const pick = (kind) => (...paths) => git('diff', kind, `${BASE}..${END}`, '--', ...paths);
const rg = pick('--numstat'); const names = pick('--name-only');
const numLines = (raw) => String(raw || '').trim().split('\n').filter(Boolean).reduce((a, l) => a + Number(l.split('\t')[0]) + Number(l.split('\t')[1]), 0);
const APP = read('web/src/App.tsx');
const CSS = read('web/src/App.css');
const slice = (src, from, to) => { const i = src.indexOf(from); assert.ok(i >= 0, `源码缺起点：${from.slice(0, 50)}`); const j = src.indexOf(to, i); assert.ok(j > i, `源码缺终点：${to.slice(0, 50)}`); return src.slice(i, j + to.length); };
/** 切片实跑前仅剥离 TS 类型标注（泛型 / 变量与参数标注），不改任何运行语义 */
const unTS = (s) => s
  .replace(/useState<[^>]*>/g, 'useState')
  .replace(/const (\w+): [A-Za-z |\[\]]+(?= = )/g, 'const $1')
  .replace(/\((\w+): [A-Za-z |0-9\[\]]+(?=[),])/g, '($1');
const e162TierOf = (await import('../web/src/lib/e162Sku.mjs')).e162TierOf;

test('E197-① 真实登录账号 ID 锁：会员锚定查询用登录会话 user.id（携带登录态 JWT 的客户端），严禁 ks_user_id；登录态切换重拉、退出清空；birth_date 回退预填', () => {
  const seg = slice(APP, 'const [e195AuthUid, setE195AuthUid]', '}, [e195AuthUid]);');
  assert.ok(!/\buserId\b/.test(seg) && !seg.includes('ks_user_id'), '会员锚定段不得再引用本地随机 userId / ks_user_id');
  assert.ok(!seg.includes('SUPABASE_REST_URL') && !seg.includes('fetch('), '改走携带登录态 JWT 的 Supabase 客户端（与 WealthReportPage 同款，RLS 放行）');
  assert.ok(seg.includes("supabase.auth.onAuthStateChange(") && seg.includes("session?.user?.id"), '须监听登录态并以会话 user.id 为准');
  // 源码切片实跑：假 supabase 记录 eq 参数与返回行；React.useEffect 收集后手动触发。
  //   e195AuthUid 由 useState 初值注入（闭包常量），登录 / 退出两个分支各跑一遍切片。
  const harness = (initialUid, session) => {
    const effects = []; const eqArgs = []; let authCb = null; let rows = [];
    const st = { uid: initialUid, member: 'untouched', anchor: 'untouched' };
    const supabase = {
      auth: { getSession: async () => ({ data: { session } }), onAuthStateChange: (cb) => { authCb = cb; return { data: { subscription: { unsubscribe() {} } } }; } },
      from: () => ({ select: () => ({ eq: (...a) => { eqArgs.push(a); return { limit: async () => ({ data: rows, error: null }) }; } }) }),
    };
    const React = { useEffect: (fn, deps) => effects.push({ fn, deps }), useState: (v) => [v, (nv) => { st.uid = nv; }] }; // 初值注入 e195AuthUid（闭包常量）
    const segRun = unTS(seg); assert.equal(segRun.split('useState(null)').length - 1, 1, 'e195AuthUid 初值 null 字面量须唯一（注入点）');
    new Function('React', 'useState', '__initialUid', 'supabase', 'e162TierOf', 'setE195Anchor', 'setE195Member', segRun.replace('useState(null)', 'useState(__initialUid)'))(React, React.useState, initialUid, supabase, e162TierOf, (v) => { st.anchor = v; }, (v) => { st.member = v; });
    return { st, eqArgs, effects, setRows: (r) => { rows = r; }, signOut: () => authCb('SIGNED_OUT', null), reauth: (s2) => authCb('SIGNED_IN', s2) };
  };
  const flush = () => new Promise((r) => setTimeout(r, 0));
  return (async () => {
    assert.equal(harness('x', null).effects.length, 2, '登录态监听 + 会员锚定拉取两条效果');
    // 登录态（VIP 年度）：natal_anchor 缺失 ⇒ 回退 birth_date 预填
    const vip = harness('real-uid-vip', { user: { id: 'real-uid-vip' } });
    vip.setRows([{ paid_plans: { kindred_vip_annual: true, kindred_vip_annual_expires_at: '2027-12-30T00:00:00.000Z' }, birth_date: '1976-12-03' }]);
    await vip.effects[1].fn();
    assert.deepEqual(vip.eqArgs, [['user_id', 'real-uid-vip']], '查询键须为登录会话的真实账号 ID（而非本地随机 ID）');
    assert.equal(vip.st.member, true, 'VIP 年度 ⇒ 会员');
    assert.deepEqual(vip.st.anchor, { birthDate: '1976-12-03', birthTime: null }, 'natal_anchor 缺失 ⇒ 回退 birth_date 预填');
    // 退出登录：账号 ID 归空 ⇒ 会员态与锚定清空（防切换账号残留锁态）
    await vip.effects[0].fn(); await flush(); vip.signOut(); await flush();
    assert.equal(vip.st.uid, null, '退出 ⇒ 账号 ID 清空');
    const out = harness(null, null);
    await out.effects[0].fn(); await out.effects[1].fn();
    assert.equal(out.st.member, false, '退出 ⇒ 会员态清空'); assert.equal(out.st.anchor, null, '退出 ⇒ 锚定清空');
    assert.equal(out.eqArgs.length, 0, '未登录不发查询');
    // 切换到单次档账号：非会员（anchor 经 e195Member 门控后为 null，自由填写）
    const once = harness('real-uid-once', { user: { id: 'real-uid-once' } });
    once.setRows([{ paid_plans: { single_report: true }, birth_date: '1990-01-01' }]);
    await once.effects[1].fn();
    assert.deepEqual(once.eqArgs, [['user_id', 'real-uid-once']]); assert.equal(once.st.member, false, '单次档 ⇒ 非会员');
    // 下发链路保持：仅会员启用
    assert.ok(APP.includes('anchor={e195Member ? e195Anchor : null} anchorRequired={e195Member}'), '仅月通 / VIP 启用锚定；游客 / 单次自由填写');
  })();
});

test('E197-② 日期校验显式渲染与滚回锁：dateError 常驻按钮上方（六语复用 common.error*）；shake 触发 scrollIntoView；修改日期自动清错', () => {
  const cta = APP.indexOf('data-testid="e156-cta"');
  const bar = APP.indexOf('data-testid="e197-date-error"');
  assert.ok(cta > 0 && bar > 0 && bar < cta, '报错条须位于「解锁坐标」按钮之前（正上方）');
  assert.ok(APP.slice(bar, cta).includes('{dateError}'), '报错条渲染 dateError 文案');
  assert.ok(APP.slice(bar - 200, bar).includes('overflowWrap') || APP.slice(bar, bar + 200).includes("overflowWrap: 'anywhere'"), '长语种 anywhere 防溢出');
  const sub = slice(APP, 'const submit = () => {', 'if (anchorRequired && e195Locked && d1 !== anchor!.birthDate'); // 🛡️ E198 后继化：切片终点由「首次确认弹窗闸门」改为「隐性核验闸门」
  for (const k of ['common.errorIncomplete', 'validateDate(d1)', 'validateDate(d2)']) assert.ok(sub.includes(k), `提交校验须含 ${k}`);
  assert.ok(!/if \(err[12]\) \{ shake\([12]\); return; \}/.test(sub), '校验失败不得只抖动不落文案');
  assert.equal((sub.match(/setDateError\(/g) || []).length, 4, '空日期 + 两处校验失败均须落 dateError（含入口清空）');
  // 源码切片实跑：shake(which) 调用对应日期栏 scrollIntoView({ behavior: 'smooth', block: 'center' })
  const fn = slice(APP, 'const shake = (which: 1 | 2) => {', '\n  };\n');
  const calls = []; const ref = (n) => ({ current: { scrollIntoView: (o) => calls.push([n, o]) } });
  const setShaking = [];
  const mkShake = new Function('d1Ref', 'd2Ref', 'setShaking1', 'setShaking2', 'setTimeout', `${unTS(fn)}\nreturn shake;`);
  mkShake(ref(1), ref(2), (v) => setShaking.push(['1', v]), (v) => setShaking.push(['2', v]), (f) => f())(2);
  assert.deepEqual(calls, [[2, { behavior: 'smooth', block: 'center' }]], 'shake(2) 须把第二栏平滑滚回视口中央');
  assert.ok(/useEffect\(\(\) => \{ setDateError\(''\); \}, \[d1, d2\]\);/.test(APP), '修改任意日期输入自动清错');
});

test('E197-③ 移动端安全区留白锁：输入页表单容器底部含 env(safe-area-inset-bottom) 留白；内容层内距字面量零改动', () => {
  const rule = CSS.slice(CSS.indexOf('.ks-e197-safe-bottom'));
  assert.ok(/\.ks-e197-safe-bottom\s*\{[^}]*height:\s*calc\(\d+px \+ env\(safe-area-inset-bottom, 0px\)\)/.test(rule), '留白件须按 iOS 安全区取高');
  assert.ok(APP.includes('<div className="ks-e197-safe-bottom" aria-hidden="true" />'), '留白件须挂载在输入页表单内');
  const shell = APP.indexOf('data-testid="ks-romance-form-shell"'); const pad = APP.indexOf('<div className="ks-e197-safe-bottom"');
  assert.ok(shell > 0 && pad > shell && pad < APP.indexOf('/* ── Loading Page ── */'), '留白件须落在表单壳内、LoadingPage 之前');
  assert.ok(APP.includes("padding: '24px 16px 60px'"), '内容层内距字面量（E167 / E172 审计钉）零改动');
  assert.ok(/\.ks-e197-date-error\s*\{[^}]*overflow-wrap:\s*anywhere/.test(CSS), '报错条样式含 anywhere');
});

test('E197-④ 七大禁区零改动守卫：companion / server.js / api / billing / lib/commercial / db 在 BASE..END（提交前按暂存区）0 字节；入编两链、链段仍 134', () => {
  const FORBIDDEN = ['companion/', 'server.js', 'api/', 'billing/', 'lib/commercial/', 'db/'];
  for (const p of FORBIDDEN) {
    assert.equal(numLines(rg(p)), 0, `${p} 须 0 字节改动（BASE ${BASE}..${END}）`);
    assert.equal(names(p).trim(), '', `${p} 不得新增 / 删除 / 改名文件`);
  }
  for (const k of ['test:fast', 'test:astro']) {
    const s = PKG.scripts[k];
    const iPrev = s.indexOf('test/audit-e196-chat-truncation-and-tier-authority.test.mjs');
    const i = s.indexOf(SELF);
    assert.ok(iPrev > 0 && i > iPrev, `${k} 中 e197 须居 e196 之后`);
    assert.equal((s.match(new RegExp(SELF.replace(/[.]/g, '\\.'), 'g')) || []).length, 1, `${k} 中 e197 须恰一次`);
  }
  assert.strictEqual(PKG.scripts['test:astro'].split('&&').map((x) => x.trim()).filter(Boolean).length, 134, '军规链段数漂移');
});
