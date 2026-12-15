import {
  OUTGOING_TRADE_OFFERS_LIST_MAX,
  type OutgoingTradeOffer,
  type PublicTradeOffer,
  type TradeOfferCash,
  type TradeOfferCounterTerms,
  type TradeOfferLinkKind,
  type TradeOfferOfferedCard,
  type TradeOfferStatus,
  type TradeOfferWantedCard,
} from "@magic-vault/shared";
import { and, desc, eq, inArray, isNull, type SQL } from "drizzle-orm";
import type { Transaction } from "../db";
import { collections, shopCatalogs, storageLocations, tradeOffers } from "../db/schema";
import { tradeOfferSourceName } from "./trade-offer-scopes";
import type { ClaimGuestTradeOffersInput, TradeOfferRow } from "./interfaces/trade-offers";

export function toPublicTradeOffer(row: TradeOfferRow): PublicTradeOffer {
  return {
    guid: row.guid,
    status: row.status as TradeOfferStatus,
    wanted: row.wantedCards as TradeOfferWantedCard[],
    offered: row.offeredCards as TradeOfferOfferedCard[],
    offeredCash:
      row.offeredCashAmount != null && row.offeredCashCurrency
        ? { amount: row.offeredCashAmount, currency: row.offeredCashCurrency }
        : null,
    createdAt: row.createdAt.toISOString(),
    respondedAt: row.respondedAt ? row.respondedAt.toISOString() : null,
  };
}

function toCash(amount: number | null, currency: string | null): TradeOfferCash | null {
  return amount != null && currency ? { amount, currency } : null;
}

export function toTradeOfferCounterTerms(row: TradeOfferRow): TradeOfferCounterTerms | null {
  if (!row.counteredAt) return null;
  return {
    wanted: (row.counterWantedCards ?? []) as TradeOfferWantedCard[],
    offered: (row.counterOfferedCards ?? []) as TradeOfferOfferedCard[],
    offeredCash: toCash(row.counterOfferedCashAmount, row.counterOfferedCashCurrency),
    givenCash: toCash(row.counterGivenCashAmount, row.counterGivenCashCurrency),
    note: row.counterNote,
    counteredAt: row.counteredAt.toISOString(),
  };
}

export function toOutgoingTradeOffer(
  row: TradeOfferRow,
  sentToName: string | null,
  showsDeclineAlerts = false,
): OutgoingTradeOffer {
  const counter = row.status === "pending" ? toTradeOfferCounterTerms(row) : null;
  const hasUnseenDecline = row.status === "declined" && row.declineAlertSeenAt === null;
  return {
    ...toPublicTradeOffer(row),
    linkKind: row.linkKind as TradeOfferLinkKind,
    sentToName,
    guestName: row.guestName,
    guestContact: row.guestContact,
    guestNote: row.guestNote,
    ...(counter ? { counter } : {}),
    ...(showsDeclineAlerts ? { hasUnseenDecline } : {}),
  };
}

export function outgoingTradeOffersFilter(guestUserId: string): SQL {
  return eq(tradeOffers.guestUserId, guestUserId);
}

export function claimableGuestTradeOffersFilter(guestKeyHash: string): SQL {
  return and(eq(tradeOffers.guestKeyHash, guestKeyHash), isNull(tradeOffers.guestUserId)) as SQL;
}

export async function listOutgoingTradeOffers(
  tx: Transaction,
  guestUserId: string,
  showsDeclineAlertsForOrg: (orgId: string) => boolean,
): Promise<OutgoingTradeOffer[]> {
  const rows = await tx
    .select({
      offer: tradeOffers,
      collectionName: collections.name,
      locationName: storageLocations.name,
      catalogName: shopCatalogs.name,
    })
    .from(tradeOffers)
    .leftJoin(
      collections,
      and(
        eq(collections.id, tradeOffers.collectionId),
        eq(collections.orgId, tradeOffers.orgId),
        eq(collections.isDeleted, false),
      ),
    )
    .leftJoin(
      storageLocations,
      and(
        eq(storageLocations.id, tradeOffers.storageLocationId),
        eq(storageLocations.orgId, tradeOffers.orgId),
        eq(storageLocations.isDeleted, false),
      ),
    )
    .leftJoin(
      shopCatalogs,
      and(
        eq(shopCatalogs.id, tradeOffers.shopCatalogId),
        eq(shopCatalogs.orgId, tradeOffers.orgId),
        eq(shopCatalogs.isDeleted, false),
      ),
    )
    .where(outgoingTradeOffersFilter(guestUserId))
    .orderBy(desc(tradeOffers.createdAt))
    .limit(OUTGOING_TRADE_OFFERS_LIST_MAX);
  return rows.map((row) =>
    toOutgoingTradeOffer(
      row.offer,
      tradeOfferSourceName(row.offer.linkKind, {
        collectionName: row.collectionName,
        locationName: row.locationName,
        catalogName: row.catalogName,
      }),
      showsDeclineAlertsForOrg(row.offer.orgId),
    ),
  );
}

export async function markOutgoingTradeOfferDeclinesSeen(
  tx: Transaction,
  guestUserId: string,
  tradeOfferGuids: string[],
): Promise<void> {
  await tx
    .update(tradeOffers)
    .set({ declineAlertSeenAt: new Date() })
    .where(
      and(
        outgoingTradeOffersFilter(guestUserId),
        inArray(tradeOffers.guid, tradeOfferGuids),
        eq(tradeOffers.status, "declined"),
        isNull(tradeOffers.declineAlertSeenAt),
      ),
    );
}

export async function claimGuestTradeOffers(
  tx: Transaction,
  input: ClaimGuestTradeOffersInput,
): Promise<number> {
  const claimed = await tx
    .update(tradeOffers)
    .set({ guestUserId: input.guestUserId })
    .where(claimableGuestTradeOffersFilter(input.guestKeyHash))
    .returning({ id: tradeOffers.id });
  return claimed.length;
}
