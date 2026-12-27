import { Callout } from "@/components/callout";
import { Button } from "@/components/ui/button";
import type { UnavailableTradeOffersNoticeProps } from "@/lib/interfaces/trade-offers";
import { openUnavailableTradeOffers } from "@/lib/unavailable-trade-offers-store";
import { unavailableTradeOffers } from "@magic-vault/shared";
import { IconAlertTriangle } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";

export function UnavailableTradeOffersNotice({ offers }: UnavailableTradeOffersNoticeProps) {
  const { t } = useTranslation("common");
  const unavailable = unavailableTradeOffers(offers);
  if (unavailable.length === 0) return null;
  return (
    <Callout
      variant="warning"
      icon={IconAlertTriangle}
      title={t("tradeOffers.conflicts.blockedTitle", { count: unavailable.length })}
      action={
        <Button variant="outline" onClick={() => openUnavailableTradeOffers(unavailable.map((offer) => offer.guid))}>
          {t("tradeOffers.conflicts.review")}
        </Button>
      }
    >
      {t("tradeOffers.conflicts.blockedDescription")}
    </Callout>
  );
}
