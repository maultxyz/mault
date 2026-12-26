import { FEATURE_GUIDE_GROUPS } from "@/features/feature-guides/lib/feature-guides";
import { DemoCollectionValue } from "@/features/landing/components/demo-collection-value";
import { DemoValueThreshold } from "@/features/landing/components/demo-value-threshold";
import { DemoDeckLookup } from "@/features/landing/components/demo-deck-lookup";
import { DemoTradeBalance } from "@/features/landing/components/demo-trade-balance";
import type { LandingFeatureSpotlight } from "@/lib/interfaces/landing";

export const FEATURE_WALL_SPOTLIGHT: LandingFeatureSpotlight = {
  key: "rules",
  demo: DemoValueThreshold,
  layout: "half",
};

export const LANDING_FEATURE_SPOTLIGHTS: LandingFeatureSpotlight[] = [
  { key: "storage", demo: DemoDeckLookup, layout: "wide", isNew: true },
  { key: "trades", demo: DemoTradeBalance, layout: "half" },
  { key: "insights", demo: DemoCollectionValue, layout: "half" },
];

const guideKeysWithDemo = new Set<string>(
  [FEATURE_WALL_SPOTLIGHT, ...LANDING_FEATURE_SPOTLIGHTS].map((spotlight) => spotlight.key),
);

export const FEATURE_WALL_GUIDES = FEATURE_GUIDE_GROUPS.flatMap((group) => group.guides).filter(
  (guide) => !guideKeysWithDemo.has(guide.key),
);
