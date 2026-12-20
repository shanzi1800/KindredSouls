/**
 * audit-e66-familiar-chat.test.mjs —— 灵魂兽对话引擎闸门（E66 · 主公军令 2026-10-18）
 * ═══════════════════════════════════════════════════════════════════════════
 * 覆盖三线（源码级 + 六语资产级，不烧算力、不连外网）：
 *   A. 六语 i18n 对齐：familiar.chat* 16 键 × 6 语，一一在场且非空；
 *   B. 后端 /api/familiar/chat 骨架：Gemini 流式主通道 + DeepSeek 降级 + 三层
 *      System Prompt（人设/本命底牌/今日运势）+ 输出铁律 + 门控 fail-closed
 *      （401/402 在 SSE header 之前）+ 算力防盗刷（日上限/最小间隔/断连 abort）；
 *   C. 前端抽屉舱：移动端 55vh 半屏 + 桌面端右下角 420px 悬浮舱（E68）、90ms 节流、
 *      麦克风语音槽位、零路由跳转（portal 而非 navigate）。
 * 🔴 纪律：新增段随 test:astro 全量入编；不触碰既有 56 段真值锁（纯增量文件）。
 * ═══════════════════════════════════════════════════════════════════════════
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { readServerWithCompanion } from './tools/companion_src.mjs'; // 🧠 E166.2 后继化：灵宠段已纯搬家至 companion/（源码文本断言改读拼合视图，断言未动）

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => readFileSync(join(ROOT, p), 'utf8');
const LANGS = ['zh', 'en', 'es', 'fr', 'th', 'vi'];

const CHAT_KEYS = [
  'chatCta', 'chatHello', 'chatHelloSoothe', 'chatHelloPlain', 'chatClose',
  'chatPlaceholder', 'chatSend', 'chatThinking', 'chatMicSoon',
  'chatNetErr', 'chatNeedLogin', 'chatNeedUnlock', 'chatTooFast',
  'chatQ1', 'chatQ3', // 🏆 E135（主公军令 2026-11-11）：chatQ2「抚平我今天的情绪内耗」六语退役
  // 🏆 E145-刀一（主公军令 2026-11-19）：chatStatus「正在感应你的星盘磁场…」
  //   状态栏尾缀六语退役（16 键 → 15 键；A2 占位符契约同步重订）
];

test('E66 A1 六语 familiar.chat* 15 键全部在场且非空（军令：六语对齐；E111 增 chatHelloSoothe；E135 chatQ2 退役；E145 chatStatus 退役）', () => {
  for (const l of LANGS) {
    const o = JSON.parse(read(`web/src/i18n/locales/${l}.json`));
    assert.ok(o.familiar, `${l}.json 缺 familiar 命名空间`);
    for (const k of CHAT_KEYS) {
      assert.ok(typeof o.familiar[k] === 'string' && o.familiar[k].length > 0,
        `${l}.json 缺 familiar.${k} 或为空`);
    }
  }
});

test('E66 A2 占位符契约（E111-刀二重订＋E145-刀一）：chatHello/chatHelloSoothe 禁复读插值；chatHelloPlain 带 {{name}}', () => {
  for (const l of LANGS) {
    const o = JSON.parse(read(`web/src/i18n/locales/${l}.json`));
    // 🏆 E145-刀一（军令 2026-11-19）：chatStatus 键整体退役（状态栏尾缀删除）——
    //    键不得回流（死键断言在 audit-i18n-keys ⑥ 死键表）。
    // 🏆 E111-刀二（主公军令 2026-11-01）：对话舱首语严禁复读锦囊（幸运色/数字）——
    //    chatHello 改「合盘情境甜句」（恋人牌）、chatHelloSoothe 为「磨合规慰句」，
    //    两者均不得再携带 {{color}}/{{num}} 运势插值（复读病根禁回潮）。
    assert.ok(!o.familiar.chatHello.includes('{{color}}') && !o.familiar.chatHello.includes('{{num}}'),
      `${l} chatHello 仍含运势复读插值（E111 禁回潮）`);
    assert.ok(!o.familiar.chatHelloSoothe.includes('{{color}}') && !o.familiar.chatHelloSoothe.includes('{{num}}'),
      `${l} chatHelloSoothe 含运势复读插值`);
    assert.ok(o.familiar.chatHelloPlain.includes('{{name}}'), `${l} chatHelloPlain 缺 {{name}}`);
  }
});

test('E66 B1 后端端点骨架：/api/familiar/chat + Gemini 流式主通道 + DeepSeek 降级', () => {
  const s = readServerWithCompanion();
  assert.ok(s.includes("'/api/familiar/chat'") || s.includes('"/api/familiar/chat"'), '缺 /api/familiar/chat 端点');
  assert.ok(s.includes('streamFamiliarChatGemini'), '缺 Gemini 流式函数');
  assert.ok(s.includes('streamGenerateContent?alt=sse'), '缺 Gemini alt=sse 流式调用');
  assert.ok(s.includes('streamFamiliarChatDeepSeek'), '缺 DeepSeek 降级通道');
  const epIdx = s.indexOf("app.post('/api/familiar/chat'");
  assert.ok(epIdx > -1, '缺端点注册');
  // 🏆 E118 后继化：端点内新增姓名守卫/云端双写接线 ⇒ 窗口 8000→9500
  // 🆕 E137 后继化：chat route 内新增 wellness 触发检测块（chatQ3/养生语义 ⇒
  //    引擎四维处方注入＋meta 帧投影）⇒ 窗口 9500→12000（DeepSeek 降级调用于端点尾部）
  // 🆕 E139 后继化：chat route 内新增 wealth 触发链块（chatQ1/财富语义 ⇒ 五阶
  //    四维处方注入＋meta 帧投影，实距 13424）⇒ 窗口 12000→15000
  // 🆕 E142.1 后继化：chat route 内新增唤名日配额服务端权威块＋deltaGuard 唤名守卫
  //    ＋重试槽合并（DeepSeek 降级实距 15651）⇒ 窗口 15000→17000
  // 🆕 E143 后继化：chat route 头部新增星历限流闸门＋星灵封印前置安检挡回链
  //    ＋systemText 戒律后缀拼接（DeepSeek 降级实距推出 17000）⇒ 窗口 17000→19000
  // 🆕 E144 后继化：chat route 内新增星灵律动块（嘴替/呼吸戒律后缀＋终帧分段
  //    兜底；DeepSeek 降级实距 19256）⇒ 窗口 19000→21000
  // 🆕 E145 后继化：chat route 尾部新增 L0-L2 蒸馏 fire-and-forget 挂块
  //    ＋路由头部核加载＋E145 三块＋E146 四维块（DeepSeek 降级实距 24410）⇒ 窗口 24000→26000
  // 🆕 E147 后继化：chat route 新增路由级气候四级顺位解析块＋E147 纪律块 IIFE
  //    ＋emitDelta 四层清洗链＋done 帧年鉴档案随行＋蒸馏持久化懒回填 ⇒ 窗口 26000→30000
  // 🆕 E162 后继化：chat route 新增双层路由（pro/lite/cap）＋会话准入＋输入截断＋滑动窗口＋成稿扣减（DeepSeek 降级实距 33008）⇒ 窗口 30000→36000
  // 🆕 E163 后继化：chat route 新增 E163 核加载＋实时时空锁＋后缀双锁＋流中守卫＋终帧自愈（DeepSeek 降级实距 35998，旧窗恰截字面）⇒ 窗口 36000→38000
  // 🔴 后继化（E164 刀二，主公军令 2026-12-07）：chat route 新增 IP 地理气象并行解析＋环境/协议/心法后缀块＋协议流过滤器（DeepSeek 降级实距后移）⇒ 窗口 38000→42000
  // 🔴 后继化（E165，主公军令 2026-12-08）：chat route 新增仪式判定＋探针直回＋回礼/心愿语义感应＋仪式提示词叠加（DeepSeek 降级实距见下）⇒ 窗口 46000→49000
  // 🔴 后继化（E165.2，主公军令 2026-12-09）：chat route 新增常规轮今日时间锚点注入＋差旅核对 6h 节流（DeepSeek 降级实距 49277，旧窗 49000 恰截）⇒ 窗口 49000→52000
  // 🔴 后继化 E169（主公军令 2026-12-14）：按需答疑 × 深层共情 × 跨日回声入路由（DeepSeek 降级实距 55612，旧窗 56000 仅余 388 字符）⇒ 窗 56000 ⇒ 60000
  // 🆕 E170.1（主公军令 2026-12-15）：快慢双模分流＋观测累加器入路由（DeepSeek 降级实距 57670，窗 60000 仍余 2330 字符）⇒ 窗口不变
  // 🔴 后继化 E170.2（主公军令 2026-12-15）：深思首字熔断接管入路由（DeepSeek 降级实距 60049，旧窗 60000 恰截）⇒ 窗 60000 ⇒ 62000
  // 🔴 后继化 E171.4（主公军令 2026-12-20）：三层出流过滤链＋换线续接裁决块＋穿搭同源 done 帧入路由（DeepSeek 降级实距 66299，旧窗 62000 截）⇒ 窗 62000 ⇒ 68000
  const epBody = s.slice(epIdx, epIdx + 68000); // 🔴 后继化 E167：感知并行发起＋目标日预报＋zh 漏词守卫入路由 ⇒ 52000 ⇒ 56000（DeepSeek 降级字面量须留在窗内）
  assert.ok(epBody.includes('streamFamiliarChatDeepSeek'), '端点内缺降级调用');
  assert.ok(/降级|fallback/.test(epBody), '端点内缺降级注释/逻辑');
});

test('E66 B2 三层 System Prompt 动态装配（人设 / 本命底牌 / 今日运势）', () => {
  const s = readServerWithCompanion();
  assert.ok(s.includes('FAMILIAR_CHAT_PERSONA'), '缺灵魂兽人设层');
  assert.ok(s.includes('Milo') && s.includes('Sophia'), '人设层缺双 IP');
  assert.ok(s.includes('buildFamiliarChatSystemPrompt'), '缺 prompt 装配函数');
  assert.ok(s.includes('本命底牌'), '缺本命底牌层');
  assert.ok(s.includes('dailyFortune'), '缺今日运势层（dailyFortune 真值核）');
  assert.ok(s.includes('getAstroMatrix'), '缺星历引擎真值');
  assert.ok(s.includes('60~120'), '缺输出字数铁律');
});

test('E66 B3 门控 fail-closed + 算力防盗刷（401/402 先于 SSE header；日上限；断连 abort）', () => {
  const s = readServerWithCompanion();
  const seg = s.slice(s.indexOf('resolveFamiliarChatAuth'));
  assert.ok(seg.includes('NO_TOKEN') && seg.includes('NO_ENTITLEMENT'), '缺门控失败码');
  assert.ok(seg.includes('httpStatus: 401') && seg.includes('httpStatus: 402'), '缺 401/402 分级');
  assert.ok(seg.includes('FAMILIAR_CHAT_DAILY_CAP'), '缺日上限');
  assert.ok(seg.includes('FAMILIAR_CHAT_MIN_GAP_MS'), '缺最小间隔');
  assert.ok(seg.includes('ctrl.abort'), '缺客户端断连 abort 上游（防烧钱）');
  // 402/401 必须在 SSE header 之前返回：端点体内门控代码先于 text/event-stream
  // 🆕 E137 后继化：wellness 触发块插在门控后/SSE header 前（顺序语义不变）⇒ 窗口 6000→7500
  // 🆕 E139 后继化：wealth 触发链块同位插入（顺序语义不变，实距 8078）⇒ 窗口 7500→9000
  // 🆕 E142.1 后继化：唤名配额块插在门控后/SSE header 前（顺序语义不变，实距 10038）⇒ 窗口 9000→11000
  const epIdx = s.indexOf("app.post('/api/familiar/chat'");
  const epBody = s.slice(epIdx, epIdx + 11000);
  const authIdx = epBody.indexOf('resolveFamiliarChatAuth');
  const sseIdx = epBody.indexOf('text/event-stream');
  assert.ok(authIdx > -1 && sseIdx > -1 && authIdx < sseIdx, '门控必须先于 SSE header（防 402 被流吞）');
});

test('E66 C1 前端抽屉舱：CTA 衔接 + 90ms 节流 + 语音槽位 + 零路由跳转', () => {
  const sheet = read('web/src/components/FamiliarChatSheet.tsx');
  assert.ok(sheet.includes('THROTTLE_MS = 90'), '缺 90ms 节流');
  assert.ok(sheet.includes('ks-chat-mic'), '缺麦克风语音槽位');
  assert.ok(sheet.includes('chatMicSoon'), '缺语音槽位占位文案');
  assert.ok(sheet.includes('createPortal'), '应以 portal 挂载（零路由跳转）');
  assert.ok(sheet.includes('onTouchEnd'), '缺下滑手势收起');
  assert.ok(!/navigate\(/.test(sheet), '抽屉舱严禁路由跳转');
  // E68 军令①：输入栏独立微组件 —— 打字 state 局部化，禁触发对话流重渲染
  assert.ok(sheet.includes('ChatInputBar') && sheet.includes('React.memo'), 'E68 输入栏未拆独立微组件');
  assert.ok(sheet.includes('isComposing'), 'E68 缺中文输入法组词回车保护');
  const card = read('web/src/components/FamiliarHomeCard.tsx');
  assert.ok(card.includes('FamiliarChatSheet'), '首页卡未接入抽屉舱');
  assert.ok(card.includes('familiar-chat-cta'), '缺气泡 CTA 衔接入口');
  const css = read('web/src/App.css');
  assert.ok(css.includes('.ks-chat-sheet'), '缺抽屉舱样式');
  // E68 军令②：移动端 55vh；桌面端右下角 420px 悬浮舱（768px 断点），背景视频透出
  assert.ok(css.includes('55vh'), '移动端抽屉高度应为 55vh（E68 军令②）');
  assert.ok(css.includes('min-width: 768px'), '缺桌面端断点（E68 悬浮舱分流）');
  assert.ok(css.includes('477px'), '桌面端悬浮舱宽度应为 477px（E135 扩容 +15mm≈57px）');
  assert.ok(css.includes('contain: content'), '缺渲染隔离（E68 军令①）');
  assert.ok(css.includes('backdrop-filter'), '缺毛玻璃');
  // 🔴 后继化（E164.1，主公军令 2026-12-07 定稿）：E164 三颗横滚形态撤回 ⇒ E70 双核心 wrap 形态恢复
  // 🔴 后继化（E165.1 产线实弹急救，主公军令 2026-12-09）：双核心胶囊由居中改左对齐（与下方输入框左沿逐像素对齐）
  assert.ok(!/\.ks-chat-pills\s*\{[^}]*overflow-x:\s*auto/.test(css), 'E70 药丸行禁横向滚动裁切');
  assert.ok(/\.ks-chat-pills\s*\{[^}]*flex-wrap:\s*wrap/.test(css) && /\.ks-chat-pills\s*\{[^}]*justify-content:\s*flex-start/.test(css), 'E165.1 药丸行须 wrap 受控换行＋左对齐（flex-start）');
  assert.ok(/\.ks-chat-pill\s*\{[^}]*max-width:\s*100%/.test(css), 'E70 单颗药丸须限宽 max-width: 100%');
  // E71：运势气泡避让中央标题（双距 44px）＋ 手绘漫画尖角（双 Tail 双层三角）
  assert.ok(/\.ks-fam-bubble\s*\{[^}]*margin-left:\s*44px/.test(css), 'E71 Milo 气泡须右移（margin-left 44px）');
  assert.ok(/\.ks-fam-sophia \.ks-fam-bubble\s*\{[^}]*margin-right:\s*44px/.test(css), 'E71 Sophia 气泡须左移（margin-right 44px）');
  assert.ok(/\.ks-fam-bubble::after[^}]*border-right:\s*15px/.test(css), 'E71 缺 Milo 左下尖角（金边外层三角）');
  assert.ok(/\.ks-fam-sophia \.ks-fam-bubble::after[^}]*border-left:\s*15px/.test(css), 'E71 缺 Sophia 右下尖角（金边外层三角）');
  assert.ok(/\.ks-fam-bubble::before[\s\S]{0,200}border-right:\s*13px/.test(css), 'E71 缺 Milo 尖角内层底色三角');
  assert.ok(/\.ks-fam-sophia \.ks-fam-bubble::before[\s\S]{0,200}border-left:\s*13px/.test(css), 'E71 缺 Sophia 尖角内层底色三角');
  // E71c：.input-page 严禁非 visible 溢出值 —— 非 visible 纵向值会把横向轴强制成裁切容器，
  // 真页 A/B 实锤把 44px 位移后的运势气泡横向裁切（390 屏 18/11px，1440 桌面 17/9px）
  const inputPageRule = (css.match(/\.input-page\s*\{([^}]*)\}/) || [])[1] || '';
  assert.ok(inputPageRule.length > 0, 'E71c 缺 .input-page 规则');
  assert.ok(!/overflow/.test(inputPageRule), 'E71c .input-page 规则块内禁任何溢出裁切值（气泡会被页盒横向裁切）');
});

test('E69 截断修复：finishReason 留痕 + 断点续写 + 句子完整性守卫', () => {
  const s = readServerWithCompanion();
  // ① finishReason 追踪：非 STOP 收流必须留痕（SAFETY/RECITATION 砍半截正文）
  assert.ok(s.includes('lastFinish'), '流式解析未追踪 finishReason');
  assert.ok(s.includes("finishReason=${lastFinish}"), '非 STOP finishReason 缺日志留痕');
  // ② 断点续写器：半句回填为 model 轮次 + user 续写指令（六语 hint）
  assert.ok(s.includes('tryContinue'), '缺断点续写器 tryContinue');
  assert.ok(s.includes("{ role: 'assistant', content: partial }"), '续写须把半句回填为 model 轮次');
  assert.ok(s.includes('E69_CONTINUE_HINT'), '缺六语续写指令表');
  assert.ok(s.includes('E69_CONTINUE_HINT[lang]'), '续写指令须按 lang 取用');
  // ③ 句子完整性守卫：正文不以终止符收尾 ⇒ 续写一次
  assert.ok(s.includes('_e69IsCompleteSentence'), '缺句子完整性守卫函数');
  assert.ok(s.includes('!_e69IsCompleteSentence(text)'), '端点未挂完整性守卫');
  // ④ 流中断于半句（text 非空）必须走续写，禁止直接 done（E69 病根直塞）
  assert.ok(s.includes('流中断于半句'), '缺「流中断于半句」续写分支');
  // ⑤ 续写指令六语齐全（zh/en/es/fr/th/vi）
  for (const lg of ['zh', 'en', 'es', 'fr', 'th', 'vi']) {
    assert.ok(new RegExp(`^  ${lg}: ` + "'" , 'm').test(s) || s.includes(`  ${lg}: `), `续写指令缺语种 ${lg}`);
  }
});

test('E76 【带路按钮名副其实】报告尾「由她/他带路开始互动吧」回首页即微光提示（E107 后继化）', () => {
  // 🐾 E78（主公亲令 2026-10-20）: 中部「灵宠已就位」条退役，唯一带路口＝页尾
  //   AdoptFamiliarCTA 认领态按钮（adopt-lead-home），意图标记锚点随之迁移。
  // 🍀 E107-刀二 后继化（主公军令 2026-10-31）: 回首页禁自动弹舱——意图标记消费
  //   改「0.75s 微光脉冲＋锦囊气泡」静候点触（三阶动线第一阶），开舱权归
  //   幸运卡片 CTA／气泡 CTA；标记写入/消费即删契约不变。
  const cta = read('web/src/components/AdoptFamiliarCTA.tsx');
  // ① 报告尾 CTA：写一次性意图标记 + 单页跳首页（不得只跳转）
  assert.ok(cta.includes('data-testid="adopt-lead-home"'), 'E76 带路按钮缺 testid');
  // 🔴 E88-④（主公军令 2026-10-26）窗放宽 1800：带路按钮 onClick 承接两段交互第二段
  //    （意图标记＋清 result 双仓＋清劫持源＋回首页），onLeadHome 调用位相应后移。
  const seg = cta.slice(cta.indexOf('data-testid="adopt-lead-home"'), cta.indexOf('data-testid="adopt-lead-home"') + 1800);
  assert.ok(seg.includes("sessionStorage.setItem('ks_open_familiar_chat', '1')"), 'E76 带路按钮未写一次性意图标记');
  assert.ok(seg.includes('onLeadHome'), 'E76 带路按钮未走宿主跳转回调');
  // ② 首页消费：读到标记即微光提示（脉冲＋锦囊气泡）+ 消费即删（防刷新重复弹）+ 无灵宠档不提示
  const card = read('web/src/components/FamiliarHomeCard.tsx');
  assert.ok(card.includes("sessionStorage.getItem('ks_open_familiar_chat')"), 'E76 首页未消费意图标记');
  assert.ok(card.includes("sessionStorage.removeItem('ks_open_familiar_chat')"), 'E76 意图标记未消费即删');
  const eseg = card.slice(card.indexOf("sessionStorage.getItem('ks_open_familiar_chat')") - 300, card.indexOf("sessionStorage.getItem('ks_open_familiar_chat')") + 700);
  assert.ok(/if \(!rec\) return/.test(eseg), 'E76 缺无灵宠档守卫（防空舱）');
  assert.ok(/setFamPulse\(true\)|showBubble\(/.test(eseg), 'E107 微光提示缺场（脉冲/气泡）');
  assert.ok(!eseg.includes('setChatOpen(true)'), 'E107 违例：回首页仍自动弹舱');
});

test('E78 【界面去重】中部「灵宠已就位」条退役，报告页灵宠入口唯一化（仅页尾 AdoptFamiliarCTA）', () => {
  const page = read('web/src/pages/WealthReportPage.tsx');
  // ① 中部夹层模块（易经/塔罗与财富年鉴之间）严禁回潮：
  //    旧条特征 = data-testid="wealth-lead-home" ＋ t('familiar.adopted')「灵宠已就位」
  assert.ok(!page.includes('data-testid="wealth-lead-home"'), 'E78 旧中部带路条 testid 回潮');
  assert.ok(!page.includes("t('familiar.adopted')"), 'E78 中部「灵宠已就位」文案回潮');
  assert.ok(!/marginTop: '16px', padding: '12px 14px', borderRadius: '12px'/.test(page),
    'E78 旧中部条样式块回潮');
  // ② 唯一入口＝页尾 Gate 45-B 承接位（AdoptFamiliarCTA 恰一次挂载）
  assert.strictEqual((page.match(/<AdoptFamiliarCTA/g) || []).length, 1, 'E78 AdoptFamiliarCTA 挂载数须恰为 1');
  // ③ E76 意图链路在唯一入口上仍然完整（组件内 setItem ＋ 首页消费）
  const cta = read('web/src/components/AdoptFamiliarCTA.tsx');
  assert.ok(cta.includes("sessionStorage.setItem('ks_open_familiar_chat', '1')"), 'E78 唯一入口未继承 E76 意图标记');
});

test('E77 【视觉动线镜像】桌面悬浮舱按角色朝向左右分流（Milo 右下 / Sophia 左下）', () => {
  const sheet = read('web/src/components/FamiliarChatSheet.tsx');
  const css = read('web/src/App.css');

  // ① 组件：定位真源＝IP（禁止按用户可自定义的名字串猜）
  assert.ok(/data-familiar=\{ip === 'Milo' \? 'milo' : 'sophia'\}/.test(sheet),
    'E77 舱根节点缺 data-familiar（须按 ip 判定，不得按 name 猜）');
  assert.ok(!/data-familiar=\{[^}]*name/.test(sheet), 'E77 定位禁止依赖 name（用户可自定义名字）');

  // ② 桌面断点块内：Milo 保持右下、Sophia 镜像左下（flex 换边＋左右内边距对调）
  const mediaIdx = css.indexOf('@media (min-width: 768px)');
  assert.ok(mediaIdx > -1, 'E77 缺桌面断点');
  const mediaBlock = css.slice(mediaIdx, mediaIdx + 1600);
  assert.ok(/\.ks-chat-layer\s*\{[^}]*justify-content:\s*flex-end[^}]*padding:\s*0 24px 20px 0/.test(mediaBlock),
    'E77 Milo 侧默认须保持右下（flex-end ＋ padding 0 24px 20px 0）');
  assert.ok(/\.ks-chat-layer\[data-familiar="sophia"\]\s*\{[^}]*justify-content:\s*flex-start[^}]*padding:\s*0 0 20px 24px/.test(mediaBlock),
    'E77 Sophia 须镜像左下（flex-start ＋ 左右内边距对调）');
  // 镜像对称：舱体尺寸与底距不得另起一套（禁分角色改宽高/底距）
  // 🏆 E135-刀一（主公军令 2026-11-11）：420×600 → 477×638（宽 +57px/高 +38px，桌面端独占）
  assert.ok(/\.ks-chat-sheet\s*\{[^}]*width:\s*477px[^}]*height:\s*638px/.test(mediaBlock),
    'E77 两侧舱体须同尺寸（width 477 / height 638 单源；E135 扩容后继化）');
  assert.ok(!/\.ks-chat-sheet\[data-familiar[^{]*\{[^}]*\b(left|right):/.test(css),
    'E77 禁给 sheet 加 left/right 绝对定位（须在流内保证严格镜像）');

  // ③ 动画纯纵向：换边不得出现横向闪现残影
  assert.ok(!/@keyframes ksChatPop[^}]*translateX/.test(css), 'E77 入场动画禁横向位移（translateX）');
  assert.ok(!/@keyframes ksChatUp[^}]*translateX/.test(css), 'E77 移动端上滑动画禁横向位移');

  // ④ 移动端不受影响：sophia 镜像规则必须落在 768px 断点内（不得外溢成全端生效）
  const outside = css.replace(mediaBlock, '');
  assert.ok(!/\.ks-chat-layer\[data-familiar="sophia"\]/.test(outside),
    'E77 镜像规则误落在桌面断点之外（会污染移动端）');
});

test('E79→E156 【六语词条焕新】模式弹窗「缘分密码/财富密码」母语级黑话＋icon 文字列排版', () => {
  // ① 六语 24 键值逐字对齐军令总表（禁机翻；泰语บุพเพสันนิวาส/越语Mật Mã 汉越词根必须原样）
  const TABLE = {
    zh: { compatibilityMode: '缘分密码', compatibilityModeDesc: '情爱 · 商道 · 挚友，解锁双人关系坐标', wealthMode: '财富密码', wealthModeDesc: '解锁先天财库密码' },
    en: { compatibilityMode: 'Resonance Code', compatibilityModeDesc: 'Romance · Business · Friendship — unlock your two-person coordinates', wealthMode: 'Wealth Code', wealthModeDesc: 'Unlock Your Natal Wealth Vault' },
    fr: { compatibilityMode: 'Code de Résonance', compatibilityModeDesc: 'Amour · Affaires · Amitié — débloquez vos coordonnées à deux', wealthMode: 'Clé de la Richesse', wealthModeDesc: 'Déverrouillez votre trésor de richesse inné' },
    es: { compatibilityMode: 'Código de Resonancia', compatibilityModeDesc: 'Amor · Negocios · Amistad — desbloquea sus coordenadas en pareja', wealthMode: 'Código de la Riqueza', wealthModeDesc: 'Desbloquea tu bóveda de riqueza natal' },
    th: { compatibilityMode: 'รหัสคลื่นชะตา', compatibilityModeDesc: 'รัก · ธุรกิจ · มิตรภาพ — ปลดล็อกพิกัดของคุณทั้งสอง', wealthMode: 'รหัสลับความมั่งคั่ง', wealthModeDesc: 'ปลดล็อกรหัสลับคลังสมบัติพื้นดวง' },
    vi: { compatibilityMode: 'Mật Mã Nhân Duyên', compatibilityModeDesc: 'Tình Ái · Sự Nghiệp · Hữu Nghị — mở khóa tọa độ của hai người', wealthMode: 'Mật Mã Tài Lộc', wealthModeDesc: 'Mở khóa mật mã kho tài lộc bẩm sinh' },
  };
  for (const [lang, kv] of Object.entries(TABLE)) {
    const d = JSON.parse(read(`web/src/i18n/locales/${lang}.json`));
    for (const [k, v] of Object.entries(kv)) {
      assert.strictEqual(d.input && d.input[k], v, `E79 ${lang}.input.${k} 未逐字对齐军令总表`);
    }
  }
  assert.ok(!JSON.parse(read('web/src/i18n/locales/zh.json')).input.compatibilityMode.includes('合婚'), 'E79 旧「合婚密码」残留');

  // ② 两处弹窗调用点均为 icon＋文字列结构（mode-text 收编 label/desc，禁退回三并列 flex 项）
  const app = read('web/src/App.tsx');
  const modeTextCount = (app.match(/className="mode-text"/g) || []).length;
  assert.ok(modeTextCount >= 4, 'E79 两处弹窗×两模式均须包 mode-text 文字列（≥4）');
  // label/desc 必须包在 mode-text 内（flex 三并列项会让长副标题挤压图标）
  const pairs = app.match(/<span className="mode-text">\s*<span className="mode-label">[\s\S]*?<span className="mode-desc">/g) || [];
  assert.ok(pairs.length >= 4, 'E79 mode-option 内 label/desc 未收进文字列（两处弹窗×两模式）');

  // ③ CSS：文字列吃剩余宽＋min-width 归零触发换行＋标题单行省略号兜底＋副标题 anywhere 断行
  const css = read('web/src/App.css');
  assert.ok(/\.mode-text\s*\{[^}]*flex:\s*1[^}]*min-width:\s*0/.test(css), 'E79 缺 mode-text 弹性列（flex:1＋min-width:0）');
  assert.ok(/\.mode-text \.mode-label\s*\{[^}]*white-space:\s*nowrap/.test(css), 'E79 主标题未锁单行（nowrap）');
  assert.ok(/\.mode-text \.mode-desc\s*\{[^}]*overflow-wrap:\s*anywhere/.test(css), 'E79 副标题缺 anywhere 断行');
  // 图标 48px 固定宽守恒（禁被挤压）
  assert.ok(/\.mode-icon\s*\{[^}]*width:\s*48px/.test(css), 'E79 mode-icon 48px 固定宽被破坏');
});
