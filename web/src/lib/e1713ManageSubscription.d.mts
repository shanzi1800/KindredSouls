/** E171.3 tsc 声明（soulChronicleEntitlement.d.mts 同形制）——「管理订阅」入口显隐纯逻辑核形状 */
export declare function e1713LegacySubscriptionActive(
  plans: unknown,
  now?: number | string | Date,
): 'all_pass_monthly' | 'all_pass_yearly' | 'star_monthly_vip' | null;
export declare function e1713SubscriptionBasis(plans: unknown, now?: number | string | Date): string | null;
export declare function e1713HasActiveSubscription(plans: unknown, now?: number | string | Date): boolean;
export declare function e1713CanManageSubscription(req: {
  loggedIn?: boolean;
  paywallVisible?: boolean;
  plans?: unknown;
  now?: number | string | Date;
}): boolean;
