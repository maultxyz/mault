import type { STORAGE_LABEL_SHEET_KINDS } from "../constants/storage-label-sheets.constant";
import type { CardCornerMark, CardSheetGrid } from "./card-sheets.interface";

export type StorageLabelSheetKind = (typeof STORAGE_LABEL_SHEET_KINDS)[number];

export type BatchDivider =
  | {
      kind: "batch";
      key: string;
      locationName: string;
      batch: number;
      firstSlot: string;
      lastSlot: string;
    }
  | { kind: "custom"; key: string; text: string; locationName: string | null };

export interface BatchDividerPlan {
  dividers: BatchDivider[];
  totalDividers: number;
  skippedLocationNames: string[];
}

export interface BatchDividerTextLine {
  text: string;
  fontSize: number;
  baseline: number;
  isTitle: boolean;
}

export interface BatchDividerTextLabels {
  batchTitle: (batch: number) => string;
  slotRange: (firstSlot: string, lastSlot: string) => string;
}

export interface BatchDividerPlacement {
  divider: BatchDivider;
  left: number;
  top: number;
}

export interface BatchDividerPage {
  pageNumber: number;
  placements: BatchDividerPlacement[];
}

export interface BatchDividerSheetLayout extends CardSheetGrid {
  cornerMark: CardCornerMark;
  tabHeight: number;
  padding: number;
  titleMaxFontSize: number;
  detailFontSize: number;
  lineGap: number;
  cutLineWidth: number;
  cutLineColor: string;
  cardTopLineColor: string;
  cardTopLineDash: string;
}

export interface StorageLabelLayout {
  padding: number;
  qrSize: number;
  qrTop: number;
  qrModuleSpan: number;
  qrQuietZoneSize: number;
  textLeft: number;
  textWidth: number;
  nameFontSize: number;
  detailFontSize: number;
}
