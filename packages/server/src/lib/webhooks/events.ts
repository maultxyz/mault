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
import { apiKeyQuery, singleStatementDb } from "../../db";
import { orgBilling, webhookEndpoints } from "../../db/schema";
import {
  WEBHOOK_SUBSCRIPTIONS_CACHE_MAX_ENTRIES,
  WEBHOOK_SUBSCRIPTIONS_CACHE_TTL_MS,
} from "../constants/scan-event-read-caches";
import type { WebhookSubscriptions } from "../interfaces/scan-event-read-caches";
import type { RecordedWebhookEvent } from "../interfaces/webhooks";
import { createOrgReadCache } from "../org-read-cache";
import {
  loadPublicApiCard,
  loadPublicApiCardsByScanIds,
} from "../public-api/cards";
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
  const rows = await singleStatementDb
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

export async function loadSubscribedEndpointIds(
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
  createdAt = new Date(),
): WebhookPayload<T> {
  return {
    object: "event",
    id: randomUUID(),
    type,
    created_at: createdAt.toISOString(),
    data,
  };
}

export async function loadWebhookEventData(
  orgId: string,
  event: RecordedWebhookEvent,
): Promise<CardScannedWebhookData | CardsStoredWebhookData | SorterAlertWebhookData | null> {
  switch (event.type) {
    case "sorter.alert":
      return event.alert;
    case "card.scanned":
      return apiKeyQuery(orgId, (tx) => loadPublicApiCard(tx, orgId, event.scanId));
    case "cards.stored": {
      const cards = (
        await apiKeyQuery(orgId, (tx) =>
          loadPublicApiCardsByScanIds(tx, orgId, event.scanIds),
        )
      ).filter((card) => card.location?.id === event.locationGuid);
      const location = cards[0]?.location;
      if (!location) return null;
      return {
        object: "stored_cards",
        location: { object: "location", id: location.id, name: location.name },
        cards,
      };
    }
  }
}
