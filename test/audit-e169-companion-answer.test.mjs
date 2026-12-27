/**
 * ╔════════════════════════════════════════════════════════════════════════════════════╗
 * ║  audit-e169-companion-answer —— 灵宠全付费权益答疑 × 双塔罗归属解惑 × 深层共情与跨日记忆回声 ║
 * ║  主公军令 2026-12-14（入链：e165 段尾，全链 134 段不变；test:fast 同步入编）                 ║
 * ╚════════════════════════════════════════════════════════════════════════════════════╝
 *  ① 权益答疑：问月通/报告/年报权益 ⇒ 命中权益指引；块内零价格数字＋机械客服尾缀禁令在座。
 *  ② 双塔罗归属：问「为什么两张牌不一样 / 换人测今日牌没变」⇒ 准确区分「档案长期底牌」与「本人当日流日牌」。
 *  ③ 深层共情：情绪脆弱场景触发深层共情档（先接住少说教）；非相关闲聊零命中零注入（不拖慢首字）。
 *  ④ 跨日回声：当日倾诉不当轮回访；跨自然日后合适时机回访一次；当日不重复；E129 回溯在座则让位。
 *  ⑤ 接线完备（E165.1 血训「纯核绿 ≠ 已接线」）：senseMemory / personaVoice 真导出，routes 真解构、真消费。
 *  🔴 纪律：零 DDL、零网络、零本机大模型；本文件不启任何服务。
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

import * as E169 from '../web/src/lib/e169CompanionAnswer.mjs';
import { e1641ReadProfile, e1641Distill, e1641ProfilePayload } from '../web/src/lib/e1641LivingProfile.mjs';
import { E162_SKU_PERKS } from '../web/src/lib/e162Sku.mjs';
import { createSenseMemory } from '../companion/senseMemory.mjs';
import { createPersonaVoice } from '../companion/personaVoice.mjs';
// 🔴 后继化 E178（入编 2026-12-27）：售后轮跳过权益块 ⇒ E169 路由段实跑需注入同源售后判定句柄
import { e178SupportIntent } from '../companion/e178Compliance.mjs';
import { readServerWithCompanion } from './tools/companion_src.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8');
const LANGS = ['zh', 'en', 'fr', 'es', 'th', 'vi'];
const SERVER = readServerWithCompanion();
const ROUTES = read('companion/routes.mjs');

/* ═══════════════ ① 全付费权益按需答疑 ═══════════════ */

test('E169-①a 权益意图命中：月通/一次性报告/月报/年报/订阅/解锁/区别（六语）', () => {
  const hit = {
    zh: ['月通和一次性报告有什么区别？', '年报包含什么权益？', '订阅后可以解锁哪些内容？', '月报是永久的吗？'],
    en: ['What is the difference between the monthly pass and a single report?', "What's included in the annual report?", 'Can I cancel my subscription anytime?'],
    fr: ['Quelle est la différence entre le pass mensuel et un rapport unique ?', 'Que comprend le rapport annuel ?'],
    es: ['¿Cuál es la diferencia entre el pase mensual y un informe único?', '¿Qué incluye el informe anual?'],
    th: ['สมาชิกรายเดือนกับรายงานเจาะลึกต่างกันอย่างไร', 'รายงานรายปีรวมอะไรบ้าง'],
    vi: ['Thẻ tháng khác gì báo cáo chuyên sâu một lần?', 'Quyền lợi gói năm bao gồm những gì?'],
  };
  for (const lang of LANGS) for (const q of hit[lang]) {
    assert.equal(E169.e169DetectIntents(q, lang).entitlement, true, `${lang} 应命中权益意图：${q}`);
  }
});

test('E169-①b 权益块：四档定位真源对齐付费墙权益行、零价格数字、带机械客服尾缀禁令', () => {
  for (const lang of LANGS) {
    const block = E169.e169BuildEntitlementBlock(lang);
    // 四档齐备（名称 ＋ 时间跨度 ＋ 权益行）
    for (const sku of E169.E169_TIER_ORDER) {
      assert.ok(block.includes(E169.E169_TIER_NAMES[sku][lang]), `${lang} 缺档名 ${sku}`);
      assert.ok(block.includes(E169.E169_TIER_SPAN[sku][lang]), `${lang} 缺时间跨度 ${sku}`);
      // 🔴 后继化（E170.1 入编 2026-12-15）：注入块权益行经口语化重述（e169ChatPerks），真源行本身逐字不动（下一段校验）
      for (const perk of E169.e169ChatPerks(sku, lang)) assert.ok(block.includes(perk), `${lang} ${sku} 缺权益行：${perk}`);
    }
    // 权益行真源＝E162_SKU_PERKS（仅剔除折扣数字行，不得增删改其余）
    for (const sku of E169.E169_TIER_ORDER) {
      const truth = E162_SKU_PERKS[sku][lang];
      assert.ok(E169.e169TierPerks(sku, lang).every((p) => truth.includes(p)), `${sku}/${lang} 出现真源外权益行`);
      assert.ok(E169.e169TierPerks(sku, lang).length >= truth.length - 1, `${sku}/${lang} 权益行被误删`);
    }
    // 零价格数字（E130 神圣净土同源）
    assert.ok(!/\$\s?\d/.test(block), `${lang} 权益块出现价格：${(block.match(/\$\s?\d[^\n]{0,12}/) || [''])[0]}`);
    // 机械客服尾缀禁令在座
    for (const tail of E169.E169_CS_TAILS[lang]) assert.ok(block.includes(tail), `${lang} 缺客服尾缀黑名单：${tail}`);
    assert.ok(/E169/.test(block), `${lang} 缺军令标识`);
  }
});

/* ═══════════════ ② 报告主牌 vs 今日流日塔罗 ═══════════════ */

test('E169-②a 双牌意图命中：两张牌不一样 / 换人测今日牌没变 / 塔罗怎么变了（六语）', () => {
  const hit = {
    zh: ['为什么报告里的塔罗和今日塔罗不一样？', '换了个人测，为什么今日牌没变？', '塔罗怎么变了？'],
    en: ['Why are the two tarot cards different?', 'I tested with someone else — why is my daily card the same?', 'Why did the tarot change?'],
    fr: ['Pourquoi les deux cartes de tarot sont différentes ?', 'J’ai testé avec une autre personne, pourquoi la carte du jour n’a pas changé ?'],
    es: ['¿Por qué las dos cartas de tarot son distintas?', 'Probé con otra persona, ¿por qué la carta del día no cambió?'],
    th: ['ทำไมไพ่สองใบไม่เหมือนกัน', 'เปลี่ยนคนมาวัด ทำไมไพ่วันนี้ไม่เปลี่ยน'],
    vi: ['Tại sao hai lá bài khác nhau?', 'Đổi người đo rồi, tại sao bài hôm nay vẫn vậy?'],
  };
  for (const lang of LANGS) for (const q of hit[lang]) {
    assert.equal(E169.e169DetectIntents(q, lang).dualTarot, true, `${lang} 应命中双牌意图：${q}`);
  }
});

test('E169-②b 双牌块：区分「档案长期底牌」与「本人当日个人流日」，当日固定、换人不乱', () => {
  const b = E169.e169BuildDualTarotBlock('zh');
  assert.ok(/报告主牌＝长期底牌/.test(b) && /跟着「这份档案」走/.test(b), '须点明主牌归属＝当前测算档案');
  assert.ok(/今日塔罗＝今日流日牌/.test(b) && /主人本人/.test(b) && /一天之内固定不变/.test(b), '须点明今日牌归属＝本人当日');
  assert.ok(/换对方来测、换一份报告，都不会改掉主人自己的今日牌/.test(b), '须明示换人测算不改本人今日牌');
  assert.ok(!/合盘/.test(b), 'E122 禁词「合盘」零出现');
  assert.ok(!/零点|算法|散列/.test(b.split('不要提算法')[0]), '不得承诺「当地零点」等与仓库行为不符的说法');
  for (const lang of LANGS) {
    const blk = E169.e169BuildDualTarotBlock(lang);
    assert.ok(blk.length > 200 && /E169/.test(blk), `${lang} 双牌块缺失`);
  }
  const en = E169.e169BuildDualTarotBlock('en');
  assert.ok(/Report card = the long-term base card/.test(en) && /stays fixed for the whole day/.test(en), 'en 口径同构');
});

/* ═══════════════ ③ 深层共情触发与克制分频 ═══════════════ */

test('E169-③a 泪点信号命中：委屈 / 疲惫 / 压力 / 被误解 / 感情摩擦 / 独处软肋（六语）', () => {
  const hit = {
    zh: ['今天真的好委屈，没人懂我', '太累了，感觉撑不住了', '跟他吵架了，心里堵得慌'],
    en: ["I'm so tired of holding everything in, no one understands me", 'We had a fight and I feel so alone'],
    fr: ['Je suis épuisée, personne ne me comprend', 'On s’est disputés, je me sens si seule'],
    es: ['Estoy agotada de todo, nadie me entiende', 'Nos peleamos y me siento tan sola'],
    th: ['เหนื่อยมาก ไม่มีใครเข้าใจฉัน', 'ทะเลาะกันแล้วรู้สึกเหงามาก'],
    vi: ['Mệt quá rồi, không ai hiểu mình', 'Cãi nhau xong em thấy cô đơn quá'],
  };
  for (const lang of LANGS) for (const q of hit[lang]) {
    assert.equal(E169.e169DetectIntents(q, lang).deepEmotion, true, `${lang} 应命中泪点：${q}`);
  }
});

test('E169-③b 深层共情块：先接住少说教、不催泪、六语原生（无中英串台）', () => {
  const zh = E169.e169BuildDeepEmpathyBlock('zh', 0);
  assert.ok(/先接住，少说教/.test(zh) && /不列建议清单、不讲大道理/.test(zh), '须先接住少说教');
  assert.ok(/微动作/.test(zh) && /在本档整体让位/.test(zh), '微动作须整体让位'); // 🔴 后继化（E170.1 入编 2026-12-15）：深层共情去打卡化 ⇒ 微动作由「至多一句」改为「整体让位、零时间点任务」
  assert.ok(/不夸张、不煽情、不堆苦情词/.test(zh), '须禁煽情堆砌');
  assert.ok(!/跨日回声/.test(zh), '无回声时不夹带回访指令');
  for (const lang of LANGS) {
    const blk = E169.e169BuildDeepEmpathyBlock(lang, 0);
    assert.ok(blk.length > 200 && /E169/.test(blk), `${lang} 深层共情块缺失`);
    if (lang !== 'zh') assert.ok(!/[\u4e00-\u9fff]/.test(blk), `${lang} 深层共情块夹杂中文（中式苦情直译）`);
  }
});

test('E169-③c 克制分频：普通闲聊零命中零注入，检测为纯同步（不拖慢首字路径）', () => {
  const smallTalk = {
    zh: ['今天天气不错', '早上好', '帮我看看今天适合穿什么', '现在几点了'],
    en: ['Good morning', 'Lovely weather today', 'What should I wear today?'],
    fr: ['Bonjour', 'Il fait beau aujourd’hui', 'Que dois-je porter aujourd’hui ?'],
    es: ['Buenos días', 'Hace un día precioso', '¿Qué me pongo hoy?'],
    th: ['อรุณสวัสดิ์', 'วันนี้อากาศดี', 'วันนี้ใส่อะไรดี'],
    vi: ['Chào buổi sáng', 'Hôm nay thời tiết đẹp', 'Hôm nay nên mặc gì?'],
  };
  for (const lang of LANGS) for (const q of smallTalk[lang]) {
    const it = E169.e169DetectIntents(q, lang);
    assert.deepEqual(it, { entitlement: false, dualTarot: false, deepEmotion: false }, `${lang} 闲聊误命中：${q}`);
  }
  // 意图检测同步返回（非 Promise）⇒ 路由内零 await
  const r = E169.e169DetectIntents('你好', 'zh');
  assert.ok(typeof r === 'object' && typeof r.then !== 'function', '意图检测须同步');
  // 路由内三类块均在命中条件分支内拼接（未命中 ⇒ 空串零注入）
  const seg = ROUTES.slice(ROUTES.indexOf('// 🆕 E169（主公军令 2026-12-14）：按需答疑块'));
  const iife = seg.slice(seg.indexOf('+ (function () {'), seg.indexOf("})()", seg.indexOf('+ (function () {')) + 4);
  // 🔴 后继化 E178（入编 2026-12-27）：意图门控条件追加售后豁免（售后求助不让纯档位说明覆盖）
  assert.ok(/if \(_e169It\.entitlement[^{]*\) \{[\s\S]*?e169BuildEntitlementBlock/.test(iife), '权益块须受意图门控');
  assert.ok(/if \(_e169It\.dualTarot\) \{[\s\S]*?e169BuildDualTarotBlock/.test(iife), '双牌块须受意图门控');
  assert.ok(/if \(_e169Deep\) \{[\s\S]*?buildE169DeepEmpathyBlock/.test(iife), '深层共情块须受泪点门控');
  assert.ok(/return _b\.length \?/.test(iife), '未命中须返回空串（零注入）');
});

/* ═══════════════ ④ 跨日记忆回声 ═══════════════ */

test('E169-④a 回访裁决：当日倾诉不当轮回访；跨自然日回访一次；当日不重复；过期/E129/仪式让位', () => {
  const captured = E169.e169CaptureEcho(null, '今天真的好委屈，没人懂我', '2026-12-10', 'sadness', Date.parse('2026-12-10T12:00:00Z'));
  assert.equal(captured.text, '今天真的好委屈，没人懂我');
  assert.equal(captured.date, '2026-12-10');
  // 当日 ⇒ 不回访
  assert.equal(E169.e169EchoDecision(captured, { todayISO: '2026-12-10', sessionOpen: true }).fire, false, '当日倾诉不当轮回访');
  // 次日会话首击 ⇒ 回访（ageDays=1）
  const d1 = E169.e169EchoDecision(captured, { todayISO: '2026-12-11', sessionOpen: true });
  assert.equal(d1.fire, true); assert.equal(d1.ageDays, 1);
  // 次日非首击、非轻话题 ⇒ 不回访（有分寸）
  assert.equal(E169.e169EchoDecision(captured, { todayISO: '2026-12-11', lightTurn: false }).fire, false);
  // 次日轻话题轮 ⇒ 回访
  assert.equal(E169.e169EchoDecision(captured, { todayISO: '2026-12-11', lightTurn: true }).fire, true);
  // E129 未决事件回溯在座 ⇒ 让位
  assert.equal(E169.e169EchoDecision(captured, { todayISO: '2026-12-11', sessionOpen: true, loopActive: true }).fire, false);
  // 当日已问 ⇒ 不重复
  const asked = E169.e169MarkEchoAsked(captured, '2026-12-11');
  assert.equal(asked.asked_date, '2026-12-11');
  assert.equal(E169.e169EchoDecision(asked, { todayISO: '2026-12-11', sessionOpen: true }).fire, false, '同日不重复回访');
  assert.equal(E169.e169EchoDecision(asked, { todayISO: '2026-12-12', sessionOpen: true }).fire, true, '隔日可再回访');
  // 过期（>14 天）⇒ 不回访
  assert.equal(E169.e169EchoDecision(captured, { todayISO: '2026-12-25', sessionOpen: true }).fire, false);
  // 坏形状 fail-closed
  assert.equal(E169.e169ReadEcho({ text: 'x' }), null);
  assert.equal(E169.e169ReadEcho(null), null);
  // 同句去重
  assert.equal(E169.e169CaptureEcho(captured, '今天真的好委屈，没人懂我', '2026-12-11', 'sadness', 0).date, '2026-12-10');
});

test('E169-④b 回声单槽随活体画像读写透传（零 DDL；蒸馏与落盘不丢槽）', () => {
  const echo = { text: '跟他吵架了，心里堵得慌', date: '2026-12-10', emotion: 'anger', ts: 1, asked_date: '' };
  const p = e1641ReadProfile({ companion_profile: { prefs: ['咖啡'], echo } });
  assert.deepEqual(p.echo, echo, '读档须带回回声槽');
  const dist = e1641Distill([{ role: 'user', content: '今天想喝点茶' }], p, 'zh', 2);
  assert.deepEqual(dist.profile.echo, echo, '蒸馏须原样透传回声槽');
  const pay = e1641ProfilePayload({ ...p, prefs: ['咖啡'] });
  assert.deepEqual(pay.echo, echo, '落盘载荷须含回声槽');
  assert.equal(e1641ProfilePayload(e1641ReadProfile({})).echo, undefined, '无回声不写键');
});

test('E169-④c 深层共情块回声行：有回声才追加，且带分寸约束', () => {
  const withEcho = E169.e169BuildDeepEmpathyBlock('zh', 3);
  assert.ok(/跨日回声/.test(withEcho) && /3 天前/.test(withEcho), '回声行须带天数');
  assert.ok(/只问一次/.test(withEcho) && /不想谈就顺势放下/.test(withEcho), '回声行须带分寸约束');
  assert.ok(!/跨日回声/.test(E169.e169BuildDeepEmpathyBlock('zh', 0)), '无回声不追加');
  for (const lang of LANGS) assert.ok(/E169/.test(E169.e169BuildDeepEmpathyBlock(lang, 2)), `${lang} 回声行缺失`);
});

/* ═══════════════ ⑤ 接线完备 ═══════════════ */

test('E169-⑤a 真导出：senseMemory._e169Core 加载真核；personaVoice.buildE169DeepEmpathyBlock 装配月亮底色', async () => {
  const sm = createSenseMemory({});
  assert.equal(typeof sm._e169Core, 'function');
  const core = await sm._e169Core();
  assert.ok(core && typeof core.e169DetectIntents === 'function', '真核须可加载');
  const pv = createPersonaVoice({ FAM_SIGN_ZH: { Cancer: '巨蟹座' } });
  assert.equal(typeof pv.buildE169DeepEmpathyBlock, 'function');
  const blk = pv.buildE169DeepEmpathyBlock(core, 'zh', 'Cancer', 2);
  assert.ok(/月亮落在巨蟹座/.test(blk) && /深层共情档/.test(blk) && /跨日回声/.test(blk), '月亮底色行＋六语块＋回声行齐备');
  assert.equal(pv.buildE169DeepEmpathyBlock(null, 'zh', 'Cancer', 0), '', '核缺席 ⇒ 空串零注入');
  const en = pv.buildE169DeepEmpathyBlock(core, 'en', 'Cancer', 0);
  assert.ok(/moon is in Cancer/.test(en) && !/[\u4e00-\u9fff]/.test(en), 'en 月亮行不夹中文');
});

test('E169-⑤b 真接线：routes 解构并消费；意图判定→回声裁决/捕获→后缀块链路实跑', async () => {
  // 解构在座（guard-billing-injection 同口径的行为级复核）
  assert.ok(/_e143VeilWashSync, _e169Core, buildE169DeepEmpathyBlock \} = ctx;/.test(ROUTES), 'routes 须从 ctx 解构 E169 句柄');
  assert.ok(/_e169Core,\n  \};/.test(read('companion/senseMemory.mjs')), 'senseMemory 须导出 _e169Core');
  // 路由 E169 段（意图判定＋回声裁决＋捕获）源码原样实跑（花括号段切片，依赖以参数注入）
  const segStart = ROUTES.indexOf('  const _e169It = _e169 ?');
  const segEnd = ROUTES.indexOf('  // 🆕 E163-刀二：REALTIME_CONTEXT_LOCK');
  assert.ok(segStart > 0 && segEnd > segStart, 'routes 缺 E169 段');
  const segSrc = ROUTES.slice(segStart, segEnd);
  const iifeStart = ROUTES.indexOf('+ (function () {\n        if (!_e169) return \'\';');
  const iifeEnd = ROUTES.indexOf('})()', iifeStart) + 4;
  assert.ok(iifeStart > 0, 'routes 缺 E169 后缀块');
  const iifeSrc = ROUTES.slice(iifeStart + 2, iifeEnd); // 去掉前导 "+ "
  const run = async (userText, o) => {
    const persisted = [];
    const logs = [];
    const ctx = {
      _e169: E169, _e164LastUserText: userText, lang: o.lang || 'zh', _e165Bless: false, _e165IsProbe: false,
      e178SupportIntent, // 🔴 后继化 E178：售后轮消费侧条件兜底同源纯函数
      _e123Mood: o.mood || null, _e1421Date: o.today, body: { sessionOpen: !!o.sessionOpen },
      livingContext: o.loop ? { loop: { summary: 'x' } } : null,
      auth: { userId: o.uid || 'u1', plans: {} }, _e149EmotionSignal: null,
      _e1641Profile: o.echo ? { prefs: [], avoid: [], events: [], tone: { n: 0, avg_chars: 0, q_rate: 0, ex_rate: 0 }, updated_at: 0, wishes: [], echo: o.echo } : e1641ReadProfile({}),
      _e164: { lp: { e1641ProfilePayload: (p) => { const out = e1641ProfilePayload(p); return out; } } },
      patchWealthPlans: async (uid, pay) => { persisted.push(pay); },
      console: { log: (...a) => logs.push(a.join(' ')), warn: () => {} },
      truth: { natal: { moon: { sign: 'Cancer' } } },
      buildE169DeepEmpathyBlock: createPersonaVoice({ FAM_SIGN_ZH: { Cancer: '巨蟹座' } }).buildE169DeepEmpathyBlock,
    };
    const fn = new Function(...Object.keys(ctx), `${segSrc}\n return (() => ${iifeSrc})();`);
    const out = await fn(...Object.values(ctx));
    await new Promise((r) => setImmediate(r));
    return { out, persisted, logs };
  };
  // 权益问法 ⇒ 仅权益块
  const ent = await run('月通和一次性报告有什么区别？', { today: '2026-12-14' });
  assert.ok(/权益答疑档/.test(ent.out) && !/双牌归属解惑/.test(ent.out) && !/深层共情档/.test(ent.out), '权益问法只出权益块');
  // 双牌问法 ⇒ 仅双牌块
  const dual = await run('换了个人测，为什么今日牌没变？', { today: '2026-12-14' });
  assert.ok(/双牌归属解惑/.test(dual.out) && !/权益答疑档/.test(dual.out), '双牌问法只出双牌块');
  // 脆弱轮 ⇒ 深层共情块 ＋ 捕获回声落盘
  const deep = await run('今天真的好委屈，没人懂我', { today: '2026-12-14' });
  assert.ok(/深层共情档/.test(deep.out) && !/跨日回声/.test(deep.out), '脆弱轮出深层共情块、当轮不回访');
  assert.equal(deep.persisted.length, 1, '脆弱轮须捕获回声落盘');
  assert.equal(deep.persisted[0].companion_profile.echo.text, '今天真的好委屈，没人懂我');
  // 闲聊 ⇒ 零注入零落盘
  const chat = await run('今天天气不错', { today: '2026-12-14' });
  assert.equal(chat.out, ''); assert.equal(chat.persisted.length, 0);
  // 跨日会话首击 ⇒ 回声回访一次并标记当日已问
  const echo = E169.e169ReadEcho(deep.persisted[0].companion_profile.echo);
  const nextDay = await run('早呀', { today: '2026-12-15', sessionOpen: true, echo });
  assert.ok(/跨日回声（E169 军令·有分寸）：主人 1 天前/.test(nextDay.out), '跨日首击须带回访行');
  assert.equal(nextDay.persisted.length, 1); assert.equal(nextDay.persisted[0].companion_profile.echo.asked_date, '2026-12-15');
  // E129 回溯在座 ⇒ 让位
  const withLoop = await run('早呀', { today: '2026-12-15', sessionOpen: true, echo, loop: true });
  assert.ok(!/跨日回声/.test(withLoop.out), 'E129 回溯在座时回声让位');
});

test('E169-⑤c REPORT_KIND 口径对齐 E162：零价签（旧 $2.99/$29.99 退役零售档词面清零）', () => {
  const seg = SERVER.slice(SERVER.indexOf('const REPORT_KIND = {'), SERVER.indexOf('const _e142TierKey'));
  assert.ok(!/\$\d/.test(seg), 'REPORT_KIND 不得再带价格数字');
  assert.ok(/月度通行证权益/.test(seg) && /VIP 年度权益/.test(seg), '月报归月卡、年报归 VIP 口径在座');
});
