import { collectionListingRows, marketplaceListingRows, onlyCollectionPath } from "@/features/business/lib/listings";
import { MARKETPLACES, type BusinessOverview } from "@magic-vault/shared";
import { describe, expect, it } from "vitest";

function overviewWith(listedByMarketplace: Record<string, number>): BusinessOverview {
  return {
    listingReadiness: {
      readyCardCount: 5,
      collections: [
        { guid: "bulk", name: "Bulk", notReadyCardCount: 90, readyCardCount: 0, listedCardCount: 0 },
        { guid: "singles", name: "Singles", notReadyCardCount: 3, readyCardCount: 5, listedCardCount: 7 },
      ],
    },
    marketplaceListings: Object.entries(listedByMarketplace).map(([marketplace, listedCardCount]) => ({
      marketplace,
      listedCardCount,
      recentlyListedCardCount: 0,
    })),
  } as unknown as BusinessOverview;
}

const searchOf = (path: string | null) => new URL(path ?? "", "http://localhost").searchParams;

describe("collectionListingRows", () => {
  it("puts collections with cards ready to list first", () => {
    expect(collectionListingRows(overviewWith({})).map((row) => row.guid)).toEqual(["singles", "bulk"]);
  });

  it("leaves listed copies out of the ready link and links the listed count to the listed cards of that collection", () => {
    const [singles] = collectionListingRows(overviewWith({ tcgplayer: 7, manapool: 0 }));
    expect(searchOf(singles.readyPath).get("ready")).toBe("ready");
    expect(searchOf(singles.readyPath).get("listing")).toBe("tcgplayer:unlisted");
    expect(singles.listedPath).toBe("/app/orders/listings/cards?collection=singles");
  });
});

describe("onlyCollectionPath", () => {
  it("links a total only when a single collection makes it up", () => {
    const rows = collectionListingRows(overviewWith({}));
    const pathOf = (row: (typeof rows)[number]) => row.guid;
    expect(onlyCollectionPath(rows, (row) => row.readyCardCount, pathOf)).toBe("singles");
    expect(onlyCollectionPath(rows, (row) => row.notReadyCardCount, pathOf)).toBeNull();
  });
});

describe("marketplaceListingRows", () => {
  it("compares prices only for marketplaces that list in the organization's currency", () => {
    const rows = marketplaceListingRows({
      marketplaces: MARKETPLACES,
      overview: overviewWith({ tcgplayer: 7 }),
      priceUpdates: { currency: "USD", counts: [{ marketplace: "tcgplayer", copyCount: 4 }], updates: [], totalUpdateCount: 3 },
      statuses: null,
    });
    const countOf = (key: string) => rows.find((row) => row.marketplace.key === key)?.priceUpdateCount;
    expect(countOf("tcgplayer")).toBe(4);
    expect(countOf("cardmarket")).toBeNull();
  });
});
