import { MobileListRow } from "@/components/mobile-list-row";
import { pricingInventorySummaryQueryOptions } from "@/features/business/api/business";
import { useBusinessAccess } from "@/features/business/api/use-business";
import { PRICE_REVIEW_PATH } from "@/lib/constants/business";
import { MOBILE_LIST_CLASS } from "@/lib/constants/nav";
import { PRICING_ATTENTION_VIEWS } from "@magic-vault/shared";
import { IconAlertTriangle, IconChecks } from "@tabler/icons-react";
import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";

export function PricingReviewLink() {
  const { t } = useTranslation("business");
  const { orgId } = useBusinessAccess();
  const { data } = useQuery(pricingInventorySummaryQueryOptions(orgId));
  const counts = data?.attention;
  if (!counts) return null;
  const summary = PRICING_ATTENTION_VIEWS.filter((view) => counts[view] > 0)
    .map((view) => `${t(`pricingWorkspace.views.${view}`)}: ${counts[view]}`)
    .join(" · ");
  return (
    <div className={MOBILE_LIST_CLASS}>
      <MobileListRow
        icon={counts.held > 0 ? <IconAlertTriangle /> : <IconChecks />}
        label={t("pricingReview.title")}
        description={summary || t("pricingReview.allClear")}
        to={PRICE_REVIEW_PATH}
      />
    </div>
  );
}
