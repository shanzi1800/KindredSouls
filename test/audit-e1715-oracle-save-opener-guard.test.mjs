/**
 * 🐂 E171.5（主公军令 2026-12-21）定向单测：存图单发防重 × 首句防迟到覆盖 × 开场白时效/时段/单锚点 × 防回弹
 *   全 Mock、零真模型、零网络、零 DOM 渲染（纯核行为 ＋ 源码接线断言）。
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { execFileSync } from 'node:child_process';
import { createPersonaVoice } from '../companion/personaVoice.mjs';
import { pathToFileURL } from 'node:url';

const ROOT = join(import.meta.dirname, '..');
const read = (p) => readFileSync(join(ROOT, p), 'utf8');
const mod = (p) => import(pathToFileURL(join(ROOT, p)).href);
const K = await mod('web/src/lib/e1715OpenerGuard.mjs');
const LP = await mod('web/src/lib/e1641LivingProfile.mjs');
const HOT = await mod('web/src/lib/e1651Hotfix.mjs');

const SHEET = read('web/src/components/FamiliarChatSheet.tsx');
const POUCH = read('web/src/components/companion/CombinedPouchModal.tsx');
const SWE = read('web/src/lib/starWhisperCardExport.mjs');
const ROUTES = read('companion/routes.mjs');
const abortErr = () => Object.assign(new Error('share aborted'), { name: 'AbortError' });

// personaVoice 工厂（与 audit-e171 同款只读抽取 ctx；不触碰常驻总纲文本）
const CC = read('companion/chatContext.mjs');
const grab = (name) => { const i = CC.indexOf(`const ${name} = {`); const j = CC.indexOf('};', i) + 1; return (0, eval)(`(${CC.slice(i + `const ${name} = `.length, j)})`); };
const pv = createPersonaVoice({ FAM_SIGN_ZH: grab('FAM_SIGN_ZH'), FAMILIAR_CHAT_PERSONA: grab('FAMILIAR_CHAT_PERSONA'), FAMILIAR_PERSONA_LOCK: grab('FAMILIAR_PERSONA_LOCK'), FAM_LANG_NAME: grab('FAM_LANG_NAME') });

/* ═══════════════ ① 存图单发防重 ═══════════════ */
test('E171.5-① 存图单发防重：桌面端仅 <a download>×1 且零 navigator.share；移动端 share 成功/AbortError 零穿透下载；并发双点只导出 1 次', async () => {
  const blob = new Blob(['png'], { type: 'image/png' });
  const mkDeps = (shareImpl) => {
    const log = [];
    return {
      log,
      deps: {
        FileCtor: File,
        share: async () => { log.push('share'); if (shareImpl) throw shareImpl(); },
        download: () => { log.push('download'); },
      },
    };
  };
  // 桌面端（Mac Chrome / Windows / iPadOS 桌面态伪装但无触点）⇒ 一律下载、绝不分享
  for (const ua of ['Mozilla/5.0 (Macintosh; Intel Mac OS X 14_1) AppleWebKit/605.1.15 Version/17.1 Safari/605.1.15', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/120 Safari/537.36']) {
    const env = K.e1715ShareEnv({ userAgent: ua, maxTouchPoints: 0, share() {}, canShare: () => true }, File);
    assert.equal(env.mobile, false, `${ua.slice(0, 30)} 须判桌面`);
    assert.equal(K.e1715ShouldUseWebShare(env), false, '桌面端禁用系统分享面板');
    const { log, deps } = mkDeps(null);
    assert.equal(await K.e1715DeliverPng(blob, 'a.png', env, deps), 'downloaded');
    assert.deepEqual(log, ['download'], '桌面端：恰 1 次 <a download>，0 次 navigator.share');
  }
  // iPadOS 13+（Macintosh UA ＋ 多点触控）⇒ 仍按移动端
  assert.equal(K.e1715IsMobileNav({ userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15) Version/17.0 Safari/605.1.15', maxTouchPoints: 5 }), true, 'iPad 桌面态 UA 以触点补判');
  // 移动端可分享 ⇒ share 分支
  const iphone = K.e1715ShareEnv({ userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) Mobile/15E148', maxTouchPoints: 5, share() {}, canShare: () => true }, File);
  assert.deepEqual(iphone, { mobile: true, canShareFiles: true });
  {
    const { log, deps } = mkDeps(null);
    assert.equal(await K.e1715DeliverPng(blob, 'a.png', iphone, deps), 'shared');
    assert.deepEqual(log, ['share'], '分享成功 ⇒ 立即返回，零穿透 <a download>');
  }
  {
    const { log, deps } = mkDeps(abortErr);
    assert.equal(await K.e1715DeliverPng(blob, 'a.png', iphone, deps), 'aborted');
    assert.deepEqual(log, ['share'], '用户关闭分享面板（AbortError）⇒ 静默退出，零穿透 <a download>');
  }
  {
    const { log, deps } = mkDeps(() => new TypeError('share() requires transient activation'));
    assert.equal(await K.e1715DeliverPng(blob, 'a.png', iphone, deps), 'downloaded');
    assert.deepEqual(log, ['share', 'download'], '面板未能唤起（非用户取消）⇒ 允许回退下载 1 次');
  }
  // 移动端不可分享 ⇒ 下载 1 次
  {
    const env = K.e1715ShareEnv({ userAgent: 'Mozilla/5.0 (Linux; Android 13) Mobile', maxTouchPoints: 3, share: undefined, canShare: undefined }, File);
    assert.equal(env.canShareFiles, false);
    const { log, deps } = mkDeps(null);
    assert.equal(await K.e1715DeliverPng(blob, 'a.png', env, deps), 'downloaded');
    assert.deepEqual(log, ['download']);
  }
  // 并发双点：锁释放前第二次调用直接放弃 ⇒ 产物严格唯一
  {
    const lock = K.e1715CreateSaveLock();
    let exports = 0;
    const save = async () => {
      if (!lock.tryAcquire()) return false;
      try { await new Promise((r) => setTimeout(r, 15)); exports += 1; return true; } finally { lock.release(); }
    };
    const r = await Promise.all([save(), save(), save()]);
    assert.deepEqual(r, [true, false, false], '并发三连点 ⇒ 仅首次持锁导出');
    assert.equal(exports, 1, '产物严格唯一（1 张）');
    assert.equal(lock.tryAcquire(), true, '锁在 finally 释放后可再次获取'); lock.release();
  }
  // 源码接线：导出器持锁 ＋ 分流走纯核；入袋按钮同步锁 ＋ 禁用态 ＋ 阻止冒泡
  assert.ok(SWE.indexOf('if (!_e1715SaveLock.tryAcquire()) return false;') < SWE.indexOf('await renderAmuletToCanvas(') && /finally \{ _e1715SaveLock\.release\(\); \}/.test(SWE), '导出器：渲染前取锁、finally 释放');
  assert.ok(SWE.includes('e1715DeliverPng(blob, fileName, env,') && SWE.includes('e1715ShareEnv('), '导出分流收拢至 e1715OpenerGuard');
  assert.equal(/navigator\.share\(/.test(SWE) && /canShare\(\{ files: \[file\] \}\)/.test(SWE), false, '导出器内不再有裸 canShare 判定（互斥分支在纯核）');
  assert.ok(POUCH.includes('savingRef.current = true;') && POUCH.includes('disabled={alreadyStowedToday || stowed || saving}') && POUCH.includes('e.stopPropagation()'), '入袋按钮：同步锁＋禁用态＋阻止冒泡');
});

/* ═══════════════ ② 首句防覆盖竞态 ═══════════════ */
test('E171.5-② 首句防覆盖：情绪打卡进舱 ⇒ 异步开场白拦截不覆盖首句；普通态延迟 >5s 或旧世代号 ⇒ 静默丢弃', async () => {
  // 情绪锁定判据
  assert.equal(K.e1715MoodLocked({ helloMode: 'mood', activeMood: 'melancholy' }), true);
  assert.equal(K.e1715MoodLocked({ helloMode: 'p1queue', todayMood: 'radiant' }), true, 'P2 当日情绪队列首句同为情绪首句');
  assert.equal(K.e1715MoodLocked({ helloMode: 'plain', activeMood: null, todayMood: null }), false);
  assert.equal(K.e1715MoodLocked({ helloMode: 'daily' }), false);
  // 世代号闸：begin/bump/accept/abort
  const gate = K.e1715CreateOpenerGate();
  const t1 = gate.begin();
  assert.equal(gate.accept(t1.epoch), true);
  const t2 = gate.begin(); // 新一代（切情绪/切语言）⇒ 旧代中止
  assert.equal(t1.signal.aborted, true, '开新世代即中止上一代在途请求');
  assert.equal(gate.accept(t1.epoch), false, '旧世代号迟到响应 ⇒ 不接受');
  assert.equal(gate.accept(t2.epoch), true);
  gate.bump(); // 用户开聊/关窗
  assert.equal(t2.signal.aborted, true);
  assert.equal(gate.accept(t2.epoch), false);
  // 5s 硬超时：到点 abort ⇒ accept=false（迟到响应丢弃）
  const t3 = gate.begin();
  await new Promise((r) => setTimeout(() => { t3.controller.abort(); r(); }, 20));
  assert.equal(gate.accept(t3.epoch), false, '超时中止后迟到响应不被接受');
  // 落地裁决矩阵
  const base = { epochOk: true, open: true, moodLocked: false, userSpoke: false, timedOut: false };
  assert.equal(K.e1715AcceptOpener(base), true, '普通态·当前世代·未开聊 ⇒ 可落地');
  assert.equal(K.e1715AcceptOpener({ ...base, moodLocked: true }), false, '情绪打卡首句在场 ⇒ 拦截');
  assert.equal(K.e1715AcceptOpener({ ...base, epochOk: false }), false, '旧世代号 ⇒ 丢弃');
  assert.equal(K.e1715AcceptOpener({ ...base, userSpoke: true }), false, '用户已开聊 ⇒ 丢弃');
  assert.equal(K.e1715AcceptOpener({ ...base, open: false }), false, '舱已关 ⇒ 丢弃');
  assert.equal(K.e1715AcceptOpener({ ...base, timedOut: true }), false, '超时 ⇒ 丢弃');
  assert.ok(HOT.E1715_OPENER_TIMEOUT_MS <= 5000 && K.E1715_OPENER_TIMEOUT_MS <= 5000, '前端硬超时 ≤ 5s');
  assert.ok(HOT.E1651_PROBE_TIMEOUT_MS - HOT.E1651_BLESS_DEADLINE_MS >= HOT.E1651_DEADLINE_SLACK_MS, '服务端兜底祝福仍早于前端放弃 ≥2s');
  // 源码接线
  assert.ok(SHEET.includes('if (e1715MoodLock()) { e165ProbeRef.current = \'idle\'; return undefined; }'), '携带情绪进舱 ⇒ 不发异步开场白探针');
  assert.ok(SHEET.includes('const e165ProbeRequest = useCallback(async (cue: string) => {') && /e165ProbeRequest = useCallback\(async \(cue: string\) => \{[\s\S]{0,600}if \(e1715MoodLock\(\)\) return;/.test(SHEET), '探针入口：情绪锁定即返回');
  assert.ok(SHEET.includes('e1715AcceptOpener({') && SHEET.indexOf('e1715AcceptOpener({') < SHEET.lastIndexOf('setMsgs((prev) => {\n      if (prev.some((m) => m.ritual && String(m.ritual.cycleKey'), '落地前经世代号/开聊/情绪裁决');
  assert.ok(/if \(e1715MoodLock\(\) \|\| e1715UserSpokeRef\.current\) return prev;/.test(SHEET), '状态更新处不可逆守卫');
  assert.ok(SHEET.includes('e1715UserSpokeRef.current = true;') && SHEET.indexOf('e1715UserSpokeRef.current = true;') < SHEET.indexOf('setMsgs((prev) => [...prev, { id: uid, role: \'user\', text }'), '用户开聊即作废在途开场白');
  assert.ok(SHEET.includes('}, E1715_OPENER_TIMEOUT_MS);') && !SHEET.includes('AbortSignal.timeout(E1651_PROBE_TIMEOUT_MS)'), '探针改绑 AbortController 5s 硬超时（旧 15s 退役）');
  assert.ok(SHEET.includes("if (e1715MoodLock()) { e165ProbeRef.current = 'done'; return undefined; }"), '已留存仪式祝福不得顶替情绪首句');
});

/* ═══════════════ ③ 短期记忆时效闸 ═══════════════ */
test('E171.5-③ 短期记忆时效：>5 天或无时间戳的短期行程剔除出开场白上下文；3 天内近况保留', () => {
  const now = Date.now();
  const d = 24 * 3600 * 1000;
  // 新事件入库即带时间戳
  const r = LP.e1641Distill([{ role: 'user', content: '我下周去杭州出差三天' }], {}, 'zh', now);
  assert.deepEqual(r.profile.events, ['我下周去杭州出差三天']);
  assert.equal(r.profile.events_ts['我下周去杭州出差三天'], now, '事件首次入库时间戳');
  const back = LP.e1641ReadProfile({ companion_profile: LP.e1641ProfilePayload(r.profile) });
  assert.equal(back.events_ts['我下周去杭州出差三天'], now, '时间戳随画像持久化（零 DDL）');
  // 过滤矩阵
  const profile = {
    events: ['昨天到的上海', '六天前的杭州出差', '陈年旧出差（无时间戳）'],
    events_ts: { '昨天到的上海': now - 1 * d, '六天前的杭州出差': now - 6 * d },
    prefs: ['coffee'], avoid: [], tone: { n: 0 }, wishes: [{ text: 'w', date: '2026-12-21' }],
  };
  assert.deepEqual(K.e1715FreshEvents(profile, now), ['昨天到的上海'], '3 天内保留；>5 天与无时间戳剔除');
  assert.deepEqual(K.e1715FreshEvents({ events: ['杭州出差'] }, now), [], '老档无时间戳 ⇒ 一律剔除（fail-closed）');
  assert.deepEqual(K.e1715FreshEvents({ events: ['a'], events_ts: { a: now - 4 * d } }, now, 5 * d), ['a'], 'TTL 可放宽至 5 天上限内');
  assert.deepEqual(K.e1715FreshEvents({ events: ['a'], events_ts: { a: now - 6 * d } }, now, 30 * d), [], 'TTL 上限钳制 5 天');
  assert.deepEqual(K.e1715FreshEvents({ events: ['a'], events_ts: { a: now + 2 * d } }, now), [], '未来时间戳（坏档）剔除');
  const op = K.e1715OpenerProfile(profile, now);
  assert.deepEqual(op.events, ['昨天到的上海']);
  assert.deepEqual(op.prefs, ['coffee']); assert.equal(op.wishes.length, 1); assert.equal(profile.events.length, 3, '原画像不被改写');
  // 🐂 后继化（E171.10 主公军令 2026-12-22）：常规对话与开场白共用同一把保鲜尺子——_e1641Profile 在路由入口即经 e17110FreshProfile 过滤
  //   （E171.5 时点的「常规对话读完整画像」正是陈年出差漏网进正常聊天的根因，主公军令 E171.10 明令封口）
  const W = ROUTES;
  assert.ok(W.includes('profile: _e1715.e1715OpenerProfile(_e1641Profile, Date.now())'), '开场白路径使用新鲜度画像');
  assert.ok(W.includes('profile: _e1641Profile, now: Date.now(),') && W.includes('return _w.buildMemoryBlock(lang, {'), '常规对话记忆块读路由入口已过滤的画像');
  assert.ok(W.includes('_e164.lp.e17110FreshProfile(_e1641ProfileRaw, Date.now(), undefined, _e17110Back)') && W.includes('const _e1641Profile = _e17110FreshP.profile;'), '常规对话画像入口统一过 3 天保鲜闸（E171.10）');
});

/* ═══════════════ ④ 时段与单锚点守卫 ═══════════════ */
test('E171.5-④ 时段与单锚点：白昼禁夜间套话、禁地点冲突、单锚点 2–3 句（六语）；锚点优先级 情绪＞近况＞节气', () => {
  // 时段边界
  assert.equal(K.e1715Daypart(5), 'night'); assert.equal(K.e1715Daypart(6), 'day'); assert.equal(K.e1715Daypart(17), 'day');
  assert.equal(K.e1715Daypart(18), 'evening'); assert.equal(K.e1715Daypart(19), 'evening'); assert.equal(K.e1715Daypart(20), 'night');
  assert.equal(K.e1715DaypartOfLocalISO('2026-12-21T14:30', 22), 'day', '客户端本地时间优先');
  assert.equal(K.e1715DaypartOfLocalISO('', 21), 'night', '缺本地时间 ⇒ 回退小时');
  assert.equal(K.e1715Daypart(undefined), 'day', '未知 ⇒ 最严（白昼）');
  // 白昼禁令六语
  const MUST = {
    zh: ['不得出现', '今夜', '今晚', '2–3 句', '不得', '家中'],
    en: ['never say', 'tonight', '2–3', 'never say both'],
    fr: ['jamais', 'ce soir', '2 à 3', 'ne dis jamais à la fois'],
    es: ['nunca digas', 'esta noche', '2–3', 'nunca digas a la vez'],
    th: ['ห้ามพูดถึง', 'คืนนี้', '2–3', 'ห้ามพูดพร้อมกัน'],
    vi: ['tuyệt đối không nói', 'tối nay', '2–3', 'không được vừa nói'],
  };
  for (const [lang, needles] of Object.entries(MUST)) {
    const blk = K.e1715BuildOpenerBlock(lang, { daypart: 'day', ritualName: '冬至', homeCity: '上海' });
    for (const n of needles) assert.ok(blk.includes(n), `${lang} 白昼纪律块缺「${n}」`);
    assert.equal(blk.split('\n').length, 5, `${lang} 纪律块 5 行（标题＋锚点＋篇幅＋时段＋地点）`);
    const pure = K.e1715BuildOpenerBlock(lang, { daypart: 'day', homeCity: 'Springfield' });
    assert.equal(/[\u4e00-\u9fff]/.test(pure), lang === 'zh', `${lang} 单语纯净（零汉字串台）`);
  }
  const evening = K.e1715BuildOpenerBlock('zh', { daypart: 'evening' });
  assert.ok(evening.includes('可以提「今晚」'), '傍晚解禁「今晚」');
  // 夜间套话后验
  assert.equal(K.e1715HasNightPhrase('zh', '今晚在上海的家里，今夜长梦无眠'), true);
  assert.equal(K.e1715HasNightPhrase('zh', '下午好，记得喝口水'), false);
  assert.equal(K.e1715HasNightPhrase('en', 'Have a good afternoon'), false);
  assert.equal(K.e1715HasNightPhrase('en', 'Sleep well tonight'), true);
  // 单锚点优先级
  assert.deepEqual(K.e1715PickAnchor({ mood: 'melancholy', freshEvents: ['x'], ritualName: '冬至' }), { kind: 'mood', value: 'melancholy' }, '当日情绪 ＞ 近况 ＞ 节气');
  assert.deepEqual(K.e1715PickAnchor({ freshEvents: ['x'], ritualName: '冬至' }), { kind: 'recent', value: 'x' });
  assert.deepEqual(K.e1715PickAnchor({ ritualName: '冬至' }), { kind: 'ritual', value: '冬至' });
  const moodBlk = K.e1715BuildOpenerBlock('zh', { daypart: 'day', mood: 'melancholy', freshEvents: ['本周在杭州出差'], ritualName: '冬至' });
  assert.ok(moodBlk.includes('「低落」') && !moodBlk.includes('杭州出差'), '情绪锚点在场 ⇒ 近况不进开场白');
  const recentBlk = K.e1715BuildOpenerBlock('zh', { daypart: 'day', freshEvents: ['本周在杭州出差'], homeCity: '上海' });
  assert.ok(recentBlk.includes('「本周在杭州出差」') && recentBlk.includes('回到上海的家里'), '近况锚点＋地点禁令（外地出差 ≠ 上海家中）');
  // 精简总纲镜像（routes 祝福轮 buildFamiliarChatSystemPrompt 最小入参）：仅人设＋声纹律＋输出铁律，零运势/牌面/报告/处方块
  for (const lang of ['zh', 'en', 'th']) {
    const slimBase = pv.buildFamiliarChatSystemPrompt({
      ip: 'Milo', name: 'Milo', lang, mode: 'girlfriend', natal: {}, fortune: undefined, tarot: undefined, dailyTarot: null, trine: undefined, recentReport: undefined,
      genderCtx: undefined, displayName: null, activeMood: null, geoZone: undefined, livingContext: null, wellnessRx: null, wealthBlockText: '',
      clientTime: { localISO: '2026-12-21T14:30', timezone: 'Asia/Shanghai', formattedLocalTime: '12月21日 14:30' }, nameQuotaUsed: 0, emotionSignal: null, lastMicroAction: null,
      realtimeLock: undefined, localeLockHead: undefined, voiceCard: '', e171: { travel: false, lifestyle: false, weather: false, dailyCraft: false, emotion: false, tarot: false, deepEmotion: false, styleAsk: false },
    });
    assert.ok(slimBase.length > 200 && slimBase.length < 6000, `${lang} 精简总纲体量合理（${slimBase.length}）`);
    assert.equal(/【今日运势真值|【主人的本命底牌】[^未]|【主人最近解锁的付费报告|LIVING_AGENT_CONTEXT|最近一次微动作/.test(slimBase), false, `${lang} 精简总纲零拼盘块（运势/报告/节律/微动作块缺席）`);
  }
  // 服务端接线：祝福轮走独立开场白路径
  assert.ok(ROUTES.includes('_e1715.e1715BuildOpenerBlock(lang, { daypart: _e1715Daypart, mood: _e123Mood, freshEvents: _e1715Fresh, ritualName: _e165Ritual.name, homeCity: _e1715Home })'), '纪律块注入祝福轮');
  assert.ok(ROUTES.includes("_e1715.e1715DaypartOfLocalISO(_e142Time && _e142Time.localISO, undefined)"), '时段取客户端本地时间');
  assert.ok(ROUTES.includes("const _sun = (_e165Ritual.key === 'solar_return' && truth"), '太阳星座仅太阳回归日作锚点');
  assert.ok(/_e1715OpenerBlock \? _e1715OpenerBlock \+ '\\n\\n' : ''\}\$\{_e1715Base\}/.test(ROUTES) || ROUTES.includes('${_e1715OpenerBlock ? _e1715OpenerBlock + \'\\n\\n\' : \'\'}${_e1715Base}'), '祝福轮总纲＝纪律块＋精简总纲');
});

/* ═══════════════ ⑤ 防回弹守卫 ═══════════════ */
test('E171.5-⑤ 防回弹：常驻总纲 personaVoice 零改动；E171.5 提示词仅存在于开场白专属路径；E171_BUDGET 闸门仍在链上', () => {
  const head = execFileSync('git', ['show', 'HEAD:companion/personaVoice.mjs'], { cwd: ROOT, encoding: 'utf8' });
  // 🔴 后继化（E171.9 入编 2026-12-22）：E171.9 军令钦点 personaVoice 增补「云端昵称回读／占位词黑名单」两个纯函数
  //    ⇒ 整文件逐字节比对改为「常驻总纲拼装函数 buildFamiliarChatSystemPrompt 函数体」逐字节比对（提示词文本零新增字符的军令本意不变）
  const charter = (src) => (src.match(/\nfunction buildFamiliarChatSystemPrompt\([\s\S]*?\n\}\n/) || [''])[0];
  assert.ok(charter(head).length > 10000, '总纲拼装函数抽取成功');
  // 🔴 后继化（E188 入编 2026-12-28）：E188 军令钦点总纲增补「去书面腔 × 昼夜不乱」一行 ⇒ 比对前剔除该钦点行，其余函数体仍须与 HEAD 逐字节一致
  const e188Strip = (src) => src.replace(/^\s*'- 口吻须是伴侣随天象自然感应到的那般（「[^\n]*\n/m, '').replace(/^.*🩹 E188：去书面腔[^\n]*\n/m, ''); // 函数体内两处钦点：「今晚」→「此刻」改写行（两侧同剔）+ 去书面腔新增行
  assert.equal(e188Strip(charter(read('companion/personaVoice.mjs'))), e188Strip(charter(head)), '常驻总纲拼装函数体（除 E188 钦点两行外）与 HEAD 逐字节一致');
  for (const f of ['companion/personaVoice.mjs', 'companion/e171PromptSlim.mjs']) {
    const src = read(f).replace(/^\s*\/\/.*$/gm, '');
    assert.equal(/KS_|开场白纪律|Opening discipline|e1715/.test(src), false, `${f} 零 E171.5 开场白指令`);
  }
  const pkg = JSON.parse(read('package.json'));
  for (const k of ['test:fast', 'test:astro']) {
    assert.ok(pkg.scripts[k].includes('test/audit-e1715-oracle-save-opener-guard.test.mjs'), `${k} 已入编 E171.5`);
    assert.ok(pkg.scripts[k].includes('test/audit-e171-prompt-slimming.test.mjs'), `${k} 仍含 E171 预算闸`);
  }
  assert.equal(/window\.open\(/.test(read('web/src/lib/e1715OpenerGuard.mjs') + SHEET + POUCH + SWE), false, '零 window.open');
});
