import { MobileListRow } from "@/components/mobile-list-row";
import { useBusinessAccess } from "@/features/business/api/use-business";
import { MobileScannerBuy } from "@/features/business/components/mobile-scanner-buy";
import { usePriceSource } from "@/hooks/use-price-source";
import type { MobileScanBuyRowProps } from "@/lib/interfaces/business";
import { bulkJobLabel, bulkJobPercent } from "@magic-vault/shared";
import { IconCoins, IconPlus } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";

export function MobileScanBuyRow({
  collectionGuid,
  isRunning,
  isRemoveModeActive,
}: MobileScanBuyRowProps) {
  const { t } = useTranslation("business");
  const { format } = usePriceSource();
  const { access } = useBusinessAccess();
  const showsMoney = access?.canViewCosts ?? false;

  return (
    <MobileScannerBuy
      collectionGuid={collectionGuid}
      renderTrigger={({ openBuy, acceptingBuy, canStartBuy, openSheet, requestStart }) => {
        if (isRemoveModeActive) return null;
        if (acceptingBuy?.bulkJob) {
          return (
            <MobileListRow
              icon={<IconCoins />}
              label={
                acceptingBuy.bulkJob.hasFailed
                  ? t("common:bulkJobs.failedTitle", {
                      task: t(`common:bulkJobs.task.${bulkJobLabel(acceptingBuy.bulkJob)}`, {
                        name: acceptingBuy.customerName,
                      }),
                    })
                  : t(`common:bulkJobs.running.${bulkJobLabel(acceptingBuy.bulkJob)}`, {
                      name: acceptingBuy.customerName,
                      percent: bulkJobPercent(acceptingBuy.bulkJob),
                    })
              }
              onClick={openSheet}
            />
          );
        }
        if (openBuy) {
          const label =
            openBuy.sourceType === "opened"
              ? t("scannerBuy.openingWithCount", {
                  name: openBuy.customerName,
                  count: openBuy.cardCount,
                })
              : showsMoney && openBuy.cashOffer != null
                ? t(`scannerBuy.lineWithOffer.${openBuy.sourceType}`, {
                    name: openBuy.customerName,
                    amount: format(openBuy.cashOffer),
                  })
                : t(`scannerBuy.line.${openBuy.sourceType}`, {
                    name: openBuy.customerName,
                  });
          return (
            <MobileListRow
              icon={<IconCoins />}
              label={label}
              disabled={isRunning}
              onClick={openSheet}
            />
          );
        }
        if (!canStartBuy || isRunning) return null;
        return (
          <MobileListRow
            icon={<IconPlus />}
            label={t("intake.newTitle")}
            onClick={requestStart}
          />
        );
      }}
    />
  );
}
