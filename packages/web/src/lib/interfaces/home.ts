import type { CardPriceChange, Collection, OrgOverviewCard, OrgOverviewDay, ValueChange } from "@magic-vault/shared";
import type { Icon } from "@tabler/icons-react";

export type HomeHighlightTone = "attention" | "success" | "cards";

export interface HomeHighlightRowProps {
  icon: Icon;
  tone: HomeHighlightTone;
  title: string;
  description: string;
  to: string;
}

export interface HomeCardRailProps {
  title: string;
  cards: OrgOverviewCard[];
  captionOf: (card: OrgOverviewCard) => string;
  priceChangeOf?: (card: OrgOverviewCard) => CardPriceChange | null;
  tileClassName?: string;
  action?: { label: string; to: string };
  isLoading?: boolean;
  loadingTileCount?: number;
}

export interface HomeCollectionRailProps {
  collections: Collection[];
}

export interface HomeValueChange {
  change: ValueChange;
  caption: string;
}

export interface ScanCalendarHeatmapProps {
  days: OrgOverviewDay[];
}

export type SetupChecklistStepKey = "collection" | "firstScan" | "sorter" | "sortingRules";

export interface SetupChecklistStep {
  key: SetupChecklistStepKey;
  to: string;
  isDone: boolean;
}

export interface HomeSetupChecklistProps {
  cardCount: number;
}
