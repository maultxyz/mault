import { Badge } from "@/components/ui/badge";
import { TRADE_OFFER_STATUS_BADGE_VARIANTS } from "@/lib/constants/trade-offers";
import type { OutgoingTradeOfferStatusBadgeProps } from "@/lib/interfaces/trade-offers";
import { isTradeOfferCountered } from "@magic-vault/shared";
import { useTranslation } from "react-i18next";

export function OutgoingTradeOfferStatusBadge({ offer }: OutgoingTradeOfferStatusBadgeProps) {
  const { t } = useTranslation("common");
  if (isTradeOfferCountered(offer)) {
    return <Badge variant="info">{t("tradeOffers.sent.counter.status")}</Badge>;
  }
  return (
    <Badge variant={TRADE_OFFER_STATUS_BADGE_VARIANTS[offer.status]}>
      {t(`tradeOffers.sent.status.${offer.status}`)}
    </Badge>
  );
}
