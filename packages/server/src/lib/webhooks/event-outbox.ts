import { and, asc, eq, inArray, isNull, lt, lte, or, sql } from "drizzle-orm";
import { backgroundWorkDb, type Transaction } from "../../db";
import { afterTransactionCommit } from "../../db/after-commit";
import { webhookDeliveries, webhookEvents } from "../../db/schema";
import {
  WEBHOOK_DELIVERY_LOCK_SECONDS,
  WEBHOOK_EVENT_CONCURRENCY,
  WEBHOOK_EVENT_RETRY_DELAYS_MS,
  WEBHOOK_STORED_CARDS_PER_EVENT,
} from "../constants/webhooks";
import type { ClaimedWebhookEvent, RecordedWebhookEvent } from "../interfaces/webhooks";
import { createDueWorkPump } from "./due-work-pump";
import { buildWebhookPayload, loadSubscribedEndpointIds, loadWebhookEventData } from "./events";
import { wakeWebhookDeliveries } from "./queue";

async function claimDueEvents(limit: number): Promise<ClaimedWebhookEvent[]> {
  const due = backgroundWorkDb
    .select({ id: webhookEvents.id })
    .from(webhookEvents)
    .where(
      and(
        lte(webhookEvents.nextAttemptAt, sql`now()`),
        or(isNull(webhookEvents.lockedUntil), lt(webhookEvents.lockedUntil, sql`now()`)),
      ),
    )
    .orderBy(asc(webhookEvents.nextAttemptAt), asc(webhookEvents.id))
    .limit(limit)
    .for("update", { skipLocked: true });
  return backgroundWorkDb
    .update(webhookEvents)
    .set({
      lockedUntil: sql`now() + make_interval(secs => ${WEBHOOK_DELIVERY_LOCK_SECONDS})`,
    })
    .where(inArray(webhookEvents.id, due))
    .returning({
      id: webhookEvents.id,
      orgId: webhookEvents.orgId,
      event: webhookEvents.event,
      attempt: webhookEvents.attempt,
      createdAt: webhookEvents.createdAt,
    });
}

async function msUntilNextEvent(): Promise<number | null> {
  const [row] = await backgroundWorkDb
    .select({
      delayMs: sql<number | null>`extract(epoch from min(greatest(${webhookEvents.nextAttemptAt}, coalesce(${webhookEvents.lockedUntil}, ${webhookEvents.nextAttemptAt}))) - now()) * 1000`.mapWith(
        (value) => (value === null ? null : Number(value)),
      ),
    })
    .from(webhookEvents);
  return row?.delayMs ?? null;
}

async function queueDeliveriesOfEvent({ id, orgId, event, createdAt }: ClaimedWebhookEvent): Promise<void> {
  const endpointIds = await loadSubscribedEndpointIds(orgId, event.type);
  const data = endpointIds.length > 0 ? await loadWebhookEventData(orgId, event) : null;
  if (!data) {
    await backgroundWorkDb.delete(webhookEvents).where(eq(webhookEvents.id, id));
    return;
  }
  const payload = buildWebhookPayload(event.type, data, createdAt);
  const body = JSON.stringify(payload);
  await backgroundWorkDb.transaction(async (tx) => {
    const deleted = await tx
      .delete(webhookEvents)
      .where(eq(webhookEvents.id, id))
      .returning({ id: webhookEvents.id });
    if (deleted.length === 0) return;
    await tx.insert(webhookDeliveries).values(
      endpointIds.map((endpointId) => ({ endpointId, eventId: payload.id, type: event.type, body })),
    );
  });
  wakeWebhookDeliveries();
}

async function runEvent(claimed: ClaimedWebhookEvent): Promise<void> {
  try {
    await queueDeliveriesOfEvent(claimed);
  } catch (error) {
    const delayMs = WEBHOOK_EVENT_RETRY_DELAYS_MS[claimed.attempt];
    if (delayMs === undefined) {
      console.error(`[webhook-events] Giving up on ${claimed.event.type} event ${claimed.id}:`, error);
      await backgroundWorkDb.delete(webhookEvents).where(eq(webhookEvents.id, claimed.id));
      return;
    }
    console.error(`[webhook-events] Couldn't prepare ${claimed.event.type} event ${claimed.id}, retrying:`, error);
    await backgroundWorkDb
      .update(webhookEvents)
      .set({
        attempt: claimed.attempt + 1,
        nextAttemptAt: sql`now() + make_interval(secs => ${delayMs / 1000})`,
        lockedUntil: null,
      })
      .where(eq(webhookEvents.id, claimed.id));
  }
}

const eventPump = createDueWorkPump({
  name: "webhook-events",
  concurrency: WEBHOOK_EVENT_CONCURRENCY,
  claimDue: claimDueEvents,
  run: runEvent,
  msUntilNextDue: msUntilNextEvent,
});

export const wakeWebhookEvents = eventPump.wake;

async function mayHaveSubscribers(orgId: string, type: RecordedWebhookEvent["type"]): Promise<boolean> {
  try {
    return (await loadSubscribedEndpointIds(orgId, type)).length > 0;
  } catch (error) {
    console.error("[webhook-events] Couldn't check subscriptions, recording the event anyway:", error);
    return true;
  }
}

export async function recordWebhookEvent(
  tx: Transaction,
  orgId: string,
  event: RecordedWebhookEvent,
): Promise<void> {
  if (!(await mayHaveSubscribers(orgId, event.type))) return;
  await tx.insert(webhookEvents).values({ orgId, event });
  afterTransactionCommit(tx, wakeWebhookEvents);
}

export async function recordCardsStoredWebhookEvents(
  tx: Transaction,
  orgId: string,
  locationGuid: string,
  scanIds: string[],
): Promise<void> {
  if (scanIds.length === 0 || !(await mayHaveSubscribers(orgId, "cards.stored"))) return;
  const batchCount = Math.ceil(scanIds.length / WEBHOOK_STORED_CARDS_PER_EVENT);
  await tx.insert(webhookEvents).values(
    Array.from({ length: batchCount }, (_, batch) => ({
      orgId,
      event: {
        type: "cards.stored" as const,
        locationGuid,
        scanIds: scanIds.slice(
          batch * WEBHOOK_STORED_CARDS_PER_EVENT,
          (batch + 1) * WEBHOOK_STORED_CARDS_PER_EVENT,
        ),
      },
    })),
  );
  afterTransactionCommit(tx, wakeWebhookEvents);
}

export function startWebhookWorkers(): void {
  wakeWebhookEvents();
  wakeWebhookDeliveries();
}
