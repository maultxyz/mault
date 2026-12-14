import {
  PRICE_SOURCE_FIELDS,
  initialTradeOfferPickScanIds,
  tradeOfferCardImageUrl,
  type TradeOfferCounterRequest,
  type TradeOfferQuote,
  type TradeOfferQuoteRequest,
  type TradeOfferWantedCard,
} from "@magic-vault/shared";
import { and, eq, isNotNull, isNull, ne } from "drizzle-orm";
import type { Transaction } from "../db";
import { tradeOffers } from "../db/schema";
import { userAuditRecorder } from "./audit/audit-log";
import { lockOrgCardHolds } from "./card-reservation-sql";
import { loadGivenStoredCards } from "./in-person-trades";
import type {
  AnswerTradeOfferCounterInput,
  AnswerTradeOfferCounterResult,
  CreateTradeOfferCounterInput,
  CreateTradeOfferCounterResult,
} from "./interfaces/trade-offer-counters";
import { loadOrgPricing } from "./price-source";
import { createTradeOfferPick } from "./trade-offer-picks";
import {
  findGoneWantedScanIds,
  findHeldWantedScanIds,
  loadCurrentOfferedCards,
  loadOfferedCards,
  offeredCardPrices,
  removeTradeOfferWantedCards,
  storedCardPrice,
  sumPrices,
} from "./trade-offers";

const roundCash = (amount: number) => Math.round(amount * 100) / 100;

async function loadCounterWantedCards(
  tx: Transaction,
  orgId: string,
  scanIds: string[],
): Promise<TradeOfferWantedCard[] | null> {
  const { rows, stored, uniqueScanIds } = await loadGivenStoredCards(tx, orgId, scanIds);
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

export async function quoteTradeOfferCounter(
  tx: Transaction,
  orgId: string,
  request: TradeOfferQuoteRequest,
): Promise<TradeOfferQuote> {
  const pricing = await loadOrgPricing(tx, orgId);
  const [{ stored }, offeredCards] = await Promise.all([
    loadGivenStoredCards(tx, orgId, request.wantedScanIds),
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

export async function createTradeOfferCounter(
  tx: Transaction,
  input: CreateTradeOfferCounterInput,
): Promise<CreateTradeOfferCounterResult> {
  const request: TradeOfferCounterRequest = input.request;
  const [offer] = await tx
    .select({ id: tradeOffers.id })
    .from(tradeOffers)
    .where(
      and(
        eq(tradeOffers.orgId, input.orgId),
        eq(tradeOffers.guid, input.tradeOfferGuid),
        eq(tradeOffers.status, "pending"),
        isNull(tradeOffers.counteredAt),
        isNotNull(tradeOffers.guestUserId),
        ne(tradeOffers.linkKind, "inPerson"),
      ),
    )
    .for("update");
  if (!offer) return { status: "not-counterable" };
  const wanted = await loadCounterWantedCards(tx, input.orgId, request.wantedScanIds);
  if (!wanted) return { status: "wanted-not-found" };
  const offered = await loadOfferedCards(request.offered);
  if (!offered) return { status: "offered-not-found" };
  const currency = PRICE_SOURCE_FIELDS[(await loadOrgPricing(tx, input.orgId)).source].currency;
  const counteredAt = new Date();
  await tx
    .update(tradeOffers)
    .set({
      counterWantedCards: wanted,
      counterOfferedCards: offered,
      counterOfferedCashAmount: request.offeredCashAmount ? roundCash(request.offeredCashAmount) : null,
      counterOfferedCashCurrency: request.offeredCashAmount ? currency : null,
      counterGivenCashAmount: request.givenCashAmount ? roundCash(request.givenCashAmount) : null,
      counterGivenCashCurrency: request.givenCashAmount ? currency : null,
      counterNote: request.note?.trim() || null,
      counterRemovesWantedCardsWhenPicked: input.removeWantedCardsWhenPicked,
      counterCreatesPick: input.createsPick,
      counterPickName: request.pickName?.trim() || null,
      counteredAt,
      counteredByUserId: input.userId,
    })
    .where(eq(tradeOffers.id, offer.id));
  return { status: "countered", counteredAt: counteredAt.toISOString() };
}

async function findCounteredOffer(tx: Transaction, input: AnswerTradeOfferCounterInput) {
  const [offer] = await tx
    .select()
    .from(tradeOffers)
    .where(
      and(
        eq(tradeOffers.guid, input.tradeOfferGuid),
        eq(tradeOffers.guestUserId, input.guestUserId),
        eq(tradeOffers.status, "pending"),
        isNotNull(tradeOffers.counteredAt),
        isNotNull(tradeOffers.counteredByUserId),
      ),
    )
    .for("update");
  return offer ?? null;
}

export async function declineTradeOfferCounter(
  tx: Transaction,
  input: AnswerTradeOfferCounterInput,
): Promise<AnswerTradeOfferCounterResult> {
  const offer = await findCounteredOffer(tx, input);
  if (!offer) return { status: "not-found" };
  const now = new Date();
  await tx
    .update(tradeOffers)
    .set({ status: "declined", respondedAt: now, statusMessagedAt: now, declineAlertSeenAt: now })
    .where(eq(tradeOffers.id, offer.id));
  return {
    status: "answered",
    orgId: offer.orgId,
    response: { removedCards: [], imageKeys: [] },
    pickGuid: null,
  };
}

export async function acceptTradeOfferCounter(
  tx: Transaction,
  input: AnswerTradeOfferCounterInput,
): Promise<AnswerTradeOfferCounterResult> {
  const offer = await findCounteredOffer(tx, input);
  if (!offer?.counteredByUserId) return { status: "not-found" };
  const orgId = offer.orgId;
  const ownerUserId = offer.counteredByUserId;
  await lockOrgCardHolds(tx, orgId);
  const wanted = (offer.counterWantedCards ?? []) as TradeOfferWantedCard[];
  const wantedScanIds = wanted.map((card) => card.scanId);
  if ((await findHeldWantedScanIds(tx, orgId, wantedScanIds)).length > 0) return { status: "cards-unavailable" };
  if ((await findGoneWantedScanIds(tx, orgId, wantedScanIds)).length > 0) return { status: "cards-unavailable" };
  const defersRemoval = offer.counterRemovesWantedCardsWhenPicked && wanted.length > 0;
  const createsPick = defersRemoval && offer.counterCreatesPick;
  const now = new Date();
  await tx
    .update(tradeOffers)
    .set({
      wantedCards: wanted,
      offeredCards: offer.counterOfferedCards ?? [],
      offeredCashAmount: offer.counterOfferedCashAmount,
      offeredCashCurrency: offer.counterOfferedCashCurrency,
      givenCashAmount: offer.counterGivenCashAmount,
      givenCashCurrency: offer.counterGivenCashCurrency,
      status: "accepted",
      respondedAt: now,
      respondedByUserId: ownerUserId,
      statusMessagedAt: now,
      remainingPickScanIds: defersRemoval && !createsPick ? initialTradeOfferPickScanIds(wanted) : null,
    })
    .where(eq(tradeOffers.id, offer.id));
  const audit = userAuditRecorder(tx, orgId, ownerUserId);
  if (createsPick) {
    const pickGuid = await createTradeOfferPick(tx, audit, {
      orgId,
      userId: ownerUserId,
      tradeOfferGuid: offer.guid,
      guestName: offer.guestName,
      scanIds: [...new Set(wantedScanIds)],
      pickName: offer.counterPickName ?? undefined,
    });
    return { status: "answered", orgId, response: { removedCards: [], imageKeys: [] }, pickGuid };
  }
  if (defersRemoval) {
    return { status: "answered", orgId, response: { removedCards: [], imageKeys: [] }, pickGuid: null };
  }
  const response = await removeTradeOfferWantedCards(tx, audit, {
    orgId,
    userId: ownerUserId,
    tradeOfferGuid: offer.guid,
    guestName: offer.guestName,
    scanIds: wantedScanIds,
  });
  return { status: "answered", orgId, response, pickGuid: null };
}
