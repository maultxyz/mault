import { EmptyState } from "@/components/empty-state";
import { LoadErrorCallout } from "@/components/load-error-callout";
import { MobilePageHeader } from "@/components/mobile-page-header";
import { useTradeOffers } from "@/features/trade-offers/api/trade-offers";
import { TradeOfferDetail } from "@/features/trade-offers/components/trade-offer-detail";
import { TradeOfferDetailSkeleton } from "@/features/trade-offers/components/trade-offer-detail-skeleton";
import { useIsMobile } from "@/hooks/use-is-mobile";
import { MOBILE_PAGE_BODY_CLASS } from "@/lib/constants/nav";
import { TRADE_OFFER_PARAM, TRADES_PATH } from "@/lib/constants/trade-offers";
import { IconArrowsExchange } from "@tabler/icons-react";
import { Navigate, useParams } from "react-router-dom";
import { useTranslation } from "react-i18next";

export default function TradeOfferRoutePage() {
  const { t } = useTranslation("common");
  const { offerGuid } = useParams();
  const isMobile = useIsMobile();
  const offers = useTradeOffers();
  const offer = offers.data?.find((candidate) => candidate.guid === offerGuid) ?? null;

  if (!isMobile) return <Navigate to={`${TRADES_PATH}?${TRADE_OFFER_PARAM}=${offerGuid ?? ""}`} replace />;
  if (offer) return <TradeOfferDetail key={offer.guid} offer={offer} />;

  const content = offers.isPending ? (
    <TradeOfferDetailSkeleton />
  ) : offers.isError ? (
    <LoadErrorCallout message={t("tradeOffers.library.loadFailed")} onRetry={() => void offers.refetch()} />
  ) : (
    <EmptyState icon={IconArrowsExchange} title={t("tradeOffers.notFound")} />
  );

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <MobilePageHeader title={t("tradeOffers.title")} backTo={TRADES_PATH} />
      <div className="min-h-0 flex-1 overflow-y-auto">
        <div className={MOBILE_PAGE_BODY_CLASS}>{content}</div>
      </div>
    </div>
  );
}
