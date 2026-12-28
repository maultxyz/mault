import { Drawer, DrawerContent, DrawerTitle, DrawerTrigger } from "@/components/ui/drawer";
import { useBinFillLevels } from "@/features/scanner/api/use-bin-fill-levels";
import { BinLevelGrid } from "@/features/scanner/components/bin-level-grid";
import { MOBILE_SCAN_RESULT_CHIP_CLASS } from "@/lib/constants/scanner";
import { cn } from "@/lib/utils";
import { summarizeBinLevels } from "@magic-vault/shared";
import { IconAlertTriangle, IconStack2 } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";

export function MobileScanBinsChip() {
  const { t } = useTranslation("scanner");
  const summary = summarizeBinLevels(useBinFillLevels());
  if (summary.totalCards === 0) return null;
  const summaryText = summary.fullest
    ? t("mobileScan.bins.fullest", {
        bin: summary.fullest.binNumber,
        percent: summary.fullest.percent,
      })
    : t("binStatusMeter.summaryTotal", { count: summary.totalCards });

  return (
    <Drawer>
      <DrawerTrigger
        aria-label={[
          t("binStatusMeter.heading"),
          summaryText,
          summary.needsEmptying > 0 ? t("a11y.binsNeedingEmptying") : null,
        ]
          .filter(Boolean)
          .join(", ")}
        className={cn(MOBILE_SCAN_RESULT_CHIP_CLASS, "self-start text-sm font-semibold")}
      >
        {summary.needsEmptying > 0 ? (
          <IconAlertTriangle aria-hidden className="size-4 shrink-0 text-warning" />
        ) : (
          <IconStack2 aria-hidden className="size-4 shrink-0" />
        )}
        <span className="truncate tabular-nums">{summaryText}</span>
      </DrawerTrigger>
      <DrawerContent>
        <div className="flex min-h-0 flex-col gap-3 overflow-y-auto px-5 pt-4 pb-[calc(1rem+env(safe-area-inset-bottom))]">
          <div>
            <DrawerTitle className="font-heading text-base font-semibold text-foreground">
              {t("binStatusMeter.heading")}
            </DrawerTitle>
            <p className="text-sm text-foreground/70">{t("mobileScan.bins.description")}</p>
          </div>
          <BinLevelGrid />
        </div>
      </DrawerContent>
    </Drawer>
  );
}
