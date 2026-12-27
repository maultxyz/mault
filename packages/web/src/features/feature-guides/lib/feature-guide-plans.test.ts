import {
  featureGuidePlanBadge,
  paidPlansAddingExtras,
} from "@/features/feature-guides/lib/feature-guide-plans";
import type {
  FeatureGuide,
  FeatureGuidePlanAvailability,
} from "@/lib/interfaces/feature-guides";
import type { PlanConfig, PlanSettings } from "@magic-vault/shared";
import { IconScan } from "@tabler/icons-react";
import { describe, expect, it } from "vitest";

function settings({
  chaosSort,
  businessTools = false,
  connectedSorters = null,
}: {
  chaosSort: boolean;
  businessTools?: boolean;
  connectedSorters?: number | null;
}): PlanSettings {
  return {
    features: {
      chaosSort,
      orderSort: businessTools,
      repacks: true,
      customSounds: true,
      fleetHealth: true,
      storage: false,
      apiAccess: false,
      businessTools,
      reviewAutoCheck: false,
      longShareLinks: false,
      fullResolutionScanPhotos: false,
      customCsvExports: false,
      scanPhotoZips: false,
    },
    limits: {
      dailyScans: null,
      organizations: null,
      membersPerOrg: null,
      connectedSorters,
      soundRules: 5,
      ledRules: null,
      notificationRules: null,
      collections: null,
    },
  };
}

const configs: PlanConfig = {
  free: settings({ chaosSort: false, connectedSorters: 1 }),
  enthusiast: settings({ chaosSort: true, connectedSorters: 2 }),
  business: settings({ chaosSort: true, businessTools: true }),
  legacyBusiness: settings({ chaosSort: true, businessTools: true }),
};

const availability: FeatureGuidePlanAvailability = {
  configs,
  maxConnectedSorters: 3,
  unreleasedPlanKeys: [],
};

const guide = (fields: Omit<FeatureGuide, "key" | "icon">): FeatureGuide => ({
  key: "guide",
  icon: IconScan,
  ...fields,
});

describe("featureGuidePlanBadge", () => {
  it("names the cheapest plan that includes a locked feature", () => {
    expect(featureGuidePlanBadge(guide({ planFeature: "chaosSort" }), availability)).toEqual({
      kind: "requiresPlan",
      plan: "enthusiast",
    });
  });

  it("marks free features whose limit grows on paid plans", () => {
    expect(featureGuidePlanBadge(guide({ planLimit: "connectedSorters" }), availability)).toEqual({
      kind: "moreOnPaidPlans",
    });
  });

  it("marks free features that paid plans extend", () => {
    const pricingGuide = guide({ paidExtraFeature: "businessTools" });
    expect(featureGuidePlanBadge(pricingGuide, availability)).toEqual({ kind: "moreOnPaidPlans" });
    expect(paidPlansAddingExtras(pricingGuide, availability)).toEqual(["business"]);
  });

  it("shows nothing when every plan gets the same", () => {
    expect(featureGuidePlanBadge(guide({ planFeature: "repacks" }), availability)).toBeNull();
    expect(featureGuidePlanBadge(guide({ planLimit: "soundRules" }), availability)).toBeNull();
    expect(featureGuidePlanBadge(guide({}), availability)).toBeNull();
  });

  it("ignores unreleased plan keys", () => {
    expect(
      featureGuidePlanBadge(guide({ planFeature: "chaosSort" }), {
        ...availability,
        unreleasedPlanKeys: ["chaosSort"],
      }),
    ).toBeNull();
  });
});
