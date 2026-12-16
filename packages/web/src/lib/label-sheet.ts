import { LABEL_SHEET_PRINT_HIDE_APP_STYLE } from "@/lib/constants/label-sheets";
import type { LabelSheetPageRange } from "@/lib/interfaces/label-sheets";
import { labelSheetPageRule } from "@magic-vault/shared";

export function labelSheetPrintPageStyle(page: { pageWidth: number; pageHeight: number }): string {
  return `${labelSheetPageRule(page)} ${LABEL_SHEET_PRINT_HIDE_APP_STYLE}`;
}

export function labelSheetPreviewPageRange(
  pageCount: number,
  pagesPerView: number,
  view: number,
): LabelSheetPageRange {
  return {
    firstPageNumber: (view - 1) * pagesPerView + 1,
    lastPageNumber: Math.min(view * pagesPerView, pageCount),
  };
}

export function isLabelSheetPageVisible(
  pageNumber: number,
  visiblePages: LabelSheetPageRange | undefined,
): boolean {
  return (
    !visiblePages ||
    (pageNumber >= visiblePages.firstPageNumber && pageNumber <= visiblePages.lastPageNumber)
  );
}
