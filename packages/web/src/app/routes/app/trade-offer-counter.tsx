import { EmptyState } from "@/components/empty-state";
import { LoadErrorCallout } from "@/components/load-error-callout";
import { PageHeader } from "@/components/page-header";
import { useFeatureFlag } from "@/features/feature-flags/api/use-feature-flag";
import { useTradeOffers } from "@/features/trade-offers/api/trade-offers";
import { TradeOfferCounterForm } from "@/features/trade-offers/components/trade-offer-counter-form";
import { TradeOfferDetailSkeleton } from "@/features/trade-offers/components/trade-offer-detail-skeleton";
import { tradeOfferGuestLabel } from "@/features/trade-offers/lib/trade-offer-row-text";
import { useIsMobile } from "@/hooks/use-is-mobile";
import { receivedTradeOfferPath, tradeOfferPath } from "@/lib/constants/trade-offers";
import { canCounterTradeOffer } from "@magic-vault/shared";
import { IconArrowsExchange } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";
import { Navigate, useParams } from "react-router-dom";

export default function TradeOfferCounterPage() {
  const { t } = useTranslation("common");
  const { offerGuid = "" } = useParams();
  const isMobile = useIsMobile();
  const isEnabled = useFeatureFlag("tradeCounterOffers");
  const offers = useTradeOffers();
  const offer = offers.data?.find((candidate) => candidate.guid === offerGuid) ?? null;
  const backTo = receivedTradeOfferPath(offerGuid);

  if (isMobile || !isEnabled) return <Navigate to={tradeOfferPath(offerGuid)} replace />;
  if (offer && !canCounterTradeOffer(offer)) return <Navigate to={backTo} replace />;

  const name = offer ? tradeOfferGuestLabel(offer, t) : null;

  return (
    <div className="min-h-0 flex-1 overflow-y-auto">
      <PageHeader
        title={name ? t("tradeOffers.counter.title", { name }) : t("tradeOffers.counter.titleFallback")}
        description={name ? t("tradeOffers.counter.description", { name }) : undefined}
        backTo={backTo}
        backLabel={t("tradeOffers.backToTrades")}
        maxWidthClassName="max-w-5xl"
      />
      {offer ? (
        <TradeOfferCounterForm key={offer.guid} offer={offer} />
      ) : (
        <div className="mx-auto flex w-full max-w-5xl flex-col gap-2 px-3 py-2">
          {offers.isPending ? (
            <TradeOfferDetailSkeleton />
          ) : offers.isError ? (
            <LoadErrorCallout message={t("tradeOffers.library.loadFailed")} onRetry={() => void offers.refetch()} />
          ) : (
            <EmptyState icon={IconArrowsExchange} title={t("tradeOffers.notFound")} />
          )}
        </div>
      )}
    </div>
  );
}
