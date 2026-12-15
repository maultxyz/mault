import type { TradeOfferBalanceLineProps } from "@/lib/interfaces/trade-offers";
import { cn } from "@/lib/utils";
import { formatPrice, tradeOfferValueDifference } from "@magic-vault/shared";
import { IconScale } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";

export function TradeOfferBalanceLine({ offer }: TradeOfferBalanceLineProps) {
  const { t } = useTranslation("common");
  const difference = tradeOfferValueDifference(offer);
  const amount = formatPrice(Math.abs(difference), offer.priceSource);
  const hasMissingPrices =
    offer.wantedPrices.some((price) => price == null) || offer.offeredPrices.some((price) => price == null);

  return (
    <p className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-control">
      <span
        className={cn(
          "flex items-center gap-1.5 font-medium tabular-nums",
          difference > 0 ? "text-success-foreground" : difference < 0 ? "text-warning-foreground" : "text-foreground/70",
        )}
      >
        <IconScale className="size-4 shrink-0" aria-hidden />
        {difference > 0
          ? t("tradeOffers.exchange.youGain", { amount })
          : difference < 0
            ? t("tradeOffers.exchange.youLose", { amount })
            : t("tradeOffers.evenValue")}
      </span>
      {hasMissingPrices && <span className="text-xs text-foreground/70">{t("tradeOffers.missingPrices")}</span>}
    </p>
  );
}
