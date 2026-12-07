import {
  LABEL_SHEET_AVERAGE_CHARACTER_WIDTH_RATIO,
  LABEL_SHEET_PRINT_HIDE_APP_STYLE,
} from "@/lib/constants/label-sheets";
import type {
  LabelSheetPage,
  LabelSheetPageRange,
  LabelSheetTemplate,
} from "@/lib/interfaces/label-sheets";

export function labelsPerSheet(template: LabelSheetTemplate): number {
  return template.columns * template.rows;
}

export function isLabelRoll(template: LabelSheetTemplate): boolean {
  return labelsPerSheet(template) === 1;
}

export function toCssMillimetres(length: number): string {
  return `${Number(length.toFixed(2))}mm`;
}

export function labelSheetPrintPageStyle(page: { pageWidth: number; pageHeight: number }): string {
  return `@page { size: ${toCssMillimetres(page.pageWidth)} ${toCssMillimetres(page.pageHeight)}; margin: 0; } ${LABEL_SHEET_PRINT_HIDE_APP_STYLE}`;
}

function labelSheetFirstSlot(template: LabelSheetTemplate, startPosition: number): number {
  return Math.min(Math.max(Math.trunc(startPosition), 1), labelsPerSheet(template)) - 1;
}

export function labelSheetPageCount(
  template: LabelSheetTemplate,
  itemCount: number,
  startPosition: number,
): number {
  if (itemCount <= 0) return 0;
  return Math.ceil((labelSheetFirstSlot(template, startPosition) + itemCount) / labelsPerSheet(template));
}

export function labelSheetPreviewPageRange(
  pageCount: number,
  pagesPerView: number,
  view: number,
): LabelSheetPageRange {
  return {
    firstPageNumber: (view - 1) * pagesPerView + 1,
    lastPageNumber: Math.min(view * pagesPerView, pageCount),
  };
}

export function isLabelSheetPageVisible(
  pageNumber: number,
  visiblePages: LabelSheetPageRange | undefined,
): boolean {
  return (
    !visiblePages ||
    (pageNumber >= visiblePages.firstPageNumber && pageNumber <= visiblePages.lastPageNumber)
  );
}

export function layoutLabelSheetPages(
  template: LabelSheetTemplate,
  itemCount: number,
  startPosition: number,
): LabelSheetPage[] {
  const sheetCapacity = labelsPerSheet(template);
  const firstSlot = labelSheetFirstSlot(template, startPosition);
  const pages: LabelSheetPage[] = [];
  for (let itemIndex = 0; itemIndex < itemCount; itemIndex++) {
    const slot = firstSlot + itemIndex;
    const pageIndex = Math.floor(slot / sheetCapacity);
    const slotOnPage = slot % sheetCapacity;
    const column = slotOnPage % template.columns;
    const row = Math.floor(slotOnPage / template.columns);
    if (!pages[pageIndex]) pages[pageIndex] = { pageNumber: pageIndex + 1, placements: [] };
    pages[pageIndex].placements.push({
      x: template.marginLeft + column * template.horizontalPitch,
      y: template.marginTop + row * template.verticalPitch,
      itemIndex,
    });
  }
  return pages;
}

export function fittedLabelFontSize(
  text: string,
  textWidth: number,
  maxFontSize: number,
  maxLines: number,
): number {
  const fittedFontSize =
    (textWidth * maxLines) / Math.max(text.length, 1) / LABEL_SHEET_AVERAGE_CHARACTER_WIDTH_RATIO;
  return Math.min(maxFontSize, fittedFontSize);
}
