import { FEATURE_GUIDE_GROUPS, FEATURE_GUIDE_KEYS } from "@/features/feature-guides/lib/feature-guides";
import type { FeatureGuideCopy } from "@/lib/interfaces/feature-guides";
import deFeatures from "@/locales/de/features.json";
import enFeatures from "@/locales/en/features.json";
import frFeatures from "@/locales/fr/features.json";
import { describe, expect, it } from "vitest";

const FEATURE_LOCALES = { en: enFeatures, de: deFeatures, fr: frFeatures };

describe("feature guides copy", () => {
  it("has unique guide keys", () => {
    expect(new Set(FEATURE_GUIDE_KEYS).size).toBe(FEATURE_GUIDE_KEYS.length);
  });

  for (const [locale, features] of Object.entries(FEATURE_LOCALES)) {
    const guides = features.guides as Record<string, FeatureGuideCopy>;
    const groups = features.groups as Record<string, string>;

    it(`describes every guide in ${locale}`, () => {
      for (const key of FEATURE_GUIDE_KEYS) {
        const guide = guides[key];
        expect(guide?.title, key).toBeTruthy();
        expect(guide?.summary, key).toBeTruthy();
        expect(guide?.body, key).toBeTruthy();
        expect(guide?.steps.length, key).toBeGreaterThan(0);
      }
      for (const group of FEATURE_GUIDE_GROUPS) {
        expect(groups[group.key], group.key).toBeTruthy();
      }
    });

    it(`has no guides without a sidebar entry in ${locale}`, () => {
      expect(Object.keys(guides).sort()).toEqual([...FEATURE_GUIDE_KEYS].sort());
    });
  }
});
