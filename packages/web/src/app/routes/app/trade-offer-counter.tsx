import { EmptyState } from "@/components/empty-state";
import { LoadErrorCallout } from "@/components/load-error-callout";
import { MobilePageHeader } from "@/components/mobile-page-header";
import { PageHeader } from "@/components/page-header";
import { useFeatureFlag } from "@/features/feature-flags/api/use-feature-flag";
import { useTradeOffers } from "@/features/trade-offers/api/trade-offers";
import { TradeOfferCounterForm } from "@/features/trade-offers/components/trade-offer-counter-form";
import { TradeOfferDetailSkeleton } from "@/features/trade-offers/components/trade-offer-detail-skeleton";
import { tradeOfferGuestLabel } from "@/features/trade-offers/lib/trade-offer-row-text";
import { useIsMobile } from "@/hooks/use-is-mobile";
import { receivedTradeOfferPath, tradeOfferPath } from "@/lib/constants/trade-offers";
import { canCounterTradeOffer, canCreateTradeOfferCounters } from "@magic-vault/shared";
import { IconArrowsExchange } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";
import { Navigate, useParams } from "react-router-dom";

export default function TradeOfferCounterPage() {
  const { t } = useTranslation("common");
  const { offerGuid = "" } = useParams();
  const isMobile = useIsMobile();
  const isEnabled = canCreateTradeOfferCounters({
    tradeCounterOffers: useFeatureFlag("tradeCounterOffers"),
    mobileShopTools: useFeatureFlag("mobileShopTools"),
    isPhone: isMobile,
  });
  const offers = useTradeOffers();
  const offer = offers.data?.find((candidate) => candidate.guid === offerGuid) ?? null;
  const backTo = receivedTradeOfferPath(offerGuid);

  if (!isEnabled) return <Navigate to={tradeOfferPath(offerGuid)} replace />;
  if (offer && !canCounterTradeOffer(offer)) return <Navigate to={backTo} replace />;

  const name = offer ? tradeOfferGuestLabel(offer, t) : null;
  const title = name ? t("tradeOffers.counter.title", { name }) : t("tradeOffers.counter.titleFallback");
  const description = name ? t("tradeOffers.counter.description", { name }) : undefined;
  const fallback = (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-2 p-4 md:px-3 md:py-2">
      {offers.isPending ? (
        <TradeOfferDetailSkeleton />
      ) : offers.isError ? (
        <LoadErrorCallout message={t("tradeOffers.library.loadFailed")} onRetry={() => void offers.refetch()} />
      ) : (
        <EmptyState icon={IconArrowsExchange} title={t("tradeOffers.notFound")} />
      )}
    </div>
  );
  const content = offer ? <TradeOfferCounterForm key={offer.guid} offer={offer} /> : fallback;

  if (isMobile) {
    return (
      <div className="flex min-h-0 flex-1 flex-col">
        <MobilePageHeader title={title} subtitle={description} backTo={backTo} />
        <div className="min-h-0 flex-1 overflow-y-auto">{content}</div>
      </div>
    );
  }

  return (
    <div className="min-h-0 flex-1 overflow-y-auto">
      <PageHeader
        title={title}
        description={description}
        backTo={backTo}
        backLabel={t("tradeOffers.backToTrades")}
        maxWidthClassName="max-w-5xl"
      />
      {content}
    </div>
  );
}
