import { sql, and, eq } from "drizzle-orm";
import { randomUUID } from "node:crypto";
import type { Transaction } from "../db";
import { collectionCards, collections } from "../db/schema";
import { BULK_JOB_CSV_IMPORT_CHUNK_SIZE, BULK_JOB_CSV_IMPORT_MAX_COPIES_PER_ITEM } from "./constants/bulk-jobs";
import { COLLECTION_CSV_IMPORT_INSERT_BATCH_SIZE } from "./constants/collection-csv-import";
import { findOpenIntakeLotId } from "./intake";
import type { BulkJobHandler, CsvImportJobItem, CsvImportJobPlan } from "./interfaces/bulk-jobs";
import type { ImportedCopiesTarget } from "./interfaces/collection-csv-import";
import { emitCollectionCardsChanged } from "./session-stream";

export function csvImportJobItems(items: CsvImportJobItem[]): CsvImportJobItem[] {
  return items.flatMap((item) => {
    const itemCount = Math.ceil(item.quantity / BULK_JOB_CSV_IMPORT_MAX_COPIES_PER_ITEM);
    return Array.from({ length: itemCount }, (_, index) => ({
      ...item,
      quantity: Math.min(
        BULK_JOB_CSV_IMPORT_MAX_COPIES_PER_ITEM,
        item.quantity - index * BULK_JOB_CSV_IMPORT_MAX_COPIES_PER_ITEM,
      ),
    }));
  });
}

export async function insertImportedCopies(
  tx: Transaction,
  { orgId, userId, collectionId, currency, importedAt }: ImportedCopiesTarget,
  items: CsvImportJobItem[],
): Promise<number> {
  const intakeLotId = await findOpenIntakeLotId(tx, collectionId);
  const values = items.flatMap(({ quantity, card, isFoil, foilType, condition, cardmarketCondition, language, cost }) =>
    Array.from({ length: quantity }, () => ({
      guid: randomUUID(),
      collectionId,
      cardId: card.id,
      card,
      scannedAt: importedAt,
      isFoil,
      foilType,
      condition,
      cardmarketCondition: cardmarketCondition ?? null,
      language,
      isReviewed: true,
      scannedByUserId: userId,
      intakeLotId,
      orgId,
      ...(cost == null
        ? {}
        : intakeLotId
          ? { intakeOffer: cost, intakeOfferCurrency: currency }
          : { acquisitionCost: cost, acquisitionCurrency: currency, acquiredAt: importedAt }),
    })),
  );
  for (let start = 0; start < values.length; start += COLLECTION_CSV_IMPORT_INSERT_BATCH_SIZE) {
    await tx
      .insert(collectionCards)
      .values(values.slice(start, start + COLLECTION_CSV_IMPORT_INSERT_BATCH_SIZE));
  }
  return values.length;
}

export async function markCollectionImportedInto(tx: Transaction, collectionId: number): Promise<void> {
  await tx.update(collections).set({ updatedAt: new Date() }).where(eq(collections.id, collectionId));
}

export const csvImportJobHandler: BulkJobHandler<CsvImportJobPlan> = {
  chunkSize: BULK_JOB_CSV_IMPORT_CHUNK_SIZE,
  finishChangesNonCardData: false,
  async runChunk(tx, _audit, { job, items, totals }) {
    const { collectionId, currency, importedAt } = job.plan;
    const [collection] = await tx
      .select({ id: collections.id })
      .from(collections)
      .where(
        and(
          eq(collections.id, collectionId),
          eq(collections.orgId, job.orgId),
          sql`${collections.isDeleted} = false`,
        ),
      )
      .limit(1);
    if (!collection) return () => {};
    totals.changedCount += await insertImportedCopies(
      tx,
      {
        orgId: job.orgId,
        userId: job.actor.actorUserId,
        collectionId,
        currency,
        importedAt: new Date(importedAt),
      },
      items,
    );
    return () => {};
  },
  async finish(tx, _audit, job) {
    await markCollectionImportedInto(tx, job.plan.collectionId);
    return () => emitCollectionCardsChanged(job.orgId, job.plan.collectionGuid);
  },
};
