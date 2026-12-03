import { and, asc, eq, inArray } from "drizzle-orm";
import type { Transaction } from "../db";
import { collectionCards, intakeLots } from "../db/schema";
import { updateAcquisitionCosts } from "../routes/business/shared";
import { logActivity } from "./activity-log";
import { BULK_JOB_CHUNK_SIZE } from "./constants/bulk-jobs";
import type { AuditRecorder } from "./interfaces/audit";
import type { BulkJobHandler, IntakeAcceptJobPlan } from "./interfaces/bulk-jobs";
import { emitToOrg } from "./session-stream";
import { moveCardsToLocation } from "./storage-locations";

export async function loadIntakeAcceptCardOrder(
  tx: Transaction,
  orgId: string,
  lotId: number,
): Promise<{ id: number; scanId: string }[]> {
  const rows = await tx
    .select({ id: collectionCards.id, scanId: collectionCards.guid })
    .from(collectionCards)
    .where(
      and(
        eq(collectionCards.orgId, orgId),
        eq(collectionCards.intakeLotId, lotId),
      ),
    )
    .orderBy(asc(collectionCards.scannedAt), asc(collectionCards.id));
  return rows.map((row) => ({ id: row.id, scanId: row.scanId! }));
}

export async function applyIntakeAcceptCards(
  tx: Transaction,
  audit: AuditRecorder,
  input: {
    orgId: string;
    currency: string;
    acquiredAt: Date;
    destinationLocationId: number | null;
    rows: { scanId: string; cost: number }[];
  },
): Promise<void> {
  if (input.rows.length === 0) return;
  await updateAcquisitionCosts(tx, audit, {
    orgId: input.orgId,
    currency: input.currency,
    acquiredAt: input.acquiredAt,
    rows: input.rows,
  });
  if (input.destinationLocationId !== null) {
    await moveCardsToLocation(tx, audit, {
      orgId: input.orgId,
      locationId: input.destinationLocationId,
      scanIds: input.rows.map((row) => row.scanId),
    });
  }
}

export async function markIntakeLotAccepted(
  tx: Transaction,
  audit: AuditRecorder,
  lot: { id: number; guid: string | null; customerName: string },
  plan: IntakeAcceptJobPlan,
  closedByUserId: string | null,
): Promise<void> {
  const now = new Date();
  await tx
    .update(intakeLots)
    .set({
      status: "accepted",
      payoutMethod: plan.payoutMethod,
      marketTotal: plan.marketTotal,
      cashOffer: plan.cashOffer,
      creditOffer: plan.creditOffer,
      paidTotal: plan.paidTotal,
      currency: plan.currency,
      cardCount: plan.items.length,
      closedByUserId,
      acceptedAt: new Date(plan.acquiredAt),
      closedAt: now,
      updatedAt: now,
    })
    .where(eq(intakeLots.id, lot.id));
  await logActivity(audit, {
    action: "intake.accepted",
    summary: lot.customerName,
    details: {
      lotGuid: lot.guid,
      cards: plan.items.length,
      payoutMethod: plan.payoutMethod,
      paidTotal: plan.paidTotal,
      currency: plan.currency,
    },
  });
}

async function findLot(tx: Transaction, lotId: number) {
  const [lot] = await tx
    .select({
      id: intakeLots.id,
      guid: intakeLots.guid,
      customerName: intakeLots.customerName,
      destinationLocationId: intakeLots.destinationLocationId,
    })
    .from(intakeLots)
    .where(eq(intakeLots.id, lotId));
  return lot ?? null;
}

export const intakeAcceptJobHandler: BulkJobHandler<IntakeAcceptJobPlan> = {
  chunkSize: BULK_JOB_CHUNK_SIZE,
  async runChunk(tx, audit, { job, items }) {
    const lot = await findLot(tx, job.plan.lotId);
    const costById = new Map(items);
    const liveCards = await tx
      .select({ id: collectionCards.id, scanId: collectionCards.guid })
      .from(collectionCards)
      .where(
        and(
          eq(collectionCards.orgId, job.orgId),
          eq(collectionCards.intakeLotId, job.plan.lotId),
          inArray(collectionCards.id, [...costById.keys()]),
        ),
      );
    await applyIntakeAcceptCards(tx, audit, {
      orgId: job.orgId,
      currency: job.plan.currency,
      acquiredAt: new Date(job.plan.acquiredAt),
      destinationLocationId: lot?.destinationLocationId ?? null,
      rows: liveCards.map((card) => ({
        scanId: card.scanId!,
        cost: costById.get(card.id) ?? 0,
      })),
    });
    return () => {};
  },
  async finish(tx, audit, job) {
    const lot = await findLot(tx, job.plan.lotId);
    if (lot) {
      await markIntakeLotAccepted(tx, audit, lot, job.plan, job.actor.actorUserId);
    }
    return () => emitToOrg(job.orgId, "collections_changed", {});
  },
};
