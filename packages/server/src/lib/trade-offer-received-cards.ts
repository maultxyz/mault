import type { TradeOfferOfferedCard } from "@magic-vault/shared";
import { and, eq, isNull, ne } from "drizzle-orm";
import type { Transaction } from "../db";
import { tradeOffers } from "../db/schema";
import {
  findReceiveCollection,
  insertReceivedTradeCards,
  loadReceivedCatalogCards,
  receivedTradeCardKey,
} from "./in-person-trades";
import type { AuditRecorder } from "./interfaces/audit";
import type {
  AddTradeOfferOfferedCardsInput,
  AddTradeOfferOfferedCardsResult,
} from "./interfaces/trade-offer-received-cards";
import { loadOrgPricing } from "./price-source";

export async function addTradeOfferOfferedCards(
  tx: Transaction,
  audit: AuditRecorder,
  input: AddTradeOfferOfferedCardsInput,
): Promise<AddTradeOfferOfferedCardsResult> {
  const { orgId, userId, tradeOfferGuid, collectionGuid } = input;
  const collection = await findReceiveCollection(tx, orgId, collectionGuid);
  if (!collection) return { status: "collection-not-found" };
  const openOffer = and(
    eq(tradeOffers.guid, tradeOfferGuid),
    eq(tradeOffers.orgId, orgId),
    eq(tradeOffers.status, "accepted"),
    ne(tradeOffers.linkKind, "inPerson"),
    isNull(tradeOffers.offeredCardsAddedAt),
  );
  const [offer] = await tx
    .select({ offeredCards: tradeOffers.offeredCards, guestName: tradeOffers.guestName })
    .from(tradeOffers)
    .where(openOffer)
    .limit(1);
  if (!offer) return { status: "unavailable" };
  const matching = (offer.offeredCards as TradeOfferOfferedCard[])
    .filter((card) => card.gameKey === collection.gameKey)
    .map((card) => ({
      cardId: card.cardId,
      lang: card.lang,
      quantity: card.quantity,
      condition: card.condition,
      isFoil: card.isFoil,
    }));
  const catalogCards = await loadReceivedCatalogCards(tx, collection, matching);
  const received = matching.filter((card) =>
    catalogCards.has(receivedTradeCardKey(collection, card)),
  );
  if (received.length === 0) return { status: "wrong-game" };
  const receivedAt = new Date();
  const claimed = await tx
    .update(tradeOffers)
    .set({ offeredCardsAddedAt: receivedAt })
    .where(openOffer)
    .returning({ id: tradeOffers.id });
  if (claimed.length === 0) return { status: "unavailable" };
  const addedCount = await insertReceivedTradeCards(tx, audit, {
    orgId,
    userId,
    collection,
    received,
    catalogCards,
    partnerName: offer.guestName || null,
    receivedAt,
    pricing: await loadOrgPricing(tx, orgId),
  });
  return { status: "added", addedCount, collectionGuid };
}
