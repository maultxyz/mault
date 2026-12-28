import { Badge } from "@/components/ui/badge";
import { TRADE_OFFER_STATUS_BADGE_VARIANTS } from "@/lib/constants/trade-offers";
import type { TradeOfferRowBadgeProps } from "@/lib/interfaces/trade-offers";
import { isTradeOfferBeingPicked, isTradeOfferCountered, isTradeOfferUnavailable } from "@magic-vault/shared";
import { useTranslation } from "react-i18next";

export function TradeOfferRowBadge({ offer, hidesPending = false }: TradeOfferRowBadgeProps) {
  const { t } = useTranslation("common");
  const remainingPickCount = isTradeOfferBeingPicked(offer) ? (offer.remainingPickScanIds?.length ?? 0) : 0;
  if (remainingPickCount > 0) {
    return <Badge variant="info">{t("tradeOffers.library.picking", { count: remainingPickCount })}</Badge>;
  }
  if (isTradeOfferUnavailable(offer)) {
    return <Badge variant="warning">{t("tradeOffers.conflicts.badge")}</Badge>;
  }
  if (isTradeOfferCountered(offer)) {
    return <Badge variant="info">{t("tradeOffers.counter.badge")}</Badge>;
  }
  if (hidesPending && offer.status === "pending") return null;
  return (
    <Badge variant={TRADE_OFFER_STATUS_BADGE_VARIANTS[offer.status]}>
      {t(`tradeOffers.library.status.${offer.status}`)}
    </Badge>
  );
}
