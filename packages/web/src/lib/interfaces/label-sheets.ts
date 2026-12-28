import type { LabelSheetTemplate, LabelSheetTemplateId } from "@magic-vault/shared";
import type { PaginationControls } from "@/lib/interfaces/pagination";
import type { ReactNode } from "react";

export interface LabelSheetProps {
  template: LabelSheetTemplate;
  itemCount: number;
  startPosition: number;
  itemKey: (itemIndex: number) => string;
  renderLabel: (itemIndex: number) => ReactNode;
  describePage: (itemIndexes: number[], pageNumber: number) => string;
  visiblePages?: LabelSheetPageRange;
}

export interface LabelSheetPageRange {
  firstPageNumber: number;
  lastPageNumber: number;
}

export interface LabelSheetPreview {
  visiblePages: LabelSheetPageRange;
  pageCount: number;
  isRoll: boolean;
  pagination: PaginationControls;
}

export interface LabelSheetPreviewPagerProps {
  preview: LabelSheetPreview;
}

export interface LabelSheetPrinting {
  rendersAllSheets: boolean;
  printAllSheets: () => void;
}

export interface LabelSheetOptionFieldsProps {
  idPrefix: string;
  isStacked?: boolean;
  templateId: LabelSheetTemplateId;
  onTemplateIdChange: (templateId: LabelSheetTemplateId) => void;
  startPositionField: {
    name: string;
    value: number;
    ref: (element: HTMLInputElement | null) => void;
    onBlur: () => void;
    onChange: (value: number) => void;
  };
  startPositionError?: { message?: string };
}

export interface LabelBrandProps {
  fontSize: number;
  className?: string;
}

export interface LabelPrintRootProps {
  children: ReactNode;
}

export interface LabelPrintLayoutProps {
  selection: ReactNode;
  setup: ReactNode;
  preview: ReactNode;
}

export interface LabelSetupPanelProps {
  printTip: string;
  children: ReactNode;
}

export interface LabelPreviewPanelProps {
  preview?: LabelSheetPreview;
  children: ReactNode;
}
