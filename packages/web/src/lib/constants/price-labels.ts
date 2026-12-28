import { intakeLotPath, PRICE_LABELS_PATH } from "@/lib/constants/business";
import { collectionViewPath } from "@/lib/constants/collections";
import { STORAGE_LOCATION_SEARCH_PARAM, STORAGE_PATH } from "@/lib/constants/storage";
import type { PageRequest } from "@/lib/interfaces/pagination";
import type { PriceLabelSource } from "@magic-vault/shared";

export const PRICE_LABEL_SOURCE_PARAM = "source";

export const PRICE_LABEL_SOURCE_GUID_PARAM = "guid";

export const priceLabelsPath = (source: PriceLabelSource, sourceGuid: string) =>
  `${PRICE_LABELS_PATH}?${new URLSearchParams({
    [PRICE_LABEL_SOURCE_PARAM]: source,
    [PRICE_LABEL_SOURCE_GUID_PARAM]: sourceGuid,
  })}`;

export const PRICE_LABEL_CARD_LIST_PAGE_SIZE = 50;
export const PRICE_LABEL_CARD_LIST_MOBILE_PAGE_SIZE = 10;

export const PRICE_LABEL_INTAKE_LOTS_PAGE: PageRequest = { page: 1, selected: null };

export const PRICE_LABEL_SOURCE_PATHS: Record<PriceLabelSource, (sourceGuid: string) => string> = {
  collection: collectionViewPath,
  location: (sourceGuid) => `${STORAGE_PATH}?${STORAGE_LOCATION_SEARCH_PARAM}=${sourceGuid}`,
  lot: intakeLotPath,
};

export const PRICE_LABEL_CONTENT_GRID_CLASS =
  "grid items-start gap-4 @2xl:grid-cols-[minmax(0,1fr)_minmax(20rem,45%)]";
