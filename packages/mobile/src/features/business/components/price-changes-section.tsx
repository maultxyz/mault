import {
  CARD_PRICE_CHANGE_SOURCES,
  FALLBACK_PRICING_RULE_ID,
  MISSING_PRICE_TEXT,
  formatPriceInCurrency,
  type CardPriceChangeSource,
} from "@magic-vault/shared";
import { useInfiniteQuery, useQuery } from "@tanstack/react-query";
import { router } from "expo-router";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { Button } from "@/components/ui/button";
import { Callout } from "@/components/ui/callout";
import { EmptyState } from "@/components/ui/empty-state";
import { ListGroup } from "@/components/ui/list-group";
import { ListRow } from "@/components/ui/list-row";
import { ListSkeleton } from "@/components/ui/list-skeleton";
import { QueryErrorState } from "@/components/ui/query-error-state";
import { priceChangesQueryOptions } from "@/features/business/api/business";
import { businessAccessQueryOptions } from "@/features/business/api/business-access";
import { useAutoRepriceAlert } from "@/features/business/api/use-auto-reprice-alert";
import { BusinessListSearch } from "@/features/business/components/business-list-search";
import { BusinessStatusFilter } from "@/features/business/components/business-status-filter";
import { SettingsSection } from "@/features/settings/components/settings-section";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { useActiveOrgId } from "@/hooks/use-org";
import { formatDateTime } from "@/lib/dates";
import { BUSINESS_LIST_SEARCH_DEBOUNCE_MS, BUSINESS_LIST_SKELETON_ROWS } from "@/lib/constants/business";
import { SPACING } from "@/lib/constants/theme";
import type { PriceChangeRowProps } from "@/lib/interfaces/business";

function PriceChangeRow({ change }: PriceChangeRowProps) {
  const { t, i18n } = useTranslation();
  const priceText = (price: number | null) =>
    price == null ? MISSING_PRICE_TEXT : formatPriceInCurrency(price, change.currency);
  const printing = [
    change.setCode?.toUpperCase(),
    change.collectorNumber ? `#${change.collectorNumber}` : null,
    change.condition ? t(`cardDetail.conditions.${change.condition}`, { defaultValue: change.condition }) : null,
    change.isFoil ? t("cards.foil") : null,
  ].filter(Boolean);
  const ruleName =
    change.ruleId === FALLBACK_PRICING_RULE_ID ? t("business.pricingRules.everythingElse") : change.ruleName;
  const reason = [t(`business.priceChanges.sources.${change.source}`), ruleName].filter(Boolean).join(" · ");
  const lines = [
    printing.join(" · "),
    `${priceText(change.previousPrice)} → ${priceText(change.nextPrice)} · ${reason}`,
    `${formatDateTime(change.changedAt, i18n.language)} · ${change.userName ?? t("business.priceChanges.automatic")}`,
  ].filter(Boolean);
  const { scanId, collectionGuid } = change;
  return (
    <ListRow
      title={change.cardName}
      subtitle={lines.join("\n")}
      subtitleNumberOfLines={lines.length}
      onPress={
        scanId && collectionGuid
          ? () => router.push({ pathname: "/card/[scanId]", params: { scanId, guid: collectionGuid } })
          : undefined
      }
    />
  );
}

export function PriceChangesSection() {
  const { t } = useTranslation();
  const orgId = useActiveOrgId();
  const access = useQuery(businessAccessQueryOptions(orgId));
  const canViewPriceChanges = !!access.data && !access.data.isLocked && access.data.canViewPriceReviews;
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebouncedValue(search.trim(), BUSINESS_LIST_SEARCH_DEBOUNCE_MS);
  const [source, setSource] = useState<CardPriceChangeSource | null>(null);
  const changes = useInfiniteQuery(priceChangesQueryOptions(orgId, canViewPriceChanges, debouncedSearch, source));
  const { alert: unseenAutoReprice, markSeen: markAutoRepriceSeen } = useAutoRepriceAlert();

  useEffect(() => {
    if (unseenAutoReprice) markAutoRepriceSeen(unseenAutoReprice);
  }, [unseenAutoReprice, markAutoRepriceSeen]);

  if (access.data && !canViewPriceChanges) {
    return <Callout tone="info" title={t("business.priceChanges.noAccess")} />;
  }
  const entries = changes.data?.pages.flatMap((page) => page.entries) ?? [];
  const isFiltered = debouncedSearch !== "" || source !== null;

  const content = (() => {
    if (changes.isError && !changes.data) {
      return (
        <QueryErrorState
          title={t("business.priceChanges.loadFailed")}
          error={changes.error}
          onRetry={() => void changes.refetch()}
          isRetrying={changes.isRefetching}
        />
      );
    }
    if (!changes.data) return <ListSkeleton rows={BUSINESS_LIST_SKELETON_ROWS} leading="none" hasSubtitle subtitleLines={3} />;
    if (entries.length === 0) {
      return isFiltered ? (
        <EmptyState
          icon="search"
          title={t("business.search.noResultsTitle")}
          description={
            debouncedSearch ? t("business.search.noResultsDescription", { query: debouncedSearch }) : undefined
          }
        />
      ) : (
        <EmptyState
          icon="tag"
          title={t("business.priceChanges.empty")}
          description={t("business.priceChanges.emptyDescription")}
        />
      );
    }
    return (
      <>
        <ListGroup>
          {entries.map((change) => (
            <PriceChangeRow key={change.id} change={change} />
          ))}
        </ListGroup>
        {changes.hasNextPage ? (
          <Button
            label={t("business.priceChanges.loadMore")}
            variant="secondary"
            loading={changes.isFetchingNextPage}
            onPress={() => void changes.fetchNextPage()}
          />
        ) : null}
      </>
    );
  })();

  return (
    <SettingsSection title={t("business.priceChanges.heading")} description={t("business.priceChanges.description")}>
      <View style={{ gap: SPACING.sm }}>
        <BusinessListSearch
          value={search}
          onChange={setSearch}
          placeholder={t("business.priceChanges.searchPlaceholder")}
        />
        <BusinessStatusFilter<CardPriceChangeSource>
          statuses={CARD_PRICE_CHANGE_SOURCES}
          value={source}
          onChange={setSource}
          labelOf={(value) => t(`business.priceChanges.sources.${value}`)}
          title={t("business.priceChanges.filterSource")}
          allLabel={t("business.priceChanges.allSources")}
        />
      </View>
      {content}
    </SettingsSection>
  );
}
