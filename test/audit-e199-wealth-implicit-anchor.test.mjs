// ═══ E199 专项审计：财富密码对齐方案 A —— 静默预填无锁 × 隐性本命核验与六语温柔提醒 × 服务端 403 防蹭强校验 × 禁区零改动 ═══
// 军令基线：main @ 5e43aca（E198 提交）。纯本地断言：零网络、零模型调用、零 DDL。
//   ① 财富静默预填无锁锁（已锚定月通 / VIP 进入财富输入页静默预填本人日期与已存时刻；无 readOnly / 无警语 / 无确认弹窗；
//      预填不覆盖手改；退出 / 换账号清空；游客 / 单次 / 未锚定会员保持空白）
//   ② 财富隐性核验与六语提醒锁（实跑提交逻辑：非本人日期当场拦截并渲染 wealthAnchorGentleReminder；六语逐字、中文零英文；
//      本人日期 / 未锚定会员 / 单次 / 游客放行；修改日期自动清提醒；三处 403 兜底接通）
//   ③ 服务端财富 403 防蹭强校验锁（实跑两处守卫切片：已锚定月通 / VIP 他人日期 ⇒ 403 NATAL_ANCHOR_MISMATCH；其余放行；
//      守卫位于缓存命中 / 配额扣减 / 大模型调用之前）
//   ④ 核心禁区零改动守卫（提交区间版）＋ 入编两链、链段仍 134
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
const SELF = 'test/audit-e199-wealth-implicit-anchor.test.mjs';
const PREV = 'test/audit-e198-implicit-anchor-clean-input.test.mjs';
const BASE = '5e43aca'; // 军令基线（E198 提交）
const END = 'HEAD'; // 🔴 后继化：E200+ 入编时钉到本役提交哈希（见 E188–E198 惯例）
const git = (...args) => execFileSync('git', args, { cwd: ROOT, encoding: 'utf8' });
/** 区间为空（提交前）⇒ 量暂存区相对基线；区间内已有提交 ⇒ 恒按 BASE..END 核算，不再回落暂存区 */
const pick = (kind) => (...paths) => { const r = git('diff', kind, `${BASE}..${END}`, '--', ...paths); return r.trim() ? r : git('diff', '--cached', kind, BASE, '--', ...paths); };
const rg = pick('--numstat'); const names = pick('--name-only');
const numLines = (raw) => String(raw || '').trim().split('\n').filter(Boolean).reduce((a, l) => a + Number(l.split('\t')[0]) + Number(l.split('\t')[1]), 0);
const WP = read('web/src/pages/WealthPage.tsx');
const APP = read('web/src/App.tsx');
const CSS = read('web/src/App.css');
const WRP = read('web/src/pages/WealthReportPage.tsx');
const SERVER = read('server.js');
const COPY = await import('../web/src/lib/e195AnchorCopy.mjs');
const ANCHOR = await import('../lib/commercial/e195NatalAnchor.mjs');
const slice = (src, from, to) => { const i = src.indexOf(from); assert.ok(i >= 0, `源码缺起点：${from.slice(0, 50)}`); const j = src.indexOf(to, i); assert.ok(j > i, `源码缺终点：${to.slice(0, 50)}`); return src.slice(i, j + to.length); };
/** 切片实跑前仅剥离 TS 类型标注（非空断言 / 泛型 / 变量标注），不改任何运行语义 */
const unTS = (s) => s
  .replace(/(useState|useRef)<[^>]*>/g, '$1')
  .replace(/const (\w+): [A-Za-z |\[\]]+ = /g, 'const $1 = ')
  .replace(/: Record<string, string>/g, '');

const LIT = {
  zh: '温馨提示：会员财富测算仅限本人本命星盘，请核对上方「你的生日」是否有误。如需帮亲友单测，可退出当前账号或分享给亲友使用单次解锁；若本命档案确需更正，请联系 support@kindredsouls.online。',
  en: 'Gentle reminder: membership wealth readings are reserved for your own natal chart—please check "Your Birthday" above for any typo. To run a reading for friends, please sign out or share the site with them to use a single unlock; if your natal date needs updating, contact support@kindredsouls.online.',
  fr: 'Petit rappel : les analyses de richesse de votre abonnement sont réservées à votre propre thème natal — veuillez vérifier « Votre date de naissance » ci-dessus. Pour tester pour des proches, déconnectez-vous ou partagez le site avec eux pour utiliser un déblocage à l’unité ; pour corriger votre date natale, écrivez à support@kindredsouls.online.',
  es: 'Recordatorio amable: los informes de riqueza de tu membresía están reservados para tu propia carta natal; revisa «Tu fecha de nacimiento» arriba por si hubo algún error. Para consultar por amigos, cierra sesión o compárteles el sitio para usar un desbloqueo individual; si necesitas corregir tu fecha natal, escribe a support@kindredsouls.online.',
  th: 'ข้อความแจ้งเตือนอย่างอ่อนโยน: การวิเคราะห์รหัสความมั่งคั่งของสมาชิกสงวนไว้สำหรับดวงชะตาของคุณเอง กรุณาตรวจสอบช่อง «วันเกิดของคุณ» ด้านบนอีกครั้ง หากต้องการตรวจดวงให้เพื่อน สามารถออกจากระบบปัจจุบันหรือแชร์เว็บไซต์ให้เพื่อนใช้แบบปลดล็อกรายครั้งได้ หรือหากต้องการแก้ไขวันเกิดพื้นดวง กรุณาติดต่อ support@kindredsouls.online',
  vi: 'Lưu ý nhẹ nhàng: bài luận mật mã tài lộc hội viên chỉ áp dụng cho bản mệnh của chính bạn — vui lòng kiểm tra lại mục «Ngày sinh của bạn» phía trên. Nếu muốn xem riêng cho bạn bè, bạn có thể đăng xuất tài khoản hiện tại hoặc chia sẻ trang web để họ dùng gói mở khóa từng lần; nếu cần chỉnh sửa ngày sinh bản mệnh, hãy liên hệ support@kindredsouls.online.',
};

test('E199-① 财富静默预填无锁锁：已锚定月通 / VIP 进入财富输入页静默预填本人日期与已存时刻，无 readOnly / 无警语 / 无确认弹窗；预填不覆盖手改；退出清空；游客 / 单次 / 未锚定会员空白', () => {
  // 零监控感：财富输入页不得出现任何显性锁态元素
  assert.ok(!/\breadOnly\s*[=:]/.test(WP) && !WP.includes('aria-readonly'), '生日 / 时间输入框不得出现 readOnly 锁');
  for (const lit of ['anchorLockedHint', 'anchorConfirm', 'e195ConfirmOpen', 'anchorMismatchError', 'e195-anchor-locked', 'e195-anchor-hint', 'e195-anchor-confirm']) {
    assert.ok(!WP.includes(lit), `财富输入页不得含显性锁态元素：${lit}`);
  }
  // 生日栏恒为普通可编辑 DateInput；修改日期自动清除提醒
  const dInput = slice(WP, '<DateInput value={birthDate}', 'shakeSeed={shakeSeed} />');
  assert.ok(dInput.includes("onChange={(v) => { setBirthDate(v); if (anchorReminder) setAnchorReminder(''); }}"), '生日栏可自由编辑且修改即清提醒');
  // 仅月通 / VIP 下发锚定态（与缘分侧 E198 同一开关）
  assert.ok(APP.includes("<WealthPage onNavigate={navigate} anchor={e195Member ? e195Anchor : null} anchorRequired={e195Member} />"), '仅月通 / VIP 下发 anchor；游客 / 单次 anchor 为 null');
  // 预填切片实跑：首次到达预填日期＋时刻；同一日期再次到达不覆盖手改；换账号同步新日期；归空仅清本役预填值
  const pre = slice(WP, "const [anchorReminder, setAnchorReminder] = useState('');", '}, [anchorBd]);');
  assert.ok(pre.includes('if (e198AppliedRef.current') === false && pre.includes('if (e199AppliedRef.current === anchorBd) return;'), '同一账号同一锚定日期仅应用一次');
  assert.ok(pre.includes("const anchorBd = anchorRequired && anchor && anchor.birthDate ? String(anchor.birthDate).slice(0, 10) : '';"), 'anchorRequired=false（游客 / 单次）⇒ 无预填');
  {
    const OWN = '1976-12-03';
    const st = { birthDate: '', birthTime: '12:00', reminders: [], refs: [], effects: [] };
    let refIdx = 0;
    const React = {
      useState: (v) => [v, (x) => st.reminders.push(x)],
      useRef: (v) => { const i = refIdx++; if (!st.refs[i]) st.refs[i] = { current: v }; return st.refs[i]; },
      useEffect: (f) => st.effects.push(f),
    };
    const ARGS = ['React', 'useState', 'useRef', 'useEffect', 'anchor', 'anchorRequired', 'birthDate', 'setBirthDate', 'setBirthTime'];
    const step = (anchor, anchorRequired) => {
      refIdx = 0; st.effects.length = 0;
      const run = new Function(...ARGS, `${unTS(pre)}\nreturn 0;`);
      // 执行组件体切片 ⇒ 登记效应 ⇒ 逐个触发（ref 跨次复用，模拟同一挂载实例）
      run(React, React.useState, React.useRef, React.useEffect, anchor, anchorRequired, st.birthDate, (v) => { st.birthDate = v; }, (v) => { st.birthTime = v; });
      st.effects.splice(0).forEach((e) => e());
    };
    step({ birthDate: OWN, birthTime: '14:30' }, true);
    assert.equal(st.birthDate, OWN, '首次拿到本人日期 ⇒ 静默预填'); assert.equal(st.birthTime, '14:30', '已存出生时刻一并预填');
    st.birthDate = '1990-01-01'; // 用户手动改写
    step({ birthDate: OWN, birthTime: '14:30' }, true);
    assert.equal(st.birthDate, '1990-01-01', '同一日期再次到达（重渲染 / 切语言）不得覆盖手改值');
    step({ birthDate: '1988-08-08', birthTime: null }, true);
    assert.equal(st.birthDate, '1988-08-08', '切换账号（本人日期变化）⇒ 同步新日期');
    step(null, false);
    assert.equal(st.birthDate, '', '退出登录 ⇒ 清空本役预填值');
    step({ birthDate: OWN, birthTime: null }, true);
    st.birthDate = '2001-02-03'; step(null, false);
    assert.equal(st.birthDate, '2001-02-03', '退出时若输入框已被用户手改 ⇒ 不动用户输入');
    step({ birthDate: OWN, birthTime: '09:00' }, false);
    assert.equal(st.birthDate, '2001-02-03', 'anchorRequired=false（游客 / 单次）⇒ 不预填');
  }
});

test('E199-② 财富隐性核验与六语提醒锁：已锚定月通 / VIP 填非本人日期 ⇒ 当场拦截并在按钮上方渲染六语温柔提醒（中文零英文）；其余放行；修改日期自动清提醒；三处 403 兜底接通', () => {
  // 文案锁
  for (const l of COPY.E195_ANCHOR_LANGS) assert.equal(COPY.e195AnchorText('wealthAnchorGentleReminder', l), LIT[l], `${l} 须逐字对齐军令`);
  assert.ok(!/[A-Za-z]/.test(LIT.zh.replace(/support@kindredsouls\.online/g, '')), '中文零英文词（邮箱除外）');
  assert.ok(COPY.E195_ANCHOR_COPY_KEYS.includes('wealthAnchorGentleReminder'), '词典键集须登记 wealthAnchorGentleReminder');
  // 提醒条位于提交按钮正上方、带 anywhere 防溢出；样式为香槟金软提示（非红色报错）
  const bar = WP.indexOf('data-testid="e199-anchor-reminder"'); const btn = WP.indexOf('{t(\'wealthInput.startBtn\')}');
  assert.ok(bar > 0 && btn > bar, '温柔提醒须位于「开始测算」按钮正上方');
  assert.ok(WP.slice(bar - 120, bar + 220).includes("overflowWrap: 'anywhere'"), '提醒条 anywhere 防长语溢出');
  assert.ok(/\.ks-e199-anchor-reminder\s*\{[^}]*overflow-wrap:\s*anywhere/.test(CSS) && !/#E05C5C/.test(slice(CSS, '.ks-e199-anchor-reminder {', '}')), '提醒条样式须为 anywhere 折行的非红色软提示');
  assert.ok(WP.includes('<div className="ks-e197-safe-bottom" aria-hidden="true" />') && /padding:\s*'56px 16px 60px'/.test(WP), '底部安全区留白挂载且不改动既有壳层内距');
  // 提交逻辑切片实跑
  const fn = slice(WP, 'const handleSubmit = () => {', '\n  };\n');
  const run = (o) => {
    const nav = []; const rem = []; const shakes = []; const errs = []; let scrolled = 0;
    const deps = {
      setDateError: (v) => { if (v) errs.push(v); }, validateDate: () => (o.invalid ? '日期非法' : ''), t: (k) => `[${k}]`,
      setAnchorReminder: (v) => rem.push(v), e195AnchorText: COPY.e195AnchorText, lang: 'zh',
      e199DateWrapRef: { current: { scrollIntoView: () => { scrolled += 1; } } },
      normalizeLang: (l) => l, i18n: { language: 'zh' }, window: { location: { search: '' } }, onNavigate: (...a) => nav.push(a),
    };
    const ARGS = ['setDateError', 'birthDate', 'triggerShake', 'validateDate', 't', 'anchorBd', 'setAnchorReminder', 'e195AnchorText', 'lang', 'e199DateWrapRef', 'normalizeLang', 'i18n', 'birthTime', 'birthCity', 'window', 'onNavigate'];
    const mk = new Function(...ARGS, `${unTS(fn)}\nreturn handleSubmit;`);
    const submit = mk(deps.setDateError, o.birthDate, () => shakes.push(1), deps.validateDate, deps.t, o.anchorBd || '', deps.setAnchorReminder, deps.e195AnchorText, deps.lang, deps.e199DateWrapRef, deps.normalizeLang, deps.i18n, '', null, deps.window, deps.onNavigate);
    submit();
    return { nav, rem, shakes, errs, scrolled };
  };
  const OWN = '1976-12-03';
  // ✗ 已锚定会员填他人日期 ⇒ 拦截 + 提醒 + 轻抖 + 滚回 + 零跳转（不闪加载页）
  const bad = run({ birthDate: '1990-01-01', anchorBd: OWN });
  assert.equal(bad.nav.length, 0, '非本人日期 ⇒ 不跳转报告页'); assert.deepEqual(bad.rem, [LIT.zh], '渲染六语温柔提醒'); assert.deepEqual(bad.shakes, [1], '轻抖'); assert.equal(bad.scrolled, 1, '平滑滚回生日栏');
  // ✓ 本人日期 ⇒ 零打扰放行（并清提醒）
  const ok = run({ birthDate: OWN, anchorBd: OWN });
  assert.equal(ok.nav.length, 1, '本人日期 ⇒ 顺畅提交'); assert.deepEqual(ok.rem, [''], '放行时清提醒'); assert.equal(ok.scrolled, 0);
  // 未锚定会员 / 单次解锁 / 游客 ⇒ anchorBd 为空 ⇒ 零拦截
  { const r = run({ birthDate: '1990-01-01', anchorBd: '' }); assert.equal(r.nav.length, 1, '未锚定会员 / 单次 / 游客 ⇒ 放行'); assert.equal(r.rem.filter(Boolean).length, 0, '放行零提醒（仅允许空串清场）'); }
  // 原有日期合法性校验仍先行
  const inv = run({ birthDate: '2030-01-01', anchorBd: OWN, invalid: true });
  assert.deepEqual(inv.errs, ['日期非法'], '日期非法文案优先于本命核验'); assert.equal(inv.rem.filter(Boolean).length, 0);
  // 三处 403 兜底：挂载自动加载 / 流式 / 旧非流式
  assert.equal((WRP.match(/=== 'NATAL_ANCHOR_MISMATCH'/g) || []).length, 3, '财富报告页须恰三处捕获 403 NATAL_ANCHOR_MISMATCH');
  assert.ok(WRP.includes("if (_errCode === 'NATAL_ANCHOR_MISMATCH') { setError(e195AnchorText('wealthAnchorGentleReminder', lang)); return; }"), '挂载自动加载路径兜底');
  assert.ok(WRP.includes("if (_streamErrCode === 'NATAL_ANCHOR_MISMATCH') {\n            setError(e195AnchorText('wealthAnchorGentleReminder', _stableLang));"), '流式路径兜底');
  assert.ok(WRP.includes("if (errCode === 'NATAL_ANCHOR_MISMATCH') {\n          setWealthReport(e195AnchorText('wealthAnchorGentleReminder', lang));"), '旧非流式路径兜底');
});

test('E199-③ 服务端财富 403 防蹭强校验锁：已锚定月通 / VIP 提交他人日期 ⇒ 403 NATAL_ANCHOR_MISMATCH（非流式 / 流式两处），本人日期 / 未锚定会员 / 单次 / 绿道放行；守卫先于缓存 / 配额 / 模型', () => {
  const mkRes = () => { const r = { code: null, body: null }; r.status = (c) => { r.code = c; return r; }; r.json = (b) => { r.body = b; return r; }; return r; };
  const run = (code, ent, birthDate) => {
    const res = mkRes(); const logs = [];
    const ARGS = ['_e199Ent', 'birthDate', 'reportType', 'res', 'console', 'e195AnchorDateOf', 'e195AnchorCheck', 'E195_ANCHOR_MISMATCH_CODE'];
    // 片段内变量名分别为 _entRes / _streamEnt ⇒ 统一别名注入
    const src = code.replace(/_entRes\b/g, '_e199Ent').replace(/_streamEnt\b/g, '_e199Ent');
    const f = new Function(...ARGS, 'if (true) {' + src);
    f(ent, birthDate, 'monthly', res, { log: (m) => logs.push(m) }, ANCHOR.e195AnchorDateOf, ANCHOR.e195AnchorCheck, ANCHOR.E195_ANCHOR_MISMATCH_CODE);
    return { res, logs };
  };
  const PLANS = (bd) => ({ natal_anchor: bd ? { birthDate: bd } : null });
  const ENT = (method, bd) => ({ ok: true, method, userId: 'u1', plans: PLANS(bd), userBirthDate: null });
  const OWN = '1976-12-03';
  const blocks = [
    ['非流式', slice(SERVER, '// 🛡️ E199（主公军令 2026-12-31）：财富防蹭强校验——与缘分侧', '// ✦ E162-刀六：财富年报澳洲财年卷别')],
    ['流式', slice(SERVER, '// 🛡️ E199（主公军令 2026-12-31）：财富防蹭强校验（流式成功点同源', '\n  }\n')],
  ];
  for (const [name, code] of blocks) {
    assert.ok(code.includes('e195AnchorCheck({ method:') && code.includes('e195AnchorDateOf('), `${name}：须复用 e195NatalAnchor.mjs 既有函数`);
    for (const method of ['kindred_pass_monthly', 'kindred_vip_annual']) {
      const bad = run(code, ENT(method, OWN), '1990-01-01');
      assert.equal(bad.res.code, 403, `${name}：已锚定 ${method} 他人日期 ⇒ 403`); assert.equal(bad.res.body.code, 'NATAL_ANCHOR_MISMATCH', '错误码与缘分侧一致'); assert.equal(bad.res.body.anchorDate, OWN);
      assert.ok(bad.logs.some((l) => l.includes('NATAL_ANCHOR_MISMATCH')), '留日志');
      const ok = run(code, ENT(method, OWN), OWN);
      assert.equal(ok.res.code, null, `${name}：本人日期 ⇒ 放行`);
    }
    for (const [label, ent] of [['未锚定会员', ENT('kindred_vip_annual', null)], ['单次解锁', ENT('wealth_once', OWN)], ['绿道', ENT('green_channel', OWN)]]) {
      const r = run(code, ent, '1990-01-01');
      assert.equal(r.res.code, null, `${name}：${label} ⇒ 放行`);
    }
  }
  // 守卫位置：位于权益闸放行之后、缓存命中 / 配额扣减 / 大模型调用之前；仅付费产物（oracle / basic 预览不受影响）
  const h0 = SERVER.indexOf("app.post('/api/wealth-oracle', "); const h1 = SERVER.indexOf("app.post('/api/wealth-oracle/stream', ");
  const g0 = SERVER.indexOf('// 🛡️ E199（主公军令 2026-12-31）：财富防蹭强校验——与缘分侧'); const g1 = SERVER.indexOf('// 🛡️ E199（主公军令 2026-12-31）：财富防蹭强校验（流式成功点同源');
  assert.ok(h0 < g0 && g0 < SERVER.indexOf('第一道拦截:Cache Hit', h0) && g0 < SERVER.indexOf('wealthCounterDelta(_guardPlans', h0), '非流式守卫须先于缓存命中与配额扣减');
  assert.ok(h1 < g1 && g1 < SERVER.indexOf('const _lockG', h1), '流式守卫须先于周期锁 / 配额扣减');
  assert.ok(SERVER.indexOf('if (WEALTH_PAID_REPORT_TYPES.has(reportType)) {', h0) < g0 && g0 < SERVER.indexOf('// ✦ E162-刀六：财富年报澳洲财年卷别', h0), '非流式守卫位于付费产物闸内（oracle / basic 豁免）');
  assert.ok(SERVER.indexOf('if (WEALTH_PAID_REPORT_TYPES.has(reportType)) {', h1) < g1 && g1 < SERVER.indexOf('[wealth-stream] [STREAM] Stream request', h1), '流式守卫位于付费产物闸内');
});

test('E199-④ 核心禁区零改动守卫（提交区间版）：companion/ api/ billing/ db/ e162Quota.mjs 与六语语言包在 BASE..END（提交前按暂存区）0 字节；入编两链、链段仍 134', () => {
  const FORBIDDEN = ['companion/', 'api/', 'billing/', 'db/', 'lib/commercial/e162Quota.mjs', ...['zh', 'en', 'fr', 'es', 'th', 'vi'].map((l) => `web/src/i18n/locales/${l}.json`)];
  for (const p of FORBIDDEN) {
    assert.equal(numLines(rg(p)), 0, `${p} 须 0 字节改动（BASE ${BASE}..${END}）`);
    assert.equal(names(p).trim(), '', `${p} 不得新增 / 删除 / 改名文件`);
  }
  // server.js 极窄微创：仅两处守卫，增删行数 ≤ 30（军令预估 15–25 行）
  assert.ok(numLines(rg('server.js')) <= 30, `server.js 增删行数须 ≤30（实为 ${numLines(rg('server.js'))}）`);
  for (const k of ['test:fast', 'test:astro']) {
    const s = PKG.scripts[k];
    const iPrev = s.indexOf(PREV); const i = s.indexOf(SELF);
    assert.ok(iPrev > 0 && i > iPrev, `${k} 中 e199 须居 e198 之后`);
    assert.ok(s.slice(iPrev + PREV.length, i).trim() === '', `${k} 中 e199 须与 e198 同段紧邻续接`);
    assert.equal((s.match(new RegExp(SELF.replace(/[.]/g, '\\.'), 'g')) || []).length, 1, `${k} 中 e199 须恰一次`);
  }
  assert.strictEqual(PKG.scripts['test:astro'].split('&&').map((x) => x.trim()).filter(Boolean).length, 134, '军规链段数漂移');
});
