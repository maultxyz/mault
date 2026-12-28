import { PRICING_ATTENTION_VIEWS } from "@magic-vault/shared";
import { useQuery } from "@tanstack/react-query";
import { priceWarningSummaryQueryOptions } from "@/features/business/api/business";
import { businessAccessQueryOptions } from "@/features/business/api/business-access";
import { pricingInventorySummaryQueryOptions } from "@/features/business/api/pricing-rules";
import { useMobilePricing } from "@/features/business/api/use-mobile-pricing";
import { usePriceUpdateCardCount } from "@/features/business/api/use-price-update-card-count";
import { usePriceUpdatesQuery } from "@/features/business/api/use-price-updates-query";
import { usePriceWarningsEnabled } from "@/features/business/api/use-price-warnings";
import { billingQueryOptions } from "@/features/org/api/billing";
import { useActiveOrgId } from "@/hooks/use-org";
import {
  PRICE_REVIEW_VIEWS,
  PRICE_UPDATES_REVIEW_VIEW,
  PRICE_WARNINGS_REVIEW_VIEW,
} from "@/lib/constants/business";
import type { PriceReviewWork } from "@/lib/interfaces/business";

export function usePriceReviewWork(): PriceReviewWork {
  const orgId = useActiveOrgId();
  const access = useQuery(businessAccessQueryOptions(orgId));
  const billing = useQuery(billingQueryOptions(orgId));
  const isPriceWarningsEnabled = usePriceWarningsEnabled();
  const { canReviewPrices } = useMobilePricing();
  const { isAvailable: canSendPrices } = usePriceUpdatesQuery();
  const canViewWarnings =
    isPriceWarningsEnabled && !access.data?.isLocked && access.data?.canViewPriceReviews === true;
  const warnings = useQuery(priceWarningSummaryQueryOptions(orgId, canViewWarnings));
  const summary = useQuery(pricingInventorySummaryQueryOptions(orgId, canReviewPrices));
  const priceUpdateCardCount = usePriceUpdateCardCount();
  const attention = summary.data?.attention;
  return {
    views: PRICE_REVIEW_VIEWS.filter((view) => {
      if (view === PRICE_WARNINGS_REVIEW_VIEW) return canViewWarnings;
      if (view === PRICE_UPDATES_REVIEW_VIEW) return canSendPrices;
      return canReviewPrices;
    }),
    counts: {
      [PRICE_WARNINGS_REVIEW_VIEW]: canViewWarnings ? (warnings.data?.count ?? 0) : 0,
      [PRICE_UPDATES_REVIEW_VIEW]: priceUpdateCardCount,
      ...Object.fromEntries(PRICING_ATTENTION_VIEWS.map((view) => [view, attention?.[view] ?? 0])),
    },
    isLoading: access.isLoading || billing.isLoading || warnings.isLoading || summary.isLoading,
  };
}
