import {
  OWNER_TRADE_OFFERS_PAGE_LIMIT_MAX,
  PRICE_SOURCE_FIELDS,
  TRADE_OFFER_PENDING_PER_GUEST_MAX,
  cardPriceFor,
  toTradeOfferCardOption,
  tradeOfferCardImageUrl,
  tradeOfferOfferedCash,
  initialTradeOfferPickScanIds,
  splitTradeOfferPickScanIds,
  TRADE_SALES_CHANNEL,
  type PlayingCard,
  type SaleChannel,
  type OrgPricing,
  type PublicTradeOffer,
  type StorageLocationCard,
  type TradeOffer,
  type TradeOfferCash,
  type TradeOfferCounter,
  type TradeOfferCounterTerms,
  type TradeOfferCardOption,
  type CardSetOption,
  type TradeOfferCardNamePage,
  type TradeOfferCardOptionPage,
  type TradeOfferCardPrintingsPage,
  type TradeOfferOfferedCard,
  type TradeOfferQuote,
  type TradeOfferQuoteRequest,
  type TradeOfferRequest,
  type TradeOfferStatus,
  type TradeOfferWantedCard,
  type FulfilmentOrderStatus,
} from "@magic-vault/shared";
import { and, count, desc, eq, gt, inArray, isNull, sql } from "drizzle-orm";
import type { Transaction } from "../db";
import {
  cardSales,
  collectionCards,
  collections,
  fulfilmentOrders,
  shopCatalogs,
  storageLocations,
  tradeOffers,
} from "../db/schema";
import { findPublicCardRowIds } from "./public-card-browse";
import { tradeOfferSourceName, tradeOfferScopeColumns } from "./trade-offer-scopes";
import { deleteSoldCards, soldCardSaleValues } from "./card-sales";
import {
  selectStoredCards,
  selectStoredCardsWithPlacements,
  toStoredCards,
} from "../routes/storage-locations/shared";
import { logActivity } from "./activity-log";
import type { AuditRecorder } from "./interfaces/audit";
import { toPublicTradeOffer, toTradeOfferCounterTerms } from "./guest-trade-offers";
import { loadOrgPricing } from "./price-source";
import { resolveCardSearchForGame } from "./card-search/resolve";
import {
  listCardPrintings,
  searchCardSets,
  searchCards,
  searchCardsByIds,
  searchCatalogCardsGroupedByName,
} from "./card-search/stored-cards";
import type {
  DeclineUnavailableTradeOffersInput,
  TradeOfferRow,
  CreateTradeOfferInput,
  CurrentTradeOfferWantedCards,
  CreateTradeOfferResult,
  OwnerTradeOffersPage,
  PickTradeOfferCardsInput,
  PickTradeOfferCardsResult,
  RemoveTradeOfferWantedCardsInput,
  RespondToTradeOfferInput,
  RespondToTradeOfferResult,
  TradeOfferResponse,
  TradeOfferScope,
} from "./interfaces/trade-offers";
import { notHeldForPickingSql } from "./order-reservations";
import { businessCardSql } from "./inventory-sql";
import { lockOrgCardHolds, notHeldByCardReservationsSql } from "./card-reservation-sql";
import { uuidArraySql } from "./sql-arrays";
import { ownedByGuestSql } from "./guest-keys";
import { isBlockedGuest, loadBlockedGuests } from "./guest-moderation";
import {
  TRADE_OFFER_ANONYMOUS_PENDING_PER_ORG_HOURLY_MAX,
  TRADE_OFFER_CREATE_LOCK_PREFIX,
  TRADE_OFFER_PENDING_PER_ORG_HOURLY_MAX,
  TRADE_OFFER_PENDING_PER_ORG_WINDOW_MS,
} from "./constants/trade-offers";

function scopeTradeOffersSql(scope: TradeOfferScope) {
  switch (scope.kind) {
    case "collection":
      return eq(tradeOffers.collectionId, scope.collectionId);
    case "storage":
      return eq(tradeOffers.storageLocationId, scope.locationId);
    case "catalog":
      return and(eq(tradeOffers.linkKind, "catalog"), eq(tradeOffers.shopCatalogId, scope.catalogId));
  }
}

async function scopedWantedCardSql(
  tx: Transaction,
  scope: TradeOfferScope,
  uniqueScanIds: string[],
) {
  switch (scope.kind) {
    case "collection":
      return eq(collectionCards.collectionId, scope.collectionId);
    case "storage":
      return eq(collectionCards.locationId, scope.locationId);
    case "catalog": {
      const rowIdByScanId = await findPublicCardRowIds(tx, scope.browseScope, uniqueScanIds);
      return inArray(collectionCards.id, rowIdByScanId.size > 0 ? [...rowIdByScanId.values()] : [-1]);
    }
  }
}

async function loadScopedWantedStoredCards(
  tx: Transaction,
  scope: TradeOfferScope,
  uniqueScanIds: string[],
) {
  const rows = await selectStoredCards(tx).where(
    and(
      sql`${collectionCards.guid} = ANY(${uuidArraySql(uniqueScanIds)})`,
      eq(collections.orgId, scope.orgId),
      eq(collections.isDeleted, false),
      await scopedWantedCardSql(tx, scope, uniqueScanIds),
      businessCardSql(),
      notHeldForPickingSql(scope.orgId, sql`${collectionCards.guid}`),
      notHeldByCardReservationsSql(scope.orgId, sql`${collectionCards.id}`),
    ),
  );
  return { rows, stored: await toStoredCards(rows, false) };
}

async function loadWantedCards(
  tx: Transaction,
  scope: TradeOfferScope,
  scanIds: string[],
): Promise<TradeOfferWantedCard[] | null> {
  const uniqueScanIds = [...new Set(scanIds)];
  const { rows, stored } = await loadScopedWantedStoredCards(tx, scope, uniqueScanIds);
  if (rows.length !== uniqueScanIds.length) return null;
  return stored.map((entry, index) => ({
    scanId: entry.scanId,
    gameKey: rows[index].gameKey,
    name: entry.card.name,
    setCode: entry.card.set,
    setName: entry.card.setName,
    collectorNumber: entry.card.collectorNumber,
    imageUrl: tradeOfferCardImageUrl(entry.card),
    condition: entry.condition,
    isFoil: entry.isFoil,
    foilType: entry.foilType,
  }));
}

export async function loadOfferedCards(
  offered: TradeOfferRequest["offered"],
): Promise<TradeOfferOfferedCard[] | null> {
  const groups = new Map<string, TradeOfferRequest["offered"]>();
  for (const entry of offered) {
    const key = `${entry.gameKey}|${entry.lang}`;
    const existingEntries = groups.get(key);
    if (existingEntries) existingEntries.push(entry);
    else groups.set(key, [entry]);
  }
  const cardsByKey = new Map<string, PlayingCard>();
  for (const entries of groups.values()) {
    const resolved = resolveCardSearchForGame(entries[0].gameKey, entries[0].lang);
    if (!resolved) return null;
    const found = await searchCardsByIds(
      resolved,
      entries.map((entry) => entry.cardId),
    );
    for (const [cardId, card] of found) {
      cardsByKey.set(`${entries[0].gameKey}|${entries[0].lang}|${cardId}`, card);
    }
  }
  const result: TradeOfferOfferedCard[] = [];
  for (const entry of offered) {
    const card = cardsByKey.get(`${entry.gameKey}|${entry.lang}|${entry.cardId}`);
    if (!card) return null;
    result.push({
      ...toTradeOfferCardOption(card, entry.gameKey),
      lang: entry.lang,
      quantity: entry.quantity,
      condition: entry.condition,
      isFoil: entry.isFoil,
    });
  }
  return result;
}

export async function createTradeOffer(
  tx: Transaction,
  input: CreateTradeOfferInput,
): Promise<CreateTradeOfferResult> {
  const { scope, request } = input;
  await tx.execute(
    sql`SELECT pg_advisory_xact_lock(hashtext(${`${TRADE_OFFER_CREATE_LOCK_PREFIX}${scope.orgId}`}))`,
  );
  const [pending] = await tx
    .select({ total: count() })
    .from(tradeOffers)
    .where(
      and(
        eq(tradeOffers.orgId, scope.orgId),
        eq(tradeOffers.guestKeyHash, input.guestKeyHash),
        eq(tradeOffers.status, "pending"),
      ),
    );
  if ((pending?.total ?? 0) >= TRADE_OFFER_PENDING_PER_GUEST_MAX) {
    return { status: "guest-limit-reached" };
  }
  const [recentPendingForOrg] = await tx
    .select({
      total: count(),
      anonymous: sql<number>`count(*) FILTER (WHERE ${tradeOffers.guestUserId} IS NULL)`.mapWith(Number),
    })
    .from(tradeOffers)
    .where(
      and(
        eq(tradeOffers.orgId, scope.orgId),
        eq(tradeOffers.status, "pending"),
        gt(
          tradeOffers.createdAt,
          new Date(Date.now() - TRADE_OFFER_PENDING_PER_ORG_WINDOW_MS),
        ),
      ),
    );
  if (
    (recentPendingForOrg?.total ?? 0) >= TRADE_OFFER_PENDING_PER_ORG_HOURLY_MAX
  ) {
    return { status: "guest-limit-reached" };
  }
  if (
    !input.guestUserId &&
    (recentPendingForOrg?.anonymous ?? 0) >= TRADE_OFFER_ANONYMOUS_PENDING_PER_ORG_HOURLY_MAX
  ) {
    return { status: "account-required" };
  }
  const wanted = await loadWantedCards(tx, scope, request.wantedScanIds);
  if (!wanted) return { status: "wanted-not-found" };
  const offered = await loadOfferedCards(request.offered);
  if (!offered) return { status: "offered-not-found" };
  const offeredCash = request.offeredCashAmount
    ? {
        amount: Math.round(request.offeredCashAmount * 100) / 100,
        currency: PRICE_SOURCE_FIELDS[(await loadOrgPricing(tx, scope.orgId)).source].currency,
      }
    : null;
  const [created] = await tx
    .insert(tradeOffers)
    .values({
      orgId: scope.orgId,
      linkKind: scope.kind,
      ...tradeOfferScopeColumns(scope),
      guestName: request.guestName,
      guestContact: request.guestContact,
      guestNote: request.guestNote || null,
      guestKeyHash: input.guestKeyHash,
      guestUserId: input.guestUserId,
      wantedCards: wanted,
      offeredCards: offered,
      offeredCashAmount: offeredCash?.amount ?? null,
      offeredCashCurrency: offeredCash?.currency ?? null,
    })
    .returning({ guid: tradeOffers.guid });
  return {
    status: "created",
    guid: created.guid,
    changed: {
      createdOffer: {
        guestName: request.guestName,
        wantedCount: wanted.length,
        offeredCount: offered.reduce((sum, card) => sum + card.quantity, 0),
        offeredCash,
      },
    },
  };
}

export async function listGuestTradeOffers(
  tx: Transaction,
  scope: TradeOfferScope,
  guestKeyHash: string | null,
  guestUserId: string | null,
): Promise<PublicTradeOffer[]> {
  const ownedByGuest = ownedByGuestSql(tradeOffers, guestKeyHash, guestUserId);
  if (!ownedByGuest) return [];
  const rows = await tx
    .select()
    .from(tradeOffers)
    .where(
      and(
        eq(tradeOffers.orgId, scope.orgId),
        ownedByGuest,
        scopeTradeOffersSql(scope),
      ),
    )
    .orderBy(desc(tradeOffers.createdAt));
  return rows.map(toPublicTradeOffer);
}

export async function loadCurrentWantedCards(
  tx: Transaction,
  orgId: string,
  scanIds: string[],
): Promise<CurrentTradeOfferWantedCards> {
  if (scanIds.length === 0) {
    return { cardsByScanId: new Map(), placementsByScanId: new Map() };
  }
  const rows = await selectStoredCardsWithPlacements(tx).where(
    and(
      sql`${collectionCards.guid} = ANY(${uuidArraySql([...new Set(scanIds)])})`,
      eq(collections.orgId, orgId),
      eq(collectionCards.orgId, orgId),
    ),
  );
  const stored = await toStoredCards(rows, false);
  return {
    cardsByScanId: new Map(stored.map((entry) => [entry.scanId, entry])),
    placementsByScanId: new Map(
      rows.flatMap((row) =>
        row.scanId && !row.collectionIsDeleted
          ? [
              [
                row.scanId,
                {
                  collectionName: row.collectionName,
                  storageLocationGuid: row.storageLocationGuid ?? null,
                  storageLocationName: row.storageLocationName ?? null,
                  storagePosition: row.storageLocationName != null ? row.locationPosition : null,
                  storageBatchSize: row.storageLocationBatchSize ?? null,
                  binNumber: row.storageLocationName == null && row.binEmptiedAt == null ? row.binNumber : null,
                },
              ] as const,
            ]
          : [],
      ),
    ),
  };
}

export async function loadCurrentOfferedCards(
  offered: Pick<TradeOfferOfferedCard, "gameKey" | "lang" | "cardId">[],
): Promise<Map<string, PlayingCard>> {
  const groups = new Map<string, Pick<TradeOfferOfferedCard, "gameKey" | "lang" | "cardId">[]>();
  for (const card of offered) {
    const key = `${card.gameKey}|${card.lang}`;
    const existingEntries = groups.get(key);
    if (existingEntries) existingEntries.push(card);
    else groups.set(key, [card]);
  }
  const result = new Map<string, PlayingCard>();
  const foundByGroup = await Promise.all(
    [...groups.values()].map(async (entries) => {
      const resolved = resolveCardSearchForGame(entries[0].gameKey, entries[0].lang);
      if (!resolved) return null;
      const found = await searchCardsByIds(resolved, [...new Set(entries.map((entry) => entry.cardId))]);
      return { entries, found };
    }),
  );
  for (const group of foundByGroup) {
    if (!group) continue;
    for (const [cardId, card] of group.found) {
      result.set(`${group.entries[0].gameKey}|${group.entries[0].lang}|${cardId}`, card);
    }
  }
  return result;
}

export function storedCardPrice(entry: StorageLocationCard, pricing: OrgPricing): number | null {
  return cardPriceFor(
    entry.card,
    { isFoil: entry.isFoil, foilType: entry.foilType ?? undefined, stamp: entry.stamp ?? undefined },
    pricing.source,
    entry.condition,
    pricing.conditionMultipliers,
  );
}

export function offeredCardPrices(
  offered: Pick<TradeOfferOfferedCard, "gameKey" | "lang" | "cardId" | "quantity" | "condition" | "isFoil">[],
  currentCards: Map<string, PlayingCard>,
  pricing: OrgPricing,
): (number | null)[] {
  return offered.map((card) => {
    const current = currentCards.get(`${card.gameKey}|${card.lang}|${card.cardId}`);
    const unitPrice = current
      ? cardPriceFor(current, card.isFoil, pricing.source, card.condition, pricing.conditionMultipliers)
      : null;
    return unitPrice == null ? null : Math.round(unitPrice * card.quantity * 100) / 100;
  });
}

export function sumPrices(prices: (number | null)[]): number {
  return Math.round(prices.reduce<number>((sum, price) => sum + (price ?? 0), 0) * 100) / 100;
}

function offeredCashInCurrency(offer: PublicTradeOffer, currency: string): number | null {
  const cash = tradeOfferOfferedCash(offer);
  return cash && cash.currency === currency ? cash.amount : null;
}

export function parseOwnerTradeOffersPage(
  requestedLimit: string | undefined,
  requestedOffset: string | undefined,
): OwnerTradeOffersPage | null {
  if (requestedLimit === undefined) return null;
  const limit = Number.parseInt(requestedLimit, 10);
  if (!Number.isInteger(limit) || limit < 1) return null;
  const offset = Number.parseInt(requestedOffset ?? "0", 10);
  return {
    limit: Math.min(limit, OWNER_TRADE_OFFERS_PAGE_LIMIT_MAX),
    offset: Number.isInteger(offset) && offset > 0 ? offset : 0,
  };
}

export async function listOwnerTradeOffers(
  tx: Transaction,
  orgId: string,
  status: TradeOfferStatus | null,
  page: OwnerTradeOffersPage | null = null,
  findsUnavailableCards = false,
): Promise<TradeOffer[]> {
  const orderedRows = tx
    .select({
      offer: tradeOffers,
      collectionName: collections.name,
      locationName: storageLocations.name,
      catalogName: shopCatalogs.name,
      pickGuid: fulfilmentOrders.guid,
      pickStatus: fulfilmentOrders.status,
    })
    .from(tradeOffers)
    .leftJoin(collections, eq(collections.id, tradeOffers.collectionId))
    .leftJoin(storageLocations, eq(storageLocations.id, tradeOffers.storageLocationId))
    .leftJoin(shopCatalogs, eq(shopCatalogs.id, tradeOffers.shopCatalogId))
    .leftJoin(
      fulfilmentOrders,
      and(eq(fulfilmentOrders.id, tradeOffers.fulfilmentOrderId), eq(fulfilmentOrders.isDeleted, false)),
    )
    .where(
      and(
        eq(tradeOffers.orgId, orgId),
        status ? eq(tradeOffers.status, status) : undefined,
      ),
    )
    .orderBy(desc(tradeOffers.createdAt), desc(tradeOffers.id));
  const rows = page
    ? await orderedRows.limit(page.limit).offset(page.offset)
    : await orderedRows;
  const offers = rows.map((row) => ({
    ...row,
    public: toPublicTradeOffer(row.offer),
    counterTerms: row.offer.status === "pending" ? toTradeOfferCounterTerms(row.offer) : null,
  }));
  const pricing = await loadOrgPricing(tx, orgId);
  const blockedGuests = await loadBlockedGuests(tx, orgId);
  const wantedScanIds = offers.flatMap((entry) => [
    ...entry.public.wanted.map((card) => card.scanId),
    ...(entry.counterTerms?.wanted.map((card) => card.scanId) ?? []),
  ]);
  const [{ cardsByScanId: wantedCards, placementsByScanId: wantedPlacements }, offeredCards] =
    await Promise.all([
      loadCurrentWantedCards(tx, orgId, wantedScanIds),
      loadCurrentOfferedCards(
        offers.flatMap((entry) => [...entry.public.offered, ...(entry.counterTerms?.offered ?? [])]),
      ),
    ]);
  const pendingWantedScanIds = findsUnavailableCards
    ? rows.filter((row) => row.offer.status === "pending").flatMap((row) => pendingTradeOfferWantedScanIds(row.offer))
    : [];
  const unavailableScanIds = await findUnavailableWantedScanIds(tx, orgId, pendingWantedScanIds);
  const currency = PRICE_SOURCE_FIELDS[pricing.source].currency;
  const pricesOfWanted = (cards: TradeOfferWantedCard[]) =>
    cards.map((card) => {
      const current = wantedCards.get(card.scanId);
      return current ? storedCardPrice(current, pricing) : (card.priceAtTrade ?? null);
    });
  const cashIn = (cash: TradeOfferCash | null) => (cash && cash.currency === currency ? cash.amount : null);
  const toCounter = (terms: TradeOfferCounterTerms): TradeOfferCounter => {
    const counterWantedPrices = pricesOfWanted(terms.wanted);
    const counterOfferedPrices = offeredCardPrices(terms.offered, offeredCards, pricing);
    return {
      ...terms,
      wantedPrices: counterWantedPrices,
      wantedPlacements: terms.wanted.map((card) => wantedPlacements.get(card.scanId) ?? null),
      offeredPrices: counterOfferedPrices,
      wantedValue: sumPrices([...counterWantedPrices, cashIn(terms.givenCash)]),
      offeredValue: sumPrices([...counterOfferedPrices, cashIn(terms.offeredCash)]),
    };
  };
  return offers.map(({ offer, collectionName, locationName, catalogName, pickGuid, pickStatus, public: publicOffer, counterTerms }) => {
    const wantedPrices = pricesOfWanted(publicOffer.wanted);
    const givenCash =
      offer.givenCashAmount && offer.givenCashCurrency
        ? { amount: offer.givenCashAmount, currency: offer.givenCashCurrency }
        : null;
    const offeredPrices = offeredCardPrices(publicOffer.offered, offeredCards, pricing);
    return {
      ...publicOffer,
      wantedPrices,
      wantedPlacements: publicOffer.wanted.map((card) => wantedPlacements.get(card.scanId) ?? null),
      offeredPrices,
      wantedValue: sumPrices([
        ...wantedPrices,
        givenCash && givenCash.currency === currency ? givenCash.amount : null,
      ]),
      offeredValue: sumPrices([...offeredPrices, offeredCashInCurrency(publicOffer, currency)]),
      givenCash,
      priceSource: pricing.source,
      guestName: offer.guestName,
      guestContact: offer.guestContact,
      guestNote: offer.guestNote,
      isFromAccount: offer.guestUserId !== null,
      isGuestBlocked: offer.linkKind !== "inPerson" && isBlockedGuest(blockedGuests, offer),
      linkKind: offer.linkKind as TradeOffer["linkKind"],
      sourceName: tradeOfferSourceName(offer.linkKind, { collectionName, locationName, catalogName }),
      remainingPickScanIds: offer.remainingPickScanIds ?? null,
      offeredCardsAddedAt: offer.offeredCardsAddedAt?.toISOString() ?? null,
      counter: counterTerms ? toCounter(counterTerms) : null,
      ...(findsUnavailableCards && offer.status === "pending"
        ? {
            unavailableWantedScanIds: pendingTradeOfferWantedScanIds(offer).filter((scanId) =>
              unavailableScanIds.has(scanId),
            ),
          }
        : {}),
      ...(pickGuid && pickStatus
        ? { pick: { guid: pickGuid, status: pickStatus as FulfilmentOrderStatus } }
        : {}),
    };
  });
}

export async function quoteTradeOffer(
  tx: Transaction,
  scope: TradeOfferScope,
  request: TradeOfferQuoteRequest,
): Promise<TradeOfferQuote> {
  const pricing = await loadOrgPricing(tx, scope.orgId);
  const [{ stored }, offeredCards] = await Promise.all([
    loadScopedWantedStoredCards(tx, scope, [...new Set(request.wantedScanIds)]),
    loadCurrentOfferedCards(request.offered),
  ]);
  const storedByScanId = new Map(stored.map((entry) => [entry.scanId, entry]));
  const wantedPrices = request.wantedScanIds.map((scanId) => {
    const entry = storedByScanId.get(scanId);
    return entry ? storedCardPrice(entry, pricing) : null;
  });
  const offeredPrices = offeredCardPrices(request.offered, offeredCards, pricing);
  return {
    priceSource: pricing.source,
    wantedPrices,
    offeredPrices,
    wantedValue: sumPrices(wantedPrices),
    offeredCardsValue: sumPrices(offeredPrices),
  };
}

export async function removeTradeOfferWantedCards(
  tx: Transaction,
  audit: AuditRecorder,
  input: RemoveTradeOfferWantedCardsInput,
): Promise<TradeOfferResponse> {
  if (input.scanIds.length === 0) return { removedCards: [], imageKeys: [] };
  const pricing = await loadOrgPricing(tx, input.orgId);
  const currency = PRICE_SOURCE_FIELDS[pricing.source].currency;
  const { cardsByScanId } = await loadCurrentWantedCards(tx, input.orgId, input.scanIds);
  const tradePriceByScanId = new Map(
    [...cardsByScanId].map(([scanId, card]) => [scanId, storedCardPrice(card, pricing)]),
  );
  const removed = await deleteSoldCards(
    tx,
    input.orgId,
    sql`cc.guid = ANY(${uuidArraySql(input.scanIds)})`,
  );
  if (removed.length === 0) return { removedCards: [], imageKeys: [] };
  const soldAt = new Date();
  await tx.insert(cardSales).values(
    removed.map((card) => ({
      orgId: input.orgId,
      salesChannel: TRADE_SALES_CHANNEL,
      soldThrough: "trade" satisfies SaleChannel,
      ...soldCardSaleValues(card),
      salePrice: tradePriceByScanId.get(card.scan_id) ?? null,
      acquisitionCost: card.acquisition_currency === currency ? card.acquisition_cost : null,
      currency,
      soldByUserId: input.userId,
      soldAt,
    })),
  );
  await logActivity(audit, {
    action: "cards.deleted",
    summary: input.guestName,
    details: { count: removed.length, tradeOfferGuid: input.tradeOfferGuid },
  });
  return {
    removedCards: removed.map((card) => ({ scanId: card.scan_id, collectionGuid: card.collection_guid })),
    imageKeys: removed.flatMap((card) => [card.image_key, card.back_image_key]),
  };
}

export async function findGoneWantedScanIds(
  tx: Transaction,
  orgId: string,
  wantedScanIds: string[],
): Promise<string[]> {
  if (wantedScanIds.length === 0) return [];
  const result = await tx.execute(sql`
    SELECT cc.guid::text AS scan_id
    FROM collection_cards cc
    JOIN collections col ON col.id = cc.collection_id AND col.is_deleted = false
    WHERE cc.org_id = ${orgId}
      AND cc.guid = ANY(${uuidArraySql(wantedScanIds)})
  `);
  const remaining = new Set((result.rows as { scan_id: string }[]).map((row) => row.scan_id));
  return wantedScanIds.filter((scanId) => !remaining.has(scanId));
}

export async function findHeldWantedScanIds(
  tx: Transaction,
  orgId: string,
  wantedScanIds: string[],
): Promise<string[]> {
  if (wantedScanIds.length === 0) return [];
  const result = await tx.execute(sql`
    SELECT cc.guid::text AS scan_id
    FROM collection_cards cc
    WHERE cc.org_id = ${orgId}
      AND cc.guid = ANY(${uuidArraySql(wantedScanIds)})
      AND NOT (
        ${notHeldForPickingSql(orgId, sql`cc.guid`)}
        AND ${notHeldByCardReservationsSql(orgId, sql`cc.id`)}
        AND ${businessCardSql(sql`cc.collection_id`, sql`cc.location_id`)}
      )
  `);
  return (result.rows as { scan_id: string }[]).map((row) => row.scan_id);
}

export function pendingTradeOfferWantedScanIds(
  offer: Pick<TradeOfferRow, "wantedCards" | "counterWantedCards" | "counteredAt">,
): string[] {
  const wanted = offer.counteredAt ? (offer.counterWantedCards ?? offer.wantedCards) : offer.wantedCards;
  return (wanted as TradeOfferWantedCard[]).map((card) => card.scanId);
}

export async function findUnavailableWantedScanIds(
  tx: Transaction,
  orgId: string,
  wantedScanIds: string[],
): Promise<Set<string>> {
  const uniqueScanIds = [...new Set(wantedScanIds)];
  const held = await findHeldWantedScanIds(tx, orgId, uniqueScanIds);
  const gone = await findGoneWantedScanIds(tx, orgId, uniqueScanIds);
  return new Set([...held, ...gone]);
}

export async function declineUnavailableTradeOffers(
  tx: Transaction,
  input: DeclineUnavailableTradeOffersInput,
): Promise<string[]> {
  await lockOrgCardHolds(tx, input.orgId);
  const pendingOffers = await tx
    .select({
      guid: tradeOffers.guid,
      wantedCards: tradeOffers.wantedCards,
      counterWantedCards: tradeOffers.counterWantedCards,
      counteredAt: tradeOffers.counteredAt,
    })
    .from(tradeOffers)
    .where(
      and(
        eq(tradeOffers.orgId, input.orgId),
        inArray(tradeOffers.guid, input.tradeOfferGuids),
        eq(tradeOffers.status, "pending"),
      ),
    )
    .orderBy(tradeOffers.id)
    .for("update");
  const unavailableScanIds = await findUnavailableWantedScanIds(
    tx,
    input.orgId,
    pendingOffers.flatMap(pendingTradeOfferWantedScanIds),
  );
  const declinedGuids = pendingOffers
    .filter((offer) => pendingTradeOfferWantedScanIds(offer).some((scanId) => unavailableScanIds.has(scanId)))
    .map((offer) => offer.guid);
  if (declinedGuids.length === 0) return [];
  await tx
    .update(tradeOffers)
    .set({ status: "declined", respondedAt: new Date(), respondedByUserId: input.userId })
    .where(and(eq(tradeOffers.orgId, input.orgId), inArray(tradeOffers.guid, declinedGuids)));
  return declinedGuids;
}

export async function respondToTradeOffer(
  tx: Transaction,
  audit: AuditRecorder,
  input: RespondToTradeOfferInput,
): Promise<RespondToTradeOfferResult> {
  if (input.status === "accepted") await lockOrgCardHolds(tx, input.orgId);
  const [offer] = await tx
    .select({ wantedCards: tradeOffers.wantedCards, guestName: tradeOffers.guestName })
    .from(tradeOffers)
    .where(
      and(
        eq(tradeOffers.orgId, input.orgId),
        eq(tradeOffers.guid, input.tradeOfferGuid),
        eq(tradeOffers.status, "pending"),
        input.status === "accepted" ? isNull(tradeOffers.counteredAt) : undefined,
      ),
    )
    .for("update");
  if (!offer) return { status: "not-pending" };
  const wantedScanIds = (offer.wantedCards as TradeOfferWantedCard[]).map((card) => card.scanId);
  if (input.status === "accepted") {
    const heldScanIds = await findHeldWantedScanIds(tx, input.orgId, wantedScanIds);
    if (heldScanIds.length > 0) return { status: "cards-held", heldScanIds };
    const goneScanIds = await findGoneWantedScanIds(tx, input.orgId, wantedScanIds);
    if (goneScanIds.length > 0) return { status: "cards-gone", goneScanIds };
  }
  const defersRemovalToPickList = input.status === "accepted" && input.removeWantedCardsWhenPicked;
  await tx
    .update(tradeOffers)
    .set({
      status: input.status,
      respondedAt: new Date(),
      respondedByUserId: input.userId,
      remainingPickScanIds:
        defersRemovalToPickList && !input.createsPick
          ? initialTradeOfferPickScanIds(offer.wantedCards as TradeOfferWantedCard[])
          : null,
    })
    .where(and(eq(tradeOffers.orgId, input.orgId), eq(tradeOffers.guid, input.tradeOfferGuid)));
  if (input.status !== "accepted" || defersRemovalToPickList) {
    return {
      status: "responded",
      response: { removedCards: [], imageKeys: [] },
      pickFor:
        defersRemovalToPickList && input.createsPick
          ? { guestName: offer.guestName, scanIds: [...new Set(wantedScanIds)] }
          : null,
    };
  }
  const response = await removeTradeOfferWantedCards(tx, audit, {
    orgId: input.orgId,
    userId: input.userId,
    tradeOfferGuid: input.tradeOfferGuid,
    guestName: offer.guestName,
    scanIds: wantedScanIds,
  });
  return { status: "responded", response, pickFor: null };
}

export async function pickTradeOfferCards(
  tx: Transaction,
  audit: AuditRecorder,
  input: PickTradeOfferCardsInput,
): Promise<PickTradeOfferCardsResult> {
  const [offer] = await tx
    .select({
      status: tradeOffers.status,
      guestName: tradeOffers.guestName,
      remainingPickScanIds: tradeOffers.remainingPickScanIds,
    })
    .from(tradeOffers)
    .where(and(eq(tradeOffers.orgId, input.orgId), eq(tradeOffers.guid, input.tradeOfferGuid)))
    .for("update");
  if (!offer) return { status: "not-found" };
  if (offer.status !== "accepted" || !offer.remainingPickScanIds?.length) {
    return { status: "nothing-to-pick" };
  }
  const split = splitTradeOfferPickScanIds(offer.remainingPickScanIds, input.pickedScanIds);
  await tx
    .update(tradeOffers)
    .set({ remainingPickScanIds: split.remainingScanIds.length > 0 ? split.remainingScanIds : null })
    .where(and(eq(tradeOffers.orgId, input.orgId), eq(tradeOffers.guid, input.tradeOfferGuid)));
  const response = await removeTradeOfferWantedCards(tx, audit, {
    orgId: input.orgId,
    userId: input.userId,
    tradeOfferGuid: input.tradeOfferGuid,
    guestName: offer.guestName,
    scanIds: split.pickedScanIds,
  });
  return { status: "picked", response, remainingScanIds: split.remainingScanIds };
}

export async function searchTradeOfferCards(
  gameKey: string,
  lang: string,
  query: string,
  offset: number,
  setCode?: string,
): Promise<TradeOfferCardOptionPage | null> {
  const resolved = resolveCardSearchForGame(gameKey, lang);
  if (!resolved) return null;
  const result = await searchCards(resolved, query, offset, setCode);
  if (!result.success || !result.data) return { cards: [], nextOffset: null };
  return {
    cards: result.data.cards.map((card) => toTradeOfferCardOption(card, gameKey)),
    nextOffset: result.data.nextOffset,
  };
}

export async function searchTradeOfferCardSets(
  gameKey: string,
  lang: string,
  query: string,
): Promise<CardSetOption[] | null> {
  const resolved = resolveCardSearchForGame(gameKey, lang);
  if (!resolved) return null;
  return searchCardSets(resolved, query);
}

export async function searchTradeOfferCardNames(
  gameKey: string,
  lang: string,
  query: string,
  offset: number,
  setCode?: string,
): Promise<TradeOfferCardNamePage | null> {
  const resolved = resolveCardSearchForGame(gameKey, lang);
  if (!resolved) return null;
  const result = await searchCatalogCardsGroupedByName(resolved, query, offset, setCode);
  if (!result.success || !result.data) return { results: [], nextOffset: null };
  return {
    results: result.data.results.map((entry) => ({
      option: toTradeOfferCardOption(entry.card, gameKey),
      printingCount: entry.printingCount,
    })),
    nextOffset: result.data.nextOffset,
  };
}

export async function listTradeOfferCardPrintings(
  gameKey: string,
  lang: string,
  cardName: string,
  offset: number,
): Promise<TradeOfferCardPrintingsPage | null> {
  const resolved = resolveCardSearchForGame(gameKey, lang);
  if (!resolved) return null;
  const result = await listCardPrintings(resolved, { cardName, offset });
  if (!result.success || !result.data) return { cards: [], totalCount: 0, nextOffset: null };
  return {
    cards: result.data.cards.map((card) => toTradeOfferCardOption(card, gameKey)),
    totalCount: result.data.totalCount,
    nextOffset: result.data.nextOffset,
  };
}
