import { MobileListRow } from "@/components/mobile-list-row";
import { usePricingReviewWork } from "@/features/business/api/use-pricing-review-work";
import { PRICE_REVIEW_PATH } from "@/lib/constants/business";
import { MOBILE_LIST_CLASS } from "@/lib/constants/nav";
import type { PricingReviewLinkProps } from "@/lib/interfaces/business";
import { formatCompactNumber } from "@magic-vault/shared";
import { IconAlertTriangle, IconChecks } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";

export function PricingReviewLink({ views }: PricingReviewLinkProps) {
  const { t, i18n } = useTranslation("business");
  const { counts, waitingCount, isLoading } = usePricingReviewWork(views);
  const summary = views
    .filter((view) => (counts[view] ?? 0) > 0)
    .map(
      (view) =>
        `${t(`pricingWorkspace.views.${view}`)}: ${formatCompactNumber(counts[view] ?? 0, i18n.language)}`,
    )
    .join(" · ");
  return (
    <div className={MOBILE_LIST_CLASS}>
      <MobileListRow
        icon={waitingCount > 0 ? <IconAlertTriangle /> : <IconChecks />}
        label={t("pricingReview.title")}
        description={isLoading ? t("pricingReview.loading") : summary || t("pricingReview.allClear")}
        to={PRICE_REVIEW_PATH}
      />
    </div>
  );
}
