import { router } from "expo-router";
import { useTranslation } from "react-i18next";
import { ListGroup } from "@/components/ui/list-group";
import { ListRow } from "@/components/ui/list-row";
import { PRICE_REVIEW_ROUTE } from "@/lib/constants/business";
import type { PricingReviewLinkProps } from "@/lib/interfaces/business";

export function PricingReviewLink({ views, counts }: PricingReviewLinkProps) {
  const { t } = useTranslation();
  const summary = views
    .filter((view) => (counts[view] ?? 0) > 0)
    .map((view) => `${t(`business.pricingWorkspace.views.${view}`)}: ${counts[view]}`)
    .join(" · ");
  return (
    <ListGroup>
      <ListRow
        icon={summary ? "warning" : "checkAll"}
        title={t("business.pricingReview.title")}
        subtitle={summary || t("business.pricingReview.allClear")}
        subtitleNumberOfLines={2}
        onPress={() => router.push(PRICE_REVIEW_ROUTE)}
      />
    </ListGroup>
  );
}
