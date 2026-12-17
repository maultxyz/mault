import type { PriceLabelOptionsFormValues } from "../schemas/price-labels.schema";
import { LABEL_SHEET_DEFAULT_TEMPLATE_ID } from "./label-sheets.constant";

export const PRICE_LABEL_SOURCES = ["collection", "location", "lot"] as const;

export const PRICE_LABEL_ROUNDING_MODES = ["none", "quarter", "ninetyNine", "whole"] as const;

export const PRICE_LABEL_CARDS_MAX = 1000;

export const PRICE_LABEL_CUSTOM_PRICE_MAX = 1_000_000;

export const PRICE_LABEL_DEFAULT_VALUES: PriceLabelOptionsFormValues = {
  source: "collection",
  sourceGuid: "",
  deselectedScanIds: [],
  customPrices: {},
  showsPrices: true,
  showsBarcodes: true,
  templateId: LABEL_SHEET_DEFAULT_TEMPLATE_ID,
  startPosition: 1,
};

export const PRICE_LABEL_NAME_FONT_SIZE_PER_LABEL_HEIGHT = 0.18;

export const PRICE_LABEL_NAME_MAX_FONT_SIZE = 8;

export const PRICE_LABEL_NAME_MAX_LINES = 2;

export const PRICE_LABEL_LINE_HEIGHT = 1.15;

export const PRICE_LABEL_DETAIL_FONT_RATIO = 0.72;

export const PRICE_LABEL_PRICE_LINE_HEIGHT = 1;

export const PRICE_LABEL_PRICE_FONT_SIZE_PER_LABEL_HEIGHT = 0.3;

export const PRICE_LABEL_PRICE_MAX_FONT_SIZE = 14;

export const PRICE_LABEL_PRICE_COLUMN_RATIO = 0.36;

export const PRICE_LABEL_TEXT_GAP = 2;

export const PRICE_LABEL_BARCODE_HEIGHT_RATIO = 0.38;

export const PRICE_LABEL_BARCODE_BAR_RATIO = 0.72;

export const PRICE_LABEL_SKU_FONT_SIZE_PER_BARCODE_HEIGHT = 0.2;
