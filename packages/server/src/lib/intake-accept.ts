import {
  INTAKE_ACCEPT_PROGRESS_EVENT,
  type IntakeAcceptProgressEvent,
} from "@magic-vault/shared";
import { and, asc, eq, inArray, isNotNull, sql } from "drizzle-orm";
import { db, type Transaction } from "../db";
import { collectionCards, intakeLots } from "../db/schema";
import { updateAcquisitionCosts } from "../routes/business/shared";
import { logActivity } from "./activity-log";
import { createAuditRecorder } from "./audit/audit-log";
import {
  INTAKE_ACCEPT_CHUNK_SIZE,
  INTAKE_ACCEPT_STALLED_AFTER_MS,
} from "./constants/business";
import type { AuditRecorder } from "./interfaces/audit";
import type {
  IntakeAcceptChunkResult,
  IntakeAcceptPlan,
  IntakeLotRow,
} from "./interfaces/business";
import { invalidateOrgReadCaches } from "./org-read-cache";
import { emitToOrg } from "./session-stream";
import { moveCardsToLocation } from "./storage-locations";

const runningIntakeAccepts = new Set<number>();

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

export function nextIntakeAcceptChunk(
  cards: IntakeAcceptPlan["cards"],
  processedCount: number,
): { chunk: IntakeAcceptPlan["cards"]; processedCount: number; isLast: boolean } {
  const chunk = cards.slice(processedCount, processedCount + INTAKE_ACCEPT_CHUNK_SIZE);
  const nextProcessedCount = processedCount + chunk.length;
  return {
    chunk,
    processedCount: nextProcessedCount,
    isLast: nextProcessedCount >= cards.length,
  };
}

export function shouldAcceptIntakeInBackground(cardCount: number): boolean {
  return cardCount > INTAKE_ACCEPT_CHUNK_SIZE;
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
  plan: IntakeAcceptPlan,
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
      cardCount: plan.cards.length,
      closedByUserId: plan.actor.actorUserId,
      acceptedAt: new Date(plan.acquiredAt),
      closedAt: now,
      acceptPlan: null,
      acceptProcessedCount: 0,
      acceptUpdatedAt: null,
      acceptFailedAt: null,
      updatedAt: now,
    })
    .where(eq(intakeLots.id, lot.id));
  await logActivity(audit, {
    action: "intake.accepted",
    summary: lot.customerName,
    details: {
      lotGuid: lot.guid,
      cards: plan.cards.length,
      payoutMethod: plan.payoutMethod,
      paidTotal: plan.paidTotal,
      currency: plan.currency,
    },
  });
}

export async function processIntakeAcceptChunk(
  tx: Transaction,
  lotId: number,
): Promise<IntakeAcceptChunkResult | null> {
  const [lot] = await tx
    .select({
      id: intakeLots.id,
      guid: intakeLots.guid,
      orgId: intakeLots.orgId,
      status: intakeLots.status,
      customerName: intakeLots.customerName,
      destinationLocationId: intakeLots.destinationLocationId,
      acceptPlan: intakeLots.acceptPlan,
      acceptProcessedCount: intakeLots.acceptProcessedCount,
    })
    .from(intakeLots)
    .where(and(eq(intakeLots.id, lotId), isNotNull(intakeLots.acceptPlan)))
    .for("update");
  if (!lot || lot.status !== "open" || !lot.acceptPlan) return null;
  const plan = lot.acceptPlan;
  const audit = createAuditRecorder(tx, plan.actor);
  const { chunk, processedCount, isLast } = nextIntakeAcceptChunk(
    plan.cards,
    lot.acceptProcessedCount,
  );
  const costById = new Map(chunk);
  const liveCards =
    chunk.length === 0
      ? []
      : await tx
          .select({ id: collectionCards.id, scanId: collectionCards.guid })
          .from(collectionCards)
          .where(
            and(
              eq(collectionCards.orgId, lot.orgId),
              eq(collectionCards.intakeLotId, lot.id),
              inArray(collectionCards.id, [...costById.keys()]),
            ),
          );
  await applyIntakeAcceptCards(tx, audit, {
    orgId: lot.orgId,
    currency: plan.currency,
    acquiredAt: new Date(plan.acquiredAt),
    destinationLocationId: lot.destinationLocationId,
    rows: liveCards.map((card) => ({
      scanId: card.scanId!,
      cost: costById.get(card.id) ?? 0,
    })),
  });
  if (isLast) {
    await markIntakeLotAccepted(tx, audit, lot, plan);
    return {
      orgId: lot.orgId,
      guid: lot.guid,
      customerName: lot.customerName,
      acceptedCardCount: plan.cards.length,
      progress: null,
    };
  }
  await tx
    .update(intakeLots)
    .set({
      acceptProcessedCount: processedCount,
      acceptUpdatedAt: new Date(),
      acceptFailedAt: null,
    })
    .where(eq(intakeLots.id, lot.id));
  return {
    orgId: lot.orgId,
    guid: lot.guid,
    customerName: lot.customerName,
    acceptedCardCount: null,
    progress: {
      processedCount,
      totalCount: plan.cards.length,
      hasFailed: false,
    },
  };
}

function emitIntakeAcceptProgress(
  orgId: string,
  guid: string | null,
  event: Omit<IntakeAcceptProgressEvent, "guid">,
): void {
  if (!guid) return;
  emitToOrg(orgId, INTAKE_ACCEPT_PROGRESS_EVENT, { guid, ...event });
}

async function markIntakeAcceptFailed(lotId: number): Promise<void> {
  const [lot] = await db
    .update(intakeLots)
    .set({ acceptFailedAt: new Date() })
    .where(and(eq(intakeLots.id, lotId), isNotNull(intakeLots.acceptPlan)))
    .returning({
      orgId: intakeLots.orgId,
      guid: intakeLots.guid,
      customerName: intakeLots.customerName,
      processedCount: intakeLots.acceptProcessedCount,
      totalCount: sql<number>`jsonb_array_length(${intakeLots.acceptPlan} -> 'cards')`.mapWith(Number),
    });
  if (!lot) return;
  emitIntakeAcceptProgress(lot.orgId, lot.guid, {
    customerName: lot.customerName,
    acceptedCardCount: null,
    progress: {
      processedCount: lot.processedCount,
      totalCount: lot.totalCount,
      hasFailed: true,
    },
  });
}

async function runIntakeAccept(lotId: number): Promise<void> {
  for (;;) {
    const result = await db.transaction((tx) => processIntakeAcceptChunk(tx, lotId));
    if (!result) return;
    invalidateOrgReadCaches(result.orgId);
    emitIntakeAcceptProgress(result.orgId, result.guid, {
      customerName: result.customerName,
      acceptedCardCount: result.acceptedCardCount,
      progress: result.progress,
    });
    if (!result.progress) {
      emitToOrg(result.orgId, "collections_changed", {});
      return;
    }
  }
}

export function isIntakeAcceptRunning(lotId: number): boolean {
  return runningIntakeAccepts.has(lotId);
}

export function startIntakeAccept(lotId: number): void {
  if (runningIntakeAccepts.has(lotId)) return;
  runningIntakeAccepts.add(lotId);
  void runIntakeAccept(lotId)
    .catch(async (error: unknown) => {
      console.error("Intake accept failed", error);
      await markIntakeAcceptFailed(lotId).catch((markError: unknown) =>
        console.error("Couldn't mark intake accept as failed", markError),
      );
    })
    .finally(() => runningIntakeAccepts.delete(lotId));
}

export function resumeStalledIntakeAccept(row: IntakeLotRow): void {
  if (row.acceptTotalCount == null || row.acceptFailedAt !== null) return;
  if (isIntakeAcceptRunning(row.id)) return;
  const lastProgressAt = row.acceptUpdatedAt?.getTime() ?? 0;
  if (Date.now() - lastProgressAt < INTAKE_ACCEPT_STALLED_AFTER_MS) return;
  startIntakeAccept(row.id);
}
