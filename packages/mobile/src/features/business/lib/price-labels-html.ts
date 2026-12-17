import {
  BRAND_ICON_STROKE_PATHS,
  BRAND_ICON_TIGHT_ASPECT_RATIO,
  BRAND_ICON_TIGHT_VIEW_BOX,
  BRAND_NAME,
  encodeCode128,
  LABEL_BRAND_GAP_RATIO,
  LABEL_BRAND_MARK_HEIGHT_RATIO,
  labelSheetPageRule,
  layoutLabelSheetPages,
  PRICE_LABEL_LINE_HEIGHT,
  PRICE_LABEL_PRICE_LINE_HEIGHT,
  PRICE_LABEL_TEXT_GAP,
  priceLabelDetailText,
  priceLabelLayout,
  toCssMillimetres as mm,
  type LabelSheetTemplate,
  type PriceLabelItem,
  type PriceLabelLayout,
} from "@magic-vault/shared";
import { PRICE_LABEL_BRAND_COLOR } from "@/lib/constants/price-labels";
import { PRINT_FONT_STACK } from "@/lib/constants/printing";
import { escapeHtml } from "@/lib/html";
import type { PriceLabelsHtmlInput } from "@/lib/interfaces/price-labels";

function brandHtml(fontSize: number): string {
  const markHeight = fontSize * LABEL_BRAND_MARK_HEIGHT_RATIO;
  const paths = BRAND_ICON_STROKE_PATHS.map((path) => `<path fill="${PRICE_LABEL_BRAND_COLOR}" d="${path}"/>`).join("");
  return `<div class="brand" style="font-size:${mm(fontSize)};gap:${mm(fontSize * LABEL_BRAND_GAP_RATIO)}"><svg aria-hidden="true" viewBox="${BRAND_ICON_TIGHT_VIEW_BOX}" style="width:${mm(markHeight * BRAND_ICON_TIGHT_ASPECT_RATIO)};height:${mm(markHeight)}">${paths}</svg><span>${escapeHtml(BRAND_NAME)}</span></div>`;
}

function barcodeHtml(sku: string, layout: PriceLabelLayout): string {
  const { bars, totalModules } = encodeCode128(sku);
  const rects = bars.map((bar) => `<rect x="${bar.x}" y="0" width="${bar.width}" height="1"/>`).join("");
  return `<div class="barcode" style="height:${mm(layout.barcodeHeight)}"><svg aria-hidden="true" viewBox="0 0 ${totalModules} 1" preserveAspectRatio="none" shape-rendering="crispEdges" style="height:${mm(layout.barcodeBarHeight)}">${rects}</svg><div class="sku" style="font-size:${mm(layout.skuFontSize)}">${escapeHtml(sku)}</div></div>`;
}

function labelHtml(
  template: LabelSheetTemplate,
  item: PriceLabelItem,
  x: number,
  y: number,
  input: PriceLabelsHtmlInput,
): string {
  const { card } = item;
  const layout = priceLabelLayout(template, item, input);
  const storageCode = card.storageCode
    ? `<div class="detail strong" style="font-size:${mm(layout.detailFontSize)}">${escapeHtml(card.storageCode)}</div>`
    : "";
  const priceColumnStyle = input.showsPrices ? ` style="width:${mm(layout.priceWidth)}"` : "";
  return `<div class="label" style="left:${mm(x)};top:${mm(y)};width:${mm(template.labelWidth)};height:${mm(template.labelHeight)};padding:${mm(layout.padding)}"><div class="body"><div class="row"><div class="text"><div class="name" style="font-size:${mm(layout.nameFontSize)};-webkit-line-clamp:${layout.nameMaxLines}">${escapeHtml(card.name)}</div><div class="details"><div class="detail" style="font-size:${mm(layout.detailFontSize)}">${escapeHtml(priceLabelDetailText(card, input.foilLabel))}</div>${storageCode}</div></div><div class="price-column"${priceColumnStyle}><div class="price" style="font-size:${mm(layout.priceFontSize)}">${escapeHtml(layout.priceText)}</div>${brandHtml(layout.detailFontSize)}</div></div>${input.showsBarcodes ? barcodeHtml(card.sku, layout) : ""}</div></div>`;
}

export function buildPriceLabelsHtml(input: PriceLabelsHtmlInput): string {
  const { template, items, startPosition } = input;
  const pages = layoutLabelSheetPages(template, items.length, startPosition)
    .map(
      (page) =>
        `<div class="page">${page.placements
          .map((placement) => labelHtml(template, items[placement.itemIndex], placement.x, placement.y, input))
          .join("")}</div>`,
    )
    .join("");
  const style = [
    labelSheetPageRule(template),
    "*{box-sizing:border-box}",
    `html,body{margin:0;padding:0;background:#fff;color:#000;font-family:${PRINT_FONT_STACK};font-variant-numeric:tabular-nums;-webkit-print-color-adjust:exact;print-color-adjust:exact}`,
    `.page{position:relative;width:${mm(template.pageWidth)};height:${mm(template.pageHeight)};overflow:hidden;page-break-after:always;break-after:page}`,
    ".page:last-child{page-break-after:auto;break-after:auto}",
    ".label{position:absolute;overflow:hidden}",
    ".body{display:flex;flex-direction:column;width:100%;height:100%}",
    `.row{display:flex;flex:1;min-height:0;gap:${mm(PRICE_LABEL_TEXT_GAP)}}`,
    ".text{display:flex;flex-direction:column;justify-content:space-between;flex:1;min-width:0}",
    `.name{font-weight:600;line-height:${PRICE_LABEL_LINE_HEIGHT};overflow:hidden;overflow-wrap:break-word;display:-webkit-box;-webkit-box-orient:vertical}`,
    ".details{display:flex;flex-direction:column;flex-shrink:0;min-width:0}",
    `.detail{font-weight:500;line-height:${PRICE_LABEL_LINE_HEIGHT};white-space:nowrap;overflow:hidden;text-overflow:ellipsis}`,
    ".detail.strong{font-weight:600}",
    ".price-column{display:flex;flex-direction:column;align-items:flex-end;justify-content:space-between;flex-shrink:0}",
    `.price{font-weight:700;line-height:${PRICE_LABEL_PRICE_LINE_HEIGHT};white-space:nowrap}`,
    ".brand{display:flex;align-items:center;font-weight:600;line-height:1;white-space:nowrap}",
    ".brand svg{flex-shrink:0}",
    ".barcode{display:flex;flex-direction:column;align-items:center;flex-shrink:0}",
    ".barcode svg{width:100%;display:block}",
    `.sku{width:100%;text-align:center;font-weight:500;line-height:${PRICE_LABEL_LINE_HEIGHT};white-space:nowrap;overflow:hidden;text-overflow:ellipsis}`,
  ].join("");
  return `<!DOCTYPE html><html lang="${escapeHtml(input.language)}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${escapeHtml(input.documentTitle)}</title><style>${style}</style></head><body>${pages}</body></html>`;
}
