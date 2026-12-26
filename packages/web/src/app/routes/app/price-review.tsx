import { Callout } from "@/components/callout";
import { MobilePageHeader } from "@/components/mobile-page-header";
import { MobileListSkeleton } from "@/components/mobile-list-skeleton";
import { ResponsiveSegmented } from "@/components/responsive-segmented";
import { SkeletonStatus } from "@/components/skeleton-status";
import { useBusinessAccess } from "@/features/business/api/use-business";
import { usePhonePricing } from "@/features/business/api/use-phone-pricing";
import { PricingReviewAttention } from "@/features/business/components/pricing-review-attention";
import { pricingWorkspacePath } from "@/features/business/lib/pricing-workspace";
import { useIsMobile } from "@/hooks/use-is-mobile";
import { BUSINESS_PRICING_PATH, BUSINESS_TABLE_SKELETON_ROWS } from "@/lib/constants/business";
import { MOBILE_NAV_SCROLL_PADDING_CLASS } from "@/lib/constants/nav";
import { cn } from "@/lib/utils";
import { PRICING_ATTENTION_VIEWS, type PricingAttentionView } from "@magic-vault/shared";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Navigate } from "react-router-dom";

export default function PriceReviewPage() {
  const { t } = useTranslation("business");
  const isMobile = useIsMobile();
  const { settings, isLoading } = useBusinessAccess();
  const { canReviewPrices } = usePhonePricing();
  const [view, setView] = useState<PricingAttentionView>("held");
  if (!isMobile) return <Navigate to={pricingWorkspacePath("held")} replace />;
  return (
    <div className={cn("min-h-0 flex-1 overflow-y-auto", MOBILE_NAV_SCROLL_PADDING_CLASS)}>
      <MobilePageHeader title={t("pricingReview.title")} backTo={BUSINESS_PRICING_PATH} />
      <div className="flex w-full flex-col gap-4 p-4">
        {isLoading ? (
          <SkeletonStatus>
            <MobileListSkeleton rows={BUSINESS_TABLE_SKELETON_ROWS} leading="none" />
          </SkeletonStatus>
        ) : !canReviewPrices ? (
          <Callout variant="info">{t("settings.managersOnly")}</Callout>
        ) : (
          <>
            <ResponsiveSegmented<PricingAttentionView>
              label={t("pricingReview.title")}
              items={PRICING_ATTENTION_VIEWS.map((key) => ({
                key,
                label: t(`pricingWorkspace.views.${key}`),
              }))}
              value={view}
              onChange={setView}
            />
            <PricingReviewAttention key={view} view={view} rules={settings?.sell.rules ?? []} />
          </>
        )}
      </div>
    </div>
  );
}
