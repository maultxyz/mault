import { MissingPrice } from "@/components/missing-price";
import { formatPercent } from "@/features/business/lib/format";
import { priceChangeDelta } from "@/features/business/lib/price-changes";
import type {
  PriceChangeAmountCellProps,
  PriceChangePriceCellProps,
} from "@/lib/interfaces/business";
import { formatPriceInCurrency } from "@magic-vault/shared";
import { IconArrowDownRight, IconArrowUpRight } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";

export function PriceChangePrice({ price, currency }: PriceChangePriceCellProps) {
  return price == null ? <MissingPrice /> : <>{formatPriceInCurrency(price, currency)}</>;
}

export function PriceChangeAmount({ change }: PriceChangeAmountCellProps) {
  const { t } = useTranslation("business");
  const delta = priceChangeDelta(change.previousPrice, change.nextPrice);
  if (!delta) return <MissingPrice />;
  const isIncrease = delta.amount >= 0;
  const ArrowIcon = isIncrease ? IconArrowUpRight : IconArrowDownRight;
  const sign = isIncrease ? "+" : "-";
  const amountText = `${sign}${formatPriceInCurrency(Math.abs(delta.amount), change.currency)}`;
  const percentText =
    delta.ratio == null ? null : `${sign}${formatPercent(Math.abs(delta.ratio))}`;
  return (
    <span className="inline-flex items-center justify-end gap-1">
      <ArrowIcon aria-hidden className="size-3.5 shrink-0" />
      <span className="sr-only">
        {isIncrease ? t("reports.pricing.increase") : t("reports.pricing.decrease")}
      </span>
      {percentText ? `${amountText} (${percentText})` : amountText}
    </span>
  );
}
