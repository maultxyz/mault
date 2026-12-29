import {
  SHARE_LINK_GUEST_KEY_HEADER,
  TRADE_OFFERS_CHANGED_EVENT,
  TRADE_OFFER_SEARCH_QUERY_MAX_LENGTH,
  TRADE_OFFER_SEARCH_SET_CODE_MAX_LENGTH,
  CATALOG_SEARCH_GROUP_BY_NAME,
  CATALOG_SEARCH_GROUP_BY_PARAM,
  tradeOfferQuoteRequestSchema,
  tradeOfferRequestSchema,
} from "@magic-vault/shared";
import { GUEST_BLOCKED_TRADE_OFFER_MESSAGE } from "../../lib/constants/guest-moderation";
import { isGuestBlockedByOrg } from "../../lib/guest-moderation";
import { Hono, type Context } from "hono";
import { db, publicReadQuery } from "../../db";
import { guestKeyHashFromHeader } from "../../lib/guest-keys";
import { MONITOR_LINK_INVALID_MESSAGE } from "../../lib/constants/auth";
import {
  TRADE_OFFER_CONTACT_REQUIRED_MESSAGE,
  TRADE_OFFER_GUEST_KEY_MESSAGE,
  TRADE_OFFER_PRICES_HIDDEN_MESSAGE,
  TRADE_OFFER_GUEST_LIMIT_MESSAGE,
  TRADE_OFFER_INVALID_MESSAGE,
  TRADE_OFFER_OFFERED_NOT_FOUND_MESSAGE,
  TRADE_OFFER_ACCOUNT_REQUIRED_MESSAGE,
  TRADE_OFFER_OWN_ORG_MESSAGE,
  TRADE_OFFER_PRINTINGS_NAME_MESSAGE,
  TRADE_OFFER_UNKNOWN_GAME_MESSAGE,
  TRADE_OFFER_WANTED_NOT_FOUND_MESSAGE,
  TRADE_OFFERS_NOT_ALLOWED_MESSAGE,
} from "../../lib/constants/trade-offers";
import type { PublicTradeOfferLink } from "../../lib/interfaces/trade-offers";
import { sendTradeOfferCreatedDiscordNotification } from "../../lib/discord";
import { notifyTradeOfferReceived } from "../../lib/push-notifications/notify";
import { emitToOrg } from "../../lib/session-stream";
import {
  createTradeOffer,
  listGuestTradeOffers,
  quoteTradeOffer,
  listTradeOfferCardPrintings,
  searchTradeOfferCardNames,
  searchTradeOfferCardSets,
  searchTradeOfferCards,
} from "../../lib/trade-offers";
import { requestGuestUserId } from "./guest-user";
import {
  loadPublicLookingForCards,
  loadPublicLookingForOverview,
  loadPublicLookingForPage,
} from "../../lib/looking-for-list";
import { readLookingForCardsRequest } from "../../lib/looking-for-list-request";
import { watchCustomerOrgInBackground } from "../../lib/customer-stream";
import { sendCreatedTradeOfferStatusMessageInBackground } from "../../lib/customer-status-messages";
import {
  findOrgMembership,
  type AppEnv,
} from "../../middleware/auth";

export function createPublicTradeOffersRoute(
  resolveLink: (c: Context<AppEnv>) => Promise<PublicTradeOfferLink | null>,
) {
  const invalidLink = (c: Context<AppEnv>) =>
    c.json({ success: false, message: MONITOR_LINK_INVALID_MESSAGE }, 401);
  const notTradeLink = (c: Context<AppEnv>) =>
    c.json({ success: false, message: TRADE_OFFERS_NOT_ALLOWED_MESSAGE }, 403);

  return new Hono<AppEnv>()
    .get("/trade-offers/looking-for", async (c) => {
      const link = await resolveLink(c);
      if (!link) return invalidLink(c);
      if (!link.allowsTradeOffers) return notTradeLink(c);
      return c.json({ success: true, data: await loadPublicLookingForCards(link.scope.orgId) });
    })
    .get("/trade-offers/looking-for/overview", async (c) => {
      const link = await resolveLink(c);
      if (!link) return invalidLink(c);
      if (!link.allowsTradeOffers) return notTradeLink(c);
      return c.json({ success: true, data: await loadPublicLookingForOverview(link.scope.orgId) });
    })
    .get("/trade-offers/looking-for/cards", async (c) => {
      const link = await resolveLink(c);
      if (!link) return invalidLink(c);
      if (!link.allowsTradeOffers) return notTradeLink(c);
      return c.json({
        success: true,
        data: await loadPublicLookingForPage(link.scope.orgId, readLookingForCardsRequest(c)),
      });
    })
    .get("/trade-offers/card-search", async (c) => {
      const link = await resolveLink(c);
      if (!link) return invalidLink(c);
      if (!link.allowsTradeOffers) return notTradeLink(c);
      const query = (c.req.query("q") ?? "").trim().slice(0, TRADE_OFFER_SEARCH_QUERY_MAX_LENGTH);
      const offset = Math.max(Number.parseInt(c.req.query("offset") ?? "0", 10) || 0, 0);
      const setCode = (c.req.query("set") ?? "").trim().slice(0, TRADE_OFFER_SEARCH_SET_CODE_MAX_LENGTH);
      if (c.req.query(CATALOG_SEARCH_GROUP_BY_PARAM) === CATALOG_SEARCH_GROUP_BY_NAME) {
        const names = await searchTradeOfferCardNames(
          c.req.query("game") ?? "",
          c.req.query("lang") || "en",
          query,
          offset,
          setCode || undefined,
        );
        if (!names) {
          return c.json({ success: false, message: TRADE_OFFER_UNKNOWN_GAME_MESSAGE }, 400);
        }
        return c.json({ success: true, data: names });
      }
      const data = await searchTradeOfferCards(
        c.req.query("game") ?? "",
        c.req.query("lang") || "en",
        query,
        offset,
        setCode || undefined,
      );
      if (!data) {
        return c.json({ success: false, message: TRADE_OFFER_UNKNOWN_GAME_MESSAGE }, 400);
      }
      return c.json({ success: true, data });
    })
    .get("/trade-offers/card-printings", async (c) => {
      const link = await resolveLink(c);
      if (!link) return invalidLink(c);
      if (!link.allowsTradeOffers) return notTradeLink(c);
      const cardName = (c.req.query("name") ?? "").trim().slice(0, TRADE_OFFER_SEARCH_QUERY_MAX_LENGTH);
      if (!cardName) return c.json({ success: false, message: TRADE_OFFER_PRINTINGS_NAME_MESSAGE }, 400);
      const offset = Math.max(Number.parseInt(c.req.query("offset") ?? "0", 10) || 0, 0);
      const data = await listTradeOfferCardPrintings(c.req.query("game") ?? "", c.req.query("lang") || "en", cardName, offset);
      if (!data) {
        return c.json({ success: false, message: TRADE_OFFER_UNKNOWN_GAME_MESSAGE }, 400);
      }
      return c.json({ success: true, data });
    })
    .get("/trade-offers/card-search/sets", async (c) => {
      const link = await resolveLink(c);
      if (!link) return invalidLink(c);
      if (!link.allowsTradeOffers) return notTradeLink(c);
      const query = (c.req.query("q") ?? "").trim().slice(0, TRADE_OFFER_SEARCH_QUERY_MAX_LENGTH);
      const data = await searchTradeOfferCardSets(c.req.query("game") ?? "", c.req.query("lang") || "en", query);
      if (!data) {
        return c.json({ success: false, message: TRADE_OFFER_UNKNOWN_GAME_MESSAGE }, 400);
      }
      return c.json({ success: true, data });
    })
    .post("/trade-offers/quote", async (c) => {
      const link = await resolveLink(c);
      if (!link) return invalidLink(c);
      if (!link.allowsTradeOffers) return notTradeLink(c);
      if (!link.showsPrices) {
        return c.json({ success: false, message: TRADE_OFFER_PRICES_HIDDEN_MESSAGE }, 403);
      }
      const parsed = tradeOfferQuoteRequestSchema.safeParse(await c.req.json().catch(() => null));
      if (!parsed.success) {
        return c.json({ success: false, message: TRADE_OFFER_INVALID_MESSAGE }, 400);
      }
      const data = await publicReadQuery((tx) => quoteTradeOffer(tx, link.scope, parsed.data));
      return c.json({ success: true, data });
    })
    .get("/trade-offers", async (c) => {
      const link = await resolveLink(c);
      if (!link) return invalidLink(c);
      if (!link.allowsTradeOffers) return notTradeLink(c);
      const guestKeyHash = guestKeyHashFromHeader(c.req.header(SHARE_LINK_GUEST_KEY_HEADER));
      const guestUserId = await requestGuestUserId(c);
      const data = await db.transaction((tx) =>
        listGuestTradeOffers(tx, link.scope, guestKeyHash, guestUserId),
      );
      return c.json({ success: true, data });
    })
    .post("/trade-offers", async (c) => {
      const link = await resolveLink(c);
      if (!link) return invalidLink(c);
      if (!link.allowsTradeOffers) return notTradeLink(c);
      const guestKeyHash = guestKeyHashFromHeader(c.req.header(SHARE_LINK_GUEST_KEY_HEADER));
      if (!guestKeyHash) {
        return c.json({ success: false, message: TRADE_OFFER_GUEST_KEY_MESSAGE }, 400);
      }
      const parsed = tradeOfferRequestSchema.safeParse(await c.req.json().catch(() => null));
      if (!parsed.success) {
        return c.json({ success: false, message: TRADE_OFFER_INVALID_MESSAGE }, 400);
      }
      if (link.requiresGuestContact && parsed.data.guestContact === "") {
        return c.json({ success: false, message: TRADE_OFFER_CONTACT_REQUIRED_MESSAGE }, 400);
      }
      const guestUserId = await requestGuestUserId(c);
      if (link.requiresGuestAccount && !guestUserId) {
        return c.json({ success: false, message: TRADE_OFFER_ACCOUNT_REQUIRED_MESSAGE }, 401);
      }
      if (guestUserId && (await findOrgMembership(guestUserId, link.scope.orgId))) {
        return c.json({ success: false, message: TRADE_OFFER_OWN_ORG_MESSAGE }, 409);
      }
      if (await isGuestBlockedByOrg(link.scope.orgId, guestKeyHash, guestUserId)) {
        return c.json({ success: false, message: GUEST_BLOCKED_TRADE_OFFER_MESSAGE }, 409);
      }
      const result = await db.transaction((tx) =>
        createTradeOffer(tx, { scope: link.scope, request: parsed.data, guestKeyHash, guestUserId }),
      );
      switch (result.status) {
        case "guest-limit-reached":
          return c.json({ success: false, message: TRADE_OFFER_GUEST_LIMIT_MESSAGE }, 429);
        case "account-required":
          return c.json({ success: false, message: TRADE_OFFER_ACCOUNT_REQUIRED_MESSAGE }, 401);
        case "wanted-not-found":
          return c.json({ success: false, message: TRADE_OFFER_WANTED_NOT_FOUND_MESSAGE }, 409);
        case "offered-not-found":
          return c.json({ success: false, message: TRADE_OFFER_OFFERED_NOT_FOUND_MESSAGE }, 400);
        case "created":
          if (guestUserId) {
            watchCustomerOrgInBackground(guestUserId, link.scope.orgId);
            sendCreatedTradeOfferStatusMessageInBackground(guestUserId, result.guid);
          }
          emitToOrg(link.scope.orgId, TRADE_OFFERS_CHANGED_EVENT, result.changed);
          notifyTradeOfferReceived(link.scope.orgId, result.guid, parsed.data.guestName);
          void sendTradeOfferCreatedDiscordNotification({
            scope: link.scope,
            offerGuid: result.guid,
            guestName: parsed.data.guestName,
            wantedCount: result.changed.createdOffer?.wantedCount ?? 0,
            offeredCount: result.changed.createdOffer?.offeredCount ?? 0,
            offeredCash: result.changed.createdOffer?.offeredCash ?? null,
          });
          return c.json({ success: true, data: { guid: result.guid } });
      }
    });
}
