import {
  CARD_RESERVATIONS_CHANGED_EVENT,
  TRADE_OFFERS_CHANGED_EVENT,
  type CardReservationsChangedEvent,
  type TradeOffersChangedEvent,
} from "@magic-vault/shared";
import { Hono } from "hono";
import { authQuery } from "../db";
import { auditedQuery } from "../lib/audit/audited-query";
import {
  GUEST_MODERATION_NOT_FOUND_MESSAGE,
  GUEST_MODERATION_UNAVAILABLE_MESSAGE,
} from "../lib/constants/guest-moderation";
import { listBlockedGuests, unblockGuestByGuid } from "../lib/guest-moderation";
import { emitToOrg } from "../lib/session-stream";
import { requireAuth, requireOrg, type AppEnv } from "../middleware/auth";
import { isUuid } from "./collections/cards-query";
import { isGuestModerationEnabled } from "./guest-moderation";

const unavailable = { success: false, message: GUEST_MODERATION_UNAVAILABLE_MESSAGE } as const;

export const blockedGuestsRouter = new Hono<AppEnv>()
  .get("/", requireAuth, requireOrg, async (c) => {
    if (!(await isGuestModerationEnabled(c))) return c.json(unavailable, 404);
    const orgId = c.get("orgId");
    const data = await authQuery(c.get("jwtClaims"), (tx) => listBlockedGuests(tx, orgId));
    return c.json({ success: true, data });
  })
  .delete("/:guid", requireAuth, requireOrg, async (c) => {
    if (!(await isGuestModerationEnabled(c))) return c.json(unavailable, 404);
    const orgId = c.get("orgId");
    const guid = c.req.param("guid");
    const isUnblocked =
      isUuid(guid) && (await auditedQuery(c, (tx, audit) => unblockGuestByGuid(tx, audit, orgId, guid)));
    if (!isUnblocked) {
      return c.json({ success: false, message: GUEST_MODERATION_NOT_FOUND_MESSAGE }, 404);
    }
    const tradeOffersChanged: TradeOffersChangedEvent = { createdOffer: null };
    const reservationsChanged: CardReservationsChangedEvent = { createdReservation: null };
    emitToOrg(orgId, TRADE_OFFERS_CHANGED_EVENT, tradeOffersChanged);
    emitToOrg(orgId, CARD_RESERVATIONS_CHANGED_EVENT, reservationsChanged);
    return c.json({ success: true, data: null });
  });
