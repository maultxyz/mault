import { LabelSheetPreviewPager } from "@/components/label-sheet-preview-pager";
import { Button } from "@/components/ui/button";
import { DynamicPopover } from "@/components/ui/responsive-popover";
import { useIsMobile } from "@/hooks/use-is-mobile";
import type {
  LabelPreviewPanelProps,
  LabelPrintLayoutProps,
  LabelSetupPanelProps,
} from "@/lib/interfaces/label-sheets";
import { IconInfoCircle } from "@tabler/icons-react";
import { useId } from "react";
import { useTranslation } from "react-i18next";

export function LabelPrintLayout({ selection, setup, preview }: LabelPrintLayoutProps) {
  const isMobile = useIsMobile();
  if (isMobile) {
    return (
      <div className="flex flex-col gap-6">
        {selection}
        {setup}
        {preview}
      </div>
    );
  }
  return (
    <div className="grid min-h-0 flex-1 grid-cols-[minmax(0,5fr)_minmax(0,7fr)] overflow-hidden">
      <div className="flex min-h-0 flex-col gap-3 overflow-y-auto border-r p-3">{selection}</div>
      <div className="flex min-h-0 flex-col gap-4 overflow-y-auto p-3">
        {setup}
        {preview}
      </div>
    </div>
  );
}

export function LabelSetupPanel({ printTip, children }: LabelSetupPanelProps) {
  const { t } = useTranslation("common");
  const headingId = useId();
  return (
    <section
      aria-labelledby={headingId}
      className="flex flex-col gap-3 rounded-card border bg-card p-4 md:gap-2 md:p-3"
    >
      <div className="flex items-center justify-between gap-2">
        <h2 id={headingId} className="text-sm font-medium">
          {t("labelSheets.setupTitle")}
        </h2>
        <DynamicPopover
          label={t("labelSheets.printTips")}
          align="end"
          contentClassName="max-w-80 text-sm"
          trigger={
            <Button type="button" variant="ghost">
              <IconInfoCircle />
              {t("labelSheets.printTips")}
            </Button>
          }
        >
          <p>{printTip}</p>
        </DynamicPopover>
      </div>
      {children}
    </section>
  );
}

export function LabelPreviewPanel({ preview, children }: LabelPreviewPanelProps) {
  const { t } = useTranslation("common");
  const headingId = useId();
  return (
    <section aria-labelledby={headingId} className="flex flex-col gap-2">
      <div className="flex min-h-7 flex-wrap items-center justify-between gap-2">
        <h2 id={headingId} className="text-sm font-medium">
          {t("labelSheets.previewTitle")}
        </h2>
        {preview && <LabelSheetPreviewPager preview={preview} />}
      </div>
      <div className="mx-auto flex w-full max-w-[34rem] flex-col gap-2">{children}</div>
    </section>
  );
}
