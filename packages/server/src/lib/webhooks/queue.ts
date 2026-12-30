import type { WebhookEventType } from "@magic-vault/shared";
import { and, asc, eq, inArray, isNull, lt, lte, or, sql } from "drizzle-orm";
import { backgroundWorkDb } from "../../db";
import { webhookDeliveries, webhookEndpoints } from "../../db/schema";
import {
  WEBHOOK_DELIVERY_CONCURRENCY,
  WEBHOOK_DELIVERY_LOCK_SECONDS,
  WEBHOOK_RETRY_DELAYS_MS,
} from "../constants/webhooks";
import type { ClaimedWebhookDelivery } from "../interfaces/webhooks";
import { recordWebhookDelivery, sendWebhook } from "./delivery";
import { createDueWorkPump } from "./due-work-pump";

async function msUntilNextDelivery(): Promise<number | null> {
  const [row] = await backgroundWorkDb
    .select({
      delayMs: sql<number | null>`extract(epoch from min(greatest(${webhookDeliveries.nextAttemptAt}, coalesce(${webhookDeliveries.lockedUntil}, ${webhookDeliveries.nextAttemptAt}))) - now()) * 1000`.mapWith(
        (value) => (value === null ? null : Number(value)),
      ),
    })
    .from(webhookDeliveries);
  return row?.delayMs ?? null;
}

async function claimDueDeliveries(
  limit: number,
): Promise<ClaimedWebhookDelivery[]> {
  const due = backgroundWorkDb
    .select({ id: webhookDeliveries.id })
    .from(webhookDeliveries)
    .where(
      and(
        lte(webhookDeliveries.nextAttemptAt, sql`now()`),
        or(
          isNull(webhookDeliveries.lockedUntil),
          lt(webhookDeliveries.lockedUntil, sql`now()`),
        ),
      ),
    )
    .orderBy(asc(webhookDeliveries.nextAttemptAt))
    .limit(limit)
    .for("update", { skipLocked: true });
  const rows = await backgroundWorkDb
    .update(webhookDeliveries)
    .set({
      lockedUntil: sql`now() + make_interval(secs => ${WEBHOOK_DELIVERY_LOCK_SECONDS})`,
    })
    .where(inArray(webhookDeliveries.id, due))
    .returning({
      id: webhookDeliveries.id,
      endpointId: webhookDeliveries.endpointId,
      eventId: webhookDeliveries.eventId,
      type: webhookDeliveries.type,
      body: webhookDeliveries.body,
      attempt: webhookDeliveries.attempt,
    });
  return rows.map((row) => ({ ...row, type: row.type as WebhookEventType }));
}

async function finishDelivery(id: number): Promise<void> {
  await backgroundWorkDb.delete(webhookDeliveries).where(eq(webhookDeliveries.id, id));
}

async function runDelivery(delivery: ClaimedWebhookDelivery): Promise<void> {
  const endpoint = await backgroundWorkDb.query.webhookEndpoints.findFirst({
    where: eq(webhookEndpoints.id, delivery.endpointId),
    columns: { url: true, secret: true, disabledAt: true },
  });
  if (!endpoint || endpoint.disabledAt) {
    await finishDelivery(delivery.id);
    return;
  }
  const result = await sendWebhook(endpoint.url, endpoint.secret, delivery);
  await recordWebhookDelivery(delivery.endpointId, result);
  const delayMs = WEBHOOK_RETRY_DELAYS_MS[delivery.attempt];
  if (result.ok || delayMs === undefined) {
    await finishDelivery(delivery.id);
    return;
  }
  await backgroundWorkDb
    .update(webhookDeliveries)
    .set({
      attempt: delivery.attempt + 1,
      nextAttemptAt: sql`now() + make_interval(secs => ${delayMs / 1000})`,
      lockedUntil: null,
    })
    .where(eq(webhookDeliveries.id, delivery.id));
}

const deliveryPump = createDueWorkPump({
  name: "webhooks",
  concurrency: WEBHOOK_DELIVERY_CONCURRENCY,
  claimDue: claimDueDeliveries,
  run: runDelivery,
  msUntilNextDue: msUntilNextDelivery,
});

export const wakeWebhookDeliveries = deliveryPump.wake;
