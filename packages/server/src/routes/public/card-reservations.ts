import {
  CARD_RESERVATIONS_CHANGED_EVENT,
  SHARE_LINK_GUEST_KEY_HEADER,
  cardReservationRequestSchema,
} from "@magic-vault/shared";
import { GUEST_BLOCKED_RESERVATION_MESSAGE } from "../../lib/constants/guest-moderation";
import { isGuestBlockedByOrg } from "../../lib/guest-moderation";
import { Hono, type Context } from "hono";
import { db } from "../../db";
import {
  cancelGuestCardReservation,
  createCardReservations,
  listPublicCardReservations,
} from "../../lib/card-reservations";
import { MONITOR_LINK_INVALID_MESSAGE } from "../../lib/constants/auth";
import {
  CARD_RESERVATION_ALREADY_RESERVED_MESSAGE,
  CARD_RESERVATION_CARD_NOT_FOUND_MESSAGE,
  CARD_RESERVATION_GUEST_KEY_MESSAGE,
  CARD_RESERVATION_GUEST_LIMIT_MESSAGE,
  CARD_RESERVATION_INVALID_MESSAGE,
  CARD_RESERVATION_NOT_FOUND_MESSAGE,
  CARD_RESERVATION_ACCOUNT_REQUIRED_MESSAGE,
  CARD_RESERVATION_OWN_ORG_MESSAGE,
  CARD_RESERVATION_QUEUE_FULL_MESSAGE,
  CARD_RESERVATIONS_NOT_ALLOWED_MESSAGE,
} from "../../lib/constants/card-reservations";
import { sendCardReservationCreatedDiscordNotification } from "../../lib/discord/card-reservation";
import { notifyCardReservationRequested } from "../../lib/push-notifications/notify";
import { randomUUID } from "node:crypto";
import { guestKeyHashFromHeader, hashGuestKey } from "../../lib/guest-keys";
import type { CardReservationSelection } from "../../lib/interfaces/card-reservations";
import type { ShopCatalogClaims } from "../../lib/interfaces/share-tokens";
import { emitToOrg } from "../../lib/session-stream";
import { scheduleMarketplaceStockSync } from "../../lib/marketplace-sync/stock-sync";
import { shopCatalogScope } from "../../lib/share-link-scopes";
import { requestGuestUserId } from "./guest-user";
import { watchCustomerOrgInBackground } from "../../lib/customer-stream";
import { sendCreatedReservationStatusMessageInBackground } from "../../lib/customer-status-messages";
import {
  findOrgMembership,
  type AppEnv,
} from "../../middleware/auth";
import { isUuid } from "../collections/cards-query";

async function cancelForGuest(
  c: Context<AppEnv>,
  catalog: ShopCatalogClaims,
  selection: CardReservationSelection | null,
) {
  if (catalog.isKiosk) {
    return c.json({ success: false, message: CARD_RESERVATION_NOT_FOUND_MESSAGE }, 404);
  }
  const guestKeyHash = guestKeyHashFromHeader(c.req.header(SHARE_LINK_GUEST_KEY_HEADER));
  const guestUserId = await requestGuestUserId(c);
  const cancelled =
    !!selection &&
    (await db.transaction((tx) =>
      cancelGuestCardReservation(tx, { orgId: catalog.orgId, selection, guestKeyHash, guestUserId }),
    ));
  if (!cancelled) {
    return c.json({ success: false, message: CARD_RESERVATION_NOT_FOUND_MESSAGE }, 404);
  }
  emitToOrg(catalog.orgId, CARD_RESERVATIONS_CHANGED_EVENT, { createdReservation: null });
  return c.json({ success: true, data: null });
}

export function createPublicCardReservationsRoute(
  resolveCatalog: (c: Context<AppEnv>) => Promise<ShopCatalogClaims | null>,
) {
  const invalidLink = (c: Context<AppEnv>) =>
    c.json({ success: false, message: MONITOR_LINK_INVALID_MESSAGE }, 401);

  return new Hono<AppEnv>()
    .get("/reservations", async (c) => {
      const catalog = await resolveCatalog(c);
      if (!catalog) return invalidLink(c);
      const guestKeyHash = catalog.isKiosk
        ? null
        : guestKeyHashFromHeader(c.req.header(SHARE_LINK_GUEST_KEY_HEADER));
      const guestUserId = catalog.isKiosk ? null : await requestGuestUserId(c);
      const data = await db.transaction((tx) =>
        listPublicCardReservations(tx, catalog, guestKeyHash, guestUserId),
      );
      return c.json({ success: true, data });
    })
    .post("/reservations", async (c) => {
      const catalog = await resolveCatalog(c);
      if (!catalog) return invalidLink(c);
      if (!catalog.allowsReservations) {
        return c.json({ success: false, message: CARD_RESERVATIONS_NOT_ALLOWED_MESSAGE }, 403);
      }
      const guestKeyHash = catalog.isKiosk
        ? hashGuestKey(randomUUID())
        : guestKeyHashFromHeader(c.req.header(SHARE_LINK_GUEST_KEY_HEADER));
      if (!guestKeyHash) {
        return c.json({ success: false, message: CARD_RESERVATION_GUEST_KEY_MESSAGE }, 400);
      }
      const parsed = cardReservationRequestSchema.safeParse(await c.req.json().catch(() => null));
      if (!parsed.success) {
        return c.json({ success: false, message: CARD_RESERVATION_INVALID_MESSAGE }, 400);
      }
      const guestUserId = catalog.isKiosk ? null : await requestGuestUserId(c);
      if (catalog.reservationsRequireAccount && !catalog.isKiosk && !guestUserId) {
        return c.json({ success: false, message: CARD_RESERVATION_ACCOUNT_REQUIRED_MESSAGE }, 401);
      }
      if (guestUserId && (await findOrgMembership(guestUserId, catalog.orgId))) {
        return c.json({ success: false, message: CARD_RESERVATION_OWN_ORG_MESSAGE }, 409);
      }
      if (await isGuestBlockedByOrg(catalog.orgId, guestKeyHash, guestUserId)) {
        return c.json({ success: false, message: GUEST_BLOCKED_RESERVATION_MESSAGE }, 409);
      }
      const result = await db.transaction((tx) =>
        createCardReservations(tx, {
          catalog,
          scope: shopCatalogScope(catalog),
          request: parsed.data,
          guestKeyHash,
          guestUserId,
        }),
      );
      switch (result.status) {
        case "card-not-found":
          return c.json({ success: false, message: CARD_RESERVATION_CARD_NOT_FOUND_MESSAGE }, 409);
        case "already-reserved":
          return c.json({ success: false, message: CARD_RESERVATION_ALREADY_RESERVED_MESSAGE }, 409);
        case "queue-full":
          return c.json({ success: false, message: CARD_RESERVATION_QUEUE_FULL_MESSAGE }, 409);
        case "guest-limit-reached":
          return c.json({ success: false, message: CARD_RESERVATION_GUEST_LIMIT_MESSAGE }, 429);
        case "account-required":
          return c.json({ success: false, message: CARD_RESERVATION_ACCOUNT_REQUIRED_MESSAGE }, 401);
        case "created":
          if (guestUserId) {
            watchCustomerOrgInBackground(guestUserId, catalog.orgId);
            sendCreatedReservationStatusMessageInBackground(
              catalog.orgId,
              guestUserId,
              result.requestGuid,
            );
          }
          emitToOrg(catalog.orgId, CARD_RESERVATIONS_CHANGED_EVENT, result.changed);
          scheduleMarketplaceStockSync(catalog.orgId);
          if (result.changed.createdReservation) {
            notifyCardReservationRequested(
              catalog.orgId,
              result.changed.createdReservation.guestName,
              result.changed.createdReservation.cardNames.length,
            );
            void sendCardReservationCreatedDiscordNotification({
              orgId: catalog.orgId,
              catalogName: catalog.name,
              ...result.changed.createdReservation,
            });
          }
          return c.json({ success: true, data: result.created });
      }
    })
    .delete("/reservations/requests/:requestGuid", async (c) => {
      const catalog = await resolveCatalog(c);
      if (!catalog) return invalidLink(c);
      const requestGuid = c.req.param("requestGuid");
      return cancelForGuest(c, catalog, isUuid(requestGuid) ? { kind: "request", requestGuid } : null);
    })
    .delete("/reservations/:guid", async (c) => {
      const catalog = await resolveCatalog(c);
      if (!catalog) return invalidLink(c);
      const reservationGuid = c.req.param("guid");
      return cancelForGuest(
        c,
        catalog,
        isUuid(reservationGuid) ? { kind: "reservation", reservationGuid } : null,
      );
    });
}
