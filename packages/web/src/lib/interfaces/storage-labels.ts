import type { LabelSheetPageRange } from "@/lib/interfaces/label-sheets";
import type {
  BatchDivider,
  LabelSheetTemplate,
  StorageLabelOptionsFormValues,
  StorageLocation,
} from "@magic-vault/shared";
import type { UseFormReturn } from "react-hook-form";

export interface StorageLabelSheetProps {
  template: LabelSheetTemplate;
  locations: StorageLocation[];
  orgId: string;
  startPosition: number;
  visiblePages?: LabelSheetPageRange;
}

export interface StorageLabelProps {
  template: LabelSheetTemplate;
  location: StorageLocation;
  orgId: string;
}

export interface BatchDividerSheetProps {
  dividers: BatchDivider[];
  showsLocationName: boolean;
  visiblePages?: LabelSheetPageRange;
}

export interface StorageLabelSelectionProps {
  form: UseFormReturn<StorageLabelOptionsFormValues>;
  locations: StorageLocation[];
}

export interface StorageLabelSetupProps {
  form: UseFormReturn<StorageLabelOptionsFormValues>;
}

export interface StorageLabelsViewProps {
  orgId: string;
}
