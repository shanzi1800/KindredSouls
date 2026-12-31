// ═══ E198 专项审计：静默预填无锁 × TA 栏纯净留白 × 隐性本命核验与六语温柔提醒 × 禁区零改动 ═══
// 军令基线：main @ dc1e8c9（E197 提交）。纯本地断言：零网络、零模型调用、零 DDL。
//   ① 静默预填无锁 ＋ TA 栏纯净留白锁（无 readOnly / 无 anchorLockedHint / 无首次确认弹窗；一次性应用不覆盖手改；新进入不回填 TA 栏）
//   ② 隐性比对与温柔提醒锁（已锚定会员两栏均不含本人日期 ⇒ 前端拦截并渲染六语提醒；含本人日期 / 未锚定会员 / 单次 / 游客 ⇒ 零阻断）
//   ③ E197 能力零退化锁（登录会话真实 user.id / 退出清空 / 安全区留白 / 403 兜底两处）
//   ④ 六大后端禁区零改动守卫（提交区间版）＋ 入编两链、链段仍 134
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
const SELF = 'test/audit-e198-implicit-anchor-clean-input.test.mjs';
const PREV = 'test/audit-e197-anchor-auth-and-mobile-submit.test.mjs';
const BASE = 'dc1e8c9'; // 军令基线（E197 提交）
const END = '5e43aca'; // 🔴 后继化：E199 入编（2026-12-31）钉到本役（E198）提交哈希
const git = (...args) => execFileSync('git', args, { cwd: ROOT, encoding: 'utf8' });
/** 🔴 封箱（E199 入编 2026-12-31）：END 已钉到 E198 提交哈希 ⇒ 恒按 BASE..END 区间核算，不再回落暂存区 */
const pick = (kind) => (...paths) => git('diff', kind, `${BASE}..${END}`, '--', ...paths);
const rg = pick('--numstat'); const names = pick('--name-only');
const numLines = (raw) => String(raw || '').trim().split('\n').filter(Boolean).reduce((a, l) => a + Number(l.split('\t')[0]) + Number(l.split('\t')[1]), 0);
const APP = read('web/src/App.tsx');
const CSS = read('web/src/App.css');
const COPY = await import('../web/src/lib/e195AnchorCopy.mjs');
const slice = (src, from, to) => { const i = src.indexOf(from); assert.ok(i >= 0, `源码缺起点：${from.slice(0, 50)}`); const j = src.indexOf(to, i); assert.ok(j > i, `源码缺终点：${to.slice(0, 50)}`); return src.slice(i, j + to.length); };
/** 切片实跑前仅剥离 TS 类型标注（非空断言 / 泛型 / 变量与参数标注），不改任何运行语义 */
const unTS = (s) => s
  .replace(/anchor!\./g, 'anchor.')
  .replace(/(useState|useRef)<[^>]*>/g, '$1')
  .replace(/const (\w+): [A-Za-z |\[\]]+ = /g, 'const $1 = ')
  .replace(/\((\w+): [A-Za-z |0-9\[\]]+(?=[),])/g, '($1');

const INPUT_PAGE = slice(APP, 'function InputPage(', '/* ── Loading Page ── */');

test('E198-① 静默预填无锁 ＋ TA 栏纯净留白锁：已锚定会员进入输入页第一栏静默预填本人日期，无 readOnly 锁 / 无 anchorLockedHint / 无首次确认弹窗，可自由编辑；新进入时第二栏默认空白不回填历史缓存', () => {
  // 拆除显性监控感
  for (const lit of ['data-testid="e195-anchor-locked"', 'data-testid="e195-anchor-hint"', 'data-testid="e195-anchor-confirm"', 'aria-readonly', 'anchorLockedHint', 'e195ConfirmOpen', 'e195ConfirmedRef', 'anchorConfirmTitle']) {
    assert.ok(!INPUT_PAGE.includes(lit), `输入页不得再含显性锁态元素：${lit}`);
  }
  // 第一栏恒为可编辑 DateInput，且无 readOnly
  const d1Input = slice(INPUT_PAGE, '<label className="date-label" htmlFor="d1">', '<button type="button" className="ks-fold-trigger"');
  assert.ok(d1Input.includes('<DateInput value={d1} onChange={setD1}') && !/readOnly/.test(d1Input), '第一栏须为可自由编辑的 DateInput（无 readOnly）');
  // 静默预填：一次性应用（防重渲染 / 切语言覆盖手改）；账号切换 / 退出同步；E182 返回快照优先
  const pre = slice(INPUT_PAGE, 'const e198AppliedRef', '}, [anchor && anchor.birthDate]);');
  assert.ok(pre.includes('if (e198AppliedRef.current === e198Bd) return;'), '同一本人日期仅应用一次（不覆盖用户手改值）');
  assert.ok(pre.includes("if (!_e182Snapshot?.back) setD1(e198Bd);"), '非返回场景静默预填第一栏');
  assert.ok(pre.includes("if (!e198Bd) { e198AppliedRef.current = null; return; }"), '退出 / 账号切换（本人日期归空）须重置应用标记');
  // 切片实跑：同一本人日期二次到达不覆盖手改；换账号（不同日期）覆盖；归空重置标记
  {
    const state = { d1: '', t1: '', ref: null };
    const React = { useRef: (v) => ({ get current() { return state.ref ?? v; }, set current(x) { state.ref = x; } }), useEffect: (f) => f() };
    const mk = new Function('React', '_e182Snapshot', 'setD1', 'setT1', 't1', 'anchor', `${unTS(pre)}\nreturn e198AppliedRef.current;`);
    const apply = (anchor, snap = {}) => mk(React, snap, (v) => { state.d1 = v; }, (v) => { state.t1 = v; }, state.t1, anchor);
    apply({ birthDate: '1976-12-03', birthTime: '14:30' });
    assert.equal(state.d1, '1976-12-03', '首次拿到本人日期 ⇒ 静默预填第一栏'); assert.equal(state.t1, '14:30', '已存出生时刻一并预填');
    state.d1 = '1990-01-01'; // 用户手动改写第一栏
    apply({ birthDate: '1976-12-03', birthTime: '14:30' });
    assert.equal(state.d1, '1990-01-01', '同一日期再次到达（重渲染 / 切语言 / 登录态刷新）不得覆盖手改值');
    apply({ birthDate: '1988-08-08', birthTime: null });
    assert.equal(state.d1, '1988-08-08', '切换账号（本人日期变化）⇒ 同步新日期');
    assert.equal(apply(null), null, '退出登录 ⇒ 应用标记重置');
    state.t1 = ''; apply({ birthDate: '1988-08-08', birthTime: '09:00' }, { back: true });
    assert.equal(state.d1, '1988-08-08', 'E182 返回快照场景不覆盖用户刚提交的现场');
  }
  // TA 栏纯净留白：第二栏四个状态唯一来源为一次性返回快照（消费即清）；不存在任何 localStorage / 常驻缓存回填
  for (const k of ['d2', 't2', 'name2']) assert.ok(INPUT_PAGE.includes(`useState(String(_e182Snapshot?.${k} || ''))`), `第二栏 ${k} 初始值仅可来自一次性返回快照`);
  assert.ok(INPUT_PAGE.includes('useState<CityRecord | null>((_e182Snapshot?.c2 || null) as CityRecord | null)'), '第二栏城市初始值仅可来自一次性返回快照');
  assert.ok(APP.includes("try { sessionStorage.removeItem('ks_e182_compat_form'); } catch { /* noop */ }"), '返回快照须消费即清 ⇒ 从首页新进入时第二栏恒为空白');
  assert.ok(!/localStorage\.getItem\(['"]ks_(?:last|prev|form|compat_form|d2|ta)/.test(INPUT_PAGE), '第二栏不得从常驻 localStorage 回填历史测算');
});

test('E198-② 隐性比对与温柔提醒锁：已锚定月通 / VIP 两栏均不含本人日期 ⇒ 前端即时拦截并在按钮上方渲染六语温柔提醒（中文零英文词，邮箱除外）；含本人日期 / 未锚定会员 / 单次 / 游客 ⇒ 零阻断放行', () => {
  // 源码接线
  assert.ok(APP.includes("setDateError(e195AnchorText('anchorGentleReminder', lang)); shake(1); return;"), '拦截须落在 dateError 槽（E197 按钮上方报错条）并轻抖第一栏');
  const cta = APP.indexOf('data-testid="e156-cta"'); const bar = APP.indexOf('data-testid="e197-date-error"');
  assert.ok(cta > 0 && bar > 0 && bar < cta, '温柔提醒复用的报错条须位于「解锁坐标」按钮正上方');
  assert.ok(APP.slice(bar, bar + 200).includes("overflowWrap: 'anywhere'"), '提醒条 anywhere 防长语溢出');
  // 文案锁：六语齐全、逐字对齐军令、中文零英文词（邮箱除外）
  const LIT = {
    zh: '温馨提示：会员双人测算需包含您本人的出生日期，请核对上方「你的生日」是否有误。如需帮亲友单测，可退出当前账号或分享给亲友使用单次解锁；若本命档案确需更正，请联系 support@kindredsouls.online。',
    en: 'Gentle reminder: membership compatibility readings must include your own birth date—please check "Your Birthday" above for any typo. To run a reading for friends, please sign out or share the site with them to use a single unlock; if your natal date needs updating, contact support@kindredsouls.online.',
    fr: 'Petit rappel : les analyses de compatibilité de votre abonnement doivent inclure votre propre date de naissance — veuillez vérifier « Votre date de naissance » ci-dessus. Pour tester pour des proches, déconnectez-vous ou partagez le site avec eux pour utiliser un déblocage à l’unité ; pour corriger votre date natale, écrivez à support@kindredsouls.online.',
    es: 'Recordatorio amable: los informes de compatibilidad de tu membresía deben incluir tu propia fecha de nacimiento; revisa «Tu fecha de nacimiento» arriba por si hubo algún error. Para consultar por amigos, cierra sesión o compárteles el sitio para usar un desbloqueo individual; si necesitas corregir tu fecha natal, escribe a support@kindredsouls.online.',
    th: 'ข้อความแจ้งเตือนอย่างอ่อนโยน: การวิเคราะห์คู่สมพงษ์ของสมาชิกต้องระบุวันเกิดของคุณเอง กรุณาตรวจสอบช่อง «วันเกิดของคุณ» ด้านบนอีกครั้ง หากต้องการตรวจดวงให้เพื่อน สามารถออกจากระบบปัจจุบันหรือแชร์เว็บไซต์ให้เพื่อนใช้แบบปลดล็อกรายครั้งได้ หรือหากต้องการแก้ไขวันเกิดพื้นดวง กรุณาติดต่อ support@kindredsouls.online',
    vi: 'Lưu ý nhẹ nhàng: bài luận nhân duyên hội viên cần có ngày sinh của chính bạn — vui lòng kiểm tra lại mục «Ngày sinh của bạn» phía trên. Nếu muốn xem riêng cho bạn bè, bạn có thể đăng xuất tài khoản hiện tại hoặc chia sẻ trang web để họ dùng gói mở khóa từng lần; nếu cần chỉnh sửa ngày sinh bản mệnh, hãy liên hệ support@kindredsouls.online.',
  };
  for (const l of COPY.E195_ANCHOR_LANGS) assert.equal(COPY.e195AnchorText('anchorGentleReminder', l), LIT[l], `${l} 须逐字对齐军令`);
  assert.ok(!/[A-Za-z]/.test(LIT.zh.replace(/support@kindredsouls\.online/g, '')), '中文零英文词（邮箱除外）');
  assert.ok(COPY.E195_ANCHOR_COPY_KEYS.includes('anchorGentleReminder'), '词典键集须登记 anchorGentleReminder');
  // 源码切片实跑：submit 的隐性核验闸门
  const fn = slice(APP, 'const submit = () => {', '\n  };\n');
  const run = (o) => {
    const calls = []; const errs = []; const shakes = [];
    const deps = { setDateError: (v) => { if (v) errs.push(v); } /* submit 入口的 setDateError('') 是 E197 既有清空，不计入提醒 */, t: (k) => `[${k}]`, shake: (w) => shakes.push(w), validateDate: () => '', e195AnchorText: COPY.e195AnchorText, lang: 'zh', _e148LastForm: {}, syncFormSelfName: () => {}, localStorage: {}, window: { location: { search: '' } }, };
    const ARGS = ['d1', 'd2', 't1', 't2', 'c1', 'c2', 'name1', 'name2', 'scene', 'anchor', 'anchorRequired', 'e195Locked', 'setDateError', 't', 'shake', 'validateDate', 'e195AnchorText', 'lang', '_e148LastForm', 'syncFormSelfName', 'localStorage', 'window', 'onSubmit'];
    assert.equal(ARGS.length, new Set(ARGS).size, '脚手架形参不得重复');
    const mk = new Function(...ARGS, `${unTS(fn)}\nreturn submit;`);
    const submit = mk(o.d1, o.d2, '', '', null, null, '我', 'TA', 'romance', o.anchor, !!o.anchorRequired, !!o.e195Locked, deps.setDateError, deps.t, deps.shake, deps.validateDate, deps.e195AnchorText, deps.lang, deps._e148LastForm, deps.syncFormSelfName, deps.localStorage, deps.window, (...a) => calls.push(a));
    submit();
    return { calls, errs, shakes };
  };
  const OWN = '1976-12-03';
  // ✓ 任一栏＝本人日期 ⇒ 零打扰放行
  for (const [a, b] of [[OWN, '1990-01-01'], ['1990-01-01', OWN]]) {
    const r = run({ d1: a, d2: b, anchor: { birthDate: OWN }, anchorRequired: true, e195Locked: true });
    assert.equal(r.calls.length, 1, `含本人日期（${a} / ${b}）须零打扰放行`); assert.equal(r.errs.length, 0); assert.equal(r.shakes.length, 0);
  }
  // ✗ 两栏均不含本人日期 ⇒ 拦截 + 温柔提醒 + 轻抖第一栏 + 零请求
  const bad = run({ d1: '1990-01-01', d2: '1992-02-02', anchor: { birthDate: OWN }, anchorRequired: true, e195Locked: true });
  assert.equal(bad.calls.length, 0, '两栏均不含本人日期 ⇒ 不发请求'); assert.deepEqual(bad.errs, [LIT.zh], '按钮上方渲染六语温柔提醒'); assert.deepEqual(bad.shakes, [1], '轻抖第一栏');
  // 未锚定会员 / 单次 / 游客 ⇒ anchor 为 null ⇒ 零拦截
  for (const o of [{ anchor: null, anchorRequired: true, e195Locked: false }, { anchor: null, anchorRequired: false, e195Locked: false }]) {
    const r = run({ d1: '1990-01-01', d2: '1992-02-02', ...o });
    assert.equal(r.calls.length, 1, '未锚定会员 / 单次 / 游客 ⇒ 零拦截放行'); assert.equal(r.errs.length, 0);
  }
});

test('E198-③ E197 能力零退化锁：仍以登录会话真实 user.id 静默读取锚定态、退出清空；移动端安全区留白与 E197 报错条保持有效；后端 403 兜底两处保留', () => {
  const seg = slice(APP, 'const [e195AuthUid, setE195AuthUid]', '}, [e195AuthUid]);');
  assert.ok(seg.includes("session?.user?.id") && seg.includes('supabase.auth.onAuthStateChange('), '登录态监听与会话 user.id 读取零退化');
  assert.ok(!/\buserId\b/.test(seg) && !seg.includes('ks_user_id'), '不得回退为本地随机 userId');
  assert.ok(seg.includes("if (!e195AuthUid) { setE195Anchor(null); setE195Member(false); return; }"), '退出登录 ⇒ 会员态与锚定清空');
  assert.ok(APP.includes('<div className="ks-e197-safe-bottom" aria-hidden="true" />') && /\.ks-e197-safe-bottom\s*\{[^}]*env\(safe-area-inset-bottom/.test(CSS), '安全区留白零退化');
  assert.ok(/useEffect\(\(\) => \{ setDateError\(''\); \}, \[d1, d2\]\);/.test(APP), '修改任意日期自动清除提醒（E197 清错链路）');
  assert.equal((APP.match(/data\.code === 'NATAL_ANCHOR_MISMATCH'/g) || []).length, 2, '洞察 + 月报 / 年报两处 403 兜底零退化');
  assert.ok(APP.includes('anchor={e195Member ? e195Anchor : null} anchorRequired={e195Member}'), '仅月通 / VIP 启用隐性核验；游客 / 单次 anchor 为 null');
});

test('E198-④ 六大后端禁区零改动守卫：companion / server.js / api / billing / lib/commercial / db 在 BASE..END（提交前按暂存区）0 字节；入编两链、链段仍 134', () => {
  const FORBIDDEN = ['companion/', 'server.js', 'api/', 'billing/', 'lib/commercial/', 'db/'];
  for (const p of FORBIDDEN) {
    assert.equal(numLines(rg(p)), 0, `${p} 须 0 字节改动（BASE ${BASE}..${END}）`);
    assert.equal(names(p).trim(), '', `${p} 不得新增 / 删除 / 改名文件`);
  }
  for (const k of ['test:fast', 'test:astro']) {
    const s = PKG.scripts[k];
    const iPrev = s.indexOf(PREV); const i = s.indexOf(SELF);
    assert.ok(iPrev > 0 && i > iPrev, `${k} 中 e198 须居 e197 之后`);
    assert.equal((s.match(new RegExp(SELF.replace(/[.]/g, '\\.'), 'g')) || []).length, 1, `${k} 中 e198 须恰一次`);
  }
  assert.strictEqual(PKG.scripts['test:astro'].split('&&').map((x) => x.trim()).filter(Boolean).length, 134, '军规链段数漂移');
});
