import { useBusinessAccess } from "@/features/business/api/use-business";
import { usePhonePricing } from "@/features/business/api/use-phone-pricing";
import { usePricingWorkspaceViews } from "@/features/business/api/use-pricing-workspace-views";
import { PRICING_WORKSPACE_REVIEW_VIEWS } from "@/lib/constants/business";
import type { PricingReviewView } from "@/lib/interfaces/business";

export function usePriceReviewViews(): PricingReviewView[] {
  const views = usePricingWorkspaceViews();
  const { access } = useBusinessAccess();
  const { canReviewPrices } = usePhonePricing();
  return PRICING_WORKSPACE_REVIEW_VIEWS.filter((view) => {
    if (!views.includes(view)) return false;
    if (view === "review") return !!access?.canViewPriceReviews;
    if (view === "updates") return !!access?.canManageListings;
    return canReviewPrices;
  });
}
