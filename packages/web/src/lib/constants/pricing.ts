import { MARKETING_PAGE_PATHS } from "@/lib/constants/marketing-pages";
import type {
  PlanFeatureKey,
  PlanKey,
  PlanLimitKey,
} from "@magic-vault/shared";

export const PRICING_HIGHLIGHTED_PLAN: PlanKey = "enthusiast";

export const PRICING_FALLBACK_HIGHLIGHTED_PLAN: PlanKey = "business";

export const PRICING_GRID_COLUMNS_CLASS: Record<number, string> = {
  1: "",
  2: "sm:grid-cols-2",
  3: "lg:grid-cols-3",
};

export const PRICING_HIGHLIGHT_LIMIT_KEYS: readonly PlanLimitKey[] = [
  "dailyScans",
  "connectedSorters",
  "membersPerOrg",
  "organizations",
];

export const PRICING_HIGHLIGHT_FEATURE_KEYS: readonly PlanFeatureKey[] = [
  "chaosSort",
  "repacks",
  "storage",
  "businessTools",
];

export const PRICING_COMPARISON_ID = "pricing-comparison";

export const PRICING_COMPARISON_PATH = `${MARKETING_PAGE_PATHS.pricing}#${PRICING_COMPARISON_ID}`;

export const PRICING_ONLY_DIFFERENCES_SWITCH_ID = "pricing-only-differences";

export const PRICING_COMPARISON_GRID_CLASS: Record<number, string> = {
  1: "grid-cols-1 md:grid-cols-[minmax(0,1fr)_minmax(4.5rem,9rem)]",
  2: "grid-cols-2 md:grid-cols-[minmax(0,1fr)_repeat(2,minmax(4.5rem,9rem))]",
  3: "grid-cols-3 md:grid-cols-[minmax(0,1fr)_repeat(3,minmax(4.5rem,9rem))]",
};

export const PRICING_SKELETON_BULLET_COUNT = 6;

export const PRICING_SKELETON_TABLE_ROW_COUNT = 8;
