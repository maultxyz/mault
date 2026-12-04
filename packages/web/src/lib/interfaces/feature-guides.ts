import type {
  PlanFeatureKey,
  PlanFeatureOrLimitKey,
  PlanLimitKey,
  PlanConfig,
  PublicPlanKey,
} from "@magic-vault/shared";
import type { Icon } from "@tabler/icons-react";

export interface FeatureGuide {
  key: string;
  icon: Icon;
  planFeature?: PlanFeatureKey;
  planLimit?: PlanLimitKey;
  paidExtraFeature?: PlanFeatureKey;
}

export type FeatureGuidePlanBadge =
  | { kind: "requiresPlan"; plan: PublicPlanKey }
  | { kind: "moreOnPaidPlans" };

export interface FeatureGuideGroup {
  key: string;
  icon: Icon;
  guides: FeatureGuide[];
}

export interface FeatureGuideCopy {
  title: string;
  summary: string;
  body: string;
  steps: string[];
}

export interface FeatureGuideNavProps {
  activeGuideKey: string | null;
  availability: FeatureGuidePlanAvailability | null;
  onNavigate?: () => void;
}

export interface FeatureGuidePlanAvailability {
  configs: PlanConfig;
  maxConnectedSorters: number;
  unreleasedPlanKeys: readonly PlanFeatureOrLimitKey[];
}

export interface FeatureGuideSectionProps {
  guide: FeatureGuide;
  availability: FeatureGuidePlanAvailability | null;
}

export interface FeatureGuidePlansProps {
  guide: FeatureGuide;
  availability: FeatureGuidePlanAvailability;
}

export interface FeatureGuideMobileNavProps {
  activeGuideKey: string | null;
  availability: FeatureGuidePlanAvailability | null;
}
