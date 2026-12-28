import { useQueryClient } from "@tanstack/react-query";
import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Callout } from "@/components/ui/callout";
import { ListSkeleton } from "@/components/ui/list-skeleton";
import { PageHeader } from "@/components/ui/page-header";
import { Screen } from "@/components/ui/screen";
import { TabStrip } from "@/components/ui/tab-strip";
import { usePriceReviewWork } from "@/features/business/api/use-price-review-work";
import { MarketplacePriceUpdatesSection } from "@/features/business/components/marketplace-price-updates-section";
import { PriceWarningsSection } from "@/features/business/components/price-warnings-section";
import { PricingAttentionSection } from "@/features/business/components/pricing-attention-section";
import {
  BUSINESS_QUERY_KEY,
  PRICE_REVIEW_VIEWS,
  PRICE_UPDATES_REVIEW_VIEW,
  PRICE_WARNINGS_REVIEW_VIEW,
} from "@/lib/constants/business";
import type { PriceReviewView } from "@/lib/interfaces/business";

export default function PriceReviewScreen() {
  const { t } = useTranslation();
  const params = useLocalSearchParams<{ view?: string }>();
  const queryClient = useQueryClient();
  const { views, counts, isLoading } = usePriceReviewWork();
  const [selectedView, setSelectedView] = useState<PriceReviewView | null>(
    () => PRICE_REVIEW_VIEWS.find((candidate) => candidate === params.view) ?? null,
  );
  if (!isLoading && views.length > 0 && (!selectedView || !views.includes(selectedView))) {
    setSelectedView(views.find((candidate) => (counts[candidate] ?? 0) > 0) ?? views[0]!);
  }
  const view = views.find((candidate) => candidate === selectedView);
  return (
    <Screen
      onRefresh={() => queryClient.invalidateQueries({ queryKey: BUSINESS_QUERY_KEY })}
      header={
        <PageHeader
          title={t("business.pricingReview.title")}
          onBack={() => router.back()}
          tabs={
            view && views.length > 1 ? (
              <TabStrip<PriceReviewView>
                value={view}
                onChange={setSelectedView}
                items={views.map((value) => ({
                  value,
                  label: t(`business.pricingWorkspace.views.${value}`),
                  badge: counts[value],
                }))}
              />
            ) : undefined
          }
        />
      }
    >
      {isLoading ? (
        <ListSkeleton rows={3} leading="none" hasSubtitle />
      ) : !view ? (
        <Callout tone="info" title={t("settings.pricing.businessManagersOnly")} />
      ) : view === PRICE_WARNINGS_REVIEW_VIEW ? (
        <PriceWarningsSection />
      ) : view === PRICE_UPDATES_REVIEW_VIEW ? (
        <MarketplacePriceUpdatesSection />
      ) : (
        <PricingAttentionSection key={view} view={view} />
      )}
    </Screen>
  );
}
