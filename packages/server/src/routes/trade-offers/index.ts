import {
  ORDERS_CHANGED_EVENT,
  OWNER_TRADE_OFFERS_LIMIT_PARAM,
  OWNER_TRADE_OFFERS_OFFSET_PARAM,
  SHARE_LINK_GUEST_KEY_HEADER,
  TRADE_OFFERS_CHANGED_EVENT,
  TRADE_OFFER_STATUSES,
  inPersonTradeGivenCopiesRequestSchema,
  inPersonTradeQuoteRequestSchema,
  inPersonTradeRequestSchema,
  tradeOfferAcceptRequestSchema,
  tradeOfferAcceptMode,
  tradeOfferCounterRequestSchema,
  seenOutgoingTradeOfferDeclinesRequestSchema,
  tradeOfferQuoteRequestSchema,
  type CreatedTradeOfferCounter,
  type TradeOfferCounterAnswer,
  type TradeOfferCounterAnswerResult,
  type CreatedInPersonTrade,
  tradeOfferPickedRequestSchema,
  declineUnavailableTradeOffersRequestSchema,
  type DeclinedUnavailableTradeOffers,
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
import {
  quoteInPersonTrade,
  recordInPersonTrade,
  withReceivedCardLanguagesAllowed,
} from "../../lib/in-person-trades";
import { findInPersonTradeGivenCopies } from "../../lib/in-person-trade-given-copies";
import {
  IN_PERSON_TRADE_COLLECTION_NOT_FOUND_MESSAGE,
  IN_PERSON_TRADE_GIVEN_COPIES_INVALID_MESSAGE,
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
  DECLINE_UNAVAILABLE_TRADE_OFFERS_INVALID_MESSAGE,
  TRADE_OFFER_RECEIVE_INVALID_MESSAGE,
  TRADE_OFFER_RECEIVE_UNAVAILABLE_MESSAGE,
  TRADE_OFFER_RECEIVE_WRONG_GAME_MESSAGE,
  TRADE_OFFER_NOT_PENDING_MESSAGE,
  TRADE_OFFER_WANTED_CARDS_GONE_MESSAGE,
  TRADE_OFFER_WANTED_CARDS_HELD_MESSAGE,
  OWNER_TRADE_OFFERS_CACHE_MAX_ENTRIES,
  OWNER_TRADE_OFFERS_CACHE_TTL_MS,
  TRADE_OFFER_COUNTER_CARDS_UNAVAILABLE_MESSAGE,
  TRADE_OFFER_DECLINES_SEEN_INVALID_MESSAGE,
  TRADE_OFFER_COUNTER_INVALID_MESSAGE,
  TRADE_OFFER_COUNTER_NOT_FOUND_MESSAGE,
  TRADE_OFFER_COUNTER_OFFERED_NOT_FOUND_MESSAGE,
  TRADE_OFFER_COUNTER_WANTED_NOT_FOUND_MESSAGE,
  TRADE_OFFER_NOT_COUNTERABLE_MESSAGE,
} from "../../lib/constants/trade-offers";
import {
  acceptTradeOfferCounter,
  createTradeOfferCounter,
  declineTradeOfferCounter,
  quoteTradeOfferCounter,
} from "../../lib/trade-offer-counters";
import { invalidateOrgReadCaches } from "../../lib/org-read-cache";
import { createOrgReadCache } from "../../lib/org-read-cache";
import { guestKeyHashFromHeader } from "../../lib/guest-keys";
import { refreshCustomerOrgsInBackground } from "../../lib/customer-stream";
import {
  claimGuestTradeOffers,
  listOutgoingTradeOffers,
  markOutgoingTradeOfferDeclinesSeen,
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
  declineUnavailableTradeOffers,
  listOwnerTradeOffers,
  parseOwnerTradeOffersPage,
  pickTradeOfferCards,
  respondToTradeOffer,
} from "../../lib/trade-offers";
import { isFeatureEnabled } from "../../lib/feature-flags";
import { addTradeOfferOfferedCards } from "../../lib/trade-offer-received-cards";
import { createTradeOfferPick } from "../../lib/trade-offer-picks";
import { notifyTradeOfferCountered, notifyTradeOfferDeclined } from "../../lib/push-notifications/notify";
import { orgHasFeature } from "../../lib/plan-config";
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
  const tradePicksEnabled =
    status === "accepted" &&
    isFeatureEnabled("tradePicks", { orgId, isStaff: await isPlatformStaff(c.get("userId")) });
  const tradeOfferGuid = c.req.param("guid") ?? "";
  let pickGuid: string | null = null;
  let createsPick = false;
  const result = await auditedQuery(c, async (tx, audit) => {
    const acceptMode = tradeOfferAcceptMode({
      tradePicksEnabled,
      hasBusinessTools: tradePicksEnabled && (await orgHasFeature(tx, orgId, "businessTools")),
    });
    const removeWantedCardsWhenPicked =
      acceptMode !== "removeNow" && input.data.removeWantedCardsWhenPicked === true;
    createsPick = acceptMode === "askForPick" && removeWantedCardsWhenPicked;
    const responded = await respondToTradeOffer(tx, audit, {
      orgId,
      userId: c.get("userId"),
      tradeOfferGuid,
      status,
      removeWantedCardsWhenPicked,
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
  if (status === "declined") notifyTradeOfferDeclined(orgId, tradeOfferGuid);
  const data: TradeOfferAcceptResult = {
    removedCount: result.response.removedCards.length,
    ...(createsPick ? { pickGuid } : {}),
  };
  return c.json({ success: true, data });
}

function withoutCounterField(offers: TradeOffer[]): TradeOffer[] {
  return offers.map((offer) => {
    const withoutField = { ...offer };
    delete withoutField.counter;
    return withoutField;
  });
}

async function isCounterOffersEnabled(c: Context<AppEnv>): Promise<boolean> {
  return isFeatureEnabled("tradeCounterOffers", {
    orgId: c.get("orgId"),
    isStaff: await isPlatformStaff(c.get("userId")),
  });
}

async function areTradeOfferConflictsEnabled(c: Context<AppEnv>): Promise<boolean> {
  return isFeatureEnabled("tradeOfferConflicts", {
    orgId: c.get("orgId"),
    isStaff: await isPlatformStaff(c.get("userId")),
  });
}

async function isTradeCardLanguagesEnabled(c: Context<AppEnv>): Promise<boolean> {
  return isFeatureEnabled("tradeCardLanguages", {
    orgId: c.get("orgId"),
    isStaff: await isPlatformStaff(c.get("userId")),
  });
}

async function isTradeScanningEnabled(c: Context<AppEnv>): Promise<boolean> {
  return isFeatureEnabled("tradeScanning", {
    orgId: c.get("orgId"),
    isStaff: await isPlatformStaff(c.get("userId")),
  });
}

async function createCounter(c: Context<AppEnv>) {
  const orgId = c.get("orgId");
  if (!(await isCounterOffersEnabled(c))) {
    return c.json({ success: false, message: TRADE_OFFER_NOT_FOUND_MESSAGE }, 404);
  }
  const input = tradeOfferCounterRequestSchema.safeParse(await c.req.json().catch(() => null));
  if (!input.success) {
    return c.json({ success: false, message: TRADE_OFFER_COUNTER_INVALID_MESSAGE }, 400);
  }
  const tradePicksEnabled = isFeatureEnabled("tradePicks", {
    orgId,
    isStaff: await isPlatformStaff(c.get("userId")),
  });
  const result = await auditedQuery(c, async (tx) => {
    const acceptMode = tradeOfferAcceptMode({
      tradePicksEnabled,
      hasBusinessTools: tradePicksEnabled && (await orgHasFeature(tx, orgId, "businessTools")),
    });
    const removeWantedCardsWhenPicked =
      acceptMode !== "removeNow" && input.data.removeWantedCardsWhenPicked === true;
    return createTradeOfferCounter(tx, {
      orgId,
      userId: c.get("userId"),
      tradeOfferGuid: c.req.param("guid") ?? "",
      request: input.data,
      removeWantedCardsWhenPicked,
      createsPick: acceptMode === "askForPick" && removeWantedCardsWhenPicked,
    });
  });
  switch (result.status) {
    case "not-counterable":
      return c.json({ success: false, message: TRADE_OFFER_NOT_COUNTERABLE_MESSAGE }, 409);
    case "wanted-not-found":
      return c.json({ success: false, message: TRADE_OFFER_COUNTER_WANTED_NOT_FOUND_MESSAGE }, 409);
    case "offered-not-found":
      return c.json({ success: false, message: TRADE_OFFER_COUNTER_OFFERED_NOT_FOUND_MESSAGE }, 400);
    case "countered": {
      const changed: TradeOffersChangedEvent = { createdOffer: null };
      emitToOrg(orgId, TRADE_OFFERS_CHANGED_EVENT, changed);
      notifyTradeOfferCountered(orgId, c.req.param("guid") ?? "");
      const data: CreatedTradeOfferCounter = { counteredAt: result.counteredAt };
      return c.json({ success: true, data });
    }
  }
}

async function answerCounter(c: Context<AppEnv>, answer: TradeOfferCounterAnswer) {
  const input = { guestUserId: c.get("userId"), tradeOfferGuid: c.req.param("guid") ?? "" };
  const result = await db.transaction((tx) =>
    answer === "accept" ? acceptTradeOfferCounter(tx, input) : declineTradeOfferCounter(tx, input),
  );
  if (result.status === "not-found") {
    return c.json({ success: false, message: TRADE_OFFER_COUNTER_NOT_FOUND_MESSAGE }, 404);
  }
  if (result.status === "cards-unavailable") {
    return c.json({ success: false, message: TRADE_OFFER_COUNTER_CARDS_UNAVAILABLE_MESSAGE }, 409);
  }
  invalidateOrgReadCaches(result.orgId);
  publishTradeOfferChanges(result.orgId, result.response);
  if (result.pickGuid) emitToOrg(result.orgId, ORDERS_CHANGED_EVENT, {});
  const data: TradeOfferCounterAnswerResult = { status: answer === "accept" ? "accepted" : "declined" };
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
    const isStaff = await isPlatformStaff(c.get("userId"));
    const data = await db.transaction((tx) =>
      listOutgoingTradeOffers(tx, c.get("userId"), (orgId) =>
        isFeatureEnabled("tradeDeclineAlerts", { orgId, isStaff }),
      ),
    );
    return c.json({ success: true, data });
  })
  .post("/outgoing/declines/seen", requireAuth, rejectWhileImpersonating, async (c) => {
    const parsed = seenOutgoingTradeOfferDeclinesRequestSchema.safeParse(await c.req.json().catch(() => null));
    if (!parsed.success) {
      return c.json({ success: false, message: TRADE_OFFER_DECLINES_SEEN_INVALID_MESSAGE }, 400);
    }
    await db.transaction((tx) => markOutgoingTradeOfferDeclinesSeen(tx, c.get("userId"), parsed.data.guids));
    return c.json({ success: true, data: null });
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
  .post("/outgoing/:guid/accept-counter", requireAuth, rejectWhileImpersonating, (c) => answerCounter(c, "accept"))
  .post("/outgoing/:guid/decline-counter", requireAuth, rejectWhileImpersonating, (c) => answerCounter(c, "decline"))
  .post("/counter-quote", requireAuth, requireOrg, markRequestAsReadOnly, async (c) => {
    const input = tradeOfferQuoteRequestSchema.safeParse(await c.req.json().catch(() => null));
    if (!input.success) {
      return c.json({ success: false, message: TRADE_OFFER_COUNTER_INVALID_MESSAGE }, 400);
    }
    const orgId = c.get("orgId");
    const data = await authQuery(c.get("jwtClaims"), (tx) => quoteTradeOfferCounter(tx, orgId, input.data));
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
    const findsUnavailableCards = await areTradeOfferConflictsEnabled(c);
    const offers = await ownerTradeOffersCache.get(
      orgId,
      JSON.stringify([status ?? "all", page?.limit ?? null, page?.offset ?? null, findsUnavailableCards]),
      () => authQuery(jwtClaims, (tx) => listOwnerTradeOffers(tx, orgId, status, page, findsUnavailableCards)),
    );
    const moderated = (await isGuestModerationEnabled(c)) ? offers : withoutGuestBlockedField(offers);
    const withReceivedCards = isFeatureEnabled("tradeReceivedCards", {
      orgId,
      isStaff: await isPlatformStaff(c.get("userId")),
    })
      ? moderated
      : withoutOfferedCardsAddedField(moderated);
    const data = (await isCounterOffersEnabled(c)) ? withReceivedCards : withoutCounterField(withReceivedCards);
    return c.json({ success: true, data });
  })
  .post("/decline-unavailable", requireAuth, requireOrg, async (c) => {
    if (!(await areTradeOfferConflictsEnabled(c))) {
      return c.json({ success: false, message: TRADE_OFFER_NOT_FOUND_MESSAGE }, 404);
    }
    const input = declineUnavailableTradeOffersRequestSchema.safeParse(await c.req.json().catch(() => null));
    if (!input.success) {
      return c.json({ success: false, message: DECLINE_UNAVAILABLE_TRADE_OFFERS_INVALID_MESSAGE }, 400);
    }
    const orgId = c.get("orgId");
    const declinedGuids = await auditedQuery(c, (tx) =>
      declineUnavailableTradeOffers(tx, {
        orgId,
        userId: c.get("userId"),
        tradeOfferGuids: input.data.guids,
      }),
    );
    if (declinedGuids.length > 0) {
      publishTradeOfferChanges(orgId, { removedCards: [], imageKeys: [] });
      for (const guid of declinedGuids) notifyTradeOfferDeclined(orgId, guid);
    }
    const data: DeclinedUnavailableTradeOffers = { declinedCount: declinedGuids.length };
    return c.json({ success: true, data });
  })
  .post("/in-person/quote", requireAuth, requireOrg, markRequestAsReadOnly, async (c) => {
    const input = inPersonTradeQuoteRequestSchema.safeParse(await c.req.json().catch(() => null));
    if (!input.success) {
      return c.json({ success: false, message: IN_PERSON_TRADE_INVALID_MESSAGE }, 400);
    }
    const orgId = c.get("orgId");
    const request = withReceivedCardLanguagesAllowed(
      input.data,
      await isTradeCardLanguagesEnabled(c),
    );
    const data = await authQuery(c.get("jwtClaims"), (tx) => quoteInPersonTrade(tx, orgId, request));
    return c.json({ success: true, data });
  })
  .post("/in-person/given-copies", requireAuth, requireOrg, markRequestAsReadOnly, async (c) => {
    if (!(await isTradeScanningEnabled(c))) {
      return c.json({ success: false, message: TRADE_OFFER_NOT_FOUND_MESSAGE }, 404);
    }
    const input = inPersonTradeGivenCopiesRequestSchema.safeParse(await c.req.json().catch(() => null));
    if (!input.success) {
      return c.json({ success: false, message: IN_PERSON_TRADE_GIVEN_COPIES_INVALID_MESSAGE }, 400);
    }
    const orgId = c.get("orgId");
    const data = await authQuery(c.get("jwtClaims"), (tx) =>
      findInPersonTradeGivenCopies(tx, orgId, input.data),
    );
    return c.json({ success: true, data });
  })
  .post("/in-person", requireAuth, requireOrg, async (c) => {
    const input = inPersonTradeRequestSchema.safeParse(await c.req.json().catch(() => null));
    if (!input.success) {
      return c.json({ success: false, message: IN_PERSON_TRADE_INVALID_MESSAGE }, 400);
    }
    const orgId = c.get("orgId");
    const request = withReceivedCardLanguagesAllowed(
      input.data,
      await isTradeCardLanguagesEnabled(c),
    );
    const result = await auditedQuery(c, (tx, audit) =>
      recordInPersonTrade(tx, audit, { orgId, userId: c.get("userId"), request }),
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
  .post("/:guid/counter", requireAuth, requireOrg, createCounter)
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
