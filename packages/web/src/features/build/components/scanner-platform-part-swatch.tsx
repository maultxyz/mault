import { SCANNER_PLATFORM_PART_CELL_CLASSES } from "@/lib/constants/build";
import type { ScannerPlatformPartSwatchProps } from "@/lib/interfaces/build";
import { cn } from "@/lib/utils";
import { useTranslation } from "react-i18next";

export function ScannerPlatformPartSwatch({
  partKey,
}: ScannerPlatformPartSwatchProps) {
  const { t } = useTranslation("build");

  return (
    <span
      aria-hidden
      className={cn(
        "inline-flex size-5 shrink-0 items-center justify-center rounded-sm border text-2xs font-semibold",
        SCANNER_PLATFORM_PART_CELL_CLASSES[partKey],
      )}
    >
      {t(`scannerPlatform.codes.${partKey}`)}
    </span>
  );
}
