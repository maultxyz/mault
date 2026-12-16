import { LabelBrand } from "@/components/label-brand";
import { LabelSheet } from "@/components/label-sheet";
import { PriceLabelBarcode } from "@/features/business/components/price-label-barcode";
import type {
  PriceLabelProps,
  PriceLabelSheetProps,
} from "@/lib/interfaces/price-labels";
import { cn } from "@/lib/utils";
import {
  PRICE_LABEL_LINE_HEIGHT,
  PRICE_LABEL_PRICE_LINE_HEIGHT,
  PRICE_LABEL_TEXT_GAP,
  priceLabelDetailText,
  priceLabelLayout,
  priceLabelPageDescriptionLabels,
} from "@magic-vault/shared";
import { useTranslation } from "react-i18next";

function PriceLabel({
  template,
  item,
  formatLabelPrice,
  showsPrices,
  showsBarcodes,
}: PriceLabelProps) {
  const { t: tCards } = useTranslation("cards");
  const { card } = item;
  const layout = priceLabelLayout(template, item, { showsPrices, showsBarcodes, formatLabelPrice });
  const detailText = priceLabelDetailText(card, tCards("foil"));
  return (
    <foreignObject
      x={layout.padding}
      y={layout.padding}
      width={layout.contentWidth}
      height={layout.contentHeight}
    >
      <div className="flex h-full flex-col text-black">
        <div className="flex min-h-0 flex-1" style={{ gap: `${PRICE_LABEL_TEXT_GAP}px` }}>
          <div className="flex min-w-0 flex-1 flex-col justify-between">
            <div
              className={cn(
                "min-h-0 font-heading font-semibold break-words",
                layout.nameMaxLines === 1 ? "line-clamp-1" : "line-clamp-2",
              )}
              style={{ fontSize: `${layout.nameFontSize}px`, lineHeight: PRICE_LABEL_LINE_HEIGHT }}
            >
              {card.name}
            </div>
            <div className="flex min-w-0 shrink-0 flex-col">
              <div
                className="truncate font-medium tabular-nums"
                style={{ fontSize: `${layout.detailFontSize}px`, lineHeight: PRICE_LABEL_LINE_HEIGHT }}
              >
                {detailText}
              </div>
              {card.storageCode && (
                <div
                  className="truncate font-semibold tabular-nums"
                  style={{ fontSize: `${layout.detailFontSize}px`, lineHeight: PRICE_LABEL_LINE_HEIGHT }}
                >
                  {card.storageCode}
                </div>
              )}
            </div>
          </div>
          <div
            className="flex shrink-0 flex-col items-end justify-between"
            style={showsPrices ? { width: `${layout.priceWidth}px` } : undefined}
          >
            <div
              className="font-heading font-bold tabular-nums whitespace-nowrap"
              style={{ fontSize: `${layout.priceFontSize}px`, lineHeight: PRICE_LABEL_PRICE_LINE_HEIGHT }}
            >
              {layout.priceText}
            </div>
            <LabelBrand fontSize={layout.detailFontSize} />
          </div>
        </div>
        {showsBarcodes && (
          <PriceLabelBarcode
            sku={card.sku}
            height={layout.barcodeHeight}
            skuFontSize={layout.skuFontSize}
          />
        )}
      </div>
    </foreignObject>
  );
}

export function PriceLabelSheet({
  template,
  items,
  startPosition,
  formatLabelPrice,
  showsPrices,
  showsBarcodes,
  visiblePages,
}: PriceLabelSheetProps) {
  const { t } = useTranslation("business");
  return (
    <LabelSheet
      template={template}
      itemCount={items.length}
      startPosition={startPosition}
      visiblePages={visiblePages}
      itemKey={(itemIndex) => items[itemIndex].card.scanId}
      renderLabel={(itemIndex) => (
        <PriceLabel
          template={template}
          item={items[itemIndex]}
          formatLabelPrice={formatLabelPrice}
          showsPrices={showsPrices}
          showsBarcodes={showsBarcodes}
        />
      )}
      describePage={(itemIndexes, pageNumber) =>
        t("priceLabels.sheet.pageDescription", {
          page: pageNumber,
          labels: priceLabelPageDescriptionLabels(items, itemIndexes, {
            showsPrices,
            showsBarcodes,
            formatLabelPrice,
          }),
        })
      }
    />
  );
}
