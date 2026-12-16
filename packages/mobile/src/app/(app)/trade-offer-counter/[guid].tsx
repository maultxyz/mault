import { useQuery } from "@tanstack/react-query";
import { router, useLocalSearchParams } from "expo-router";
import { useTranslation } from "react-i18next";
import { canCounterTradeOffer } from "@magic-vault/shared";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeader } from "@/components/ui/page-header";
import { QueryErrorState } from "@/components/ui/query-error-state";
import { Screen } from "@/components/ui/screen";
import { tradeOffersQueryOptions } from "@/features/trade-offers/api/trade-offers";
import { useTradeOfferCountersEnabled } from "@/features/trade-offers/api/use-trade-offer-counters-enabled";
import { TradeOfferCounterForm } from "@/features/trade-offers/components/trade-offer-counter-form";
import { TradeOfferReviewSkeleton } from "@/features/trade-offers/components/trade-offer-review-skeleton";
import { useActiveOrgId } from "@/hooks/use-org";

export default function TradeOfferCounterScreen() {
  const { guid } = useLocalSearchParams<{ guid: string }>();
  const { t } = useTranslation();
  const orgId = useActiveOrgId();
  const isEnabled = useTradeOfferCountersEnabled();
  const offers = useQuery(tradeOffersQueryOptions(orgId));
  const offer = offers.data?.find((candidate) => candidate.guid === guid) ?? null;

  if (offer && isEnabled && canCounterTradeOffer(offer)) {
    return <TradeOfferCounterForm key={offer.guid} offer={offer} />;
  }

  return (
    <Screen header={<PageHeader title={t("tradeOffers.counter.titleFallback")} onBack={() => router.back()} />}>
      {offers.isPending ? (
        <TradeOfferReviewSkeleton hasValueSummary={false} />
      ) : offers.isError && !offers.data ? (
        <QueryErrorState
          title={t("tradeOffers.loadFailed")}
          error={offers.error}
          onRetry={() => void offers.refetch()}
          isRetrying={offers.isFetching}
        />
      ) : offer ? (
        <EmptyState icon="transfer" title={t("tradeOffers.counter.unavailable")} />
      ) : (
        <EmptyState icon="transfer" title={t("tradeOffers.notFound")} />
      )}
    </Screen>
  );
}
