import { conditionActivityValue, type StoredCardActivityEventType } from "@magic-vault/shared";
import { inArray } from "drizzle-orm";
import type { Transaction } from "../../db";
import { collectionCards } from "../../db/schema";
import { CARD_AUDIT_ACTION_PREFIX } from "../constants/audit";
import { dataSectionIsOn } from "../data-sections";
import type {
  AuditEntry,
  AuditRecorder,
  CardAuditChain,
  CardAuditScope,
  CardAuditSnapshot,
} from "../interfaces/audit";

const cardAuditColumns = {
  id: collectionCards.id,
  orgId: collectionCards.orgId,
  cardId: collectionCards.cardId,
  cardName: collectionCards.cardName,
  cardSet: collectionCards.cardSet,
  cardCollectorNumber: collectionCards.cardCollectorNumber,
  condition: collectionCards.condition,
  cardmarketCondition: collectionCards.cardmarketCondition,
  isFoil: collectionCards.isFoil,
  foilType: collectionCards.foilType,
  language: collectionCards.language,
  stamp: collectionCards.stamp,
  collectionId: collectionCards.collectionId,
  locationId: collectionCards.locationId,
  binNumber: collectionCards.binNumber,
  binEmptiedAt: collectionCards.binEmptiedAt,
  scannedAt: collectionCards.scannedAt,
  scannedByUserId: collectionCards.scannedByUserId,
  scannedByDeviceId: collectionCards.scannedByDeviceId,
  isReviewed: collectionCards.isReviewed,
  acquisitionCost: collectionCards.acquisitionCost,
  acquisitionCurrency: collectionCards.acquisitionCurrency,
  readyToListAt: collectionCards.readyToListAt,
  marketplaceListings: collectionCards.marketplaceListings,
};

export async function loadCardAuditSnapshots(
  tx: Transaction,
  scope: CardAuditScope,
): Promise<CardAuditSnapshot[]> {
  if (Array.isArray(scope) && scope.length === 0) return [];
  const rows = await tx
    .select(cardAuditColumns)
    .from(collectionCards)
    .where(Array.isArray(scope) ? inArray(collectionCards.id, scope) : scope.where);
  return rows.map((row) => ({
    ...row,
    marketplaceListings: (row.marketplaceListings ?? {}) as Record<string, string>,
  }));
}

function finishOf(card: CardAuditSnapshot): string | null {
  return card.isFoil ? (card.foilType ?? "foil") : null;
}

function printingOf(card: CardAuditSnapshot) {
  return {
    id: card.cardId,
    name: card.cardName,
    set: card.cardSet,
    number: card.cardCollectorNumber,
  };
}

function sameTime(a: Date | null, b: Date | null): boolean {
  return (a?.getTime() ?? null) === (b?.getTime() ?? null);
}

function cardEntry(
  card: CardAuditSnapshot,
  type: StoredCardActivityEventType,
  before: unknown,
  after: unknown,
): AuditEntry {
  return {
    entityType: "collectionCard",
    entityId: card.id,
    action: `${CARD_AUDIT_ACTION_PREFIX}${type}`,
    before,
    after,
  };
}

function changesOfCard(before: CardAuditSnapshot, after: CardAuditSnapshot): AuditEntry[] {
  const entries: AuditEntry[] = [];
  const add = (type: StoredCardActivityEventType, previous: unknown, next: unknown) =>
    entries.push(cardEntry(after, type, previous, next));
  const cardChanged = before.cardId !== after.cardId;
  if (cardChanged) add("cardChanged", printingOf(before), printingOf(after));
  const conditionBefore = conditionActivityValue(before);
  const conditionAfter = conditionActivityValue(after);
  if (conditionBefore !== conditionAfter) add("conditionChanged", conditionBefore, conditionAfter);
  if (finishOf(before) !== finishOf(after)) add("finishChanged", finishOf(before), finishOf(after));
  if (before.language !== after.language) add("languageChanged", before.language, after.language);
  if (before.stamp !== after.stamp) add("stampChanged", before.stamp, after.stamp);
  if (before.collectionId !== after.collectionId) {
    add("movedCollection", before.collectionId, after.collectionId);
  }
  if (before.locationId !== after.locationId) add("locationChanged", before.locationId, after.locationId);
  const rescanned = !sameTime(before.scannedAt, after.scannedAt);
  if (
    before.binEmptiedAt === null &&
    after.binEmptiedAt !== null &&
    before.locationId === null &&
    after.locationId === null &&
    !rescanned
  ) {
    add("takenFromBin", null, after.binNumber);
  }
  if (rescanned) {
    add(
      "rescanned",
      {
        scannedAt: before.scannedAt.toISOString(),
        userId: before.scannedByUserId,
        deviceId: before.scannedByDeviceId,
      },
      after.binNumber,
    );
  }
  if (!before.isReviewed && after.isReviewed && !cardChanged) add("reviewed", null, null);
  if (
    before.acquisitionCost !== after.acquisitionCost ||
    before.acquisitionCurrency !== after.acquisitionCurrency
  ) {
    add(
      "costChanged",
      { amount: before.acquisitionCost, currency: before.acquisitionCurrency },
      { amount: after.acquisitionCost, currency: after.acquisitionCurrency },
    );
  }
  if ((before.readyToListAt === null) !== (after.readyToListAt === null)) {
    add("readyToListChanged", before.readyToListAt !== null, after.readyToListAt !== null);
  }
  for (const marketplace of Object.keys(after.marketplaceListings)) {
    if (!(marketplace in before.marketplaceListings)) add("marketplaceListed", null, marketplace);
  }
  for (const marketplace of Object.keys(before.marketplaceListings)) {
    if (!(marketplace in after.marketplaceListings)) add("marketplaceDelisted", null, marketplace);
  }
  return entries;
}

export function cardChangeEntries(
  before: CardAuditSnapshot[],
  after: CardAuditSnapshot[],
): AuditEntry[] {
  const afterById = new Map(after.map((card) => [card.id, card]));
  return before.flatMap((card) => {
    const next = afterById.get(card.id);
    return next ? changesOfCard(card, next) : [];
  });
}

export async function withCardAudit<T>(
  tx: Transaction,
  audit: AuditRecorder | null,
  scope: CardAuditScope,
  mutate: () => Promise<T>,
  sameRowsAsPreviousWrite: CardAuditChain | null = null,
): Promise<T> {
  if (!audit || !dataSectionIsOn("changeHistory")) return mutate();
  const before =
    sameRowsAsPreviousWrite?.snapshots ?? (await loadCardAuditSnapshots(tx, scope));
  const result = await mutate();
  if (before.length > 0) {
    const after = await loadCardAuditSnapshots(
      tx,
      before.map((card) => card.id),
    );
    if (sameRowsAsPreviousWrite) sameRowsAsPreviousWrite.snapshots = after;
    await audit.recordMany(cardChangeEntries(before, after));
  }
  return result;
}

export async function recordCardsReceivedInTrade(
  audit: AuditRecorder,
  collectionCardIds: number[],
  partnerName: string | null,
  receivedAt: Date,
): Promise<void> {
  await audit.recordMany(
    collectionCardIds.map((collectionCardId) => ({
      entityType: "collectionCard",
      entityId: collectionCardId,
      action: `${CARD_AUDIT_ACTION_PREFIX}receivedInTrade`,
      after: { partner: partnerName },
      occurredAt: receivedAt,
    })),
  );
}
