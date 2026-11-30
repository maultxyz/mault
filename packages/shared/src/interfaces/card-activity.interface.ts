import type {
  CARD_ACTIVITY_ACTOR_KINDS,
  CARD_ACTIVITY_EVENT_TYPES,
  STORED_CARD_ACTIVITY_EVENT_TYPES,
} from "../constants/card-activity.constant";

export type CardActivityEventType = (typeof CARD_ACTIVITY_EVENT_TYPES)[number];

export type StoredCardActivityEventType = (typeof STORED_CARD_ACTIVITY_EVENT_TYPES)[number];

export type CardActivityActorKind = (typeof CARD_ACTIVITY_ACTOR_KINDS)[number];

export interface CardActivityEvent {
  id: string;
  type: CardActivityEventType;
  occurredAt: string;
  actorKind: CardActivityActorKind;
  actorName: string | null;
  previousValue: string | null;
  nextValue: string | null;
  previousAmount: number | null;
  nextAmount: number | null;
  currency: string | null;
  context: string | null;
}

export interface CardActivity {
  events: CardActivityEvent[];
  nextOffset: number | null;
}

export interface CardActivityPageRequest {
  offset: number;
  limit: number;
}

export interface CardActivityFormatters {
  price: (amount: number, currency: string | null) => string;
  condition: (condition: string) => string;
  language: (language: string) => string;
  finish: (finish: string | null) => string;
  stamp: (stamp: string | null) => string;
}

export interface CardActivityMessage {
  key: string;
  values: Record<string, string>;
}
