import { MobileScannerBuy } from "@/features/business/components/mobile-scanner-buy";
import { usePriceSource } from "@/hooks/use-price-source";
import { MOBILE_SCAN_BUY_CHIP_CLASS } from "@/lib/constants/scanner";
import type { MobileScanBuyChipProps } from "@/lib/interfaces/business";
import { cn } from "@/lib/utils";
import { bulkJobLabel, bulkJobPercent } from "@magic-vault/shared";
import { IconChevronRight, IconCoins, IconX } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";

export function MobileScanBuyChip({ collectionGuid, isRemoveModeActive }: MobileScanBuyChipProps) {
  const { t } = useTranslation(["business", "common"]);
  const { format } = usePriceSource();

  return (
    <MobileScannerBuy
      collectionGuid={collectionGuid}
      renderTrigger={({ openBuy, acceptingBuy, canCancel, openSheet, requestCancel }) => {
        const buy = openBuy ?? acceptingBuy;
        if (isRemoveModeActive || !buy) return null;
        const title = t("scannerBuy.chipTitle", { name: buy.customerName, count: buy.cardCount });
        const offerText = buy.bulkJob
          ? buy.bulkJob.hasFailed
            ? t("common:bulkJobs.stopped")
            : t(`common:bulkJobs.status.${bulkJobLabel(buy.bulkJob)}`, {
                percent: bulkJobPercent(buy.bulkJob),
              })
          : buy.sourceType === "opened"
            ? buy.marketTotal != null
              ? t("scannerBuy.chipMarket", { amount: format(buy.marketTotal) })
              : null
            : [
                buy.cashOffer != null
                  ? t("scannerBuy.chipCash", { amount: format(buy.cashOffer) })
                  : null,
                buy.creditOffer != null
                  ? t("scannerBuy.chipCredit", { amount: format(buy.creditOffer) })
                  : null,
              ]
                .filter(Boolean)
                .join(" · ") || null;
        return (
          <div className={cn(MOBILE_SCAN_BUY_CHIP_CLASS, "max-w-full self-start")}>
            <button
              type="button"
              aria-label={[title, offerText, t("scannerBuy.chipOpen")].filter(Boolean).join(", ")}
              onClick={openSheet}
              className="flex min-w-0 items-center gap-2 px-3 py-1.5 text-left active:opacity-70"
            >
              <IconCoins aria-hidden className="size-5 shrink-0" />
              <span className="flex min-w-0 flex-col">
                <span className="truncate text-xs font-medium">{title}</span>
                {offerText && (
                  <span className="truncate text-base font-semibold tabular-nums">{offerText}</span>
                )}
              </span>
              <IconChevronRight aria-hidden className="size-4 shrink-0" />
            </button>
            {canCancel && (
              <button
                type="button"
                aria-label={t("intake.cancelLot")}
                onClick={requestCancel}
                className="grid w-11 shrink-0 place-items-center active:opacity-70"
              >
                <IconX aria-hidden className="size-5" />
              </button>
            )}
          </div>
        );
      }}
    />
  );
}
