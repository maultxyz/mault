import { Button } from "@/components/ui/button";
import { pricingAttentionQueryOptions } from "@/features/business/api/business";
import { useBusinessAccess } from "@/features/business/api/use-business";
import { useResolveHeldPrices } from "@/features/business/api/use-resolve-held-prices";
import { PricingReviewList } from "@/features/business/components/pricing-review-list";
import { pricingReviewPagination } from "@/features/business/lib/pricing-review-pagination";
import { pricingWorkspacePath } from "@/features/business/lib/pricing-workspace";
import { useIsMobile } from "@/hooks/use-is-mobile";
import type { PricingReviewAttentionProps } from "@/lib/interfaces/business";
import {
  FALLBACK_PRICING_RULE_ID,
  type PricingAttentionEntry,
} from "@magic-vault/shared";
import { IconCheck, IconChecks } from "@tabler/icons-react";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";

export function PricingReviewAttention({ view, rules }: PricingReviewAttentionProps) {
  const { t } = useTranslation("business");
  const isMobile = useIsMobile();
  const { orgId } = useBusinessAccess();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const trimmedSearch = search.trim();
  const { data, isError, refetch } = useQuery(pricingAttentionQueryOptions(orgId, view, page, trimmedSearch));
  const { mutate: resolve, isPending } = useResolveHeldPrices();
  const isHeldView = view === "held";
  const latestHeldAt = data?.latestHeldAt;

  const reasonOf = ({ ruleId, limit }: PricingAttentionEntry) => {
    if (view === "noPrice") return t("pricingWorkspace.noPrice.reason");
    const rule = rules.find((entry) => entry.id === ruleId);
    const isFallback = ruleId === FALLBACK_PRICING_RULE_ID;
    const ruleName = isFallback ? t("pricingRules.everythingElse") : rule?.name;
    const limitText = limit && t(`pricingWorkspace.tester.limits.${limit}`);
    if (isMobile || !ruleId || !ruleName) return [ruleName, limitText].filter(Boolean).join(" · ");
    return (
      <>
        <Link
          to={pricingWorkspacePath("rule", ruleId)}
          className="relative z-10 rounded-sm font-medium underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        >
          {ruleName}
        </Link>
        {limitText && ` · ${limitText}`}
      </>
    );
  };

  return (
    <PricingReviewList
      heading={t(`pricingWorkspace.views.${view}`)}
      description={t(`pricingWorkspace.${view}.description`)}
      count={data?.total}
      search={search}
      onSearch={(value) => {
        setSearch(value);
        setPage(1);
      }}
      actions={
        isHeldView &&
        !trimmedSearch &&
        latestHeldAt &&
        !!data.total && (
          <Button
            variant="outline"
            disabled={isPending}
            onClick={() =>
              resolve({ decision: "approve", heldUpTo: latestHeldAt }, { onSuccess: () => setPage(1) })
            }
          >
            <IconChecks />
            {t("pricingWorkspace.held.approveAll", { count: data.total })}
          </Button>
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
      emptyTitle={t(`pricingWorkspace.${view}.empty`)}
      pagination={pricingReviewPagination(data, setPage)}
    />
  );
}
