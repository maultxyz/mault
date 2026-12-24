import { FALLBACK_PRICING_RULE_ID, type PricingAttentionEntry } from "@magic-vault/shared";
import { useInfiniteQuery, useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Alert } from "react-native";
import { AppText } from "@/components/ui/app-text";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { ListGroup } from "@/components/ui/list-group";
import { ListSkeleton } from "@/components/ui/list-skeleton";
import { QueryErrorState } from "@/components/ui/query-error-state";
import { businessSettingsQueryOptions } from "@/features/business/api/business-access";
import { pricingAttentionQueryOptions } from "@/features/business/api/pricing-rules";
import { useResolveHeldPrices } from "@/features/business/api/use-resolve-held-prices";
import { BusinessListSearch } from "@/features/business/components/business-list-search";
import { PricingAttentionRow } from "@/features/business/components/pricing-attention-row";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { useActiveOrgId } from "@/hooks/use-org";
import { BUSINESS_LIST_SEARCH_DEBOUNCE_MS, BUSINESS_LIST_SKELETON_ROWS } from "@/lib/constants/business";
import type { PricingAttentionSectionProps } from "@/lib/interfaces/business";

export function PricingAttentionSection({ view }: PricingAttentionSectionProps) {
  const { t } = useTranslation();
  const orgId = useActiveOrgId();
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebouncedValue(search.trim(), BUSINESS_LIST_SEARCH_DEBOUNCE_MS);
  const attention = useInfiniteQuery(pricingAttentionQueryOptions(orgId, view, debouncedSearch));
  const { data: settings } = useQuery(businessSettingsQueryOptions(orgId));
  const { mutate: resolve, isPending: isResolving } = useResolveHeldPrices();
  const pages = attention.data?.pages;
  const entries = pages?.flatMap((page) => page.entries) ?? [];
  const total = pages?.[0]?.total ?? 0;
  const latestHeldAt = pages?.[0]?.latestHeldAt;
  const rules = settings?.settings.sell.rules ?? [];

  const reasonOf = ({ ruleId, limit }: PricingAttentionEntry) =>
    view === "noPrice"
      ? t("business.pricingWorkspace.noPrice.reason")
      : [
          ruleId === FALLBACK_PRICING_RULE_ID
            ? t("business.pricingRules.everythingElse")
            : rules.find((rule) => rule.id === ruleId)?.name,
          limit ? t(`business.pricingWorkspace.tester.limits.${limit}`) : null,
        ]
          .filter(Boolean)
          .join(" · ");

  const confirmApproveAll = (heldUpTo: string) =>
    Alert.alert(
      t("business.pricingReview.approveAllTitle", { count: total }),
      t("business.pricingReview.approveAllDescription"),
      [
        { text: t("common.cancel"), style: "cancel" },
        {
          text: t("business.pricingWorkspace.held.approveAll", { count: total }),
          onPress: () => resolve({ decision: "approve", heldUpTo }),
        },
      ],
    );

  const list = (() => {
    if (attention.isError && !attention.data) {
      return (
        <QueryErrorState
          error={attention.error}
          onRetry={() => void attention.refetch()}
          isRetrying={attention.isRefetching}
        />
      );
    }
    if (!attention.data) {
      return <ListSkeleton rows={BUSINESS_LIST_SKELETON_ROWS} leading="none" hasSubtitle subtitleLines={3} />;
    }
    if (entries.length === 0) {
      return debouncedSearch ? (
        <EmptyState
          icon="search"
          title={t("business.search.noResultsTitle")}
          description={t("business.search.noResultsDescription", { query: debouncedSearch })}
        />
      ) : (
        <EmptyState icon="check" title={t(`business.pricingWorkspace.${view}.empty`)} />
      );
    }
    return (
      <>
        <ListGroup>
          {entries.map((entry) => (
            <PricingAttentionRow
              key={entry.scanId}
              entry={entry}
              view={view}
              reason={reasonOf(entry)}
              isResolving={isResolving}
              onApprove={() => resolve({ decision: "approve", scanIds: [entry.scanId] })}
              onKeep={() => resolve({ decision: "keep", scanIds: [entry.scanId] })}
            />
          ))}
        </ListGroup>
        {attention.hasNextPage ? (
          <Button
            label={t("business.priceChanges.loadMore")}
            variant="secondary"
            loading={attention.isFetchingNextPage}
            onPress={() => void attention.fetchNextPage()}
          />
        ) : null}
      </>
    );
  })();

  return (
    <>
      <AppText size="sm" tone="secondary">
        {t(`business.pricingWorkspace.${view}.description`)}
      </AppText>
      {total > 0 || search ? (
        <BusinessListSearch
          value={search}
          onChange={setSearch}
          placeholder={t("business.priceChanges.searchPlaceholder")}
        />
      ) : null}
      {view === "held" && !search.trim() && !debouncedSearch && total > 1 && latestHeldAt ? (
        <Button
          label={t("business.pricingWorkspace.held.approveAll", { count: total })}
          icon="checkAll"
          loading={isResolving}
          onPress={() => confirmApproveAll(latestHeldAt)}
        />
      ) : null}
      {list}
    </>
  );
}
