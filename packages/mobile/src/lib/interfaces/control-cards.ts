import type { ControlCardFace, ControlCardFormValues } from "@magic-vault/shared";

export type ControlCardOptionFieldName = keyof Pick<
  ControlCardFormValues,
  "collectionGuid" | "presetGuid" | "forcedFoilType" | "forcedSetCode" | "condition" | "autoFeed" | "allowDuplicates"
>;

export interface ControlCardEntry {
  id: string;
  title: string;
  actionLines: string[];
  face: ControlCardFace;
  controlCodeText: string;
}

export interface ControlCardsHtmlInput {
  entries: ControlCardEntry[];
  imageDataUris: ReadonlyMap<string, string>;
  documentTitle: string;
  language: string;
}
