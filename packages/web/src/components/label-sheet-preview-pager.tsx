import { ListPagination } from "@/components/list-pagination";
import type { LabelSheetPreviewPagerProps } from "@/lib/interfaces/label-sheets";
import { useTranslation } from "react-i18next";

export function LabelSheetPreviewPager({ preview }: LabelSheetPreviewPagerProps) {
  const { t } = useTranslation("common");
  const { pagination, visiblePages, pageCount, isRoll } = preview;
  if (pagination.pageCount <= 1) return null;
  return (
    <div className="flex flex-wrap items-center justify-between gap-2">
      <div className="flex min-w-0 flex-col">
        <p role="status" className="text-sm font-medium tabular-nums">
          {isRoll
            ? t("labelSheets.preview.rollLabels", {
                from: visiblePages.firstPageNumber,
                to: visiblePages.lastPageNumber,
                total: pageCount,
              })
            : t("labelSheets.preview.sheet", { page: pagination.page, count: pagination.pageCount })}
        </p>
        <p className="text-xs text-foreground/70">
          {t(isRoll ? "labelSheets.preview.printsAllLabels" : "labelSheets.preview.printsAllSheets", {
            count: pageCount,
          })}
        </p>
      </div>
      <ListPagination compact alignsEnd pagination={pagination} />
    </div>
  );
}
