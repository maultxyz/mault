import type { CardActivityEventType } from "@magic-vault/shared";
import type { IconName } from "@/lib/interfaces/ui";

export const CARD_ACTIVITY_SKELETON_ROWS = 3;

export const CARD_ACTIVITY_EVENT_ICONS: Record<CardActivityEventType, IconName> = {
  added: "plus",
  receivedInTrade: "transfer",
  cardChanged: "edit",
  conditionChanged: "condition",
  finishChanged: "sparkles",
  languageChanged: "language",
  stampChanged: "stamp",
  movedCollection: "collections",
  locationChanged: "storage",
  takenFromBin: "sorter",
  rescanned: "scan",
  reviewed: "check",
  costChanged: "coins",
  sellPriceChanged: "coins",
  readyToListChanged: "checkAll",
  marketplaceListed: "store",
  marketplaceDelisted: "store",
  shareLinkCreated: "share",
  shareLinkRevoked: "dismiss",
  reserved: "bookmark",
  reservationCollected: "success",
  reservationReleased: "close",
};
export const CARD_ACTIVITY_TIMELINE_ROW_GAP = 20;
