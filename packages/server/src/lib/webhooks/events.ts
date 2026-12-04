import type {
  CardScannedWebhookData,
  CardsStoredWebhookData,
  SorterAlertWebhookData,
  WebhookEvent,
  WebhookEventType,
  WebhookPayload,
} from "@magic-vault/shared";
import { and, eq, isNull, sql } from "drizzle-orm";
import { randomUUID } from "node:crypto";
import { apiKeyQuery, db } from "../../db";
import { orgBilling, webhookEndpoints } from "../../db/schema";
import {
  WEBHOOK_SUBSCRIPTIONS_CACHE_MAX_ENTRIES,
  WEBHOOK_SUBSCRIPTIONS_CACHE_TTL_MS,
} from "../constants/scan-event-read-caches";
import { WEBHOOK_STORED_CARDS_PER_EVENT } from "../constants/webhooks";
import type { WebhookSubscriptions } from "../interfaces/scan-event-read-caches";
import { createOrgReadCache } from "../org-read-cache";
import {
  loadPublicApiCard,
  loadPublicApiCardsByScanIds,
} from "../public-api/cards";
import { enqueueWebhookJob, queueWebhookDeliveries } from "./queue";
import { planHasFeature } from "../plan-config";

const webhookSubscriptionsCache = createOrgReadCache<WebhookSubscriptions>(
  "org.webhookSubscriptions",
  WEBHOOK_SUBSCRIPTIONS_CACHE_TTL_MS,
  WEBHOOK_SUBSCRIPTIONS_CACHE_MAX_ENTRIES,
  0,
  { isUnaffectedByCardWrites: true },
);

async function loadWebhookSubscriptions(
  orgId: string,
  event: WebhookEvent,
): Promise<WebhookSubscriptions> {
  const rows = await db
    .select({
      id: webhookEndpoints.id,
      billingPlan: sql<string | null>`(
        SELECT billing.plan FROM ${orgBilling} billing
        WHERE billing.org_id = ${orgId}
        LIMIT 1
      )`,
    })
    .from(webhookEndpoints)
    .where(
      and(
        eq(webhookEndpoints.orgId, orgId),
        isNull(webhookEndpoints.disabledAt),
        sql`${webhookEndpoints.events} @> ${JSON.stringify([event])}::jsonb`,
      ),
    );
  return {
    endpointIds: rows.map((row) => row.id),
    billingPlan: rows[0]?.billingPlan ?? null,
  };
}

async function loadSubscribedEndpointIds(
  orgId: string,
  event: WebhookEvent,
): Promise<number[]> {
  const { endpointIds, billingPlan } = await webhookSubscriptionsCache.get(
    orgId,
    event,
    () => loadWebhookSubscriptions(orgId, event),
  );
  if (endpointIds.length === 0) return [];
  if (!planHasFeature(billingPlan ?? "free", "apiAccess")) return [];
  return endpointIds;
}

export function buildWebhookPayload<T>(
  type: WebhookEventType,
  data: T,
): WebhookPayload<T> {
  return {
    object: "event",
    id: randomUUID(),
    type,
    created_at: new Date().toISOString(),
    data,
  };
}

function dispatch<T>(
  endpointIds: number[],
  type: WebhookEvent,
  data: T,
): Promise<void> {
  const payload = buildWebhookPayload(type, data);
  const body = JSON.stringify(payload);
  return queueWebhookDeliveries(
    endpointIds.map((endpointId) => ({
      endpointId,
      eventId: payload.id,
      type,
      body,
    })),
  );
}

export function emitCardScannedWebhook(orgId: string, scanId: string): void {
  enqueueWebhookJob(async () => {
    const endpointIds = await loadSubscribedEndpointIds(orgId, "card.scanned");
    if (endpointIds.length === 0) return;
    const card = await apiKeyQuery(orgId, (tx) =>
      loadPublicApiCard(tx, orgId, scanId),
    );
    if (!card) return;
    await dispatch<CardScannedWebhookData>(endpointIds, "card.scanned", card);
  });
}

export function emitCardsStoredWebhook(
  orgId: string,
  locationGuid: string,
  scanIds: string[],
): void {
  if (scanIds.length === 0) return;
  enqueueWebhookJob(async () => {
    const endpointIds = await loadSubscribedEndpointIds(orgId, "cards.stored");
    if (endpointIds.length === 0) return;
    const cards = (
      await apiKeyQuery(orgId, (tx) =>
        loadPublicApiCardsByScanIds(tx, orgId, scanIds),
      )
    ).filter((card) => card.location?.id === locationGuid);
    const location = cards[0]?.location;
    if (!location) return;
    for (
      let start = 0;
      start < cards.length;
      start += WEBHOOK_STORED_CARDS_PER_EVENT
    ) {
      await dispatch<CardsStoredWebhookData>(endpointIds, "cards.stored", {
        object: "stored_cards",
        location: { object: "location", id: location.id, name: location.name },
        cards: cards.slice(start, start + WEBHOOK_STORED_CARDS_PER_EVENT),
      });
    }
  });
}

export function emitSorterAlertWebhook(
  orgId: string,
  data: SorterAlertWebhookData,
): void {
  enqueueWebhookJob(async () => {
    const endpointIds = await loadSubscribedEndpointIds(orgId, "sorter.alert");
    if (endpointIds.length === 0) return;
    await dispatch<SorterAlertWebhookData>(endpointIds, "sorter.alert", data);
  });
}
