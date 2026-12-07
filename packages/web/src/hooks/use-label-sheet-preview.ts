import { LABEL_ROLL_PREVIEW_LABELS_PER_VIEW } from "@/lib/constants/label-sheets";
import type { LabelSheetPreview } from "@/lib/interfaces/label-sheets";
import { labelSheetPreviewPageRange } from "@/lib/label-sheet";
import { clampPage } from "@/lib/pagination";
import { useState } from "react";

export function useLabelSheetPreview(pageCount: number, isRoll: boolean): LabelSheetPreview {
  const [requestedView, setView] = useState(1);
  const pagesPerView = isRoll ? LABEL_ROLL_PREVIEW_LABELS_PER_VIEW : 1;
  const viewCount = Math.max(1, Math.ceil(pageCount / pagesPerView));
  const view = clampPage(requestedView, viewCount);
  return {
    visiblePages: labelSheetPreviewPageRange(pageCount, pagesPerView, view),
    pageCount,
    isRoll,
    pagination: { page: view, pageCount: viewCount, setPage: setView },
  };
}
