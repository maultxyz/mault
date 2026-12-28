import { PGlite } from "@electric-sql/pglite";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { beforeEach, test } from "node:test";
import {
  DEFAULT_LOOKING_FOR_CARDS_REQUEST,
  LOOKING_FOR_CARDS_MAX,
  type LookingForCardRef,
} from "@magic-vault/shared";
import { drizzle } from "drizzle-orm/pglite";
import type { Transaction } from "../src/db";
import {
  addLookingForCards,
  countListedCardsByGame,
  countLookingForCards,
  findLookingForRows,
  readFirstLookingForRows,
  readListedRowsPage,
  readMostWantedRows,
  removeLookingForCards,
  replaceFirstLookingForCards,
  replaceMostWantedCards,
  restoreLookingForCards,
} from "../src/lib/looking-for-list-store";

const ORG = "org-a";
const client = new PGlite();
const tx = drizzle(client) as unknown as Transaction;
const ref = (cardId: string, gameKey = "mtg"): LookingForCardRef => ({ gameKey, lang: "en", cardId });
const ids = (rows: LookingForCardRef[]) => rows.map((row) => row.cardId);
const listed = async (request: Partial<typeof DEFAULT_LOOKING_FOR_CARDS_REQUEST> = {}) =>
  readListedRowsPage(tx, ORG, { ...DEFAULT_LOOKING_FOR_CARDS_REQUEST, ...request });

beforeEach(async () => {
  await client.exec(`
    DROP TABLE IF EXISTS looking_for_cards, org_settings, cards, games;
    DROP ROLE IF EXISTS authenticated;
    CREATE ROLE authenticated;
    CREATE OR REPLACE FUNCTION auth_is_org_member(org_id text) RETURNS boolean LANGUAGE sql AS 'SELECT true';
    CREATE TABLE org_settings (org_id text PRIMARY KEY, looking_for_cards jsonb);
    CREATE TABLE games (key text, name text, is_deleted boolean DEFAULT false);
    CREATE TABLE cards (game_key text, lang text, card_id text, name text, set_code text, set_name text, collector_number text);
    INSERT INTO games VALUES ('mtg', 'Magic', false), ('mtg', 'Old Magic', true), ('pokemon', 'Pokemon', false);
    INSERT INTO cards SELECT 'mtg', 'en', 'card-' || n, 'Card ' || lpad(n::text, 3, '0'), 'tst', 'Test Set', n::text FROM generate_series(1, 100) n;
    INSERT INTO cards VALUES
      ('mtg', 'en', 'a', 'Lightning Bolt', 'lea', 'Limited Edition Alpha', '161'),
      ('mtg', 'en', 'b', 'Lightning Bolt', 'm10', 'Magic 2010', '146'),
      ('mtg', 'en', 'c', 'Ancestral 100% Recall', 'lea', 'Limited Edition Alpha', '47'),
      ('pokemon', 'en', 'd', 'Pikachu', 'base1', 'Base Set', '58');
    INSERT INTO org_settings VALUES
      ('org-a', '[{"gameKey":"mtg","lang":"en","cardId":"b"},{"gameKey":"mtg","lang":"en","cardId":"a"},{"gameKey":"mtg","lang":"en","cardId":"b"},{"gameKey":"mtg"}]'),
      ('org-b', '{"not":"a list"}'), ('org-c', NULL);
  `);
  const migration = await readFile(
    new URL("../../../drizzle/0311_looking_for_cards.sql", import.meta.url),
    "utf8",
  );
  await client.exec(migration);
});

test("the migration keeps every saved list in its order", async () => {
  assert.deepEqual(ids(await readFirstLookingForRows(tx, ORG)), ["b", "a"]);
  assert.equal(await countLookingForCards(tx, "org-b"), 0);
  assert.deepEqual(ids((await listed()).rows), ["b", "a"]);
});

test("adding skips cards already listed and lists the newest first", async () => {
  await addLookingForCards(tx, ORG, [ref("a"), ref("c"), ref("d", "pokemon")]);
  assert.equal(await countLookingForCards(tx, ORG), 4);
  assert.deepEqual(ids(await readFirstLookingForRows(tx, ORG)), ["b", "a", "c", "d"]);
});

test("a removed card can be put back where it was", async () => {
  const [removed] = await findLookingForRows(tx, ORG, [ref("b"), ref("missing")]);
  await removeLookingForCards(tx, ORG, [removed]);
  assert.deepEqual(ids(await readFirstLookingForRows(tx, ORG)), ["a"]);
  await addLookingForCards(tx, ORG, [
    { ...ref("b"), position: removed.position, addedAt: removed.createdAt.toISOString() },
  ]);
  assert.deepEqual(ids(await readFirstLookingForRows(tx, ORG)), ["b", "a"]);
});

test("undoing the removal of a most wanted card gives it its rank back", async () => {
  await replaceMostWantedCards(tx, ORG, [ref("a"), ref("b"), ref("c")]);
  await removeLookingForCards(tx, ORG, [ref("b")]);
  await restoreLookingForCards(tx, ORG, [{ ...ref("b"), position: 0, mostWantedRank: 2 }]);
  assert.deepEqual(ids(await readMostWantedRows(tx, ORG)), ["a", "b", "c"]);
});

test("search matches every word against name, set and number, per game", async () => {
  await addLookingForCards(tx, ORG, [ref("c"), ref("d", "pokemon")]);
  assert.deepEqual(ids((await listed({ search: "bolt lea" })).rows), ["a"]);
  assert.deepEqual(ids((await listed({ search: "bolt #146" })).rows), ["b"]);
  assert.deepEqual(ids((await listed({ search: "100%" })).rows), ["c"]);
  assert.deepEqual(ids((await listed({ search: "%" })).rows), ["c"]);
  assert.deepEqual(ids((await listed({ gameKey: "pokemon" })).rows), ["d"]);
  assert.deepEqual(ids((await listed({ sort: "set" })).rows), ["d", "c", "a", "b"]);
  const secondPage = await listed({ sort: "name", page: 2, pageSize: 3 });
  assert.equal(secondPage.total, 4);
  assert.deepEqual(ids(secondPage.rows), ["d"]);
});

test("most wanted cards leave the table, keep their order and are added when missing", async () => {
  await replaceMostWantedCards(tx, ORG, [ref("c"), ref("b")]);
  assert.deepEqual(ids(await readMostWantedRows(tx, ORG)), ["c", "b"]);
  assert.deepEqual(ids((await listed()).rows), ["a"]);
  assert.deepEqual(await countListedCardsByGame(tx, ORG), [{ key: "mtg", name: "Magic", count: 1 }]);
  await replaceMostWantedCards(tx, ORG, [ref("b")]);
  assert.deepEqual(ids(await readMostWantedRows(tx, ORG)), ["b"]);
  assert.equal(await countLookingForCards(tx, ORG), 3);
  await replaceMostWantedCards(tx, ORG, []);
  assert.deepEqual(await readMostWantedRows(tx, ORG), []);
});

test("a save from an older app only changes the cards it could see", async () => {
  await addLookingForCards(tx, ORG, Array.from({ length: 100 }, (_, index) => ref(`card-${index + 1}`)));
  await replaceMostWantedCards(tx, ORG, [ref("card-90"), ref("card-91")]);
  const seen = await readFirstLookingForRows(tx, ORG);
  assert.equal(seen.length, LOOKING_FOR_CARDS_MAX);
  assert.deepEqual(ids(seen).slice(0, 4), ["card-90", "card-91", "b", "a"]);
  const edited = [ref("card-91"), ref("card-90"), ref("a"), ref("c"), ...seen.slice(4).map((row) => ref(row.cardId))];
  await replaceFirstLookingForCards(tx, ORG, edited);
  assert.equal(await countLookingForCards(tx, ORG), 102);
  assert.deepEqual(ids(await readMostWantedRows(tx, ORG)), ["card-91", "card-90"]);
  assert.deepEqual(ids(await readFirstLookingForRows(tx, ORG)), ids(edited));
  await replaceFirstLookingForCards(tx, ORG, []);
  assert.equal(await countLookingForCards(tx, ORG), 42);
});

test("another organization's list is never touched", async () => {
  await addLookingForCards(tx, "org-b", [ref("a"), ref("c")]);
  await replaceMostWantedCards(tx, "org-b", [ref("a")]);
  await replaceMostWantedCards(tx, ORG, [ref("b")]);
  await removeLookingForCards(tx, ORG, [ref("a"), ref("c")]);
  assert.equal(await countLookingForCards(tx, "org-b"), 2);
  assert.deepEqual(ids(await readMostWantedRows(tx, "org-b")), ["a"]);
});
