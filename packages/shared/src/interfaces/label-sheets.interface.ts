import type { LABEL_SHEET_TEMPLATE_IDS } from "../constants/label-sheets.constant";

export type LabelSheetTemplateId = (typeof LABEL_SHEET_TEMPLATE_IDS)[number];

export interface LabelSheetTemplate {
  id: LabelSheetTemplateId;
  pageWidth: number;
  pageHeight: number;
  columns: number;
  rows: number;
  labelWidth: number;
  labelHeight: number;
  marginLeft: number;
  marginTop: number;
  horizontalPitch: number;
  verticalPitch: number;
  contentPadding: number;
}

export interface LabelSheetPlacement {
  x: number;
  y: number;
  itemIndex: number;
}

export interface LabelSheetPage {
  pageNumber: number;
  placements: LabelSheetPlacement[];
}

export interface LabelSheetOptionValues {
  templateId: LabelSheetTemplateId;
  startPosition: number;
}
