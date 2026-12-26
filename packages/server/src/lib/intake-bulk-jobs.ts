import { and, eq, sql } from "drizzle-orm";
import { collectionCards, intakeLots, unmatchedCards } from "../db/schema";
import { logActivity } from "./activity-log";
import { withCardAudit } from "./audit/card-changes";
import { BULK_JOB_CHUNK_SIZE } from "./constants/bulk-jobs";
import { retireIntakeCollection } from "./intake";
import { takeCardsOutOfPublicLocationsForCollection } from "./private-inventory";
import type {
  BulkJobHandler,
  IntakeCancelJobPlan,
  IntakeTransferJobPlan,
} from "./interfaces/bulk-jobs";
import { keepRemovedCards } from "./removed-cards";
import { deleteScanImages } from "./scan-images";
import { emitToOrg, emitToSession } from "./session-stream";
import { integerArraySql } from "./sql-arrays";

export const intakeTransferJobHandler: BulkJobHandler<IntakeTransferJobPlan> = {
  chunkSize: BULK_JOB_CHUNK_SIZE,
  finishChangesNonCardData: true,
  async runChunk(tx, audit, { job, items }) {
    const plan = job.plan;
    const transferredCardsWhere = and(
      sql`${collectionCards.id} = ANY(${integerArraySql(items)})`,
      eq(collectionCards.collectionId, plan.sourceCollectionId),
      eq(collectionCards.orgId, job.orgId),
    )!;
    const moved = await withCardAudit(tx, audit, { where: transferredCardsWhere }, async () => {
      await takeCardsOutOfPublicLocationsForCollection(
        tx,
        plan.targetCollectionId,
        sql`cc.org_id = ${job.orgId} AND cc.collection_id = ${plan.sourceCollectionId} AND cc.id = ANY(${integerArraySql(items)})`,
      );
      return tx
        .update(collectionCards)
        .set({ collectionId: plan.targetCollectionId, binNumber: null, updatedAt: new Date() })
        .where(transferredCardsWhere)
        .returning({ guid: collectionCards.guid });
    });
    const scanIds = moved.map((row) => row.guid!);
    return () => {
      if (scanIds.length > 0) {
        emitToSession(job.orgId, plan.sourceCollectionGuid, "cards_removed", { scanIds });
      }
    };
  },
  async finish(tx, audit, job) {
    const plan = job.plan;
    if (plan.ownsCollection) {
      await tx
        .update(unmatchedCards)
        .set({ collectionId: plan.targetCollectionId, binNumber: null })
        .where(
          and(
            eq(unmatchedCards.collectionId, plan.sourceCollectionId),
            eq(unmatchedCards.isDeleted, false),
          ),
        );
    }
    if (plan.deleteSource && plan.ownsCollection) {
      await retireIntakeCollection(tx, job.orgId, plan.sourceCollectionId);
    }
    await logActivity(audit, {
      action: plan.changesOpenIntake ? "intake.collectionChanged" : "intake.transferred",
      summary: job.subjectName,
      details: {
        lotGuid: job.subjectGuid,
        cards: job.totalCount,
        collectionGuid: plan.targetCollectionGuid,
      },
    });
    return () => emitToOrg(job.orgId, "collections_changed", {});
  },
};

export const intakeCancelJobHandler: BulkJobHandler<IntakeCancelJobPlan> = {
  chunkSize: BULK_JOB_CHUNK_SIZE,
  finishChangesNonCardData: true,
  async runChunk(tx, audit, { job, items }) {
    await keepRemovedCards(
      tx,
      audit,
      { entityType: "intakeLot", entityId: sql`${String(job.plan.lotId)}` },
      sql`cc.id = ANY(${integerArraySql(items)}) AND cc.intake_lot_id = ${job.plan.lotId}`,
    );
    const deleted = await tx
      .delete(collectionCards)
      .where(
        and(
          sql`${collectionCards.id} = ANY(${integerArraySql(items)})`,
          eq(collectionCards.intakeLotId, job.plan.lotId),
          eq(collectionCards.orgId, job.orgId),
        ),
      )
      .returning({
        guid: collectionCards.guid,
        imageKey: collectionCards.capturedImageKey,
        backImageKey: collectionCards.capturedBackImageKey,
      });
    const scanIds = deleted.map((row) => row.guid!);
    const imageKeys = deleted.flatMap((row) => [row.imageKey, row.backImageKey]);
    return () => {
      deleteScanImages(imageKeys);
      if (scanIds.length > 0) {
        emitToSession(job.orgId, job.plan.collectionGuid, "cards_removed", { scanIds });
      }
    };
  },
  async finish(tx, audit, job) {
    const plan = job.plan;
    if (plan.ownsCollection) {
      await retireIntakeCollection(tx, job.orgId, plan.collectionId);
    }
    const now = new Date();
    await tx
      .update(intakeLots)
      .set({
        status: "cancelled",
        closedByUserId: job.actor.actorUserId,
        closedAt: now,
        updatedAt: now,
      })
      .where(eq(intakeLots.id, plan.lotId));
    await logActivity(audit, {
      action: "intake.cancelled",
      summary: job.subjectName,
      details: { lotGuid: job.subjectGuid, removedCards: job.totalCount },
    });
    return () => {
      emitToOrg(job.orgId, "collections_changed", {});
      emitToOrg(job.orgId, "collections_changed", { guid: plan.collectionGuid });
    };
  },
};
