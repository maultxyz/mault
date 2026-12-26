import {
  BATCH_DIVIDER_SHEET_LAYOUT,
  batchDividerPages,
  batchDividerTextLines,
  buildStorageLabelQrUrl,
  cardCornerMarksPath,
  cardSheetGeometry,
  layoutLabelSheetPages,
  qrModulesPath,
  STORAGE_LABEL_NAME_LINE_HEIGHT,
  STORAGE_LABEL_NAME_MAX_LINES,
  STORAGE_LABEL_QR_QUIET_ZONE_MODULES,
  storageLabelLayout,
  toCssMillimetres as mm,
  type BatchDivider,
  type BatchDividerPlacement,
  type LabelSheetTemplate,
} from "@magic-vault/shared";
import QRCode from "qrcode";
import { escapeHtml } from "@/lib/html";
import { labelBrandHtml, labelDocumentHtml } from "@/lib/label-html";
import type {
  BatchDividersHtmlInput,
  StorageLabelLocation,
  StorageLabelsHtmlInput,
} from "@/lib/interfaces/storage-labels";

function storageLabelHtml(
  template: LabelSheetTemplate,
  location: StorageLabelLocation,
  x: number,
  y: number,
  { orgId, webOrigin }: StorageLabelsHtmlInput,
): string {
  const url = buildStorageLabelQrUrl(webOrigin, { locationGuid: location.guid, orgId }, location.labelShortUrl);
  const { modules } = QRCode.create(url, { errorCorrectionLevel: "M" });
  const layout = storageLabelLayout(template, location.name, modules.size);
  const quietZone = -STORAGE_LABEL_QR_QUIET_ZONE_MODULES;
  const qrCode = `<svg aria-hidden="true" shape-rendering="crispEdges" viewBox="${quietZone} ${quietZone} ${layout.qrModuleSpan} ${layout.qrModuleSpan}" style="position:absolute;left:${mm(layout.padding)};top:${mm(layout.qrTop)};width:${mm(layout.qrSize)};height:${mm(layout.qrSize)}"><path fill="#000" d="${qrModulesPath(modules)}"/></svg>`;
  const text = `<div class="text" style="left:${mm(layout.textLeft)};top:${mm(layout.qrTop + layout.qrQuietZoneSize)};width:${mm(layout.textWidth)};height:${mm(layout.qrSize - layout.qrQuietZoneSize * 2)}"><div class="name" style="font-size:${mm(layout.nameFontSize)}">${escapeHtml(location.name)}</div>${labelBrandHtml(layout.detailFontSize)}</div>`;
  return `<div class="label" style="left:${mm(x)};top:${mm(y)};width:${mm(template.labelWidth)};height:${mm(template.labelHeight)}">${qrCode}${text}</div>`;
}

export function buildStorageLabelsHtml(input: StorageLabelsHtmlInput): string {
  const { template, locations, startPosition, documentTitle, language } = input;
  return labelDocumentHtml({
    page: template,
    pagesHtml: layoutLabelSheetPages(template, locations.length, startPosition).map((page) =>
      page.placements
        .map((placement) => storageLabelHtml(template, locations[placement.itemIndex], placement.x, placement.y, input))
        .join(""),
    ),
    styles: [
      ".text{position:absolute;display:flex;flex-direction:column;justify-content:space-between}",
      `.name{font-weight:600;line-height:${STORAGE_LABEL_NAME_LINE_HEIGHT};overflow:hidden;overflow-wrap:break-word;display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:${STORAGE_LABEL_NAME_MAX_LINES}}`,
    ],
    documentTitle,
    language,
  });
}

function cutLinesSvg(): string {
  const layout = BATCH_DIVIDER_SHEET_LAYOUT;
  const geometry = cardSheetGeometry(layout);
  const gridRight = geometry.gridLeft + geometry.gridWidth;
  const gridBottom = geometry.gridTop + geometry.gridHeight;
  const path = [
    ...geometry.trimXs.map((x) => `M${x} 0V${geometry.gridTop}M${x} ${gridBottom}V${layout.pageHeight}`),
    ...geometry.trimYs.map((y) => `M0 ${y}H${geometry.gridLeft}M${gridRight} ${y}H${layout.pageWidth}`),
  ].join("");
  return `<path fill="none" stroke="${layout.cutLineColor}" stroke-width="${layout.cutLineWidth}" d="${path}"/>`;
}

function dividerSvg({ divider, left, top }: BatchDividerPlacement, textLinesOf: (divider: BatchDivider) => string): string {
  const layout = BATCH_DIVIDER_SHEET_LAYOUT;
  const width = layout.tileWidth - layout.bleed * 2;
  const height = layout.tileHeight - layout.bleed * 2;
  return `<g transform="translate(${left} ${top})"><line x1="0" x2="${width}" y1="${layout.tabHeight}" y2="${layout.tabHeight}" stroke="${layout.cardTopLineColor}" stroke-width="${layout.cutLineWidth}" stroke-dasharray="${layout.cardTopLineDash}"/>${textLinesOf(divider)}<path fill="none" stroke="${layout.cornerMark.color}" stroke-width="${layout.cornerMark.width}" d="${cardCornerMarksPath(width, height, layout.cornerMark.length)}"/></g>`;
}

export function buildBatchDividersHtml(input: BatchDividersHtmlInput): string {
  const layout = BATCH_DIVIDER_SHEET_LAYOUT;
  const textLinesOf = (divider: BatchDivider) =>
    batchDividerTextLines(divider, input.showsLocationName, input.textLabels)
      .map(
        (line) =>
          `<text x="${layout.padding}" y="${line.baseline}" font-size="${line.fontSize}"${line.isTitle ? ' font-weight="600"' : ""}>${escapeHtml(line.text)}</text>`,
      )
      .join("");
  return labelDocumentHtml({
    page: layout,
    pagesHtml: batchDividerPages(input.dividers).map(
      ({ placements }) =>
        `<svg viewBox="0 0 ${layout.pageWidth} ${layout.pageHeight}" style="display:block;width:${mm(layout.pageWidth)};height:${mm(layout.pageHeight)}">${cutLinesSvg()}${placements.map((placement) => dividerSvg(placement, textLinesOf)).join("")}</svg>`,
    ),
    styles: [],
    documentTitle: input.documentTitle,
    language: input.language,
  });
}
