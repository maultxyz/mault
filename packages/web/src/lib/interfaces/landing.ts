import type { ComponentType, ReactNode } from "react";
import type {
  BillingInterval,
  PaidPlanPrices,
  PlanConfig,
  PlanIntervalPrices,
  PlanFeatureOrLimitKey,
  PlanKey,
  PlanSettings,
  PublicPlanKey,
} from "@magic-vault/shared";

export interface PublicPricing {
  planPrices: PaidPlanPrices | null;
  plans: PlanConfig;
  maxConnectedSorters: number;
  unreleasedPlanKeys: PlanFeatureOrLimitKey[];
}

export type PublicPricingState =
  | { status: "loading" }
  | { status: "failed" }
  | { status: "loaded"; pricing: PublicPricing };

export interface LandingPricingPlansProps {
  pricing: PublicPricing;
}

export interface PlanBulletsProps {
  settings: PlanSettings;
  maxConnectedSorters: number;
  unreleasedPlanKeys: readonly PlanFeatureOrLimitKey[];
  emphasized?: boolean;
}

export interface PricingPlanCardProps {
  plan: PlanKey;
  settings: PlanSettings;
  maxConnectedSorters: number;
  prices: PlanIntervalPrices | null;
  interval: BillingInterval;
  emphasized: boolean;
  unreleasedPlanKeys: readonly PlanFeatureOrLimitKey[];
}

export interface DemoCard {
  id: string;
  name: string;
  image: string;
  rarity: "common" | "uncommon" | "rare" | "mythic";
  color: "white" | "blue" | "black" | "red" | "green" | "colorless";
  price: number;
}

export interface DemoSortPile {
  key: string;
  shortLabel?: string;
  holdsCard: (card: DemoCard) => boolean;
}

export interface DemoSortGoal {
  key: "value" | "color" | "rarity";
  piles: readonly DemoSortPile[];
}

export interface DemoStorageBox {
  key: string;
  cardCount: number;
}

export interface DemoDeckCard {
  cardId: string;
  boxKey?: string;
  position?: number;
}

export interface DemoDeck {
  key: string;
  cards: readonly DemoDeckCard[];
}

export interface DemoTradeSideProps {
  label: string;
  cardIds: readonly string[];
  selectedCardIds: ReadonlySet<string>;
  onToggle: (cardId: string) => void;
}

export type LandingFeatureSpotlightLayout = "wide" | "half";

export interface LandingFeatureSpotlight {
  key: string;
  demo: ComponentType;
  layout: LandingFeatureSpotlightLayout;
  isNew?: boolean;
}

export interface FeatureSpotlightPanelProps {
  spotlight: LandingFeatureSpotlight;
}

export interface FeatureSpotlightStageProps {
  children: ReactNode;
}

export interface PricingComparisonRow {
  key: string;
  label: string;
  cells: ReactNode[];
}

export interface PricingComparisonGroup {
  key: "limits" | "features" | "included";
  rows: PricingComparisonRow[];
}

export interface PricingComparisonProps {
  plans: readonly PublicPlanKey[];
  configs: PlanConfig;
  maxConnectedSorters: number;
  highlightedPlan: PlanKey;
  planPrices: PaidPlanPrices | null;
  interval: BillingInterval;
  unreleasedPlanKeys: readonly PlanFeatureOrLimitKey[];
}

export interface DraggableMarqueeOptions {
  secondsPerLoop: number;
  isPaused: boolean;
  isEnabled: boolean;
}

export interface MarqueeDrag {
  pointerId: number;
  startX: number;
  startOffset: number;
}

export interface LandingStatRowItem {
  key: string;
  label: string;
  value: string;
}

export interface LandingStatRowProps {
  stats: readonly LandingStatRowItem[];
}
