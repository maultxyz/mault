import { PRICING_ATTENTION_VIEWS } from "@magic-vault/shared";
import { router } from "expo-router";
import { useTranslation } from "react-i18next";
import { ListGroup } from "@/components/ui/list-group";
import { ListRow } from "@/components/ui/list-row";
import { PRICE_REVIEW_ROUTE } from "@/lib/constants/business";
import type { PricingReviewLinkProps } from "@/lib/interfaces/business";

export function PricingReviewLink({ counts }: PricingReviewLinkProps) {
  const { t } = useTranslation();
  const summary = PRICING_ATTENTION_VIEWS.filter((view) => counts[view] > 0)
    .map((view) => `${t(`business.pricingWorkspace.views.${view}`)}: ${counts[view]}`)
    .join(" · ");
  return (
    <ListGroup>
      <ListRow
        icon={counts.held > 0 ? "warning" : "checkAll"}
        title={t("business.pricingReview.title")}
        subtitle={summary || t("business.pricingReview.allClear")}
        onPress={() => router.push(PRICE_REVIEW_ROUTE)}
      />
    </ListGroup>
  );
}
