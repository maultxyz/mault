import {
  buyShareOfMarketPercent,
  movedRule,
  pricingWorkspaceLocation,
  pricingWorkspacePath,
  sellPriceDirection,
} from "@/features/business/lib/pricing-workspace";
import { PRICE_WARNINGS_PATH, PRICING_CHANGES_PATH, PRICING_UPDATES_PATH, PRICING_WORKSPACE_VIEWS } from "@/lib/constants/business";
import { DEFAULT_SELL_PRICE_CONFIG, FALLBACK_PRICING_RULE_ID } from "@magic-vault/shared";
import { describe, expect, it } from "vitest";

const RULES = ["a", "b", "c"].map((id) => ({ ...DEFAULT_SELL_PRICE_CONFIG.fallbackRule, id }));
const locationOf = (path: string, views: readonly (typeof PRICING_WORKSPACE_VIEWS)[number][] = PRICING_WORKSPACE_VIEWS) =>
  pricingWorkspaceLocation(new URLSearchParams(path.split("?")[1] ?? ""), views, RULES);

describe("pricing workspace helpers", () => {
  it("opens on the prices to review, or on the first rule without that view", () => {
    expect(locationOf("")).toEqual({ view: "review", ruleId: null });
    expect(locationOf("", ["base", "rule"])).toEqual({ view: "rule", ruleId: "a" });
  });

  it("keeps links from alerts and the old tabs working", () => {
    expect(locationOf(PRICE_WARNINGS_PATH).view).toBe("review");
    expect(locationOf(PRICING_CHANGES_PATH).view).toBe("history");
    expect(locationOf(PRICING_CHANGES_PATH, ["review", "rule"]).view).toBe("review");
    expect(locationOf(PRICING_UPDATES_PATH).view).toBe("updates");
    expect(locationOf("?tab=market").view).toBe("base");
    expect(locationOf("?tab=selling")).toEqual({ view: "rule", ruleId: "a" });
    expect(locationOf("?tab=buying").view).toBe("buy");
  });

  it("opens the rule in the address and falls back when it is gone", () => {
    expect(locationOf(pricingWorkspacePath("rule", "b")).ruleId).toBe("b");
    expect(locationOf(pricingWorkspacePath("rule", FALLBACK_PRICING_RULE_ID)).ruleId).toBe(FALLBACK_PRICING_RULE_ID);
    expect(locationOf(pricingWorkspacePath("rule", "deleted")).ruleId).toBe("a");
  });

  it("moves a rule one place and never past the ends", () => {
    expect(movedRule(RULES, "b", -1).map((rule) => rule.id)).toEqual(["b", "a", "c"]);
    expect(movedRule(RULES, "a", -1).map((rule) => rule.id)).toEqual(["a", "b", "c"]);
    expect(movedRule(RULES, "c", 1).map((rule) => rule.id)).toEqual(["a", "b", "c"]);
  });

  it("compares sell prices by the cent", () => {
    expect(sellPriceDirection({ sellPrice: 10, currentSellPrice: 10.004 })).toBe("same");
    expect(sellPriceDirection({ sellPrice: 10.5, currentSellPrice: 10 })).toBe("up");
    expect(sellPriceDirection({ sellPrice: 9.99, currentSellPrice: 10 })).toBe("down");
    expect(sellPriceDirection({ sellPrice: 5, currentSellPrice: null })).toBe("new");
    expect(sellPriceDirection({ sellPrice: 8, currentSellPrice: 10 }, true)).toBe("new");
  });

  it("shows a buy offer as a share of the market price", () => {
    expect(buyShareOfMarketPercent({ buyPrice: 5.4, marketPrice: 9 })).toBe(60);
    expect(buyShareOfMarketPercent({ buyPrice: 0, marketPrice: 9 })).toBeNull();
  });
});
