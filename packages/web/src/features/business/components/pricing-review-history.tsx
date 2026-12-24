import { ListSearchInput } from "@/components/list-search-input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { priceChangesQueryOptions } from "@/features/business/api/business";
import { useAutoRepriceAlert } from "@/features/business/api/use-auto-reprice-alert";
import { useBusinessAccess } from "@/features/business/api/use-business";
import { PricingReviewList } from "@/features/business/components/pricing-review-list";
import { formatDateTime } from "@/features/business/lib/format";
import { pricingReviewPagination } from "@/features/business/lib/pricing-review-pagination";
import { ACTIVITY_ALL_FILTER } from "@/lib/constants/business";
import {
  BUSINESS_LIST_SEARCH_MAX_LENGTH,
  CARD_PRICE_CHANGE_SOURCES,
  FALLBACK_PRICING_RULE_ID,
  type CardPriceChangeSource,
  type CardSellPriceChange,
} from "@magic-vault/shared";
import { IconHistory } from "@tabler/icons-react";
import { useQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";

export function PricingReviewHistory() {
  const { t } = useTranslation("business");
  const { orgId } = useBusinessAccess();
  const [page, setPage] = useState(1);
  const [source, setSource] = useState<CardPriceChangeSource | null>(null);
  const [search, setSearch] = useState("");
  const { alert: unseenAutoReprice, markSeen } = useAutoRepriceAlert();
  const { data, isError, refetch } = useQuery({
    ...priceChangesQueryOptions(orgId, page, source, search.trim()),
    enabled: !!orgId,
  });

  useEffect(() => {
    if (unseenAutoReprice) markSeen(unseenAutoReprice);
  }, [unseenAutoReprice, markSeen]);

  const reasonOf = (change: CardSellPriceChange) =>
    [
      t(`reports.pricing.sources.${change.source}`),
      change.ruleId === FALLBACK_PRICING_RULE_ID ? t("pricingRules.everythingElse") : change.ruleName,
    ]
      .filter(Boolean)
      .join(" · ");

  return (
    <PricingReviewList
      heading={t("pricingWorkspace.views.history")}
      description={t("reports.pricing.description")}
      toolbar={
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
          <Select
            value={source ?? ACTIVITY_ALL_FILTER}
            onValueChange={(value) => {
              setSource(CARD_PRICE_CHANGE_SOURCES.find((option) => option === value) ?? null);
              setPage(1);
            }}
          >
            <SelectTrigger className="w-52" aria-label={t("reports.pricing.filterSource")}>
              <SelectValue>
                {source ? t(`reports.pricing.sources.${source}`) : t("reports.pricing.allSources")}
              </SelectValue>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ACTIVITY_ALL_FILTER}>{t("reports.pricing.allSources")}</SelectItem>
              {CARD_PRICE_CHANGE_SOURCES.map((option) => (
                <SelectItem key={option} value={option}>
                  {t(`reports.pricing.sources.${option}`)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </>
      }
      previousLabel={t("reports.pricing.columns.oldPrice")}
      nextLabel={t("reports.pricing.columns.newPrice")}
      detailLabel={t("reports.pricing.columns.reason")}
      rows={
        data?.entries.map((change) => ({
          ...change,
          key: String(change.id),
          card:
            change.scanId && change.collectionGuid
              ? { collectionGuid: change.collectionGuid, scanId: change.scanId }
              : null,
          detail: (
            <span className="flex min-w-0 flex-col">
              <span className="truncate">{reasonOf(change)}</span>
              <span className="truncate text-xs text-foreground/70">
                {formatDateTime(change.changedAt)} · {change.userName ?? t("reports.pricing.automatic")}
              </span>
            </span>
          ),
        })) ?? null
      }
      isError={isError}
      onRetry={() => void refetch()}
      emptyIcon={IconHistory}
      emptyTitle={t("reports.pricing.empty")}
      emptyDescription={t("reports.pricing.emptyDescription")}
      pagination={pricingReviewPagination(data, setPage)}
    />
  );
}
