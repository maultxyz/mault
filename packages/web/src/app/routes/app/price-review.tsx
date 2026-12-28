import { Callout } from "@/components/callout";
import { MobileListSkeleton } from "@/components/mobile-list-skeleton";
import { MobilePageHeader } from "@/components/mobile-page-header";
import { ResponsiveSegmented } from "@/components/responsive-segmented";
import { SkeletonStatus } from "@/components/skeleton-status";
import { useBusinessAccess } from "@/features/business/api/use-business";
import { usePriceReviewViews } from "@/features/business/api/use-price-review-views";
import { usePricingReviewWork } from "@/features/business/api/use-pricing-review-work";
import { PricingNextStep } from "@/features/business/components/pricing-next-step";
import { PricingReviewPanel } from "@/features/business/components/pricing-review-panel";
import { pricingWorkspacePath } from "@/features/business/lib/pricing-workspace";
import { useIsMobile } from "@/hooks/use-is-mobile";
import {
  BUSINESS_PRICING_PATH,
  BUSINESS_TABLE_SKELETON_ROWS,
  PRICING_WORKSPACE_REVIEW_VIEWS,
  PRICING_WORKSPACE_VIEW_PARAM,
  priceReviewPath,
} from "@/lib/constants/business";
import { MOBILE_NAV_SCROLL_PADDING_CLASS } from "@/lib/constants/nav";
import type { PricingReviewView } from "@/lib/interfaces/business";
import { cn } from "@/lib/utils";
import { formatCompactNumber } from "@magic-vault/shared";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Navigate, useNavigate, useSearchParams } from "react-router-dom";

export default function PriceReviewPage() {
  const { t, i18n } = useTranslation("business");
  const isMobile = useIsMobile();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { settings, isLoading } = useBusinessAccess();
  const views = usePriceReviewViews();
  const { counts, waitingCount, isLoading: isLoadingWork } = usePricingReviewWork(views);
  const [landingView, setLandingView] = useState<PricingReviewView | null>(null);
  if (!landingView && views.length > 0 && !isLoadingWork) {
    setLandingView(views.find((view) => (counts[view] ?? 0) > 0) ?? views[0]);
  }
  const requestedView = PRICING_WORKSPACE_REVIEW_VIEWS.find(
    (view) => view === searchParams.get(PRICING_WORKSPACE_VIEW_PARAM),
  );
  const view = views.find((key) => key === requestedView) ?? landingView;
  if (!isMobile) return <Navigate to={pricingWorkspacePath(requestedView ?? "held")} replace />;
  return (
    <div className={cn("min-h-0 flex-1 overflow-y-auto", MOBILE_NAV_SCROLL_PADDING_CLASS)}>
      <MobilePageHeader title={t("pricingReview.title")} backTo={BUSINESS_PRICING_PATH} />
      <div className="flex w-full flex-col gap-4 p-4">
        {!isLoading && views.length === 0 ? (
          <Callout variant="info">{t("settings.managersOnly")}</Callout>
        ) : !view ? (
          <SkeletonStatus>
            <MobileListSkeleton rows={BUSINESS_TABLE_SKELETON_ROWS} leading="none" />
          </SkeletonStatus>
        ) : (
          <>
            {views.length > 1 && (
              <ResponsiveSegmented<PricingReviewView>
                key={views.map((key) => counts[key] ?? 0).join()}
                label={t("pricingReview.title")}
                items={views.map((key) => {
                  const count = counts[key] ?? 0;
                  const label = t(`pricingWorkspace.views.${key}`);
                  return {
                    key,
                    label: count > 0 ? `${label} (${formatCompactNumber(count, i18n.language)})` : label,
                  };
                })}
                value={view}
                onChange={(next) => navigate(priceReviewPath(next), { replace: true })}
              />
            )}
            {!isLoadingWork && waitingCount === 0 && view !== "updates" && (
              <PricingNextStep updateCount={counts.updates ?? 0} />
            )}
            <PricingReviewPanel view={view} rules={settings?.sell.rules ?? []} />
          </>
        )}
      </div>
    </div>
  );
}
