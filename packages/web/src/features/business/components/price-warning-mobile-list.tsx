import { MobileListRow } from "@/components/mobile-list-row";
import { Button } from "@/components/ui/button";
import { PriceChangeAmount, PriceChangePrice } from "@/features/business/components/price-change-cells";
import { MOBILE_LIST_CLASS } from "@/lib/constants/nav";
import type { PriceWarningListProps } from "@/lib/interfaces/business";
import { formatPriceInCurrency, MISSING_PRICE_TEXT } from "@magic-vault/shared";
import { IconCheck } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";

export function PriceWarningMobileList({
  entries,
  isReviewing,
  onOpenCard,
  onMarkReviewed,
}: PriceWarningListProps) {
  const { t } = useTranslation("business");
  return (
    <div className={MOBILE_LIST_CLASS}>
      {entries.map((warning) => {
        const printing = [
          warning.setCode?.toUpperCase(),
          warning.collectorNumber && `#${warning.collectorNumber}`,
        ]
          .filter(Boolean)
          .join(" ");
        const sellPrice = t(
          warning.hasFixedSellPrice ? "priceWarnings.sellPriceFixedLine" : "priceWarnings.sellPriceLine",
          {
            price:
              warning.sellPrice == null
                ? MISSING_PRICE_TEXT
                : formatPriceInCurrency(warning.sellPrice, warning.currency),
          },
        );
        return (
          <div key={warning.scanId} className="flex items-center">
            <div className="min-w-0 flex-1">
              <MobileListRow
                label={warning.cardName}
                description={[printing, warning.condition, warning.isFoil && t("priceWarnings.foil"), sellPrice]
                  .filter(Boolean)
                  .join(" · ")}
                trailing={
                  <span className="flex shrink-0 flex-col items-end gap-0.5 text-right tabular-nums">
                    <span className="font-medium">
                      <PriceChangePrice price={warning.nextPrice} currency={warning.currency} />
                    </span>
                    <span className="text-xs font-normal text-foreground/70">
                      {warning.previousPrice === warning.nextPrice ? (
                        t("priceWarnings.noChange")
                      ) : (
                        <PriceChangeAmount change={warning} />
                      )}
                    </span>
                  </span>
                }
                onClick={() =>
                  onOpenCard({ collectionGuid: warning.collectionGuid, scanId: warning.scanId })
                }
              />
            </div>
            {onMarkReviewed && (
              <Button
                variant="ghost"
                size="icon"
                className="mr-2 shrink-0"
                disabled={isReviewing}
                aria-label={t("priceWarnings.markCardReviewed", { name: warning.cardName })}
                onClick={() => onMarkReviewed(warning)}
              >
                <IconCheck />
              </Button>
            )}
          </div>
        );
      })}
    </div>
  );
}
