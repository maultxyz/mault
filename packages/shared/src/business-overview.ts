import { BUSINESS_STAGES } from "./constants/business.constant";
import type {
  BusinessOverview,
  BusinessStage,
  BusinessStageWork,
} from "./interfaces/business.interface";

export function salesMarginPercent(profit: number, costOfSold: number): number {
  const revenue = profit + costOfSold;
  return revenue > 0 ? Math.round((profit / revenue) * 1000) / 10 : 0;
}

export function businessStageWork(overview: BusinessOverview, priceUpdateCardCount = 0): BusinessStageWork {
  const { intake, picks, reservations, listingReadiness, workflow } = overview;
  const pricing = workflow?.pricing;
  return {
    intake: intake.openLotCount,
    pricing: pricing
      ? pricing.noPriceCardCount + pricing.heldPriceCardCount + pricing.priceWarningCardCount
      : 0,
    listings: workflow
      ? (listingReadiness?.readyCardCount ?? 0) + workflow.takeDownCardCount + priceUpdateCardCount
      : 0,
    orders: picks.openPickCount + (reservations?.toPull ?? 0) + (reservations?.readyForPickup ?? 0),
    reports: 0,
  };
}

export function nextBusinessStage(
  stage: BusinessStage,
  availableStages: readonly BusinessStage[] = BUSINESS_STAGES,
): BusinessStage | null {
  return (
    BUSINESS_STAGES.slice(BUSINESS_STAGES.indexOf(stage) + 1).find((candidate) =>
      availableStages.includes(candidate),
    ) ?? null
  );
}

export function previousBusinessStage(
  stage: BusinessStage,
  availableStages: readonly BusinessStage[] = BUSINESS_STAGES,
): BusinessStage | null {
  return (
    BUSINESS_STAGES.slice(0, BUSINESS_STAGES.indexOf(stage))
      .filter((candidate) => availableStages.includes(candidate))
      .at(-1) ?? null
  );
}

export function percentChange(current: number, previous: number): number | null {
  return previous > 0 ? Math.round(((current - previous) / previous) * 1000) / 10 : null;
}
