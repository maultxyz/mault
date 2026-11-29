import { describe, expect, it } from "vitest";
import { priceChangeDelta } from "@/features/business/lib/price-changes";

describe("priceChangeDelta", () => {
  it("returns the signed amount and ratio of a change", () => {
    expect(priceChangeDelta(10, 12.5)).toEqual({ amount: 2.5, ratio: 0.25 });
    expect(priceChangeDelta(4, 3)).toEqual({ amount: -1, ratio: -0.25 });
  });

  it("rounds the amount to cents", () => {
    expect(priceChangeDelta(0.1, 0.3)?.amount).toBe(0.2);
  });

  it("has no ratio when the old price was zero", () => {
    expect(priceChangeDelta(0, 1)).toEqual({ amount: 1, ratio: null });
  });

  it("returns nothing when either price is missing", () => {
    expect(priceChangeDelta(null, 1)).toBeNull();
    expect(priceChangeDelta(1, null)).toBeNull();
  });
});
