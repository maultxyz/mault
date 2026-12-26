import { PricingReviewAttention } from "@/features/business/components/pricing-review-attention";
import { PricingReviewUpdates } from "@/features/business/components/pricing-review-updates";
import { PricingReviewWarnings } from "@/features/business/components/pricing-review-warnings";
import type { PricingReviewPanelProps } from "@/lib/interfaces/business";

export function PricingReviewPanel({ view, rules }: PricingReviewPanelProps) {
  if (view === "review") return <PricingReviewWarnings />;
  if (view === "updates") return <PricingReviewUpdates />;
  return <PricingReviewAttention key={view} view={view} rules={rules} />;
}
