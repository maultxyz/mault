import { usePriceSource } from "@/hooks/use-price-source";
import { MOBILE_SCAN_RESULT_CHIP_CLASS } from "@/lib/constants/scanner";
import type { MobileScanSessionBarProps } from "@/lib/interfaces/scanner";
import { cn } from "@/lib/utils";
import { IconCloudOff } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";

export function MobileScanSessionBar({
  summary,
  waitingToUploadCount,
  onOpen,
}: MobileScanSessionBarProps) {
  const { t } = useTranslation("scanner");
  const { format } = usePriceSource();
  const countText = t("mobileScan.sessionBar.cards", { count: summary.count });
  const valueText = summary.value != null ? format(summary.value) : null;
  const waitingText =
    waitingToUploadCount > 0
      ? t("mobileScan.sessionBar.waiting", { count: waitingToUploadCount })
      : null;
  return (
    <button
      type="button"
      aria-label={[t("mobileScan.session.title"), countText, valueText, waitingText]
        .filter(Boolean)
        .join(", ")}
      title={t("mobileScan.sessionBar.open")}
      onClick={onOpen}
      className={cn(MOBILE_SCAN_RESULT_CHIP_CLASS, "max-w-full flex-col items-start gap-0 text-left")}
    >
      <span className="max-w-full truncate text-sm font-semibold tabular-nums">{countText}</span>
      {valueText && (
        <span className="whitespace-nowrap text-xs font-medium tabular-nums">{valueText}</span>
      )}
      {waitingText && (
        <span className="flex max-w-full items-center gap-1 text-2xs font-medium">
          <IconCloudOff aria-hidden className="size-3 shrink-0 text-warning" />
          <span className="truncate">{waitingText}</span>
        </span>
      )}
    </button>
  );
}
