import type { PGlite } from "@electric-sql/pglite";
import { markAllReadyToList, undoAllReadyToList } from "@magic-vault/shared";
import assert from "node:assert/strict";
import { before, beforeEach, test } from "node:test";
import type { Transaction } from "../src/db";
import * as schema from "../src/db/schema";
import type { AuditRecorder } from "../src/lib/interfaces/audit";
import { markStockReadyToList, undoStockReadyToList } from "../src/lib/ready-to-list";
import { createSchemaDatabase } from "./fixtures/schema-database";

const ORG = "org-a";
const MARKED_AT = new Date("2026-03-01T10:20:30.456Z");
const audit = { record: () => {}, recordMany: () => {} } as unknown as AuditRecorder;
let client: PGlite;
let tx: Transaction;

before(async () => {
  ({ client, tx } = await createSchemaDatabase([
    schema.collectionCards,
    schema.collections,
    schema.intakeLots,
    schema.orgSettings,
    schema.storageLocations,
  ]));
});

beforeEach(async () => {
  await client.exec(
    "TRUNCATE collection_cards, collections, intake_lots, org_settings, storage_locations RESTART IDENTITY CASCADE;",
  );
  await tx.insert(schema.collections).values([
    { name: "Stock", orgId: ORG, lang: "en" },
    { name: "Binder", orgId: ORG, lang: "en" },
    { name: "Mine", orgId: ORG, lang: "en", isPrivate: true },
    { name: "Elsewhere", orgId: "org-b", lang: "en" },
  ]);
});

async function addCard(name: string, values: Partial<typeof schema.collectionCards.$inferInsert> = {}) {
  await tx.insert(schema.collectionCards).values({
    collectionId: 1,
    cardId: name,
    card: { id: name, name },
    scannedAt: new Date("2026-01-02T03:04:05.678Z"),
    orgId: ORG,
    ...values,
  });
}

async function readyCards(): Promise<string[]> {
  const rows = await tx.select().from(schema.collectionCards).orderBy(schema.collectionCards.id);
  return rows.filter((row) => row.readyToListAt !== null).map((row) => row.cardId!);
}

const mark = (scope = {}, batchSize?: number) => markStockReadyToList(tx, audit, ORG, scope, MARKED_AT, batchSize);

test("marking all covers unlisted shop stock and leaves out cards awaiting review", async () => {
  await addCard("Bolt");
  await addCard("Binder card", { collectionId: 2 });
  await addCard("Listed", { marketplaceListings: { tcgplayer: "2026-02-01T00:00:00.000Z" } });
  await addCard("Unsure", { lowConfidenceMatch: true });
  await addCard("Checked", { lowConfidenceMatch: true, isReviewed: true });
  await addCard("Private", { collectionId: 3 });
  await addCard("Other org", { collectionId: 4, orgId: "org-b" });
  const marked = await mark();
  assert.equal(marked.changedCardCount, 3);
  assert.equal(marked.skippedForReviewCardCount, 1);
  assert.equal(marked.remainingCardCount, 0);
  assert.equal(marked.changedCollectionGuids.length, 2);
  assert.deepEqual(await readyCards(), ["Bolt", "Binder card", "Checked"]);
});

test("a collection scope marks only that collection", async () => {
  const [, binder] = await tx.select().from(schema.collections).orderBy(schema.collections.id);
  await addCard("Bolt");
  await addCard("Binder card", { collectionId: 2 });
  await mark({ collectionGuid: binder!.guid! });
  assert.deepEqual(await readyCards(), ["Binder card"]);
});

test("undo clears only the cards that mark set and that aren't listed yet", async () => {
  await addCard("Marked before", { readyToListAt: new Date("2026-02-01T00:00:00.000Z") });
  await addCard("Bolt");
  await addCard("Sold online");
  await mark();
  await client.exec(
    "UPDATE collection_cards SET marketplace_listings = '{\"manapool\":\"2026-03-02T00:00:00.000Z\"}' WHERE card_id = 'Sold online'",
  );
  const undone = await undoStockReadyToList(tx, audit, ORG, MARKED_AT);
  assert.equal(undone.changedCardCount, 1);
  assert.deepEqual(await readyCards(), ["Marked before", "Sold online"]);
});

test("large stock is marked and undone batch by batch under one time", async () => {
  for (const name of ["a", "b", "c", "d", "e"]) await addCard(name);
  const sentTimes: (string | undefined)[] = [];
  const marked = await markAllReadyToList({}, ({ markedAt, ...scope }) => {
    sentTimes.push(markedAt);
    return markStockReadyToList(tx, audit, ORG, scope, markedAt ? new Date(markedAt) : MARKED_AT, 2);
  });
  assert.equal(marked.markedCardCount, 5);
  assert.deepEqual(sentTimes, [undefined, MARKED_AT.toISOString(), MARKED_AT.toISOString()]);
  const undone = await undoAllReadyToList(marked.markedAt, ({ markedAt }) =>
    undoStockReadyToList(tx, audit, ORG, new Date(markedAt), 2),
  );
  assert.equal(undone.unmarkedCardCount, 5);
  assert.deepEqual(await readyCards(), []);
});
