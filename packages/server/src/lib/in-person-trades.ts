import {
  PRICE_SOURCE_FIELDS,
  cardPriceFor,
  pickedCardLanguage,
  toTradeOfferCardOption,
  tradeOfferCardImageUrl,
  type InPersonTradeQuoteRequest,
  type InPersonTradeRequest,
  type PlayingCard,
  type PlayingCardWithDistance,
  type TradeOfferOfferedCard,
  type TradeOfferQuote,
  type TradeOfferWantedCard,
} from "@magic-vault/shared";
import { randomUUID } from "node:crypto";
import { and, eq, sql } from "drizzle-orm";
import type { Transaction } from "../db";
import { collectionCards, collections, games, tradeOffers } from "../db/schema";
import { selectStoredCards, toStoredCards } from "../routes/storage-locations/shared";
import { logActivity } from "./activity-log";
import { recordCardsReceivedInTrade } from "./audit/card-changes";
import type { AuditRecorder } from "./interfaces/audit";
import { findLanguagePrintings, languagePrintingKey } from "./card-search/language-printing";
import { resolveCardSearchForGame } from "./card-search/resolve";
import { searchCardsByIds } from "./card-search/stored-cards";
import { findOpenIntakeLotId } from "./intake";
import type {
  InPersonTradeCollection,
  InsertReceivedTradeCardsInput,
  ReceivedTradeCard,
  RecordInPersonTradeInput,
  RecordInPersonTradeResult,
} from "./interfaces/in-person-trades";
import { businessCardSql, inventoryCardSql } from "./inventory-sql";
import { notHeldForPickingSql } from "./order-reservations";
import { lockOrgCardHolds, notHeldByCardReservationsSql } from "./card-reservation-sql";
import { loadOrgPricing } from "./price-source";
import { toSavedCardSnapshots } from "./saved-cards";
import { uuidArraySql } from "./sql-arrays";
import {
  removeTradeOfferWantedCards,
  storedCardPrice,
  sumPrices,
} from "./trade-offers";

export async function loadGivenStoredCards(tx: Transaction, orgId: string, scanIds: string[]) {
  const uniqueScanIds = [...new Set(scanIds)];
  const rows = await selectStoredCards(tx).where(
    and(
      sql`${collectionCards.guid} = ANY(${uuidArraySql(uniqueScanIds)})`,
      eq(collectionCards.orgId, orgId),
      eq(collections.orgId, orgId),
      eq(collections.isDeleted, false),
      inventoryCardSql(),
      businessCardSql(),
      notHeldForPickingSql(orgId, sql`${collectionCards.guid}`),
      notHeldByCardReservationsSql(orgId, sql`${collectionCards.id}`),
    ),
  );
  return { rows, stored: await toStoredCards(rows, false), uniqueScanIds };
}

export async function findReceiveCollection(
  tx: Transaction,
  orgId: string,
  collectionGuid: string | undefined,
): Promise<InPersonTradeCollection | null> {
  if (!collectionGuid) return null;
  const [collection] = await tx
    .select({
      id: collections.id,
      guid: collections.guid,
      lang: collections.lang,
      gameKey: games.key,
    })
    .from(collections)
    .innerJoin(games, eq(games.id, collections.gameId))
    .where(
      and(
        eq(collections.guid, collectionGuid),
        eq(collections.orgId, orgId),
        eq(collections.isDeleted, false),
      ),
    )
    .limit(1);
  return collection ?? null;
}

function catalogLanguageOf(collection: InPersonTradeCollection, card: ReceivedTradeCard): string {
  return card.lang ?? collection.lang;
}

export function receivedTradeCardKey(
  collection: InPersonTradeCollection,
  card: ReceivedTradeCard,
): string {
  return `${catalogLanguageOf(collection, card)}|${card.cardId}|${card.language ?? ""}`;
}

export async function loadReceivedCatalogCards(
  tx: Transaction,
  collection: InPersonTradeCollection | null,
  received: ReceivedTradeCard[],
): Promise<Map<string, PlayingCard>> {
  const cardsByKey = new Map<string, PlayingCard>();
  if (!collection || received.length === 0) return cardsByKey;
  const catalogLanguages = [...new Set(received.map((card) => catalogLanguageOf(collection, card)))];
  for (const catalogLanguage of catalogLanguages) {
    const resolved = resolveCardSearchForGame(collection.gameKey, catalogLanguage);
    if (!resolved) continue;
    const inLanguage = received.filter((card) => catalogLanguageOf(collection, card) === catalogLanguage);
    const cards = await searchCardsByIds(resolved, [...new Set(inLanguage.map((card) => card.cardId))]);
    const printings = await findLanguagePrintings(
      tx,
      collection.gameKey,
      catalogLanguage,
      inLanguage.flatMap((card) =>
        card.language ? [{ cardId: card.cardId, language: card.language }] : [],
      ),
    );
    for (const card of inLanguage) {
      const catalogCard = cards.get(card.cardId);
      if (!catalogCard) continue;
      const printing = card.language
        ? printings.get(languagePrintingKey({ cardId: card.cardId, language: card.language }))
        : undefined;
      cardsByKey.set(receivedTradeCardKey(collection, card), printing ?? {
        ...catalogCard,
        lang: catalogCard.lang ?? catalogLanguage,
      });
    }
  }
  return cardsByKey;
}

export function withReceivedCardLanguagesAllowed<T extends InPersonTradeQuoteRequest>(
  request: T,
  allowsLanguages: boolean,
): T {
  if (allowsLanguages) return request;
  return {
    ...request,
    received: request.received.map((card) => ({ ...card, language: undefined })),
  };
}

export async function quoteInPersonTrade(
  tx: Transaction,
  orgId: string,
  request: InPersonTradeQuoteRequest,
): Promise<TradeOfferQuote> {
  const pricing = await loadOrgPricing(tx, orgId);
  const collection = await findReceiveCollection(tx, orgId, request.receiveCollectionGuid);
  const { stored } = await loadGivenStoredCards(tx, orgId, request.givenScanIds);
  const catalogCards = await loadReceivedCatalogCards(tx, collection, request.received);
  const storedByScanId = new Map(stored.map((entry) => [entry.scanId, entry]));
  const wantedPrices = request.givenScanIds.map((scanId) => {
    const entry = storedByScanId.get(scanId);
    return entry ? storedCardPrice(entry, pricing) : null;
  });
  const offeredPrices = request.received.map((card) => {
    const catalogCard = collection
      ? catalogCards.get(receivedTradeCardKey(collection, card))
      : undefined;
    if (!catalogCard) return null;
    const unitPrice = cardPriceFor(
      catalogCard,
      card.isFoil,
      pricing.source,
      card.condition,
      pricing.conditionMultipliers,
    );
    return unitPrice == null ? null : Math.round(unitPrice * card.quantity * 100) / 100;
  });
  return {
    priceSource: pricing.source,
    wantedPrices,
    offeredPrices,
    wantedValue: sumPrices(wantedPrices),
    offeredCardsValue: sumPrices(offeredPrices),
  };
}

export async function insertReceivedTradeCards(
  tx: Transaction,
  audit: AuditRecorder,
  input: InsertReceivedTradeCardsInput,
): Promise<number> {
  const { orgId, userId, collection, received, catalogCards, partnerName, receivedAt, pricing } =
    input;
  const currency = PRICE_SOURCE_FIELDS[pricing.source].currency;
  const addedScanIds: string[] = [];
  const intakeLotId = await findOpenIntakeLotId(tx, collection.id);
  const rows = [];
  for (const card of received) {
    const catalogCard = catalogCards.get(receivedTradeCardKey(collection, card))!;
    const added: PlayingCardWithDistance = { ...catalogCard, distance: 0, confidence: 1 };
    const saved = await toSavedCardSnapshots(
      { gameKey: collection.gameKey, lang: collection.lang },
      added,
      null,
    );
    const tradeValue = cardPriceFor(
      catalogCard,
      { isFoil: card.isFoil },
      pricing.source,
      card.condition,
      pricing.conditionMultipliers,
    );
    for (let copy = 0; copy < card.quantity; copy += 1) {
      const scanId = randomUUID();
      addedScanIds.push(scanId);
      rows.push({
        guid: scanId,
        collectionId: collection.id,
        cardId: added.id,
        card: saved.card,
        scannedAt: receivedAt,
        isFoil: card.isFoil,
        condition: card.condition,
        language: card.language ?? pickedCardLanguage(added),
        isReviewed: true,
        scannedByUserId: userId,
        intakeLotId,
        orgId,
        acquisitionCost: tradeValue === null ? null : Math.round(tradeValue * 100) / 100,
        acquisitionCurrency: tradeValue === null ? null : currency,
        acquiredAt: tradeValue === null ? null : receivedAt,
      });
    }
  }
  const insertedCards = await tx
    .insert(collectionCards)
    .values(rows)
    .returning({ id: collectionCards.id });
  await recordCardsReceivedInTrade(
    audit,
    insertedCards.map((card) => card.id),
    partnerName,
    receivedAt,
  );
  await tx
    .update(collections)
    .set({ updatedAt: receivedAt })
    .where(eq(collections.id, collection.id));
  return addedScanIds.length;
}

export async function recordInPersonTrade(
  tx: Transaction,
  audit: AuditRecorder,
  input: RecordInPersonTradeInput,
): Promise<RecordInPersonTradeResult> {
  const { orgId, userId, request } = input;
  const pricing = await loadOrgPricing(tx, orgId);
  const currency = PRICE_SOURCE_FIELDS[pricing.source].currency;
  const collection = await findReceiveCollection(tx, orgId, request.receiveCollectionGuid);
  if (request.received.length > 0 && !collection) return { status: "collection-not-found" };

  if (request.givenScanIds.length > 0) await lockOrgCardHolds(tx, orgId);
  const given = await loadGivenStoredCards(tx, orgId, request.givenScanIds);
  if (given.rows.length !== given.uniqueScanIds.length) return { status: "given-not-found" };
  const givenCards: TradeOfferWantedCard[] = given.stored.map((entry, index) => ({
    scanId: entry.scanId,
    gameKey: given.rows[index].gameKey,
    name: entry.card.name,
    setCode: entry.card.set,
    setName: entry.card.setName,
    collectorNumber: entry.card.collectorNumber,
    imageUrl: tradeOfferCardImageUrl(entry.card),
    condition: entry.condition,
    isFoil: entry.isFoil,
    foilType: entry.foilType,
    priceAtTrade: storedCardPrice(entry, pricing),
  }));

  const catalogCards = await loadReceivedCatalogCards(tx, collection, request.received);
  const receivedCards: TradeOfferOfferedCard[] = [];
  for (const card of request.received) {
    const catalogCard = collection
      ? catalogCards.get(receivedTradeCardKey(collection, card))
      : undefined;
    if (!catalogCard || !collection) return { status: "received-not-found" };
    receivedCards.push({
      ...toTradeOfferCardOption(catalogCard, collection.gameKey),
      lang: catalogCard.lang ?? collection.lang,
      quantity: card.quantity,
      condition: card.condition,
      isFoil: card.isFoil,
    });
  }

  const cashAmount = request.cashAmount ? Math.round(request.cashAmount * 100) / 100 : null;
  const receivesCash = cashAmount != null && request.cashDirection === "received";
  const givesCash = cashAmount != null && request.cashDirection === "given";
  const respondedAt = new Date();
  const [created] = await tx
    .insert(tradeOffers)
    .values({
      orgId,
      linkKind: "inPerson",
      collectionId: collection?.id ?? null,
      storageLocationId: null,
      guestName: request.partnerName,
      guestContact: request.partnerContact,
      guestNote: request.note || null,
      guestKeyHash: "",
      guestUserId: null,
      wantedCards: givenCards,
      offeredCards: receivedCards,
      offeredCashAmount: receivesCash ? cashAmount : null,
      offeredCashCurrency: receivesCash ? currency : null,
      givenCashAmount: givesCash ? cashAmount : null,
      givenCashCurrency: givesCash ? currency : null,
      status: "accepted",
      respondedAt,
      respondedByUserId: userId,
    })
    .returning({ guid: tradeOffers.guid });

  const removal = await removeTradeOfferWantedCards(tx, audit, {
    orgId,
    userId,
    tradeOfferGuid: created.guid,
    guestName: request.partnerName,
    scanIds: givenCards.map((card) => card.scanId),
  });

  const addedCount =
    collection && request.received.length > 0
      ? await insertReceivedTradeCards(tx, audit, {
          orgId,
          userId,
          collection,
          received: request.received,
          catalogCards,
          partnerName: request.partnerName || null,
          receivedAt: respondedAt,
          pricing,
        })
      : 0;

  await logActivity(audit, {
    action: "trade.recorded",
    summary: request.partnerName || null,
    details: {
      tradeOfferGuid: created.guid,
      givenCount: givenCards.length,
      receivedCount: addedCount,
    },
  });

  return {
    status: "recorded",
    guid: created.guid,
    removal,
    receiveCollectionGuid: collection?.guid ?? null,
    addedCount: addedCount,
  };
}
