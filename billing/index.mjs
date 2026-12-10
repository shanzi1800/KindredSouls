// ════════════════════════════════════════════════════════════════════
// 💳 E166.3 · 收款安全屋装配入口（主公军令 2026-12-10）
//    server.js 仅 import 本文件：createBillingModule(deps) 由 server.js 显式注入共享基础设施，
//    返回「路由处理器（server.js 原位挂载）＋ server.js 其余主链路回注的句柄」。本目录零反向依赖 server.js。
//    分层：entitlements（权益读写与阶梯门禁）→ webhook（验签与履约）→ checkout（下单与沙盒收银台）
//    🔒 attachFamiliar(handles)：灵宠句柄晚绑定（server.js 在 companion 装配完成后调用；缺一即抛、启动失败）。
// ════════════════════════════════════════════════════════════════════
import { createEntitlements } from './entitlements.mjs';
import { createWebhook } from './webhook.mjs';
import { createCheckout } from './checkout.mjs';

/**
 * @param {object} deps server.js 共享基础设施：isSandboxPaymentMode / e162TierOf / e162ReportAccess / E162_QUOTA_MATRIX / E162_BUCKETS / e162MonthKey / e162YearKey / e162QuotaCheck / createSupabaseLedgerStore / createMemoryLedgerStore / e162QuotaGate / safeFetch / _e30AdminExpectedKey / _e30ExtractToken / _e30SafeEqual / Buffer / e162MergeGrant / E162_SKU_IDS / createEventDedupe / e162TierPayload / e162WebhookReduce / SANDBOX_DISABLED_STATUS / PAYMENT_MODE_SANDBOX / resolveVoucherTable / resolveVoucher / buildSignedSandboxDispatch / buildSandboxSession / E162_RETIRED_PLANS / PORT
 * @returns {object} 权益 / 履约 / 收银句柄 ＋ 10 个路由处理器（server.js 原位挂载）＋ attachFamiliar()
 */
export function createBillingModule(deps) {
  const entitlements = createEntitlements(deps);
  const webhook = createWebhook({ ...deps, ...entitlements });
  const checkout = createCheckout({ ...deps, ...entitlements });
  return {
    ...entitlements,
    ...webhook,
    ...checkout,
    attachFamiliar(handles) {
      entitlements.attachLate(handles);
      webhook.attachLate(handles);
      checkout.attachLate(handles);
    },
  };
}
