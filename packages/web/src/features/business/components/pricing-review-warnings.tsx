import { Callout } from "@/components/callout";
import { Button } from "@/components/ui/button";
import { priceWarningsQueryOptions } from "@/features/business/api/business";
import { useBusinessAccess } from "@/features/business/api/use-business";
import {
  useMarkPriceWarningsReviewed,
  usePriceWarningSummary,
} from "@/features/business/api/use-price-warnings";
import { PriceWarningSellPrice } from "@/features/business/components/price-warning-sell-price";
import { PricingReviewList } from "@/features/business/components/pricing-review-list";
import { pricingReviewPagination } from "@/features/business/lib/pricing-review-pagination";
import type { PricingReviewWarningsProps } from "@/lib/interfaces/business";
import type { PriceWarningsReviewedInput } from "@magic-vault/shared";
import { IconCheck, IconChecks, IconLock } from "@tabler/icons-react";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { useTranslation } from "react-i18next";

export function PricingReviewWarnings({ onShowAllChanges }: PricingReviewWarningsProps) {
  const { t } = useTranslation("business");
  const { orgId, access } = useBusinessAccess();
  const summary = usePriceWarningSummary();
  const { mutate, isPending } = useMarkPriceWarningsReviewed();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const trimmedSearch = search.trim();
  const canView = access?.canViewPriceReviews ?? false;
  const canManage = access?.canManagePricing ?? false;
  const { data, isError, refetch } = useQuery({
    ...priceWarningsQueryOptions(orgId, page, trimmedSearch),
    enabled: !!orgId && canView,
  });
  const markReviewed = (input: PriceWarningsReviewedInput) =>
    mutate(input, { onSuccess: () => setPage(1) });
  const latestWarnedAt = summary?.latestWarnedAt;
  const showsMarkAll = canManage && !!latestWarnedAt;

  if (access && !canView) {
    return (
      <Callout variant="info" icon={IconLock}>
        {t("reports.staff.noAccess")}
      </Callout>
    );
  }

  return (
    <PricingReviewList
      heading={t("pricingWorkspace.views.review")}
      description={t("priceWarnings.description")}
      count={data?.total}
      search={search}
      onSearch={(value) => {
        setSearch(value);
        setPage(1);
      }}
      actions={
        (onShowAllChanges || showsMarkAll) && (
          <>
            {onShowAllChanges && (
              <Button variant="outline" onClick={onShowAllChanges}>
                {t("priceWarnings.showAllChanges")}
              </Button>
            )}
            {showsMarkAll && (
              <Button
                variant="outline"
                disabled={isPending}
                onClick={() => markReviewed({ warnedUpTo: latestWarnedAt })}
              >
                <IconChecks />
                {t("priceWarnings.markAllReviewed")}
              </Button>
            )}
          </>
        )
      }
      previousLabel={t("priceWarnings.columns.marketBefore")}
      nextLabel={t("priceWarnings.columns.marketNow")}
      detailLabel={t("priceWarnings.columns.sellPrice")}
      alignsDetailRight
      actionLabel={canManage ? t("priceWarnings.columns.actions") : undefined}
      rows={
        data?.entries.map((warning) => ({
          ...warning,
          key: warning.scanId,
          card: { collectionGuid: warning.collectionGuid, scanId: warning.scanId },
          detail: <PriceWarningSellPrice warning={warning} />,
          phoneAction: canManage && (
            <Button
              variant="secondary"
              size="icon"
              disabled={isPending}
              aria-label={t("priceWarnings.markCardReviewed", { name: warning.cardName })}
              onClick={() => markReviewed({ scanIds: [warning.scanId] })}
            >
              <IconCheck />
            </Button>
          ),
          action: canManage && (
            <Button
              variant="outline"
              disabled={isPending}
              aria-label={t("priceWarnings.markCardReviewed", { name: warning.cardName })}
              onClick={() => markReviewed({ scanIds: [warning.scanId] })}
            >
              <IconCheck />
              {t("priceWarnings.markReviewed")}
            </Button>
          ),
        })) ?? null
      }
      isError={isError}
      onRetry={() => void refetch()}
      emptyIcon={IconChecks}
      emptyTitle={t("priceWarnings.empty")}
      emptyDescription={t("priceWarnings.emptyDescription")}
      pagination={pricingReviewPagination(data, setPage)}
    />
  );
}
