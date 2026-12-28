import type { BatchDivider, BatchDividerTextLabels, LabelSheetTemplate, StorageLocation } from "@magic-vault/shared";

export type StorageLabelLocation = Pick<StorageLocation, "guid" | "name" | "labelShortUrl">;

export interface StorageLabelsHtmlInput {
  template: LabelSheetTemplate;
  locations: StorageLabelLocation[];
  startPosition: number;
  orgId: string;
  webOrigin: string;
  documentTitle: string;
  language: string;
}

export interface BatchDividersHtmlInput {
  dividers: BatchDivider[];
  showsLocationName: boolean;
  textLabels: BatchDividerTextLabels;
  documentTitle: string;
  language: string;
}
