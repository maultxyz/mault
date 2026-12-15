import { StatGroup } from "@/components/stat-group";
import type { OutgoingTradeOfferStatsProps } from "@/lib/interfaces/trade-offers";
import { countTradeOffersWithStatus as countWithStatus } from "@/features/trade-offers/lib/trade-offer-row-cards";
import { TRADE_OFFER_STATUSES } from "@magic-vault/shared";
import { useTranslation } from "react-i18next";

export function OutgoingTradeOfferStats({ offers }: OutgoingTradeOfferStatsProps) {
  const { t } = useTranslation("common");
  return (
    <StatGroup
      heading={t("tradeOffers.sent.stats.heading")}
      gridClassName="grid-cols-3"
      tiles={TRADE_OFFER_STATUSES.map((status) => ({
        key: status,
        label: t(`tradeOffers.sent.status.${status}`),
        value: countWithStatus(offers, status),
      }))}
    />
  );
}
