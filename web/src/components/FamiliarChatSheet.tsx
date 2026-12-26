/**
 * FamiliarChatSheet.tsx —— 灵魂兽半屏上滑毛玻璃抽屉舱（E66 · 主公军令 2026-10-18）
 * ═══════════════════════════════════════════════════════════════════════════
 * 军令要点（E66 模块一「半屏上滑抽屉舱」）：
 *   - 从屏幕底部优雅上滑的**深空毛玻璃**抽屉舱，占屏高 65%~70%；
 *   - 点击遮罩 / 下滑手势 ⇒ 无缝收起；**零路由跳转**，不破坏首页上下文；
 *   - 三段式：①顶部坐席（灵宠头像＋呼吸态＋状态副标题＋关闭）②中间对话流
 *     （开场自动置顶一条结合今日运势与本命盘的问候 ＋ 3 个快捷提问药丸）
 *     ③底部输入栏（文本框＋发送＋**麦克风/语音播报槽位**，为少年音 Milo /
 *     少女音 Sophia 预留 UI 锚点）。
 *
 * 🔴 三条工程纪律（沿袭封仓铁律）：
 *   ① 前端**只传对话**，prompt/星盘/运势全部由服务端真值装配（禁前端拼系统提示）；
 *   ② 流式渲染 **90ms 节流**（E60/E61 验证成熟）：delta 先进 ref 缓冲，定时批量
 *      setState，避免逐字 setState 引发的重排风暴与「拉扯/归顶」；
 *   ③ 权益门禁由服务端 fail-closed 兜底（401/402/429 三态），前端只做友好提示，
 *      绝不把「未解锁也能聊」做成前端假象。
 * ═══════════════════════════════════════════════════════════════════════════
 */
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useTranslation } from 'react-i18next';
import { supabase } from '../lib/supabase';
// 🐂 E173（主公军令 2026-12-25）：对话舱顶栏专用头像 —— 原本体像素 × 原尾层素材合成（512×512 透明底）：
// 尾巴自左下伸出、顺左侧弧线向上环绕、尾尖翘卷至头顶上方；Milo / Sophia 朝向完全一致（尾均在左）。
// 首页骑键主视觉与定制页仍用上方 familiar_milo / familiar_sophia 原图，本役零触碰。
import miloAvatar from '../assets/familiar_milo_avatar.webp';
import sophiaAvatar from '../assets/familiar_sophia_avatar.webp';
// @ts-ignore —— 纯逻辑核（本命真值提取；形状由既有 E46/E49 闸门守备）
import { extractBirthTruth, readFamiliarRecord, familiarChartSig } from '../lib/familiarHome.mjs';
// 🏆 E112-刀二（主公军令 2026-11-01）：最近解锁付费报告读取（形状守卫 fail-closed）
// @ts-ignore —— soulRecentReport.mjs 纯 JS 逻辑核（形状由 E112 闸门守备）
import { readRecentReport } from '../lib/soulRecentReport.mjs';
// 🏆 E113-刀三/刀四（主公军令 2026-11-01）：按日会话固化核（24:00 失效＋跨日判定）
// @ts-ignore —— dailyChatSession.mjs 纯 JS 逻辑核（形状由 E113 闸门守备）
import { loadDailyChatSession, saveDailyChatSession, readLastChatDay, chatSessionDateKey, sessionToChatMsgs, e1717CreateChatPersistGate } from '../lib/dailyChatSession.mjs';
// 🥂 E152-刀三（军令 2026-11-24）：dailyFortune import 退役——跨日首语 helloDaily
//    换血为「坐标与心境校准」老友口吻，零插值零占位，确定性运势核从舱内拔除
//    （首页锦囊 luckPouch 同源核不受影响）。
// 🏆 E114-刀一（主公军令 2026-11-01）：首语插值真值核——六语模板占位符
//    {{tarotCard}}/{{trinePattern}} 的运行时变量（报告真值查表，禁硬编码牌名）
// @ts-ignore —— greetingTruth.mjs 纯 JS 逻辑核（形状由 E114 闸门守备）
import { readReportTarotId, readRecentTarotId, readTrineKey, resolveHelloVars } from '../lib/greetingTruth.mjs';
// 🏆 E118-刀一/刀二/刀四（主公军令 2026-11-02）：用户姓名/昵称静默捕获＋
//    跨日永久档案（ks_familiar_profile_${chartSig} 永不过期——根治跨日失忆）
//    （E142.1-刀二唤名熔断门核统一在 L68 顶部 import——此处旧行退役防重复）
// @ts-ignore —— FAMILIAR_LS_KEY 与 FamiliarHomeCard 同源唯一键
import { FAMILIAR_LS_KEY } from './FamiliarPicker';
// 🏆 E121-SCRIBE-SLOT（主公军令 2026-11-03 · 任务 #701 销项）：破冰密函插槽
//    消费端接线——detectScribeIntent（E120-刀四触发器）＋微缩插槽/大图预览弹层。
// @ts-ignore —— companionScribeTrigger.mjs 纯 JS 逻辑核（形状由 E120/E121 闸门守备）
import { detectScribeIntent, scribeAccountId, scribeIsCoolingDown, scribeMarkShown } from '../lib/companionScribeTrigger.mjs';
// 🏆 E124-LIFESTYLE-MUSE 刀二（主公军令 2026-11-05）：生活方式意图网——密函
//    静默时接管（STYLE/ROADTRIP 六语捕获；fail-closed 寒暄一律 null）。
// @ts-ignore —— detectLifestyleIntent.mjs 纯 JS 逻辑核（形状由 E124 闸门守备）
import { detectLifestyleIntent } from '../lib/detectLifestyleIntent.mjs';
// 🏆 E123-刀四（主公军令 2026-11-04）：罗盘情绪记忆贯通——ks_active_mood
//    读取（当日＋2h 时效）＋5 情绪×6 语第一人称共情首句字典（零 i18n 新键）。
// @ts-ignore —— companionMoodGreetings.mjs 纯 JS 逻辑核（形状由 E123 闸门守备）
import { readActiveMood, readMoodOfDay, moodGreetingLine } from '../lib/companionMoodGreetings.mjs';
// 🆕 E142-刀一（主公军令 2026-11-16）：灵宠有序话题记忆栈——P1 已解锁付费报告
//    话题（隔日持久锚）＋P2 罗盘情绪串联合成器＋tier 归一化根修（写入侧年报档
//    'annual' 与消费端 '_yearly' 错位曾致模式落空跌 plain 兜底——病灶①真根）。
//    🆕 E142.1-刀一（军令 2026-11-17）：P1 话题胶囊前置退役（首句已自然引导，
//    胶囊画蛇添足——topicPillLabel 彻底删除，胶囊栏恒 chatQ1/Q3 基底两颗）。
// @ts-ignore —— companionTopicQueue.mjs 纯 JS 逻辑核（形状由 E142 闸门守备）
import { resolveCompanionGreetingAndQueue, normalizeReportKey, normalizeReportTier } from '../lib/companionTopicQueue.mjs';
// 🆕 E149-刀二/刀三（主公军令 2026-11-20）：L1 行动回访标记——done 帧静默写入
//  ＋body 随行＋P3 首句消费后单次死锁归档（microActionMemory 纯核）
import { readMicroAction, writeMicroAction, markMicroActionFollowedUp } from '../lib/microActionMemory.mjs';
// 🆕 E142.1-刀二（军令 2026-11-17）：唤名三重熔断客户端门——极值情绪在场且
//    当日配额<2 才允许首句/锦囊带名；本地计数随行上行，done 帧权威计数回写。
// @ts-ignore —— userNameMemory.mjs 纯 JS 逻辑核（形状由 E118/E142 闸门守备）
import { extractUserNameIntent, readUserNameProfile, writeUserNameProfile, prependUserName, extremeMoodForName, readNameCallCount, bumpNameCallCount, syncNameCallCount, NAME_CALL_LIMIT } from '../lib/userNameMemory.mjs';
// 🐂 E171.9（主公军令 2026-12-22）：云端回读昵称静默回填（来源优先级写闸唯一入口）
// @ts-ignore —— userNameMemory.mjs 纯 JS 逻辑核（形状由 E118/E171.9 闸门守备）
import { rememberUserName } from '../lib/userNameMemory.mjs';
// 🆕 E142-刀三（主公军令 2026-11-16）：用户终端时钟同步三件套——每次聊天
//    请求实时构造随 body 上行（localISO/timezone/formattedLocalTime 含星期
//    与时段）；服务端形状守卫后注入 System Prompt 顶部高优块（拔「不知道
//    时间/服务器 UTC」病灶③；fail-soft：构造异常 ⇒ 不传 ⇒ 现行为零破坏）。
// @ts-ignore —— clientTimeContext.mjs 纯 JS 逻辑核（形状由 E142 闸门守备）
import { buildClientTimeContext } from '../lib/clientTimeContext.mjs';
// @ts-ignore —— e163ChatIntellect.mjs 纯 JS 逻辑核（E163 闸门守备）
import { buildClientRealtime, readActiveCity } from '../lib/e163ChatIntellect.mjs';
// 🆕 E143-刀一/刀三（军令 2026-11-17）：显式记忆星光微标纯核（后台共振日志零 PII）
// 🏆 E175（军令 2026-12-26）：灵犀默契 2.0 —— 状态栏改由 lib/soulBondV2.js 同源 v2 引擎驱动
//    （9 级 999 分制 / 双轨账本 / 90 天防刷；访客本地同款规则，登录态云端权威快照覆盖）
// @ts-ignore —— soulBondV2Client.mjs 纯 JS 逻辑核（形状由 E175 闸门守备）
import {
  applyEvent, sanitizeV2State, readV2State, writeV2State, snapshot, bondV2StatusLabel,
  fetchCloudSnapshot, mergeLegacyCloud, postCloudEvent, postCloudRitual, localDateKey, HEARTFELT_HINTS,
} from '../lib/soulBondV2Client.mjs';
import SoulBondCard from './SoulBondCard';
// @ts-ignore —— astralMemoryBadge.mjs 纯 JS 逻辑核（形状由 E143 闸门守备）
import { badgeLabel, shouldShowBadge, recordBadge, appendResonanceLog } from '../lib/astralMemoryBadge.mjs';
// @ts-ignore —— e1653GeoFix.mjs 纯 JS 逻辑核（形状由 E165 闸门守备）
import { e1653IsWeatherQuestion } from '../lib/e1653GeoFix.mjs';
// 🆕 E144-刀一~刀五（军令 2026-11-18）：星灵律动纯核——昼夜色温/跨日重逢/
// 短句留白消费/天时日历锁（.ics）/嘴替三档行内复制（六语自容字典零 i18n 扰动）。
// @ts-ignore —— astralRhythmAction.mjs 纯 JS 逻辑核（形状由 e144 闸门守备）
import {
  resolveCircadianPhase, composeCircadianStatus,
  readLastActiveTs, writeLastActiveTs, computeAstralReunionContext, astralReunionBadgeLabel,
  detectAstralCalendarEvent, detectAstralCalendarIntent, defaultAstralWindow,
  buildAstralCalendarICS, astralCalendarFilename, buildAstralCalendarRichFields,
  calendarLockPillLabel, calendarEventSummary,
  parseProxyLine, copyDoneLabel,
} from '../lib/astralRhythmAction.mjs';
import { AmuletScribeSlotCard, AmuletPreviewModal } from './companion/AmuletScribeSlot';
import type { ScribeAmuletType } from './companion/AmuletScribeSlot';
// 🏆 E124-LIFESTYLE-MUSE 刀四（主公军令 2026-11-05）：生活卡微缩插槽＋
//    1080×1748 大图预览弹层（Aura Style Capsule / Soul Roadtrip Guide）。
import { LifestyleMuseSlotCard, LifestylePreviewModal } from './companion/LifestyleMuseSlot';
import type { LifestyleCardType, E164Roadbook } from './companion/LifestyleMuseSlot';
// 🆕 E164（主公军令 2026-12-07）：灵宠「活人感」纯核——两段式路书确认状态机 / 意图分流 / 六语分时胶囊
// @ts-ignore —— e164CompanionIntellect.mjs 纯 JS 逻辑核（形状由 E164 闸门守备）
import { e164RouteConfirmLabel, e164RouteAskKind, e164ExtractRouteCandidates, e164IsRouteConfirmText } from '../lib/e164CompanionIntellect.mjs';
// 🐾 E171.4（主公军令 2026-12-20）：灵宠交互质感精修纯核——第 3 颗「换两条别的线路」胶囊 / 多轮换线续接兜底 /
//    气场穿搭灵感笺动态卡（styleCard 随行）/ 气泡可见正文清洗（隐藏标签 → 协议 → 裸 Markdown）
import { E1714_REROUTE, e1714CandidatesOf, e1714RoadtripContext, e1714VisibleText } from '../lib/e1714CompanionPolish.mjs';
import type { E1714StyleCard } from '../lib/e1714CompanionPolish.mjs';
// @ts-ignore —— e164CityMemory.mjs 纯 JS 逻辑核（常驻地记忆：ks_active_city 写入）
import { writeActiveCity } from '../lib/e164CityMemory.mjs';
// @ts-ignore —— e1641GeoMemory.mjs 纯 JS 逻辑核（E171.10：返程语义判定 × 本机活跃城市缓存回落）
import { e17110IsReturn, e17110ResetActiveCity } from '../lib/e1641GeoMemory.mjs';
// 🆕 E137-刀二（军令 2026-11-12）：星盘时令能量处方卡（服务端 meta 帧 wellnessRx
// 投影驱动——chatQ3/养生语义触发时随流下发，前端纯渲染零重算）
import { WellnessRxSlotCard, isWellnessRxMeta } from './companion/WellnessRxSlot';
import type { WellnessRxMeta } from './companion/WellnessRxSlot';
// 🆕 E139-刀二（军令 2026-11-15）：星盘财商与守财罗盘卡（服务端 meta 帧
//    wealthPrescription 投影驱动——chatQ1/财富语义触发时随流下发，前端纯
//    渲染零重算；主按钮灵宠真名追问直发 send）
import { WealthAdvisorySlotCard, isWealthAdvisoryMeta } from './companion/WealthAdvisorySlot';
import type { WealthAdvisoryMeta } from './companion/WealthAdvisorySlot';
// 🆕 E165（主公军令 2026-12-08）：全球六语节日与太阳回归仪式引擎——开舱探针起势句 / 默契加分常量 / 黑金粒子引擎 / 太阳回归签卡导出
// @ts-ignore —— e165RitualCalendar.mjs 纯 JS 逻辑核（形状由 E165 闸门守备）
import { e165RitualCue, E165_BOND_BONUS } from '../lib/e165RitualCalendar.mjs';
// @ts-ignore —— e165RitualFx.mjs 纯 JS 粒子引擎（按需挂载、播完即毁）
import { e165PlayRitualFx } from '../lib/e165RitualFx.mjs';
// @ts-ignore —— e1651Hotfix.mjs 产线实弹急救纯核（E165.1 主公军令 2026-12-09）
// 🐂 E171.5（主公军令 2026-12-21）：首句防迟到覆盖闸——情绪打卡首句绝对优先；异步开场白世代号＋AbortController 硬超时（≤5s）
import { E1715_OPENER_TIMEOUT_MS, e1715AcceptOpener, e1715CreateOpenerGate, e1715MoodLocked } from '../lib/e1715OpenerGuard.mjs';
import { exportSolarReturnCard, solarSignLabel, solarArchetype } from '../lib/solarReturnCard.mjs';
import type { SolarCardLang } from '../lib/solarReturnCard.mjs';
// ⚖️ E130-PURE-SANCTUARY-RESTORE（主公军令 2026-11-09）：对话舱＝神圣陪伴净土——
//    E129-刀四的羊皮卷长卷弹层（z-140）与内嵌收银托盘（z-141）整体清退；
//    付费引导改为话语间含蓄点拨，交易动作回归 WealthPaywall 专门付费墙页面
//    完成。删 imports + 递卡字典 + state + 函数 + JSX＝零残留。

export type FamiliarIp = 'Milo' | 'Sophia';

/** 🆕 E164 刀一：服务端 done 帧路书对象形状守卫（fail-closed：坏形状 ⇒ 不渲染） */
function isE164Roadbook(b: unknown): b is E164Roadbook {
  if (!b || typeof b !== 'object') return false;
  const o = b as { route?: unknown; stops?: unknown; tips?: unknown };
  return typeof o.route === 'string' && !!o.route.trim();
}

/** 🏆 E112-刀二：开场首语九分支——六档报告第一击（love/wealth × core/monthly/
 *  annual）＋E111 情境三分支（sweet/soothe/plain）；
 *  🏆 E113-刀四：新增 daily 分支——跨自然日无当日新解锁 ⇒ 流转跨日问候
 *  （🥂 E152-刀三：helloDaily 换血「坐标与心境校准」老友口吻，按除幸运色/数字套话）。
 *  🏆 E123-刀四：新增 mood 分支——罗盘情绪记忆（ks_active_mood 当日＋2h
 *  时效命中）⇒ 5 情绪×6 语第一人称共情抚慰首句（军令钦定句式逐字）。 */
type HelloMode =
  | 'sweet' | 'soothe' | 'plain' | 'daily' | 'mood' | 'p1queue'
  | 'love_core' | 'love_monthly' | 'love_yearly'
  | 'wealth_core' | 'wealth_monthly' | 'wealth_yearly';

/** 🆕 E165：仪式祝福气泡元数据（服务端 done 帧 ritual 真源；✨ 重放 / 太阳回归签卡入口据此渲染） */
interface E165RitualMeta {
  key: string;
  cycleKey: string;
  fx: string;
  name: string;
  hemisphere: string;
  sunSign: string;
  solarLine: string;
  year?: number;
}

interface ChatMsg {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  /** 🆕 E165：仪式祝福气泡（null/undefined＝普通气泡） */
  ritual?: E165RitualMeta | null;
}

interface Props {
  open: boolean;
  onClose: () => void;
  ip: FamiliarIp;
  name: string;
  relationMode: string;
  lang: string;
  /** 🔒 E66：与服务端同源门禁；false/null ⇒ 不发起请求，直接提示解锁 */
  paidOk: boolean | null;
  /** 🏆 E111-刀二：情境首语分支真值（首页 Context First-Strike 引擎判定：
   *  sweet＝恋人牌/三合六合；soothe＝六冲/低分磨合；plain＝无报告数据）。
   *  旧 greeting 通道（dailyFortune color/num 注入）已物理拔除——首语严禁复读锦囊。 */
  greetingMode?: 'sweet' | 'soothe' | 'plain' | null;
  /** 🏆 E112-刀三（主公军令 2026-11-01）：灵犀星累计数——徽章迁移至对话舱
   *  Header 右侧（与标题 Sophia/Milo 平行、关闭按钮 ✕ 左侧，黑金轻奢胶囊）。
   *  首页灵宠身侧旧徽章物理拆除（贴在「开始测算」按钮下方破坏布局——主公
   *  实机验收实锤）。每日 +1 打卡逻辑仍在首页 FamiliarHomeCard。 */
  starCount?: number;
  /** 🏆 E114-刀五（主公军令 2026-11-01）：SSE 吐字流状态上行——isStreaming=true
   *  期间首页灵宠切入「共鸣倾听/欢快分享」姿态（Sophia 双耳前倾＋宝石 4Hz
   *  呼吸微光＋尾梢打拍；Milo 摇尾 1.8s 周期＋头顶金色星尘），流式完毕平滑
   *  回落待机趴键态。由 FamiliarHomeCard 注入 setChatLive（breakout 加
   *  .ks-fam-live class 驱动 CSS 姿态）。 */
  onStreamingChange?: (streaming: boolean) => void;
  /** 🏆 E137.1-RX-MONOGRAPH-DRAWER（主公军令 2026-11-13）：手札追问注入通道——
   *   RxMonographModal「让伴侣定制调理时辰」⇒ App 层 CustomEvent ⇒ HomeCard
   *   开舱并置此 prop；ChatSheet 收到非空 pendingAsk（且非流式中）自动 send
   *   发送，随后回调 onPendingAskConsumed 清空（单次单发防重复注入）。 */
  pendingAsk?: string | null;
  onPendingAskConsumed?: () => void;
}

const THROTTLE_MS = 90;

/**
 * 🧩 E68 输入栏独立微组件（军令①：根除打字滞后）——
 * 打字 state 局部化在本组件内，敲键只重渲染这 38px 输入栏，
 * 严禁触发外层对话流 / 毛玻璃抽屉重渲染（此前 input 在父级，每键全树 diff）。
 * 🏆 E110-刀三：焦点自动保活——
 *   ① 发送（Enter/点击↑）清空文本后立即 focus() 光标回输入框；
 *   ② 流式期间只置灰发送按钮防连击，input 绝不 disabled（disabled 会强制移焦）；
 *   ③ 流式结束（streaming true→false）兜底 refocus，支持连续敲字零鼠标。
 */
const ChatInputBar: React.FC<{
  streaming: boolean;
  placeholder: string;
  micTitle: string;
  sendLabel: string;
  onSend: (text: string) => void;
}> = ({ streaming, placeholder, micTitle, sendLabel, onSend }) => {
  const [text, setText] = useState('');
  const inputRef = useRef<HTMLInputElement | null>(null);
  const wasStreamingRef = useRef(false);
  const submit = () => {
    const v = text.trim();
    if (!v || streaming) return;
    setText('');
    onSend(v);
    // 🏆 E110-刀三：发送后光标保活（清空即回焦，连续键入零鼠标）
    inputRef.current?.focus();
  };
  // 🏆 E110-刀三：流式收尾兜底 refocus（仅 true→false 转变时触发，
  //    首次挂载/舱未开时不抢焦——防移动端键盘误弹）
  useEffect(() => {
    if (wasStreamingRef.current && !streaming) inputRef.current?.focus();
    wasStreamingRef.current = streaming;
  }, [streaming]);
  return (
    <div className="ks-chat-bar">
      <input
        ref={inputRef}
        className="ks-chat-input"
        value={text}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={(e) => {
          // 中文输入法组词中的回车只上屏不发送（isComposing 保护）
          if (e.key === 'Enter' && !(e.nativeEvent as KeyboardEvent).isComposing) submit();
        }}
        placeholder={placeholder}
        maxLength={300}
        autoComplete="off"
      />
      {/* 🎙 E66 语音扩展槽位：清朗少年音 Milo / 温柔少女音 Sophia（UI 锚点，功能待接入） */}
      <button type="button" className="ks-chat-mic" disabled title={micTitle} aria-label={micTitle}>🎙</button>
      <button type="button" className="ks-chat-send" onClick={submit} disabled={streaming || !text.trim()} aria-label={sendLabel}>↑</button>
    </div>
  );
};
const MemoChatInputBar = React.memo(ChatInputBar);

const FamiliarChatSheet: React.FC<Props> = ({ open, onClose, ip, name, relationMode, lang, paidOk, greetingMode, starCount, onStreamingChange, pendingAsk, onPendingAskConsumed }) => {
  const { t } = useTranslation();
  const [msgs, setMsgs] = useState<ChatMsg[]>([]);
  const [streaming, setStreaming] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [dragY, setDragY] = useState(0);
  /* 🏆 E121-SCRIBE-SLOT 刀一/刀三：密函插槽状态——绑定本轮 assistant 消息 ID
   * （单轮防刷：state 单槽驱动，滚动/重绘不追加；新问答回合覆盖旧槽）＋
   * 大图预览弹层开关（null=关；四型之一=开）。 */
  const [scribeSlot, setScribeSlot] = useState<{ aid: string; type: ScribeAmuletType } | null>(null);
  const [amuletPreview, setAmuletPreview] = useState<ScribeAmuletType | null>(null);
  /* 🏆 E124-LIFESTYLE-MUSE：生活卡插槽状态（E121 同构单轮防刷——绑定本轮
   * aid；密函命中时本槽恒 null 互斥）＋大图预览弹层开关（null=关）。 */
  /* 🐾 E171.4：lifestyleSlot.style ＝本轮服务端 done 帧随行的动态穿搭卡（模型 KS_STYLE 校验后；
   * 历史旧消息/字段缺席 ⇒ undefined ⇒ 微缩卡与高清卡温和降级到季节分桶静态兜底） */
  const [lifestyleSlot, setLifestyleSlot] = useState<{ aid: string; type: LifestyleCardType; books: E164Roadbook[]; style?: E1714StyleCard | null } | null>(null);
  /* 🆕 E164 刀一（主公军令 2026-12-07）：两段式路书——候选路线确认胶囊（第一阶段：提案期挂本轮
   * assistant 气泡底部；点击 ⇒ 自动代发「选定「X」· 生成路书」确认意图 ⇒ 第二阶段才出卡）。
   * routes/books 真源＝服务端 done 帧（e164RoutesRef/e164BooksRef 流中回填，finally 消费）。 */
  const [routeCtas, setRouteCtas] = useState<{ id: string; routes: string[] } | null>(null);
  const e164RoutesRef = useRef<string[]>([]);
  const e164BooksRef = useRef<E164Roadbook[]>([]);
  /* 🆕 E164 刀三（主公军令 2026-12-07）：mood_first 星光微标延迟提交锚——罗盘情绪在场时不再
   * 发送即挂「✨ 已接住你的今日心绪」，而是等服务端首帧 meta.intent 判定：仅 emotional_support
   * 才点亮并计入单会话去重；practical_daily/esoteric_guidance ⇒ 不挂不计（下次情绪倾诉仍可点亮）。 */
  const e164MoodPendingRef = useRef<string | null>(null);
  const commitMoodBadge = useCallback((aid: string) => {
    e164MoodPendingRef.current = null;
    if (shouldShowBadge(badgeLogRef.current, 'mood_first')) {
      badgeLogRef.current = recordBadge(badgeLogRef.current, 'mood_first');
      setBadgeOnMsg({ id: aid, type: 'mood_first' });
      setAvatarBreathe(true); // 微标点亮 ⇒ 星光呼吸 1.5s
      try {
        appendResonanceLog(
          (typeof window !== 'undefined' && window.localStorage) ? window.localStorage : null,
          { kind: 'badge' });
      } catch { /* 隐私模式 fail-soft */ }
    }
  }, []);
  /* 🆕 E137-刀二（军令 2026-11-12）：星盘时令能量处方槽——SSE meta 帧 wellnessRx
   * 投影（服务端引擎单源算好六语文案）；形状不全 ⇒ 不挂载（零破坏）。 */
  const [wellnessSlot, setWellnessSlot] = useState<{ aid: string; rx: WellnessRxMeta } | null>(null);
  /* 🆕 E139-刀二（军令 2026-11-15）：星盘财商处方槽——SSE meta 帧
   * wealthPrescription 投影（E137 同构；形状不全 ⇒ 不挂载零破坏）。 */
  const [wealthSlot, setWealthSlot] = useState<{ aid: string; rx: WealthAdvisoryMeta } | null>(null);
  const [lifestylePreview, setLifestylePreview] = useState<LifestyleCardType | null>(null);
  const [lifestylePreviewBook, setLifestylePreviewBook] = useState<E164Roadbook | null>(null); // 🆕 E164：动态路书大图预览载体
  const [lifestylePreviewStyle, setLifestylePreviewStyle] = useState<E1714StyleCard | null>(null); // 🐾 E171.4：动态穿搭卡大图预览载体
  const e1714StyleRef = useRef<E1714StyleCard | null>(null); // 🐾 E171.4：done 帧 style 回填（finally 消费）
  /* ⚖️ E130：E129-刀四长卷/支付托盘五 state 全数清退（神圣净土零收银）。 */

  const flowRef = useRef<HTMLDivElement | null>(null);

  const bufRef = useRef('');
  const throttleRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const touchStartY = useRef<number | null>(null);
  const listRef = useRef<ChatMsg[]>([]);
  listRef.current = msgs;

  /** 开场问候（🧩 E82 语言联动根治，主公亲令 2026-10-21 军令③）：
   * 旧「一生一次」ref 门闩＋ msgs 跨关闭不重置 ⇒ 首次 zh 开舱后，切 EN 重开永远中文旧句
   * （六语真机实锤）。舱开着切语言 ⇒ 纯开场白态实时替换为新语言（已展开对话不扰）。
   * 🏆 E111-刀二（主公军令 2026-11-01）：彻底拔除「幸运色/幸运数字」复读——
   *  sweet（恋人牌/三合六合）⇒ chatHello 甜句；soothe（六冲/低分磨合）⇒ 慰句；
   *  plain ⇒ chatHelloPlain 中性陪伴句。首语只在「带路回首页后开舱」或「当日
   *  首次开舱」出现一次（sessionStorage ks_familiar_firststrike_day 日标记）。
   * 🏆 E112-刀二（主公军令 2026-11-01）：六档报告第一击——本地存在最近解锁
   *  付费报告（soul_recent_unlocked_report）⇒ 首语直接切入该报告情境。
   * 🏆 E113-刀三/刀四（主公军令 2026-11-01）：会话按日固化＋跨日流转三路判定：
   *  ① 当日未过期会话档在场 ⇒ **复原全部历史，禁止重复首句**（军令验收②）；
   *     除非当日新解锁报告晚于最后一条消息 ⇒ 立即重置为最新报告第一击；
   *  ② 当日新解锁报告（unlockedAt 落今日）⇒ 六档报告第一击（E112 语义收窄为
   *     「当日有效」——军令刀四「新解锁⇒立即重置」）；
   *  ③ 跨自然日（昨聊过 lastChatDay < today 且无当日新解锁）⇒ 首语流转为
   *     今日幸运锦囊问候 helloDaily（{{color}}/{{num}} 真值插值）；
   *  ④ 其余 ⇒ 维持 E111 情境链（日标记契约照旧）。 */
  const [helloMode, setHelloMode] = useState<HelloMode>('plain');
  /* 🏆 E175（军令 2026-12-26）：灵犀默契 2.0 双轨账本状态——9 级 / 999 分 /
   *  bond_xp 默契轨 + star_points 积分轨 / 连签与月度护盾；旧版 ks_soul_bond_state
   *  （87/100）在 readV2State 内无感升级为 87/999 + 87 星辉积分，绝不归零。 */
  const [bondState, setBondState] = useState<any>(
    () => readV2State((typeof window !== 'undefined' && window.localStorage) ? window.localStorage : null));
  /* 🏆 E175：状态 ref 镜像（send 闭包防陈旧——入账恒基于最新值） */
  const bondStateRef = useRef<any>(
    readV2State((typeof window !== 'undefined' && window.localStorage) ? window.localStorage : null));
  /* 🏆 E175：轻量「灵犀契约小卡」开关（点击状态行 / 外部 / Esc 三路关闭） */
  const [bondCardOpen, setBondCardOpen] = useState(false);
  /* 🏆 E175：开舱云端权威快照 + 旧档幂等单向合并（缺表 / 未登录 / 隐私模式全部 fail-soft） */
  useEffect(() => {
    if (!open) return;
    let alive = true;
    (async () => {
      try {
        const store = (typeof window !== 'undefined' && window.localStorage) ? window.localStorage : null;
        let legacyRaw: any = null;
        try {
          const raw = store && store.getItem('ks_soul_bond_state');
          if (raw) { const p = JSON.parse(raw); if (!(p && Number(p.v) === 2)) legacyRaw = p; }
        } catch { /* 坏档忽略 */ }
        const local = readV2State(store);   // 旧 v1 档在此无感升级为 v2
        if (legacyRaw) await mergeLegacyCloud(legacyRaw);
        const cloud = await fetchCloudSnapshot();
        if (!alive) return;
        const next = cloud ? sanitizeV2State(cloud) : local;
        bondStateRef.current = next;
        setBondState(next);
        if (cloud) writeV2State(store, next);
      } catch { /* 云端不可达 ⇒ 本地同款规则继续生效，零阻断聊天 */ }
    })();
    return () => { alive = false; };
  }, [open]);
  /* 🆕 E143-刀三：本轮回复气泡顶部星光微标（{id: assistantMsgId, type}——
   *  流式落地渲染；fail-closed 坏类型永不挂） */
  const [badgeOnMsg, setBadgeOnMsg] = useState<{ id: string; type: string } | null>(null);
  /* 🆕 E143-刀三：星光呼吸（1.5s 金色光晕——默契跃迁/微标点亮时触发） */
  const [avatarBreathe, setAvatarBreathe] = useState(false);
  /* 🆕 E143-刀三：微标会话去重集合（随 dailyChatSession 档存/读——单会话
   *  同类型恰 1 次；开舱复原时从档回填） */
  const badgeLogRef = useRef<string[]>([]);
  /* 🆕 E144-刀五（军令 2026-11-18）：嘴替行轻点复制反馈锚（✓ 已复制 1.5s
   *  内联闪现——绑定 {msgId, lineIdx} 精确到行）。 */
  const [copiedProxy, setCopiedProxy] = useState<{ id: string; idx: number } | null>(null);
  /* 🆕 E144-刀四（军令 2026-11-18）＋E144.1-刀二（补刀军令）：天时日程锁槽
   * ——双保险触发（精确时窗/胶囊直通/语义宽域）⇒ 📅 内联微胶囊；note＝
 * 本轮回复核心句（入 .ics DESCRIPTION 日历备注）。 */
  const [calSlot, setCalSlot] = useState<{
    aid: string;
    ev: { dateOffset: number; startHH: number; startMM: number; endHH: number; endMM: number; kind: string };
    note: string;
    dateISO: string;
  } | null>(null);
  /* 🆕 E144-刀三（军令 2026-11-18）：跨日重逢微标锚（✨ 挂首条/末条 assistant
   *  气泡顶部——E143 微标同槽；单会话 1 次）。 */
  const [reunionBadge, setReunionBadge] = useState<{ id: string } | null>(null);
  /* 🆕 E165（主公军令 2026-12-08）：仪式引擎——
   *  · 开舱探针：服务端判定当日仪式（生日＞语种/国别节日＞跨年/二至＞SwissEph 月相）且本周期未绽放 ⇒ 以角色声纹
   *    生成 2–4 句祝福接管首语位并自动绽放光效 1 次；无仪式/已绽放 ⇒ 零模型帧直回、静态问候原样保留。
   *  · 回礼祝福 ⇒ 二次星火＋「灵犀默契 +15」轻提示（服务端 user_id＋event_key＋year 幂等锁）；
   *    心愿 ⇒ 静默落入灵宠长期记忆（零弹窗零表单）。
   *  · 粒子画布按需挂载播完即毁（4.0s＋0.6s 淡出）；生日当天唯一暗金签卡入口。 */
  const [bondToast, setBondToast] = useState<{ id: string } | null>(null);
  const e165FxRef = useRef<{ stop: () => void } | null>(null);
  const e165ProbeRef = useRef<'idle' | 'armed' | 'done'>('idle');
  /* 🆕 E144-刀二（军令 2026-11-18）：昼夜时钟快照（开舱锚定——状态栏色温
   *  前缀＋舱体色温 class 单源；06:00–17:59 暖金 / 18:00–05:59 星夜紫）。 */
  const [circadianClock, setCircadianClock] = useState<{ hour: number; minute: number }>(() => {
    const d = new Date();
    return { hour: d.getHours(), minute: d.getMinutes() };
  });
  /* 🏆 E113-刀三：会话档锚（open 时算定，实时写 effect 复用——避免逐消息重算） */
  const sessionSigRef = useRef('anon');
  const sessionDateRef = useRef('');
  /* 🏆 E123-刀四：罗盘情绪记忆锚（open 时读一次；mood 分支首语查表真源——
   *  舱开着切语言重渲染 effect 按 helloMode==='mood' 用当前 lang 重查字典） */
  const activeMoodRef = useRef<string | null>(null);
  /* 🆕 E150-刀二/刀三（主公军令 2026-11-23）：今日情绪当日档锚（开舱时读
   *  一次 localStorage ks_mood_of_day——刷新不丢＋跨天失效；2h 即时窗
   *  miss 时的 P2 回忆层真源）＋回访用户判据锚（认领档/永久姓名/历史
   *  聊天日/当日情绪档/L1 微动作任一在场 ⇒ 回访 ⇒ 首句永不静态占位）。 */
  const todayMoodRef = useRef<string | null>(null);
  const returningUserRef = useRef(false);
  /* 🆕 E142-刀一（军令 2026-11-16）：有序话题快照锚（open 时锚一次——p1queue
   *  首句与 P1 话题胶囊消费真源；rr＝soul_recent_unlocked_report 持久档、
   *  mood＝ks_active_mood 2h 窗——队列合成自两真源，不另立存储防双源漂移） */
  const topicSnapshotRef = useRef<{ rr: { category?: string; tier?: string } | null; mood: string | null; todayMood: string | null } | null>(null);
  /* 🆕 E142.1-刀二（军令 2026-11-17）：唤名门锚（open 时锚一次——首句/锦囊
   *  带名唯一准入真源；重写效应按锚重查保证切语言重生同形，不二次计数）。 */
  const nameGateRef = useRef<boolean>(false);
  /* 🏆 E118-刀二：用户姓名档案锚（open 时读永久档一次；跨日首语带名真源——
   *  档案 ks_familiar_profile_${chartSig} 永不过期，与当日 24:00 过期的会话档解耦） */
  const profileNameRef = useRef('');
  /* 🆕 E129-刀三（军令 2026-11-09）：会话首击标志——每次开舱（mount）后的
   *  第一条用户消息 body 带 sessionOpen:true，服务端据此检索 ≤48h 未决事件
   *  ＋新月/满月 ±24h 注入 LIVING_AGENT_CONTEXT 块（主动伴生节律底座）。 */
  const firstStrikeRef = useRef(true);
  /* 🆕 E149-刀三：P3 轻复盘已展示锚——首语产出 followedUp 时置位；用户发送
   *  第一条消息时执行 markMicroActionFollowedUp 单次死锁归档（防翻旧账）。
   *  归档延至发送期：切语言重渲染重合成首语时档仍在，不丢句不闪变。 */
  const _e149P3ShownRef = useRef(false);
  /* 🐂 E171.5：开场白世代号闸（单调递增 epoch ＋ AbortController）——关窗/切情绪/切语言/用户开聊/超时 ⇒ 迟到响应静默丢弃 */
  const e1715GateRef = useRef<ReturnType<typeof e1715CreateOpenerGate> | null>(null);
  if (!e1715GateRef.current) e1715GateRef.current = e1715CreateOpenerGate();
  const e1715OpenRef = useRef(false);
  const e1715UserSpokeRef = useRef(false);
  /** 情绪打卡首句锁定判据（refs 即时值：探针 effect 与开舱 effect 同一提交内 helloMode 状态尚未落定） */
  const e1715MoodLock = useCallback((): boolean => e1715MoodLocked({
    helloMode, activeMood: activeMoodRef.current, todayMood: todayMoodRef.current,
  }), [helloMode]);
  /* 🏆 E114-刀一：首语插值真值锚（open 时读报告真值一次；helloFor 按当前
   * 语言即时查表——舱开着切语言 t 变更效应会用当前 lang 重渲染首语） */
  const helloTruthRef = useRef<{ tarotId: number | null; trineKey: string | null }>({ tarotId: null, trineKey: null });
  const helloFor = useCallback((mode: HelloMode): string => {
    // 🏆 E114-刀一（主公军令 2026-11-01）：六语模板占位符运行时插值——牌名/局名
    //  走报告真值查表（tarotNames.mjs 单源），无真值 ⇒ 中性词（fail-closed，
    //  绝不臆造具体牌名——《恋人》写死病根物理拔除）
    const vars = () => resolveHelloVars(lang, helloTruthRef.current);
    if (mode === 'p1queue') {
      // 🆕 E142-刀一（军令 2026-11-16）：有序话题队列首句——P1 已解锁报告话题
      //  （六档六语自容字典，零 i18n 新键）＋P2 罗盘情绪丝滑串联；合成器
      //  fail-closed null ⇒ 现行为兜底。舱开着切语言实时按当前 lang 重查字典
      //  （快照存输入不存产出——语言不锁死）。
      //  🆕 E142.1-刀二（军令 2026-11-17）：姓名前缀改门控供应（唤名门未开 ⇒
      //  不带名——军令「平时常规问候禁喊名/日 2 次/极值情绪门」三重熔断）。
      const snap = topicSnapshotRef.current;
      const q = snap ? resolveCompanionGreetingAndQueue({
        recentReport: snap.rr, activeMood: snap.mood, lang,
        userName: nameGateRef.current ? profileNameRef.current : undefined,
        // 🆕 E149-刀三：P3 轻复盘——48h 内未回访微动作＋当前角色口吻（军令顺位
        //  P1＞P2＞P3＞P4；fail-closed 白名单在核内）；followedUp ⇒ 发送期归档
        lastMicroAction: readMicroAction(
          (typeof window !== 'undefined' && window.localStorage) ? window.localStorage : null,
          sessionSigRef.current),
        relationMode,
        // 🆕 E150-刀三：P2 回忆层（今日早间已选情绪——超 2h 也记得）＋P4
        //  回访上下文（军令「全静默时带记忆与人格温度的老友问候」；纯新客
        //  p4 缺席 ⇒ queue null ⇒ 现行为 plain 兜底仅新客可触达）。
        todayMood: snap.todayMood,
        p4: (returningUserRef.current && relationMode) ? {
          relationMode,
          userName: nameGateRef.current ? profileNameRef.current : undefined,
          hour: new Date().getHours(),
        } : null,
      }) : null;
      if (q && q.firstLine) {
        if (q.followedUp) _e149P3ShownRef.current = true; // 归档延至发送期（防切语言重渲染丢首句）
        return q.firstLine;
      }
      return helloFor('plain');
    }
    if (mode === 'mood') {
      // 🏆 E123-刀四（军令 2026-11-04）：罗盘情绪记忆第一击——5 情绪×6 语
      //  第一人称共情抚慰句（COMPANION_MOOD_GREETINGS 军令钦定句式逐字；
      //  坏 key/坏 lang ⇒ moodGreetingLine null ⇒ 递归回落 plain 中性陪伴句
      //  fail-closed，绝不臆造情绪）
      const line = activeMoodRef.current
        ? moodGreetingLine(activeMoodRef.current, lang)
        : null;
      if (line) return line;
      return helloFor('plain');
    }
    if (mode === 'love_core') return t('familiar.helloLoveCore', vars());
    if (mode === 'love_monthly') return t('familiar.helloLoveMonthly');
    if (mode === 'love_yearly') return t('familiar.helloLoveYearly');
    if (mode === 'wealth_core') return t('familiar.helloWealthCore');
    if (mode === 'wealth_monthly') return t('familiar.helloWealthMonthly');
    if (mode === 'wealth_yearly') return t('familiar.helloWealthYearly');
    if (mode === 'daily') {
      // 🥂 E152-刀三（军令 2026-11-24）：跨日首语换血——拔除「幸运色【星云紫】、
      //    幸运数字【29】」旧日运套话（主公线上实拍否决），改为「坐标与心境校准」
      //    老友口吻（六语 locales 同步换血，零插值零占位）；
      //    E118-刀四跨日带名＋E142.1-刀二唤名门控链路零改动。
      const base = t('familiar.helloDaily');
      return nameGateRef.current
        ? prependUserName(lang, profileNameRef.current, base) : base;
    }
    if (mode === 'sweet') return t('familiar.chatHello', { tarotCard: vars().tarotCard });
    if (mode === 'soothe') return t('familiar.chatHelloSoothe');
    return t('familiar.chatHelloPlain', { name });
  }, [t, name, lang]);
  useEffect(() => {
    if (!open) return;
    // 🐂 E171.5：新一次开舱＝新世代（作废上一次开舱遗留的在途开场白请求；用户发言标记复位）
    e1715OpenRef.current = true;
    e1715UserSpokeRef.current = false;
    if (e1715GateRef.current) e1715GateRef.current.bump();
    const store = (typeof window !== 'undefined' && window.localStorage) ? window.localStorage : null;
    const today = chatSessionDateKey();
    // 🏆 E113-刀三：chartSig 会话键真源——认领档绑定签名优先，本命真值推导兜底
    let sig = 'anon';
    try {
      const famRec = readFamiliarRecord(store, FAMILIAR_LS_KEY);
      if (famRec && typeof famRec.chartSig === 'string' && famRec.chartSig) sig = famRec.chartSig;
      else {
        const bt = extractBirthTruth(window.location.search, window.localStorage);
        if (bt) sig = familiarChartSig({ birthDate: bt.birthDate, birthTime: bt.birthTime || '', lat: bt.lat, lon: bt.lon, tz: bt.tz });
      }
    } catch { /* 隐私模式 ⇒ anon 共享档兜底（fail-soft） */ }
    sessionSigRef.current = sig;
    sessionDateRef.current = today;
    /* 🆕 E144-刀三/刀二（军令 2026-11-18）：星象天时跨日重逢判定＋最后活跃
     *  时刻写档（ks_last_active_ts——localStorage 白名单在册）。≥6h 或跨本地
     *  自然日 ⇒ 重逢微标；写档/读档 fail-soft 零抛错外溢。 */
    setReunionBadge(null); // 每次开舱先复位（防上次开舱残留）
    let _e144Reunion = false;
    try {
      const _e144NowTs = Date.now();
      const _e144Ctx = computeAstralReunionContext({
        lastActiveTs: readLastActiveTs(store),
        nowTs: _e144NowTs,
        localISO: today,
      });
      _e144Reunion = _e144Ctx.reunion;
      writeLastActiveTs(store, _e144NowTs);
    } catch { /* 隐私模式 fail-soft */ }
    /* 🆕 E144-刀二：昼夜时钟快照（状态栏色温前缀＋舱体色温 class 单源） */
    try {
      const _e144Now = new Date();
      setCircadianClock({ hour: _e144Now.getHours(), minute: _e144Now.getMinutes() });
    } catch { /* noop */ }
    // 🏆 E118-刀二：永久姓名档案开舱即读（跨日首语带名真源；坏档/隐私 ⇒ 空名兜底）
    try {
      profileNameRef.current = (readUserNameProfile(store, sig) || null)?.displayName || '';
    } catch { profileNameRef.current = ''; }
    // 🏆 E114-刀一：首语插值真值装配（开舱一次）——sessionStorage 当次报告塔罗
    //    （E109 一盘一清）→ localStorage 最近解锁报告 keyAspects（E112 跨会话）
    //    → null；三合/六合走 ks_result bazi.meta（E92 真值）。坏档 fail-soft。
    try {
      const tarotId = readReportTarotId(sessionStorage) ?? readRecentTarotId(store);
      helloTruthRef.current = { tarotId, trineKey: readTrineKey(sessionStorage) };
    } catch { /* 无痕模式 ⇒ 中性词兜底（fail-soft 不臆造） */ }
    try {
      const rr = readRecentReport(store);
      // 🆕 E142-刀一（军令 2026-11-16）：P1/P2 话题快照锚＋罗盘情绪读取前置
      //  （首句合成消费真源——队列合成自两真源，不另立存储防双源漂移）。
      let _e142Mood: string | null = null;
      try { _e142Mood = readActiveMood(sessionStorage); } catch { _e142Mood = null; }
      activeMoodRef.current = _e142Mood;
      // 🆕 E150-刀二（主公军令 2026-11-23）：今日情绪当日档水合——2h 即时
      //  窗（sessionStorage，刷新即丢）miss 时从 localStorage 当日档取回
      //  「今日早间已提交情绪」（军令刀二：当天刷新不丢、跨天自动失效）。
      //  供 P2 回忆层（「早上那份心情现在缓和了吗」）。
      let _e150TodayMood: string | null = null;
      try { _e150TodayMood = readMoodOfDay(store); } catch { _e150TodayMood = null; }
      todayMoodRef.current = _e150TodayMood;
      // 🆕 E150-刀二/刀三：回访用户判据（军令铁律「已有 L1 或本地档案的
      //  回访用户严禁静态无记忆占位句」）——认领档/本命档（sig≠anon）/
      //  永久姓名/历史聊天日/当日情绪档/L1 微动作档任一在场 ⇒ 回访。
      let _e150Returning = false;
      try {
        _e150Returning = !!(sig !== 'anon' || profileNameRef.current
          || readLastChatDay(store) || _e150TodayMood
          || readMicroAction(store, sig));
      } catch { _e150Returning = false; }
      returningUserRef.current = _e150Returning;
      topicSnapshotRef.current = { rr, mood: _e142Mood, todayMood: _e150TodayMood };
      // 🆕 E142.1-刀二（军令 2026-11-17）：唤名门锚——极值情绪（罗盘五原型＝
      //  非常失落/非常兴奋族）在场且当日配额 <2 且永久档案有名字 ⇒ 首句/锦囊
      //  才允许带名；平时常规问候一律中性不带名（军令三重熔断客户端面）。
      try {
        nameGateRef.current = !!(profileNameRef.current
          && extremeMoodForName(_e142Mood)
          && readNameCallCount(store, today) < NAME_CALL_LIMIT);
      } catch { nameGateRef.current = false; }
      // E113-刀四：当日新解锁判定（unlockedAt 落今日本地日期）
      const freshReport = !!(rr && chatSessionDateKey(new Date(Number(rr.unlockedAt))) === today);
      /* 🆕 E142.1-刀一（军令 2026-11-17）：问候模式链**前置**计算（先于会话档
       * 复原分支）——关窗重开严禁跌回 plain 兜底：复原分支吃存档 greetingMode
       * （旧档无字段 ⇒ 本重算值兜底，输入确定性 ⇒ 与首次开舱同值）。firststrike
       * 写入侧效移至首语新发路径（复原路径不再误标）。 */
      let _e1421MarkFirststrike = false;
      let mode: HelloMode = greetingMode || 'plain';
      // 🏆 E123-刀四（军令 2026-11-04）：罗盘情绪记忆首语拦截——当日有效
      //  ks_active_mood（≤2h）命中 ⇒ 强制替换默认冷淡招呼为对应情绪的
      //  第一人称共情抚慰句。优先级（🆕 E148-刀一重排）：当日新解锁报告第一击
      //  （E112 收窄为仅当日）＞罗盘情绪（E123，隔日历史牌面静默时为 P2 主承接
      //  ）＞跨日锦囊问候（E113）＞E111 情境链。隔日报告档不再承接 P1 首句
      //  （E148-刀一根治隔日首句串台：合成器 isToday 硬门＋此处分支拆除双保险）。
      if (rr && freshReport) {
        // 当日新解锁 ⇒ 报告第一击（军令刀四）；🆕 E142-刀一：罗盘情绪同时在
        //  场 ⇒ 升级 P1+P2 串联首句（军令钦定「首句 P1+P2 丝滑串联」）；
        //  tier 归一化根修——写入侧年报档 'annual' 与消费端 '_yearly' 错位
        //  曾致模式落空跌 plain 兜底（主公产线实锤病灶①真根）。
        mode = (_e142Mood && normalizeReportKey(rr)) ? 'p1queue'
          : `${rr.category}_${normalizeReportTier(rr.tier)}` as HelloMode;
      } else if (_e142Mood) {
        mode = 'mood'; // 罗盘情绪在场 ⇒ 情绪共情第一击（E123 军令刀四；隔日牌面静默）
      } else if (_e150TodayMood) {
        // 🆕 E153-刀四（主公军令 2026-11-24）：P2 今日情绪优先权焊死——当日
        //  ks_mood_of_day 在场（isToday 真值）且尚未承接 ⇒ 必命中 P2 情绪首句
        //  （队列 P1＞P2回忆 顺位内决出），严禁被跨日 daily 星图问候压盖（主公
        //  实拍病灶③「已选灿烂仍吐通用开场白」根：旧序 daily 分支在 P2 之前）。
        mode = 'p1queue';
      } else {
        const lastDay = readLastChatDay(store);
        if (lastDay && lastDay < today) {
          mode = 'daily'; // ③ 跨自然日无当日新解锁 ⇒ 流转今日锦囊问候（军令刀四）
        } else if (_e150TodayMood || _e150Returning) {
          // 🆕 E150-刀三（主公军令 2026-11-23）：回访用户（当日情绪档在/本地
          //  档案在）⇒ 首句 100% 交 companionTopicQueue——P2 回忆/P3 轻复盘/
          //  P4 带记忆老友问候（军令「绝不退回静态占位句」）。纯新客 ⇒ 现
          //  firststrike 情境链（plain 兜底仅新客冷启动可触达）。
          mode = 'p1queue';
        } else {
          const day = today;
          const key = 'ks_familiar_firststrike_day';
          if (sessionStorage.getItem(key) === day) mode = 'plain'; // 当日已给过情境首语 ⇒ 不再给
          else _e1421MarkFirststrike = true; // 🆕 E142.1：写入侧效延迟到首语新发路径
        }
      }
      // ① E113-刀三：当日未过期会话档在场 ⇒ 复原全部历史（禁重复首句）
      //    🆕 E142.1-刀一（军令 2026-11-17）：严禁 setHelloMode('plain') 重置——
      //    复原分支吃存档问候模式（白名单净化，坏值 ⇒ 前置重算兜底）。存档仅
      //    单条 hello 消息时重写效应按正确模式重生首句＝首次开舱同文本；多条
      //    历史时存档首句原样置顶。绝对禁止跌回「我在呢。今天想聊点什么？」
      const sess = loadDailyChatSession(store, sig, today);
      const lastTs = (sess && sess.messages.length)
        ? Number(sess.messages[sess.messages.length - 1].timestamp) : 0;
      if (sess && sess.messages.length > 0 && !(freshReport && Number(rr.unlockedAt) > lastTs)) {
        // 🆕 E153-刀四（主公军令 2026-11-24）：only-hello 重水合——存档内用户从未
        //  发过消息（every sender !== 'user'）⇒ 按前置重算模式＋当前语言重生
        //  首句（三场景一刀全覆盖：早间预存旧开场白＋罗盘新选情绪 ⇒ P2 情绪
        //  首句刷新替换未回复旧开场白；切语言重开 ⇒ 新语种重生零 CJK 残留；
        //  同语言同情绪 ⇒ helloFor 确定性同文本免扰动）。多条历史（用户已回）
        //  ⇒ 存档原样复原零改写（E113「禁重复首句」铁律原样守备）。
        const _e153OnlyHello = sess.messages.every(
          (m: { sender?: string }) => m.sender !== 'user');
        if (_e153OnlyHello) {
          setHelloMode(mode);
          setMsgs([{ id: 'hello', role: 'assistant', text: helloFor(mode) }]);
          if (_e144Reunion) setReunionBadge({ id: 'hello' });
          return;
        }
        setHelloMode((sess && (sess as { greetingMode?: HelloMode }).greetingMode) || mode);
        const _e144Restored = sessionToChatMsgs(sess);
        // 🆕 E165 补刀（真页血训 12-08）：会话档只存文本 ⇒ 开舱水合晚于仪式复原 effect 落地时会把仪式元数据整表覆盖
        //  （祝福文字在、✨ 与签卡入口丢）。按同日 ks_e165_ritual 档回挂到首条助手气泡（文本须逐字一致；fail-soft）。
        setMsgs(e165ReattachRitual(_e144Restored, sig, today, store));
        // 🆕 E143-刀三：微标去重集合随会话档回填（白名单净化；旧档无字段 ⇒ 空集）
        const _e143Log = (sess as { badgeLog?: string[] }).badgeLog;
        badgeLogRef.current = Array.isArray(_e143Log) ? _e143Log.filter((x) => typeof x === 'string') : [];
        // 🆕 E144-刀三：复原分支重逢（≥6h 同日回访）——微标挂历史末条顶部
        //  （零改写历史文本零新增消息；E113「禁重复首句」铁律原样守备）。
        if (_e144Reunion && _e144Restored.length) {
          setReunionBadge({ id: _e144Restored[_e144Restored.length - 1].id });
        }
        return;
      }
      if (_e1421MarkFirststrike) {
        try { sessionStorage.setItem('ks_familiar_firststrike_day', today); } catch { /* 隐私模式 fail-soft */ }
      }
      setHelloMode(mode);
      const _e1421FirstLine = helloFor(mode);
      setMsgs([{ id: 'hello', role: 'assistant', text: _e1421FirstLine }]);
      // 🆕 E144-刀三（军令 2026-11-18）：跨日/久别重逢 ⇒ ✨ 微标挂首语气泡
      //  顶部（E143 同槽 11px 形制零新增卡片；首句语义骑 E113 问候链零破坏）。
      if (_e144Reunion) setReunionBadge({ id: 'hello' });
      // 🆕 E142.1-刀二：首句带名即计一次日配额（重写效应重生同句不再计数）
      if (nameGateRef.current && profileNameRef.current
        && _e1421FirstLine.includes(profileNameRef.current)) {
        try { bumpNameCallCount(store, today); } catch { /* fail-soft */ }
      }
    } catch {
      /* iOS 无痕模式存储抛错 ⇒ 首语照给（fail-soft） */
      const mode: HelloMode = greetingMode || 'plain';
      setHelloMode(mode);
      setMsgs([{ id: 'hello', role: 'assistant', text: helloFor(mode) }]);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);
  /* 🐂 E171.7（主公军令 2026-12-22）：落盘闸——流式吐字期间只更新内存态与 UI（置脏，零同步写盘）；
   *  非流式消息变更（发送后首句/卡片/问候模式）即时落盘；streaming 翻回 false / 关舱 / 卸载 /
   *  pagehide·切后台 时兜底落盘 1 次（含 90ms 缓冲区内尚未上屏的尾字，零丢字）。 */
  const e1717LatestRef = useRef({ msgs, helloMode });
  const e1717OpenRef = useRef(false); // 开舱置 true；关舱「先兜底落盘、后置 false」（关舱渲染轮次 latest.open 已翻 false，不可作闸）
  const e1717FlushRef = useRef<() => string>(() => 'clean');
  const e1717GateRef = useRef<ReturnType<typeof e1717CreateChatPersistGate> | null>(null);
  if (!e1717GateRef.current) {
    e1717GateRef.current = e1717CreateChatPersistGate(
      (withBuffer: boolean) => {
        const s = e1717LatestRef.current;
        if (!e1717OpenRef.current || !s.msgs.length || !sessionDateRef.current) return null;
        let list = s.msgs;
        const tail = withBuffer ? bufRef.current : '';
        if (tail) {
          list = s.msgs.slice();
          const last = list[list.length - 1];
          if (last && last.role === 'assistant') list[list.length - 1] = { ...last, text: last.text + tail };
        }
        return { msgs: list, helloMode: s.helloMode, badgeLog: badgeLogRef.current };
      },
      (pack: { msgs: ChatMsg[]; helloMode: HelloMode; badgeLog: string[] }) => saveDailyChatSession(
        (typeof window !== 'undefined' && window.localStorage) ? window.localStorage : null,
        sessionSigRef.current, sessionDateRef.current, pack.msgs, pack.helloMode, pack.badgeLog),
    );
    e1717FlushRef.current = () => (e1717GateRef.current ? e1717GateRef.current.flush() : 'clean');
  }
  useEffect(() => {
    e1717LatestRef.current = { msgs, helloMode };
    if (open) e1717OpenRef.current = true;
    if (!e1717GateRef.current) return;
    e1717GateRef.current.note({ streaming }); // 流式中 ⇒ 'deferred'（只置脏）；非流式 ⇒ 即时落盘
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [msgs, open, helloMode, streaming]);
  /* 🐂 E171.7：页面隐藏（pagehide / 切后台）与组件卸载 ⇒ 未落盘缓冲立刻兜底写 1 次 */
  useEffect(() => {
    const onHide = () => { e1717FlushRef.current(); };
    const onVis = () => { if (document.visibilityState === 'hidden') onHide(); };
    window.addEventListener('pagehide', onHide);
    document.addEventListener('visibilitychange', onVis);
    return () => {
      window.removeEventListener('pagehide', onHide);
      document.removeEventListener('visibilitychange', onVis);
      onHide();
    };
  }, []);
  /* 🆕 E150-刀三（主公军令 2026-11-23）：状态栏时段实时刷新——长开舱跨
   *  时段不被开窗快照锁死（军令「按客户端实时本地小时刷新对应时段标签，
   *  不被早间缓存锁死」）；60s 轻量重算，关窗清理零泄漏。 */
  useEffect(() => {
    if (!open) return;
    const _e150Timer = window.setInterval(() => {
      const d = new Date();
      setCircadianClock({ hour: d.getHours(), minute: d.getMinutes() });
    }, 60 * 1000);
    return () => { window.clearInterval(_e150Timer); };
  }, [open]);
  /* 🏆 E114-刀五（主公军令 2026-11-01）：SSE 吐字流状态上行——streaming 翻转
   * 即上报 HomeCard（灵宠切「共鸣倾听/欢快分享」姿态；关舱复位效应已把
   * streaming 归 false ⇒ 姿态平滑回落待机趴键态，禁常驻卡姿态） */
  useEffect(() => {
    onStreamingChange?.(streaming);
  }, [streaming, onStreamingChange]);
  useEffect(() => {
    if (!open) return;
    setMsgs((prev) => {
      if (!(prev.length === 1 && prev[0].id === 'hello')) return prev;
      // 🆕 E165：仪式祝福已接管首语位 ⇒ 切语言不覆写（祝福为模型生成的当日寄语）
      if (prev[0].ritual) return prev;
      return [{ id: 'hello', role: 'assistant', text: helloFor(helloMode) }];
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [t, name, helloMode, lang]); // 🆕 E153-刀四：显式 lang 入 deps（军令「切语言即时重水合未回复首句」）

  /** 关舱复位（仅交互态； msgs 历史保留——🏆 E113-刀三 军令：重开按当日
   *  会话档复原全部聊天记录，禁首语复读；私密内容随当日 24:00 过期自动清理） */
  useEffect(() => {
    if (open) return;
    // 🐂 E171.5：关舱即作废在途开场白（abort ＋ 世代号翻面）——迟到的异步首句不得写进下一次开舱
    e1715OpenRef.current = false;
    if (e1715GateRef.current) e1715GateRef.current.bump();
    // 🐂 E171.7：关舱先兜底落盘（流式进行中关舱 ⇒ 90ms 缓冲区内尾字一并写入），再清缓冲
    e1717FlushRef.current();
    e1717OpenRef.current = false;
    setDragY(0);
    setNotice(null);
    setStreaming(false);
    bufRef.current = '';
    if (throttleRef.current) { clearInterval(throttleRef.current); throttleRef.current = null; }
  }, [open]);

  /** 90ms 节流：把缓冲 delta 批量落到最后一条 assistant 消息上 */
  const startThrottle = useCallback(() => {
    if (throttleRef.current) return;
    throttleRef.current = setInterval(() => {
      const chunk = bufRef.current;
      if (!chunk) return;
      bufRef.current = '';
      setMsgs((prev) => {
        if (!prev.length) return prev;
        const next = prev.slice();
        const last = next[next.length - 1];
        if (last.role !== 'assistant') return prev;
        next[next.length - 1] = { ...last, text: last.text + chunk };
        return next;
      });
      const el = flowRef.current;
      if (el) el.scrollTop = el.scrollHeight;
    }, THROTTLE_MS);
  }, []);

  const stopThrottle = useCallback(() => {
    if (throttleRef.current) { clearInterval(throttleRef.current); throttleRef.current = null; }
  }, []);

  useEffect(() => () => stopThrottle(), [stopThrottle]);

  /* 🆕 E165：绽放仪式光效（按需挂载、播完即毁；单实例——重放/二次星火先停前一场） */
  const e165PlayFx = useCallback((fx: string) => {
    try {
      if (e165FxRef.current) e165FxRef.current.stop();
      e165FxRef.current = e165PlayRitualFx(fx);
    } catch { e165FxRef.current = null; /* 粒子失败绝不影响对话 */ }
  }, []);
  /* 🆕 E165：太阳回归黑金签卡导出（唯一克制入口；纯本地 1080×1920 PNG） */
  const handleSolarExport = useCallback(async (rt: E165RitualMeta) => {
    try {
      const r = await exportSolarReturnCard({
        lang: (['zh', 'en', 'fr', 'es', 'th', 'vi'].includes(lang) ? lang : 'en') as SolarCardLang,
        title: t('familiar.solar_card_title'), sign: rt.sunSign || '',
        signLabel: solarSignLabel(lang, rt.sunSign), archetype: solarArchetype(lang, rt.sunSign),
        line: rt.solarLine || rt.name, cardTitle: t('familiar.solar_card_title'),
        brand: 'KindredSouls · kindredsouls.online', year: rt.year,
      });
      try { (window as unknown as { __ksE165Solar?: unknown }).__ksE165Solar = { width: r.width, height: r.height, bytes: r.blob.size, url: r.url }; } catch { /* noop */ }
    } catch { setNotice(t('familiar.chatNetErr')); }
  }, [lang, t]);
  /* 🩹 E165.1（主公军令 2026-12-09）：仪式探针彻底静默化——独立于 send 的轻量请求（零共享流式态）：
   *   · 探测期间聊天区零占位：不挂 assistant 空壳（无 ••• 思考点）、不触发 E143 记忆徽标（不消耗「已关联本命星盘」一次性徽标）、
   *     不置 streaming（输入框与发送键照常可用，绝不阻塞用户主动发消息）；
   *   · 仪式祝福成功落地 ⇒ 原子接管首语位（id 沿用 hello ＋ ritual 元数据）＋自动绽放 1 次；无仪式 ⇒ 零变化；
   *   · 超时（E1651_PROBE_TIMEOUT_MS＝15s）/ 断网 / 鉴权失败 ⇒ 静默放弃（不提示、不写留存档；服务端同律不写去重标记）。
   *   · 首语位未被触碰（仍是初始问候、本轮无用户发言）⇒ 优雅融合进首语位（文本＋ritual 元数据整体接管）；
   *   · 🩹 E165.2（主公军令 2026-12-09）：当日已有聊天记录 / 首语位已被对话改写 ⇒ 祝福作为**独立灵宠气泡追加到底部**，
   *     同样绽放 1 次 ＋ 右上角 ✨ 重放入口（E165.1 把祝福绑死在「仅替换首条初始问候」，已有对话的用户永远收不到）；
   *   · 本周期已在舱内展示过（存在同 cycleKey 的仪式气泡）⇒ 不重复追加。 */
  const e165ProbeRequest = useCallback(async (cue: string) => {
    const cueText = String(cue || '').trim();
    if (!cueText) return;
    // 🐂 E171.5：情绪打卡首句绝对优先——携带当日心情进舱 ⇒ 直接跳过异步开场白（禁覆盖硬闸）
    if (e1715MoodLock()) return;
    // 🐂 E171.5：世代号 ＋ AbortController（硬超时 ≤5s；关窗/切情绪/用户开聊 ⇒ gate.bump() 中止）
    const e1715Gate = e1715GateRef.current;
    const e1715Ticket = e1715Gate ? e1715Gate.begin() : null;
    let e1715Timer: ReturnType<typeof setTimeout> | null = null;
    if (e1715Ticket) {
      e1715Timer = setTimeout(() => { try { e1715Ticket.controller.abort(); } catch { /* noop */ } }, E1715_OPENER_TIMEOUT_MS);
    }
    try {
    const ls = (typeof window !== 'undefined' && window.localStorage) ? window.localStorage : null;
    const list = listRef.current;
    if (list.some((m) => m.ritual)) return;
    // 「白板首语位」快照：首条＝初始问候且本轮无用户发言 ⇒ 祝福可融合；否则走独立气泡
    const hello = list.find((m) => m.id === 'hello');
    const helloBackup = list.length === 1 && hello && hello.role === 'assistant' && !hello.ritual ? String(hello.text || '') : '';
    let token: string | null = null;
    try {
      const { data: { session } } = await supabase.auth.getSession();
      token = session?.access_token || null;
    } catch { /* 无痕/断网 ⇒ 走灵宠档匿名绿道 */ }
    const famRec = readFamiliarRecord(ls, FAMILIAR_LS_KEY);
    if (!famRec) return;
    const relationMode = String(famRec.profile.relation_mode || 'girlfriend');
    const bt = extractBirthTruth(window.location.search, ls);
    let timezone: string | undefined;
    try { const tz = Intl.DateTimeFormat().resolvedOptions().timeZone; if (tz) timezone = tz; } catch { /* Intl 缺席 ⇒ 不传 */ }
    const body = {
      lang,
      locale: lang,
      relationMode,
      name: String(famRec.profile.name || ''),
      ritualProbe: true,
      tzOffsetMin: -new Date().getTimezoneOffset(),
      timezone,
      birth: bt ? { date: bt.birthDate, time: bt.birthTime || '', lat: bt.lat, lon: bt.lon, tz: bt.tz } : undefined,
      messages: [...list, { id: 'e1651-probe', role: 'user', text: cueText }]
        .filter((m) => m.role === 'user' || (m.role === 'assistant' && m.text))
        .map((m) => ({ role: m.role, content: m.text }))
        .slice(-50),
      familiar: token ? undefined : {
        relationMode: String(famRec.profile.relation_mode || ''),
        chartSig: String(famRec.chartSig || ''),
        adoptedAt: String(famRec.adoptedAt || ''),
      },
    };
    let acc = '';
    let meta: E165RitualMeta | null = null;
    try {
      // 🐂 E171.5：探针信号改绑世代号闸的 AbortController（5s 硬超时；旧 15s AbortSignal.timeout 退役——迟到的开场白一律丢弃）
      const ac: AbortSignal | undefined = e1715Ticket ? e1715Ticket.signal : undefined;
      const res = await fetch('/api/familiar/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
        body: JSON.stringify(body),
        ...(ac ? { signal: ac } : {}),
      });
      if (!res.ok) return;
      const reader = res.body?.getReader();
      if (!reader) return;
      const dec = new TextDecoder();
      let buf = '';
      let doneSeen = false;
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        buf += dec.decode(value, { stream: true });
        const lines = buf.split('\n');
        buf = lines.pop() || '';
        for (const ln of lines) {
          const raw = ln.trim();
          if (!raw.startsWith('data:')) continue;
          const payload = raw.slice(5).trim();
          if (!payload) continue;
          let j: { delta?: unknown; done?: boolean; reset?: boolean; ritual?: Record<string, unknown> } | null = null;
          try { j = JSON.parse(payload); } catch { j = null; }
          if (!j) continue;
          if (typeof j.delta === 'string') acc += j.delta;
          if (j.reset === true) acc = '';
          const rt = j.done ? j.ritual : null;
          if (rt && typeof rt === 'object' && typeof rt.key === 'string' && typeof rt.fx === 'string') {
            meta = { key: rt.key, cycleKey: String(rt.cycleKey || ''), fx: rt.fx, name: String(rt.name || ''),
              hemisphere: String(rt.hemisphere || ''), sunSign: String(rt.sunSign || ''), solarLine: String(rt.solarLine || ''), year: Number(rt.year) || undefined };
          }
          // 🩹 E165.1：done 帧已到即停止读取——祝福落地不等待响应收尾（响应收尾可晚于 done 帧 1–2s，
          //    若等流结束再接管，收尾一旦超过前端 15s 探测超时，祝福会随超时被静默丢弃）
          if (j.done === true) doneSeen = true;
        }
        if (doneSeen) break;
      }
      try { reader.cancel().catch(() => { /* noop */ }); } catch { /* noop */ }
    } catch { return; /* 静默放弃：探针失败绝不打扰 */ }
    const text = acc.trim();
    if (!meta || !text) return;
    // 🐂 E171.5：迟到响应裁决——世代号过期 / 已中止（含 5s 超时）/ 舱已关 / 情绪锁定 / 用户已开聊 ⇒ 静默丢弃，绝不覆写既有消息
    if (!e1715AcceptOpener({
      epochOk: e1715Gate && e1715Ticket ? e1715Gate.accept(e1715Ticket.epoch) : true,
      open: e1715OpenRef.current, moodLocked: e1715MoodLock(), userSpoke: e1715UserSpokeRef.current,
    })) return;
    let appended = false;
    setMsgs((prev) => {
      if (prev.some((m) => m.ritual && String(m.ritual.cycleKey || '') === String(meta.cycleKey || ''))) return prev;
      // 🐂 E171.5：不可逆守卫——状态更新瞬间再判一次（切情绪/用户发言可能发生在 await 与 setState 之间）
      if (e1715MoodLock() || e1715UserSpokeRef.current) return prev;
      const head = prev[0];
      const pristine = !!helloBackup && prev.length === 1 && head && head.id === 'hello'
        && head.role === 'assistant' && !head.ritual && String(head.text || '').trim() === helloBackup.trim();
      if (pristine) return [{ ...head, text, ritual: meta as E165RitualMeta }, ...prev.slice(1)];
      // 🩹 E165.2：已有对话（或首语位已被改写）⇒ 独立祝福气泡追加到底部（绝不再静默丢弃已送达的祝福）
      appended = true;
      return [...prev, { id: 'e1652-ritual', role: 'assistant', text, ritual: meta as E165RitualMeta }];
    });
    e165PlayFx((meta as E165RitualMeta).fx);
    if (appended) {
      const el = flowRef.current;
      if (el) el.scrollTop = el.scrollHeight;
    }
    } finally {
      if (e1715Timer) clearTimeout(e1715Timer);
    }
  }, [lang, e1715MoodLock]);

  const send = useCallback(async (raw: string) => {
    const text = String(raw || '').trim();
    if (!text || streaming) return;
    // 🐂 E171.5：用户开聊 ⇒ 在途异步开场白立即中止并作废（迟到的首句不得插进对话）
    e1715UserSpokeRef.current = true;
    if (e1715GateRef.current) e1715GateRef.current.bump();
    setNotice(null);
    const uid = `u-${Date.now()}`;
    const aid = `a-${Date.now()}`;
    let e165EchoAward = false;
    setMsgs((prev) => [...prev, { id: uid, role: 'user', text }, { id: aid, role: 'assistant', text: '' }]);
    e164RoutesRef.current = []; // 🆕 E164 刀一：新轮次先清候选/路书真源（done 帧回填）
    e164BooksRef.current = [];
    e1714StyleRef.current = null; // 🐾 E171.4：新轮次先清动态穿搭卡（done 帧回填）
    setRouteCtas(null);
    setWellnessSlot(null); // 🆕 E137：新轮次先清处方槽（meta 帧命中即重挂）
    setCalSlot(null); // 🆕 E144：新轮次先清日历锁槽（收口探测命中即重挂）
    setStreaming(true);
    bufRef.current = '';
    // 🐂 E171.7：发送即落盘 1 次（用户发言先固化；流式期间置脏不写盘，回复结束/切后台/关舱再兜底）
    saveDailyChatSession(
      (typeof window !== 'undefined' && window.localStorage) ? window.localStorage : null,
      sessionSigRef.current, sessionDateRef.current,
      [...listRef.current, { id: uid, role: 'user', text }], e1717LatestRef.current.helloMode, badgeLogRef.current);
    startThrottle();

    try {
      if (paidOk !== true) {
        setNotice(t('familiar.chatNeedUnlock'));
        setStreaming(false); stopThrottle();
        setMsgs((prev) => prev.filter((m) => m.id !== aid));
        return;
      }
      /* 🏆 E107-刀三（主公军令 2026-10-31）：客户端无 token 硬拦截拔除——
       * 旧「无 session ⇒ 先登录，我才能听见你说话」把沙盒匿名付讫用户（E99 直通
       * 不落 user_profiles）拦死在舱外（主公核验六问⑥实锤）。现：
       *   ① 有 session ⇒ 带 Bearer（服务端按 paid_plans 判权益）；
       *   ② 无 session ⇒ 随行合法灵宠档证明（body.familiar——readFamiliarRecord
       *      形状守卫，档案在场＝付费证明，E106-刀三首页熔断同构）匿名发流；
       *   ③ 401 兜底映射保留（live 态档案亦缺 ⇒ fail-closed 提示仍体面）。 */
      let token: string | null = null;
      try {
        const { data: { session } } = await supabase.auth.getSession();
        token = session?.access_token || null;
      } catch { /* 无痕/断网 ⇒ 走灵宠档匿名绿道 */ }
      const famRec = readFamiliarRecord(
        (typeof window !== 'undefined' && window.localStorage) ? window.localStorage : null,
        FAMILIAR_LS_KEY
      );
      // 🏆 E109-刀一（主公军令 2026-10-30）：当次付费报告塔罗随行——读
      //    sessionStorage 持久化牌档（App.tsx 报告成功时写入，一盘一清），
      //    形状守卫后随 body 上行；服务端查表 fail-closed 优先绑定为本命核
      //    之上的唯一塔罗真值（拔「隐士」幽灵）；坏档/无档 ⇒ 不传 ⇒ 回退本命核。
      let reportTarot: { id: number; isReversed: boolean } | undefined;
      try {
        const rt = JSON.parse(sessionStorage.getItem('ks_compat_report_tarot') || 'null');
        if (rt && typeof rt === 'object' && Number.isInteger(rt.id) && rt.id >= 0 && rt.id <= 21) {
          reportTarot = { id: rt.id, isReversed: !!rt.isReversed };
        }
      } catch { /* 坏档忽略：服务端回退 E107 本命核 */ }
      // 🔒 只传对话 + 本命锚点 + 灵宠档证明；星盘与运势由服务端真值装配
      const bt = extractBirthTruth(window.location.search, window.localStorage);
      // 🏆 E112-刀二（主公军令 2026-11-01）：最近解锁付费报告随行（形状守卫后上行，
      //    服务端注入 prompt【主人最近解锁的报告】块——不只首语，多轮对话持续咬合）
      const recentReport = readRecentReport(
        (typeof window !== 'undefined' && window.localStorage) ? window.localStorage : null
      ) || undefined;
      // 🏆 E118-刀一/刀二（主公军令 2026-11-02）：姓名意图静默捕获——发送每句话
      //    先流经 extractUserNameIntent（中英正则＋假阳性黑名单熔断），命中即写
      //    永久档案（ks_familiar_profile_${chartSig} 永不过期）；displayName 随行
      //    上行，服务端 _e118DisplayName 形状守卫后注入 prompt IDENTITY 块。
      let displayName: string | undefined;
      let displayNameSource: 'chat' | 'form' | 'cloud' | undefined; // 🐂 E171.9：昵称来源随行（form 来源云端仅在空时落库）
      let _e143NameFirst = false;
      try {
        const ls = (typeof window !== 'undefined' && window.localStorage) ? window.localStorage : null;
        const captured = extractUserNameIntent(text);
        // 🆕 E143-刀三（军令 2026-11-17）：name_first 首次捕获判定（落档前档案
        //  为空＝首落档——先读 prev 再写，防复写误报首次）。
        const _e143PrevProfile = readUserNameProfile(ls, sessionSigRef.current);
        _e143NameFirst = !!(captured && ls && !_e143PrevProfile);
        if (captured && ls && writeUserNameProfile(ls, sessionSigRef.current, captured)) {
          profileNameRef.current = captured;
        }
        displayName = (readUserNameProfile(ls, sessionSigRef.current) || null)?.displayName || undefined;
        displayNameSource = displayName ? ((readUserNameProfile(ls, sessionSigRef.current) || null)?.source || 'chat') : undefined;
      } catch { /* 隐私模式 ⇒ 无名上行（服务端回退无 IDENTITY 块） */ }
      // 🏆 E123-刀四：罗盘情绪上下文随行（2h 时效内每轮上行——服务端
      //  _e123ActiveMood 形状守卫后注入 prompt【User Emotional Context】块，
      //  多轮回复持续扣紧该情绪底色绝不跳戏；失效/无档 ⇒ 不传）
      let activeMood: string | undefined;
      try {
        const m = readActiveMood(sessionStorage);
        if (m) activeMood = m;
      } catch { /* 无痕 ⇒ 不传（服务端回退无情绪块） */ }
      // 🆕 E149-刀二（主公军令 2026-11-20）：last_micro_action 随行（形状/48h
      //  /死锁守卫在纯核内 fail-closed；服务端 _e149MicroAction 二次守卫后
      //  进 prompt 回访上下文块）。发送期顺带执行 P3 单次死锁归档（若首语
      //  曾产出 followedUp——军令「最多触发 1 次回访」）。
      // 🆕 E143-刀三（军令 2026-11-17）：显式记忆星光微标三触发判定——
      //  name_first＝首次落档姓名；p1_first＝P1 报告底牌在场（normalizeReportKey
      //  命中六档白名单）；mood_first＝罗盘情绪在场。单会话同类型恰 1 次
      //  （badgeLogRef 去重随会话档固化）；命中挂本轮 assistant 气泡顶部。
      let _e143BadgeType: 'name_first' | 'p1_first' | 'mood_first' | null = null;
      if (_e143NameFirst && shouldShowBadge(badgeLogRef.current, 'name_first')) _e143BadgeType = 'name_first';
      else if (recentReport && normalizeReportKey(recentReport) && shouldShowBadge(badgeLogRef.current, 'p1_first')) _e143BadgeType = 'p1_first';
      // 🔴 后继化（E164 刀三，主公军令 2026-12-07）：mood_first 不再发送即挂——罗盘情绪在场仅登记
      //    「待判定」，服务端意图首帧判定为 emotional_support 才由 commitMoodBadge 点亮。
      else if (activeMood && shouldShowBadge(badgeLogRef.current, 'mood_first')) e164MoodPendingRef.current = aid;
      // 🩹 E165.3（主公军令 2026-12-10）：纯天气/气温询问 ⇒ 本轮不挂「✨ 已关联本命星盘」徽章（不消耗，留待后续非天气轮首次命中）
      let _e1653PureWx = false;
      try { _e1653PureWx = text.trim().length <= 60 && e1653IsWeatherQuestion(text, lang); } catch { /* fail-soft */ }
      if (_e1653PureWx) _e143BadgeType = null;
      if (_e143BadgeType) {
        badgeLogRef.current = recordBadge(badgeLogRef.current, _e143BadgeType);
        setBadgeOnMsg({ id: aid, type: _e143BadgeType });
        setAvatarBreathe(true); // 微标点亮 ⇒ 星光呼吸 1.5s
        try {
          appendResonanceLog(
            (typeof window !== 'undefined' && window.localStorage) ? window.localStorage : null,
            { kind: 'badge' });
        } catch { /* 隐私模式 fail-soft */ }
      }
      // 🏆 E175：双轨权威入账（同款 soulBondV2 纯规则：每日封顶 + 连签递增 +
      //  里程碑 + 护盾）＋跃迁星光呼吸；登录态另向 /api/soul-bond/event 权威入账
      //  并用云端快照校正（缺表 / 未登录全部 fail-soft，绝不阻断对话流）。
      try {
        const _e175Ls = (typeof window !== 'undefined' && window.localStorage) ? window.localStorage : null;
        const _e175Text = String(text || '').trim();
        const _e175Emotion = HEARTFELT_HINTS.test(_e175Text) || !!activeMood;
        const _e175Out = applyEvent(bondStateRef.current, {
          kind: 'chat', textLength: _e175Text.length, hasEmotion: _e175Emotion, localDate: localDateKey(),
        }, { isSubscriber: false, utcNow: new Date() });
        if (!_e175Out.error) {
          bondStateRef.current = _e175Out.state;
          setBondState(_e175Out.state);
          writeV2State(_e175Ls, _e175Out.state);
          if (_e175Out.delta.leveledUp) setAvatarBreathe(true); // 默契跃迁 ⇒ 星光呼吸 1.5s
          postCloudEvent({ textLength: _e175Text.length, hasEmotion: _e175Emotion }).then((cloud) => {
            if (!cloud) return;
            const clean = sanitizeV2State(cloud);
            bondStateRef.current = clean; setBondState(clean); writeV2State(_e175Ls, clean);
          }).catch(() => { /* 云端校正失败 ⇒ 本地态保持 */ });
        }
        appendResonanceLog(_e175Ls, { kind: 'chat_round', followUp: firstStrikeRef.current !== true });
        if (_e175Out.delta.leveledUp) appendResonanceLog(_e175Ls, { kind: 'bond' });
      } catch { /* 隐私模式 fail-soft */ }
      // 🆕 E126-刀三（主公军令 2026-11-05 晚）：Geo-Locale 解耦——客户端时区
      //    随行（服务端 cf-ipcountry 缺席时兜底解析物理生活区；fail-soft：
      //    Intl 不可用/无痕 ⇒ 不传 ⇒ 服务端回退 E124 语言生活区零破坏）
      let timezone: string | undefined;
      try {
        const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
        if (tz) timezone = tz;
      } catch { /* Intl 缺席 ⇒ 不传 */ }
      // 🆕 E142-刀三（军令 2026-11-16）：终端时钟三件套实时构造随行（每次
      //  聊天请求都带——时钟同步不随轮次衰减；fail-soft 构造异常 ⇒ 不传）
      let clientTimeContext: { localISO: string; timezone: string; formattedLocalTime: string } | undefined;
      try {
        clientTimeContext = buildClientTimeContext(undefined, timezone, lang);
      } catch { clientTimeContext = undefined; }
      // 🆕 E163-刀二/刀七（主公军令 2026-12-04）：请求体实时携带当前右上角 locale（严禁过期缓存/回退硬编码 zh）
      //    ＋ REALTIME_CONTEXT_LOCK 四件套（clientLocalISO 到分钟 / clientTimeZone / dayOfWeek / currentCity——
      //    活跃城市读 localStorage.ks_active_city，未知标 UNKNOWN，严禁把出生城市当常驻地）。每轮重算。
      // 🐂 E171.10（主公军令 2026-12-22）：六语「已返程 / 行程结束」即时清空——本轮命中返程语义 ⇒ 先清本机活跃城市缓存 ks_active_city，
      //    当轮请求 currentCity 不再随行旧出差地（done 帧 j.city 会以服务端有效城市重新落档）。隐私模式 fail-soft。
      try {
        const _e17110Ls = (typeof window !== 'undefined' && window.localStorage) ? window.localStorage : null;
        if (e17110IsReturn(text, lang)) e17110ResetActiveCity(_e17110Ls);
      } catch { /* fail-soft */ }
      let e163Realtime: { clientLocalISO: string; clientTimeZone: string; dayOfWeek: string; currentCity: string } | undefined;
      try { e163Realtime = buildClientRealtime(new Date(), timezone, readActiveCity((typeof window !== 'undefined' && window.localStorage) ? window.localStorage : null)); } catch { e163Realtime = undefined; }
      const body = {
        lang,
        locale: lang,
        ...(e163Realtime || {}),
        relationMode,
        name,
        // 🆕 E129-刀三：会话首击标志（服务端 sessionOpen===true 严格判定 ⇒ 主动
        //  节律检索：未决事件回溯＋月相微仪式；非首击不传 ⇒ 服务端零查询零破坏）
        sessionOpen: firstStrikeRef.current === true ? true : undefined,
        // 🆕 E165：终端时区偏移随行（服务端当地日期判定的兜底真源）
        tzOffsetMin: -new Date().getTimezoneOffset(),
        // 🆕 E126-刀三：物理区域时区随行（服务端白名单 fail-closed）
        timezone,
        // 🆕 E142-刀三：用户终端时钟三件套随行（服务端形状守卫后注入 prompt）
        clientTimeContext,
        // 🆕 E142.1-刀二（军令 2026-11-17）：当日唤名配额本地计数随行（服务端
        //  取 max(服务端, 本地) 计有效值——本地/服务端双层记账军令口径）
        nameQuotaCount: (() => {
          try {
            return readNameCallCount(
              (typeof window !== 'undefined' && window.localStorage) ? window.localStorage : null,
              chatSessionDateKey());
          } catch { return 0; }
        })(),
        // 🏆 E123-刀四：罗盘情绪真值随行（服务端白名单 fail-closed）
        activeMood,
        // 🏆 E118-刀二：永久姓名档案随行（服务端查形状 fail-closed 后进 prompt）
        displayName,
        displayNameSource,
        // 🏆 E112-刀二：最近解锁报告凭证随行（服务端查形状 fail-closed）
        recentReport,
        // 🆕 E149-刀二：L1 行动回访标记随行（48h 内且未归档才非空）
        lastMicroAction: (() => {
          try {
            const ls = (typeof window !== 'undefined' && window.localStorage) ? window.localStorage : null;
            if (_e149P3ShownRef.current) {
              markMicroActionFollowedUp(ls, sessionSigRef.current);
              _e149P3ShownRef.current = false;
              return undefined;
            }
            return readMicroAction(ls, sessionSigRef.current) || undefined;
          } catch { return undefined; }
        })(),
        // 🏆 E109-刀一：当次报告塔罗（恋人牌等）随行绑定
        reportTarot,
        // 🏆 E107-刀三：合法 ks_familiar 档随行（服务端 fail-closed 形状校验后放行）
        familiar: (token || !famRec) ? undefined : {
          relationMode: String(famRec.profile.relation_mode || ''),
          chartSig: String(famRec.chartSig || ''),
          adoptedAt: String(famRec.adoptedAt || ''),
        },
        birth: bt ? {
          date: bt.birthDate, time: bt.birthTime || '', lat: bt.lat, lon: bt.lon, tz: bt.tz,
        } : undefined,
        messages: [...listRef.current, { id: uid, role: 'user', text }]
          .filter((m) => m.role === 'user' || (m.role === 'assistant' && m.text))
          .map((m) => ({ role: m.role, content: m.text }))
          // 🆕 E164.1：随行最近 50 条（服务端只取末 8 条喂模型；其余仅供记忆静默回扫）
          .slice(-50),
      };
      // 🆕 E129-刀三：首击标志消费即翻面（本舱后续消息不再携带——服务端
      //  仅在会话首击做节律检索，省去逐轮查询）
      firstStrikeRef.current = false;
      const res = await fetch('/api/familiar/chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify(body),
      });
      if (!res.ok) {
        const map: Record<number, string> = {
          401: t('familiar.chatNeedLogin'),
          402: t('familiar.chatNeedUnlock'),
          403: t('familiar.chatNeedUnlock'), // 🔒 E163.5 刀一：未付费/匿名 ⇒ 服务端 403 付费硬门禁
          429: t('familiar.chatTooFast'),
        };
        setNotice(map[res.status] || t('familiar.chatNetErr'));
        setMsgs((prev) => prev.filter((m) => m.id !== aid));
        setStreaming(false); stopThrottle();
        return;
      }
      const reader = res.body?.getReader();
      if (!reader) throw new Error('no-stream');
      const dec = new TextDecoder();
      let buf = '';
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        buf += dec.decode(value, { stream: true });
        const lines = buf.split('\n');
        buf = lines.pop() || '';
        for (const ln of lines) {
          const s = ln.trim();
          if (!s.startsWith('data:')) continue;
          const payload = s.slice(5).trim();
          if (!payload) continue;
          try {
            const j = JSON.parse(payload);
            if (j.delta) bufRef.current += j.delta;
            // 🆕 E165：回礼祝福 ⇒ 默契 +15（服务端幂等：同周期仅首次 award=true）
            if (j.done && j.ritualEcho && typeof j.ritualEcho === 'object' && j.ritualEcho.award === true) e165EchoAward = true;
            // 🆕 E164 刀三/刀一/刀二（主公军令 2026-12-07）：意图首帧 ⇒ 心绪微标门控；
            //    done 帧 routes/roadbooks/city ⇒ 候选路线 / 已选路书 / 常驻地记忆真源。
            const _e164IntentNow = (j.meta && typeof j.meta.intent === 'string') ? j.meta.intent
              : (j.done && typeof j.intent === 'string' ? j.intent : null);
            if (_e164IntentNow) {
              if (_e164IntentNow === 'emotional_support') {
                if (e164MoodPendingRef.current === aid) commitMoodBadge(aid);
              } else if (e164MoodPendingRef.current === aid) {
                e164MoodPendingRef.current = null; // 实用/玄学问答 ⇒ 心绪徽章不挂不计
              }
            }
            if (j.done && Array.isArray(j.routes)) {
              e164RoutesRef.current = j.routes.filter((r: unknown) => typeof r === 'string' && r).slice(0, 5);
            }
            if (j.done && Array.isArray(j.roadbooks)) {
              e164BooksRef.current = j.roadbooks.filter((b: unknown) => !!isE164Roadbook(b)).slice(0, 2) as E164Roadbook[];
            }
            // 🐾 E171.4：done 帧 style ⇒ 气场穿搭灵感笺动态卡（服务端单一真源：本轮 KS_STYLE 校验后随行；形状守卫 fail-closed）
            if (j.done && j.style && typeof j.style === 'object') {
              const _e1714S = j.style as E1714StyleCard;
              e1714StyleRef.current = (Array.isArray(_e1714S.palette) && _e1714S.palette.length === 3
                && typeof _e1714S.lookSummary === 'string' && typeof _e1714S.timeSlot === 'string') ? _e1714S : null;
            }
            if (j.done && typeof j.city === 'string' && j.city.trim()) {
              // 用户亲口告知城市 ⇒ 写入灵宠常驻地记忆（ks_active_city；下一轮请求 currentCity 随行）
              try {
                writeActiveCity((typeof window !== 'undefined' && window.localStorage) ? window.localStorage : null, j.city);
              } catch { /* 隐私模式 fail-soft */ }
            }
            // 🐂 E171.9（主公军令 2026-12-22）：done 帧「云端回读昵称」静默回填——仅本机无档时按 cloud 来源落档，
            //  后续轮次直接随行 displayName（服务端不再逐轮回读）；隐私模式/写满额 fail-soft。
            if (j.done && typeof j.resolvedDisplayName === 'string' && j.resolvedDisplayName) {
              try {
                const ls = (typeof window !== 'undefined' && window.localStorage) ? window.localStorage : null;
                if (rememberUserName(ls, sessionSigRef.current, String(j.resolvedDisplayName), 'cloud')) {
                  const p = readUserNameProfile(ls, sessionSigRef.current);
                  if (p && p.displayName) profileNameRef.current = p.displayName;
                }
              } catch { /* fail-soft */ }
            }
            // 🆕 E142.1-刀二（军令 2026-11-17）：done 帧服务端权威唤名计数回写
            //  （仅向上取 max——防服务端重启清零拉低本地记账；fail-soft）。
            if (j.done && Number.isFinite(j.nameQuota)) {
              try {
                syncNameCallCount(
                  (typeof window !== 'undefined' && window.localStorage) ? window.localStorage : null,
                  chatSessionDateKey(), Number(j.nameQuota));
              } catch { /* 隐私模式 fail-soft */ }
            }
            // 🆕 E147-刀四（军令 2026-11-19）：done 帧年鉴双门槛档案随行回写
            //  （服务端权威 {anchorAt, sessions}——懒回填锚＋蒸馏轨迹持久化；
            //  SoulChronicleCard 直读 ks_chronicle_state 判蓄能/启封；fail-soft）。
            if (j.done && j.chronicle && typeof j.chronicle === 'object') {
              try {
                const ls = (typeof window !== 'undefined' && window.localStorage)
                  ? window.localStorage : null;
                if (ls) {
                  const aOk = typeof j.chronicle.anchorAt === 'string'
                    && /^\d{4}-\d{2}-\d{2}/.test(j.chronicle.anchorAt);
                  const sNum = Number(j.chronicle.sessions);
                  const sOk = Number.isFinite(sNum) && sNum >= 0 && sNum <= 9999;
                  if (aOk || sOk) {
                    ls.setItem('ks_chronicle_state', JSON.stringify({
                      anchorAt: aOk ? j.chronicle.anchorAt : null,
                      sessions: sOk ? Math.floor(sNum) : 0,
                    }));
                  }
                }
              } catch { /* 隐私模式 fail-soft */ }
            }
            // 🆕 E149-刀二（主公军令 2026-11-20）：done 帧 microAction 静默写入
            //  （emotionSignal 命中时服务端随行 {emotion_key, action_summary,
            //  created_date}——异步写 localStorage 不阻塞流式、不渲染；
            //  48h 过期＋followed_up 单次死锁在纯核内执行；fail-soft）。
            if (j.done && j.microAction && typeof j.microAction === 'object') {
              try {
                writeMicroAction(
                  (typeof window !== 'undefined' && window.localStorage) ? window.localStorage : null,
                  sessionSigRef.current, j.microAction);
              } catch { /* 隐私模式 fail-soft */ }
            }
            // 🆕 E137-刀二（军令 2026-11-12）：meta 帧 wellnessRx 投影——chatQ3/
            //    养生语义触发时服务端引擎随流下发四维处方（形状守卫 fail-closed）。
            if (j.meta && j.meta.wellnessRx && isWellnessRxMeta(j.meta.wellnessRx)) {
              setWellnessSlot({ aid, rx: j.meta.wellnessRx });
            }
            // 🆕 E139-刀二（军令 2026-11-15）：meta 帧 wealthPrescription 投影——
            //    chatQ1/财富语义触发时服务端引擎随流下发五阶四维处方（形状守卫
            //    fail-closed；金融合规红线由引擎与 e139 闸门守备）。
            if (j.meta && j.meta.wealthPrescription && isWealthAdvisoryMeta(j.meta.wealthPrescription)) {
              setWealthSlot({ aid, rx: j.meta.wealthPrescription });
            }
            // 🏆 E115-刀三（主公军令 2026-11-02）：服务端代词违规弃流重试——
            //    reset 帧清空当前 assistant 流式文本（已显的违规代词文本整体作废，
            //    重试流从空壳续写重建，杜绝「他/她」倒错文本残留屏上）
            if (j.reset) {
              bufRef.current = '';
              setMsgs((prev) => {
                const next = prev.slice();
                const last = next[next.length - 1];
                if (last && last.role === 'assistant') next[next.length - 1] = { ...last, text: '' };
                return next;
              });
            }
            if (j.error) { setNotice(t('familiar.chatNetErr')); }
          } catch { /* 半包忽略 */ }
        }
      }
    } catch {
      setNotice(t('familiar.chatNetErr'));
    } finally {
      // 收尾：再 flush 一次残余，避免最后一帧丢字
      const tail = bufRef.current;
      bufRef.current = '';
      if (tail) {
        setMsgs((prev) => {
          if (!prev.length) return prev;
          const next = prev.slice();
          const last = next[next.length - 1];
          if (last.role !== 'assistant') return next;
          next[next.length - 1] = { ...last, text: last.text + tail };
          return next;
        });
      }
      stopThrottle();
      setStreaming(false);
      setMsgs((prev) => prev.filter((m) => m.text || m.role === 'user'));
      /* 🩹 E165.1：仪式探针已独立为 e165ProbeRequest（静默、零占位、不阻塞输入）——此处仅保留回礼默契轻提示收口。
       * 回礼轮 award ⇒ 二次香槟金星火＋默契轻提示。心愿轮静默（零弹窗）。 */
      if (e165EchoAward) {
        e165PlayFx('champagne_fireworks');
        setBondToast({ id: aid });
        setAvatarBreathe(true);
        try {
          const ls = (typeof window !== 'undefined' && window.localStorage) ? window.localStorage : null;
          // 🏆 E175：仪式回礼 +15（E165_BOND_BONUS）仅入星辉积分轨，
          //   绝不破坏 999 默契主轨的 90 天物理下限；本地同款规则 + 云端权威入账。
          const applied = applyEvent(bondStateRef.current, { kind: 'ritual', localDate: localDateKey() }, { utcNow: new Date() });
          if (!applied.error) {
            bondStateRef.current = applied.state;
            setBondState(applied.state);
            writeV2State(ls, applied.state);
            postCloudRitual().then((cloud) => {
              if (!cloud) return;
              const clean = sanitizeV2State(cloud);
              bondStateRef.current = clean; setBondState(clean); writeV2State(ls, clean);
            }).catch(() => { /* 云端校正失败 ⇒ 本地态保持 */ });
          }
          appendResonanceLog(ls, { kind: 'bond' });
        } catch { /* 隐私模式 fail-soft */ }
      }
      /* 🏆 E121-SCRIBE-SLOT 刀一：流式收口（!streaming）后意图探测——本轮用户
       * 文本 detectScribeIntent 命中（apology 优先于 longing）⇒ 激活微缩密函
       * 插槽（绑定本轮 aid，紧随该条 assistant 气泡下方渲染）；未命中 ⇒ null
       * （fail-closed 严禁无意图强推——寒暄一律普通气泡）。 */
      /* 🩹 E167.1（主公军令 2026-12-13）：情感急救类解冻密函（apology）同账号同自然日幂等冷却——
       * 任何日期均可触发（本链路从不挂月相峰值日限制），仅当日已出过卡 ⇒ 不再重复刷屏；隔日再遇矛盾照常出卡。 */
      const scribeHit = detectScribeIntent(text);
      const _scribeLs = (typeof window !== 'undefined' && window.localStorage) ? window.localStorage : null;
      const _scribeAcct = scribeAccountId((typeof window !== 'undefined' && window.sessionStorage) ? window.sessionStorage : null, _scribeLs);
      const scribeIntent = (scribeHit && scribeHit.type === 'apology' && scribeIsCoolingDown(_scribeLs, _scribeAcct, 'apology', Date.now())) ? null : scribeHit;
      if (scribeIntent && scribeIntent.type === 'apology') scribeMarkShown(_scribeLs, _scribeAcct, 'apology', Date.now());
      setScribeSlot(scribeIntent ? { aid, type: (scribeIntent.type as ScribeAmuletType) } : null);
      /* 🏆 E124-LIFESTYLE-MUSE 刀二：密函静默 ⇒ 生活方式意图网接管（STYLE/
       * ROADTRIP 六语捕获；fail-closed 未命中一律 null 严禁强推）。两槽互斥：
       * 密函优先（吵架/破冰为第一诉求），生活卡仅在密函静默时挂载。 */
      const lifestyleIntent = scribeIntent ? null : detectLifestyleIntent(text);
      /* 🆕 E164 刀一（主公军令 2026-12-07）：两段式路书状态机消费——服务端 done 帧 routes/roadbooks
       * 为唯一真源：①routes ≥2 ⇒ 多方案比选期，路书强制置空，只在本轮气泡底部挂确认胶囊；
       * ②roadbooks ⇒ 确认落地期，按已选路线出动态路书卡（严格匹配，支持「都要」双卡）；
       * ③两者皆空 ⇒ 不出卡（严禁抢跑）。服务端字段缺席时的客户端兜底：multi 问法从回复抽候选、
       * 确认胶囊代发文案按路线名重建单卡。 */
      let _e164Routes = e164RoutesRef.current;
      let _e164Books = e164BooksRef.current;
      // 🐾 E171.4：多轮换线续接兜底——服务端 routes 字段缺席、但上一轮处于「路书候选待选态」且本轮为换线/追问
      //    ⇒ 仍按 roadtrip 轮消费：从本轮回复抽新候选（服务端已判续接时 routes 在场，此处不触发）
      const _e1714Road = e1714RoadtripContext({
        userText: text, lang,
        history: listRef.current.map((m) => ({ role: m.role, content: m.text })), // 含本轮 user 消息为末条（与服务端口径一致）
      });
      if (!_e164Routes.length && !_e164Books.length && _e1714Road.continue && !lifestyleIntent) {
        const _e1714LastA = [...listRef.current].reverse().find((x) => x.id === aid && x.role === 'assistant' && x.text);
        const _e1714Cands = _e1714LastA ? e1714CandidatesOf(e1714VisibleText(_e1714LastA.text)) : []; // E171.4：书名号/编号行 ＋ 拉丁引号名（"" «» 《》），前轮文本已由 e1714VisibleText 洗净隐藏标签
        if (_e1714Cands.length >= 2) _e164Routes = _e1714Cands;
      }
      // 🔴 E164 刀一补刀（真页血训 12-07）：done 帧已裁决 ⇒ 回复关键词网不再二次门控（否则模型确认轮
      //    回复不含「路书」类词时路书卡被吞）；关键词网仅在服务端字段缺席时作兜底。
      if (_e164Routes.length || _e164Books.length || (lifestyleIntent && lifestyleIntent.type === 'roadtrip')) {
        if (_e164Routes.length >= 2) _e164Books = [];
        const _e164Ask = e164RouteAskKind(text, lang);
        if (!_e164Routes.length && !_e164Books.length) {
          if (_e164Ask === 'multi') {
            const _e164LastA = [...listRef.current].reverse().find((x) => x.id === aid && x.role === 'assistant' && x.text);
            _e164Routes = _e164LastA ? e164ExtractRouteCandidates(_e164LastA.text) : [];
          } else if (_e164Ask === 'confirm') {
            const _e164Picked = e164IsRouteConfirmText(text);
            if (_e164Picked) _e164Books = [{ route: _e164Picked, stops: [], tips: '' }];
          }
        }
      } else {
        _e164Routes = [];
      }
      setRouteCtas(_e164Routes.length >= 2 ? { id: aid, routes: _e164Routes } : null);
      const _e164Card = !scribeIntent && _e164Books.length ? { aid, type: 'roadtrip' as LifestyleCardType, books: _e164Books } : null;
      setLifestyleSlot(_e164Card || (lifestyleIntent ? { aid, type: (lifestyleIntent.type as LifestyleCardType), books: lifestyleIntent.type === 'roadtrip' ? _e164Books : [], style: lifestyleIntent.type === 'style' ? e1714StyleRef.current : null } : null));
      /* 🆕 E144-刀四（军令 2026-11-18）＋E144.1-刀二（补刀军令 2026-11-18）：
       * 天时日程锁双保险触发——①精确时窗优先（detectAstralCalendarEvent
       * 有钟点时窗，原 fail-closed 逻辑不动）；②锁A 快捷胶囊直通：本轮用户
       * 文本＝chatQ1「💰 今日财运与破财避坑」/ chatQ3「🔮 结合星盘的今日指引」
       * 胶囊文案 ⇒ 100% 必出微胶囊（Q1 ⇒ caution / Q3 ⇒ lucky，lang 无关);
       * ③锁B 语义宽域命中（用户或回复文本命中财运/破财/避坑/冲动消费/指引/
       * 吉时/日程/约见等）——②③无钟点 ⇒ 纯核按当前本地时间推算默认提醒窗
       * （defaultAstralWindow 午后 14-16/晚间 20-22 高发窗）；回复核心句入备注。 */
      try {
        const _e144LastA = [...listRef.current].reverse().find((x) => x.id === aid && x.role === 'assistant' && x.text);
        let _e144CalEv = _e144LastA ? detectAstralCalendarEvent(_e144LastA.text) : null;
        if (!_e144CalEv) {
          const _e144UserText = String(text || '').trim();
          const _e144PillKind = _e144UserText === t('familiar.chatQ1') ? 'caution'
            : _e144UserText === t('familiar.chatQ3') ? 'lucky' : null;
          const _e144Intent = _e144PillKind
            || detectAstralCalendarIntent(_e144UserText)
            || (_e144LastA ? detectAstralCalendarIntent(_e144LastA.text) : null);
          if (_e144PillKind || _e144Intent) {
            _e144CalEv = { ...defaultAstralWindow(new Date().getHours()), kind: _e144Intent || 'lucky' };
          }
        }
        setCalSlot(_e144CalEv ? {
          aid,
          ev: _e144CalEv,
          note: _e144LastA ? String(_e144LastA.text || '').slice(0, 200) : '',
          dateISO: chatSessionDateKey(new Date(Date.now() + _e144CalEv.dateOffset * 86400000)),
        } : null);
      } catch { setCalSlot(null); }
      const el = flowRef.current;
      if (el) el.scrollTop = el.scrollHeight;
    }
  }, [paidOk, streaming, t, lang, relationMode, name, startThrottle, stopThrottle]);

  /* 🏆 E137.1-RX-MONOGRAPH-DRAWER（主公军令 2026-11-13）：手札追问自动发送——
   *   pendingAsk 非空且舱已开且非流式中 ⇒ 自动 send（追问句直接作为用户消息
   *   上屏）随后回调清空（单次单发防重复）。舱未开/流式中挂起等待，不丢消息。 */
  useEffect(() => {
    const msg = String(pendingAsk || '').trim();
    if (!msg || !open || streaming) return;
    onPendingAskConsumed?.();
    void send(msg);
  }, [pendingAsk, open, streaming, send, onPendingAskConsumed]);

/** 🆕 E165 补刀：会话档水合后回挂当日仪式元数据（首条助手气泡文本与留存档逐字一致才回挂；异常一律原样返回） */
const e165ReattachRitual = useCallback((list: ChatMsg[], sig: string, today: string, store: Storage | null): ChatMsg[] => {
  try {
    const stored = JSON.parse((store && store.getItem(`ks_e165_ritual:${sig}:${today}`)) || 'null') as { meta?: E165RitualMeta; text?: string } | null;
    if (!stored || !stored.meta || typeof stored.meta.fx !== 'string' || !stored.text) return list;
    const i = list.findIndex((m) => m.role === 'assistant');
    if (i < 0 || list[i].ritual) return list;
    const norm = (x: string) => x.replace(/\s+/g, ' ').trim();
    if (norm(list[i].text) !== norm(stored.text)) return list;
    return list.map((m, k) => (k === i ? { ...m, ritual: stored.meta as E165RitualMeta } : m));
  } catch { return list; }
}, []);
  /* 🆕 E165（主公军令 2026-12-08）：开舱仪式探针——
   *  · 当日已绽放的仪式祝福 ⇒ 随 localStorage 档复原到首条 assistant 气泡（✨ 可重放，不自动重放）；
   *  · 否则开舱 700ms 后发一次静默探针 e165ProbeRequest（🩹 E165.1：零占位、零加载态、不阻塞输入；
   *    服务端判定当日仪式＋周期去重；无仪式 ⇒ 零模型帧、静态问候原样保留）。 */
  useEffect(() => {
    if (!open) return;
    const ls = (typeof window !== 'undefined' && window.localStorage) ? window.localStorage : null;
    const key = `ks_e165_ritual:${sessionSigRef.current}:${sessionDateRef.current}`;
    let stored: { meta?: E165RitualMeta; text?: string } | null = null;
    try { stored = JSON.parse((ls && ls.getItem(key)) || 'null'); } catch { stored = null; }
    if (stored && stored.meta && typeof stored.meta.fx === 'string' && stored.text) {
      const sm = stored.meta; const st = stored.text;
      // 🩹 E165.2：仪式气泡可在任意位置（已有对话时为独立气泡）⇒ 按文本逐字匹配回挂，不再假定它一定是首条
      // 🐂 E171.5：情绪打卡首句绝对优先——当日情绪在场时，已留存的仪式祝福不得顶替情绪首句（回挂仅限非情绪首语）
      if (e1715MoodLock()) { e165ProbeRef.current = 'done'; return undefined; }
      setMsgs((prev) => {
        if (prev.some((m) => m.ritual)) return prev;
        if (prev.length === 1 && prev[0].id === 'hello') return [{ ...prev[0], text: st, ritual: sm }];
        const n = (x: string) => x.replace(/\s+/g, ' ').trim();
        return prev.map((m) => (m.role === 'assistant' && n(m.text) === n(st) ? { ...m, ritual: sm } : m));
      });
      e165ProbeRef.current = 'done';
      return undefined;
    }
    // 🐂 E171.5：携带当日情绪进舱 ⇒ 不发异步开场白探针（情绪首句即最终首句；仪式留待无情绪的开舱再绽放）
    if (e1715MoodLock()) { e165ProbeRef.current = 'idle'; return undefined; }
    if (e165ProbeRef.current !== 'idle') return undefined;
    if (e1715GateRef.current) e1715GateRef.current.bump(); // 🐂 E171.5：切语言重跑探针 ⇒ 作废上一语言在途请求
    e165ProbeRef.current = 'armed';
    const tm = window.setTimeout(() => {
      if (e165ProbeRef.current !== 'armed') return;
      e165ProbeRef.current = 'done';
      void e165ProbeRequest(e165RitualCue(lang));
    }, 700);
    return () => { window.clearTimeout(tm); if (e165ProbeRef.current === 'armed') e165ProbeRef.current = 'idle'; };
  }, [open, e165ProbeRequest, lang, e1715MoodLock]);
  /* 🆕 E165：仪式祝福随档留存（流式落地后写；重开同日复原 ✨ 与签卡入口） */
  useEffect(() => {
    if (!open || streaming) return;
    const m = msgs.find((x) => x.ritual && x.text);
    if (!m || !m.ritual) return;
    try {
      const ls = (typeof window !== 'undefined' && window.localStorage) ? window.localStorage : null;
      if (ls) ls.setItem(`ks_e165_ritual:${sessionSigRef.current}:${sessionDateRef.current}`, JSON.stringify({ meta: m.ritual, text: m.text }));
    } catch { /* 隐私模式 fail-soft */ }
  }, [msgs, open, streaming]);
  /* 🆕 E165：默契轻提示 1.8s 自熄；关舱即停粒子画布（零残留） */
  useEffect(() => {
    if (!bondToast) return;
    const tm = window.setTimeout(() => setBondToast(null), 1800);
    return () => window.clearTimeout(tm);
  }, [bondToast]);
  useEffect(() => {
    if (open) return;
    if (e165FxRef.current) { e165FxRef.current.stop(); e165FxRef.current = null; }
    setBondToast(null);
    e165ProbeRef.current = 'idle';
    return undefined;
  }, [open]);
  /* ── 下滑手势收起（触屏；鼠标拖拽不接管，避免桌面误触） ── */
  /* 🆕 E143-刀三：星光呼吸复位（1.5s 动画＋100ms 缓冲自动熄灭——纯 CSS
   *  关键帧零算力，App.css ksAstralBreathe） */
  useEffect(() => {
    if (!avatarBreathe) return;
    const tm = window.setTimeout(() => setAvatarBreathe(false), 1600);
    return () => window.clearTimeout(tm);
  }, [avatarBreathe]);

  /* 🆕 E144-刀五：✓ 已复制 1.5s 内联闪现复位 */
  useEffect(() => {
    if (!copiedProxy) return;
    const tm = window.setTimeout(() => setCopiedProxy(null), 1500);
    return () => window.clearTimeout(tm);
  }, [copiedProxy]);
  /* 🆕 E144-刀五（军令 2026-11-18）：嘴替行轻点复制——剥壳话术入剪贴板
   *  （clipboard API 主＋execCommand 兜底 http 环境）＋默契 +5（星光呼吸）。 */
  const handleProxyCopy = useCallback((msgId: string, idx: number, content: string) => {
    const ok = ((): boolean => {
      try {
        if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
          void navigator.clipboard.writeText(content).catch(() => { /* noop */ });
          return true;
        }
      } catch { /* fallthrough */ }
      try {
        const ta = document.createElement('textarea');
        ta.value = content;
        ta.setAttribute('style', 'position:fixed;top:0;left:0;opacity:0;');
        document.body.appendChild(ta);
        ta.select();
        const r = document.execCommand('copy');
        ta.remove();
        return r;
      } catch { return false; }
    })();
    if (!ok) return;
    setCopiedProxy({ id: msgId, idx });
    try {
      const ls = (typeof window !== 'undefined' && window.localStorage) ? window.localStorage : null;
      // 🏆 E175：轻互动不再绕过每日封顶直接加分（防刷引擎单一真源），
      //   星光呼吸与共振日志视觉反馈原样保留。
      setAvatarBreathe(true); // 星光呼吸 1.5s
      appendResonanceLog(ls, { kind: 'bond' });
    } catch { /* 隐私模式 fail-soft */ }
  }, []);
  /* 🆕 E144-刀四（军令 2026-11-18）：日历锁轻点——RFC-5545 .ics Blob 下载
   *  （VALARM 15min 提前提醒；文件名钦定 KindredSouls-AstralLock-YYYYMMDD.ics）
   *  ＋默契 +5。 */
  const handleCalendarLock = useCallback(() => {
    const slot = calSlot;
    if (!slot || !slot.ev) return;
    try {
      const summary = calendarEventSummary(lang, slot.ev.kind);
      // 🆕 E145-刀六（军令 2026-11-19）：锁屏日历富字段——标题带灵宠名与核心
      // 动作／LOCATION 宜忌／DESCRIPTION 三段＋回流链接／URL 字段（纯核单源）。
      const rich = buildAstralCalendarRichFields(lang, slot.ev.kind, slot.note, slot.ev);
      const ics = buildAstralCalendarICS({
        dateISO: slot.dateISO,
        startHH: slot.ev.startHH, startMM: slot.ev.startMM,
        endHH: slot.ev.endHH, endMM: slot.ev.endMM,
        summary, description: (slot.note || summary),
        uidSalt: sessionSigRef.current,
        ...(rich ? {
          lang,
          whisperName: name,
          actionCore: rich.actionCore,
          fortuneLine: rich.fortuneLine,
          tiLine: rich.tiLine,
          actionLine: rich.actionLine,
          whisperLine: rich.whisperLine,
        } : {}),
      });
      if (!ics) return;
      const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = astralCalendarFilename(slot.dateISO);
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 4000);
      const ls = (typeof window !== 'undefined' && window.localStorage) ? window.localStorage : null;
      // 🏆 E175：轻互动不再绕过每日封顶直接加分（防刷引擎单一真源），
      //   星光呼吸与共振日志视觉反馈原样保留。
      setAvatarBreathe(true);
      appendResonanceLog(ls, { kind: 'bond' });
    } catch { /* 下载/存储 fail-soft */ }
  }, [calSlot, lang]);

  const onTouchStart = (e: React.TouchEvent) => { touchStartY.current = e.touches[0]?.clientY ?? null; };
  const onTouchMove = (e: React.TouchEvent) => {
    if (touchStartY.current == null) return;
    const dy = (e.touches[0]?.clientY ?? 0) - touchStartY.current;
    if (dy > 0) setDragY(dy);
  };
  const onTouchEnd = () => {
    if (dragY > 110) onClose();
    setDragY(0);
    touchStartY.current = null;
  };

  if (!open) return null;

  /* 🏆 E135-刀三（主公军令 2026-11-11）：提示条三精二——旧情绪安抚药丸（familiar.chatQ2）
   *    六语退役；chatQ1（今日财运与破财避坑）原样保留；
   *    chatQ3 凝练为「结合星盘的今日指引」（六语军令钦定词表逐字）。
   * 🆕 E142.1-刀一（军令 2026-11-17）：P1 话题胶囊前置退役——首句已自然引导
   *    姻缘/财富话题，再加「💑 姻缘与塔罗」胶囊属画蛇添足（军令病灶②）；
   *    胶囊栏恒为 chatQ1/chatQ3 基底两颗（e133 钦定词表铁律原样）。 */
  // 🔴 后继化（E164.1，主公军令 2026-12-07 定稿）：E164 分时段生活胶囊整体撤回——日常能力全部内化进 SOUL OS 内核，
  //    用户随口问再答；胶囊栏恢复 chatQ1/chatQ3 纯双核心专业入口（E142.1 钦定铁律原样）。
  const pills = [t('familiar.chatQ1'), t('familiar.chatQ3')];
  // 🐂 E173：顶栏头像换用带完整翘顶尾巴的新头像（两位灵宠同朝向：尾在左、翘卷至头顶上方）
  const avatar = ip === 'Milo' ? miloAvatar : sophiaAvatar;

  return createPortal(
    /* 🐾 E77（主公亲令 2026-10-20）: 桌面悬浮舱按**角色朝向**左右镜像 ——
       Milo 脸朝右 ⇒ 舱居右下（顺视线）；Sophia 脸朝左 ⇒ 舱居左下（同理），
       并与其左侧「今日运势锦囊」气泡形成左右呼应。
       `data-familiar` 是唯一定位真源（禁止按名字串猜 IP，名字可被用户自定义）。 */
    <div
      className="ks-chat-layer"
      data-familiar={ip === 'Milo' ? 'milo' : 'sophia'}
      role="dialog" aria-modal="true" aria-label={name}
    >
      <div className="ks-chat-mask" onClick={onClose} />
      <div
        className={`ks-chat-sheet${resolveCircadianPhase(circadianClock.hour, circadianClock.minute) === 'night' ? ' ks-circadian-night' : ''}`}
        style={dragY ? { transform: `translateY(${dragY}px)`, transition: 'none' } : undefined}
        onTouchStart={onTouchStart}
        onTouchMove={onTouchMove}
        onTouchEnd={onTouchEnd}
      >
        <div className="ks-chat-grab" aria-hidden="true" />
        {/* 🆕 E144.1-刀一（补刀军令 2026-11-18）：头部双行彻底分层——
            第一行 .ks-chat-head-row：头像＋灵宠名称（左）与 ✦灵犀星胶囊＋✕（右）
            flex space-between 严格水平对齐；第二行 .ks-chat-status 独立整行
            占满宽度——根治灵犀星下沉挤压第二行致「晨曦星轨」ellipsis 截断的
            病灶（主公实测图实锤）；Sophia/Milo 共用同一结构零分叉。 */}
        <div className="ks-chat-head">
          <div className="ks-chat-head-row">
            {/* 🐂 E173.2（主公军令 2026-12-25）：头像槽桌面 64×64 / 移动 54×54，
                撤除发雾底晕改干净立体暗影，并统一左上微调 -4px / -8px（CSS 单源）；
                flex-shrink:0 · object-fit:contain · overflow 可见 ⇒ 翘顶尾尖与左侧毛流零裁切。 */}
            <span className="ks-chat-avatar-slot" data-testid="chat-avatar-slot" data-familiar-ip={ip.toLowerCase()} aria-hidden="true">
              <img
                className={`ks-chat-avatar${avatarBreathe ? ' ks-chat-avatar-breathe' : ''}`}
                src={avatar} alt="" draggable={false}
                data-testid="chat-avatar"
              />
            </span>
            <div className="ks-chat-name">{name}</div>
            {/* 🏆 E112-刀三：灵犀星徽章归位——与标题行平行靠右（✕ 左侧），
                深空黑金轻奢胶囊 [ ✦ 灵犀星: N ]；首页按钮下方旧徽章已拆除。
                🏆 E113-刀五（军令钦定静默化）：2.0 兑换功能未就绪——胶囊零点击
                绑定（pointer-events:none 物理穿透），cursor:default 拔手型指针，
                悬浮提示 title 走 i18n（starTooltip：累计可在 2.0 版本兑换专属
                灵魂兽装扮——锁定 2.0 空间伏笔，防误触空框）。 */}
            <div
              className="ks-chat-star"
              data-testid="familiar-starlight"
              title={t('familiar.starTooltip')}
            >
              {t('familiar.starBadge', { count: Number(starCount) || 0 })}
            </div>
            <button type="button" className="ks-chat-close" onClick={onClose} aria-label={t('familiar.chatClose')}>✕</button>
          </div>
          {/* 🆕 E143-刀三（军令 2026-11-17）：灵犀共生默契状态栏前缀——
              六语自容（零 i18n 键扰动）；Lv.1/2＝灵犀默契 Lv.N 档位称号，
              Lv.3 满阶＝满阶共生称号（军令示例形态「● 灵犀默契 Lv.2 · …」）。
              🆕 E144-刀二（军令 2026-11-18）：昼夜色温前缀拼接——
              「灵犀默契 Lv.2 星轨同频 · 78/100 · 🌙 星夜守护磁场」形态。
              🆕 E144.1-刀一：独立第二行整行宽度（零遮挡零截断）。
              🆕 E145-刀一（军令 2026-11-19）：状态栏精简去冗——右侧
              「{{name}} 正在感应你的星盘磁场…」尾缀整行退役（主公三图
              实锤截断病灶；灵宠名已在第一行左侧，第二行仅留默契分＋
              昼夜词条，双视口零截断；chatStatus 六语键同批退役）。 */}
          {/* 🏆 E175：状态行升级为契约小卡触发器（仅加 role/tabIndex/事件与 cursor，
              零排版改动 ⇒ E173.4 / E173.5 的 7/7/12 间距与移动 12px 可见顶距零回归） */}
          <div
            className="ks-chat-status"
            role="button"
            tabIndex={0}
            aria-haspopup="dialog"
            aria-expanded={bondCardOpen}
            data-testid="soul-bond-status-trigger"
            onClick={() => setBondCardOpen((v) => !v)}
            onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setBondCardOpen((v) => !v); } }}
          >
            <span className="ks-chat-dot" aria-hidden="true" />
            <span className="ks-chat-bond" data-testid="soul-bond-status">
              {composeCircadianStatus(bondV2StatusLabel(lang, bondState), circadianClock.hour, circadianClock.minute, lang)}
            </span>
          </div>
        </div>
        {bondCardOpen && (
          <SoulBondCard lang={lang} state={bondState} onClose={() => setBondCardOpen(false)} />
        )}

        <div className="ks-chat-flow" ref={flowRef}>
          {msgs.map((m) => (
            <div key={m.id} className={`ks-chat-bubble ks-chat-${m.role}${m.ritual ? ' ks-e165-ritual' : ''}`}>
              {/* 🆕 E143-刀三（军令 2026-11-17）：显式记忆星光微标——本轮回复
                  气泡顶部 11px 毛玻璃星光胶囊（六语自容；单会话同类型恰 1 次；
                  fail-closed 坏类型/白名单外永不挂）。 */}
              {m.role === 'assistant' && badgeOnMsg && badgeOnMsg.id === m.id && (
                <div className="ks-chat-badge" data-testid="astral-memory-badge">
                  {badgeLabel(badgeOnMsg.type, lang)}
                </div>
              )}
              {/* 🆕 E144-刀三（军令 2026-11-18）：跨日/久别重逢微标（✨ 六语自容；
                  E143 微标同槽同 11px 形制零新增卡片）。 */}
              {m.role === 'assistant' && reunionBadge && reunionBadge.id === m.id && (
                <div className="ks-chat-badge" data-testid="astral-reunion-badge">
                  {astralReunionBadgeLabel(lang)}
                </div>
              )}
              {/* 🆕 E165：仪式气泡右上角 ✨ 极克制重放图标（纯图标零文字噪音；六语 aria-label）＋默契轻提示 */}
              {m.role === 'assistant' && m.ritual && (
                <button
                  type="button"
                  className="ks-e165-replay"
                  data-testid="e165-replay"
                  data-fx={m.ritual.fx}
                  aria-label={t('familiar.ritual_replay_aria')}
                  title={t('familiar.ritual_replay_aria')}
                  onClick={() => e165PlayFx(m.ritual ? m.ritual.fx : 'lunar_halo')}
                >
                  ✨
                </button>
              )}
              {m.role === 'assistant' && bondToast && bondToast.id === m.id && (
                <span className="ks-e165-bond-toast" data-testid="e165-bond-toast">{t('familiar.ritual_bond_toast')}</span>
              )}
              {/* 🆕 E144-刀五（军令 2026-11-18）：assistant 气泡逐行渲染——
                  ▫️ 嘴替行（parseProxyLine 命中）⇒ 行级轻点复制（✓ 已复制
                  1.5s 内联闪现＋默契 +5）；其余行原样（空行保白维持 \n\n 留白）；
                  user 气泡仍走 pre-wrap 原文（零扰动）。 */}
              {/* 🐾 E171.4：assistant 气泡可见正文兜底清洗（隐藏标签 → 协议 → 裸 Markdown 装饰符）——服务端已流中清洗，此处幂等，兼顾历史旧消息 */}
              {m.role === 'assistant' && m.text
                ? e1714VisibleText(m.text).replace(/\n+$/, '').split('\n').map((line, idx) => {
                    const proxy = parseProxyLine(line);
                    if (proxy) {
                      const isCopied = !!(copiedProxy && copiedProxy.id === m.id && copiedProxy.idx === idx);
                      return (
                        <div
                          key={`${m.id}-proxy-${idx}`}
                          className="ks-chat-proxy-line"
                          role="button"
                          tabIndex={0}
                          onClick={() => handleProxyCopy(m.id, idx, String(proxy.content))}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' || e.key === ' ') {
                              e.preventDefault();
                              handleProxyCopy(m.id, idx, String(proxy.content));
                            }
                          }}
                        >
                          <span className="ks-chat-proxy-text">{line}</span>
                          {isCopied && (
                            <span className="ks-chat-copy-done" data-testid="proxy-copy-done">
                              {copyDoneLabel(lang)}
                            </span>
                          )}
                        </div>
                      );
                    }
                    return <div key={`${m.id}-line-${idx}`}>{line || '\u00A0'}</div>;
                  })
                : m.text}
              {/* 🆕 E164 刀一（主公军令 2026-12-07）：候选路线确认胶囊——多方案比选期挂本轮气泡底部；
                  点击 ⇒ 自动代发「选定「X」· 生成路书」确认意图（受控折行：泰语强制 overflow-wrap:anywhere）。 */}
              {m.role === 'assistant' && routeCtas && routeCtas.id === m.id && !streaming && (
                <div className="ks-e164-route-ctas" data-testid="e164-route-ctas">
                  {routeCtas.routes.map((r) => (
                    <button
                      key={r}
                      type="button"
                      className="ks-e164-route-cta"
                      data-testid="e164-route-cta"
                      data-route={r}
                      onClick={() => { void send(e164RouteConfirmLabel(r, lang)); }}
                    >
                      {e164RouteConfirmLabel(r, lang)}
                    </button>
                  ))}
                  {/* 🐾 E171.4（主公军令 2026-12-20）：第 3 颗低饱和次级胶囊「换两条别的线路」——点击自动代发六语换线追问，全程免打字连续翻牌 */}
                  <button
                    type="button"
                    className="ks-e164-route-cta ks-e1714-reroute-cta"
                    data-testid="e1714-reroute-cta"
                    onClick={() => { void send((E1714_REROUTE as Record<string, { msg: string }>)[lang]?.msg || E1714_REROUTE.zh.msg); }}
                  >
                    {(E1714_REROUTE as Record<string, { label: string }>)[lang]?.label || E1714_REROUTE.zh.label}
                  </button>
                </div>
              )}
              {/* 🆕 E165：太阳回归黑金签卡——全引擎唯一入口（仅生日当天、太阳回归寄语下；暗金细线、无营销） */}
              {m.role === 'assistant' && m.ritual && m.ritual.key === 'solar_return' && !streaming && (
                <button
                  type="button"
                  className="ks-e165-solar-cta"
                  data-testid="e165-solar-cta"
                  onClick={() => { void handleSolarExport(m.ritual as E165RitualMeta); }}
                >
                  {t('familiar.ritual_solar_card_cta')}
                </button>
              )}
              {m.role === 'assistant' && m.text === '' && streaming && (
                <span className="ks-chat-typing" aria-label={t('familiar.chatThinking')}>
                  <i /><i /><i />
                </span>
              )}
            </div>
          ))}
          {/* 🏆 E121-SCRIBE-SLOT 刀一：密函微缩插槽——仅在本轮 assistant 回复
              完整落地（流结束＋文本非空＋id 精确匹配）时渲染；fail-closed：
              白名单外 type / 模板缺失 ⇒ AmuletScribeSlotCard 自身返 null。 */}
          {scribeSlot && !streaming && (() => {
            const last = msgs[msgs.length - 1];
            if (!last || last.role !== 'assistant' || last.id !== scribeSlot.aid || !last.text) return null;
            return (
              /* 🏆 E135-刀二：密函内框卡左对齐——与路书卡/气泡/提示条同一左垂线（Δ=0px） */
              <div style={{ display: 'flex', justifyContent: 'flex-start', marginTop: 8 }}>
                <AmuletScribeSlotCard type={scribeSlot.type} lang={lang} onOpen={setAmuletPreview} />
              </div>
            );
          })()}
          {/* 🏆 E124-LIFESTYLE-MUSE 刀四：生活卡微缩插槽——E121 同构（本轮
              assistant 落地＋id 精确匹配才渲染；fail-closed：白名单外 type /
              模板缺失 ⇒ LifestyleMuseSlotCard 自身返 null；密函槽在场时互斥不渲）。 */}
          {lifestyleSlot && !scribeSlot && !streaming && (() => {
            const last = msgs[msgs.length - 1];
            if (!last || last.role !== 'assistant' || last.id !== lifestyleSlot.aid || !last.text) return null;
            /* 🆕 E164 刀一：roadtrip 卡仅在确认落地期（books 非空）渲染——按已选路线出动态卡
             *（「都要」⇒ 双卡纵向并列）；比选期/未选定 ⇒ 零卡片（严禁抢跑）。style 卡零改动。 */
            if (lifestyleSlot.type === 'roadtrip' && !lifestyleSlot.books.length) return null;
            return (
              /* 🏆 E135-刀二（主公军令 2026-11-11）：2.5D 路书卡左对齐——内框卡左沿
                 与下方提示条胶囊左沿 getBoundingClientRect().left Δ=0px（拔 flex-end
                 右挂造成的桌面端 89px 左豁口）。 */
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: 8, marginTop: 8 }}>
                {lifestyleSlot.type === 'roadtrip'
                  ? lifestyleSlot.books.map((b) => (
                    <LifestyleMuseSlotCard key={b.route} type={lifestyleSlot.type} lang={lang} book={b}
                      onOpen={(tp, bk) => { setLifestylePreviewBook(bk || null); setLifestylePreview(tp); }} />
                  ))
                  : <LifestyleMuseSlotCard type={lifestyleSlot.type} lang={lang} styleCard={lifestyleSlot.style || null} onOpen={(tp) => { setLifestylePreviewBook(null); setLifestylePreviewStyle(lifestyleSlot.style || null); setLifestylePreview(tp); }} />}
              </div>
            );
          })()}
          {/* 🆕 E137-刀二（军令 2026-11-12）：星盘时令能量处方卡插槽——本轮
              assistant 落地＋id 精确匹配才渲染（E124 同构；fail-closed：meta 帧
              wellnessRx 形状不全 ⇒ 永不挂载零破坏）。零收银红线：卡内零价格符号
              零促销词（e137 闸门全量扫杀）。 */}
          {wellnessSlot && !streaming && (() => {
            const last = msgs[msgs.length - 1];
            if (!last || last.role !== 'assistant' || last.id !== wellnessSlot.aid || !last.text) return null;
            return (
              <div style={{ display: 'flex', justifyContent: 'flex-start', marginTop: 8 }}>
                <WellnessRxSlotCard wellness={wellnessSlot.rx} />
              </div>
            );
          })()}
          {/* 🆕 E139-刀二（军令 2026-11-15）：星盘财商与守财罗盘卡插槽——E137
              同构（本轮 assistant 落地＋id 精确匹配才渲染；fail-closed：meta 帧
              wealthPrescription 形状不全 ⇒ 永不挂载零破坏）。金融合规红线：卡内
              零个股代码零银行品牌零价格符号（e139 闸门全量扫杀）；主按钮灵宠
              真名追问 ⇒ send 直发（流式中禁点防重入）。 */}
          {wealthSlot && !streaming && (() => {
            const last = msgs[msgs.length - 1];
            if (!last || last.role !== 'assistant' || last.id !== wealthSlot.aid || !last.text) return null;
            return (
              <div style={{ display: 'flex', justifyContent: 'flex-start', marginTop: 8 }}>
                <WealthAdvisorySlotCard
                  wealth={wealthSlot.rx}
                  disabled={streaming}
                  onAsk={(msg) => { void send(msg); }}
                />
              </div>
            );
          })()}
          {/* 🆕 E144-刀四（军令 2026-11-18）：天时日程锁内联微胶囊——本轮回复
              落地＋id 精确匹配才渲染（复用 .ks-chat-badge 11px 毛玻璃形制零
              新增卡片）；轻点 ⇒ RFC-5545 .ics 下载（VALARM 15min）＋默契 +5。 */}
          {calSlot && !streaming && (() => {
            const last = msgs[msgs.length - 1];
            if (!last || last.role !== 'assistant' || last.id !== calSlot.aid || !last.text) return null;
            return (
              <div style={{ display: 'flex', justifyContent: 'flex-start', marginTop: 4 }}>
                <button
                  type="button"
                  className="ks-chat-badge ks-chat-cal-pill"
                  data-testid="astral-calendar-lock"
                  onClick={handleCalendarLock}
                >
                  {calendarLockPillLabel(lang)}
                </button>
              </div>
            );
          })()}
          {/* ⚖️ E130（主公军令 2026-11-09）：E129 递卡按钮整块清退——
              对话流零付费卡零价格签（神圣陪伴净土）。 */}
          {notice && <div className="ks-chat-notice">{notice}</div>}
        </div>

        <div className="ks-chat-pills">
          {pills.map((p) => (
            <button key={p} type="button" className="ks-chat-pill" onClick={() => send(p)} disabled={streaming}>{p}</button>
          ))}
        </div>

        {/* 🧩 E68：输入栏为独立微组件 —— 打字不触发对话流/毛玻璃重渲染 */}
        <MemoChatInputBar
          streaming={streaming}
          placeholder={t('familiar.chatPlaceholder')}
          micTitle={t('familiar.chatMicSoon')}
          sendLabel={t('familiar.chatSend')}
          onSend={send}
        />
      </div>
      {/* ⚖️ E130：羊皮卷长卷＋收银托盘两弹层 JSX 整块清退
          （付费动作回归 WealthPaywall 专门付费墙页面）。 */}
      {/* 🏆 E121-SCRIBE-SLOT 刀二：全屏 1080×1748 Canvas 大图预览弹层
          （fixed 层独立于抽屉舱——遮罩点击/关闭钮收起；保存走 a[download]；
          宿主落款取 E118 用户名档案——有名字才渲染，无名字零破坏） */}
      <AmuletPreviewModal
        type={amuletPreview}
        lang={lang}
        hostName={profileNameRef.current || undefined}
        onClose={() => setAmuletPreview(null)}
      />
      {/* 🏆 E124-LIFESTYLE-MUSE 刀四：生活卡全屏 1080×1748 大图预览弹层
          （E121 同构——保存走 a[download] 军令文件名
          KindredSouls-Style/Roadtrip-YYYYMMDD.png；宿主落款取 E118 用户名档案） */}
      <LifestylePreviewModal
        type={lifestylePreview}
        book={lifestylePreviewBook}
        styleCard={lifestylePreviewStyle}
        lang={lang}
        hostName={profileNameRef.current || undefined}
        onClose={() => setLifestylePreview(null)}
      />
    </div>,
    document.body
  );
};

export default FamiliarChatSheet;
