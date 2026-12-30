import {
  cardTagChanges,
  type BulkJob,
  type CardCondition,
  type CardmarketCondition,
  type CardTag,
  type CardTagsChangedEvent,
  type CardsReviewedEvent,
  type PlayingCardWithDistance,
} from "@magic-vault/shared";
import { and, eq, sql } from "drizzle-orm";
import type { Context } from "hono";
import type { Transaction } from "../db";
import { collectionCards, collections } from "../db/schema";
import type { AppEnv } from "../middleware/auth";
import { toScannedCard } from "../routes/collections/shared";
import { logActivity } from "./activity-log";
import { withCardAudit } from "./audit/card-changes";
import type { BulkJobStarter } from "./bulk-jobs/queue";
import { findCatalogCardKeys } from "./card-catalog";
import { findFoilPrintings } from "./card-search/foil-printing";
import { BULK_JOB_CHUNK_SIZE, BULK_JOB_FOIL_CHUNK_SIZE } from "./constants/bulk-jobs";
import type { AuditRecorder } from "./interfaces/audit";
import type { CollectionMatchScope } from "./interfaces/card-search";
import type {
  AfterBulkJobCommit,
  BulkJobHandler,
  BulkJobPlanSettings,
  CollectionCardsJobAction,
  CollectionCardsJobPlan,
} from "./interfaces/bulk-jobs";
import { marketplaceListedTagsSql } from "./marketplace-listings";
import { priceUnpricedCardsSoon } from "./new-card-pricing";
import { takeCardsOutOfPublicLocationsForCollection } from "./private-inventory";
import { hydrateSavedCards, savedCardCatalogKeys, slimSavedCardSnapshots } from "./saved-cards";
import { keepCardsLeavingIntakes } from "./removed-cards";
import { deleteScanImages } from "./scan-images";
import { setScansCorrected } from "./scan-stats";
import { emitCollectionCardsChanged, emitToSession } from "./session-stream";
import { uuidArraySql } from "./sql-arrays";

function scanIdsWhere(orgId: string, scanIds: string[]) {
  return and(
    sql`${collectionCards.guid} = ANY(${uuidArraySql(scanIds)})`,
    eq(collectionCards.orgId, orgId),
  )!;
}

export async function setCardsCondition(
  tx: Transaction,
  audit: AuditRecorder,
  input: {
    orgId: string;
    collectionGuid: string;
    scanIds: string[];
    condition?: CardCondition;
    cardmarketCondition?: CardmarketCondition | null;
  },
): Promise<AfterBulkJobCommit> {
  const where = scanIdsWhere(input.orgId, input.scanIds);
  const cardmarketCondition =
    input.cardmarketCondition === undefined
      ? sql`CASE WHEN ${collectionCards.condition} = ${input.condition} THEN ${collectionCards.cardmarketCondition} ELSE NULL END`
      : input.cardmarketCondition;
  await withCardAudit(tx, audit, { where }, () =>
    tx
      .update(collectionCards)
      .set({ ...(input.condition && { condition: input.condition }), cardmarketCondition })
      .where(where),
  );
  return () => {
    emitToSession(input.orgId, input.collectionGuid, "cards_condition_changed", {
      scanIds: input.scanIds,
      condition: input.condition,
      ...(input.cardmarketCondition !== undefined && { cardmarketCondition: input.cardmarketCondition }),
    });
    priceUnpricedCardsSoon(input.orgId);
  };
}

export async function setCardsFoil(
  tx: Transaction,
  audit: AuditRecorder,
  input: {
    orgId: string;
    collectionGuid: string;
    scanIds: string[];
    foilType: string | null;
    scope: CollectionMatchScope | null;
  },
): Promise<AfterBulkJobCommit> {
  const isFoil = input.foilType !== null;
  const where = scanIdsWhere(input.orgId, input.scanIds);
  const swappedScans = await withCardAudit(tx, audit, { where }, async () => {
    const rows = await tx
      .update(collectionCards)
      .set({ isFoil, foilType: input.foilType })
      .where(where)
      .returning({
        id: collectionCards.id,
        guid: collectionCards.guid,
        card: collectionCards.card,
        scannedAt: collectionCards.scannedAt,
        binNumber: collectionCards.binNumber,
        isBinEmptied: sql<boolean>`${collectionCards.binEmptiedAt} IS NOT NULL`,
        isFoil: collectionCards.isFoil,
        foilType: collectionCards.foilType,
        condition: collectionCards.condition,
        language: collectionCards.language,
        isCorrected: collectionCards.isCorrected,
        lowConfidenceMatch: collectionCards.lowConfidenceMatch,
        isReviewed: collectionCards.isReviewed,
      });
    const scope = input.scope;
    if (!scope) return [];
    const currentCards = await hydrateSavedCards(
      rows.map((row) => ({ ...scope, card: row.card as PlayingCardWithDistance })),
      { includeRaw: true },
    );
    const foilPrintings = await findFoilPrintings(tx, scope.gameKey, currentCards, input.foilType);
    const swaps = rows.flatMap((row, i) => {
      const foilPrinting = foilPrintings[i];
      return foilPrinting ? [{ row, foilPrinting }] : [];
    });
    if (swaps.length === 0) return [];
    const inCatalog = await findCatalogCardKeys(
      swaps.flatMap(({ foilPrinting }) => savedCardCatalogKeys(scope, foilPrinting, null)),
    );
    const swappedCards = swaps.map(({ row, foilPrinting }) => ({
      id: row.id,
      card: slimSavedCardSnapshots(scope, foilPrinting, null, inCatalog).card,
      card_id: foilPrinting.id,
    }));
    await tx.execute(sql`
      UPDATE ${collectionCards} AS cc
      SET card = swapped.card, card_id = swapped.card_id
      FROM jsonb_to_recordset(${JSON.stringify(swappedCards)}::jsonb)
        AS swapped(id int, card jsonb, card_id text)
      WHERE cc.id = swapped.id AND cc.org_id = ${input.orgId}
    `);
    return swaps.map(({ row, foilPrinting }) => toScannedCard({ ...row, card: foilPrinting }));
  });
  return () => {
    emitToSession(input.orgId, input.collectionGuid, "cards_foil_changed", {
      scanIds: input.scanIds,
      isFoil,
      foilType: input.foilType,
    });
    for (const scan of swappedScans) {
      emitToSession(input.orgId, input.collectionGuid, "card_updated", scan);
    }
    priceUnpricedCardsSoon(input.orgId);
  };
}

export async function setCardsTags(
  tx: Transaction,
  audit: AuditRecorder,
  input: { orgId: string; collectionGuid: string; scanIds: string[]; tags: CardTag[]; enabled: boolean },
): Promise<{ changedScanIds: string[]; afterCommit: AfterBulkJobCommit }> {
  const changes = cardTagChanges(input.tags, input.enabled);
  const where = scanIdsWhere(input.orgId, input.scanIds);
  const rows = await withCardAudit(tx, audit, { where }, () =>
    tx
      .update(collectionCards)
      .set({
        isDownloaded: changes.isDownloaded,
        isReviewed: changes.reviewed,
        isAutoReviewed: changes.autoReviewed,
        isCorrected: changes.corrected,
        lowConfidenceMatch: changes.lowConfidenceMatch,
        readyToListAt:
          changes.isReadyToList === undefined
            ? undefined
            : changes.isReadyToList
              ? sql`COALESCE(${collectionCards.readyToListAt}, now())`
              : null,
        marketplaceListings: marketplaceListedTagsSql(
          sql`${collectionCards.marketplaceListings}`,
          input.tags,
          input.enabled,
          new Date(),
        ),
      })
      .where(where)
      .returning({ scanId: collectionCards.guid }),
  );
  const changedScanIds = rows.map((row) => row.scanId!);
  return {
    changedScanIds,
    afterCommit: () => {
      if (changedScanIds.length === 0) return;
      if (changes.corrected !== undefined) {
        void setScansCorrected(input.orgId, changedScanIds, changes.corrected);
      }
      const event: CardTagsChangedEvent = {
        scanIds: changedScanIds,
        tags: input.tags,
        enabled: input.enabled,
      };
      emitToSession(input.orgId, input.collectionGuid, "cards_tags_changed", event);
      emitCollectionCardsChanged(input.orgId, input.collectionGuid);
    },
  };
}

export async function moveCardsToCollection(
  tx: Transaction,
  audit: AuditRecorder,
  input: {
    orgId: string;
    sourceCollectionGuid: string;
    sourceCollectionId: number;
    targetCollectionId: number;
    scanIds: string[];
  },
): Promise<{ movedScanIds: string[]; afterCommit: AfterBulkJobCommit }> {
  const where = and(
    scanIdsWhere(input.orgId, input.scanIds),
    eq(collectionCards.collectionId, input.sourceCollectionId),
  )!;
  const moved = await withCardAudit(tx, audit, { where }, async () => {
    await takeCardsOutOfPublicLocationsForCollection(
      tx,
      input.targetCollectionId,
      sql`cc.org_id = ${input.orgId} AND cc.collection_id = ${input.sourceCollectionId} AND cc.guid = ANY(${uuidArraySql(input.scanIds)})`,
    );
    return tx
      .update(collectionCards)
      .set({ collectionId: input.targetCollectionId, binNumber: null, updatedAt: new Date() })
      .where(where)
      .returning({ guid: collectionCards.guid });
  });
  const movedScanIds = moved.map((row) => row.guid!);
  return {
    movedScanIds,
    afterCommit: () => {
      if (movedScanIds.length === 0) return;
      emitToSession(input.orgId, input.sourceCollectionGuid, "cards_removed", {
        scanIds: movedScanIds,
      });
      emitCollectionCardsChanged(input.orgId, input.sourceCollectionGuid);
    },
  };
}

async function markCardsReviewed(
  tx: Transaction,
  audit: AuditRecorder,
  orgId: string,
  scanIds: string[],
  confirmed: boolean,
): Promise<string[]> {
  if (scanIds.length === 0) return [];
  const where = scanIdsWhere(orgId, scanIds);
  const rows = await withCardAudit(tx, audit, { where }, () =>
    tx
      .update(collectionCards)
      .set({
        isReviewed: true,
        isAutoReviewed: false,
        lowConfidenceMatch: false,
        ...(confirmed ? { isCorrected: true } : {}),
      })
      .where(where)
      .returning({ scanId: collectionCards.guid }),
  );
  return rows.map((row) => row.scanId!);
}

export async function acceptCardsReview(
  tx: Transaction,
  audit: AuditRecorder,
  input: { orgId: string; collectionGuid: string; confirmScanIds: string[]; reviewScanIds: string[] },
): Promise<{ acceptedScanIds: string[]; afterCommit: AfterBulkJobCommit }> {
  const confirmedScanIds = await markCardsReviewed(tx, audit, input.orgId, input.confirmScanIds, true);
  const reviewedScanIds = await markCardsReviewed(tx, audit, input.orgId, input.reviewScanIds, false);
  return {
    acceptedScanIds: [...confirmedScanIds, ...reviewedScanIds],
    afterCommit: () => {
      if (confirmedScanIds.length + reviewedScanIds.length === 0) return;
      const event: CardsReviewedEvent = { confirmedScanIds, reviewedScanIds };
      emitToSession(input.orgId, input.collectionGuid, "cards_reviewed", event);
      emitCollectionCardsChanged(input.orgId, input.collectionGuid);
    },
  };
}

export async function removeCards(
  tx: Transaction,
  audit: AuditRecorder,
  input: { orgId: string; collectionGuid: string; scanIds: string[] },
): Promise<{ removedCount: number; afterCommit: AfterBulkJobCommit }> {
  await keepCardsLeavingIntakes(tx, audit, sql`cc.guid = ANY(${uuidArraySql(input.scanIds)})`);
  const deleted = await tx
    .delete(collectionCards)
    .where(scanIdsWhere(input.orgId, input.scanIds))
    .returning({
      guid: collectionCards.guid,
      imageKey: collectionCards.capturedImageKey,
      backImageKey: collectionCards.capturedBackImageKey,
    });
  const imageKeys = deleted.flatMap((row) => [row.imageKey, row.backImageKey]);
  return {
    removedCount: deleted.length,
    afterCommit: () => {
      deleteScanImages(imageKeys);
      emitToSession(input.orgId, input.collectionGuid, "cards_removed", {
        scanIds: input.scanIds,
      });
      emitCollectionCardsChanged(input.orgId, input.collectionGuid);
    },
  };
}

export async function logBulkCardsActivity(
  audit: AuditRecorder,
  input: {
    action: CollectionCardsJobAction;
    collectionGuid: string;
    targetName: string | null;
    count: number;
  },
): Promise<void> {
  if (input.count === 0) return;
  const { action } = input;
  if (action.action === "condition") {
    await logActivity(audit, {
      action: "cards.condition",
      summary: action.cardmarketCondition ?? action.condition ?? "",
      details: {
        count: input.count,
        collectionGuid: input.collectionGuid,
        condition: action.condition,
        ...(action.cardmarketCondition && { cardmarketCondition: action.cardmarketCondition }),
      },
    });
  } else if (action.action === "move") {
    await logActivity(audit, {
      action: "cards.moved",
      summary: input.targetName,
      details: {
        count: input.count,
        collectionGuid: input.collectionGuid,
        targetCollectionGuid: action.targetCollectionGuid,
      },
    });
  } else if (action.action === "remove") {
    await logActivity(audit, {
      action: "cards.deleted",
      summary: null,
      details: { count: input.count, collectionGuid: input.collectionGuid },
    });
  }
}

async function runCollectionCardsChunk(
  tx: Transaction,
  audit: AuditRecorder,
  plan: BulkJobPlanSettings<CollectionCardsJobPlan>,
  orgId: string,
  scanIds: string[],
  startIndex: number,
): Promise<AfterBulkJobCommit> {
  const collectionGuid = plan.collectionGuid;
  switch (plan.action) {
    case "condition":
      return setCardsCondition(tx, audit, {
        orgId,
        collectionGuid,
        scanIds,
        condition: plan.condition,
        cardmarketCondition: plan.cardmarketCondition,
      });
    case "foil":
      return setCardsFoil(tx, audit, {
        orgId,
        collectionGuid,
        scanIds,
        foilType: plan.foilType,
        scope: plan.scope,
      });
    case "tags":
      return (await setCardsTags(tx, audit, { orgId, collectionGuid, scanIds, tags: plan.tags, enabled: plan.enabled }))
        .afterCommit;
    case "move":
      return (
        await moveCardsToCollection(tx, audit, {
          orgId,
          sourceCollectionGuid: collectionGuid,
          sourceCollectionId: plan.sourceCollectionId,
          targetCollectionId: plan.targetCollectionId,
          scanIds,
        })
      ).afterCommit;
    case "acceptReview": {
      const confirmedInChunk = Math.max(0, Math.min(scanIds.length, plan.confirmedCount - startIndex));
      return (
        await acceptCardsReview(tx, audit, {
          orgId,
          collectionGuid,
          confirmScanIds: scanIds.slice(0, confirmedInChunk),
          reviewScanIds: scanIds.slice(confirmedInChunk),
        })
      ).afterCommit;
    }
    case "remove":
      return (await removeCards(tx, audit, { orgId, collectionGuid, scanIds })).afterCommit;
  }
}

export const collectionCardsJobHandler: BulkJobHandler<CollectionCardsJobPlan> = {
  chunkSize: BULK_JOB_CHUNK_SIZE,
  chunkSizeByAction: { foil: BULK_JOB_FOIL_CHUNK_SIZE },
  finishChangesNonCardData: false,
  runChunk: (tx, audit, { job, items, startIndex }) =>
    runCollectionCardsChunk(tx, audit, job.plan, job.orgId, items, startIndex),
  async finish(_tx, audit, job) {
    await logBulkCardsActivity(audit, {
      action: job.plan,
      collectionGuid: job.plan.collectionGuid,
      targetName: job.targetName,
      count: job.totalCount,
    });
    return () => emitCollectionCardsChanged(job.orgId, job.plan.collectionGuid);
  },
};

export async function queueCollectionCardsJob(
  tx: Transaction,
  c: Context<AppEnv>,
  jobs: BulkJobStarter,
  input: {
    collectionGuid: string;
    scanIds: string[];
    action: CollectionCardsJobAction;
    targetName?: string | null;
    targetGuid?: string | null;
  },
): Promise<BulkJob | null> {
  const collection = await tx.query.collections.findFirst({
    where: and(
      eq(collections.guid, input.collectionGuid),
      eq(collections.orgId, c.get("orgId")),
      eq(collections.isDeleted, false),
    ),
    columns: { name: true },
  });
  if (!collection) return null;
  return jobs.queue(tx, c, {
    subjectGuid: input.collectionGuid,
    subjectName: collection.name,
    targetGuid: input.targetGuid ?? null,
    targetName: input.targetName ?? null,
    plan: {
      kind: "collectionCards",
      collectionGuid: input.collectionGuid,
      items: input.scanIds,
      ...input.action,
    },
  });
}
