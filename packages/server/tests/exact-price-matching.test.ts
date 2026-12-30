import { PGlite } from "@electric-sql/pglite";
import assert from "node:assert/strict";
import { test } from "node:test";
import {
  CARD_CONDITIONS,
  cardPriceFor,
  DEFAULT_ORG_PRICING,
  PRICE_SOURCES,
  tcgplayerHeadlinePrices,
  type PlayingCard,
} from "@magic-vault/shared";
import { sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/pglite";
import { cardPriceHistoryChanges, cardPriceHistoryKey } from "../src/lib/card-price-history";
import {
  cardSourcePriceDaysAgoSql,
  cardWithStoredPricesSql,
  hasNewPriceRulesSql,
  isInPricedLanguageSql,
  scannedCardPriceSql,
} from "../src/lib/card-price-sql";
import { foilOnlyCardmarketPrice } from "../src/lib/card-search/cardmarket-prices";
import { ADAPTERS_BY_GAME_KEY } from "../src/lib/card-search/resolve";
import { allLanguagesPricesOf } from "../src/lib/card-search/all-languages-prices";
import { CARD_PRICE_RULES_VERSION, CC_ALIAS_SQL_COLUMNS } from "../src/lib/constants/card-prices";
import { POKEMON_EDITION_SUBTYPES } from "../src/lib/constants/pokemon";
import type { ChangedCardPrices } from "../src/lib/interfaces/card-price-history";
import type { TcgplayerSkuRow } from "../src/lib/interfaces/tcgplayer-skus";
import { heldPriceOf } from "../src/lib/reprice";
import { exactSkuRow } from "../src/lib/tcgplayer-skus";

const database = drizzle(new PGlite());

const cardmarketPrice = (avg: number) => ({ productId: 1, low: null, trend: null, avg, avg7: null, avg30: null });

const noPrices = {
  price: null,
  priceFoil: null,
  priceEur: null,
  priceEurFoil: null,
  priceCardKingdom: null,
  priceCardKingdomFoil: null,
};

test("a copy is priced only in the language of its price record", async () => {
  const result = await database.execute(sql`
    SELECT copy.name, ${isInPricedLanguageSql("cp", { language: sql`copy.language` })} AS applies
    FROM (VALUES ('unset', NULL), ('same', 'EN'), ('other', 'de')) copy(name, language)
    CROSS JOIN (SELECT 'en' AS lang) cp`);
  assert.deepEqual(result.rows, [
    { name: "unset", applies: true },
    { name: "same", applies: true },
    { name: "other", applies: false },
  ]);
});

test("a copy in another language keeps only its Cardmarket prices", async () => {
  await database.execute(sql`CREATE TABLE games (id int, key text)`);
  await database.execute(sql`CREATE TABLE collections (id int, game_id int, lang text)`);
  await database.execute(sql`CREATE TABLE card_prices (game_key text, lang text, card_id text,
    price float8, price_foil float8, price_eur float8, price_eur_foil float8,
    price_card_kingdom float8, price_card_kingdom_foil float8, price_manapool float8,
    price_manapool_foil float8, details jsonb)`);
  await database.execute(sql`INSERT INTO games VALUES (1, 'mtg')`);
  await database.execute(sql`INSERT INTO collections VALUES (1, 1, 'en')`);
  const details = {
    mainFoilTypes: ["Etched"],
    priceRange: { low: 1, market: 10 },
    finishPrices: { Surge: { priceFoil: 50, priceEurFoil: 40 }, Halo: { priceFoil: 60 } },
  };
  await database.execute(sql`INSERT INTO card_prices VALUES
    ('mtg', 'en', 'bolt', 10, 20, 9, 18, 8, 16, 7, 14, ${JSON.stringify(details)}::jsonb)`);
  const cardmarketPricing = { ...DEFAULT_ORG_PRICING, source: "cardmarket" as const };
  const { rows } = await database.execute<{ card: PlayingCard; usd: number | null; eur: number | null }>(sql`
    SELECT ${cardWithStoredPricesSql(sql`cc.card`, CC_ALIAS_SQL_COLUMNS)} AS card,
      ${scannedCardPriceSql(DEFAULT_ORG_PRICING, CC_ALIAS_SQL_COLUMNS)} AS usd,
      ${scannedCardPriceSql(cardmarketPricing, CC_ALIAS_SQL_COLUMNS)} AS eur
    FROM (SELECT 1 AS collection_id, 'bolt' AS card_id, NULL AS card_lang, 'de' AS language, 'NM' AS condition,
      false AS is_foil, NULL AS foil_type, NULL AS stamp,
      '{"id":"bolt","price":7,"priceEur":6}'::jsonb AS card) cc`);
  const [row] = rows;
  const expectedPrices = {
    priceEur: 9,
    priceEurFoil: 18,
    mainFoilTypes: ["Etched"],
    finishPrices: { Surge: { priceEurFoil: 40 } },
  };
  assert.deepEqual(row?.card, { id: "bolt", pricesAtScan: { priceEur: 6 }, ...expectedPrices });
  assert.equal(row?.usd, null);
  assert.equal(row?.eur, 9);
  assert.deepEqual(
    allLanguagesPricesOf({ ...details, price: 10, priceEur: 9, priceEurFoil: 18, priceCardKingdom: 8 }),
    expectedPrices,
  );
});

test("a foil-only card takes Cardmarket's regular price only where that column is its finish", () => {
  const regular = cardmarketPrice(5);
  const foil = cardmarketPrice(9);
  const priceIn = (gameKey: string, hasSeveralFoilTypes = false, foilPrice?: typeof foil) =>
    foilOnlyCardmarketPrice(
      ADAPTERS_BY_GAME_KEY[gameKey]?.cardmarket,
      { hasSeveralFoilTypes },
      regular,
      foilPrice,
    );
  assert.equal(priceIn("mtg"), undefined);
  assert.equal(priceIn("mtg", false, foil), foil);
  assert.equal(priceIn("yugioh"), regular);
  assert.equal(priceIn("yugioh", true), undefined);
  assert.equal(priceIn("pokemon", true), regular);
});

test("a Magic printing without its own Cardmarket product takes the English printing's", () => {
  const pricing = ADAPTERS_BY_GAME_KEY.mtg?.cardmarket;
  const card = { raw: { id: "de-bolt", englishPrintingCardmarketId: 664300 } } as unknown as PlayingCard;
  assert.equal(pricing?.productIdFromRaw?.(card), 664300);
});

test("a copy with an unknown edition gets no SKU when both editions are sold", () => {
  const row = (variant: string) => ({ variant, nearMintSkuId: 1 }) as unknown as TcgplayerSkuRow;
  const target = {
    productId: 1,
    variants: ["Holofoil", "Unlimited Holofoil"],
    condition: "NM" as const,
    languageCode: "EN",
  };
  const bothEditions = [row("1st Edition Holofoil"), row("Unlimited Holofoil")];
  const exactVariant = (editions: typeof POKEMON_EDITION_SUBTYPES | undefined, rows: TcgplayerSkuRow[]) =>
    exactSkuRow({ ...target, editions }, rows)?.variant ?? null;
  assert.equal(exactVariant(POKEMON_EDITION_SUBTYPES, bothEditions), null);
  assert.equal(exactVariant(POKEMON_EDITION_SUBTYPES, bothEditions.slice(1)), "Unlimited Holofoil");
  assert.equal(exactVariant(undefined, bothEditions), "Unlimited Holofoil");
});

test("history starts a new price basis only when new rules changed a price", () => {
  const key = { gameKey: "mtg", lang: "en", cardId: "bolt" };
  const changesFrom = (previousPrice: number, rulesVersion: number | null) =>
    cardPriceHistoryChanges(
      [{ ...key, ...noPrices, price: 10 } satisfies ChangedCardPrices],
      new Map([[cardPriceHistoryKey(key), { ...noPrices, price: previousPrice, rulesVersion }]]),
    ).map(({ startsNewPriceBasis }) => startsNewPriceBasis);
  assert.deepEqual(changesFrom(100, null), [true]);
  assert.deepEqual(changesFrom(9, CARD_PRICE_RULES_VERSION), [false]);
  assert.deepEqual(changesFrom(10, null), []);
});

test("price trends never reach back past a change of price rules", async () => {
  await database.execute(sql`CREATE TABLE card_price_history (
    game_key text, lang text, card_id text, day date, starts_new_price_basis boolean,
    price_cents int, price_foil_cents int)`);
  await database.execute(sql`INSERT INTO card_price_history VALUES
    ('mtg', 'en', 'changed', current_date - 30, false, 10000, NULL),
    ('mtg', 'en', 'changed', current_date - 2, true, 1000, NULL),
    ('mtg', 'en', 'steady', current_date - 30, false, 500, NULL)`);
  const priceWeekAgo = async (cardId: string) => {
    const price = cardSourcePriceDaysAgoSql(
      DEFAULT_ORG_PRICING,
      {
        gameKey: sql`'mtg'`,
        lang: sql`'en'`,
        cardId: sql`${cardId}::text`,
        isFoil: sql`false`,
        mainPriceApplies: sql`true`,
      },
      7,
    );
    const { rows } = await database.execute<{ price: string | null }>(sql`SELECT ${price} AS price`);
    return rows[0]?.price == null ? null : Number(rows[0].price);
  };
  assert.equal(await priceWeekAgo("changed"), null);
  assert.equal(await priceWeekAgo("steady"), 5);
});

test("a price that moved because the rules changed is never held", async () => {
  await database.execute(sql`CREATE TABLE card_price_watches (collection_card_id int, priced_as text)`);
  await database.execute(sql`INSERT INTO card_price_watches VALUES (1, 'bolt|1'), (2, 'bolt|1|rules3')`);
  const { rows } = await database.execute<{ id: number; changed: boolean }>(sql`
    SELECT copy.id, ${hasNewPriceRulesSql(sql`copy.id`, "cp")} AS changed
    FROM (VALUES (1), (2), (3)) copy(id) CROSS JOIN (SELECT 3 AS rules_version) cp ORDER BY copy.id`);
  assert.deepEqual(rows.map(({ changed }) => changed), [true, false, false]);

  const row = {
    id: 1,
    rule_priced_at: "2026-01-01",
    rule_sell_price: 100,
    rule_sell_currency: "USD",
    sell_price_fixed: null,
    sell_price_currency: null,
  } as Parameters<typeof heldPriceOf>[0];
  const limits = { isEnabled: true, percent: 20, amount: 10, minPrice: 2, holdsLargeChanges: true } as Parameters<
    typeof heldPriceOf
  >[5];
  const result = { ruleId: "rule", price: 10 } as Parameters<typeof heldPriceOf>[1];
  assert.ok(heldPriceOf(row, result, 100, 10, "USD", limits));
  assert.equal(heldPriceOf({ ...row, has_new_price_rules: true }, result, 100, 10, "USD", limits), null);
});

test("the shown price and the SQL price agree for every finish, stamp and condition", async () => {
  const details = {
    mainFoilTypes: ["Traditional"],
    priceByCondition: { LP: 6, HP: 2 },
    priceFoilByCondition: { LP: 25 },
    finishPrices: {
      Etched: { priceFoil: 50, priceFoilByCondition: { LP: 31 } },
      Surge: { priceFoil: 70 },
      Halo: { priceEurFoil: 12 },
      Foil: { priceEurFoil: 5 },
    },
    stampPrices: { Judge: { price: 90, priceByCondition: { MP: 44 }, priceFoil: 95, priceManapool: 80, priceManapoolFoil: 85 } },
  };
  const prices = { price: 10, priceFoil: 20, priceEur: 9, priceEurFoil: null, priceCardKingdom: 8, priceCardKingdomFoil: 16, priceManapool: 6, priceManapoolFoil: 12 };
  const card = { id: "copy-prices", name: "Bolt", ...prices, ...details } as unknown as PlayingCard;
  await database.execute(sql`INSERT INTO card_prices VALUES
    ('mtg', 'en', 'copy-prices', 10, 20, 9, NULL, 8, 16, 6, 12, ${JSON.stringify(details)}::jsonb)`);
  const finishes = [
    { isFoil: false, foilType: null, stamp: null },
    ...[null, "Foil", "Traditional", "Etched", "Surge", "Halo", "Unknown"].map((foilType) => ({
      isFoil: true,
      foilType,
      stamp: null,
    })),
    { isFoil: false, foilType: null, stamp: "Judge" },
    { isFoil: true, foilType: null, stamp: "Judge" },
  ];
  for (const source of PRICE_SOURCES) {
    const pricing = { ...DEFAULT_ORG_PRICING, source };
    for (const finish of finishes) {
      for (const condition of CARD_CONDITIONS) {
        const { rows } = await database.execute<{ price: number | null }>(sql`
          SELECT ${scannedCardPriceSql(pricing, CC_ALIAS_SQL_COLUMNS)} AS price
          FROM (SELECT 1 AS collection_id, 'copy-prices' AS card_id, NULL AS card_lang, NULL AS language,
            ${condition}::text AS condition, ${finish.isFoil}::boolean AS is_foil,
            ${finish.foilType}::text AS foil_type, ${finish.stamp}::text AS stamp) cc`);
        const shown = cardPriceFor(card, finish, source, condition, pricing.conditionMultipliers);
        assert.equal(
          rows[0]?.price?.toFixed(4),
          shown?.toFixed(4),
          JSON.stringify({ source, condition, ...finish }),
        );
      }
    }
  }
  assert.equal(cardPriceFor(card, { isFoil: true, foilType: "Foil" }, "cardmarket"), 5);
  assert.equal(cardPriceFor(card, { isFoil: true, foilType: "Traditional" }, "manapool"), 12);
  assert.equal(cardPriceFor(card, { isFoil: true, foilType: "Etched" }, "manapool"), null);
  assert.equal(cardPriceFor(card, { isFoil: true, foilType: null, stamp: "Judge" }, "manapool"), 85);
  assert.equal(cardPriceFor(card, false, "tcgplayer", "LP", DEFAULT_ORG_PRICING.conditionMultipliers), 6);
});

test("a price taken from the lowest listing says so", () => {
  const card = (market: number | null) =>
    ({ id: "bolt", name: "Bolt", price: 3, priceRange: { low: 3, market } }) as unknown as PlayingCard;
  assert.equal(tcgplayerHeadlinePrices(card(null), null, "NM", null).isLowestListing, true);
  assert.equal(tcgplayerHeadlinePrices(card(3), null, "NM", null).isLowestListing, false);
});
