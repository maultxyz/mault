import { MobileListRow } from "@/components/mobile-list-row";
import { PriceChangePrice } from "@/features/business/components/price-change-cells";
import { MOBILE_LIST_CLASS } from "@/lib/constants/nav";
import type { PricingReviewMobileListProps } from "@/lib/interfaces/business";
import { useTranslation } from "react-i18next";

export function PricingReviewMobileList({
  rows,
  hidesPrices,
  previousLabel,
  nextLabel,
  onOpenCard,
}: PricingReviewMobileListProps) {
  const { t } = useTranslation("business");
  return (
    <ul className={MOBILE_LIST_CLASS}>
      {rows.map((row) => {
        const { card } = row;
        return (
          <li key={row.key} className={row.phoneAction ? "flex items-center pr-4 *:first:min-w-0 *:first:flex-1" : "flex flex-col"}>
            <MobileListRow
              label={row.cardName}
              description={[
                row.setName ?? row.setCode?.toUpperCase(),
                row.collectorNumber && `#${row.collectorNumber}`,
                row.condition && t(`pricingRules.conditions.${row.condition}`, { defaultValue: row.condition }),
                row.isFoil && t("priceWarnings.foil"),
              ]
                .filter(Boolean)
                .join(" · ")}
              details={
                <span className="flex flex-col text-xs font-normal text-foreground/70">
                  {!hidesPrices && (
                    <span className="flex flex-wrap gap-x-2 tabular-nums">
                      <span>
                        {previousLabel} <PriceChangePrice price={row.previousPrice} currency={row.currency} />
                      </span>
                      <span className="font-medium text-foreground">
                        {nextLabel} <PriceChangePrice price={row.nextPrice} currency={row.currency} />
                      </span>
                    </span>
                  )}
                  <span>{row.detail}</span>
                </span>
              }
              onClick={card ? () => onOpenCard(card) : undefined}
            />
            {row.phoneAction}
            {row.action && !row.phoneAction && <div className="flex justify-end gap-1.5 px-4 pb-3">{row.action}</div>}
          </li>
        );
      })}
    </ul>
  );
}
