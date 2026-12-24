import { ListSearchInput } from "@/components/list-search-input";
import { Button } from "@/components/ui/button";
import { pricingAttentionQueryOptions } from "@/features/business/api/business";
import { useBusinessAccess } from "@/features/business/api/use-business";
import { useResolveHeldPrices } from "@/features/business/api/use-resolve-held-prices";
import { PricingReviewList } from "@/features/business/components/pricing-review-list";
import { pricingReviewPagination } from "@/features/business/lib/pricing-review-pagination";
import type { PricingReviewAttentionProps } from "@/lib/interfaces/business";
import {
  BUSINESS_LIST_SEARCH_MAX_LENGTH,
  FALLBACK_PRICING_RULE_ID,
  type PricingAttentionEntry,
} from "@magic-vault/shared";
import { IconCheck, IconChecks } from "@tabler/icons-react";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { useTranslation } from "react-i18next";

export function PricingReviewAttention({ view, rules }: PricingReviewAttentionProps) {
  const { t } = useTranslation("business");
  const { orgId } = useBusinessAccess();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const trimmedSearch = search.trim();
  const { data, isError, refetch } = useQuery(pricingAttentionQueryOptions(orgId, view, page, trimmedSearch));
  const { mutate: resolve, isPending } = useResolveHeldPrices();
  const isHeldView = view === "held";
  const latestHeldAt = data?.latestHeldAt;

  const reasonOf = ({ ruleId, limit }: PricingAttentionEntry) =>
    view === "noPrice"
      ? t("pricingWorkspace.noPrice.reason")
      : [
          ruleId === FALLBACK_PRICING_RULE_ID
            ? t("pricingRules.everythingElse")
            : rules.find((rule) => rule.id === ruleId)?.name,
          limit && t(`pricingWorkspace.tester.limits.${limit}`),
        ]
          .filter(Boolean)
          .join(" · ");

  return (
    <PricingReviewList
      heading={t(`pricingWorkspace.views.${view}`)}
      description={t(`pricingWorkspace.${view}.description`)}
      toolbar={
        (trimmedSearch || !!data?.total) && (
          <>
            <ListSearchInput
              value={search}
              onChange={(value) => {
                setSearch(value);
                setPage(1);
              }}
              placeholder={t("reports.pricing.searchPlaceholder")}
              maxLength={BUSINESS_LIST_SEARCH_MAX_LENGTH}
            />
            {isHeldView && !trimmedSearch && latestHeldAt && (
              <Button
                disabled={isPending}
                onClick={() =>
                  resolve({ decision: "approve", heldUpTo: latestHeldAt }, { onSuccess: () => setPage(1) })
                }
              >
                <IconChecks />
                {t("pricingWorkspace.held.approveAll", { count: data.total })}
              </Button>
            )}
          </>
        )
      }
      previousLabel={t(isHeldView ? "pricingWorkspace.held.currentPrice" : "pricingWorkspace.atLimit.marketPrice")}
      nextLabel={t(isHeldView ? "pricingWorkspace.updates.newPrice" : "pricingWorkspace.tester.sell")}
      changeLabel={view === "atLimit" ? t("pricingWorkspace.atLimit.difference") : undefined}
      hidesPrices={view === "noPrice"}
      detailLabel={t("reports.pricing.columns.reason")}
      actionLabel={isHeldView ? t("priceWarnings.columns.actions") : undefined}
      rows={
        data?.entries.map((entry) => ({
          ...entry,
          key: entry.scanId,
          card: { collectionGuid: entry.collectionGuid, scanId: entry.scanId },
          detail: reasonOf(entry),
          action: isHeldView && (
            <>
              <Button
                variant="ghost"
                disabled={isPending}
                aria-label={t("pricingWorkspace.held.keepCard", { name: entry.cardName })}
                onClick={() => resolve({ decision: "keep", scanIds: [entry.scanId] })}
              >
                {t("pricingWorkspace.held.keep")}
              </Button>
              <Button
                variant="outline"
                disabled={isPending}
                aria-label={t("pricingWorkspace.held.approveCard", { name: entry.cardName })}
                onClick={() => resolve({ decision: "approve", scanIds: [entry.scanId] })}
              >
                <IconCheck />
                {t("pricingWorkspace.held.approve")}
              </Button>
            </>
          ),
        })) ?? null
      }
      isError={isError}
      onRetry={() => void refetch()}
      emptyIcon={IconChecks}
      emptyTitle={trimmedSearch ? t("priceWarnings.noResults") : t(`pricingWorkspace.${view}.empty`)}
      pagination={pricingReviewPagination(data, setPage)}
    />
  );
}
