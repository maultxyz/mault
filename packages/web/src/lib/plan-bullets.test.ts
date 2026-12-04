import deLanding from "@/locales/de/landing.json";
import enLanding from "@/locales/en/landing.json";
import frLanding from "@/locales/fr/landing.json";
import { releasedPlanKeys } from "@/lib/plan-bullets";
import { PLAN_FEATURE_KEYS, PLAN_LIMIT_KEYS } from "@magic-vault/shared";
import { describe, expect, it } from "vitest";

const LANDING_LOCALES = { en: enLanding, de: deLanding, fr: frLanding };
const LIMIT_BULLET_FORMS = ["limited_one", "limited_other", "unlimited"];

describe("landing pricing copy", () => {
  for (const [locale, landing] of Object.entries(LANDING_LOCALES)) {
    const pricing = landing.pricing as {
      features: Record<string, string>;
      limits: Record<string, Record<string, string>>;
      compare: {
        features: Record<string, string>;
        limits: Record<string, string>;
      };
    };

    it(`describes every plan feature in ${locale}`, () => {
      for (const key of PLAN_FEATURE_KEYS) {
        expect(pricing.features[key], key).toBeTruthy();
        expect(pricing.compare.features[key], key).toBeTruthy();
      }
    });

    it(`describes every plan limit in ${locale}`, () => {
      for (const key of PLAN_LIMIT_KEYS) {
        expect(pricing.compare.limits[key], key).toBeTruthy();
        for (const form of LIMIT_BULLET_FORMS) {
          expect(pricing.limits[key]?.[form], `${key}.${form}`).toBeTruthy();
        }
      }
    });
  }
});

describe("releasedPlanKeys", () => {
  it("hides plan keys whose feature flag is not released to everyone", () => {
    expect(releasedPlanKeys(PLAN_LIMIT_KEYS, ["ledRules"])).not.toContain(
      "ledRules",
    );
    expect(releasedPlanKeys(PLAN_LIMIT_KEYS, [])).toEqual([...PLAN_LIMIT_KEYS]);
  });
});
