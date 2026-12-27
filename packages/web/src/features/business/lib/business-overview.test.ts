import { businessOverviewTaskPath, readyToListPath } from "@/features/business/lib/business-overview";
import {
  BUSINESS_PRICING_PATH,
  LISTINGS_PATH,
  PRICE_REVIEW_PATH,
} from "@/lib/constants/business";
import {
  businessOverviewTasks,
  businessStageSummaries,
  businessStageWork,
  type BusinessOverview,
} from "@magic-vault/shared";
import { describe, expect, it } from "vitest";

const NO_COUNTS = { priceUpdateCardCount: 0, priceWarningCardCount: 0 };

const quietOverview: BusinessOverview = {
  intake: { openLotCount: 0, openCardCount: 0, latestOpenLots: [] },
  picks: { openPickCount: 0, cardsToPick: 0, readyToCompleteCount: 0, latestOpenPicks: [] },
  reservations: null,
  sales: {
    cardCount: 0,
    total: 0,
    costOfSold: 0,
    profit: 0,
    costedCount: 0,
    currency: "USD",
    history: [],
  },
};

const busyOverview: BusinessOverview = {
  ...quietOverview,
  intake: { openLotCount: 2, openCardCount: 45, latestOpenLots: [] },
  picks: { openPickCount: 5, cardsToPick: 20, readyToCompleteCount: 2, latestOpenPicks: [] },
  reservations: { readyForPickup: 1, toPull: 3, beingPicked: 0, waiting: 0 },
  sales: { ...quietOverview.sales, cardCount: 23 },
  listingReadiness: { readyCardCount: 120, notReadyCardCount: 10, collections: [] },
  workflow: {
    stockCardCount: 700,
    agingCardCount: 10,
    pricing: { noPriceCardCount: 12, heldPriceCardCount: 4, priceWarningCardCount: 8 },
    takeDownCardCount: 3,
    bought: { intakeCount: 1, cardCount: 10, paidTotal: 20 },
    previousSales: { cardCount: 0, total: 0, profit: 0 },
    sellThroughPercent: null,
    averageDaysToSell: null,
    recentSales: [],
  },
};

describe("businessOverviewTasks", () => {
  it("has nothing to do for a quiet shop", () => {
    expect(businessOverviewTasks(quietOverview, NO_COUNTS)).toEqual([]);
  });

  it("puts waiting customers before pricing and listing", () => {
    const counts = { priceUpdateCardCount: 6, priceWarningCardCount: 99 };
    expect(businessOverviewTasks(busyOverview, counts).map(({ key, count }) => [key, count])).toEqual([
      ["readyForPickup", 1],
      ["readyToComplete", 2],
      ["toPull", 3],
      ["takeDown", 3],
      ["heldPrices", 4],
      ["priceWarnings", 8],
      ["noPrice", 12],
      ["priceUpdates", 6],
      ["readyToList", 120],
    ]);
  });

  it("falls back to the separately loaded price warnings without workflow figures", () => {
    const tasks = businessOverviewTasks(quietOverview, {
      priceUpdateCardCount: 0,
      priceWarningCardCount: 8,
    });
    expect(tasks).toEqual([{ key: "priceWarnings", stage: "pricing", count: 8 }]);
  });
});

describe("businessStageSummaries", () => {
  it("adds up to the counts shown on the next stage link", () => {
    const counts = { priceUpdateCardCount: 6, priceWarningCardCount: 0 };
    const summaries = businessStageSummaries(busyOverview, counts);
    const work = businessStageWork(busyOverview, counts.priceUpdateCardCount);
    expect(summaries.intake.total).toBe(work.intake);
    expect(summaries.pricing.total).toBe(work.pricing);
    expect(summaries.listings.total).toBe(work.listings);
    expect(summaries.orders.total).toBe(work.orders);
  });

  it("leaves stages without data unknown instead of zero", () => {
    const summaries = businessStageSummaries(quietOverview, NO_COUNTS);
    expect(summaries.pricing.total).toBeNull();
    expect(summaries.listings.total).toBeNull();
    expect(summaries.orders).toEqual({ total: 0, facts: [] });
    expect(summaries.reports).toEqual({ total: null, facts: [] });
  });

  it("lists what waits in a stage one fact at a time", () => {
    const { orders, intake } = businessStageSummaries(busyOverview, NO_COUNTS);
    expect(orders.facts).toEqual([
      { key: "toPick", count: 3 },
      { key: "readyForPickup", count: 1 },
      { key: "readyToComplete", count: 2 },
      { key: "toPull", count: 3 },
    ]);
    expect(intake.facts[0]).toEqual({ key: "openIntakes", count: 2 });
  });
});

describe("overview links", () => {
  it("opens the price review page only on phones that have it", () => {
    const options = { isMobile: true, canReviewPricesOnPhone: true, hasListingsPage: true };
    expect(businessOverviewTaskPath("heldPrices", options)).toBe(`${PRICE_REVIEW_PATH}?view=held`);
    expect(businessOverviewTaskPath("noPrice", options)).toBe(`${PRICE_REVIEW_PATH}?view=noPrice`);
    expect(
      businessOverviewTaskPath("heldPrices", { ...options, canReviewPricesOnPhone: false }),
    ).toBe(BUSINESS_PRICING_PATH);
    expect(businessOverviewTaskPath("noPrice", { ...options, isMobile: false })).toBe(
      `${BUSINESS_PRICING_PATH}?view=noPrice`,
    );
  });

  it("opens the only collection with ready cards when there is no listings page", () => {
    const collections = [
      { guid: "a", name: "A", readyCardCount: 0, notReadyCardCount: 4, listedCardCount: 0 },
      { guid: "b", name: "B", readyCardCount: 2, notReadyCardCount: 0, listedCardCount: 0 },
    ];
    expect(readyToListPath(collections, false)).toBe("/app/collections/b?ready=ready");
    expect(readyToListPath(collections, true)).toBe(LISTINGS_PATH);
  });
});
