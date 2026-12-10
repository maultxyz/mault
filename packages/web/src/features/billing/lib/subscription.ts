import { ENDED_SUBSCRIPTION_STATUSES, type BillingStatus } from "@magic-vault/shared";

export function hasActiveSubscription(billing: BillingStatus | null): boolean {
  if (!billing || billing.plan === "free" || billing.cancelAtPeriodEnd) {
    return false;
  }
  return !ENDED_SUBSCRIPTION_STATUSES.some((s) => s === billing.status);
}
