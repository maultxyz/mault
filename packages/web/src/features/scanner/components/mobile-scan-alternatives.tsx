import { CardImage } from "@/components/card-image";
import { MOBILE_SCAN_ACTION_CLASS } from "@/lib/constants/scanner";
import type { MobileScanAlternativesProps } from "@/lib/interfaces/scanner";
import { catalogPrintingLabel } from "@magic-vault/shared";
import { IconSearch } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";

export function MobileScanAlternatives({
  alternatives,
  disabled,
  onPick,
  onSearch,
}: MobileScanAlternativesProps) {
  const { t } = useTranslation("scanner");
  return (
    <div className="flex flex-col gap-1">
      <p className="text-xs font-medium">{t("mobileScan.panel.alternativesTitle")}</p>
      <div className="flex items-center gap-2 overflow-x-auto">
        {alternatives.map((card) => (
          <button
            key={`${card.id}:${card.lang ?? ""}`}
            type="button"
            disabled={disabled}
            aria-label={t("mobileScan.panel.useAlternative", {
              name: card.name,
              printing: catalogPrintingLabel(card),
            })}
            onClick={() => onPick(card)}
            className="pointer-events-auto flex min-h-11 w-14 shrink-0 flex-col items-center gap-1 active:opacity-70 disabled:opacity-50"
          >
            <span className="relative block aspect-[5/7] w-10 overflow-hidden rounded-sm">
              <CardImage src={card.image?.small} alt="" className="absolute inset-0" />
            </span>
            <span className="max-w-full truncate text-2xs">{card.set.toUpperCase()}</span>
          </button>
        ))}
        <button type="button" onClick={onSearch} className={MOBILE_SCAN_ACTION_CLASS}>
          <IconSearch aria-hidden className="size-4" />
          {t("mobileScan.panel.searchMatches")}
        </button>
      </div>
    </div>
  );
}
