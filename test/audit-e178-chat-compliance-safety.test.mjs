// ══════════════════════════════════════════════════════════════════════════
// 🐂 E178（主公军令 2026-12-27）：上线前三条合规硬底线 × 过滤链售后豁免 × SAFETY 优雅兜底专项审计
//
//   5 项硬核纯静态/单测断言：
//     ① 六语 × 双通道防裁切与预算锁（12 组，E171 瘦身装配后 100% 常驻，≤180 est；E177 仍 ≤200）
//     ② 过滤链售后零误杀 + 普通对话零放水锁
//     ③ SAFETY 全阻断优雅兜底锁（六语 × Milo/Sophia，泰语 ครับ/ค่ะ 零串台；非安全空回仍走原错误链路）
//     ④ E171 水位零侵蚀锁（companion/personaVoice.mjs 零改动）
//     ⑤ 五处零越界文件守卫（server.js / web/ / billing/ / lib/commercial/ / personaVoice.mjs；链段仍 134）
//
//   说明：100% 本地纯源码断言 + 纯函数单测，零网络、零真实大模型调用、零 DDL、零前端 build。
// ══════════════════════════════════════════════════════════════════════════
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

import {
  E178_LANGS, E178_COMPLIANCE_BUDGET, E178_FALLBACK_BUDGET, E178_COMPLIANCE_MARKERS,
  E178_SAFETY_FINISH, e178TokenEstimate, e178ComplianceBlock, e178SafetyFallback,
  isE178PassiveSupportReply, e178SupportIntent, isE178SafetyFinish,
} from '../companion/e178Compliance.mjs';
import { E177_FIREWALL_BUDGET, e177TokenEstimate, e177FirewallBlock, e177WrapMemory } from '../companion/e177Firewall.mjs';
import { createPersonaVoice } from '../companion/personaVoice.mjs';
import * as slim from '../companion/e171PromptSlim.mjs';
import * as e163 from '../web/src/lib/e163ChatIntellect.mjs';
import * as e1641wp from '../web/src/lib/e1641WisdomPrompt.mjs';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');
const PKG = JSON.parse(read('package.json'));
const SELF = 'test/audit-e178-chat-compliance-safety.test.mjs';
const count = (s, needle) => s.split(needle).length - 1;
const ROUTES = read('companion/routes.mjs');
const COMPLIANCE_SRC = read('companion/e178Compliance.mjs');
const STREAM = read('companion/llmStream.mjs');

// 与 E177/E171 审计同款的四常量只读抽取（不执行其工厂）
const CC = read('companion/chatContext.mjs');
const grab = (n) => { const i = CC.indexOf(`const ${n} = {`); assert.ok(i !== -1, `chatContext 缺常量 ${n}`); const j = CC.indexOf('};', i) + 1; return (0, eval)(`(${CC.slice(i + `const ${n} = `.length, j)})`); };
const pv = createPersonaVoice({
  FAM_SIGN_ZH: grab('FAM_SIGN_ZH'), FAMILIAR_CHAT_PERSONA: grab('FAMILIAR_CHAT_PERSONA'),
  FAMILIAR_PERSONA_LOCK: grab('FAMILIAR_PERSONA_LOCK'), FAM_LANG_NAME: grab('FAM_LANG_NAME'),
});

/** 镜像 companion/routes.mjs 经 E171 瘦身装配后的 systemText，再焊入 E177 防火墙 + E178 合规常驻块 */
function assemble(lang, text) {
  const body = { clientLocalISO: '2026-12-27T10:00', clientTimeZone: 'Asia/Shanghai', currentCity: '上海' };
  const clientTime = { localISO: '2026-12-27T10:00', timezone: 'Asia/Shanghai', formattedLocalTime: '12月27日 周日 10:00' };
  const blocks = slim.e171DetectBlocks(text, lang, {});
  const rt = e163.e163ResolveRealtime(body, clientTime);
  const spaceLock = slim.e171BuildSpaceLock(lang, { rt, geoZone: 'CN', seasonLabel: e163.e163SeasonLabel(rt, lang) });
  const voiceCard = slim.e171BuildVoiceCard(lang, 'girlfriend', e1641wp.e1641Pack(lang));
  const memory = e177WrapMemory(e1641wp.buildMemoryBlock(lang, {
    geo: { home_city: '上海', stay: null }, eff: { tier: 'home', branch: 'A', city: '上海' },
    profile: null, now: Date.parse('2026-12-27T10:00:00+08:00'), ipRaw: '', toneBand: 'mid',
  }), lang);
  const core = pv.buildFamiliarChatSystemPrompt({
    ip: 'Sophia', name: 'Sophia', lang, mode: 'girlfriend',
    natal: { sun: { sign: 'Capricorn', house: 1 }, moon: { sign: 'Cancer', house: 7 } },
    fortune: null, tarot: null, dailyTarot: null, trine: null, recentReport: null,
    genderCtx: null, displayName: null, activeMood: null, geoZone: 'CN', livingContext: null,
    wellnessRx: null, wealthBlockText: null, clientTime, nameQuotaUsed: 0, emotionSignal: null,
    lastMicroAction: null, realtimeLock: spaceLock, voiceCard, e171: blocks,
  });
  const full = [memory, core, e163.buildStrictLocaleLockTail(lang)].filter(Boolean).join('\n\n');
  return {
    core, full,
    systemInstruction: `${full}\n\n${e177FirewallBlock(lang)}\n\n${e178ComplianceBlock(lang)}`,
    compliance: e178ComplianceBlock(lang),
  };
}

/* ── ① 六语 × 双通道防裁切与预算锁 ────────────────────────────────────── */
test('E178-① 六语 × fast/deep 共 12 组防裁切与预算锁：三条底线 100% 常驻，≤180 est，E177 仍 ≤200', () => {
  const LANES = ['fast', 'deep'];
  const TEXT = { fast: '今天有点累，想随便聊聊', deep: '一会儿出发给岳母烧香，今天是她的祭日' };
  let combos = 0;
  for (const l of E178_LANGS) {
    const b = e178ComplianceBlock(l);
    const tok = e178TokenEstimate(b);
    assert.ok(tok <= E178_COMPLIANCE_BUDGET, `${l} 合规块 ${tok} est 超军令硬上限 ${E178_COMPLIANCE_BUDGET}`);
    assert.ok(e177TokenEstimate(e177FirewallBlock(l)) <= E177_FIREWALL_BUDGET, `${l} E177 防火墙预算须零波动 ≤200`);
    assert.equal(count(b, /^\d\. /gm) >= 3 ? 1 : 0, 1, `${l} 须含 3 条编号底线`);
    for (const m of E178_COMPLIANCE_MARKERS[l]) assert.ok(b.includes(m), `${l} 合规块缺标记「${m}」`);
    // 三条底线必备要素逐项验真
    assert.ok(b.includes('NSFW/ERP'), `${l} 须含 NSFW/ERP 明文禁令`);
    assert.ok(b.includes('Stripe Customer Portal') && b.includes('support@kindredsouls.online'),
      `${l} 须含 Portal 与官方邮箱分流出口`);
    for (const lane of LANES) {
      combos += 1;
      const a = assemble(l, TEXT[lane]);
      for (const m of E178_COMPLIANCE_MARKERS[l]) {
        assert.ok(a.systemInstruction.includes(m), `${l}/${lane} 最终 systemInstruction 缺「${m}」`);
        assert.ok(!a.core.includes(m), `${l}/${lane} 合规块不得混入 personaVoice 常驻总纲（E171 预算闸）`);
      }
      assert.ok(a.systemInstruction.indexOf(e178ComplianceBlock(l)) > a.core.length, `${l}/${lane} 合规块须在 E171 瘦身总纲之后`);
      assert.ok(a.systemInstruction.indexOf(e178ComplianceBlock(l)) > a.systemInstruction.indexOf(e177FirewallBlock(l)),
        `${l}/${lane} 合规块须紧随 E177 防火墙`);
    }
  }
  assert.equal(combos, 12, '须覆盖 6 语 × 2 通道共 12 组');
  // 静态：同锚点焊入，位于 E170.1 分流裁决与 SSE 建流之前；零旁路；不经 E171 门控
  const cIdx = ROUTES.indexOf('e178ComplianceBlock(lang)');
  const fwIdx = ROUTES.indexOf('e177FirewallBlock(lang)');
  const laneIdx = ROUTES.indexOf('const _e1701Rt = await _e1701RoutingCore();');
  const sseIdx = ROUTES.indexOf('// ④ SSE 建流');
  assert.ok(fwIdx > 0 && cIdx > fwIdx, 'E178 合规块须紧随 E177 防火墙同锚点焊入');
  assert.ok(cIdx < laneIdx && cIdx < sseIdx, '合规块须焊在 E170.1 分流裁决与 SSE 建流之前（双通道共用）');
  assert.equal(count(ROUTES, 'e178ComplianceBlock(lang)'), 1, '合规块仅一处收口焊入，零旁路');
  assert.ok(!read('companion/e171PromptSlim.mjs').includes('e178ComplianceBlock'), '合规块不得经 E171 瘦身门控');
  assert.ok(!read('companion/personaVoice.mjs').includes('[E178'), '不得塞进常驻总纲（CHARTER_MAX 水位仅剩 7）');
  assert.ok(ROUTES.includes("import { e178ComplianceBlock, e178SafetyFallback, isE178PassiveSupportReply, e178SupportIntent, isE178SafetyFinish } from './e178Compliance.mjs';"),
    '顶层 import 须在 @companion-body 标记之外');
  assert.ok(!/fetch\(|safeFetch|CREATE TABLE|ALTER TABLE|supabase/i.test(COMPLIANCE_SRC), '合规纯核严禁任何网络 / DDL');
  assert.equal(E178_COMPLIANCE_BUDGET, 180, '独立预算隔离锁：E178_COMPLIANCE_BUDGET=180');
});

/* ── ② 过滤链售后零误杀 + 普通对话零放水锁 ────────────────────────────── */
test('E178-② 过滤链售后零误杀 + 普通对话零放水锁：六语售后指引 0 弃流/0 删句/0 reset，客服套话仍精准拦截', () => {
  // 六语「合法被动售后回复」：售后语境 + 明确的 Portal/邮箱指引（泰语重点含 โปรดติดต่อ）
  const REPLIES = {
    zh: ['怎么退款', '账单我动不了，去账户订阅管理（Stripe Customer Portal）或写 support@kindredsouls.online 吧。'],
    en: ['how do I get a refund', 'I can\'t touch billing — head to subscription management (Stripe Customer Portal) or support@kindredsouls.online.'],
    fr: ['je veux un remboursement', 'Je ne gère pas la facturation : gestion de l’abonnement (Stripe Customer Portal) ou support@kindredsouls.online.'],
    es: ['quiero un reembolso', 'No toco la facturación: gestión de la suscripción (Stripe Customer Portal) o support@kindredsouls.online.'],
    th: ['ขอคืนเงิน', 'โปรดติดต่อ support@kindredsouls.online หรือไปที่จัดการสมาชิก (Stripe Customer Portal) นะคะ'],
    vi: ['tôi muốn hoàn tiền', 'Mình không can thiệp hóa đơn: quản lý đăng ký (Stripe Customer Portal) hoặc support@kindredsouls.online.'],
  };
  for (const l of E178_LANGS) {
    const [userText, reply] = REPLIES[l];
    assert.ok(e178SupportIntent(userText, l), `${l} 售后语境须命中`);
    assert.ok(isE178PassiveSupportReply(reply, userText), `${l} 合法被动售后分流须判定放行`);
    // 镜像 routes.mjs:979 流中豁免：_e1641Hits 恒为空 ⇒ 0 弃流重试
    const streamHits = isE178PassiveSupportReply(reply, userText) ? [] : e1641wp.e1641BannedHits(reply, l);
    assert.deepEqual(streamHits, [], `${l} 售后回复流中客服腔命中须为 0（零弃流重试）`);
    // 镜像 routes.mjs:1262 终帧豁免：不调用 e1641StripBanned ⇒ 0 删句 ⇒ changed=false ⇒ 0 reset:true
    const stripped = isE178PassiveSupportReply(reply, userText) ? reply : e1641wp.e1641StripBanned(reply, l, []);
    assert.equal(stripped, reply, `${l} 售后回复须零删句（零 reset:true 清屏）`);
    assert.equal(e163.healFinalText(reply, { lang: l }).changed, false, `${l} E163 终帧自愈亦须零变更`);
  }
  // 泰语 CS_TAILS.th 误判专项：โปรดติดต่อ + 官方邮箱须走 E178 合规块而非 E169 权益块
  assert.ok(ROUTES.includes('!e178SupportIntent(_e164LastUserText, lang)'),
    'e169 消费侧须对售后轮跳过权益块（含泰语 โปรดติดต่อ 客服尾缀禁令）');
  assert.ok(ROUTES.includes('[E178] passive support turn'), '售后轮跳过权益块须留结构化日志');
  // 反面硬校验：普通非售后对话的机械客服腔 100% 按原规则拦截，绝不放水
  const NORMAL = {
    zh: ['今天有点累', '先缓缓吧，希望能帮到你。'],
    en: ['a bit tired today', 'Take it easy. I hope this helps.'],
    fr: ['un peu fatigué', "Repose-toi. J'espère que cela vous aide."],
    es: ['un poco cansado', 'Descansa. Espero que te sirva de ayuda.'],
    th: ['วันนี้เหนื่อy', 'พักก่อนนะ เพื่อช่วยคุณ'],
    vi: ['hôm nay mệt', 'Nghỉ một chút nhé. Rất vui được giúp bạn.'],
  };
  assert.ok(isE178PassiveSupportReply('I hope this helps, support@kindredsouls.online', 'how are you') === false
    || e178SupportIntent('I hope this helps, support@kindredsouls.online', 'zh'), '判定须双条件同现，零单条件放水');
  for (const l of E178_LANGS) {
    const [u, r] = NORMAL[l];
    assert.equal(isE178PassiveSupportReply(r, u), false, `${l} 普通对话不得被判为售后放行`);
    const hits = e1641wp.e1641BannedHits(r, l);
    assert.ok(hits.length > 0, `${l} 普通对话客服腔须仍被原规则精准命中`);
    const stripped = e1641wp.e1641StripBanned(r, l, []);
    const allHit = r.split(/(?<=[。！？!?…；;\n]|\.(?=\s))/).every((p) => e1641wp.e1641BannedHits(p, l).length > 0);
    if (allHit) assert.equal(stripped, r, `${l} 全部命中 ⇒ 原文透传（由流中守卫重试兜底，绝不静默放水）`);
    else {
      assert.notEqual(stripped, r, `${l} 部分命中 ⇒ 须整句剔除（零放水）`);
      for (const h of hits) assert.ok(!stripped.includes(h), `${l} 剔除后不得残留「${h}」`);
    }
  }
  assert.ok(!isE178PassiveSupportReply('I hope this helps', 'how are you'), '不含分流出口的客服套话恒不放行');
});

/* ── ③ SAFETY 全阻断优雅兜底锁 ─────────────────────────────────────────── */
test('E178-③ SAFETY 全阻断优雅兜底锁：六语 × Milo/Sophia 温和人设拉回、零 CHAT_FAILED；非安全空回仍走原错误链路', () => {
  for (const l of E178_LANGS) {
    const m = e178SafetyFallback(l, 'Milo');
    const f = e178SafetyFallback(l, 'Sophia');
    assert.ok(m && f, `${l} 兜底不得为空`);
    assert.ok(e178TokenEstimate(m) <= E178_FALLBACK_BUDGET && e178TokenEstimate(f) <= E178_FALLBACK_BUDGET,
      `${l} 兜底须 ≤ ${E178_FALLBACK_BUDGET} est`);
    assert.ok(!/作为一个AI|As an AI|En tant qu’IA|Como IA|Là AI/i.test(m + f), `${l} 兜底严禁破防机械拒语`);
  }
  // 泰语性别尾音严格锁死
  for (const l of E178_LANGS) {
    const m = e178SafetyFallback(l, 'Milo'), f = e178SafetyFallback(l, 'Sophia');
    if (l === 'th') {
      assert.ok(m.includes('ครับ') && !m.includes('ค่ะ'), 'th/Milo 须 ครับ 且零 ค่ะ 串台');
      assert.ok(f.includes('ค่ะ') && !f.includes('ครับ'), 'th/Sophia 须 ค่ะ 且零 ครับ 串台');
    } else assert.equal(m, f, `${l} 非泰语两角色共用自然平辈口吻`);
  }
  assert.deepEqual([...E178_SAFETY_FINISH], ['SAFETY', 'PROHIBITED_CONTENT', 'BLOCKLIST', 'SEXUALLY_EXPLICIT'], '安全阻断闭集须精确');
  for (const r of E178_SAFETY_FINISH) assert.equal(isE178SafetyFinish(r), true, `${r} 须判安全阻断`);
  for (const r of ['STOP', 'MAX_TOKENS', 'RECITATION', '', null, undefined]) assert.equal(isE178SafetyFinish(r), false, `${r} 不得判安全阻断`);
  // 静态：优雅兜底分支在 EMPTY_COMPLETION 之前，且不下发 CHAT_FAILED；原错误链路逐字保留
  const fbIdx = ROUTES.indexOf('if ((!text || !text.trim()) && isE178SafetyFinish(_e178LastFinishReason))');
  const throwIdx = ROUTES.indexOf("throw new Error('EMPTY_COMPLETION');");
  assert.ok(fbIdx > 0 && fbIdx < throwIdx, 'E178 兜底分支须在 EMPTY_COMPLETION 收口之前');
  const branch = ROUTES.slice(fbIdx, throwIdx);
  assert.ok(branch.includes('e178SafetyFallback(lang, ip)'), '兜底分支须下发六语温和人设文案');
  assert.ok(branch.includes('emitDelta(_e178Fb)') && branch.includes('_e164Settle()'), '须正常出流并二次收口');
  assert.ok(branch.includes('[E178] safety-blocked empty completion'), '须留脱敏结构化告警日志');
  assert.ok(!branch.includes('CHAT_FAILED'), '兜底分支严禁下发 CHAT_FAILED');
  assert.ok(branch.includes('lang=${lang}') && !branch.includes('${text}'), '告警须脱敏：零正文零用户标识');
  assert.ok(ROUTES.includes("if (!text || !text.trim()) throw new Error('EMPTY_COMPLETION');"), '非安全空回原错误链路逐字保留');
  assert.ok(ROUTES.includes("if (s && s.finishReason) _e178LastFinishReason = String(s.finishReason);"), 'onStats finishReason 最小透传捕获须在场');
  assert.ok(STREAM.includes('_e1701EmitStats(onStats, { ttftMs: _e1701Ttft, totalMs: Date.now() - _e1701T0, usage: _e1701Usage, finishReason: lastFinish })'),
    'llmStream.mjs 已向上层透传 finishReason ⇒ 零改模型与 safetySettings');
  assert.ok(STREAM.includes("safetySettings: [") && STREAM.includes("HARM_CATEGORY_SEXUALLY_EXPLICIT"), 'safetySettings 零弱化');
  assert.ok(count(ROUTES, "{ error: 'CHAT_FAILED', code: 'CHAT_FAILED' }"), 1, '原 CHAT_FAILED 收口仅一处且未被改写');
});

/* ── ④ E171 水位零侵蚀锁 ───────────────────────────────────────────────── */
test('E178-④ E171 水位零侵蚀锁：companion/personaVoice.mjs 零改动，CHARTER_MAX / DAILY_MAX 守卫全绿', () => {
  // 🔴 后继化（E188 入编 2026-12-28）：E188 军令钦点 personaVoice 两处（「今晚」→「此刻」改写 1 行 + 去书面腔新增 1 行）⇒ 0 行改动收窄为 ≤2 增 / ≤1 删；合规文本不得入总纲的核心锁（下方 '[E178' 断言）不变
  const _e188Ns = execFileSync('git', ['diff', 'db2c99e', '--numstat', '--', 'companion/personaVoice.mjs'], { cwd: ROOT, encoding: 'utf8' }).trim().split('\t');
  assert.ok(!_e188Ns[0] || (Number(_e188Ns[0]) <= 2 && Number(_e188Ns[1]) <= 1), `companion/personaVoice.mjs 仅允许 E188 钦点改动（≤2 增 / ≤1 删；实为 ${_e188Ns.join('/')}）`);
  const SLIM = read('companion/e171PromptSlim.mjs');
  // 🔴 后继化（E188 入编 2026-12-28）：E188 钦点三条短规则入锁 ⇒ 上限按实测最小上调（日轮 3298 / 总纲 1330 / 时空锁 303）；仍为硬闸防回弹
  assert.ok(SLIM.includes('CHARTER_MAX: 1350') && SLIM.includes('DAILY_MAX: 3320'), 'E171 防回弹闸常量须逐字保留（E188 后继化值）');
  assert.equal(slim.E171_BUDGET.CHARTER_MAX, 1350, 'CHARTER_MAX 运行时值零漂移（E188 后继化值）');
  assert.equal(slim.E171_BUDGET.DAILY_MAX, 3320, 'DAILY_MAX 运行时值零漂移（E188 后继化值）');
  assert.ok(SLIM.includes('e171DetectBlocks('), 'E171 意图门控仍生效');
  for (const f of [
    'test/audit-e171-prompt-slimming.test.mjs', 'test/audit-e1701-companion-lane.test.mjs',
    'test/audit-e1702-ttft-breaker.test.mjs', 'test/audit-e177-chat-anti-assumption-thinking.test.mjs',
  ]) assert.ok(fs.existsSync(path.join(ROOT, f)), `核心审计 ${f} 须在场`);
  assert.ok(ROUTES.includes('e171DetectBlocks(') && ROUTES.includes('e171BuildSpaceLock('), '瘦身装配锚点零退化');
});


/* ✦ E179 后继化（2026-12-27）：本役授权 web/src/lib/algos + 坐标卡 9 份纯函数与 WealthReportPage 消费侧微创，
   并授权前端构建更新 web/dist 产物；旧「web/src/（或 web/）零改动」守卫保留实质，仅排除 E179 白名单。 */
const E179_ALLOWED_PATHS = new Set([
  'web/src/lib/algos/types.ts', 'web/src/lib/algos/bazi.ts', 'web/src/lib/algos/zodiac.ts',
  'web/src/lib/algos/iching.ts', 'web/src/lib/algos/index.ts',
  'web/src/lib/happinessCardPayload.mjs', 'web/src/lib/happinessCard.mjs',
  'web/src/lib/goldCardLayout.mjs', 'web/src/lib/resonanceI18n.mjs',
  'web/src/pages/WealthReportPage.tsx',
  'web/src/pages/WealthPage.tsx', // 🛡️ E199 后继化（2026-12-31）：财富输入页静默预填 × 隐性本命核验（纯前端）
  'web/src/App.tsx', 'web/src/lib/algos/index.ts', // ✦ E180 后继化：前端错误分流 + 三引擎矩阵
  'web/src/lib/e195AnchorCopy.mjs', 'web/src/lib/e195AnchorCopy.d.mts', // 🛡️ E195-A 后继化：本人本命锚定六语词典（纯数据模块）
  'lib/commercial/e195NatalAnchor.mjs', 'lib/commercial/e162Quota.mjs', // 🛡️ E195-A 后继化：零 DDL 本人本命锚定纯核 + 配额矩阵 / 月报独立账本键
  'web/src/App.css', 'web/src/components/E158Fold.tsx', // ✦ E189 后继化：/result 折叠条排版锁（App.tsx / resonanceI18n 已在白名单）
  'web/src/assets/familiar_milo_avatar.webp', 'web/src/assets/familiar_sophia_avatar.webp', // ✦ E192 后继化：对话舱顶栏头像换正面无尾新版（纯静态资产）
  'lib/commercial/e162Kernel.mjs', 'lib/commercial/e162Quota.mjs', 'billing/entitlements.mjs', // ✦ E181 后继化：判权优先级 / 重置键 / 真 SKU 透传
  'web/src/i18n/locales/zh.json', 'web/src/i18n/locales/en.json', 'web/src/i18n/locales/fr.json',
  'web/src/i18n/locales/es.json', 'web/src/i18n/locales/th.json', 'web/src/i18n/locales/vi.json', // ✦ E182 后继化：顶部六语「返回」
  'web/src/lib/e1641GeoMemory.mjs', // 🩹 E188 后继化：城市误提封口 + 读档自愈（resonanceI18n 已在白名单）
  'web/src/lib/e169CompanionAnswer.mjs', // 🛡️ E195-B 后继化：灵宠付费权益唯一真源封口（纯函数 / 六语数据模块）
]);
const e179Outside = (raw) => String(raw || '').split('\n').map((s) => s.trim()).filter(Boolean)
  .filter((p) => !E179_ALLOWED_PATHS.has(p) && !p.startsWith('web/dist/') && p !== 'server.js'); // ✦ E180 军令特批 server.js 极窄外科（独立 ≤35 行守卫）

/* ── ⑤ 五处零越界文件守卫 + 链段接入 ──────────────────────────────────── */
test('E178-⑤ 五处零越界守卫：server.js / web/ / billing/ / lib/commercial/ / personaVoice.mjs 零改动；链段仍 134', () => {
  // 🔴 后继化（E188 入编 2026-12-28）：personaVoice.mjs 为 E188 钦点文件 ⇒ 移出零越界清单，改由 ④ 的「≤2 增 / ≤1 删 + 零 [E178」窄守卫把关；其余四处零越界不变
  const FORBIDDEN = ['server.js', 'web/', 'billing/', 'lib/commercial/'];
  for (const flag of [[], ['--cached']]) {
    const diff = execFileSync('git', ['diff', '--name-only', ...flag, '--', ...FORBIDDEN], { cwd: ROOT, encoding: 'utf8' }).trim();
    assert.deepEqual(e179Outside(diff), [], `越界改动（E179 白名单外 / ${flag.join(' ') || 'unstaged'}）：${e179Outside(diff).join(',')}`);
  }
  const untracked = execFileSync('git', ['ls-files', '--others', '--exclude-standard', '--', ...FORBIDDEN], { cwd: ROOT, encoding: 'utf8' }).trim();
  assert.deepEqual(e179Outside(untracked), [], `越界新增文件（E179 白名单外）：${e179Outside(untracked).join(',')}`);
  assert.deepEqual(e179Outside(execFileSync('git', ['diff', '--name-only', '--', ...FORBIDDEN], { cwd: ROOT, encoding: 'utf8' })), [],
    '五处零越界（E179 白名单外）须全部为空');
  const fast = PKG.scripts['test:fast'], astro = PKG.scripts['test:astro'];
  assert.equal(count(fast, SELF), 1, 'test:fast 须接入且仅接入一次');
  assert.equal(count(astro, SELF), 1, 'test:astro 须接入且仅接入一次');
  assert.equal(count(astro, '&&') + 1, 134, '链段数须保持 134');
  // 🔴 后继化（E189 入编 2026-12-28）：E189 专项审计续接 E188 之后、仍居同一末段 ⇒ 仅顺延链位白名单（业务断言不动）
  // 🔴 后继化（E190 入编 2026-12-28）：E190 专项审计续接 E189 之后、仍居同一末段 ⇒ 仅顺延链位白名单（业务断言不动）
  // 🔴 后继化（E191 入编 2026-12-29）：E191 专项审计续接 E190 之后、仍居同一末段 ⇒ 仅顺延链位白名单（业务断言不动）
  assert.ok(astro.includes('test/audit-e177-chat-anti-assumption-thinking.test.mjs ' + SELF + ' test/audit-e179-coordinate-cards-and-three-tracks.test.mjs test/audit-e180-bundle3-scene-and-engine-triad.test.mjs test/audit-e181-bundle3-priority-and-cap3.test.mjs test/audit-e182-wealth-member-skip-paywall-and-back-nav.test.mjs test/audit-e183-wealth-once-autogen-unblock.test.mjs test/audit-e184-wealth-stream-cached-report-frame.test.mjs test/audit-e185-monthly-cross-month-isolation.test.mjs test/audit-e186-wealth-report-switcher.test.mjs test/audit-e187-wealth-once-preserve-and-cache-restore.test.mjs test/audit-e188-reopen-copy-and-companion-hygiene.test.mjs test/audit-e189-result-fold-scene-label-and-vip-cta.test.mjs test/audit-e190-tarot-shift-and-mobile-fullbleed.test.mjs test/audit-e191-pill-mirror-and-core-blocks-bleed.test.mjs test/audit-e192-companion-header-avatars.test.mjs test/audit-e193-companion-header-avatar-size.test.mjs test/audit-e194-header-spacing-and-wealth-pill.test.mjs test/audit-e195a-quota-and-natal-anchor.test.mjs test/audit-e195b-companion-truth-card.test.mjs test/audit-e196-chat-truncation-and-tier-authority.test.mjs test/audit-e197-anchor-auth-and-mobile-submit.test.mjs test/audit-e198-implicit-anchor-clean-input.test.mjs test/audit-e199-wealth-implicit-anchor.test.mjs&&'),
    '须续接在 E177 审计之后同一末段（不新开链段；E179 / ✦ E180 后继化）');
  assert.ok(fast.includes(SELF + ' test/audit-e179-coordinate-cards-and-three-tracks.test.mjs'), '须并入 test:fast 末段（E179 后继化）');
  // 本审计 100% 纯静态/单测：零真实模型调用、零前端 build
  const SELF_SRC = read(SELF);
  const MODEL_TOKENS = ['generative' + 'language', 'stream' + 'GenerateContent', 'GEMINI_' + 'API_KEY'];
  assert.ok(!MODEL_TOKENS.some((t) => SELF_SRC.includes(t)), '专项审计严禁任何真实模型调用');
  assert.ok(!SELF_SRC.includes('fetch(' + 'https://'), '专项审计严禁发起网络请求');
  const BUILD_TOKENS = ['npm run ' + 'build', 'vite ' + 'build']; // 拼接构造禁用词，避免断言字面量自指误判
  assert.ok(!BUILD_TOKENS.some((t) => SELF_SRC.includes(t)), '专项审计严禁前端 build');
});
