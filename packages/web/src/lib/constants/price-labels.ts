import { PRICE_LABELS_PATH } from "@/lib/constants/business";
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

export const PRICE_LABEL_INTAKE_LOTS_PAGE: PageRequest = { page: 1, selected: null };
