import type { CardActivity } from "../interfaces/card-activity.interface";

export const STORED_CARD_ACTIVITY_EVENT_TYPES = [
  "receivedInTrade",
  "cardChanged",
  "conditionChanged",
  "finishChanged",
  "languageChanged",
  "stampChanged",
  "movedCollection",
  "locationChanged",
  "takenFromBin",
  "rescanned",
  "reviewed",
  "costChanged",
  "readyToListChanged",
  "marketplaceListed",
  "marketplaceDelisted",
  "shareLinkCreated",
  "shareLinkRevoked",
] as const;

export const CARD_ACTIVITY_EVENT_TYPES = [
  "added",
  ...STORED_CARD_ACTIVITY_EVENT_TYPES,
  "sellPriceChanged",
  "reserved",
  "reservationCollected",
  "reservationReleased",
] as const;

export const CARD_ACTIVITY_ACTOR_KINDS = ["user", "automatic", "apiKey", "customer", "unknown"] as const;

export const CARD_ACTIVITY_EVENTS_MAX = 200;

export const CARD_ACTIVITY_PAGE_SIZE = 10;

export const CARD_ACTIVITY_PAGE_SIZE_MAX = 50;

export const CARD_ACTIVITY_OFFSET_PARAM = "offset";

export const CARD_ACTIVITY_LIMIT_PARAM = "limit";

export const CARD_ACTIVITY_QUERY_KEY = "card-activity";

export const CARD_ACTIVITY_STALE_MS = 0;

export const EMPTY_CARD_ACTIVITY: CardActivity = { events: [], nextOffset: null };
