import type { PGlite } from "@electric-sql/pglite";
import assert from "node:assert/strict";
import { before, beforeEach, test } from "node:test";
import { eq, sql } from "drizzle-orm";
import type { Transaction } from "../src/db";
import * as schema from "../src/db/schema";
import { createAuditRecorder } from "../src/lib/audit/audit-log";
import { runCardReservationBulkAction } from "../src/lib/card-reservation-bulk";
import { reopenCardReservations } from "../src/lib/card-reservation-reopen";
import { deleteSoldCards, soldCardSaleValues } from "../src/lib/card-sales";
import {
  INTAKE_COLLECTION_HAS_OPEN_LOT_MESSAGE,
  INTAKE_TARGET_HAS_NO_GAME_MESSAGE,
  PICK_ALREADY_OPEN_MESSAGE,
  PICK_RESERVATIONS_CLOSED_MESSAGE,
  PICK_SOLD_CARDS_NOT_KEPT_MESSAGE,
  REOPEN_COLLECTION_GONE_MESSAGE,
} from "../src/lib/constants/business";
import { findIntakeLot, retireIntakeCollection } from "../src/lib/intake";
import {
  intakeHasNothingToMove,
  openIntakeTargetFailure,
  pointOpenIntakeAt,
} from "../src/lib/intake-collection-change";
import { loadIntakeReopenPreview, reopenIntake } from "../src/lib/intake-reopen";
import { loadOrderReopenPreview, reopenOrder } from "../src/lib/order-reopen";
import { keepRemovedCards, rememberDetachedCards } from "../src/lib/removed-cards";
import { createSchemaDatabase } from "./fixtures/schema-database";

const ORG = "org-a";
let client: PGlite;
let tx: Transaction;
const audit = () =>
  createAuditRecorder(tx, {
    orgId: ORG,
    actorKind: "user",
    actorUserId: "user-1",
    impersonatedByUserId: null,
    apiKeyGuid: null,
  });

before(async () => {
  ({ client, tx } = await createSchemaDatabase([
    schema.auditLog,
    schema.bulkJobs,
    schema.cardPrices,
    schema.cardReservations,
    schema.cardSales,
    schema.collectionCards,
    schema.collections,
    schema.devices,
    schema.fulfilmentOrders,
    schema.games,
    schema.intakeLots,
    schema.orgSettings,
    schema.shopCatalogs,
    schema.storageLocations,
    schema.tradeOffers,
    schema.unmatchedCards,
    schema.tcgplayerProducts,
    schema.cardmarketProducts,
  ]));
});

beforeEach(async () => {
  await client.exec(`TRUNCATE audit_log, bulk_jobs, card_reservations, card_sales, collection_cards, collections,
    devices, fulfilment_orders, games, intake_lots, storage_locations, trade_offers, unmatched_cards RESTART IDENTITY CASCADE;`);
  await tx.insert(schema.games).values([
    { key: "mtg", name: "Magic", fieldDefinitions: [] },
    { key: "pokemon", name: "Pokemon", fieldDefinitions: [] },
  ] as never);
  await tx.insert(schema.collections).values([
    { name: "Stock", orgId: ORG, gameId: 1, lang: "en" },
    { name: "Other", orgId: ORG, gameId: 1, lang: "en" },
  ]);
  await tx.insert(schema.storageLocations).values({ name: "Box", orgId: ORG } as never);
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
      capturedImageKey: "photo",
      ...values,
    })
    .returning();
  return card;
}

const lineOf = (name: string, scanIds: string[], extra: Record<string, unknown> = {}) => ({
  name,
  quantity: Math.max(scanIds.length, 1),
  allocations: scanIds,
  picked: scanIds,
  ...extra,
});

async function addOrder(values: Record<string, unknown>) {
  const [order] = await tx
    .insert(schema.fulfilmentOrders)
    .values({ name: "Pick", orgId: ORG, closedAt: new Date(), closedByUserId: "user-1", ...values } as never)
    .returning();
  return order;
}

async function sell(orderId: number, scanIds: string[], { keepsCards = true } = {}) {
  const filter = sql`cc.guid = ANY(${`{${scanIds.join(",")}}`}::uuid[])`;
  if (keepsCards) {
    await keepRemovedCards(tx, audit(), { entityType: "fulfilmentOrder", entityId: sql`${String(orderId)}` }, filter);
  }
  const sold = await deleteSoldCards(tx, ORG, filter);
  await tx
    .insert(schema.cardSales)
    .values(sold.map((card) => ({ orgId: ORG, orderId, ...soldCardSaleValues(card), salePrice: 5, currency: "USD" })));
}

const cardByGuid = async (guid: string) =>
  (await tx.select().from(schema.collectionCards).where(eq(schema.collectionCards.guid, guid)))[0];
const orderById = async (id: number) =>
  (await tx.select().from(schema.fulfilmentOrders).where(eq(schema.fulfilmentOrders.id, id)))[0];

test("reopening a completed pick puts the same cards back and removes their sales", async () => {
  const card = await addCard("Bolt", {
    locationId: 1,
    locationPosition: 7,
    isFoil: true,
    foilType: "etched",
    stamp: "promo",
    acquisitionCost: 1.25,
    readyToListAt: new Date("2026-02-01T00:00:00Z"),
  });
  const order = await addOrder({ status: "fulfilled", lines: [lineOf("Bolt", [card.guid!])] });
  await sell(order.id, [card.guid!]);
  assert.equal(await cardByGuid(card.guid!), undefined);
  assert.deepEqual(await loadOrderReopenPreview(tx, ORG, order), {
    returningCardCount: 1,
    isBlockedByMissingCards: false,
  });

  const result = await reopenOrder(tx, audit(), order);
  assert.equal(result.status, "reopened");
  assert.deepEqual(result.status === "reopened" && result.reopened, {
    restoredCardCount: 1,
    removedSaleCount: 1,
    unfilledCardCount: 0,
  });
  const back = await cardByGuid(card.guid!);
  assert.deepEqual({ ...back, updatedAt: null }, { ...card, capturedImageKey: null, updatedAt: null });
  assert.equal((await tx.select().from(schema.cardSales)).length, 0);
  const reopened = await orderById(order.id);
  assert.equal(reopened.status, "open");
  assert.equal(reopened.closedAt, null);
  assert.deepEqual((reopened.lines as { picked: string[] }[])[0].picked, [card.guid]);
});

test("a pick completed again brings back only the cards of its last completion", async () => {
  const bolt = await addCard("Bolt");
  const opt = await addCard("Opt");
  const order = await addOrder({
    status: "fulfilled",
    lines: [lineOf("Bolt", [bolt.guid!]), lineOf("Opt", [opt.guid!])],
  });
  await sell(order.id, [bolt.guid!, opt.guid!]);
  await reopenOrder(tx, audit(), order);
  await tx.delete(schema.collectionCards).where(eq(schema.collectionCards.id, opt.id));
  await tx.update(schema.fulfilmentOrders).set({ status: "fulfilled" }).where(eq(schema.fulfilmentOrders.id, order.id));
  await sell(order.id, [bolt.guid!]);
  const result = await reopenOrder(tx, audit(), await orderById(order.id));
  assert.equal(result.status === "reopened" && result.reopened.restoredCardCount, 1);
  assert.equal(result.status === "reopened" && result.reopened.unfilledCardCount, 1);
  assert.equal(await cardByGuid(opt.guid!), undefined);
});

test("a taken slot gives the card back after the last slot of its location", async () => {
  const card = await addCard("Bolt", { locationId: 1, locationPosition: 3, binNumber: 2 });
  const order = await addOrder({ status: "fulfilled", lines: [lineOf("Bolt", [card.guid!])] });
  await sell(order.id, [card.guid!]);
  await addCard("Newcomer", { locationId: 1, locationPosition: 3 });
  await reopenOrder(tx, audit(), order);
  const back = await cardByGuid(card.guid!);
  assert.equal(back.locationId, 1);
  assert.equal(back.locationPosition, 4);
});

test("a deleted location gives the card back without a location", async () => {
  const card = await addCard("Bolt", { locationId: 1, locationPosition: 3, binNumber: 2 });
  const order = await addOrder({ status: "fulfilled", lines: [lineOf("Bolt", [card.guid!])] });
  await sell(order.id, [card.guid!]);
  await tx.update(schema.storageLocations).set({ isDeleted: true }).where(eq(schema.storageLocations.id, 1));
  await reopenOrder(tx, audit(), order);
  const back = await cardByGuid(card.guid!);
  assert.equal(back.locationId, null);
  assert.equal(back.locationPosition, null);
  assert.notEqual(back.binEmptiedAt, null);
});

test("restored cards are no longer listed on a marketplace", async () => {
  const card = await addCard("Bolt", {
    marketplaceListings: { tcgplayer: "2026-01-01" } as never,
    marketplaceSentPrices: { tcgplayer: 3 } as never,
    readyToListAt: new Date(),
  });
  const order = await addOrder({ status: "fulfilled", lines: [lineOf("Bolt", [card.guid!])] });
  await sell(order.id, [card.guid!]);
  await reopenOrder(tx, audit(), order);
  const back = await cardByGuid(card.guid!);
  assert.deepEqual(back.marketplaceListings, {});
  assert.deepEqual(back.marketplaceSentPrices, {});
  assert.equal(back.readyToListAt, null);
});

test("picks completed before sold cards were kept, open picks and deleted collections are refused unchanged", async () => {
  const card = await addCard("Bolt");
  const old = await addOrder({ status: "fulfilled", lines: [lineOf("Bolt", [card.guid!])] });
  await sell(old.id, [card.guid!], { keepsCards: false });
  assert.deepEqual(await reopenOrder(tx, audit(), old), {
    status: "failed",
    message: PICK_SOLD_CARDS_NOT_KEPT_MESSAGE,
  });
  assert.equal((await orderById(old.id)).status, "fulfilled");
  assert.equal((await tx.select().from(schema.cardSales)).length, 1);

  const open = await addOrder({ status: "open", lines: [] });
  assert.deepEqual(await reopenOrder(tx, audit(), open), { status: "failed", message: PICK_ALREADY_OPEN_MESSAGE });

  const gone = await addCard("Opt", { collectionId: 2 });
  const order = await addOrder({ status: "fulfilled", lines: [lineOf("Opt", [gone.guid!])] });
  await sell(order.id, [gone.guid!]);
  await tx.update(schema.collections).set({ isDeleted: true }).where(eq(schema.collections.id, 2));
  assert.deepEqual(await reopenOrder(tx, audit(), order), {
    status: "failed",
    message: REOPEN_COLLECTION_GONE_MESSAGE,
  });
});

test("a cancelled pick starts unpicked and skips cards another pick took", async () => {
  const taken = await addCard("Bolt");
  const free = await addCard("Bolt");
  await addOrder({ status: "open", lines: [lineOf("Bolt", [taken.guid!])] });
  const order = await addOrder({ status: "cancelled", lines: [lineOf("Bolt", [taken.guid!])] });
  const result = await reopenOrder(tx, audit(), order);
  assert.equal(result.status, "reopened");
  const [line] = (await orderById(order.id)).lines as { allocations: string[]; picked: string[] }[];
  assert.deepEqual(line.allocations, [free.guid]);
  assert.deepEqual(line.picked, []);
});

async function addReservation(collectionCardId: number, values: Record<string, unknown> = {}) {
  const [reservation] = await tx
    .insert(schema.cardReservations)
    .values({
      orgId: ORG,
      shopCatalogId: 1,
      collectionCardId,
      card: { name: "Bolt" },
      guestName: "Ann",
      guestContact: "ann@example.com",
      guestKeyHash: "ann",
      holdDays: 3,
      status: "released",
      closedAt: new Date(),
      ...values,
    } as never)
    .returning();
  return reservation;
}

const reopenRequest = (requestGuid: string) =>
  reopenCardReservations(tx, audit(), {
    orgId: ORG,
    userId: "user-1",
    selection: { kind: "request", requestGuid },
  });
const reservationById = async (id: number) =>
  (await tx.select().from(schema.cardReservations).where(eq(schema.cardReservations.id, id)))[0];

test("a released reservation holds its card again with a fresh hold", async () => {
  const card = await addCard("Bolt");
  const reservation = await addReservation(card.id, { pulledAt: new Date() });
  const result = await reopenRequest(reservation.requestGuid);
  assert.deepEqual(result.status === "reopened" && result.reopened, { reopenedCount: 1, skippedCount: 0 });
  const reopened = await reservationById(reservation.id);
  assert.equal(reopened.status, "ready");
  assert.equal(reopened.pulledAt, null);
  assert.equal(reopened.closedAt, null);
  assert.ok(reopened.holdExpiresAt!.getTime() > Date.now());
});

test("a reopened reservation waits behind whoever holds the card now", async () => {
  const card = await addCard("Bolt");
  const reservation = await addReservation(card.id);
  const holder = await addReservation(card.id, {
    guestKeyHash: "bob",
    status: "ready",
    closedAt: null,
    holdExpiresAt: new Date(Date.now() + 86_400_000),
  });
  await reopenRequest(reservation.requestGuid);
  assert.equal((await reservationById(reservation.id)).status, "waiting");
  assert.equal((await reservationById(holder.id)).status, "ready");
});

test("a collected reservation brings its card back and removes the sale", async () => {
  const card = await addCard("Bolt");
  const pulledAt = new Date("2026-03-01T00:00:00Z");
  const reservation = await addReservation(card.id, { status: "collected", pulledAt });
  const filter = sql`cc.id = ${card.id}`;
  await keepRemovedCards(tx, audit(), { entityType: "cardReservation", entityId: sql`${String(reservation.id)}` }, filter);
  const [sold] = await deleteSoldCards(tx, ORG, filter);
  await tx.insert(schema.cardSales).values({
    orgId: ORG,
    soldThrough: "reservation",
    ...soldCardSaleValues(sold),
    currency: "USD",
  });
  const result = await reopenRequest(reservation.requestGuid);
  assert.equal(result.status, "reopened");
  assert.equal((await cardByGuid(card.guid!)).id, card.id);
  assert.equal((await tx.select().from(schema.cardSales)).length, 0);
  const reopened = await reservationById(reservation.id);
  assert.equal(reopened.status, "ready");
  assert.deepEqual(reopened.pulledAt, pulledAt);
});

test("a reservation can't be reopened while its card is on an open pick or gone", async () => {
  const card = await addCard("Bolt");
  await addOrder({ status: "open", lines: [lineOf("Bolt", [card.guid!])] });
  const onPick = await addReservation(card.id);
  assert.equal((await reopenRequest(onPick.requestGuid)).status, "cards-unavailable");
  const gone = await addReservation(9999, { status: "unavailable" });
  assert.equal((await reopenRequest(gone.requestGuid)).status, "cards-unavailable");
});

const bulkReservations = (action: "release" | "reopen", requestGuids: string[]) =>
  runCardReservationBulkAction(tx, audit(), { action, orgId: ORG, userId: "user-1", requestGuids });
const OPEN_HOLD = { status: "ready", closedAt: null, holdExpiresAt: new Date(Date.now() + 86_400_000) };

test("a bulk action changes the requests it can and leaves the rest, one organization at a time", async () => {
  const first = await addReservation((await addCard("Bolt")).id, OPEN_HOLD);
  const second = await addReservation((await addCard("Growth")).id, OPEN_HOLD);
  const closed = await addReservation((await addCard("Ritual")).id);
  const elsewhere = await addReservation((await addCard("Recall")).id, { ...OPEN_HOLD, orgId: "org-b" });
  const requestGuids = [first, second, closed, elsewhere].map(({ requestGuid }) => requestGuid);

  assert.equal((await bulkReservations("release", requestGuids)).updatedCount, 2);
  assert.equal((await reservationById(first.id)).status, "released");
  assert.equal((await reservationById(elsewhere.id)).status, "ready");

  assert.equal((await bulkReservations("reopen", requestGuids)).updatedCount, 3);
  assert.equal((await reservationById(closed.id)).status, "ready");
});

test("reopening a reservation pick takes its held cards back, never other copies", async () => {
  const card = await addCard("Bolt");
  await addCard("Bolt");
  const reservation = await addReservation(card.id, {
    status: "ready",
    closedAt: null,
    pulledAt: new Date(),
    guestAlert: "readyForPickup",
    holdExpiresAt: new Date(Date.now() + 86_400_000),
  });
  const order = await addOrder({
    status: "cancelled",
    lines: [lineOf("Bolt", [card.guid!], { orderRef: "Ann" })],
  });
  await reopenOrder(tx, audit(), order);
  const [line] = (await orderById(order.id)).lines as { allocations: string[] }[];
  assert.deepEqual(line.allocations, [card.guid]);
  const linked = await reservationById(reservation.id);
  assert.equal(linked.fulfilmentOrderId, order.id);
  assert.equal(linked.pulledAt, null);
  assert.equal(linked.guestAlert, "held");
});

test("a pick whose reservations are all closed is refused", async () => {
  const card = await addCard("Bolt");
  const order = await addOrder({ status: "fulfilled", lines: [lineOf("Bolt", [card.guid!], { orderRef: "Ann" })] });
  await addReservation(card.id, { status: "collected", fulfilmentOrderId: order.id });
  assert.deepEqual(await reopenOrder(tx, audit(), order), {
    status: "failed",
    message: PICK_RESERVATIONS_CLOSED_MESSAGE,
  });
});

async function addLot(values: Record<string, unknown> = {}) {
  const [lot] = await tx
    .insert(schema.intakeLots)
    .values({ orgId: ORG, collectionId: 1, customerName: "Ann", status: "cancelled", closedAt: new Date(), ...values } as never)
    .returning();
  return lot;
}
const lotRow = async (guid: string | null) => (await findIntakeLot(tx, ORG, guid!))!;

test("reopening an intake brings back the cards and collection its cancellation removed", async () => {
  const lot = await addLot({ collectionId: 2, ownsCollection: true });
  const card = await addCard("Bolt", { collectionId: 2, intakeLotId: lot.id, intakeOffer: 2.5 });
  const filter = sql`cc.intake_lot_id = ${lot.id}`;
  await keepRemovedCards(tx, audit(), { entityType: "intakeLot", entityId: sql`${String(lot.id)}` }, filter);
  await tx.delete(schema.collectionCards).where(eq(schema.collectionCards.intakeLotId, lot.id));
  await retireIntakeCollection(tx, ORG, 2);
  const row = await lotRow(lot.guid);
  assert.equal(row.collectionDeleted, true);
  assert.deepEqual(await loadIntakeReopenPreview(tx, ORG, row), { returningCardCount: 1 });
  const result = await reopenIntake(tx, audit(), row);
  assert.equal(result.status === "reopened" && result.restoredCardCount, 1);
  const reopened = await lotRow(lot.guid);
  assert.equal(reopened.status, "open");
  assert.equal(reopened.collectionDeleted, false);
  const back = await cardByGuid(card.guid!);
  assert.equal(back.intakeLotId, lot.id);
  assert.equal(back.intakeOffer, 2.5);
});

test("reopening an intake takes back only the kept cards that are still free", async () => {
  const lot = await addLot();
  const kept = await addCard("Bolt");
  const picked = await addCard("Opt");
  const moved = await addCard("Shock");
  const unrelated = await addCard("Growth");
  await rememberDetachedCards(audit(), { entityType: "intakeLot", entityId: lot.id }, [kept.id, picked.id, moved.id]);
  await addOrder({ status: "open", lines: [lineOf("Opt", [picked.guid!])] });
  await tx.update(schema.collectionCards).set({ collectionId: 2 }).where(eq(schema.collectionCards.id, moved.id));
  const row = await lotRow(lot.guid);
  assert.deepEqual(await loadIntakeReopenPreview(tx, ORG, row), { returningCardCount: 1 });
  await reopenIntake(tx, audit(), row);
  assert.equal((await cardByGuid(kept.guid!)).intakeLotId, lot.id);
  for (const card of [picked, moved, unrelated]) {
    assert.equal((await cardByGuid(card.guid!)).intakeLotId, null);
  }
});

test("an intake stays cancelled while its collection has another open intake", async () => {
  const lot = await addLot();
  await addLot({ status: "open", closedAt: null });
  assert.deepEqual(await reopenIntake(tx, audit(), await lotRow(lot.guid)), {
    status: "failed",
    message: INTAKE_COLLECTION_HAS_OPEN_LOT_MESSAGE,
  });
});

test("an open intake can point at another collection, which takes over scanning", async () => {
  await tx.update(schema.collections).set({ isActive: true }).where(eq(schema.collections.id, 1));
  const lot = await addLot({ status: "open", closedAt: null });
  const row = await lotRow(lot.guid);
  assert.equal(await intakeHasNothingToMove(tx, row), true);
  await addCard("Bolt", { intakeLotId: lot.id });
  assert.equal(await intakeHasNothingToMove(tx, row), false);
  assert.equal(await openIntakeTargetFailure(tx, row, { id: 2, sortsByGame: false }), null);
  assert.equal(
    await openIntakeTargetFailure(tx, row, { id: 2, sortsByGame: true }),
    INTAKE_TARGET_HAS_NO_GAME_MESSAGE,
  );
  const [target] = await tx.select().from(schema.collections).where(eq(schema.collections.id, 2));
  await pointOpenIntakeAt(tx, ORG, row, { id: 2, guid: target.guid!, isNew: false });
  assert.equal((await lotRow(lot.guid)).collectionName, "Other");
  const active = await tx.select().from(schema.collections).where(eq(schema.collections.isActive, true));
  assert.deepEqual(active.map((collection) => collection.id), [2]);
  await addLot({ status: "open", closedAt: null });
  assert.equal(
    await openIntakeTargetFailure(tx, row, { id: 1, sortsByGame: false }),
    INTAKE_COLLECTION_HAS_OPEN_LOT_MESSAGE,
  );
});
