/**
 * loginGate.mjs —— 全档位支付前强制登录门（E163.7 刀一 · 前端纯逻辑核）
 * ═══════════════════════════════════════════════════════════════════════════
 * 🔴 E163.7（主公军令 2026-12-06）：线上实锤——无痕匿名点 $4.99 / $9.99 未弹登录门，
 *    直接进 SANDBOX 收银台并可「一键模拟付款」匿名解锁（E99「沙盒零阻力」旧链）。
 *    切 Live 前必封：匿名付讫 ⇒ 无 user_id ⇒ 语种永久锁落空、灵宠接口 403、报告仅存
 *    当前浏览器临时缓存（关窗即蒸发 ⇒ 拒付风险）、白名单测试链打不通。
 *
 * 治法（与 sandboxCheckout.mjs 开合总线同构）：
 *   · **唯一入口**：任意付费入口未登录 ⇒ openLoginGate({ kind:'purchase', plan, resume })；
 *     顶栏「登录」胶囊 ⇒ openLoginGate({ kind:'login' })。
 *   · **同轨**：不读 PAYMENT_MODE、不探测沙盒态 —— 沙盒与正式同一道门。
 *   · **意图续接**：档位落 PENDING_CHECKOUT_KEY（E72 既有意图键：Google 整页重定向回跳后
 *     由 /result 冷启动链消费）；页内邮箱验证码通过 ⇒ payload.resume(token, plan) 直拉收银台。
 *   · **收口**：门被关闭（未登录即离开）⇒ 清意图键，杜绝陈年意图劫持下一次登录。
 *
 * 🔴 纯逻辑核：零网络 / 零 DOM / 零 SDK（仅模块级开合总线）；Node 可直接 import 单测。
 * ═══════════════════════════════════════════════════════════════════════════
 */

/* ── 测试锚点（与组件同源；真页几何/可见性断言据此定位）── */
export const LOGIN_GATE_TESTID = 'ks-login-gate';
export const LOGIN_GATE_EMAIL_TESTID = 'gate-email';
export const LOGIN_GATE_SEND_TESTID = 'gate-send-code';
export const LOGIN_GATE_GOOGLE_TESTID = 'gate-google';
export const LOGIN_PILL_TESTID = 'e1637-login-pill';

/** E72 既有购买意图键（/result 冷启动续单链、WealthReportPage、AuthButton 同读同写） */
export const PENDING_CHECKOUT_KEY = 'ks_pending_checkout_plan';

export const LOGIN_GATE_KINDS = Object.freeze(['purchase', 'login']);
export const LOGIN_GATE_LANGS = Object.freeze(['zh', 'en', 'fr', 'es', 'th', 'vi']);

/**
 * 六语权威字典（内联；不走 i18n 基准表）。
 *   · loginTitle / loginSub：顶栏胶囊唤起的「纯登录」门标题与副标（购买门沿用 WealthLoginGate 既有词条）。
 *   · signIn：未登录胶囊文案；signedIn：已登录胶囊前缀（后接脱敏邮箱）。
 */
export const LOGIN_GATE_TEXT = Object.freeze({
  zh: { loginTitle: '登录账号', loginSub: '登录后，报告与权益将保存到您的账号', signIn: '登录', signedIn: '已登录' },
  en: { loginTitle: 'Sign in', loginSub: 'Your reports and access are saved to your account after signing in', signIn: 'Sign In', signedIn: 'Signed in' },
  fr: { loginTitle: 'Connexion', loginSub: 'Vos rapports et vos accès sont enregistrés sur votre compte après connexion', signIn: 'Connexion', signedIn: 'Connecté' },
  es: { loginTitle: 'Iniciar sesión', loginSub: 'Tus informes y accesos se guardan en tu cuenta al iniciar sesión', signIn: 'Iniciar sesión', signedIn: 'Sesión iniciada' },
  th: { loginTitle: 'เข้าสู่ระบบ', loginSub: 'รายงานและสิทธิ์ของคุณจะบันทึกไว้ในบัญชีหลังเข้าสู่ระบบ', signIn: 'เข้าสู่ระบบ', signedIn: 'เข้าสู่ระบบแล้ว' },
  vi: { loginTitle: 'Đăng nhập', loginSub: 'Báo cáo và quyền truy cập sẽ được lưu vào tài khoản sau khi đăng nhập', signIn: 'Đăng nhập', signedIn: 'Đã đăng nhập' },
});

/** 取词：非法语种回落 en；仍缺 ⇒ ''（绝不臆造） */
export function loginGateText(key, lang) {
  const L = LOGIN_GATE_LANGS.includes(String(lang || '').split('-')[0]) ? String(lang).split('-')[0] : 'en';
  const v = LOGIN_GATE_TEXT[L] && LOGIN_GATE_TEXT[L][key];
  return typeof v === 'string' ? v : '';
}

/** 邮箱脱敏（已登录胶囊展示）：shanzi1800+free@gmail.com ⇒ sh•••@gmail.com；畸形 ⇒ 空串 */
export function e1637MaskEmail(email) {
  const s = String(email == null ? '' : email).trim();
  const at = s.lastIndexOf('@');
  if (at <= 0 || at === s.length - 1) return '';
  const local = s.slice(0, at);
  const head = local.slice(0, Math.min(2, local.length));
  return head + '•••' + s.slice(at);
}

/* ═══════════ 开合总线（全局模态 · 任意调用点唤起）═══════════ */

const _subs = new Set();
let _current = null;

function _emit() {
  for (const fn of [..._subs]) {
    try { fn(_current); } catch (_) { /* 单个订阅者异常不得阻断其余（零级联） */ }
  }
}

/** 订阅（返回退订函数）；非法入参 ⇒ 空退订 */
export function subscribeLoginGate(fn) {
  if (typeof fn !== 'function') return () => {};
  _subs.add(fn);
  return () => { _subs.delete(fn); };
}

/**
 * 唤起登录门。
 * @param {{ kind?: 'purchase'|'login', plan?: string|null, source?: string,
 *           resume?: (token: string, plan: string) => void, onClose?: () => void }} payload
 *   · kind='purchase'：须带 plan；页内验证通过 ⇒ resume(token, plan)；关闭 ⇒ onClose（复位支付锁）。
 *   · kind='login'  ：纯登录；验证通过 ⇒ 调用方在 resume 内自行处理（缺省整页刷新回填账号态）。
 * 非法入参 ⇒ null（不弹空壳）。
 */
export function openLoginGate(payload) {
  if (!payload || typeof payload !== 'object') return null;
  const kind = payload.kind === 'login' ? 'login' : 'purchase';
  const plan = typeof payload.plan === 'string' && payload.plan ? payload.plan : null;
  if (kind === 'purchase' && !plan) return null;
  _current = {
    kind,
    plan,
    source: typeof payload.source === 'string' ? payload.source : '',
    resume: typeof payload.resume === 'function' ? payload.resume : null,
    onClose: typeof payload.onClose === 'function' ? payload.onClose : null,
  };
  _emit();
  return _current;
}

/** 关闭并清空（返回被关闭的 payload，供宿主执行收口） */
export function closeLoginGate() {
  const prev = _current;
  _current = null;
  _emit();
  return prev;
}

export function getLoginGate() {
  return _current;
}

/**
 * 意图键收口（纯函数，store 注入 ⇒ Node 可测）：
 *   · purchase 门被关闭而未登录 ⇒ 清意图键（防陈年意图劫持下一次登录）；
 *   · 纯登录门唤起前 ⇒ 亦清陈年意图键。
 */
export function clearPendingCheckout(store) {
  try { if (store) store.removeItem(PENDING_CHECKOUT_KEY); } catch (_) { /* 无痕模式 */ }
}
