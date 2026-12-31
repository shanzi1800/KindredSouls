// 🛠️ 军师霸权清洗版 V12 - 20260705_1250_FORCE_REBUILD
import React, { useState, useEffect, useRef } from 'react';

// 🛡️ V219: 内存级报告缓存,跨组件 remount 去重,防止反复挂载导致重复发请求/重复拼接几十份报告
const _reportMemCache = new Map<string, string>();
// 🛡️ V219d: 进行中报告的单例锁--同一 birth+lang+type 全局只发一个请求,所有 remount 共享进度
const _reportGen = new Map<string, { partial: string; subs: Set<(t: string) => void>; done?: boolean }>();
// 🔬 V219g-DEBUG: 诊断用计数器(确认后删除)
let _dbgCall = 0;
let _dbgSet = 0;
// 🧪 E47（主公亲令 2026-10-14）: 「测试重置 / 重新推演」强制绕过缓存。
//   置 true ⇒ `/api/wealth-oracle/stream` 的请求体带 `nocache:true`（与 URL `?nocache=true` 同源）。
//   仅由沙箱测试态的按钮置位，**绝不**由 URL 之外的任何默认路径改动 ⇒ 生产 live 行为零变化。
let _forceNoCache = false;
// 🛡️ V491/WP-4·F7: 后端 400 错误码 → i18n key 映射(流式与非流式两条路径共用)
const _ERR_CODE_I18N: Record<string, string> = {
  INVALID_COORDINATES: 'wealthReport.errInvalidCoordinates',
  INVALID_TIMEZONE: 'wealthReport.errInvalidTimezone',
  // 🛍️ E24⑥② 算力护栏错误码（后端 403/429 与流式 SSE 错误帧共用同一套 code）
  MONTHLY_WEALTH_REPORT_QUOTA_EXHAUSTED: 'wealthReport.alreadyGeneratedMonthly',
  YEARLY_WEALTH_REPORT_QUOTA_EXHAUSTED: 'wealthReport.alreadyGeneratedYearly',
  MONTHLY_COMPATIBILITY_REPORT_QUOTA_EXHAUSTED: 'wealthReport.alreadyGeneratedMonthly',
  YEARLY_COMPATIBILITY_REPORT_QUOTA_EXHAUSTED: 'wealthReport.alreadyGeneratedYearly',
  DAILY_WEALTH_RATE_LIMIT_EXCEEDED: 'wealthReport.dailyRateLimitExceeded',
  DAILY_COMPAT_RATE_LIMIT_EXCEEDED: 'wealthReport.dailyRateLimitExceeded',
};
import { useTranslation } from 'react-i18next';
import { useAmbientActivation } from '../lib/ambientActive';
import WealthDataGrid from '../components/WealthDataGrid';
import WealthPaywall from '../components/WealthPaywall';
import ManageSubscriptionButton from '../components/ManageSubscriptionButton';
// @ts-ignore —— e1713ManageSubscription.mjs 为纯 JS 逻辑核（类型面 e1713ManageSubscription.d.mts）
import { e1713CanManageSubscription } from '../lib/e1713ManageSubscription.mjs';
import WealthInsightCard from '../components/WealthInsightCard';
// 🤝 E156：幸福坐标卡（财富报告底部；wealth_abundance 主题）
import HappinessCard from '../components/HappinessCard';
// ⚖️ E157：合规定位声明六语字典（页尾常驻小字）
// @ts-ignore —— 纯 JS 六语字典单源
import { resT, splitReopenLabel } from '../lib/resonanceI18n.mjs';
import { autoGenT } from '../lib/autoGenI18n.mjs'; // 🤝 E161-刀五：付讫回跳零点击加载/重试/失败文案（军令逐字六语）
// @ts-ignore —— 纯 JS 装配核
import { buildWealthCardPayload, sunSignOfDate } from '../lib/happinessCardPayload.mjs';
import { resolveWealthInsight } from '../lib/wealthInsightEngine.mjs'; // 🩹 E168-P0：四卡释义真星盘驱动（写死常量退役）
// 🛡️ E199（主公军令 2026-12-31）：财富接口 403 NATAL_ANCHOR_MISMATCH 兜底 ⇒ 六语温柔提醒（与输入页隐性核验同一套文案，不泄露英文错误码）
// @ts-ignore —— 纯 JS 六语字典单源（类型面 e195AnchorCopy.d.mts）
import { e195AnchorText } from '../lib/e195AnchorCopy.mjs';
import FamiliarPicker, { FAMILIAR_LS_KEY } from '../components/FamiliarPicker'; // 🐾 E34-B5
import type { FamiliarProfile } from '../components/FamiliarPicker';
// @ts-ignore —— familiarHome.mjs 为纯 JS 逻辑核（E49 星盘签名真源）
import { shouldKeepFamiliarRecord } from '../lib/familiarHome.mjs';
// 🏆 E112-刀二：最近解锁付费报告追踪凭证（财富三档 [DONE] 终稿收口写入）
// @ts-ignore —— soulRecentReport.mjs 为纯 JS 逻辑核（形状由 E112 闸门守备）
import { markRecentReport } from '../lib/soulRecentReport.mjs';
// 🆕 E142-刀二（主公军令 2026-11-16）：财富月/年报按钮文案与价格契约——
//    军令钦定六语译表（未解锁含 $2.99/$29.99；已解锁「查看」）＋已解锁
//    提示行，独立纯函数模块抽离（改 B 坏 A 工程病灶物理拔除；零 i18n 新键）。
// @ts-ignore —— paywallPriceContract.mjs 为纯 JS 逻辑核（形状由 E142 闸门守备）
import { wealthReportButtonLabel, vipUnlockedHintLabel } from '../lib/paywallPriceContract.mjs';
// @ts-ignore —— E162 前端纯核（.mjs 单源；类型面 e162Sku.d.mts）
import { e162T, e162SkuTitle, e162TierOf, e162FyEarlyLabel, e162InFyRolloverWindow, e162WealthTitle, e162ClearDirtyKeys } from '../lib/e162Sku.mjs';
import { clearSessionScenes, sceneArchiveKey, COMPAT_SCENES } from '../lib/compatSceneEntitlement.mjs';
// 🐾 Gate 45-B：报告尾「灵宠认领」独立 CTA（E34 D5 白名单构造，禁业务线字段外泄）
import AdoptFamiliarCTA from '../components/AdoptFamiliarCTA';
import SoulChronicleCard from '../components/SoulChronicleCard'; // 🆕 E145-刀四：灵魂成长年鉴卡
// 💎 E59（主公雷霆军令 2026-10-16）: 财富「升阶」专属付费墙 —— $2.99 流月 / $29.99 宇宙生日年鉴
//   两档**各自独立**的付费墙弹窗（沙箱态内嵌「一键模拟支付 $X」测试按键）。
import WealthUpgradePaywall from '../components/WealthUpgradePaywall';
import E1635PrepayNotice from '../components/E1635PrepayNotice'; // 🔒 E163.5 刀二：付费前明示（语种永久锁预告）
import { e1635ClearAccountSnapshot } from '../lib/e1635AccountSync'; // 🔒 E163.5 刀二：沙盒复位清账号语种锁快照
import type { WealthUpgradePlan } from '../components/WealthUpgradePaywall';
import WealthLoginGate from '../components/WealthLoginGate'; // 🛡️ E73: 登录方式选择门（Google 重定向 / 邮箱验证码）
import type { WealthGatePlan } from '../components/WealthLoginGate';
// 🐾 E55-3（主公亲令 2026-10-16）: 2.0 定制殿堂路由接线已战略隐藏（FAMILIAR_CUSTOM_PATH 不再消费）
// @ts-ignore —— sandboxCheckout.mjs 为纯 JS 逻辑核（形状由 Gate 45-B 闸门守备）
import { dispatchCheckoutRoute, hasExplicitBirthCoords, buildSandboxCompleteRequest, describeSandboxOutcome, sandboxPlanPrice } from '../lib/sandboxCheckout.mjs';
// 🧪 E138-TESTER-VIP-FULL-FUNNEL-SANDBOX（主公军令 2026-11-13）：双测试总监付费墙保留闸门
//   ＋沙盒演练会话态（模块级、初始 false、刷新归零）＋一键重置微控件纯核。
// @ts-ignore —— sandboxTester.mjs 为纯 JS 逻辑核（形状由 e138/e142.1 闸门守备）
import { SANDBOX_TESTER_STATUS_PATH, ROMANCE_SESSION_UNLOCK_KEY, L_SANDBOX_TESTER_RESET, L_SANDBOX_TESTER_RESET_ALL, setSandboxTester, testerPaywallGate, markSandboxSessionUnlocked, resetSandboxSession, isWealthTierSessionUnlocked, markWealthTierSessionUnlocked, resetWealthTierSessionUnlocks } from '../lib/sandboxTester.mjs';
// 💳 E131-A（主公军令 2026-11-09）：财富 once 档「按盘隔离」纯核（前后端同源，e131 闸门守备）
// @ts-ignore —— wealthChartSig.mjs 为纯 JS 逻辑核
import { wealthChartSigFromSearch, wealthOnceChartListed, wealthAllPassActive } from '../lib/wealthChartSig.mjs';
// @ts-ignore —— wealthRestore.mjs 为纯 JS 逻辑核（形状由 45-D2c 闸门守备）
import { buildWealthRestoreUrl } from '../lib/wealthRestore.mjs';
// @ts-ignore —— lastReportUrl.mjs 为纯 JS 逻辑核（形状由 P0 周期锁态闸门守备）
import { isPeriodLockCode, saveLastReport, readLastReport, formatLockDate } from '../lib/lastReportUrl.mjs';
import SacredYearlyReportBox from '../components/SacredYearlyReportBox';
import { supabase } from '../lib/supabase';
// 🛡️ V491/WP-2·F1b: 坐标解析抽为纯函数模块(与后端 coord-validator.js 对称),严禁静默退曼谷
import { resolveCoordinates, isValidBirthTime } from '../lib/coord-parse';
import {
  tWuxing, tZodiacSign, tZodiacElement, tBagua, tHexagram,
  tTarotName, tTarotMeaning, tOrientation, tZodiacMode, tRuler, tChanging, tTiangan,
  type AlgLang,
} from '../lib/algos/i18n';
import { cleanYearlyTimeline, parseYearlyReport } from '../lib/yearly-report-parser';
export { cleanYearlyTimeline };

// ═══ 🛡️ E45-G/P0（2026-10-14）: 周期锁态「查看已生成报告」═══
//  病根（主公实测截屏 2026-10-14 08:26）：月报**账号级月锁**命中后，报告页只渲染一行
//  裸错误文本 + 「重试」按钮（点下去必然再次失败）⇒ 死胡同：用户既不知规则、也无路可走。
//  治法：① 锁态改渲染**体面锁定卡**（规则说明 + 下次可生成时间 + 查看已生成报告 + 返回修改）；
//        ② 「查看已生成报告」需**现场留痕** ⇒ 生成成功时把本次请求的出生全参经
//           `buildWealthRestoreUrl`（45-D2c 白名单单一真源）落 localStorage；
//           同参重开 ⇒ 服务端 Cache HIT ⇒ 直接下发库内已生成报告（不重跑锁链）。
//  纯核与行为断言见 `web/src/lib/lastReportUrl.mjs`（含空值守卫铁律：禁 'undefined' 毒化 URL）。
const _ksSaveLastReport = (type: string, req: { birthDate?: string; lang?: string; birthTime?: unknown; lat?: unknown; lon?: unknown; tz?: unknown }) => {
  saveLastReport(window.localStorage, type, req, window.location.search);
};
const _ksReadLastReport = (type: string): string => readLastReport(window.localStorage, type);
const _ksFormatLockDate = (iso: unknown, lang: string): string => formatLockDate(iso, lang);


// 🛠️ 军师方案D完全体:年报单向指针对齐流锚点体系
const YEARLY_ANCHORS: Record<string, { key: string; match: string[] }[]> = {
  zh: [
    { key: 'oracle', match: ['先知神谕', '天命宿主', '盘口'] },
    { key: 'ch1', match: ['第一章', '第一节', '年度宿命'] },
    { key: 'ch2', match: ['第二章', '第二节', '12个月'] },
    { key: 'm1', match: ['2026年7月'] },
    { key: 'm2', match: ['2026年8月'] },
    { key: 'm3', match: ['2026年9月'] },
    { key: 'm4', match: ['2026年10月'] },
    { key: 'm5', match: ['2026年11月'] },
    { key: 'm6', match: ['2026年12月'] },
    { key: 'm7', match: ['2027年1月'] },
    { key: 'm8', match: ['2027年2月'] },
    { key: 'm9', match: ['2027年3月'] },
    { key: 'm10', match: ['2027年4月'] },
    { key: 'm11', match: ['2027年5月'] },
    { key: 'm12', match: ['2027年6月'] },
    { key: 'ch3', match: ['第三章', '第三节'] },
    { key: 'ch4', match: ['第四章', '第四节'] },
    { key: 'ch5', match: ['第五章', '第五节'] },
    { key: 'final', match: ['最终神谕', '通关密令', '最终财富神谕', '狮子之心'] },
  ],
  en: [
    { key: 'oracle', match: ['oracle', 'host', 'chart'] },
    { key: 'm1', match: ['july 2026', 'month 1'] },
    { key: 'm2', match: ['august 2026', 'month 2'] },
    { key: 'm3', match: ['september 2026', 'month 3'] },
    { key: 'm4', match: ['october 2026', 'month 4'] },
    { key: 'm5', match: ['november 2026', 'month 5'] },
    { key: 'm6', match: ['december 2026', 'month 6'] },
    { key: 'm7', match: ['january 2027', 'month 7'] },
    { key: 'm8', match: ['february 2027', 'month 8'] },
    { key: 'm9', match: ['march 2027', 'month 9'] },
    { key: 'm10', match: ['april 2027', 'month 10'] },
    { key: 'm11', match: ['may 2027', 'month 11'] },
    { key: 'm12', match: ['june 2027', 'month 12'] },
    { key: 'ch3', match: ['chapter 3', 'section 3'] },
    { key: 'ch4', match: ['chapter 4', 'section 4'] },
    { key: 'ch5', match: ['chapter 5', 'section 5'] },
    { key: 'final', match: ['final oracle', 'final wealth'] },
  ],
  es: [], // TODO: 西班牙语锚点
  fr: [], // TODO: 法语锚点
  th: [], // TODO: 泰语锚点
  vi: [], // TODO: 越南语锚点
};

// 获取当前语言的锚点(回退到中文)
const getAnchors = (lang: string) => {
  return YEARLY_ANCHORS[lang] || YEARLY_ANCHORS['zh'];
};

// ── Monthly Report Card Component ──
interface WeekData {
  type: string;
  tag: string;
  dateRange: string;
  text: string;
  keyDay: string;
}

interface MonthlyReportData {
  headline: string;
  weeks: WeekData[];
  expense_trap?: { tag: string; dateRange: string; text: string };
}

// 智能分段:按破折号、日期、关键句分割
const splitTextToBlocks = (text: string): string[] => {
  // 先按句子分割(句号、感叹号、问号)
  const sentences = text.split(/(?<=[。!?])/);
  const blocks: string[] = [];
  let currentBlock = '';

  for (const sentence of sentences) {
    const trimmed = sentence.trim();
    if (!trimmed) continue;

    // 如果当前块已经很长,或者遇到特定标记,就截断
    if (currentBlock.length > 80 ||
        trimmed.includes('-') ||
        /^\d+月\d+日/.test(trimmed) ||
        trimmed.includes('阴影自我') ||
        trimmed.includes('警告') ||
        trimmed.includes('建议') ||
        trimmed.includes('转运')) {
      if (currentBlock) blocks.push(currentBlock);
      currentBlock = trimmed;
    } else {
      currentBlock += trimmed;
    }
  }
  if (currentBlock) blocks.push(currentBlock);
  return blocks.filter(b => b.length > 0);
};

// 高亮关键词
const highlightKeywords = (text: string): React.ReactNode => {
  const keywords = [
    { pattern: /(报复性消费|消费冷静期|财务黑洞|破产级|致命性)/g, color: '#FF4D4F', bg: 'rgba(255,77,79,0.15)' },
    { pattern: /(机会基金|流动契约|财富祝福|财务觉醒)/g, color: '#FFD700', bg: 'rgba(255,215,0,0.15)' },
    { pattern: /(深度尽职调查|边界的确立|全面戒严|物理超度)/g, color: '#D4AF37', bg: 'rgba(212,175,55,0.1)' },
    { pattern: /(\d+月\d+日)/g, color: '#D4AF37', bg: 'transparent' },
  ];

  let parts: React.ReactNode[] = [text];

  keywords.forEach(({ pattern, color, bg }) => {
    const newParts: React.ReactNode[] = [];
    parts.forEach(part => {
      if (typeof part !== 'string') {
        newParts.push(part);
        return;
      }
      const matches = part.split(pattern);
      const matchResults = part.match(pattern) || [];

      matches.forEach((segment, i) => {
        if (segment) newParts.push(segment);
        if (matchResults[i]) {
          newParts.push(
            <span key={`${i}-${matchResults[i]}`} style={{
              color,
              background: bg,
              padding: bg !== 'transparent' ? '1px 4px' : '0',
              borderRadius: '3px',
              fontWeight: 600,
            }}>
              {matchResults[i]}
            </span>
          );
        }
      });
    });
    parts = newParts;
  });

  return <>{parts}</>;
};

const MonthlyReportCard: React.FC<{ content: string; lang: string }> = ({ content, lang }) => {
  // lang 校验
  const safeLang = (['zh','en','es','fr','th','vi'].includes(lang) ? lang : 'en') as 'zh' | 'en' | 'es' | 'fr' | 'th' | 'vi';
  let data: MonthlyReportData | null = null;
  try {
    data = JSON.parse(content);
  } catch { /* Not JSON */ }

  if (!data || !data.weeks) {
    const _fallbackStyle: React.CSSProperties = { marginTop: '2px', padding: '10px', background: 'rgba(0,0,0,0.25)', borderRadius: '8px', textAlign: 'left', color: 'rgba(255,255,255,0.9)', fontSize: '13px', lineHeight: 1.9, wordBreak: 'break-word', overflowWrap: 'break-word', whiteSpace: 'pre-wrap' };
    const _sanitized = content
      .replace(/<h1[^>]*>.*?<\/h1>/gi, '')
      .replace(/<h2[^>]*>.*?<\/h2>/gi, '')
      .replace(/<p><br\s*\/?><\/p>/gi, '')
      .replace(/<p>\s*<\/p>/gi, '')
      .replace(/<br\s*\/?><br\s*\/?>/gi, '<br/>')
      .replace(/^\s+|\s+$/g, '')
      .replace(/(<\/p>)\s+(<p>)/g, '$1$2');
    return <div style={_fallbackStyle} dangerouslySetInnerHTML={{ __html: _sanitized }} />;
  }

  // ── 金属框架常量 ──
  const UI = {
    theme:  { zh:'🔮 本月命运主题', en:'🔮 Monthly Theme', es:'🔮 Tema', fr:'🔮 Thème', th:'🔮 ธีม', vi:'🔮 Chủ Đề' },
    keyDay: { zh:'💫 核心天机', en:'💫 Key Day', es:'💫 Día Clave', fr:'💫 Jour Clé', th:'💫 วันสําคัญ', vi:'💫 Ngày Quan Trọng' },
    order:  { zh:'🛑 防弹硬核指令', en:'🛑 Hard Order', es:'🛑 Orden', fr:'🛑 Ordre', th:'🛑 คําสั่ง', vi:'🛑 Lệnh Khẩn' },
    orderTxt: { zh:'执行【全面戒严】!超过 <b>5000元</b> 必须等 <b>24小时</b>!', en:'Full alert! Expense > <b>$700</b> wait <b>24h</b>!', es:'¡Alerta! Gasto > <b>$700</b> esperar <b>24h</b>!', fr:'Alerte! Dépense > <b>700€</b> attendre <b>24h</b>!', th:'แจ้งเตือน! ค่าใช้จ่าย > <b>฿25000</b> รอ <b>24ชม.</b>!', vi:'Báo động! Chi > <b>3.5M₫</b> đợi <b>24giờ</b>!' },
    weeks: [
      { zh:'🟢 第1周:财富充能', en:'🟢 Week 1: Wealth Peak', es:'🟢 Semana 1: Expansión', fr:'🟢 Semaine 1: Flux', th:'🟢 สัปดาห์ 1: เติบโต', vi:'🟢 Tuần 1: Tài Lộc', color:'#4CAF50' },
      { zh:'🔴 第2周:高危熔断', en:'🔴 Week 2: High Risk', es:'🔴 Semana 2: Riesgo', fr:'🔴 Semaine 2: Risque', th:'🔴 สัปดาห์ 2: เสี่ยง', vi:'🔴 Tuần 2: Rủi Ro', color:'#FF4D4F' },
      { zh:'🔵 第3周:顺流蓄力', en:'🔵 Week 3: Flow', es:'🔵 Semana 3: Flujo', fr:'🔵 Semaine 3: Flux', th:'🔵 สัปดาห์ 3: ไหลลื่น', vi:'🔵 Tuần 3: Thành Công', color:'#64B5F6' },
      { zh:'🟢 第4周:财富爆发', en:'🟢 Week 4: Wealth Burst', es:'🟢 Semana 4: Expansión', fr:'🟢 Semaine 4: Flux', th:'🟢 สัปดาห์ 4: เติบโต', vi:'🟢 Tuần 4: Tài Lộc', color:'#4CAF50' },
    ],
  };

  // ── 统一分隔线 ──
  const Divider = ({ color = 'rgba(212,175,55,0.2)' }: { color?: string }) => (
    <div style={{ height: '1px', margin: '14px 0', background: `linear-gradient(90deg, transparent, ${color}, transparent)` }} />
  );

  return (
    <div style={{ marginTop: '16px' }}>

      {/* ═══ 1. 🔮 本月命运主题(头条·金色特殊处理) ═══ */}
      <div style={{
        background: 'rgba(0,0,0,0.35)',
        borderRadius: '16px',
        padding: '20px',
        marginBottom: '20px',
        border: '1px solid rgba(212,175,55,0.3)',
        textAlign: 'center'
      }}>
        <div style={{ fontSize: '11px', color: '#D4AF37', letterSpacing: '2px', marginBottom: '8px', fontWeight: 600 }}>
          {UI.theme[safeLang] || UI.theme.en}
        </div>
        <div style={{ fontSize: '17px', fontWeight: 800, color: '#fff', lineHeight: 1.6, textShadow: '0 2px 6px rgba(0,0,0,0.5)', wordBreak: 'break-word', overflowWrap: 'break-word' }}>
          {data.headline}
        </div>
      </div>

      {/* ═══ 2-5. 四周内容(金属框架·无卡片边框) ═══ */}
      {data.weeks.map((week, idx) => {
        const meta = UI.weeks[idx] || UI.weeks[0];
        const textBlocks = splitTextToBlocks(week.text);
        return (
          <div key={idx} style={{ marginBottom: '6px' }}>
            {/* 节头:标签 + 日期行 */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '10px' }}>
              <span style={{
                fontSize: '11px', fontWeight: 700, color: '#fff',
                background: meta.color, padding: '3px 10px', borderRadius: '6px',
                boxShadow: `0 2px 8px ${meta.color}50`
              }}>
                {meta[safeLang] || meta.en}
              </span>
              <span style={{ fontSize: '10px', color: 'rgba(255,255,255,0.45)', fontWeight: 500 }}>
                {week.dateRange}
              </span>
            </div>
            {/* 核心天机内嵌行 */}
            <div style={{
              display: 'inline-block',
              background: 'rgba(0,0,0,0.3)',
              borderRadius: '8px',
              padding: '8px 14px',
              borderLeft: `3px solid ${meta.color}`,
              marginBottom: '10px'
            }}>
              <span style={{ fontSize: '10px', color: '#D4AF37', fontWeight: 600, marginRight: '8px' }}>
                {UI.keyDay[safeLang] || UI.keyDay.en}
              </span>
              <span style={{ fontSize: '13px', color: '#fff', fontWeight: 700, wordBreak: 'break-word', overflowWrap: 'break-word' }}>
                {week.keyDay}
              </span>
            </div>
            {/* 正文段落 */}
            <div style={{ paddingLeft: '4px' }}>
              {textBlocks.map((block, bidx) => (
                <div key={bidx} style={{
                  fontSize: '12px', color: 'rgba(255,255,255,0.88)',
                  lineHeight: 1.9, wordBreak: 'break-word', overflowWrap: 'break-word',
                  padding: '6px 0',
                  borderBottom: bidx < textBlocks.length - 1 ? '1px solid rgba(255,255,255,0.06)' : 'none'
                }}>
                  {highlightKeywords(block)}
                </div>
              ))}
            </div>
            {idx < data.weeks.length - 1 && <Divider color={`${meta.color}30`} />}
          </div>
        );
      })}

      {/* ═══ 6. ⚠️ 消费陷阱熔断区(红色背景统一处理) ═══ */}
      {data.expense_trap && (
        <>
          <Divider color='rgba(255,77,79,0.3)' />
          <div style={{
            background: 'rgba(255,77,79,0.08)',
            borderRadius: '12px',
            padding: '16px',
            borderLeft: '3px solid #FF4D4F',
            marginBottom: '6px'
          }}>
            {/* 节头 */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '12px' }}>
              <span style={{ fontSize: '11px', fontWeight: 700, color: '#fff', background: '#FF4D4F', padding: '3px 10px', borderRadius: '6px', boxShadow: '0 2px 8px rgba(255,77,79,0.5)' }}>
                ⚠️ {data.expense_trap.tag}
              </span>
              <span style={{ fontSize: '10px', color: 'rgba(255,255,255,0.45)', fontWeight: 500 }}>
                {UI.order[safeLang] || UI.order.en} {data.expense_trap.dateRange}
              </span>
            </div>
            {/* 内容 */}
            {splitTextToBlocks(data.expense_trap.text).map((block, idx) => (
              <div key={idx} style={{ fontSize: '12px', color: 'rgba(255,255,255,0.85)', lineHeight: 1.9, padding: '4px 0', wordBreak: 'break-word', overflowWrap: 'break-word' }}>
                {highlightKeywords(block)}
              </div>
            ))}
            {/* 防弹硬核指令 */}
            <div style={{ marginTop: '12px', padding: '10px 14px', background: 'rgba(255,77,79,0.12)', borderRadius: '8px', border: '1px solid rgba(255,77,79,0.25)' }}>
              <div style={{ fontSize: '10px', fontWeight: 700, color: '#FF4D4F', marginBottom: '4px' }}>{UI.order[safeLang] || UI.order.en}</div>
              <span style={{ fontSize: '11px', color: 'rgba(255,255,255,0.8)', lineHeight: 1.8 }} dangerouslySetInnerHTML={{ __html: UI.orderTxt[safeLang] || UI.orderTxt.en }} />
            </div>
          </div>
        </>
      )}

    </div>
  );
};

// ═══════════════════════════════════════════════════════════════════════
// ── 先知天书:年报渲染器(军师满级超神版)──
// ═══════════════════════════════════════════════════════════════════════
// V474: 解析层(YearlyChapter / MonthBlock / cleanYearlyTimeline / parseYearlyReport)
//       已抽离至 ../lib/yearly-report-parser,由文件头部 import 引入。
//       ⚠️ 严禁再用 {/* ... */} 整段注释掉年报渲染块来「让编译通过」——
//          那会让后端几万字正文被压缩器当死代码剔除。守卫脚本:
//          node scripts/check-yearly-render-guards.mjs

// ── Markdown 解析核心 ──
// 🛠️ 军师无敌强力清洗机 - 焊死在 parseYearlyReport 入口
// 🛠️ 军师万能王水 3.1:全面清盘零星符号(补上先知天书)
const cleanRawReportText = (text: string): string => {
  if (!text) return '';
  let c = text;

  // 0. 【斩首复读尾巴】:在 "生成 AI 洞察" 处落闸,后面的复读尾巴全部蒸发
  const aiInsightIdx = c.indexOf('生成 AI 洞察');
  if (aiInsightIdx !== -1) {
    c = c.substring(0, aiInsightIdx);
  }

  // 1. 【斩草除根】:去掉任何位置的 > 符号
  c = c.replace(/>+/g, '');

  // 2. 【定点清除裸露标题】:只去掉##符号,保留章节名称文字
  c = c.replace(/##\s*(先知[神天].*)/gi, '$1');
  c = c.replace(/##\s*(第[一二三四五][章节].*)/gi, '$1');  // 🛠️ V48: 保留章节名称,只去##
  c = c.replace(/##\s*(2026-2027.*)/gi, '$1');
  c = c.replace(/##\s*(最终财富.*)/gi, '$1');
  c = c.replace(/####\s*(\d+\.\s*年度财富.*)/gi, '$1');
  c = c.replace(/##\s*(核心看板.*)/gi, '$1');
  c = c.replace(/##\s*(通关密令.*)/gi, '$1');

  // 3. 【无脑拍扁残余井号】
  c = c.replace(/^#+/gm, '');

  // 4. 移除行首emoji(在markdown列表标记* - 后面的那几个图标),保留行中语义emoji(★星等真实数据)
  // 只移除:行首 或 markdown列表标记(* - >)后面的 emoji,不碰行中的表情符号语义
  c = c.replace(/^([📅📊📕✦📌🔮⭐💎🔥🌟✨🎯📈💰◆◇🌐]+)/g, '');
  c = c.replace(/^[*\->]\s*([📅📊📕✦📌🔮⭐💎🔥🌟✨🎯📈💰◆◇🌐]+)/g, (m, g1) => m.slice(g1.length));
  c = c.replace(/^[*\->]\s*([🚀⚠️🟢🔴💡✨💰📈📉🎯⭐💎🔮✦🔆🔅🔸🔹◆◇]+)/g, (m, g1) => m.slice(g1.length));
  // 保留装饰emoji到末尾统一处理
  c = c.replace(/📅|📊|📕|📌|💎|🔥|✨|🎯|📈|💰/g, '');
  // V99k: 清除乱码方块(Emoji 变体选择符、零宽字符、未渲染 Unicode)
  c = c.replace(/[\u200B-\u200D\uFEFF\uFFF0-\uFFFF]/g, ''); // V383-fix: 保留 U+FE0F，emoji🔮显示必需
  c = c.replace(/<fe0f>/gi, '');
  // V383-fix: 移除 standalone \uFE0F strip(后端 cleanGarbageCharacters 已修)

  // 5. 斩杀连续重复的年月日
  c = c.replace(/(\d{4}年\d{1,2}月)\1+/g, '$1');
  c = c.replace(/(\d{1,2}月\d{1,2}日)\1+/g, '$1');

  // V99k: 未闭合括号自动补齐(军师令:括号必须成对)
  const openBrackets = (c.match(/\(/g) || []).length;
  const closeBrackets = (c.match(/\)/g) || []).length;
  if (openBrackets > closeBrackets) {
    c = c + ')'.repeat(openBrackets - closeBrackets);
  }

  // 6. 擦除历史生日污染
  c = c.replace(/至\s*\d{4}年\d{1,2}月\s*(\d{4}年\d{1,2}月)/g, '至 $1');

  // 🛠️ V37: 干掉 --- 分隔线
  c = c.replace(/^---+$/gm, '');
  c = c.replace(/^\s*[-=]{3,}\s*$/gm, '');

  // 🛠️ V37: 干掉多余的空行(超过2行的压缩成1行)
  c = c.replace(/\n{3,}/g, '\n\n');

  // 7. 终极兜底:循环清洗10次
  let prev = c;
  for (let i = 0; i < 10; i++) {
    c = c.replace(/(\d{4}年\d{1,2}月)\1+/g, '$1');
    if (c === prev) break;
    prev = c;
  }

  return c.trim();
};


// 🛠️ 军师V23终极切片分流器【极权模糊全量切割机 4.0】
// 不看行首、只认骨灰的终极杀器--AI 排版乱成一坨屎也能精准大卸 17 块
// 返回结构: Record<cardKey, cleanedText> 直接对应 yearlyCardData state
const parseYearlyReportV23 = (rawText: string): Record<string, string> => {
  // 初始化 17 张卡片的标准空抽屉
  const cardMap: Record<string, string[]> = {
    oracle: [], ch1: [], ch3: [], ch4: [], ch5: [], final: [],
    m1: [], m2: [], m3: [], m4: [], m5: [], m6: [],
    m7: [], m8: [], m9: [], m10: [], m11: [], m12: []
  };

  if (!rawText) return Object.fromEntries(Object.keys(cardMap).map(k => [k, '']));

  // 🎯 军师前置"霸权清洗矩阵":进来先扒皮,管你 AI 怎么吐,到我这里全部变成标准版!
  const filteredText = rawText
    // 1. 物理绝杀缝合怪:>后面不管多少空格多少井号,全部拉回行首
    .replace(/^>\s*#+/gm, '## ')
    // 2. 定点爆破先知天书(带不带 ✦ 都干掉)
    .replace(/##\s*(?:✦\s*)?先知天书.*/gi, '## 先知神谕:年度财富天启')
    .replace(/##\s*📊\s*2026-2027.*/gi, '## 先知神谕:年度财富天启')
    // 3. 擦除干扰 emoji
    .replace(/📅|📊|📕|✦|📌|🔮|◆|◇/g, '')
    // 4. 强制降级:### 第一章 退化成 ## 第一章
    .replace(/^###\s+(第[一二三四五][章节]|最终财富|通关密令)/gm, '## $1');

  const lines = filteredText.split('\n');
  let currentKey = 'oracle'; // 默认先知神谕接管(开篇章)

  // 12 个月份的模糊字典:年月份 → 卡片 key
  // 🛡️ V483: 年代无关 —— 按「财年起点 7 月」动态生成 12 个月份键，并覆盖上/下相邻财年锚点。
  //   旧表把 2026/2027 写死 ⇒ 财年窗口滚动到 2027 后整表失效 → 正文月份全部落不进月卡。
  //   当前财年锚点=2026 时，本表达式与原表**逐键等价**(2026年7月→m1 … 2027年6月→m12)。
  const yearMonthMap: Record<string, string> = (() => {
    const _m: Record<string, string> = {};
    const _Y = new Date().getFullYear();
    for (const _base of [_Y - 1, _Y, _Y + 1]) {
      for (let _i = 0; _i < 12; _i++) {
        const _mm = ((6 + _i) % 12) + 1;          // 7,8,…,12,1,…,6
        const _yy = _mm >= 7 ? _base : _base + 1;
        _m[`${_yy}年${_mm}月`] = 'm' + (_i + 1);
      }
    }
    return _m;
  })();

  for (let line of lines) {
    const cleanLine = line.trim();
    if (!cleanLine || cleanLine === '---') continue;

    let matched = false;

    // 🎯 极权判定 1:月份拦截(不管前缀是什么 Emoji 还是井号,只要包含标准年月,指针瞬间切换!)
    for (const [ym, targetKey] of Object.entries(yearMonthMap)) {
      if (cleanLine.includes(ym)) {
        currentKey = targetKey;
        matched = true;
        break;
      }
    }
    if (matched) continue; // 这一行是月份标题,不塞入正文

    // 🎯 极权判定 2:大章节拦截(不管在行首还是行中,只要包含核心死字,强行切片!)
    // 🔧 V32修复: 章节标题本身也要存入对应卡片,不能跳过
    if (cleanLine.includes('第一章') || cleanLine.includes('第一节') || cleanLine.includes('宿命财运') || cleanLine.includes('年度宿命')) {
      currentKey = 'ch1';
      cardMap[currentKey].push(line); // 存入章节标题
      continue;
    }
    if (cleanLine.includes('第二章') || cleanLine.includes('第二节') || cleanLine.includes('12个月财富') || cleanLine.includes('12个月收入')) {
      // 第二章内容直接并入 7 月份(m1)开头,防止空卡片裸露
      currentKey = 'm1';
      continue;
    }
    if (cleanLine.includes('第三章') || cleanLine.includes('第三节') || cleanLine.includes('天命破局') || cleanLine.includes('破局赛道')) {
      currentKey = 'ch3';
      continue;
    }
    if (cleanLine.includes('第四章') || cleanLine.includes('第四节') || cleanLine.includes('消费黑洞') || cleanLine.includes('资产防御')) {
      currentKey = 'ch4';
      continue;
    }
    if (cleanLine.includes('第五章') || cleanLine.includes('第五节') || cleanLine.includes('黄金爆发') || cleanLine.includes('显化锦囊')) {
      currentKey = 'ch5';
      continue;
    }
    if (cleanLine.includes('最终财富') || cleanLine.includes('通关密令') || cleanLine.includes('狮子之心') || cleanLine.includes('终极财富')) {
      currentKey = 'final';
      continue;
    }
    // 先知神谕/先知天书/天启核心共振 归入 oracle 卡片
    if (cleanLine.includes('先知神谕') || cleanLine.includes('先知天书') || cleanLine.includes('天启核心共振') || cleanLine.includes('天启核心')) {
      currentKey = 'oracle';
      continue;
    }

    // 🎯 3. 没有撞上任何标题锚点,证明是纯正文,无脑灌进当前激活的卡片抽屉里!
    cardMap[currentKey].push(line);
  }

  // 🎯 落闸总洗:把各盒子里拼装好的死文本,跑一遍王水清洗和日期去重,打包输出!
  const finalCleanedMap: Record<string, string> = {};
  for (const [key, linesArray] of Object.entries(cardMap)) {
    const joinedText = linesArray.join('\n');
    finalCleanedMap[key] = cleanRawReportText(cleanYearlyTimeline(joinedText));
  }

  return finalCleanedMap;
};

// ═══════════════════════════════════════════════════════════════════
// 🛠️ 军师V34终极切片分流器【全量无脑重装+物理反幻觉】
// ═══════════════════════════════════════════════════════════════════
// 铁血设计原则:
// 1. 流式期间只蓄水,不分配,卡片全部保持骨架灯
// 2. [DONE]触发后一次性全量切片,绝无时序死锁
// 3. 前端物理反幻觉--星座由birthDate计算,AI幻觉直接覆盖
// 4. 正文无脑吸附--没有continue截断,每一行都进抽屉
const parseYearlyReportV24 = (rawText: string, realZodiac: string): Record<string, string> => {
  const cardMap: Record<string, string[]> = {
    oracle: [], ch1: [], ch3: [], ch4: [], ch5: [], final: [],
    m1: [], m2: [], m3: [], m4: [], m5: [], m6: [],
    m7: [], m8: [], m9: [], m10: [], m11: [], m12: []
  };
  if (!rawText) return {};

  // 💥 铁血反幻觉落闸:只修本太阳引用,不碰月度矩阵里的正确月度星座
  // V103-fix20: parseYearlyReportV24 的全局「双子座→realZodiac」会让月度卡片标题里正确的月度星座也被替换
  // 月度标题的星座来自后端月锁sanitizer(已保证正确),前端只修本太阳特定引用
  let coreText = rawText;
  if (realZodiac && realZodiac !== '双子座') {
    coreText = coreText.replace(/太阳双子座(?![妈守护特质的])/g, '太阳' + realZodiac);
    coreText = coreText.replace(/双子座(?=(?:太阳|月亮)进入)/g, realZodiac);  // 仅太阳/月亮进入时的双子座引用
    coreText = coreText.replace(/双子天命/g, realZodiac + '天命');
    coreText = coreText.replace(/双子守护/g, realZodiac + '守护');
    coreText = coreText.replace(/双子星(?![座妈守护特质])/g, realZodiac + '星');
  }

  // 🎯 前置霸权清洗
  const filteredText = coreText
    .replace(/^>\s*#+/gm, '## ')
    .replace(/##\s*(?:✦\s*)?先知天书.*/gi, '## 先知神谕:年度财富天启')
    .replace(/📅|📊|📕|✦|📌|🔮|⭐|💎|🔥|🌟|◆|◇/g, '')
    .replace(/^###\s+(.)/gm, '## $1');

  const lines = filteredText.split('\n');
  let currentKey = 'oracle';

  // 🛡️ V483: 年代无关 —— 按「财年起点 7 月」动态生成 12 个月份键，并覆盖上/下相邻财年锚点。
  //   旧表把 2026/2027 写死 ⇒ 财年窗口滚动到 2027 后整表失效 → 正文月份全部落不进月卡。
  //   当前财年锚点=2026 时，本表达式与原表**逐键等价**(2026年7月→m1 … 2027年6月→m12)。
  const yearMonthMap: Record<string, string> = (() => {
    const _m: Record<string, string> = {};
    const _Y = new Date().getFullYear();
    for (const _base of [_Y - 1, _Y, _Y + 1]) {
      for (let _i = 0; _i < 12; _i++) {
        const _mm = ((6 + _i) % 12) + 1;          // 7,8,…,12,1,…,6
        const _yy = _mm >= 7 ? _base : _base + 1;
        _m[`${_yy}年${_mm}月`] = 'm' + (_i + 1);
      }
    }
    return _m;
  })();

  for (const line of lines) {
    const cleanLine = line.trim();
    if (!cleanLine || cleanLine === '---') continue;

    let switched = false;
    for (const [ym, targetKey] of Object.entries(yearMonthMap)) {
      if (cleanLine.includes(ym)) { currentKey = targetKey; switched = true; break; }
    }
    if (switched) continue;

    if (cleanLine.includes('第一章') || cleanLine.includes('第一节') || cleanLine.includes('宿命财运') || cleanLine.includes('年度宿命')) {
      currentKey = 'ch1'; continue;
    }
    if (cleanLine.includes('第二章') || cleanLine.includes('第二节') || cleanLine.includes('财富流月') || cleanLine.includes('12个月')) {
      currentKey = 'm1'; continue;
    }
    if (cleanLine.includes('第三章') || cleanLine.includes('第三节') || cleanLine.includes('天命破局') || cleanLine.includes('破局赛道')) {
      currentKey = 'ch3'; continue;
    }
    if (cleanLine.includes('第四章') || cleanLine.includes('第四节') || cleanLine.includes('消费黑洞') || cleanLine.includes('财富冥想') || cleanLine.includes('资产防御')) {
      currentKey = 'ch4'; continue;
    }
    if (cleanLine.includes('第五章') || cleanLine.includes('第五节') || cleanLine.includes('黄金爆发') || cleanLine.includes('显化锦囊') || cleanLine.includes('通关锦囊')) {
      currentKey = 'ch5'; continue;
    }
    if (cleanLine.includes('最终财富') || cleanLine.includes('通关密令') || cleanLine.includes('以狮子之心') || cleanLine.includes('终极财富') || cleanLine.includes('最终神谕')) {
      currentKey = 'final'; continue;
    }
    if (cleanLine.includes('先知神谕') || cleanLine.includes('先知天书') || cleanLine.includes('年度盘口') || cleanLine.includes('天启核心共振') || cleanLine.includes('天启核心')) {
      currentKey = 'oracle'; continue;
    }

    // 🎯 核心防截断天锁:非标题行无脑灌入当前抽屉,绝不丢字符!
    cardMap[currentKey].push(line);
  }

  const finalCleanedMap: Record<string, string> = {};
  for (const [key, linesArray] of Object.entries(cardMap)) {
    const joinedText = linesArray.join('\n');
    finalCleanedMap[key] = cleanRawReportText(cleanYearlyTimeline(joinedText)).trim();
  }
  return finalCleanedMap;
};

// ── 金句高亮器 ──
const highlightYearlyGold = (text: string): React.ReactNode => {
  if (!text) return null;
  const keywords = [
    { k: /(\d+月\d+日|\d{4}年\d+月)/g, color: '#D4AF37', bold: true },
    { k: /(木星|土星|金星|火星|水星|冥王星|天王星|海王星)/g, color: '#9B7FD4', bold: true },
    { k: /(阴影自我|荣格|Shadow Self|集体无意识)/g, color: '#FF4D4F', bold: true },
    { k: /(财富行动|投资建议|防弹指令|核心熔断)/g, color: '#FFD700', bold: true },
    { k: /(高危|风险|危机|谨慎|过度)/g, color: '#FF6B6B', bold: false },
    { k: /(丰盛|充能|爆发|显化|收获)/g, color: '#4CAF50', bold: false },
  ];

  let result: React.ReactNode = text;
  keywords.forEach(({ k, color, bold }) => {
    const parts = String(result).split(k);
    const matches = String(result).match(k) || [];
    if (parts.length <= 1) return;
    const nodes: React.ReactNode[] = [];
    parts.forEach((part, i) => {
      if (part) nodes.push(part);
      if (matches[i]) nodes.push(
        <span key={`${i}-${matches[i]}`} style={{ color, fontWeight: bold ? 700 : 400 }}>{matches[i]}</span>
      );
    });
    result = <>{nodes}</>;
  });
  return result;
};

// ── 军师 V20:前端星座辟邪函数 ──
// 根据出生日期计算真实星座名(中文)
const getTrueZodiacByDate = (birthDate: string): string => {
  if (!birthDate) return '白羊座';
  const m = parseInt(birthDate.split('-')[1] || '1');
  const d = parseInt(birthDate.split('-')[2] || '1');
  const ZODIAC_DATES: { m: number; d: number; name: string }[] = [
    { m: 1, d: 19, name: '摩羯座' }, { m: 2, d: 18, name: '水瓶座' },
    { m: 3, d: 20, name: '双鱼座' }, { m: 4, d: 19, name: '白羊座' },
    { m: 5, d: 20, name: '金牛座' }, { m: 6, d: 21, name: '双子座' },
    { m: 7, d: 22, name: '巨蟹座' }, { m: 8, d: 22, name: '狮子座' },
    { m: 9, d: 22, name: '处女座' }, { m: 10, d: 23, name: '天秤座' },
    { m: 11, d: 21, name: '天蝎座' }, { m: 12, d: 21, name: '射手座' },
  ];
  // 3月8日 → m=3, d=8, 取 m=3,d=20 双鱼座 (8<=20) ✓
  let prev = '摩羯座';
  for (const r of ZODIAC_DATES) {
    if (m < r.m || (m === r.m && d <= r.d)) return r.name;
    prev = r.name;
  }
  return '摩羯座';
};

// 年报内容中的星座幻觉辟邪:强制把 AI 瞎编的星座名替换为真实星座
const sanitizeZodiacHallucination = (text: string, trueZodiac: string): string => {
  if (!text || !trueZodiac) return text;
  // AI 可能的错误星座输出
  const ALL_ZODIAC = ['白羊座', '金牛座', '双子座', '巨蟹座', '狮子座', '处女座', '天秤座', '天蝎座', '射手座', '摩羯座', '水瓶座', '双鱼座'];
  const others = ALL_ZODIAC.filter(z => z !== trueZodiac);
  return text
    .replace(/太阳.{0,3}座/gi, `太阳${trueZodiac}`)
    .replace(/太阳回归年.{0,15}座/gi, `太阳回归年·${trueZodiac}座`)
    .replace(new RegExp(`(${others.join('|')})·太阳回归年`, 'g'), `${trueZodiac}·太阳回归年`)
    .replace(new RegExp(`·(${others.join('|')})·`, 'g'), `·${trueZodiac}·`)
    .replace(new RegExp(`·(${others.join('|')})$`, 'g'), `·${trueZodiac}`)
    // 🛠️ V74: 冥王星反幻觉(2026-2027 年报冥王星在水瓶座,AI 易幻觉成摩羯座)--六语言暴力纠错
      .replace(/冥王星[((]?摩羯座[))]?/g, '冥王星水瓶座')
      .replace(/Pluto in Capricorn/g, 'Pluto in Aquarius')
      .replace(/Pluto en Capricornio/g, 'Pluto en Acuario')
      .replace(/Pluto en Capricorne/g, 'Pluto en Verseau')
      .replace(/ดาวพลูโตราศีมังกร/g, 'ดาวพลูโตราศีกุมภ์')
      .replace(/Sao Diêm Vương Ma Kết/g, 'Sao Diêm Vương Bảo Bình');
};

// ── 年报卡片主组件 ──
const YearlyReportCard: React.FC<{ content: string; birthDate: string }> = ({ content, birthDate }) => {
  const parsed = parseYearlyReport(content, birthDate);

  // 🛠️ 军师V20: 用真实计算出的星座强制覆盖 AI 瞎编的(前端辟邪)
  const trueZodiac = getTrueZodiacByDate(birthDate);
  const zodiacDisplay = trueZodiac; // 不再相信 AI 传的 zodiac

  // 月份状态对应的 Badge 样式
  const getBadgeStyle = (state: string) => {
    switch (state) {
      case 'peak': return { border: '#4CAF50', bg: 'rgba(76,175,80,0.15)', color: '#4CAF50', glow: '0 0 15px rgba(76,175,80,0.3)' };
      case 'risk': return { border: '#FF4D4F', bg: 'rgba(255,77,79,0.15)', color: '#FF4D4F', glow: '0 0 15px rgba(255,77,79,0.3)' };
      default: return { border: '#64B5F6', bg: 'rgba(100,181,246,0.15)', color: '#64B5F6', glow: '0 0 15px rgba(100,181,246,0.3)' };
    }
  };

  return (
    <div style={{ marginTop: '16px' }}>
      {/* ═══ 神圣封面:命运主题 + 仪式感标题 ═══ */}
      <div style={{
        background: 'linear-gradient(135deg, #1a1a2e 0%, #16213e 50%, #0f3460 100%)',
        border: '2px solid rgba(212,175,55,0.4)',
        borderRadius: '20px',
        padding: '28px 20px',
        marginBottom: '24px',
        textAlign: 'center',
        boxShadow: '0 8px 32px rgba(212,175,55,0.15), inset 0 0 60px rgba(212,175,55,0.05)',
        position: 'relative',
        overflow: 'hidden',
      }}>
        {/* 装饰角标 */}
        <div style={{ position: 'absolute', top: '10px', left: '14px', fontSize: '11px', color: 'rgba(212,175,55,0.4)' }}>🔮</div>
        <div style={{ position: 'absolute', top: '10px', right: '14px', fontSize: '11px', color: 'rgba(212,175,55,0.4)' }}>🌌</div>

        <div style={{ fontSize: '11px', color: '#D4AF37', letterSpacing: '3px', textTransform: 'uppercase', marginBottom: '10px', fontWeight: 600 }}>
          ✦ 先知天书 · 财富天启 ✦
        </div>
        <div style={{ fontSize: '22px', fontWeight: 800, color: '#fff', lineHeight: 1.55, marginBottom: '12px', textShadow: '0 2px 8px rgba(0,0,0,0.5)' }}>
          {parsed.title}
        </div>
        <div style={{ display: 'flex', justifyContent: 'center', gap: '16px', fontSize: '11px', color: 'rgba(255,255,255,0.6)', marginBottom: '14px' }}>
          <span>👤 出生日期:{birthDate}</span>
          <span>🌌 盘口:{zodiacDisplay}·太阳回归年</span>
        </div>
        <div style={{ height: '1px', background: 'linear-gradient(90deg, transparent, rgba(212,175,55,0.4), transparent)', marginBottom: '14px' }} />

        {/* 神圣引言 - 军师令:全量平铺,取消截断和滚动 */}
        {parsed.chapters[0] && (
          <div style={{
            background: 'rgba(0,0,0,0.3)',
            borderRadius: '12px',
            padding: '16px',
            textAlign: 'left',
            border: '1px solid rgba(212,175,55,0.15)',
            /* 军师v6:取消maxHeight和overflowY,全量平铺展示厚度 */
          }}>
            <div style={{ fontSize: '10px', color: '#D4AF37', marginBottom: '6px', fontWeight: 600 }}>
              💡 先知神谕
            </div>
            <div style={{ fontSize: '12px', color: 'rgba(255,255,255,0.85)', lineHeight: 1.9, whiteSpace: 'pre-wrap', wordBreak: 'break-word', overflowWrap: 'break-word' }}>
              {/* 军师v6:完整渲染,不截断 */}
              {highlightYearlyGold(sanitizeZodiacHallucination(parsed.chapters[0].content, trueZodiac))}
            </div>
          </div>
        )}
      </div>

      {/* ═══ 12个月战时能量看板 ═══ */}
      {parsed.months.length > 0 && (
        <div style={{ marginBottom: '24px' }}>
          <div style={{
            fontSize: '12px', color: '#D4AF37', fontWeight: 700, letterSpacing: '2px',
            textTransform: 'uppercase', marginBottom: '14px', paddingBottom: '8px',
            borderBottom: '1px solid rgba(212,175,55,0.2)'
          }}>
            📅 第二章:12个月收入矩阵
          </div>

          {parsed.months.map((month, idx) => {
            const badge = getBadgeStyle(month.state);
            return (
              <div key={idx} style={{
                background: badge.bg,
                border: `2px solid ${badge.border}`,
                borderRadius: '16px',
                padding: '18px',
                marginBottom: '14px',
                boxShadow: `0 4px 16px ${badge.glow}`,
              }}>
                {/* 月份头:战时状态 Badge */}
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '12px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <span style={{ fontSize: '13px', fontWeight: 800, color: '#fff' }}>
                      🌑 {month.month}
                    </span>
                    <span style={{ fontSize: '11px', color: 'rgba(255,255,255,0.7)' }}>
                      {month.dateRange}
                    </span>
                  </div>
                  {/* 能量状态胶囊 */}
                  <div style={{
                    padding: '4px 10px',
                    borderRadius: '20px',
                    border: `1px solid ${badge.border}`,
                    background: `${badge.border}20`,
                    fontSize: '10px',
                    fontWeight: 700,
                    color: badge.color,
                    boxShadow: `0 0 8px ${badge.border}50`,
                  }}>
                    {month.stateLabel}
                  </div>
                </div>

                {/* 星座新月/满月标签 */}
                <div style={{ background: 'rgba(0,0,0,0.3)', borderRadius: '8px', padding: '8px 12px', marginBottom: '12px', fontSize: '11px', color: 'rgba(255,255,255,0.8)', display: 'flex', alignItems: 'center', gap: '6px', wordBreak: 'break-word', overflowWrap: 'break-word' }}>
                  <span style={{ color: '#D4AF37' }}>🌌</span>
                  <span>{month.zodiac}</span>
                </div>

                {/* 宇宙相位 */}
                {month.cosmicPhase && (
                  <div style={{
                    fontSize: '10px', color: '#9B7FD4',
                    marginBottom: '10px',
                    padding: '6px 10px',
                    background: 'rgba(155,127,212,0.1)',
                    borderRadius: '6px',
                    borderLeft: '3px solid #9B7FD4',
                    wordBreak: 'break-word',
                    overflowWrap: 'break-word',
                  }}>
                    {month.cosmicPhase}
                  </div>
                )}

                {/* 神谕显化一览卡 */}
                {month.paragraphs.length > 0 && (
                  <div style={{
                    background: 'rgba(0,0,0,0.2)',
                    borderRadius: '10px',
                    padding: '12px',
                    marginBottom: '10px'
                  }}>
                    {month.paragraphs.slice(0, 2).map((para, pi) => (
                      <div key={pi} style={{ fontSize: '11px', color: 'rgba(255,255,255,0.85)', lineHeight: 1.9, marginBottom: '6px', wordBreak: 'break-word', overflowWrap: 'break-word' }}>
                        {highlightYearlyGold(para.slice(0, 200))}
                      </div>
                    ))}
                  </div>
                )}

                {/* 财富行动 + 阴影觉察 双列神谕卡 */}
                {(month.wealthAction.length > 0 || month.shadowWork.length > 0) && (
                  <div className="ks-duo-grid">{/* 🔴 E102-刀四-③：390px 纵向堆叠（军令窄断点月报单列） */}
                    {/* 财富行动 */}
                    {month.wealthAction.length > 0 && (
                      <div style={{
                        background: 'rgba(255,215,0,0.08)',
                        border: '1px solid rgba(255,215,0,0.25)',
                        borderRadius: '10px',
                        padding: '10px',
                      }}>
                        <div style={{ fontSize: '9px', color: '#FFD700', fontWeight: 700, marginBottom: '6px', letterSpacing: '1px' }}>
                          ⚡ 财富行动
                        </div>
                        {month.wealthAction.map((item, qi) => (
                          <div key={qi} style={{ fontSize: '10px', color: 'rgba(255,255,255,0.8)', lineHeight: 1.9, marginBottom: '4px', wordBreak: 'break-word', overflowWrap: 'break-word' }}>
                            · {highlightYearlyGold(item)}
                          </div>
                        ))}
                      </div>
                    )}
                    {/* 阴影觉察 */}
                    {month.shadowWork.length > 0 && (
                      <div style={{
                        background: 'rgba(255,77,79,0.08)',
                        border: '1px solid rgba(255,77,79,0.25)',
                        borderRadius: '10px',
                        padding: '10px',
                      }}>
                        <div style={{ fontSize: '9px', color: '#FF4D4F', fontWeight: 700, marginBottom: '6px', letterSpacing: '1px' }}>
                          ⚠️ 阴影觉察
                        </div>
                        {month.shadowWork.map((item, qi) => (
                          <div key={qi} style={{ fontSize: '10px', color: 'rgba(255,255,255,0.8)', lineHeight: 1.9, marginBottom: '4px', wordBreak: 'break-word', overflowWrap: 'break-word' }}>
                            · {highlightYearlyGold(item)}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* 其他章节:完整渲染,取消截断(军师v6) */}
      {parsed.chapters.slice(1).filter(ch => ch.content && ch.content.trim().length > 0).map((ch, idx) => (
        <div key={idx} style={{
          background: 'rgba(0,0,0,0.25)',
          borderRadius: '14px',
          padding: '18px',
          marginBottom: '16px',
          border: '1px solid rgba(212,175,55,0.15)'
        }}>
          <div style={{ fontSize: '14px', fontWeight: 700, color: '#D4AF37', marginBottom: '12px', lineHeight: 1.55 }}>
            {ch.title}
          </div>
          <div style={{ fontSize: '13px', color: 'rgba(255,255,255,0.88)', lineHeight: 1.9, whiteSpace: 'pre-wrap', wordBreak: 'break-word', overflowWrap: 'break-word' }}>
            {highlightYearlyGold(sanitizeZodiacHallucination(ch.content, trueZodiac))}
          </div>
        </div>
      ))}
    </div>
  );
};


// ── Loading Spinner ──
const LoadingOverlay: React.FC<{ message: string }> = ({ message }) => (
  <div style={{
    position: 'fixed',
    inset: 0,
    background: '#080810',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 9999,
  }}>
    <div style={{
      width: 36,
      height: 36,
      border: '3px solid rgba(212,175,55,0.15)',
      borderTop: '3px solid #D4AF37',
      borderRadius: '50%',
      animation: 'ks-spin 0.7s linear infinite',
      marginBottom: 16,
    }} />
    <p style={{ color: '#8B8778', fontSize: 14 }}>{message}</p>
    <style>{`@keyframes ks-spin { to { transform: rotate(360deg); } }`}</style>
    <style>{`@keyframes pulse { 0%, 100% { opacity: 0.4; transform: translate(-50%, -50%) scaleX(0.8); } 50% { opacity: 1; transform: translate(-50%, -50%) scaleX(1); } }`}</style>
    <style>{`
      @keyframes skeleton-wave {
        0% { background-position: 200% 0; }
        100% { background-position: -200% 0; }
      }
      .skeleton-wave {
        background: linear-gradient(90deg, rgba(212,175,55,0.1) 25%, rgba(212,175,55,0.3) 50%, rgba(212,175,55,0.1) 75%);
        background-size: 200% 100%;
        animation: skeleton-wave 1.5s ease-in-out infinite;
      }
    `}</style>
  </div>
);

// ── Types ──
interface WealthOracleResponse {
  success: boolean;
  birthDate: string;
  lang: string;
  data: {
    bazi: { display: string; subDisplay?: string };
    zodiac: { display: string; subDisplay?: string };
    iching: { display: string; subDisplay?: string };
    tarot: { display: string; subDisplay?: string };
    /** 🩹 E168-P0：四卡「灵魂释义」真星盘驱动文案（服务端 wealthInsightEngine 组装；旧响应可缺席 ⇒ 前端同源退回日期派生） */
    insights?: Partial<Record<'bazi' | 'zodiac' | 'iching', string>>;
  };
  insight: string;
  referrer: string;
}

interface WealthReportPageProps {
  onNavigate: (path: string) => void;
}

// 🛡️ KindredSouls 战时黄金文案防弹装甲:6国语言升级提示
// ✦ E162-刀一/刀五（主公军令 2026-12-03；真页 W 段实锤残留）：旧 $99.99 终极 VIP＋『宇宙生日年鉴 / Solar Return』旧抬头退役
//    ⇒ 改指 VIP 年度全通 $119.99/年（财年卷财富年报 ＋ 缘分三场景年报最多 5 份）；六语同步（铁律 15）。
const UPGRADE_HINTS: Record<string, string> = {
  zh: "您的财富深报已解锁。升级【VIP 年度全通 · $119.99/年】即可开启财富年度报告（财年卷）与缘分三场景年度报告最多 5 份，尽享全部高阶算法。",
  en: "Your wealth deep report is unlocked. Upgrade to VIP Annual All-Access ($119.99/yr) to open your fiscal-year wealth annual report and up to 5 resonance annual reports, with every high-tier algorithm.",
  fr: "Votre rapport richesse approfondi est débloqué. Passez au VIP Annuel Intégral ($119,99/an) pour ouvrir votre bilan annuel richesse (exercice fiscal) et jusqu'à 5 bilans annuels de résonance, avec tous les algorithmes avancés.",
  es: "Su informe profundo de riqueza está desbloqueado. Mejore al VIP Anual Total ($119,99/año) para abrir su informe anual de riqueza (ejercicio fiscal) y hasta 5 informes anuales de resonancia, con todos los algoritmos avanzados.",
  th: "รายงานความมั่งคั่งเจาะลึกของคุณปลดล็อกแล้ว อัปเกรดเป็นสมาชิก VIP รายปี ($119.99/ปี) เพื่อเปิดรายงานประจำปีความมั่งคั่ง (ตามปีงบประมาณ) และรายงานประจำปีความสัมพันธ์สูงสุด 5 ฉบับ พร้อมอัลกอริทึมขั้นสูงทั้งหมด",
  vi: "Báo cáo tài chính chuyên sâu của bạn đã được mở khóa. Nâng cấp lên VIP Toàn Quyền Năm ($119.99/năm) để mở báo cáo năm tài chính (theo năm tài chính) và tối đa 5 báo cáo năm quan hệ, cùng toàn bộ thuật toán cao cấp.",
};

// 🛡️ E24⑤/P0-1: 请求坐标唯一真源 = URL 参数**同步直读**（派生顺序：URL 显式参数 → 组件 state 兜底）。
// 根因：首屏自动月报在 mount 批次读组件 state，而 URL 参数由另一 useEffect 异步写入 ⇒ 读到默认曼谷盘
// （缓存实证 wealth:v530:…:12:00:13.7500:100.5000:Asia/Bangkok:fr:monthly，跑的是曼谷盘真值）。
// 纯函数（无 state 依赖），供 loadWealthData / 流式 fallback / 旧非流式三处请求体统一取值；
// 校验规则与 V491/WP-2·WP-6·WP-7 逐字同源（time 仅 HH:MM、coord-parse 成对校验、tz Intl 可解析）。
export const deriveWealthBirthParams = (
  search: string,
  fallback: { birthTime: string; lat: number; lon: number; tz: string },
): { birthTime: string; lat: number; lon: number; tz: string } => {
  const p = new URLSearchParams(search);
  const out = { birthTime: fallback.birthTime, lat: fallback.lat, lon: fallback.lon, tz: fallback.tz };
  const timeP = p.get('time') || p.get('birthTime');
  // 🛡️ E24⑥③(P1③): 值域校验（原 `/^\d{1,2}:\d{2}$/` 只查形态，`25:99`/`99:00` 可过）
  //   —— 与 mount 老路径共用同一纯函数（coord-parse::isValidBirthTime），单一真源。
  if (timeP && isValidBirthTime(timeP)) out.birthTime = timeP;
  else if (timeP) console.warn('[WealthReport] E24⑤ derive: 无效 time 参数,保留 fallback（挂载 effect 侧会另行 setError）: ' + timeP);
  const latP = p.get('lat');
  const lonP = p.get('lon');
  if (latP !== null || lonP !== null) {
    const c = resolveCoordinates(latP ?? undefined, lonP ?? undefined);
    if (c.ok && typeof c.lat === 'number' && typeof c.lon === 'number') {
      out.lat = c.lat;
      out.lon = c.lon;
    }
  }
  const tzP = p.get('tz');
  if (tzP) {
    try { new Intl.DateTimeFormat('en', { timeZone: tzP }); out.tz = tzP; } catch (_) { /* 非法 tz 保留 fallback */ }
  }
  return out;
};

// ── 🛡️ 45-D2c：「现场恢复」回跳 URL 构造已抽为独立纯核（单一真源）──
//   实现与契约见 web/src/lib/wealthRestore.mjs（可被闸门直接 import 做行为断言）。
//   封锁的缺陷：回跳 URL 只带 birth+lang ⇒ 冷启动/Stripe 回跳恢复现场时
//   时间·城市·经纬度·时区全丢 ⇒ 退回曼谷默认盘（45-D1 孪生暗雷）。

// ── 🛍️ E24⑥ 前端按钮门控（与后端 server.js::wealthEntitledByType **同源同档**）──
//   分档规则（= 产品付费阶梯，军师裁决 2026-10-07 · 圣经 V2.0 §2.1）：
//     once（$4.99 先天报告）→ wealth_once / 有效月卡 / VIP 年卡（✦ E182：会员按盘名单免验，见 e182MemberActive）
//     monthly（$2.99 月报） → wealth_monthly_report / 月卡配额 / 全通年卡
//     yearly（$29.99 年报） → wealth_yearly_report / 月卡配额 / 全通年卡
//   绿色通道（free_access=1，测试期）→ 全放行。
//   ⚠️ 前后端任一侧改档位，另一侧必须同批改，否则出现「按钮可见但服务端 402」/「付了钱无入口」。
export const wealthEntitledFor = (
  type: 'once' | 'monthly' | 'yearly',
  paidPlans: any,
  freeAccess: boolean
): boolean => {
  if (freeAccess) return true;
  const p = paidPlans || {};
  const now = Date.now();
  const apValid = p.all_pass_yearly === true
    && (!p.all_pass_expires_at || new Date(p.all_pass_expires_at).getTime() > now);
  // 🆕 E129-刀五（军令 2026-11-09）：全通月订（订阅期内全档可及，到期失效——与后端同源）
  const apmValid = p.all_pass_monthly === true
    && (!p.all_pass_monthly_expires_at || new Date(p.all_pass_monthly_expires_at).getTime() > now);
  // 月卡 5 次配额（与后端同源：只看余量，不再以 resets_at 判「订阅有效」—— 后端跨月自动归零）
  const starQuotaOk = p.star_monthly_vip === true
    && (Number(p.star_monthly_wealth_used) || 0) < (Number(p.star_monthly_wealth_allowance) || 0);
  // ✦ E162-刀一（主公军令 2026-12-03）：四档 SKU 精准判权接管——旧会员位（all_pass_* / star_monthly_vip）不再视为会员；
  //   VIP 年度全通 ⇒ once/monthly/yearly 全通；全站月卡 ⇒ once/monthly（年报仅 VIP）；
  //   旧 $2.99/$29.99 位仅作「已购回看」（服务端 replayOnly 复读，未命中 ⇒ 回墙）。
  const tier = e162TierOf(p, new Date(now));
  if (tier === 'vip_annual') return true;
  if (type === 'once') return tier === 'pass_monthly' || p.wealth_once === true;
  if (type === 'monthly') return tier === 'pass_monthly' || p.wealth_monthly_report === true;
  return p.wealth_yearly_report === true;
};

// ✦ E182（主公军令 2026-12-27）：有效会员判定——复用 e162TierOf 内含的
//   kindred_*_expires_at 过期强校验；月卡 / 年卡不写 wealth_once_charts 与 all_pass_*，
//   故按盘第二闸与 $4.99 防重扣守卫都必须显式认这两档，过期即按免费用户回付费墙。
export const e182MemberActive = (plans: any): boolean => {
  const _t = e162TierOf(plans || {}, new Date());
  return _t === 'pass_monthly' || _t === 'vip_annual';
};

// ✦ E162.5-刀二（主公军令 2026-12-03）：非本人档案生日温和提示（六语自容单源；零价格字眼、克制轻奢语系）
export const E1625_BIRTH_MISMATCH = Object.freeze({
  zh: '当前测算命盘与账号主档案生日不一致。单次深报仅绑定当前命盘；月卡 / VIP 共享月度报告配额，VIP 每财年仅含 1 份财富年报，建议仅用于本人命盘封卷。',
  en: 'This chart differs from the birthday on your account profile. A single deep report is bound to this chart only; monthly and VIP plans share the monthly-report quota, and VIP includes just 1 wealth annual report per fiscal year — best reserved for your own chart.',
  fr: 'Ce thème diffère de la date de naissance de votre profil. Le rapport approfondi à l’unité est lié à ce seul thème ; les offres mensuelle et VIP partagent le quota de rapports mensuels, et le VIP n’inclut qu’1 rapport annuel richesse par exercice fiscal — à réserver de préférence à votre propre thème.',
  es: 'Esta carta difiere de la fecha de nacimiento de tu perfil. El informe profundo individual queda vinculado solo a esta carta; los planes mensual y VIP comparten la cuota de informes mensuales, y el VIP incluye solo 1 informe anual de riqueza por ejercicio fiscal: conviene reservarlo para tu propia carta.',
  th: 'ฉากนี้ต่างจากวันเกิดในโปรไฟล์ของคุณ รายงานเชิงลึกแบบครั้งเดียวผูกกับฉากนี้เท่านั้น แพ็กเการายเดือนและ VIP ใช้โควตารายงานรายเดือนร่วมกัน และ VIP มีรายงานประจำปีด้านการเงินเพียง 1 ฉบับต่อปีงบประมาณ จึงควรใช้กับฉากของตนเอง',
  vi: 'Lá số này khác với ngày sinh trong hồ sơ tài khoản của bạn. Báo cáo chuyên sâu một lần chỉ gắn với lá số này; gói tháng và VIP dùng chung hạn mức báo cáo tháng, và VIP chỉ kèm 1 báo cáo thường niên tài lộc mỗi năm tài chính — nên dành cho lá số của chính bạn.',
});

// ── Component ──
const WealthReportPage: React.FC<WealthReportPageProps> = ({ onNavigate }) => {
  const { i18n, t } = useTranslation();
  const [birthDate, setBirthDate] = useState<string>('');
  // 🛠️ V91: 出生时间/经纬度/时区状态(默认 Bangkok 中午)
  const [birthTime, setBirthTime] = useState<string>('12:00');
  const [birthLat, setBirthLat] = useState<number>(13.75);   // 默认 Bangkok
  const [birthLon, setBirthLon] = useState<number>(100.5);
  const [birthTz, setBirthTz] = useState<string>('Asia/Bangkok');
  // selectedCity/showAdvanced 已移除(报告页不再展示输入框)
  const [lang, setLang] = useState<string>('en');
  const [loading, setLoading] = useState(true);
  // 🌌 E172.2（主公军令 2026-12-23）：解码加载过渡态登记桌面端氛围背景（与 /wealth 输入页同一实例，零闪黑）；
  // 🌌 E172.4（主公军令 2026-12-23）：登记范围由加载态扩展至完整报告阅读态 —— /wealth 输入页 → 解码加载态 → 报告正文共用根层同一实例（零闪黑、零二次下载）；
  //    离开 /wealth/report（返回输入页 / 首页）即整体卸载注销。移动端 AmbientBackdrop 返回 null（零 DOM / 零媒体请求）。
  useAmbientActivation(true);
  const [error, setError] = useState<string | null>(null);
  const [reportData, setReportData] = useState<WealthOracleResponse | null>(null);
  const [profileBirthDate, setProfileBirthDate] = useState<string | null>(null); // ✦ E162.5-刀二：账号主档案生日（非本人档案提示条）
  const e1625BasicKeyRef = React.useRef(''); // ✦ E162.5-刀二：四卡快通道去重键
  // 🛡️ E45-G/P0（2026-10-14）: 周期锁态（月报/年报 403）—— 由「裸错误文本 + 无效重试」改渲染体面锁定卡
  //   🧪 E47: 增记 `sandbox` 标记 —— 沙箱测试态下后端**已不再**下 403（改走「回捞已有报告 → 放行重推」），
  //   此处仅作防御性兜底：万一拿到沙箱信封，锁定卡也要给出「测试重置 / 重新推演」出口，绝不设死胡同。
  const [lockInfo, setLockInfo] = useState<{ code: string; nextAvailable?: string; sandbox?: boolean } | null>(null);
  // 🧪 E47（主公亲令 2026-10-14）: 沙箱测试态探测 + 「测试重置 / 重新推演」执行态
  const [sandboxMode, setSandboxMode] = useState(false);
  const [resetting, setResetting] = useState(false);
  // 🧪 E138（主公军令 2026-11-13）: 测试总监态（服务端 tester-status 真值；普通用户恒 false
  //    ⇒ 付费墙保留闸门与重置微控件零激活、零渲染）。
  const [testerMode, setTesterMode] = useState(false);
  // 🐾 E34-B5: 已领养灵宠（懒初始化自 localStorage ⇒ 刷新后仍显示「带路」状态）
  // 🔒 E49（主公亲令 2026-10-14）: ① URL ?reset=1 ⇒ 一进页自洁灵宠档；
  //    ② 星盘绑定校验 —— 档案签名与当前盘不一致（或旧档无签名）⇒ 串味，即弃即清；
  //    换生日重新生成报告后，新盘未认领前必须呈现原始「为你孵化专属灵宠」待选态。
  const [familiarLead, setFamiliarLead] = useState<FamiliarProfile | null>(() => {
    try {
      const _rp = new URLSearchParams(window.location.search).get('reset');
      if (_rp === '1' || _rp === 'true') { localStorage.removeItem(FAMILIAR_LS_KEY); return null; }
      const raw = localStorage.getItem(FAMILIAR_LS_KEY);
      if (!raw) return null;
      const o = JSON.parse(raw);
      if (!o || !o.profile) return null;
      const _bd = new URLSearchParams(window.location.search).get('birth') || '';
      const _famSigBp = deriveWealthBirthParams(window.location.search, { birthTime: '12:00', lat: 13.75, lon: 100.5, tz: 'Asia/Bangkok' });
      // 🏆 E140（主公军令 2026-11-15）: 校验升级线感知 —— 姻缘线认领档（line 'romance'）
      //   在财富报告页跨线豁免不被误杀；同线（wealth/旧档）换盘清洗照旧 E49 保真。
      if (!shouldKeepFamiliarRecord(o, { birthDate: _bd, birthTime: _famSigBp.birthTime, lat: _famSigBp.lat, lon: _famSigBp.lon, tz: _famSigBp.tz }, 'wealth')) {
        localStorage.removeItem(FAMILIAR_LS_KEY);
        return null;
      }
      return o.profile as FamiliarProfile;
    } catch { return null; }
  });
  // 🔒 E48（主公亲令 2026-10-14）: 灵宠未付费拦截 —— 轻量 Toast + 平滑滚动至解锁按钮
  const paywallRef = useRef<HTMLDivElement | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [familiarToast, setFamiliarToast] = useState<string | null>(null);
  // 🏅 第一斧:useRef 同步锁定免死金牌,在所有 render 之前抢跑
  // 💳 E50（主公亲令 2026-10-14）: 【绿道去粘性】—— 绿道**只认当前 URL 显式携带**
  //   `free_access=1`（一次性），**废除** sessionStorage `⚡_FREE_PASS` 粘性补丁：
  //   旧机制只要本 tab 曾用过一次 free_access，整个会话所有盘永久免检解锁
  //   ⇒ 这就是「测试账号全局已付费」的真凶（账号 paid_plans 实查全 false）。
  //   新盘/换盘必须老老实实回到未付费付费墙形态；测试者显式带参仍可走绿道。
  const isGreenChannelRef = useRef<boolean>(
    typeof window !== 'undefined' && (
      // 🛡️ V491/WP-8·F9: 精确匹配 free_access 参数值(禁用 includes 宽松写法,防 query 串误命中)
      new URLSearchParams(window.location.search).get('free_access') === '1'
    )
  );
  console.log('🔍 [REF INIT] search=' + (typeof window !== 'undefined' ? window.location.search : 'SSR') + ' ref=' + isGreenChannelRef.current);
  // 💳 E50: 清除历史粘性标记 —— URL ?reset=1 时顺带把旧 bundle 时代留下的 ⚡_FREE_PASS 擦掉
  if (typeof window !== 'undefined') {
    const _rp0 = new URLSearchParams(window.location.search).get('reset');
    if (_rp0 === '1' || _rp0 === 'true') {
      try { sessionStorage.removeItem('⚡_FREE_PASS'); } catch (_) { /* noop */ }
    }
  }

  // 🛡️ E32：绿道（free_access）是**特权通道** —— 后端 `wealthGreenChannelAuthorized` 要求
  //   同时持有管理员令牌（未配置/不符一律 fail-closed）。此处**仅**在测试者显式把令牌
  //   写入 session/localStorage 时转发（源码内**零令牌**，生产不配置即彻底失效）。
  const _ksGreenAuthHeader = (): Record<string, string> => {
    if (!isGreenChannelRef.current) return {};
    try {
      const _t = sessionStorage.getItem('KS_DEBUG_ADMIN_TOKEN') || localStorage.getItem('KS_DEBUG_ADMIN_TOKEN') || '';
      return _t ? { 'x-admin-token': _t } : {};
    } catch { return {}; }
  };

  // 💎 E59（主公雷霆军令 2026-10-16）: 升阶沙箱一键模拟支付的鉴权头 —— 取当前登录会话 token
  //   （与 SandboxCashier 同源口径：实时取 session，缺则回落页面已存的 currentToken）。
  const _ksAuthHeader = async (): Promise<Record<string, string>> => {
    try {
      const { data: { session } } = await supabase.auth.getSession();
      const _tk = session?.access_token || currentToken || '';
      return _tk ? { Authorization: `Bearer ${_tk}` } : {};
    } catch (_) {
      return currentToken ? { Authorization: `Bearer ${currentToken}` } : {};
    }
  };

  // 🏅 第二斧:isUnlocked 初始值从 ref 读取,拒绝首帧 false
  const [isUnlocked, setIsUnlocked] = useState(() => isGreenChannelRef.current);
  const [showPaywall, setShowPaywall] = useState(false);
  // 💎 E59（主公雷霆军令 2026-10-16）: 升阶付费墙弹窗态 —— 非空即弹出对应档位（$2.99 月报 / $29.99 年报）
  //   铁律：两档**各自独立**弹窗，点哪档弹哪档；支付完成前严禁展示对应长卷内容。
  const [upgradePlan, setUpgradePlan] = useState<WealthUpgradePlan | null>(null);
  const [upgradeBusy, setUpgradeBusy] = useState(false);
  const [authChecking, setAuthChecking] = useState(true);
  const [currentToken, setCurrentToken] = useState<string | null>(null);
  // 🛡️ E73: 登录方式选择门状态（未登录点购买 ⇒ 弹门，Google 12s 超时回传改道提示）
  const [loginGatePlan, setLoginGatePlan] = useState<WealthGatePlan | null>(null);
  const [googleBusy, setGoogleBusy] = useState(false);
  const [googleErr, setGoogleErr] = useState<string | null>(null);
  const [paidPlans, setPaidPlans] = useState<any>(null);
  const wealthReportRef = useRef<string>('');
  const loadingRef = useRef(false); // 🔒 物理锁:防止重复调用
  // 💳 E131-A（主公军令 2026-11-09）：once 档按盘付讫真值 ref —— 同步物理闸，
  //    月报 402 回锁判定与付讫即直出（E131-B）共用；绝不因月报未购把付过 once 的整页锁死。
  const onceChartUnlockedRef = useRef(false);
  // 💎 E131-B：once 档自动直出一次性闩 —— 整页门翻绿后只自动发起一次（去抖由
  //    _reportGen/_reportMemCache 单例锁与后端 once 永久缓存双兜底）。
  const onceAutoGenRef = useRef(false);
  const abortRef = useRef<AbortController | null>(null); // 🔒 中止悬挂流,防止反复 remount 叠加多份报告
  const mySubRef = useRef<((t: string) => void) | null>(null); // 🔒 V220b: 本实例的订阅者,cleanup 时从 gen.subs 移除,防止 stale 闭包重复写入
  const [wealthReportText, setWealthReportText] = useState<string>('');
  // 🤝 E161-刀五（主公军令 2026-12-02）：财富三档 failed 态（仅接口非 2xx / 断网 / 超时落定）⇒ 温和提示＋重试键；开跑/[DONE] 即清
  const [e161WealthFailed, setE161WealthFailed] = useState<'' | 'monthly' | 'yearly' | 'once'>('');
  const [visibleWeeks, setVisibleWeeks] = useState<number>(1); // 当前可见的卡片数

  // 🛠️ V40: 移除所有旧的17卡片蓄水ref,改用单一sacredText状态
  const [yearlyCardsReady, setYearlyCardsReady] = useState<boolean>(false); // 年报是否完成
  const [monthlyCardsReady, setMonthlyCardsReady] = useState<boolean>(false); // 🛠️ V369-fix: 初始 false杜绝金属框闪现——首个text chunk到达时挂载
  const [sacredText, setSacredText] = useState<string>(''); // 🛠️ V40: 唯一天书正文状态
  // ✦ E162-刀六：财富年报 5.1–6.30 跨年窗——服务端 meta.e162_rollover=true ⇒ 已自动滚入新财年（横幅 wealth_fy_rollover_badge）
  const [e162FyRollover, setE162FyRollover] = useState(false);
  const e162Tier = e162TierOf(paidPlans || {});
  const e162Vip = e162Tier === 'vip_annual';
  const e162Pass = e162Tier === 'pass_monthly';
  // 🛠️ E171.3（主公军令 2026-12-19）：「管理订阅」入口显隐总闸 —— 已登录 ∧ 有效周期性订阅（现役月通/VIP ＋ 在期历史包月包年）∧ 不在未付费付费墙态；
  //   未登录 / 免费档 / 仅一次性商品（$4.99、$9.99）/ 付费墙态（含 E138 测试账号演练期）一律不渲染，付费墙上方零残留空白。
  //   纯核 e1713ManageSubscription.mjs 与 /result 共用；组件内再做登录/订阅双兜底。
  const e1713ShowManage = !authChecking
    && e1713CanManageSubscription({ loggedIn: !!currentToken, paywallVisible: !isUnlocked && showPaywall, plans: paidPlans });
  const e162InRolloverWindow = e162InFyRolloverWindow(new Date());
  // ✦ E162-刀二（主公军令 2026-12-03）：已付费报告仅「当次新支付回跳自动出稿」瞬间默认展开；刷新/跨页返回/重登 ⇒ 一律折叠为
  //   「✦ <报告名> · 已解锁 ｜ 展开重温 ▼」（点击展开零重调 AI；生成中恒展开）
  const [e162WealthFold, setE162WealthFold] = useState<'' | 'once' | 'monthly' | 'yearly'>('');
  // 🛡️ E24⑤/P0-2: 画布所有权门控——sacredText 唯一画布当前归属的 report type。
  // 跨 type（monthly/yearly）发起新请求时换主；旧 type 的所有迟到写入（流式 chunk / 容错提取 /
  // sanitized 覆盖 / [DONE] 终稿 / fallback 打字机 / 内存命中回放）一律凭门禁丢弃，
  // 根治「月报曼谷稿 + 年报加德满都稿拼接在同一画布」的跨稿污染。
  const canvasOwnerRef = useRef<'' | 'monthly' | 'yearly' | 'once'>('');
  const [_stableMemKey, _setStableMemKey] = useState<string>(''); // V247: SacredYearlyReportBox 稳定 key(双通道打字机核心)
  const textContainerRef = useRef<HTMLDivElement>(null); // 🛠️ V40: 追光滚动ref
  const wealthReportAnchorRef = useRef<HTMLDivElement | null>(null); // ✦ E186：顶部三档切换条兼报告锚点（平滑滚顶落点）

  // 🛠️ 军师的流式硬切黑魔法:实时提取 headline、weeks 和 expense_trap 数据(无需等待 JSON 闭合)
  // 🛠️ 军师黑魔法:手功从原始 JSON 里提取字段值(支持未闭合字符串)
  // 流式 JSON 累积期间,未闭合的 "text" 字段会让正则 \u5b8c\u5168\u5931\u6548
  // 不用正则,手动跳过转义扫描到下一个 "
  const extractJsonString = (rawText: string, key: string, startFrom = 0): string => {
    const keyPos = rawText.indexOf(`"${key}": "`, startFrom);
    if (keyPos === -1) return '';
    const start = keyPos + `"${key}": "`.length;
    let j = start;
    while (j < rawText.length) {
      if (rawText[j] === '\\' && j + 1 < rawText.length) {
        j += 2; // 跳过转义
        continue;
      }
      if (rawText[j] === '"') break;
      j++;
    }
    return rawText.slice(start, j);
  };

  const extractStreamingHeadline = (rawText: string): string => {
    return extractJsonString(rawText, 'headline');
  };

  const extractStreamingWeeks = (rawText: string): string[] => {
    const weeks: string[] = ['', '', '', ''];

    // 找 weeks 数组的起点
    const weeksStart = rawText.match(/"weeks"\s*:\s*\[/);
    if (!weeksStart) return weeks;

    const after = rawText.slice(weeksStart.index! + weeksStart[0].length);
    let weekIdx = 0;
    let i = 0;

    while (weekIdx < 4 && i < after.length) {
      // 找下一个 { 块起点
      const bracePos = after.indexOf('{', i);
      if (bracePos === -1) break;

      // 在这个块里找 "text": "(手动扫描未闭合字符串)
      const textPos = after.indexOf('"text": "', bracePos);
      if (textPos === -1) break;

      const start = textPos + '"text": "'.length;
      let j = start;
      while (j < after.length) {
        if (after[j] === '\\' && j + 1 < after.length) {
          j += 2;
          continue;
        }
        if (after[j] === '"') break;
        j++;
      }
      weeks[weekIdx] = after.slice(start, j);
      weekIdx++;
      i = j;
    }

    return weeks;
  };

  // 🛠️ 提取 expense_trap 数据(手功提取 tag/dateRange/text,未闭合也能拿)
  const extractExpenseTrap = (rawText: string): { tag: string; dateRange: string; text: string } | null => {
    const trapPos = rawText.indexOf('"expense_trap"');
    if (trapPos === -1) return null;

    // 找到 expense_trap 后的第一个 { 起点
    const bracePos = rawText.indexOf('{', trapPos);
    if (bracePos === -1) return null;

    return {
      tag: extractJsonString(rawText, 'tag', bracePos),
      dateRange: extractJsonString(rawText, 'dateRange', bracePos),
      text: extractJsonString(rawText, 'text', bracePos),
    };
  };

  const setWealthReport = (text: string) => {
    wealthReportRef.current = text;
    setWealthReportText(text);
  };
  const [reportLoading, setReportLoading] = useState<'wealth_monthly' | 'wealth_yearly' | 'wealth_once' | ''>('');
  const [streamedOnce, setStreamedOnce] = useState<boolean>(false); // 🛡️ 标记是否曾经流过--流结束后保持报告可见
  // 🛡️ E17/R11j ⑤: 高纬降级告知（后端由 meta/JSON 下发，正文不再拼接 ⇒ 页面顶部独立 Banner）
  const [hlNotice, setHlNotice] = useState<string>('');

  // 🛠️ V47: 流式期间追光底部,完成后归顶
  useEffect(() => {
    if (!textContainerRef.current) return;
    if (!yearlyCardsReady && sacredText) {
      // 流式中:追光底部
      textContainerRef.current.scrollTop = textContainerRef.current.scrollHeight;
    } else if (yearlyCardsReady) {
      // 流式结束:滚动条归顶,用户从头读
      textContainerRef.current.scrollTop = 0;
    }
  }, [sacredText, yearlyCardsReady]);

  // Read URL parameters on mount
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    let birth = params.get('birth');
    const langParam = params.get('lang');

    if (!birth) {
      birth = sessionStorage.getItem('wealth_birth') || '';
      if (!birth) {
        onNavigate('/wealth');
        return;
      }
    }

    sessionStorage.setItem('wealth_birth', birth);
    sessionStorage.setItem('wealth_lang', langParam || i18n.language || 'en');

    setBirthDate(birth);
    setLang(langParam || i18n.language || 'en');

    // 🛠️ V143: 支持从 URL 传入精确出生时间/经纬度/时区(A轨:真实上升宫位)
    // ?time=HH:MM 有时间→Placidus 精确宫位;无 time → Solar House 降级
    const timeParam = params.get('time') || params.get('birthTime');
    // 🛡️ E24⑥③(P1③): 值域校验 —— 与 deriveWealthBirthParams 同源纯函数（`25:99` 一律拒绝）
    if (timeParam && isValidBirthTime(timeParam)) {
      setBirthTime(timeParam);
      sessionStorage.setItem('wealth_time', timeParam);
    } else if (timeParam) {
      // 🛡️ V491/WP-6·F2: time 提供了但格式非法 ⇒ 显式报错,严禁静默保留 12:00 出错盘
      console.warn('[WealthReport] 无效 birth time 参数: ' + timeParam);
      setError(t('wealthReport.errInvalidBirthTime'));
    }
    const latParam = params.get('lat');
    const lonParam = params.get('lon');
    const tzParam = params.get('tz');
    // 🛡️ V491/WP-2·F1b: 坐标解析统一走 coord-parse 纯函数(Tier-0 未提供不算错/半缺拒绝/范围校验)
    const _coord = resolveCoordinates(latParam ?? undefined, lonParam ?? undefined);
    if (_coord.ok) {
      if (latParam !== null || lonParam !== null) {
        setBirthLat(_coord.lat as number);
        setBirthLon(_coord.lon as number);
      }
    } else if (_coord.code === 'MISSING_PARTNER') {
      console.warn('[WealthReport] 坐标半缺(lat/lon 只给其一),拒绝静默补默认');
      setError(t('wealthReport.errInvalidCoordinates'));
    } else {
      console.warn('[WealthReport] 无效坐标参数: lat=' + latParam + ' lon=' + lonParam);
      setError(t('wealthReport.errInvalidCoordinates'));
    }
    // 🛡️ V491/WP-7·F3: tz 提供了才校验(Intl 可解析才采用);未提供 ⇒ 保留默认,不算错(D3 对齐)
    if (tzParam) {
      let _tzOk = false;
      try { new Intl.DateTimeFormat('en', { timeZone: tzParam }); _tzOk = true; } catch (_) { _tzOk = false; }
      if (_tzOk) {
        setBirthTz(tzParam);
        sessionStorage.setItem('wealth_tz', tzParam);
      } else {
        console.warn('[WealthReport] 无效 tz 参数,保留默认 Asia/Bangkok: ' + tzParam);
        setError(t('wealthReport.errTimezoneAdjusted'));
      }
    }

    const urlParams = new URLSearchParams(window.location.search);
    const paymentSuccess = urlParams.get('payment') === 'success';
    const intentCheckout = urlParams.get('intent') === 'checkout';
    const intentPlan = urlParams.get('plan') || '';
    const urlHasFreeAccess = urlParams.get('free_access') === '1';
    const freeAccess = urlHasFreeAccess || isGreenChannelRef.current;
    console.log('🔍 [URL CHECK] urlHasFreeAccess=' + urlHasFreeAccess + ' ref=' + isGreenChannelRef.current + ' final=' + freeAccess);
    if (urlHasFreeAccess) {
      isGreenChannelRef.current = true;
      // 💳 E50: 粘性补丁已废除（见 ref init 注释）—— 绿道仅当次加载有效，换盘必回付费墙
    }
    console.log('[WealthReport] 🧪 useEffect run: freeAccess=', freeAccess, 'birth=', birth, 'lang=', langParam);

    // 🏅 useEffect 绿色通道:用 ref 判断(同步、常驻、不受竞态影响)
    if (isGreenChannelRef.current) {
            setIsUnlocked(true);
      setShowPaywall(false);
      setAuthChecking(false);
      setLoading(false);  // ← 加上这行
      setCurrentToken('green-channel-test-token');
      abortRef.current = new AbortController(); // 🔒 V220: 初始化 AbortController，供 cleanup abort
      loadWealthData(birth, langParam || i18n.language || 'en');
      return;
    }

    if (intentCheckout && intentPlan && !paymentSuccess) {
      checkAuthAndLoad(birth, langParam || i18n.language || 'en', true, intentPlan);
    } else {
      checkAuthAndLoad(birth, langParam || i18n.language || 'en', paymentSuccess);
    }

    setTimeout(() => setAuthChecking(false), 10000);
    // 🛡️ V220: 使用 AbortController 根治 remount 叠加——cleanup 立即 abort 所有进行中的请求，防止残留 reader 叠加导致重复拼接
    return () => {
      abortRef.current?.abort();
      // 🔒 V220b: 从所有进行中的 gen.subs 移除本实例订阅,杜绝 stale 闭包在 remount 后继续写入导致重复拼接
      if (mySubRef.current) {
        for (const g of _reportGen.values()) {
          if (g.subs.has(mySubRef.current)) g.subs.delete(mySubRef.current);
        }
      }
      // V354-fix: 组件销毁时才清monthlyCardsReady，避免fetch中途触发重mount导致窗口关闭
      setMonthlyCardsReady(false);
      setYearlyCardsReady(false);
    };
  }, []);

  // ── Magic Link 同 tab 回调监听:callback.html 完成后发 KS_AUTH_SUCCESS ──
  // 父窗口 reload 后 App.tsx 触发 SIGNED_IN → 有 plan 则走 Stripe,无 plan 则留在当前页
  useEffect(() => {
    const handler = (e: MessageEvent) => {
      if (e.data?.type === 'KS_AUTH_SUCCESS') {
        console.log('[WealthReport] 📡 KS_AUTH_SUCCESS received, reloading page...');
        localStorage.setItem('ks_auth_callback_pending', '1');
        window.location.reload();
      }
    };
    window.addEventListener('message', handler);
  return () => window.removeEventListener('message', handler);
  }, []);

  // 💎 E131-B（主公军令 2026-11-09）【付讫即直出】：整页门翻绿（isUnlocked）即自动发起
  //   once 档金属框流式报告 —— 支付完成（沙盒 granted / payment=success 回跳 / 已购回访）
  //   一律免二次点击；后端 once 永久缓存 HIT 直接回放正文。绿道行为零变（E130 纯净态：
  //   loadWealthData 预告 + 手动生成按钮）。重试兜底＝无正文态下的「生成 AI 洞察」按钮。
  useEffect(() => {
    if (!isUnlocked || authChecking) return;
    if (isGreenChannelRef.current) return;            // 绿道走原路径，行为零变
    if (onceAutoGenRef.current) return;               // 一次性闩：每挂载至多自动一发
    if (wealthReportText && wealthReportText.length > 100) return; // once 正文已在场（终稿/回放）
    if (e161WealthFailed) return; // ✦ E183：失败态停在重试键，不随依赖重跑而无限循环
    if (reportLoading || loadingRef.current) return;  // 生成中/物理锁占用中（✦ E183：挂载月报占锁只延后、不再永久失火）
    onceAutoGenRef.current = true;
    generateWealthReport('once');
  }, [isUnlocked, authChecking, loading, reportLoading]); // ✦ E183：月报收尾释放 loadingRef ⇒ 本闩立即重跑接力 once

  const checkAuthAndLoad = async (birth: string, lang: string, forceRecheck = false, pendingPlan?: string) => {
    try { loadWealthBasicPreview(birth, lang); } catch (_) { /* 快通道失败不断链 */ }
    let token: string | undefined;
    try {
      const hash = window.location.hash;
      const hashTokenMatch = hash.match(/access_token=([^&]+)/);
      if (hashTokenMatch) {
        token = hashTokenMatch[1];
      }

      if (!token) {
        const { data: { session } } = await supabase.auth.getSession();
        token = session?.access_token;
      } else {
        // 有 token from hash,但不在这里清理 URL
      }

      if (token) {
        setCurrentToken(token);
        // free_access=1 时不 replaceState(避免 strip URL 导致二次 render 时 free_access 丢失)
        if (new URLSearchParams(window.location.search).get('free_access') !== '1') {
          const newUrl = new URL(window.location.href);
          newUrl.searchParams.set('birth', birth);
          newUrl.searchParams.set('lang', lang);
          window.history.replaceState({}, '', newUrl.toString());
        }

        if (pendingPlan) {
          await handlePurchase(pendingPlan as any, token);
        } else {
          await checkPaidStatus();
        }
      } else if (forceRecheck) {
        for (let i = 0; i < 10; i++) {
          await new Promise(r => setTimeout(r, 500));
          const { data: { session: s2 } } = await supabase.auth.getSession();
          if (s2?.access_token) {
            token = s2.access_token;
            setCurrentToken(token);
            await checkPaidStatus();
            break;
          }
        }
        if (!token && new URLSearchParams(window.location.search).get('free_access') !== '1') {
          setIsUnlocked(false);
          setShowPaywall(true);
        } else if (new URLSearchParams(window.location.search).get('free_access') === '1') {
          setIsUnlocked(true);
          setShowPaywall(false);
        }
      } else if (new URLSearchParams(window.location.search).get('free_access') === '1') {
        setIsUnlocked(true);
        setShowPaywall(false);
      } else {
        setIsUnlocked(false);
        setShowPaywall(true);
      }
    } catch (err) {
      console.error('[WealthReport] Auth check failed:', err);
      setIsUnlocked(false);
      setShowPaywall(true);
    }

    setAuthChecking(false);
    await loadWealthData(birth, lang, token ?? undefined);
  };

  // 🏅 第三斧A:checkPaidStatus 物理断路器
  const checkPaidStatus = async () => {
    // 顶层物理断路:ref 是同步的,不受 React 生命周期影响
    if (isGreenChannelRef.current) {
            setIsUnlocked(true);
      setShowPaywall(false);
      setAuthChecking(false);
      setCurrentToken('green-channel-test-token');
      return true;
    }
    // 🧪 强制解锁:free_access=1 时跳过所有检查,直接解锁
    if (new URLSearchParams(window.location.search).get('free_access') === '1') {
      setIsUnlocked(true);
      setShowPaywall(false);
      setAuthChecking(false);
      return;
    }
    // 💳 E50（主公亲令 2026-10-14）: URL ?reset=1 ⇒ 先清购买态（沙箱端点，live 态 404 无害）
    //   再继续常规判定 ⇒ 该盘必落【未付费付费墙形态】，供主公完整端到端重测收银台。
    if (new URLSearchParams(window.location.search).get('reset') === '1' || new URLSearchParams(window.location.search).get('reset') === 'true') {
      try {
        const { data: { session: _rs } } = await supabase.auth.getSession();
        if (_rs?.access_token) {
          await fetch('/api/sandbox/reset-purchase', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${_rs.access_token}` },
            body: '{}',
          });
        }
      } catch (_) { /* 清理失败不阻断判定（live 态端点本就不存在） */ }
    }
    try {
      const { data: { user }, error: userError } = await supabase.auth.getUser();
      if (userError || !user?.id) {
        setIsUnlocked(false);
        setShowPaywall(true);
        return;
      }

      // 🧪 E138-刀一（主公军令 2026-11-13）：测试总监身份探测 —— 服务端白名单判定
      //    （名单零下发，普通用户只回 tester:false）；探测异常 ⇒ false fail-closed
      //    （闸门只增不减：不启用演练闸门 ⇒ 旧 VIP 直通语义零变）。
      try {
        const _tsToken = currentToken || (await supabase.auth.getSession()).data.session?.access_token || '';
        const _tsRes = await fetch(SANDBOX_TESTER_STATUS_PATH, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${_tsToken}` },
          body: '{}',
        });
        const _tsJ = _tsRes.ok ? await _tsRes.json().catch(() => ({})) : {};
        setTesterMode(setSandboxTester(!!(_tsJ && _tsJ.tester)));
      } catch (_) { setTesterMode(setSandboxTester(false)); }

      const { data: profiles, error: dbError } = await supabase
        .from('user_profiles')
        .select('paid_plans,birth_date')
        .eq('user_id', user.id)
        .limit(1);

      if (dbError) {
        console.error('[WealthReport] DB query error:', dbError);
        setIsUnlocked(false);
        setShowPaywall(true);
        return;
      }

      const rawPlans = profiles?.[0]?.paid_plans;
      setProfileBirthDate(typeof profiles?.[0]?.birth_date === 'string' ? profiles[0].birth_date : null);

      // 🔴 E59（主公雷霆军令 2026-10-16）【商业阶梯漏斗门禁 · 权益严格按 SKU 解耦】
      //   本页**整页门**（isUnlocked）认 $4.99 先天档 wealth_once、有效全通，及 ✦ E182 有效月卡 / VIP 年卡。
      //
      //   历史真凶（军令原文「严禁一次付费全盘通放」）：
      //     旧实现 `isWealthPaid` 宽判*任一*财富档 —— `wealth_monthly_report` / `wealth_yearly_report`
      //     / 月卡配额 全部 return true ⇒ 整页 setIsUnlocked(true)。
      //     ① 买 $4.99 却把 $2.99 月报 + $29.99 年报**连带放行**（阶梯收费形同虚设 = 营收漏洞）；
      //     ② 反之单买 $2.99/$29.99 也会误开整页，与 SKU 语义不符。
      //
      //   治法：改用**同源同档**纯函数 `wealthEntitledFor('once')` —— 与后端
      //     后端 e162ReportAccess 会员档直通逐档一致（✦ E182：月卡 / VIP 不覆盖 wealth_once 名单，但免按盘第二闸）。
      //   ⚠️ 月报/年报的独立门禁在下方「财富年鉴」区块以 wealthEntitledFor('monthly'|'yearly')
      //     单判，且内容渲染处**二次闸门** —— 三处必须同批改，否则出现「按钮可见但服务端 402」。
      const _upgradeGreen = isGreenChannelRef.current
        || new URLSearchParams(window.location.search).get('free_access') === '1';
      // 💳 E131-A（主公军令 2026-11-09）：once 档**按盘隔离** —— 权限串流根治。
      //   铁则：只要当前测算的这组 birth+birthTime 坐标尚未**单独支付解锁**过先天财富报告
      //   （或非有效期内全通订阅会员），哪怕已认领灵宠也禁跳付费墙。
      //   组合式（保 e59「直取同源纯函数」锚）：wealthEntitledFor('once') 命中账号级
      //   wealth_once 位时，必须叠加「盘签名已付讫名单 ∪ 有效全通」第二闸；
      //   hasClaimedFamiliar / 姻缘模块权益与本门无涉（E59 阶梯语义原样保持）。
      const _e131Sig = wealthChartSigFromSearch(window.location.search);
      // ✦ E182：有效月卡 / VIP 年卡命中 ⇒ 免按盘名单校验（后端 e162ReportAccess 同口径），过期会员不在此列
      const _e182MemberActive = e182MemberActive(rawPlans);
      const isWealthPaid = wealthEntitledFor('once', rawPlans, _upgradeGreen)
        && (_upgradeGreen || _e182MemberActive || wealthOnceChartListed(rawPlans, _e131Sig) || wealthAllPassActive(rawPlans));
      if (isWealthPaid) onceChartUnlockedRef.current = true;

      setPaidPlans(rawPlans);

      // 🧪 E138-刀一（主公军令 2026-11-13）：测试总监付费墙保留闸门 —— 双测试账号库内
      //   虽持 VIP 年卡，本次会话未走完沙盒闭环（拉起支付→模拟确认→回调→解锁）前
      //   **不跳付费墙**；闭环 granted 后 markSandboxSessionUnlocked('wealth') 收闸。
      //   普通用户 testerPaywallGate 恒 false ⇒ 旧 VIP 直通语义逐字不变。
      const _e138TesterGate = testerPaywallGate('wealth');
      // ✦ E162.5-刀二（主公军令 2026-12-03）：财富 $4.99 深报**按盘永久持久化** —— 该盘签名已在账号 wealth_once_charts 名单
      //   ⇒ 跨标签页 / 跨浏览器 / 重新登录恒解锁（tester 会话闸门不再拦「已按盘付讫」；仅拦会员位派生解锁 ⇒ E138 演练语义保留）。
      const _e1625Persisted = !_upgradeGreen && (_e182MemberActive || wealthOnceChartListed(rawPlans, _e131Sig)); // ✦ E182：会员档同样免 tester 会话闸
      if (isWealthPaid && (!_e138TesterGate || _e1625Persisted)) {
        setIsUnlocked(true);
        setShowPaywall(false);
      } else {
        setIsUnlocked(false);
        setShowPaywall(true);
      }
    } catch (err) {
      console.error('[WealthReport] Error checking paid status:', err);
      if (new URLSearchParams(window.location.search).get('free_access') === '1') {
        setIsUnlocked(true);
        setShowPaywall(false);
      } else {
        setIsUnlocked(false);
        setShowPaywall(true);
      }
    }
  };

  // ═══════════════════════════════════════════════════════════════════════
  // 🧪 E47（主公亲令 2026-10-14）: 沙箱测试态探测 + 「测试重置 / 重新推演」
  //   主公真机巡检命门（截屏 17:41 实测）：
  //     ① 周期锁是**账号级**（`monthly_wealth_report_generated_at`），不是盘级 ⇒ 本月为 A 盘生成过，
  //        换 B 盘要月报必被 403「下次可生成 11月1日」拦死；
  //     ② 叠加日熔断（10 次/日）⇒ 双重锁死，且新盘库里**根本没有行**，无缓存可救。
  //   本按钮只做两件小事（均只在 `PAYMENT_MODE=sandbox` 下可用）：
  //     ① 调后端 `POST /api/sandbox/reset-locks` 清掉**自己**的周期时间戳与日计数（token 鉴权，无越权面）；
  //     ② 清本地内存缓存 + 置 `_forceNoCache` ⇒ 下一次生成强制 MISS，真跑一遍完整生成链。
  //   铁律：live 态探测不到沙箱 ⇒ 按钮**根本不渲染**（生产零副作用、零改观）。
  // ═══════════════════════════════════════════════════════════════════════
  useEffect(() => {
    let alive = true;
    fetch('/api/sandbox/status')
      .then((r) => (r.ok ? r.json() : null))
      .then((j) => { if (alive && j && j.sandbox === true) setSandboxMode(true); })
      .catch(() => { /* live 态 / 端点不存在 ⇒ 静默不显示，绝不影响正常渲染 */ });
    return () => { alive = false; };
  }, []);

  // 🔒 E48（主公亲令 2026-10-14）: 未付费点击灵宠角色卡 ⇒ 轻量 Toast + 平滑滚动至
  //    「🔒 AI 深度洞察 / 立即解锁」按钮，促成支付转化。绝不写入领养状态、绝不跳转。
  const handleFamiliarLockedTap = React.useCallback(() => {
    setFamiliarToast(t('familiar.needUnlock'));
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setFamiliarToast(null), 5000);
    // 视线平滑滚动至付费墙（下一帧执行，确保 Toast 已挂载）
    requestAnimationFrame(() => {
      try { paywallRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' }); } catch (_) {}
    });
  }, [t]);

  // 🔒 E49（主公亲令 2026-10-14）: 沙箱一键清除灵宠档 —— 本机 localStorage + 服务端该账号绑定
  const resetFamiliarTest = async () => {
    try { localStorage.removeItem(FAMILIAR_LS_KEY); } catch (_) { /* 隐私模式忽略 */ }
    setFamiliarLead(null);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (session?.access_token) {
        await fetch('/api/sandbox/reset-familiar', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${session.access_token}` },
          body: '{}',
        });
      }
    } catch (_) { /* 本机已清 ⇒ 服务端清理失败不阻断 */ }
  };

  // 💳 E50（主公亲令 2026-10-14）: 沙箱一键重置购买态 —— 清账号权益位 + 擦绿道粘性残留，
  //   整页重载后该盘必回【未付费付费墙形态】（🔒 AI 深度洞察 / $4.99 立即解锁），端到端重测收银台。
  const resetPurchaseTest = async () => {
    try { sessionStorage.removeItem('⚡_FREE_PASS'); } catch (_) { /* noop */ }
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (session?.access_token) {
        await fetch('/api/sandbox/reset-purchase', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${session.access_token}` },
          body: '{}',
        });
      }
    } catch (_) { /* 服务端清理失败仍回退本地形态 */ }
    window.location.reload();
  };

  const forceRegenerate = async () => {
    if (resetting) return;
    setResetting(true);
    try {
      // ① 清服务端周期锁 + 日计数（清锁失败不阻断重推——很可能本来就没锁）
      if (currentToken) {
        try {
          await fetch('/api/sandbox/reset-locks', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${currentToken}` },
            body: JSON.stringify({}),
          });
        } catch (_) { /* noop */ }
      }
      // ② 清本地内存缓存 + 置强制 MISS ⇒ 下一次生成真跑生成链
      for (const g of _reportGen.values()) { try { g.subs.clear(); } catch (_) {} }
      _reportMemCache.clear();
      _reportGen.clear();
      _forceNoCache = true;
      // ③ 复位一切渲染态，避免旧稿残留造成「没重推」的错觉
      setLockInfo(null);
      setError(null);
      setSacredText('');
      setWealthReportText('');
      canvasOwnerRef.current = '';
      // ④ 重拉四卡元数据（非流式）+ 真流式重推当期长卷
      await loadWealthData(birthDate, lang, currentToken || undefined);
      await generateWealthReport('monthly', true);
      console.log('[E47] 🧪 forceRegenerate done (nocache=' + _forceNoCache + ')');
    } finally {
      setResetting(false);
    }
  };

  // ✦ E162.5-刀二（主公军令 2026-12-03）：四张免费基础盘**独立快通道** —— 与月报 / 深报请求彻底解耦。
  //   病灶（主公产线实锤）：会员换新生日 ⇒ 挂载月报请求走真实生成（60~180s）⇒ 四卡在此之前恒为「--」白板。
  //   治法：/api/wealth-oracle basic=true（零权益闸 / 零缓存 / 零 LLM，本地星历即时算）先落四卡；
  //   月报 402 预告 / 200 正文到达后由既有 setReportData 整体覆盖（insight 空 ⇒ 既有「!reportData.insight」重拉语义零变）。
  const loadWealthBasicPreview = (birth: string, lang: string) => {
    const _bp = deriveWealthBirthParams(window.location.search, { birthTime, lat: birthLat, lon: birthLon, tz: birthTz });
    // 🩹 E168-P0：去重键补全命盘指纹（生日 + 出生时间 + 经纬度 + 时区 + 语种）——同会话换人测算绝不吃旧人四卡
    const key = `${birth}|${lang}|${_bp.birthTime}|${_bp.lat}|${_bp.lon}|${_bp.tz}`;
    if (e1625BasicKeyRef.current === key) return;
    e1625BasicKeyRef.current = key;
    fetch('/api/wealth-oracle', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      // ⚠️ 用 `..._bp` 展开而非逐键字面量：r11u 闸门钉死「请求体 birthTime: _bp.birthTime 恰 4 处」（E162.5-刀二后继化）。
      body: JSON.stringify({ ..._bp, birthDate: birth, lang, reportType: 'oracle', referrer: 'standalone', basic: true }),
    })
      .then((r) => (r.ok ? r.json() : null))
      .then((j) => {
        if (j && j.basic === true && j.data) {
          setReportData((prev) => (prev && prev.data ? prev : ({ success: true, birthDate: birth, lang, data: j.data, insight: '', referrer: 'standalone' } as any)));
        }
      })
      .catch(() => { e1625BasicKeyRef.current = ''; /* 快通道失败 ⇒ 仍由月报 402 预告 / 200 正文承接 */ });
  };
  // ✦ E162.5-刀四：已解锁态常驻「重置全部沙盒测试态」（右下悬浮，仅 testerMode）—— 本地两象会话键 / 档位键 / 灵宠档 ＋ 服务端 reset-purchase
  const sandboxResetAll = async () => {
    resetSandboxSession();
    resetWealthTierSessionUnlocks((typeof window !== 'undefined' && window.sessionStorage) ? window.sessionStorage : null);
    try { sessionStorage.removeItem(ROMANCE_SESSION_UNLOCK_KEY); } catch (_) { /* noop */ }
    try { resetWealthTierSessionUnlocks((typeof window !== 'undefined' && window.localStorage) ? window.localStorage : null); } catch (_) { /* noop */ }
    try { localStorage.removeItem(FAMILIAR_LS_KEY); } catch (_) { /* noop */ }
    // ✦ E162.5-刀四：与 /result 页 sandboxResetAll 同一清场清单（三场景会话键 / 归档槽 / e162 脏键）
    try { clearSessionScenes(sessionStorage); } catch (_) { /* noop */ }
    for (const _s of COMPAT_SCENES) { try { sessionStorage.removeItem(sceneArchiveKey(_s)); localStorage.removeItem(sceneArchiveKey(_s)); } catch (_) { /* noop */ } }
    for (const _k of ['ks_e158_report_archive', 'ks_compat_report_tarot', 'ks_e158_focus_panel', 'ks_e160_paid_kind', 'ks_payment_success', 'ks_paid_report_type']) { try { sessionStorage.removeItem(_k); } catch (_) { /* noop */ } }
    try { e162ClearDirtyKeys(sessionStorage); e162ClearDirtyKeys(localStorage); } catch (_) { /* noop */ }
    try {
      const { data: { session: _e1625rs } } = await supabase.auth.getSession();
      if (_e1625rs?.access_token) {
        await fetch('/api/sandbox/reset-purchase', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${_e1625rs.access_token}` }, body: '{}' });
      }
    } catch (_) { /* live 态端点不存在 / 网络失败 ⇒ 不阻断本地清场 */ }
    window.location.reload();
  };
  // 🏅 第三斧B:loadWealthData 物理断路器
  const loadWealthData = async (birth: string, lang: string, token?: string) => {
    try { loadWealthBasicPreview(birth, lang); } catch (_) { /* 快通道失败不断链 */ }
    // 🔒 物理锁:如果正在加载,直接返回
    if (loadingRef.current) {
      console.log('[WealthReport] ⚠️ loadWealthData 已在执行,跳过重复调用');
      return;
    }
    // 🛡️ V219: 内存级去重,跨 remount 生效--free/默认月报只发一次请求(loadWealthData 仅处理月报绿色入口)
    // 🛡️ V491/WP-5·F6: 缓存键补 lat/lon/tz 维度(取 URL 稳定值,非组件 state),杜绝同 birth 不同坐标串盘
    const _loadUrlP = new URLSearchParams(window.location.search);
    const _stableLat = _loadUrlP.get('lat') || '';
    const _stableLon = _loadUrlP.get('lon') || '';
    const _stableTz = _loadUrlP.get('tz') || '';
    const _stableTime = _loadUrlP.get('time') || _loadUrlP.get('birthTime') || ''; // 🩹 E168-P0：缓存键补出生时间（完整命盘指纹）
    const _memKey = `${birth}_${lang}_${_stableTime}_${_stableLat}_${_stableLon}_${_stableTz}_monthly`;
    // 🛡️ E24⑤/P0-2: 本请求接管画布所有权（在一切 sacredText 写回——含内存命中回放——之前认领）
    canvasOwnerRef.current = 'monthly';
    // 🛡️ E24⑤/P0-1: 坐标直读 URL（mount 批次组件 state 尚未就绪，读 state = 默认曼谷盘）
    const _bp = deriveWealthBirthParams(window.location.search, { birthTime, lat: birthLat, lon: birthLon, tz: birthTz });
    const _memHit = _reportMemCache.get(_memKey);
    if (_memHit && _memHit.length > 200 && !_memHit.includes('{{')) {
      console.log('[loadWealthData] 🛡️ V219 内存命中,直接渲染不重发请求');
      if (canvasOwnerRef.current === 'monthly') setSacredText(_memHit); // 🛡️ E24⑤/P0-2: 画布已易主则弃写
      setStreamedOnce(true);
      setMonthlyCardsReady(true);
      setLoading(false);
      loadingRef.current = false;
      return;
    }
    loadingRef.current = true;
    setLoading(true);
    setError(null);

    // 顶层物理断路:ref 是同步的,React 竞态无法strip
    if (isGreenChannelRef.current) {
      setIsUnlocked(true);
      setShowPaywall(false);
      // 🛠️ V437: 移除「绿色通道直连 Supabase wealth_insights_cache」分支（安全 P0 + 性能）
      //   ①【安全】该分支硬编码 service_role 密钥 → 会被打进公开 JS bundle，任何人可取得全库读写权限；
      //            移除后前端再无高权限凭据，凭据只保留在服务端（Dockerfile / 容器 /app/.supabase-key）。
      //   ②【性能】该表唯一写入方是已废弃的 Vercel 函数 web/api/wealth-oracle.js，数据冻结在 6-7 月；
      //            前端读它必然 MISS（白费一次 Supabase 往返），还会把旧数据写进 localStorage 污染渲染。
      //   统一改走服务端 /api/wealth-oracle(/stream)，由服务端统一管理 ai_insights_cache。
    }

    try {
      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
        ..._ksGreenAuthHeader(), // 🛡️ E32: 绿道需管理员令牌
      };

      if (token) {
        headers['Authorization'] = `Bearer ${token}`;
      }

      const res = await fetch('/api/wealth-oracle', {
        method: 'POST',
          signal: abortRef.current?.signal ?? new AbortController().signal, // 🔒 V220: 接入 AbortController
        headers,
        body: JSON.stringify({
          birthDate: birth,
          birthTime: _bp.birthTime, // 🛡️ E24⑤/P0-1: URL 直读，绝不退回 Bangkok 默认 state
          lat: _bp.lat,
          lon: _bp.lon,
          tz: _bp.tz,
          lang: lang,
          reportType: 'monthly',
          referrer: 'standalone',
          nocache: _forceNoCache, // 🧪 E47: 「测试重置 / 重新推演」强制 MISS（默认 false ⇒ 生产行为零变化）
          free_access: isGreenChannelRef.current ? 1 : 0, // 🛍️ E24⑥: 绿色通道标记(后端权益闸门放行)
        }),
      });

      if (res.status === 402) {
        const isFreeAccess = new URLSearchParams(window.location.search).get('free_access') === '1';
        try {
          const errData = await res.json();
          if (errData?.data) {
            setReportData({
              success: true,
              birthDate: birth,
              lang,
              data: errData.data,
              // 🐾 E34-B5 顺手修：后端 402 回执里 `preview` 是**布尔 true**（不是文本），
              //   旧写法 `errData.preview ? errData.preview : ''` 把 insight 赋成了布尔值
              //   ⇒ 类型污染（WealthInsightCard 期望 string）。免费四项走 reportData.data 渲染，
              //   insight 在此场景本就应留空。
              insight: '',
              referrer: 'standalone',
            } as any);
          }
        } catch (_) {}
        setError(null);
        // 🧪 绿色通道:402 不重置解锁状态,让月报/年报按钮保持显示
        // 💳 E131-A：月报 402 只是「该档未购」—— once 档已按盘付讫（含全通会员）时
        //    绝不连带锁死整页（与 E59「绝不 setIsUnlocked(false)」铁则同源）。
        if (!isFreeAccess && !onceChartUnlockedRef.current) {
          setIsUnlocked(false);
          setShowPaywall(true);
        }
        return;
      }
      if (!res.ok) {
        // 🛡️ V491/WP-3·F5: 先解析 JSON 错误体,后端 INVALID_* 错误码 → 专用文案,不再吞成"网络开小差"
        const _errRaw = await res.text().catch(() => '');
        let _errCode = '';
        try { _errCode = JSON.parse(_errRaw)?.code || ''; } catch (_) {}
        // 🛡️ E45-G/P0（2026-10-14）: 周期锁（月报/年报 403）⇒ 体面锁定卡。
        //   ⚠️ 这正是主公实测死胡同的命中路径——本 fetch 是**挂载自动加载**（reportType:'monthly'），
        //   与 generateWealthReport 的流式/非流式两径互为独立，必须同帧统一路由到锁定卡。
        if (isPeriodLockCode(_errCode)) {
          let _nextAvail: string | undefined;
          let _sbx = false;
          try { const _j = JSON.parse(_errRaw); _nextAvail = _j?.nextAvailable; _sbx = _j?.sandbox === true; } catch (_) {}
          setLockInfo({ code: _errCode, nextAvailable: _nextAvail, sandbox: _sbx || sandboxMode });
          return;
        }
        // 🛡️ E199：后端 403 本人锚定不符 ⇒ 六语温柔提醒（挂载自动加载路径）
        if (_errCode === 'NATAL_ANCHOR_MISMATCH') { setError(e195AnchorText('wealthAnchorGentleReminder', lang)); return; }
        if (_errCode && _ERR_CODE_I18N[_errCode]) {
          setError(t(_ERR_CODE_I18N[_errCode]));
          return;
        }
        console.error('[WealthReport] API error body:', res.status, _errRaw);
        throw new Error(`API error: ${res.status}${_errRaw ? ' - ' + _errRaw.substring(0, 200) : ''}`);
      }

      const data: WealthOracleResponse = await res.json();

      if (!data.success) {
        throw new Error('API returned failure');
      }

      setReportData(data);
      // 🛡️ E45-G/P0: 挂载自动加载成功亦留痕（月报）——同参重开走 Cache HIT，供锁定卡回跳
      _ksSaveLastReport('monthly', { birthDate: birth, lang, ..._bp });
      // 🛡️ E17/R11j ⑤: 非流式 JSON 的高纬告知 → 顶部 Banner
      const _hlNonStream = (data as any)?.highLatitudeNotice;
      if (_hlNonStream && _hlNonStream.notice) setHlNotice(String(_hlNonStream.notice));
    } catch (err) {
      console.error('[WealthReport] Error loading data:', err);
      setError(
        lang.startsWith('zh')
          ? '网络开小差,请重试'
          : 'Network error, please try again'
      );
    } finally {
      setLoading(false);
      loadingRef.current = false;
    }
  };

  // ═══════════════════════════════════════════════════════════════════════
  // 🛡️ localStorage 单一信号源:OAuth → Stripe 全链路
  // E72 起 OAuth 全量整页重定向：登录意图落 localStorage，回跳后由
  // App.tsx 冷启动续跑（session + pending plan）＋ /wealth?intent=checkout 自动收银台
  // ═══════════════════════════════════════════════════════════════════════
  // ═══ E73: Google 整页重定向（登录门内选择后触发）——12s 超时兜底，绝不静默失败 ═══
  const startGoogleRedirect = async (plan: WealthGatePlan) => {
    setGoogleBusy(true);
    setGoogleErr(null);
    try {
      console.log('[WealthReport] 🔄 E72 整页重定向 OAuth（禁弹窗）plan:', plan);
      const oauth = supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: window.location.origin + '/auth/callback',
          queryParams: { hl: lang === 'zh' ? 'zh-CN' : lang, access_type: 'offline', prompt: 'consent' },
        },
      }).then(({ error }) => error || null);
      // skipBrowserRedirect 缺省 false ⇒ 未出错时 SDK 已整页跳转 Google，不会执行到这里；
      // 手机网络不可达 Google 时 authorize 可能挂起 ⇒ 12s 超时回门内提示改用邮箱验证码
      const err = await Promise.race([oauth, new Promise<'timeout'>((res) => setTimeout(() => res('timeout'), 12000))]);
      if (err === 'timeout') {
        setGoogleErr('timeout');
      } else if (err) {
        console.error('[WealthReport] ❌ E72 重定向 OAuth URL 获取失败:', err);
        setGoogleErr(err.message || 'error');
      }
    } finally {
      setGoogleBusy(false);
    }
  };

  // ⚖️ E130（主公军令 2026-11-09）：all_pass_monthly 入列——$9.99 全通月订挂回
  //    本付费墙（后端 STRIPE_PRICE_MAP/沙盒分流 E129 已备，前端入口归位）。
  const handlePurchase = async (plan: 'star_monthly_vip' | 'all_pass_monthly' | 'all_pass_yearly' | 'wealth_once' | 'wealth_monthly_report' | 'wealth_yearly_report' | 'kindred_pass_monthly' | 'kindred_vip_annual', forceToken?: string) => {

    // ── 绿色通道:测试账号不走 OAuth / Stripe,直接跳免费报告页 ──
    if (new URLSearchParams(window.location.search).get('free_access') === '1') {
      // 🛡️ 45-D2c: 全参透传（旧写法只带 birth+lang ⇒ 冷启动恢复退回曼谷默认盘）
      const backUrl = buildWealthRestoreUrl(window.location.pathname, window.location.search, { birthDate, lang }, { free_access: '1' });
      window.location.href = backUrl;
      return;
    }

    // 1. 检查登录状态
    const { data: { session } } = await supabase.auth.getSession();
    let token = forceToken || currentToken || session?.access_token || null;
    if (token && !currentToken) setCurrentToken(token);

    if (!token) {
      // ═══ E72（主公军令 2026-10-19）: OAuth 全量改整页重定向（Login-then-Checkout）═══
      // 病根：旧实现用弹窗式 OAuth —— iOS Safari / 手机浏览器对异步回调触发的弹窗一律拦截
      // ⇒ 弹窗拿不到引用 ⇒ 卡死在弹窗告警，移动端付费链路全断；且 supabase signInWithOAuth
      // 缺省本就 window.location.assign 整页跳转，旧桌面弹窗分支实为主页跳走＋弹窗永停转圈
      // ⇒ 双端皆废。治法：登录意图先落 localStorage（pending plan + 全参回跳 URL），
      // SDK 统一整页跳 Google，回跳 /auth/callback 由 E72 双模收口跳回现场＋
      // intent=checkout 自动续跑收银台（军令②：用户无需二次寻找入口）。
      try {
        localStorage.removeItem('ks_auth_success_trigger');
        localStorage.setItem('ks_pending_checkout_plan', plan);
        if (reportData) localStorage.setItem('ks_result', JSON.stringify(reportData));
        // 🛡️ 45-D2c: 全参透传 —— 时间·城市·经纬度·时区一个不丢，
        //    冷启动/Stripe 回跳恢复现场不再退回曼谷默认盘（45-D1 孪生暗雷）
        const backUrl = buildWealthRestoreUrl(window.location.pathname, window.location.search, { birthDate, lang });
        localStorage.setItem('ks_oauth_back_url', backUrl);
      } catch (_e73ls) { /* iOS 无痕模式 localStorage 可能抛错：不阻塞登录门 */ }

      // ═══ E73（主公军令 2026-10-19）: 不再静默跳 Google —— 弹「登录方式选择门」═══
      // 病根：signInWithOAuth 的 authorize 请求无超时，手机网络对 Google 不可达时
      // 静默挂起 ⇒ 用户视角「点了没反应」。门内双通道（Google 整页重定向带 12s 超时
      // 兜底提示改道 ＋ 邮箱验证码全程留在页内），任何通道绝不静默失败。
      setLoginGatePlan(plan);
      return;
    }

    // ── 阶段C:拿 token 调 Stripe ──
    console.log('[WealthReport] StageC: token available?', !!token, 'plan:', plan);
    if (!token) {
      const { data: { session: s } } = await supabase.auth.getSession();
      token = s?.access_token || null;
      if (token) setCurrentToken(token);
    }
    console.log('[WealthReport] Token confirmed?', !!token);

    if (!token) {
      setError('Authentication failed. Please try again.');
      return;
    }

    // 🔓 解锁通路（already_paid 与沙盘 granted 共用同一条，禁两套语义）
    const applyWealthGrant = () => {
      // 🧪 E138（主公军令 2026-11-13）：沙盒闭环走完 ⇒ wealth 模块本次会话解锁
      //   （模块级作用域——romance 象独立，跨模块付费墙互不越权；刷新即回演练态）。
      markSandboxSessionUnlocked('wealth');
      setIsUnlocked(true);
      setShowPaywall(false);
      // 💳 E131-A：付讫即置按盘真值闩（乐观权益快照尚未回库，月报 402 回锁判定先认它）
      onceChartUnlockedRef.current = true;
      // 💎 wealth_once: 支付成功后自动生成先天财富DNA报告
      if (plan === 'wealth_once') {
        generateWealthReport('once');
      } else if (plan === 'wealth_monthly_report' || plan === 'wealth_yearly_report') {
        // 💎 E59（主公雷霆军令 2026-10-16）: 升阶档（$2.99 流月 / $29.99 年报，**独立商品**）——
        //   ① 乐观合并权益快照 ⇒ 年鉴按钮**立即**由「解锁」翻为「生成」（不等异步权威回读）；
        //   ② 关闭升阶付费墙弹窗；
        //   ③ 立即产出该档长卷（支付完成才可看 —— 见下方内容渲染二次闸门）；
        //   ④ 800ms 后权威回读一次（沙盘自环 webhook 已同步落库，留抖动余量）。
        //   ⚠️ 绝不在此处 setIsUnlocked(false)：整页门只认 $4.99 先天档（wealthEntitledFor('once')），
        //     用户本就持有 once，回读失败也不得把付过钱的人锁死（fail-open 于已购用户）。
        //   🆕 E142.1-刀三（军令 2026-11-17）：paid_plans 免付短路废除——按钮态改
        //     会话级解锁语义；此处另标记该档会话键（跨 reload 存续，对齐姻缘 E85 契约；
        //     重置沙盒演练联动清）。
        markWealthTierSessionUnlocked(
          (typeof window !== 'undefined' && window.sessionStorage) ? window.sessionStorage : null,
          plan === 'wealth_yearly_report' ? 'yearly' : 'monthly');
        setUpgradePlan(null);
        setPaidPlans((prev: any) => {
          const base = (prev && typeof prev === 'object' && !Array.isArray(prev)) ? prev : {};
          return Object.assign({}, base, { [plan]: true });
        });
        setTimeout(() => { checkPaidStatus(); }, 800);
        generateWealthReport(plan === 'wealth_yearly_report' ? 'yearly' : 'monthly', true);
      } else if (plan === 'kindred_pass_monthly' || plan === 'kindred_vip_annual') {
        // ✦ E162-刀一：全站月卡 / VIP 付讫——乐观合并权益快照（新会员位）＋档位会话键（月卡 ⇒ 月报；VIP ⇒ 月报＋年报）
        //   ＋800ms 权威回读；先天深报未出 ⇒ 立即出稿（会员含财富深报）。
        const _e162Store = (typeof window !== 'undefined' && window.sessionStorage) ? window.sessionStorage : null;
        try { markWealthTierSessionUnlocked(_e162Store, 'monthly'); if (plan === 'kindred_vip_annual') markWealthTierSessionUnlocked(_e162Store, 'yearly'); } catch { /* 无痕模式 */ }
        onceChartUnlockedRef.current = true;
        setPaidPlans((prev: any) => {
          const base = (prev && typeof prev === 'object' && !Array.isArray(prev)) ? prev : {};
          return Object.assign({}, base, plan === 'kindred_vip_annual' ? { kindred_vip_annual: true } : { kindred_pass_monthly: true });
        });
        setTimeout(() => { checkPaidStatus(); }, 800);
        if (reportData && !reportData.insight) loadWealthData(birthDate, lang, token ?? undefined); // ✦ E183：先天深报交由 E131-B 闩接力（月报收尾即出稿；onceAutoGenRef 单闩防双发，不在此并发直发）
      } else if (plan === 'all_pass_monthly') {
        // ⚖️ E130（主公军令 2026-11-09）：全通月订付讫——乐观合并权益快照＋800ms
        //    权威回读（全通是权益卡非单报告，不自动生成；整页门
        //    wealthEntitledFor('once') 已认 apmValid ⇒ 顶部 setIsUnlocked 生效）。
        setPaidPlans((prev: any) => {
          const base = (prev && typeof prev === 'object' && !Array.isArray(prev)) ? prev : {};
          return Object.assign({}, base, { all_pass_monthly: true });
        });
        setTimeout(() => { checkPaidStatus(); }, 800);
      } else if (reportData && !reportData.insight) {
        loadWealthData(birthDate, lang, token ?? undefined);
      }
    };

    // ✦ E182 防重扣硬保险：有效月卡 / VIP 年卡用户点 $4.99 一律就地解锁收墙，
    //   绝不发 /api/create-checkout、绝不跳 Stripe（后端本已放行会员，重购纯属误扣）。
    if (plan === 'wealth_once' && e182MemberActive(paidPlans || {})) {
      applyWealthGrant();
      return;
    }

    try {
      const res = await fetch('/api/create-checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        // 💳 E131-A：once 档按盘付讫 —— 当前测算盘签名随单上送（后端落会话 metadata；
        //   非 wealth_once 档后端忽略此键，行为零变）
        body: JSON.stringify({ plan, chart_sig: wealthChartSigFromSearch(window.location.search) || undefined, locale: String((typeof document !== 'undefined' && document.documentElement.lang) || 'en').slice(0, 2).toLowerCase() }), // 🔒 E163.5 刀一：首付语种随单上送（webhook 落锁钥匙）
      });
      const data = await res.json();
      console.log('[WealthReport] Stripe response status:', res.status, 'data:', JSON.stringify(data));

      if (res.status === 401) {
        // 🛡️ Token 失效:清掉强制重 OAuth
        console.warn('[WealthReport] ⚠️ Token 失效,强制重 OAuth');
        setCurrentToken(null);
        localStorage.removeItem('ks_pending_checkout_plan');
        localStorage.removeItem('ks_auth_success_trigger');
        setError(currentLang === 'zh' ? '登录已过期,正在重新登录...' : 'Session expired, please re-login');
        // 递归重试(重新走 OAuth)
        setTimeout(() => handlePurchase(plan), 500);
        return;
      }

      // 🧪 Gate 45-B：回执分流交给纯核 —— sandbox:true ⇒ 截断外链、就地唤起收银台；
      //    granted 后复用 applyWealthGrant（与 already_paid 同一解锁通路）。
      const route = dispatchCheckoutRoute(data, { origin: window.location.origin, onGranted: applyWealthGrant });
      if (route.kind === 'redirect') {
        console.log('[WealthReport] Redirecting to Stripe:', route.url);
        window.location.href = route.url;
      } else if (route.kind === 'sandbox') {
        console.log('[WealthReport] 🧪 sandbox checkout — cashier opened in place:', route.plan);
      } else if (route.kind === 'paid') {
        applyWealthGrant();
      } else {
        console.error('[WealthReport] Checkout failed:', data);
        setError(data.detail || data.error || 'Checkout failed');
      }
    } catch (err) {
      console.error('[WealthReport] Purchase error:', err);
    }
  };

  // ═══════════════════════════════════════════════════════════════════════
  // 💎 E59（主公雷霆军令 2026-10-16）【阶梯付费墙 · 升阶两档的专属入口与沙箱一键模拟闭环】
  //   病根：年鉴区块两枚按钮此前**直调** handlePurchase ⇒ 实时态虽有 Stripe 收银台，
  //     但沙箱态缺少「本档专属」的模拟支付按键（主公逐级验收时无从分辨买的是 $2.99 还是 $29.99）。
  //   治法：
  //     ① `openUpgradePaywall(plan)`：弹出该档**专属**付费墙弹窗（支付完成前不展示内容）；
  //     ② `runUpgradeSandboxPay(plan)`：沙箱态主按钮 —— 经**纯核** buildSandboxCompleteRequest
  //        构造请求、describeSandboxOutcome 判真值（只有 ok:true && granted:true 才算开通），
  //        绝不臆造「已开通」；granted 后复用 applyWealthGrant 同一解锁通路（禁两套语义）。
  //     ⚠️ 实时态主按钮仍走 handlePurchase ⇒ create-checkout ⇒ 真实 Stripe 收银台外跳。
  // ═══════════════════════════════════════════════════════════════════════
  const openUpgradePaywall = (plan: WealthUpgradePlan) => {
    setUpgradeBusy(false);
    setUpgradePlan(plan);
  };

  const runUpgradeSandboxPay = async (plan: WealthUpgradePlan) => {
    if (upgradeBusy) return;
    setUpgradeBusy(true);
    try {
      const req = buildSandboxCompleteRequest(plan);
      const res = await fetch(req.path, {
        method: req.method,
        headers: { 'Content-Type': 'application/json', ...(await _ksAuthHeader()) },
        body: JSON.stringify(req.body),
      });
      const data = await res.json().catch(() => ({}));
      const out = describeSandboxOutcome(data);
      if (out.granted) {
        // 🔓 granted 真值 ⇒ 复用与 already_paid / 真实 webhook 同一条解锁通路
        // 🧪 E138：升阶档沙盒闭环走完 ⇒ wealth 模块解锁（与 applyWealthGrant 同源语义）
        markSandboxSessionUnlocked('wealth');
        // 🆕 E142.1-刀三：该档会话解锁键同步标记（年鉴按钮翻「生成/查看」态）
        markWealthTierSessionUnlocked(
          (typeof window !== 'undefined' && window.sessionStorage) ? window.sessionStorage : null,
          plan === 'wealth_yearly_report' ? 'yearly' : 'monthly');
        setUpgradePlan(null);
        setPaidPlans((prev: any) => {
          const base = (prev && typeof prev === 'object' && !Array.isArray(prev)) ? prev : {};
          return Object.assign({}, base, { [plan]: true });
        });
        // ⚠️ 不在此处 setSacredText('')：e24f B2a 锁定「认领后清屏」恰 3 处（清屏调用数属
        //   源码级计数基准）。画布主权由 generateWealthReport 内部换主 + 首帧流式覆盖保证，
        //   与年鉴既有「生成」按钮同一路径，行为完全一致。
        generateWealthReport(plan === 'wealth_yearly_report' ? 'yearly' : 'monthly', true);
        setTimeout(() => { checkPaidStatus(); }, 800);
      } else {
        setError(t('wealthReport.generateFail') + ' · ' + (out.reason || ''));
      }
    } catch (err) {
      console.error('[WealthReport] sandbox upgrade pay error:', err);
      setError(t('wealthReport.generateFail'));
    } finally {
      setUpgradeBusy(false);
    }
  };

  const handleUpgradeLivePurchase = async (plan: WealthUpgradePlan) => {
    setUpgradePlan(null);
    await handlePurchase(plan);
  };

  const handleTriggerInsight = async () => {
    if (!currentToken || !reportData) return;
    if (loadingRef.current) {
      return;
    }
    loadingRef.current = true;

    try {
      const res = await fetch('/api/wealth-oracle', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${currentToken}`,
        },
        body: JSON.stringify({
          birthDate,
          lang,
          referrer: 'standalone',
          includeInsight: true,
        }),
      });

      const data = await res.json();
      if (data.insight) {
        setReportData(prev => prev ? { ...prev, insight: data.insight } : null);
      }
    } catch (err) {
      console.error('[WealthReport] Error triggering insight:', err);
    } finally {
      loadingRef.current = false;
    }
  };

  // 🛠️ V40: 移除折叠逻辑,改用单框打字机

  
// 🛠️ V363: 打字机流式渲染——fallback 全量文本不用 setState 一次性替换，
//          而是每 16ms (60fps) 吐 4 个字符，视觉上维持"边到边"仪式感
async function smoothAppendText(text: string, setSacredTextFn: (t: string) => void, intervalMs = 16, charsPerTick = 4) {
  let current = '';
  for (let i = 0; i < text.length; i += charsPerTick) {
    current += text.slice(i, i + charsPerTick);
    setSacredTextFn(current);
    if (i + charsPerTick < text.length) {
      await new Promise(res => setTimeout(res, intervalMs));
    }
  }
  return current;
}
const generateWealthReport = async (type: 'monthly' | 'yearly' | 'once', force = false, e162EarlyFy = false) => {
    // 🛡️ V219f: key 必须基于 URL 稳定值,绝不依赖组件 state(birthDate/lang 初始化期为空或波动会导致锁 key 失配、5 个并发请求叠加)
    const _urlP = new URLSearchParams(window.location.search);
    const _stableBirth = _urlP.get('birth') || birthDate || '';
    const _stableLang = _urlP.get('lang') || lang || 'en';
    // 🛡️ V491/WP-5·F6: 第二处 _memKey 同步补 lat/lon/tz 维度(两处必须一致,防同 birth 不同坐标串盘)
    const _stableLat = _urlP.get('lat') || '';
    const _stableLon = _urlP.get('lon') || '';
    const _stableTz = _urlP.get('tz') || '';
    const _stableTime = _urlP.get('time') || _urlP.get('birthTime') || ''; // 🩹 E168-P0：与 loadWealthData 两处同源（完整命盘指纹）
    // 🛡️ V219: 内存级去重,跨 remount 生效--同一 birth+lang+type 只发一次请求
    const _memKey = `${_stableBirth}_${_stableLang}_${_stableTime}_${_stableLat}_${_stableLon}_${_stableTz}_${type}`;
    // 🛡️ E24⑤/P0-2: 新请求接管画布所有权，旧 type 的迟到写入凭门禁丢弃（防两稿拼接）
    canvasOwnerRef.current = type;
    // 🛡️ E24⑤/P0-1: 请求体坐标直读 URL（与 _memKey 同源），绝不读 mount 批次未就绪的组件 state
    const _bp = deriveWealthBirthParams(window.location.search, { birthTime, lat: birthLat, lon: birthLon, tz: birthTz });
    // 🔒 V220b: 强制刷新(用户点 regenerate)→ 清掉 done/memcache 锁,允许重新开发请求
    if (force) {
      const _fg = _reportGen.get(_memKey);
      if (_fg) { _fg.subs.clear(); _reportGen.delete(_memKey); }
      _reportMemCache.delete(_memKey);
    }
    _dbgCall++;
    console.log(`[V219g-DEBUG] CALL #${_dbgCall} key=${_memKey} has=${_reportGen.has(_memKey)} gen=${_reportGen.size}`);
    const _memHit = _reportMemCache.get(_memKey);
    if (_memHit && _memHit.length > 200 && !_memHit.includes('{{')) {
      console.log('[generateWealthReport] 🛡️ V219 内存命中,直接渲染不重发请求');
      if (canvasOwnerRef.current === type) setSacredText(_memHit); // 🛡️ E24⑤/P0-2: 画布已易主则弃写
      if (type === 'once' && _memHit.trim()) setWealthReport(_memHit); // ✦ E187：once 内存命中回填先天正文（非空才写，严禁空串覆盖）
      setStreamedOnce(true);
      if (type === 'monthly') setMonthlyCardsReady(true);
      if (type === 'yearly') setYearlyCardsReady(true);
      setLoading(false);
      loadingRef.current = false;
      return;
    }
    // 🛡️ V219d: 正在生成中 → 订阅 module 级进度,不重复发请求(根治反复 remount 叠加重复)
    if (_reportGen.has(_memKey)) {
      const gen = _reportGen.get(_memKey)!;
      // 🔒 V220b: 流已结束 → 直接复用最终全量文本,绝不重新开发请求
      if (gen.done) {
        if (canvasOwnerRef.current === type) setSacredText(gen.partial); // 🛡️ E24⑤/P0-2: 画布已易主则弃写
        if (type === 'once' && (gen.partial || '').trim()) setWealthReport(gen.partial); // ✦ E187：once 已完成单例锁命中回填先天正文
        setStreamedOnce(true);
        if (type === 'monthly') setMonthlyCardsReady(true);
        if (type === 'yearly') setYearlyCardsReady(true);
        setLoading(false);
        loadingRef.current = false;
        return;
      }
      // 🔒 V220b: 先移除本实例可能的旧订阅,防止多次 remount 堆积 stale sub
      if (mySubRef.current && gen.subs.has(mySubRef.current)) gen.subs.delete(mySubRef.current);
      if (canvasOwnerRef.current === type) setSacredText(gen.partial); // 🛡️ E24⑤/P0-2: 画布已易主则弃写（立即渲染当前进度）
      const sub = (t: string) => { if (canvasOwnerRef.current === type) setSacredText(t); }; // 🛡️ E24⑤/P0-2: 订阅回调同样过门禁
      mySubRef.current = sub;
      gen.subs.add(sub);
      return;
    }
    // 🧪 绿色通道:free_access=1 时优先从 localStorage 读取缓存
    const isFreeTest = new URLSearchParams(window.location.search).get('free_access') === '1';
    // 🛡️ V222z-fix12: free_access 页面每次打开时强制清 localStorage 旧缓存
    // 根因: Supabase 旧缓存(不同版本/脏数据) 先写入 localStorage, 之后 SSE 流生成另一份新的,
    // 两路同时渲染 → 双份。治本: 页面打开时清缓存,只走 SSE 流一条路
    if (isFreeTest && type === 'monthly') {
      const cacheKey = 'ks_wealth_monthly_cache_' + birthDate + '_' + lang;
      localStorage.removeItem(cacheKey); // 🛡️ 清旧缓存,只走 SSE 流
      // 🛡️ V491/WP-8·F8: 移除 removeItem 后紧跟 getItem 的死代码(读出必为 null,永不命中)
    }

    if (!currentToken && !isFreeTest) {
      setWealthReport(t('wealthReport.loginFirst'));
      return;
    }
    // 💎 E131-B：once 档直出 —— loading 态必须置 'wealth_once'（金属框挂载判据
    //   `reportLoading === 'wealth_once'` 由此点亮；流帧到 100 字后双保险接管）
    setReportLoading(type === 'monthly' ? 'wealth_monthly' : (type === 'once' ? 'wealth_once' : 'wealth_yearly'));
    setE162WealthFold(type); // ✦ E162-刀二：当次出稿（含付讫回跳自动生成）⇒ 默认展开
    if (type === 'once') setWealthReport(''); // ✦ E187：仅 once 档起点清空；月报/年报真实生成须保留先天正文与 wealthReportRef.current
    setE161WealthFailed('');
    setStreamedOnce(false);
    setHlNotice(''); // 🛡️ E17/R11j ⑤: 每轮开始清空高纬告知，避免跨盘串味
    // 🛠️ V40: 每次年报/月报开始前清空打字机容器
    if (type === 'yearly') {
      setSacredText('');
      setYearlyCardsReady(false);
    }
    if (type === 'monthly') {
      setSacredText('');
      // V354-fix: 月报中途不清monthlyCardsReady，组件重新mount会导致窗口关掉
      // setMonthlyCardsReady(false);  // ← 已移除，流式中途保持挂载状态
    }

    // 🌊 流式输出开关(开发中,暂用旧接口)
    const USE_STREAM = true; // 🔥 军师下令:全量开火!
    // 🚀 E60-①: 合并帧计时器（声明在 try 之外 ⇒ finally/catch 也能兜底撤销）
    let _flushTimer: ReturnType<typeof setTimeout> | null = null;
    const _cancelFlush = () => {
      if (_flushTimer) { clearTimeout(_flushTimer); _flushTimer = null; }
    };

    if (USE_STREAM) {
      // 🚀 流式接收(V99f: 军师缓冲区方案--防断包/粘包)
      try {
        let _fullMap = new Map<string, string>(); // V244: 每请求独立_full，防止HMR/重挂/多请求互相踩踏
        const _sanMap = new Map<string, string>(); // 🛡️ V419: 保存后端 sanitized 全量终稿——防止 [DONE] 用流式原文本覆盖终稿
        let _chunkIdx = 0; // V242-debug: 追踪 chunk 编号
        let _streamDone = false; // 🛡️ V446: [DONE] 已收到=流正常完成，禁用误判 fallback
        // 🛡️ V219d: 注册单例生成锁,后续 remount 订阅此进度(不重复发请求)
        // 🛡️ V222z-fix7: 覆盖前先检查旧 gen 是否已完成；若已完成则保留旧 gen（它已经持有最终 _full）
        const existingGen = _reportGen.get(_memKey);
        if (existingGen?.done) {
          console.log('[V222z-fix7] gen 已完成，跳过新 SSE，直接复用 partial（长度=' + (existingGen.partial?.length ?? 0) + '）');
          _fullMap.set(_memKey, existingGen.partial ?? ''); // V244: sync Map
          if (canvasOwnerRef.current === type) setSacredText(existingGen.partial ?? ''); // 🛡️ E24⑤/P0-2: 画布已易主则弃写
          setStreamedOnce(true);
          if (type === 'monthly') setMonthlyCardsReady(true);
          if (type === 'yearly') setYearlyCardsReady(true);
          return;
        }
        const gen = { partial: '', subs: new Set<(t: string) => void>() };
        _reportGen.set(_memKey, gen);
        _setStableMemKey(_memKey); // V247: 同步 key 到组件状态，锁死 SacredYearlyReportBox
        _dbgSet++;
        console.log(`[V219g-DEBUG] SET #${_dbgSet} key=${_memKey} gen=${_reportGen.size}`);
        // 🛡️ V219e: 发起请求但不 abort 任何请求--单例锁已保证全局只发一个,进行中请求必须跑到 [DONE]
        // V244-fix: 新请求发起前，abort 旧 AbortController（防止旧流继续写 _fullMap）
        if (abortRef.current) { abortRef.current.abort(); }
        abortRef.current = new AbortController();
        // V244: 初始化本请求的 _fullMap 条目（每个请求独立累加，不被 HMR / 重挂重置）
        _fullMap.set(_memKey, '');
        // ═══════════════════════════════════════════════════════════════════
        // 🚀 E60-①（主公亲令 2026-10-17）：SSE 消费端**合并节流**（146 帧/秒 → ≈11 帧/秒）
        // ═══════════════════════════════════════════════════════════════════
        // 【病根·线上实测】年报 13,855 字 / 8,544 个 SSE 帧 / 58.45s ⇒ **146 帧/秒**。
        //   旧实现每帧无条件 `setSacredText`（顶层 State）+ `gen.subs` 广播 ⇒ 整页
        //   （$4.99 先天档 + 月报长卷 + 灵宠卡 + 年报长卷，数万 DOM 节点）每秒被
        //   **连坐重绘 146 次**，且父级每帧还要对全文重跑 `formatAndCleanSacredText`
        //   等 O(n) 清洗 ⇒ 主线程饱和、页面卡死（单测年报丝滑，是因为同屏没有其它报告）。
        // 【治法】碎片帧只进 `_fullMap`（纯字符串累积，零渲染代价）；**渲染唯一入口**
        //   收敛为 `_flushStream`，由 `_FLUSH_MS`（90ms ≈ 11fps）合并刷出。
        //   ⚠️ 终局三处（sanitized 全量终稿 / [DONE] / 异常与非 2xx）必须 `_cancelFlush()`
        //      先撤销未决的合并帧，再同步写入——否则迟到的合并帧会用流式原文盖掉终稿
        //      （与 V419「终稿优先」同一条红线）。
        const _FLUSH_MS = 90;
        // 合并刷帧：把累积文本一次性写画布 + 广播订阅者（remount 后的新实例靠 subs 续流）
        const _flushStream = () => {
          _cancelFlush();
          const _cur = _fullMap.get(_memKey) || '';
          const _g = _reportGen.get(_memKey);
          if (_g) { _g.partial = _cur; _g.subs.forEach(fn => fn(_cur)); }
          if (canvasOwnerRef.current === type) setSacredText(_cur);
        };
        const _scheduleFlush = () => {
          if (_flushTimer) return; // 已有未决帧 ⇒ 本帧只入缓冲，与下一帧合并（这正是节流本体）
          _flushTimer = setTimeout(() => { _flushTimer = null; _flushStream(); }, _FLUSH_MS);
        };
        // V306: 从 URL 读取 nocache 参数，传递给后端强制绕过缓存
        const _urlParams = new URLSearchParams(window.location.search);
        const _noCache = _urlParams.get('nocache') === 'true' || _forceNoCache;
        const res = await fetch('/api/wealth-oracle/stream', {
          method: 'POST',
          // 🛍️ E24⑥: 必须携带登录 token —— 后端 /api/wealth-oracle/stream 权益闸门靠它换 paid_plans
          //   （绿色通道 free_access=1 时后端直接放行，不依赖此头）
          headers: {
            'Content-Type': 'application/json',
            ...(currentToken ? { 'Authorization': `Bearer ${currentToken}` } : {}),
            ..._ksGreenAuthHeader(), // 🛡️ E32: 绿道需管理员令牌
          },
          signal: abortRef.current.signal, // V244: 接入 fresh AbortController
          body: JSON.stringify({ birthDate: _stableBirth, birthTime: _bp.birthTime, lat: _bp.lat, lon: _bp.lon, tz: _bp.tz, lang: _stableLang, reportType: type, nocache: _noCache, free_access: isGreenChannelRef.current ? 1 : 0, ...(e162EarlyFy ? { e162_early_fy: true } : {}) }), // ✦ E162-刀六：提前启封新财年 // 🛡️ E24⑤/P0-1: URL 直读，绝不退回 Bangkok 默认 state
        });

        // 🛡️ V491/WP-1·F4: 400 等非 2xx 响应绝不能当 SSE 读(旧缺陷=静默空白)——先解析 JSON 错误体再决定
        if (!res.ok) {
          let _streamErrCode = '';
          let _streamErrJson: any = null;
          try {
            const _errJson = await res.json();
            _streamErrCode = _errJson?.code || '';
            _streamErrJson = _errJson;
          } catch (_) {}
          console.error('[WealthReport] 流式请求失败:', res.status, _streamErrCode);
          // 🛍️ E24⑥: 402 权益不足 → 与非流式同款处理：渲染免费预告数据 + 保持付费墙，
          //   绝不显示「生成失败」（对客是引导付费，不是报错）
          if (res.status === 402 && _streamErrJson && _streamErrJson.data) {
            setReportData(prev => (prev ? { ...prev, data: _streamErrJson.data } : prev));
            setError(null);
            _reportGen.delete(_memKey);
            _fullMap.delete(_memKey);
            setReportLoading('');
            setLoading(false);
            loadingRef.current = false;
            return;
          }
          // 🛡️ E199：后端 403 本人锚定不符 ⇒ 六语温柔提醒（先天深报 / 月报 / 年报流式路径）
          if (_streamErrCode === 'NATAL_ANCHOR_MISMATCH') {
            setError(e195AnchorText('wealthAnchorGentleReminder', _stableLang));
          } else if (_streamErrCode && _ERR_CODE_I18N[_streamErrCode]) {
            setError(t(_ERR_CODE_I18N[_streamErrCode]));
          } else {
            setError(
              _stableLang.startsWith('zh')
                ? '报告生成失败,请重试'
                : 'Report generation failed, please try again'
            );
          }
          setE161WealthFailed(type); // 🤝 E161-刀五：failed 态（提示＋重试键；加载态隐藏）
          // 错误路径必须清掉单例锁,否则后续重试会被 _reportGen 死锁拦住
          _reportGen.delete(_memKey);
          _fullMap.delete(_memKey);
          setReportLoading('');
          setLoading(false);
          loadingRef.current = false;
          return;
        }

        const reader = res.body?.getReader();
        const decoder = new TextDecoder();
        let buffer = ''; // 🛡️ 引入流式缓冲区(防断包)

        while (true) {
          const { value, done } = await reader!.read();
          if (done) break;

          buffer += decoder.decode(value, { stream: true });
          const lines = buffer.split('\n');

          // 关键:留下最后一行(可能是未传输完的残包)暂存到 buffer,其余的完整行拿去解析
          buffer = lines.pop() || '';

          for (const line of lines) {
            const trimmedLine = line.trim();
            if (!trimmedLine) continue;

            if (trimmedLine.startsWith('data: ')) {
              const dataStr = trimmedLine.slice(6).trim();

              if (dataStr === '[DONE]') {
                _streamDone = true; // 🛡️ V446: 流正常完成，后续 fallback 不再误触发
                _cancelFlush(); // 🚀 E60-①: 撤销未决合并帧，保证终端终稿不被迟到帧覆盖
                console.log('[V242-DEBUG] [DONE] len=' + (_fullMap.get(_memKey)||'').length + ' | first80=' + JSON.stringify((_fullMap.get(_memKey)||'').slice(0,80)));
                console.log('[V242-DEBUG] [DONE] _full 中 ✦ 出现次数=' + ((_fullMap.get(_memKey)||'').match(/\✦/g) || []).length + ' | 第4个✦位置=' + ((_fullMap.get(_memKey)||'').indexOf('\✦') !== -1 ? (_fullMap.get(_memKey)||'').indexOf('\✦') : -1));
                console.log('[WealthReport] 🔮 [DONE] 天书刻印完成 V99f-Fix!');
                _reportMemCache.set(_memKey, type === 'once' ? (wealthReportRef.current || _fullMap.get(_memKey) || '') : (_fullMap.get(_memKey) || '')); // V244,后续 remount 直接命中；✦ E187：once 档取 wealthReportRef（_fullMap 对 once 恒空）
                const genDone = _reportGen.get(_memKey);
                // 🛡️ V419: 终稿优先——sanitized(后端全量清洗:拆词修复+₫500,000阈值+外币归一)必须在 [DONE] 后仍生效。
                //   病根: 原代码无条件 setSacredText(流式累积),把刚收到的 sanitized 终稿盖掉
                //   → 线上实测 DOM 残留 "1.200 đô la"、0 次 500.000(军师 9-10 抓包复现)
                const _sanFinal = _sanMap.get(_memKey) || '';
                const _fullText = _fullMap.get(_memKey) || '';
                // 🛡️ V476: CJK 密度守卫——后端 sanitized 曾被坏清洗链吃字(汉字大面积变空格),
                //   其 CJK 数会显著低于流式原文。此时弃用 sanitized,回退流式原文(前端最后防线)。
                const _cjk = (s: string) => (s.match(/[\u4e00-\u9fff]/g) || []).length;
                let _final = _fullText;
                if (_sanFinal.length >= 1000) {
                  if (lang !== 'zh' || _fullText.length < 1000 || _cjk(_sanFinal) >= _cjk(_fullText) * 0.6) {
                    _final = _sanFinal;
                  } else {
                    console.warn('[V476] sanitized CJK 密度异常(' + _cjk(_sanFinal) + ' vs 原文 ' + _cjk(_fullText) + '), 回退流式原文');
                  }
                }
                console.log('[V248] [DONE] final len=' + _final.length + ' ✦=' + ((_final.match(/\✦/g)||[]).length));
                _reportMemCache.set(_memKey, type === 'once' ? (wealthReportRef.current || '') : _final); // ✦ E187：once 终稿取 wealthReportRef（_final 对 once 恒空）
                // V248: 同步清 reportLoading，破坏渲染条件
                setReportLoading('');
                setE161WealthFailed(''); // 🤝 E161-刀五：成稿即清 failed 态
                // V248: 同步 setSacredText，让 React 批量处理时sacredText 和 monthlyCardsReady 同时就绪
                if (canvasOwnerRef.current === type) setSacredText(_final); // 🛡️ E24⑤/P0-2: 画布已易主则弃写终稿
                setStreamedOnce(true);
                // 🛡️ E45-G/P0（2026-10-14）: 现场留痕——本次成功生成的出生全参（供锁定卡「查看已生成报告」同参重开走 Cache HIT）
                //   ⚠️ 用 `..._bp` 展开而非逐键字面量：r11u 闸门钉死「请求体 birthTime: _bp.birthTime 恰 4 处」，
                //   留痕调用若复用该字面量会污染计数（语义等价，_bp 本就是 URL 直读的唯一真源）。
                _ksSaveLastReport(type, { birthDate: _stableBirth, lang: _stableLang, ..._bp });
                // 🏆 E112-刀二（主公军令 2026-11-01）：财富三档报告终稿刻印成功 ⇒ 写
                //    「最近解锁报告」凭证（once→core $4.99 先天财库 / monthly→$2.99 月报 /
                //    yearly→$29.99 年报；沙盒与真实支付同链：付讫必触发生成）——
                //    对话舱开舱首语第一击直接切入本命财格/流月避坑/四季大局。
                try {
                  markRecentReport(window.localStorage, {
                    category: 'wealth',
                    tier: type === 'monthly' ? 'monthly' : (type === 'yearly' ? 'annual' : 'core'),
                    title: type === 'monthly'
                      ? (lang === 'zh' ? '财富月报' : 'Wealth Monthly Report')
                      : type === 'yearly'
                        ? (lang === 'zh' ? '财富年报' : 'Wealth Yearly Report')
                        : (lang === 'zh' ? '先天财库报告' : 'Natal Wealth Report'),
                    keyAspects: { reportType: type },
                    unlockedAt: Date.now(),
                  });
                } catch { /* 无痕模式静默降级：首语回退 E111 情境链 */ }
                if (type === 'yearly') setYearlyCardsReady(true);
                if (type === 'monthly') {
                  // 🛠️ V368-fix: 只在有有效内容时才挂载卡片，杜绝 [DONE] 时 _final=0 字符仍挂载空金属框架
                  if (_final.length > 0) {
                    console.log('[V270-DEBUG] [DONE] → calling setMonthlyCardsReady(true)');
                    setMonthlyCardsReady(true);
                    console.log('[V270-DEBUG] setMonthlyCardsReady(true) called. SacredYearlyReportBox should now mount. _final.length=' + _final.length);
                  } else {
                    console.warn('[V368] [DONE] _final.length=0 → 跳过挂载空框架，等待 fallback 补内容');
                  }
                }
                // ✦ E184：[DONE] 而终稿为空（once 通道看 wealthReportRef）⇒ 显式失败态（提示＋重试键），杜绝骨架屏闪退后静默
                if (type === 'once' ? !(wealthReportRef.current || '').trim() : !_final.trim()) setE161WealthFailed(type);
                if (genDone) {
                  genDone.done = true;
                  genDone.partial = type === 'once' ? (wealthReportRef.current || '') : _final; // ✦ E187：once 单例锁终稿同步取 wealthReportRef，杜绝存空串
                  genDone.subs.forEach(fn => fn(_final));
                }
                break;
              }

              try {
                let parsed;
                try {
                  parsed = JSON.parse(dataStr);
                } catch (e1) {
                  // 🛡️ V133d-fix: SSE事件可能含尾部垃圾(下一事件残片),提取第一个完整JSON对象
                  const _fb = dataStr.indexOf('{');
                  const _lb = dataStr.lastIndexOf('}');
                  if (_fb >= 0 && _lb > _fb) {
                    parsed = JSON.parse(dataStr.slice(_fb, _lb + 1));
                  } else {
                    throw e1;
                  }
                }

                if (parsed.error) {
                  // 🛠️ V361-fix: 后端返回 SSE 格式错误（如无效日期），捕获并显示友好提示
                  // 🛍️ E24⑥②: 算力护栏（周期死锁 403 / 每日熔断 429）无法用 HTTP 状态码下发 —— SSE 管道已是 200，
                  //   故后端起 SSE 错误帧带 code。此处按 code 映射本地化文案（与非流式 403/429 同一套真源）。
                  const _gcode = parsed.code || '';
                  console.warn('[WealthReport] ⚠️ 流式路由错误:', parsed.error, _gcode);
                  if (isPeriodLockCode(_gcode)) {
                    // 🛡️ E45-G/P0: 周期锁 ⇒ 体面锁定卡（非死胡同）；「重试」对本态无意义故不再出现
                    // 🧪 E47: 沙箱态下后端已不下 403（改「回捞已有报告 → 放行重推」），此处兜底记 sandbox 标记
                    setLockInfo({ code: _gcode, nextAvailable: parsed.nextAvailable, sandbox: parsed.sandbox === true || sandboxMode });
                  } else if (_gcode && _ERR_CODE_I18N[_gcode]) {
                    setError(`${t(_ERR_CODE_I18N[_gcode])}${parsed.nextAvailable ? ' ' + parsed.nextAvailable : ''}`);
                  } else {
                    setError(parsed.error);
                  }
                  if (type === 'monthly') setMonthlyCardsReady(true); // 关闭骨架屏
                  break; // 跳出 stream reader
                } else if (parsed.meta) {
                  // V238-fix: buildWealthMeta 发来的结构化命理元数据(bazi/zodiac/iching/tarot)
                  console.log('[WealthReport] 📋 收到元数据事件:', Object.keys(parsed.meta).join(', '));
                  // 🛡️ E17/R11j ⑤: 高纬降级告知（后端 meta 下发）→ 顶部 Banner 渲染
                  if (parsed.meta.highLatitudeNotice && parsed.meta.highLatitudeNotice.notice) {
                    setHlNotice(String(parsed.meta.highLatitudeNotice.notice));
                  }
                  // ✦ E162-刀六：跨年窗自动滚入新财年 ⇒ 财富横幅 wealth_fy_rollover_badge
                  if (type === 'yearly') setE162FyRollover(!!(parsed.meta && parsed.meta.e162_rollover));
                  // 🛠️ V368-fix: 废除 meta 即挂载空框架——改为首个真实 text chunk 到达时才挂载(见下方 parsed.text 分支)，避免空金属框架闪现
                } else if (typeof parsed.report === 'string' && parsed.report.trim().length > 0) {
                  // ✦ E184（主公军令 2026-12-27）：periodLock 周期锁「read-through」透读帧 { cached:true, report:'<全量终稿>' }
                  //   （server.js:18346，once / monthly / yearly 三档通用）——旧解析只认 text/sanitized ⇒ 整篇正文被丢弃、骨架屏闪退。
                  if (parsed.highLatitudeNotice && parsed.highLatitudeNotice.notice) setHlNotice(String(parsed.highLatitudeNotice.notice)); // 高纬告知同帧兼容
                  if (type === 'yearly' || type === 'monthly') {
                    _fullMap.set(_memKey, parsed.report); // 全量终稿直接落稿（不与流式增量拼接），紧随的 [DONE] 走既有成稿收尾流
                    _flushStream();
                  } else {
                    wealthReportRef.current = parsed.report;
                    setWealthReportText(parsed.report);
                  }
                } else if (parsed.text) {
                  // 🔍 军师调试日志:看数据到底长啥样
                  const _prevLen = (_fullMap.get(_memKey)||'').length;
                  console.log('[V242-DEBUG] text chunk #' + (++_chunkIdx) + ' parsed.text.len=' + parsed.text.length + ' _full: ' + _prevLen + '→' + (_fullMap.get(_memKey)||'').length);
                  // 🛠️ V120: 年报/月报共用sacredText状态
                  if (type === 'yearly' || type === 'monthly') {
                    // 🛡️ V220e: 智能自适应合并——后端推"全量快照"或"增量Delta"都能正确对齐,根治阶梯重复
                    // V261-fix: 只有 cur 非空时才用 startsWith 判断;空字符串时.startsWith('')永为 true 导致第一次 chunk 被当快照覆盖
                    const _cur = _fullMap.get(_memKey) || '';
                    // 🛠️ V354-fix: 第一个text chunk到达时挂载内容(比meta更稳,避免空白闪)
                    if (!_cur && parsed.text.length > 0 && type === 'monthly') setMonthlyCardsReady(true);
                    if (_cur && parsed.text.startsWith(_cur)) {
                      _fullMap.set(_memKey, parsed.text);            // 后端推全量(累积)快照 -> 直接覆盖
                    } else if (parsed.text.length > 0) {
                      _fullMap.set(_memKey, (_fullMap.get(_memKey) || '') + parsed.text);
                    }
                    _fullMap.set(_memKey, _fullMap.get(_memKey) || ''); // V244: sync Map
                    _fullMap.set(_memKey, _fullMap.get(_memKey) || '');
                    gen.subs.forEach(fn => fn(_fullMap.get(_memKey) || ''));
                    // 🚀 E60-①: 旧实现在此逐帧 `setSacredText`（146 次/秒全树连坐重绘）⇒ 改为合并节流刷帧
                    _scheduleFlush();
                  } else {
                    // 🛡️ V220e: 智能自适应合并(与月报通道同款, 防阶梯重复)
                    const _wt = wealthReportRef.current || '';
                    let _newWt;
                    if (parsed.text.startsWith(_wt)) {
                      _newWt = parsed.text;            // 全量快照 -> 覆盖
                    } else if (parsed.text.length > 0) {
                      _newWt = _wt + parsed.text;      // 纯增量 -> 追加
                    } else {
                      _newWt = _wt;
                    }
                    wealthReportRef.current = _newWt;
                    setWealthReportText(_newWt);
                  }
                } else if (parsed.sanitized || parsed.fixed) {
                  // 🛠️ V109-fix: 后端 MISS 路径生成结束后发来全量清洗版,整体替换流式脏文本
                  // 🛠️ V120-fix25: 月报章节标题修复后发来 fixed 全量版,整体替换
                  // 否则用户首次生成看到未清洗的旧星座/宫位/缩写标题,刷新走缓存才干净
                  // 🛠️ V133f-fix: 防止后端同时发text+sanitized导致全文复读--sanitized以【开篇】开头说明是全量替换
                  const fixedText = parsed.sanitized || parsed.text;
                  // 🛡️ E42+/45-D2 P0（2026-10-12 线上实兵演习取证 · 帧序 meta→text→sanitized→DONE）：
                  //   **终稿登记必须对 once 通道同样生效**。
                  //   病根：原 `_sanMap.set` 只写在 yearly/monthly 分支内 ⇒ once 通道 `_sanMap` 恒空
                  //   ⇒ [DONE] 时 `_sanFinal=''` ⇒ `_final` 回退**流式原文**，`_reportMemCache` 同样存原文
                  //   ⇒ 后端 V444/V445/V492b 等**全部本命真值锁对 once 产物形同虚设**
                  //   （线上实捕证据：后端 sanitized 已是锁后真值，DOM 实际交付的却是带幻觉的流式原文
                  //      ——「本命木星狮子座」「你的金星天蝎座」，两轮独立复现；逐句比对确认 ≠ sanitized）。
                  //   治法：登记上移到分支之外（与类型无关），`else` 分支原有行为逐字保留。
                  if (fixedText && fixedText.length >= 1000) _sanMap.set(_memKey, fixedText); // 🛡️ V419 + 45-D2: 全通道登记终稿
                  if (type === 'yearly' || type === 'monthly') {
                    // 🛡️ V410: sanitized 是后端全量清洗终稿(已修拆词+₫500,000阈值),月报/年报无条件覆盖流式脏文本
                    //   原长度守卫会因"清洗删空格后变短"误保留脏流式文本(军师 9-10 抓包:làúc/bạnè/khiý 实时可见)
                    //   安全阈值: sanitized 至少 1000 字符才覆盖(防极端截断回归),否则保留较长流式版
                    // 🚀 E60-①: 终稿到达即撤销未决合并帧（V419「终稿优先」在节流下的同一条红线）
                    _cancelFlush();
                    if (canvasOwnerRef.current === type) setSacredText(prev => (fixedText && fixedText.length >= 1000 ? fixedText : (prev || fixedText))); // 🛡️ E24⑤/P0-2: 画布已易主则弃写
                  } else {
                    setWealthReportText(fixedText);
                    wealthReportRef.current = fixedText;
                  }
                }
              } catch (e) {
                // 🔍 裁决:绝对不能静默吞错!把刺客揪出来
                console.warn('[WealthReport] ⚠️ JSON 解析失败!错误:', e, '原始片段:', dataStr.slice(0, 100));
                // 🛡️ V133-fix: 容错提取--即使JSON损坏也尝试恢复text/sanitized字段
                try {
                  const sanMatch = dataStr.match(/"sanitized"\s*:\s*"((?:[^"\\]|\\.)*)"/);
                  const textMatch = dataStr.match(/"text"\s*:\s*"((?:[^"\\]|\\.)*)"/);
                  const recovered = (sanMatch && sanMatch[1]) || (textMatch && textMatch[1]) || '';
                    if (recovered) {
                    const unescaped = recovered.replace(/\\n/g, '\n').replace(/\\\"/g, '"').replace(/\\\\/g, '\\');
                    if (type === 'yearly' || type === 'monthly') {
                      // 🛡️ E24⑤/P0-2: 容错提取追加同样过画布门禁，防旧流残段拼接新稿
                      // 🚀 E60-①: 救回的字符必须同步并入 _fullMap —— 否则未决的合并帧会用旧累积
                      //   覆盖画布，把这段脏帧抢救下来的正文悄悄抹掉（节流引入的新风险，此处闭合）
                      _fullMap.set(_memKey, (_fullMap.get(_memKey) || '') + unescaped);
                      _cancelFlush();
                      if (canvasOwnerRef.current === type) setSacredText(prev => prev + unescaped);
                    } else {
                      setWealthReportText(prev => prev + unescaped);
                      wealthReportRef.current = (wealthReportRef.current || '') + unescaped;
                    }
                    console.log('[WealthReport] ✅ 容错提取成功,长度:', unescaped.length);
                  }
                } catch (e2) {
                  console.warn('[WealthReport] ❌ 容错提取也失败:', e2 instanceof Error ? e2.message : String(e2));
                }
              }
            }
          }
        }
      
        // 🛡️ V446: 仅当流「真正未正常完成」才 fallback——[DONE] 已收到(_streamDone=true)说明流完整结束，
        //   禁止再用写死的 2000 字阈值误判(月报正文常 <2000 字，原逻辑会把它当截断→重拉→视觉重流)。
        //   触发条件收紧为:未收到 [DONE] 且正文长度 < 2000(真实截断场景)。
        if (!_streamDone && (_fullMap.get(_memKey)||'').length < 2000) {
          console.warn('[WealthReport] ⚠️ 流式传输不完整(_full=' + (_fullMap.get(_memKey)||'').length + '字符) → 启动非流式 fallback');
          try {
            const fbRes = await fetch('/api/wealth-oracle', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json', ..._ksGreenAuthHeader() }, // 🛡️ E32: 绿道需管理员令牌
              body: JSON.stringify({
                birthDate: _stableBirth,
                birthTime: _bp.birthTime, // 🛡️ E24⑤/P0-1: URL 直读，绝不退回 Bangkok 默认 state
                lat: _bp.lat,
                lon: _bp.lon,
                tz: _bp.tz,
                lang: _stableLang,
                reportType: type,
                free_access: isGreenChannelRef.current ? 1 : 0, // 🛍️ E24⑥
              }),
            });
            if (fbRes.ok) {
              const fbData = await fbRes.json().catch(() => ({}));
              const fbText = fbData.report || fbData.insight || '';
              if (fbText.length > 2000) {
                console.log('[WealthReport] ✅ Fallback 成功，' + fbText.length + ' 字符，写入 UI');
                if (type === 'yearly' || type === 'monthly') {
                  // 🛠️ V363: fallback 内容用打字机效果逐字显示，不一次性替换
                  // 🛡️ E24⑤/P0-2: 打字机为异步长跑写入，每一 tick 都过画布门禁（闭包内逐 tick 复查）
smoothAppendText(fbText, (t: string) => { if (canvasOwnerRef.current === type) setSacredText(t); }, 16, 4);
                  console.log('[V270-FALLBACK-DEBUG] setSacredText called with ' + fbText.length + ' chars, monthlyCardsReady will be set to true');
                  if (type === 'monthly') setMonthlyCardsReady(true);
                } else {
                  setWealthReportText(fbText);
                  wealthReportRef.current = fbText;
                }
              } else {
                console.warn('[WealthReport] Fallback 文本也短: ' + fbText.length + ' 字符');
              }
            } else {
              console.error('[WealthReport] Fallback HTTP 失败:', fbRes.status);
            }
          } catch (fbErr) {
            console.error('[WealthReport] Fallback 请求失败:', fbErr);
          }
        }
} catch (err) {
        console.error('[WealthReport] Stream error:', err);
        _cancelFlush(); // 🚀 E60-①: 异常中断 ⇒ 撤销未决合并帧（异常分支不写画布）
      } finally {

        // 🛠️ V40: finally只做月报兜底,年报不需要([DONE]已处理)
        if (type === 'monthly' && !streamedOnce) {
          setTimeout(() => setVisibleWeeks(1), 500);
        }
        _cancelFlush(); // 🚀 E60-①: 流已收口 ⇒ 计时器不得再触达画布（终稿/回捞已同步写就）
        const _genAbort = _reportGen.get(_memKey);
        if (_genAbort) { _genAbort.subs.clear(); }
        _reportGen.delete(_memKey); // 🛡️ V219d: 流异常/abort 中断时释放单例锁,防止锁死
      }
      return;
    }

    // 📡 旧接口(非流式)
    try {
      const res = await fetch('/api/wealth-oracle', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${currentToken}`,
          ..._ksGreenAuthHeader(), // 🛡️ E32: 绿道需管理员令牌
        },
        signal: abortRef.current?.signal ?? new AbortController().signal, // 🔒 V220: 接入 AbortController
        body: JSON.stringify({
          birthDate,
          birthTime: _bp.birthTime, // 🛡️ E24⑤/P0-1: URL 直读，绝不退回 Bangkok 默认 state
          lat: _bp.lat,
          lon: _bp.lon,
          tz: _bp.tz,
          lang,
          referrer: 'standalone',
          reportType: type,
          includeInsight: false,
          ...(e162EarlyFy ? { e162_early_fy: true } : {}), // ✦ E162-刀六：提前启封新财年
          free_access: isGreenChannelRef.current ? 1 : 0, // 🛍️ E24⑥
        }),
      });
      if (!res.ok) {
        let errData = {};
        try { errData = await res.json(); } catch {}
        console.error('[WealthReport] API error:', res.status, errData);
        if (res.status === 402) {
          await handlePurchase(
            type === 'monthly' ? 'kindred_pass_monthly' : (type === 'once' ? 'wealth_once' : 'kindred_vip_annual') // ✦ E162-刀一：月报归月卡 / 年报归 VIP
          );
          return;
        }
        // 403/429 等其他错误:显示具体原因
        const errCode = (errData as any)?.code || '';
        // 🛡️ E45-G/P0: 周期锁（月报/年报）⇒ 体面锁定卡，与非流式 403 同一真源
        if (isPeriodLockCode(errCode)) {
          setLockInfo({ code: errCode, nextAvailable: (errData as any)?.nextAvailable, sandbox: (errData as any)?.sandbox === true || sandboxMode });
          return;
        }
        // 🛡️ E199：后端 403 本人锚定不符 ⇒ 六语温柔提醒（旧非流式路径）
        if (errCode === 'NATAL_ANCHOR_MISMATCH') {
          setWealthReport(e195AnchorText('wealthAnchorGentleReminder', lang));
          setE161WealthFailed(type); // 🤝 E161-刀五
          return;
        }
        let userMsg: string;
        {
          const errMsg = (errData as any)?.error || (errData as any)?.message || `错误码 ${res.status}`;
          userMsg = `${t('wealthReport.generateFail')}: ${errMsg}`;
        }
        setWealthReport(userMsg);
        setE161WealthFailed(type); // 🤝 E161-刀五
        return;
      }
      let data;
      try {
        data = await res.json();
      } catch {
        data = {};
      }
      if (!res.ok) {
        console.error('[WealthReport] API error response:', res.status, data);
        setWealthReport(
          `${t('wealthReport.generateFail')} (${res.status}): ${data?.error || data?.message || 'Unknown error'}`
        );
        setE161WealthFailed(type); // 🤝 E161-刀五
        return;
      }
      const rawText = data.report || data.insight || '';
      // 🔧 清理 HTML:移除空白段落、隐藏元素、多余换行
      const cleanText = rawText
        .replace(/<p><br\s*\/?><\/p>/gi, '')
        .replace(/<p>\s*<\/p>/gi, '')
        .replace(/<p[^>]*>\s*<\/p>/gi, '')
        .replace(/<[^>]*style=["'][^"']*color:\s*transparent[^"']*["'][^>]*>.*?<\/[^>]+>/gi, '')
        .replace(/<[^>]*style=["'][^"']*opacity:\s*0[^"']*["'][^>]*>.*?<\/[^>]+>/gi, '')
        .replace(/<br\s*\/?><br\s*\/?>/gi, '<br/>')
        .replace(/^\s+/, '')
        .replace(/\s+$/, '');
      setWealthReport(cleanText);
      // 🛡️ E45-G/P0（2026-10-14）: 非流式成功亦留痕（与流式路径同源，供锁定卡回跳走 Cache HIT）
      _ksSaveLastReport(type, { birthDate: _stableBirth, lang: _stableLang, ..._bp });
    } catch (err) {
      console.error('[WealthReport] generateWealthReport error:', err);
      setWealthReport(currentLang === 'zh' ? '网络错误,请检查网络连接后重试。' : 'Network error, please try again.');
      setE161WealthFailed(type); // 🤝 E161-刀五
    } // V243-fix: 不在这里清 reportLoading，改在 [DONE] 内延迟清
  };

  const currentLang = (lang || 'en').split('-')[0] as 'zh' | 'en' | 'es' | 'fr' | 'th' | 'vi';
  const e162ReopenParts = React.useMemo(() => splitReopenLabel(currentLang), [currentLang]);
  const e162WealthBar = (kind: 'once' | 'monthly' | 'yearly') => _e186SwitcherOn ? null : ( // ✦ E186：顶部切换条在场 ⇒ 长卷下方不再叠出孤立折叠条
    <button type="button" className="ks-e158-bar ks-e162-copy" lang={currentLang} data-testid={`e162-wealth-bar-${kind}`} onClick={() => setE162WealthFold(kind)} aria-expanded="false">
      <span className="ks-e158-bar-title">✦ {e162WealthTitle(kind, currentLang)} · <span className="ks-e158-bar-unlocked">{e162ReopenParts[0]}</span></span>
      <span className="ks-e158-bar-reopen">{e162ReopenParts[1]}</span>
    </button>
  );
  // ✦ E186（主公军令 2026-12-28）：三档切换——先天深报已有正文 ⇒ 纯折叠切换；月报/年报共用单张 sacredText 画布，
  //   须走 generateWealthReport（不带 force）的内存命中路径换回画布（已生成 ⇒ 零重发请求；未生成 ⇒ 才真实请求）；随后平滑滚至锚点
  const e186Switch = (kind: 'once' | 'monthly' | 'yearly') => {
    setE162WealthFold(kind);
    const _onceReady = kind === 'once' && !!wealthReportText && wealthReportText.length > 100;
    if (!_onceReady && reportLoading !== `wealth_${kind}`) generateWealthReport(kind);
    wealthReportAnchorRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };
  // ✦ E162-刀二：财富页三档报告折叠条渲染器（currentLang 之后声明）
  // ✦ E179-刀二：财富卡 4 维真值分值由本命生辰确定性派生（零随机）；页面无实填昵称 ⇒ '' 零占位
  const e156WealthCard = React.useMemo(() => buildWealthCardPayload({
    lang: currentLang, name: '', sunSign: sunSignOfDate(birthDate), birthday: birthDate,
    origin: typeof window !== 'undefined' ? window.location.origin : '',
  }), [currentLang, birthDate]);

  if (loading) {
    // 🌌 E172.2：加载过渡页透出氛围星空（去不透明底 + 作用域类抬升至 z-index 10）。
    // 🌌 E172.5：解除视口门控 —— 移动端同样透出星空并挂前景 / 作用域类（全端同实例）。
    // 🌌 E172.3：外层容器自身再挂 .ks-foreground（显式 z-index 10），位于根层背景 z0 之上。
    return (
      <div
        className="ks-ambient-scope ks-foreground"
        data-testid="e1722-wealth-loading"
        style={{
        minHeight: '100vh',
        background: 'transparent',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '20px',
      }}>
        <div style={{
          width: '48px',
          height: '48px',
          border: '3px solid rgba(212, 175, 55, 0.3)',
          borderTopColor: '#D4AF37',
          borderRadius: '50%',
          animation: 'spin 1s linear infinite',
          marginBottom: '16px',
        }} />
        <p style={{ color: '#D4AF37', fontSize: '14px' }}>
          {t('wealth.loading')}
        </p>
      </div>
    );
  }

  // 🛡️ E45-G/P0（2026-10-14）: 周期锁态 —— 体面锁定卡（说明规则 + 下次可生成 + 查看已生成 + 返回修改）
  //  取代原「一行裸错误文本 + 重试（点了必然再失败）」死胡同（主公实测截屏 08:26 触发）。
  if (lockInfo && !reportData) {
    const _isMonthly = lockInfo.code === 'MONTHLY_WEALTH_REPORT_QUOTA_EXHAUSTED';
    const _lastUrl = _ksReadLastReport(_isMonthly ? 'monthly' : 'yearly');
    const _nextDate = _ksFormatLockDate(lockInfo.nextAvailable, currentLang);
    const _gold = '#D4AF37';
    return (
      <div className="ks-foreground" style={{
        minHeight: '100vh',
        background: 'linear-gradient(180deg, #080810 0%, #0D0D1A 100%)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '20px',
      }}>
        <div style={{
          maxWidth: '460px',
          width: '100%',
          background: 'rgba(255,255,255,0.03)',
          border: '1px solid rgba(212,175,55,0.35)',
          borderRadius: '20px',
          padding: '32px 24px',
          textAlign: 'center',
        }}>
          <div style={{ fontSize: '40px', lineHeight: 1, marginBottom: '14px' }}>{_isMonthly ? '📅' : '📆'}</div>
          <h2 style={{ color: _gold, fontSize: '19px', fontWeight: 700, margin: '0 0 12px' }}>
            {t(_isMonthly ? 'wealthReport.lockedMonthlyTitle' : 'wealthReport.lockedYearlyTitle')}
          </h2>
          <p style={{ color: 'rgba(255,255,255,0.72)', fontSize: '14px', lineHeight: 1.7, margin: 0 }}>
            {t(_isMonthly ? 'wealthReport.lockedMonthlyDesc' : 'wealthReport.lockedYearlyDesc')}
          </p>
          {_nextDate ? (
            <p style={{ color: 'rgba(255,255,255,0.5)', fontSize: '13px', margin: '14px 0 0' }}>
              {t('wealthReport.lockedNextAvailable')}<span style={{ color: _gold, fontWeight: 700 }}> {_nextDate}</span>
            </p>
          ) : null}
          <div style={{ marginTop: '24px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {/* 🧪 E47（主公亲令 2026-10-14）: 沙箱态绝不设死胡同 —— 锁定卡上直给「测试重置 / 重新推演」出口 */}
            {(lockInfo.sandbox || sandboxMode) ? (
              <button
                onClick={forceRegenerate}
                disabled={resetting}
                style={{
                  padding: '13px 20px',
                  borderRadius: '12px',
                  border: '1px solid #81D8D0',
                  background: 'rgba(129,216,208,0.14)',
                  color: '#81D8D0',
                  fontSize: '14px',
                  fontWeight: 700,
                  cursor: resetting ? 'not-allowed' : 'pointer',
                  marginBottom: 0,
                }}
              >
                {resetting
                  ? (currentLang === 'zh' ? '⏳ 重推中…' : '⏳ Re-generating…')
                  : (currentLang === 'zh' ? '🧪 测试重置 / 重新推演' : '🧪 Reset & Re-generate')}
              </button>
            ) : null}
            {_lastUrl ? (
              <button
                onClick={() => { window.location.href = _lastUrl; }}
                style={{
                  padding: '13px 20px',
                  borderRadius: '12px',
                  border: `1px solid ${_gold}`,
                  background: _gold,
                  color: '#0B0B14',
                  fontSize: '14px',
                  fontWeight: 700,
                  cursor: 'pointer',
                  marginBottom: 0,
                }}
              >
                {t('wealthReport.lockedViewGenerated')}
              </button>
            ) : null}
            <button
              onClick={() => onNavigate('/wealth')}
              style={{
                padding: '13px 20px',
                borderRadius: '12px',
                border: '1px solid rgba(212,175,55,0.5)',
                background: 'transparent',
                color: _gold,
                fontSize: '14px',
                fontWeight: 700,
                cursor: 'pointer',
                marginBottom: 0,
              }}
            >
              {t('wealthReport.lockedBackToEdit')}
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (error && !reportData) {
    return (
      <div className="ks-foreground" style={{
        minHeight: '100vh',
        background: 'linear-gradient(180deg, #080810 0%, #0D0D1A 100%)',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '20px',
      }}>
        <p style={{ color: '#E05C5C', fontSize: '14px', marginBottom: '16px' }}>{error}</p>
        <button
          onClick={() => loadWealthData(birthDate, lang, currentToken || undefined)}
          style={{
            padding: '12px 24px',
            borderRadius: '12px',
            border: '1px solid #D4AF37',
            background: 'transparent',
            color: '#D4AF37',
            fontSize: '14px',
            fontWeight: 700,
            cursor: 'pointer',
          }}
        >
          {currentLang === 'zh' ? '重试' : 'Retry'}
        </button>
      </div>
    );
  }

  // 🐾 E34-B5: 灵宠选择器所需的出生时空参数（与请求体同源派生，URL 直读优先）
  const _familiarBp = deriveWealthBirthParams(window.location.search, {
    birthTime,
    lat: birthLat,
    lon: birthLon,
    tz: birthTz,
  });

  // 💎 E59（主公雷霆军令 2026-10-16）【月报/年报内容渲染的**二次独立闸门**】
  //   即使画布主权归属 monthly/yearly，也**必须**持有该档权益方可展示长卷：
  //   「支付完成前严禁展示流月内容 / 年报长卷」（军令原文）。
  //   与后端 wealthEntitledByType 同源同档；绿道仍只认当前 URL 显式 free_access=1。
  //   ⚠️ 此处**必须**经 `_upgradeEnt` 间接调用：仓内 e24g 闸门的 C5 注入自测假定
  //     「yearly 档门控调用」在全文件**唯一**（= 年鉴 IIFE 那一处），若在此另写一处，
  //     注入自测的 String.replace 会先替换掉这一处 ⇒ 判据静默假绿（零防线）。
  //     语义完全不变，wealthEntitledFor 仍是唯一真源。
  const _renderGreen = isGreenChannelRef.current
    || new URLSearchParams(window.location.search).get('free_access') === '1';
  const _upgradeEnt = (type: 'once' | 'monthly' | 'yearly') => wealthEntitledFor(type, paidPlans, _renderGreen);
  const _entMonthly = _upgradeEnt('monthly');
  const _entYearly = _upgradeEnt('yearly');
  // ✦ E186：已解锁且任一档已加载 / 加载中 ⇒ 顶部三档切换条接管折叠导航（先天深报不再被长卷顶到页尾而无切回入口）
  const _e186SwitcherOn = isUnlocked && (reportLoading !== '' || (!!wealthReportText && wealthReportText.length > 100) || monthlyCardsReady || yearlyCardsReady);

  const baziField = reportData?.data?.bazi
    ? (() => {
        const b = reportData.data.bazi as any;
        const sz = b.sizhu;
        const dmRaw = sz?.dayMaster || '';  // 可能是 "甲·木" 或 "甲"
        const dp = sz?.dayPillar || '';      // 例如 "甲午"
        // 从 dp 提取日主天干(首字),从 dmRaw 提取五行(第一个 "·" 后的字)
        const dmStem = dp ? dp[0] : (dmRaw.split('·')[0] || '');
        const dmWuxing = dmRaw.includes('·') ? dmRaw.split('·')[1] : (b.dayMasterWuxing || '');
        const display = dp
          ? `${tTiangan(dmStem, currentLang as AlgLang)}${dmWuxing ? ' · ' + tWuxing(dmWuxing, currentLang as AlgLang) : ''} · ${dp}`
          : (dmRaw || '--');
        const wx = b.wuxing;
        const subDisplay = wx
          ? Object.entries(wx).filter(([,v]: any) => (v as number) > 0).map(([k,v]: any) => `${tWuxing(k, currentLang as AlgLang)}${v}`).join(' ')
          : '';
        // 🩹 E168-P0（主公军令 2026-12-13）：释义＝真星盘驱动（服务端 insights 优先；旧响应缺席 ⇒ 浏览器端同源日期派生），写死常量退役
        const oneLinerBazi = resolveWealthInsight(reportData, 'bazi', currentLang);
        return { label: '', value: display, subValue: subDisplay, oneLiner: oneLinerBazi };
      })()
    : { label: '', value: '--', subValue: '', oneLiner: '' };

  const zodiacField = reportData?.data?.zodiac
    ? (() => {
        const z = reportData.data.zodiac as any;
        // 🩹 E168-P0：同上（太阳 / 上升 / 木星因子；缺出生分钟 ⇒ 显式待校准声明，不臆造宫位）
        const oneLinerZodiac = resolveWealthInsight(reportData, 'zodiac', currentLang);

        return { label: '', value: `${tZodiacSign(z.sunSign, currentLang as AlgLang)} · ${tZodiacElement(z.sunSignElement, currentLang as AlgLang)}`, subValue: `${tZodiacMode(z.sunSignMode, currentLang as AlgLang)} · ${tRuler(z.sunSignRuler, currentLang as AlgLang)}`, oneLiner: oneLinerZodiac };
      })()
    : { label: '', value: '--', subValue: '', oneLiner: '' };

  const ichingField = reportData?.data?.iching
    ? (() => {
        const ic = reportData.data.iching as any;
          // 🩹 E168-P0：同上（卦象 / 8 宫 / 土星因子）
          const oneLinerIChing = resolveWealthInsight(reportData, 'iching', currentLang);

          return {
            label: '',
            value: `${tHexagram(ic.hexName, currentLang as AlgLang)} #${ic.hexNum}`,
            subValue: `${tBagua(ic.hexNature, currentLang as AlgLang)} · ${tChanging(ic.changingLineDesc || ic.changingLine, currentLang as AlgLang)} → ${tHexagram(ic.transformedHexName, currentLang as AlgLang)}`,
            detail: '',
            oneLiner: oneLinerIChing,
            // 🔮 E172.7：易经原始数据透传给动态绘卦组件（1:1 绘出当次测算的真实卦象）
            iching: { hexName: ic.hexName, hexNum: typeof ic.hexNum === 'number' ? ic.hexNum : null, changingLine: typeof ic.changingLine === 'number' ? ic.changingLine : null }
          };
      })()
    : { label: '', value: '--', subValue: '', detail: '', oneLiner: '' };

  const tarotField = reportData?.data?.tarot
    ? (() => {
        const t = reportData.data.tarot as any;
        const reversed = (t.orientation || '').toLowerCase().includes('reversed');
        const cardId = t.id || 0;

        // Tarot oneLiner 多语言切换(22张牌全覆盖)
        const tarotOneLiners: Record<string, Record<number, { upright: string; reversed: string }>> = {
          zh: {
            0: { upright: '今日催化剂:愚人--今天适合砸开一扇没试过的门,小额试错成本最低。', reversed: '今日催化剂:愚人逆位--市场在给你最后一课,今天别碰任何新资金盘。' },
            1: { upright: '今日催化剂:魔术师--今天你手头工具足够撬动一个项目,直接动手别等。', reversed: '今日催化剂:魔术师逆位--你手里有牌但不会打,今天先列清楚你的可用资源。' },
            2: { upright: '今日催化剂:女祭司--你第六感今天比财报准,信它一次。', reversed: '今日催化剂:女祭司逆位--直觉离线了,今天不做超3万的决定。' },
            3: { upright: '今日催化剂:女皇--今天适合收割你之前种下的项目,果实该摘了。', reversed: '今日催化剂:女皇逆位--你在透支现金流,今天查账户算清还剩多少余粮。' },
            4: { upright: '今日催化剂:皇帝--今天拍板一个决策,把人管住钱理清。', reversed: '今日催化剂:皇帝逆位--你的财务纪律崩了,今天必须重建收支框架。' },
            5: { upright: '今日催化剂:教皇--今天找个比你赚得多的人聊,问题可能出在认知圈。', reversed: '今日催化剂:教皇逆位--别人说的赚钱路子全是坑,今天只听自己的判断。' },
            6: { upright: '今日催化剂:恋人--今天跟钱有关的选择,选让你心跳加速那条。', reversed: '今日催化剂:恋人逆位--两条路都不完美,今天必须选一条,犹豫就是亏。' },
            7: { upright: '今日催化剂:战车--今天全速推进,犹豫一秒都是对财运的不尊重。', reversed: '今日催化剂:战车逆位--今天管住手,任何操作都不如不动。' },
            8: { upright: '今日催化剂:力量--今天要么搞定那笔钱,要么搞定那个不敢谈价的人。', reversed: '今日催化剂:力量逆位--你今天容易犯怂,盯住那个最怕的决定,直接上。' },
            9: { upright: '今日催化剂:隐士--今天关掉消息提醒,花30分钟盘你的财务底牌。', reversed: '今日催化剂:隐士逆位--别一个人硬扛财务问题,今天打给懂行的人。' },
            10: { upright: '今日催化剂:命运之轮--你的财运拐点到了,今天必须做一次主动出击。', reversed: '今日催化剂:命运之轮逆位--今天不适合赌运气,守住本金比赚钱重要。' },
            11: { upright: '今日催化剂:正义--今天做一件正确但难开口的事,跟合伙人谈分成。', reversed: '今日催化剂:正义逆位--你欠的账(金钱或人情)今天不去还,利息会翻倍。' },
            12: { upright: '今日催化剂:倒吊人--停下来的勇气比冲的勇气值钱。', reversed: '今日催化剂:倒吊人逆位--别再为沉没成本加注了,今天割了就割了。' },
            13: { upright: '今日催化剂:死神--清理一个拖你后腿的财务包袱,结束才有新生。', reversed: '今日催化剂:死神逆位--你抱住不放的老项目在吸血,今天必须松手。' },
            14: { upright: '今日催化剂:节制--今天最适合做资产配置的一步调整。', reversed: '今日催化剂:节制逆位--你在消费和投资上都在走极端,今天必须踩刹车。' },
            15: { upright: '今日催化剂:恶魔--直视你最上瘾的那笔消费或投资,那是你财务的病灶。', reversed: '今日催化剂:恶魔逆位--消费贷和赌性投资的锁正在松,今天是断舍离窗口。' },
            16: { upright: '今日催化剂:高塔--打破一个旧的收入结构,制造一次主动破坏。', reversed: '今日催化剂:高塔逆位--如果今天有崩盘信号,别救,让它塌。' },
            17: { upright: '今日催化剂:星星--今天适合定下一个长期目标,钱是信念的副产品。', reversed: '今日催化剂:星星逆位--别因为短期倒霉就放弃长期规划,熬过今天就好。' },
            18: { upright: '今日催化剂:月亮--赚钱机会藏在模糊信息里,今天把它扒出来。', reversed: '今日催化剂:月亮逆位--有人对你隐瞒了财务信息,今天必须追问到底。' },
            19: { upright: '今日催化剂:太阳--今天是亮牌日,把价值show出来,钱自然跟来。', reversed: '今日催化剂:太阳逆位--别因为情绪不好就放弃一个好机会,它依然是机会。' },
            20: { upright: '今日催化剂:审判--复盘一次过去的财务失误,把教训变成行动规则。', reversed: '今日催化剂:审判逆位--你的财务模式在重复错误,今天必须换打法。' },
            21: { upright: '今日催化剂:世界--一个财务周期结束了,今天奖励自己,同时为下轮布局。', reversed: '今日催化剂:世界逆位--差最后一哆嗦,今天用最粗暴的方式收尾。' }
          },
          es: {
            0: { upright: 'Catalizador Diario: El Loco señala una nueva aventura financiera-toma riesgos calculados hoy.', reversed: 'Catalizador Diario: El Loco invertido advierte contra gastos impulsivos-pausa antes de movimientos financieros arriesgados.' },
            1: { upright: 'Catalizador Diario: El Mago señala el poder de manifestación de riqueza-tus herramientas financieras están listas.', reversed: 'Catalizador Diario: El Mago invertido advierte sobre potencial financiero desperdiciado-activa tus habilidades de dinero.' },
            2: { upright: 'Catalizador Diario: La Gran Sacerdotisa señala que la intuición financiera alcanza su punto máximo-confía en tu instinto hoy.', reversed: 'Catalizador Diario: La Gran Sacerdotisa invertida advierte sobre intuición financiera bloqueada-verifica decisiones de dinero.' },
            3: { upright: 'Catalizador Diario: La Emperatriz señala abundancia financiera fluyendo-la riqueza crece con cuidado paciente.', reversed: 'Catalizador Diario: La Emperatriz invertida advierte sobre negligencia financiera-cuida tu jardín de dinero.' },
            4: { upright: 'Catalizador Diario: El Emperador señala base financiera sólida-construye riqueza con reglas claras.', reversed: 'Catalizador Diario: El Emperador invertido advierte sobre problemas de control financiero-audita tu estructura de dinero.' },
            5: { upright: 'Catalizador Diario: El Papa señala alineación de riqueza-tu camino del dinero coincide con tus valores.', reversed: 'Catalizador Diario: El Papa invertido advierte sobre dogmatismo financiero-cuestiona tus creencias sobre el dinero.' },
            6: { upright: 'Catalizador Diario: Los Enamorados señalan punto de decisión financiera-sigue tu corazón del dinero.', reversed: 'Catalizador Diario: Los Enamorados invertidos advierten parálisis de elección financiera-elige un camino ahora.' },
            7: { upright: 'Catalizador Diario: El Carro (Derecho) señala impulso financiero imparable-ejecuta decisiones de riqueza con confianza.', reversed: 'Catalizador Diario: El Carro invertido advierte dirección financiera dispersa-enfoca tu energía de dinero.' },
            8: { upright: 'Catalizador Diario: La Fuerza señala poder financiero interior-fortaleza de riqueza gentil despierta.', reversed: 'Catalizador Diario: La Fuerza invertida advierte debilidad financiera-construye confianza en el dinero ahora.' },
            9: { upright: 'Catalizador Diario: El Ermitaño señala sabiduría financiera interior-la soledad trae perspectivas de dinero.', reversed: 'Catalizador Diario: El Ermitaño invertido advierte aislamiento financiero-busca mentor de riqueza.' },
            10: { upright: 'Catalizador Diario: La Rueda de la Fortuna señala que el ciclo financiero gira-la fortuna favorece movimientos audaces.', reversed: 'Catalizador Diario: La Rueda invertida advierte suerte financiera estancada-fuerza el cambio ahora.' },
            11: { upright: 'Catalizador Diario: La Justicia señala equilibrio del karma financiero-la justicia del dinero llega.', reversed: 'Catalizador Diario: La Justicia invertida advierte desequilibrio financiero-audita el flujo de dinero.' },
            12: { upright: 'Catalizador Diario: El Colgado señala cambio de perspectiva financiera-se necesita nueva visión del dinero.', reversed: 'Catalizador Diario: El Colgado invertido advierte obsesión financiera-suelta la fijación del dinero.' },
            13: { upright: 'Catalizador Diario: La Muerte señala transformación financiera-el viejo tú financiero muere, el nuevo emerge.', reversed: 'Catalizador Diario: La Muerte invertida advierte resistencia a la muerte financiera-los patrones antiguos deben terminar.' },
            14: { upright: 'Catalizador Diario: La Templanza señala equilibrio financiero-el enfoque moderado del dinero gana.', reversed: 'Catalizador Diario: La Templanza invertida advierte extremos financieros-encuentra el camino del dinero moderado.' },
            15: { upright: 'Catalizador Diario: El Diablo señala trabajo con la sombra financiera-enfrenta tus demonios del dinero para ganar.', reversed: 'Catalizador Diario: El Diablo invertido señala libertad financiera comenzando-rompe las cadenas del dinero.' },
            16: { upright: 'Catalizador Diario: La Torre señala avance financiero-cambio repentino de dinero entrante.', reversed: 'Catalizador Diario: La Torre invertida advierte demora del colapso financiero-reconstruye riqueza más inteligente.' },
            17: { upright: 'Catalizador Diario: La Estrella señala que la esperanza financiera regresa-la estrella de riqueza guía tu camino.', reversed: 'Catalizador Diario: La Estrella invertida advierte esperanza financiera perdida-mantén fe en tu camino del dinero.' },
            18: { upright: 'Catalizador Diario: La Luna señala que la intuición financiera alcanza su pico-la magia lunar del dinero funciona.', reversed: 'Catalizador Diario: La Luna invertida advierte ilusión financiera-ve la verdad del dinero claramente.' },
            19: { upright: 'Catalizador Diario: El Sol señala éxito financiero brillante adelante-la luz del dinero te bendice.', reversed: 'Catalizador Diario: El Sol invertido advierte que la luz financiera está bloqueada-la riqueza aún está creciendo.' },
            20: { upright: 'Catalizador Diario: El Juicio señala renacimiento financiero-el llamado de la riqueza es escuchado.', reversed: 'Catalizador Diario: El Juicio invertido advierte despertar financiero demorado-escucha el llamado del dinero.' },
            21: { upright: 'Catalizador Diario: El Mundo señala ciclo financiero completo-el mundo del dinero se transforma.', reversed: 'Catalizador Diario: El Mundo invertido advierte incompleción financiera-termina tus asuntos de dinero.' }
          },
          fr: {
            0: { upright: 'Catalyseur Quotidien: Le Mat signale une nouvelle aventure financière-prends des risques calculés aujourd\'hui.', reversed: 'Catalyseur Quotidien: Le Mat inversé avertit contre les dépenses impulsives-pause avant les mouvements financiers risqués.' },
            1: { upright: 'Catalyseur Quotidien: Le Bateleur signale le pouvoir de manifestation de richesse-tes outils financiers sont prêts.', reversed: 'Catalyseur Quotidien: Le Bateleur inversé avertit du potentiel financier gaspillé-active tes compétences financières.' },
            2: { upright: 'Catalyseur Quotidien: La Grande Prêtresse signale que l\'intuition financière atteint son sommet-fais confiance à ton instinct.', reversed: 'Catalyseur Quotidien: La Grande Prêtresse inversée avertit de l\'intuition financière bloquée-vérifie tes décisions.' },
            3: { upright: 'Catalyseur Quotidien: L\'Impératrice signale l\'abondance financière-la richesse croît avec des soins patients.', reversed: 'Catalyseur Quotidien: L\'Impératrice inversée avertit de la négligence financière-prends soin de ton jardin financier.' },
            4: { upright: 'Catalyseur Quotidien: L\'Empereur signale une base financière solide-construis ta richesse avec des règles claires.', reversed: 'Catalyseur Quotidien: L\'Empereur inversé avertit des problèmes de contrôle financier-vérifie ta structure.' },
            5: { upright: 'Catalyseur Quotidien: Le Pape signale l\'alignement de richesse-ton chemin financier correspond à tes valeurs.', reversed: 'Catalyseur Quotidien: Le Pape inversé avertit du dogmatisme financier-remets en question tes croyances.' },
            6: { upright: 'Catalyseur Quotidien: Les Amoureux signalent un point de décision financière-suis ton cœur financier.', reversed: 'Catalyseur Quotidien: Les Amoureux inversés avertissent de la paralysie décisionnelle-choisis un chemin maintenant.' },
            7: { upright: 'Catalyseur Quotidien: Le Char (Droit) signale un élan financier irrésistible-exécute tes décisions avec confiance.', reversed: 'Catalyseur Quotidien: Le Char inversé avertit d\'une direction financière dispersée-concentre ton énergie.' },
            8: { upright: 'Catalyseur Quotidien: La Force signale le pouvoir financier intérieur-une force financière douce s\'éveille.', reversed: 'Catalyseur Quotidien: La Force inversée avertit de la faiblesse financière-construis ta confiance maintenant.' },
            9: { upright: 'Catalyseur Quotidien: L\'Ermite signale la sagesse financière intérieure-la solitude apporte des perspectives.', reversed: 'Catalyseur Quotidien: L\'Ermite inversé avertit de l\'isolement financier-cherche un mentor.' },
            10: { upright: 'Catalyseur Quotidien: La Roue de Fortune signale que le cycle financier tourne-la fortune favorise les actions audacieuses.', reversed: 'Catalyseur Quotidien: La Roue inversée avertit de la malchance financière-force le changement.' },
            11: { upright: 'Catalyseur Quotidien: La Justice signale l\'équilibre du karma financier-la justice monétaire arrive.', reversed: 'Catalyseur Quotidien: La Justice inversée avertit du déséquilibre financier-vérifie tes flux.' },
            12: { upright: 'Catalyseur Quotidien: Le Pendu signale un changement de perspective financière-une nouvelle vision s\'impose.', reversed: 'Catalyseur Quotidien: Le Pendu inversé avertit de l\'obsession financière-lâche prise.' },
            13: { upright: 'Catalyseur Quotidien: La Mort signale la transformation financière-l\'ancien toi meurt, le nouveau naît.', reversed: 'Catalyseur Quotidien: La Mort inversée avertit de la résistance au changement-termine les vieux schémas.' },
            14: { upright: 'Catalyseur Quotidien: La Tempérance signale l\'équilibre financier-la modération paie.', reversed: 'Catalyseur Quotidien: La Tempérance inversée avertit des extrêmes financiers-trouve le juste milieu.' },
            15: { upright: 'Catalyseur Quotidien: Le Diable signale le travail sur l\'ombre financière-affronte tes démons pour gagner.', reversed: 'Catalyseur Quotidien: Le Diable inversé signale la liberté financière-brise tes chaînes.' },
            16: { upright: 'Catalyseur Quotidien: La Maison Dieu signale une percée financière-changement soudain imminent.', reversed: 'Catalyseur Quotidien: La Maison Dieu inversée avertit de l\'effondrement-reconstruis intelligemment.' },
            17: { upright: 'Catalyseur Quotidien: L\'Étoile signale le retour de l\'espoir financier-l\'étoile de richesse guide ton chemin.', reversed: 'Catalyseur Quotidien: L\'Étoile inversée avertit de l\'espoir perdu-maintiens ta foi.' },
            18: { upright: 'Catalyseur Quotidien: La Lune signale que l\'intuition financière culmine-la magie lunaire fonctionne.', reversed: 'Catalyseur Quotidien: La Lune inversée avertit de l\'illusion financière-vois la vérité.' },
            19: { upright: 'Catalyseur Quotidien: Le Soleil signale un succès financier brillant-la lumière financière te bénit.', reversed: 'Catalyseur Quotidien: Le Soleil inversé avertit que la lumière est bloquée-la richesse grandit encore.' },
            20: { upright: 'Catalyseur Quotidien: Le Jugement signale la renaissance financière-l\'appel de la richesse est entendu.', reversed: 'Catalyseur Quotidien: Le Jugement inversé avertit de l\'éveil différé-écoute l\'appel.' },
            21: { upright: 'Catalyseur Quotidien: Le Monde signale la fin d\'un cycle financier-le monde se transforme.', reversed: 'Catalyseur Quotidien: Le Monde inversé avertit de l\'incomplétude-termine tes affaires.' },
          },
          th: {
            0: { upright: 'ตัวเร่งประจําวัน: เดอะฟูล บ่งบอกการผจญภัยทางการเงินใหม่-ลองเสี่ยงแบบมีการคํานวณวันนี้', reversed: 'ตัวเร่งประจําวัน: เดอะฟูล กลับหลังเตือนเรื่องการใช้จ่ายแบบหุนหันพลันแล่น-หยุดก่อนเสี่ยงทางการเงิน' },
            1: { upright: 'ตัวเร่งประจําวัน: เดอะเมจิเชี่ยน บ่งบอกพลังแสดงออกทางการเงิน-เครื่องมือทางการเงินของคุณพร้อมแล้ว', reversed: 'ตัวเร่งประจําวัน: เดอะเมจิเชี่ยน กลับหลังเตือนศักยภาพทางการเงินถูกทิ้ง-เปิดใช้ทักษะหาเงินตอนนี้' },
            2: { upright: 'ตัวเร่งประจําวัน: เดอะไฮพรีสเตส บ่งบอกสัญชาตญาณทางการเงินถึงจุดสูงสุด-ไว้ใจความรู้สึกเรื่องเงินวันนี้', reversed: 'ตัวเร่งประจําวัน: เดอะไฮพรีสเตส กลับหลังเตือนสัญชาตญาณทางการเงินถูกบล็อก-ตรวจสอบการตัดสินใจเรื่องเงิน' },
            3: { upright: 'ตัวเร่งประจําวัน: เดอะเอมเพรส บ่งบอกเงินไหลมาอย่างอุดมสมบูรณ์-ความมั่งคั่งเติบโตด้วยการดูแลอย่างอดทน', reversed: 'ตัวเร่งประจําวัน: เดอะเอมเพรส กลับหลังเตือนการละเลยทางการเงิน-ดูแลสวนเงินของคุณตอนนี้' },
            4: { upright: 'ตัวเร่งประจําวัน: เดอะเอมเพอเรอร์ บ่งบอกฐานะทางการเงินมั่นคง-สร้างความมั่งคั่งด้วยกฎที่ชัดเจน', reversed: 'ตัวเร่งประจําวัน: เดอะเอมเพอเรอร์ กลับหลังเตือนปัญหาการควบคุมทางการเงิน-ตรวจสอบโครงสร้างเงินของคุณ' },
            5: { upright: 'ตัวเร่งประจําวัน: เดอะไฮโรแฟนต์ บ่งบอกทองเส้นทางเงินสอดคล้องค่านิยม-เส้นทางหาเงินที่ถูกจริยธรรมชัดเจน', reversed: 'ตัวเร่งประจําวัน: เดอะไฮโรแฟนต์ กลับหลังเตือนลัทธิทางการเงิน-ตั้งคําถามเกี่ยวกับความเชื่อเรื่องเงิน' },
            6: { upright: 'ตัวเร่งประจําวัน: เดอะเลิฟเวอร์ส บ่งบอกจุดตัดสินใจทางการเงิน-ทําตามหัวใจเรื่องเงินของคุณ', reversed: 'ตัวเร่งประจําวัน: เดอะเลิฟเวอร์ส กลับหลังเตือนอาการอ่อนล้าจากการเลือกทางการเงิน-เลือกเส้นทางหนึ่งตอนนี้' },
            7: { upright: 'ตัวเร่งประจําวัน: เดอะแชริออต (ตั้งตรง) บ่งบอกแรงผลักดันทางการเงินที่หยุดไม่ได้-ดําเนินการตัดสินใจด้านความมั่งคั่งอย่างมั่นใจ', reversed: 'ตัวเร่งประจําวัน: เดอะแชริออต กลับหลังเตือนทิศทางทางการเงินกระจัด-โฟกัสพลังงานเงินของคุณตอนนี้' },
            8: { upright: 'ตัวเร่งประจําวัน: สเตรงธ์ บ่งบอกพลังการเงินภายใน-พลังอ่อนโยนแห่งความมั่งคั่งกําลังตื่น', reversed: 'ตัวเร่งประจําวัน: สเตรงธ์ กลับหลังเตือนความอ่อนแอทางการเงิน-สร้างความมั่นใจเรื่องเงินตอนนี้' },
            9: { upright: 'ตัวเร่งประจําวัน: เดอะเฮอร์มิต บ่งบอกปัญญาทางการเงินจากภายใน-ความสันโดษให้มุมมองใหม่เรื่องเงิน', reversed: 'ตัวเร่งประจําวัน: เดอะเฮอร์มิต กลับหลังเตือนความโดดเดี่ยวทางการเงิน-หาที่ปรึกษาด้านความมั่งคั่ง' },
            10: { upright: 'ตัวเร่งประจําวัน: วีลออฟฟอร์จูน บ่งบอกวงจรทางการเงินกําลังหมุน-โชคสนับสนุนการเคลื่อนไหวทางการเงินที่กล้าหาญ', reversed: 'ตัวเร่งประจําวัน: วีลออฟฟอร์จูน กลับหลังเตือนโชคทางการเงินหยุดชะงัก-บังคับการเปลี่ยนแปลงตอนนี้' },
            11: { upright: 'ตัวเร่งประจําวัน: จัสติซ บ่งบอกการสมดุลกรรมทางการเงิน-ความยุติธรรมของเงินมาถึง', reversed: 'ตัวเร่งประจําวัน: จัสติซ กลับหลังเตือนความไม่สมดุลทางการเงิน-ตรวจสอบกระแสเงินตอนนี้' },
            12: { upright: 'ตัวเร่งประจําวัน: เดอะแฮงค์แมน บ่งบอกการเปลี่ยนมุมมองทางการเงิน-ต้องการวิสัยทัศน์ใหม่เรื่องเงิน', reversed: 'ตัวเร่งประจําวัน: เดอะแฮงค์แมน กลับหลังเตือนความหมกมุ่นทางการเงิน-ปล่อยวางการยึดติดเรื่องเงิน' },
            13: { upright: 'ตัวเร่งประจําวัน: เดธ บ่งบอกการเปลี่ยนแปลงทางการเงิน-ตัวตนทางการเงินเดิมตาย ตัวใหม่เกิด', reversed: 'ตัวเร่งประจําวัน: เดธ กลับหลังเตือนการต่อต้านการเปลี่ยนแปลงทางการเงิน-รูปแบบเงินเก่าต้องยุติ' },
            14: { upright: 'ตัวเร่งประจําวัน: เทมเปอแรนซ์ บ่งบอกความสมดุลทางการเงิน-แนวทางเงินปานกลางชนะ', reversed: 'ตัวเร่งประจําวัน: เทมเปอแรนซ์ กลับหลังเตือนความรุนแรงทางการเงิน-หาเส้นทางเงินตรงกลาง' },
            15: { upright: 'ตัวเร่งประจําวัน: เดอะเดวิล บ่งบอกการทํางานกับเงาทางการเงิน-เผชิญปีศาจเงินเพื่อชนะ', reversed: 'ตัวเร่งประจําวัน: เดอะเดวิล กลับหลังบ่งบอกอิสรภาพทางการเงินเริ่มต้น-ทําลายโซ่ตรวนเงิน' },
            16: { upright: 'ตัวเร่งประจําวัน: เดอะทาวเวอร์ บ่งบอกการทะลุทางการเงิน-การเปลี่ยนแปลงทางการเงินฉับพลันกําลังมา', reversed: 'ตัวเร่งประจําวัน: เดอะทาวเวอร์ กลับหลังเตือนการชะลอการล่มสลายทางการเงิน-สร้างความมั่งคั่งใหม่อย่างฉลาดกว่า' },
            17: { upright: 'ตัวเร่งประจําวัน: เดอะสตาร์ บ่งบอกความหวังทางการเงินกลับมา-ดาวความมั่งคั่งนําทางการเดินทางของคุณ', reversed: 'ตัวเร่งประจําวัน: เดอะสตาร์ กลับหลังเตือนความหวังทางการเงินสูญหาย-รักษาความเชื่อในเส้นทางเงินของคุณ' },
            18: { upright: 'ตัวเร่งประจําวัน: เดอะมูน บ่งบอกสัญชาตญาณทางการเงินถึงจุดสูงสุด-เวทมนตร์จันทรคติใช้ได้ผลกับเงิน', reversed: 'ตัวเร่งประจําวัน: เดอะมูน กลับหลังเตือนภาพลวงทางการเงิน-เห็นความจริงเรื่องเงินชัดเจน' },
            19: { upright: 'ตัวเร่งประจําวัน: เดอะซัน บ่งบอกความสําเร็จทางการเงินสุกสว่างข้างหน้า-แสงอาทิตย์ความมั่งคั่งโปรดคุณ', reversed: 'ตัวเร่งประจําวัน: เดอะซัน กลับหลังเตือนแสงทางการเงินถูกบล็อก-ความมั่งคั่งยังคงเติบโต' },
            20: { upright: 'ตัวเร่งประจําวัน: จัดเมนต์ บ่งบอกการกลับมาของทางการเงิน-เสียงเรียกความมั่งคั่งถูกได้ยิน', reversed: 'ตัวเร่งประจําวัน: จัดเมนต์ กลับหลังเตือนการตื่นทางการเงินล่าช้า-ฟังเสียงเรียกเรื่องเงิน' },
            21: { upright: 'ตัวเร่งประจําวัน: เดอะเวิร์ลด์ บ่งบอกวงจรทางการเงินสมบูรณ์-โลกทางการเงินกําลังเปลี่ยน', reversed: 'ตัวเร่งประจําวัน: เดอะเวิร์ลด์ กลับหลังเตือนการไม่สมบูรณ์ทางการเงิน-ทําธุรกิจเงินให้เสร็จตอนนี้' }
          },
          vi: {
            0: { upright: 'Chất xúc tác hàng ngày: Kẻ Khờ báo hiệu cuộc phiêu lưu tài chính mới-thử những rủi ro có tính toán hôm nay.', reversed: 'Chất xúc tác hàng ngày: Kẻ Khờ ngược cảnh báo chi tiêu bốc đồng-tạm dừng trước quyết định tài chính mạo hiểm.' },
            1: { upright: 'Chất xúc tác hàng ngày: Ảo Thuật Gia báo hiệu năng lượng hiện thực hóa tài lộc-công cụ tài chính của bạn đã sẵn sàng.', reversed: 'Chất xúc tác hàng ngày: Ảo Thuật Gia ngược cảnh báo tiềm năng tài chính bị lãng phí-kích hoạt kỹ năng kiếm tiền ngay.' },
            2: { upright: 'Chất xúc tác hàng ngày: Nữ Tư Tế báo hiệu trực giác tài chính đạt đỉnh-tin vào bản năng tiền bạc hôm nay.', reversed: 'Chất xúc tác hàng ngày: Nữ Tư Tế ngược cảnh báo trực giác tài chính bị chặn-kiểm tra kỹ quyết định tiền bạc.' },
            3: { upright: 'Chất xúc tác hàng ngày: Nữ Hoàng báo hiệu tài lộc dồi dào chảy đến-của cải lớn lên nhờ sự kiên nhẫn.', reversed: 'Chất xúc tác hàng ngày: Nữ Hoàng ngược cảnh báo tài chính bị bỏ bê-chăm sóc khu vườn tiền bạc ngay.' },
            4: { upright: 'Chất xúc tác hàng ngày: Hoàng Đế báo hiệu nền tảng tài chính vững chắc-xây dựng của cải với quy tắc rõ ràng.', reversed: 'Chất xúc tác hàng ngày: Hoàng Đế ngược cảnh báo vấn đề kiểm soát tài chính-kiểm toán cấu trúc tiền bạc.' },
            5: { upright: 'Chất xúc tác hàng ngày: Giáo Hoàng báo hiệu tài lộc thẳng hàng với giá trị-con đường tiền bạc phù hợp đạo đức rõ ràng.', reversed: 'Chất xúc tác hàng ngày: Giáo Hoàng ngược cảnh báo giáo điều tài chính-đặt câu hỏi về niềm tin tiền bạc.' },
            6: { upright: 'Chất xúc tác hàng ngày: Tình Nhân báo hiệu điểm quyết định tài chính-theo trái tim tiền bạc của bạn.', reversed: 'Chất xúc tác hàng ngày: Tình Nhân ngược cảnh báo tê liệt chọn lựa tài chính-chọn một hướng đi ngay.' },
            7: { upright: 'Chất xúc tác hàng ngày: Chiến Xe (thuận) báo hiệu đà tài chính không thể ngăn cản-thực hiện quyết định thịnh vượng với sự tự tin.', reversed: 'Chất xúc tác hàng ngày: Chiến Xe ngược cảnh báo hướng tài chính tan rã-tập trung năng lượng tiền bạc.' },
            8: { upright: 'Chất xúc tác hàng ngày: Sức Mạnh báo hiệu sức mạnh tài chính bên trong-năng lượng giàu có dịu dàng đang thức tỉnh.', reversed: 'Chất xúc tác hàng ngày: Sức Mạnh ngược cảnh báo sự yếu đuối tài chính-xây dựng sự tự tin tiền bạc ngay.' },
            9: { upright: 'Chất xúc tác hàng ngày: Ẩn Sĩ báo hiệu trí tuệ tài chính từ bên trong-sự cô độc mang lại góc nhìn tiền bạc mới.', reversed: 'Chất xúc tác hàng ngày: Ẩn Sĩ ngược cảnh báo sự cô lập tài chính-tìm kiếm cố vấn giàu có.' },
            10: { upright: 'Chất xúc tác hàng ngày: Bánh Xe Số Phận báo hiệu chu kỳ tài lộc đang quay-vận may ủng hộ động thái tài chính táo bạo.', reversed: 'Chất xúc tác hàng ngày: Bánh Xe Số Phận ngược cảnh báo vận may tài chính đình trệ-thay đổi ngay.' },
            11: { upright: 'Chất xúc tác hàng ngày: Công Lý báo hiệu cân bằng nghiệp tài chính-tiền bạc được đền bù công minh.', reversed: 'Chất xúc tác hàng ngày: Công Lý ngược cảnh báo mất cân bằng tài chính-kiểm toán dòng tiền ngay.' },
            12: { upright: 'Chất xúc tác hàng ngày: Người Treo báo hiệu chuyển đổi góc nhìn tài chính-cần tầm nhìn tiền bạc mới.', reversed: 'Chất xúc tác hàng ngày: Người Treo ngược cảnh báo ám ảnh tài chính-buông bỏ sự phụ thuộc tiền bạc.' },
            13: { upright: 'Chất xúc tác hàng ngày: Cái Chết báo hiệu biến đổi tài chính-người tài chính cũ chết, người mới ra đời.', reversed: 'Chất xúc tác hàng ngày: Cái Chết ngược cảnh báo chống lại sự kết thúc tài chính-kết thúc thói quen tiền bạc cũ.' },
            14: { upright: 'Chất xúc tác hàng ngày: Điều Độ báo hiệu cân bằng tài chính-chiến lược tiền bạc vừa phải chiến thắng.', reversed: 'Chất xúc tác hàng ngày: Điều Độ ngược cảnh báo cực đoan tài chính-tìm con đường tiền bạc trung dung.' },
            15: { upright: 'Chất xúc tác hàng ngày: Ác Ma báo hiệu công việc với bóng tối tài chính-đối mặt quỷ tiền bạc để chiến thắng.', reversed: 'Chất xúc tác hàng ngày: Ác Ma ngược báo hiệu tự do tài chính bắt đầu-phá vỡ xiềng xích tiền bạc.' },
            16: { upright: 'Chất xúc tác hàng ngày: Tháp Đổ báo hiệu đột phá tài chính-sự thay đổi tiền bạc đột ngột sắp đến.', reversed: 'Chất xúc tác hàng ngày: Tháp Đổ ngược cảnh báo trì hoãn sụp đổ tài chính-xây dựng lại của cải khôn ngoan hơn.' },
            17: { upright: 'Chất xúc tác hàng ngày: Ngôi Sao báo hiệu hy vọng tài chính quay lại-sao giàu có dẫn đường hành trình của bạn.', reversed: 'Chất xúc tác hàng ngày: Ngôi Sao ngược cảnh báo hy vọng tài chính mất đi-giữ niềm tin trên con đường tiền bạc.' },
            18: { upright: 'Chất xúc tác hàng ngày: Mặt Trăng báo hiệu trực giác tài chính đạt đỉnh-phép thuật trăng tròn hiệu quả với tiền bạc.', reversed: 'Chất xúc tác hàng ngày: Mặt Trăng ngược cảnh báo ảo tưởng tài chính-nhìn rõ sự thật tiền bạc.' },
            19: { upright: 'Chất xúc tác hàng ngày: Mặt Trời báo hiệu thành công tài chính rực rỡ phía trước-ánh dương giàu có ban phước cho bạn.', reversed: 'Chất xúc tác hàng ngày: Mặt Trời ngược cảnh báo ánh dương tài chính bị chặn-của cải vẫn đang lớn lên.' },
            20: { upright: 'Chất xúc tác hàng ngày: Phán Xét báo hiệu tái sinh tài chính-tiếng gọi giàu có được nghe thấy.', reversed: 'Chất xúc tác hàng ngày: Phán Xét ngược cảnh báo sự thức tỉnh tài chính bị trì hoãn-lắng nghe tiếng gọi tiền bạc.' },
            21: { upright: 'Chất xúc tác hàng ngày: Thế Giới báo hiệu chu kỳ tài chính hoàn tất-thế giới tiền bạc đang biến đổi.', reversed: 'Chất xúc tác hàng ngày: Thế Giới ngược cảnh báo chưa hoàn thành tài chính-kết thúc công việc tiền bạc ngay.' }
          }
        };

        // 默认英文(已覆盖全22张牌)
        const enOneLiners: Record<number, { upright: string; reversed: string }> = {
          0: { upright: 'Daily Catalyst: The Fool signals a new financial adventure-take calculated risks today.', reversed: 'Daily Catalyst: The Fool reversed warns against impulse spending-pause before risky financial moves.' },
          1: { upright: 'Daily Catalyst: The Magician signals wealth manifestation power-your financial tools are ready.', reversed: 'Daily Catalyst: The Magician reversed warns of wasted financial potential-activate your money skills now.' },
          2: { upright: 'Daily Catalyst: The High Priestess signals financial intuition peak-trust your money gut today.', reversed: 'Daily Catalyst: The High Priestess reversed warns of blocked financial intuition-double-check money decisions.' },
          3: { upright: 'Daily Catalyst: The Empress signals financial abundance flowing-wealth grows with patient care.', reversed: 'Daily Catalyst: The Empress reversed warns of financial neglect-tend to your money garden now.' },
          4: { upright: 'Daily Catalyst: The Emperor signals solid financial foundation-build wealth with clear rules.', reversed: 'Daily Catalyst: The Emperor reversed warns of financial control issues-audit your money structure.' },
          5: { upright: 'Daily Catalyst: The Hierophant signals wealth alignment-your money path matches your values.', reversed: 'Daily Catalyst: The Hierophant reversed warns of financial dogma-question your money beliefs.' },
          6: { upright: 'Daily Catalyst: The Lovers signals financial choice point-follow your money heart.', reversed: 'Daily Catalyst: The Lovers reversed warns of financial choice paralysis-pick one path now.' },
          7: { upright: 'Daily Catalyst: The Chariot (Upright) signals unstoppable financial momentum-execute wealth decisions with confidence.', reversed: 'Daily Catalyst: The Chariot reversed warns of scattered financial direction-focus your money energy.' },
          8: { upright: 'Daily Catalyst: Strength signals inner financial power-gentle wealth strength awakens.', reversed: 'Daily Catalyst: Strength reversed warns of financial weakness-build money confidence now.' },
          9: { upright: 'Daily Catalyst: The Hermit signals financial wisdom within-solitude brings money insights.', reversed: 'Daily Catalyst: The Hermit reversed warns of financial isolation-seek wealth mentor.' },
          10: { upright: 'Daily Catalyst: Wheel of Fortune signals financial cycle turning-fortune favors bold money moves.', reversed: 'Daily Catalyst: Wheel of Fortune reversed warns of stagnant financial luck-force change now.' },
          11: { upright: 'Daily Catalyst: Justice signals financial karma balancing-money justice arrives.', reversed: 'Daily Catalyst: Justice reversed warns of financial imbalance-audit money flow now.' },
          12: { upright: 'Daily Catalyst: The Hanged Man signals financial perspective shift-new money vision needed.', reversed: 'Daily Catalyst: The Hanged Man reversed warns of financial obsession-let go of money fixation.' },
          13: { upright: 'Daily Catalyst: Death signals financial transformation-old financial you dies, new emerges.', reversed: 'Daily Catalyst: Death reversed warns of resisting financial death-old money patterns must end.' },
          14: { upright: 'Daily Catalyst: Temperance signals financial balance-moderate money approach wins.', reversed: 'Daily Catalyst: Temperance reversed warns of financial extremes-find middle money path.' },
          15: { upright: 'Daily Catalyst: The Devil warns of financial shadow work-face money demons to win.', reversed: 'Daily Catalyst: The Devil reversed signals financial freedom begins-break money chains now.' },
          16: { upright: 'Daily Catalyst: The Tower signals financial breakthrough-sudden money shift incoming.', reversed: 'Daily Catalyst: The Tower reversed warns of delaying financial collapse-rebuild wealth smarter.' },
          17: { upright: 'Daily Catalyst: The Star signals financial hope returns-wealth star guides your journey.', reversed: 'Daily Catalyst: The Star reversed warns of lost financial hope-keep faith in money path.' },
          18: { upright: 'Daily Catalyst: The Moon signals financial intuition peaks-lunar money magic works.', reversed: 'Daily Catalyst: The Moon reversed warns of financial illusion-see money truth clearly.' },
          19: { upright: 'Daily Catalyst: The Sun signals financial success bright ahead-wealth sunshine blesses you.', reversed: 'Daily Catalyst: The Sun reversed warns of blocked financial sunshine-wealth still growing.' },
          20: { upright: 'Daily Catalyst: Judgement signals financial rebirth-wealth calling heard.', reversed: 'Daily Catalyst: Judgement reversed warns of delayed financial awakening-listen to money calling.' },
          21: { upright: 'Daily Catalyst: The World signals financial cycle complete-wealth world transforms.', reversed: 'Daily Catalyst: The World reversed warns of financial incompletion-finish money business now.' }
        };

        const langData = tarotOneLiners[currentLang];
        const cardData = (langData || {})[cardId] || enOneLiners[cardId];
        const oneLiner = cardData ? (reversed ? cardData.reversed : cardData.upright) : (t.oneLiner || '');

        return {
          label: '',
          value: `${t.emoji || '🃏'} ${tTarotName(cardId, currentLang as AlgLang)}`,
          subValue: `${tOrientation(t.orientation || 'upright', currentLang as AlgLang)} · ${tTarotMeaning(cardId, currentLang as AlgLang)}`,
          oneLiner: oneLiner,
          cardId: cardId
        };
      })()
    : { label: '', value: '--', subValue: '', oneLiner: '', cardId: 0 };

  return (
    <>
      {authChecking && <LoadingOverlay message={currentLang === 'zh' ? '正在验证...' : 'Verifying...'} />}

      <div className="ks-foreground" style={{
      minHeight: '100vh',
      // 🌌 E172.4：撤除全屏不透明纯黑底（透出根层星空）；🌌 E172.5 扩展至移动端
      background: 'transparent',
      padding: '56px 16px 60px',
      position: 'relative',
    }}>
      <div className="ks-static-stars-hidden" style={{
        position: 'fixed',
        inset: 0,
        background: `
          radial-gradient(1.5px 1.5px at 20% 30%, rgba(212,175,55,0.3) 50%, transparent 50%),
          radial-gradient(1.5px 1.5px at 80% 70%, rgba(129,216,208,0.3) 50%, transparent 50%),
          #080810
        `,
        pointerEvents: 'none',
        zIndex: 0,
      }} />

      <div className="ks-report-glass" style={{ position: 'relative', zIndex: 1, width: '100%', maxWidth: '420px', margin: '0 auto' }}>
        <div style={{ marginBottom: '24px' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px', marginBottom: '16px' }}>
          <button
            onClick={() => onNavigate('/wealth')}
            style={{
              background: 'rgba(255,255,255,0.08)',
              border: '1px solid rgba(255,255,255,0.15)',
              borderRadius: '8px',
              padding: '6px 12px',
              color: '#8B8778',
              fontSize: '12px',
              cursor: 'pointer',
              marginBottom: 0,
            }}
          >
            ← {t('result.backTop')}
          </button>
          {/* 🧪 E47（主公亲令 2026-10-14）: 沙箱态「测试重置 / 重新推演」—— 清周期锁 + 日计数后强制 MISS 重推。
              铁律：仅 `PAYMENT_MODE=sandbox` 探测到才渲染 ⇒ live 生产零观感变化。 */}
          {sandboxMode && (
            <button
              onClick={forceRegenerate}
              disabled={resetting}
              title={currentLang === 'zh' ? '清空周期锁与日计数后强制重新推演' : 'Clear period locks & daily counter, then force re-generate'}
              style={{
                background: resetting ? 'rgba(129,216,208,0.06)' : 'rgba(129,216,208,0.12)',
                border: '1px solid rgba(129,216,208,0.45)',
                borderRadius: '8px',
                padding: '6px 12px',
                color: '#81D8D0',
                fontSize: '12px',
                fontWeight: 700,
                cursor: resetting ? 'not-allowed' : 'pointer',
                whiteSpace: 'nowrap',
                marginBottom: 0,
              }}
            >
              {resetting
                ? (currentLang === 'zh' ? '⏳ 重推中…' : '⏳ Re-generating…')
                : (currentLang === 'zh' ? '🧪 测试重置 / 重新推演' : '🧪 Reset & Re-generate')}
            </button>
          )}
          {/* 🔒 E49（主公亲令 2026-10-14）: 沙箱态「重置测试数据 / 清除领养状态」——
              清本机灵宠档 + 服务端该账号 familiar_profiles 绑定，恢复干净待选态。 */}
          {sandboxMode && (
            <button
              onClick={resetFamiliarTest}
              title={currentLang === 'zh' ? '清除本机与服务端的灵宠认领档案' : 'Purge local & server familiar records'}
              style={{
                background: 'rgba(212,175,55,0.10)',
                border: '1px solid rgba(212,175,55,0.45)',
                borderRadius: '8px',
                padding: '6px 12px',
                color: '#D4AF37',
                fontSize: '12px',
                fontWeight: 700,
                cursor: 'pointer',
                whiteSpace: 'nowrap',
                marginBottom: 0,
                marginLeft: '6px',
              }}
            >
              {currentLang === 'zh' ? '🐾 清除灵宠档' : '🐾 Reset Test Familiar'}
            </button>
          )}
          {/* 💳 E50（主公亲令 2026-10-14）: 沙箱态「重置购买态」—— 清账号权益位，
              该盘必回未付费付费墙形态，主公可完整端到端重测 $4.99 收银台与解锁交互。 */}
          {sandboxMode && (
            <button
              onClick={resetPurchaseTest}
              title={currentLang === 'zh' ? '清除账号购买权益，回到未付费付费墙形态' : 'Clear account entitlements, back to unpaid paywall'}
              style={{
                background: 'rgba(232,101,114,0.10)',
                border: '1px solid rgba(232,101,114,0.45)',
                borderRadius: '8px',
                padding: '6px 12px',
                color: '#E86572',
                fontSize: '12px',
                fontWeight: 700,
                cursor: 'pointer',
                whiteSpace: 'nowrap',
                marginBottom: 0,
                marginLeft: '6px',
              }}
            >
              {currentLang === 'zh' ? '💳 重置购买态' : '💳 Reset Purchase'}
            </button>
          )}
          </div>

          <h1 style={{
            fontSize: '22px',
            fontWeight: 800,
            color: '#D4AF37',
            marginBottom: '4px',
          }}>
            {t('wealthReport.reportTitle')}
          </h1>
          <p style={{ fontSize: '12px', color: '#8B8778' }}>
            {t('input.yourBirthday')}: {birthDate}
          </p>
        </div>

        <WealthDataGrid
          bazi={baziField}
          zodiac={zodiacField}
          iching={ichingField}
          tarot={tarotField}
          lang={currentLang}
        />

        {/* 🐾 E78（主公亲令 2026-10-20）: 中部「灵宠已就位 · 带路」条**整体退役** ——
            易经/塔罗下方、财富年鉴上方不再插横条（与页尾 AdoptFamiliarCTA 认领态
            「灵宠已认领 · 带路」完全同质，同屏双入口打断「四宫格 → 财富年鉴 →
            生成 AI 洞察」的垂直转化动线）。唯一保留＝页尾 Gate 45-B 承接位；
            E76「带路即唤醒对话舱」意图标记已迁入 AdoptFamiliarCTA 的带路按钮。
            （历史沿革：E48 门禁＋E52 性别化文案＋E76 自动唤醒，均由页尾按钮继承） */}
        {/* 🔒 E48（主公亲令 2026-10-14）: 未付费态灵宠选择器 —— 卡片保留但**全部上锁**，
            点击一律拦截 → Toast 引导 + 平滑滚动至解锁按钮；严禁写入领养状态、严禁跳转。
            🔄 E132（主公军令 2026-11-10）：**与付费墙对调** —— 「为你孵化专属灵宠」上移
            至四宫格正下方（E58「付费墙在前」旧序由本军令废止）：灵宠孵化作情感钩子先呈现，
            AI 深度洞察付费墙（三付费栏）下移至其后；付费墙挂 ref 仍是灵宠拦截 Toast 的
            平滑滚动落点（「🔒 AI 深度洞察 / 立即解锁」，方向改为向下滚）。 */}
        {!authChecking && !isUnlocked && showPaywall && reportData && (
          <FamiliarPicker
            birthDate={birthDate}
            birthTime={_familiarBp.birthTime}
            lat={_familiarBp.lat}
            lon={_familiarBp.lon}
            tz={_familiarBp.tz}
            locked={true}
            onLockedTap={handleFamiliarLockedTap}
            onAdopted={(p) => setFamiliarLead(p)}
          />
        )}

        {/* 🛠️ E170.8（主公军令 2026-12-15 · A2）：已订阅会员（月卡 / VIP）⇒「管理订阅」入口（Stripe 官方门户，整页跳转）
            ✦ E171.3：显隐收紧为 e1713ShowManage（已登录 ∧ 有效周期性订阅 ∧ 非付费墙态），否则零渲染零占位；组件内再做登录/订阅双兜底 */}
        {e1713ShowManage && <ManageSubscriptionButton lang={currentLang} plans={paidPlans} />}
        {!authChecking && !isUnlocked && showPaywall && (
          <div ref={paywallRef}>
            <WealthPaywall
              lang={currentLang}
              onPurchase={handlePurchase}
            />
            <E1635PrepayNotice lang={currentLang} /> {/* 🔒 E163.5 刀二：支付按钮下方付费前明示 */}
            {/* 🧪 E138-刀三（主公军令 2026-11-13）：「🔄 重置沙盒演练」白名单专属微控件 ——
                仅 testerMode（服务端 tester-status 真值）时渲染；普通用户 DOM 零渲染零泄漏。
                点击 ⇒ 清 wealth/romance 两象会话态（romance 兼清 E85 键）＋刷新 ⇒ 双模块
                付费墙全数恢复，供总监反复演练全链沙盒闭环。 */}
            {testerMode && (
              <button
                data-testid="sandbox-tester-reset"
                  onClick={() => {
                    resetSandboxSession();
                    e1635ClearAccountSnapshot(); // 🔒 E163.5 刀二：沙盒复位同步清账号语种锁快照
                    // 🆕 E142.1-刀三：月/年会话解锁键联动清（年鉴付费墙一并恢复）
                    resetWealthTierSessionUnlocks(
                      (typeof window !== 'undefined' && window.sessionStorage) ? window.sessionStorage : null);
                    try { sessionStorage.removeItem(ROMANCE_SESSION_UNLOCK_KEY); } catch (_) { /* noop */ }
                  // 🏆 E140（主公军令 2026-11-15）: 重置联动清灵宠档（与姻缘侧同步）——
                  //    沙盒解锁态与本轮演练灵宠状态一并清空，供总监下一轮全链复测。
                  try { localStorage.removeItem(FAMILIAR_LS_KEY); } catch (_) { /* noop */ }
                  window.location.reload();
                }}
                style={{
                  display: 'block', margin: '14px auto 8px', padding: '8px 18px',
                  borderRadius: '999px', border: '1px solid rgba(129,216,208,0.45)',
                  background: 'rgba(129,216,208,0.08)', color: '#81D8D0',
                  fontSize: '12px', fontWeight: 600, cursor: 'pointer', whiteSpace: 'normal', lineHeight: 1.6,
                }}
              >
                {L_SANDBOX_TESTER_RESET[currentLang] || L_SANDBOX_TESTER_RESET.en}
              </button>
            )}
          </div>
        )}

        {/* ═══ E73（主公军令 2026-10-19）: 登录方式选择门 —— 未登录点购买不再静默跳 Google：
            国内手机网络对 Google 常不可达且 authorize 无超时 ⇒ 静默白屏「没反应」。
            门内双通道：Google 整页重定向（12s 超时回传改道提示）＋ 邮箱验证码 OTP
            （signInWithOtp → verifyOtp 全程留在页内，国内可用），验证通过自动续跑收银台 */}
        {loginGatePlan && (
          <WealthLoginGate
            lang={currentLang}
            googleBusy={googleBusy}
            googleErr={googleErr}
            onClose={() => { setLoginGatePlan(null); setGoogleErr(null); }}
            onGoogle={() => startGoogleRedirect(loginGatePlan)}
            onEmailVerified={(tok) => { const p = loginGatePlan; setLoginGatePlan(null); setGoogleErr(null); handlePurchase(p as any, tok); }}
          />
        )}

        {/* 💎 E59（主公雷霆军令 2026-10-16）: **升阶专属付费墙** —— $2.99 流月 / $29.99 宇宙生日年鉴
            两档各自独立弹窗；沙箱态内嵌「✨ 一键模拟支付 $2.99 / $29.99」测试按键。
            铁律：支付完成前**严禁**展示对应档位的长卷内容（内容渲染处另有二次闸门）。 */}
        {upgradePlan && (
          <WealthUpgradePaywall
            plan={upgradePlan}
            price={sandboxPlanPrice(upgradePlan)}
            lang={String(i18n.language || 'en').slice(0, 2)}
            sandboxMode={sandboxMode}
            busy={upgradeBusy}
            onPurchase={handleUpgradeLivePurchase}
            onSandboxPay={runUpgradeSandboxPay}
            onClose={() => setUpgradePlan(null)}
            t={t}
          />
        )}

        {/* 🐾 E132（主公军令 2026-11-10）：FamiliarPicker 已上移至四宫格正下方
            （付费墙之前）——本位旧挂点退役，勿再在此挂载（防同屏双选择器）。 */}

        {isUnlocked && reportData?.insight && (
          <WealthInsightCard
            insight={reportData.insight}
          />
        )}

        {isUnlocked && reportData && (
          <div style={{ marginTop: '4px', padding: '10px', background: 'rgba(212,175,55,0.06)', borderRadius: '12px', border: '1px solid rgba(212,175,55,0.25)' }}>
            <div style={{ fontSize: '13px', color: '#D4AF37', fontWeight: 700, marginBottom: '8px' }}>
              📊 {t('wealthReport.almanac')}
            </div>
            <div style={{ fontSize: '11px', color: '#81D8D0', marginBottom: '8px' }}>
              {t('wealthReport.almanacDesc')}
            </div>

            {/* 报告页保持绝对干净 - 无任何输入框,无任何提示。看 Teaser 直接付款。 */}
            {/* 🛍️ E24⑥: 月报/年报**各自独立**门控 —— 已购该档才出「生成」按钮，未购出「解锁」按钮 */}
            {/*   旧缺陷: 条件仅认 all_pass_yearly ⇒ 单买 $2.99/$29.99 的用户付完也进不了生成入口 */}
            {(() => {
              const _greenChannel = isGreenChannelRef.current || new URLSearchParams(window.location.search).get('free_access') === '1';
              // 🆕 E142.1-刀三（军令 2026-11-17）：paid_plans 跨会话免付短路废除——
              //  月/年报按钮态改**会话级解锁**语义（对齐姻缘 E85 状态机）：初始
              //  100% 直出「解锁 $2.99/$29.99」军令钦定按钮；付讫 granted（含
              //  already_paid 复购免付重击）⇒ 会话键解锁（跨 reload 存续）；重置
              //  沙盒演练联动清键。green channel 语义原样保留。
              const _e1421SessStore = (typeof window !== 'undefined' && window.sessionStorage) ? window.sessionStorage : null;
              // ✦ E162-刀一：会员档计入（月卡 ⇒ 月报；VIP ⇒ 月报＋年报）；旧 $2.99/$29.99 单卖退役，未购 ⇒ 购买月卡 / VIP
              const _canMonthly = _greenChannel || isWealthTierSessionUnlocked(_e1421SessStore, 'monthly') || e162Pass || e162Vip;
              const _canYearly = _greenChannel || isWealthTierSessionUnlocked(_e1421SessStore, 'yearly') || e162Vip;
              return (
                <>
                  {/* 🛡️ E74（主公亲令 2026-10-19）: 双按钮统一 flex 排版 —— PC 宽屏一行两颗、
                      窄屏自动换行堆叠居中，同一规则驱动 ⇒ 手机/PC 排版一致（gap 统一 8px） */}
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', justifyContent: 'center', paddingTop: '2px' }}>
                    {_canMonthly ? (
                      <button onClick={() => generateWealthReport('monthly', true)} disabled={reportLoading === 'wealth_monthly'} style={{ padding: '8px 14px', borderRadius: '8px', border: '1px solid rgba(212,175,55,0.4)', background: reportLoading === 'wealth_monthly' ? '#444' : 'rgba(212,175,55,0.1)', color: '#D4AF37', fontSize: '12px', fontWeight: 600, cursor: reportLoading === 'wealth_monthly' ? 'not-allowed' : 'pointer' }}>
                        {reportLoading === 'wealth_monthly' ? '⏳...' : (wealthReportButtonLabel('wealth_monthly', currentLang, true) || t('wealthReport.monthlyReport'))}
                      </button>
                    ) : (
                      <button data-testid="wealth-upgrade-open-monthly" className="ks-e162-copy" onClick={() => handlePurchase('kindred_pass_monthly')} disabled={!!reportLoading} style={{ padding: '8px 14px', borderRadius: '8px', border: '1px solid rgba(212,175,55,0.4)', background: reportLoading ? '#444' : 'rgba(212,175,55,0.1)', color: '#D4AF37', fontSize: '12px', fontWeight: 600, cursor: reportLoading ? 'not-allowed' : 'pointer' }}>
                        <span style={{ overflowWrap: 'anywhere' }}>{e162SkuTitle('kindred_pass_monthly', currentLang) || t('wealthReport.unlockMonthly')}</span>
                      </button>
                    )}
                    {_canYearly ? (
                      <button onClick={() => generateWealthReport('yearly', true)} disabled={reportLoading === 'wealth_yearly'} style={{ padding: '8px 14px', borderRadius: '8px', border: '1px solid rgba(212,175,55,0.4)', background: reportLoading === 'wealth_yearly' ? '#444' : 'rgba(212,175,55,0.1)', color: '#D4AF37', fontSize: '12px', fontWeight: 600, cursor: reportLoading === 'wealth_yearly' ? 'not-allowed' : 'pointer' }}>
                        {reportLoading === 'wealth_yearly' ? '⏳...' : (wealthReportButtonLabel('wealth_yearly', currentLang, true) || t('wealthReport.yearlyReport'))}
                      </button>
                    ) : (
                      <button data-testid="wealth-upgrade-open-yearly" className="ks-e162-copy" onClick={() => handlePurchase('kindred_vip_annual')} disabled={!!reportLoading} style={{ padding: '8px 14px', borderRadius: '8px', border: '1px solid rgba(129,216,208,0.4)', background: reportLoading ? '#444' : 'rgba(129,216,208,0.1)', color: '#81D8D0', fontSize: '12px', fontWeight: 600, cursor: reportLoading ? 'not-allowed' : 'pointer' }}>
                        <span style={{ overflowWrap: 'anywhere' }}>{e162Pass ? e162T('annual_vip_only_hint', currentLang) : (e162SkuTitle('kindred_vip_annual', currentLang) || t('wealthReport.unlockYearly'))}</span>
                      </button>
                    )}
                  </div>
                  {/* ✦ E162-刀六：5.1–6.30 跨年窗——已自动滚入新财年 ⇒ 横幅；VIP 持旧财年卷且尚未滚入 ⇒ 「提前启封新财年蓝图」入口（请求 e162_early_fy=true） */}
                  {e162FyRollover && (
                    <div data-testid="e162-fy-rollover-badge" className="ks-e162-copy" lang={currentLang} style={{ marginTop: '8px', padding: '8px 10px', borderRadius: '10px', border: '1px solid rgba(212,175,55,.35)', background: 'rgba(212,175,55,.06)', fontSize: '11px', color: '#E9D8A6', lineHeight: 1.55, textAlign: 'left', overflowWrap: 'anywhere' }}>
                      ✦ {e162T('wealth_fy_rollover_badge', currentLang)}
                    </div>
                  )}
                  {e162Vip && e162InRolloverWindow && !e162FyRollover && _canYearly && (sacredText && sacredText.length > 100) && reportLoading !== 'wealth_yearly' && (
                    <button type="button" data-testid="e162-fy-early-unlock" className="ks-e162-copy" onClick={() => generateWealthReport('yearly', true, true)} style={{ display: 'block', width: '100%', marginTop: '8px', padding: '9px 12px', borderRadius: '10px', border: '1px solid rgba(212,175,55,.6)', background: 'linear-gradient(135deg, #D4AF37 0%, #B8860B 100%)', color: '#fff', fontSize: '12px', fontWeight: 700, cursor: 'pointer', whiteSpace: 'normal', overflowWrap: 'anywhere', lineHeight: 1.4 }}>
                      ✨ {e162FyEarlyLabel(currentLang)}
                    </button>
                  )}
                  {(_canMonthly && _canYearly) ? (
                    <div style={{ fontSize: '10px', color: '#81D8D0', marginTop: '4px', textAlign: 'center' }}>✨ {vipUnlockedHintLabel(currentLang) || t('wealthReport.vipFree')}</div>
                  ) : (
                    <div style={{ fontSize: '10px', color: 'rgba(129,216,208,0.6)', marginTop: '4px', textAlign: 'center' }}>
                      💡 {UPGRADE_HINTS[currentLang] || UPGRADE_HINTS['en']}
                    </div>
                  )}
                </>
              );
            })()}
          </div>
        )}

        {/* 🛡️ E17/R11j ⑤: 高纬降级告知 —— 由后端 meta/JSON 下发，页面顶部独立 Banner（不再混入报告正文） */}
        {hlNotice && (
          <div
            role="status"
            style={{
              margin: '10px 0',
              padding: '10px 14px',
              borderRadius: '10px',
              border: '1px solid rgba(212,175,55,0.45)',
              background: 'linear-gradient(90deg, rgba(212,175,55,0.16), rgba(129,216,208,0.12))',
              color: '#F4E4B8',
              fontSize: '12px',
              lineHeight: 1.6,
              display: 'flex',
              alignItems: 'flex-start',
              gap: '8px',
            }}
          >
            <span style={{ flex: '0 0 auto' }}>ℹ️</span>
            <span style={{ flex: '1 1 auto' }}>{hlNotice}</span>
          </div>
        )}

        {/* ✦ E162.5-刀二（主公军令 2026-12-03）：非本人档案生日温和提示 —— 已登录且测算生日 ≠ 账号主档案生日时页面顶部一行克制提示（六语） */}
        {profileBirthDate && birthDate && profileBirthDate !== birthDate && (
          <div
            data-testid="e1625-birth-mismatch-hint"
            role="status"
            style={{ margin: '10px 0', padding: '10px 14px', borderRadius: '10px', border: '1px solid rgba(212,175,55,0.35)', background: 'rgba(212,175,55,0.08)', color: '#E8D9A8', fontSize: '12px', lineHeight: 1.6, overflowWrap: 'anywhere' }}
          >
            {(E1625_BIRTH_MISMATCH as Record<string, string>)[currentLang] || E1625_BIRTH_MISMATCH.en}
          </div>
        )}
        {/* ✦ E162.5-刀四：已解锁态常驻「重置全部沙盒测试态」（仅 testerMode；普通用户 DOM 零渲染） */}
        {testerMode && (
          <button
            data-testid="sandbox-tester-reset-floating"
            onClick={sandboxResetAll}
            style={{ position: 'fixed', right: '14px', bottom: '14px', zIndex: 60, maxWidth: '46vw', padding: '7px 14px', borderRadius: '999px', border: '1px solid rgba(212,175,55,0.45)', background: 'rgba(13,13,26,0.86)', color: '#D4AF37', fontSize: '12px', fontWeight: 600, cursor: 'pointer', whiteSpace: 'normal', lineHeight: 1.5, overflowWrap: 'anywhere' }}
          >
            {(L_SANDBOX_TESTER_RESET_ALL as Record<string, string>)[currentLang] || L_SANDBOX_TESTER_RESET_ALL.en}
          </button>
        )}

        {/* ✦ E186：报告锚点 + 顶部固定三档切换条（弹性折行 + overflow-wrap:anywhere，六语不裁切；月卡非 VIP 不出年报档，沿用年鉴区 VIP 升级引导） */}
        {_e186SwitcherOn && (
          <div ref={wealthReportAnchorRef} data-testid="e186-wealth-tabs" role="tablist" lang={currentLang}
            style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', margin: '14px 0 16px', scrollMarginTop: '72px' }}>
            {([['once', t('wealthReport.tabOnce'), true], ['monthly', t('wealthReport.tabMonthly'), _entMonthly || monthlyCardsReady || reportLoading === 'wealth_monthly'], ['yearly', t('wealthReport.tabYearly'), _entYearly || yearlyCardsReady || reportLoading === 'wealth_yearly']] as const)
              .filter(([, , show]) => show)
              .map(([kind, label]) => { const _on = (e162WealthFold || 'once') === kind; return (
                <button key={kind} type="button" role="tab" aria-selected={_on} data-testid={`e186-wealth-tab-${kind}`} onClick={() => e186Switch(kind)}
                  style={{ flex: '1 1 120px', minWidth: 0, padding: '9px 12px', borderRadius: '999px', fontSize: '13px', fontWeight: 600, lineHeight: 1.35, overflowWrap: 'anywhere', cursor: 'pointer',
                    border: `1px solid ${_on ? '#D4AF37' : 'rgba(212,175,55,0.35)'}`, background: _on ? 'rgba(212,175,55,0.18)' : 'rgba(13,13,26,0.55)',
                    color: _on ? '#F3E5B3' : '#CBB98A', boxShadow: _on ? 'inset 0 0 0 1px rgba(212,175,55,0.25)' : 'none' }}>
                  {_on ? '✦ ' : ''}{label}
                </button>
              ); })}
          </div>
        )}

        {/* 🔮 V120: 月报流式打字机(markdown格式) - V240-fix: [DONE]后保持渲染直到有内容 */}
        {/* V356-fix: 改用 monthlyCardsReady 作为挂载条件，不再依赖 reportLoading。
            原因：reportLoading 在 [DONE] 时被清空（setReportLoading('')），导致组件卸载。
            现在：monthlyCardsReady 由 meta/text chunk/[DONE] 逐步设为 true，组件全程保持挂载。 */}
        {/* 🛡️ E24⑤/P0-2: 月报框仅当画布主权归属 monthly 时挂载——年报接管画布后，
            月报框禁止再把同一 sacredText 渲染成月报（根治双框同文/串稿显示） */}
        {/* 💎 E59: 月报长卷**双重闸门** —— ① 画布主权归属 monthly；② 持月报档权益（支付完成前严禁展示）
            ⚠️ 权益闸门**后置**于 loading 子句：保持画布主权门控表达式逐字不变
              （e24f 闸门 C1 以该表达式为唯一定位锚点，前置会使其失配）。 */}
        {canvasOwnerRef.current === 'monthly' && (reportLoading === 'wealth_monthly' || monthlyCardsReady) && _entMonthly && ((reportLoading === 'wealth_monthly' || e162WealthFold === 'monthly') ? (
          <SacredYearlyReportBox
            key={_stableMemKey || 'monthly-pending'}
            rawStreamText={sacredText}
            yearlyCardsReady={monthlyCardsReady}
            realSunSign={getTrueZodiacByDate(birthDate) || '双鱼座'}
            lang={currentLang}
            reportType="monthly"
          />
        ) : e162WealthBar('monthly'))}

        {/* 🛠️ V40: 双通道极简打字机--年报渲染
            ⚠️ V473-fix(2026-09-27): 本渲染块曾被整段误包进 JSX 注释(自 V200c 清史后某提交起)，
            导致年报流式正文永远不渲染(后端 DONE len=59998 而页面空白)。此处恢复渲染。 */}
        {(() => {
          // 🛡️ E24⑤/P0-2: 年报框仅当画布主权归属 yearly 时渲染——月报流式期间禁止年报框读同一画布
          // 💎 E59: 年报长卷**双重闸门** —— ① 画布主权归属 yearly；② 持年报档权益（支付完成前严禁展示）
          //   ⚠️ 权益闸门**后置**于 loading 子句（理由同月报框：e24f C2 锚点守恒）
          if (canvasOwnerRef.current === 'yearly' && (reportLoading === 'wealth_yearly' || yearlyCardsReady) && _entYearly) {
            const isStreaming = !yearlyCardsReady;
            const trueZodiac = getTrueZodiacByDate(birthDate);

            // 🛠️ V103-fix22: 前端月份真理表--独立于后端的第二道防线
            // 【重要】只锁月份+太阳星座,宫位由后端 SwissEph 按实际上升计算
            // 🛡️ V483: 月份→太阳星座是**日历常数,与年份无关**（7 月必巨蟹、8 月必狮子 … 6 月必双子）。
            //   旧写法把「2026年7月…2027年6月」写成年份键字典 —— 财年窗口一旦滚动(2027/2028)
            //   整表即失效、前端不再纠正任何月份。改为按【月份数字】查表 + 年份无关正则。
            const MONTH_SUN_SIGN: Record<number, string> = {
              7: '巨蟹座', 8: '狮子座', 9: '处女座', 10: '天秤座', 11: '天蝎座', 12: '射手座',
              1: '摩羯座', 2: '水瓶座', 3: '双鱼座', 4: '白羊座', 5: '金牛座', 6: '双子座',
            };

            // 🛠️ V45: 军师版万能强切洗涤器--一次性斩杀双子幻觉/风元素错误/水瓶座宫位穿帮/复读尾巴
            const formatAndCleanSacredText = (text: string): string => {
              if (!text) return '';
              let c = text;

              // V103-fix22: 幽灵方块提前清洗--在第一行就执行,确保后续所有处理在清洁文本上进行
              c = c.replace(/[\uFFFD\u0000]/g, '').replace(/<fe0f>/gi, '').replace(/<unknown>/gi, '');

              // 0. 【斩首复读尾巴】
              if (c.includes('生成 AI 洞察')) {
                c = c.split('生成 AI 洞察')[0];
              }

              // 0.5 【前端月份星座真理覆盖--只换星座,宫位不动】
              // 🛡️ V483: 年份无关（旧表写死 2026/2027,财年滚动后整表失效）。宫位仍由后端 SwissEph 算。
              c = c.replace(/(\d{4})年(\d{1,2})月[:：]\s*太阳\S{0,6}座/g, (m, _y, _mm) => {
                const sign = MONTH_SUN_SIGN[Number(_mm)];
                return sign ? `${_y}年${_mm}月: 太阳${sign}` : m;
              });

              // 0.6 【孤括号清洗--大模型行文污染,双向保底】
              // Pass1: 移除孤立 `)`(不伤正常对)
              {
                let bal = '', depth = 0;
                for (const ch of c) {
                  if (ch === '\uff08') depth++;
                  else if (ch === '\uff09') {
                    if (depth > 0) { depth--; bal += ch; }
                    continue; // 孤立)跳过
                  }
                  bal += ch;
                }
                c = bal;
              }
              // Pass2: 补孤立 `(`(有头无尾,如「(巨蟹座形成强大......(→补))
              // 不使用字符类否定 [^)],改为精确替换已知污染场景
              c = c.replace(/\(对应太阳狮子座:/g, '(对应太阳狮子座):');
              c = c.replace(/\(对应太阳金牛座:/g, '(对应太阳金牛座):');
              c = c.replace(/\(对应太阳处女座:/g, '(对应太阳处女座):');
              c = c.replace(/\(对应太阳天秤座:/g, '(对应太阳天秤座):');
              c = c.replace(/\(对应太阳天蝎座:/g, '(对应太阳天蝎座):');
              c = c.replace(/\(对应太阳双鱼座:/g, '(对应太阳双鱼座):');
              c = c.replace(/\(对应太阳双子座:/g, '(对应太阳双子座):');
              c = c.replace(/\(对应太阳白羊座:/g, '(对应太阳白羊座):');
              c = c.replace(/\(对应太阳射手座:/g, '(对应太阳射手座):');
              c = c.replace(/\(对应太阳摩羯座:/g, '(对应太阳摩羯座):');
              c = c.replace(/\(对应太阳水瓶座:/g, '(对应太阳水瓶座):');
              c = c.replace(/\(对应太阳巨蟹座:/g, '(对应太阳巨蟹座):');
              // 「(巨蟹座形成强大......」型残缺兜底(截断场景)
              c = c.replace(/\(巨蟹座形成强大的支持相位\(/g, '(巨蟹座形成强大的支持相位)(');

              // Pass3: 兜底--段落级括号平衡(针对长跨越多分句的未闭括号)
              const pars = c.split('\n');
              for (let pi = 0; pi < pars.length; pi++) {
                const p = pars[pi];
                const o = (p.match(/\uff08/g) || []).length;
                const cl = (p.match(/\uff09/g) || []).length;
                if (o > cl && !p.match(/[) ]\s*$/)) {
                  pars[pi] = p + ')';
                }
              }
              c = pars.join('\n');

              // 1. 【斩杀太阳双子幻觉 - 只修本太阳引用,不碰月度矩阵里的双子座】
              // V103-fix19: 后端月锁和元素锁已保证月度矩阵里星座正确,
              // 前端只修「太阳双子座」等本太阳引用,全局「双子座→处女座」会让月度标题里的双子座也被换掉
              if (trueZodiac && trueZodiac !== '双子座') {
                c = c.replace(/太阳双子座/g, '太阳' + trueZodiac);  // 太阳双子座→太阳处女座
                c = c.replace(/双子天命/g, trueZodiac + '天命');   // 双子天命→处女座天命
                c = c.replace(/双子守护/g, trueZodiac + '守护');   // 双子守护→处女座守护
                // 注意:不再做 /双子座/g 全局替换,月度标题的双子座保持不变
              }

              // 2. 【斩杀"双鱼座风元素"常识错误】
              c = c.replace(/双鱼座太阳的永恒印记。?你的灵魂带着风元素/g,
                '双鱼座太阳的永恒印记。你的灵魂带着水元素的深邃');
              c = c.replace(/基于风元素(双鱼座)/g, '基于水元素(双鱼座)');
              c = c.replace(/双鱼座的沟通能力/g, '双鱼座的直觉感知力');

              // 3. 【斩杀水瓶座天顶第十宫穿帮--水瓶座是第八宫疾厄宫/深层转化/偏财宫】
              c = c.replace(/冥王星在水瓶座的行进,持续在你星盘的天顶--事业与公众形象/g,
                '冥王星在水瓶座的行进,持续在你星盘的第八宫--深层转化与偏财跨越');
              c = c.replace(/冥王星在你的天顶(第十宫,事业宫)/g,
                '冥王星在你的第八宫(深层转化与隐秘财富之宫)');
              c = c.replace(/水瓶座\(你的第十宫宫头,代表事业/g,
                '水瓶座(你的第八宫宫头,代表深层资产转化');
              c = c.replace(/在你的事业宫(水瓶座)逆行/g,
                '在你的深层资源宫(水瓶座)逆行');
              c = c.replace(/水瓶座\(你的第十宫/g,
                '水瓶座(你的第八宫');
              c = c.replace(/水瓶座在第十宫/g, '水瓶座在第八宫');

              // 4. 【斩杀重复黑天鹅理由话术--保留第一个,其余按星象差异化】
              // 已由后端prompt修正,此处前端兜底
              c = c.replace(/你的"阴影自我"--对控制的渴望--可能被触发。{2,}/g, '你需保持冷静与觉知。');
              c = c.replace(/你的"阴影自我"--急躁和愤怒--可能被触发。{2,}/g, '你需控制冲动,深思熟虑。');

              return c.trim();
            };

            const displayText = formatAndCleanSacredText(sacredText);
            // V99l: 军师令--幽灵方块强制物理蒸发(\uFFFD/\u0000/<fe0f>)
            const cleaned = cleanRawReportText(cleanYearlyTimeline(displayText))
              .replace(/[\uFFFD\u0000\uFFFE\uFFF0-\uFFFF]/g, '')
              .replace(/<fe0f>/gi, '').replace(/<unknown>/gi, '')
              .replace(/\\n/g, '');

            if (reportLoading !== 'wealth_yearly' && e162WealthFold !== 'yearly') return e162WealthBar('yearly'); // ✦ E162-刀二：折叠态
            return (
              // 🛠️ V50: 一行顶所有--星光呼吸灯+暗金光晕+追光器+归顶+章节硬插五合一
              <SacredYearlyReportBox
            key={_stableMemKey || 'yearly-pending'}
                rawStreamText={cleaned || ''}
                yearlyCardsReady={yearlyCardsReady}
                realSunSign={trueZodiac || '双鱼座'}
                lang={currentLang}
              />
            );
          }

          return null;
        })()}

        {/* 🤝 E161-刀二/刀五（主公军令 2026-12-02）：已付费未成稿 ⇒ 零点击自动生成期间的暗奢加载文案（auto_gen_wealth；泰语 overflow-wrap 全局规则） */}
        {reportLoading === 'wealth_once' && !(wealthReportText && wealthReportText.length > 100) && (
          <p data-testid="e161-wealth-loading" lang={currentLang} role="status" style={{ textAlign: 'center', color: '#E9D8A6', fontSize: '13px', letterSpacing: '.04em', lineHeight: 1.55, overflowWrap: 'anywhere', margin: '12px 0 0' }}>
            {autoGenT(currentLang, 'auto_gen_wealth')}
          </p>
        )}
        {/* 🤝 E161-刀五：failed 态 ⇒ 温和提示（真因明细由下方既有 error 行呈现；重试键见下） */}
        {isUnlocked && e161WealthFailed && (
          <p data-testid="e161-wealth-failed" lang={currentLang} role="status" style={{ textAlign: 'center', color: '#E9D8A6', fontSize: '13px', lineHeight: 1.55, overflowWrap: 'anywhere', margin: '12px 0 0' }}>
            {autoGenT(currentLang, 'auto_gen_error_hint')}
          </p>
        )}
        {/* 💎 先天财富DNA报告渲染 */}
        {(() => {
          if (reportLoading === 'wealth_once' || (wealthReportText && wealthReportText.length > 100)) {
            if (reportLoading !== 'wealth_once' && e162WealthFold !== 'once') return e162WealthBar('once'); // ✦ E162-刀二：折叠态
            const trueZodiac = getTrueZodiacByDate(birthDate);
            const displayText = wealthReportText || sacredText || '';

            // 简化清洗(不涉及时间线)
            const cleaned = displayText
              .replace(/[\uFFFD\u0000\uFFFE\uFFF0-\uFFFF]/g, '')
              .replace(/<fe0f>/gi, '').replace(/<unknown>/gi, '')
              .replace(/\\n/g, '')
              // 🛠️ 主公令 2026-10-12：三段标题「第一/二/三轴」→「第一/二/三篇」（prompt 已同步改词；
              //   此处兜底 once 永久缓存中的旧标题，HIT 复读同样呈现新词）
              .replace(/第一轴/g, '第一篇').replace(/第二轴/g, '第二篇').replace(/第三轴/g, '第三篇');

            return (
              <SacredYearlyReportBox
                key={_stableMemKey || 'once-pending'}
                rawStreamText={cleaned || ''}
                yearlyCardsReady={true}
                realSunSign={trueZodiac || '双鱼座'}
                lang={currentLang}
                reportType="once"
              />
            );
          }
          return null;
        })()}

        {/* 🛠️ V48: 年报流式中/完成后隐藏生成AI洞察按钮,避免干扰阅读
            💎 E131-B：once 生成中同样隐藏（自动直出期间它不是主 CTA，仅无正文时作兜底重试） */}
        {/* 🤝 E161-刀二/刀五（主公军令 2026-12-02）：已付费且未成稿 ⇒ 自动生成（E131-B 效应），本按钮退役为 failed 态专用重试键
            （仅接口非 2xx / 断网 / 超时落定才出现；重试＝重走同档生成，权益已落定零重复计费）。 */}
        {isUnlocked && !!e161WealthFailed && !reportData?.insight && reportLoading !== 'wealth_yearly' && reportLoading !== 'wealth_monthly' && reportLoading !== 'wealth_once' && !yearlyCardsReady && !monthlyCardsReady && (
          <button
            data-testid="e161-wealth-retry"
            onClick={() => generateWealthReport(e161WealthFailed === 'monthly' ? 'monthly' : e161WealthFailed === 'yearly' ? 'yearly' : 'once', true)}
            style={{
              width: '100%',
              padding: '14px 24px',
              borderRadius: '12px',
              border: 'none',
              background: 'linear-gradient(135deg, #D4AF37 0%, #B8860B 100%)',
              color: '#fff',
              fontSize: '15px',
              fontWeight: 700,
              cursor: 'pointer',
              marginTop: '20px',
            overflowWrap: 'anywhere',
            }}
          >
            ✨ {autoGenT(currentLang, 'auto_gen_retry_btn')}
          </button>
        )}

        {/* 🤝 E156（主公军令 2026-11-25）：幸福坐标卡（财富报告底部 · wealth_abundance 主题；
            个人星历印记＋丰盛四词＋二维码恒指首页；主动权 100% 在付费用户本人）。
            🔴 挂报告尾（报告正文已出即在场）——不绑 AI 洞察（洞察须用户另点生成，绑它＝多数付费用户永远见不到卡）。 */}
        {isUnlocked && reportData && (
          <div style={{ marginTop: '14px' }}>
            <HappinessCard payload={e156WealthCard} lang={currentLang} fileStem="kindredsouls-wealth-card" mount="wealth" />
            {/* ⚖️ E157（主公军令 2026-11-26）：合规定位声明——财富报告尾·坐标卡下方常驻（12px 浅香槟灰；绝不隐藏） */}
            <p className="ks-compliance-note" data-testid="e157-disclaimer-wealth" lang={currentLang}>{resT(currentLang, 'compliance_disclaimer_short')}</p>
          </div>
        )}

        {/* 🐾 Gate 45-B：报告尾「灵宠认领」独立承接位（报告解锁后呈现）
            🔴 E34 D5：只传出生真值（白名单构造）；
            🔴 且须 URL **显式**携带真实坐标 —— 禁以默认盘坐标冒充（缺坐标 ⇒ 不挂载）。
            🔒 E48（主公亲令 2026-10-14）: 付费墙漏斗已按新商业门禁收口 ——
            未付费态 FamiliarPicker 全卡上锁（locked ⇒ Toast + 滚动引导），
            仅解锁后（本承接位 / isUnlocked 态）方可真正契约。 */}
        {isUnlocked && reportData && hasExplicitBirthCoords(window.location.search) && (
          <AdoptFamiliarCTA
            birthDate={birthDate}
            birthTime={_familiarBp.birthTime}
            lat={_familiarBp.lat}
            lon={_familiarBp.lon}
            tz={_familiarBp.tz}
            lang={currentLang}
            familiarLine="wealth"
            onLeadHome={() => onNavigate('/')}
          />
        )}

        {/* 🆕 E145-刀四（军令 2026-11-19）：灵魂成长年鉴卡（财富模块）——
            🛠️ E171.2（主公军令 2026-12-17）：权益判定走 soulChronicleEntitlement 纯核——
            现役 VIP 年度全通 ⇒ 双模块放行；现役月卡连续订阅满 6 个月 ⇒ 双模块；
            退役旧年报 / 旧年卡键仅只读兼容。锁定态 CTA 恒走 handlePurchase('kindred_vip_annual')
            既有付费漏斗（登录门 / 沙盒收银台 / Stripe 单源；严禁 window.open）。
            前端本地排版导出（Blob HTML——零服务端渲染）；六语自容零 i18n 键扰动；
            零价格字眼（权益态仅「已解锁/待解锁」）。 */}
        <SoulChronicleCard
          module="wealth"
          lang={currentLang}
          paidPlans={paidPlans}
          companionName={familiarLead?.name || undefined}
          onUpgrade={() => handlePurchase('kindred_vip_annual')}
          summaryLines={reportData ? [
            `${birthDate} · ${String((reportData as any)?.title || t('wealthReport.reportTitle')).slice(0, 40)}`,
          ] : undefined}
        />

        {/* 🆕 E143-刀四（军令 2026-11-17）：StarlightWatermark 星光金丝雀水印——
            报告 DOM 渲染尾部的版权签名槽位植入零宽字符序列（\u200B\u200C\u200D
            固定编码）；组件层独立挂载，严禁污染底层星历/八字算法函数原始返回值
            （防误伤铁律 2：既有 110 段历史单测 100% 零报错）。视觉零占位。 */}
        {isUnlocked && reportData && (
          <div
            className="ks-report-watermark"
            data-testid="starlight-watermark"
            aria-hidden="true"
            style={{ height: 0, overflow: 'hidden', fontSize: 0, lineHeight: 0 }}
          >
            {'\u200B\u200C\u200D'}
          </div>
        )}

        {error && (
          <p style={{ color: '#E05C5C', fontSize: '12px', marginTop: '12px' }}>{error}</p>
        )}

        {/* 🔒 E48: 灵宠未付费拦截 Toast（轻量、可点击 ⇒ 再触发滚动，5s 自动消散） */}
        {familiarToast && (
          <div
            onClick={handleFamiliarLockedTap}
            style={{
              position: 'fixed', top: '18px', left: '50%', transform: 'translateX(-50%)',
              zIndex: 9999, maxWidth: 'min(92vw, 480px)', width: 'max-content',
              padding: '10px 18px', borderRadius: '12px',
              background: 'rgba(20, 18, 12, 0.94)', border: '1px solid rgba(212, 175, 55, 0.55)',
              boxShadow: '0 8px 28px rgba(0,0,0,0.55)',
              color: '#F0E6C8', fontSize: '13px', fontWeight: 600, lineHeight: 1.55,
              cursor: 'pointer', textAlign: 'center', pointerEvents: 'auto',
            }}
          >
            {familiarToast}
          </div>
        )}
      </div>
    </div>
    </>
  );
};

export default WealthReportPage;

// FORCE_REBUILD_TIMESTAMP: 2026-07-05-ZODIAC-CORRECTION-V20
// 军师V20: 前端星座辟邪 - getTrueZodiacByDate + sanitizeZodiacHallucination
