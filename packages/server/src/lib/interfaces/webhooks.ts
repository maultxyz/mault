import type { SorterAlertWebhookData, WebhookEventType } from "@magic-vault/shared";

export type RecordedWebhookEvent =
  | { type: "card.scanned"; scanId: string }
  | { type: "cards.stored"; locationGuid: string; scanIds: string[] }
  | { type: "sorter.alert"; alert: SorterAlertWebhookData };

export interface ClaimedWebhookEvent {
  id: number;
  orgId: string;
  event: RecordedWebhookEvent;
  attempt: number;
  createdAt: Date;
}

export interface DueWorkPumpOptions<T> {
  name: string;
  concurrency: number;
  claimDue: (limit: number) => Promise<T[]>;
  run: (item: T) => Promise<void>;
  msUntilNextDue: () => Promise<number | null>;
}

export interface DueWorkPump {
  wake: () => void;
}

export interface WebhookDeliveryJob {
  endpointId: number;
  eventId: string;
  type: WebhookEventType;
  body: string;
  attempt: number;
}


export interface ClaimedWebhookDelivery extends WebhookDeliveryJob {
  id: number;
}

export interface WebhookDeliveryResult {
  ok: boolean;
  status: number | null;
  error: string | null;
}

export interface WebhookEndpointRow {
  id: number;
  guid: string;
  url: string;
  description: string | null;
  events: string[];
  createdBy: string;
  createdAt: Date;
  disabledAt: Date | null;
  disabledReason: string | null;
  lastDeliveryAt: Date | null;
  lastStatus: number | null;
  lastError: string | null;
  consecutiveFailures: number;
}

export interface WebhookTarget {
  id: number;
  url: string;
  secret: string;
}
