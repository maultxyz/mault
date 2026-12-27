import { PriceChangeAmount, PriceChangePrice } from "@/features/business/components/price-change-cells";
import { useIsMobile } from "@/hooks/use-is-mobile";
import type { PriceWarningSellPriceProps } from "@/lib/interfaces/business";
import { useTranslation } from "react-i18next";

export function PriceWarningSellPrice({ warning }: PriceWarningSellPriceProps) {
  const { t } = useTranslation("business");
  const isMobile = useIsMobile();
  const { previousSellPrice, sellPrice, hasFixedSellPrice, currency } = warning;
  const hasChanged = previousSellPrice != null && sellPrice != null && previousSellPrice !== sellPrice;
  const price = <PriceChangePrice price={sellPrice} currency={currency} />;
  const note = hasFixedSellPrice ? (
    t("priceWarnings.fixedSellPrice")
  ) : hasChanged ? (
    <PriceChangeAmount change={{ previousPrice: previousSellPrice, nextPrice: sellPrice, currency }} />
  ) : null;
  if (isMobile) {
    return (
      <span className="flex flex-wrap items-center gap-x-1.5 tabular-nums">
        <span>
          {t("priceWarnings.columns.sellPrice")} {price}
        </span>
        {note}
      </span>
    );
  }
  return (
    <span className="inline-flex flex-col items-end">
      {price}
      {note && <span className="text-xs text-foreground/70">{note}</span>}
    </span>
  );
}
