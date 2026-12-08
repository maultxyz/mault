import type { LabelSheetPageRange, LabelSheetTemplate } from "@/lib/interfaces/label-sheets";
import type { PriceLabelOptionsFormValues } from "@/schemas/price-labels.schema";
import type { PosExportRequest, PriceLabelCard } from "@magic-vault/shared";
import type { UseFormReturn } from "react-hook-form";

export interface PriceLabelItem {
  card: PriceLabelCard;
  labelPrice: number | null;
  hasCustomPrice: boolean;
}

export interface PriceLabelSourceOption {
  guid: string;
  name: string;
}

export interface PriceLabelSourceFieldsProps {
  form: UseFormReturn<PriceLabelOptionsFormValues>;
  orgId: string;
  loadedSourceName: string | null;
}

export interface PriceLabelSetupProps {
  form: UseFormReturn<PriceLabelOptionsFormValues>;
}

export interface PriceLabelCardListProps {
  form: UseFormReturn<PriceLabelOptionsFormValues>;
  items: PriceLabelItem[];
  formatLabelPrice: (price: number) => string;
  showsPrices: boolean;
}

export interface PriceLabelSheetProps {
  template: LabelSheetTemplate;
  items: PriceLabelItem[];
  startPosition: number;
  formatLabelPrice: (price: number) => string;
  showsPrices: boolean;
  showsBarcodes: boolean;
  visiblePages?: LabelSheetPageRange;
}

export interface PriceLabelProps {
  template: LabelSheetTemplate;
  item: PriceLabelItem;
  formatLabelPrice: (price: number) => string;
  showsPrices: boolean;
  showsBarcodes: boolean;
}

export interface PriceLabelBarcodeProps {
  sku: string;
  height: number;
  skuFontSize: number;
}

export interface PosExportMenuProps {
  disabled: boolean;
  request: Omit<PosExportRequest, "format">;
  items: PriceLabelItem[];
}

export interface PriceLabelsViewProps {
  orgId: string;
}
