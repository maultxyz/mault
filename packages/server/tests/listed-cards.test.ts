import type { PGlite } from "@electric-sql/pglite";
import { exportEntryKey, tcgplayerAdapter, listedCardsQuerySchema, type ScannedCard } from "@magic-vault/shared";
import assert from "node:assert/strict";
import { before, beforeEach, test } from "node:test";
import type { Transaction } from "../src/db";
import * as schema from "../src/db/schema";
import { loadListedCardsPage } from "../src/lib/listed-cards";
import { buildMarketplacePriceFile, loadMarketplacePriceFileCopies } from "../src/lib/marketplace-price-file";
import { recordMarketplaceSentPrices } from "../src/lib/marketplace-listings";
import { createSchemaDatabase } from "./fixtures/schema-database";

const ORG = "org-a";
const EURO_ORG = "org-eur";
let client: PGlite;
let tx: Transaction;

before(async () => {
  ({ client, tx } = await createSchemaDatabase([
    schema.cardImageVectors,
    schema.cardPrices,
    schema.cardReservations,
    schema.collectionCards,
    schema.collections,
    schema.fulfilmentOrders,
    schema.games,
    schema.intakeLots,
    schema.orgSettings,
    schema.storageLocations,
    schema.tradeOffers,
  ]));
});

beforeEach(async () => {
  await client.exec(`TRUNCATE card_prices, card_reservations, collection_cards, collections, fulfilment_orders,
    games, intake_lots, org_settings, storage_locations, trade_offers RESTART IDENTITY CASCADE;`);
  await tx.insert(schema.collections).values([
    { name: "Stock", orgId: ORG, lang: "en" },
    { name: "Binder", orgId: ORG, lang: "en" },
    { name: "Deleted", orgId: ORG, lang: "en", isDeleted: true },
    { name: "Elsewhere", orgId: "org-b", lang: "en" },
    { name: "Lager", orgId: EURO_ORG, lang: "en" },
  ]);
});

async function addCard(name: string, values: Partial<typeof schema.collectionCards.$inferInsert> = {}) {
  const [card] = await tx
    .insert(schema.collectionCards)
    .values({
      collectionId: 1,
      cardId: name,
      card: { id: name, name, lang: "en", set: "lea", setName: "Alpha", collectorNumber: "1" },
      scannedAt: new Date("2026-01-02T03:04:05.678Z"),
      orgId: ORG,
      ...values,
    })
    .returning();
  return card;
}

const listedCards = (query: Record<string, unknown> = {}) =>
  loadListedCardsPage(tx, ORG, listedCardsQuerySchema.parse({ marketplace: null, collectionGuid: null, ...query }), [
    "tcgplayer",
    "manapool",
    "cardmarket",
  ]);

test("listed cards from every live collection of the organization come back in one list", async () => {
  await addCard("Bolt", { marketplaceListings: { tcgplayer: "2026-02-01T00:00:00.000Z" } });
  await addCard("Counterspell", {
    collectionId: 2,
    marketplaceListings: { manapool: "2026-02-03T00:00:00.000Z" },
    marketplaceSentPrices: { manapool: 4.5 },
  });
  await addCard("Unlisted");
  await addCard("Gone", { collectionId: 3, marketplaceListings: { tcgplayer: "2026-02-02T00:00:00.000Z" } });
  await addCard("Other org", {
    collectionId: 4,
    orgId: "org-b",
    marketplaceListings: { tcgplayer: "2026-02-02T00:00:00.000Z" },
  });
  const page = await listedCards();
  assert.equal(page.total, 2);
  assert.deepEqual(
    page.cards.map(({ name, collectionName, listings }) => ({ name, collectionName, listings })),
    [
      {
        name: "Counterspell",
        collectionName: "Binder",
        listings: [{ marketplace: "manapool", listedAt: "2026-02-03T00:00:00.000Z", sentPrice: 4.5 }],
      },
      {
        name: "Bolt",
        collectionName: "Stock",
        listings: [{ marketplace: "tcgplayer", listedAt: "2026-02-01T00:00:00.000Z", sentPrice: null }],
      },
    ],
  );
});

test("listed cards filter by marketplace and collection and sort by name and price", async () => {
  const [, binder] = await tx.select().from(schema.collections).orderBy(schema.collections.id);
  await addCard("Bolt", {
    marketplaceListings: { tcgplayer: "2026-02-01T00:00:00.000Z" },
    sellPriceFixed: 2,
    sellPriceCurrency: "USD",
  });
  await addCard("Ancestral Recall", {
    collectionId: 2,
    marketplaceListings: { tcgplayer: "2026-02-01T00:00:00.000Z", manapool: "2026-02-01T00:00:00.000Z" },
    sellPriceFixed: 900,
    sellPriceCurrency: "USD",
  });
  const names = async (query: Record<string, unknown>) => (await listedCards(query)).cards.map((card) => card.name);
  assert.deepEqual(await names({ marketplace: "manapool" }), ["Ancestral Recall"]);
  assert.deepEqual(await names({ collectionGuid: binder!.guid }), ["Ancestral Recall"]);
  assert.deepEqual(await names({ sort: "name" }), ["Ancestral Recall", "Bolt"]);
  assert.deepEqual(await names({ sort: "priceLow" }), ["Bolt", "Ancestral Recall"]);
  assert.deepEqual(await names({ sort: "priceHigh" }), ["Ancestral Recall", "Bolt"]);
  assert.deepEqual(await names({ search: "ANCESTRAL" }), ["Ancestral Recall"]);
  assert.equal((await listedCards({ page: 9 })).page, 1);
});

test("a price file keeps every copy of a listing, and a sent file has nothing left to send", async () => {
  await tx.insert(schema.orgSettings).values({ orgId: EURO_ORG, priceSource: "cardmarket" } as never);
  const card = { id: "bolt", name: "Bolt", lang: "en", set: "lea", setName: "Alpha", collectorNumber: "1" };
  const listed = {
    cardId: "bolt",
    collectionId: 5,
    orgId: EURO_ORG,
    card: { ...card, raw: { cardmarket_id: 77 } } as never,
    marketplaceListings: { cardmarket: "2026-02-01T00:00:00.000Z" },
    sellPriceFixed: 3,
    sellPriceCurrency: "EUR",
  };
  await addCard("Bolt", { ...listed, marketplaceSentPrices: { cardmarket: 2 } });
  await addCard("Bolt", { ...listed, marketplaceSentPrices: { cardmarket: 3 } });
  await addCard("No product", {
    collectionId: 5,
    orgId: EURO_ORG,
    marketplaceListings: { cardmarket: "2026-02-01T00:00:00.000Z" },
    sellPriceFixed: 1,
    sellPriceCurrency: "EUR",
  });
  const { copies, pricing } = await loadMarketplacePriceFileCopies(tx, EURO_ORG, "cardmarket");
  const withProductIds = copies.map((copy) => ({
    ...copy,
    gameKey: "mtg",
    card:
      copy.card.card.id === "bolt"
        ? ({ ...copy.card, card: { ...copy.card.card, raw: { cardmarket_id: 77 } } } as ScannedCard)
        : copy.card,
  }));
  const file = await buildMarketplacePriceFile("cardmarket", withProductIds, pricing);
  const [, ...rows] = file.csv.split("\n");
  assert.equal(rows.length, 1);
  assert.match(rows[0]!, /^77,2,Bolt,Alpha,/);
  assert.match(rows[0]!, /,3\.00,/);
  assert.equal(file.copyCount, 2);
  assert.deepEqual(file.unmatchedCards.map((unmatched) => unmatched.name), ["No product"]);

  await recordMarketplaceSentPrices(
    tx,
    EURO_ORG,
    "cardmarket",
    file.sentPrices.map(({ scanIds, price }) => ({ cardIds: scanIds, price })),
  );
  const next = await loadMarketplacePriceFileCopies(tx, EURO_ORG, "cardmarket");
  assert.deepEqual(
    next.copies.filter((copy) => copy.needsNewPrice).map((copy) => copy.card.card.name),
    ["No product"],
  );
});

test("a TCGplayer price row adds no copies", () => {
  const entry = {
    card: { id: "bolt", name: "Bolt", setName: "Alpha", collectorNumber: "1", rarity: "common" },
    quantity: 4,
    isFoil: false,
    condition: "NM",
    language: "en",
  } as never;
  const row = tcgplayerAdapter.row(
    entry,
    {
      isMtg: true,
      fieldDefinitions: [],
      addsNoCopies: true,
      listingPricesByEntryKey: { [exportEntryKey(entry)]: 1.5 },
    },
    0,
  );
  assert.deepEqual(row.slice(-2), ["0", "1.50"]);
});
