import type { SetPricesTab } from "@/lib/interfaces/business";
import type { BusinessAccess, CardSellRule, SellPriceMode } from "@magic-vault/shared";

export function setPricesTabsFor(
  access: BusinessAccess | null,
  offersRepriceTab: boolean,
): SetPricesTab[] {
  if (!access || access.isLocked) return [];
  const tabs: SetPricesTab[] = [];
  if (access.canManageSettings) tabs.push("sell");
  if (access.canViewCosts) tabs.push("cost");
  if (access.canManageSettings && offersRepriceTab) tabs.push("reprice");
  return tabs;
}

export function sellRuleKindOf(rule: CardSellRule, currency: string): SellPriceMode {
  if (rule.fixedPrice != null && rule.fixedCurrency === currency) return "fixed";
  if (rule.markupPercent != null) return "markup";
  return "default";
}

export function formatSignedPercent(percent: number): string {
  return `${percent > 0 ? "+" : ""}${percent}%`;
}
