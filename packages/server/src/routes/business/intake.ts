import {
  acceptedIntakeCardCosts,
  creditOfferFor,
  intakeReferenceSearch,
  isBelowBuylistMinimum,
  INTAKE_LOTS_LIST_LIMIT,
  INTAKE_NOTES_MAX_LENGTH,
  INTAKE_LANG_MAX_LENGTH,
  INTAKE_PAYOUT_METHODS,
  INTAKE_TEXT_MAX_LENGTH,
  SET_NAME_MAX_LENGTH,
  roundCurrency,
  type BulkJobQueued,
  type IntakeAcceptInput,
  type IntakeCancelInput,
  type IntakeTransferInput,
  type IntakeTransferResult,
  type BusinessAccess,
  type IntakeGoneCardPage,
  type IntakeLot,
  type PagedList,
  type IntakeLotCard,
  type IntakeLotDetail,
  type IntakeLotReceipt,
  type IntakeCreated,
  type IntakeReopenResult,
  type IntakeLotInput,
  type IntakePayoutMethod,
  INTAKE_LOT_STATUSES,
} from "@magic-vault/shared";
import { and, desc, eq, ilike, or, sql } from "drizzle-orm";
import { Hono } from "hono";
import {
  collectionCards,
  collections,
  intakeLots,
  unmatchedCards,
} from "../../db/schema";
import { collectionNameTaken } from "../collections/shared";
import { collectionCreationLimitMessage } from "../../lib/collection-limit";
import { logActivity } from "../../lib/activity-log";
import { loadBusinessSettings } from "../../lib/business-access";
import { UUID_PATTERN } from "../../lib/constants/validation";
import {
  containsLikePattern,
  parseBusinessListSearch,
  parseBusinessListStatus,
} from "../../lib/business-list-search";
import { parsePageParams } from "../../lib/paging";
import type { IntakeLotRow } from "../../lib/interfaces/business";
import type { IntakeAcceptJobPlan } from "../../lib/interfaces/bulk-jobs";
import { findBulkJobForSubject } from "../../lib/bulk-jobs/jobs";
import {
  BulkJobStarter,
  isLargeBulkAction,
  runsLargeBulkActionsInBackground,
} from "../../lib/bulk-jobs/queue";
import {
  BULK_JOB_IN_PROGRESS_MESSAGE,
  INTAKE_LOCKING_BULK_JOB_KINDS,
} from "../../lib/constants/bulk-jobs";
import {
  applyIntakeAcceptCards,
  loadIntakeAcceptCardOrder,
  markIntakeLotAccepted,
} from "../../lib/intake-accept";
import type { Transaction } from "../../db";
import {
  createIntakeCollection,
  findIntakeLot,
  findNextUnreviewedLotCard,
  hideIntakeCardCosts,
  intakeLotCardsWhere,
  loadIntakeCardContext,
  loadIntakeLotCardCounts,
  loadIntakeLotCardPrices,
  loadIntakeLotPageWindow,
  loadIntakeLotSummaries,
  loadUnreviewedLotCards,
  retireIntakeCollection,
  loadIntakeLotCards,
  selectIntakeLots,
  summarizeIntakeCards,
  summarizeIntakePrices,
  toIntakeLot,
  toBuySourceType,
  buyUsesOffers,
  withoutIntakeOffer,
} from "../../lib/intake";
import { loadOrgPricing } from "../../lib/price-source";
import { deleteScanImages } from "../../lib/scan-images";
import { emitToOrg, emitToSession } from "../../lib/session-stream";
import {
  requireAuth,
  requireOrg,
  type AppEnv,
} from "../../middleware/auth";
import {
  businessQuery,
  cleanText,
  notFound,
  pricingCurrency,
  readJson,
  toMoney,
} from "./shared";
import { withCardAudit } from "../../lib/audit/card-changes";
import { afterTransactionCommit } from "../../db/after-commit";
import { isBusinessWorkflowEnabled } from "../../lib/business-workflow-flag";
import {
  intakeHasNothingToMove,
  openIntakeMoveFailure,
  openIntakeTargetFailure,
  pointOpenIntakeAt,
} from "../../lib/intake-collection-change";
import {
  countIntakeGoneCards,
  loadIntakeGoneCards,
  unrecordedIntakeCardCount,
} from "../../lib/intake-gone-cards";
import type { IntakeGoneCardAccess } from "../../lib/interfaces/intake-gone-cards";
import { loadIntakeReopenPreview, reopenIntake } from "../../lib/intake-reopen";
import {
  announceRestoredCards,
  keepRemovedCards,
  rememberDetachedCards,
} from "../../lib/removed-cards";
import { takeCardsOutOfPublicLocationsForCollection } from "../../lib/private-inventory";
import {
  BUSINESS_FORBIDDEN_RESULT,
  BUSINESS_UPGRADE_REQUIRED_RESULT,
  INTAKE_LOT_NOT_FOUND_MESSAGE,
} from "../../lib/constants/business";

function intakeGoneCardAccess(access: BusinessAccess): IntakeGoneCardAccess {
  return {
    canViewCosts: access.canViewCosts,
    canViewSales: !access.isLocked && access.canViewSales,
  };
}

async function loadIntakeLotDetail(
  tx: Transaction,
  orgId: string,
  row: IntakeLotRow,
  canViewCosts: boolean,
): Promise<IntakeLotDetail> {
  if (row.status !== "open") {
    const counts = await loadIntakeLotCardCounts(tx, row);
    return {
      ...(await toIntakeLot(row, null, canViewCosts)),
      cardCount: counts.cardCount,
      cardsInSource: counts.cardsInSource,
      belowMinimumScanIds: [],
    };
  }
  const settings = await loadBusinessSettings(tx, orgId);
  const pricedCards = await loadIntakeLotCardPrices(
    tx,
    [row.id],
    await loadOrgPricing(tx, orgId),
  );
  const lot = await toIntakeLot(
    row,
    summarizeIntakePrices(pricedCards, settings.buylist),
    canViewCosts,
  );
  const { cardsInSource } = await loadIntakeLotCardCounts(tx, row);
  return {
    ...lot,
    cardCount: pricedCards.length,
    cardsInSource,
    belowMinimumScanIds: !buyUsesOffers(row) ? [] : pricedCards
      .filter(
        (card) =>
          card.manualOffer === null &&
          isBelowBuylistMinimum(card.marketPrice, settings.buylist),
      )
      .map((card) => card.scanId),
  };
}

async function toLiveIntakeLots(
  tx: Transaction,
  orgId: string,
  rows: IntakeLotRow[],
  canViewCosts: boolean,
): Promise<IntakeLot[]> {
  const settings = await loadBusinessSettings(tx, orgId);
  const pricing = await loadOrgPricing(tx, orgId);
  const summaries = await loadIntakeLotSummaries(
    tx,
    rows.filter((row) => row.status === "open").map((row) => row.id),
    pricing,
    settings.buylist,
  );
  return Promise.all(
    rows.map((row) =>
      toIntakeLot(row, summaries.get(row.id) ?? null, canViewCosts),
    ),
  );
}

export const intakeRoute = new Hono<AppEnv>()
  .get("/intake", requireAuth, requireOrg, (c) => {
    const params = parsePageParams(c);
    const search = parseBusinessListSearch(c);
    const status = parseBusinessListStatus(c, INTAKE_LOT_STATUSES);
    return businessQuery(c, async (tx, access, audit) => {
      const orgId = c.get("orgId");
      const pattern = search ? containsLikePattern(search) : null;
      const reference = search ? intakeReferenceSearch(search) : null;
      const live = and(
        eq(intakeLots.isDeleted, false),
        status ? eq(intakeLots.status, status) : undefined,
        pattern
          ? or(
              ilike(intakeLots.customerName, pattern),
              ilike(intakeLots.customerContact, pattern),
              ilike(intakeLots.notes, pattern),
              reference ? sql`${intakeLots.guid}::text LIKE ${`${reference}%`}` : undefined,
            )
          : undefined,
      );
      const lotsWhere = and(eq(intakeLots.orgId, orgId), live);
      const window = await loadIntakeLotPageWindow(tx, orgId, lotsWhere, params);
      const rows = window.total > window.offset
        ? await selectIntakeLots(tx)
            .where(lotsWhere)
            .orderBy(desc(intakeLots.createdAt), desc(intakeLots.id))
            .limit(window.pageSize)
            .offset(window.offset)
        : [];
      const data: PagedList<IntakeLot> = {
        items: await toLiveIntakeLots(tx, orgId, rows, access.canViewCosts),
        total: window.total,
        page: window.page,
        pageSize: window.pageSize,
      };
      return { success: true, data };
    });
  })
  .get("/intake/open", requireAuth, requireOrg, (c) =>
    businessQuery(c, async (tx, access, audit) => {
      const orgId = c.get("orgId");
      const rows = await selectIntakeLots(tx)
        .where(
          and(
            eq(intakeLots.orgId, orgId),
            eq(intakeLots.status, "open"),
            eq(intakeLots.isDeleted, false),
          ),
        )
        .orderBy(desc(intakeLots.createdAt))
        .limit(INTAKE_LOTS_LIST_LIMIT);
      return {
        success: true,
        data: await toLiveIntakeLots(tx, orgId, rows, access.canViewCosts),
      };
    }),
  )
  .post("/intake", requireAuth, requireOrg, async (c) => {
    const body = await readJson<IntakeLotInput>(c);
    const customerName = cleanText(body.customerName, INTAKE_TEXT_MAX_LENGTH);
    const collectionGuid = body.collectionGuid;
    const newCollection = body.newCollection;
    const validNew =
      !!newCollection &&
      typeof newCollection.gameGuid === "string" &&
      UUID_PATTERN.test(newCollection.gameGuid) &&
      typeof newCollection.lang === "string" &&
      newCollection.lang.length > 0 &&
      newCollection.lang.length <= INTAKE_LANG_MAX_LENGTH;
    const validExisting =
      typeof collectionGuid === "string" && UUID_PATTERN.test(collectionGuid);
    if (!customerName || validNew === validExisting) {
      return c.json({ success: false, message: "Invalid intake." }, 400);
    }
    let createdCollection = false;
    const response = await businessQuery(c, async (tx, access, audit) => {
      if (access.isLocked) return BUSINESS_UPGRADE_REQUIRED_RESULT;
      if (!access.canOpenIntakes) return BUSINESS_FORBIDDEN_RESULT;
      const orgId = c.get("orgId");
      const creationLimitMessage = validNew ? await collectionCreationLimitMessage(tx, orgId) : null;
      if (creationLimitMessage) return { success: false, message: creationLimitMessage };
      const collection = validNew
        ? await createIntakeCollection(tx, orgId, customerName, {
            gameGuid: newCollection!.gameGuid,
            lang: newCollection!.lang,
            name: cleanText(newCollection!.name, SET_NAME_MAX_LENGTH),
          })
        : await tx.query.collections.findFirst({
            where: (t, { eq, and }) =>
              and(
                eq(t.guid, collectionGuid!),
                eq(t.orgId, orgId),
                eq(t.isDeleted, false),
              ),
            columns: { id: true, guid: true, name: true },
          });
      if (!collection) {
        return notFound(validNew ? "Game not found." : "Collection not found.");
      }
      const open = await tx.query.intakeLots.findFirst({
        where: and(
          eq(intakeLots.collectionId, collection.id),
          eq(intakeLots.status, "open"),
          eq(intakeLots.isDeleted, false),
        ),
        columns: { id: true },
      });
      if (open) {
        return {
          success: false,
          message:
            "That collection already has an open intake lot. Accept or cancel it first.",
        };
      }
      const destinationGuid = body.destinationStorageLocationGuid;
      const destination =
        typeof destinationGuid === "string" && UUID_PATTERN.test(destinationGuid)
          ? await tx.query.storageLocations.findFirst({
              where: (t, { eq, and }) =>
                and(eq(t.guid, destinationGuid), eq(t.orgId, orgId), eq(t.isDeleted, false)),
              columns: { id: true },
            })
          : null;
      if (destinationGuid && !destination) return notFound("Storage location not found.");
      const [created] = await tx
        .insert(intakeLots)
        .values({
          orgId,
          collectionId: collection.id,
          ownsCollection: validNew,
          sourceType: toBuySourceType(body.sourceType),
          destinationLocationId: destination?.id ?? null,
          customerName,
          customerContact: cleanText(
            body.customerContact,
            INTAKE_TEXT_MAX_LENGTH,
          ),
          notes: cleanText(body.notes, INTAKE_NOTES_MAX_LENGTH),
          createdByUserId: c.get("userId"),
        })
        .returning({ guid: intakeLots.guid });
      await logActivity(audit, {
        action: "intake.created",
        summary: customerName,
        details: { lotGuid: created.guid, collectionName: collection.name },
      });
      createdCollection = validNew;
      const data: IntakeCreated = { guid: created.guid!, collectionGuid: collection.guid! };
      return { success: true, data };
    });
    if (createdCollection && response.status === 200) {
      emitToOrg(c.get("orgId"), "collections_changed", {});
    }
    return response;
  })
  .get("/intake/:guid", requireAuth, requireOrg, async (c) => {
    const canReopenIntakes = await isBusinessWorkflowEnabled(c);
    return businessQuery(c, async (tx, access) => {
      const orgId = c.get("orgId");
      const row = await findIntakeLot(tx, orgId, c.req.param("guid"));
      if (!row) return notFound(INTAKE_LOT_NOT_FOUND_MESSAGE);
      const data: IntakeLotDetail = {
        ...(await loadIntakeLotDetail(tx, orgId, row, access.canViewCosts)),
        ...(canReopenIntakes && row.status === "cancelled" && access.canCancelIntakes
          ? { reopen: await loadIntakeReopenPreview(tx, orgId, row) }
          : {}),
      };
      return { success: true, data };
    });
  })
  .get("/intake/:guid/cards", requireAuth, requireOrg, (c) => {
    const params = parsePageParams(c);
    return businessQuery(c, async (tx, access, audit) => {
      const orgId = c.get("orgId");
      const row = await findIntakeLot(tx, orgId, c.req.param("guid"));
      if (!row) return notFound(INTAKE_LOT_NOT_FOUND_MESSAGE);
      const [{ total }] = await tx
        .select({ total: sql<number>`count(*)::int` })
        .from(collectionCards)
        .innerJoin(collections, eq(collections.id, collectionCards.collectionId))
        .where(intakeLotCardsWhere(row.id));
      const pageCount = Math.max(Math.ceil(total / params.pageSize), 1);
      const page = Math.min(params.page ?? 1, pageCount);
      const settings = await loadBusinessSettings(tx, orgId);
      const cards = await loadIntakeLotCards(
        tx,
        row.id,
        await loadOrgPricing(tx, orgId),
        settings.buylist,
        { limit: params.pageSize, offset: (page - 1) * params.pageSize },
      );
      const shownCards = buyUsesOffers(row) ? cards : cards.map(withoutIntakeOffer);
      const data: PagedList<IntakeLotCard> = {
        items: access.canViewCosts ? shownCards : shownCards.map(hideIntakeCardCosts),
        total,
        page,
        pageSize: params.pageSize,
      };
      return { success: true, data };
    });
  })
  .get("/intake/:guid/gone-cards", requireAuth, requireOrg, (c) => {
    const params = parsePageParams(c);
    return businessQuery(c, async (tx, access) => {
      const orgId = c.get("orgId");
      const row = await findIntakeLot(tx, orgId, c.req.param("guid"));
      if (!row) return notFound(INTAKE_LOT_NOT_FOUND_MESSAGE);
      const total = await countIntakeGoneCards(tx, orgId, row.id);
      const { cardCount } = await loadIntakeLotCardCounts(tx, row);
      const pageCount = Math.max(Math.ceil(total / params.pageSize), 1);
      const page = Math.min(params.page ?? 1, pageCount);
      const data: IntakeGoneCardPage = {
        items:
          total === 0
            ? []
            : await loadIntakeGoneCards(tx, orgId, row.id, intakeGoneCardAccess(access), {
                limit: params.pageSize,
                offset: (page - 1) * params.pageSize,
              }),
        total,
        page,
        pageSize: params.pageSize,
        unrecordedCount: unrecordedIntakeCardCount(row, cardCount, total),
      };
      return { success: true, data };
    });
  })
  .get("/intake/:guid/receipt", requireAuth, requireOrg, (c) =>
    businessQuery(c, async (tx, access, audit) => {
      const orgId = c.get("orgId");
      const row = await findIntakeLot(tx, orgId, c.req.param("guid"));
      if (!row) return notFound(INTAKE_LOT_NOT_FOUND_MESSAGE);
      const settings = await loadBusinessSettings(tx, orgId);
      const cards = await loadIntakeLotCards(
        tx,
        row.id,
        await loadOrgPricing(tx, orgId),
        settings.buylist,
      );
      const shownCards = buyUsesOffers(row) ? cards : cards.map(withoutIntakeOffer);
      const data: IntakeLotReceipt = {
        ...(await loadIntakeLotDetail(tx, orgId, row, access.canViewCosts)),
        cards: access.canViewCosts ? shownCards : shownCards.map(hideIntakeCardCosts),
        ...(row.status === "accepted"
          ? { goneCards: await loadIntakeGoneCards(tx, orgId, row.id, intakeGoneCardAccess(access)) }
          : {}),
      };
      return { success: true, data };
    }),
  )
  .get("/intake/:guid/cards/next-unreviewed", requireAuth, requireOrg, (c) =>
    businessQuery(c, async (tx, access, audit) => {
      const row = await findIntakeLot(tx, c.get("orgId"), c.req.param("guid"));
      if (!row) return notFound(INTAKE_LOT_NOT_FOUND_MESSAGE);
      return { success: true, data: await findNextUnreviewedLotCard(tx, row.id) };
    }),
  )
  .get("/intake/:guid/cards/unreviewed", requireAuth, requireOrg, (c) =>
    businessQuery(c, async (tx, access, audit) => {
      const row = await findIntakeLot(tx, c.get("orgId"), c.req.param("guid"));
      if (!row) return notFound(INTAKE_LOT_NOT_FOUND_MESSAGE);
      const page = Math.max(Number.parseInt(c.req.query("page") ?? "", 10) || 0, 0);
      return {
        success: true,
        data: await loadUnreviewedLotCards(tx, row.id, page),
      };
    }),
  )
  .get("/intake/:guid/cards/:scanId/context", requireAuth, requireOrg, (c) => {
    const scanId = c.req.param("scanId");
    if (!UUID_PATTERN.test(scanId)) {
      return c.json({ success: false, message: "Invalid card id." }, 400);
    }
    return businessQuery(c, async (tx, access, audit) => {
      const row = await findIntakeLot(tx, c.get("orgId"), c.req.param("guid"));
      if (!row) return notFound(INTAKE_LOT_NOT_FOUND_MESSAGE);
      return {
        success: true,
        data: await loadIntakeCardContext(
          tx,
          row.id,
          scanId,
          c.req.query("unreviewedOnly") === "true",
        ),
      };
    });
  })
  .post("/intake/:guid/accept", requireAuth, requireOrg, async (c) => {
    const body = await readJson<IntakeAcceptInput>(c);
    const payoutMethod = body.payoutMethod;
    if (!INTAKE_PAYOUT_METHODS.includes(payoutMethod as IntakePayoutMethod)) {
      return c.json({ success: false, message: "Invalid payout." }, 400);
    }
    const override =
      body.totalOverride == null ? null : toMoney(body.totalOverride);
    if (body.totalOverride != null && override === null) {
      return c.json({ success: false, message: "Invalid total." }, 400);
    }
    const acceptsInBackground = await runsLargeBulkActionsInBackground(c);
    const jobs = new BulkJobStarter();
    const response = await businessQuery(c, async (tx, access, audit) => {
      if (!access.canAcceptIntake) return BUSINESS_FORBIDDEN_RESULT;
      const orgId = c.get("orgId");
      const row = await findIntakeLot(tx, orgId, c.req.param("guid"));
      if (!row) return notFound(INTAKE_LOT_NOT_FOUND_MESSAGE);
      if (row.status !== "open") {
        return { success: false, message: "This intake is already closed." };
      }
      const runningJob = await findBulkJobForSubject(tx, orgId, row.guid!, INTAKE_LOCKING_BULK_JOB_KINDS);
      if (runningJob) {
        if (runningJob.kind !== "intakeAccept") {
          return { success: false, message: BULK_JOB_IN_PROGRESS_MESSAGE };
        }
        const data: BulkJobQueued = { queuedJob: await jobs.retry(tx, runningJob) };
        return { success: true, data };
      }
      const usesOffers = buyUsesOffers(row);
      if (!usesOffers && override === null) {
        return { success: false, message: "Enter what you paid for this product." };
      }
      const settings = await loadBusinessSettings(tx, orgId);
      const pricing = await loadOrgPricing(tx, orgId);
      const currency = pricingCurrency(pricing);
      const cards = await loadIntakeLotCards(
        tx,
        row.id,
        pricing,
        settings.buylist,
      );
      const summary = summarizeIntakeCards(cards, settings.buylist);
      const cashTotal = override ?? summary.cashOffer;
      const acceptedPayoutMethod = usesOffers ? (payoutMethod as IntakePayoutMethod) : "cash";
      const creditTotal = usesOffers ? creditOfferFor(cashTotal, settings.buylist) : null;
      const paidTotal =
        acceptedPayoutMethod === "credit" && creditTotal !== null
          ? creditTotal
          : roundCurrency(cashTotal);
      const costs = acceptedIntakeCardCosts({
        cards,
        usesOffers,
        totalOverride: override,
        payoutMethod: acceptedPayoutMethod,
        paidTotal,
      });
      const now = new Date();
      const costByScanId = new Map(
        cards.map((card, i) => [card.scanId, costs[i]]),
      );
      const orderedCards = (
        await loadIntakeAcceptCardOrder(tx, orgId, row.id)
      ).filter((card) => costByScanId.has(card.scanId));
      const plan: IntakeAcceptJobPlan = {
        kind: "intakeAccept",
        lotId: row.id,
        destinationLocationId: row.destinationLocationId,
        payoutMethod: acceptedPayoutMethod,
        marketTotal: summary.marketTotal,
        cashOffer: usesOffers ? cashTotal : null,
        creditOffer: creditTotal,
        paidTotal,
        currency,
        acquiredAt: now.toISOString(),
        items: orderedCards.map((card) => [card.id, costByScanId.get(card.scanId) ?? 0]),
      };
      if (acceptsInBackground && isLargeBulkAction(orderedCards.length)) {
        const queuedJob = await jobs.queue(tx, c, {
          subjectGuid: row.guid!,
          subjectName: row.customerName,
          plan,
        });
        const data: BulkJobQueued = { queuedJob };
        return { success: true, data };
      }
      await applyIntakeAcceptCards(tx, audit, {
        orgId,
        currency,
        acquiredAt: now,
        destinationLocationId: row.destinationLocationId,
        rows: orderedCards.map((card) => ({
          scanId: card.scanId,
          cost: costByScanId.get(card.scanId) ?? 0,
        })),
      });
      await markIntakeLotAccepted(tx, audit, row, plan, c.get("userId"));
      return { success: true, data: null };
    });
    jobs.startAfterCommit();
    return response;
  })
  .post("/intake/:guid/transfer", requireAuth, requireOrg, async (c) => {
    const body = await readJson<IntakeTransferInput>(c);
    const newName = cleanText(body.newCollectionName, SET_NAME_MAX_LENGTH);
    const targetGuid =
      typeof body.targetCollectionGuid === "string" &&
      UUID_PATTERN.test(body.targetCollectionGuid)
        ? body.targetCollectionGuid
        : null;
    if (!newName === !targetGuid) {
      return c.json({ success: false, message: "Choose a collection." }, 400);
    }
    const transfersInBackground = await runsLargeBulkActionsInBackground(c);
    const canChangeOpenIntakes = await isBusinessWorkflowEnabled(c);
    const jobs = new BulkJobStarter();
    let committed = false;
    let sourceGuid: string | null = null;
    let movedScanIds: string[] = [];
    const response = await businessQuery(c, async (tx, access, audit) => {
      if (!access.canAcceptIntake) return BUSINESS_FORBIDDEN_RESULT;
      const orgId = c.get("orgId");
      const row = await findIntakeLot(tx, orgId, c.req.param("guid"));
      if (!row) return notFound(INTAKE_LOT_NOT_FOUND_MESSAGE);
      const isOpenIntake = row.status === "open" && canChangeOpenIntakes;
      if (row.status !== "accepted" && !isOpenIntake) {
        return { success: false, message: "Finish the intake before moving its cards." };
      }
      if (isOpenIntake && access.isLocked) return BUSINESS_UPGRADE_REQUIRED_RESULT;
      const openIntakeFailure = isOpenIntake ? await openIntakeMoveFailure(tx, orgId, row) : null;
      if (openIntakeFailure) return { success: false, message: openIntakeFailure };
      const runningJob = await findBulkJobForSubject(tx, orgId, row.guid!, ["intakeTransfer"]);
      if (runningJob) {
        if (runningJob.plan.kind !== "intakeTransfer") return notFound(INTAKE_LOT_NOT_FOUND_MESSAGE);
        const data: IntakeTransferResult & BulkJobQueued = {
          moved: runningJob.totalCount,
          collectionGuid: runningJob.plan.targetCollectionGuid,
          sourceDeleted: false,
          queuedJob: await jobs.retry(tx, runningJob),
        };
        return { success: true, data };
      }
      const source = await tx.query.collections.findFirst({
        where: eq(collections.id, row.collectionId),
        columns: { id: true, gameId: true, lang: true },
      });
      if (!source) return notFound("Collection not found.");
      let target: { id: number; guid: string | null; name: string } | undefined;
      if (newName) {
        const creationLimitMessage = await collectionCreationLimitMessage(tx, orgId);
        if (creationLimitMessage) {
          return { success: false, message: creationLimitMessage };
        }
        if (await collectionNameTaken(tx, orgId, newName)) {
          return {
            success: false,
            message: `A collection named "${newName}" already exists.`,
          };
        }
        [target] = await tx
          .insert(collections)
          .values({
            name: newName,
            orgId,
            gameId: source.gameId,
            lang: source.lang,
            isActive: false,
          })
          .returning({ id: collections.id, guid: collections.guid, name: collections.name });
      } else {
        const found = await tx.query.collections.findFirst({
          where: and(
            eq(collections.guid, targetGuid!),
            eq(collections.orgId, orgId),
            eq(collections.isDeleted, false),
          ),
          columns: { id: true, guid: true, gameId: true, name: true, sortsByGame: true },
        });
        if (!found || found.id === source.id) {
          return notFound("Collection not found.");
        }
        const targetFailure = isOpenIntake ? await openIntakeTargetFailure(tx, row, found) : null;
        if (targetFailure) return { success: false, message: targetFailure };
        const canChangeGame = isOpenIntake && (await intakeHasNothingToMove(tx, row));
        if (found.gameId !== source.gameId && !canChangeGame) {
          return {
            success: false,
            message: "Choose a collection for the same game.",
          };
        }
        target = found;
      }
      const transferredCardsWhere = and(
        row.ownsCollection ? undefined : eq(collectionCards.intakeLotId, row.id),
        eq(collectionCards.collectionId, source.id),
        eq(collectionCards.orgId, orgId),
      )!;
      const deleteSource = (isOpenIntake || body.deleteSource === true) && row.ownsCollection;
      if (transfersInBackground) {
        const cardIds = await tx
          .select({ id: collectionCards.id })
          .from(collectionCards)
          .where(transferredCardsWhere)
          .orderBy(collectionCards.id);
        if (isLargeBulkAction(cardIds.length)) {
          if (isOpenIntake) {
            await pointOpenIntakeAt(tx, orgId, row, { id: target.id, guid: target.guid!, isNew: !!newName });
          }
          const queuedJob = await jobs.queue(tx, c, {
            subjectGuid: row.guid!,
            subjectName: row.customerName,
            targetGuid: target.guid,
            targetName: target.name,
            plan: {
              kind: "intakeTransfer",
              lotId: row.id,
              sourceCollectionId: source.id,
              sourceCollectionGuid: row.collectionGuid!,
              targetCollectionId: target.id,
              targetCollectionGuid: target.guid!,
              ownsCollection: row.ownsCollection,
              deleteSource,
              ...(isOpenIntake ? { changesOpenIntake: true } : {}),
              items: cardIds.map((card) => card.id),
            },
          });
          committed = true;
          const data: IntakeTransferResult & BulkJobQueued = {
            moved: cardIds.length,
            collectionGuid: target.guid!,
            sourceDeleted: false,
            queuedJob,
          };
          return { success: true, data };
        }
      }
      const moved = await withCardAudit(tx, audit, { where: transferredCardsWhere }, async () => {
        await takeCardsOutOfPublicLocationsForCollection(
          tx,
          target!.id,
          sql`cc.org_id = ${orgId} AND cc.collection_id = ${source.id} ${
            row.ownsCollection ? sql`` : sql`AND cc.intake_lot_id = ${row.id}`
          }`,
        );
        return tx
          .update(collectionCards)
          .set({ collectionId: target!.id, binNumber: null, updatedAt: new Date() })
          .where(transferredCardsWhere)
          .returning({ guid: collectionCards.guid });
      });
      if (row.ownsCollection) {
        await tx
          .update(unmatchedCards)
          .set({ collectionId: target!.id, binNumber: null })
          .where(
            and(
              eq(unmatchedCards.collectionId, source.id),
              eq(unmatchedCards.isDeleted, false),
            ),
          );
      }
      if (isOpenIntake) {
        await pointOpenIntakeAt(tx, orgId, row, { id: target!.id, guid: target!.guid!, isNew: !!newName });
      }
      if (deleteSource) {
        await retireIntakeCollection(tx, orgId, source.id);
      }
      const sourceRow = await tx.query.collections.findFirst({
        where: eq(collections.id, source.id),
        columns: { isDeleted: true },
      });
      await logActivity(audit, {
        action: isOpenIntake ? "intake.collectionChanged" : "intake.transferred",
        summary: row.customerName,
        details: {
          lotGuid: row.guid,
          cards: moved.length,
          collectionGuid: target!.guid,
        },
      });
      sourceGuid = row.collectionGuid;
      movedScanIds = moved.map((m) => m.guid!);
      committed = true;
      const data: IntakeTransferResult = {
        moved: moved.length,
        collectionGuid: target!.guid!,
        sourceDeleted: sourceRow?.isDeleted ?? false,
      };
      return { success: true, data };
    });
    jobs.startAfterCommit();
    if (committed && response.status === 200) {
      const orgId = c.get("orgId");
      const fromGuid = sourceGuid as string | null;
      if (fromGuid && movedScanIds.length > 0) {
        emitToSession(orgId, fromGuid, "cards_removed", { scanIds: movedScanIds });
      }
      emitToOrg(orgId, "collections_changed", {});
    }
    return response;
  })
  .post("/intake/:guid/cancel", requireAuth, requireOrg, async (c) => {
    const body = await readJson<IntakeCancelInput>(c);
    const removeCards = body.removeCards === true;
    const cancelsInBackground = removeCards && (await runsLargeBulkActionsInBackground(c));
    const jobs = new BulkJobStarter();
    let removed: { collectionGuid: string; scanIds: string[] } | null = null;
    let imageKeys: (string | null)[] = [];
    let committed = false;
    const response = await businessQuery(c, async (tx, access, audit) => {
      if (!access.canCancelIntakes) return BUSINESS_FORBIDDEN_RESULT;
      const orgId = c.get("orgId");
      const row = await findIntakeLot(tx, orgId, c.req.param("guid"));
      if (!row) return notFound(INTAKE_LOT_NOT_FOUND_MESSAGE);
      if (row.status !== "open") {
        return { success: false, message: "This intake is already closed." };
      }
      const runningJob = await findBulkJobForSubject(tx, orgId, row.guid!, INTAKE_LOCKING_BULK_JOB_KINDS);
      if (runningJob) {
        if (runningJob.kind !== "intakeCancel") {
          return { success: false, message: BULK_JOB_IN_PROGRESS_MESSAGE };
        }
        const data: BulkJobQueued = { queuedJob: await jobs.retry(tx, runningJob) };
        return { success: true, data };
      }
      const lotCardsWhere = and(
        eq(collectionCards.intakeLotId, row.id),
        eq(collectionCards.orgId, orgId),
      )!;
      if (cancelsInBackground) {
        const cardIds = await tx
          .select({ id: collectionCards.id })
          .from(collectionCards)
          .where(lotCardsWhere)
          .orderBy(collectionCards.id);
        if (isLargeBulkAction(cardIds.length)) {
          const queuedJob = await jobs.queue(tx, c, {
            subjectGuid: row.guid!,
            subjectName: row.customerName,
            plan: {
              kind: "intakeCancel",
              lotId: row.id,
              collectionId: row.collectionId,
              collectionGuid: row.collectionGuid!,
              ownsCollection: row.ownsCollection,
              items: cardIds.map((card) => card.id),
            },
          });
          const data: BulkJobQueued = { queuedJob };
          return { success: true, data };
        }
      }
      const now = new Date();
      let removedCount = 0;
      if (removeCards) {
        await keepRemovedCards(
          tx,
          audit,
          { entityType: "intakeLot", entityId: sql`${String(row.id)}` },
          sql`cc.intake_lot_id = ${row.id}`,
        );
        const deleted = await tx
          .delete(collectionCards)
          .where(lotCardsWhere)
          .returning({
            guid: collectionCards.guid,
            imageKey: collectionCards.capturedImageKey,
            backImageKey: collectionCards.capturedBackImageKey,
          });
        removedCount = deleted.length;
        imageKeys = deleted.flatMap((d) => [d.imageKey, d.backImageKey]);
        removed = {
          collectionGuid: row.collectionGuid!,
          scanIds: deleted.map((d) => d.guid!),
        };
      } else {
        const detached = await tx
          .update(collectionCards)
          .set({ intakeLotId: null, updatedAt: now })
          .where(lotCardsWhere)
          .returning({ id: collectionCards.id });
        await rememberDetachedCards(
          audit,
          { entityType: "intakeLot", entityId: row.id },
          detached.map((card) => card.id),
        );
      }
      if (row.ownsCollection) {
        await retireIntakeCollection(tx, orgId, row.collectionId);
      }
      await tx
        .update(intakeLots)
        .set({
          status: "cancelled",
          closedByUserId: c.get("userId"),
          closedAt: now,
          updatedAt: now,
        })
        .where(eq(intakeLots.id, row.id));
      await logActivity(audit, {
        action: "intake.cancelled",
        summary: row.customerName,
        details: { lotGuid: row.guid, removedCards: removedCount },
      });
      committed = true;
      return { success: true, data: null };
    });
    jobs.startAfterCommit();
    const done = removed as { collectionGuid: string; scanIds: string[] } | null;
    if (committed && response.status === 200) {
      emitToOrg(c.get("orgId"), "collections_changed", {});
    }
    if (committed && response.status === 200 && done && done.scanIds.length > 0) {
      deleteScanImages(imageKeys);
      emitToSession(c.get("orgId"), done.collectionGuid, "cards_removed", {
        scanIds: done.scanIds,
      });
      emitToOrg(c.get("orgId"), "collections_changed", {
        guid: done.collectionGuid,
      });
    }
    return response;
  })
  .post("/intake/:guid/reopen", requireAuth, requireOrg, async (c) => {
    if (!(await isBusinessWorkflowEnabled(c))) return c.json(notFound(INTAKE_LOT_NOT_FOUND_MESSAGE));
    return businessQuery(c, async (tx, access, audit) => {
      if (access.isLocked) return BUSINESS_UPGRADE_REQUIRED_RESULT;
      if (!access.canCancelIntakes) return BUSINESS_FORBIDDEN_RESULT;
      const orgId = c.get("orgId");
      const row = await findIntakeLot(tx, orgId, c.req.param("guid"));
      if (!row) return notFound(INTAKE_LOT_NOT_FOUND_MESSAGE);
      const result = await reopenIntake(tx, audit, row);
      if (result.status === "failed") return { success: false, message: result.message };
      announceRestoredCards(tx, orgId, result.restoredCards);
      afterTransactionCommit(tx, () => emitToOrg(orgId, "collections_changed", {}));
      const data: IntakeReopenResult = { restoredCardCount: result.restoredCardCount };
      return { success: true, data };
    });
  })
  .delete("/intake/:guid", requireAuth, requireOrg, (c) =>
    businessQuery(c, async (tx, access, audit) => {
      if (!access.canCancelIntakes) return BUSINESS_FORBIDDEN_RESULT;
      const orgId = c.get("orgId");
      const row = await findIntakeLot(tx, orgId, c.req.param("guid"));
      if (!row) return notFound(INTAKE_LOT_NOT_FOUND_MESSAGE);
      if (row.status === "open") {
        return {
          success: false,
          message: "Finish or cancel the intake before deleting it.",
        };
      }
      await tx
        .update(intakeLots)
        .set({ isDeleted: true, updatedAt: new Date() })
        .where(eq(intakeLots.id, row.id));
      return { success: true, data: null };
    }),
  );
