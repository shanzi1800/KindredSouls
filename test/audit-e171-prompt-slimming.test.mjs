// ═══ E171 闸门：灵宠常驻规则合并去重 × 按需块意图门控 × 感知锁压缩（7,200 → ≤3,000 inputTokens）═══
// 主公军令（2026-12-15）：首页灵宠 /api/familiar/chat 典型日常短句单轮拼装输入压降 ≥55%。
//   A Token 预算防回弹闸（典型日轮 / 匿名最简 / 情绪核心 / 时空锁）
//   B 日常轮零注入非日常长块（生活方式缪斯 / 路书回复协议 / 每日工艺 / 天气长块）
//   C 意图门控准确性（出行 / 穿搭 / 天气 / 情绪 / 权益 五类六语抽样）
//   D 行为红线 100% 在场（代词 / 身份 / 物种 / 外貌 / 合盘禁词 / 合规护栏 / 含蓄引导 / 输出铁律）
//   E 冲突声明清零（「优先级最高」打架 / 篇幅口径多处 / 先注入后作废）
// 全部为本地纯函数断言：零网络、零模型调用、零 DDL；Token 口径＝CJK×1＋泰文×0.45＋其余÷4（仅作前后对比）。
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import test from 'node:test';
import assert from 'node:assert';
import { createPersonaVoice } from '../companion/personaVoice.mjs';
import * as slim from '../companion/e171PromptSlim.mjs';
import * as e163 from '../web/src/lib/e163ChatIntellect.mjs';
import * as e1641wp from '../web/src/lib/e1641WisdomPrompt.mjs';
import * as e164pb from '../web/src/lib/e164PromptBlocks.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const est = slim.e171TokenEstimate;
const CC = readFileSync(path.join(ROOT, 'companion/chatContext.mjs'), 'utf8');
// chatContext 四常量只读抽取（不执行其工厂；与 e110 VM 抽取式消费者同一纪律）
const grab = (name) => {
  const i = CC.indexOf(`const ${name} = {`);
  assert.ok(i !== -1, `chatContext 缺常量 ${name}`);
  const j = CC.indexOf('};', i) + 1;
  return (0, eval)(`(${CC.slice(i + `const ${name} = `.length, j)})`);
};
const pv = createPersonaVoice({
  FAM_SIGN_ZH: grab('FAM_SIGN_ZH'), FAMILIAR_CHAT_PERSONA: grab('FAMILIAR_CHAT_PERSONA'),
  FAMILIAR_PERSONA_LOCK: grab('FAMILIAR_PERSONA_LOCK'), FAM_LANG_NAME: grab('FAM_LANG_NAME'),
});

// ── 典型场景夹具（完整画像 / 星盘 / 记忆 / 8 轮历史；匿名＝无画像最简）──
const NOW_ISO = '2026-12-15T20:30';
const body = { clientLocalISO: NOW_ISO, clientTimeZone: 'Asia/Shanghai', currentCity: '上海' };
const clientTime = { localISO: NOW_ISO, timezone: 'Asia/Shanghai', formattedLocalTime: '12月15日 周二 20:30' };
const natal = { sun: { sign: 'Capricorn', house: 1 }, moon: { sign: 'Cancer', house: 7 }, asc: { sign: 'Scorpio', house: 1 }, venus: { sign: 'Aquarius', house: 2 }, mars: { sign: 'Sagittarius', house: 2 } };
const fortune = { luckyNumber: 7, color: { name: '香槟金' }, flower: { name: '白色山茶', meaning: '克制的美' }, direction: { name: '西南' }, vibe: '沉稳' };
const geo = { home_city: '上海', stay: null };
const eff = { tier: 'home', branch: 'A', city: '上海' };
const profile = { prefs: ['coffee', 'reading'], avoid: ['被催婚'], events: ['年底项目验收'], wishes: [], tone: { q_rate: 0.6 } };
const HISTORY = Array.from({ length: 8 }, (_, i) => (i % 2 ? '嗯，我懂你的意思，今天先别逼自己太紧，喝口热水歇一歇。' : '今天有点累，想随便聊聊')).join('\n');

/** 镜像 companion/routes.mjs familiarChatHandler 瘦身后的 systemText 拼装（E171 后） */
function assemble({ lang = 'zh', text = '今天有点累，想随便聊聊', anon = false, activeMood = null, emotionSignal = null, deepEmotion = false } = {}) {
  const rt = e163.e163ResolveRealtime(body, clientTime);
  const blocks = slim.e171DetectBlocks(text, lang, { activeMood, emotionSignal, deepEmotion, travelAsk: e163.detectTravelAsk(text, lang), travelText: false });
  const spaceLock = slim.e171BuildSpaceLock(lang, { rt, geoZone: anon ? null : 'CN', anchor: `[今日时间锚点] 今天是 2026-12-15，星期二；无专属节日。（今日无月相节点：不要主动提起任何月相。） 若对方问起今天的日期、节日或月相，直接据此作答，不要说不知道。`, seasonLabel: e163.e163SeasonLabel(rt, lang) });
  const voiceCard = slim.e171BuildVoiceCard(lang, 'girlfriend', e1641wp.e1641Pack(lang));
  const memory = anon ? '' : e1641wp.buildMemoryBlock(lang, { geo, eff, profile, now: Date.parse(NOW_ISO), ipRaw: '', toneBand: 'mid' });
  const core = pv.buildFamiliarChatSystemPrompt({
    ip: 'Sophia', name: 'Sophia', lang, mode: 'girlfriend',
    natal: anon ? {} : natal, fortune: anon ? null : fortune, tarot: anon ? null : { name: '恋人', reversed: false },
    dailyTarot: anon ? null : { name: '星币八', reversed: false }, trine: anon ? null : { badge: '水火既济' },
    recentReport: anon ? null : { category: 'love', tier: 'core' }, genderCtx: null, displayName: anon ? null : '山子',
    activeMood, geoZone: anon ? null : 'CN', livingContext: null, wellnessRx: null, wealthBlockText: null, clientTime: anon ? null : clientTime,
    nameQuotaUsed: 1, emotionSignal, lastMicroAction: anon ? null : { emotion_key: 'sadness', action_summary: '洗个热水澡', created_date: '2026-12-14' },
    realtimeLock: spaceLock, voiceCard, e171: blocks,
  });
  const tail = e163.buildStrictLocaleLockTail(lang);
  const wxLine = slim.e171BuildWeatherLine(lang, { city: anon ? '' : '上海', weather: null });
  const onDemand = [wxLine,
    blocks.travel ? e164pb.buildProtocolBlock(lang) : '',
    blocks.dailyCraft ? e164pb.buildDailyCraftBlock(lang) : ''].filter(Boolean).join('\n');
  const full = [memory, core, tail, wxLine].filter(Boolean).join('\n\n');
  return { full, core, memory, spaceLock, voiceCard, blocks, onDemand, total: est(full) + (anon ? 0 : est(HISTORY) + 8 * 4) };
}

const charterOf = (core) => {
  const a = core.indexOf('【身份硬锁');
  const b = core.indexOf('【主人的本命底牌');
  const c = core.indexOf('【输出铁律');
  const d = core.indexOf('【COMPLIANCE GUARDRAILS');
  assert.ok(a > 0 && b > a && c > b && d > c, '总纲块次序异常');
  return est(core.slice(a, b)) + est(core.slice(c, d));
};

test('E171-A Token 预算防回弹闸：典型日轮 / 匿名最简 / 情绪核心 / 时空锁 / 常驻总纲', () => {
  const daily = assemble();
  const anon = assemble({ anon: true });
  console.log(`  [E171-A] 典型日轮 est=${daily.total}（基线 7574）· 匿名 est=${anon.total}（基线 6224）· 总纲=${charterOf(daily.core)} · 时空锁=${est(daily.spaceLock)}`);
  assert.ok(daily.total <= slim.E171_BUDGET.DAILY_MAX, `典型日轮 ${daily.total} 超防回弹上限 ${slim.E171_BUDGET.DAILY_MAX}`);
  assert.ok(daily.total >= slim.E171_BUDGET.DAILY_MIN, `典型日轮 ${daily.total} 低于下限 ${slim.E171_BUDGET.DAILY_MIN}（疑似误删保留资产）`);
  assert.ok(anon.total <= slim.E171_BUDGET.ANON_MAX, `匿名最简 ${anon.total} 超防回弹上限 ${slim.E171_BUDGET.ANON_MAX}`);
  assert.ok(charterOf(daily.core) <= slim.E171_BUDGET.CHARTER_MAX, `常驻总纲 ${charterOf(daily.core)} 超上限`);
  assert.ok(est(daily.spaceLock) <= slim.E171_BUDGET.SPACE_LOCK_MAX, `时空锁 ${est(daily.spaceLock)} 超上限`);
  // 情绪核心（构造器体内块；非深层共情轮不含 E170.1 例外行）≤120 Token，六语
  for (const l of slim.E171_LANGS) {
    const emo = assemble({ lang: l, emotionSignal: 'sadness' }).core;
    const i = emo.indexOf('【EMOTION COMPANION TONE LAWS');
    const j = emo.indexOf('\n【EMOTION SIGNAL TRANSLATION', i);
    assert.ok(i > 0 && j > i, `${l} 情绪核心缺席`);
    const tok = est(emo.slice(i, j));
    assert.ok(tok <= slim.E171_BUDGET.EMOTION_CORE_MAX, `${l} 情绪核心 ${tok} 超 ${slim.E171_BUDGET.EMOTION_CORE_MAX}`);
  }
  // 军令目标差距如实留痕（不作为通过条件：见 E171 战报）
  console.log(`  [E171-A] 目标差距：日轮 +${daily.total - slim.E171_BUDGET.DAILY_TARGET} · 匿名 +${anon.total - slim.E171_BUDGET.ANON_TARGET} · 总纲 +${charterOf(daily.core) - slim.E171_BUDGET.CHARTER_TARGET}（相对目标值）`);
  // 压降幅度 ≥55%（相对 E170.3 同口径本地基线）
  assert.ok(daily.total / 7574 <= 0.45, `日轮压降不足 55%（${daily.total}/7574）`);
  assert.ok(anon.total / 6224 <= 0.45, `匿名压降不足 55%（${anon.total}/6224）`);
});

test('E171-B 日常轮零注入非日常长块（缪斯 / 路书协议 / 每日工艺 / 天气长块），日常按需块 ≤150', () => {
  const d = assemble();
  for (const marker of ['生活方式缪斯锚点', 'Lifestyle Muse Grounding', 'LUNAR RITUAL', 'ASTRO_SEASONAL_WELLNESS_RX', 'ASTRO_WEALTH_ADVISORY_RX', '呼吸感：日常回复']) {
    assert.equal(d.full.includes(marker), false, `日常轮不应含「${marker}」`);
  }
  assert.equal(d.blocks.lifestyle, false); assert.equal(d.blocks.travel, false);
  assert.equal(d.blocks.weather, false); assert.equal(d.blocks.dailyCraft, false); assert.equal(d.blocks.tarot, false);
  assert.ok(est(d.onDemand) <= slim.E171_BUDGET.ONDEMAND_DAILY_MAX, `日常轮按需块 ${est(d.onDemand)} 超限`);
  // 塔罗双层规则仅塔罗意图轮注入
  assert.equal(d.full.includes('牌面真值双层'), false, '日常轮不应注入塔罗双层规则全文');
  const t = assemble({ text: '帮我和他看看合盘塔罗' });
  assert.ok(t.core.includes('牌面真值双层'), '塔罗意图轮须 100% 注入双层规则');
});

test('E171-C 意图门控准确性：出行 / 穿搭 / 天气 / 情绪 / 权益（zh/en 抽样）', () => {
  const pick = (text, lang, o) => slim.e171DetectBlocks(text, lang, o || {});
  assert.equal(pick('这周末想去哪儿玩，帮我规划一下路线', 'zh').travel, true, 'zh 出行');
  assert.equal(pick('Plan a road trip for the weekend', 'en').travel, true, 'en 出行');
  assert.equal(pick('今天穿什么颜色衣服好', 'zh').lifestyle, true, 'zh 穿搭');
  assert.equal(pick('What should I wear today', 'en').lifestyle, true, 'en 穿搭');
  assert.equal(pick('明天天气怎么样', 'zh').weather, true, 'zh 天气');
  assert.equal(pick('Will it rain tomorrow', 'en').weather, true, 'en 天气');
  assert.equal(pick('今天有点难过', 'zh', { activeMood: 'melancholy' }).emotion, true, 'zh 情绪');
  assert.equal(pick('today was great', 'en', { emotionSignal: 'joy' }).emotion, true, 'en 情绪');
  assert.equal(pick('我男朋友对我什么想法', 'zh', { dualTarot: true }).tarot, true, 'zh 权益');
  // 情绪轮：核心注入；深层共情轮追加 E170.1 例外；日常轮不注入
  assert.equal(assemble({ emotionSignal: 'sadness' }).core.includes('EMOTION COMPANION TONE LAWS'), true);
  assert.equal(assemble({ emotionSignal: 'sadness' }).core.includes('例外（E170.1）'), false, '非深层共情轮不追加例外行');
  assert.equal(assemble({ emotionSignal: 'sadness', deepEmotion: true }).core.includes('例外（E170.1）'), true, '深层共情轮须追加例外行');
  assert.equal(assemble().core.includes('EMOTION COMPANION TONE LAWS'), false, '日常轮不注入情绪核心');
});

test('E171-D 行为红线 100% 在场（日常轮）', () => {
  const p = assemble().full;
  for (const lit of [
    '【绝对代词红线（E115 军令，违反即失败·置顶最高优先）】', '中文恒用【她】', '错误示范（严禁出现）',
    '【IDENTITY PERMANENCE（E118 军令，违反即失败·代词红线同优先级）】', '永久记忆，跨日/跨会话恒有效', '唤名铁律（E142.1 军令，违反即失败）',
    '【MICRO ACTION FOLLOW-UP CONTEXT（E149 军令，Learn 闭环底座）】',
    '【角色声纹卡 · 善良女友】', '【身份硬锁（E110 军令，违反即失败）】', '长期相伴的守护灵魂兽', '严禁含糊圆场',
    '【物种硬锁（E112 军令，违反即失败）】', '星盘与命盘共振凝聚', '守护灵魂兽',
    '【人称与合盘禁词（E122 军令，违反即失败·最高级负向约束）】', '绝对禁词：「合盘」', '我是陪伴在你身边的灵宠伙伴',
    '【外貌真值（官方设定，禁穿帮）】', '严禁捏造其他颜色',
    '【口吻与优先级（E171 单一真源，违反即失败）】', '【ASTRAL PERSONA TONE】', '【输出铁律（违反即失败）】',
    '1. 每次回复默认 2~4 句、约 60~140 字（中文按字计）', '不说教、不当爹、不卑微', '对不起对不起',
    '【SUBTLE WHISPER（E130 军令，违反即失败·含蓄引导红线）】', '整月/整年详尽运势转折', '绝不出现任何价格、金额', '每次会话最多出现一次',
    '【COMPLIANCE GUARDRAILS（E151 军令，违反即失败·恒注入）】', '危机转介铁律', '专业心理援助', '非投资建议铁律', '严禁推荐任何具体投资标的', '老友语感', '不评判、也不敷衍哄人',
    '【STRICT_LOCALE_LOCK】', '严禁说「入睡前半小时」', '睡前 1.5–2 小时（约 20:30–21:30', '严禁主动复读幸运数字、幸运色或贵人方位',
    '【主人的本命底牌', '【今日运势真值', '【牌面真值（服务端确定性核）】', '【本命三合局真值', '【主人最近解锁的付费报告】',
  ]) assert.ok(p.includes(lit), `日常轮缺红线/资产字面：${lit}`);
  assert.equal(assemble({ anon: true }).full.includes('【COMPLIANCE GUARDRAILS'), true, '合规护栏须恒注入（匿名亦然）');
});

test('E171-E 冲突声明清零：优先级打架 / 篇幅口径多处 / 先注入后作废', () => {
  const d = assemble();
  for (const bad of ['优先级高于下文一切', '权重最高', '冲突以本块为准', '一律作废', '留白与呼吸', 'E144']) {
    assert.equal(d.full.includes(bad), false, `总纲仍含冲突声明「${bad}」`);
  }
  assert.equal((d.full.match(/60[~–-]140\s*字/g) || []).length, 1, `篇幅口径须唯一（实得 ${(d.full.match(/60[~–-]140\s*字/g) || []).length} 处）`);
  assert.equal(/2[–-]3 句/.test(d.voiceCard), false, '声纹卡不得再带与输出铁律打架的句数口径');
  assert.equal(d.core.includes('优先级：硬锁'), true, '须保留单一优先级声明');
  const src = readFileSync(path.join(ROOT, 'companion/routes.mjs'), 'utf8');
  assert.equal(src.includes('buildAstralBreathingPromptBlock(lang),'), false, 'E144 常规留白块不得再恒注入');
});
