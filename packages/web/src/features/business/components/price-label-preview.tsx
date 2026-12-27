import { EmptyState } from "@/components/empty-state";
import { LabelSheetPreviewPager } from "@/components/label-sheet-preview-pager";
import { PriceLabelSheet } from "@/features/business/components/price-label-sheet";
import type { PriceLabelPreviewProps } from "@/lib/interfaces/price-labels";
import { isLabelRoll } from "@magic-vault/shared";
import { IconPrinter } from "@tabler/icons-react";
import { useId } from "react";
import { useTranslation } from "react-i18next";

export function PriceLabelPreview({ sheet, preview }: PriceLabelPreviewProps) {
  const { t } = useTranslation("business");
  const { t: tCommon } = useTranslation("common");
  const headingId = useId();
  const hasLabels = sheet.items.length > 0;
  return (
    <section aria-labelledby={headingId} className="flex min-w-0 flex-col gap-2">
      <div className="flex min-h-7 flex-wrap items-center justify-between gap-2">
        <h2 id={headingId} className="text-sm font-medium">
          {t("priceLabels.steps.preview")}
        </h2>
        {hasLabels && <LabelSheetPreviewPager preview={preview} />}
      </div>
      {hasLabels ? (
        <>
          <p className="text-xs text-foreground/70">
            {tCommon(isLabelRoll(sheet.template) ? "labelSheets.rollPrintTip" : "labelSheets.printTip")}
          </p>
          <PriceLabelSheet {...sheet} visiblePages={preview.visiblePages} />
        </>
      ) : (
        <EmptyState
          size="compact"
          icon={IconPrinter}
          title={t("priceLabels.empty.noneSelectedTitle")}
          description={t("priceLabels.empty.noneSelectedDescription")}
        />
      )}
    </section>
  );
}
