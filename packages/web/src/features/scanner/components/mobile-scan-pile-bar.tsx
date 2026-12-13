import { MOBILE_SCAN_RESULT_CHIP_CLASS } from "@/lib/constants/scanner";
import type { MobileScanPileBarProps } from "@/lib/interfaces/scanner";
import { cn } from "@/lib/utils";
import { IconCards } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";

export function MobileScanPileBar({ count, onOpen }: MobileScanPileBarProps) {
  const { t } = useTranslation("scanner");
  return (
    <button
      type="button"
      aria-label={[t("scanPile.barCards", { count }), t("scanPile.openHint")].join(", ")}
      onClick={onOpen}
      className={cn(MOBILE_SCAN_RESULT_CHIP_CLASS, "max-w-full gap-1.5 text-left")}
    >
      <IconCards aria-hidden className="size-4 shrink-0" />
      <span className="max-w-full truncate text-sm font-semibold tabular-nums">
        {t("scanPile.barCards", { count })}
      </span>
    </button>
  );
}
