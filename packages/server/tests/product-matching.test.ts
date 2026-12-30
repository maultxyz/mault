import { PGlite } from "@electric-sql/pglite";
import assert from "node:assert/strict";
import { test, type TestContext } from "node:test";
import { sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/pglite";
import { db, singleStatementDb } from "../src/db";
import { cardPriceHistoryChanges, cardPriceHistoryKey } from "../src/lib/card-price-history";
import { applyCardmarketPrices } from "../src/lib/card-search/cardmarket-prices";
import { ADAPTERS_BY_GAME_KEY } from "../src/lib/card-search/resolve";
import { tcgplayerProductIdOf } from "../src/lib/card-search/tcgplayer-prices";
import { CARD_PRICE_RULES_VERSION } from "../src/lib/constants/card-prices";
import type { SyncSourceCard } from "../src/lib/interfaces/card-search";
import type { TcgtrackingCatalogEntry } from "../src/lib/interfaces/tcgtracking";
import { loadTcgtrackingCatalog } from "../src/lib/tcgtracking/catalog";
import { mergeTcgtrackingCatalog } from "../src/lib/tcgtracking/merge";

const database = drizzle(new PGlite());
const CATEGORY_THAT_EMPTIES_THE_CATALOG_CACHE = -1;

function entry(
  id: number,
  name: string,
  number: string,
  extra: Partial<TcgtrackingCatalogEntry["product"]> = {},
  set = { id: 1, name: "Test Set", abbreviation: "TEST" },
): TcgtrackingCatalogEntry {
  return {
    product: { id, name, number, rarity: null, ext_data: null, image_url: null, ...extra },
    set: { ...set, published_on: "2010-01-01" },
  };
}

function source(id: string, raw: object): SyncSourceCard {
  return { id, name: id, setCode: "test", imageUrl: "https://example.test/card.jpg", data: JSON.stringify(raw) };
}

function pokemon(
  localId: string,
  name: string,
  { tcgplayer, cardmarket, ...extra }: { tcgplayer?: number; cardmarket?: number; [key: string]: unknown } = {},
): SyncSourceCard {
  return source(`test-${localId}`, {
    id: `test-${localId}`,
    localId,
    name,
    set: { id: "test", name: "Test Set" },
    pricing: {
      ...(tcgplayer ? { tcgplayer: { normal: { productId: tcgplayer } } } : {}),
      ...(cardmarket ? { cardmarket: { idProduct: cardmarket } } : {}),
    },
    ...extra,
  });
}

function gundam(id: string, setName: string, rarity: string): SyncSourceCard {
  return source(id, { product_id: id, card_number: "GD01-090", name: "Duo Maxwell", rarity, set_name: setName });
}

async function merge(
  context: TestContext,
  game: string,
  cards: SyncSourceCard[],
  entries: TcgtrackingCatalogEntry[],
): Promise<Map<string, Record<string, unknown>>> {
  context.mock.method(db, "select", () => ({ from: () => ({ where: async () => [] }) }));
  context.mock.method(globalThis, "fetch", async (url: string | URL | Request) => {
    const path = String(url);
    const sets = [...new Map(entries.map(({ set }) => [set.id, set])).values()];
    const productsOf = (setId: number) =>
      entries.filter(({ set }) => set.id === setId).map(({ product }) => product);
    if (path.endsWith("/sets")) {
      return Response.json({
        sets: sets.map((set) => ({ ...set, product_count: productsOf(set.id).length })),
      });
    }
    return Response.json({ products: productsOf(Number(path.match(/\/sets\/(\d+)\/cards$/)?.[1])) });
  });
  await loadTcgtrackingCatalog(CATEGORY_THAT_EMPTIES_THE_CATALOG_CACHE);
  const merged = await mergeTcgtrackingCatalog(game, cards, "en", () => {});
  return new Map(merged.map((card) => [card.id, JSON.parse(card.data)]));
}

const alignedCards = [1, 2, 3].map((number) => pokemon(String(number), `Filler ${number}`));
const alignedEntries = [1, 2, 3].map((number) => entry(number, `Filler ${number}`, `${number}/100`));

function pricedProductId(game: string, raw: unknown, id: string): number | null {
  const adapter = ADAPTERS_BY_GAME_KEY[game];
  const card = adapter?.normalizeStored(raw, id, "en");
  return adapter?.tcgplayer && card ? tcgplayerProductIdOf(adapter.tcgplayer, card) : null;
}

async function sqlProductIds(game: string, raw: unknown) {
  const adapter = ADAPTERS_BY_GAME_KEY[game];
  const { rows } = await database.execute<{ tcgplayer: string | null; cardmarket: string | null }>(sql`
    SELECT (${adapter?.tcgplayer?.productIdSql ?? sql`NULL`})::text AS tcgplayer,
      (${adapter?.cardmarket?.productIdSql ?? sql`NULL`})::text AS cardmarket
    FROM (SELECT ${JSON.stringify(raw)}::jsonb AS data) cards`);
  return rows[0];
}

test("a source's product ID that belongs to another card is refused", async (context) => {
  const cards = [...alignedCards, pokemon("4", "Starmie", { tcgplayer: 1 }), pokemon("5", "Treecko", { tcgplayer: 50 })];
  const result = await merge(context, "pokemon", cards, [
    ...alignedEntries,
    entry(4, "Starmie", "4/100"),
    entry(50, "Torchic", "17", {}, { id: 2, name: "Other Promos", abbreviation: "OP" }),
  ]);
  assert.equal(result.get("test-1")?.tcgtrackingProductId, 1);
  assert.equal(result.get("test-4")?.tcgtrackingProductId, 4);
  const treecko = result.get("test-5");
  assert.equal(treecko?.tcgtrackingProductId, undefined);
  assert.deepEqual(treecko?.tcgtrackingRefusedProductIds, [50]);
  assert.equal(pricedProductId("pokemon", treecko, "test-5"), null);
  assert.equal((await sqlProductIds("pokemon", treecko))?.tcgplayer, null);
});

test("two cards claiming one product: only the one with its number keeps it", async (context) => {
  const cards = [
    ...alignedCards,
    pokemon("RC9", "Kirlia", { tcgplayer: 60 }),
    pokemon("60", "Kirlia", { tcgplayer: 60 }),
  ];
  const result = await merge(context, "pokemon", cards, [
    ...alignedEntries,
    entry(60, "Kirlia", "60/100"),
    entry(61, "Kirlia", "RC9/RC25"),
  ]);
  assert.equal(result.get("test-60")?.tcgtrackingProductId, 60);
  assert.equal(result.get("test-RC9")?.tcgtrackingProductId, 61);
});

test("a finish or stamp product of another card gets no price", async (context) => {
  const variants = [
    { type: "holo", stamp: ["1st-edition"], thirdParty: { tcgplayer: 2 } },
    { type: "holo", stamp: ["staff"], thirdParty: { tcgplayer: 9 } },
  ];
  const result = await merge(
    context,
    "pokemon",
    [...alignedCards, pokemon("9", "Tyranitar", { variants_detailed: variants })],
    [...alignedEntries, entry(8, "Tyranitar", "9/100"), entry(9, "Tyranitar [Staff]", "9/100")],
  );
  const raw = result.get("test-9");
  const adapter = ADAPTERS_BY_GAME_KEY.pokemon;
  const card = adapter?.normalizeStored(raw, "test-9", "en");
  assert.deepEqual(raw?.tcgtrackingRefusedProductIds, [2]);
  assert.deepEqual(
    [...new Set(card && adapter?.tcgplayer?.stampProducts?.(card).map(({ productId }) => productId))],
    [9],
  );
});

test("a number alone never links a product, but abbreviations and misspellings do", async (context) => {
  const pairs: [string, string][] = [
    ["Spirit Shard", "Spirit Fragment"],
    ["Gem of Sorority", "Gem of Security"],
    ["Unit Energy GrassFireWater", "Unit Energy GRW"],
    ["Dark Exeggutor", "Dark Exeggcutor"],
    ["Kingdra", "Kingdra (Delta Species)"],
  ];
  const result = await merge(
    context,
    "pokemon",
    [...alignedCards, ...pairs.map(([name], index) => pokemon(String(index + 10), name))],
    [...alignedEntries, ...pairs.map(([, name], index) => entry(index + 10, name, `${index + 10}/100`))],
  );
  assert.deepEqual(
    pairs.map((_, index) => result.get(`test-${index + 10}`)?.tcgtrackingProductId),
    [undefined, undefined, 12, 13, 14],
  );
});

test("a Gundam promo never takes the regular parallel's product", async (context) => {
  const cards = [
    gundam("GD01-090", "Newtype Rising", "R"),
    gundam("GD01-090_p1", "Newtype Rising", "R+"),
    gundam("GD01-090_p3", "Promotion card", "R+"),
  ];
  const result = await merge(context, "gundam", cards, [
    entry(1, "Duo Maxwell", "GD01-090", { rarity: "R" }, { id: 1, name: "Newtype Rising", abbreviation: "GD01" }),
    entry(2, "Duo Maxwell (R+)", "GD01-090", { rarity: "R" }, { id: 1, name: "Newtype Rising", abbreviation: "GD01" }),
  ]);
  assert.deepEqual(
    cards.map(({ id }) => pricedProductId("gundam", result.get(id), id)),
    [1, 2, null],
  );
});

test("Cardmarket products follow the linked product, never a source ID several cards share", async (context) => {
  const cards = [
    ...alignedCards,
    pokemon("4", "Sobble", { cardmarket: 900 }),
    pokemon("5", "Sobble", { cardmarket: 900 }),
    pokemon("6", "Unlisted", { cardmarket: 900 }),
    pokemon("7", "Alone", { cardmarket: 907 }),
  ];
  const result = await merge(context, "pokemon", cards, [
    ...alignedEntries,
    entry(4, "Sobble (4)", "4/100", { cardmarket_id: 900 }),
    entry(5, "Sobble (5)", "5/100", { cardmarket_id: 901 }),
  ]);
  const productIds = await Promise.all(
    ["test-4", "test-5", "test-6", "test-7"].map(async (id) => {
      const raw = result.get(id);
      const adapter = ADAPTERS_BY_GAME_KEY.pokemon;
      const card = adapter?.normalizeStored(raw, id, "en");
      const inCode = card ? (adapter?.cardmarket?.productIdFromRaw?.(card) ?? null) : null;
      const inSql = (await sqlProductIds("pokemon", raw))?.cardmarket ?? null;
      assert.equal(inSql, inCode === null ? null : String(inCode));
      return inCode;
    }),
  );
  assert.deepEqual(productIds, [900, 901, null, 907]);
});

test("a name shared by several Cardmarket products gives no price even when only one is priced", async (context) => {
  const adapter = ADAPTERS_BY_GAME_KEY.gundam;
  const card = adapter?.normalizeStored(JSON.parse(gundam("GD01-090", "Newtype Rising", "R").data), "GD01-090", "en");
  assert.ok(adapter && card);
  const matchName = "duo maxwell gd01 090";
  let products = [{ productId: 1, matchName }, { productId: 2, matchName }];
  context.mock.method(singleStatementDb, "select", (columns?: object) => ({
    from: () => ({
      where: async () =>
        columns ? products : [{ productId: 1, low: 1, trend: 2, avg: 3, avg7: 3, avg30: 3 }],
    }),
  }));
  assert.equal((await applyCardmarketPrices(adapter, [card]))[0].priceEur ?? null, null);
  products = products.slice(0, 1);
  assert.equal((await applyCardmarketPrices(adapter, [card]))[0].priceEur, 2);
});

test("history starts a new price basis when a card moves to another Cardmarket product", () => {
  const key = { gameKey: "pokemon", lang: "en", cardId: "test-4" };
  const prices = { price: null, priceFoil: null, priceEurFoil: null, priceCardKingdom: null, priceCardKingdomFoil: null };
  const basisAfter = (cardmarketProductId: number) =>
    cardPriceHistoryChanges(
      [{ ...key, ...prices, priceEur: 5, cardmarketProductId }],
      new Map([
        [
          cardPriceHistoryKey(key),
          { ...prices, priceEur: 1, rulesVersion: CARD_PRICE_RULES_VERSION, cardmarketProductId: 900 },
        ],
      ]),
    )[0]?.startsNewPriceBasis;
  assert.equal(basisAfter(900), false);
  assert.equal(basisAfter(901), true);
});
