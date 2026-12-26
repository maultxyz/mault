import {
  DEFAULT_CARD_CONDITION,
  type TradeOfferAcceptMode,
  type TradeOfferOfferedCardFormValues,
  type TradeOfferStatus,
  type TradesInboxKind,
} from "@magic-vault/shared";
import type { CalloutVariant } from "@/lib/interfaces/callout";
import type { InPersonTradeScanNoticeKind } from "@/lib/interfaces/trade-offers";
import { IconBookmark, IconInbox, IconSend, type Icon } from "@tabler/icons-react";

export const TRADE_OFFERS_QUERY_KEY = "trade-offers";
export const TRADE_OFFER_PICK_UNDO_TOAST_ID_PREFIX = "trade-offer-pick-undo-";
export const PUBLIC_TRADE_OFFERS_QUERY_KEY = "public-trade-offers";
export const TRADE_OFFER_ACCEPT_HINT_KEYS: Record<TradeOfferAcceptMode, string> = {
  pickList: "tradeOffers.pickList.acceptHint",
  askForPick: "tradeOffers.acceptChoiceHint",
  removeNow: "tradeOffers.acceptRemovesHint",
};
export const TRADE_OFFER_LINK_PATHS = {
  collection: "monitor-link",
  storage: "storage-share-link",
  catalog: "shop-catalog",
} as const;
export const TRADE_OFFER_STATUS_BADGE_VARIANTS: Record<
  TradeOfferStatus,
  "info" | "success" | "destructive"
> = {
  pending: "info",
  accepted: "success",
  declined: "destructive",
};
export const DEFAULT_TRADE_OFFER_LANGUAGE = "en";
export const TRADE_OFFER_SEARCH_MIN_LENGTH = 2;
export const TRADE_OFFER_ADD_CARD_SKELETON_COUNT = 10;
export const TRADE_OFFER_ALL_SETS_VALUE = "all";
export const DEFAULT_OFFERED_CARD_VALUES: TradeOfferOfferedCardFormValues = {
  quantity: 1,
  condition: DEFAULT_CARD_CONDITION,
  isFoil: false,
};
export const PUBLIC_GAMES_QUERY_KEY = "public-games";
export const GUEST_TRADE_OFFERS_ACCORDION_VALUE = "sent-offers";
export const TRADES_PATH = "/app/trades";
export const TRADE_OFFER_PARAM = "offer";
export const TRADE_OFFER_TILE_COLLAPSED_COUNT = 12;
export const TRADE_OFFER_LIST_SEARCH_MAX_LENGTH = 100;
export const TRADE_OFFERS_SKELETON_ROWS = 4;
export const TRADE_OFFER_ROW_GRID_CLASS =
  "grid grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)_minmax(0,1fr)_minmax(8rem,auto)] items-center gap-4";
export const TRADE_OFFER_PATH = `${TRADES_PATH}/:offerGuid`;
export const IN_PERSON_TRADE_PATH = `${TRADES_PATH}/new`;
export const TRADE_OFFER_COUNTER_PATH = `${TRADES_PATH}/:offerGuid/counter`;
export const TRADE_OFFER_COUNTER_QUOTE_QUERY_KEY = "trade-offer-counter-quote";
export const IN_PERSON_TRADE_QUOTE_QUERY_KEY = "in-person-trade-quote";
export const IN_PERSON_TRADE_OWNED_SEARCH_QUERY_KEY = "in-person-trade-owned-search";
export const IN_PERSON_TRADE_CATALOG_SEARCH_QUERY_KEY = "in-person-trade-catalog-search";
export const IN_PERSON_TRADE_SEARCH_RESULTS_MAX = 20;
export const IN_PERSON_TRADE_COLLECTION_CARDS_QUERY_KEY = "in-person-trade-collection-cards";
export const IN_PERSON_TRADE_COLLECTION_CARDS_PAGE_SIZE = 30;
export const IN_PERSON_GIVEN_ALL_COLLECTIONS = "all";
export const IN_PERSON_TRADE_SCAN_NOTICE_VARIANTS = {
  "added-given": "success",
  "added-received": "success",
  "not-owned": "warning",
  "limit-reached": "warning",
  "no-match": "info",
  failed: "error",
} as const satisfies Record<InPersonTradeScanNoticeKind, CalloutVariant>;
export const TRADE_OFFER_SIDES = ["wanted", "offered"] as const;
export const OUTGOING_TRADE_OFFERS_QUERY_KEY = "outgoing-trade-offers";
export const TRADE_OFFER_DRAFT_STORAGE_KEY_PREFIX = "mault:trade-offer-draft:";
export const TRADES_BOX_PARAM = "box";
export const TRADES_ITEM_PARAM = "item";
export const TRADES_INBOX_KIND_ALL = "all";
export const TRADES_INBOX_STATE_ALL = "all";
export const TRADES_INBOX_MOBILE_ROW_CLASS =
  "flex min-h-12 w-full items-center px-3 py-2 text-left transition-colors outline-none hover:bg-foreground/6 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset active:bg-foreground/6 motion-reduce:transition-none";
export const TRADES_INBOX_KIND_ICONS: Record<TradesInboxKind, Icon> = {
  received: IconInbox,
  sent: IconSend,
  reservations: IconBookmark,
};
export const SENT_TRADES_PATH = `${TRADES_PATH}?${TRADES_BOX_PARAM}=sent`;
export const MY_RESERVATIONS_PATH = `${TRADES_PATH}?${TRADES_BOX_PARAM}=reservations`;
export const SENT_TRADE_OFFER_PATH = `${TRADES_PATH}/sent/:offerGuid`;

export function tradeOfferPath(offerGuid: string): string {
  return `${TRADES_PATH}/${offerGuid}`;
}

export function tradeOfferCounterPagePath(offerGuid: string): string {
  return `${TRADES_PATH}/${offerGuid}/counter`;
}

export function receivedTradeOfferPath(offerGuid: string): string {
  return `${TRADES_PATH}?${TRADE_OFFER_PARAM}=${offerGuid}`;
}

export function tradesInboxItemPath(itemKey: string): string {
  return `${TRADES_PATH}?${TRADES_ITEM_PARAM}=${encodeURIComponent(itemKey)}`;
}

export function sentTradeOfferPath(offerGuid: string): string {
  return `${TRADES_PATH}/sent/${offerGuid}`;
}
