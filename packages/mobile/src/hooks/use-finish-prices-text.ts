import { useCallback } from "react";
import { useTranslation } from "react-i18next";
import { cardFinishPricesFor, MISSING_PRICE_TEXT, type PlayingCard } from "@magic-vault/shared";
import { usePricing } from "@/hooks/use-pricing";
import type { FinishPricesText } from "@/lib/interfaces/pricing";

export function useFinishPricesText(): (card: PlayingCard) => FinishPricesText {
  const { t } = useTranslation();
  const pricing = usePricing();
  return useCallback(
    (card: PlayingCard) => {
      const prices = cardFinishPricesFor(card, pricing.source);
      const regular = prices.regular != null ? pricing.format(prices.regular) : MISSING_PRICE_TEXT;
      if (prices.foil == null) return { regular, foil: null };
      return {
        regular: t("priceTable.nonFoilPrice", { price: regular }),
        foil: t("priceTable.foilPrice", { price: pricing.format(prices.foil) }),
      };
    },
    [t, pricing],
  );
}
