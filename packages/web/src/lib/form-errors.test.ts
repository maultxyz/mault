import { firstFormErrorPath, pricingTabOfBusinessField } from "@magic-vault/shared";
import { expect, it } from "vitest";
import {
  pricingRuleIdOfInvalidField,
  pricingViewOfInvalidField,
} from "@/features/business/lib/pricing-workspace";

it("finds the first invalid field, however deep it is", () => {
  const tiers: object[] = [];
  tiers[1] = { percent: { type: "too_big", message: "x" } };
  expect(firstFormErrorPath({ buylist: { tiers } })).toBe("buylist.tiers.1.percent");
  expect(firstFormErrorPath({ buylist: { tiers: { root: { type: "too_small" } } } })).toBe("buylist.tiers.root");
  expect(firstFormErrorPath({ type: { type: "required" } })).toBe("type");
  expect(firstFormErrorPath({})).toBeNull();
});

it("knows which pricing view and tab hold a field", () => {
  const view = (path: string) => pricingViewOfInvalidField({ draft: "business", path });
  expect(pricingViewOfInvalidField({ draft: "org", path: "conditionMultipliers.LP" })).toBe("base");
  expect(view("buylist.bulkOffer")).toBe("buy");
  expect(view("sell.marketplaces.tcgplayer.adjustPercent")).toBe("marketplaces");
  expect(view("sell.priceWarnings.percent")).toBe("schedule");
  expect(view("sell.rules.1.price")).toBe("rule");
  expect(
    pricingRuleIdOfInvalidField({ draft: "business", path: "sell.rules.1.price" }, [{ id: "a" }, { id: "b" }]),
  ).toBe("b");
  expect(pricingTabOfBusinessField("buylist.tiers.0.percent")).toBe("buying");
  expect(pricingTabOfBusinessField("sell.priceWarnings.percent")).toBe("selling");
});
