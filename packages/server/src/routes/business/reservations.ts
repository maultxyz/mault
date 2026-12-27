import {
  CARD_RESERVATION_LIST_VIEW_PARAM,
  CARD_RESERVATION_LIST_VIEWS,
  CARD_RESERVATIONS_CHANGED_EVENT,
  ORDERS_CHANGED_EVENT,
  cardReservationBulkRequestSchema,
  cardReservationPickRequestSchema,
  type CardReservationBulkResult,
  type CardReservationListView,
  type CardReservationsChangedEvent,
  type CollectedCardReservations,
  type ReleasedCardReservations,
  type ReopenedCardReservations,
} from "@magic-vault/shared";
import { Hono, type Context } from "hono";
import {
  createCardReservationPick,
  collectCardReservations,
  listOwnerCardReservations,
  releaseCardReservations,
} from "../../lib/card-reservations";
import {
  BUSINESS_FORBIDDEN_RESULT,
  BUSINESS_UPGRADE_REQUIRED_RESULT,
  REOPEN_COLLECTION_GONE_MESSAGE,
} from "../../lib/constants/business";
import {
  CARD_RESERVATION_BULK_INVALID_MESSAGE,
  CARD_RESERVATION_CARD_GONE_MESSAGE,
  CARD_RESERVATION_CLOSED_NOT_FOUND_MESSAGE,
  CARD_RESERVATION_INVALID_VIEW_MESSAGE,
  CARD_RESERVATION_NOT_FOUND_MESSAGE,
  CARD_RESERVATION_NOT_HOLDER_MESSAGE,
  CARD_RESERVATION_NOT_REOPENABLE_MESSAGE,
  CARD_RESERVATION_NOTHING_TO_PULL_MESSAGE,
  CARD_RESERVATION_PICK_INVALID_MESSAGE,
} from "../../lib/constants/card-reservations";
import type {
  CardReservationSelection,
  CollectedCardReservationsResult,
} from "../../lib/interfaces/card-reservations";
import { afterTransactionCommit } from "../../db/after-commit";
import { isBusinessWorkflowEnabled } from "../../lib/business-workflow-flag";
import { runCardReservationBulkAction } from "../../lib/card-reservation-bulk";
import { reopenCardReservations } from "../../lib/card-reservation-reopen";
import { announceRestoredCards } from "../../lib/removed-cards";
import { deleteScanImages } from "../../lib/scan-images";
import { loadBusinessAccess } from "../../lib/business-access";
import { withoutGuestBlockedField } from "../../lib/guest-moderation";
import type { GuestModerationAction } from "../../lib/interfaces/guest-moderation";
import { isGuestModerationEnabled, moderateGuest } from "../guest-moderation";
import { emitToOrg, emitToSession } from "../../lib/session-stream";
import { requireAuth, requireOrg, type AppEnv } from "../../middleware/auth";
import { isUuid } from "../collections/cards-query";
import { parseBusinessListSearch } from "../../lib/business-list-search";
import { businessQuery, notFound } from "./shared";

function isListView(value: string): value is CardReservationListView {
  return (CARD_RESERVATION_LIST_VIEWS as readonly string[]).includes(value);
}

function reservationSelection(c: Context<AppEnv>): CardReservationSelection | null {
  const reservationGuid = c.req.param("guid");
  if (reservationGuid) return isUuid(reservationGuid) ? { kind: "reservation", reservationGuid } : null;
  const requestGuid = c.req.param("requestGuid");
  return requestGuid && isUuid(requestGuid) ? { kind: "request", requestGuid } : null;
}

async function releaseSelected(c: Context<AppEnv>) {
  const orgId = c.get("orgId");
  const selection = reservationSelection(c);
  let releasedCount = 0;
  const response = await businessQuery(c, async (tx, access, audit) => {
    if (!access.canManageReservations) return BUSINESS_FORBIDDEN_RESULT;
    releasedCount = selection
      ? await releaseCardReservations(tx, audit, { orgId, userId: c.get("userId"), selection })
      : 0;
    const data: ReleasedCardReservations = { releasedCount };
    return releasedCount > 0 ? { success: true, data } : notFound(CARD_RESERVATION_NOT_FOUND_MESSAGE);
  });
  if (releasedCount > 0 && response.status === 200) {
    emitToOrg(orgId, CARD_RESERVATIONS_CHANGED_EVENT, { createdReservation: null });
  }
  return response;
}

function announceCollectedCards(orgId: string, results: CollectedCardReservationsResult[]) {
  deleteScanImages(results.flatMap((result) => result.imageKeys));
  const scanIdsByCollection = new Map<string, string[]>();
  for (const card of results.flatMap((result) => result.removedCards)) {
    const scanIds = scanIdsByCollection.get(card.collectionGuid) ?? [];
    scanIds.push(card.scanId);
    scanIdsByCollection.set(card.collectionGuid, scanIds);
  }
  for (const [collectionGuid, scanIds] of scanIdsByCollection) {
    emitToSession(orgId, collectionGuid, "cards_removed", { scanIds });
    emitToOrg(orgId, "collections_changed", { guid: collectionGuid });
  }
}

async function collectSelected(c: Context<AppEnv>) {
  const orgId = c.get("orgId");
  const selection = reservationSelection(c);
  const outcome: { collected: CollectedCardReservationsResult | null } = { collected: null };
  const response = await businessQuery(c, async (tx, access, audit) => {
    if (!access.canManageReservations) return BUSINESS_FORBIDDEN_RESULT;
    if (!selection) return notFound(CARD_RESERVATION_NOT_FOUND_MESSAGE);
    const result = await collectCardReservations(tx, audit, { orgId, userId: c.get("userId"), selection });
    switch (result.status) {
      case "not-found":
        return notFound(CARD_RESERVATION_NOT_FOUND_MESSAGE);
      case "not-holder":
        return { success: false, message: CARD_RESERVATION_NOT_HOLDER_MESSAGE };
      case "card-gone":
        return { success: false, message: CARD_RESERVATION_CARD_GONE_MESSAGE };
      case "collected": {
        outcome.collected = result;
        const data: CollectedCardReservations = result.collected;
        return { success: true, data };
      }
    }
  });
  const { collected } = outcome;
  if (!collected || response.status !== 200) return response;
  announceCollectedCards(orgId, [collected]);
  emitToOrg(orgId, CARD_RESERVATIONS_CHANGED_EVENT, { createdReservation: null });
  return response;
}

async function reopenSelected(c: Context<AppEnv>) {
  if (!(await isBusinessWorkflowEnabled(c))) {
    return c.json(notFound(CARD_RESERVATION_CLOSED_NOT_FOUND_MESSAGE));
  }
  const orgId = c.get("orgId");
  const selection = reservationSelection(c);
  return businessQuery(c, async (tx, access, audit) => {
    if (access.isLocked) return BUSINESS_UPGRADE_REQUIRED_RESULT;
    if (!access.canManageReservations) return BUSINESS_FORBIDDEN_RESULT;
    if (!selection) return notFound(CARD_RESERVATION_CLOSED_NOT_FOUND_MESSAGE);
    const result = await reopenCardReservations(tx, audit, { orgId, userId: c.get("userId"), selection });
    switch (result.status) {
      case "not-found":
        return notFound(CARD_RESERVATION_CLOSED_NOT_FOUND_MESSAGE);
      case "collection-gone":
        return { success: false, message: REOPEN_COLLECTION_GONE_MESSAGE };
      case "cards-unavailable":
        return { success: false, message: CARD_RESERVATION_NOT_REOPENABLE_MESSAGE };
      case "reopened": {
        announceRestoredCards(tx, orgId, result.restoredCards);
        afterTransactionCommit(tx, () =>
          emitToOrg(orgId, CARD_RESERVATIONS_CHANGED_EVENT, { createdReservation: null }),
        );
        const data: ReopenedCardReservations = result.reopened;
        return { success: true, data };
      }
    }
  });
}

function moderateReservationGuest(c: Context<AppEnv>, action: GuestModerationAction) {
  const changed: CardReservationsChangedEvent = { createdReservation: null };
  return moderateGuest(c, {
    source: "cardReservationRequest",
    guid: c.req.param("requestGuid") ?? "",
    action,
    changedEvent: CARD_RESERVATIONS_CHANGED_EVENT,
    changedPayload: changed,
    forbiddenResponse: BUSINESS_FORBIDDEN_RESULT,
    canModerate: async (tx) =>
      (await loadBusinessAccess(tx, c.get("orgId"), c.get("orgRole"), c.get("userId"))).canManageReservations,
  });
}

export const reservationsRoute = new Hono<AppEnv>()
  .get("/reservations", requireAuth, requireOrg, async (c) => {
    const view = c.req.query(CARD_RESERVATION_LIST_VIEW_PARAM) ?? CARD_RESERVATION_LIST_VIEWS[0];
    if (!isListView(view)) {
      return c.json({ success: false, message: CARD_RESERVATION_INVALID_VIEW_MESSAGE }, 400);
    }
    const search = parseBusinessListSearch(c);
    const isGuestModerationOn = await isGuestModerationEnabled(c);
    const showsReopenable = await isBusinessWorkflowEnabled(c);
    return businessQuery(c, async (tx, access) => {
      if (!access.canManageReservations) return BUSINESS_FORBIDDEN_RESULT;
      const reservations = await listOwnerCardReservations(tx, c.get("orgId"), view, search, showsReopenable);
      return {
        success: true,
        data: isGuestModerationOn ? reservations : withoutGuestBlockedField(reservations),
      };
    });
  })
  .post("/reservations/bulk", requireAuth, requireOrg, async (c) => {
    if (!(await isBusinessWorkflowEnabled(c))) {
      return c.json(notFound(CARD_RESERVATION_NOT_FOUND_MESSAGE));
    }
    const parsed = cardReservationBulkRequestSchema.safeParse(await c.req.json().catch(() => null));
    if (!parsed.success) {
      return c.json({ success: false, message: CARD_RESERVATION_BULK_INVALID_MESSAGE }, 400);
    }
    const requestGuids = [...new Set(parsed.data.requestGuids)];
    return businessQuery(c, async (tx, access, audit) => {
      if (access.isLocked) return BUSINESS_UPGRADE_REQUIRED_RESULT;
      if (!access.canManageReservations) return BUSINESS_FORBIDDEN_RESULT;
      const orgId = c.get("orgId");
      const { updatedCount, collected, restoredCards } = await runCardReservationBulkAction(tx, audit, {
        action: parsed.data.action,
        orgId,
        userId: c.get("userId"),
        requestGuids,
      });
      if (updatedCount > 0) {
        announceRestoredCards(tx, orgId, restoredCards);
        afterTransactionCommit(tx, () => {
          announceCollectedCards(orgId, collected);
          emitToOrg(orgId, CARD_RESERVATIONS_CHANGED_EVENT, { createdReservation: null });
        });
      }
      const data: CardReservationBulkResult = {
        updatedCount,
        skippedCount: requestGuids.length - updatedCount,
      };
      return { success: true, data };
    });
  })
  .post("/reservations/requests/:requestGuid/block-guest", requireAuth, requireOrg, (c) =>
    moderateReservationGuest(c, "block"),
  )
  .post("/reservations/requests/:requestGuid/unblock-guest", requireAuth, requireOrg, (c) =>
    moderateReservationGuest(c, "unblock"),
  )
  .post("/reservations/requests/:requestGuid/report", requireAuth, requireOrg, (c) =>
    moderateReservationGuest(c, "report"),
  )
  .post("/reservations/requests/:requestGuid/pick", requireAuth, requireOrg, async (c) => {
    const requestGuid = c.req.param("requestGuid");
    const parsed = cardReservationPickRequestSchema.safeParse(await c.req.json().catch(() => null));
    if (!parsed.success || !isUuid(requestGuid)) {
      return c.json({ success: false, message: CARD_RESERVATION_PICK_INVALID_MESSAGE }, 400);
    }
    const orgId = c.get("orgId");
    let createdPick = false;
    const response = await businessQuery(c, async (tx, access, audit) => {
      if (access.isLocked) return BUSINESS_UPGRADE_REQUIRED_RESULT;
      if (!access.canManageReservations) return BUSINESS_FORBIDDEN_RESULT;
      const data = await createCardReservationPick(tx, audit, {
        orgId,
        userId: c.get("userId"),
        requestGuid,
        name: parsed.data.name,
      });
      if (!data) return { success: false, message: CARD_RESERVATION_NOTHING_TO_PULL_MESSAGE };
      createdPick = true;
      return { success: true, data };
    });
    if (createdPick && response.status === 200) {
      emitToOrg(orgId, ORDERS_CHANGED_EVENT, {});
      emitToOrg(orgId, CARD_RESERVATIONS_CHANGED_EVENT, { createdReservation: null });
    }
    return response;
  })
  .post("/reservations/requests/:requestGuid/release", requireAuth, requireOrg, releaseSelected)
  .post("/reservations/requests/:requestGuid/collect", requireAuth, requireOrg, collectSelected)
  .post("/reservations/requests/:requestGuid/reopen", requireAuth, requireOrg, reopenSelected)
  .post("/reservations/:guid/reopen", requireAuth, requireOrg, reopenSelected)
  .post("/reservations/:guid/release", requireAuth, requireOrg, releaseSelected)
  .post("/reservations/:guid/collect", requireAuth, requireOrg, collectSelected);
