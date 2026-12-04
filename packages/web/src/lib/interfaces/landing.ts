import type { MarketingBandTone } from "./marketing-band";
import type { Icon } from "@tabler/icons-react";
import type { ComponentType, ReactNode } from "react";
import type {
  BillingInterval,
  PaidPlanPrices,
  PlanConfig,
  PlanIntervalPrices,
  PlanFeatureOrLimitKey,
  PlanKey,
  PlanSettings,
  PlayingCardWithDistance,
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

export interface DemoScannedCard {
  card: PlayingCardWithDistance;
  binNumber: number;
  isFoil?: boolean;
}

export type HeroSortPhase = "feeding" | "identifying" | "routing" | "sorted";

export interface HeroScanReadoutProps {
  scannedCard: DemoScannedCard;
  phase: HeroSortPhase;
  ruleLabel: string;
}

export interface HeroStationLabelProps {
  step: string;
  label: string;
  hint: string;
  isActive: boolean;
}

export interface FeatureSpotlightDemoProps {
  isRevealed: boolean;
}

export interface LandingFeatureSpotlight {
  key: string;
  icon: Icon;
  demo: ComponentType<FeatureSpotlightDemoProps>;
  isInteractive?: boolean;
  isFullWidth?: boolean;
  isNew?: boolean;
}

export interface FeatureSpotlightRowProps {
  spotlight: LandingFeatureSpotlight;
  isMirrored: boolean;
  tone: MarketingBandTone;
}

export interface FeatureSpotlightStageProps {
  isInteractive: boolean;
  children: ReactNode;
}

export interface ViewfinderCornersProps {
  className?: string;
}

export type DemoRuleFieldName = "Rarity" | "Color" | "Type";

export type DemoRuleOperator = "is" | "is not";

export interface DemoRuleField {
  values: string[];
  readCardValues: (card: PlayingCardWithDistance) => string[];
}

export interface DemoRuleCondition {
  field: DemoRuleFieldName;
  operator: DemoRuleOperator;
  value: string;
}

export interface DemoRuleConditionRowProps {
  condition: DemoRuleCondition;
  canRemove: boolean;
  onChange: (condition: DemoRuleCondition) => void;
  onRemove: () => void;
}

export interface DemoStoredCard {
  cardIndex: number;
  isFoil?: boolean;
}

export interface DemoStorageLocation {
  guid: string;
  name: string;
  cardCount: number;
  totalValue: number;
  storedCards: DemoStoredCard[];
}

export interface DemoStorageEntry {
  locationGuid: string;
  locationName: string;
  position: number;
  card: PlayingCardWithDistance;
  isFoil: boolean;
}

export interface DemoStorageTableProps {
  entries: DemoStorageEntry[];
  showsLocation: boolean;
  onOpenLocation: (locationGuid: string) => void;
}

export interface DemoIntakeRow {
  cardIndex: number;
  market: number;
  offer: number;
  declined?: boolean;
}

export interface DemoCountedPriceProps {
  value: number;
  isRevealed: boolean;
  className?: string;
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
  phoneColumnsClassName: string;
  isEmphasized: boolean;
}
