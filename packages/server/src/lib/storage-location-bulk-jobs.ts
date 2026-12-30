import { and, eq, isNull, sql } from "drizzle-orm";
import { collectionCards, storageLocations } from "../db/schema";
import { BULK_JOB_CHUNK_SIZE } from "./constants/bulk-jobs";
import { removeCardsFromLocations } from "../routes/storage-locations/shared";
import type {
  BulkJobHandler,
  CardsFromLocationJobPlan,
  CardsToLocationJobPlan,
  CollectionToLocationJobPlan,
} from "./interfaces/bulk-jobs";
import { emitCollectionCardsChanged, emitToOrg } from "./session-stream";
import { integerArraySql } from "./sql-arrays";
import { moveCardsToLocation } from "./storage-locations";
import { recordCardsStoredWebhookEvents } from "./webhooks/event-outbox";

export const collectionToLocationJobHandler: BulkJobHandler<CollectionToLocationJobPlan> = {
  chunkSize: BULK_JOB_CHUNK_SIZE,
  finishChangesNonCardData: false,
  async runChunk(tx, audit, { job, items }) {
    const plan = job.plan;
    const unplaced = await tx
      .select({ id: collectionCards.id })
      .from(collectionCards)
      .where(
        and(
          sql`${collectionCards.id} = ANY(${integerArraySql(items)})`,
          eq(collectionCards.orgId, job.orgId),
          eq(collectionCards.collectionId, plan.collectionId),
          isNull(collectionCards.locationId),
        ),
      );
    const collectionCardIds = unplaced.map((row) => row.id);
    const movedScanIds =
      collectionCardIds.length > 0
        ? await moveCardsToLocation(tx, audit, {
            orgId: job.orgId,
            locationId: plan.locationId,
            collectionCardIds,
          })
        : [];
    await recordCardsStoredWebhookEvents(tx, job.orgId, plan.locationGuid, movedScanIds);
    return () => {};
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
  finishChangesNonCardData: false,
  async runChunk(tx, audit, { job, items }) {
    const plan = job.plan;
    const movedScanIds = await moveCardsToLocation(tx, audit, {
      orgId: job.orgId,
      locationId: plan.locationId,
      collectionCardIds: items,
    });
    await recordCardsStoredWebhookEvents(tx, job.orgId, plan.locationGuid, movedScanIds);
    return () => {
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

export const cardsFromLocationJobHandler: BulkJobHandler<CardsFromLocationJobPlan> = {
  chunkSize: BULK_JOB_CHUNK_SIZE,
  finishChangesNonCardData: false,
  async runChunk(tx, audit, { job, items }) {
    await removeCardsFromLocations(tx, audit, job.orgId, items);
    return () => {};
  },
  finish: async (_tx, _audit, job) => () => emitToOrg(job.orgId, "collections_changed", {}),
};
