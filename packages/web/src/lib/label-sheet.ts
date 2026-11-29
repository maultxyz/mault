import {
  LABEL_SHEET_AVERAGE_CHARACTER_WIDTH_RATIO,
  LABEL_SHEET_PRINT_HIDE_APP_STYLE,
} from "@/lib/constants/label-sheets";
import type {
  LabelSheetPage,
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

export function layoutLabelSheetPages(
  template: LabelSheetTemplate,
  itemCount: number,
  startPosition: number,
): LabelSheetPage[] {
  const sheetCapacity = labelsPerSheet(template);
  const firstSlot = Math.min(Math.max(Math.trunc(startPosition), 1), sheetCapacity) - 1;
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
