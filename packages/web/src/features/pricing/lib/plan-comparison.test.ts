import {
  comparisonRowCount,
  onlyDifferentRows,
  planComparisonGroups,
} from "@/features/pricing/lib/plan-comparison";
import type { PublicPricing } from "@/lib/interfaces/plan-pricing";
import dePricing from "@/locales/de/pricing.json";
import enPricing from "@/locales/en/pricing.json";
import frPricing from "@/locales/fr/pricing.json";
import {
  PLAN_COMPARISON_GROUPS,
  PLAN_FEATURE_KEYS,
  PLAN_LIMIT_KEYS,
  PUBLIC_PLAN_KEYS,
  unreleasedPlanComparisonRows,
  type PlanConfig,
  type PlanSettings,
} from "@magic-vault/shared";
import { describe, expect, it } from "vitest";

const PRICING_LOCALES = { en: enPricing, de: dePricing, fr: frPricing };
const ROWS = PLAN_COMPARISON_GROUPS.flatMap((group) => group.rows);

function planSettings(hasFeatures: boolean, limit: number | null): PlanSettings {
  return {
    features: Object.fromEntries(PLAN_FEATURE_KEYS.map((key) => [key, hasFeatures])),
    limits: Object.fromEntries(PLAN_LIMIT_KEYS.map((key) => [key, limit])),
  } as PlanSettings;
}

const PRICING: PublicPricing = {
  planPrices: null,
  plans: {
    free: planSettings(false, 0),
    enthusiast: planSettings(false, 2),
    business: planSettings(true, null),
    legacyBusiness: planSettings(true, null),
  } satisfies PlanConfig,
  maxConnectedSorters: 3,
  unreleasedPlanKeys: [],
  unreleasedComparisonRows: [],
};

function valuesOf(pricing: PublicPricing, rowKey: string) {
  return planComparisonGroups(pricing, PUBLIC_PLAN_KEYS)
    .flatMap((group) => group.rows)
    .find((row) => row.key === rowKey)?.values;
}

describe("plan comparison list", () => {
  it("lists every plan feature and limit once per row key", () => {
    expect(new Set(ROWS.map((row) => row.key)).size).toBe(ROWS.length);
    for (const key of PLAN_FEATURE_KEYS) {
      expect(ROWS.some((row) => row.planFeature === key), key).toBe(true);
    }
    for (const key of PLAN_LIMIT_KEYS) {
      expect(ROWS.some((row) => row.planLimit === key), key).toBe(true);
    }
  });

  for (const [locale, { comparison }] of Object.entries(PRICING_LOCALES)) {
    it(`describes exactly the listed rows in ${locale}`, () => {
      expect(Object.keys(comparison.groups)).toEqual(PLAN_COMPARISON_GROUPS.map(({ key }) => key));
      expect(Object.keys(comparison.rows).sort()).toEqual(ROWS.map(({ key }) => key).sort());
      for (const [key, row] of Object.entries(comparison.rows)) {
        expect(row.title, key).toBeTruthy();
        expect(row.description, key).toBeTruthy();
      }
    });
  }

  it("reads each plan's value from its configuration", () => {
    expect(valuesOf(PRICING, "storageLocations")).toEqual([false, false, true]);
    expect(valuesOf(PRICING, "dailyScans")).toEqual([false, 2, "unlimited"]);
    expect(valuesOf(PRICING, "connectedSorters")).toEqual([false, 2, 3]);
    expect(valuesOf(PRICING, "games")).toEqual([true, true, true]);
  });

  it("keeps only the rows that differ between plans", () => {
    const groups = planComparisonGroups(PRICING, PUBLIC_PLAN_KEYS);
    const different = onlyDifferentRows(groups);
    expect(comparisonRowCount(different)).toBeLessThan(comparisonRowCount(groups));
    expect(different.flatMap((group) => group.rows).every((row) => row.isDifferent)).toBe(true);
  });

  it("lists only released features while plan details load", () => {
    const rows = planComparisonGroups(null, PUBLIC_PLAN_KEYS).flatMap((group) => group.rows);
    const unreleasedRows = unreleasedPlanComparisonRows(() => false);
    expect(unreleasedRows).toContain("manapoolSync");
    expect(rows.map(({ key }) => key)).toEqual(
      ROWS.map(({ key }) => key).filter((key) => !unreleasedRows.includes(key)),
    );
    expect(rows.every((row) => row.values.every((value) => value === "loading"))).toBe(true);
  });

  it("hides a feature until every flag it needs is on for everyone", () => {
    expect(unreleasedPlanComparisonRows(() => true)).toEqual([]);
    const withoutManaPool = unreleasedPlanComparisonRows((flag) => flag !== "manapoolSync");
    expect(withoutManaPool).toEqual(["manapoolSync"]);
    expect(unreleasedPlanComparisonRows((flag) => flag !== "customCsvExports")).toEqual([
      "customCsvExports",
    ]);
    expect(
      valuesOf({ ...PRICING, unreleasedComparisonRows: withoutManaPool }, "manapoolSync"),
    ).toBeUndefined();
    expect(
      valuesOf({ ...PRICING, unreleasedComparisonRows: undefined }, "manapoolSync"),
    ).toBeUndefined();
  });
});
