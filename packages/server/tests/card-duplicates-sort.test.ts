import assert from "node:assert/strict";
import { test } from "node:test";
import {
  DEFAULT_ORG_PRICING,
  EMPTY_CARD_FILTERS,
  type CollectionCardsQuery,
} from "@magic-vault/shared";
import type { SQL } from "drizzle-orm";
import { PgDialect } from "drizzle-orm/pg-core";
import type { Transaction } from "../src/db";
import type { CardsCollection } from "../src/lib/interfaces/collections";
import {
  cardSortKeySql,
  loadCardIds,
  loadUnhydratedCardsPage,
} from "../src/routes/collections/cards-query";

const dialect = new PgDialect();

const collection: CardsCollection = {
  id: 1,
  name: "Test",
  gameKey: "mtg",
  gameName: "Magic",
  lang: "en",
  fieldDefinitions: [],
  pricing: DEFAULT_ORG_PRICING,
};

function duplicatesQuery(direction: "asc" | "desc", grouped: boolean): CollectionCardsQuery {
  return { search: "", sort: `$duplicates-${direction}`, grouped, filters: EMPTY_CARD_FILTERS };
}

function capturingTransaction(): { tx: Transaction; statements: string[] } {
  const statements: string[] = [];
  const tx = {
    execute: async (query: SQL) => {
      statements.push(dialect.sqlToQuery(query).sql.replace(/\s+/g, " "));
      return { rows: [] };
    },
  } as unknown as Transaction;
  return { tx, statements };
}

test("ranked card lists count copies in an inner select, then rank by that count and the card name", async () => {
  const { tx, statements } = capturingTransaction();
  await loadCardIds(tx, collection, duplicatesQuery("desc", true));
  const [statement] = statements;
  assert.match(statement, /count\(\*\) OVER \(PARTITION BY \(cc\.card_id \|\| ':' \|\| cc\.is_foil::text.*\) AS copies FROM collection_cards cc/);
  assert.match(
    statement,
    /row_number\(\) OVER \(ORDER BY counted\.copies DESC, counted\.card_name COLLATE "und-x-icu", counted\.dup_key, counted\.scanned_at DESC, counted\.id DESC\) AS rn/,
  );
  assert.doesNotMatch(statement, /row_number\(\) OVER \(ORDER BY count\(/);
});

test("an ungrouped page orders by the copy count directly, fewest first when ascending", async () => {
  const { tx, statements } = capturingTransaction();
  await loadUnhydratedCardsPage(tx, collection, duplicatesQuery("asc", false), 0, 50);
  const [statement] = statements;
  assert.match(statement, /ORDER BY count\(\*\) OVER \(PARTITION BY \(cc\.card_id .*\) ASC, cc\.card_name COLLATE "und-x-icu", .*cc\.scanned_at DESC, cc\.id DESC LIMIT/);
});

test("lists that rank by a single sort key, such as storage locations, ignore the duplicates sort", () => {
  assert.equal(cardSortKeySql("$duplicates-desc", collection), null);
});
