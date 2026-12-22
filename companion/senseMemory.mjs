// ════════════════════════════════════════════════════════════════════
// 🧠 E166.2 · 灵宠大脑 / 感知与记忆（双层地理记忆 / 气象感知 / E165 节日仪式 / 语种锁 / 星历护栏与限流）
//    原 server.js 第 23374–23964 行纯搬家（主公军令 2026-12-10）。
//    · 共享基础设施一律由 server.js 经 ctx 显式注入（见下方解构行）；companion/ 内任何文件严禁反向 import server.js。
//    · 搬入代码保持原缩进、逐字未改（仅动态 import 相对路径 ./web → ../web），便于逐行比对「零行为变更」。
// ════════════════════════════════════════════════════════════════════
export function createSenseMemory(ctx) {
  const { patchWealthPlans, safeFetch, isSandboxPaymentMode, Buffer } = ctx; // ← E166.2 显式注入
// @companion-body-begin
let _e137WellnessMod = null;
async function _e137WellnessEngine() {
  try {
    if (!_e137WellnessMod) _e137WellnessMod = await import('../web/src/lib/astroSeasonalWellnessEngine.mjs');
    return _e137WellnessMod;
  } catch {
    return null;
  }
}
// 🆕 E139-刀二（主公军令 2026-11-15）：星盘财商智库引擎懒加载（E137 同构形制
//    ——模块级缓存一次加载；缺席/异常 ⇒ null ⇒ 触发链 fail-soft 零破坏）。
let _e139WealthMod = null;
async function _e139WealthEngine() {
  try {
    if (!_e139WealthMod) _e139WealthMod = await import('../web/src/lib/astroWealthAdvisoryEngine.mjs');
    return _e139WealthMod;
  } catch {
    return null;
  }
}

/* ═══ 🛡️ E143-ASTRAL-VEIL-GUARD（军令 2026-11-17）：星灵封印护栏服务端挂载 ═══
 * 纯核真源 web/src/lib/astralVeilGuard.mjs（六语挡回语＋机械腔清洗＋内部标识
 * 脱敏＋滑动窗口限流器）。fail-soft 铁律：护栏核 import 失败 ⇒ 限流放行
 * （宁可不限不可误拦）＋清洗透传（对话流绝不因此中断）。
 * 军令防误伤铁律 1：回环 127.0.0.1/localhost/::1 与携带 x-ks-internal-test
 * 头的自动化全链回归请求 100% 豁免——严禁阻塞 FULL_EXIT 跑测速度。 */
let _e143VeilMod = null;
let _e143Limiter = null;
async function _e143VeilGuard() {
  try {
    if (!_e143VeilMod) _e143VeilMod = await import('../web/src/lib/astralVeilGuard.mjs');
    return _e143VeilMod;
  } catch {
    return null;
  }
}
/* ═══ 🌬️ E144-ASTRAL-RHYTHM（军令 2026-11-18）：星灵短句留白/嘴替/日历纯核挂载 ═══
 * 真源 web/src/lib/astralRhythmAction.mjs。fail-soft 铁律同 E143：核 import
 * 失败 ⇒ 流中清洗透传＋prompt 戒律块不注入（对话流绝不因此中断）。 */
let _e144RhythmMod = null;
async function _e144RhythmCore() {
  try {
    if (!_e144RhythmMod) _e144RhythmMod = await import('../web/src/lib/astralRhythmAction.mjs');
    return _e144RhythmMod;
  } catch {
    return null;
  }
}
/* ═══ 🌟 E145-刀三 WEALTH-GATEKEEPER（军令 2026-11-19）：破财守门人纯核挂载 ═══
 * 真源 web/src/lib/wealthGatekeeperAction.mjs。军令「立即开通」：财运避坑与
 * 重大决策场景（大额消费/投资/合伙/签约/冲动剁手）命中 ⇒ 三步守财提醒
 * （天时/识人/拦冲动）；双红线＝零合同审阅＋零法律建议。fail-soft 铁律
 * 同 E143/E144/E145-刀二：核 import 失败 ⇒ 块不注入（零破坏）。 */
let _e145GatekeeperMod = null;
async function _e145GatekeeperCore() {
  try {
    if (!_e145GatekeeperMod) _e145GatekeeperMod = await import('../web/src/lib/wealthGatekeeperAction.mjs');
    return _e145GatekeeperMod;
  } catch {
    return null;
  }
}
/* ═══ 🌟 E145-刀二 SMART-REC-ENGINE（军令 2026-11-19）：智慧吃喝穿搭推荐纯核挂载 ═══
 * 真源 web/src/lib/astralSmartRecEngine.mjs。根治「每句硬塞吃喝穿搭＋同一天
 * 推荐乱跳」病灶：克制触发意图网（六语）＋穿搭日主锚定（五行轮转日内恒定）
 * ＋吃喝时段匹配。fail-soft 铁律同 E143/E144：核 import 失败 ⇒ 纪律块不注入
 * （回退今日现行为零破坏——对话流绝不因此中断）。 */
let _e145SmartRecMod = null;
async function _e145SmartRecCore() {
  try {
    if (!_e145SmartRecMod) _e145SmartRecMod = await import('../web/src/lib/astralSmartRecEngine.mjs');
    return _e145SmartRecMod;
  } catch {
    return null;
  }
}
/* ═══ 🌟 E145-刀六 ASTRAL-DISTILL-CORE（军令 2026-11-19）：L0-L2 记忆异步蒸馏 ═══
 * 真源 web/src/lib/astralDistillCore.mjs。军令「落地 L0-L2 记忆异步蒸馏核」：
 * L0 原始会话事件 → L1 结构化事实（话题×权益） → L2 共情与推荐偏好权重；
 * 挂点＝chat done 帧后 setImmediate fire-and-forget（绝不阻塞出流/上流）；
 * 画像＝单实例内存 Map（按 userId，封顶 500 条 FIFO 淘汰；fail-closed 绝不抛错）。
 * fail-soft 铁律同 E143/E144/E145-刀二/三：核 import 失败 ⇒ 蒸馏静默不跑零破坏。 */
let _e145DistillMod = null;
async function _e145DistillCore() {
  try {
    if (!_e145DistillMod) _e145DistillMod = await import('../web/src/lib/astralDistillCore.mjs');
    return _e145DistillMod;
  } catch {
    return null;
  }
}
let _e145ChronicleMod = null;
async function _e145ChronicleCore() {
  try {
    if (!_e145ChronicleMod) _e145ChronicleMod = await import('../web/src/lib/soulChronicleEntitlement.mjs');
    return _e145ChronicleMod;
  } catch {
    return null;
  }
}
/** E145-刀六：蒸馏画像内存仓（Map<userId, {l2, sessions, updatedAt}>；FIFO 封顶 500） */
const E145_DISTILL_PROFILES = new Map();
/* ═══ 🌟 E146-FOUR-FOLD-REC-ENGINE（军令 2026-11-19）：四维校准吃喝穿搭推荐 ═══
 * 真源 web/src/lib/astralFourFoldRecEngine.mjs。军令「四维顺位＝①即时时令季节
 * →②用户真实星盘 →③当下情绪/场景 →④时段」＋克制触发＋单次聚焦（吃喝或
 * 穿搭二选一，禁同条消息全塞满）＋吃喝矩阵（时令寒热燥湿×星盘五行×时段
 * 情绪）＋穿搭矩阵（日主锚定×场景版型微调＋解释）。季节/元素/意图/日主
 * 锚定真源复用 E137/E145 纯核（单一真源不复制）。
 * fail-soft 铁律同 E143/E144/E145：核 import 失败 ⇒ 块不注入（零破坏）；
 * E146 核在座 ⇒ E145 smart-rec 块让位跳过（E146 块为其四维超集，防双块
 * 锚定真值重复注入打架）。 */
let _e146FourFoldMod = null;
/** 🆕 E163（军令 2026-12-04）：灵宠智商与时空引擎纯核加载器（fail-soft：核缺席 ⇒ null 零破坏） */
let _e163Mod = null;
async function _e163Core() {
  try {
    if (!_e163Mod) _e163Mod = await import('../web/src/lib/e163ChatIntellect.mjs');
    return _e163Mod;
  } catch {
    return null;
  }
}

/** 🆕 E169（主公军令 2026-12-14）：灵宠按需答疑纯核加载器（全付费权益答疑 × 双塔罗归属解惑 ×
 *  深层共情触发与跨日记忆回声；真源 web/src/lib/e169CompanionAnswer.mjs；fail-soft：核缺席 ⇒ null 零破坏） */
let _e169Mod = null;
async function _e169Core() {
  try {
    if (!_e169Mod) _e169Mod = await import('../web/src/lib/e169CompanionAnswer.mjs');
    return _e169Mod;
  } catch {
    return null;
  }
}

/** 🆕 E164（主公军令 2026-12-07）：灵宠「活人感」纯核加载器（路书状态机/意图分流/分时胶囊 ＋
 *  IP 地理气象 ＋ 常驻地记忆 ＋ 六语提示词块；fail-soft：任一核缺席 ⇒ null 零破坏）。 */
let _e164Mod = null;
let _e164WxMod = null;
let _e164CityMod = null;
let _e164PbMod = null;
let _e164WxPbMod = null;
let _e1641GeoMod = null;
let _e1653GeoMod = null; // 🩹 E165.3：显式城市 × 代理防误判纯核
let _e167Mod = null; // 🆕 E167（主公军令 2026-12-11）：首字提速 × 目的地目标日预报 × 每日牌叙事 × 单语纯净纯核
let _e1641LpMod = null;
let _e1641WpMod = null;
// 🆕 E165（主公军令 2026-12-08）：全球六语节日与太阳回归仪式引擎纯核（核缺席 ⇒ 零破坏）
let _e165Mod = null;
// 🩹 E165.1（主公军令 2026-12-09）：产线实弹急救纯核（探测超时窗口 / 预制声纹兜底祝福 / 静态城市表 / 差旅核对行 / 灵宠永久锁）
let _e1651HotMod = null;
async function _e1651Hot() {
  try {
    if (!_e1651HotMod) _e1651HotMod = await import('../web/src/lib/e1651Hotfix.mjs');
    return _e1651HotMod;
  } catch {
    return null;
  }
}
async function _e165Core() {
  try {
    if (!_e165Mod) {
      _e165Mod = await import('../web/src/lib/e165RitualCalendar.mjs');
      try { _e1651HotMod = await import('../web/src/lib/e1651Hotfix.mjs'); } catch { _e1651HotMod = null; }
    }
    return _e1651HotMod ? { ..._e165Mod, hot: _e1651HotMod } : _e165Mod;
  } catch {
    return null;
  }
}
/** 地理编码国别名 → ISO2（Open-Meteo country_code 缺席时兜底；en/zh 常用国名） */
const E165_COUNTRY_NAMES = Object.freeze({
  'china': 'CN', '中国': 'CN', 'united states': 'US', 'usa': 'US', '美国': 'US', 'united kingdom': 'GB', '英国': 'GB',
  'france': 'FR', '法国': 'FR', 'spain': 'ES', 'españa': 'ES', '西班牙': 'ES', 'thailand': 'TH', '泰国': 'TH', 'vietnam': 'VN', '越南': 'VN',
  'canada': 'CA', '加拿大': 'CA', 'australia': 'AU', '澳大利亚': 'AU', 'mexico': 'MX', 'méxico': 'MX', '墨西哥': 'MX',
  'singapore': 'SG', '新加坡': 'SG', 'japan': 'JP', '日本': 'JP', 'germany': 'DE', '德国': 'DE', 'italy': 'IT', '意大利': 'IT',
  'new zealand': 'NZ', '新西兰': 'NZ', 'south korea': 'KR', '韩国': 'KR', 'malaysia': 'MY', '马来西亚': 'MY', 'indonesia': 'ID', '印度尼西亚': 'ID',
});
/** 已知都会离线归属兜底（地理编码缺席/超时；[国别, IANA 时区, 纬度]）——仅供判定当地日期/半球/国别节日，不参与任何城市推荐 */
const E165_CITY_FALLBACK = Object.freeze({
  '上海': ['CN', 'Asia/Shanghai', 31.23], 'shanghai': ['CN', 'Asia/Shanghai', 31.23], '北京': ['CN', 'Asia/Shanghai', 39.9], 'beijing': ['CN', 'Asia/Shanghai', 39.9],
  '成都': ['CN', 'Asia/Shanghai', 30.57], 'chengdu': ['CN', 'Asia/Shanghai', 30.57], '杭州': ['CN', 'Asia/Shanghai', 30.27], 'hangzhou': ['CN', 'Asia/Shanghai', 30.27],
  '深圳': ['CN', 'Asia/Shanghai', 22.54], 'shenzhen': ['CN', 'Asia/Shanghai', 22.54], '广州': ['CN', 'Asia/Shanghai', 23.13], 'guangzhou': ['CN', 'Asia/Shanghai', 23.13],
  '香港': ['HK', 'Asia/Hong_Kong', 22.32], 'hong kong': ['HK', 'Asia/Hong_Kong', 22.32], '台北': ['TW', 'Asia/Taipei', 25.03], 'taipei': ['TW', 'Asia/Taipei', 25.03],
  '伦敦': ['GB', 'Europe/London', 51.51], 'london': ['GB', 'Europe/London', 51.51], '纽约': ['US', 'America/New_York', 40.71], 'new york': ['US', 'America/New_York', 40.71],
  '旧金山': ['US', 'America/Los_Angeles', 37.77], 'san francisco': ['US', 'America/Los_Angeles', 37.77], 'san josé': ['US', 'America/Los_Angeles', 37.34], 'san jose': ['US', 'America/Los_Angeles', 37.34],
  '巴黎': ['FR', 'Europe/Paris', 48.86], 'paris': ['FR', 'Europe/Paris', 48.86], '马德里': ['ES', 'Europe/Madrid', 40.42], 'madrid': ['ES', 'Europe/Madrid', 40.42],
  '曼谷': ['TH', 'Asia/Bangkok', 13.76], 'bangkok': ['TH', 'Asia/Bangkok', 13.76], '河内': ['VN', 'Asia/Ho_Chi_Minh', 21.03], 'hanoi': ['VN', 'Asia/Ho_Chi_Minh', 21.03],
  '胡志明市': ['VN', 'Asia/Ho_Chi_Minh', 10.82], 'ho chi minh city': ['VN', 'Asia/Ho_Chi_Minh', 10.82], '悉尼': ['AU', 'Australia/Sydney', -33.87], 'sydney': ['AU', 'Australia/Sydney', -33.87],
  '墨尔本': ['AU', 'Australia/Melbourne', -37.81], 'melbourne': ['AU', 'Australia/Melbourne', -37.81], '多伦多': ['CA', 'America/Toronto', 43.65], 'toronto': ['CA', 'America/Toronto', 43.65],
  '新加坡': ['SG', 'Asia/Singapore', 1.35], 'singapore': ['SG', 'Asia/Singapore', 1.35], '东京': ['JP', 'Asia/Tokyo', 35.68], 'tokyo': ['JP', 'Asia/Tokyo', 35.68],
  '墨西哥城': ['MX', 'America/Mexico_City', 19.43], 'mexico city': ['MX', 'America/Mexico_City', 19.43], '奥克兰': ['NZ', 'Pacific/Auckland', -36.85], 'auckland': ['NZ', 'Pacific/Auckland', -36.85],
});
/** 仪式地理归属：stay meta ＞ home meta ＞ 本轮 IP 地理 ＞ 已知城市字典 ＞ 客户端时区偏移兜底 */
function _e165PlaceOf(plans, sense, body) {
  const g = plans && typeof plans === 'object' && plans.companion_geo && typeof plans.companion_geo === 'object' ? plans.companion_geo : {};
  const tier = sense && sense.tier;
  const meta = tier === 'stay' ? (g.stay && g.stay.meta) : (tier === 'home' ? g.home_meta : null);
  const city = String((sense && sense.city) || '').trim();
  const fb = E165_CITY_FALLBACK[city.toLowerCase()] || null;
  const ip = (sense && sense.branch === 'B' && sense.ipGeo) || null;
  const src = meta || ip || fb || {};
  const clientOff = body && Number.isFinite(Number(body.tzOffsetMin)) ? Number(body.tzOffsetMin) : NaN;
  return {
    country: String(src.countryCode || src.country || (fb ? fb[0] : '') || '').toUpperCase().slice(0, 2),
    tz: String(src.timezone || src.tz || (fb ? fb[1] : '') || ''),
    lat: Number.isFinite(Number(src.lat)) ? Number(src.lat) : (fb ? fb[2] : NaN),
    tzOffsetMin: clientOff,
  };
}
async function _e164Core() {
  try {
    if (!_e164Mod) {
      _e164Mod = await import('../web/src/lib/e164CompanionIntellect.mjs');
      _e164WxMod = await import('../web/src/lib/e164WeatherSense.mjs');
      _e164CityMod = await import('../web/src/lib/e164CityMemory.mjs');
      _e164PbMod = await import('../web/src/lib/e164PromptBlocks.mjs');
      _e164WxPbMod = await import('../web/src/lib/e164WeatherPrompt.mjs');
      // 🆕 E164.1（主公军令 2026-12-07 定稿）：双层差旅记忆 / 活体画像 / 睿智内核三纯核
      _e1641GeoMod = await import('../web/src/lib/e1641GeoMemory.mjs');
      _e1641LpMod = await import('../web/src/lib/e1641LivingProfile.mjs');
      _e1641WpMod = await import('../web/src/lib/e1641WisdomPrompt.mjs');
      _e1653GeoMod = await import('../web/src/lib/e1653GeoFix.mjs');
      _e167Mod = await import('../web/src/lib/e167ConversationPolish.mjs'); // 🆕 E167
    }
    // 🩹 E165.2（真页血训 12-10）：感知核必须携带 hot（E165.1 急救纯核）——此前缺席 ⇒「IP 回常驻城自动解绑」与「跨自然日差旅核对」在感知链内恒不触发（死代码）
    const _e164CoreOut = { ..._e164Mod, weather: _e164WxMod, city: _e164CityMod, pb: _e164PbMod, wxp: _e164WxPbMod, g1: _e1641GeoMod, lp: _e1641LpMod, wp: _e1641WpMod, hot: _e1651HotMod || await _e1651Hot(), g3: _e1653GeoMod };
    return _e167Mod ? { ..._e164CoreOut, e167: _e167Mod } : _e164CoreOut; // 🆕 E167：感知核携带 e167（核缺席 ⇒ 零破坏）
  } catch {
    return null;
  }
}
/** E164 刀二：IP 地理（24h）/ 城市地理编码（24h）/ 气象网格（30min）共用 TTL-LRU（进程级封顶 300 键） */
const E164_SENSE_CACHE = (() => {
  try {
    return e164CreateCacheShim();
  } catch {
    return null;
  }
})();
function e164CreateCacheShim() {
  const m = new Map();
  return {
    get(key) {
      const v = m.get(key);
      if (!v) return undefined;
      if (v.exp <= Date.now()) { m.delete(key); return null; }
      m.delete(key); m.set(key, v);
      return v.val;
    },
    set(key, val, ttlMs) {
      m.delete(key);
      m.set(key, { val, exp: Date.now() + Math.max(1000, Number(ttlMs) || 60000) });
      if (m.size > 300) m.delete(m.keys().next().value);
    },
  };
}
/** E164 刀二：已按 IP 城市作答过的账号集合（首答自然核对一次；封顶 500 FIFO） */
const E164_IP_CONFIRMED = new Set();
// 🩹 E165.2（主公军令 2026-12-09）：差旅自然日核对的进程内节流——同一账号 6h 内至多轻巧核对 1 句（逐轮追问即管家腔）
const E1651_STAY_CHECKED = new Map();
const E1651_STAY_CHECK_GAP_MS = 6 * 3600 * 1000;
/** E164.1：双层空间记忆 × 实时气象并行解析（有效期内 active_stay ＞ home_city ＞ IP 推断；E164 刀二顺位升级——
 *  任一步失败 ⇒ 降级继续；整体异常 ⇒ null。IP 仅在无已存城市时查询——VPN 飘移兜底）。 */
// 🆕 E164.1：网络段单请求硬超时与总预算（生产缺省 2500ms / 5000ms；本地慢网验真可经环境变量放宽）
const E164_NET_TIMEOUT_MS = Number(process.env.E164_NET_TIMEOUT_MS) || 2500;
const E164_SENSE_BUDGET_MS = Number(process.env.E164_SENSE_BUDGET_MS) || 5000;
// 🩹 E165.1（主公军令 2026-12-09）：仪式探测轮专用感知预算（5s ⇒ 15s；探测全程静默，放宽不打扰）
const E1651_SENSE_BUDGET_MS = Number(process.env.E1651_SENSE_BUDGET_MS) || 1500; // 🐂 E171.5（主公军令 2026-12-21）：探针轮感知预算 15000 ⇒ 1500——前端开场白硬超时 5s，感知段不得吃掉祝福窗口（超时 ⇒ 同步地理态兜底）
function _e1641ResolveGeoSync(core, auth, lastUserText, lang, history) {
  const g1 = core.g1;
  const now = Date.now();
  // 🆕 E164.1：双层地理态（home_city × active_stay）——读档 → 老对话静默回扫 → 本轮表述应用 → 返程清空
  let geo = g1.e1641ReadGeo((auth && auth.plans) || {}, now);
  let geoChanged = false;
  // 🐂 E171.10（主公军令 2026-12-22）：读取硬闸自愈——档内 stay 无时间戳/已过期 ⇒ e1641ReadGeo 已剔除；此处标记变化以便顺手把云端 stay 置空
  if (auth && auth.userId && typeof g1.e17110StayDropped === 'function' && g1.e17110StayDropped((auth && auth.plans) || {}, now) === true) geoChanged = true;
  if (!geo.home_city && Array.isArray(history) && history.length) {
    const bf = g1.e1641BackfillGeo(geo, history, lang, now);
    if (bf.changed) { geo = bf.geo; geoChanged = true; console.log(`[E164.1] geo backfill scanned=${bf.scanned} home=1`); }
  }
  let stmt = g1.e1641ClassifyStatement(lastUserText, lang);
  // 🩹 E165.3：问句里点名的城市（「今天上海多少度」）只用于本轮查询——裸「city」命中不得写成临时停留地
  if (stmt && !stmt.home && !stmt.stay && stmt.back === undefined && stmt.city && core.g3) {
    try { if (core.g3.e1653ExplicitCityName(lastUserText, lang)) stmt = null; } catch { /* fail-soft */ }
  }
  let stated = null;
  // 🐂 E171.10：用户明确提及天数（「出差 5 天 / 一周」）⇒ 按其天数计算保鲜期（上限 14 天）；未提及 ⇒ 默认 72 小时
  const _e17110Ttl = (stmt && stmt.stay && typeof g1.e17110StayTtlMs === 'function') ? g1.e17110StayTtlMs(lastUserText) : null;
  if (stmt && (stmt.home || stmt.stay)) {
    const r = g1.e1641ApplyStatement(geo, stmt, now, _e17110Ttl || undefined);
    geo = r.geo; geoChanged = geoChanged || r.changed; stated = stmt.stay || stmt.home || null;
  } else if (stmt && stmt.city && stmt.city !== geo.home_city) {
    // 单纯「我在 X」⇒ 临时停留（常驻城只在明确表述常住时写入）
    const r = g1.e1641ApplyStatement(geo, { stay: stmt.city }, now, _e17110Ttl || undefined);
    geo = r.geo; geoChanged = geoChanged || r.changed; stated = stmt.city;
  }
  if (stmt && stmt.back) {
    const r = g1.e1641ClearStay(geo);
    if (r.changed) { geo = r.geo; geoChanged = true; }
  }
  const eff0 = g1.e1641EffectiveCity(geo, now, '');
  if (eff0.stayExpired) { geo = g1.e1641ClearStay(geo).geo; geoChanged = true; }
  const eff = eff0.stayExpired ? g1.e1641EffectiveCity(geo, now, '') : eff0;
  if (geoChanged && auth && auth.userId) {
    const payload = { companion_geo: g1.e1641GeoPayload(geo) };
    if (geo.home_city) payload.companion_city = geo.home_city;
    const uid = auth.userId;
    const pgeo = geo;
    console.log(`[E164.1] geo save home=${pgeo.home_city || '-'} stay=${pgeo.stay ? pgeo.stay.city : '-'} branch=${eff.branch}`);
    setImmediate(() => { patchWealthPlans(uid, payload).catch(() => { /* fail-soft */ }); });
  }
  return { geo, eff, stated };
}
// 🆕 E167（主公军令 2026-12-11）：非天气轮缺缓存 ⇒ 后台静默补齐气象（60s 负向冷却；绝不阻塞本轮，异常吞掉）
const E167_WARMED = new Map();
function e167WarmWeather(core, cache, lat, lon) {
  try {
    const key = `${lat},${lon}`;
    if (Date.now() - (Number(E167_WARMED.get(key)) || 0) < 60000) return;
    E167_WARMED.set(key, Date.now());
    if (E167_WARMED.size > 500) E167_WARMED.delete(E167_WARMED.keys().next().value);
    Promise.resolve(core.weather.e164FetchWeather(lat, lon, { cache, timeoutMs: E164_NET_TIMEOUT_MS })).catch(() => { /* fail-soft */ });
  } catch { /* fail-soft */ }
}
async function _e164ResolveSense(core, req, auth, lastUserText, lang, markIp, history, preSync, e167o) {
  try {
    const cache = E164_SENSE_CACHE || undefined;
    const g1 = core.g1;
    const now = Date.now();
    // 🆕 E164.1：同步段（读档/回扫/表述应用/返程清空/落档）已先行完成——网络段超时绝不丢失 stay/home 态
    const pre = preSync || _e1641ResolveGeoSync(core, auth, lastUserText, lang, history);
    const t0 = Date.now();
    let geo = pre.geo;
    const stated = pre.stated;
    // 🆕 E167（主公军令 2026-12-11 · 首字提速）：本轮不问天气/气温/穿衣/出行 ⇒ 气象与地名词典只读内存缓存，
    //    绝不在调用大模型前同步等待 Open-Meteo（缺缓存 ⇒ 跳过并后台静默补齐）；核缺席 ⇒ 维持原行为零破坏。
    const _e167 = core.e167 || null;
    const _e167WxNeed = _e167 ? _e167.e167WeatherNeeded(lastUserText, lang) : true;
    let geoChanged = false; // 🩹 E167 挂账清零：「IP 回常驻城自动解绑」分支此前引用的是另一函数内的变量（严格模式下必 ReferenceError）
    // 🆕 E167（主公军令 2026-12-11 · 周末自驾）：出行时间 × 目的地已锁定 ⇒ 目的地「目标日」日预报（严禁拿出发地此刻天气糊弄周末穿搭）
    const _e167Trip = _e167 ? _e167.e167TripTarget(
      [lastUserText].concat(e167o && Array.isArray(e167o.historyTexts) ? e167o.historyTexts : []),
      lang, e167o ? e167o.clientDate : '') : null;
    // 🩹 E165.3（主公军令 2026-12-10 · 产线实拍：问上海气温却答台湾代理地 18–25°C）：显式城市最高优先——
    //    问句点名的城市直接查该城实时气象（静态坐标表 → Geocoding 验真）；绝不拿 IP 城市气温张冠李戴，
    //    也不附带任何「挂了代理/实际不在 X」的反问；该城仅本轮有效（不写 home / stay，不消耗 IP 首答核对）。
    let _e1653Ex = null;
    try {
      const _exName = _e167Trip ? _e167Trip.city : (core.g3 ? core.g3.e1653ExplicitCityName(lastUserText, lang) : ''); // 🆕 E167：目标日出行 ⇒ 目的地优先于出发地
      if (_exName) {
        let _exGc = core.hot ? core.hot.e1651LookupCity(_exName) : null;
        if (!_exGc) {
          const _exTry = await core.weather.e164GeocodeCity(_exName, lang, { cache, timeoutMs: E164_NET_TIMEOUT_MS });
          if (core.g3.e1653ExplicitCityOk(_exTry, _exName)) _exGc = _exTry;
        }
        if (_exGc) {
          // 🆕 E167：目标日出行 ⇒ 查目的地该日 daily 预报（非实时）；其余显式城市轮维持实时天气
          let _exW = _e167Trip
            ? await core.weather.e164FetchDailyForecast(_exGc.lat, _exGc.lon, _e167Trip.dateISO, { cache, timeoutMs: E164_NET_TIMEOUT_MS })
            : await core.weather.e164FetchWeather(_exGc.lat, _exGc.lon, { cache, timeoutMs: E164_NET_TIMEOUT_MS });
          if (_e167Trip && _exW) _exW = { ..._exW, kindLabel: core.weather.e164WeatherLabel(_exW.kind, lang) };
          // 🆕 E167：「周末」未点明星期 ⇒ 周六＋周日两天都给（第二天失败 ⇒ 只答首日，零破坏）
          let _exW2 = null;
          if (_e167Trip && _e167Trip.dateISO2 && _exW) {
            try {
              const _w2 = await core.weather.e164FetchDailyForecast(_exGc.lat, _exGc.lon, _e167Trip.dateISO2, { cache, timeoutMs: E164_NET_TIMEOUT_MS });
              if (_w2) _exW2 = { ..._w2, kindLabel: core.weather.e164WeatherLabel(_w2.kind, lang) };
            } catch { _exW2 = null; }
          }
          const _exLabel = String((lang === 'zh' && _exGc.zh) ? _exGc.zh : (_exGc.name || _exName)).slice(0, 40);
          console.log(`[E165.3] explicit city=${_exLabel} static=${_exGc === (core.hot ? core.hot.e1651LookupCity(_exName) : null)} wx=${!!_exW}${_e167Trip ? ` target-day=${_e167Trip.dateISO}` : ''}`);
          _e1653Ex = { city: _exLabel, source: 'explicit', tier: 'explicit', branch: 'A', weather: _exW, stated: null, firstIpAnswer: false, geo, forecast: _e167Trip ? { dateISO: _e167Trip.dateISO, offset: _e167Trip.offset, dateISO2: _e167Trip.dateISO2 || '', offset2: _e167Trip.offset2 || 0 } : null, weather2: _exW2, // 🆕 E167：目标日预报随行（周末两天）
            eff: { city: _exLabel, tier: 'explicit', branch: 'A', stayExpired: false, stayNear: false }, ipRaw: '', ipGeo: null, stayCheck: false, explicit: true };
        }
      }
    } catch { _e1653Ex = null; }
    if (_e1653Ex) return _e1653Ex;
    // 分支判定先行：A（stay/home 命中）⇒ 绝不查询 IP；仅 B 才解析 IP
    let ipGeo = null;
    let ipForStay = null;
    // 🩹 E165.1：IP 解析与网络段并行发起（命中前两层时 IP 不参与城市裁决，仅用于「IP 回常驻城自动解绑」与「跨天差旅核对」）
    const _e1651IpP = Promise.resolve().then(() => core.weather.e164ResolveGeo(_e143ClientIpOf(req), { cache, lang, timeoutMs: E164_NET_TIMEOUT_MS }));
    if (pre.eff.branch !== 'A') {
      ipGeo = await _e1651IpP;
    } else if (pre.eff.tier === 'stay' && geo.stay) {
      ipForStay = await _e1651IpP;
      // 🩹 E165.1：无代理回城自动解绑——IP 所属城市已明确等于 home_city ⇒ 清空 active_stay、无缝切回常驻城
      if (ipForStay && ipForStay.city && geo.home_city && core.hot && core.hot.e1651SameCity(ipForStay.city, geo.home_city)) {
        geo = g1.e1641ClearStay(geo).geo; geoChanged = true;
        if (auth && auth.userId) {
          const _uid = auth.userId; const _pg = geo;
          console.log('[E165.1] IP back home ⇒ active_stay cleared');
          setImmediate(() => { patchWealthPlans(_uid, { companion_geo: g1.e1641GeoPayload(_pg) }).catch(() => { /* fail-soft */ }); });
        }
      }
    }
    let eff = g1.e1641EffectiveCity(geo, now, ipGeo ? ipGeo.city : '');
    if (!eff.city) return { city: '', source: null, tier: 'none', branch: 'C', weather: null, stated, firstIpAnswer: false, geo, eff, ipRaw: '' };
    // 坐标：IP 自带；stay/home ⇒ 地理编码（当前语种地名）
    let lat = ipGeo ? ipGeo.lat : NaN;
    let lon = ipGeo ? ipGeo.lon : NaN;
    let cityLabel = eff.city;
    const ipRaw = ipGeo ? ipGeo.city : '';
    const latinOnly = (x) => /^[\x00-\x7F]+$/.test(String(x || ''));
    // 🩹 E165.1：重点城市静态经纬度速查表——命中即直连 Open-Meteo Forecast（零 Geocoding 往返 ⇒ 气象成功率 99%+）
    const _e1651Static = (!ipGeo && eff.city && core.hot) ? core.hot.e1651LookupCity(eff.city) : null;
    if (_e1651Static) { lat = _e1651Static.lat; lon = _e1651Static.lon; }
    let labelP = Promise.resolve(null);
    if (!ipGeo && !_e1651Static) {
      // 🆕 E167：非天气轮只读缓存（缺 ⇒ 不等待，城市名沿用已知标签）
      labelP = _e167WxNeed
        ? core.weather.e164GeocodeCity(eff.city, lang, { cache, timeoutMs: E164_NET_TIMEOUT_MS })
        : Promise.resolve(_e167 ? _e167.e167CachedGeocode(cache, lang, eff.city) : null);
    } else if (lang !== 'en' && lang !== 'zh' && latinOnly(ipGeo.city)) {
      // 🆕 E164.1：英文 IP 城市名 ⇒ 当前语种转译（Open-Meteo 地名库 language=lang；未果 ⇒ 提示词转译规则兜底）
      labelP = _e167WxNeed
        ? core.weather.e164GeocodeCity(ipGeo.city, lang, { cache, timeoutMs: E164_NET_TIMEOUT_MS })
        : Promise.resolve(_e167 ? _e167.e167CachedGeocode(cache, lang, ipGeo.city) : null);
    }
    // 🆕 E167（首字提速）：非天气轮气象只读内存缓存——有缓存就带，无缓存直接跳过（后台静默补齐），砍掉 1–2 秒无效首字等待
    const _e167WxNet = (la, lo) => core.weather.e164FetchWeather(la, lo, { cache, timeoutMs: E164_NET_TIMEOUT_MS });
    const _e167WxGet = (la, lo) => (_e167WxNeed
      ? _e167WxNet(la, lo)
      : Promise.resolve(_e167 ? _e167.e167CachedWeather(cache, la, lo) : null));
    const weatherP = (Number.isFinite(lat) && Number.isFinite(lon)) ? _e167WxGet(lat, lon) : Promise.resolve(null);
    const [_gc0, weather] = await Promise.all([labelP, weatherP]);
    const gc = _gc0 || _e1651Static || null;
    if (gc && gc.zh && lang === 'zh') cityLabel = gc.zh; // 🩹 E165.1：静态表城市中文名直出
    if (gc) {
      if (!ipGeo) { lat = gc.lat; lon = gc.lon; cityLabel = gc.name || cityLabel; }
      else if (gc.name && !latinOnly(gc.name)) cityLabel = gc.name;
    }
    let wFinal = weather;
    if (!wFinal && Number.isFinite(lat) && Number.isFinite(lon)) {
      if (_e167WxNeed) wFinal = await _e167WxNet(lat, lon);
      else {
        wFinal = _e167 ? _e167.e167CachedWeather(cache, lat, lon) : null; // 🆕 E167：非天气轮只读缓存（零等待）
        if (!wFinal) e167WarmWeather(core, cache, lat, lon); // 缺缓存 ⇒ 后台静默补齐，下一轮即有
      }
    }
    // 🆕 E165（主公军令 2026-12-08）：地理归属元数据（时区/纬度/国别）随双层记忆落档——仪式引擎据此判定当地日期/南北半球/国别节日
    try {
      if (gc && (eff.tier === 'stay' || eff.tier === 'home')) {
        const _m = { tz: String(gc.timezone || ''), lat: gc.lat, country: String(gc.countryCode || E165_COUNTRY_NAMES[String(gc.country || '').toLowerCase()] || '').toUpperCase().slice(0, 2) };
        const _cur = eff.tier === 'stay' ? (geo.stay && geo.stay.meta) : geo.home_meta;
        if ((_m.tz || _m.country) && (!_cur || _cur.tz !== _m.tz || _cur.country !== _m.country)) {
          geo = eff.tier === 'stay' ? { ...geo, stay: { ...geo.stay, meta: _m } } : { ...geo, home_meta: _m };
          if (auth && auth.userId) {
            const _uid = auth.userId; const _pg = geo;
            setImmediate(() => { patchWealthPlans(_uid, { companion_geo: g1.e1641GeoPayload(_pg) }).catch(() => { /* fail-soft */ }); });
          }
        }
      }
    } catch { /* fail-soft */ }
    // 🩹 E165.1：跨天差旅自然核对——active_stay 已跨自然日且本次 IP 与 stay 城不一致（挂代理/已换城）⇒ 本轮提示词追加极轻巧核对行
    let _e1651StayCheck = false;
    try {
      if (eff.tier === 'stay' && geo.stay && core.hot && ipForStay && ipForStay.city && !core.hot.e1651SameCity(ipForStay.city, geo.stay.city)) {
        const _e1651Tz = String((geo.stay.meta && geo.stay.meta.tz) || '');
        _e1651StayCheck = core.hot.e1651CrossedDay(core.hot.e1651LocalDay(geo.stay.updated_at, _e1651Tz), core.hot.e1651LocalDay(now, _e1651Tz));
      }
    } catch { /* fail-soft */ }
    console.log(`[E164] sense net done t+ ${Date.now() - t0}ms gc=${gc ? (gc.zh || gc.name) : '-'} wx=${!!wFinal} label=${cityLabel}${_e1651StayCheck ? ' stay-check=1' : ''}${geoChanged ? ' stay-unbound=1' : ''}${_e167WxNeed ? '' : ' wx=cache-only'}`);
    const uid = auth && auth.userId ? String(auth.userId) : '';
    let firstIpAnswer = false;
    if (eff.tier === 'ip') {
      firstIpAnswer = uid ? !E164_IP_CONFIRMED.has(uid) : true;
      if (uid && markIp === true) {
        if (E164_IP_CONFIRMED.size > 500) E164_IP_CONFIRMED.delete(E164_IP_CONFIRMED.values().next().value);
        E164_IP_CONFIRMED.add(uid);
      }
    }
    return { city: cityLabel, source: eff.tier, tier: eff.tier, branch: eff.branch, weather: wFinal, stated, firstIpAnswer, geo, eff, ipRaw, ipGeo, stayCheck: _e1651StayCheck };
  } catch {
    return null;
  }
}

// ═══════════════════════════════════════════════════════════════════════════
// 🔒 E163.5（主公军令 2026-12-05）：账号级首次付费语种永久锁 × 未付费严禁显灵宠 —— 服务端真源
//   · 锁存储：user_locale_locks（db/e1635_account_locale_lock.sql，主公手工执行）；表缺席 ⇒ fail-open（权益照发、锁不落）
//   · 沙盒态本地验收：E1635_LOCK_STORE=memory ⇒ 内存栈（绝不触达生产表）
//   · 进程内不可变缓存：锁 Write-Once ⇒ 命中后永驻；仅「重置沙盒演练」逐用户失效
// ═══════════════════════════════════════════════════════════════════════════
let _e1635Mod = null;
async function _e1635Core() {
  try {
    if (!_e1635Mod) _e1635Mod = await import('../web/src/lib/e1635LocaleLock.mjs');
    return _e1635Mod;
  } catch {
    return null;
  }
}
const _e1635LockCache = new Map();   // userId → { lock|null }（锁不可变 ⇒ 命中即真；reset 时 delete）
let _e1635StoreInst = null;
let _e1635StoreWarned = false;
function _e1635Store() {
  if (_e1635StoreInst) return _e1635StoreInst;
  const core = _e1635Mod;
  if (!core) return null;
  _e1635StoreInst = core.createLocaleLockStore({
    baseUrl: process.env.SUPABASE_URL,
    apiKey: process.env.SUPABASE_SERVICE_KEY,
    fetchImpl: (u, o) => safeFetch(u, o),
    // 🧪 沙盒本地验收专用内存栈（生产未设该 env ⇒ 恒走生产表 REST）
    memory: isSandboxPaymentMode(process.env) && process.env.E1635_LOCK_STORE === 'memory',
  });
  return _e1635StoreInst;
}
/** 读锁（带不可变缓存；存储不可用 ⇒ 不缓存、下次重试） */
async function _e1635ReadLock(userId) {
  const uid = String(userId || '');
  if (!uid) return null;
  if (_e1635LockCache.has(uid)) return _e1635LockCache.get(uid);
  await _e1635Core();
  const store = _e1635Store();
  if (!store) return null;
  const r = await store.read(uid);
  if (r.unavailable) {
    if (!_e1635StoreWarned) {
      _e1635StoreWarned = true;
      console.warn('[E163.5] ⚠️ user_locale_locks 不可用（DDL 未执行？见 db/e1635_account_locale_lock.sql）⇒ 语种锁 fail-open（权益照发）');
    }
    return null;
  }
  const lock = (r.lock && r.lock.lockedLocale) ? r.lock : null;
  _e1635LockCache.set(uid, lock);
  return lock;
}
/** 首次付费落锁（Write-Once：已存在永不覆盖；语种非法 ⇒ 跳过并告警，绝不阻断权益） */
async function _e1635LockOnFirstPay(userId, localeRaw, sku) {
  const uid = String(userId || '');
  const core = await _e1635Core();
  if (!core || !uid) return { ok: false, skipped: 'NO_CORE' };
  const locale = core.e1635NormLocale(localeRaw);
  if (!locale) {
    console.warn('[E163.5] 首付缺合法 locale metadata ⇒ 不落锁 user=' + uid.slice(0, 8));
    return { ok: false, skipped: 'BAD_LOCALE' };
  }
  const store = _e1635Store();
  if (!store) return { ok: false, skipped: 'NO_STORE' };
  const r = await store.writeOnce(uid, locale, sku);
  if (r.unavailable) {
    if (!_e1635StoreWarned) {
      _e1635StoreWarned = true;
      console.warn('[E163.5] ⚠️ user_locale_locks 不可用（DDL 未执行？见 db/e1635_account_locale_lock.sql）⇒ 语种锁 fail-open（权益照发）');
    }
    return r;
  }
  const lock = r.lock && r.lock.lockedLocale ? r.lock : (r.written ? { lockedLocale: locale, lockedAt: null, firstOrderSku: String(sku || '') } : null);
  if (lock) _e1635LockCache.set(uid, lock);
  console.log(`[E163.5] ${r.written ? '✅ 落锁' : '⏭ 已锁保留'} user=${uid.slice(0, 8)} locale=${(lock && lock.lockedLocale) || locale} sku=${sku}`);
  return Object.assign({}, r, { lock });
}
/** 沙盒重置：清锁行＋缓存（仅 /api/sandbox/reset-purchase 调用） */
async function _e1635ClearLock(userId) {
  const uid = String(userId || '');
  _e1635LockCache.delete(uid);
  await _e1635Core();
  const store = _e1635Store();
  if (!store || !uid) return { ok: false };
  return store.clear(uid);
}
/** bearer JWT 的 sub（**不验签**——仅用于选锁；token 真伪由下游 /auth/v1/user 鉴权兜底） */
function _e1635SubOf(req) {
  const token = String((req && req.headers && req.headers.authorization) || '').replace(/^Bearer\s+/i, '');
  if (!token) return '';
  try {
    const payload = JSON.parse(Buffer.from(String(token.split('.')[1] || '').replace(/-/g, '+').replace(/_/g, '/'), 'base64').toString('utf8'));
    return payload && typeof payload.sub === 'string' ? payload.sub : '';
  } catch { return ''; }
}
async function _e146FourFoldCore() {
  try {
    if (!_e146FourFoldMod) _e146FourFoldMod = await import('../web/src/lib/astralFourFoldRecEngine.mjs');
    return _e146FourFoldMod;
  } catch {
    return null;
  }
}
/* ═══ 🌟 E147-SEASONAL-GUARD-ENGINE（军令 2026-11-19）：餐饮零地名＋着装三维
 * 硬锁＋反季面料拦截＋年鉴双门槛防空壳 ═══
 * 真源 web/src/lib/astralSeasonalGuardEngine.mjs。军令三刀：
 *   刀二 餐饮「零地名/零菜系前缀」：prompt 纪律块（buildE147GuardBlock
 *     food 形态）＋出流清洗 washE147Outbound 剥离地域前缀保食材做法；
 *   刀三 着装三维硬锁：resolveCurrentClimate 四级无感定位顺位（L1 当轮
 *     user 文本城市词典 → L2 cf-ipcountry/x-geo-country 国家码 → L3 客户
 *     端时区 → null 回退现行 geoZone 语义零破坏——不吃任何 birth 参数，
 *     出生地/现居地解耦铁律）＋ageTierOf 出生年三档＋guardSeasonalFabric
 *     凉季面料拦截（emitDelta 链兜底）；跨半球用例：出生宜昌现居墨尔本
 *     ⇒ L3 Australia/Melbourne ⇒ south ⇒ 南半球暖季真值行注入——北半球
 *     冬大衣被硬锁拦下；
 *   刀四 年鉴双门槛：chronicleModuleGate（权益 × chronicle_anchor_at+30
 *     天 × chronicle_sessions≥5）——done 帧随行 {anchorAt, sessions} 回写
 *     前端 ks_chronicle_state；锚懒回填＋轨迹持久化挂蒸馏 setImmediate
 *     （patchWealthPlans 读-合并-写）。
 * fail-soft 铁律同 E143~E146：核 import 失败 ⇒ 块不注入＋清洗透传零破坏。 */
let _e147GuardMod = null;
async function _e147GuardCore() {
  try {
    if (!_e147GuardMod) _e147GuardMod = await import('../web/src/lib/astralSeasonalGuardEngine.mjs');
    return _e147GuardMod;
  } catch {
    return null;
  }
}
/** 流中留白归一（chunk-safe 幂等：\r\n→\n＋3+ 连续换行→\n\n；核缺席 ⇒ 透传零破坏）
 *  ——emitDelta 唯一挂点消费（E143 出流清洗同形制） */
function _e144BreathingSplitSync(mod, t) {
  try {
    const raw = String(t == null ? '' : t);
    const out = (mod && typeof mod.normalizeAstralBreathingChunk === 'function') ? mod.normalizeAstralBreathingChunk(raw) : raw;
    if (typeof out !== 'string' || out === raw) return out;
    // 🔴 后继化（E163.5 真页血训 2026-12-05）：流式分片首/尾空白＝词边界（上游按词分片 " the" / " answer"）⇒
    //    E144 逐片 trim 会吃掉空格分隔语种（en/fr/es/vi）的词间空格（真页实锤 "Priestesscardsaystheanswer"）⇒ 归一后补回；
    //    连续空白收敛为单空格；CJK/泰语分片本无空白 ⇒ 不补，字节级零变。
    let o = out;
    if (/^[ \t]/.test(raw) && !/^[ \t\n]/.test(o)) o = ' ' + o;
    if (/[ \t]$/.test(raw) && !/[ \t\n]$/.test(o)) o = o + ' ';
    return o;
  } catch {
    return t;
  }
}
/** 🆕 E147 出流守卫清洗（餐饮零地名剥离＋凉季反季面料拦截替换；核缺席 ⇒ 透传零破坏）
 *  ——emitDelta 链消费（E144 留白归一外层内一层；cold 由路由级 _e147ColdClimate 随行） */
function _e147OutWashSync(mod, t, cold) {
  try {
    return (mod && typeof mod.washE147Outbound === 'function') ? mod.washE147Outbound(t, cold === true) : t;
  } catch {
    return t;
  }
}
/** 客户端 IP 解析（Railway 代理链 x-forwarded-for 首跳 ＞ socket 直连地址） */
function _e143ClientIpOf(req) {
  try {
    const xff = String((req.headers && req.headers['x-forwarded-for']) || '').split(',')[0].trim();
    if (xff) return xff;
    return String((req.socket && req.socket.remoteAddress) || 'unknown');
  } catch {
    return 'unknown';
  }
}
/** 星历限流闸门（bucket 'chat'｜'report'；false ⇒ 调用方返 429 走共用护栏文案） */
async function _e143AstralGate(req, bucket) {
  const vg = await _e143VeilGuard();
  if (!vg) return true; // fail-soft：护栏核缺席 ⇒ 放行（宁可不限不可误拦）
  if (!_e143Limiter) _e143Limiter = vg.createAstralRateLimiter();
  const ip = _e143ClientIpOf(req);
  const exempt = vg.isRateLimitExempt(ip, req.headers); // 军令防误伤铁律 1
  return _e143Limiter.check({ ip, bucket, exempt }).ok;
}
/** 出流口清洗（emitDelta 唯一挂点消费——E142.1 品牌清洗同形制；核缺席 ⇒ 透传） */
function _e143VeilWashSync(mod, t) {
  return (mod && typeof mod.astralVeilWash === 'function') ? mod.astralVeilWash(t) : t;
}
// @companion-body-end
  return {
    _e137WellnessEngine,
    _e139WealthEngine,
    _e143VeilGuard,
    _e144RhythmCore,
    _e145GatekeeperCore,
    _e145SmartRecCore,
    _e145DistillCore,
    _e145ChronicleCore,
    E145_DISTILL_PROFILES,
    _e163Core,
    _e1651Hot,
    _e165Core,
    E165_COUNTRY_NAMES,
    E165_CITY_FALLBACK,
    _e165PlaceOf,
    _e164Core,
    E164_SENSE_CACHE,
    e164CreateCacheShim,
    E164_IP_CONFIRMED,
    E1651_STAY_CHECKED,
    E1651_STAY_CHECK_GAP_MS,
    E164_NET_TIMEOUT_MS,
    E164_SENSE_BUDGET_MS,
    E1651_SENSE_BUDGET_MS,
    _e1641ResolveGeoSync,
    _e164ResolveSense,
    _e1635Core,
    _e1635LockCache,
    _e1635Store,
    _e1635ReadLock,
    _e1635LockOnFirstPay,
    _e1635ClearLock,
    _e1635SubOf,
    _e146FourFoldCore,
    _e147GuardCore,
    _e144BreathingSplitSync,
    _e147OutWashSync,
    _e143ClientIpOf,
    _e143AstralGate,
    _e143VeilWashSync,
    _e169Core,
  };
}
