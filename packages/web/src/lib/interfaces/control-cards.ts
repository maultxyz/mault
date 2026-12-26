import type { ControlCardFormValues, ControlCardStyle } from "@magic-vault/shared";
import type { TFunction } from "i18next";
import type { Control } from "react-hook-form";

export type ScannerTFunction = TFunction<"scanner">;

export interface ControlCardSheetEntry {
  id: string;
  style: ControlCardStyle;
  cardImageDataUrl: string;
}

export interface ControlCardBuilderProps {
  onAdd: (entry: ControlCardSheetEntry) => void;
}

export interface ControlCardSheetProps {
  entries: ControlCardSheetEntry[];
  onRemove: (entryId: string) => void;
}

export interface ControlCardTileProps {
  entry: ControlCardSheetEntry;
  onRemove: (entryId: string) => void;
}

export interface ControlCardOption {
  value: string;
  label: string;
}

export type ControlCardSelectFieldName =
  | "collectionGuid"
  | "presetGuid"
  | "forcedFoilType"
  | "condition"
  | "autoFeed"
  | "allowDuplicates";

export interface ControlCardSelectFieldProps {
  control: Control<ControlCardFormValues>;
  name: ControlCardSelectFieldName;
  label: string;
  options: ControlCardOption[];
  onValueChange?: (value: string) => void;
}

export interface ControlCardSetFieldProps {
  control: Control<ControlCardFormValues>;
  label: string;
  options: ControlCardOption[];
}
