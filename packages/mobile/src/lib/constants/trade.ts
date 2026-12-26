import type { StatusTone } from "@/lib/interfaces/theme";
import type { InPersonTradeDraft, TradeScanNotice } from "@/lib/interfaces/trade";

export const TRADE_LINK_BASE_PATHS = {
  collection: "monitor-link",
  storage: "storage-share-link",
} as const;
export const TRADE_LINK_CARDS_PAGE_SIZE = 48;
export const TRADE_LINK_INFO_QUERY_KEY = "trade-link-info";
export const TRADE_LINK_CARDS_QUERY_KEY = "trade-link-cards";
export const TRADE_OFFER_QUOTE_QUERY_KEY = "trade-offer-quote";
export const TRADE_SCAN_TARGET_IN_PERSON = "in-person";
export const TRADE_OFFERS_SENT_BOX = "sent";
export const EMPTY_IN_PERSON_TRADE_DRAFT: InPersonTradeDraft = {
  given: [],
  received: [],
  receiveCollectionGuid: null,
};
export const TRADE_QUANTITY_VALUE_MIN_WIDTH = 28;
export const OFFERED_TRADE_CARD_FOIL_OPTION = "foil";
export const OFFERED_TRADE_CARD_LANGUAGE_OPTION_PREFIX = "language:";
export const TRADE_SCAN_NOTICE_TONES: Record<TradeScanNotice["kind"], StatusTone> = {
  added: "success",
  "not-owned": "warning",
  "limit-reached": "warning",
  "no-match": "warning",
  failed: "destructive",
};
