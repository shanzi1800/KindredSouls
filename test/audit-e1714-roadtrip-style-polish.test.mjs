// ═══ E171.4 闸门：灵宠交互质感精修——多轮自驾路书胶囊续接 × 气场穿搭灵感笺动态同源 × 裸 Markdown 清洗 × 卡片排版防压框 ═══
// 主公军令（2026-12-20）：真机验收 4 项缺陷根治。全 Mock、零真模型、零网络、零 DDL；六组核心断言：
//   ① 多轮换线续接（zh/en/th 换线句 ⇒ 继承 roadtrip 意图 ＋ 路书协议 ＋ 避重名单 ⇒ 新 2 颗选线胶囊 ＋ 1 颗换线胶囊）
//   ② 穿搭意图轮 <!--KS_STYLE:...--> 解析 ⇒ 微缩卡/高清卡与模型输出 100% 同源，可见正文零协议残留
//   ③ 无动态载荷 ⇒ 季节分桶降级兜底（冬季绝不出现「棉麻」）
//   ④ 流式跨分片与完整文本 **加粗** / __下划线__ 100% 清洗干净
//   ⑤ E171_BUDGET 日常短句/匿名预算零回弹（常驻总纲零增字，协议指令仅按意图门控按需注入）
//   ⑥ 六语换线胶囊文案完整 ＋ 泰/法/西/越样式守卫生效
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import test from 'node:test';
import assert from 'node:assert';
import * as K from '../web/src/lib/e1714CompanionPolish.mjs';
import * as E164 from '../web/src/lib/e164CompanionIntellect.mjs';
import * as slim from '../companion/e171PromptSlim.mjs';
import { detectLifestyleIntent } from '../web/src/lib/detectLifestyleIntent.mjs';
import { getLifestyleTemplate } from '../web/src/lib/lifestyleMuseData.mjs';
import { LIFESTYLE_LAYOUT_ANCHORS as ANCHORS } from '../web/src/lib/lifestyleCanvasRenderer.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => readFileSync(path.join(ROOT, p), 'utf8');
const ROUTES = read('companion/routes.mjs');
const SHEET = read('web/src/components/FamiliarChatSheet.tsx');
const SLOT = read('web/src/components/companion/LifestyleMuseSlot.tsx');
const REN_SRC = read('web/src/lib/lifestyleCanvasRenderer.mjs');
const CSS = read('web/src/App.css');
const PERSONA = read('companion/personaVoice.mjs');
const LANGS = ['zh', 'en', 'fr', 'es', 'th', 'vi'];

/** 首轮助手回复（路书候选待选态：2 条「」候选）——六语同构 */
const TURN1 = {
  zh: { user: '这周末想自驾，帮我推荐两条线路', assistant: '给你两条候选：\n1. 「莫干山吸氧线」约 1.5 小时车程，竹海与山路\n2. 「太湖环岛线」约 2 小时，湖景与落日\n你更喜欢哪一条？' },
  en: { user: 'Plan a road trip for the weekend, recommend two routes', assistant: "Here are two candidates:\n1. \"Blue Mountains Loop\" about 90 minutes away, cliffs and eucalypt forest\n2. \"Coastal Drive South\" about 2 hours, ocean lookouts\nWhich one feels more you?" },
  th: { user: 'อยากไปเที่ยวสุดสัปดาห์ แนะนำทริปขับรถ 2 เส้นทางหน่อย', assistant: 'นี่คือ 2 เส้นทางที่เสนอ:\n1. «เส้นทางดอยสุเทพ» ประมาณ 1.5 ชั่วโมง ป่าและหมอก\n2. «เส้นทางริมทะเล»» ประมาณ 2 ชั่วโมง จุดชมวิว\nชอบเส้นไหนมากกว่ากัน?' },
};
const TURN2 = {
  zh: K.E1714_REROUTE.zh.msg,
  en: K.E1714_REROUTE.en.msg,
  th: K.E1714_REROUTE.th.msg,
};
/** 次轮模型原文（含裸 Markdown、KS_ROUTES 标签、E164 协议行）——标签与协议位置故意乱序混排 */
const TURN2_RAW = {
  zh: '这两条先放一放，换个方向：\n1. **「青龙峡溪谷线」**约 1.5 小时，山泉与竹林\n2. **「古道村落线」**约 2 小时，老街慢走\n你更想靠近水，还是想逛老街？\n<!--KS_ROUTES:["青龙峡溪谷线","古道村落线"]-->\n⟪KS164:{"intent":"practical_daily","routes":["青龙峡溪谷线","古道村落线"],"roadbooks":[],"city":null}⟫',
  en: 'Skip those two — here is a different direction:\n1. **"Hawkesbury River Trail"** about 90 minutes, water and bush\n2. **"Southern Highlands Loop"** about 2 hours, gardens and villages\nWater or gardens?\n⟪KS164:{"intent":"practical_daily","routes":["Hawkesbury River Trail","Southern Highlands Loop"],"roadbooks":[],"city":null}⟫\n<!--KS_ROUTES:["Hawkesbury River Trail","Southern Highlands Loop"]-->',
  th: 'ข้ามสองเส้นนั้นไปก่อน เปลี่ยนทิศทางกัน:\n1. **«เส้นทางน้ำตก»** ประมาณ 1.5 ชั่วโมง น้ำตกและป่า\n2. **«เส้นทางตลาดโบราณ»** ประมาณ 2 ชั่วโมง ถนนคนเดินเก่า\nอยากใกล้น้ำหรือเดินตลาด?\n<!--KS_ROUTES:["เส้นทางน้ำตก","เส้นทางตลาดโบราณ"]-->\n⟪KS164:{"intent":"practical_daily","routes":["เส้นทางน้ำตก","เส้นทางตลาดโบราณ"],"roadbooks":[],"city":null}⟫',
};
const NEW_ROUTES = {
  zh: ['青龙峡溪谷线', '古道村落线'],
  en: ['Hawkesbury River Trail', 'Southern Highlands Loop'],
  th: ['เส้นทางน้ำตก', 'เส้นทางตลาดโบราณ'],
};

/** 确定性伪随机（同种子恒同切分——失败可复现） */
function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

/** 镜像 companion/routes.mjs 出流三层过滤（隐藏标签 → ⟪KS164⟫ 协议 → 裸 Markdown）＋ 终文本收口 */
function runServerPipeline(raw, chunkSizes) {
  let clean = '';
  const proto = {};
  const tags = {};
  const md = K.e1714CreateMarkdownFilter((c) => { clean += c; });
  const pf = E164.createProtocolFilter((c) => md.push(c), (p) => Object.assign(proto, p));
  const tf = K.e1714CreateHiddenTagFilter((c) => pf.push(c), (t) => Object.assign(tags, t));
  let i = 0;
  for (const n of chunkSizes) { if (i >= raw.length) break; tf.push(raw.slice(i, i + n)); i += n; }
  if (i < raw.length) tf.push(raw.slice(i));
  tf.flush(); pf.flush(); md.flush();
  const parsed = K.e1714ParseHiddenTags(raw);
  let text = E164.stripProtocol(K.e1714StripHiddenTags(raw));
  text = K.e1714CleanMarkdown(text);
  return { streamed: clean, settled: text, proto, tags, parsed };
}

/* ═══════════════ ① 多轮换线续接 ═══════════════ */
test('E171.4-① 多轮换线续接：zh/en/th 换线句继承 roadtrip 意图 ＋ 注入路书协议与避重名单 ⇒ 新 2 颗选线胶囊 ＋ 1 颗换线胶囊', () => {
  for (const lang of ['zh', 'en', 'th']) {
    const history = [{ role: 'user', content: TURN1[lang].user }, { role: 'assistant', content: TURN1[lang].assistant }, { role: 'user', content: TURN2[lang] }];
    const ctx = K.e1714RoadtripContext({ userText: TURN2[lang], lang, history });
    assert.equal(ctx.pending, true, `${lang} 上一轮须判为「路书候选待选态」`);
    assert.equal(ctx.reroute, true, `${lang} 换线句须命中换选/否决语义`);
    assert.equal(ctx.continue, true, `${lang} 须强制延续 roadtrip 意图`);
    assert.equal(ctx.mode, 'reroute', `${lang} 模式＝换一批`);
    assert.equal(ctx.avoid.length, 2, `${lang} 避重名单须含上一轮 2 条候选（实得 ${JSON.stringify(ctx.avoid)}）`);
    // 意图门控：roadtripContinue ⇒ travel 为真（路书协议继续注入）
    const blocks = slim.e171DetectBlocks(TURN2[lang], lang, { roadtripContinue: ctx.continue });
    assert.equal(blocks.travel, true, `${lang} 续接轮 travel 须为 true`);
    // 换线续接块：避重名单在场 ＋ KS_ROUTES 标签指令在场
    const blk = K.e1714BuildRoadtripContinuationBlock(lang, { avoid: ctx.avoid, mode: ctx.mode });
    for (const name of ctx.avoid) assert.ok(blk.includes(name), `${lang} 续接块缺避重线路「${name}」`);
    assert.ok(blk.includes('KS_ROUTES') && blk.length > 80, `${lang} 续接块须含 KS_ROUTES 标签指令`);
    assert.ok(K.e1714BuildRouteTagLine(lang).includes('<!--KS_ROUTES:['), `${lang} 线路标签行须含标签模板`);
    // 军令原句「这2个地方都去过，再推荐几个地方」
    if (lang === 'zh') {
      const c0 = K.e1714RoadtripContext({ userText: '这2个地方都去过，再推荐几个地方', lang, history: [...history.slice(0, 2), { role: 'user', content: '这2个地方都去过，再推荐几个地方' }] });
      assert.equal(c0.continue, true, 'zh 军令原句须续接');
    }
    // 出流三层过滤：任意切分 ⇒ 标签零外泄、协议零外泄、裸星号零残留；候选稳定解析为新 2 条
    const r = rng(lang.length * 7919 + 17);
    for (let trial = 0; trial < 40; trial += 1) {
      const sizes = []; let left = TURN2_RAW[lang].length;
      while (left > 0) { const n = 1 + Math.floor(r() * 9); sizes.push(n); left -= n; }
      const out = runServerPipeline(TURN2_RAW[lang], sizes);
      assert.equal(out.streamed, out.settled, `${lang} 流式结果须与终文本收口一致（切分 ${sizes.slice(0, 6).join(',')}…）`);
      assert.equal(/[⟪⟫]|<!--|-->|KS_ROUTES|KS164|\*\*|__|`/.test(out.streamed), false, `${lang} 可见正文残留协议/裸 Markdown：「${out.streamed}」`);
      assert.equal(out.proto.routes && out.proto.routes.length, 2, `${lang} 协议 routes 须 2 条`);
      assert.deepEqual(out.tags.routes, NEW_ROUTES[lang], `${lang} KS_ROUTES 标签须解析为新 2 条候选`);
      // 状态机：续接轮 travel 覆盖 ⇒ propose（只提案不出卡）；协议 routes 缺席 ⇒ KS_ROUTES 标签双保险
      const stage = E164.e164ResolveRouteStage({ userText: TURN2[lang], prevAssistantText: TURN1[lang].assistant, lang, proto: out.proto, assistantText: out.streamed, travel: ctx.continue });
      assert.equal(stage.stage, 'propose', `${lang} 续接轮须处于比选期（只出胶囊不出路书卡）`);
      assert.deepEqual(stage.routes, NEW_ROUTES[lang], `${lang} done 帧 routes 须为新 2 条`);
      assert.deepEqual(stage.roadbooks, [], `${lang} 比选期路书强制置空`);
      const noProto = E164.e164ResolveRouteStage({ userText: TURN2[lang], prevAssistantText: TURN1[lang].assistant, lang, proto: { routes: out.parsed.routes }, assistantText: out.streamed, travel: true });
      assert.equal(noProto.stage, 'propose', `${lang} 协议缺席时 KS_ROUTES 标签须兜住比选态`);
    }
    // 模型偶发协议、标签双缺席 ⇒ 第三级兜底：既有书名号/编号行提取 ＋ 拉丁引号名（"" «»）补位，仍得 2 颗候选
    const noTag = TURN2_RAW[lang].replace(/<!--[\s\S]*?-->\n?/, '').replace(/⟪KS164:[\s\S]*?⟫\n?/, '');
    const fb = runServerPipeline(noTag, [3]);
    assert.equal(K.e1714CandidatesOf(fb.streamed).length, 2, `${lang} 协议/标签双缺席时须由书名号/编号行/引号名兜底出 2 颗候选（实得「${fb.streamed}」）`);
    const stageFb = E164.e164ResolveRouteStage({ userText: TURN2[lang], prevAssistantText: TURN1[lang].assistant, lang, proto: { routes: K.e1714CandidatesOf(fb.streamed) }, assistantText: fb.streamed, travel: ctx.continue });
    assert.equal(stageFb.stage, 'propose', `${lang} 第三级兜底候选经服务端续接轮注入后须仍处比选态`);
  }
  // 服务端接线：意图继承 / 避重名单 / 协议双保险 / 续接轮 travel 覆盖 / 三层过滤链
  assert.ok(ROUTES.includes("await import('../web/src/lib/e1714CompanionPolish.mjs')"), 'E171.4 纯核加载');
  assert.ok(ROUTES.includes('e1714RoadtripContext({ userText: _e164LastUserText, lang, history: _e1641History })'), '上一轮待选态回看');
  assert.ok(ROUTES.includes('roadtripContinue: _e1714Road.continue === true'), '续接 ⇒ 强制 travel');
  assert.ok(ROUTES.includes("e1714BuildRoadtripContinuationBlock(lang, { avoid: _e1714Road.avoid, mode: _e1714Road.mode })"), '续接块＋避重名单注入');
  assert.ok(ROUTES.includes('e1714BuildRouteTagLine(lang)'), '线路标签行注入');
  assert.ok(ROUTES.includes('travel: _e1714Road.continue === true'), '状态机续接轮 travel 覆盖');
  assert.ok(ROUTES.includes('e1714CreateHiddenTagFilter(') && ROUTES.includes('e1714CreateMarkdownFilter(') && ROUTES.includes('createProtocolFilter('), '三层过滤链');
  assert.ok(ROUTES.indexOf('const _e1714Md = _e1714 ? _e1714.e1714CreateMarkdownFilter(deltaGuard) : null;') < ROUTES.indexOf('_e164Filter = _e164 ? _e164.createProtocolFilter(_e1714Md ? (t) => _e1714Md.push(t) : deltaGuard')
    && ROUTES.indexOf('_e164Filter = _e164 ? _e164.createProtocolFilter(') < ROUTES.indexOf('_e1714TagFilter = _e1714 ? _e1714.e1714CreateHiddenTagFilter((t) => { if (_e164Filter) _e164Filter.push(t)')
    && ROUTES.indexOf('_e1714TagFilter = _e1714 ? _e1714.e1714CreateHiddenTagFilter(') < ROUTES.indexOf('const onDelta = (t) => { if (_e1714TagFilter) _e1714TagFilter.push(t);'), '出流链路恒为 onDelta → 隐藏标签过滤 → ⟪KS164⟫ 协议过滤 → Markdown 清洗 → deltaGuard（先抽取剥离协议块，再清洗正文）');
  assert.ok(/if \(_e1714TagFilter\) _e1714TagFilter\.flush\(\);[^\n]*\n\s*if \(_e164Filter\) _e164Filter\.flush\(\);\n\s*if \(_e1714Md\) _e1714Md\.flush\(\);/.test(ROUTES), '收尾 flush 同序（残尾不串层）');
  assert.ok(ROUTES.includes('_e1714Road.continue === true ? _e1714.e1714CandidatesOf(text) : []'), '协议/标签双缺席 ⇒ 仅续接轮启用第三级文本兜底');
  assert.ok(SHEET.includes('e1714CandidatesOf(e1714VisibleText(_e1714LastA.text))'), '前端同口径兜底（历史消息先剥隐藏标签）');
  // 前端：2 颗选线主胶囊 ＋ 1 颗换线次级胶囊同组渲染
  assert.ok(SHEET.includes('routeCtas.routes.map((r) => (') && SHEET.includes('className="ks-e164-route-cta"'), '主胶囊');
  assert.ok(SHEET.includes('className="ks-e164-route-cta ks-e1714-reroute-cta"') && SHEET.includes('data-testid="e1714-reroute-cta"'), '第 3 颗换线胶囊');
  assert.ok(/setRouteCtas\(_e164Routes\.length >= 2 \? \{ id: aid, routes: _e164Routes \} : null\)/.test(SHEET), '≥2 候选 ⇒ 挂胶囊组');
});

test('E171.4-①b 续接不误触：无待选态 / 泛问近况 / 确认胶囊代发 ⇒ 一律不续接', () => {
  const idle = [{ role: 'user', content: '今天有点累' }, { role: 'assistant', content: '那就先歇一歇，喝口热水。' }, { role: 'user', content: '都去过' }];
  assert.equal(K.e1714RoadtripContext({ userText: '都去过', lang: 'zh', history: idle }).continue, false, '无待选态不续接');
  const pending = [TURN1.zh, { role: 'user', content: '你今天怎么样？' }];
  assert.equal(K.e1714RoadtripContext({ userText: '你今天怎么样？', lang: 'zh', history: [{ role: 'user', content: TURN1.zh.user }, { role: 'assistant', content: TURN1.zh.assistant }, ...pending.slice(1)] }).continue, false, '待选态下泛问近况不续接');
  const confirm = E164.e164RouteConfirmLabel('莫干山吸氧线', 'zh');
  const c = K.e1714RoadtripContext({ userText: confirm, lang: 'zh', history: [{ role: 'user', content: TURN1.zh.user }, { role: 'assistant', content: TURN1.zh.assistant }, { role: 'user', content: confirm }] });
  assert.equal(c.continue, false, '确认胶囊代发不续接（走既有 commit 链）');
  const q = K.e1714RoadtripContext({ userText: '这两条哪个更近？', lang: 'zh', history: [{ role: 'user', content: TURN1.zh.user }, { role: 'assistant', content: TURN1.zh.assistant }, { role: 'user', content: '这两条哪个更近？' }] });
  assert.equal(q.continue, true); assert.equal(q.mode, 'followup', '待选态追问 ⇒ followup 模式（保持候选在场）');
  assert.ok(K.e1714BuildRoadtripContinuationBlock('zh', { mode: 'followup' }).includes('不换新一批'), '追问块不换批');
});

/* ═══════════════ ② 气场穿搭同源 ═══════════════ */
test('E171.4-② 穿搭意图轮解析 <!--KS_STYLE:...--> ⇒ 微缩卡与高清卡色盘/文案/动态 timeSlot 与模型输出 100% 同源，可见正文零协议残留', () => {
  const styleTag = '<!--KS_STYLE:{"palette":[{"name":"墨青","hex":"#1F3A4D"},{"name":"深蓝","hex":"#14243B"},{"name":"暖铜","hex":"#B07A4A"}],"keyword":"沉稳体面 · 暗藏暖意","lookSummary":"深蓝或墨青的精纺羊绒大衣压住整体色调，内搭高领针织与直筒长裤。","styleNote":"选有垂坠感的厚实面料，配饰只留一枚暖铜色胸针。","timeSlot":"明晚商务定调 · 09:00–17:00"}-->';
  const raw = `明晚见客户，核心选**深蓝色或墨青色**的精纺羊绒外套，压得住场面又不显紧绷。\n高领针织做内搭，直筒长裤收束线条。\n${styleTag}`;
  const out = runServerPipeline(raw, [2, 5, 1, 7, 3, 11, 4]);
  const card = K.e1714CleanStyleCard(out.parsed.style, { lang: 'zh', season: 'winter' });
  assert.equal(card.source, 'model'); assert.equal(card.dynamic, true);
  assert.equal(card.keyword, '沉稳体面 · 暗藏暖意', 'keyword 与模型输出一致');
  assert.equal(card.lookSummary, '深蓝或墨青的精纺羊绒大衣压住整体色调，内搭高领针织与直筒长裤。', 'lookSummary 与模型输出一致');
  assert.equal(card.styleNote, '选有垂坠感的厚实面料，配饰只留一枚暖铜色胸针。', 'styleNote 与模型输出一致');
  assert.equal(card.timeSlot, '明晚商务定调 · 09:00–17:00', 'timeSlot 动态承接「明晚见客户」');
  assert.deepEqual(card.palette, [
    { name: '墨青', hex: '#1F3A4D' }, { name: '深蓝', hex: '#14243B' }, { name: '暖铜', hex: '#B07A4A' },
  ], '3 色块与模型输出逐项一致');
  assert.equal(/[⟪⟫]|<!--|-->|KS_STYLE|\*\*/.test(out.streamed), false, `可见正文残留协议/裸星号：「${out.streamed}」`);
  assert.ok(out.streamed.includes('核心选深蓝色或墨青色的精纺羊绒外套'), '正文纯文本保留');
  assert.deepEqual(out.tags.style.keyword, card.keyword, '流中缓冲拦截拿到的 style 与整文解析同源');
  // 模板覆写：微缩卡与高清卡共用同一 tpl（色盘 / 正文 / 叮嘱 / 时段）
  const tpl = K.e1714ApplyStyleCard(getLifestyleTemplate('style', 'zh'), card);
  assert.deepEqual(tpl.palette.map((p) => p.hex), card.palette.map((p) => p.hex), '模板色盘＝动态色盘');
  assert.ok(tpl.prose.includes(card.keyword) && tpl.prose.includes(card.lookSummary), '模板正文＝关键词＋定妆方案');
  assert.equal(tpl.companionWhisper, card.styleNote, '模板叮嘱＝质感提醒');
  assert.equal(tpl.defaultTiming, card.timeSlot, '模板时段＝动态 timeSlot');
  assert.equal(tpl.bestWindowPrefix, '', '时段标牌直接呈现动态场景时段（不再拼「气场共振时段:」）');
  assert.equal(K.e1714ApplyStyleCard(getLifestyleTemplate('style', 'zh'), null).palette[0].hex, '#8A7A5C', '无卡 ⇒ 原模板零改动');
  // 前后端全链路接入：微缩卡 / 高清卡 / 画布同一数据源
  assert.ok(SLOT.includes('styleTemplateOf(lang, styleCard)') && (SLOT.match(/styleTemplateOf\(lang, styleCard\)/g) || []).length >= 3, '微缩卡＋高清预览共用 styleTemplateOf');
  assert.ok(SLOT.includes('e1714FallbackStyleCard(') && SLOT.includes('e1714ApplyStyleCard('), '动态卡/兜底卡覆写');
  assert.ok(SHEET.includes("style: lifestyleIntent.type === 'style' ? e1714StyleRef.current : null"), 'styleCard 随 lifestyleSlot 下发');
  assert.ok(SHEET.includes('styleCard={lifestyleSlot.style || null}') && SHEET.includes('styleCard={lifestylePreviewStyle}'), '微缩卡与高清弹层同传 styleCard');
  assert.ok(ROUTES.includes('_e1714.e1714CleanStyleCard(_e1714StyleRaw') && ROUTES.includes('..._e1714StyleDone }'), 'done 帧随行 style');
  // 严格触发门控：仅明确求助穿搭才出卡（六语正例全中、闲聊偶提衣物全不中）
  for (const t of ['明天第一次约会穿什么合适', 'What should I wear for an important interview?', 'Quoi porter pour un premier rendez-vous ?', '¿Qué me pongo para la cena de mañana?', 'พรุ่งนี้มีงานสัมมนา แต่งตัวยังไงดี', 'Ngày mai đi hẹn hò nên mặc gì nhỉ?']) {
    assert.equal(K.e1714StyleAsk(t), true, `穿搭正例未命中：「${t}」`);
    assert.ok(detectLifestyleIntent(t) && detectLifestyleIntent(t).type === 'style', `穿搭卡未触发：「${t}」`);
    assert.equal(slim.e171DetectBlocks(t, 'en', {}).styleAsk, true, `服务端 styleAsk 未命中：「${t}」`);
  }
  for (const [t, lang] of [['我今天买了件新衣服', 'zh'], ['I love your outfit today', 'en'], ['刚洗了衣服', 'zh'], ['这双鞋好漂亮', 'zh'], ["J'ai acheté une robe", 'fr'], ['Me encanta tu look', 'es'], ['ชุดใหม่สวยมาก', 'th'], ['Chiếc áo này đẹp quá', 'vi']]) {
    assert.equal(K.e1714StyleAsk(t), false, `闲聊偶提衣物误触：「${t}」`);
    assert.equal(detectLifestyleIntent(t), null, `闲聊误弹穿搭卡：「${t}」`);
    assert.equal(slim.e171DetectBlocks(t, lang, {}).styleAsk, false, `服务端 styleAsk 误触：「${t}」`);
  }
  // 校验：非法 hex / 3 位 hex / 缺省色 ⇒ 暗奢深色系兜底，不乱配
  const bad = K.e1714CleanStyleCard({ palette: [{ name: 'x', hex: 'red' }, { name: 'y', hex: '#abc' }], keyword: 'k', lookSummary: 'l', styleNote: 'n', timeSlot: 't' }, { lang: 'zh' });
  assert.deepEqual(bad.palette.map((p) => p.hex), ['#1F2A44', '#AABBCC', '#C9B79C'], '非法 hex ⇒ 暗奢深色兜底；3 位 hex ⇒ 展开；缺席位 ⇒ 同季兜底色');
});

/* ═══════════════ ③ 季节分桶兜底 ═══════════════ */
test('E171.4-③ 无动态载荷 ⇒ 降级兜底遵循季节分桶（南北半球镜像 / 热带常夏 / 本地时间分桶），冬季绝不出现「棉麻」', () => {
  for (const lang of LANGS) {
    for (const month of [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]) {
      // 北半球秋冬＝9–2 月凉桶（秋＋冬）；南半球镜像＝3–8 月凉桶；热带常夏＝暖桶
      for (const [tz, expectCool] of [['Asia/Shanghai', month >= 8 || month <= 1], ['Australia/Sydney', month >= 2 && month <= 7], ['Asia/Bangkok', false]]) {
        const card = K.e1714FallbackStyleCard({ lang, now: new Date(2026, month, 15, 20, 30), timezone: tz });
        assert.equal(/棉麻|亚麻|linen|linen|ลินิน|lanh/i.test(`${card.lookSummary} ${card.styleNote} ${card.keyword}`), false, `${lang}/${tz}/月${month + 1} 兜底卡出现反季面料`);
        assert.equal(card.source, 'fallback');
        assert.equal(card.palette.length, 3, '色盘恒 3 色');
        for (const p of card.palette) assert.ok(/^#[0-9A-F]{6}$/.test(p.hex) && p.name, `${lang} 兜底色块非法：${JSON.stringify(p)}`);
        assert.ok(card.keyword && card.lookSummary && card.styleNote && card.timeSlot, `${lang} 兜底字段齐全`);
        if (expectCool !== null) assert.equal(card.seasonBucket, expectCool ? 'cool' : 'warm', `${tz} 月${month + 1} 季节桶`);
        if (tz === 'Asia/Bangkok') assert.equal(card.seasonBucket, 'warm', '热带常夏 ⇒ warm');
              }
    }
    // 时段分桶：随本地小时变化，不再硬编码早间时段
    const slots = new Set();
    for (const hour of [3, 8, 13, 20]) slots.add(K.e1714FallbackStyleCard({ lang, now: new Date(2026, 6, 15, hour, 0), timezone: 'Asia/Shanghai' }).timeSlot);
    assert.equal(slots.size, 4, `${lang} 时段须随本地时间分桶为 4 档（实得 ${[...slots].join(' | ')}）`);
    assert.equal(K.e1714FallbackStyleCard({ lang, now: new Date(2026, 6, 15, 20, 0), timezone: 'Asia/Shanghai', hour: 20 }).timeSlot.includes('17:00–22:00'), true, `${lang} 20 点 ⇒ 晚间时段`);
    assert.equal(K.e1714FallbackStyleCard({ lang, now: new Date(2026, 6, 15, 9, 0), timezone: 'Asia/Shanghai' }).timeSlot.includes('08:00 - 10:30'), false, `${lang} 不再硬编码过期早间时段`);
  }
  // 冬季正文出现棉麻类 ⇒ 同样降级兜底（卡片绝不与季节打架）
  const mis = K.e1714CleanStyleCard({ lookSummary: '寒冬雨夜出一件棉麻衬衣', keyword: 'k', timeSlot: 't' }, { lang: 'zh', season: 'winter' });
  assert.equal(mis.source, 'fallback'); assert.equal(mis.reason, 'season-mismatch');
  assert.equal(K.e1714CleanStyleCard(null, { lang: 'zh', season: 'winter' }).source, 'fallback', '无载荷 ⇒ 兜底');
  assert.equal(K.e1714CleanStyleCard({ palette: 'bad' }, { lang: 'zh' }).source, 'fallback', '坏形状 ⇒ 兜底');
});

/* ═══════════════ ④ 裸 Markdown 清洗 ═══════════════ */
test('E171.4-④ 流式跨分片与完整文本 **加粗** / __下划线__ / 行首 # / 反引号 100% 清洗干净，正文零裸星号且不吞字', () => {
  const cases = [
    ['核心选**深蓝色或墨青色**的精纺羊绒外套', '核心选深蓝色或墨青色的精纺羊绒外套'],
    ['先穿__高领针织__再套大衣', '先穿高领针织再套大衣'],
    ['## 今晚出行\n# 标题行\n#1 推荐线路保留序号', '今晚出行\n标题行\n#1 推荐线路保留序号'],
    ['看 `code` 与 ```块``` 都去装饰', '看 code 与 块 都去装饰'],
    ['**未闭合的加粗', '未闭合的加粗'],
    ['***粗斜***与 __x__ 混排', '粗斜与 x 混排'],
    ['预算 3*4*5 与 snake_case_name 原样', '预算 3*4*5 与 snake_case_name 原样'],
    ['**Think of it** as **深蓝** meeting **墨青**，then __wrap up__ warmly.', 'Think of it as 深蓝 meeting 墨青，then wrap up warmly.'],
  ];
  for (const [src, want] of cases) {
    assert.equal(K.e1714CleanMarkdown(src), want, `完整文本清洗：「${src}」`);
    for (let i = 0; i <= src.length; i += 1) {
      for (const tail of [[src.slice(i)], [src.slice(i, i + 1), src.slice(i + 1)]]) {
        let got = ''; const f = K.e1714CreateMarkdownFilter((c) => { got += c; });
        f.push(src.slice(0, i)); for (const t of tail) f.push(t); f.flush();
        assert.equal(got, want, `二/三段切分 i=${i}：「${src}」⇒「${got}」`);
      }
    }
    const r = rng(src.length * 131 + 5);
    for (let trial = 0; trial < 30; trial += 1) {
      let got = ''; const f = K.e1714CreateMarkdownFilter((c) => { got += c; });
      let i = 0;
      while (i < src.length) { const n = 1 + Math.floor(r() * 4); f.push(src.slice(i, i + n)); i += n; }
      f.flush();
      assert.equal(got, want, `随机切分：「${src}」⇒「${got}」`);
    }
  }
  // 确定性 fuzz：标记符密集字母表 × 随机切分 ⇒ 流式输出与整文清洗逐字相等（纯函数 ＋ 稳定前缀的硬保证）
  const A = ['*', '_', '#', '`', '\n', '\t', 'a', ' ', '1', 'é', '中'];
  const fr = rng(20261220); let fuzzBad = 0;
  for (let t = 0; t < 4000; t += 1) {
    let src = ''; const len = 1 + Math.floor(fr() * 12);
    for (let i = 0; i < len; i += 1) src += A[Math.floor(fr() * A.length)];
    let got = ''; const f = K.e1714CreateMarkdownFilter((c) => { got += c; });
    let i = 0;
    while (i < src.length) { const n = 1 + Math.floor(fr() * 4); f.push(src.slice(i, i + n)); i += n; }
    f.flush();
    if (got !== K.e1714CleanMarkdown(src)) { fuzzBad += 1; if (fuzzBad === 1) assert.fail(`fuzz 首例不一致：「${src}」⇒「${got}」vs「${K.e1714CleanMarkdown(src)}」`); }
  }
  assert.equal(fuzzBad, 0, 'fuzz 4000 例流式 ≡ 整文');
  // 六语样例：零裸 ** / __ / 反引号 / 行首 #
  for (const [lang, raw] of Object.entries(TURN2_RAW)) {
    const out = runServerPipeline(raw, [1]);
    assert.equal(/^\s*#{1,6}\s/m.test(out.streamed), false, `${lang} 行首 # 残留`);
    assert.equal(/(```|`)/.test(out.streamed), false, `${lang} 反引号残留`);
  }
  // 前端气泡兜底：assistant 正文经 e1714VisibleText（历史旧消息同样洗净）；user 气泡零改动
  assert.ok(SHEET.includes("? e1714VisibleText(m.text).replace(/\\n+$/, '').split('\\n').map((line, idx) => {"), '气泡可见正文兜底清洗');
  assert.equal(K.e1714VisibleText('旧消息**残留加粗**与<!--KS_STYLE:{}-->尾巴').includes('**'), false, '历史旧消息清洗');
  assert.equal(K.e1714VisibleText('前文<!--KS_ROUTES:["A","B"]-->后文'), '前文后文', '隐藏标签剥离');
  // 隐藏标签流中缓冲：任意切分 ⇒ 标签零闪现、非标签正文一字不丢
  const tagSrc = '前文<!--KS_ROUTES:["A线","B线"]-->中间<!--KS_STYLE:{"keyword":"沉稳","lookSummary":"x"}-->尾文 < b <! x';
  for (let i = 0; i <= tagSrc.length; i += 1) {
    let got = ''; const tags = {};
    const f = K.e1714CreateHiddenTagFilter((c) => { got += c; }, (t) => Object.assign(tags, t));
    f.push(tagSrc.slice(0, i)); f.push(tagSrc.slice(i)); f.flush();
    assert.equal(got, '前文中间尾文 < b <! x', `隐藏标签切分 i=${i}：「${got}」`);
    assert.deepEqual(tags.routes, ['A线', 'B线']); assert.equal(tags.style.keyword, '沉稳');
  }
  let unterm = ''; const fu = K.e1714CreateHiddenTagFilter((c) => { unterm += c; });
  fu.push('正文<!--KS_STYLE:{"a":'); fu.flush();
  assert.equal(unterm, '正文', '未闭合标签 flush 丢弃，不吞正文');
});

/* ═══════════════ ⑤ 预算闸零回弹 ═══════════════ */
test('E171.4-⑤ E171_BUDGET 日常短句与匿名预算零回弹：常驻总纲零增字，E171.4 协议指令仅按意图门控按需注入', () => {
  // 常驻总纲（personaVoice）与 E171 瘦身纯核常驻段零 E171.4 字样 ⇒ 典型日轮/匿名拼装与 E171 完全一致
  for (const marker of ['KS_ROUTES', 'KS_STYLE', 'E171.4', 'e1714']) {
    assert.equal(PERSONA.includes(marker), false, `常驻总纲混入 E171.4 协议指令「${marker}」（常驻 Token 回弹）`);
  }
  const slimSrc = read('companion/e171PromptSlim.mjs').replace(/^\s*\/\/.*$/gm, ''); // 去行注释：仅约束可执行注入代码
  assert.equal(slimSrc.includes('KS_ROUTES') || slimSrc.includes('KS_STYLE'), false, 'e171PromptSlim 常驻段零协议指令');
  // 日常短句（六语）：travel / styleAsk 均为 false ⇒ 路书协议、线路标签、续接块、穿搭协议块全部零注入
  for (const [lang, text] of [['zh', '今天有点累，想随便聊聊'], ['en', 'today was great, just chatting'], ['fr', 'je suis un peu fatigué ce soir'], ['es', 'hoy fue un buen día'], ['th', 'วันนี้เหนื่อยนิดหน่อย'], ['vi', 'hôm nay hơi mệt một chút']]) {
    const b = slim.e171DetectBlocks(text, lang, {});
    assert.equal(b.travel, false, `${lang} 日常短句 travel`); assert.equal(b.styleAsk, false, `${lang} 日常短句 styleAsk`);
  }
  // routes.mjs：四处 E171.4 注入点均受 travel / _e1714Road.continue / _e171Blocks.styleAsk 门控（无条件注入即回弹）
  const travelBlock = /\(_e171Blocks\.travel \? '\\n\\n' \+ _e164\.pb\.buildProtocolBlock\(lang\)\n([^\n]*)\n([^\n]*) : ''\) \/\/ 🐾 E171\.4：换线/.exec(ROUTES);
  assert.ok(travelBlock, '定位 travel 三元块');
  assert.ok(travelBlock[1].includes("+ (_e1714 ? '\\n' + _e1714.e1714BuildRouteTagLine(lang) : '')"), '线路标签行嵌在 travel 三元块内（仅出行轮注入）');
  assert.ok(/_e1714Road\.continue \? '\\n\\n' \+ _e1714\.e1714BuildRoadtripContinuationBlock/.test(ROUTES), '续接块受续接裁决门控');
  assert.ok(/\(\(_e1714 && _e171Blocks\.styleAsk\) \? '\\n\\n' \+ _e1714\.e1714BuildStyleProtocolBlock/.test(ROUTES), '穿搭协议块受 styleAsk 门控');
  // 按需块体量自证：仅出行轮 / 仅穿搭轮，体量与 E171 同级按需块同数量级
  const est = slim.e171TokenEstimate;
  assert.ok(est(K.e1714BuildStyleProtocolBlock('zh', { seasonLabel: '冬' })) <= 520, `穿搭协议块体量回弹：${est(K.e1714BuildStyleProtocolBlock('zh', {}))}`);
  assert.ok(est(K.e1714BuildRoadtripContinuationBlock('zh', { avoid: ['莫干山吸氧线', '太湖环岛线'] })) <= 260, '续接块体量回弹');
  assert.ok(est(K.e1714BuildRouteTagLine('zh')) <= 120, '线路标签行体量回弹');
  // E171 预算闸本尊仍在链上（audit-e171 的 A/B 断言由 test:fast 全量执行；此处确认纯核门控函数未被绕过）
  assert.equal(typeof slim.e171DetectBlocks, 'function');
  assert.ok(slimSrc.includes('x.roadtripContinue === true || TRAVEL_RE[l].test(s)'), 'roadtripContinue 仅作 travel 的或门，不新增常驻字');
});

/* ═══════════════ ⑥ 六语换线胶囊 ═══════════════ */
test('E171.4-⑥ 六语换线胶囊文案完整（军令对照表逐字）＋ 泰/法/西/越样式守卫生效（低饱和次级）', () => {
  const want = {
    zh: ['换两条别的线路', '这两条先跳过，换两条不同方向的新线路看看'],
    en: ['Suggest 2 other routes', 'Skip those two and suggest 2 different routes'],
    fr: ['2 autres itinéraires', 'Passons ces deux-là, propose-moi 2 autres itinéraires différents'],
    es: ['Proponer otras 2 rutas', 'Saltemos esas dos y sugiéreme 2 rutas diferentes'],
    th: ['แนะนำอีก 2 เส้นทาง', 'ข้ามสองเส้นทางนี้ไปก่อน ขอแนะนำอีก 2 เส้นทางใหม่ที่ต่างออกไปหน่อย'],
    vi: ['Gợi ý 2 cung đường khác', 'Bỏ qua hai cung đường này nhé, gợi ý giúp mình 2 tuyến mới khác hướng'],
  };
  assert.deepEqual(Object.keys(K.E1714_REROUTE).sort(), [...LANGS].sort(), '恰六语');
  for (const lang of LANGS) {
    assert.deepEqual([K.e1714RerouteCopy(lang).label, K.e1714RerouteCopy(lang).msg], want[lang], `${lang} 胶囊文案逐字`);
    // 自动发送的换线消息 ⇒ 在待选态下稳定命中续接
    const history = [{ role: 'user', content: TURN1[lang]?.user || 'plan a trip' }, { role: 'assistant', content: TURN1[lang]?.assistant || TURN1.en.assistant }, { role: 'user', content: want[lang][1] }];
    const ctx = K.e1714RoadtripContext({ userText: want[lang][1], lang, history });
    assert.equal(ctx.reroute, true, `${lang} 换线消息须命中换选语义`);
    assert.equal(ctx.continue, true, `${lang} 换线消息须触发续接`);
  }
  assert.equal(K.e1714RerouteCopy('xx').label, want.zh[0], '坏语种 ⇒ zh 兜底');
  // 样式守卫：次级胶囊低饱和（透明暗底 alpha ≤ 0.12、无金渐变），非主胶囊配色
  const m = /\.ks-e164-route-cta\.ks-e1714-reroute-cta\s*\{([^}]*)\}/.exec(CSS);
  assert.ok(m, 'CSS 缺次级胶囊样式块');
  const block = m[1];
  const alpha = /rgba\(212,\s*175,\s*55,\s*(0?\.\d+)\)/.exec(block);
  assert.ok(alpha && Number(alpha[1]) <= 0.12, `次级胶囊底色须低饱和（alpha ≤ 0.12，实得 ${alpha && alpha[1]}）`);
  assert.equal(/linear-gradient/.test(block), false, '次级胶囊不得用主胶囊金渐变');
  assert.ok(/color:\s*#D4BC7A/.test(block), '次级胶囊浅香槟字色');
  assert.equal(/color:\s*#141310/.test(block), false, '次级胶囊不得用主胶囊深色字');
  // 泰/法/西/越：overflow-wrap anywhere 守卫生效
  for (const l of ['th', 'fr', 'es', 'vi']) {
    assert.ok(new RegExp(`html\\[lang="${l}"\\] \\.ks-e1714-reroute-cta[^{]*\\{[^}]*overflow-wrap:\\s*anywhere`).test(CSS), `${l} 次级胶囊缺 overflow-wrap: anywhere`);
  }
  assert.ok(/\.ks-e164-route-cta\.ks-e1714-reroute-cta:hover\s*\{/.test(CSS), '次级胶囊悬停态');
  // 微缩卡排版防压框：右按钮 flex-shrink:0 锁定、时段行受控两行折行
  assert.ok(SLOT.includes("flexShrink: 0, padding: '8px 12px', borderRadius: 999,"), '右按钮 flex-shrink: 0 锁定');
  assert.ok(/data-testid="lifestyle-slot-timeslot"[\s\S]{0,260}overflowWrap: 'anywhere', wordBreak: 'break-word', whiteSpace: 'normal'/.test(SLOT), '时段行受控折行');
  assert.ok(/data-testid="lifestyle-slot-timeslot"[\s\S]{0,260}WebkitLineClamp: 2/.test(SLOT), '时段行受控两行');
  assert.ok(SLOT.includes("fontSize: 9.5, color: 'rgba(159,199,232,0.65)', marginTop: 0, lineHeight: 1.5"), '时段行行高');
  // 时段行不再夹在徽章与按钮之间（真机 390 宽中列仅余 ~100px 被两行夹断）：独占整卡宽一行、置于行区之下
  assert.ok(SLOT.includes("display: 'flex', flexDirection: 'column', gap: 6,") && SLOT.includes("display: 'flex', alignItems: 'center', gap: 12, width: '100%' }"), '微缩卡纵向布局：行区（徽章｜标题｜按钮）＋全宽时段行');
  assert.ok(SLOT.indexOf('data-testid="lifestyle-slot-emblem"') < SLOT.indexOf('data-testid="lifestyle-slot-timeslot"') && SLOT.indexOf("data-testid=\"lifestyle-slot-timeslot\"") > SLOT.indexOf('{l.viewStyle}'), '时段行位于行区之后（徽章/按钮之前不得再出现时段行）');
  const titleBlock = SLOT.slice(Math.max(0, SLOT.lastIndexOf('{title}') - 420), SLOT.lastIndexOf('{title}'));
  assert.ok(/fontSize: 13, letterSpacing: 1\.5, color: '#F3E5AB', fontWeight: 600, overflowWrap: 'anywhere'[^}]*WebkitLineClamp: 4/.test(titleBlock) && !titleBlock.includes("textOverflow: 'ellipsis'"), '标题受控四行折行（不再单行省略）');
  // 时段字段上限 64 字符 ＋ 软截断（六语「场景 · 起止时间」完整；超长回退词界，不留「19 h 30–」半截）
  const longSlot = K.e1714CleanStyleCard({ lookSummary: 'l', keyword: 'k', timeSlot: 'Demain soir, dîner d’affaires important · 19 h 30–22 h 00' }, { lang: 'fr', season: 'winter' }).timeSlot;
  assert.equal(longSlot, 'Demain soir, dîner d’affaires important · 19 h 30–22 h 00', '法语 48 字符时段完整保留（旧上限 40 会截成「19 h 30–」）');
  const over = K.e1714CleanStyleCard({ lookSummary: 'l', keyword: 'k', timeSlot: 'x'.repeat(30) + ' · ' + 'y'.repeat(60) }, { lang: 'en', season: 'winter' }).timeSlot;
  assert.ok(over.length <= 64 && !/[·–-]$/.test(over), `超长时段软截断收口（实得「${over}」）`);
  // 高清卡 / 导出画布：右下角编号不压内金色边框（右缘内收 ≥ 内框 inset＋星芒半径＋呼吸留白）
  assert.equal(ANCHORS.frameInnerInset, 40, '内框 inset 军令锚不动');
  assert.equal(ANCHORS.stampRightInset, 96, '编号右缘内收 96px');
  assert.ok(ANCHORS.stampRightInset > ANCHORS.frameInnerInset + 12 + 24, '编号右缘须避开内框线与右下角星芒（12px 半径）并留 ≥24px 呼吸');
  assert.ok(REN_SRC.includes('ctx.fillText(stamp, W - A.stampRightInset, A.stampY);'), '编号绘制改走 stampRightInset');
  assert.equal(REN_SRC.includes('ctx.fillText(stamp, W - 40, A.stampY);'), false, '旧 W-40 压框坐标须绝迹');
  assert.equal(ANCHORS.stampY, ANCHORS.domainY + 1, '编号基线与底部域名光学对齐');
  assert.ok(REN_SRC.includes("const windowPlate = template.bestWindowPrefix ? `${template.bestWindowPrefix}: ${template.defaultTiming}` : String(template.defaultTiming || '');"), '画布时段标牌直接呈现动态 timeSlot');
  // 军令红线：零 window.open / 零 DDL / 沙盒支付模式不动
  assert.equal(/window\.open\(/.test(SHEET + SLOT), false, '严禁 window.open');
  assert.equal(/CREATE TABLE|ALTER TABLE/.test(ROUTES), false, '零 DDL');
});

test('E171.4-⑦ 红线自检：billing / 商业配额 / 支付链路零触碰', () => {
  const touched = ['companion/routes.mjs', 'companion/e171PromptSlim.mjs', 'web/src/lib/e164CompanionIntellect.mjs', 'web/src/lib/detectLifestyleIntent.mjs'];
  for (const f of touched) {
    const src = read(f);
    assert.equal(/billing\/|lib\/commercial\/|stripe|PAYMENT_MODE/i.test(src.split('\n').filter((l) => l.includes('E171.4')).join('\n')), false, `${f} 的 E171.4 改动行触碰支付/配额/订阅门户`);
  }
});
