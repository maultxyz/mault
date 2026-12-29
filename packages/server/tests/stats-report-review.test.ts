import type { PGlite } from "@electric-sql/pglite";
import assert from "node:assert/strict";
import { before, beforeEach, test } from "node:test";
import { DEFAULT_ORG_PRICING } from "@magic-vault/shared";
import type { Transaction } from "../src/db";
import * as schema from "../src/db/schema";
import { loadStatsReportSnapshot } from "../src/lib/stats-report";
import { createSchemaDatabase } from "./fixtures/schema-database";

const ORG = "org-a";
const DAY = "2026-12-29";

let client: PGlite;
let tx: Transaction;

before(async () => {
  ({ client, tx } = await createSchemaDatabase([
    schema.cardPrices,
    schema.collectionCards,
    schema.collections,
    schema.games,
    schema.intakeLots,
  ]));
});

beforeEach(async () => {
  await client.exec(`TRUNCATE collection_cards, collections, games, intake_lots RESTART IDENTITY CASCADE;`);
  await tx.insert(schema.games).values({ key: "mtg", name: "Magic", fieldDefinitions: [] } as never);
  await tx.insert(schema.collections).values({ name: "Stock", orgId: ORG, gameId: 1, lang: "en" });
});

async function addCard(name: string, values: Partial<typeof schema.collectionCards.$inferInsert> = {}) {
  await tx.insert(schema.collectionCards).values({
    collectionId: 1,
    cardId: name,
    card: { id: name, name, lang: "en", set: "lea", setName: "Alpha", collectorNumber: "1" },
    scannedAt: new Date("2026-12-28T10:00:00.000Z"),
    orgId: ORG,
    ...values,
  });
}

test("stats report: a reviewed uncertain match no longer counts as needing review", async () => {
  await addCard("open", { lowConfidenceMatch: true });
  await addCard("alternatives", { alternativeMatches: [{ cardId: "other" }] });
  await addCard("confirmed", { lowConfidenceMatch: true, isReviewed: true });
  await addCard("accepted", { alternativeMatches: [{ cardId: "other" }], isReviewed: true });
  await addCard("corrected", { lowConfidenceMatch: true, isCorrected: true });
  await addCard("certain");

  const snapshot = await loadStatsReportSnapshot(tx, ORG, null, DEFAULT_ORG_PRICING, DAY);

  assert.equal(snapshot.totals.needsReviewCount, 2);
  assert.equal(snapshot.collections[0].needsReviewCount, 2);
});
