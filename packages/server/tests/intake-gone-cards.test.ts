import type { PGlite } from "@electric-sql/pglite";
import { intakeReceiptLines, intakeReference, intakeReferenceSearch } from "@magic-vault/shared";
import assert from "node:assert/strict";
import { before, beforeEach, test } from "node:test";
import { eq, sql } from "drizzle-orm";
import type { Transaction } from "../src/db";
import * as schema from "../src/db/schema";
import { createAuditRecorder } from "../src/lib/audit/audit-log";
import { deleteSoldCards, soldCardSaleValues } from "../src/lib/card-sales";
import {
  countIntakeGoneCards,
  loadIntakeGoneCards,
  unrecordedIntakeCardCount,
} from "../src/lib/intake-gone-cards";
import { keepCardsLeavingIntakes, keepRemovedCards, markRemovedCardsRestored } from "../src/lib/removed-cards";
import { createSchemaDatabase } from "./fixtures/schema-database";

const ORG = "org-a";
const ALL_MONEY = { canViewCosts: true, canViewSales: true };
let client: PGlite;
let tx: Transaction;
const audit = (orgId = ORG) =>
  createAuditRecorder(tx, {
    orgId,
    actorKind: "user",
    actorUserId: "user-1",
    impersonatedByUserId: null,
    apiKeyGuid: null,
  });

before(async () => {
  ({ client, tx } = await createSchemaDatabase([
    schema.auditLog,
    schema.cardImageVectors,
    schema.cardSales,
    schema.collectionCards,
    schema.collections,
    schema.devices,
    schema.fulfilmentOrders,
    schema.games,
    schema.intakeLots,
    schema.storageLocations,
  ]));
});

beforeEach(async () => {
  await client.exec(
    "TRUNCATE audit_log, card_sales, collection_cards, collections, fulfilment_orders, games, intake_lots RESTART IDENTITY CASCADE;",
  );
  await tx.insert(schema.games).values({ key: "mtg", name: "Magic", fieldDefinitions: [] } as never);
  await tx.insert(schema.collections).values([
    { name: "Stock", orgId: ORG, gameId: 1, lang: "en" },
    { name: "Binder", orgId: ORG, gameId: 1, lang: "en" },
  ]);
  await tx.insert(schema.intakeLots).values([
    { collectionId: 1, customerName: "Ann", orgId: ORG, status: "accepted", cardCount: 4 },
    { collectionId: 2, customerName: "Bob", orgId: ORG, status: "open" },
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
      intakeLotId: 1,
      acquisitionCost: 1.5,
      acquisitionCurrency: "USD",
      ...values,
    })
    .returning();
  return card;
}

async function removeCard(id: number, orgId = ORG) {
  await keepCardsLeavingIntakes(tx, audit(orgId), sql`cc.id = ${id}`);
  await tx.delete(schema.collectionCards).where(eq(schema.collectionCards.id, id));
}

test("an intake still lists sold, removed and deleted-collection cards", async () => {
  const sold = await addCard("Bolt", { isFoil: true });
  const removed = await addCard("Opt", { language: "de" });
  await addCard("Shock", { collectionId: 2 });
  const [order] = await tx
    .insert(schema.fulfilmentOrders)
    .values({ name: "Pick", orgId: ORG, status: "fulfilled", lines: [] } as never)
    .returning();
  const [soldRow] = await deleteSoldCards(tx, ORG, sql`cc.id = ${sold.id}`);
  await tx.insert(schema.cardSales).values({
    orgId: ORG,
    orderId: order.id,
    ...soldCardSaleValues(soldRow),
    salePrice: 5,
    acquisitionCost: 1.5,
    currency: "USD",
  });
  await removeCard(removed.id);
  await tx
    .update(schema.collections)
    .set({ isDeleted: true, deletedAt: new Date("2026-01-05T00:00:00Z") })
    .where(eq(schema.collections.id, 2));

  assert.equal(await countIntakeGoneCards(tx, ORG, 1), 3);
  const cards = await loadIntakeGoneCards(tx, ORG, 1, ALL_MONEY);
  const byName = new Map(cards.map((card) => [card.cardName, card]));
  const bolt = byName.get("Bolt")!;
  assert.deepEqual(
    [bolt.reason, bolt.salePrice, bolt.acquisitionCost, bolt.soldThrough, bolt.orderGuid, bolt.isFoil],
    ["sold", 5, 1.5, "pick", order.guid, true],
  );
  const opt = byName.get("Opt")!;
  assert.deepEqual(
    [opt.reason, opt.setCode, opt.collectorNumber, opt.language, opt.gameKey, opt.acquisitionCost, opt.salePrice],
    ["removed", "lea", "1", "de", "mtg", 1.5, null],
  );
  assert.equal(byName.get("Shock")!.reason, "collectionDeleted");

  const paged = await loadIntakeGoneCards(tx, ORG, 1, ALL_MONEY, { limit: 2, offset: 2 });
  assert.deepEqual(paged.map((card) => card.key), [cards[2].key]);
  const hidden = await loadIntakeGoneCards(tx, ORG, 1, { canViewCosts: false, canViewSales: false });
  assert.ok(hidden.every((card) => card.acquisitionCost === null && card.salePrice === null));
  assert.deepEqual(await loadIntakeGoneCards(tx, "org-b", 1, ALL_MONEY), []);
});

test("cards taken out of an open intake or by another organization are not recorded", async () => {
  await removeCard((await addCard("Opt", { collectionId: 2, intakeLotId: 2 })).id);
  await removeCard((await addCard("Loose", { intakeLotId: null })).id);
  await removeCard((await addCard("Bolt")).id, "org-b");
  assert.equal((await tx.select().from(schema.auditLog)).length, 0);
});

test("cards of a cancelled intake are listed until it is reopened", async () => {
  const card = await addCard("Opt", { collectionId: 2, intakeLotId: 2 });
  await keepRemovedCards(tx, audit(), { entityType: "intakeLot", entityId: sql`'2'` }, sql`cc.id = ${card.id}`);
  await tx.delete(schema.collectionCards).where(eq(schema.collectionCards.id, card.id));
  assert.equal(await countIntakeGoneCards(tx, ORG, 2), 1);
  await markRemovedCardsRestored(audit(), { entityType: "intakeLot", entityIds: [2] });
  assert.equal(await countIntakeGoneCards(tx, ORG, 2), 0);
});

test("cards that left before they were recorded are only counted", () => {
  assert.equal(unrecordedIntakeCardCount({ status: "accepted", cardCount: 10 }, 4, 3), 3);
  assert.equal(unrecordedIntakeCardCount({ status: "accepted", cardCount: 2 }, 4, 0), 0);
  assert.equal(unrecordedIntakeCardCount({ status: "open", cardCount: 10 }, 0, 0), 0);
  assert.equal(unrecordedIntakeCardCount({ status: "accepted", cardCount: null }, 0, 0), 0);
});

test("a receipt reference finds its intake however it is typed", () => {
  const guid = "1a2b3c4d-0000-4000-8000-000000000000";
  assert.equal(intakeReference(guid), "1A2B3C4D");
  for (const typed of ["1A2B3C4D", "1a2b3c4d", "Ref. 1A2B3C4D", " ref 1a2b3c4d ", "#1a2b3c4d"]) {
    assert.equal(intakeReferenceSearch(typed), "1a2b3c4d");
  }
  assert.equal(intakeReferenceSearch("Ann"), null);
  assert.equal(intakeReferenceSearch("1a"), null);
  assert.deepEqual(intakeReceiptLines({ cards: [] }), []);
});
