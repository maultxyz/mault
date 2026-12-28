import { PublicSelectionBar } from "@/features/public-cards/components/public-selection-bar";
import type { TradeOfferReviewBarProps } from "@/lib/interfaces/trade-offers";
import { useTradeOfferContext } from "@/lib/trade-offer-context";
import { IconArrowsExchange } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";

export function TradeOfferReviewBar({ showsPrices }: TradeOfferReviewBarProps) {
  const { t } = useTranslation("cards");
  const tradeOffer = useTradeOfferContext();
  if (!tradeOffer) return null;
  return (
    <PublicSelectionBar
      icon={IconArrowsExchange}
      label={t("tradeOffers.reviewBar", { count: tradeOffer.wanted.length })}
      cards={tradeOffer.wanted}
      showsPrices={showsPrices}
      onOpen={tradeOffer.openComposer}
    />
  );
}
