import type { BusinessStage } from "./business.interface";

export interface BusinessOverviewCardCounts {
  priceUpdateCardCount: number;
  priceWarningCardCount: number;
}

export type BusinessOverviewTaskKey =
  | "readyForPickup"
  | "readyToComplete"
  | "toPull"
  | "takeDown"
  | "heldPrices"
  | "priceWarnings"
  | "noPrice"
  | "priceUpdates"
  | "readyToList";

export interface BusinessOverviewTask {
  key: BusinessOverviewTaskKey;
  stage: BusinessStage;
  count: number;
}

export type BusinessStageFactKey =
  | "openIntakes"
  | "openIntakeCards"
  | "noPrice"
  | "heldPrices"
  | "priceWarnings"
  | "priceUpdates"
  | "readyToList"
  | "takeDown"
  | "toPick"
  | "readyToComplete"
  | "toPull"
  | "readyForPickup"
  | "sold";

export interface BusinessStageFact {
  key: BusinessStageFactKey;
  count: number;
}

export interface BusinessStageSummary {
  total: number | null;
  facts: BusinessStageFact[];
}

export interface BusinessStageHeadline {
  count: number;
  label: BusinessStageFact["key"] | "waiting";
}
