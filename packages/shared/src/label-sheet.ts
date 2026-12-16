import {
  LABEL_SHEET_AVERAGE_CHARACTER_WIDTH_RATIO,
  LABEL_SHEET_TEMPLATE_FEATURE_FLAGS,
  LABEL_SHEET_TEMPLATE_IDS,
} from "./constants/label-sheets.constant";
import type { FeatureFlagKey } from "./interfaces/feature-flags.interface";
import type {
  LabelSheetPage,
  LabelSheetTemplate,
  LabelSheetTemplateId,
} from "./interfaces/label-sheets.interface";

export function labelsPerSheet(template: LabelSheetTemplate): number {
  return template.columns * template.rows;
}

export function isLabelRoll(template: LabelSheetTemplate): boolean {
  return labelsPerSheet(template) === 1;
}

export function toCssMillimetres(length: number): string {
  return `${Number(length.toFixed(2))}mm`;
}

export function labelSheetPageRule(page: { pageWidth: number; pageHeight: number }): string {
  return `@page { size: ${toCssMillimetres(page.pageWidth)} ${toCssMillimetres(page.pageHeight)}; margin: 0; }`;
}

export function availableLabelSheetTemplateIds(
  selectedTemplateId: LabelSheetTemplateId,
  featureFlags: Partial<Record<FeatureFlagKey, boolean>> | undefined,
): LabelSheetTemplateId[] {
  return LABEL_SHEET_TEMPLATE_IDS.filter((templateId) => {
    const flag = LABEL_SHEET_TEMPLATE_FEATURE_FLAGS[templateId];
    return !flag || templateId === selectedTemplateId || featureFlags?.[flag] === true;
  });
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
