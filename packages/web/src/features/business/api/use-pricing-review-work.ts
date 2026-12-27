import {
  priceWarningSummaryQueryOptions,
  pricingInventorySummaryQueryOptions,
} from "@/features/business/api/business";
import { usePriceUpdateCardCount } from "@/features/business/api/use-price-update-card-count";
import { useOrg } from "@/features/companies/api/use-organization";
import { PRICING_WORKSPACE_DECISION_VIEWS } from "@/lib/constants/business";
import type {
  PricingReviewCounts,
  PricingReviewWork,
  PricingWorkspaceView,
} from "@/lib/interfaces/business";
import { PRICING_ATTENTION_VIEWS } from "@magic-vault/shared";
import { useQuery } from "@tanstack/react-query";

export function usePricingReviewWork(views: readonly PricingWorkspaceView[]): PricingReviewWork {
  const { activeOrg } = useOrg();
  const orgId = activeOrg?.id;
  const warnings = useQuery(priceWarningSummaryQueryOptions(orgId, views.includes("review")));
  const summary = useQuery({
    ...pricingInventorySummaryQueryOptions(orgId),
    enabled: !!orgId && PRICING_ATTENTION_VIEWS.some((view) => views.includes(view)),
  });
  const updates = usePriceUpdateCardCount();
  const counts: PricingReviewCounts = {
    ...(views.includes("review") && { review: warnings.data?.count ?? 0 }),
    ...summary.data?.attention,
    updates,
  };
  return {
    counts,
    waitingCount: PRICING_WORKSPACE_DECISION_VIEWS.reduce((total, view) => total + (counts[view] ?? 0), 0),
    isLoading: warnings.isLoading || summary.isLoading,
  };
}
