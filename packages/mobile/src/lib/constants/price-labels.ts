import { BUSINESS_QUERY_KEY } from "@/lib/constants/business";

export const PRICE_LABELS_PATHNAME = "/business/price-labels";
export const PRICE_LABELS_QUERY_KEY = [...BUSINESS_QUERY_KEY, "price-labels"] as const;
export const PRICE_LABEL_CARD_LIST_PAGE_SIZE = 50;
export const PRICE_LABEL_FILE_NAME = "price-labels.pdf";
export const PRICE_LABEL_BRAND_COLOR = "#000";
