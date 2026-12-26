import { PRICING_ATTENTION_VIEWS, type PricingAttentionView } from "@magic-vault/shared";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { router } from "expo-router";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Callout } from "@/components/ui/callout";
import { ListSkeleton } from "@/components/ui/list-skeleton";
import { PageHeader } from "@/components/ui/page-header";
import { Screen } from "@/components/ui/screen";
import { TabStrip } from "@/components/ui/tab-strip";
import { businessAccessQueryOptions } from "@/features/business/api/business-access";
import { pricingInventorySummaryQueryOptions } from "@/features/business/api/pricing-rules";
import { useMobilePricing } from "@/features/business/api/use-mobile-pricing";
import { PricingAttentionSection } from "@/features/business/components/pricing-attention-section";
import { useActiveOrgId } from "@/hooks/use-org";
import { PRICING_PIPELINE_QUERY_KEY } from "@/lib/constants/business";

export default function PriceReviewScreen() {
  const { t } = useTranslation();
  const orgId = useActiveOrgId();
  const queryClient = useQueryClient();
  const { canReviewPrices } = useMobilePricing();
  const access = useQuery(businessAccessQueryOptions(orgId));
  const summary = useQuery(pricingInventorySummaryQueryOptions(orgId, canReviewPrices));
  const [view, setView] = useState<PricingAttentionView>("held");
  return (
    <Screen
      onRefresh={() => queryClient.invalidateQueries({ queryKey: PRICING_PIPELINE_QUERY_KEY })}
      header={
        <PageHeader
          title={t("business.pricingReview.title")}
          onBack={() => router.back()}
          tabs={
            canReviewPrices ? (
              <TabStrip<PricingAttentionView>
                value={view}
                onChange={setView}
                items={PRICING_ATTENTION_VIEWS.map((value) => ({
                  value,
                  label: t(`business.pricingWorkspace.views.${value}`),
                  badge: value === "held" ? summary.data?.attention?.held : undefined,
                }))}
              />
            ) : undefined
          }
        />
      }
    >
      {canReviewPrices ? (
        <PricingAttentionSection key={view} view={view} />
      ) : access.isPending ? (
        <ListSkeleton rows={3} leading="none" hasSubtitle />
      ) : (
        <Callout tone="info" title={t("settings.pricing.businessManagersOnly")} />
      )}
    </Screen>
  );
}
