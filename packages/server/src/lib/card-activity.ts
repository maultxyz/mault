import {
  CARD_ACTIVITY_EVENTS_MAX,
  STORED_CARD_ACTIVITY_EVENT_TYPES,
  cardActivityPage,
  type CardActivity,
  type CardActivityPageRequest,
  type CardActivityActorKind,
  type CardActivityEvent,
  type CardMarketplaceListings,
  type OrgRole,
  type StoredCardActivityEventType,
} from "@magic-vault/shared";
import { and, desc, eq, inArray } from "drizzle-orm";
import type { Transaction } from "../db";
import {
  cardReservations,
  collectionCards,
  collections,
  devices,
  storageLocations,
} from "../db/schema";
import { getUserDisplayName } from "../middleware/auth";
import { loadBusinessAccess } from "./business-access";
import { loadAuditHistory } from "./audit/audit-log";
import { CARD_AUDIT_ACTION_PREFIX, CARD_SELL_PRICE_CHANGED_ACTION } from "./constants/audit";
import type {
  CardActivityNames,
  CardActivitySources,
  CardPriceChangeActivityRow,
  StoredCardActivityRow,
} from "./interfaces/card-activity";

function isStoredEventType(value: string): value is StoredCardActivityEventType {
  return (STORED_CARD_ACTIVITY_EVENT_TYPES as readonly string[]).includes(value);
}

function jsonRecord(value: unknown): Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};
}

function jsonString(value: unknown): string | null {
  return typeof value === "string" && value.length > 0 ? value : null;
}

function jsonNumber(value: unknown): number | null {
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

function storedTimestamp(value: unknown): Date | null {
  const text = jsonString(value);
  if (!text) return null;
  const date = new Date(/(Z|[+-]\d{2}:?\d{2})$/.test(text) ? text : `${text}Z`);
  return Number.isNaN(date.getTime()) ? null : date;
}

function cardLabel(value: unknown): string | null {
  const card = jsonRecord(value);
  const name = jsonString(card.name);
  if (!name) return jsonString(card.id);
  const printing = [jsonString(card.set)?.toUpperCase(), jsonString(card.number)]
    .filter(Boolean)
    .join(" ");
  return printing ? `${name} (${printing})` : name;
}

function actorKindWithoutUser(storedKind: string): CardActivityActorKind {
  return storedKind === "apiKey" || storedKind === "unknown" ? storedKind : "automatic";
}

function blankEvent(
  id: string,
  type: CardActivityEvent["type"],
  occurredAt: Date,
  actorName: string | null,
  kindWithoutActor: CardActivityActorKind = "automatic",
): CardActivityEvent {
  return {
    id,
    type,
    occurredAt: occurredAt.toISOString(),
    actorKind: actorName ? "user" : kindWithoutActor,
    actorName,
    previousValue: null,
    nextValue: null,
    previousAmount: null,
    nextAmount: null,
    currency: null,
    context: null,
  };
}

function nameOf<Key>(names: Map<Key, string>, key: Key | null): string | null {
  return key === null ? null : (names.get(key) ?? null);
}

function storedEvent(
  row: StoredCardActivityRow,
  names: CardActivityNames,
): CardActivityEvent | null {
  if (!isStoredEventType(row.eventType)) return null;
  const event = blankEvent(
    `event-${row.id}`,
    row.eventType,
    row.createdAt,
    nameOf(names.users, row.userId),
    actorKindWithoutUser(row.actorKind),
  );
  switch (row.eventType) {
    case "receivedInTrade":
      return { ...event, context: jsonString(jsonRecord(row.nextValue).partner) };
    case "cardChanged":
      return { ...event, previousValue: cardLabel(row.previousValue), nextValue: cardLabel(row.nextValue) };
    case "movedCollection":
      return {
        ...event,
        previousValue: nameOf(names.collections, jsonNumber(row.previousValue)),
        nextValue: nameOf(names.collections, jsonNumber(row.nextValue)),
      };
    case "locationChanged":
      return {
        ...event,
        previousValue: nameOf(names.locations, jsonNumber(row.previousValue)),
        nextValue: nameOf(names.locations, jsonNumber(row.nextValue)),
      };
    case "takenFromBin":
    case "rescanned": {
      const binNumber = jsonNumber(row.nextValue);
      return { ...event, nextValue: binNumber === null ? null : String(binNumber) };
    }
    case "costChanged": {
      const previous = jsonRecord(row.previousValue);
      const next = jsonRecord(row.nextValue);
      return {
        ...event,
        previousAmount: jsonNumber(previous.amount),
        nextAmount: jsonNumber(next.amount),
        currency: jsonString(next.currency) ?? jsonString(previous.currency),
      };
    }
    case "readyToListChanged":
      return { ...event, nextValue: row.nextValue === true ? "true" : "false" };
    case "marketplaceListed":
    case "marketplaceDelisted":
      return { ...event, context: jsonString(row.nextValue) };
    case "reviewed":
    case "shareLinkCreated":
    case "shareLinkRevoked":
      return event;
    case "conditionChanged":
    case "finishChanged":
    case "languageChanged":
    case "stampChanged":
      return { ...event, previousValue: jsonString(row.previousValue), nextValue: jsonString(row.nextValue) };
  }
}

function earliestRescan(stored: StoredCardActivityRow[]): Record<string, unknown> | null {
  const rescans = stored
    .filter((row) => row.eventType === "rescanned")
    .sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime());
  return rescans.length > 0 ? jsonRecord(rescans[0].previousValue) : null;
}

function earliestOfType(stored: StoredCardActivityRow[], eventType: string): StoredCardActivityRow | null {
  return (
    stored
      .filter((row) => row.eventType === eventType)
      .sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime())[0] ?? null
  );
}

function addedEvent(sources: CardActivitySources, names: CardActivityNames): CardActivityEvent | null {
  const { card, stored } = sources;
  if (stored.some((row) => row.eventType === "receivedInTrade")) return null;
  const firstScan = earliestRescan(stored);
  const scannedAt = (firstScan && storedTimestamp(firstScan.scannedAt)) ?? card.scannedAt;
  const userId = firstScan ? jsonString(firstScan.userId) : card.scannedByUserId;
  const deviceId = firstScan ? jsonNumber(firstScan.deviceId) : card.scannedByDeviceId;
  const firstMove = earliestOfType(stored, "movedCollection");
  const collectionId = firstMove ? jsonNumber(firstMove.previousValue) : card.collectionId;
  return {
    ...blankEvent("added", "added", scannedAt, nameOf(names.users, userId), "unknown"),
    nextValue: nameOf(names.collections, collectionId),
    context: nameOf(names.devices, deviceId),
  };
}

function listingEventsWithoutHistory(sources: CardActivitySources): CardActivityEvent[] {
  const { card, stored } = sources;
  const events: CardActivityEvent[] = [];
  if (card.readyToListAt && !stored.some((row) => row.eventType === "readyToListChanged")) {
    events.push({ ...blankEvent("ready-to-list", "readyToListChanged", card.readyToListAt, null, "unknown"), nextValue: "true" });
  }
  const listings: CardMarketplaceListings = card.marketplaceListings ?? {};
  for (const [marketplace, listedAt] of Object.entries(listings)) {
    const listedDate = listedAt ? new Date(listedAt) : null;
    const hasHistory = stored.some(
      (row) => row.eventType === "marketplaceListed" && row.nextValue === marketplace,
    );
    if (!listedDate || Number.isNaN(listedDate.getTime()) || hasHistory) continue;
    events.push({
      ...blankEvent(`listed-${marketplace}`, "marketplaceListed", listedDate, null, "unknown"),
      context: marketplace,
    });
  }
  return events;
}

export function buildCardActivityEvents(
  sources: CardActivitySources,
  names: CardActivityNames,
): CardActivityEvent[] {
  const stored = sources.stored
    .filter((row) => sources.canViewCosts || row.eventType !== "costChanged")
    .map((row) => storedEvent(row, names))
    .filter((event): event is CardActivityEvent => event !== null);
  const priceChanges = sources.priceChanges.map((change) => ({
    ...blankEvent(
      `price-${change.id}`,
      "sellPriceChanged",
      change.createdAt,
      nameOf(names.users, change.userId),
      actorKindWithoutUser(change.actorKind),
    ),
    previousAmount: change.previousPrice,
    nextAmount: change.nextPrice,
    currency: change.currency,
    context: change.ruleName,
  }));
  const reservations = sources.reservations.flatMap((reservation) => {
    const reserved = blankEvent(`reservation-${reservation.id}`, "reserved", reservation.createdAt, null, "customer");
    if (!reservation.closedAt) return [reserved];
    const closedType =
      reservation.status === "collected"
        ? "reservationCollected"
        : reservation.status === "released"
          ? "reservationReleased"
          : null;
    return closedType
      ? [
          reserved,
          blankEvent(
            `reservation-${reservation.id}-closed`,
            closedType,
            reservation.closedAt,
            nameOf(names.users, reservation.closedByUserId),
          ),
        ]
      : [reserved];
  });
  const added = addedEvent(sources, names);
  return [
    ...(added ? [added] : []),
    ...stored,
    ...priceChanges,
    ...reservations,
    ...listingEventsWithoutHistory(sources),
  ]
    .sort((a, b) => b.occurredAt.localeCompare(a.occurredAt) || b.id.localeCompare(a.id))
    .slice(0, CARD_ACTIVITY_EVENTS_MAX);
}

function referencedIds(sources: CardActivitySources) {
  const userIds = new Set<string>();
  const collectionIds = new Set<number>([sources.card.collectionId]);
  const locationIds = new Set<number>();
  const deviceIds = new Set<number>();
  const addUser = (userId: unknown) => {
    const id = jsonString(userId);
    if (id) userIds.add(id);
  };
  const addNumber = (target: Set<number>, value: unknown) => {
    const id = jsonNumber(value);
    if (id !== null) target.add(id);
  };
  addUser(sources.card.scannedByUserId);
  addNumber(deviceIds, sources.card.scannedByDeviceId);
  for (const row of sources.stored) {
    addUser(row.userId);
    if (row.eventType === "movedCollection") {
      addNumber(collectionIds, row.previousValue);
      addNumber(collectionIds, row.nextValue);
    } else if (row.eventType === "locationChanged") {
      addNumber(locationIds, row.previousValue);
      addNumber(locationIds, row.nextValue);
    } else if (row.eventType === "rescanned") {
      const previous = jsonRecord(row.previousValue);
      addUser(previous.userId);
      addNumber(deviceIds, previous.deviceId);
    }
  }
  for (const change of sources.priceChanges) addUser(change.userId);
  for (const reservation of sources.reservations) addUser(reservation.closedByUserId);
  return { userIds, collectionIds, locationIds, deviceIds };
}

async function loadCardActivityNames(
  tx: Transaction,
  orgId: string,
  sources: CardActivitySources,
): Promise<CardActivityNames> {
  const ids = referencedIds(sources);
  const collectionRows = await tx
    .select({ id: collections.id, name: collections.name })
    .from(collections)
    .where(and(eq(collections.orgId, orgId), inArray(collections.id, [...ids.collectionIds])));
  const locationRows =
    ids.locationIds.size > 0
      ? await tx
          .select({ id: storageLocations.id, name: storageLocations.name })
          .from(storageLocations)
          .where(and(eq(storageLocations.orgId, orgId), inArray(storageLocations.id, [...ids.locationIds])))
      : [];
  const deviceRows =
    ids.deviceIds.size > 0
      ? await tx
          .select({ id: devices.id, name: devices.name })
          .from(devices)
          .where(and(eq(devices.orgId, orgId), inArray(devices.id, [...ids.deviceIds])))
      : [];
  const users = new Map<string, string>();
  for (const userId of ids.userIds) users.set(userId, await getUserDisplayName(userId));
  return {
    users,
    collections: new Map(collectionRows.map((row) => [row.id, row.name])),
    locations: new Map(locationRows.map((row) => [row.id, row.name])),
    devices: new Map(deviceRows.map((row) => [row.id, row.name])),
  };
}

export async function loadCardActivity(
  tx: Transaction,
  orgId: string,
  orgRole: OrgRole,
  userId: string,
  scanId: string,
  page: CardActivityPageRequest,
): Promise<CardActivity | null> {
  const [card] = await tx
    .select({
      id: collectionCards.id,
      collectionId: collectionCards.collectionId,
      scannedAt: collectionCards.scannedAt,
      scannedByUserId: collectionCards.scannedByUserId,
      scannedByDeviceId: collectionCards.scannedByDeviceId,
      readyToListAt: collectionCards.readyToListAt,
      marketplaceListings: collectionCards.marketplaceListings,
    })
    .from(collectionCards)
    .innerJoin(
      collections,
      and(eq(collections.id, collectionCards.collectionId), eq(collections.isDeleted, false)),
    )
    .where(and(eq(collectionCards.guid, scanId), eq(collectionCards.orgId, orgId)))
    .limit(1);
  if (!card) return null;
  const access = await loadBusinessAccess(tx, orgId, orgRole, userId);
  const showsBusinessHistory = !access.isLocked;
  const auditRows = await loadAuditHistory(tx, {
    orgId,
    entityType: "collectionCard",
    entityId: card.id,
    limit: CARD_ACTIVITY_EVENTS_MAX,
  });
  const stored: StoredCardActivityRow[] = auditRows
    .filter((row) => row.action !== CARD_SELL_PRICE_CHANGED_ACTION)
    .map((row) => ({
      id: row.guid,
      eventType: row.action.slice(CARD_AUDIT_ACTION_PREFIX.length),
      previousValue: row.before,
      nextValue: row.after,
      actorKind: row.actorKind,
      userId: row.actorUserId,
      createdAt: row.createdAt,
    }));
  const priceChanges: CardPriceChangeActivityRow[] = showsBusinessHistory
    ? auditRows
        .filter((row) => row.action === CARD_SELL_PRICE_CHANGED_ACTION)
        .map((row) => {
          const details = jsonRecord(row.details);
          return {
            id: row.guid,
            previousPrice: jsonNumber(jsonRecord(row.before).price),
            nextPrice: jsonNumber(jsonRecord(row.after).price),
            currency: jsonString(details.currency) ?? "",
            ruleName: jsonString(details.ruleName),
            actorKind: row.actorKind,
            userId: row.actorUserId,
            createdAt: row.createdAt,
          };
        })
    : [];
  const reservations = showsBusinessHistory
    ? await tx
        .select({
          id: cardReservations.id,
          status: cardReservations.status,
          createdAt: cardReservations.createdAt,
          closedAt: cardReservations.closedAt,
          closedByUserId: cardReservations.closedByUserId,
        })
        .from(cardReservations)
        .where(and(eq(cardReservations.collectionCardId, card.id), eq(cardReservations.orgId, orgId)))
        .orderBy(desc(cardReservations.createdAt))
        .limit(CARD_ACTIVITY_EVENTS_MAX)
    : [];
  const sources: CardActivitySources = {
    card,
    stored,
    priceChanges,
    reservations,
    canViewCosts: showsBusinessHistory && access.canViewCosts,
  };
  return cardActivityPage(
    buildCardActivityEvents(sources, await loadCardActivityNames(tx, orgId, sources)),
    page,
  );
}
