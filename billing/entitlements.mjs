// ════════════════════════════════════════════════════════════════════
// 💳 E166.3 · 收款安全屋 / 权益读写与商业阶梯门禁（paid_plans 片段构造 / 已购判定 / 周期锁与配额 / 权益解析与原子扣减 / /api/me）（主公军令 2026-12-10）
//    原 server.js 第 14925–15009、15033–15256、15314–15383、15429–15871、15976–16076、16161–16175、16768–16812、17136–17166 行纯搬家。由 server.js 经 createBillingModule(deps) 显式注入共享基础设施后装配，
//    路由处理器由 server.js 原位挂载（挂载点与中间件先后顺序同抽离前）。本目录内任何文件严禁反向 import server.js。
//    · 搬入代码保持原缩进、逐字未改（仅路由处理器由匿名注册改为具名 `async function xxxHandler(req, res)`）。
//    · `// @billing-seg` / `// @billing-handler` 标记仅供测试拼合视图按原位回填（见 test/tools/billing_src.mjs）。
// ════════════════════════════════════════════════════════════════════
export function createEntitlements(deps) {
  const {
    isSandboxPaymentMode,
    e162TierOf,
    e162ReportAccess,
    E162_QUOTA_MATRIX,
    E162_BUCKETS,
    e162MonthKey,
    e162YearKey,
    e162CycleKeys,
    e162ResetOnceLedger,
    e162QuotaCheck,
    createSupabaseLedgerStore,
    createMemoryLedgerStore,
    e162QuotaGate,
    safeFetch,
    _e30AdminExpectedKey,
    _e30ExtractToken,
    _e30SafeEqual,
  } = deps;
  // 🔒 晚绑定槽位（E166.2 血训：漏注入在运行时是静默 undefined）：下列灵宠句柄由 companion/ 装配产出，
  //    而本模块装配早于 companion ⇒ 不能在创建期解构（const TDZ）。创建期先放入「一触即抛」占位，
  //    companion 装配完成后由 server.js 调 billing.attachFamiliar() 回填；回填前若被使用立即抛错，绝不静默。
  let FAMILIAR_CHART_SIG_RE = _lateMissing('FAMILIAR_CHART_SIG_RE');
  let _e1635Core = _lateMissing('_e1635Core');
  let _e1635ReadLock = _lateMissing('_e1635ReadLock');
  let _e1651Hot = _lateMissing('_e1651Hot');
  function attachLate(h) {
    if (!h || !(h.FAMILIAR_CHART_SIG_RE instanceof RegExp)) throw new Error('[billing/entitlements.mjs] 晚绑定句柄缺失或类型不符：FAMILIAR_CHART_SIG_RE');
    if (!h || !(typeof h._e1635Core === 'function')) throw new Error('[billing/entitlements.mjs] 晚绑定句柄缺失或类型不符：_e1635Core');
    if (!h || !(typeof h._e1635ReadLock === 'function')) throw new Error('[billing/entitlements.mjs] 晚绑定句柄缺失或类型不符：_e1635ReadLock');
    if (!h || !(typeof h._e1651Hot === 'function')) throw new Error('[billing/entitlements.mjs] 晚绑定句柄缺失或类型不符：_e1651Hot');
    FAMILIAR_CHART_SIG_RE = h.FAMILIAR_CHART_SIG_RE;
    _e1635Core = h._e1635Core;
    _e1635ReadLock = h._e1635ReadLock;
    _e1651Hot = h._e1651Hot;
  }
// @billing-seg g1.1
// ── 权益周期时间（月卡配额重置 / 年卡过期）──
function computeNextMonthStartUTC() {
  const now = new Date();
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 1, 0, 0, 0, 0)).toISOString();
}
function computeOneYearLaterUTC() {
  const now = new Date();
  return new Date(Date.UTC(now.getUTCFullYear() + 1, now.getUTCMonth(), now.getUTCDate(), 0, 0, 0, 0)).toISOString();
}
// 🆕 E129-刀五：全通月订有效期（自然月+1，与年卡同一时间语义族）
function computeOneMonthLaterUTC() {
  const now = new Date();
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, now.getUTCDate(), 0, 0, 0, 0)).toISOString();
}

// ── plan → paid_plans 片段（**合并**写入，绝不覆盖无关字段）──
//   移植自 web/api/webhook.js::buildPlanPayload（逐档对齐，禁止增删档位）
function buildPlanPayload(plan) {
  const resetAt = computeNextMonthStartUTC();
  const yearLater = computeOneYearLaterUTC();
  switch (plan) {
    case 'compatibility_once':
      return { compatibility_once: true };
    case 'wealth_once':
      return { wealth_once: true };
    case 'compatibility_monthly_report':
      return { compatibility_monthly_report: true };
    case 'wealth_monthly_report':
      return { wealth_monthly_report: true };
    case 'compatibility_yearly_report':
      return { compatibility_yearly_report: true };
    case 'wealth_yearly_report':
      return { wealth_yearly_report: true };
    // 🆕 E148-刀三（主公军令 2026-11-19）：$1.99 今日塔罗单次——位＋盘签名名单双轨
    //   （名单 tarot_daily_once_charts 由 webhook 按 chart_sig 落库，E131 同律）
    case 'tarot_daily_once':
      return { tarot_daily_once: true };
    case 'star_monthly_vip':
      return {
        star_monthly_vip: true,
        star_monthly_wealth_allowance: 5,
        star_monthly_wealth_used: 0,
        star_monthly_compatibility_allowance: 5,
        star_monthly_compatibility_used: 0,
        star_monthly_resets_at: resetAt,
      };
    case 'all_pass_yearly':
      return {
        all_pass_yearly: true,
        all_pass_expires_at: yearLater,
        star_monthly_wealth_allowance: 5,
        star_monthly_wealth_used: 0,
        star_monthly_compatibility_allowance: 5,
        star_monthly_compatibility_used: 0,
        star_monthly_resets_at: resetAt,
      };
    // 🆕 E129-刀五（军令 2026-11-09）：$9.99 全通月订——自然月全量开放
    //    （All-Access：订阅有效期内全档可及；到期自动失效，随时可取消语义）
    case 'all_pass_monthly':
      return {
        all_pass_monthly: true,
        all_pass_monthly_expires_at: computeOneMonthLaterUTC(),
      };
    default:
      return { [plan]: true };
  }
}

// ── 旧 plan ID → 新 plan ID（历史 Stripe 商品兼容，含 typo 修复）──
const PLAN_MIGRATION = {
  'insight_once': null,
  'monthly': null,
  'wealth_montly': 'wealth_monthly_report', // typo fix
  'wealth_yearly': null,
};
function normalizePlanId(plan) {
  const p = String(plan == null ? '' : plan);
  if (Object.prototype.hasOwnProperty.call(PLAN_MIGRATION, p)) return PLAN_MIGRATION[p];
  return p;
}

// ── 已购判定（防重复扣款）：宽档覆盖窄档。now 可注入 ⇒ 可测 ──
//   🛍️ E24⑥②（军师裁决 2026-10-07）：月卡配额**只覆盖月报/年报**，绝不覆盖 $4.99 先天 once
//   （once 是「永久落库死锁」核心资产，须单买或全通年卡解锁 ⇒ 否则 $9.99 可白嫖 $4.99）。

// @billing-seg-end g1.1
// @billing-seg g1.3
function planHasAccess(plans, target, now) {
  const p = plans || {};
  const ts = now instanceof Date ? now : new Date();
  if (p[target] === true) return true;
  // ✦ E162.5（主公军令 2026-12-03 · 防重复扣款安全网）：四档新会员位——VIP 年卡覆盖全档；
  //   全站月卡覆盖 once 族＋月报（年报不覆盖 ⇒ 年报购买键直呼 VIP，仍属合法新单）。缺此判 ⇒ 会员点「解锁」在 live 下被真实下单。
  const _e1625Tier = e162TierOf(p, ts);
  if (_e1625Tier === 'vip_annual') return true;
  if (_e1625Tier === 'pass_monthly' && !/yearly/.test(String(target))) return true;
  const ap = p.all_pass_yearly === true && (!p.all_pass_expires_at || ts < new Date(p.all_pass_expires_at));
  // 🆕 E129-刀五：全通月订（订阅期内全档覆盖——含 once；到期即失效不可白嫖）
  const apm = p.all_pass_monthly === true && (!p.all_pass_monthly_expires_at || ts < new Date(p.all_pass_monthly_expires_at));
  // 月卡 5 次配额（跨月由 starMonthlyQuotaRoll 归零；不再以 resets_at 作为「订阅有效」判据 —— 见该函数注释）
  const quotaOk = (usedKey, allowKey) =>
    p.star_monthly_vip === true
    && (Number(p[usedKey]) || 0) < (Number(p[allowKey]) || 0);

  if (target === 'compatibility_once' || target === 'wealth_once' || target === 'tarot_daily_once') {
    // 🔴 once 档：月卡配额**不覆盖**（自身档已在上方判定），全通年卡/全通月订可覆盖
    //   （🆕 E148-刀三：tarot_daily_once 入 once 族——防重付布尔口径同律；会员日限
    //    判定走独立配额核 tarotDailyEntitlement，不占本布尔闸）
    if (ap) return true;
    if (apm) return true;
    return false;
  }
  if (target === 'compatibility_monthly_report' || target === 'compatibility_yearly_report') {
    if (ap) return true;
    if (apm) return true;
    if (quotaOk('star_monthly_compatibility_used', 'star_monthly_compatibility_allowance')) return true;
  }
  if (target === 'wealth_monthly_report' || target === 'wealth_yearly_report') {
    if (ap) return true;
    if (apm) return true;
    if (quotaOk('star_monthly_wealth_used', 'star_monthly_wealth_allowance')) return true;
  }

  return false;
}

// ── 财富权益（纯函数，**按产物分档**）：命中则返回方法名，无权益返回 null ──
//   分档规则（= 产品付费阶梯，与前端 wealthEntitledFor(type) 同源）：
//     · once（$4.99 先天报告）→ wealth_once        / 月卡配额 / 全通年卡
//     · monthly（$2.99 月报） → wealth_monthly_report / 月卡配额 / 全通年卡
//     · yearly（$29.99 年报） → wealth_yearly_report  / 全通年卡
//   🔴 禁止退化成「任一财富档即放行」的宽判 —— 否则 $4.99 用户可直接白拿 $29.99 年报。
//   （Vercel 生产版 wealth-oracle.js 正是宽判，属历史遗留营收漏洞，本次**不放行**。）
function wealthEntitledByType(plans, reportType, now) {
  const p = plans || {};
  const ts = now instanceof Date ? now : new Date();
  const apValid = p.all_pass_yearly === true && (!p.all_pass_expires_at || ts < new Date(p.all_pass_expires_at));
  // 🆕 E129-刀五：全通月订（订阅期内全档可及，到期失效）
  const apmValid = p.all_pass_monthly === true && (!p.all_pass_monthly_expires_at || ts < new Date(p.all_pass_monthly_expires_at));
  const starQuotaOk = p.star_monthly_vip === true
    && (Number(p.star_monthly_wealth_used) || 0) < (Number(p.star_monthly_wealth_allowance) || 0);
  if (reportType === 'once') {
    // 🔴 军师裁决 1（2026-10-07）：月卡配额**绝不**赠送 $4.99 先天报告 —— once 只有自身档或全通年卡/全通月订。
    //   （旧实现给「月卡配额」覆盖 once ⇒ $9.99 白拿 $4.99 ⇒ 营收漏洞，本次封堵。）
    if (p.wealth_once === true) return 'wealth_once';
    if (apValid) return 'all_pass_yearly';
    if (apmValid) return 'all_pass_monthly';
    return null;
  }
  if (reportType === 'monthly') {
    if (p.wealth_monthly_report === true) return 'wealth_monthly_report';
    if (starQuotaOk) return 'star_monthly_vip';
    if (apValid) return 'all_pass_yearly';
    if (apmValid) return 'all_pass_monthly';
    return null;
  }
  if (reportType === 'yearly') {
    if (p.wealth_yearly_report === true) return 'wealth_yearly_report';
    // 🛍️ E24⑥②：月卡含「财富年报免费生成 1 次」（圣经 §2.1）⇒ 补 starQuotaOk
    if (starQuotaOk) return 'star_monthly_vip';
    if (apValid) return 'all_pass_yearly';
    if (apmValid) return 'all_pass_monthly';
    return null;
  }
  return null;
}

// ═══════════════════════════════════════════════════════════════
// 💳 E131-A（主公军令 2026-11-09）财富 once 档「按盘隔离」内核
//   病灶：账号级 paid_plans.wealth_once 布尔对任意生日盘放行 ⇒ 新生日直接
//   短路跳过 $4.99 付费墙（权限串流）。治法：付讫落库「盘签名名单」
//   wealth_once_charts（封顶 50）；wealth_once 账号位自此只对名单内盘放行。
//   🔴 与 web/src/lib/wealthChartSig.mjs **逐字镜像**（同输入同输出，e131 闸门双向锁定）；
//      签名形态 birthDate|birthTime|lat|lon|tz（坐标 toFixed(4) 归一）。
// ═══════════════════════════════════════════════════════════════
const WEALTH_CHART_SIG_MAX = 50;
function wealthChartSigOf(birthDate, birthTime, lat, lon, tz) {
  const bd = String(birthDate == null ? '' : birthDate).trim().slice(0, 10);
  const bt = String(birthTime == null ? '' : birthTime).trim().slice(0, 5);
  const tzS = String(tz == null ? '' : tz).trim();
  const r4 = (v) => { const n = Number(v); return Number.isFinite(n) ? n.toFixed(4) : ''; };
  return [bd, bt, r4(lat), r4(lon), tzS].join('|');
}
function normalizeWealthChartSig(raw) {
  const s = String(raw == null ? '' : raw).trim();
  if (!FAMILIAR_CHART_SIG_RE.test(s)) return '';
  const parts = s.split('|');
  return wealthChartSigOf(parts[0], parts[1], parts[2], parts[3], parts[4]);
}
function wealthOnceChartListed(plans, chartSig) {
  if (!chartSig) return false;
  const p = plans || {};
  if (p.wealth_once !== true) return false;
  const list = Array.isArray(p.wealth_once_charts) ? p.wealth_once_charts : [];
  return list.indexOf(chartSig) !== -1;
}
function wealthAllPassActive(plans, now) {
  const p = plans || {};
  const ts = now instanceof Date ? now : new Date(now);
  const ap = p.all_pass_yearly === true && (!p.all_pass_expires_at || ts < new Date(p.all_pass_expires_at));
  const apm = p.all_pass_monthly === true && (!p.all_pass_monthly_expires_at || ts < new Date(p.all_pass_monthly_expires_at));
  // ✦ E162.5（主公军令 2026-12-03 · 防重复扣款安全网）：四档新会员位（VIP 年卡 / 全站月卡）视作有效全通——
  //   create-checkout「换盘重购」放行判据引用本函数；缺此判 ⇒ 会员新盘点「解锁」被当作合法新单真实下单。
  //   年报闸不在此函数（e162ReportAccess 的 VIP_ONLY 分支独立把守：月卡年报仍拒）。
  const _e1625T = e162TierOf(p, ts);
  return ap || apm || _e1625T === 'vip_annual' || _e1625T === 'pass_monthly';
}

// ═══════════════════════════════════════════════════════════════════════════
// 💳 E148-刀二（主公军令 2026-11-19 · 裁决③：E131 对称形制，不造新缓存键）
//   合婚 once 档「按盘隔离」内核：
//   病灶：账号级 paid_plans.compatibility_once 布尔位只绑账号不绑盘——换一对
//   新人（新 d1/d2 双盘）直接短路跳过 $4.99 付费墙（权限串流，E131 同型）。
//   治法：付讫时把「双盘组合签名」落库进 paid_plans.compatibility_once_charts
//   （封顶 50）；判定走名单；老用户（位 true 且名单空）首次回访懒回填锚定
//   当前组合（read-merge-write best-effort）。
//   🔴 与 web/src/lib/compatComboSig.mjs **逐字镜像**（同输入同输出，e148 闸门
//      双向锁定）；单人盘块 birthDate|birthTime|lat|lon|tz（坐标 toFixed(4)
//      归一），双块字典序排序后以 ~ 拼接（同一对伴侣不拘 a/b 输入序恒同签名）。
// ═══════════════════════════════════════════════════════════════════════════
const COMPAT_COMBO_SIG_MAX = 50;
function compatPersonBlock(birthDate, birthTime, lat, lon, tz) {
  const bd = String(birthDate == null ? '' : birthDate).trim().slice(0, 10);
  const bt = String(birthTime == null ? '' : birthTime).trim().slice(0, 5);
  const tzS = String(tz == null ? '' : tz).trim();
  const r4 = (v) => { const n = Number(v); return Number.isFinite(n) ? n.toFixed(4) : ''; };
  return [bd, bt, r4(lat), r4(lon), tzS].join('|');
}
function compatComboSigOf(d1, d2, t1, t2, c1, c2) {
  const bd1 = String(d1 == null ? '' : d1).trim().slice(0, 10);
  const bd2 = String(d2 == null ? '' : d2).trim().slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(bd1) || !/^\d{4}-\d{2}-\d{2}$/.test(bd2)) return '';
  const city = (v) => (v && typeof v === 'object' ? v : {});
  const blocks = [
    compatPersonBlock(bd1, t1, city(c1).lat, city(c1).lon, city(c1).tz),
    compatPersonBlock(bd2, t2, city(c2).lat, city(c2).lon, city(c2).tz),
  ].sort();
  if (blocks[0] === blocks[1]) return '';
  return blocks[0] + '~' + blocks[1];
}
function normalizeCompatComboSig(raw) {
  const s = String(raw == null ? '' : raw).trim();
  if (!s) return '';
  const halves = s.split('~');
  if (halves.length !== 2) return '';
  const blocks = halves.map((h) => {
    const f = String(h || '').split('|');
    return compatPersonBlock(f[0], f[1], f[2], f[3], f[4]);
  }).sort();
  if (blocks[0] === blocks[1]) return '';
  if (!blocks.every((b) => FAMILIAR_CHART_SIG_RE.test(b))) return '';
  return blocks[0] + '~' + blocks[1];
}
function compatOnceComboListed(plans, comboSig, scene) {
  if (!comboSig) return false;
  const p = plans || {};
  if (p.compatibility_once !== true) return false;
  const list = Array.isArray(p.compatibility_once_charts) ? p.compatibility_once_charts : [];
  // 🤝 E159-刀一: 情爱裸签名；商道/挚友「签名#场景」
  return list.indexOf(compatKeyFor(comboSig, scene)) !== -1;
}
/** 请求体 ⇒ 组合签名：客户端显式 combo_sig 优先（收银台同链真源），回退由
 *  d1/d2/timeTruth.a/b 就地铸签（monthly/yearly 形态兼容；once 旧客户端无
 *  timeTruth ⇒ 空坐标 ⇒ 畸形 '' ⇒ fail-closed 停付费墙）。 */
function _e148ResolveComboSig(body) {
  const b = body || {};
  const direct = normalizeCompatComboSig(b.combo_sig);
  if (direct) return direct;
  const tt = (b.timeTruth && typeof b.timeTruth === 'object') ? b.timeTruth : {};
  const ta = (tt.a && typeof tt.a === 'object') ? tt.a : {};
  const tb = (tt.b && typeof tt.b === 'object') ? tt.b : {};
  return compatComboSigOf(b.d1, b.d2, ta.birthTime, tb.birthTime,
    { lat: ta.lat, lon: ta.lon, tz: ta.tz }, { lat: tb.lat, lon: tb.lon, tz: tb.tz });
}
// ═══════════════════════════════════════════════════════════════════════════
// 🃏 E148-刀三（主公军令 2026-11-19 · 裁决令）：$1.99 今日塔罗 tarot_daily_once
//   权益形制（E131 对称＋会员日限消歧——「日限按组合计」）：
//   · once 购买 ⇒ 盘签名永久名单 tarot_daily_once_charts（封顶 50，单人盘走 E131
//     chart_sig 通道 birthDate|birthTime|lat|lon|tz）；换盘重购合法（E131 同律）。
//   · 会员日限按盘计：全通年卡 3 盘/天、全通月订/双引擎月卡 2 盘/天；
//     同盘每日限 1 次生成（当日重复查看 ⇒ 复读，零计数零落库）。
//   · 全局熔断：单账号当日生成 ≥10 次 ⇒ 429（防算力刷量）。
//   · 当日日志 paid_plans.tarot_daily_combo_log：[{d:'YYYY-MM-DD', s:盘签名}]——
//     UTC 日翻转 ⇒ 消费侧只取当日条目（旧条目回写时物理清场，jsonb 不膨胀）。
//   🔴 纯函数全部 now 可注入（铁律 19：断言消费真实时钟禁绝对日期）。
// ═══════════════════════════════════════════════════════════════════════════
const TAROT_DAILY_ONCE_SIG_MAX = 50;
// 🤝 E159-刀一（主公军令 2026-11-27）：三场景权益按「签名 + scene」物理隔离（romance / business / friendship）
//   · 情爱＝裸签名/裸位（存量数据逐字节兼容）；商道/挚友＝「签名#场景」落同一名单（'#' 不在签名字符域内）。
//   · 月报/年报＝paid_plans.compatibility_monthly_scenes / compatibility_yearly_scenes 场景名单；
//     旧账号布尔位 true 且名单空 ⇒ 仅覆盖情爱；全通（年卡/月订）不受场景限制。
function compatSceneOf(raw) {
  return raw === 'business' || raw === 'friendship' ? raw : 'romance';
}
function compatKeyFor(sig, scene) {
  if (!sig) return sig;
  return compatSceneOf(scene) === 'romance' ? sig : sig + '#' + compatSceneOf(scene);
}
function compatSceneListed(plans, listKey, scene) {
  const p = plans || {};
  const list = Array.isArray(p[listKey]) ? p[listKey] : [];
  const sc = compatSceneOf(scene);
  // 🤝 E160-刀二（主公军令 2026-11-29）：严格匹配场景——废除「名单空 ⇒ 情爱」兜底。
  //   E159 旧口径令旧账号布尔位（无场景）静默放行情爱月/年报，而单次仍付费墙 ⇒ 三档脏态。
  return list.indexOf(sc) !== -1;
}
function compatSceneListPush(list, scene) {
  const out = (Array.isArray(list) ? list : []).filter((s) => typeof s === 'string');
  if (out.indexOf(compatSceneOf(scene)) === -1) out.push(compatSceneOf(scene));
  return out.slice(-3);
}
// @billing-seg-end g1.3
// @billing-seg g2.1
const TAROT_DAILY_GLOBAL_CAP = 10;
const TAROT_MEMBER_DAILY_COMBOS = { all_pass_yearly: 3, all_pass_monthly: 2, star_monthly_vip: 2 };
function tarotDailyDayKey(now) {
  return _mkDate(now).toISOString().slice(0, 10);
}
function tarotDailyOnceChartListed(plans, chartSig, scene) {
  if (!chartSig) return false;
  const p = plans || {};
  if (p.tarot_daily_once !== true) return false;
  const list = Array.isArray(p.tarot_daily_once_charts) ? p.tarot_daily_once_charts : [];
  // 🤝 E159-刀一: 情爱裸签名；商道/挚友「签名#场景」
  return list.indexOf(compatKeyFor(chartSig, scene)) !== -1;
}
function tarotDailyMemberLimit(plans, now) {
  const p = plans || {};
  const ts = _mkDate(now);
  const ap = p.all_pass_yearly === true && (!p.all_pass_expires_at || ts < new Date(p.all_pass_expires_at));
  const apm = p.all_pass_monthly === true && (!p.all_pass_monthly_expires_at || ts < new Date(p.all_pass_monthly_expires_at));
  if (ap) return TAROT_MEMBER_DAILY_COMBOS.all_pass_yearly;
  if (apm) return TAROT_MEMBER_DAILY_COMBOS.all_pass_monthly;
  if (p.star_monthly_vip === true) return TAROT_MEMBER_DAILY_COMBOS.star_monthly_vip;
  return 0;
}
/** 当日日志条目（UTC 日翻转 ⇒ 旧日条目自然出局） */
function tarotDailyLogEntries(plans, dayKey) {
  const log = Array.isArray(plans && plans.tarot_daily_combo_log) ? plans.tarot_daily_combo_log : [];
  return log.filter((e) => e && typeof e === 'object' && typeof e.d === 'string' && e.d === dayKey && typeof e.s === 'string');
}
/**
 * 今日塔罗权益判定（fail-closed 纯函数，now 可注入）。
 * @returns {{ok, status, reason, method, cached, memberLimit, memberUsed, globalLeft}}
 *   · cached=true ⇒ 该盘当日已生成（复读：内容重出、零计数零落库）
 *   · 失败态：400 NO_CHART_SIG / 402 NO_ENTITLEMENT / 403 MEMBER_DAILY_COMBO_LIMIT
 *     / 429 DAILY_GLOBAL_CAP
 */
function tarotDailyEntitlement(plans, chartSig, now, scene) {
  const _no = (status, reason, memberLimit = 0, memberUsed = 0, globalLeft = 0) =>
    ({ ok: false, status, reason, method: null, cached: false, memberLimit, memberUsed, globalLeft });
  if (!chartSig) return _no(400, 'NO_CHART_SIG');
  const dayKey = tarotDailyDayKey(now);
  const entries = tarotDailyLogEntries(plans, dayKey);
  const globalLeft = TAROT_DAILY_GLOBAL_CAP - entries.length;
  const cached = entries.some((e) => e.s === chartSig);
  if (tarotDailyOnceChartListed(plans, chartSig, scene)) {
    if (cached) return { ok: true, status: 200, reason: 'ONCE_CACHED', method: 'tarot_daily_once', cached: true, memberLimit: 0, memberUsed: 0, globalLeft };
    if (globalLeft <= 0) return _no(429, 'DAILY_GLOBAL_CAP');
    return { ok: true, status: 200, reason: 'ONCE_NEW', method: 'tarot_daily_once', cached: false, memberLimit: 0, memberUsed: 0, globalLeft: globalLeft - 1 };
  }
  const memberLimit = tarotDailyMemberLimit(plans, now);
  const memberUsed = entries.map((e) => e.s).filter((v, i, a) => a.indexOf(v) === i).length;
  if (memberLimit > 0) {
    if (cached) return { ok: true, status: 200, reason: 'MEMBER_CACHED', method: 'member_daily', cached: true, memberLimit, memberUsed, globalLeft };
    // 🔴 全局熔断先于会员日限（429＝服务端自保闸，比配额拒因更硬——once 分支同序）
    if (globalLeft <= 0) return _no(429, 'DAILY_GLOBAL_CAP', memberLimit, memberUsed, 0);
    if (memberUsed >= memberLimit) return _no(403, 'MEMBER_DAILY_COMBO_LIMIT', memberLimit, memberUsed, globalLeft);
    return { ok: true, status: 200, reason: 'MEMBER_NEW', method: 'member_daily', cached: false, memberLimit, memberUsed, globalLeft: globalLeft - 1 };
  }
  return _no(402, 'NO_ENTITLEMENT');
}
/** 当日日志回写（旧日条目物理清场＋同盘去重；返回应落库的当日日志数组） */
function tarotDailyLogAppend(plans, chartSig, dayKey) {
  const entries = tarotDailyLogEntries(plans, dayKey);
  if (entries.some((e) => e.s === chartSig)) return entries;
  entries.push({ d: dayKey, s: chartSig });
  return entries;
}
/**
 * 今日塔罗确定性抽牌（生日＋当日键五位散列——与 E107 今日塔罗同律同牌：
 * tarotDailyDraw(bd, 今日) === _e107DailyTarotFor(bd)，两链同源牌面不分歧（E109 血训）。
 * dayKey 参数化 ⇒ 闸门可注入日期断言；缺生日 ⇒ null 显式缺席绝不臆造。 */
// @billing-seg-end g2.1
// @billing-seg g3.1
const WEALTH_DAILY_LIMIT = 10;                       // §3 每日 AI 调用上限（非 once 用户）
const WEALTH_SHARED_CACHE_TTL_HOURS = 24;            // §5 普通（共享）缓存 TTL

// ── 时间基元（全 UTC，与 Vercel 版 / 线上 paid_plans 字段语义一致）──
function _mkDate(v) { return v instanceof Date ? v : new Date(v); }
function startOfUTCMonth(d) { const t = _mkDate(d); return new Date(Date.UTC(t.getUTCFullYear(), t.getUTCMonth(), 1, 0, 0, 0, 0)); }
function startOfNextUTCMonth(d) { const t = _mkDate(d); return new Date(Date.UTC(t.getUTCFullYear(), t.getUTCMonth() + 1, 1, 0, 0, 0, 0)); }
function startOfUTCDay(d) { const t = _mkDate(d); return new Date(Date.UTC(t.getUTCFullYear(), t.getUTCMonth(), t.getUTCDate(), 0, 0, 0, 0)); }
function startOfNextUTCDay(d) { const t = _mkDate(d); return new Date(Date.UTC(t.getUTCFullYear(), t.getUTCMonth(), t.getUTCDate() + 1, 0, 0, 0, 0)); }
function sameUTCDay(a, b) {
  const x = _mkDate(a), y = _mkDate(b);
  return !isNaN(x.getTime()) && !isNaN(y.getTime())
    && x.getUTCFullYear() === y.getUTCFullYear() && x.getUTCMonth() === y.getUTCMonth() && x.getUTCDate() === y.getUTCDate();
}
function _daysInUTCMonth(year, month1) { return new Date(Date.UTC(year, month1, 0, 0, 0, 0, 0)).getUTCDate(); }

// ── §4 Solar Return 周期：以**主账户生日**（user_profiles.birth_date）的月-日为唯一轴心 ──
//   换测算对象不改周期（圣经 §4：防「换伴侣无限刷新」）。
//   返回 { ok, cycleStart, cycleEnd }；生日缺失/非法 ⇒ ok:false = **弃权不误锁**
//   （成本风险 ≪ 误锁付费用户；且闸门有正向断言保证合法生日下必锁）。
function solarReturnCycle(userBirthDate, now) {
  const m = typeof userBirthDate === 'string' ? userBirthDate.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/) : null;
  if (!m) return { ok: false };
  const bm = Number(m[2]); let bd = Number(m[3]);
  if (!(bm >= 1 && bm <= 12) || !(bd >= 1 && bd <= 31)) return { ok: false };
  const d = _mkDate(now);
  if (isNaN(d.getTime())) return { ok: false };
  const y = d.getUTCFullYear();
  bd = Math.min(bd, _daysInUTCMonth(y, bm));   // 2-29 之类：非闰年钳到月末，绝不造非法日期
  const thisYear = new Date(Date.UTC(y, bm - 1, bd, 0, 0, 0, 0));
  let cycleStart, cycleEnd;
  if (d >= thisYear) {
    cycleStart = thisYear;
    cycleEnd = new Date(Date.UTC(y + 1, bm - 1, Math.min(bd, _daysInUTCMonth(y + 1, bm)), 0, 0, 0, 0));
  } else {
    cycleStart = new Date(Date.UTC(y - 1, bm - 1, Math.min(bd, _daysInUTCMonth(y - 1, bm)), 0, 0, 0, 0));
    cycleEnd = thisYear;
  }
  return { ok: true, cycleStart, cycleEnd };
}

// ── §2.1 生成周期死锁：月报=自然月 1 次 / 年报=Solar Return 周期 1 次 ──
//   🔴 军师裁决 3：年卡（all_pass_yearly）**不豁免**周期死锁 —— 年卡只豁免「付费」，不豁免「算力」。
function wealthPeriodLock(plans, reportType, userBirthDate, now) {
  const p = plans || {};
  const d = _mkDate(now);
  if (reportType === 'monthly') {
    const start = startOfUTCMonth(d), end = startOfNextUTCMonth(d);
    const last = p.monthly_wealth_report_generated_at ? _mkDate(p.monthly_wealth_report_generated_at) : null;
    if (last && !isNaN(last.getTime()) && last >= start && last < end) {
      return { locked: true, nextAvailable: end.toISOString() };
    }
    return { locked: false, nextAvailable: null };
  }
  if (reportType === 'yearly') {
    const cyc = solarReturnCycle(userBirthDate, d);
    if (!cyc.ok) return { locked: false, nextAvailable: null };
    const last = p.yearly_wealth_report_generated_at ? _mkDate(p.yearly_wealth_report_generated_at) : null;
    if (last && !isNaN(last.getTime()) && last >= cyc.cycleStart && last < cyc.cycleEnd) {
      return { locked: true, nextAvailable: cyc.cycleEnd.toISOString(), solarReturnStart: cyc.cycleStart.toISOString() };
    }
    return { locked: false, nextAvailable: null };
  }
  return { locked: false, nextAvailable: null };
}

// ── §3 每日熔断：非 once 用户 ≤10 次/日 ──
//   once 用户走永久缓存 = 0 次 AI ⇒ 天然豁免（圣经 §3 注）。
function wealthDailyRateLimit(plans, now) {
  const p = plans || {};
  if (p.wealth_once === true) return { limited: false, count: 0, resetsAt: null };
  const d = _mkDate(now);
  const resetAt = p.daily_wealth_call_resets_at ? _mkDate(p.daily_wealth_call_resets_at) : null;
  const sameDay = !!resetAt && sameUTCDay(resetAt, d);
  const count = sameDay ? (Number(p.daily_wealth_call_count) || 0) : 0;
  return { limited: count >= WEALTH_DAILY_LIMIT, count, resetsAt: startOfNextUTCDay(d).toISOString() };
}

// ── 月卡配额自然月清零（§3：月卡每月 5 次）──
//   病根：旧实现以 `now < star_monthly_resets_at` 作为「月卡仍有效」判据，而 Stripe 续订事件
//   （invoice.payment_succeeded）后端不处理 ⇒ resets_at 过期即**永久失效**（付费用户次月直接 402）。
//   治法：`star_monthly_vip === true` 即视为订阅有效，跨自然月把 used 归零 + resets_at 前移。
function starMonthlyQuotaRoll(plans, now) {
  const p = plans || {};
  const d = _mkDate(now);
  const resetsAt = p.star_monthly_resets_at ? _mkDate(p.star_monthly_resets_at) : null;
  const expired = !resetsAt || isNaN(resetsAt.getTime()) || d >= resetsAt;
  if (!expired) return { rolled: false, delta: {} };
  return {
    rolled: true,
    delta: {
      star_monthly_wealth_used: 0,
      star_monthly_compatibility_used: 0,
      star_monthly_resets_at: startOfNextUTCMonth(d).toISOString(),
    },
  };
}

// ── 计费/计数递增片段（调用方 merge 后 PATCH；单一真源，端点内严禁手写）──
//   opts.withDaily=false      → 只取周期时间戳（**生成成功后**才写）
//   opts.withTimestamp=false  → 只取配额/日计数（**AI 调用前**扣减，防双花）
function wealthCounterDelta(plans, reportType, method, now, opts) {
  const p = plans || {};
  const d = _mkDate(now);
  const o = opts || {};
  const resetAt = p.daily_wealth_call_resets_at ? _mkDate(p.daily_wealth_call_resets_at) : null;
  const sameDay = !!resetAt && sameUTCDay(resetAt, d);
  const delta = {};
  if (o.withDaily !== false) {
    delta.daily_wealth_call_count = sameDay ? (Number(p.daily_wealth_call_count) || 0) + 1 : 1;
    delta.daily_wealth_call_resets_at = startOfUTCDay(d).toISOString();
  }
  if (o.withQuota !== false && method === 'star_monthly_vip') {
    const roll = starMonthlyQuotaRoll(p, d);
    Object.assign(delta, roll.delta);
    const base = roll.rolled ? 0 : (Number(p.star_monthly_wealth_used) || 0);
    delta.star_monthly_wealth_used = base + 1;
  }
  if (o.withTimestamp !== false) {
    if (reportType === 'monthly') delta.monthly_wealth_report_generated_at = d.toISOString();
    if (reportType === 'yearly') delta.yearly_wealth_report_generated_at = d.toISOString();
  }
  return delta;
}

// ── §5 缓存分层 ──
//   Tier A（共享 24h）：所有请求者共用；超过 24h 的行不再作为**共享缓存**信任。
function wealthSharedCacheSince(now) {
  return new Date(_mkDate(now).getTime() - WEALTH_SHARED_CACHE_TTL_HOURS * 3600 * 1000).toISOString();
}
//   Tier B（本人报告周期）：Tier A 过期后，**本期已生成**的报告仍必须可读 ——
//   否则「24h TTL」× 「自然月/周期死锁」叠加会把付了钱的用户在期内锁死（可见回归）。
//   once = 永久（null ⇒ 不加时间过滤）；monthly = 本自然月；yearly = 本 Solar Return 周期。
function wealthPeriodCacheSince(reportType, userBirthDate, now) {
  const d = _mkDate(now);
  if (reportType === 'once') return null;
  if (reportType === 'monthly') return startOfUTCMonth(d).toISOString();
  if (reportType === 'yearly') {
    const cyc = solarReturnCycle(userBirthDate, d);
    return cyc.ok ? cyc.cycleStart.toISOString() : null;
  }
  return null;
}

// ── 护栏拒绝文案（非流式 403/429 与流式 SSE 错误帧共用同一真源）──
const WEALTH_GUARD_MSG = {
  MONTHLY_WEALTH_REPORT_QUOTA_EXHAUSTED: '本月财富月报已生成，请下月 1 日再来（月内重复查看刷新页面即走缓存）。',
  YEARLY_WEALTH_REPORT_QUOTA_EXHAUSTED: '本周期的财富年报已生成，请在下一个宇宙生日周期再来。',
  DAILY_WEALTH_RATE_LIMIT_EXCEEDED: '今日财富 AI 调用已达上限（10 次/日），请明日 00:00 后再试。',
  // 🆕 E143-刀二（军令 2026-11-17）：星历限流器共用护栏文案（走本真源形制——军令模块三 3.2）
  ASTRAL_RATE_LIMIT_EXCEEDED: '星流过急，稍候片刻再来呼唤星灵吧（每分钟限流保护中）。',
};
function wealthGuardBody(code, extra) {
  // 🛡️ E47（主公亲令 2026-10-14）: 信封带 `sandbox` 标记 —— 前端据此在真机测试态
  //   显示「测试重置 / 重新推演」按钮，且**绝不**把测试态渲染成商业锁死死胡同。
  return Object.assign({ success: false, error: WEALTH_GUARD_MSG[code] || code, code, sandbox: isSandboxPaymentMode(process.env) }, extra || {});
}

// ── 🛡️ E47（主公亲令 2026-10-14）: 跨版本 read-through「已有报告就地吐稿」──
//   病根（主公真机实测 2026-10-14 17:41）：
//     ① 缓存键内嵌版本号（`wealth:<ver>:…`）⇒ 版本 bump 后旧版生成的老盘**全线失联**；
//     ② 护栏的周期锁是**账号级**（`monthly_wealth_report_generated_at`），不是盘级
//        ⇒ 本月已为 A 盘生成过 1 份，换 B 盘再要月报必被 403 拦死；
//     ③ 叠加日熔断（count≥10）⇒ 主公被「周期锁 + 日限」双重锁死，且库里**根本没有该盘任何行**
//        （实测 `ai_insights_cache` 中 1972-08-08 = **0 行**）。
//   治法：护栏判决前先按「同盘（日期+时辰+坐标+时区+语种+类型）、版本号通配」回捞最近一份已生成报告；
//   捞到即按正常成功载荷**原地吐长卷**（`cached:true`），严禁弹窗阻断 —— 与公告文案
//   「同一份出生信息重新查看时，会直接读取已生成的报告」对齐（此前只有代码之外的口头承诺）。
async function readThroughWealthReport(SB_URL, SB_KEY, p) {
  if (!SB_URL || !SB_KEY || !p || !p.birthDate) return null;
  // ⚠️ PostgREST 的 like 通配符是 `*`（映射为 SQL `%`）：版本号段用 `*` 通配，其余段逐字锚定。
  const pat = `wealth:*:${p.birthDate}:${p.time}:${p.lat}:${p.lon}:${p.tz}:${p.lang}:${p.reportType}`;
  // ✦ E185：月报回捞只认 UTC 当月缓存行（created_at ≥ 本月 1 日）——周期锁命中而当月无缓存行 ⇒ 返回 null，绝不再吐上月旧稿
  const since = p.reportType === 'monthly' ? wealthPeriodCacheSince('monthly', null, p.now || new Date()) : null;
  try {
    const url = `${SB_URL}/rest/v1/ai_insights_cache?cache_key=like.${encodeURIComponent(pat)}`
      + (since ? `&created_at=gte.${encodeURIComponent(since)}` : '')
      + '&select=insight,cache_key,created_at&order=created_at.desc&limit=5';
    const r = await safeFetch(url, { headers: { apikey: SB_KEY, Authorization: `Bearer ${SB_KEY}` } });
    if (!r.ok) return null;
    const rows = await r.json();
    if (!Array.isArray(rows)) return null;
    for (const row of rows) {
      const txt = (row && typeof row.insight === 'string') ? row.insight : '';
      if (txt.length > 200) return { insight: txt, cacheKey: row.cache_key, createdAt: row.created_at };
    }
    return null;
  } catch (e) {
    console.warn('[E47] read-through failed: ' + e.message);
    return null;
  }
}

// ── 护栏增量落库（读-合并-写；**只并增量字段**，绝不整份 paid_plans 覆盖）──
//   ⚠️ 必须校验 res.ok + 打 status/body —— 静默失败 = 计数器永不递增 = 护栏形同虚设。
async function patchWealthPlans(userId, delta) {
  const SB_URL = process.env.SUPABASE_URL;
  const SB_KEY = process.env.SUPABASE_SERVICE_KEY;
  if (!SB_URL || !SB_KEY || !userId || !delta || Object.keys(delta).length === 0) {
    return { ok: false, skipped: true };
  }
  try {
    const r = await safeFetch(
      `${SB_URL}/rest/v1/user_profiles?user_id=eq.${encodeURIComponent(userId)}&select=paid_plans`,
      { headers: { apikey: SB_KEY, Authorization: `Bearer ${SB_KEY}`, 'Content-Type': 'application/json' } }
    );
    const rows = r.ok ? await r.json() : [];
    const cur = (Array.isArray(rows) && rows[0] && rows[0].paid_plans) || {};
    const merged = Object.assign({}, cur, delta);
    const w = await safeFetch(`${SB_URL}/rest/v1/user_profiles?user_id=eq.${encodeURIComponent(userId)}`, {
      method: 'PATCH',
      headers: { apikey: SB_KEY, Authorization: `Bearer ${SB_KEY}`, 'Content-Type': 'application/json', 'Prefer': 'return=minimal' },
      body: JSON.stringify({ paid_plans: merged, updated_at: new Date().toISOString() }),
    });
    console.log(`[E24⑥②] counter PATCH status=${w.status} keys=${Object.keys(delta).join(',')} user=${String(userId).slice(0, 8)}`);
    if (!w.ok) {
      const b = await w.text().catch(() => '');
      console.warn(`[E24⑥②] counter PATCH FAIL status=${w.status} body=${String(b).slice(0, 200)}`);
    }
    return { ok: w.ok, status: w.status, merged };
  } catch (e) {
    console.warn('[E24⑥②] counter PATCH error:', e && e.message);
    return { ok: false, error: e && e.message };
  }
}

// ── 402 引导：按**请求产物**返回应购 SKU ──
//   旧写法把 requiredPlan 硬编成 'wealth_monthly_report' ⇒ 请求年报的用户被引导去买月报，
//   付完仍打不开年报（二次投诉来源）。故必须与 reportType 同源。
function requiredPlanFor(reportType) {
  if (reportType === 'yearly') return 'wealth_yearly_report';
  if (reportType === 'once') return 'wealth_once';
  return 'wealth_monthly_report';
}

// ── 测试绿色通道（原样保留）：free_access=1（前端从 URL 同源转发）/ Vercel 时代测试生日 ──
const WEALTH_TEST_BIRTHDATE = '1990-06-15';
// ⚠️ 射程：**只**覆盖这三种付费产物的生成端点；免费预告（reportType 缺省='oracle'）不受门禁
const WEALTH_PAID_REPORT_TYPES = new Set(['monthly', 'yearly', 'once']);

// ── 🛡️ E45-E：缓存 HIT 最小长度门槛（语系分化 · 单一真源）──
//   病根（2026-10-12 线上实锤）：非流式 HIT 门槛 `length > 2000` 与流式 `> 2000 && > 3000`
//   是按外文月报长度（fr/es/vi 实测 5300~7700 字符）制定的；而 zh 月报合法落库长度
//   就在 1600~2200 区间（历史 10 行：1613/1685/1712/1752/1770/1871/1932/2023/2124/2216）
//   ⇒ 约半数 zh 月报「已生成落库、却永远 HIT 不过」⇒ 叠加月报周期锁（生成当月锁死）
//   ⇒ 用户整月只见 403「本月已生成」，复读死锁（报告在库内但读不出）。
//   治法：按语系分化最小长度。CJK（zh/ja/ko）信息密度高取 800（仍能拦住半截/残缺文本）；
//   th 无空格文字取 1200；其余维持 2000（防脏缓存初衷不变）。
//   ⚠️ 两处消费点（非流式 / stream 端点 HIT 判定）必须同源调用本函数，严禁内联字面量。
function wealthCacheHitMinLen(lang) {
  const l = String(lang || '').toLowerCase();
  if (l === 'zh' || l === 'ja' || l === 'ko') return 800;
  if (l === 'th') return 1200;
  return 2000;
}

function wealthIsGreenChannel(body) {
  const b = body || {};
  if (b.free_access === 1 || b.free_access === true || b.freeAccess === 1 || b.freeAccess === true) return true;
  return b.birthDate === WEALTH_TEST_BIRTHDATE;
}
// ── 🛡️ E32：绿道是**特权通道** ⇒ 除绿道标识外，还必须同时持有有效管理员令牌 ──
//   病根：`free_access=1`（及测试生日）走**请求体**且无任何环境门控 ⇒ 生产环境任何人
//         POST 该字段即可免费领走 $4.99 先天报告 = 活体收入泄漏（与 E30/E31 同类的 fail-open，
//         只不过这次漏的是**钱**而不是缓存）。
//   治法：复用 E30 的**常量时间**令牌比对（`_e30AdminExpectedKey` / `_e30ExtractToken` /
//         `_e30SafeEqual`）；未配置 DEBUG_ADMIN_KEY（或令牌缺失/不符）一律**不成立**
//         ⇒ 绿道整体失效（fail-closed，绝不回退放行）。
//   ⚠️ 射程说明：本地/离线（未配 SUPABASE_*）本就不设卡（`no_supabase_configured`），
//      故离线批扫**无需令牌**；本闸门只作用于「已配 Supabase 的生产/预发」。
function wealthGreenChannelAuthorized(req, body) {
  if (!wealthIsGreenChannel(body)) return false;
  const expected = _e30AdminExpectedKey();
  if (!expected) return false;
  return _e30SafeEqual(_e30ExtractToken(req), expected);
}

// ── 权益解析：token → 用户 → paid_plans → **按产物分档**判定。失败**闭合**（绝不静默放行）──
async function resolveWealthEntitlement(req, reportType) {
  const body = req.body || {};
  if (wealthGreenChannelAuthorized(req, body)) return { ok: true, method: 'green_channel' }; // 🛡️ E32: 绿道需管理员令牌
  const SB_URL = process.env.SUPABASE_URL;
  const SB_KEY = process.env.SUPABASE_SERVICE_KEY;
  // 本地/离线环境未接 Supabase ⇒ 不设卡（与闸门「射程外安全弃权」一致）
  if (!SB_URL || !SB_KEY) return { ok: true, method: 'no_supabase_configured' };
  const authHeader = String(req.headers.authorization || '');
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : null;
  if (!token) return { ok: false, method: null, reason: 'NO_TOKEN' };
  try {
    const userRes = await safeFetch(`${SB_URL}/auth/v1/user`, {
      headers: { Authorization: `Bearer ${token}`, apikey: process.env.SUPABASE_ANON_KEY || SB_KEY },
    });
    if (!userRes.ok) return { ok: false, method: null, reason: 'INVALID_TOKEN' };
    const { id: userId } = await userRes.json();
    if (!userId) return { ok: false, method: null, reason: 'INVALID_TOKEN' };
    const profRes = await safeFetch(
      `${SB_URL}/rest/v1/user_profiles?user_id=eq.${encodeURIComponent(userId)}&select=paid_plans,birth_date&limit=1`,
      { headers: { apikey: SB_KEY, Authorization: `Bearer ${SB_KEY}` } }
    );
    const rows = profRes.ok ? await profRes.json() : [];
    const plans = (Array.isArray(rows) && rows[0] && rows[0].paid_plans) || {};
    // 🛍️ E24⑥②：一并取 birth_date —— Solar Return 周期（年报死锁 / 缓存分层）的**唯一轴心**（圣经 §4）
    const userBirthDate = (Array.isArray(rows) && rows[0] && rows[0].birth_date) || null;
    // 🛍️ E162-刀一（主公军令 2026-12-03）：财富域精准判权核接管——
    //   VIP 年卡全通；全站月卡=深报＋月报（年报 VIP_ONLY 引导升级）；非会员只认「本盘精确锚定」的 single_report；
    //   旧零售档（$2.99 月报/$29.99 年报）库内历史记录仅保留只读回看（replayOnly：未命中归档 ⇒ 402）。
    const _e162WSig = wealthChartSigOf(body.birthDate, body.birthTime, body.lat, body.lon, body.tz);
    const _e162WAcc = e162ReportAccess({ module: 'wealth', kind: reportType, plans, now: new Date(), chartSig: _e162WSig });
    if (!_e162WAcc.ok) {
      console.log('[E162] wealth access DENIED code=' + _e162WAcc.code + ' type=' + reportType);
      return { ok: false, method: null, reason: 'NO_ENTITLEMENT', userId, plans, userBirthDate, e162: _e162WAcc };
    }
    if (_e162WAcc.replayOnly) return { ok: true, method: 'legacy_readonly', replayOnly: true, userId, plans, userBirthDate, e162: _e162WAcc };
    if (_e162WAcc.method === 'kindred_pass_monthly' || _e162WAcc.method === 'kindred_vip_annual') {
      return { ok: true, method: _e162WAcc.method, userId, plans, userBirthDate, e162: _e162WAcc };
    }
    const method = wealthEntitledByType(plans, reportType, new Date());
    // 💳 E131-A（主公军令 2026-11-09）：once 档按盘隔离 —— 账号级 wealth_once 位
    //   只对「付讫时落库的盘签名」（wealth_once_charts 名单）放行；全通（年卡/月订）
    //   不受影响（method 为 all_pass_* 直接过）。未单独付讫的新生日盘 ⇒ 402 回付费墙。
    if (reportType === 'once' && method === 'wealth_once') {
      const _e131Sig = wealthChartSigOf(body.birthDate, body.birthTime, body.lat, body.lon, body.tz);
      if (!wealthOnceChartListed(plans, _e131Sig)) {
        return { ok: false, method: null, reason: 'NO_ENTITLEMENT', userId, plans, userBirthDate };
      }
    }
    if (method) return { ok: true, method, userId, plans, userBirthDate };
    return { ok: false, method: null, reason: 'NO_ENTITLEMENT', userId, plans, userBirthDate };
  } catch (e) {
    console.warn('[E24⑥] entitlement check error:', e && e.message);
    return { ok: false, method: null, reason: 'CHECK_ERROR' };
  }
}

// ═══════════════════════════════════════════════════════════════
// 🛍️ E24⑥② 合婚域权益内核（与财富域**完全对称**，军师裁决 2：合婚配额同样 5 次/月）
//   病根：合婚模块（/api/ai-advisor）此前**零鉴权、零权益、零配额** ⇒ 匿名 POST 直烧 AI token。
// ═══════════════════════════════════════════════════════════════
function compatibilityEntitledByType(plans, reportType, now) {
  const p = plans || {};
  const ts = now instanceof Date ? now : new Date();
  const apValid = p.all_pass_yearly === true && (!p.all_pass_expires_at || ts < new Date(p.all_pass_expires_at));
  // 🆕 E129-刀五：全通月订（订阅期内全档可及，到期失效）
  const apmValid = p.all_pass_monthly === true && (!p.all_pass_monthly_expires_at || ts < new Date(p.all_pass_monthly_expires_at));
  const starQuotaOk = p.star_monthly_vip === true
    && (Number(p.star_monthly_compatibility_used) || 0) < (Number(p.star_monthly_compatibility_allowance) || 0);
  if (reportType === 'once') {
    // 🔴 与财富域同裁决：月卡配额**不覆盖** once（先天合盘是永久落库资产）
    if (p.compatibility_once === true) return 'compatibility_once';
    if (apValid) return 'all_pass_yearly';
    if (apmValid) return 'all_pass_monthly';
    return null;
  }
  if (reportType === 'monthly') {
    if (p.compatibility_monthly_report === true) return 'compatibility_monthly_report';
    if (starQuotaOk) return 'star_monthly_vip';
    if (apValid) return 'all_pass_yearly';
    if (apmValid) return 'all_pass_monthly';
    return null;
  }
  if (reportType === 'yearly') {
    if (p.compatibility_yearly_report === true) return 'compatibility_yearly_report';
    if (starQuotaOk) return 'star_monthly_vip';
    if (apValid) return 'all_pass_yearly';
    if (apmValid) return 'all_pass_monthly';
    return null;
  }
  return null;
}
/** 🤝 E159-刀一：场景化权益层——在 compatibilityEntitledByType 之上叠加「场景名单」闸
 *  （once 名单闸在 resolveReportEntitlement 内按组合签名判定；全通/星卡不设场景限制）。 */
function compatSceneEntitledByType(plans, reportType, now, scene) {
  const method = compatibilityEntitledByType(plans, reportType, now);
  if (!method) return null;
  if (method === 'compatibility_monthly_report' && !compatSceneListed(plans, 'compatibility_monthly_scenes', scene)) return null;
  if (method === 'compatibility_yearly_report' && !compatSceneListed(plans, 'compatibility_yearly_scenes', scene)) return null;
  return method;
}
function requiredPlanForCompat(reportType) {
  if (reportType === 'yearly') return 'compatibility_yearly_report';
  if (reportType === 'once') return 'compatibility_once';
  return 'compatibility_monthly_report';
}
// 合婚域周期死锁：**复用财富域周期数学**（单一真源），仅把时间戳字段换成 compatibility_*
function compatibilityPeriodLock(plans, reportType, userBirthDate, now) {
  const p = Object.assign({}, plans || {});
  if (reportType === 'monthly') p.monthly_wealth_report_generated_at = p.compatibility_monthly_report_generated_at;
  if (reportType === 'yearly') p.yearly_wealth_report_generated_at = p.compatibility_yearly_report_generated_at;
  return wealthPeriodLock(p, reportType, userBirthDate, now);
}
// 合婚域每日熔断（独立计数键 daily_ai_call_count，与财富域 daily_wealth_* 平行；once 用户天然豁免）
function compatibilityDailyRateLimit(plans, now) {
  const p = plans || {};
  if (p.compatibility_once === true) return { limited: false, count: 0, resetsAt: null };
  const d = _mkDate(now);
  const resetAt = p.daily_ai_call_resets_at ? _mkDate(p.daily_ai_call_resets_at) : null;
  const sameDay = !!resetAt && sameUTCDay(resetAt, d);
  const count = sameDay ? (Number(p.daily_ai_call_count) || 0) : 0;
  return { limited: count >= WEALTH_DAILY_LIMIT, count, resetsAt: startOfNextUTCDay(d).toISOString() };
}
function compatibilityCounterDelta(plans, reportType, method, now, opts) {
  const p = plans || {};
  const d = _mkDate(now);
  const o = opts || {};
  const resetAt = p.daily_ai_call_resets_at ? _mkDate(p.daily_ai_call_resets_at) : null;
  const sameDay = !!resetAt && sameUTCDay(resetAt, d);
  const delta = {};
  if (o.withDaily !== false) {
    delta.daily_ai_call_count = sameDay ? (Number(p.daily_ai_call_count) || 0) + 1 : 1;
    delta.daily_ai_call_resets_at = startOfUTCDay(d).toISOString();
  }
  if (o.withQuota !== false && method === 'star_monthly_vip') {
    const roll = starMonthlyQuotaRoll(p, d);
    Object.assign(delta, roll.delta);
    const base = roll.rolled ? 0 : (Number(p.star_monthly_compatibility_used) || 0);
    delta.star_monthly_compatibility_used = base + 1;
  }
  if (o.withTimestamp !== false) {
    if (reportType === 'monthly') delta.compatibility_monthly_report_generated_at = d.toISOString();
    if (reportType === 'yearly') delta.compatibility_yearly_report_generated_at = d.toISOString();
  }
  return delta;
}
const COMPAT_GUARD_MSG = {
  MONTHLY_COMPATIBILITY_REPORT_QUOTA_EXHAUSTED: '本月情感月报已生成，请下月 1 日再来（月内重复查看走缓存）。',
  YEARLY_COMPATIBILITY_REPORT_QUOTA_EXHAUSTED: '本周期的情感年报已生成，请在下一个宇宙生日周期再来。',
  DAILY_COMPAT_RATE_LIMIT_EXCEEDED: '今日合婚 AI 调用已达上限（10 次/日），请明日 00:00 后再试。',
};
function compatGuardBody(code, extra) {
  return Object.assign({ success: false, error: COMPAT_GUARD_MSG[code] || code, code }, extra || {});
}
// 🛡️ E162-刀三：财富线「预检 → 生成 → 成稿落库后原子扣减」（零误扣：失败自然不扣；并发由原子函数兜底）
// 🛠️ E170.8（主公军令 2026-12-15 · B5）：预检账本键与扣减键严格对齐——一次性档位按业务域读终身键
//   （姻缘 once:compat / 财富 once:wealth / 三场景包 once:bundle3），严禁再读自然月行（旧病根：预检永不拦截 ⇒ 无限白嫖）。
async function e162Precheck(userId, sku, bucket, now, domain) {
  const store = e162LedgerStore();
  const M = E162_QUOTA_MATRIX[sku];
  const B = E162_BUCKETS[bucket];
  if (!M || !B) return { ok: true, reason: 'NA' };
  const ck = e162CycleKeys(sku, now, null, domain);
  const monthRow = await store.read(userId, ck.monthKey).catch(() => null);
  const yearRow = (ck.yearKey && B.yearLimit) ? await store.read(userId, ck.yearKey).catch(() => null) : null;
  const out = e162QuotaCheck({ sku, bucket, monthRow, yearRow, now });
  if (out.reason === 'NOT_GRANTED') return Object.assign({ ok: false, softCapKey: 'quota_report_soft_cap' }, out);
  return out;
}
async function e162Commit(userId, sku, bucket, now, domain) {
  return e162QuotaGuard({ userId, sku, bucket, now, hitCache: false, domain });
}
/** 🛠️ E170.8：一次性商品新单付讫 ⇒ 复购自动解锁（覆盖 Stripe Webhook 入账与沙盒付讫授予两条路径；失败不回滚权益） */
async function e162ResetOnceOnGrant(userId, sku, domain) {
  return e162ResetOnceLedger(e162LedgerStore(), { userId, sku, domain });
}
// @billing-seg-end g3.1
// @billing-seg g4.1
async function e162OnceQuotaGuard(req, { scene, comboSig }) {
  const authHeader = String(req.headers.authorization || '');
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : null;
  if (!token) return { ok: true, reason: 'ANONYMOUS' };
  const SB_URL = process.env.SUPABASE_URL;
  const SB_KEY = process.env.SUPABASE_SERVICE_KEY;
  if (!SB_URL || !SB_KEY) return { ok: true, reason: 'NO_SUPABASE' };
  try {
    const u = await safeFetch(SB_URL + '/auth/v1/user', { headers: { Authorization: 'Bearer ' + token, apikey: process.env.SUPABASE_ANON_KEY || SB_KEY } });
    if (!u.ok) return { ok: true, reason: 'INVALID_TOKEN' };
    const { id: userId } = await u.json();
    if (!userId) return { ok: true, reason: 'INVALID_TOKEN' };
    const r = await safeFetch(SB_URL + '/rest/v1/user_profiles?user_id=eq.' + encodeURIComponent(userId) + '&select=paid_plans&limit=1',
      { headers: { apikey: SB_KEY, Authorization: 'Bearer ' + SB_KEY } });
    const rows = r.ok ? await r.json() : [];
    const plans = (Array.isArray(rows) && rows[0] && rows[0].paid_plans) || {};
    const acc = e162ReportAccess({ module: 'compat', kind: 'once', plans, now: new Date(), comboSig, scene });
    if (!acc.ok || acc.replayOnly) {
      if (!isSandboxPaymentMode(process.env)) return { ok: false, hard: true, code: 'ENTITLEMENT_REQUIRED' };
      return { ok: true, reason: 'SANDBOX_PATH' };
    }
    // 🛠️ E170.8：姻缘域一次性档位走独立终身键 once:compat（与财富 $4.99 的 once:wealth 互不抢占）
    // ✦ E181：真 SKU 与诊断字段直接回传，调用层无需再借老口径 resolveReportEntitlement 猜 SKU
    const _e181Q = await e162QuotaGuard({ userId, sku: acc.method, bucket: 'deep', now: new Date(), hitCache: false, domain: 'compat' });
    return Object.assign({ sku: acc.method, reason: _e181Q.reason || '', used: _e181Q.used ?? null, cap: _e181Q.cap ?? null }, _e181Q);
  } catch (e) {
    return { ok: true, reason: 'CHECK_ERROR_FAIL_OPEN' };
  }
}

// ── 泛化权益解析（domain='wealth' 直接委托财富域解析器，保证单一真源）──
async function resolveReportEntitlement(req, domain, reportType) {
  if (domain === 'wealth') return resolveWealthEntitlement(req, reportType);
  const body = req.body || {};
  if (wealthGreenChannelAuthorized(req, body)) return { ok: true, method: 'green_channel' }; // 🛡️ E32: 绿道需管理员令牌
  const SB_URL = process.env.SUPABASE_URL;
  const SB_KEY = process.env.SUPABASE_SERVICE_KEY;
  if (!SB_URL || !SB_KEY) return { ok: true, method: 'no_supabase_configured' };
  const authHeader = String(req.headers.authorization || '');
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : null;
  if (!token) {
    // 🔴 E163.7 刀二（主公军令 2026-12-06）：E99-①「沙盒态匿名豁免（sandbox_anonymous）」自此退役 ——
    //    沙盒与正式同轨：任何付费档报告生成必先登录，无登录态一律 NO_TOKEN fail-closed。
    return { ok: false, method: null, reason: 'NO_TOKEN' };
  }
  try {
    const userRes = await safeFetch(`${SB_URL}/auth/v1/user`, {
      headers: { Authorization: `Bearer ${token}`, apikey: process.env.SUPABASE_ANON_KEY || SB_KEY },
    });
    if (!userRes.ok) return { ok: false, method: null, reason: 'INVALID_TOKEN' };
    const { id: userId } = await userRes.json();
    if (!userId) return { ok: false, method: null, reason: 'INVALID_TOKEN' };
    const profRes = await safeFetch(
      `${SB_URL}/rest/v1/user_profiles?user_id=eq.${encodeURIComponent(userId)}&select=paid_plans,birth_date&limit=1`,
      { headers: { apikey: SB_KEY, Authorization: `Bearer ${SB_KEY}` } }
    );
    const rows = profRes.ok ? await profRes.json() : [];
    const plans = (Array.isArray(rows) && rows[0] && rows[0].paid_plans) || {};
    const userBirthDate = (Array.isArray(rows) && rows[0] && rows[0].birth_date) || null;
    // 🛍️ E162-刀一（主公军令 2026-12-03）：合婚域精准判权核接管——
    //   未开通月卡/VIP 的用户：单次深报只认「双盘签名＋场景」精确锚定（single_report）或同对三场景包（resonance_bundle_3）；
    //   全站月卡=深报＋月报（年报 VIP_ONLY）；VIP 全通；旧档历史记录仅只读回看。
    const _e162Scene = compatSceneOf(body.scene);
    const _e162Combo = _e148ResolveComboSig(body);
    const _e162Acc = e162ReportAccess({
      module: 'compat', kind: reportType === 'monthly' || reportType === 'yearly' ? reportType : 'once',
      plans, now: new Date(), comboSig: _e162Combo, scene: _e162Scene,
    });
    if (!_e162Acc.ok) {
      console.log('[E162] compat access DENIED code=' + _e162Acc.code + ' type=' + reportType + ' scene=' + _e162Scene);
      return { ok: false, method: null, reason: 'NO_ENTITLEMENT', userId, plans, userBirthDate, e162: _e162Acc };
    }
    if (_e162Acc.replayOnly) return { ok: true, method: 'legacy_readonly', replayOnly: true, userId, plans, userBirthDate, e162: _e162Acc };
    if (_e162Acc.method === 'kindred_pass_monthly' || _e162Acc.method === 'kindred_vip_annual' || _e162Acc.method === 'resonance_bundle_3') {
      return { ok: true, method: _e162Acc.method, userId, plans, userBirthDate, e162: _e162Acc };
    }
    const method = compatibilityEntitledByType(plans, reportType, new Date());
    // 🤝 E159-刀一：权益按「双盘签名 + 场景」隔离——月/年报查场景名单；once 名单按「签名#场景」比对
    const _e159Scene = compatSceneOf(body.scene);
    const _e159Method = compatSceneEntitledByType(plans, reportType, new Date(), _e159Scene);
    if (method && !_e159Method) {
      console.log('[E159] compat scene NOT listed => NO_ENTITLEMENT type=' + reportType + ' scene=' + _e159Scene);
      return { ok: false, method: null, reason: 'NO_ENTITLEMENT', userId, plans, userBirthDate };
    }
    // 💳 E148-刀二（主公军令 2026-11-19）：合婚 once 按盘隔离（E131 对称形制）——
    //   账号级 compatibility_once 位只对「付讫时落库的双盘组合签名」
    //   （compatibility_once_charts 名单）放行；全通（年卡/月订）不受影响。
    // 🤝 E160-刀二（主公军令 2026-11-29）：严格匹配「双盘签名＋场景」——废除老账号「位 true 名单空 ⇒ 懒回填放行」
    //   （E148-刀二 旧契约）：名单无此组合 ⇒ 402 回付费墙（换盘/旧档重购合法新单，见 create-checkout rebuy）。
    if (reportType === 'once' && method === 'compatibility_once') {
      const _e148Combo = _e148ResolveComboSig(req.body || {});
      const _e148List = Array.isArray(plans.compatibility_once_charts) ? plans.compatibility_once_charts : [];
      if (!_e148Combo || _e148List.indexOf(compatKeyFor(_e148Combo, _e159Scene)) === -1) {
        console.log('[E148] compat once combo NOT listed => NO_ENTITLEMENT (rebuy as new pair)');
        return { ok: false, method: null, reason: 'NO_ENTITLEMENT', userId, plans, userBirthDate };
      }
    }
    if (method) return { ok: true, method, userId, plans, userBirthDate };
    return { ok: false, method: null, reason: 'NO_ENTITLEMENT', userId, plans, userBirthDate };
  } catch (e) {
    console.warn('[E24⑥②] compat entitlement check error:', e && e.message);
    return { ok: false, method: null, reason: 'CHECK_ERROR' };
  }
}
// @billing-seg-end g4.1
// @billing-seg g5.2
async function _sandboxResolveUser(req) {
  const SB_URL = process.env.SUPABASE_URL;
  const SB_KEY = process.env.SUPABASE_SERVICE_KEY;
  if (!SB_URL || !SB_KEY) return { error: 500, message: 'Supabase env missing' };
  const authHeader = String(req.headers.authorization || '');
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : null;
  if (!token) return { error: 401, message: 'Not authenticated' };
  const userRes = await safeFetch(`${SB_URL}/auth/v1/user`, {
    headers: { Authorization: `Bearer ${token}`, apikey: process.env.SUPABASE_ANON_KEY || SB_KEY },
  });
  if (!userRes.ok) return { error: 401, message: 'Invalid or expired token' };
  const { id: userId, email } = await userRes.json();
  if (!userId) return { error: 401, message: 'Invalid or expired token' };
  return { userId, email: email || null };
}
// @billing-seg-end g5.2
// @billing-seg g7.1
let _e162LedgerStore = null;
let _e162LedgerWarned = false;
function e162LedgerStore() {
  if (_e162LedgerStore) return _e162LedgerStore;
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_KEY;
  _e162LedgerStore = (url && key && typeof fetch === 'function')
    ? createSupabaseLedgerStore((u, o) => fetch(u, o), url, key)
    : createMemoryLedgerStore();
  return _e162LedgerStore;
}
function e162LedgerWarn(reason) {
  if (_e162LedgerWarned) return;
  _e162LedgerWarned = true;
  console.warn('[E162] quota ledger unavailable (' + reason + ') ⇒ fail-open; run db/e162_pricing_quota_and_annual_locks.sql in Supabase SQL Editor');
}
async function e162Rpc(fn, args) {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_KEY;
  if (!url || !key || typeof fetch !== 'function') return { ok: false, reason: 'NO_SUPABASE' };
  try {
    const r = await fetch(url + '/rest/v1/rpc/' + fn, {
      method: 'POST',
      headers: { apikey: key, Authorization: 'Bearer ' + key, 'Content-Type': 'application/json' },
      body: JSON.stringify(args || {}),
    });
    if (!r.ok) { const t = await r.text().catch(() => ''); return { ok: false, reason: /PGRST202|does not exist/i.test(t) ? 'STORE_UNAVAILABLE' : 'RPC_ERROR', status: r.status }; }
    return { ok: true, data: await r.json().catch(() => null) };
  } catch (e) { return { ok: false, reason: 'RPC_ERROR', error: e && e.message }; }
}
async function _e162UpsertSubscription(userId, tier, status, periodStart, periodEnd, subscriptionId, customerId) {
  if (!userId) return;
  const out = await e162Rpc('e162_subscription_upsert', {
    p_user_id: userId, p_tier: tier || 'free', p_status: status || 'active',
    p_period_start: periodStart || null, p_period_end: periodEnd || null,
    p_customer_id: customerId || null, p_subscription_id: subscriptionId || null,
  });
  if (out.reason === 'STORE_UNAVAILABLE') e162LedgerWarn('user_subscriptions');
}
/** 生成链配额闸（零误扣：hitCache ⇒ 0 扣；匿名/无 store ⇒ 放行；表缺席 ⇒ fail-open＋告警一次） */
async function e162QuotaGuard(opts) {
  const out = await e162QuotaGate(e162LedgerStore(), opts);
  if (/FAIL_OPEN/.test(String(out.reason || ''))) e162LedgerWarn(String(out.reason));
  return out;
}
// @billing-seg-end g7.1
// @billing-handler g9.1
async function meHandler(req, res) {
  try {
    const who = await _sandboxResolveUser(req);
    if (who.error) return res.status(who.error).json({ error: who.message });
    const SB_URL = process.env.SUPABASE_URL;
    const SB_KEY = process.env.SUPABASE_SERVICE_KEY;
    const profRes = await safeFetch(`${SB_URL}/rest/v1/user_profiles?user_id=eq.${encodeURIComponent(who.userId)}&select=paid_plans&limit=1`,
      { headers: { apikey: SB_KEY, Authorization: `Bearer ${SB_KEY}` } });
    const rows = profRes.ok ? await profRes.json() : [];
    const plans = (Array.isArray(rows) && rows[0] && rows[0].paid_plans) || {};
    const core = await _e1635Core();
    const lock = await _e1635ReadLock(who.userId);
    const _e1651MeH = await _e1651Hot();
    const _e1651MeLk = _e1651MeH ? _e1651MeH.e1651ReadLock(plans) : null;
    return res.json({
      userId: who.userId,
      hasPaidEntitlement: core ? core.e1635HasPaidEntitlement(plans, new Date()) : false,
      lockedLocale: (lock && lock.lockedLocale) || null,
      lockedAt: (lock && lock.lockedAt) || null,
      firstOrderSku: (lock && lock.firstOrderSku) || null,
      // 🩹 E165.1：灵宠永久锁服务端真源（换设备/刷新回读；未锁 ⇒ locked=false）
      companionLocked: !!(_e1651MeLk && _e1651MeLk.locked),
      lockedCompanion: (_e1651MeLk && _e1651MeLk.companion) || null,
      lockedRole: (_e1651MeLk && _e1651MeLk.role) || null,
      sandbox: isSandboxPaymentMode(process.env),
    });
  } catch (e) {
    console.error('[E163.5] /api/me failed:', e && e.message);
    return res.status(500).json({ error: 'me failed' });
  }
}
// @billing-handler-end g9.1
  const api = {
    computeNextMonthStartUTC,
    computeOneYearLaterUTC,
    computeOneMonthLaterUTC,
    buildPlanPayload,
    PLAN_MIGRATION,
    normalizePlanId,
    planHasAccess,
    wealthEntitledByType,
    WEALTH_CHART_SIG_MAX,
    wealthChartSigOf,
    normalizeWealthChartSig,
    wealthOnceChartListed,
    wealthAllPassActive,
    COMPAT_COMBO_SIG_MAX,
    compatPersonBlock,
    compatComboSigOf,
    normalizeCompatComboSig,
    compatOnceComboListed,
    _e148ResolveComboSig,
    TAROT_DAILY_ONCE_SIG_MAX,
    compatSceneOf,
    compatKeyFor,
    compatSceneListed,
    compatSceneListPush,
    TAROT_DAILY_GLOBAL_CAP,
    TAROT_MEMBER_DAILY_COMBOS,
    tarotDailyDayKey,
    tarotDailyOnceChartListed,
    tarotDailyMemberLimit,
    tarotDailyLogEntries,
    tarotDailyEntitlement,
    tarotDailyLogAppend,
    WEALTH_DAILY_LIMIT,
    WEALTH_SHARED_CACHE_TTL_HOURS,
    _mkDate,
    startOfUTCMonth,
    startOfNextUTCMonth,
    startOfUTCDay,
    startOfNextUTCDay,
    sameUTCDay,
    _daysInUTCMonth,
    solarReturnCycle,
    wealthPeriodLock,
    wealthDailyRateLimit,
    starMonthlyQuotaRoll,
    wealthCounterDelta,
    wealthSharedCacheSince,
    wealthPeriodCacheSince,
    WEALTH_GUARD_MSG,
    wealthGuardBody,
    readThroughWealthReport,
    patchWealthPlans,
    requiredPlanFor,
    WEALTH_TEST_BIRTHDATE,
    WEALTH_PAID_REPORT_TYPES,
    wealthCacheHitMinLen,
    wealthIsGreenChannel,
    wealthGreenChannelAuthorized,
    resolveWealthEntitlement,
    compatibilityEntitledByType,
    compatSceneEntitledByType,
    requiredPlanForCompat,
    compatibilityPeriodLock,
    compatibilityDailyRateLimit,
    compatibilityCounterDelta,
    COMPAT_GUARD_MSG,
    compatGuardBody,
    e162Precheck,
    e162Commit,
    e162ResetOnceOnGrant,
    e162OnceQuotaGuard,
    resolveReportEntitlement,
    _sandboxResolveUser,
    _e162LedgerStore,
    _e162LedgerWarned,
    e162LedgerStore,
    e162LedgerWarn,
    e162Rpc,
    _e162UpsertSubscription,
    e162QuotaGuard,
    meHandler,
  };
  Object.defineProperty(api, 'attachLate', { value: attachLate, enumerable: false });
  return api;
}
// 晚绑定占位：回填前任何调用立即抛 ReferenceError（与 server.js 原 const TDZ 同样「响亮」）
function _lateMissing(name) {
  return function lateMissing() { throw new ReferenceError(`${name} 尚未回填（billing 晚绑定槽位）`); };
}
