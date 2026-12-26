import { SET_PRICES_TABS } from "./constants/set-prices.constant";
import type { BusinessAccess } from "./interfaces/business.interface";
import type { SetPricesTab } from "./interfaces/set-prices.interface";

export function setPricesTabsFor(access: BusinessAccess | null, offersRepriceTab: boolean): SetPricesTab[] {
  if (!access || access.isLocked) return [];
  const isAllowedByTab: Record<SetPricesTab, boolean> = {
    sell: access.canManageSettings,
    cost: access.canViewCosts,
    reprice: access.canManageSettings && offersRepriceTab,
  };
  return SET_PRICES_TABS.filter((tab) => isAllowedByTab[tab]);
}
