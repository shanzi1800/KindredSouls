// ════════════════════════════════════════════════════════════════════
// 🧠 E166.2 · 灵宠大脑装配入口（主公军令 2026-12-10）
//    server.js 仅 import 本文件：createCompanionModule(deps) 由 server.js 显式注入共享基础设施，
//    返回「路由处理器（server.js 原位挂载）＋ server.js 其余主链路回注的句柄」。本目录零反向依赖 server.js。
//    分层：chatContext → personaVoice → llmStream → senseMemory → routes
// ════════════════════════════════════════════════════════════════════
import { createChatContext } from './chatContext.mjs';
import { createPersonaVoice } from './personaVoice.mjs';
import { createLlmStream } from './llmStream.mjs';
import { createSenseMemory } from './senseMemory.mjs';
import { createFamiliarRoutes } from './routes.mjs';

/**
 * @param {object} deps server.js 共享基础设施：safeFetch / e162TierOf / Buffer / createHash / e162SessionAdmission / e162Rpc / getAstroMatrix / getGeminiKey / patchWealthPlans / isSandboxPaymentMode / e162TruncateInput / E162_INPUT_MAX_CHARS / wealthGuardBody / e162ChatWindow / e162LedgerStore / e162MonthKey / e162ChatRoute / e162T / e162QuotaGuard / _e1635FamiliarGate
 * @returns {{ familiarChatHandler: Function, familiarLoopsGetHandler: Function, familiarLoopsPostHandler: Function,
 *   familiarLoopsPatchHandler: Function, familiarMoodLogHandler: Function, _e1635SubOf: any, _e1635ReadLock: any, FAMILIAR_CHART_SIG_RE: any, _e1635ClearLock: any, _e1635LockOnFirstPay: any, _e1635Core: any, _e1651Hot: any, resolveFamiliarChatAuth: any, _e143AstralGate: any, _e143ClientIpOf: any, _e137WellnessEngine: any }}
 */
export function createCompanionModule(deps) {
  const chatContext = createChatContext(deps);
  const personaVoice = createPersonaVoice({ ...deps, ...chatContext });
  const llmStream = createLlmStream(deps);
  const senseMemory = createSenseMemory(deps);
  const routes = createFamiliarRoutes({ ...deps, ...chatContext, ...personaVoice, ...llmStream, ...senseMemory });
  return {
    familiarChatHandler: routes.familiarChatHandler,
    familiarLoopsGetHandler: routes.familiarLoopsGetHandler,
    familiarLoopsPostHandler: routes.familiarLoopsPostHandler,
    familiarLoopsPatchHandler: routes.familiarLoopsPatchHandler,
    familiarMoodLogHandler: routes.familiarMoodLogHandler,
    _e1635SubOf: senseMemory._e1635SubOf,
    _e1635ReadLock: senseMemory._e1635ReadLock,
    FAMILIAR_CHART_SIG_RE: chatContext.FAMILIAR_CHART_SIG_RE,
    _e1635ClearLock: senseMemory._e1635ClearLock,
    _e1635LockOnFirstPay: senseMemory._e1635LockOnFirstPay,
    _e1635Core: senseMemory._e1635Core,
    _e1651Hot: senseMemory._e1651Hot,
    resolveFamiliarChatAuth: chatContext.resolveFamiliarChatAuth,
    _e143AstralGate: senseMemory._e143AstralGate,
    _e143ClientIpOf: senseMemory._e143ClientIpOf,
    _e137WellnessEngine: senseMemory._e137WellnessEngine,
  };
}
