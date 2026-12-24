import { PriceChangeAmount, PriceChangePrice } from "@/features/business/components/price-change-cells";
import type { PriceWarningSellPriceProps } from "@/lib/interfaces/business";
import { useTranslation } from "react-i18next";

export function PriceWarningSellPrice({ warning }: PriceWarningSellPriceProps) {
  const { t } = useTranslation("business");
  const { previousSellPrice, sellPrice, hasFixedSellPrice, currency } = warning;
  const hasChanged = previousSellPrice != null && sellPrice != null && previousSellPrice !== sellPrice;
  return (
    <span className="inline-flex flex-col items-end">
      <PriceChangePrice price={sellPrice} currency={currency} />
      {hasFixedSellPrice ? (
        <span className="text-xs text-foreground/70">{t("priceWarnings.fixedSellPrice")}</span>
      ) : hasChanged ? (
        <span className="text-xs text-foreground/70">
          <PriceChangeAmount change={{ previousPrice: previousSellPrice, nextPrice: sellPrice, currency }} />
        </span>
      ) : null}
    </span>
  );
}
