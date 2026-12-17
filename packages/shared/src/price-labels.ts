import {
  PRICE_LABEL_BARCODE_BAR_RATIO,
  PRICE_LABEL_BARCODE_HEIGHT_RATIO,
  PRICE_LABEL_DETAIL_FONT_RATIO,
  PRICE_LABEL_NAME_FONT_SIZE_PER_LABEL_HEIGHT,
  PRICE_LABEL_NAME_MAX_FONT_SIZE,
  PRICE_LABEL_NAME_MAX_LINES,
  PRICE_LABEL_PRICE_COLUMN_RATIO,
  PRICE_LABEL_PRICE_FONT_SIZE_PER_LABEL_HEIGHT,
  PRICE_LABEL_PRICE_MAX_FONT_SIZE,
  PRICE_LABEL_SKU_FONT_SIZE_PER_BARCODE_HEIGHT,
  PRICE_LABEL_SOURCES,
  PRICE_LABEL_TEXT_GAP,
} from "./constants/price-labels.constant";
import type { LabelSheetTemplate } from "./interfaces/label-sheets.interface";
import type {
  PriceLabelCard,
  PriceLabelItem,
  PriceLabelLayout,
  PriceLabelLayoutOptions,
  PriceLabelRoundingMode,
  PriceLabelSource,
} from "./interfaces/price-labels.interface";
import { fittedLabelFontSize } from "./label-sheet";

const CENTS_PER_UNIT = 100;
const QUARTER_CENTS = 25;

export function roundPriceUp(price: number, rounding: PriceLabelRoundingMode): number {
  const cents = Math.round(price * CENTS_PER_UNIT);
  if (cents <= 0) return 0;
  return roundCentsUp(cents, rounding) / CENTS_PER_UNIT;
}

function roundCentsUp(cents: number, rounding: PriceLabelRoundingMode): number {
  switch (rounding) {
    case "quarter":
      return Math.ceil(cents / QUARTER_CENTS) * QUARTER_CENTS;
    case "whole":
      return Math.ceil(cents / CENTS_PER_UNIT) * CENTS_PER_UNIT;
    case "ninetyNine":
      return Math.ceil((cents + 1) / CENTS_PER_UNIT) * CENTS_PER_UNIT - 1;
    case "none":
      return cents;
  }
}

export function buildPriceLabelItems(
  cards: PriceLabelCard[],
  customPrices: Record<string, number>,
): PriceLabelItem[] {
  return cards.map((card) => {
    const customPrice = customPrices[card.scanId];
    const hasCustomPrice = customPrice !== undefined && Number.isFinite(customPrice);
    return {
      card,
      labelPrice: hasCustomPrice ? customPrice : card.sellPrice,
      hasCustomPrice,
    };
  });
}

export function labelPriceFormatter(language: string, currency: string): (price: number) => string {
  const formatter = new Intl.NumberFormat(language, { style: "currency", currency });
  return (price) => formatter.format(price);
}

export function toPriceLabelSource(value: string | null | undefined): PriceLabelSource | null {
  return PRICE_LABEL_SOURCES.find((source) => source === value) ?? null;
}

export function priceLabelLayout(
  template: LabelSheetTemplate,
  item: PriceLabelItem,
  { showsPrices, showsBarcodes, formatLabelPrice }: PriceLabelLayoutOptions,
): PriceLabelLayout {
  const padding = template.contentPadding;
  const contentWidth = template.labelWidth - padding * 2;
  const contentHeight = template.labelHeight - padding * 2;
  const barcodeHeight = showsBarcodes ? contentHeight * PRICE_LABEL_BARCODE_HEIGHT_RATIO : 0;
  const textLabelHeight = template.labelHeight - barcodeHeight;
  const priceWidth = showsPrices ? contentWidth * PRICE_LABEL_PRICE_COLUMN_RATIO : 0;
  const textWidth = showsPrices ? contentWidth - priceWidth - PRICE_LABEL_TEXT_GAP : contentWidth;
  const priceText = !showsPrices || item.labelPrice === null ? "" : formatLabelPrice(item.labelPrice);
  const nameMaxFontSize = Math.min(
    PRICE_LABEL_NAME_MAX_FONT_SIZE,
    textLabelHeight * PRICE_LABEL_NAME_FONT_SIZE_PER_LABEL_HEIGHT,
  );
  const nameMaxLines = item.card.storageCode ? 1 : PRICE_LABEL_NAME_MAX_LINES;
  return {
    padding,
    contentWidth,
    contentHeight,
    barcodeHeight,
    barcodeBarHeight: barcodeHeight * PRICE_LABEL_BARCODE_BAR_RATIO,
    skuFontSize: barcodeHeight * PRICE_LABEL_SKU_FONT_SIZE_PER_BARCODE_HEIGHT,
    priceWidth,
    textWidth,
    priceText,
    nameFontSize: fittedLabelFontSize(item.card.name, textWidth, nameMaxFontSize, nameMaxLines),
    nameMaxLines,
    priceFontSize: fittedLabelFontSize(
      priceText,
      priceWidth,
      Math.min(
        PRICE_LABEL_PRICE_MAX_FONT_SIZE,
        textLabelHeight * PRICE_LABEL_PRICE_FONT_SIZE_PER_LABEL_HEIGHT,
      ),
      1,
    ),
    detailFontSize: nameMaxFontSize * PRICE_LABEL_DETAIL_FONT_RATIO,
  };
}

export function priceLabelDetailText(card: PriceLabelCard, foilLabel: string): string {
  return [
    [card.setCode.toUpperCase(), card.collectorNumber && `#${card.collectorNumber}`]
      .filter(Boolean)
      .join(" "),
    card.condition,
    card.isFoil && foilLabel,
    card.language?.toUpperCase(),
  ]
    .filter(Boolean)
    .join(" · ");
}

export function priceLabelPageDescriptionLabels(
  items: PriceLabelItem[],
  itemIndexes: number[],
  { showsPrices, showsBarcodes, formatLabelPrice }: PriceLabelLayoutOptions,
): string {
  return itemIndexes
    .map((itemIndex) => {
      const { card, labelPrice } = items[itemIndex];
      return [
        card.name,
        !showsPrices || labelPrice === null ? null : formatLabelPrice(labelPrice),
        card.storageCode,
        showsBarcodes ? card.sku : null,
      ]
        .filter(Boolean)
        .join(" ");
    })
    .join(", ");
}
