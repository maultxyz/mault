import { DemoCollectionValue } from "@/features/landing/components/demo-collection-value";
import { DemoIntake } from "@/features/landing/components/demo-intake";
import { DemoRuleBuilder } from "@/features/landing/components/demo-rule-builder";
import { DemoStorage } from "@/features/landing/components/demo-storage";
import type { LandingFeatureSpotlight } from "@/lib/interfaces/landing";
import { IconArchive, IconCash, IconChartBar, IconFilter } from "@tabler/icons-react";

export const LANDING_FEATURE_SPOTLIGHTS: LandingFeatureSpotlight[] = [
  {
    key: "rules",
    icon: IconFilter,
    demo: DemoRuleBuilder,
    isInteractive: true,
  },
  {
    key: "storage",
    icon: IconArchive,
    demo: DemoStorage,
    isInteractive: true,
    isFullWidth: true,
    isNew: true,
  },
  { key: "intake", icon: IconCash, demo: DemoIntake, isNew: true },
  { key: "insights", icon: IconChartBar, demo: DemoCollectionValue },
];
