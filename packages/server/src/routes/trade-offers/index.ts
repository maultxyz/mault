import {
  ORDERS_CHANGED_EVENT,
  OWNER_TRADE_OFFERS_LIMIT_PARAM,
  OWNER_TRADE_OFFERS_OFFSET_PARAM,
  SHARE_LINK_GUEST_KEY_HEADER,
  TRADE_OFFERS_CHANGED_EVENT,
  TRADE_OFFER_STATUSES,
  inPersonTradeQuoteRequestSchema,
  inPersonTradeRequestSchema,
  tradeOfferAcceptRequestSchema,
  type CreatedInPersonTrade,
  tradeOfferPickedRequestSchema,
  tradeOfferReceiveOfferedRequestSchema,
  type AddedTradeOfferOfferedCards,
  type ClaimOutgoingTradeOffersResult,
  type TradeOffer,
  type TradeOfferAcceptResult,
  type TradeOfferPickResult,
  type TradeOfferStatus,
  type TradeOffersChangedEvent,
} from "@magic-vault/shared";
import { Hono, type Context } from "hono";
import { authQuery, db } from "../../db";
import { auditedQuery } from "../../lib/audit/audited-query";
import { withoutGuestBlockedField } from "../../lib/guest-moderation";
import type { GuestModerationAction } from "../../lib/interfaces/guest-moderation";
import { isGuestModerationEnabled, moderateGuest } from "../guest-moderation";
import { quoteInPersonTrade, recordInPersonTrade } from "../../lib/in-person-trades";
import {
  IN_PERSON_TRADE_COLLECTION_NOT_FOUND_MESSAGE,
  IN_PERSON_TRADE_GIVEN_NOT_FOUND_MESSAGE,
  IN_PERSON_TRADE_INVALID_MESSAGE,
  IN_PERSON_TRADE_RECEIVED_NOT_FOUND_MESSAGE,
  TRADE_OFFER_CLAIM_RATE_LIMITED_MESSAGE,
  TRADE_OFFER_CLAIM_RATE_LIMIT_REQUESTS,
  TRADE_OFFER_CLAIM_RATE_LIMIT_MAX_ENTRIES,
  TRADE_OFFER_CLAIM_RATE_LIMIT_WINDOW_MS,
  TRADE_OFFER_GUEST_KEY_MESSAGE,
  TRADE_OFFER_INVALID_ACCEPT_MESSAGE,
  TRADE_OFFER_INVALID_PICKED_MESSAGE,
  TRADE_OFFER_NOTHING_TO_PICK_MESSAGE,
  TRADE_OFFER_NOT_FOUND_MESSAGE,
  TRADE_OFFER_RECEIVE_INVALID_MESSAGE,
  TRADE_OFFER_RECEIVE_UNAVAILABLE_MESSAGE,
  TRADE_OFFER_RECEIVE_WRONG_GAME_MESSAGE,
  TRADE_OFFER_NOT_PENDING_MESSAGE,
  TRADE_OFFER_WANTED_CARDS_GONE_MESSAGE,
  TRADE_OFFER_WANTED_CARDS_HELD_MESSAGE,
  OWNER_TRADE_OFFERS_CACHE_MAX_ENTRIES,
  OWNER_TRADE_OFFERS_CACHE_TTL_MS,
} from "../../lib/constants/trade-offers";
import { createOrgReadCache } from "../../lib/org-read-cache";
import { guestKeyHashFromHeader } from "../../lib/guest-keys";
import { refreshCustomerOrgsInBackground } from "../../lib/customer-stream";
import {
  claimGuestTradeOffers,
  listOutgoingTradeOffers,
} from "../../lib/guest-trade-offers";
import type { TradeOfferResponse } from "../../lib/interfaces/trade-offers";
import { createRateLimiter } from "../../lib/public-api/rate-limit";
import { deleteScanImages } from "../../lib/scan-images";
import {
  emitCollectionCardsChanged,
  emitToOrg,
  emitToSession,
} from "../../lib/session-stream";
import {
  listOwnerTradeOffers,
  parseOwnerTradeOffersPage,
  pickTradeOfferCards,
  respondToTradeOffer,
} from "../../lib/trade-offers";
import { isFeatureEnabled } from "../../lib/feature-flags";
import { addTradeOfferOfferedCards } from "../../lib/trade-offer-received-cards";
import { createTradeOfferPick } from "../../lib/trade-offer-picks";
import {
  isPlatformStaff,
  markRequestAsReadOnly,
  rejectWhileImpersonating,
  requireAuth,
  requireOrg,
  type AppEnv,
} from "../../middleware/auth";

const consumeClaimRateLimit = createRateLimiter({
  requests: TRADE_OFFER_CLAIM_RATE_LIMIT_REQUESTS,
  windowMs: TRADE_OFFER_CLAIM_RATE_LIMIT_WINDOW_MS,
  maxEntries: TRADE_OFFER_CLAIM_RATE_LIMIT_MAX_ENTRIES,
});

const ownerTradeOffersCache = createOrgReadCache<TradeOffer[]>(
  "org.ownerTradeOffers",
  OWNER_TRADE_OFFERS_CACHE_TTL_MS,
  OWNER_TRADE_OFFERS_CACHE_MAX_ENTRIES,
);

function publishTradeOfferChanges(orgId: string, response: TradeOfferResponse) {
  deleteScanImages(response.imageKeys);
  const scanIdsByCollection = new Map<string, string[]>();
  for (const card of response.removedCards) {
    scanIdsByCollection.set(card.collectionGuid, [
      ...(scanIdsByCollection.get(card.collectionGuid) ?? []),
      card.scanId,
    ]);
  }
  for (const [collectionGuid, scanIds] of scanIdsByCollection) {
    emitToSession(orgId, collectionGuid, "cards_removed", { scanIds });
    emitCollectionCardsChanged(orgId, collectionGuid);
  }
  const changed: TradeOffersChangedEvent = { createdOffer: null };
  emitToOrg(orgId, TRADE_OFFERS_CHANGED_EVENT, changed);
}

async function respond(
  c: Context<AppEnv>,
  status: Exclude<TradeOfferStatus, "pending">,
) {
  const orgId = c.get("orgId");
  const body = await c.req.json().catch(() => ({}));
  const input = tradeOfferAcceptRequestSchema.safeParse(body ?? {});
  if (!input.success) {
    return c.json({ success: false, message: TRADE_OFFER_INVALID_ACCEPT_MESSAGE }, 400);
  }
  const createsPick =
    status === "accepted" &&
    input.data.removeWantedCardsWhenPicked === true &&
    isFeatureEnabled("tradePicks", { orgId, isStaff: await isPlatformStaff(c.get("userId")) });
  const tradeOfferGuid = c.req.param("guid") ?? "";
  let pickGuid: string | null = null;
  const result = await auditedQuery(c, async (tx, audit) => {
    const responded = await respondToTradeOffer(tx, audit, {
      orgId,
      userId: c.get("userId"),
      tradeOfferGuid,
      status,
      removeWantedCardsWhenPicked: input.data.removeWantedCardsWhenPicked === true,
      createsPick,
    });
    if (responded.status === "responded" && responded.pickFor) {
      pickGuid = await createTradeOfferPick(tx, audit, {
        orgId,
        userId: c.get("userId"),
        tradeOfferGuid,
        guestName: responded.pickFor.guestName,
        scanIds: responded.pickFor.scanIds,
        pickName: input.data.pickName,
      });
    }
    return responded;
  });
  if (result.status === "not-pending") {
    return c.json({ success: false, message: TRADE_OFFER_NOT_PENDING_MESSAGE }, 404);
  }
  if (result.status === "cards-held") {
    return c.json({ success: false, message: TRADE_OFFER_WANTED_CARDS_HELD_MESSAGE }, 409);
  }
  if (result.status === "cards-gone") {
    return c.json({ success: false, message: TRADE_OFFER_WANTED_CARDS_GONE_MESSAGE }, 409);
  }
  publishTradeOfferChanges(orgId, result.response);
  if (pickGuid) emitToOrg(orgId, ORDERS_CHANGED_EVENT, {});
  const data: TradeOfferAcceptResult = {
    removedCount: result.response.removedCards.length,
    ...(createsPick ? { pickGuid } : {}),
  };
  return c.json({ success: true, data });
}

function withoutOfferedCardsAddedField(offers: TradeOffer[]): TradeOffer[] {
  return offers.map((offer) => {
    const withoutField = { ...offer };
    delete withoutField.offeredCardsAddedAt;
    return withoutField;
  });
}

function moderateTradeOfferGuest(c: Context<AppEnv>, action: GuestModerationAction) {
  const changed: TradeOffersChangedEvent = { createdOffer: null };
  return moderateGuest(c, {
    source: "tradeOffer",
    guid: c.req.param("guid") ?? "",
    action,
    changedEvent: TRADE_OFFERS_CHANGED_EVENT,
    changedPayload: changed,
    forbiddenResponse: { success: false },
    canModerate: async () => true,
  });
}

async function pick(c: Context<AppEnv>, pickedScanIds: string[] | "all") {
  const orgId = c.get("orgId");
  const result = await auditedQuery(c, (tx, audit) =>
    pickTradeOfferCards(tx, audit, {
      orgId,
      userId: c.get("userId"),
      tradeOfferGuid: c.req.param("guid") ?? "",
      pickedScanIds,
    }),
  );
  if (result.status === "not-found") {
    return c.json({ success: false, message: TRADE_OFFER_NOT_FOUND_MESSAGE }, 404);
  }
  if (result.status === "nothing-to-pick") {
    return c.json({ success: false, message: TRADE_OFFER_NOTHING_TO_PICK_MESSAGE }, 409);
  }
  publishTradeOfferChanges(orgId, result.response);
  const data: TradeOfferPickResult = {
    removedCount: result.response.removedCards.length,
    remainingScanIds: result.remainingScanIds,
  };
  return c.json({ success: true, data });
}

export const tradeOffersRouter = new Hono<AppEnv>()
  .get("/outgoing", requireAuth, async (c) => {
    const data = await db.transaction((tx) => listOutgoingTradeOffers(tx, c.get("userId")));
    return c.json({ success: true, data });
  })
  .post("/outgoing/claim", requireAuth, rejectWhileImpersonating, async (c) => {
    const rate = consumeClaimRateLimit(c.get("userId"));
    if (!rate.allowed) {
      c.header("Retry-After", String(Math.max(Math.ceil((rate.resetAt - Date.now()) / 1000), 0)));
      return c.json({ success: false, message: TRADE_OFFER_CLAIM_RATE_LIMITED_MESSAGE }, 429);
    }
    const guestKeyHash = guestKeyHashFromHeader(c.req.header(SHARE_LINK_GUEST_KEY_HEADER));
    if (!guestKeyHash) {
      return c.json({ success: false, message: TRADE_OFFER_GUEST_KEY_MESSAGE }, 400);
    }
    const claimedCount = await db.transaction((tx) =>
      claimGuestTradeOffers(tx, { guestUserId: c.get("userId"), guestKeyHash }),
    );
    if (claimedCount > 0) refreshCustomerOrgsInBackground(c.get("userId"));
    const data: ClaimOutgoingTradeOffersResult = { claimedCount };
    return c.json({ success: true, data });
  })
  .get("/", requireAuth, requireOrg, async (c) => {
    const requested = c.req.query("status");
    const status = (TRADE_OFFER_STATUSES as readonly string[]).includes(requested ?? "")
      ? (requested as TradeOfferStatus)
      : null;
    const orgId = c.get("orgId");
    const jwtClaims = c.get("jwtClaims");
    const page = parseOwnerTradeOffersPage(
      c.req.query(OWNER_TRADE_OFFERS_LIMIT_PARAM),
      c.req.query(OWNER_TRADE_OFFERS_OFFSET_PARAM),
    );
    const offers = await ownerTradeOffersCache.get(
      orgId,
      JSON.stringify([status ?? "all", page?.limit ?? null, page?.offset ?? null]),
      () => authQuery(jwtClaims, (tx) => listOwnerTradeOffers(tx, orgId, status, page)),
    );
    const moderated = (await isGuestModerationEnabled(c)) ? offers : withoutGuestBlockedField(offers);
    const data = isFeatureEnabled("tradeReceivedCards", {
      orgId,
      isStaff: await isPlatformStaff(c.get("userId")),
    })
      ? moderated
      : withoutOfferedCardsAddedField(moderated);
    return c.json({ success: true, data });
  })
  .post("/in-person/quote", requireAuth, requireOrg, markRequestAsReadOnly, async (c) => {
    const input = inPersonTradeQuoteRequestSchema.safeParse(await c.req.json().catch(() => null));
    if (!input.success) {
      return c.json({ success: false, message: IN_PERSON_TRADE_INVALID_MESSAGE }, 400);
    }
    const orgId = c.get("orgId");
    const data = await authQuery(c.get("jwtClaims"), (tx) => quoteInPersonTrade(tx, orgId, input.data));
    return c.json({ success: true, data });
  })
  .post("/in-person", requireAuth, requireOrg, async (c) => {
    const input = inPersonTradeRequestSchema.safeParse(await c.req.json().catch(() => null));
    if (!input.success) {
      return c.json({ success: false, message: IN_PERSON_TRADE_INVALID_MESSAGE }, 400);
    }
    const orgId = c.get("orgId");
    const result = await auditedQuery(c, (tx, audit) =>
      recordInPersonTrade(tx, audit, { orgId, userId: c.get("userId"), request: input.data }),
    );
    switch (result.status) {
      case "collection-not-found":
        return c.json({ success: false, message: IN_PERSON_TRADE_COLLECTION_NOT_FOUND_MESSAGE }, 404);
      case "given-not-found":
        return c.json({ success: false, message: IN_PERSON_TRADE_GIVEN_NOT_FOUND_MESSAGE }, 409);
      case "received-not-found":
        return c.json({ success: false, message: IN_PERSON_TRADE_RECEIVED_NOT_FOUND_MESSAGE }, 400);
      case "recorded": {
        publishTradeOfferChanges(orgId, result.removal);
        if (result.receiveCollectionGuid && result.addedCount > 0) {
          emitCollectionCardsChanged(orgId, result.receiveCollectionGuid);
        }
        const data: CreatedInPersonTrade = { guid: result.guid };
        return c.json({ success: true, data });
      }
    }
  })
  .post("/:guid/receive-offered", requireAuth, requireOrg, async (c) => {
    const orgId = c.get("orgId");
    const isEnabled = isFeatureEnabled("tradeReceivedCards", {
      orgId,
      isStaff: await isPlatformStaff(c.get("userId")),
    });
    if (!isEnabled) return c.json({ success: false, message: TRADE_OFFER_NOT_FOUND_MESSAGE }, 404);
    const input = tradeOfferReceiveOfferedRequestSchema.safeParse(
      await c.req.json().catch(() => null),
    );
    if (!input.success) {
      return c.json({ success: false, message: TRADE_OFFER_RECEIVE_INVALID_MESSAGE }, 400);
    }
    const result = await auditedQuery(c, (tx, audit) =>
      addTradeOfferOfferedCards(tx, audit, {
        orgId,
        userId: c.get("userId"),
        tradeOfferGuid: c.req.param("guid") ?? "",
        collectionGuid: input.data.collectionGuid,
      }),
    );
    switch (result.status) {
      case "collection-not-found":
        return c.json({ success: false, message: IN_PERSON_TRADE_COLLECTION_NOT_FOUND_MESSAGE }, 404);
      case "unavailable":
        return c.json({ success: false, message: TRADE_OFFER_RECEIVE_UNAVAILABLE_MESSAGE }, 409);
      case "wrong-game":
        return c.json({ success: false, message: TRADE_OFFER_RECEIVE_WRONG_GAME_MESSAGE }, 400);
      case "added": {
        emitCollectionCardsChanged(orgId, result.collectionGuid);
        const changed: TradeOffersChangedEvent = { createdOffer: null };
        emitToOrg(orgId, TRADE_OFFERS_CHANGED_EVENT, changed);
        const data: AddedTradeOfferOfferedCards = { addedCount: result.addedCount };
        return c.json({ success: true, data });
      }
    }
  })
  .post("/:guid/accept", requireAuth, requireOrg, (c) => respond(c, "accepted"))
  .post("/:guid/decline", requireAuth, requireOrg, (c) => respond(c, "declined"))
  .post("/:guid/picked", requireAuth, requireOrg, async (c) => {
    const input = tradeOfferPickedRequestSchema.safeParse(await c.req.json().catch(() => ({})));
    if (!input.success) {
      return c.json({ success: false, message: TRADE_OFFER_INVALID_PICKED_MESSAGE }, 400);
    }
    return pick(c, input.data.scanIds);
  })
  .post("/:guid/finish-picking", requireAuth, requireOrg, (c) => pick(c, "all"))
  .post("/:guid/block-guest", requireAuth, requireOrg, (c) => moderateTradeOfferGuest(c, "block"))
  .post("/:guid/unblock-guest", requireAuth, requireOrg, (c) => moderateTradeOfferGuest(c, "unblock"))
  .post("/:guid/report", requireAuth, requireOrg, (c) => moderateTradeOfferGuest(c, "report"));
