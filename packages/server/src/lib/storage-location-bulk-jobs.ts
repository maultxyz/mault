import { and, eq, isNull, sql } from "drizzle-orm";
import { collectionCards, storageLocations } from "../db/schema";
import { BULK_JOB_CHUNK_SIZE } from "./constants/bulk-jobs";
import type {
  BulkJobHandler,
  CardsToLocationJobPlan,
  CollectionToLocationJobPlan,
} from "./interfaces/bulk-jobs";
import { emitCollectionCardsChanged, emitToOrg } from "./session-stream";
import { integerArraySql } from "./sql-arrays";
import { moveCardsToLocation } from "./storage-locations";
import { emitCardsStoredWebhook } from "./webhooks/events";

export const collectionToLocationJobHandler: BulkJobHandler<CollectionToLocationJobPlan> = {
  chunkSize: BULK_JOB_CHUNK_SIZE,
  async runChunk(tx, audit, { job, items }) {
    const plan = job.plan;
    const unplaced = await tx
      .select({ scanId: collectionCards.guid })
      .from(collectionCards)
      .where(
        and(
          sql`${collectionCards.id} = ANY(${integerArraySql(items)})`,
          eq(collectionCards.orgId, job.orgId),
          eq(collectionCards.collectionId, plan.collectionId),
          isNull(collectionCards.locationId),
        ),
      );
    const scanIds = unplaced.map((row) => row.scanId!);
    const movedScanIds =
      scanIds.length > 0
        ? await moveCardsToLocation(tx, audit, {
            orgId: job.orgId,
            locationId: plan.locationId,
            scanIds,
          })
        : [];
    return () => emitCardsStoredWebhook(job.orgId, plan.locationGuid, movedScanIds);
  },
  async finish(tx, _audit, job) {
    await tx
      .update(storageLocations)
      .set({ lastUsedAt: new Date() })
      .where(eq(storageLocations.id, job.plan.locationId));
    return () => emitToOrg(job.orgId, "collections_changed", {});
  },
};

export const cardsToLocationJobHandler: BulkJobHandler<CardsToLocationJobPlan> = {
  chunkSize: BULK_JOB_CHUNK_SIZE,
  async runChunk(tx, audit, { job, items }) {
    const plan = job.plan;
    const cards = await tx
      .select({ scanId: collectionCards.guid })
      .from(collectionCards)
      .where(
        and(
          sql`${collectionCards.id} = ANY(${integerArraySql(items)})`,
          eq(collectionCards.orgId, job.orgId),
        ),
      );
    const scanIds = cards.map((row) => row.scanId!);
    const movedScanIds =
      scanIds.length > 0
        ? await moveCardsToLocation(tx, audit, {
            orgId: job.orgId,
            locationId: plan.locationId,
            scanIds,
          })
        : [];
    return () => {
      emitCardsStoredWebhook(job.orgId, plan.locationGuid, movedScanIds);
      if (job.targetGuid) emitCollectionCardsChanged(job.orgId, job.targetGuid);
    };
  },
  async finish(tx, _audit, job) {
    await tx
      .update(storageLocations)
      .set({ lastUsedAt: new Date() })
      .where(eq(storageLocations.id, job.plan.locationId));
    return () => emitToOrg(job.orgId, "collections_changed", {});
  },
};
