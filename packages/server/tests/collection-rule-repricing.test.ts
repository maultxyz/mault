import type { PGlite } from "@electric-sql/pglite";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { before, beforeEach, test } from "node:test";
import { eq } from "drizzle-orm";
import type { Transaction } from "../src/db";
import * as schema from "../src/db/schema";
import { loadRepriceCardIds } from "../src/lib/reprice";
import { createSchemaDatabase } from "./fixtures/schema-database";

const ORG = "org-a";
let client: PGlite;
let tx: Transaction;
let guids: string[];

before(async () => {
  ({ client, tx } = await createSchemaDatabase([
    schema.collectionCards,
    schema.collections,
    schema.games,
    schema.intakeLots,
    schema.orgSettings,
    schema.storageLocations,
  ]));
  await client.exec(
    await readFile(new URL("../../../drizzle/0318_collection_rule_repricing.sql", import.meta.url), "utf8"),
  );
});

beforeEach(async () => {
  await client.exec(
    "TRUNCATE collection_cards, collections, games, intake_lots, org_settings, storage_locations RESTART IDENTITY CASCADE;",
  );
  await tx.insert(schema.games).values({ key: "mtg", name: "Magic", fieldDefinitions: [] } as never);
  const rows = await tx
    .insert(schema.collections)
    .values(["Stock", "Showcase", "Bulk"].map((name) => ({ name, orgId: ORG, gameId: 1, lang: "en" })))
    .returning({ guid: schema.collections.guid });
  guids = rows.map((row) => row.guid!);
  await tx.insert(schema.collectionCards).values({
    orgId: ORG,
    collectionId: 1,
    cardId: "bolt",
    scannedAt: new Date(),
    card: { id: "bolt", name: "Bolt", lang: "en" },
    rulePricedAt: new Date(),
  } as never);
});

async function saveRule(collectionGuids: string[], isEnabled = true) {
  await tx.insert(schema.orgSettings).values({
    orgId: ORG,
    sellConfig: { rules: [{ isEnabled, match: { collectionGuids } }, { isEnabled: true, match: {} }] },
  } as never);
}

async function isStillPricedAfterMoveTo(collectionId: number): Promise<boolean> {
  await tx.update(schema.collectionCards).set({ collectionId }).where(eq(schema.collectionCards.id, 1));
  const [row] = await tx
    .select({ rulePricedAt: schema.collectionCards.rulePricedAt })
    .from(schema.collectionCards);
  return row.rulePricedAt != null;
}

test("moving a card into a collection a rule names prices it again", async () => {
  await saveRule([guids[1]]);
  assert.equal(await isStillPricedAfterMoveTo(1), true);
  assert.equal(await isStillPricedAfterMoveTo(2), false);
});

test("moving a card out of a collection a rule names prices it again", async () => {
  await saveRule([guids[0]]);
  assert.equal(await isStillPricedAfterMoveTo(3), false);
});

test("moves that no enabled collection rule covers keep the price", async () => {
  assert.equal(await isStillPricedAfterMoveTo(2), true);
  await saveRule([guids[1]], false);
  assert.equal(await isStillPricedAfterMoveTo(1), true);
  assert.equal(await isStillPricedAfterMoveTo(2), true);
});

test("repricing one collection leaves out every other card", async () => {
  assert.deepEqual(await loadRepriceCardIds(tx, ORG, { collectionGuid: guids[0] }), [1]);
  assert.deepEqual(await loadRepriceCardIds(tx, ORG, { collectionGuid: guids[1] }), []);
  assert.deepEqual(await loadRepriceCardIds(tx, "org-b", { collectionGuid: guids[0] }), []);
});
