import type {
  BusinessOverview,
  BusinessOverviewAttentionItem,
} from "./interfaces/business.interface";

export function salesMarginPercent(profit: number, costOfSold: number): number {
  const revenue = profit + costOfSold;
  return revenue > 0 ? Math.round((profit / revenue) * 1000) / 10 : 0;
}

export function businessOverviewAttentionItems(
  overview: BusinessOverview,
  priceUpdateCardCount = 0,
): BusinessOverviewAttentionItem[] {
  const items: BusinessOverviewAttentionItem[] = [
    { key: "readyForPickup", count: overview.reservations?.readyForPickup ?? 0, section: "reservations" },
    { key: "readyToComplete", count: overview.picks.readyToCompleteCount, section: "picks" },
    { key: "toPull", count: overview.reservations?.toPull ?? 0, section: "reservations" },
    { key: "openIntake", count: overview.intake.openLotCount, section: "intake" },
    { key: "priceUpdates", count: priceUpdateCardCount, section: "pricing" },
  ];
  return items.filter((item) => item.count > 0);
}
