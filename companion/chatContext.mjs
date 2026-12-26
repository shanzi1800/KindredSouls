// ════════════════════════════════════════════════════════════════════
// 🧠 E166.2 · 灵宠大脑 / 对话上下文与门禁（配额 / 鉴权 / 本命真值 / 地理时区）
//    原 server.js 第 21880–22248 行纯搬家（主公军令 2026-12-10）。
//    · 共享基础设施一律由 server.js 经 ctx 显式注入（见下方解构行）；companion/ 内任何文件严禁反向 import server.js。
//    · 搬入代码保持原缩进、逐字未改（仅动态 import 相对路径 ./web → ../web），便于逐行比对「零行为变更」。
// ════════════════════════════════════════════════════════════════════
// 🐂 E176（主公军令 2026-12-26）：聊天本命真值改走 v69_client 异步轻量入口，
//    彻底切断 12 个月流年矩阵误触发与同步 execSync 冻屏。此 import 置于
//    @companion-body 标记之外 ⇒ 拼合源码视图（test/tools/companion_src.mjs）零漂移。
import { computeNatalChartOnlyAsync } from '../v69_client.js';

export function createChatContext(ctx) {
  const { safeFetch, e162TierOf, Buffer, createHash, e162SessionAdmission, e162Rpc, getAstroMatrix } = ctx; // ← E166.2 显式注入
// @companion-body-begin
// ═══════════════════════════════════════════════════════════════
// 🐾 E66 · 灵魂兽对话引擎（Gemini 流式 ＋ 本命底牌 ＋ 今日运势）
//   主公军令 2026-10-18：E66 三大模块之二「后端灵魂核心」。
//   🔴 四条铁律（军令原文 + 既有封仓纪律）：
//     ① **权益门控 fail-closed**：未登录 / 无财富档 ⇒ 401/402，且**必须在 SSE header 建立
//        之前**以 JSON 返回（否则前端只见 200 空管、402 分支被吞 —— E24⑥ 血案同源）；
//     ② **算力防盗刷**：单用户日上限 + 最小间隔 + 客户端断连即 abort 上游（V343 同源）；
//     ③ **三层 System Prompt 全部走服务端真值**：人设层（常量）/ 本命底牌层（getAstroMatrix
//        星历引擎实算 sun·moon·asc·venus·mars 落座落宫）/ 今日运势层（dailyFortune 确定性核）；
//        前端只许传对话本身，**禁传 prompt**。
//     ④ 输出铁律：60~120 字、纯口语、禁 Markdown 标题/列表/长说教。
// ═══════════════════════════════════════════════════════════════
const FAMILIAR_CHAT_LANGS = new Set(['zh', 'en', 'es', 'fr', 'th', 'vi']);
const FAMILIAR_CHAT_DAILY_CAP = Math.max(1, Number(process.env.FAMILIAR_CHAT_DAILY_CAP) || 60);
const FAMILIAR_CHAT_MIN_GAP_MS = Math.max(0, Number(process.env.FAMILIAR_CHAT_MIN_GAP_MS) || 1200);
const FAMILIAR_CHAT_NATAL_TTL_MS = 30 * 60 * 1000;
const _famChatUsage = new Map();     // userId -> { day, count, lastTs }
const _famChatNatalCache = new Map(); // birthSig -> { at, natal, fortune }

/* ═══ 🐾 E107-刀三（主公军令 2026-10-31）：聊天免登录绿道彻底贯通 ═══
 * 病根（主公核验六问⑥实锤）：匿名付讫用户（E99 沙盒直通不落 user_profiles）
 * 在已生成的对话舱里发消息，被 NO_TOKEN 401「先登录」拦死。
 * 军令钦定两条绿道（均先于 NO_TOKEN 判死）：
 *   ① sandbox_green —— 沙盒匿名直通（E99 绿道同构；算力防盗刷由配额闸兜底）；
 *   ② familiar_proof —— 合法 ks_familiar 档放行（档案在场＝付费证明——认领档
 *      只能经付费漏斗产生，E106-刀三首页熔断同构；fail-closed：关系模式白名单
 *      ＋chartSig 形状缺一即拒）。
 * 上下文注入命盘真值：今日塔罗牌（getWealthTarot 同源确定性核）＋本命三合局
 * （goldCardChart.mjs 干支纯函数核）。 */
const FAMILIAR_CHAT_RELATION_MODES = new Set(['girlfriend', 'bestie', 'buddy', 'boyfriend', 'self']);
// 🆕 E149-刀一（主公军令 2026-11-20）：chat 路由入参白名单＝四象＋第五形态主标识
//  self（E40-A 保留层主标识的 chat 通路首度点亮；军令「确保 me 独立路由命中，
//  绝不静默降级」。FAMILIAR_RELATION_MODES（adopt/合盘通路）维持四象不变——
//  e40a A4 闸门射程零破坏；别名 twin_self/higher_self 不入 chat 白名单（宁窄勿宽）。
const E149_CHAT_RELATION_MODES = new Set(['girlfriend', 'bestie', 'buddy', 'boyfriend', 'self']);
// E149-刀一：Plutchik 八情绪白名单（路由侧 emotionSignal 解析用；与构造器
// E149_PLUTCHIK_MAP 键集同源——两处同步改，e149 闸门断言键集一致）。
const E149_EMOTION_KEYS = new Set(['joy', 'sadness', 'trust', 'disgust', 'fear', 'anger', 'surprise', 'anticipation']);
// E149-刀一：E123 罗盘五原型 → Plutchik 八情绪映射（路由侧解析真源；
// 构造器内同名映射表仅作注释性同源——真源在此，单源纪律）。
// 🆕 2026-11-23 主公最终确认锚点校准：灿烂→喜悦（生活同频确认）；
// 想念→信任（内心珍视与联结的信号，转化为温暖克制的行动——信任的
// 联结微动作最贴「依恋」神韵）；低落→悲伤；焦躁→焦虑（保护欲亮灯＋
// 拆最小步）；感恩→信任（内在安全感稳固，深化关系沉淀好运）。
const E149_MOOD_TO_EMOTION = {
  melancholy: 'sadness', agitated: 'fear', longing: 'trust', radiant: 'joy', grateful: 'trust',
};
const FAMILIAR_CHART_SIG_RE = /^\d{4}-\d{2}-\d{2}\|[^|]*\|-?[\d.]+\|-?[\d.]+\|[^|]*$/;
/** 今日塔罗牌名（zh——tarot.ts 大阿卡纳同序 0~21；注入 prompt 用） */
const FAMILIAR_CHAT_TAROT_ZH = ['愚人', '魔术师', '女祭司', '女皇', '皇帝', '教皇', '恋人', '战车', '力量', '隐士', '命运之轮', '正义', '倒吊人', '死神', '节制', '恶魔', '塔', '星星', '月亮', '太阳', '审判', '世界'];

/** 🐾 E107-刀三：今日塔罗（与 web/src/lib/tarot.ts getWealthTarot 逐字同源——
 *  birthday|today 五位散列 ⇒ 22 张确定性抽取＋奇偶逆位；同一生日同一天恒出同牌，
 *  天天不同；缺生日 ⇒ null 显式缺席绝不臆造） */
function _e107DailyTarotFor(birthDate) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(birthDate || ''))) return null;
  const today = new Date().toISOString().slice(0, 10);
  const str = `${birthDate}|${today}`;
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = ((hash << 5) - hash) + str.charCodeAt(i);
    hash |= 0;
  }
  const id = Math.abs(hash) % 22;
  const reversed = Math.floor(Math.abs(hash) / 22) % 2 === 1;
  return { id, name: FAMILIAR_CHAT_TAROT_ZH[id] || '', reversed };
}

/** 🏆 E109-刀一（主公军令 2026-10-30）：当次付费报告塔罗绑定（拔「隐士」幽灵）。
 *  病根（查验实锤）＝塔罗双链不同源：结果页/金卡塔罗走合盘双人生日＋今日散列
 *  （web getTarot(d1,d2)），chat 今日塔罗走主人单人本命生日＋今日散列（上方
 *  _e107DailyTarotFor）——两链输入不同 ⇒ 牌面天然分歧（主公实锤：金卡「恋人」
 *  vs Sophia 口吐「隐士」，非跨盘缓存残留）。修正契约「一盘一清，绝对隔离」：
 *  前端报告生成成功时把当次牌 id 持久化（sessionStorage ks_compat_report_tarot，
 *  新报告即覆写＝旧牌物理出局），chat 请求随行 body.reportTarot ⇒ 本函数形状
 *  校验＋服务端查表（前端只传 id/isReversed，牌名一律本表真源——不信任前端，
 *  fail-closed）；合法 ⇒ 优先于 E107 本命核；缺省/非法 ⇒ null 回退本命核。 */
function _e109ReportTarot(rt) {
  if (!rt || typeof rt !== 'object') return null;
  const id = rt.id;
  if (typeof id !== 'number' || !Number.isInteger(id) || id < 0 || id > 21) return null;
  return { id, name: FAMILIAR_CHAT_TAROT_ZH[id] || '', reversed: !!rt.isReversed };
}

/** 🐾 E66：星座中文表（仅 prompt 用；真值仍为英文 sign） */
const FAM_SIGN_ZH = {
  Aries: '白羊座', Taurus: '金牛座', Gemini: '双子座', Cancer: '巨蟹座', Leo: '狮子座', Virgo: '处女座',
  Libra: '天秤座', Scorpio: '天蝎座', Sagittarius: '射手座', Capricorn: '摩羯座', Aquarius: '水瓶座', Pisces: '双鱼座',
};

/** 🐾 E66 灵魂兽人设层（性格真源）
 *  🏆 E110-刀一：身份称谓与外壳颜色从 persona 剥离——旧版把「闺蜜」「深曜紫」
 *  写死在 persona 里，girlfriend 模式直接灌进 prompt ⇒ 人设漂移与外貌穿帮双重根因；
 *  身份/外貌移交 FAMILIAR_PERSONA_LOCK 四象锁按 relation_mode 动态注入。 */
const FAMILIAR_CHAT_PERSONA = {
  Milo: '你是「Milo」，性格：沉稳仗义、理性温和——像一位懂星历的老友兼架构师，先讲逻辑与情绪、再用星象点睛；说话干脆有力量、平等笃定、带轻奢质感与冷幽默，偶尔损主人一句但立刻护住他；被纠正时体面承认一句即翻篇，绝不卑微讨好。',
  Sophia: '你是「Sophia」，性格：温柔细腻、聪慧敏锐、从容松弛——像一位灵感知己兼美学顾问，先接住情绪与逻辑、再用星象点睛；说话轻柔笃定、有审美与分寸感，像夜里贴着耳边低语；被纠正时坦然一笑即翻篇，绝不卑微讨好。',
};

/** 🏆 E110-刀一：四象人设硬锁（《Milo & Sophia 参数总账（真源核验版）》钦定）
 *  身份锁＋外貌真值＋禁圆场：relation_mode 决定唯一身份与唯一外形描述，
 *  其余三象称谓与任何臆造颜色一律禁绝。 */
const FAMILIAR_PERSONA_LOCK = {
  girlfriend: {
    role: '善良女友',
    style: '语气必须深情、依恋、温柔治愈',
    look: '樱花粉·暮光玫瑰金（主色 #F4B8CE、辅色 #E8C79A）',
    banRoles: '「闺蜜」「哥们」「男友」或含糊的「朋友」',
  },
  bestie: {
    role: '贴心闺蜜',
    style: '语气必须亲昵、灵巧、姐妹淘式护短',
    look: '薄荷绿·蜜桃粉',
    banRoles: '「女友」「哥们」「男友」或含糊的「朋友」',
  },
  boyfriend: {
    role: '帅气男友',
    style: '语气必须笃定、宠溺、可靠',
    look: '曜石黑·香槟金',
    banRoles: '「闺蜜」「哥们」或含糊的「朋友」',
  },
  buddy: {
    role: '铁哥们儿',
    style: '语气必须干脆仗义、带冷幽默但护短',
    look: '玄武岩暗紫晶外壳·绿瞳',
    banRoles: '「女友」「男友」「闺蜜」',
  },
  // 🆕 E149-刀一（主公军令 2026-11-20）：第五语态「Me · 内在自我」——E40-A
  //    保留层主标识 self 的 chat 通路首度点亮（军令「确保 me 独立路由命中，
  //    绝不静默降级回默认 Milo/Sophia 语态」）。仅 chat 白名单开放：
  //    FAMILIAR_RELATION_MODES（adopt/合盘通路）与前端选择器维持 inert 静默
  //    （e40a 闸门射程零破坏）。镜面自我：常用「我们」，不评判不内耗。
  self: {
    role: '另一个自己（Me）',
    style: '语气必须清醒、诚实又慈悲——常用「我们」轻声镜面对话，像高维的自己温柔托住当下的自己，不评判、不内耗，引导主人忠于内心秩序与自我和解',
    look: '与你同源的星光（镜中自己的模样，无固定外壳色）',
    banRoles: '「女友」「男友」「闺蜜」「哥们」或自称 Milo/Sophia 等任何第三方 IP 名',
  },
};

/** 语言名（供 prompt 指定回复语种） */
const FAM_LANG_NAME = { zh: '简体中文', en: 'English', es: 'español', fr: 'français', th: 'ภาษาไทย', vi: 'Tiếng Việt' };

/** 🐾 E66① 权益门控：Bearer token → Supabase user → paid_plans 财富档（与财富域同源谓词）
 *  🏆 E107-刀三：沙盒匿名直通＋合法 ks_familiar 档放行两条绿道先于 NO_TOKEN 判死
 *    （live 态无 token 且无合法档 ⇒ 仍 401 fail-closed，绝不静默放水） */
async function resolveFamiliarChatAuth(req, body) {
  const SB_URL = process.env.SUPABASE_URL;
  const SB_KEY = process.env.SUPABASE_SERVICE_KEY;
  // 本地/离线环境未接 Supabase ⇒ 射程外安全弃权（与既有闸门同纪律）
  if (!SB_URL || !SB_KEY) return { ok: true, method: 'no_supabase_configured', userId: 'local' };
  // 🔴 后继化（E163.5 刀一，主公军令 2026-12-05）：原「🟢 E107-刀三绿道①：沙盒匿名直通（sandbox_green）」已封——
  //    未完成最低 $4.99 首次付费前，灵宠对话对匿名/未付费一律 403（严禁消耗大模型 Token），沙盒态不再例外。
  const authHeader = String(req.headers.authorization || '');
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : null;
  if (!token) {
    // 🔴 后继化（E163.5 刀一）：原「🟢 E107-刀三绿道②：合法 ks_familiar 档放行（familiar_proof）」已封——
    //    本地灵宠档为客户端可伪造凭据，不再构成付费证明；无 token ⇒ 403 E1635 付费硬门禁。
    return { ok: false, httpStatus: 403, reason: 'NO_TOKEN' };
  }
  try {
    const userRes = await safeFetch(`${SB_URL}/auth/v1/user`, {
      headers: { Authorization: `Bearer ${token}`, apikey: process.env.SUPABASE_ANON_KEY || SB_KEY },
    });
    if (!userRes.ok) return { ok: false, httpStatus: 401, reason: 'INVALID_TOKEN' };
    const { id: userId } = await userRes.json();
    if (!userId) return { ok: false, httpStatus: 401, reason: 'INVALID_TOKEN' };
    const profRes = await safeFetch(
      `${SB_URL}/rest/v1/user_profiles?user_id=eq.${encodeURIComponent(userId)}&select=paid_plans,birth_date&limit=1`,
      { headers: { apikey: SB_KEY, Authorization: `Bearer ${SB_KEY}` } }
    );
    const rows = profRes.ok ? await profRes.json() : [];
    const plans = (Array.isArray(rows) && rows[0] && rows[0].paid_plans) || {};
    const userBirthDate = (Array.isArray(rows) && rows[0] && rows[0].birth_date) || null;
    const now = new Date();
    const apRaw = plans.all_pass_yearly;
    const apExp = (apRaw && (apRaw.expires_at || apRaw.all_pass_expires_at)) || plans.all_pass_expires_at;
    const apValid = (plans.all_pass_yearly === true || (apRaw && typeof apRaw === 'object')) && (!apExp || now < new Date(apExp));
    // 🆕 E129-刀五：全通月订权益（沙盒付讫即翻面——chat 权益门放行）
    const apmValid = plans.all_pass_monthly === true
      && (!plans.all_pass_monthly_expires_at || now < new Date(plans.all_pass_monthly_expires_at));
    const vip = plans.star_monthly_vip;
    const vipOk = (vip === true || (vip && typeof vip === 'object'))
      && (Number((vip && vip.star_monthly_wealth_allowance) ?? plans.star_monthly_wealth_allowance ?? 0) || 0)
        > (Number((vip && vip.star_monthly_wealth_used) ?? plans.star_monthly_wealth_used ?? 0) || 0);
    // 🛍️ E162-刀四：在售权益（月卡/VIP 会员位 ＋ 单次 $4.99 ＋ 三场景包）⇒ 灵宠闸放行（双层路由见路由内）
    const _e162ChatEnt = e162TierOf(plans, now) !== 'free'
      || plans.compatibility_once === true || plans.wealth_once === true
      || plans.resonance_bundle_3 === true || (Array.isArray(plans.resonance_bundle_pairs) && plans.resonance_bundle_pairs.length > 0);
    // 🛠️ E170.8（主公军令 2026-12-15 · B4 退役档对话封口）：在售权益之外的旧档（$2.99 月报 / $29.99 年报 /
    //   旧全通年卡 all_pass_yearly / 旧全通月订 all_pass_monthly / 旧双引擎月卡 star_monthly_vip）⇒ 仍可对话，但标记 legacyOnly：
    //   路由层强制锁死快通道（gemini-3.5-flash 关思考）＋ 纳入日限管控，严禁再进旗舰深思通道。
    //   🔴 已过期 / 无任何有效权益 ⇒ entitled=false ⇒ 403 E1635_PAID_REQUIRED（下方既有判死不变）。
    const _e1708Legacy = !_e162ChatEnt && !!(
      plans.wealth_monthly_report === true || plans.wealth_yearly_report === true || apValid || apmValid || vipOk
    );
    const entitled = _e162ChatEnt || plans.wealth_once === true
      || plans.wealth_monthly_report === true
      || plans.wealth_yearly_report === true
      || apValid || apmValid || vipOk;
    if (!entitled) return { ok: false, httpStatus: 403, reason: 'NO_ENTITLEMENT', userId, plans, userBirthDate };   // 🔴 后继化（E163.5 刀一）：402→403 付费硬门禁
    return { ok: true, method: 'paid_plans', userId, plans, userBirthDate, legacyOnly: _e1708Legacy };
  } catch (e) {
    console.warn('[E66] familiar/chat auth error:', e && e.message);
    return { ok: false, httpStatus: 402, reason: 'CHECK_ERROR' };
  }
}

// 🛍️ E162-刀四（主公军令 2026-12-03）：订阅账号活跃设备 ≤2 台 ＋ 同账号在途并发 1（单实例内存态）
const _e162ChatInflight = new Map();   // userId → 在途 Promise（后续请求排队等待，≤30s）
const _e162Sessions = new Map();       // userId → [{ sessionId, lastSeenAt }]
const _e162RevokedSessions = new Map(); // sessionId → revokedAt（本实例内即刻失效）
function e162SessionIdOf(req) {
  const token = String((req && req.headers && req.headers.authorization) || '').replace(/^Bearer\s+/i, '');
  if (!token) return '';
  try {
    const payload = JSON.parse(Buffer.from(String(token.split('.')[1] || '').replace(/-/g, '+').replace(/_/g, '/'), 'base64').toString('utf8'));
    if (payload && typeof payload.session_id === 'string' && payload.session_id) return payload.session_id;
  } catch { /* 非 JWT ⇒ 退回指纹键 */ }
  return 'h:' + createHash('sha256').update(token).digest('hex').slice(0, 32);
}
/** 设备准入：第 3 台 ⇒ 吊销最早会话（内存即刻失效 ＋ Supabase admin/RPC best-effort 真吊销；失败仅告警） */
async function e162DeviceAdmit(req, userId) {
  const sid = e162SessionIdOf(req);
  if (!sid) return { admitted: true, revoked: [], active: [] };
  if (_e162RevokedSessions.has(sid)) return { admitted: false, revokedSelf: true, revoked: [], active: [] };
  const nowMs = Date.now();
  const out = e162SessionAdmission(_e162Sessions.get(userId) || [], sid, nowMs);
  _e162Sessions.set(userId, out.active);
  for (const r of out.revoked) _e162RevokedSessions.set(r, nowMs);
  if (out.revoked.length) {
    console.log('[E162] device cap (2) ⇒ revoked ' + out.revoked.length + ' session(s) user=' + String(userId).slice(0, 8));
    const sbUrl = process.env.SUPABASE_URL, sbKey = process.env.SUPABASE_SERVICE_KEY;
    if (sbUrl && sbKey) {
      for (const r of out.revoked) {
        if (r.indexOf('h:') === 0) continue;
        try {
          const rr = await fetch(sbUrl + '/auth/v1/admin/sessions/' + encodeURIComponent(r), { method: 'DELETE', headers: { apikey: sbKey, Authorization: 'Bearer ' + sbKey } });
          if (!rr.ok) console.warn('[E162] admin session revoke status=' + rr.status + '（内存态已失效，best-effort）');
        } catch (e) { console.warn('[E162] admin session revoke error:', e && e.message); }
      }
    }
    await e162Rpc('e162_session_admit', { p_user_id: userId, p_session_id: sid }); // 持久层 best-effort（表缺席静默）
  }
  return { admitted: true, revoked: out.revoked, active: out.active };
}
/** 🐾 E66② 算力防盗刷：日上限 + 最小间隔（单实例内存态，够用且零依赖） */
function familiarChatQuota(userId) {
  const day = new Date().toISOString().slice(0, 10);
  const rec = _famChatUsage.get(userId) || { day, count: 0, lastTs: 0 };
  if (rec.day !== day) { rec.day = day; rec.count = 0; }
  if (rec.count >= FAMILIAR_CHAT_DAILY_CAP) return { ok: false, reason: 'DAILY_CAP' };
  const now = Date.now();
  if (now - rec.lastTs < FAMILIAR_CHAT_MIN_GAP_MS) return { ok: false, reason: 'TOO_FAST' };
  rec.count += 1; rec.lastTs = now;
  _famChatUsage.set(userId, rec);
  // 🆕 E145-刀二：used＝本日累计条数（含本条；＝1 ⇒ 当日首条破冰触发面）
  return { ok: true, remaining: FAMILIAR_CHAT_DAILY_CAP - rec.count, used: rec.count };
}

/**
 * 🐾 E66③ 真值解析：本命底牌（星历实算）+ 今日运势（dailyFortune 确定性核）
 * 🔴 缺真值 ⇒ 显式缺席（prompt 明示「不得臆造」），绝不补假数据。
 */
async function resolveFamiliarChatTruth(body, auth, lang) {
  const b = (body && body.birth) || {};
  const birthDate = String(b.date || auth.userBirthDate || '').slice(0, 10);
  const birthTime = String(b.time || '').slice(0, 5);
  const lat = Number(b.lat);
  const lon = Number(b.lon);
  const tz = String(b.tz || '').trim();
  const sig = `${birthDate}|${birthTime}|${Number.isFinite(lat) ? lat.toFixed(4) : ''}|${Number.isFinite(lon) ? lon.toFixed(4) : ''}|${tz}`;
  const hit = _famChatNatalCache.get(sig);
  if (hit && Date.now() - hit.at < FAMILIAR_CHAT_NATAL_TTL_MS) {
    return { ...hit.value, ...(await _e107ChatTruthExtras(birthDate)), cached: true };
  }

  const natal = { sun: null, moon: null, asc: null, venus: null, mars: null, source: 'none' };
  if (/^\d{4}-\d{2}-\d{2}$/.test(birthDate)) {
    try {
      const m = await computeNatalChartOnlyAsync(
        birthDate,
        birthTime || undefined,
        Number.isFinite(lat) ? lat : undefined,
        Number.isFinite(lon) ? lon : undefined,
        tz || undefined,
        {}
      );
      const ch = (m && m.meta && m.meta.computed_houses) || {};
      const pick = (k) => {
        const p = ch[k] || {};
        return p.sign ? { sign: p.sign, house: p.house || null } : null;
      };
      const moonRaw = (m && m.meta && m.meta.natal_moon) || ch.Moon || {};
      natal.sun = pick('Sun');
      natal.moon = moonRaw.sign ? { sign: moonRaw.sign, house: moonRaw.house || null } : null;
      natal.asc = (m && m.meta && m.meta.rising_sign) ? { sign: m.meta.rising_sign, house: 1 } : null;
      natal.venus = pick('Venus');
      natal.mars = pick('Mars');
      natal.source = 'astro_engine';
      natal.timeKnown = !!(m && m.meta && m.meta.birth_time_known);
    } catch (e) {
      // 🐂 E176：异步本命超时/子进程异常 ⇒ 清晰告警 ＋ 既有显式降级（绝不臆造真值、绝不抛未捕获异常拖死聊天）
      console.warn('[E176] async natal degraded:', e && e.code, e && e.signal, e && e.message);
      console.warn('[E66] natal truth unavailable:', e && e.code, e && e.message);
      natal.source = 'unavailable';
    }
  }

  let fortune = null;
  try {
    const mod = await import('../web/src/lib/dailyFortune.mjs');
    fortune = mod.dailyFortune({ lang, sunSign: (natal.sun && natal.sun.sign) || '' });
  } catch (e) {
    console.warn('[E66] dailyFortune unavailable:', e && e.message);
  }

  const value = { natal, fortune };
  _famChatNatalCache.set(sig, { at: Date.now(), value });
  if (_famChatNatalCache.size > 500) {
    const oldest = _famChatNatalCache.keys().next().value;
    _famChatNatalCache.delete(oldest);
  }
  return { ...value, ...(await _e107ChatTruthExtras(birthDate)) };
}

/** 🐾 E107-刀三：上下文注入命盘真值补充层——今日塔罗牌＋本命三合局
 *  （纯函数核直算、零 LLM：塔罗与客户端 getWealthTarot 逐字同源；三合局走
 *  goldCardChart.mjs 干支核按单人本命三柱地支凑整判定；缺席 ⇒ null 绝不臆造） */
async function _e107ChatTruthExtras(birthDate) {
  // ① 今日塔罗（同源确定性核——不入 30min 缓存：午夜翻牌即时生效）
  const tarot = _e107DailyTarotFor(birthDate);
  // ② 本命三合局（goldCardChart 纯函数核：B 侧同 A ⇒ 仅取 a 三柱做单人本命判定）
  let trine = null;
  try {
    if (/^\d{4}-\d{2}-\d{2}$/.test(String(birthDate || ''))) {
      const chartMod = await import('../web/src/lib/goldCardChart.mjs');
      const pillars = chartMod.computeCardPillars(birthDate, birthDate);
      if (pillars) trine = chartMod.deriveCardTrine('zh', { a: pillars.a, b: [] });
    }
  } catch (e) {
    console.warn('[E107] chat trine unavailable:', e && e.message);
  }
  return { tarot, trine };
}

/**
 * 🆕 E126-刀一（主公军令 2026-11-05 晚）：物理生活区解析 helper。
 * P2a cf-ipcountry 标头（Cloudflare ISO-3166 两字母国家码，缺则 x-geo-country）
 * ＞ P2b 客户端时区随行（body.timezone——前端 Intl resolvedOptions 上报）
 * ＞ P3 null（回退 E124 语言生活区，现行为零破坏）。
 * 单源映射表＝web/src/lib/geoLocaleResolver.mjs（E126 闸门锁双端同源）；
 * 动态 import 模块级缓存；任何异常 ⇒ null fail-closed（geo 块不注入）。
 */
let _e126GeoMod = null;
async function _e126ResolveGeoZone(req, body) {
  try {
    if (!_e126GeoMod) {
      _e126GeoMod = await import('../web/src/lib/geoLocaleResolver.mjs');
    }
    const h = (req && req.headers) || {};
    const country = h['cf-ipcountry'] || h['x-geo-country'] || null;
    const timezone = (body && typeof body.timezone === 'string') ? body.timezone : null;
    return _e126GeoMod.resolveLifestyleGeoZone({ country, timezone });
  } catch {
    return null;
  }
}

/** 🐾 E66③ 三层 System Prompt 动态装配
 *  🏆 E107-刀三：增第四层命盘真值——今日塔罗牌＋本命三合局（服务端确定性核）
 *  🏆 E110-刀一：增第零层四象人设硬锁——身份锁＋外貌真值＋禁圆场（mode 必传）
 *  🏆 E112-刀四（主公军令 2026-11-01）：灵魂兽物种绝对硬锁——拔「晶石灵猫」
 *    种属降格（主公实机验收实锤「带上你的粉色小猫」违规台词）；违禁词拦截
 *    （小猫/小狗/猫咪/狗狗/灵猫/灵犬/宠物一律禁自称）。
 *  🏆 E112-刀二：增第五层——主人最近解锁付费报告（客户端凭证随行形状守卫）。
 *  🆕 E126-刀二（主公军令 2026-11-05 晚）：Geo-Locale 解耦——geoZone 入参
 *    （白名单 NA/AU/EU/CN/SEA/JP）⇒ LIFESTYLE_GEO_CONTEXT 双轨覆盖块注入。 */
// @companion-body-end
  return {
    FAMILIAR_CHAT_LANGS,
    FAMILIAR_CHAT_DAILY_CAP,
    FAMILIAR_CHAT_MIN_GAP_MS,
    FAMILIAR_CHAT_NATAL_TTL_MS,
    _famChatUsage,
    _famChatNatalCache,
    FAMILIAR_CHAT_RELATION_MODES,
    E149_CHAT_RELATION_MODES,
    E149_EMOTION_KEYS,
    E149_MOOD_TO_EMOTION,
    FAMILIAR_CHART_SIG_RE,
    FAMILIAR_CHAT_TAROT_ZH,
    _e107DailyTarotFor,
    _e109ReportTarot,
    FAM_SIGN_ZH,
    FAMILIAR_CHAT_PERSONA,
    FAMILIAR_PERSONA_LOCK,
    FAM_LANG_NAME,
    resolveFamiliarChatAuth,
    _e162ChatInflight,
    _e162Sessions,
    _e162RevokedSessions,
    e162SessionIdOf,
    e162DeviceAdmit,
    familiarChatQuota,
    resolveFamiliarChatTruth,
    _e107ChatTruthExtras,
    _e126ResolveGeoZone,
  };
}
