import type { ReactNode } from "react";
import type { LabelSheetTemplate, PriceLabelItem } from "@magic-vault/shared";

export type PriceLabelSheetKind = "source" | "sourceItem" | "template";

export interface PriceLabelSourceOption {
  value: string;
  label: string;
}

export interface PriceLabelsHtmlInput {
  template: LabelSheetTemplate;
  items: PriceLabelItem[];
  startPosition: number;
  showsPrices: boolean;
  showsBarcodes: boolean;
  formatLabelPrice: (price: number) => string;
  foilLabel: string;
  documentTitle: string;
  language: string;
}

export interface PriceLabelCardRowProps {
  item: PriceLabelItem;
  isSelected: boolean;
  showsPrices: boolean;
  formatLabelPrice: (price: number) => string;
  foilLabel: string;
  onToggle: () => void;
  onEditPrice: () => void;
}

export interface PriceLabelCustomPriceSheetProps {
  item: PriceLabelItem | null;
  currency: string;
  formatLabelPrice: (price: number) => string;
  onSave: (scanId: string, price: number | null) => void;
  onClose: () => void;
}

export interface PriceLabelsProps {
  header: ReactNode;
  initialSource?: string;
  initialSourceGuid?: string;
}
