// ════════════════════════════════════════════════════════════════════
// 🧠 E166.2 · 灵宠大脑 / 灵宠路由处理器（对话编排 / 挂账 CRUD / 情绪心流；由 server.js 原位挂载）
//    原 server.js 第 23981–25140、25147–25297 行纯搬家（主公军令 2026-12-10）。
//    · 共享基础设施一律由 server.js 经 ctx 显式注入（见下方解构行）；companion/ 内任何文件严禁反向 import server.js。
//    · 搬入代码保持原缩进、逐字未改（仅动态 import 相对路径 ./web → ../web），便于逐行比对「零行为变更」。
// ════════════════════════════════════════════════════════════════════
// 🩺 E171（主公军令 2026-12-15）：提示词瘦身纯核（按意图门控 ＋ 感知锁四合一；零网络零模型）
import { e171DetectBlocks, e171BuildSpaceLock, e171BuildSeasonPlaceLock, e171BuildWeatherLine, e171BuildVoiceCard } from './e171PromptSlim.mjs';
// 🐂 E177（主公军令 2026-12-27）：零脑补事实防火墙 ＋ 活体记忆隔离边界纯核。
//    此 import 置于 @companion-body 标记之外 ⇒ 拼合源码视图（test/tools/companion_src.mjs）零漂移；
//    防火墙在 routes 内 E171 瘦身装配之后焊入 ⇒ 永不被 e171PromptSlim 意图门控裁剪。
import { e177FirewallBlock, e177WrapMemory } from './e177Firewall.mjs';
// 🐂 E178（主公军令 2026-12-27）：三条合规底线常驻块 ＋ SAFETY 温和兜底 ＋ 被动售后分流豁免判定纯核。
//    同置于 @companion-body 标记之外 ⇒ 拼合源码视图零漂移；独立预算 E178_COMPLIANCE_BUDGET=180，
//    不占 E177 的 200；web/src/ 与 personaVoice.mjs 零改动。
import { e178ComplianceBlock, e178SafetyFallback, isE178PassiveSupportReply, e178SupportIntent, isE178SafetyFinish } from './e178Compliance.mjs';
// 🧭 E195-B（主公军令 2026-12-30）：界面机制与公开产品信息真值卡（默契 9 级 / 灵犀星 / 时段标签 / 原理与隐私）。
//    同置于 @companion-body 标记之外 ⇒ 拼合源码视图零漂移；仅关键词命中轮注入，未命中 ''（0 字节）；
//    付费权益真源仍在 web/src/lib/e169CompanionAnswer.mjs（本模块不含任何权益数字，防两套真源打架）。
import { e195BuildUiTruthBlock } from './e195UiAndPublicTruth.mjs';
import { E162_QUOTA_MATRIX } from '../lib/commercial/e162Quota.mjs'; // 🛡️ E196：软顶对账日志读取上限（只读引用，lib/commercial 零改动）
export function createFamiliarRoutes(ctx) {
  const { e162TruncateInput, E162_INPUT_MAX_CHARS, wealthGuardBody, e162TierOf, e162ChatWindow, e162LedgerStore, e162MonthKey, e162CycleKeys, e162OnceChatKey, e162ChatRoute, e162T, patchWealthPlans, e162QuotaGuard, _e1635FamiliarGate, safeFetch, FAMILIAR_CHAT_LANGS, E149_CHAT_RELATION_MODES, _e109ReportTarot, resolveFamiliarChatAuth, _e162ChatInflight, e162DeviceAdmit, familiarChatQuota, resolveFamiliarChatTruth, _e126ResolveGeoZone, buildFamiliarChatSystemPrompt, _e112RecentReport, _e118DisplayName, E123_MOOD_WHITELIST, _e123ActiveMood, _e149ResolveEmotionSignal, E149_MICRO_ACTION_SUMMARY, _e149MicroAction, _e142ClientTime, _e1421BrandWash, E1421_NAME_CALLS, E1421_NAME_LIMIT, _e1421NameRetryHint, E129_UUID_RE, _e129RequireUser, _e129LivingContext, _e118SyncDisplayName, _e118ReadCloudDisplayName, _e115ResolveGenderContext, _e115ReportBazi, _e115Overrides, _e115PronounViolation, _e115RetryHint, streamFamiliarChatGemini, _e69IsCompleteSentence, E69_CONTINUE_HINT, fetchFamiliarChatGeminiOnce, streamFamiliarChatDeepSeek, FAMILIAR_CHAT_GEN_CONFIG_FAST, FAMILIAR_CHAT_GEN_CONFIG_FACT, E196_DEEPSEEK_FACT_MAX_TOKENS, E1702_TTFT_CODE, E1702_DEEP_TTFT_TIMEOUT_MS, _e137WellnessEngine, _e139WealthEngine, _e143VeilGuard, _e144RhythmCore, _e145GatekeeperCore, _e145SmartRecCore, _e145DistillCore, _e145ChronicleCore, E145_DISTILL_PROFILES, _e163Core, _e1651Hot, _e165Core, _e165PlaceOf, _e164Core, E1651_STAY_CHECKED, E1651_STAY_CHECK_GAP_MS, E164_SENSE_BUDGET_MS, E1651_SENSE_BUDGET_MS, _e1641ResolveGeoSync, _e164ResolveSense, _e146FourFoldCore, _e147GuardCore, _e144BreathingSplitSync, _e147OutWashSync, _e143ClientIpOf, _e143AstralGate, _e143VeilWashSync, _e169Core, buildE169DeepEmpathyBlock } = ctx; // ← E166.2 显式注入（🆕 E169：+_e169Core / buildE169DeepEmpathyBlock）
// @companion-body-begin
/** 🛠️ E170.8：退役旧档对话账本日限（轮/日） */
const E1708_LEGACY_CHAT_DAILY_CAP = 10;
async function familiarChatHandler(req, res) {
  const body = req.body || {};
  // 🆕 E163-刀七：locale 第一顺位（前端实时右上角语种；严禁过期缓存/回退硬编码 zh）
  const langRaw = String(body.locale || body.lang || 'zh').slice(0, 2).toLowerCase();
  const lang = FAMILIAR_CHAT_LANGS.has(langRaw) ? langRaw : 'zh';

  // 入参：只收对话（禁前端传 prompt / system）
  let messages = (Array.isArray(body.messages) ? body.messages : [])
    .filter((m) => m && (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string' && m.content.trim())
    .map((m) => ({ role: m.role, content: e162TruncateInput(m.content, E162_INPUT_MAX_CHARS) })) // 🛍️ E162-刀四：服务端 600 字符硬截断
    .slice(-8);
  if (!messages.length || messages[messages.length - 1].role !== 'user') {
    return res.status(400).json({ error: 'messages required (last must be user)', code: 'BAD_REQUEST' });
  }

  // 🏆 E110-刀二：入参守卫——relation_mode 必须显式携带且属白名单，
  //    严禁默认回退（mode 缺失/非法 ⇒ 400 拒发；前端取自已认领档案 fail-closed 传入）
  //    🆕 E149-刀一：白名单换 E149_CHAT_RELATION_MODES（四象＋第五形态主标识
  //    self——军令「me 独立路由命中，绝不静默降级」；adopt 通路四象锁零破坏）。
  let mode = String(body.relationMode || body.mode || '').trim();
  const _e1651T0 = Date.now(); // 🩹 E165.1：仪式祝福轮绝对 deadline 基准（自请求到达起算，覆盖感知段＋生成段，必早于前端 15s 探测超时）
  if (!E149_CHAT_RELATION_MODES.has(mode)) {
    return res.status(400).json({ error: `relationMode required (one of ${[...E149_CHAT_RELATION_MODES].join(', ')})`, code: 'BAD_RELATION_MODE' });
  }
  let ip = (mode === 'buddy' || mode === 'boyfriend') ? 'Milo' : 'Sophia';
  const name = String(body.name || '').slice(0, 20) || (mode === 'self' ? 'Me' : ip);

  // 🆕 E143-刀二（军令 2026-11-17）：星历限流器——外网单 IP 每分钟聊天 ≤15
  //    （回环/测标 100% 豁免，防误伤铁律 1；fail-soft 核缺席放行）；
  //    429 走 L15150 共用护栏真源形制（wealthGuardBody）。门控先于 SSE header。
  if (!(await _e143AstralGate(req, 'chat'))) {
    console.log(`[E143] astral rate limit chat ip=${_e143ClientIpOf(req)}`);
    return res.status(429).json(wealthGuardBody('ASTRAL_RATE_LIMIT_EXCEEDED'));
  }
  // 🆕 E143-刀二：星灵封印护栏核加载（本路由后续安检/清洗/脱敏共用引用）
  const _e143Veil = await _e143VeilGuard();
  // 🆕 E144-刀二（军令 2026-11-18）：星灵律动纯核加载（留白归一/嘴替意图探测/终帧分段共用）
  const _e144Rhythm = await _e144RhythmCore();
  // 🆕 E145-刀二（军令 2026-11-19）：智慧推荐纯核加载（克制触发意图网/日主
  //    锚定/时段匹配——systemText 后缀拼接纪律块消费；末条 user 侦测触发形态）
  const _e145SmartRec = await _e145SmartRecCore();
  // 🆕 E145-刀三（军令 2026-11-19）：破财守门人纯核加载（重大决策触发 ⇒ 三步
  //    守财提醒；systemText 后缀拼接消费）
  const _e145Gatekeeper = await _e145GatekeeperCore();
  // 🆕 E145-刀六（军令 2026-11-19）：L0-L2 蒸馏纯核＋年鉴权益核加载
  //    （fire-and-forget 异步蒸馏消费；核缺席 ⇒ 蒸馏静默不跑零破坏）
  const _e145Distill = await _e145DistillCore();
  const _e145Chronicle = await _e145ChronicleCore();
  // 🆕 E146（军令 2026-11-19）：四维校准推荐引擎核加载（fire-and-forget 形制同 E145）
  const _e146FourFold = await _e146FourFoldCore();
  // 🆕 E147（军令 2026-11-19）：餐饮零地名＋着装三维硬锁守卫核加载
  //    （prompt 纪律块＋出流清洗链＋气候四级顺位；fire-and-forget 同形制）
  const _e147Guard = await _e147GuardCore();
  // 🆕 E163：灵宠智商与时空引擎纯核（刀一~四/七 共用；核缺席 ⇒ 零破坏）
  const _e163 = await _e163Core();
  // 🆕 E164（主公军令 2026-12-07）：灵宠活人感纯核（刀一~四共用；核缺席 ⇒ 零破坏）
  const _e164 = await _e164Core();
  // 🆕 E169（主公军令 2026-12-14）：按需答疑纯核（权益答疑 × 双塔罗归属 × 深层共情与跨日回声；核缺席 ⇒ 零破坏）
  const _e169 = await _e169Core();
  // 🐾 E171.4（主公军令 2026-12-20）：灵宠交互质感精修纯核——多轮换线续接 / 穿搭同源 KS_STYLE 协议 / 隐藏标签与裸 Markdown 清洗
  //    （ESM 模块缓存 ⇒ 重复 await 零开销；核缺席 ⇒ 续接/清洗/动态卡全部静默零破坏，退回 E164 关键词网）
  const _e1714 = await (async () => { try { return await import('../web/src/lib/e1714CompanionPolish.mjs'); } catch { return null; } })();
  const _e1715 = await (async () => { try { return await import('../web/src/lib/e1715OpenerGuard.mjs'); } catch { return null; } })(); // 🐂 E171.5：开场白纪律纯核（缺席 ⇒ 既有祝福路径零改动）

  // ① 权益门控（必须在 SSE header 之前）
  //    🔴 后继化（E163.5 刀一，主公军令 2026-12-05）：E107 沙盒匿名直通/本地灵宠档放行两条绿道已封 ——
  //    匿名/未付费一律 403 E1635_PAID_REQUIRED（与认领/loops/mood-log 同码同义）。
  const auth = await resolveFamiliarChatAuth(req, body);
  // 无任何旁路：联调一律走测试账号 + 真实权益（军令「算力防盗刷」）
  // 🩹 E165.1（主公军令 2026-12-09）：灵宠永久锁硬防御——已锁账号的对话角色强制回锁内角色（旧档/绕过前端换角色一律无效，零静默降级）
  try {
    const _e1651Hc = await _e1651Hot();
    const _e1651Lk = (_e1651Hc && auth && auth.ok && auth.plans) ? _e1651Hc.e1651ReadLock(auth.plans) : null;
    if (_e1651Lk && _e1651Lk.locked && _e1651Lk.role !== mode) {
      console.log(`[E165.1] chat role forced to locked role: ${_e1651Lk.role}`);
      mode = _e1651Lk.role;
      ip = (mode === 'buddy' || mode === 'boyfriend') ? 'Milo' : 'Sophia';
    }
  } catch { /* fail-open：锁核缺席零破坏 */ }
  if (!auth.ok) {
    console.log(`[E66] familiar/chat DENIED reason=${auth.reason} ip=${ip}`);
    const _e1635Unpaid = auth.reason === 'NO_TOKEN' || auth.reason === 'NO_ENTITLEMENT';
    return res.status(_e1635Unpaid ? 403 : (auth.httpStatus || 402)).json({
      error: auth.reason === 'NO_TOKEN' ? 'Login required' : 'Entitlement required',
      code: _e1635Unpaid ? 'E1635_PAID_REQUIRED' : auth.reason, // 🔒 E163.5 刀一：未付费硬门禁统一码
    });
  }
  // ② 配额
  const quota = familiarChatQuota(auth.userId);
  if (!quota.ok) {
    console.log(`[E66] familiar/chat quota blocked: ${quota.reason} user=${auth.userId}`);
    return res.status(429).json({ error: 'Too many requests', code: quota.reason });
  }
  // 🛍️ E162-刀四（主公军令 2026-12-03）：灵宠双层路由 × 滑动窗口 × 设备准入 × 在途并发 1 × 配额账本
  //    旗舰 PRO_CHAT_MODEL（缺省 gemini-4-hydrogen · 🆕 E170 由 gemini-3.5-flash 升级 Gemini 4 Hydrogen）/ 配额用尽零感切 LITE_CHAT_MODEL / 月总 450 ⇒ 温和话术（绝不裸 429）
  const _e162Now = new Date();
  const _e162Plans = auth.plans || {};
  const _e162Tier = e162TierOf(_e162Plans, _e162Now);
  const _e162Bundle = Array.isArray(_e162Plans.resonance_bundle_pairs) && _e162Plans.resonance_bundle_pairs.length > 0;
  const _e162SingleSku = _e162Tier !== 'free' ? null
    : (_e162Bundle ? 'resonance_bundle_3' : ((_e162Plans.compatibility_once === true || _e162Plans.wealth_once === true || _e162Plans.resonance_bundle_3 === true) ? 'single_report' : null));
  const _e162Sku = _e162Tier === 'vip_annual' ? 'kindred_vip_annual' : _e162Tier === 'pass_monthly' ? 'kindred_pass_monthly' : _e162SingleSku;
  // 滑动窗口：会员 8 轮 / 单次付费 6 轮（其余沿现行 8 轮零变）
  if (_e162Tier !== 'free' || _e162SingleSku) messages = e162ChatWindow(messages, { tier: _e162Tier, singleSku: _e162SingleSku });
  // 订阅账号活跃设备 ≤2 台（第 3 台 ⇒ 吊销最早会话）
  if (_e162Tier !== 'free' && auth.userId) {
    const _e162Adm = await e162DeviceAdmit(req, auth.userId);
    if (_e162Adm && _e162Adm.revokedSelf) return res.status(401).json({ error: 'Session revoked', code: 'E162_SESSION_REVOKED' });
  }
  // 同账号在途并发 1：前一轮未完 ⇒ 排队等待（≤30s），绝不裸 429
  if (auth.userId) {
    const _e162Prev = _e162ChatInflight.get(auth.userId);
    if (_e162Prev) await Promise.race([_e162Prev, new Promise((r) => setTimeout(r, 30000))]).catch(() => {});
    let _e162RelInflight = () => {};
    const _e162InflightP = new Promise((r) => { _e162RelInflight = r; });
    _e162ChatInflight.set(auth.userId, _e162InflightP);
    res.on('close', () => {
      _e162RelInflight();
      if (_e162ChatInflight.get(auth.userId) === _e162InflightP) _e162ChatInflight.delete(auth.userId);
    });
  }
  // 双层路由判定（账本行读取失败 ⇒ 按空行＝配额内）
  let _e162Route = { tier: 'pro', model: 'pro', reason: 'NO_SKU' };
  let _e162Row = null; // 🛡️ E196：账本行提升到处理器作用域（软顶对账日志读取已用轮数）
  let _e195UiHit = false; // 🛡️ E196：本轮是否命中界面机制 / 公开真值卡（决定是否启用高预算档位）
  if (_e162Sku && auth.userId) {
    // 🛠️ E170.6：账本键随档位——一次性档位走终身固定键（买断不跨月刷新），会员档走自然月键
    // 🛠️ E170.8：一次性档位的对话轮次走独立对话键（once:single / once:bundle3），与报告触顶键分账
    const _e162ChatKey = e162OnceChatKey(_e162Sku) || e162CycleKeys(_e162Sku, _e162Now).monthKey;
    _e162Row = await e162LedgerStore().read(auth.userId, _e162ChatKey).catch(() => null);
    _e162Route = e162ChatRoute({ tier: _e162Tier, singleSku: _e162SingleSku, monthRow: _e162Row, now: _e162Now });
  }
  // 🛠️ E170.8（主公军令 2026-12-15 · B4）：退役旧档（过渡期内仍有权益）⇒ 强制锁死快通道＋账本日限（严禁旗舰深思、不进在售账本）
  const _e162Legacy = auth.legacyOnly === true && !!auth.userId;
  if (_e162Legacy) {
    _e162Route = { tier: 'lite', model: 'lite', reason: 'LEGACY_FAST_LANE' };
    // 账本日限（独立键 legacy-chat:<UTC 日>，不进在售档账本；表缺席 fail-open 零破坏）
    const _e162LgKey = 'legacy-chat:' + _e162Now.toISOString().slice(0, 10);
    const _e162LgRow = await e162LedgerStore().read(auth.userId, _e162LgKey).catch(() => null);
    if (Number((_e162LgRow && _e162LgRow.chat_lite_turns_used) || 0) >= E1708_LEGACY_CHAT_DAILY_CAP) _e162Route = { tier: 'cap', model: null, reason: 'LEGACY_DAILY_CAP' };
  }
  const _e162ProModel = String(process.env.PRO_CHAT_MODEL || 'gemini-4-hydrogen').trim();
  // 🛠️ E170.6（主公军令 2026-12-15）：轻量档缺省模型纠偏——未配 LITE_CHAT_MODEL 时回落快通道 gemini-3.5-flash（关思考），
  //   严禁再回落旗舰 gemini-4-hydrogen（降档只改记账标签却继续烧深思成本）。
  const _e162Mdl = _e162Route.model === 'lite' ? String(process.env.LITE_CHAT_MODEL || 'gemini-3.5-flash').trim() : _e162ProModel;
  if (_e162Route.tier === 'cap') {
    // 🛠️ E170.6：触顶话术三态分流——单次档用尽 / 日限触顶 / 月限触顶（零价格数字、六语真值）
    const _e162CapKey = _e162Route.reason === 'SINGLE_HARD_CAP' ? 'chat_cap_once_exhausted'
      : /DAILY/.test(String(_e162Route.reason)) ? 'chat_cap_daily' : 'chat_cap_monthly';
    const _e162Soft = e162T(_e162CapKey, lang);
    // 🛡️ E196：软顶对账日志——随行输出解析出的档位 / 账号会员档 / 已用与上限（仅计数，零正文），线上秒级对账「为何触顶」
    const _e196Mx = (E162_QUOTA_MATRIX && E162_QUOTA_MATRIX[_e162Sku]) || null;
    const _e196R = _e162Row || {};
    const _e196Used = (Number(_e196R.chat_pro_turns_used) || 0) + (Number(_e196R.chat_lite_turns_used) || 0);
    const _e196Cap = _e196Mx ? (e162OnceChatKey(_e162Sku) ? _e196Mx.chat_pro_turns : (_e196Mx.chat_total || _e196Mx.chat_pro_turns)) : null;
    console.log('[E162] chat soft-cap user=' + String(auth.userId).slice(0, 8) + ' reason=' + _e162Route.reason
      + ' sku=' + (_e162Sku || 'none') + ' tier=' + (_e162Tier || 'none') + ' used=' + _e196Used + ' cap=' + (_e196Cap == null ? 'n/a' : _e196Cap)
      + ' liteUsed=' + (Number(_e196R.chat_lite_turns_used) || 0) + ' dailyUsed=' + (_e196R.daily_date === new Date().toISOString().slice(0, 10) ? (Number(_e196R.daily_chat_pro_used) || 0) : 0));
    res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('X-Accel-Buffering', 'no');
    res.setHeader('X-No-Compression', '1');
    res.setHeader('Connection', 'keep-alive');
    if (res.flushHeaders) res.flushHeaders();
    try {
      res.write(`data: ${JSON.stringify({ delta: _e162Soft })}\n\n`);
      if (typeof res.flush === 'function') res.flush();
      res.write(`data: ${JSON.stringify({ done: true, chars: _e162Soft.length, model: 'quota-soft-cap' })}\n\n`);
      if (typeof res.flush === 'function') res.flush();
    } catch { /* 客户端已断开 */ }
    return res.end();
  }

  // 🆕 E143-刀二（军令 2026-11-17）：星灵封印前置安检——零 Token 正则拦截
  //    企图套取系统提示词的越狱探测指令（多语种句式闭集，宁窄勿宽铁律 19）。
  //    铁律「门控先于 SSE header」：auth/限流/配额门控全部在前，此处命中
  //    即零模型帧注入 SSE 契约（emitDelta 一帧六语挡回语＋done 帧，客户端
  //    零改动——不碰 mode 白名单 fail-closed 与 403/402 门控形制）。
  if (_e143Veil && _e143Veil.interceptAstralProbe(messages[messages.length - 1].content)) {
    const _e143Reject = _e143Veil.astralVeilRejection(lang);
    console.log(`[E143] astral probe blocked ip=${_e143ClientIpOf(req)} lang=${lang}`);
    // SSE 建流（header 组合拳同 V362 形制；门控已全部完成✓）
    res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('X-Accel-Buffering', 'no');
    res.setHeader('X-No-Compression', '1');
    res.setHeader('Connection', 'keep-alive');
    if (res.flushHeaders) res.flushHeaders();
    try {
      res.write(`data: ${JSON.stringify({ delta: _e143Reject })}\n\n`);
      if (typeof res.flush === 'function') res.flush();
      res.write(`data: ${JSON.stringify({ done: true, chars: _e143Reject.length, model: 'astral-veil-guard' })}\n\n`);
      if (typeof res.flush === 'function') res.flush();
    } catch { /* 客户端已断开 */ }
    return res.end();
  }

  // ③ 真值（星历 + 今日运势 + E107 命盘真值层：今日塔罗 + 本命三合局）
  // 🆕 E164 刀二（主公军令 2026-12-07）：IP 地理 × 实时气象 × 常驻地记忆——与星历真值并行解析；
  //    总预算 2500ms（超时/失败 ⇒ null 静默降级，绝不阻塞灵宠回复）。
  const _e164LastUserText = String(messages[messages.length - 1].content || '');
  // 🆕 E164.1：老对话静默回扫窗口（原始入参最近 60 条 user/assistant，仅供记忆补提；LLM 仍只吃末 8 条）
  const _e1641History = (Array.isArray(body.messages) ? body.messages : [])
    .filter((m) => m && (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string' && m.content.trim())
    .slice(-60);
  // 🐾 E171.4（主公军令 2026-12-20）：多轮自驾换线续接——上一条助手消息处于「路书候选待选态」（≥2 候选线路/胶囊）
  //    ∧ 本轮表达换选/否决/追问语义（六语）⇒ 强制延续 roadtrip 意图（路书协议继续注入）；前几轮已推荐线路提取为避重名单（防换一批又推回原路线）
  const _e1714Road = _e1714 ? _e1714.e1714RoadtripContext({ userText: _e164LastUserText, lang, history: _e1641History }) : { continue: false, mode: null, avoid: [] };
  const _e1641GeoSync = _e164 ? _e1641ResolveGeoSync(_e164, auth, _e164LastUserText, lang, _e1641History) : null;
  // 🆕 E167（主公军令 2026-12-11）：出行目标日回看——最近 8 条更早的用户消息（新 → 旧）＋客户端当地日期（缺 ⇒ 服务端 UTC 日）
  const _e167HistUser = _e1641History.filter((m) => m.role === 'user').slice(0, -1).reverse().slice(0, 8).map((m) => m.content);
  const _e167ClientDate = String((body.clientTimeContext && body.clientTimeContext.localISO) || '').slice(0, 10);
  const _e164SenseP = _e164 ? _e164ResolveSense(_e164, req, auth, _e164LastUserText, lang,
    _e164.e164ClassifyIntent(_e164LastUserText, lang, {}) === 'practical_daily' || _e164.e164IsTravelText(_e164LastUserText, lang) || _e1714Road.continue === true, _e1641History, _e1641GeoSync,
    { historyTexts: _e167HistUser, clientDate: _e167ClientDate }) : Promise.resolve(null);
  // 🆕 E167（主公军令 2026-12-11 · 首字提速）：地理生活区解析 / 会话首击节律检索 / 养生·财商引擎加载 与 星历真值、感知 **并行发起**
  //    （原先在真值与感知之后逐个串行 await ⇒ 延迟累加；现统一在此起步，下方原位置只消费结果，异常 ⇒ null 零破坏）
  const _e167GeoZoneP = Promise.resolve().then(() => _e126ResolveGeoZone(req, body)).catch(() => null);
  const _e167LivingP = (body.sessionOpen === true) ? Promise.resolve().then(() => _e129LivingContext(auth)).catch(() => null) : Promise.resolve(null);
  const _e137EngP = Promise.resolve().then(() => _e137WellnessEngine()).catch(() => null);
  const _e139EngP = Promise.resolve().then(() => _e139WealthEngine()).catch(() => null);
  const truth = await resolveFamiliarChatTruth(body, auth, lang);
  let _e164Sense = await Promise.race([_e164SenseP, new Promise((r) => setTimeout(() => r(null), body.ritualProbe === true ? E1651_SENSE_BUDGET_MS : E164_SENSE_BUDGET_MS))]);
  // 🆕 E164.1：网络段（IP/地名转译/气象）超时 ⇒ 以同步段地理态兜底——分支 A 的 stay/home 城市绝不因超时丢失（仅缺实时气象）；
  //    仅 IP 可用的分支 B 超时 ⇒ 退回分支 C 轻问（绝不瞎猜城市）
  if (!_e164Sense && _e1641GeoSync && _e1641GeoSync.eff.branch === 'A') {
    const _g = _e1641GeoSync;
    _e164Sense = { city: _g.eff.city, source: _g.eff.tier, tier: _g.eff.tier, branch: 'A', weather: null, stated: _g.stated, firstIpAnswer: false, geo: _g.geo, eff: _g.eff, ipRaw: '', timedOut: true };
    console.log(`[E164] sense net-timeout ⇒ geo-sync fallback city=${_g.eff.city} source=${_g.eff.tier}`);
  }
  // 🆕 E165（主公军令 2026-12-08）：全球六语节日与太阳回归仪式引擎——
  //    同日冲突优先级：生日 ＞ 语种/国别专属节日 ＞ 跨年/二至日 ＞ SwissEph 满月/新月；国别按 stay＞home＞IP 归属；
  //    开舱探针（body.ritualProbe）：本周期未绽放 ⇒ 注入仪式祝福头生成寄语并标记已绽放；无仪式/已绽放 ⇒ 零模型帧直回。
  const _e165 = await _e165Core();
  let _e165Ritual = null;
  if (_e165) {
    try {
      _e165Ritual = _e165.e165ResolveRitual({
        now: Date.now(), lang, place: _e165PlaceOf(auth.plans, _e164Sense, body),
        birth: auth.userBirthDate || String((body.birth && body.birth.date) || '').slice(0, 10),
      });
    } catch (e165) { _e165Ritual = null; }
  }
  const _e165IsProbe = body.ritualProbe === true;
  const _e165Seen = !!(_e165Ritual && _e165.e165RitualSeen(auth.plans, _e165Ritual.cycleKey));
  if (_e165IsProbe && (!_e165Ritual || _e165Seen)) {
    res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('X-Accel-Buffering', 'no');
    res.setHeader('X-No-Compression', '1'); // 🆕 E167（主公军令 2026-12-11）：流式响应一律绕过 gzip 缓冲压缩（防攒包），与其余四处 SSE 建流同款
    res.setHeader('Connection', 'keep-alive');
    if (res.flushHeaders) res.flushHeaders();
    try { res.write(`data: ${JSON.stringify({ done: true, chars: 0, model: 'ritual-probe', ritual: null })}\n\n`); } catch { /* 客户端已断开 */ }
    return res.end();
  }
  let _e165Bless = false; // 本轮＝仪式祝福生成
  if (_e165Ritual && _e165IsProbe && !_e165Seen) {
    _e165Bless = true;
    // 末条用户消息替换为服务端本地化起势句（不信任客户端文本）
    messages = [...messages.slice(0, -1), { role: 'user', content: _e165.e165RitualCue(lang) }];
    // 🩹 E165.1：去重标记延后到祝福文本真正落地后才写入（模型超时/失败/空回 ⇒ 绝不写入「已触发」，下次开舱可重试）
    console.log(`[E165] ritual bless key=${_e165Ritual.key} cycle=${_e165Ritual.cycleKey} fx=${_e165Ritual.fx} hemi=${_e165Ritual.hemisphere}`);
  }
  // 语义感应（仅当日有仪式且非探针轮）：① 回赠祝福 ⇒ 默契 +15（user_id＋event_key＋year 幂等锁）② 心愿 ⇒ 静默封存进灵宠长期记忆
  let _e165Echo = null;
  let _e165Wish = null;
  if (_e165Ritual && !_e165IsProbe) {
    if (_e165.e165SenseBlessing(_e164LastUserText, lang)) {
      const _c = _e165.e165ClaimEcho(auth.plans, _e165Ritual.cycleKey, Date.now());
      if (_c.award) {
        auth.plans = { ...(auth.plans || {}), companion_ritual: _c.state };
        if (auth.userId) { const _uid = auth.userId; setImmediate(() => { patchWealthPlans(_uid, { companion_ritual: _c.state }).catch(() => { /* fail-soft */ }); }); }
      }
      _e165Echo = { award: _c.award, bonus: _e165.E165_BOND_BONUS, key: _e165Ritual.key };
      console.log(`[E165] blessing echo award=${_c.award} key=${_e165Ritual.key}`);
    }
    const _w = _e165.e165ExtractWish(_e164LastUserText, lang);
    if (_w) {
      const _pr = _e164.lp.e1641ReadProfile(auth.plans);
      const _wishes = (_pr.wishes || []).filter((x) => x.text !== _w).concat([{ text: _w, date: new Date().toISOString().slice(0, 10), ritual: _e165Ritual.key }]).slice(-_e165.E165_WISH_CAP);
      const _np = { ..._pr, wishes: _wishes };
      auth.plans = { ...(auth.plans || {}), companion_profile: _e164.lp.e1641ProfilePayload(_np) };
      if (auth.userId) { const _uid = auth.userId; setImmediate(() => { patchWealthPlans(_uid, { companion_profile: _e164.lp.e1641ProfilePayload(_np) }).catch(() => { /* fail-soft */ }); }); }
      _e165Wish = { stored: true, key: _e165Ritual.key };
      console.log('[E165] wish sealed key=' + _e165Ritual.key);
    }
  }
  if (_e164Sense) console.log(`[E164] sense city=${_e164Sense.city || 'UNKNOWN'} source=${_e164Sense.source || 'none'} branch=${_e164Sense.branch} wx=${!!_e164Sense.weather}`);
  // 🆕 E164.1：记忆块三真源（地理态 / 有效城市裁决 / 活体画像）——感知超时亦由档内真值兜底（此时不查 IP ⇒ 分支 A/C）
  // 🐂 E171.10（主公军令 2026-12-22）：记忆时效全链路封口（全部 fail-soft；核缺席 ⇒ 既有行为零改动）
  //    ① 六语「已返程 / 行程结束」即时清空闸：本轮命中返程语义 ⇒ 云端 companion_geo.stay 置空（感知超时兜底路径同样生效）；
  //    ② 正常对话与开场白共用「近期大事 3 天保鲜闸」：活体画像经 e17110FreshProfile 过滤后再进记忆块——无时间戳旧大事 / 超期大事
  //       0 透传进正常对话提示词（旧档读侧自愈）；返程轮同时剔除画像中的出差/旅居短期事件（当轮及后续轮次不再提及旧出差地）。
  const _e17110Back = !!(_e164 && _e164.g1 && typeof _e164.g1.e17110IsReturn === 'function' && _e164.g1.e17110IsReturn(_e164LastUserText, lang));
  const _e1641GeoRaw = _e164 ? (_e164Sense ? _e164Sense.geo : _e164.g1.e1641ReadGeo(auth.plans)) : null;
  const _e1641GeoNow = (_e17110Back && _e1641GeoRaw && _e1641GeoRaw.stay) ? _e164.g1.e1641ClearStay(_e1641GeoRaw).geo : _e1641GeoRaw;
  const _e1641Eff = !_e164 ? null
    : (_e164Sense && _e1641GeoNow === _e164Sense.geo) ? _e164Sense.eff
      : _e164.g1.e1641EffectiveCity(_e1641GeoNow, Date.now(), '');
  if (_e17110Back && _e1641GeoRaw && _e1641GeoRaw.stay && auth.userId) {
    const _e17110Uid = auth.userId; const _e17110Pg = _e1641GeoNow;
    console.log('[E171.10] return detected ⇒ companion_geo.stay cleared');
    setImmediate(() => { patchWealthPlans(_e17110Uid, { companion_geo: _e164.g1.e1641GeoPayload(_e17110Pg) }).catch(() => { /* fail-soft */ }); });
  }
  if (auth.userId && _e164 && _e164.g1 && typeof _e164.g1.e188HomeDropped === 'function' && _e164.g1.e188HomeDropped(auth.plans) === true) { // 🩹 E188：常驻城脏档（「款慢」类误提）读侧自愈——读档已剔除，此处顺手回写云端清脏
    const _e188Uid = auth.userId; console.log('[E188] invalid home_city dropped ⇒ companion_geo healed');
    setImmediate(() => { patchWealthPlans(_e188Uid, _e164.g1.e188GeoHealPayload(auth.plans)).catch(() => { /* fail-soft */ }); });
  }
  const _e1641ProfileRaw = _e164 ? _e164.lp.e1641ReadProfile(auth.plans) : null;
  const _e17110FreshP = _e164 ? _e164.lp.e17110FreshProfile(_e1641ProfileRaw, Date.now(), undefined, _e17110Back) : { profile: _e1641ProfileRaw, changed: false };
  const _e1641Profile = _e17110FreshP.profile;
  if (_e164 && _e17110FreshP.changed && _e1641Profile && auth.userId) {
    // 读侧自愈：被保鲜闸 / 返程闸剔除的旧大事即刻从云端画像清除（后续画像落盘均以过滤后的 auth.plans 为底）
    const _e17110Pay = _e164.lp.e1641ProfilePayload(_e1641Profile);
    auth.plans = { ...(auth.plans || {}), companion_profile: _e17110Pay };
    const _e17110Uid2 = auth.userId;
    setImmediate(() => { patchWealthPlans(_e17110Uid2, { companion_profile: _e17110Pay }).catch(() => { /* fail-soft */ }); });
  }
  // 🩹 E165.3（主公军令 2026-12-10）：出行/路线推荐仅凭 IP 城市作答 ⇒ 回复必带「网络定位透明提示＋换城入口」（缺失 ⇒ 弃流重试一次）
  const _e1653TravelIp = !!(_e164 && _e164Sense && _e164Sense.tier === 'ip' && _e164.e164IsTravelText(_e164LastUserText, lang));
  const _e1653HasHint = (t) => (_e164 && _e164.g3 ? _e164.g3.e1653HasProxyHint(t, lang) : true);
  const _e1641IpEn = (lang === 'zh' && _e164Sense && _e164Sense.tier === 'ip' && /^[\x00-\x7F]{3,40}$/.test(String(_e164Sense.ipRaw || ''))) ? String(_e164Sense.ipRaw) : '';
  // 🏆 E109-刀一：当次付费报告塔罗优先绑定——合法 reportTarot（服务端查表
  //    fail-closed）作为 prompt 第四层唯一塔罗真值（新盘「恋人」直接贯通）；
  //    缺省/非法 ⇒ 回退 E107 主人本命核（守无报告会话的既有体验）。
  const _e109Tarot = _e109ReportTarot(body.reportTarot);
  // 🏆 E112-刀二：客户端「最近解锁报告」凭证查形状（fail-closed）进 prompt 第五层
  const _e112Report = _e112RecentReport(body.recentReport);
  // 🆕 E118-刀三（主公军令 2026-11-02）：客户端随行「用户姓名/昵称」查形状
  //    （fail-closed——黑名单二次拦截＋控制字符/纯数字熔断）⇒ prompt IDENTITY
  //    PERMANENCE 块唯一真值；坏形状 ⇒ null ⇒ 块不注入（回退今日现行为）。
  const _e1719BodyName = _e118DisplayName(body.displayName);
  // 🐂 E171.9（主公军令 2026-12-22）：云端昵称安全回读——已登录且请求体未带昵称时，独立读
  //    user_profiles.display_name（缺列/异常/空值 ⇒ 空串静默降级，零报错零阻塞）；读出有效值
  //    过同一形状＋占位词闸后，复用既有「主人名字」槽位注入，并随 done 帧回传前端回填本机。
  const _e1719CloudName = (!_e1719BodyName && auth.userId) ? _e118DisplayName(await _e118ReadCloudDisplayName(auth.userId)) : null;
  let _e118Name = _e1719BodyName || _e1719CloudName; // 有效昵称＝请求体昵称 ∪ 云端回读昵称（流中唤名守卫/终帧计数/locale 剔除同用）
  // 🆕 E123-刀四（主公军令 2026-11-04）：客户端随行「罗盘情绪」查形状
  //  （fail-closed——白名单五原型）⇒ prompt【User Emotional Context】块
  //  唯一真值；坏形状 ⇒ null ⇒ 块不注入（回退今日现行为）。
  const _e123Mood = _e123ActiveMood(body.activeMood);
  // 🆕 E149-刀一（主公军令 2026-11-20）：Plutchik 八情绪信号解析（fail-closed）
  //  ⇒ prompt 情绪正向转译块唯一真值；均缺席 ⇒ null ⇒ 块不注入零破坏。
  const _e149EmotionSignal = _e149ResolveEmotionSignal(body, _e123Mood,
    // 🆕 2026-11-23 主公确认锚点「双入口统一接入内核」：自由输入情绪倾诉
    //  （含愤怒/恐惧/排斥/惊讶/期待等全 8 类）窄词典识别兜底——末条 user
    //  文本（≤800 字已截断）作为第三顺位识别源。
    messages.length ? messages[messages.length - 1].content : '');
  // 🆕 E149-刀二（主公军令 2026-11-20）：客户端随行 last_micro_action 查形状
  //  （fail-closed——48h 过期＋followed_up 单次死锁在守卫内）⇒ prompt 回访
  //  上下文块唯一真值；坏形状/超窗/已回访 ⇒ null ⇒ 块不注入零破坏。
  const _e149LastMicro = _e149MicroAction(body.lastMicroAction);
  // 🆕 E142-刀三（军令 2026-11-16）：终端时钟三件套形状守卫（fail-closed）
  //  ⇒ prompt 【CLIENT TIME SYNC】置顶高优块唯一真源；坏形状 ⇒ null
  //  ⇒ 块不注入（回退今日现行为零破坏）。
  const _e142Time = _e142ClientTime(body.clientTimeContext);
  // 🆕 E142.1-刀二（军令 2026-11-17）：唤名日配额服务端权威面 —— 客户端随行
  //  本地计数取 max（双层记账军令口径）；日期键取客户端本地自然日（无三件套
  //  ⇒ 服务端 UTC 日兑底）。配额态注入 prompt IDENTITY 块＋deltaGuard 守卫。
  const _e1421Date = (_e142Time && /^\d{4}-\d{2}-\d{2}/.test(String(_e142Time.localISO || '')))
    ? String(_e142Time.localISO).slice(0, 10) : new Date().toISOString().slice(0, 10);
  const _e1421NameKey = `${auth.userId}|${_e1421Date}`;
  const _e1421LocalCount = (Number.isFinite(Number(body.nameQuotaCount))
    && Number(body.nameQuotaCount) >= 0 && Number(body.nameQuotaCount) <= 99)
    ? Math.floor(Number(body.nameQuotaCount)) : 0;
  const _e1421Used = Math.max(Number(E1421_NAME_CALLS.get(_e1421NameKey) || 0), _e1421LocalCount);
  const _e1421QuotaLeft = Math.max(0, E1421_NAME_LIMIT - _e1421Used);
  // 🏆 E115-FINAL-刀二（主公军令 2026-11-02 午后）：三阶层级解析性别上下文——
  //    第一阶显式 overrides（body.overrides，同性/跨性别预留接口）＞第二阶乾坤造
  //    真值（body.reportBazi，命盘管线性别字段就绪即插）＞第三阶 relation_mode 兜底。
  //    解析终值同时喂 prompt 红线块与输出侧 deltaGuard（fail-closed 坏形状逐层回退）。
  const g115 = _e115ResolveGenderContext(mode, _e115ReportBazi(body.reportBazi), _e115Overrides(body.overrides));
  // 🆕 E126-刀一（主公军令 2026-11-05 晚）：Geo-Locale 解耦——物理生活区三层
  //    解析（cf-ipcountry 标头 ＞ 客户端时区随行 ＞ 不注入回退语言区）。语言轨
  //    （怎么说话）与地理轨（推荐哪里的路/店/品牌/货币）彻底分离：在硅谷的
  //    华人用中文聊天 ⇒ 中文推荐北美实体。fail-closed：白名单外 ⇒ null 零破坏。
  const geoZone = await _e167GeoZoneP; // 🆕 E167 首字提速：此前已并行发起（前身＝同处的串行 geoZone 求值，已退役）
  // 🆕 E147-刀三（军令 2026-11-19）：所在地气候四级无感顺位解析（路由级——
  //    prompt 纪律块＋emitDelta 反季面料拦截＋E146 四维真值喂料三处共用）。
  //    L1 当轮 user 文本城市词典 → L2 cf-ipcountry/x-geo-country 国家码 →
  //    L3 客户端时区 → null（回退现行 geoZone 北半球语义零破坏）。出生地/
  //    现居地彻底解耦：本解析不吃任何 birth 参数（季节判定真源恒为「此刻
  //    所在」）；出生宜昌现居墨尔本 ⇒ L3 命中 Australia/Melbourne ⇒ south
  //    ⇒ E146 季节镜像喂 'AU'——北半球冬大衣被硬锁拦下（军令跨半球用例）。
  let _e147Climate = null;       // 'north'|'south'|'tropical'|null
  let _e147ClimateSource = null; // 'L1-city'|'L2-country'|'L3-timezone'|null
  let _e147ColdClimate = false;  // 寒季面料拦截开关（北/south 冬季 ⇒ true）
  let _e147AgeTier = null;       // 'youth'|'prime'|'mature'|null（出生年推导）
  let _e146GeoFeed = null;       // E146 季节真值喂料（south ⇒ 'AU' 镜像）
  let _e146SeasonFeed = null;    // E146 季节真值喂料（tropical ⇒ 'warm'）
  if (_e147Guard) {
    try {
      const _e147H = (req && req.headers) || {};
      const _e147LastUserRaw = [...messages].reverse().find((m) => m.role === 'user') || null;
      const _e147Loc = _e147Guard.resolveCurrentClimate({
        locationText: _e147LastUserRaw ? String(_e147LastUserRaw.content || '') : null,
        countryHeader: _e147H['cf-ipcountry'] || _e147H['x-geo-country'] || null,
        timezone: (body && typeof body.timezone === 'string') ? body.timezone : null,
      });
      _e147Climate = _e147Loc.climate;
      _e147ClimateSource = _e147Loc.source;
      const _e147Ov = _e147Guard.climateSeasonOverride(_e147Climate);
      _e146GeoFeed = _e147Ov.geoZoneOverride;      // south ⇒ 'AU'
      _e146SeasonFeed = _e147Ov.seasonModeOverride; // tropical ⇒ 'warm'
      // 寒季判定（tropical 恒 false；其余按气候镜像后的季节真值 mode==='cool'）
      if (_e147Climate === 'tropical') {
        _e147ColdClimate = false;
      } else {
        const _e147SeasonTruth = _e146FourFold
          ? _e146FourFold.resolveFourFoldTruth({
            timestamp: Date.now(), geoZone: geoZone || null, natalSigns: [],
          }) : null;
        const _e147SeasonEff = (_e146SeasonFeed
          || (_e147SeasonTruth && _e147SeasonTruth.seasonMode)
          || (_e147Climate === 'south' ? 'cool' : null));
        _e147ColdClimate = _e147SeasonEff === 'cool';
      }
      // 年龄档（出生年推导——body.birth.date 随行；fail-closed 坏年份静默）
      const _e147BirthDate = (body && body.birth && typeof body.birth.date === 'string')
        ? body.birth.date : null;
      const _e147Year = /^\d{4}/.test(_e1421Date) ? Number(_e1421Date.slice(0, 4))
        : new Date().getUTCFullYear();
      _e147AgeTier = _e147Guard.ageTierOf(_e147BirthDate, _e147Year);
    } catch { /* fail-closed 零破坏 */ }
  }
  // 🆕 E137-刀二（主公军令 2026-11-12）：星盘×时令能量处方触发检测——末条
  //    user message 命中 chatQ3 六语钦定文本或养生语义六语白名单（服务端
  //    detectWellnessTrigger 单源）⇒ 引擎按本命元素众数＋南北半球镜像出四维
  //    处方（fail-soft：引擎缺席/异常 ⇒ null ⇒ prompt 块不注入＋meta 帧不带
  //    wellnessRx，现行为零破坏）。零货币符号零促销词铁律由 e137 闸门守备。
  const _e137LastUser = [...messages].reverse().find((m) => m.role === 'user') || null;
  let wellnessRx = null;
  if (_e137LastUser) {
    const _e137Eng = await _e137EngP; // 🆕 E167 首字提速：此前已并行发起
    if (_e137Eng && _e137Eng.detectWellnessTrigger(_e137LastUser.content)) {
      try {
        const _e137Signs = [truth.natal.sun, truth.natal.moon, truth.natal.asc, truth.natal.venus, truth.natal.mars]
          .map((p) => (p && p.sign) || null)
          .filter(Boolean);
        wellnessRx = _e137Eng.resolveAstroSeasonalWellnessRx({
          chartSignature: { dominantElement: _e137Eng.deriveDominantElement(_e137Signs) },
          timestamp: Date.now(),
          geoZone,
          lang,
        });
        console.log(`[E137] wellness rx triggered user=${auth.userId} element=${wellnessRx.dominantElement} hemi=${wellnessRx.hemisphere} mode=${wellnessRx.mode}`);
      } catch (e) {
        console.warn('[E137] wellness rx failed:', e && e.message);
        wellnessRx = null;
      }
    }
  }
  // 🆕 E139-刀二（主公军令 2026-11-15）：星盘财商智库与破财避坑触发链——末条
  //    user message 命中 chatQ1 六语钦定文本或财富语义六语白名单（服务端
  //    detectWealthIntent 单源）⇒ 引擎按出生年五阶定位＋本命元素众数出四维
  //    处方（fail-soft：引擎缺席/异常 ⇒ null ⇒ prompt 块不注入＋meta 帧不带
  //    wealthPrescription，现行为零破坏）。birthData 真值链：body.birth.date
  //    ＞ auth.userBirthDate（YYYY-MM-DD——与 resolveFamiliarChatTruth 同源）。
  //    金融合规红线（零银行品牌/零个股代码/零持牌投顾话术）由 e139 闸门守备。
  let wealthRx = null;
  let wealthBlockText = null;
  if (_e137LastUser) {
    const _e139Eng = await _e139EngP; // 🆕 E167 首字提速：此前已并行发起
    if (_e139Eng && _e139Eng.detectWealthIntent(_e137LastUser.content)) {
      try {
        const _e139Birth = String((body.birth && body.birth.date) || auth.userBirthDate || '').slice(0, 10) || null;
        wealthRx = _e139Eng.computeAstroWealthPrescription({
          birthData: _e139Birth,
          chartSummary: { natal: truth.natal },
          locale: lang,
        });
        wealthBlockText = _e139Eng.buildWealthSystemPromptBlock(wealthRx, lang);
        if (!wealthRx || !wealthRx.ok) { wealthRx = null; wealthBlockText = null; }
        console.log(`[E139] wealth rx triggered user=${auth.userId} stage=${wealthRx ? wealthRx.stageKey : 'n/a'} age=${wealthRx ? wealthRx.age : 'n/a'} element=${wealthRx ? wealthRx.dominantElement : 'n/a'}`);
      } catch (e) {
        console.warn('[E139] wealth rx failed:', e && e.message);
        wealthRx = null;
        wealthBlockText = null;
      }
    }
  }
  // 🆕 E129-刀二（军令 2026-11-09）：会话首击（body.sessionOpen===true 布尔严格
  //    判定）主动节律检索——≤48h 未决事件回溯 ＋ 新月/满月 ±24h 微仪式注入。
  //    非首击/检索失败 ⇒ null ⇒ LIVING_AGENT_CONTEXT 块不注入（零破坏）。
  const livingContext = (body.sessionOpen === true) ? await _e167LivingP : null; // 🆕 E167 首字提速：此前已并行发起（前身＝同处的生活语境串行求值，已退役）
  if (livingContext) {
    console.log(`[E129] 会话首击节律注入 user=${auth.userId} loop=${!!livingContext.loop} lunar=${livingContext.lunar ? livingContext.lunar.eventType : 'none'}`);
  }
  // 🆕 E169（主公军令 2026-12-14）：按需答疑 × 深层共情 × 跨日记忆回声（核缺席 ⇒ 全段零破坏）。
  //    意图识别＝纯同步正则（微秒级，不拖慢首字）；三类提示词块仅在命中轮后缀拼接——普通闲聊零注入。
  //    回声＝活体画像单槽 companion_profile.echo（零 DDL）：脆弱轮捕获倾诉 ⇒ 跨自然日后在合适时机轻提一句回访（当日仅一次；E129 回溯在座则让位）。
  const _e169It = _e169 ? _e169.e169DetectIntents(_e164LastUserText, lang) : { entitlement: false, dualTarot: false, deepEmotion: false };
  const _e169Deep = !!(!_e165Bless && (_e169It.deepEmotion || _e123Mood === 'melancholy'));
  const _e169Persist = (echo) => {
    if (!_e164 || !auth.userId) return;
    const _pay = _e164.lp.e1641ProfilePayload({ ..._e1641Profile, echo });
    auth.plans = { ...(auth.plans || {}), companion_profile: _pay };
    const _uid = auth.userId;
    setImmediate(() => { patchWealthPlans(_uid, { companion_profile: _pay }).catch(() => { /* fail-soft */ }); });
  };
  let _e169EchoDays = 0;
  if (_e169 && !_e169Deep && !_e165Bless && !_e165IsProbe) {
    const _r = _e169.e169EchoDecision(_e1641Profile ? _e1641Profile.echo : null, {
      todayISO: _e1421Date, sessionOpen: body.sessionOpen === true,
      lightTurn: !_e169It.entitlement && !_e169It.dualTarot,
      loopActive: !!(livingContext && livingContext.loop),
    });
    if (_r.fire && auth.userId) {
      _e169Persist(_e169.e169MarkEchoAsked(_r.echo, _e1421Date));
      _e169EchoDays = _r.ageDays;
      console.log(`[E169] echo follow-up ageDays=${_r.ageDays} user=${String(auth.userId).slice(0, 8)}`);
    }
  }
  if (_e169 && _e169Deep && auth.userId && !_e165IsProbe) {
    const _next = _e169.e169CaptureEcho(_e1641Profile ? _e1641Profile.echo : null, _e164LastUserText, _e1421Date, _e149EmotionSignal, Date.now());
    if (_next && (!_e1641Profile || !_e1641Profile.echo || _next.text !== _e1641Profile.echo.text)) _e169Persist(_next);
  }
  // 🆕 E163-刀二：REALTIME_CONTEXT_LOCK——前端透传四件套（clientLocalISO 到分钟/
  //    clientTimeZone/dayOfWeek/currentCity）优先，回退 E142 三件套；不吃任何 birth 参数。
  //    刀七：STRICT_LOCALE_LOCK 头部块（首尾双注入之首）。
  const _e163Rt = _e163 ? _e163.e163ResolveRealtime(body, _e142Time) : null;
  if (_e163Rt && _e163Rt.city && _e164 && _e164.g1 && typeof _e164.g1.isValidGeoCity === 'function' && !_e164.g1.isValidGeoCity(_e163Rt.city)) _e163Rt.city = ''; // 🩹 E188：终端回传 currentCity 过地名合法性闸（脏值「款慢」⇒ 按未知城市处理，绝不拼入「当前城市：」）
  const _e163LastUserText = String((_e137LastUser && _e137LastUser.content) || '');
  const _e163TravelAsk = (_e163 ? _e163.detectTravelAsk(_e163LastUserText, lang) : false) || _e1714Road.continue === true; // 🐾 E171.4：换线续接轮同按出行轮处理
  const _e163CityKnown = !!((_e163Rt && typeof _e163Rt.city === 'string' && _e163Rt.city) || (_e164Sense && _e164Sense.city)); // 🔴 后继化（E164 刀二）：感知城市（亲口告知/已存/IP）并入已知判据
  // 🩺 E171（主公军令 2026-12-15）：感知与时间锁四合一——实时上下文锁（E163）＋终端时钟同步（E142）＋语种锁头（E163 刀七）＋今日锚点（E165）
  //    合并为一个紧凑块（原 ≈720 Token ⇒ ≤220）；今日锚点原串逐字保留（唯一调用点）。语种锁尾锚（E163 刀七尾注入）维持原位。
  const _e165Anchor = _e165 ? _e165.e165TodayAnchor(lang, _e165Ritual, Date.now(), _e165PlaceOf(auth.plans, _e164Sense, body)) : ''; // 🩹 E165.3：当地日按归属地时区（旧取服务器时区 ⇒ UTC 跨日偏移）
  const _e163RealtimeLock = e171BuildSpaceLock(lang, {
    rt: _e163Rt, geoZone, anchor: _e165Anchor,
    seasonLabel: (_e163 && _e163Rt) ? _e163.e163SeasonLabel(_e163Rt, lang) : '',
  });
  const _e163LocaleHead = ''; // 🩺 E171：语种锁头已并入四合一感知锁（尾锚仍在尾部注入）
  // 🩺 E171：按意图门控——生活方式缪斯 / 路书协议 / 天气长块 / 每日工艺 / 情绪共情核心 仅对应意图轮注入；日常闲聊轮零注入
  const _e171Blocks = e171DetectBlocks(_e163LastUserText, lang, {
    intent: _e164 ? _e164.e164ClassifyIntent(_e163LastUserText, lang, { activeMood: _e123Mood }) : null,
    activeMood: _e123Mood, emotionSignal: _e149EmotionSignal, deepEmotion: _e169Deep,
    dualTarot: !!(_e169It && _e169It.dualTarot), travelAsk: _e163TravelAsk,
    travelText: _e164 ? _e164.e164IsTravelText(_e163LastUserText, lang) : false,
    dailyCalibration: !!(_e164 && _e164.e167 && _e164.e167.e167IsDailyCalibration(_e163LastUserText)),
    roadtripContinue: _e1714Road.continue === true, // 🐾 E171.4：多轮换线续接 ⇒ 强制 travel
  });
  const _e171VoiceCard = _e164 ? e171BuildVoiceCard(lang, mode, _e164.wp.e1641Pack(lang)) : ''; // E164.1 角色四维声纹卡（瘦身后随总纲注入）
  if (_e171Blocks.travel || _e171Blocks.lifestyle || _e171Blocks.emotion || _e171Blocks.tarot) console.log(`[E171] on-demand blocks travel=${_e171Blocks.travel} lifestyle=${_e171Blocks.lifestyle} weather=${_e171Blocks.weather} craft=${_e171Blocks.dailyCraft} emotion=${_e171Blocks.emotion} tarot=${_e171Blocks.tarot}`);
  if (_e163Rt) console.log(`[E163] realtime lock lang=${lang} tz=${_e163Rt.timezone} local=${_e163Rt.localISO} city=${_e163Rt.city || 'UNKNOWN'} travel=${_e163TravelAsk}`);
  const systemText = buildFamiliarChatSystemPrompt({
    ip, name, lang, mode, natal: truth.natal, fortune: truth.fortune,
    tarot: _e109Tarot || truth.tarot, dailyTarot: _e109Tarot ? truth.tarot : null, trine: truth.trine, // 🆕 E167：报告底牌 × 流日牌双层叙事
    recentReport: _e112Report,
    genderCtx: g115,
    displayName: _e118Name,
    activeMood: _e123Mood,
    geoZone,
    livingContext,
    wellnessRx,
    wealthBlockText,
    clientTime: _e142Time,
    // 🆕 E142.1-刀二：唤名日配额服务端权威计数注入 prompt（IDENTITY 块配额行）
    nameQuotaUsed: _e1421Used,
    // 🆕 E149-刀一：Plutchik 情绪信号（8 键白名单解析终值；null ⇒ 块不注入）
    emotionSignal: _e149EmotionSignal,
    // 🆕 E149-刀二：L1 行动回访标记（形状/48h/死锁已守卫；null ⇒ 块不注入）
    lastMicroAction: _e149LastMicro,
    // 🆕 E163-刀二/七：置顶双锁（字符串在场才注入）
    realtimeLock: _e163RealtimeLock || undefined,
    localeLockHead: _e163LocaleHead || undefined,
    // 🩺 E171：按意图门控开关（e171）＋角色声纹卡（voiceCard）
    voiceCard: _e171VoiceCard,
    e171: _e171Blocks,
  })
    // 🩺 E171（主公军令 2026-12-15）：E143「ASTRAL PERSONA TONE」星灵封印戒律已并入常驻总纲（personaVoice「口吻与优先级」块，字面保留）⇒ 不再单独后缀注入。
    // 🆕 E144-刀一（军令 2026-11-18）：星灵短句留白/嘴替戒律块——路由内后缀
    //    拼接（E143 同形制：不碰 buildFamiliarChatSystemPrompt 函数签名，
    //    e115 S11/e129-03 后继化锚零破坏）。末条 user message 命中嘴替意图
    //    （纯核 detectReplyProxyIntent 六语关键词网）⇒ 三档嘴替铁律块；
    //    否则呼吸留白铁律块。核缺席/异常 ⇒ 两块俱不注入（零破坏）。
    + (function () {
        if (!_e144Rhythm) return '';
        try {
          const _e144LastUser = _e137LastUser && String(_e137LastUser.content || '');
          if (_e144LastUser && _e144Rhythm.detectReplyProxyIntent(_e144LastUser)) {
            console.log(`[E144] reply proxy prompt block lang=${lang}`);
            return '\n\n' + _e144Rhythm.buildAstralReplyProxyPromptBlock(lang);
          }
          // 🩺 E171：常规留白戒律（60–80 字固定两段）与输出铁律「2–4 句 60–140 字」互相打架 ⇒ 篇幅规则归一（单一铁律在总纲），本块不再注入
          return '';
        } catch {
          return '';
        }
      })()
    // 🆕 E145-刀二（军令 2026-11-19）：智慧吃喝穿搭推荐纪律块——路由内后缀
    //    拼接（E143/E144 同形制：不碰 buildFamiliarChatSystemPrompt 函数签名，
    //    e115 S11/e129-03 后继化锚零破坏）。末条 user 命中克制触发意图网
    //    （outfit/food/social/mood）⇒ 触发形态（日主锚定真值＋场景解释律＋
    //    时段匹配真值）；未命中 ⇒ 静默形态（纯克制铁令——根治「每句硬塞
    //    吃喝穿搭」复读机病灶）。日/时真源＝客户端时钟三件套（E142 localISO
    //    ⇒ dateISO/hour）；核缺席/异常 ⇒ 块不注入（零破坏）。
    //    🆕 E146（军令 2026-11-19）：四维校准块在座 ⇒ 本块让位跳过（E146 为
    //    其四维超集——时令×星盘×情绪场景×时段，防双块真值重复注入）；
    //    E146 核缺席 ⇒ 本块兜底（fail-soft 链式降级）。
    + (function () {
        if (_e146FourFold) return '';
        if (!_e145SmartRec) return '';
        try {
          const _e145LastUser = _e137LastUser && String(_e137LastUser.content || '');
          const _e145Intent = _e145LastUser
            ? _e145SmartRec.detectSmartRecIntent(_e145LastUser, lang) : null;
          if (_e145Intent) console.log(`[E145] smart rec prompt block intent=${_e145Intent} lang=${lang}`);
          const _e145ISO = (_e142Time && String(_e142Time.localISO || '')) || '';
          const _e145Hour = (_e163Rt && Number.isFinite(Number(_e163Rt.hour))) ? Number(_e163Rt.hour) // 🩹 E188：客户端本地小时优先（实时锁 → E142）；缺失 ⇒ null 跳过时段分档，严禁回落服务器 UTC 伪造深夜
            : ((/T(\d{2}):/.test(_e145ISO) && Number(_e145ISO.match(/T(\d{2}):/)[1]) >= 0) ? Number(_e145ISO.match(/T(\d{2}):/)[1]) : null);
          if (_e145Hour === null) return '';
          return '\n\n' + _e145SmartRec.buildSmartRecPromptBlock(lang, {
            dateISO: _e1421Date, hour: _e145Hour, intent: _e145Intent,
            // 日首破冰（军令触发面①：quota.used===1 ⇒ 本条为当日首条）
            dayFirst: Number(quota && quota.used) === 1,
          });
        } catch {
          return '';
        }
      })()
    // 🆕 E145-刀三（军令 2026-11-19）：破财守门人纪律块——路由内后缀拼接
    //    （E143/E144/E145-刀二同形制零锚破坏）。末条 user 命中财富决策触发
    //    网（大额消费/投资/合伙/签约/冲动剁手）⇒ 三步守财提醒块（天时/识
    //    人/拦冲动＋双红线零合同零法律）；未命中 ⇒ 零注入（静默）。
    + (function () {
        if (!_e145Gatekeeper) return '';
        try {
          const _e145GkUser = _e137LastUser && String(_e137LastUser.content || '');
          if (_e145GkUser && _e145Gatekeeper.detectGatekeeperTrigger(_e145GkUser, lang)) {
            console.log(`[E145] gatekeeper prompt block lang=${lang}`);
            return '\n\n' + _e145Gatekeeper.buildGatekeeperPromptBlock(lang);
          }
          return '';
        } catch {
          return '';
        }
      })()
    // 🆕 E146（军令 2026-11-19）：四维校准吃喝穿搭推荐纪律块——路由内后缀
    //    拼接（E143/E144/E145 同形制零锚破坏）。四维顺位＝①即时时令季节
    //    （E137 真源 resolveFourFoldTruth：北/南半球镜像）→②真实星盘（natal
    //    五星英文星座名→元素众数＋月亮单元素）→③情绪/场景（E145 意图网
    //    单一真源）→④时段（军令四档 06-10:59/11-16:59/17-23:59/00-05:59）。
    //    单次聚焦（吃喝或穿搭二选一）＋触发面四情形（日首破冰/胶囊/主动
    //    意图/情绪波动）＋静默形态（默认零推荐）。本块在座 ⇒ E145-刀二块
    //    让位（防双块真值重复）；E146 核缺席 ⇒ E145 块兜底（fail-soft 链式
    //    降级）。日/时真源＝E142 客户端时钟三件套（localISO ⇒ hour）＋
    //    _e1421Date（dateISO）。
    + (function () {
        if (!_e146FourFold) return '';
        try {
          const _e146LastUser = _e137LastUser && String(_e137LastUser.content || '');
          const _e146Intent = _e146LastUser
            ? _e146FourFold.detectFourFoldIntent(_e146LastUser, lang) : null;
          // 🩺 E171：四维校准块仅在「命中吃喝/穿搭意图 且 本轮为生活方式意图轮」注入；日首破冰/纯闲聊不再注入（克制铁令已在总纲）
          if (!_e146Intent || !_e171Blocks.lifestyle) return '';
          const _e146ISO = (_e142Time && String(_e142Time.localISO || '')) || '';
          const _e146Hour = (_e163Rt && Number.isFinite(Number(_e163Rt.hour))) ? Number(_e163Rt.hour) // 🩹 E188：同 E145——客户端本地小时优先；缺失 ⇒ null 跳过时段分档，严禁回落服务器 UTC
            : ((/T(\d{2}):/.test(_e146ISO) && Number(_e146ISO.match(/T(\d{2}):/)[1]) >= 0) ? Number(_e146ISO.match(/T(\d{2}):/)[1]) : null);
          if (_e146Hour === null) return '';
          const _e146Signs = [truth.natal && truth.natal.sun, truth.natal && truth.natal.moon,
            truth.natal && truth.natal.asc, truth.natal && truth.natal.venus, truth.natal && truth.natal.mars]
            .map((p) => (p && p.sign) || null).filter(Boolean);
          const _e146Truth = _e146FourFold.resolveFourFoldTruth({
            timestamp: Date.now(),
            // 🆕 E147-刀三喴料：所在地气候 south ⇒ 'AU' 镜像（跨半球防误判）；
            //    tropical ⇒ seasonFeed 'warm'（常夏湿热）；其余沿用现行 geoZone
            geoZone: _e146GeoFeed || geoZone || null,
            natalSigns: _e146Signs,
            moonSign: (truth.natal && truth.natal.moon && truth.natal.moon.sign) || null,
          });
          if (_e146Intent || Number(quota && quota.used) === 1) {
            console.log(`[E146] four-fold rec prompt block intent=${_e146Intent || 'dayFirst'} lang=${lang} slot=${_e146FourFold.fourFoldSlotOf(_e146Hour)} season=${_e146Truth.seasonMode} el=${_e146Truth.natalElement}`);
          }
          return '\n\n' + _e146FourFold.buildFourFoldPromptBlock(lang, {
            dateISO: _e1421Date, hour: _e146Hour, intent: _e146Intent,
            dayFirst: Number(quota && quota.used) === 1,
            // 🆕 E147-刀三喴料：tropical ⇒ 'warm' 常夏清润（季节真值随所在地）
            seasonMode: _e146SeasonFeed || _e146Truth.seasonMode,
            natalElement: _e146Truth.natalElement,
            moonElement: _e146Truth.moonElement,
          });
        } catch {
          return '';
        }
      })()
    // 🆕 E147（军令 2026-11-19）：餐饮零地名＋着装三维硬锁纪律块——E146 块
    //    后并列挂载（路由内后缀拼接零锚破坏）。focus 复算（E146 纯函数单一
    //    真源 detectFourFoldIntent/resolveRecFocus）⇒ food 形态注入零地名铁令
    //    ／outfit 形态注入三维硬锁（所在地气候真值行＋年龄档锚＋反季面料黑
    //    名单）；E146 未触发 ⇒ 本块同步静默零注入（fail-closed）。气候/年龄
    //    真值＝路由级 _e147Climate/_e147AgeTier（四级顺位解析单一真源）。
    + (function () {
        if (!_e147Guard || !_e146FourFold) return '';
        try {
          const _e147LastUser = _e137LastUser && String(_e137LastUser.content || '');
          const _e147Intent = _e147LastUser
            ? _e146FourFold.detectFourFoldIntent(_e147LastUser, lang) : null;
          const _e147Focus = _e146FourFold.resolveRecFocus(
            _e147Intent, Number(quota && quota.used) === 1);
          if (!_e147Focus || !_e171Blocks.lifestyle) return ''; // 🩺 E171：与四维校准块同门控
          console.log(`[E147] guard prompt block focus=${_e147Focus} climate=${_e147Climate || 'default'} source=${_e147ClimateSource || 'none'} age=${_e147AgeTier || 'none'} cold=${_e147ColdClimate}`);
          const _e147Block = _e147Guard.buildE147GuardBlock(lang, {
            focus: _e147Focus, climate: _e147Climate, ageTier: _e147AgeTier,
          });
          return _e147Block ? '\n\n' + _e147Block : '';
        } catch {
          return '';
        }
      })()
    // 🆕 E163 刀三/四/七（军令 2026-12-04）：路由内后缀拼接（E143/E144 同形制——
    //    不碰构造器签名锚）。对话质感块恒注入（按需推荐/先逻辑后星象/封杀套话/
    //    体面纠错/呼吸感/人格基调）；出行三要素逻辑锁仅末条 user 命中出行意图时注入；
    //    STRICT_LOCALE_LOCK 尾部恒注入（首尾双注入之尾）。
    + (function () {
        if (!_e163) return '';
        try {
          if (_e163TravelAsk) console.log(`[E163] travel logic lock lang=${lang} cityKnown=${_e163CityKnown}`);
          // 🩺 E171：E163「对话质感」块（≈550 Token，与总纲重复且自称「优先级高于下文一切」）已并入常驻总纲单一真源 ⇒ 不再注入
          return (_e163TravelAsk ? '\n\n' + _e163.buildTravelLogicLock(lang, _e163CityKnown) : '')
            + ((_e171Blocks.lifestyle || _e171Blocks.travel) ? '\n\n' + e171BuildSeasonPlaceLock(lang, {
              seasonLabel: _e163Rt ? _e163.e163SeasonLabel(_e163Rt, lang) : '',
              season: (_e163Rt && _e163Rt.season && _e163Rt.season.season) || null,
              cityKnown: _e163CityKnown,
            }) : '')
            + '\n\n' + _e163.buildStrictLocaleLockTail(lang);
        } catch (e163) {
          console.warn('[E163] suffix block failed:', e163 && e163.message);
          return '';
        }
      })()
    // 🆕 E164（主公军令 2026-12-07）：实时环境感知块 ＋ 回复尾协议块 ＋ 日常高频心法块
    //    （＋当地 23:00–05:59 深夜低噪块）——路由内后缀拼接（E143/E144/E163 同形制零锚破坏；
    //    Gemini 主通道与 DeepSeek 兜底共用同一 systemText ⇒ 双轨一致；核缺席 ⇒ 零注入）。
    + (function () {
        if (!_e164) return '';
        try {
          const _e164Env = _e164.wxp.buildWeatherBlock(lang, {
            city: _e164Sense ? _e164Sense.city : '',
            source: _e164Sense ? _e164Sense.source : null,
            localHM: _e163Rt ? _e163Rt.hm : '',
            weather: _e164Sense ? _e164Sense.weather : null,
            advice: _e164Sense ? _e164.city.e164CareAdvice(_e164Sense.weather, lang,
              (_e163Rt && _e163Rt.season && typeof _e163Rt.season.phase === 'number') ? _e163Rt.season.phase : null) : [],
            firstIpAnswer: _e164Sense ? _e164Sense.firstIpAnswer : false,
            travel: _e1653TravelIp, // 🩹 E165.3
            // 🩹 E165.2：近 3 轮提过穿搭/配色 ⇒ 本轮提示词禁重复（根治「同一件外套连推三轮」）
            recentStyle: _e164.wxp.e164RecentStyleMentions(messages, lang),
            // 🆕 E167（主公军令 2026-12-11）：目的地目标日预报（出行时间 × 目的地已锁定）⇒ 预报摘要顶替「实时天气」行＋作答铁令
            forecastSummary: (_e164.e167 && _e164Sense && _e164Sense.forecast && _e164Sense.weather)
              ? _e164.e167.e167ForecastSummaries(lang, [{ dateISO: _e164Sense.forecast.dateISO, w: _e164Sense.weather }].concat(
                (_e164Sense.weather2 && _e164Sense.forecast.dateISO2) ? [{ dateISO: _e164Sense.forecast.dateISO2, w: _e164Sense.weather2 }] : [])) : '',
            forecastLine: (_e164.e167 && _e164Sense && _e164Sense.forecast && _e164Sense.weather) ? _e164.e167.e167ForecastLine(lang, { city: _e164Sense.city, dateISO: _e164Sense.forecast.dateISO, dateISO2: _e164Sense.forecast.dateISO2 }) : '',
          });
          const _e164Late = !!(_e163Rt && (_e163Rt.hour >= 23 || _e163Rt.hour < 6));
          // 🩺 E171（主公军令 2026-12-15）：按意图门控——天气长块仅天气/出行/穿搭轮；路书回复协议仅出行轮；每日工艺仅校准/仪式/实用问答轮。
          //    日常闲聊轮只补一行体感（城市＋天气摘要，替代冗长天气长块）；深夜低噪块维持原位。
          const _e171WxLine = _e171Blocks.weather ? _e164Env : e171BuildWeatherLine(lang, { city: _e164Sense ? _e164Sense.city : '', weather: _e164Sense ? _e164Sense.weather : null });
          return (_e171WxLine ? '\n\n' + _e171WxLine : '')
            + (_e171Blocks.travel ? '\n\n' + _e164.pb.buildProtocolBlock(lang)
              + (_e1714 ? '\n' + _e1714.e1714BuildRouteTagLine(lang) : '') // 🐾 E171.4：线路标签行（每轮候选线路均输出 KS_ROUTES，防多轮格式漂移；仅出行轮）
              + (_e1714Road.continue ? '\n\n' + _e1714.e1714BuildRoadtripContinuationBlock(lang, { avoid: _e1714Road.avoid, mode: _e1714Road.mode }) : '') : '') // 🐾 E171.4：换线/追问续接块 ＋ 避重名单（仅续接轮）
            + ((_e1714 && _e171Blocks.styleAsk) ? '\n\n' + _e1714.e1714BuildStyleProtocolBlock(lang, { seasonLabel: _e163Rt ? _e163.e163SeasonLabel(_e163Rt, lang) : '' }) : '') // 🐾 E171.4：穿搭同源 KS_STYLE 协议（仅穿搭意图轮）
            + (_e171Blocks.dailyCraft ? '\n\n' + _e164.pb.buildDailyCraftBlock(lang) : '')
            + (_e164Late ? '\n\n' + _e164.pb.buildLowNoiseBlock(lang) : '');
        } catch (e164) {
          console.warn('[E164] suffix block failed:', e164 && e164.message);
          return '';
        }
      })()
    // 🆕 E167（主公军令 2026-12-11）：「今日坐标与心境校准」首句锚定块——仅胶囊命中轮注入（路由内后缀拼接同形制；核缺席 ⇒ 零注入）
    + (function () {
        if (!_e164 || !_e164.e167) return '';
        try {
          if (!_e164.e167.e167IsDailyCalibration(_e164LastUserText)) return '';
          return '\n\n' + _e164.e167.e167DailyCardBlock(lang, {
            dateISO: _e1421Date,
            card: (truth && truth.tarot && truth.tarot.name) || '',
            upright: truth && truth.tarot ? !truth.tarot.reversed : null,
            baseCard: (_e109Tarot && _e109Tarot.name) || '',
            baseUpright: _e109Tarot ? !_e109Tarot.reversed : null,
          });
        } catch (e167) {
          console.warn('[E167] daily card block failed:', e167 && e167.message);
          return '';
        }
      })()
    // 🆕 E169（主公军令 2026-12-14）：按需答疑块——权益答疑 / 双塔罗归属 仅命中轮注入；深层共情档 仅情绪脆弱轮注入（核缺席 ⇒ 零注入）
    + (function () {
        if (!_e169) return '';
        const _b = [];
        // 🐂 E178：售后求助（退款/重复扣款/取消续费/付完没解锁）不得被纯「档位权益说明」覆盖 ⇒
        //    companion/ 消费侧条件兜底（e169CompanionAnswer.mjs 在 web/src/lib/ 下，本役零改动）。
        //    其末行客服尾缀黑名单含泰语 โปรดติดต่อ，会压掉售后联系措辞 ⇒ 本轮跳过权益块，
        //    由 E178 合规常驻块统一给订阅管理 / Stripe Customer Portal / support@ 指引。
        if (_e169It.entitlement && !e178SupportIntent(_e164LastUserText, lang)) { console.log(`[E169] entitlement block lang=${lang}`); _b.push(_e169.e169BuildEntitlementBlock(lang, { currentTier: (typeof _e162Sku === 'string' && _e162Sku) ? _e162Sku : 'free' })); } // 🛡️ E195-B：透传账号真实档位（未登录 / 无有效订阅 ⇒ free）
        else if (_e169It.entitlement) { console.log(`[E178] passive support turn lang=${lang} ⇒ skip entitlement block`); }
        if (_e169It.dualTarot) { console.log(`[E169] dual-tarot block lang=${lang}`); _b.push(_e169.e169BuildDualTarotBlock(lang)); }
        // 🧭 E195-B：界面机制与公开产品真值卡——仅关键词命中轮注入，未命中 ''（0 字节）；与权益块互斥于各自关键词，售后轮不受影响
        if (typeof e195BuildUiTruthBlock === 'function') { const _e195Ui = e195BuildUiTruthBlock(_e164LastUserText, lang); if (_e195Ui) { console.log(`[E195-B] ui/public truth block lang=${lang}`); _b.push(_e195Ui); _e195UiHit = true; } } // 🛡️ E196：命中标记 ⇒ 本轮启用高预算档位
        if (_e169Deep) { console.log(`[E169] deep empathy block lang=${lang} echo=${_e169EchoDays}`); _b.push(buildE169DeepEmpathyBlock(_e169, lang, (truth.natal && truth.natal.moon && truth.natal.moon.sign) || '', _e169EchoDays)); }
        else if (_e169EchoDays) { _b.push(_e169.e169BuildEchoLine(lang, _e169EchoDays)); } // 非脆弱轮：仅一行轻回访
        return _b.length ? '\n\n' + _b.join('\n\n') : '';
      })()
  // 🆕 E164.1（主公军令 2026-12-07 定稿）：SOUL OS 睿智内核 × 角色四维声纹卡 × 活体记忆——物理置顶
  //    （权重：① 底色＋角色 ＞ ② 记忆 ＞ ③ 环境/星象 ＞ ④ 工具规则；Gemini 主通道与 DeepSeek 兜底共用同一文本）。
  const _e1641Head = _e164 ? (function () {
    try {
      const _w = _e164.wp;
      // 🩺 E171：E164.1「睿智内核」长头（≈500 Token）已并入常驻总纲；角色四维声纹卡经 voiceCard 注入 personaVoice ⇒ 此处只保留活体记忆块
      // 🐂 E177 阶段三：活体记忆注入隔离边界——仅给记忆段加清晰头标，零改 web/src 表结构、零增 Supabase 查询。
      //    头标明示「过往历史记忆背景 ≠ 本轮在场人物/正在发生之事」，带时间标签的旧事按过去理解，杜绝无主语串戏。
      const _e177MemRaw = _w.buildMemoryBlock(lang, {
        geo: _e1641GeoNow, eff: _e1641Eff, profile: _e1641Profile, now: Date.now(),
        ipRaw: _e164Sense ? _e164Sense.ipRaw : '',
        toneBand: _e164.lp.e1641ToneBand(_e1641Profile && _e1641Profile.tone),
      });
      return e177WrapMemory(_e177MemRaw, lang);
    } catch (e1641) {
      console.warn('[E164.1] head block failed:', e1641 && e1641.message);
      return '';
    }
  })() : '';
  const systemTextOut = _e1641Head ? `${_e1641Head}\n\n${systemText}` : systemText;
  // 🆕 E165：仪式祝福头（置于睿智内核之后、基础人设之前）／回礼·心愿回应纪律（后缀）——Gemini 主链与 DeepSeek 兜底共用同一文本
  let _e165System = systemTextOut;
  try {
    if (_e165 && _e165Ritual && _e165Bless) {
      // 🐂 E171.5（主公军令 2026-12-21）：开场白独立组装路径——① 太阳星座仅在太阳回归日作锚点（其余仪式不再把星座拼进祝福）；
      //    ② 记忆块只带「3 天内带时间戳」的短期事件（陈年出差/旅行等一律剔除）；③ 注入开场白纪律块（单锚点＞时段套话禁令＞地点不自相矛盾）；
      //    ④ 祝福轮改用「精简总纲」（无常驻运势/牌面/报告/处方等块，仅人设＋声纹律＋输出铁律）——常驻总纲 personaVoice 零改动（E171 预算不回弹）。
      const _sun = (_e165Ritual.key === 'solar_return' && truth && truth.natal && truth.natal.sun && truth.natal.sun.sign) ? String(truth.natal.sun.sign) : '';
      const _e1715Fresh = (_e1715 && _e1641Profile) ? _e1715.e1715FreshEvents(_e1641Profile, Date.now()) : [];
      const _e1715Daypart = _e1715 ? _e1715.e1715DaypartOfLocalISO(_e142Time && _e142Time.localISO, undefined) : 'day';
      const _e1715Home = _e1641GeoNow && typeof _e1641GeoNow.home_city === 'string' ? _e1641GeoNow.home_city : '';
      const _e1715OpenerBlock = _e1715 ? _e1715.e1715BuildOpenerBlock(lang, { daypart: _e1715Daypart, mood: _e123Mood, freshEvents: _e1715Fresh, ritualName: _e165Ritual.name, homeCity: _e1715Home }) : '';
      const _e1715OpenerHead = e177WrapMemory((_e164 && _e1715 && _e1641Profile) ? (function () {
        try {
          const _w = _e164.wp;
          return _w.buildMemoryBlock(lang, {
            geo: _e1641GeoNow, eff: _e1641Eff, profile: _e1715.e1715OpenerProfile(_e1641Profile, Date.now()), now: Date.now(),
            ipRaw: String((_e164Sense && _e164Sense.ipRaw) || ''),
            toneBand: _e164.lp.e1641ToneBand(_e1641Profile && _e1641Profile.tone),
          });
        } catch (e1715) { return _e1641Head; }
      })() : _e1641Head, lang);
      let _e1715Base = systemText; // 精简总纲：祝福轮不需要运势/牌面/报告/处方/节律等对话块（构建失败 ⇒ 回退完整总纲，零破坏）
      if (_e1715) {
        try {
          _e1715Base = buildFamiliarChatSystemPrompt({
            ip, name, lang, mode, natal: (truth && truth.natal) || {}, fortune: undefined, tarot: undefined, dailyTarot: null, trine: undefined, recentReport: undefined,
            genderCtx: undefined, displayName: _e118Name, activeMood: _e123Mood, geoZone: undefined, livingContext: null, wellnessRx: null, wealthBlockText: '',
            clientTime: _e142Time, nameQuotaUsed: _e1421Used, emotionSignal: null, lastMicroAction: null,
            realtimeLock: _e163RealtimeLock || undefined, localeLockHead: undefined, voiceCard: _e171VoiceCard,
            e171: { travel: false, lifestyle: false, weather: false, dailyCraft: false, emotion: false, tarot: false, deepEmotion: false, styleAsk: false },
          });
        } catch (e1715b) { _e1715Base = systemText; }
      }
      console.log(`[E171.5] opener path daypart=${_e1715Daypart} freshEvents=${_e1715Fresh.length} sun=${_sun ? 'solar_return' : 'off'} base=${_e1715Base === systemText ? 'full' : 'slim'}`);
      _e165System = `${_e1715OpenerHead}\n\n${_e165.e165RitualHead(lang, _e165Ritual, { sun: _sun })}\n\n${_e1715OpenerBlock ? _e1715OpenerBlock + '\n\n' : ''}${_e1715Base}`;
    } else if (_e165 && !_e165IsProbe) {
      const _e165Sfx = (_e165Echo || _e165Wish) ? _e165.e165TurnSuffix(lang, { echo: !!_e165Echo, wish: _e165Wish ? _e165.e165ExtractWish(_e164LastUserText, lang) : '' }) : '';
      // 🩹 E165.2（主公军令 2026-12-09）：常规对话同步注入 1 行「今日时间锚点」（当日节日/月相）——
      //    用户主动问「今天是什么节日 / 今晚月相」时对答如流，不再只靠开舱探针
      // 🩺 E171：今日锚点（_e165Anchor）已并入顶部四合一感知锁 ⇒ 尾部只挂回礼·心愿回应纪律
      const _e165Extra = [_e165Sfx].filter(Boolean).join('\n\n');
      if (_e165Extra) _e165System = `${systemTextOut}\n\n${_e165Extra}`;
    }
  } catch (e165s) { _e165System = systemTextOut; }
  // 🐂 E177 阶段二：焊死「零脑补事实防火墙」——置于 E171 瘦身装配之后、E170.1 分流裁决之前，
  //    _e165System 是 fast / deep / DeepSeek 兜底 / 仪式祝福 / 违规重试 / 续写共用的唯一 systemText
  //    ⇒ 六语 × 快慢双通道 × 首轮与多轮 100% 常驻，且不经 e171PromptSlim 意图门控，永不裁剪。
  try {
    _e165System = `${_e165System}\n\n${e177FirewallBlock(lang)}`;
  } catch (e177fw) { console.warn('[E177] firewall block failed:', e177fw && e177fw.message); }
  // 🐂 E178 阶段二：三条合规硬底线紧随 E177 防火墙焊入同一 _e165System（同锚点、E171 瘦身装配之后）
  //    ⇒ 六语 × fast / deep / DeepSeek 兜底 / 仪式祝福 / 违规重试 / 续写 100% 常驻，
  //    彻底绕过 e171PromptSlim 意图门控；独立预算隔离，E177 块逐字零波动。
  try {
    _e165System = `${_e165System}\n\n${e178ComplianceBlock(lang)}`;
  } catch (e178c) { console.warn('[E178] compliance block failed:', e178c && e178c.message); }
  // 🩹 E165.1：跨天差旅自然核对行（active_stay 跨自然日且 IP 与 stay 城不一致 ⇒ 角色口吻极轻巧带一句核对；先报 stay 城实时气温）
  try {
    if (_e165 && _e165.hot && _e164Sense && _e164Sense.stayCheck && _e164Sense.city) {
      const _e1651K = String((auth && auth.userId) || 'anon');
      if (Date.now() - (Number(E1651_STAY_CHECKED.get(_e1651K)) || 0) > E1651_STAY_CHECK_GAP_MS) {
        const _e1651Line = _e165.hot.e1651StayCheckLine(lang, _e164Sense.city);
        if (_e1651Line) { E1651_STAY_CHECKED.set(_e1651K, Date.now()); if (E1651_STAY_CHECKED.size > 2000) E1651_STAY_CHECKED.delete(E1651_STAY_CHECKED.keys().next().value); _e165System = `${_e165System}\n\n${_e1651Line}`; }
      }
    }
  } catch { /* fail-soft */ }
  // 🏆 E118-刀二：登录态云端双写（fire-and-forget——不 await 不阻断 SSE 建流；
  //    user_profiles.display_name 列就绪即插即生效，列缺失/网络失败 ⇒ 静默跳过）
  if (_e1719BodyName && auth.userId) { // 云端回读得的昵称不回写云端
    _e118SyncDisplayName(auth.userId, _e1719BodyName, { onlyIfEmpty: body.displayNameSource === 'form' }).catch(() => { /* fail-soft */ });
  }

  // 🏆 E115-刀三（主公军令 2026-11-02）：输出侧代词守卫——流中增量检测，
  //    违规命中 ⇒ abort 上游＋发 reset 帧清空前端已显文本＋弃流重试一次
  //    （重试以 user 轮注入 _e115RetryHint 纠错铁令；一次为限防循环）。
  //    g115 已于三阶解析处求值（见上）——此处直接消费终值。
  let pronViolated = false;
  let pronRetried = false;
  let pronAcc = '';
  // 🆕 E142.1-刀二（军令 2026-11-17）：唤名守卫累计器——单条回复名字超 1 次
  //  （或配额已尽时出现首次）⇒ 弃流重试（E115 形制；重试槽与代词守卫共用一次）。
  let _e1421NameAcc = '';
  let _e1421NameViolated = false;
  let _e1421NameRetried = false;
  // 🆕 E163 刀四/七：流中守卫累计器——套话命中 / 语种偏移（非 zh 检出汉字、th 缺泰文、
  //    zh 纯英文）⇒ 弃流重试（与代词/唤名守卫共用一次重试槽；一次为限防循环）。
  let _e163Acc = '';
  let _e163Violated = false;
  let _e163Kind = '';
  // 🆕 E142.1-刀三：emitDelta 唯一出流口前置品牌清洗（主流/续写/降级/重试全路径）
  // 🆕 E143-刀二（军令 2026-11-17）：星灵封印出流清洗串联——机械腔剥离＋内部
  //    标识脱敏（对齐 E142.1 品牌清洗形制：逐 delta 独立清洗＋双空格归一；跨分片
  //    断词残留为已知边界，prompt 戒律为主闸；核缺席 ⇒ 品牌清洗单跑透传零破坏）。
  // 🆕 E144-刀一（军令 2026-11-18）：星灵留白出流归一串联——三层清洗链
  //    （留白归一 ⇒ 品牌清洗 ⇒ 封印清洗；逐 delta 独立幂等，核缺席 ⇒ 透传零破坏）。
  // 🆕 E164 刀三（主公军令 2026-12-07）：回复意图预判（首帧 meta.intent 随行——前端「✨ 已接住你的今日心绪」
  //    徽章仅在 emotional_support 时展示；日常实用问法恒 practical_daily）。
  const _e164IntentPre = _e164 ? _e164.e164ClassifyIntent(_e164LastUserText, lang, { activeMood: _e123Mood }) : null;
  // 🆕 E170.1（主公军令 2026-12-15）：快慢双模智能分流（纯同步微秒级裁决，不拖慢首字）。
  //    快通道 gemini-3.5-flash（关闭思考）承接日常短寒暄/起居天气轻闲聊，＋E170.2 回迁的权益答疑/双塔罗归属（真值型问答，注入块照常）；
  //    深思通道 Hydrogen 低档思考专注：① 深层情绪脆弱/委屈/矛盾倾诉 ② 本命星盘/合盘/运势/决策拆解 ③ 长句（zh>28 字 / en>18 词）。
  //    核缺席 / CHAT_DUAL_LANE=0 / 裁决异常 ⇒ 一律深思通道（宁慢勿降智）；两通道共用下方同一套 DeepSeek 降级兜底与防攒包响应头。
  //    🆕 E170.2：深思通道首字超时熔断（DEEP_LANE_TTFT_TIMEOUT_MS 缺省 6000）——逾时零可见正文 ⇒ 无感切快通道，严禁回头再碰 Hydrogen。
  const _e1701Rt = await _e1701RoutingCore();
  const _e1701Lane = _e1701Rt ? _e1701Rt.e1701PickLane({
    text: _e164LastUserText, lang, intents: _e169It, mood: _e123Mood, emotionIntent: _e164IntentPre,
    ritual: _e165Bless, disabled: String(process.env.CHAT_DUAL_LANE || '') === '0',
    // 🛠️ E170.6：轻量档强制快通道——已落入 chat_lite 降档桶 ⇒ 无视情绪/星盘/字数阈值，一律 fast（gemini-3.5-flash 关思考）
    forceFastLane: _e162Route.model === 'lite',
  }) : { lane: 'deep', model: null, thinkingLevel: 'low', reason: 'NO_CORE' };
  const _e1701Mdl = _e1701Lane.lane === 'fast'
    ? (String(process.env.FAST_CHAT_MODEL || _e1701Lane.model || 'gemini-3.5-flash').trim() || 'gemini-3.5-flash')
    : _e162Mdl;
  // 🛡️ E196：权益答疑 / 公开真值卡 / 塔罗解读轮 ⇒ 专用高预算档位（2048；DeepSeek 兜底 900），防长答疑被思考 token 挤到半句截断
  const _e196Fact = !!(_e169It.entitlement || _e169It.dualTarot || _e195UiHit || _e109Tarot);
  const _e1701Gen = _e1701Lane.lane === 'fast' ? (_e196Fact ? FAMILIAR_CHAT_GEN_CONFIG_FACT : FAMILIAR_CHAT_GEN_CONFIG_FAST) : undefined;
  console.log(`[E170.1] lane=${_e1701Lane.lane} reason=${_e1701Lane.reason} model=${_e1701Mdl} lang=${lang}`);
  // 🆕 E170.2（主公军令 2026-12-15）：深思通道首字熔断——生效通道（模型/生成配置/熔断窗）；熔断后整体切快通道（续写同随）。
  //    产线实证：权益轮 Hydrogen 单次卡 47.7s（感知段 ≤455ms、零重试零降级）⇒ 以 6s 首字窗兜底，杜绝 15–30s 级干等。
  const _e1702TtftMs = _e1701Lane.lane === 'deep' ? E1702_DEEP_TTFT_TIMEOUT_MS : 0; // 快通道零开销
  const _e1702Tk = { ctrl: null, res: null, onDelta: null, onStats: null, systemText: '', messages: null, ip: '', name: '', onModel: () => {} }; // 接管入参（下方赋值）
  let _e1702Eff = { mdl: _e1701Mdl, gen: _e1701Gen || undefined, ttft: _e1702TtftMs }; // 生效通道：深思 ⇒ 熔断后切快（🛡️ E196：gen 随本轮档位，续写链路沿用同一上限）
  let _e1702Fallback = null; // { fallbackReason, deepWaitMs } 完成日志随行（仅计数，零正文）
  const _e1702OnBreak = (e) => { _e1702Eff = { mdl: _e1702FastMdl(), gen: _e196Fact ? FAMILIAR_CHAT_GEN_CONFIG_FACT : FAMILIAR_CHAT_GEN_CONFIG_FAST, ttft: 0 }; _e1702Fallback = { fallbackReason: 'deep_ttft_timeout', deepWaitMs: (e && e.deepWaitMs) || _e1702TtftMs }; console.warn(`[E170.2] deep lane ttft timeout deepWaitMs=${_e1702Fallback.deepWaitMs}ms ⇒ fallback fast (no hydrogen retry)`); };
  const emitDelta = (t) => { try { res.write(`data: ${JSON.stringify({ delta: _e144BreathingSplitSync(_e144Rhythm, _e147OutWashSync(_e147Guard, _e1421BrandWash(_e143VeilWashSync(_e143Veil, t)), _e147ColdClimate)) })}\n\n`); } catch { /* noop */ } };
  const deltaGuard = (t) => {
    emitDelta(t);
    if (g115 && !pronRetried) {
      pronAcc += t;
      if (!pronViolated && _e115PronounViolation(pronAcc, g115.partnerGender, lang)) {
        pronViolated = true;
        console.warn(`[E115] 代词违规命中（mode=${mode} lang=${lang}）⇒ 弃流重试`);
        try { ctrl.abort(); } catch { /* noop */ }
      }
    }
    if (_e118Name && !_e1421NameRetried) {
      _e1421NameAcc += t;
      let _e1421Occ = 0;
      let _e1421Idx = _e1421NameAcc.indexOf(_e118Name);
      while (_e1421Idx !== -1) {
        _e1421Occ += 1;
        _e1421Idx = _e1421NameAcc.indexOf(_e118Name, _e1421Idx + _e118Name.length);
      }
      const _e1421Allowed = _e1421QuotaLeft > 0 ? 1 : 0;
      if (_e1421Occ > _e1421Allowed) {
        _e1421NameViolated = true;
        console.warn(`[E142.1] 唤名超限（occ=${_e1421Occ} allowed=${_e1421Allowed} quotaLeft=${_e1421QuotaLeft}）⇒ 弃流重试`);
        try { ctrl.abort(); } catch { /* noop */ }
      }
    }
    if (_e163 && !pronRetried) {
      _e163Acc += t;
      if (!_e163Violated && _e163Acc.length >= 24) {
        const _e163Hits = _e163.detectBannedCliche(_e163Acc, lang);
        // 🐂 E178：合法被动售后分流（售后语境 ∧ 明确 Portal/邮箱指引）豁免客服腔整句剔除，
        //    杜绝 e1641BannedHits 弃流重试；普通对话的客服套话仍 100% 按原规则命中。
        const _e178SupportOk = isE178PassiveSupportReply(_e163Acc, _e164LastUserText);
        const _e1641Hits = (_e164 && _e164.wp && !_e178SupportOk) ? _e164.wp.e1641BannedHits(_e163Acc, lang) : [];
        // 🆕 E164.1：zh 仅 IP 分支——英文 IP 地名不得原样夹进简体回复（须写成简体标准地名）
        if (_e1641IpEn && _e163Acc.includes(_e1641IpEn)) _e1641Hits.push(_e1641IpEn);
        // 🩹 E167.1（主公军令 2026-12-13）：zh 英文漏词「流中弃流守卫」退役——旧守卫对白名单外一切拉丁词弃流重试
        //    （推荐餐厅带 Bistro / Omakase / Jean-Georges 店名即误杀 ⇒ 弃流重试失败落 CHAT_FAILED 系统故障）。
        //    现仅由终帧静默替换口癖黑名单词（见下方 e167StripZhLatin），流中零 abort；表外拉丁字符（专名/缩写/楼层/货币）一律放行。
        //    🔴 后继化：严禁恢复任何以「出现拉丁字母」为条件的 ctrl.abort()
        const _e163Drift = _e163Hits.length ? 'cliche' : (_e163.localeDrift(lang, _e163Acc, _e118Name ? [_e118Name] : []) || (_e1641Hits.length ? 'e1641-cs' : ''));
        //    （E167.1 退役占位：原 _e167Leak 流中检测两行，行数占位保锚窗）
        if (_e163Drift) {
          _e163Violated = true;
          _e163Kind = String(_e163Drift);
          console.warn(`[E163] 流中违规 kind=${_e163Kind}（mode=${mode} lang=${lang}）⇒ 弃流重试`);
          try { ctrl.abort(); } catch { /* noop */ }
        }
      }
    }
  };
  // 🆕 E164（主公军令 2026-12-07）：回复尾协议 ⟪KS164:{json}⟫ 流中剥离——deltaGuard 之前唯一入口
  //    （主链/续写/非流式兜底/降级/重试全路径共用 onDelta；协议对象回填 _e164Proto，干净文本才进出流口）。
  let _e164Proto = null;
  // 🐾 E171.4（主公军令 2026-12-20）：出流三层过滤——① 隐藏标签 <!--KS_ROUTES:[...]--> / <!--KS_STYLE:{...}-->（流中缓冲拦截，绝不露在气泡里）
  //    → ② E164 协议 ⟪KS164:{json}⟫ → ③ 裸 Markdown 跨分片清洗（** / __ 被拆在相邻 chunk 也不漏网）→ deltaGuard 守卫。顺序铁律：先完整抽取剥离协议块，再清洗可见正文。
  let _e1714TagRoutes = null; // KS_ROUTES 标签候选（协议 routes 缺席时的双保险）
  let _e1714StyleRaw = null; // KS_STYLE 原始对象（done 帧校验后随行）
  const _e1714OnTag = (t) => {
    if (t && Array.isArray(t.routes) && t.routes.length) _e1714TagRoutes = t.routes.slice(0, 5);
    if (t && t.style && typeof t.style === 'object') _e1714StyleRaw = t.style;
  };
  const _e1714Md = _e1714 ? _e1714.e1714CreateMarkdownFilter(deltaGuard) : null;
  const _e164Filter = _e164 ? _e164.createProtocolFilter(_e1714Md ? (t) => _e1714Md.push(t) : deltaGuard, (p) => { _e164Proto = Object.assign({}, _e164Proto || {}, p); }) : null;
  const _e1714TagFilter = _e1714 ? _e1714.e1714CreateHiddenTagFilter((t) => { if (_e164Filter) _e164Filter.push(t); else if (_e1714Md) _e1714Md.push(t); else deltaGuard(t); }, _e1714OnTag) : null;
  const onDelta = (t) => { if (_e1714TagFilter) _e1714TagFilter.push(t); else if (_e164Filter) _e164Filter.push(t); else if (_e1714Md) _e1714Md.push(t); else deltaGuard(t); };
  /** 终文本协议收口：解析回填 ＋ 剥离（幂等；续写后可重复调用） */
  const _e164Settle = () => {
    if (!_e164) return;
    try {
      // 🐾 E171.4：先抽取隐藏标签（routes / style）并剥离，再对可见终文本做完整 Markdown 清洗（与流中过滤同一纯核、同一口径）
      if (_e1714) {
        const _e1714Tg = _e1714.e1714ParseHiddenTags(text);
        if (_e1714Tg.routes && _e1714Tg.routes.length) _e1714TagRoutes = _e1714Tg.routes.slice(0, 5);
        if (_e1714Tg.style && typeof _e1714Tg.style === 'object') _e1714StyleRaw = _e1714Tg.style;
        text = _e1714.e1714StripHiddenTags(text);
      }
      _e164Proto = Object.assign({}, _e164Proto || {}, _e164.parseProtocol(text) || {});
      text = _e164.stripProtocol(text);
      if (_e1714) text = _e1714.e1714CleanMarkdown(text);
    } catch (e164) { console.warn('[E164] protocol settle failed:', e164 && e164.message); }
  };

  // ④ SSE 建流（header 组合拳同 V362）
  res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
  res.setHeader('Cache-Control', 'no-cache, no-transform');
  res.setHeader('X-Accel-Buffering', 'no');
  res.setHeader('X-No-Compression', '1');
  res.setHeader('Connection', 'keep-alive');
  if (res.flushHeaders) res.flushHeaders();

  const hb = setInterval(() => {
    try { res.write(': ' + ' '.repeat(512) + '\n\n'); if (typeof res.flush === 'function') res.flush(); } catch { /* closed */ }
  }, 8000);
  // E115-刀三：ctrl 须 let——代词违规弃流重试时替换新控制器（close 钩子闭包读最新引用）
  let ctrl = new AbortController();
  let finished = false;
  res.on('close', () => {
    clearInterval(hb);
    if (!finished) { try { ctrl.abort(); console.warn('[E66] 客户端断连，已 abort 上游对话请求'); } catch { /* noop */ } }
  });
  // 🩹 E165.1（主公军令 2026-12-09）：仪式祝福生成 deadline——自请求到达起算的**绝对**总时限（缺省 12.5s，覆盖感知段＋模型生成段）；
  //    到点 ⇒ 中止上游模型，改由预制角色声纹兜底祝福平滑落地。必须早于前端探测超时（15s）至少 2s ⇒ 兜底祝福必能在前端放弃前送达。
  let _e1651TimedOut = false;
  let _e1653TravelIpDone = false; // 🩹 E165.3：出行仅凭 IP 的透明提示缺失 ⇒ 至多重试一次
  let _e1651Tm = null;
  const _e1651Ctl = { ctrl }; // 违规重试会换新 AbortController ⇒ 计时器须经持有者中止当前控制器
  if (_e165 && _e165Bless && _e165.hot) {
    try {
      const _e1651Left = Math.max(1000, _e1651T0 + _e165.hot.E1651_BLESS_DEADLINE_MS - Date.now());
      _e1651Tm = setTimeout(() => {
        _e1651TimedOut = true;
        try { _e1651Ctl.ctrl.abort(); } catch { /* noop */ }
        console.warn(`[E165.1] bless deadline ${_e165.hot.E1651_BLESS_DEADLINE_MS}ms（自请求到达起算）⇒ 预制声纹兜底祝福 t+${Date.now() - _e1651T0}ms`);
      }, _e1651Left);
      if (_e1651Tm.unref) _e1651Tm.unref();
    } catch { /* fail-soft */ }
  }

  // 🆕 E170.1：耗时与成本观测累加器（主答/续写/重试/降级各段 token 累加；ttft 取首段首字；仅计数，绝不记录正文）
  let _e1701Stats = null;
  // 🐂 E178：llmStream.mjs 已通过 onStats 向本层透传 finishReason ⇒ 零改模型与 safetySettings，
  //    此处仅最小字段捕获（脱敏：只存上游枚举值，零正文零用户标识），供空正文收口判安全阻断。
  let _e178LastFinishReason = null;
  const _e1701OnStats = (s) => {
    if (!s) return;
    if (s && s.finishReason) _e178LastFinishReason = String(s.finishReason);
    if (!_e1701Stats) { _e1701Stats = { ...s }; return; }
    const _add = (a, b) => ((a == null || a === 0) && (b == null || b === 0)) ? null : (Number(a) || 0) + (Number(b) || 0);
    _e1701Stats = { ..._e1701Stats, thoughtTokens: _add(_e1701Stats.thoughtTokens, s.thoughtTokens), outputTokens: _add(_e1701Stats.outputTokens, s.outputTokens), inputTokens: _add(_e1701Stats.inputTokens, s.inputTokens) };
  };
  let text = '';
  let model = _e1701Mdl; // 🛍️ E162-刀四：旗舰/轻量双层模型（meta 帧真值）；🆕 E170.1：按分流裁决取快/慢通道模型
  /** E69：断点续写一次——把已有半句回填为 model 轮次，请求无缝续文（伪流直推前端） */
  const tryContinue = async (partial) => {
    const hint = E69_CONTINUE_HINT[lang] || E69_CONTINUE_HINT.en;
    // 🆕 E142.1-刀三：续写路径统一走 emitDelta（品牌清洗出流口全覆盖）
    const delta = (t) => onDelta(t); // 🆕 E164：续写路径同走协议过滤器
    const _e1702Base = { systemText: _e165System, onStats: _e1701OnStats, messages: [...messages, { role: 'assistant', content: partial }, { role: 'user', content: hint }], signal: ctrl.signal, onDelta: delta };
    try {
      const cont = await fetchFamiliarChatGeminiOnce({ ..._e1702Base, model: _e1702Eff.mdl, genConfig: _e1702Eff.gen, ttftTimeoutMs: _e1702Eff.ttft }); // 🆕 E170.2：随生效通道续写
      return cont || '';
    } catch (e1) {
      if (!(e1 && e1.code === E1702_TTFT_CODE) || ctrl.signal.aborted) throw e1;
      _e1702OnBreak(e1); // 🆕 E170.2：深思续写熔断 ⇒ 快通道续写
      return (await fetchFamiliarChatGeminiOnce({ ..._e1702Base, model: _e1702FastMdl(), genConfig: _e1702Eff.gen || FAMILIAR_CHAT_GEN_CONFIG_FACT })) || ''; // 🛡️ E196：续写兜底随生效档位上限（缺省高预算，防续写再被腰斩）
    }
  };
  try {
    res.write(`data: ${JSON.stringify({
      meta: {
        ip, name, model,
        ...( _e164IntentPre ? { intent: _e164IntentPre } : {}), // 🆕 E164 刀三：意图预判首帧随行
        natal: !!(truth.natal && truth.natal.sun),
        fortune: !!(truth.fortune && truth.fortune.luckyNumber),
        // 🆕 E137-刀二：处方卡投影（六语文案已按 lang 就绪；缺席 ⇒ 字段整体
        // 不出场，前端卡不渲染零破坏）。exploreSlug＝主处方（食愈）承接暗槽。
        ...(wellnessRx && wellnessRx.ok && wellnessRx.rx ? {
          wellnessRx: {
            seasonName: wellnessRx.seasonName,
            termLabel: wellnessRx.termLabel,
            hemisphere: wellnessRx.hemisphere,
            rx: {
              functional_elixir: wellnessRx.rx.functional_elixir,
              aura_scent: wellnessRx.rx.aura_scent,
              mindful_movement: wellnessRx.rx.mindful_movement,
              seasonal_outing: wellnessRx.rx.seasonal_outing,
            },
            exploreSlug: (wellnessRx.supplyChainMeta && wellnessRx.supplyChainMeta[0]
              && wellnessRx.supplyChainMeta[0].redirectSlug) || '/go/rx-elixir-ashwagandha-01',
          },
        } : {}),
        // 🆕 E139-刀二（主公军令 2026-11-15）：星盘财商处方卡投影（六语文案
        //    已按 lang 就绪；缺席 ⇒ 字段整体不出场，前端卡不渲染零破坏）。
        //    前端 isWealthAdvisoryMeta 形状守卫 fail-closed 消费。
        ...(wealthRx && wealthRx.ok && wealthRx.rx ? {
          wealthPrescription: {
            stageKey: wealthRx.stageKey,
            stageName: wealthRx.stageName,
            age: wealthRx.age,
            ageSource: wealthRx.ageSource,
            dominantElement: wealthRx.dominantElement,
            rx: {
              cashflow_stage: wealthRx.rx.cashflow_stage,
              asset_spectrum: wealthRx.rx.asset_spectrum,
              credit_leverage: wealthRx.rx.credit_leverage,
              cut_and_legacy: wealthRx.rx.cut_and_legacy,
            },
          },
        } : {}),
      },
    })}\n\n`);
    _e1702Tk.ctrl = ctrl; _e1702Tk.res = res; _e1702Tk.onDelta = onDelta; _e1702Tk.onStats = _e1701OnStats; _e1702Tk.systemText = _e165System; _e1702Tk.messages = messages; _e1702Tk.ip = ip; _e1702Tk.name = name; _e1702Tk.onModel = (m) => { model = m; }; _e1702Tk.gen = _e196Fact ? FAMILIAR_CHAT_GEN_CONFIG_FACT : FAMILIAR_CHAT_GEN_CONFIG_FAST; _e1702Tk.maxTokens = _e196Fact ? E196_DEEPSEEK_FACT_MAX_TOKENS : undefined; // 🆕 E170.2；🛡️ E196：接管入参随本轮档位上限
    try {
      text = await streamFamiliarChatGemini({
        systemText: _e165System, messages, signal: ctrl.signal,
        onDelta, model: _e1701Mdl, genConfig: _e1701Gen, onStats: _e1701OnStats, ttftTimeoutMs: _e1702TtftMs, // 🆕 E164：协议过滤前置；🆕 E170.1：分流模型＋生成配置＋观测；🆕 E170.2：首字熔断
      });
    } catch (e1) {
      // 🏆 E115-刀三 ＋ 🆕 E142.1-刀二：违规（代词/唤名超限）命中 ⇒ 弃流 reset
      //    重试一次（先于「客户端断连」判定——violated 置位时 ctrl.abort 来自守卫
      //    而非断连；重试以 user 轮注入纠错铁令；重试槽两守卫共用一次防循环）。
      if ((pronViolated || _e1421NameViolated || _e163Violated) && !pronRetried && !_e1421NameRetried) {
        const _e1421IsNameVio = _e1421NameViolated && !pronViolated && !_e163Violated;
        // 🆕 E163：套话/语种偏移违规优先于唤名违规（代词违规仍最高）
        const _e163IsVio = _e163Violated && !pronViolated && !_e1421NameViolated;
        // 🆕 E164.1：zh 仅 IP 分支英文地名违规 ⇒ 重试注入「地名转写」纠偏（而非泛化套话纠偏）
        const _e1641CityVio = _e163IsVio && _e163Kind === 'e1641-cs' && !!_e1641IpEn && _e163Acc.includes(_e1641IpEn);
        pronRetried = true;
        _e1421NameRetried = true;
        pronViolated = false;
        _e1421NameViolated = false;
        pronAcc = '';
        _e1421NameAcc = '';
        _e163Acc = '';
        _e163Violated = false;
        if (_e164Filter) _e164Filter.reset(); if (_e1714Md) _e1714Md.reset(); if (_e1714TagFilter) _e1714TagFilter.reset(); _e1714TagRoutes = null; _e1714StyleRaw = null; // 🆕 E164：弃流重试 ⇒ 协议过滤器持有缓冲同步清空
        try { res.write(`data: ${JSON.stringify({ reset: true })}\n\n`); if (typeof res.flush === 'function') res.flush(); } catch { /* noop */ }
        ctrl = new AbortController();
        _e1651Ctl.ctrl = ctrl; // 🩹 E165.1
        text = '';
        _e1702Tk.ctrl = ctrl; // 🆕 E170.2：违规重试换新控制器 ⇒ 接管入参同步
        try {
          text = await streamFamiliarChatGemini({
            systemText: _e165System,
            messages: [...messages, { role: 'user', content: _e1641CityVio ? _e164.wp.e1641CityRetryHint(lang, _e1641IpEn) : (_e163IsVio ? _e163.localeRetryHint(lang, _e163Kind) : (_e1421IsNameVio ? _e1421NameRetryHint(lang, _e118Name, _e1421QuotaLeft) : _e115RetryHint(lang, g115))) }],
            signal: ctrl.signal,
            onDelta, model: _e1701Mdl, genConfig: _e1701Gen, onStats: _e1701OnStats, ttftTimeoutMs: _e1702TtftMs, // 🆕 E164：协议过滤前置；🆕 E170.1：分流模型＋生成配置＋观测；🆕 E170.2：首字熔断
          });
          model = _e1701Mdl + ':' + (_e1641CityVio ? 'e1641-city-retry' : (_e163IsVio ? ('e163-' + _e163Kind + '-retry') : (_e1421IsNameVio ? 'name-retry' : 'pronoun-retry')));
        } catch (e2) {
          // 重试失败：不掩盖主链路（text 为空 ⇒ 走既有 EMPTY_COMPLETION 收口）
          if (_e1702IsBreak(e2) && !ctrl.signal.aborted) { _e1702OnBreak(e2); text = await _e1702FastTakeover(_e1702Tk); } // 🆕 E170.2：重试轮熔断 ⇒ 快通道接管
          else if (!ctrl.signal.aborted) console.warn('[E115/E142.1] 违规重试失败:', e2 && e2.message);
        }
      } else if (_e1702IsBreak(e1) && !ctrl.signal.aborted) { // 🆕 E170.2：深思首字熔断（零正文落盘）⇒ 无感切快通道；严禁对 Hydrogen 二次重试
        _e1702OnBreak(e1);
        text = await _e1702FastTakeover(_e1702Tk);
      } else if (_e1651TimedOut) {
        text = ''; // 🩹 E165.1：deadline 中止 ⇒ 丢弃半截输出，交由预制声纹兜底祝福整体落地（reset 帧清屏后下发）
      } else if (ctrl.signal.aborted) throw e1;
      else if (text) { // 🩹 E165.1：并入同一 else-if 链——deadline 到点后绝不再走非流式/DeepSeek 重试（必在前端 15s 放弃前落地兜底祝福）
        // E69：流中断于半句（此前会直接 done ⇒ 用户看到句中截断）。续写一次补全。
        console.warn(`[E69] gemini 流中断于半句 len=${text.length}: ${e1 && e1.message}`);
        try {
          text += await tryContinue(text);
          model = _e1701Mdl + ':resumed';
        } catch (e2) {
          console.warn('[E69] 续写失败，按已有部分收尾:', e2 && e2.message);
        }
      } else {
        console.warn('[E66] gemini 流式失败，改非流式兜底:', e1 && e1.message);
        try {
          text = await fetchFamiliarChatGeminiOnce({
            systemText: _e165System, messages, signal: ctrl.signal,
            onDelta, model: _e1701Mdl, genConfig: _e1701Gen, onStats: _e1701OnStats, ttftTimeoutMs: _e1702TtftMs, // 🆕 E164：协议过滤前置；🆕 E170.1：分流模型＋生成配置＋观测；🆕 E170.2：首字熔断
          });
          model = _e1701Mdl + ':once';
        } catch (e2) {
          if (ctrl.signal.aborted) throw e2;
          if (_e1702IsBreak(e2)) { _e1702OnBreak(e2); text = await _e1702FastTakeover(_e1702Tk); } // 🆕 E170.2：非流式熔断 ⇒ 快通道接管（不再碰 Hydrogen）
          else {
          console.warn('[E66] gemini 非流式亦失败，降级 DeepSeek:', e2 && e2.message);
          model = 'deepseek-chat';
          try { res.write(`data: ${JSON.stringify({ meta: { ip, name, model, fallback: true } })}\n\n`); } catch { /* noop */ }
          text = await streamFamiliarChatDeepSeek({
            systemText: _e165System, messages, signal: ctrl.signal,
            onDelta, onStats: _e1701OnStats, maxTokens: _e196Fact ? E196_DEEPSEEK_FACT_MAX_TOKENS : undefined, // 🆕 E164：DeepSeek 兜底同走协议过滤器（双轨一致）；🆕 E170.1：观测同款；🛡️ E196：权益答疑 / 真值卡 / 塔罗轮放宽至 900
          });
          }
        }
      }
    }
    if (_e1651Tm) { clearTimeout(_e1651Tm); _e1651Tm = null; } // 🩹 E165.1
    // 🆕 E164：流结束 ⇒ 终文本协议收口（先于续写/终帧自愈——协议段严禁进入任何出流路径）
    _e164Settle();
    // E69 句子完整性守卫：正文非空但不以终止符收尾（SAFETY/RECITATION/半句 STOP）⇒ 续写一次
    if (!ctrl.signal.aborted && text && !_e69IsCompleteSentence(text)) {
      console.warn(`[E69] 句不完整（末字「${text.slice(-1)}」len=${text.length}）⇒ 完整性续写`);
      try {
        const cont = await tryContinue(text);
        if (cont) { text += cont; if (!model.includes('resumed')) model += '+resumed'; }
      } catch (e3) {
        console.warn('[E69] 完整性续写失败:', e3 && e3.message);
      }
    }
    // 🩹 E165.3：出行/路线推荐仅凭 IP 城市作答 ⇒ 终文本必含「网络定位透明提示」（代理/定位/信号/不在此地…）；缺失 ⇒ 弃流重试一次
    if (_e1653TravelIp && text && !_e1653TravelIpDone && _e164 && _e164.g3 && !_e1653HasHint(text)) {
      _e1653TravelIpDone = true;
      console.log('[E165.3] travel-on-ip answer lacks proxy hint ⇒ retry');
      try { res.write(`data: ${JSON.stringify({ reset: true })}\n\n`); if (typeof res.flush === 'function') res.flush(); } catch { /* noop */ }
      pronAcc = ''; _e1421NameAcc = ''; _e163Acc = ''; _e163Violated = false;
      if (_e164Filter) _e164Filter.reset(); if (_e1714Md) _e1714Md.reset(); if (_e1714TagFilter) _e1714TagFilter.reset(); _e1714TagRoutes = null; _e1714StyleRaw = null;
      ctrl = new AbortController();
      _e1651Ctl.ctrl = ctrl;
      try {
        const _t2 = await streamFamiliarChatGemini({ systemText: _e165System, messages: [...messages, { role: 'user', content: _e164.g3.e1653TravelIpRetryHint(lang, _e164Sense.city) }], signal: ctrl.signal, onDelta, model: _e1701Mdl, genConfig: _e1701Gen, onStats: _e1701OnStats, ttftTimeoutMs: _e1702TtftMs }); // 🆕 E170.2：首字熔断
        if (_t2) { text = _t2; model = _e1701Mdl + ':e1653-travel-ip-retry'; }
      } catch (e1653) { if (!ctrl.signal.aborted) console.warn('[E165.3] travel-ip retry failed:', e1653 && e1653.message); }
    }
    // 🆕 E144-刀一（军令 2026-11-18）：星灵短句留白终帧兜底——终文本无
    //    「\n\n」呼吸留白且超语言阈值（zh 55 字/非中 40 词）⇒ reset 帧清屏＋
    //    按句边界重发双段（E115 reset 契约复用）。先于 E142.1 唤名计数收口
    //    （nameQuota 判定基于终文本；分段只插留白不改名出现次数）。fail-soft：
    //    核缺席/分段无变化 ⇒ 零动作零破坏。
    // 🆕 E163 刀一/四：终帧自愈——方位残缺回填（运势真值方位在场）/残缺句剔除/
    //    残留套话整句剔除；有变更 ⇒ reset 帧清屏＋重发（E115 reset 契约复用）。
    //    先于 E144 留白拆分（分段只插留白）。fail-soft：核缺席/异常 ⇒ 零动作。
    if (_e163 && text) {
      try {
        const _e163DirName = (truth.fortune && truth.fortune.direction && truth.fortune.direction.name) || null;
        const _e163Healed = _e163.healFinalText(text, { lang, dirName: _e163DirName });
        // 🆕 E164.1：客服腔/导游腔禁词整句剔除（E163 自愈之后；全部命中 ⇒ 原文透传）
        // 🐂 E178：合法被动售后分流豁免终帧客服腔整句剔除，杜绝 changed ⇒ reset:true 清屏重发
        //    （双条件窄判定：售后语境 ∧ Portal/邮箱明确指引；普通对话零放水）
        if (_e164 && _e164.wp && !isE178PassiveSupportReply(_e163Healed.text, _e164LastUserText)) {
          const _e1641Stripped = _e164.wp.e1641StripBanned(_e163Healed.text, lang, _e1641IpEn ? [_e1641IpEn] : []);
          if (_e1641Stripped !== _e163Healed.text) {
            console.log(`[E164.1] final strip customer-service cliches lang=${lang} len=${_e163Healed.text.length}->${_e1641Stripped.length}`);
            _e163Healed.text = _e1641Stripped;
            _e163Healed.changed = true;
          }
        }
        // 🆕 E167（单语纯净）＋ 🩹 E167.1：zh 终文本口癖漏词静默替换——唯一净化口（黑名单词 ⇒ 自然中文；表外拉丁词放行；
        //    CJK 不受影响、绝不清空、绝不抛出、绝不弃流）
        if (lang === 'zh' && _e164 && _e164.e167) {
          const _e167W = _e164.e167.e167StripZhLatin(_e163Healed.text, _e118Name ? [_e118Name] : []);
          if (_e167W.hits.length && _e167W.text && _e167W.text !== _e163Healed.text) {
            console.log(`[E167] final silent fix zh tic words hits=${_e167W.hits.slice(0, 6).join('|')}`);
            _e163Healed.text = _e167W.text;
            _e163Healed.changed = true;
          }
        }
        if (_e163Healed.changed) {
          console.log(`[E163] final heal lang=${lang} len=${text.length}->${_e163Healed.text.length} cliches=${_e163Healed.hits.length}`);
          if (_e163Healed.text) {
            try { res.write(`data: ${JSON.stringify({ reset: true })}\n\n`); if (typeof res.flush === 'function') res.flush(); } catch { /* noop */ }
            emitDelta(_e163Healed.text);
            text = _e163Healed.text;
          } else {
            console.warn('[E163] final heal 清空全文 ⇒ 保留原文（罕见）');
          }
        }
      } catch (e163) {
        console.warn('[E163] final heal failed:', e163 && e163.message);
      }
    }
    if (_e144Rhythm && text && !text.includes('\n\n')) {
      try {
        const _e144Split = _e144Rhythm.splitAstralBreathingText(text, lang);
        if (_e144Split && _e144Split !== text) {
          try { res.write(`data: ${JSON.stringify({ reset: true })}\n\n`); if (typeof res.flush === 'function') res.flush(); } catch { /* noop */ }
          emitDelta(_e144Split);
          text = _e144Split;
        }
      } catch (e4) {
        console.warn('[E144] breathing final split failed:', e4 && e4.message);
      }
    }
    // 🆕 E164：续写/自愈后二次收口 ＋ 过滤器残尾 flush（幂等）
    _e164Settle();
    if (_e1714TagFilter) _e1714TagFilter.flush(); // 🐾 E171.4：三层过滤器残尾按序放出（隐藏标签 → 协议 → Markdown）
    if (_e164Filter) _e164Filter.flush();
    if (_e1714Md) _e1714Md.flush();
    // 🩹 E165.1（主公军令 2026-12-09）：祝福轮兜底——模型超时/空回/异常 ⇒ 预制角色声纹祝福平滑落地（绝不吞仪式、零提示零报错）
    let _e1651Fallback = false;
    if (_e165 && _e165Bless && _e165.hot && (!text || !text.trim())) {
      text = _e165.hot.e1651FallbackBlessing(lang, _e165Ritual, { mode });
      model = 'ritual-fallback';
      _e1651Fallback = true;
      try { res.write(`data: ${JSON.stringify({ reset: true })}\n\n`); if (typeof res.flush === 'function') res.flush(); } catch { /* noop */ }
      emitDelta(text);
      _e164Settle();
      console.log('[E165.1] fallback blessing emitted t+' + (Date.now() - _e1651T0) + 'ms'); // 🩹 E165.1：送达时延观测（须稳定早于前端 15s）
    }
    // 🩹 E165.1：去重标记仅在祝福文本真正落地（非空）后写入——失败/超时请求绝不锁死当日仪式
    if (_e165 && _e165Bless && text && text.trim()) {
      const _st = _e165.e165MarkRitualSeen(auth.plans, _e165Ritual.cycleKey, Date.now());
      auth.plans = { ...(auth.plans || {}), companion_ritual: _st };
      if (auth.userId) { const _uid = auth.userId; setImmediate(() => { patchWealthPlans(_uid, { companion_ritual: _st }).catch(() => { /* fail-soft */ }); }); }
    }
    // 🐂 E178：上游安全策略全阻断（SAFETY / PROHIBITED_CONTENT / BLOCKLIST / SEXUALLY_EXPLICIT）
    //    且零正文 ⇒ 下发六语温和伴侣人设兜底并正常收流，绝不落 EMPTY_COMPLETION → CHAT_FAILED。
    //    脱敏结构化告警：只记枚举值 + 语种 + 通道，零正文零用户标识。
    //    非安全类空回（网络异常/超时/5xx）严格保留原 EMPTY_COMPLETION / 重试 / 报错链路，绝不掩盖真实故障。
    if ((!text || !text.trim()) && isE178SafetyFinish(_e178LastFinishReason)) {
      console.warn(`[E178] safety-blocked empty completion reason=${_e178LastFinishReason} lang=${lang} lane=${_e1701Lane.lane}`);
      try {
        const _e178Fb = e178SafetyFallback(lang, ip);
        try { res.write(`data: ${JSON.stringify({ reset: true })}\n\n`); if (typeof res.flush === 'function') res.flush(); } catch { /* noop */ }
        emitDelta(_e178Fb);
        text = _e178Fb;
        model = 'e178-safety-fallback';
        _e164Settle();
      } catch (e178fb) { console.warn('[E178] safety fallback failed:', e178fb && e178fb.message); }
    }
    if (!text || !text.trim()) throw new Error('EMPTY_COMPLETION');
    // 🆕 E164 刀一/刀三（主公军令 2026-12-07）：两段式路书状态机裁决 ＋ 意图终值 ＋ 城市记忆随行
    //    （done 帧 routes/roadbooks 为前端唯一真源：propose ⇒ 路书强制置空只出确认胶囊；
    //    commit ⇒ 路书严格匹配选中路线；city ⇒ 前端写 ks_active_city ＋ 服务端持久化 paid_plans.companion_city）。
    let _e164Done = {};
    const _e165Done = {};
    if (_e164) {
      try {
        const _e164PrevAssistant = [...messages].reverse().find((m) => m.role === 'assistant');
        // 🐾 E171.4：KS_ROUTES 标签候选 ⇒ 协议 routes 缺席时的双保险（协议 routes 在场则以协议为准，既有行为零改动）
        let _e1714Proto = _e164Proto;
        const _e1714HasProtoRoutes = Boolean(_e164Proto && Array.isArray(_e164Proto.routes) && _e164Proto.routes.length);
        if (_e1714 && !_e1714HasProtoRoutes) {
          // 续接轮三保险：协议、标签双缺席 ⇒ 既有书名号/编号行 ＋ 拉丁引号名提取（抽不到 ⇒ 保持空，fail-closed）
          const _e1714TextRoutes = (_e1714TagRoutes && _e1714TagRoutes.length >= 2) ? _e1714TagRoutes
            : (_e1714Road.continue === true ? _e1714.e1714CandidatesOf(text) : []);
          if (_e1714TextRoutes.length >= 2) _e1714Proto = Object.assign({}, _e164Proto || {}, { routes: _e1714TextRoutes });
        }
        const _e164Stage = _e164.e164ResolveRouteStage({
          userText: _e164LastUserText,
          prevAssistantText: _e164PrevAssistant ? String(_e164PrevAssistant.content || '') : '',
          lang, proto: _e1714Proto, assistantText: text,
          travel: _e1714Road.continue === true, // 🐾 E171.4：换线/追问续接轮按出行轮裁决（fr/es 换线句不含出行关键词也能续上）
        });
        const _e164Intent = _e164.e164MergeIntent(_e164IntentPre, _e164Proto);
        const _e164CityOut = (_e164Sense && _e164Sense.explicit) ? null : ((_e1641Eff && _e1641Eff.city) || (_e164Proto && _e164Proto.city) || null); // 🩹 E165.3：显式查询城市不落档
        // 🐾 E171.4：气场穿搭灵感笺动态同源——仅穿搭意图轮随行 style（本轮 KS_STYLE 校验后的卡片；标签缺席/非法 ⇒ 季节分桶静态兜底，由同一纯核产出）
        let _e1714StyleDone = {};
        if (_e1714 && _e171Blocks.styleAsk) {
          try {
            _e1714StyleDone = { style: _e1714.e1714CleanStyleCard(_e1714StyleRaw, {
              lang, now: Date.now(),
              season: (_e163Rt && _e163Rt.season && _e163Rt.season.season) || null, // 冬季卡片出现棉麻类反季面料 ⇒ 降级兜底
              hour: _e163Rt ? _e163Rt.hour : null,
            }) };
          } catch (e1714s) { console.warn('[E171.4] style settle failed:', e1714s && e1714s.message); }
        }
        _e164Done = { intent: _e164Intent, routes: _e164Stage.routes, roadbooks: _e164Stage.roadbooks, city: _e164CityOut, ..._e1714StyleDone };
        // 🆕 E165：仪式帧（祝福轮：ritual 元数据＋太阳回归签卡素材；回礼轮：ritualEcho；心愿轮：ritualWish）
        if (_e165 && _e165Ritual && _e165Bless) {
          _e165Done.ritual = { key: _e165Ritual.key, cycleKey: _e165Ritual.cycleKey, fx: _e165Ritual.fx, name: _e165Ritual.name, hemisphere: _e165Ritual.hemisphere,
            sunSign: (truth && truth.natal && truth.natal.sun && truth.natal.sun.sign) || '', solarLine: String((_e164Proto && _e164Proto.solar_line) || (_e1651Fallback && _e165.hot ? _e165.hot.e1651FallbackSolarLine(lang) : '')).slice(0, 120), year: new Date().getFullYear() };
        }
        if (_e165Echo) _e165Done.ritualEcho = { award: _e165Echo.award, bonus: _e165Echo.bonus, key: _e165Echo.key };
        if (_e165Wish) _e165Done.ritualWish = { stored: true, key: _e165Wish.key };
        console.log(`[E164] intent=${_e164Intent} stage=${_e164Stage.stage} routes=${_e164Stage.routes.length} books=${_e164Stage.roadbooks.length} city=${_e164CityOut || 'n/a'} proto=${_e164Proto ? 1 : 0}`);
        // 🔴 后继化（E164.1）：城市持久化已前移至 _e164ResolveSense（双层地理态 companion_geo ＋ companion_city 镜像）
        // 🆕 E164.1：模型回传城市（协议 city）且本轮无亲口表述 ⇒ 仅作临时停留落档（绝不写常驻城）
        if (_e164Proto && _e164Proto.city && !(_e164Sense && _e164Sense.stated) && !(_e164Sense && _e164Sense.explicit) && _e1641GeoNow && auth.userId) {
          try {
            const _pc = _e164.g1.e1641SanitizeCity(_e164Proto.city); // 🩹 E1651：协议回传城市落档前清洗（「出差杭州」⇒「杭州」）
            if (_pc && _pc !== _e1641GeoNow.home_city && !(_e1641GeoNow.stay && _e1641GeoNow.stay.city === _pc)) {
              const _pg = _e164.g1.e1641ApplyStatement(_e1641GeoNow, { stay: _pc }, Date.now());
              setImmediate(() => { patchWealthPlans(auth.userId, { companion_geo: _e164.g1.e1641GeoPayload(_pg.geo) }).catch(() => { /* fail-soft */ }); });
            }
          } catch { /* fail-soft */ }
        }
        // 🆕 E164.1（主公军令 2026-12-07 定稿）：活体画像三层蒸馏（偏好/雷点/大事 ＋ 沟通风格滑动均值）——
        //    纯函数同步极快；PATCH 仅在内容变化时 fire-and-forget 落盘（paid_plans.companion_profile，零表结构变更）。
        if (_e164.lp && auth.userId) {
          try {
            const _lp = _e164.lp;
            const _p0 = _lp.e1641ReadProfile(auth.plans);
            const _pb = _lp.e1641BackfillProfile(_e1641History, _p0, lang, Date.now());
            const _pd = _lp.e1641Distill([...messages, { role: 'assistant', content: text }], _pb.changed ? _pb.profile : _p0, lang, Date.now());
            // 🐂 E171.10：落盘前再过一遍统一保鲜闸（返程轮同时剔除出差/旅居事件）；旧大事被剔除 ⇒ 视同变化，顺手把云端画像清洗干净
            const _e17110P = _lp.e17110FreshProfile(_pd.profile, Date.now(), undefined, _e17110Back).profile;
            const _e17110StaleGone = JSON.stringify(_e17110P.events) !== JSON.stringify(_p0.events);
            if (_pd.changed || _pb.changed || _e17110StaleGone) {
              const _uid = auth.userId;
              const _pay = _lp.e1641ProfilePayload(_e17110P);
              console.log(`[E164.1] profile save prefs=${_e17110P.prefs.length} avoid=${_e17110P.avoid.length} events=${_e17110P.events.length} turns=${_e17110P.tone.n}${_e17110StaleGone ? ' stale-events-dropped=1' : ''}`);
              setImmediate(() => { patchWealthPlans(_uid, { companion_profile: _pay }).catch(() => { /* fail-soft */ }); });
            }
          } catch { /* fail-closed */ }
        }
      } catch (e164) { console.warn('[E164] done settle failed:', e164 && e164.message); }
    }
    // 🆕 E142.1-刀二（军令 2026-11-17）：终文本含名 ⇒ 服务端权威计数 +1（重试
    //  /降级路径亦在此收口计数）；done 帧随行 nameQuota 供客户端向上同步（max）。
    let _e1421DoneQuota = _e1421Used;
    if (_e118Name && text.includes(_e118Name)) {
      _e1421DoneQuota = Math.min(_e1421Used + 1, 99);
    }
    E1421_NAME_CALLS.set(_e1421NameKey, _e1421DoneQuota);
    // 🆕 E145-刀六（军令 2026-11-19）＋ E147-刀四（军令 2026-11-19）：L0-L2
    //  记忆蒸馏——distillSession/merge 为纯函数极快，同步收口（done 帧须随行
    //  年鉴双门槛档案 {anchorAt, sessions}）；PATCH 持久化（锚懒回填＋轨迹
    //  写回）仍走 setImmediate fire-and-forget 不阻塞出流；原始文本不出日志
    //  ——只落工程记号摘要，隐私零泄露。fail-closed 绝不影响主链。
    let _e147ChronicleMeta = null;
    let _e147DistillMerged = null;
    if (_e145Distill && auth.userId) {
      try {
        const _e145Ent = (_e145Chronicle && auth.plans && typeof auth.plans === 'object')
          ? _e145Chronicle.chronicleEntitlementFor(auth.plans) : null;
        const d = _e145Distill.distillSession(
          [...messages, { role: 'assistant', content: text }],
          { lang, mode, dayFirst: quota.used === 1, entitlement: _e145Ent, ts: Date.now() },
        );
        if (d) {
          // 重启恢复：内存仓缺席 ⇒ 以 paid_plans.chronicle_sessions 持久档为底
          const _e147Prev = E145_DISTILL_PROFILES.get(auth.userId)
            || (Number(auth.plans && auth.plans.chronicle_sessions) > 0
              ? { sessions: Math.floor(Number(auth.plans.chronicle_sessions)) } : null);
          _e147DistillMerged = _e145Distill.mergeDistilledProfile(_e147Prev, d);
          E145_DISTILL_PROFILES.set(auth.userId, _e147DistillMerged);
          if (E145_DISTILL_PROFILES.size > 500) {
            const firstKey = E145_DISTILL_PROFILES.keys().next().value;
            if (firstKey !== undefined) E145_DISTILL_PROFILES.delete(firstKey);
          }
          console.log(`[E145] astral distill uid=${auth.userId} ${_e145Distill.distillProfileSummary(_e147DistillMerged)}`);
        }
      } catch { /* fail-closed：蒸馏失败绝不影响主链 */ }
      // 🆕 E147-刀四：年鉴双门槛档案随行（锚真源＝paid_plans.chronicle_anchor_at
      //  懒回填；轨迹＝蒸馏 sessions；前端 FamiliarChatSheet 存 ks_chronicle_state
      //  ⇒ SoulChronicleCard 蓄能/启封判定单一真源）。
      try {
        _e147ChronicleMeta = {
          anchorAt: (auth.plans && typeof auth.plans.chronicle_anchor_at === 'string')
            ? auth.plans.chronicle_anchor_at : null,
          sessions: (Number(_e147DistillMerged && _e147DistillMerged.sessions) || 0),
        };
      } catch { /* noop */ }
    }
    // 🛍️ E162-刀四：成稿后账本原子扣减（旗舰 chat_pro / 轻量 chat_lite；表缺席 fail-open 已告警）
    if (_e162Sku && auth.userId && _e162Route.model && text) {
      const _e162C = await e162QuotaGuard({ userId: auth.userId, sku: _e162Sku, bucket: _e162Route.model === 'lite' ? 'chat_lite' : 'chat_pro', now: _e162Now, hitCache: false });
      if (!_e162C.ok) console.log('[E162] chat ledger commit skipped: ' + _e162C.reason);
    }
    // 🛠️ E170.8（B4）：退役旧档对话 ⇒ 独立账本键计入日限（成稿后原子扣减；表缺席 fail-open）
    if (_e162Legacy && auth.userId && text) {
      const _e162LC = await e162QuotaGuard({ userId: auth.userId, sku: 'kindred_pass_monthly', bucket: 'chat_lite', now: _e162Now, hitCache: false, scope: { key: 'legacy-chat:' + _e162Now.toISOString().slice(0, 10), limit: E1708_LEGACY_CHAT_DAILY_CAP } }).catch(() => null);
      if (_e162LC && !_e162LC.ok) console.log('[E170.8] legacy chat ledger commit skipped: ' + _e162LC.reason);
    }
    finished = true;
    // 🆕 E170.1：对话完成日志——耗时与成本观测（model / thinkingLevel / ttftMs 服务端首字毫秒 / thoughtTokens / outputTokens；
    //    严禁打印用户聊天正文；供后续核算单用户月均成本）
    console.log(`[E170.1] chat done model=${model} lane=${_e1701Lane.lane} reason=${_e1701Lane.reason} thinkingLevel=${String(model).startsWith('deepseek') ? 'n/a' : (_e1702Fallback ? 'off' : _e1701Lane.thinkingLevel)} ttftMs=${_e1701Stats && _e1701Stats.ttftMs != null ? _e1701Stats.ttftMs : 'n/a'} thoughtTokens=${_e1701Stats && _e1701Stats.thoughtTokens != null ? _e1701Stats.thoughtTokens : 'n/a'} outputTokens=${_e1701Stats && _e1701Stats.outputTokens != null ? _e1701Stats.outputTokens : 'n/a'} inputTokens=${_e1701Stats && _e1701Stats.inputTokens != null ? _e1701Stats.inputTokens : 'n/a'} totalMs=${Date.now() - _e1651T0} chars=${text.length} lang=${lang} fallbackReason=${_e1702Fallback ? _e1702Fallback.fallbackReason : 'none'} deepWaitMs=${_e1702Fallback ? _e1702Fallback.deepWaitMs : 'n/a'}`); // 🆕 E170.2：熔断留痕
    res.write(`data: ${JSON.stringify({ done: true, chars: text.length, model, nameQuota: _e1421DoneQuota, resolvedDisplayName: _e1719CloudName || undefined, chronicle: _e147ChronicleMeta, ..._e164Done, ..._e165Done, microAction: (_e149EmotionSignal ? { emotion_key: _e149EmotionSignal, action_summary: ((E149_MICRO_ACTION_SUMMARY[_e149EmotionSignal] || {})[lang] || E149_MICRO_ACTION_SUMMARY[_e149EmotionSignal].zh), created_date: new Date().toISOString().slice(0, 10) } : null) })}\n\n`);
    // 🆕 E147-刀四（军令 2026-11-19）：年鉴双门槛持久化——setImmediate
    //  fire-and-forget（patchWealthPlans 读-合并-写；权益命中且锚缺失 ⇒ 懒
    //  回填 chronicle_anchor_at＝now；蒸馏轨迹写回 chronicle_sessions）。
    if (auth.userId) {
      setImmediate(() => {
        try {
          const _e147Delta = {};
          const _e147Plans = (auth.plans && typeof auth.plans === 'object') ? auth.plans : {};
          const _e147EntOk = _e145Chronicle ? _e145Chronicle.chronicleEntitlementFor(_e147Plans) : null;
          if (_e147EntOk && _e147EntOk.basis && !_e147Plans.chronicle_anchor_at) {
            _e147Delta.chronicle_anchor_at = new Date().toISOString();
          }
          if (_e147DistillMerged && Number.isFinite(Number(_e147DistillMerged.sessions))) {
            const _e147Sess = Math.max(0, Math.floor(Number(_e147DistillMerged.sessions)));
            if (_e147Sess > (Number(_e147Plans.chronicle_sessions) || 0)) {
              _e147Delta.chronicle_sessions = _e147Sess;
            }
          }
          if (Object.keys(_e147Delta).length > 0) {
            patchWealthPlans(auth.userId, _e147Delta).catch(() => { /* fail-soft */ });
          }
        } catch { /* fail-closed：持久化失败绝不影响主链 */ }
      });
    }
  } catch (e) {
    if (!ctrl.signal.aborted) {
      console.error('[E66] familiar/chat failed:', e && e.message);
      try { res.write(`data: ${JSON.stringify({ error: 'CHAT_FAILED', code: 'CHAT_FAILED' })}\n\n`); } catch { /* noop */ }
    }
  } finally {
    clearInterval(hb);
    try { res.end(); } catch { /* noop */ }
  }
}
const E129_LOOP_STATUSES = new Set(['pending', 'resolved']);

async function familiarLoopsGetHandler(req, res) {
  if (!(await _e1635FamiliarGate(req, res))) return; // 🔒 E163.5 刀一（主公军令 2026-12-05）：灵宠付费硬门禁——匿名/未付费 ⇒ 403（先于登录判定：匿名亦 403）
  const userId = await _e129RequireUser(req);
  if (!userId) return res.status(401).json({ error: 'Login required', code: 'NO_TOKEN' });
  try {
    const SB_URL = process.env.SUPABASE_URL;
    const SB_KEY = process.env.SUPABASE_SERVICE_KEY;
    if (!SB_URL || !SB_KEY) return res.status(503).json({ error: 'Supabase not configured', code: 'NO_SUPABASE' });
    const r = await safeFetch(
      `${SB_URL}/rest/v1/user_unresolved_loops?user_id=eq.${encodeURIComponent(userId)}&order=created_at.desc&limit=20`,
      { headers: { apikey: SB_KEY, Authorization: `Bearer ${SB_KEY}` } }
    );
    if (!r.ok) {
      const code = r.status === 404 ? 'TABLE_PENDING' : 'FETCH_FAILED';
      return res.status(r.status === 404 ? 503 : 502).json({ error: 'loops fetch failed', code });
    }
    const rows = await r.json();
    res.json({ loops: Array.isArray(rows) ? rows : [] });
  } catch (e) {
    console.warn('[E129] GET loops error:', e && e.message);
    res.status(502).json({ error: 'loops fetch failed', code: 'FETCH_FAILED' });
  }
}

async function familiarLoopsPostHandler(req, res) {
  if (!(await _e1635FamiliarGate(req, res))) return; // 🔒 E163.5 刀一（主公军令 2026-12-05）：灵宠付费硬门禁——匿名/未付费 ⇒ 403（先于登录判定：匿名亦 403）
  const userId = await _e129RequireUser(req);
  if (!userId) return res.status(401).json({ error: 'Login required', code: 'NO_TOKEN' });
  const body = req.body || {};
  const eventSummary = String(body.eventSummary || '').trim().slice(0, 200);
  if (!eventSummary) return res.status(400).json({ error: 'eventSummary required (1~200 chars)', code: 'BAD_REQUEST' });
  const targetPersonName = String(body.targetPersonName || '').trim().slice(0, 40);
  let checkInAfter = null;
  if (body.checkInAfter) {
    const t = new Date(String(body.checkInAfter)).getTime();
    checkInAfter = Number.isFinite(t) ? new Date(t).toISOString() : null;
  }
  try {
    const SB_URL = process.env.SUPABASE_URL;
    const SB_KEY = process.env.SUPABASE_SERVICE_KEY;
    if (!SB_URL || !SB_KEY) return res.status(503).json({ error: 'Supabase not configured', code: 'NO_SUPABASE' });
    const r = await safeFetch(`${SB_URL}/rest/v1/user_unresolved_loops`, {
      method: 'POST',
      headers: {
        apikey: SB_KEY, Authorization: `Bearer ${SB_KEY}`,
        'Content-Type': 'application/json', Prefer: 'return=representation',
      },
      body: JSON.stringify({
        user_id: userId,
        event_summary: eventSummary,
        target_person_name: targetPersonName,
        status: 'pending',
        ...(checkInAfter ? { check_in_after: checkInAfter } : {}),
      }),
    });
    const rows = (r && r.ok) ? await r.json() : [];
    if (!Array.isArray(rows) || !rows.length) {
      const code = r.status === 404 ? 'TABLE_PENDING' : 'WRITE_FAILED';
      console.warn(`[E129] POST loops failed HTTP ${r && r.status}`);
      return res.status(r.status === 404 ? 503 : 502).json({ error: 'loop write failed', code });
    }
    console.log(`[E129] 未决事件挂账 OK user=${userId} summary=${eventSummary.slice(0, 40)}`);
    res.status(201).json({ ok: true, loop: rows[0] });
  } catch (e) {
    console.warn('[E129] POST loops error:', e && e.message);
    res.status(502).json({ error: 'loop write failed', code: 'WRITE_FAILED' });
  }
}

async function familiarLoopsPatchHandler(req, res) {
  const userId = await _e129RequireUser(req);
  if (!userId) return res.status(401).json({ error: 'Login required', code: 'NO_TOKEN' });
  const body = req.body || {};
  const id = String(body.id || '').trim();
  const status = String(body.status || '').trim().toLowerCase();
  if (!E129_UUID_RE.test(id) || !E129_LOOP_STATUSES.has(status)) {
    return res.status(400).json({ error: 'id (uuid) and status (pending|resolved) required', code: 'BAD_REQUEST' });
  }
  try {
    const SB_URL = process.env.SUPABASE_URL;
    const SB_KEY = process.env.SUPABASE_SERVICE_KEY;
    if (!SB_URL || !SB_KEY) return res.status(503).json({ error: 'Supabase not configured', code: 'NO_SUPABASE' });
    const r = await safeFetch(
      `${SB_URL}/rest/v1/user_unresolved_loops?id=eq.${encodeURIComponent(id)}&user_id=eq.${encodeURIComponent(userId)}`,
      {
        method: 'PATCH',
        headers: {
          apikey: SB_KEY, Authorization: `Bearer ${SB_KEY}`,
          'Content-Type': 'application/json', Prefer: 'return=representation',
        },
        body: JSON.stringify({ status }),
      }
    );
    const rows = (r && r.ok) ? await r.json() : [];
    if (!Array.isArray(rows) || !rows.length) {
      return res.status(404).json({ error: 'loop not found (or not yours)', code: 'NOT_FOUND' });
    }
    console.log(`[E129] 未决事件状态更新 OK id=${id} status=${status}`);
    res.json({ ok: true, loop: rows[0] });
  } catch (e) {
    console.warn('[E129] PATCH loops error:', e && e.message);
    res.status(502).json({ error: 'loop update failed', code: 'WRITE_FAILED' });
  }
}

async function familiarMoodLogHandler(req, res) {
  if (!(await _e1635FamiliarGate(req, res))) return; // 🔒 E163.5 刀一（主公军令 2026-12-05）：灵宠付费硬门禁——匿名/未付费 ⇒ 403（先于登录判定：匿名亦 403）
  const userId = await _e129RequireUser(req);
  if (!userId) return res.status(401).json({ error: 'Login required', code: 'NO_TOKEN' });
  const body = req.body || {};
  const moodKey = _e123ActiveMood(body.moodKey || body.mood_key);
  if (!moodKey) {
    return res.status(400).json({ error: `moodKey required (one of ${[...E123_MOOD_WHITELIST].join(', ')})`, code: 'BAD_MOOD_KEY' });
  }
  let moonPhase = null;
  if (typeof body.moonPhase === 'string' && body.moonPhase.trim()) moonPhase = body.moonPhase.trim().slice(0, 24);
  let transitAspectId = null;
  if (typeof body.transitAspectId === 'string' && body.transitAspectId.trim()) transitAspectId = body.transitAspectId.trim().slice(0, 40);
  let logDate = null;
  if (typeof body.logDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(body.logDate)) logDate = body.logDate;
  try {
    const SB_URL = process.env.SUPABASE_URL;
    const SB_KEY = process.env.SUPABASE_SERVICE_KEY;
    if (!SB_URL || !SB_KEY) return res.status(503).json({ error: 'Supabase not configured', code: 'NO_SUPABASE' });
    const r = await safeFetch(`${SB_URL}/rest/v1/user_mood_logs`, {
      method: 'POST',
      headers: {
        apikey: SB_KEY, Authorization: `Bearer ${SB_KEY}`,
        'Content-Type': 'application/json', Prefer: 'return=representation',
      },
      body: JSON.stringify({
        user_id: userId,
        mood_key: moodKey,
        ...(moonPhase ? { moon_phase: moonPhase } : {}),
        ...(transitAspectId ? { transit_aspect_id: transitAspectId } : {}),
        ...(logDate ? { log_date: logDate } : {}),
      }),
    });
    const rows = (r && r.ok) ? await r.json() : [];
    if (!Array.isArray(rows) || !rows.length) {
      const code = r.status === 404 ? 'TABLE_PENDING' : 'WRITE_FAILED';
      return res.status(r.status === 404 ? 503 : 502).json({ error: 'mood log write failed', code });
    }
    res.status(201).json({ ok: true, log: rows[0] });
  } catch (e) {
    console.warn('[E129] POST mood-log error:', e && e.message);
    res.status(502).json({ error: 'mood log write failed', code: 'WRITE_FAILED' });
  }
}
// @companion-body-end
// 🆕 E170.2（主公军令 2026-12-15）：深思通道首字熔断接管（放在搬入体标记之外 ⇒ 不占 server.js 原位锚窗）。
//    _e1702IsBreak：识别 llmStream 抛出的首字熔断错误；_e1702FastMdl：快通道模型（FAST_CHAT_MODEL 可注入）；
//    _e1702FastTakeover：快通道流式 ⇒ 快通道非流式 ⇒ DeepSeek 降级（既有链路；严禁回头再碰 Hydrogen）。
//    熔断严格发生在任何 delta 落盘之前 ⇒ 接管输出即完整正文，前端零半截拼贴、零重复。
const _e1702IsBreak = (e) => !!(e && e.code === E1702_TTFT_CODE);
const _e1702FastMdl = () => (String(process.env.FAST_CHAT_MODEL || 'gemini-3.5-flash').trim() || 'gemini-3.5-flash');
async function _e1702FastTakeover(o) {
  const fastMdl = _e1702FastMdl();
  const _e196Gen = o.gen || FAMILIAR_CHAT_GEN_CONFIG_FAST; // 🛡️ E196：接管随生效档位上限（权益答疑 / 真值卡 / 塔罗轮 2048）
  const base = { systemText: o.systemText, messages: o.messages, signal: o.ctrl.signal, onDelta: o.onDelta, onStats: o.onStats };
  try {
    const t = await streamFamiliarChatGemini({ ...base, model: fastMdl, genConfig: _e196Gen });
    if (!t) throw new Error('E1702 fast stream empty');
    o.onModel(fastMdl + ':ttft-fallback');
    return t;
  } catch (e1) {
    if (o.ctrl.signal.aborted) throw e1;
    try {
      const t = await fetchFamiliarChatGeminiOnce({ ...base, model: fastMdl, genConfig: _e196Gen });
      o.onModel(fastMdl + ':ttft-fallback:once');
      return t;
    } catch (e2) {
      if (o.ctrl.signal.aborted) throw e2;
      try { o.res.write(`data: ${JSON.stringify({ meta: { ip: o.ip, name: o.name, model: 'deepseek-chat', fallback: true } })}\n\n`); } catch { /* noop */ }
      o.onModel('deepseek-chat');
      return streamFamiliarChatDeepSeek({ ...base, maxTokens: o.maxTokens }); // 🛡️ E196：DeepSeek 兜底随本轮档位（权益答疑 / 真值卡 / 塔罗轮 900，缺省 512）
    }
  }
}
// 🆕 E170.1（主公军令 2026-12-15）：快慢双模分流纯核加载器（真源 web/src/lib/e1701ChatRouting.mjs；
//    放在搬入体标记之外 ⇒ 不扰动 server.js 原位锚窗；fail-soft：核缺席 ⇒ 深思通道零降级）
let _e1701Mod = null;
async function _e1701RoutingCore() {
  try {
    if (!_e1701Mod) _e1701Mod = await import('../web/src/lib/e1701ChatRouting.mjs');
    return _e1701Mod;
  } catch {
    return null;
  }
}
  return {
    familiarChatHandler,
    E129_LOOP_STATUSES,
    familiarLoopsGetHandler,
    familiarLoopsPostHandler,
    familiarLoopsPatchHandler,
    familiarMoodLogHandler,
  };
}
