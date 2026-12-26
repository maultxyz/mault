import { cardSheetGeometry } from "./card-sheet";
import {
  BATCH_DIVIDER_SHEET_LAYOUT,
  BATCH_DIVIDERS_MAX,
  BATCH_DIVIDERS_PER_PAGE,
  STORAGE_LABEL_DETAIL_FONT_RATIO,
  STORAGE_LABEL_NAME_MAX_FONT_SIZE,
  STORAGE_LABEL_NAME_MAX_LINES,
  STORAGE_LABEL_QR_HEIGHT_PER_NAME_FONT_SIZE,
  STORAGE_LABEL_QR_QUIET_ZONE_MODULES,
  STORAGE_LABEL_TEXT_GAP,
} from "./constants/storage-label-sheets.constant";
import type { LabelSheetTemplate } from "./interfaces/label-sheets.interface";
import type {
  BatchDivider,
  BatchDividerPage,
  BatchDividerPlan,
  BatchDividerTextLabels,
  BatchDividerTextLine,
  StorageLabelLayout,
} from "./interfaces/storage-label-sheets.interface";
import type { StorageLocation } from "./interfaces/storage-locations.interface";
import { fittedLabelFontSize } from "./label-sheet";
import { formatStorageSlot } from "./storage-slot";

export function customDividerTexts(customDividerText: string): string[] {
  return customDividerText
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);
}

function customDividers(customTexts: string[], location: StorageLocation | null): BatchDivider[] {
  return customTexts.map((text, index) => ({
    kind: "custom",
    key: `${location?.guid ?? "custom"}-custom-${index}`,
    text,
    locationName: location?.name ?? null,
  }));
}

function locationBatchDividers(location: StorageLocation): BatchDivider[] {
  const { batchSize, capacity } = location;
  if (!batchSize || batchSize < 1 || !capacity || capacity < 1) return [];
  return Array.from({ length: Math.ceil(capacity / batchSize) }, (_, index) => {
    const batch = index + 1;
    return {
      kind: "batch",
      key: `${location.guid}-${batch}`,
      locationName: location.name,
      batch,
      firstSlot: formatStorageSlot((batch - 1) * batchSize + 1, batchSize),
      lastSlot: formatStorageSlot(Math.min(batch * batchSize, capacity), batchSize),
    };
  });
}

export function planBatchDividers(
  locations: StorageLocation[],
  customDividerText = "",
  maxDividers = BATCH_DIVIDERS_MAX,
): BatchDividerPlan {
  const customTexts = customDividerTexts(customDividerText);
  const skippedLocationNames: string[] = [];
  const allDividers =
    locations.length === 0
      ? customDividers(customTexts, null)
      : locations.flatMap((location) => {
          const batchDividers = locationBatchDividers(location);
          if (batchDividers.length === 0) skippedLocationNames.push(location.name);
          return [...customDividers(customTexts, location), ...batchDividers];
        });
  return {
    dividers: allDividers.slice(0, maxDividers),
    totalDividers: allDividers.length,
    skippedLocationNames,
  };
}

export function batchDividerPages(dividers: readonly BatchDivider[]): BatchDividerPage[] {
  const layout = BATCH_DIVIDER_SHEET_LAYOUT;
  const geometry = cardSheetGeometry(layout);
  return Array.from({ length: Math.ceil(dividers.length / BATCH_DIVIDERS_PER_PAGE) }, (_, pageIndex) => ({
    pageNumber: pageIndex + 1,
    placements: dividers
      .slice(pageIndex * BATCH_DIVIDERS_PER_PAGE, (pageIndex + 1) * BATCH_DIVIDERS_PER_PAGE)
      .map((divider, index) => ({
        divider,
        left: geometry.gridLeft + (index % layout.columns) * layout.tileWidth + layout.bleed,
        top: geometry.gridTop + Math.floor(index / layout.columns) * layout.tileHeight + layout.bleed,
      })),
  }));
}

export function batchDividerTextLines(
  divider: BatchDivider,
  showsLocationName: boolean,
  labels: BatchDividerTextLabels,
): BatchDividerTextLine[] {
  const layout = BATCH_DIVIDER_SHEET_LAYOUT;
  const textWidth = layout.tileWidth - layout.bleed * 2 - layout.padding * 2;
  const title = divider.kind === "custom" ? divider.text : labels.batchTitle(divider.batch);
  const texts = [
    { text: title, fontSize: fittedLabelFontSize(title, textWidth, layout.titleMaxFontSize, 1), isTitle: true },
  ];
  if (showsLocationName && divider.locationName) {
    texts.push({
      text: divider.locationName,
      fontSize: fittedLabelFontSize(divider.locationName, textWidth, layout.detailFontSize, 1),
      isTitle: false,
    });
  }
  if (divider.kind === "batch") {
    texts.push({
      text: labels.slotRange(divider.firstSlot, divider.lastSlot),
      fontSize: layout.detailFontSize,
      isTitle: false,
    });
  }
  const lines: BatchDividerTextLine[] = [];
  for (const line of texts) {
    const previous = lines.at(-1);
    const top = previous ? previous.baseline + previous.fontSize * 0.2 + layout.lineGap : layout.padding;
    lines.push({ ...line, baseline: top + line.fontSize * 0.8 });
  }
  return lines;
}

export function storageLabelLayout(
  template: LabelSheetTemplate,
  locationName: string,
  qrModuleCount: number,
): StorageLabelLayout {
  const padding = template.contentPadding;
  const qrSize = Math.min(template.labelHeight - padding * 2, template.labelWidth / 2);
  const qrModuleSpan = qrModuleCount + STORAGE_LABEL_QR_QUIET_ZONE_MODULES * 2;
  const textLeft = padding + qrSize + STORAGE_LABEL_TEXT_GAP;
  const textWidth = template.labelWidth - textLeft - padding;
  const nameFontSize = fittedLabelFontSize(
    locationName,
    textWidth,
    Math.min(STORAGE_LABEL_NAME_MAX_FONT_SIZE, qrSize / STORAGE_LABEL_QR_HEIGHT_PER_NAME_FONT_SIZE),
    STORAGE_LABEL_NAME_MAX_LINES,
  );
  return {
    padding,
    qrSize,
    qrTop: (template.labelHeight - qrSize) / 2,
    qrModuleSpan,
    qrQuietZoneSize: (qrSize / qrModuleSpan) * STORAGE_LABEL_QR_QUIET_ZONE_MODULES,
    textLeft,
    textWidth,
    nameFontSize,
    detailFontSize: nameFontSize * STORAGE_LABEL_DETAIL_FONT_RATIO,
  };
}

export function qrModulesPath(modules: { size: number; get: (row: number, column: number) => unknown }): string {
  const segments: string[] = [];
  for (let row = 0; row < modules.size; row++) {
    for (let column = 0; column < modules.size; column++) {
      if (modules.get(row, column)) segments.push(`M${column} ${row}h1v1h-1z`);
    }
  }
  return segments.join("");
}
