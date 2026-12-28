import { formatPriceInCurrency, MISSING_PRICE_TEXT, percentChange } from "@magic-vault/shared";
import { useInfiniteQuery, useQuery } from "@tanstack/react-query";
import { router } from "expo-router";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { AppText } from "@/components/ui/app-text";
import { Button } from "@/components/ui/button";
import { Callout } from "@/components/ui/callout";
import { EmptyState } from "@/components/ui/empty-state";
import { IconButton } from "@/components/ui/icon-button";
import { ListGroup } from "@/components/ui/list-group";
import { ListRow } from "@/components/ui/list-row";
import { ListSkeleton } from "@/components/ui/list-skeleton";
import { QueryErrorState } from "@/components/ui/query-error-state";
import { priceWarningsQueryOptions } from "@/features/business/api/business";
import { businessAccessQueryOptions } from "@/features/business/api/business-access";
import { useMarkPriceWarningsReviewed, usePriceWarningSummary } from "@/features/business/api/use-price-warnings";
import { BusinessListSearch } from "@/features/business/components/business-list-search";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { useActiveOrgId } from "@/hooks/use-org";
import { BUSINESS_LIST_SEARCH_DEBOUNCE_MS, BUSINESS_LIST_SKELETON_ROWS } from "@/lib/constants/business";
import { SPACING } from "@/lib/constants/theme";
import type { PriceWarningRowProps } from "@/lib/interfaces/business";

function PriceWarningRow({ warning, isReviewing, onMarkReviewed }: PriceWarningRowProps) {
  const { t, i18n } = useTranslation();
  const { scanId, collectionGuid, previousPrice, nextPrice, previousSellPrice, sellPrice } = warning;
  const priceText = (price: number | null) =>
    price == null ? MISSING_PRICE_TEXT : formatPriceInCurrency(price, warning.currency);
  const changeText = (previous: number | null, next: number | null) =>
    previous == null || previous === next ? priceText(next) : `${priceText(previous)} → ${priceText(next)}`;
  const change = previousPrice == null || nextPrice == null ? null : percentChange(nextPrice, previousPrice);
  const changePercentText =
    change === null
      ? null
      : new Intl.NumberFormat(i18n.language, { maximumFractionDigits: 0, signDisplay: "exceptZero" }).format(change);
  const printing = [
    warning.setCode?.toUpperCase(),
    warning.collectorNumber ? `#${warning.collectorNumber}` : null,
    warning.condition
      ? t(`cardDetail.conditions.${warning.condition}`, { defaultValue: warning.condition })
      : null,
    warning.isFoil ? t("cards.foil") : null,
  ].filter(Boolean);
  const lines = [
    printing.join(" · "),
    t("business.priceWarnings.marketLine", { price: changeText(previousPrice, nextPrice) }),
    warning.hasFixedSellPrice
      ? t("business.priceWarnings.sellPriceFixedLine", { price: priceText(sellPrice) })
      : t("business.priceWarnings.sellPriceLine", { price: changeText(previousSellPrice, sellPrice) }),
  ].filter(Boolean);
  return (
    <ListRow
      title={warning.cardName}
      subtitle={lines.join("\n")}
      subtitleNumberOfLines={lines.length}
      onPress={() => router.push({ pathname: "/card/[scanId]", params: { scanId, guid: collectionGuid } })}
      rightIsInteractive={onMarkReviewed !== null}
      right={
        <View style={{ flexDirection: "row", alignItems: "center", gap: SPACING.xs }}>
          {change !== null ? (
            <AppText weight="semibold" tone={change < 0 ? "destructive" : "success"}>
              {`${changePercentText}%`}
            </AppText>
          ) : null}
          {onMarkReviewed ? (
            <IconButton
              icon="check"
              accessibilityLabel={t("business.priceWarnings.markCardReviewed", { name: warning.cardName })}
              disabled={isReviewing}
              onPress={onMarkReviewed}
            />
          ) : null}
        </View>
      }
    />
  );
}

export function PriceWarningsSection() {
  const { t } = useTranslation();
  const orgId = useActiveOrgId();
  const access = useQuery(businessAccessQueryOptions(orgId));
  const canView = !!access.data && !access.data.isLocked && access.data.canViewPriceReviews;
  const canReview = canView && access.data?.canManagePricing === true;
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebouncedValue(search.trim(), BUSINESS_LIST_SEARCH_DEBOUNCE_MS);
  const warnings = useInfiniteQuery(priceWarningsQueryOptions(orgId, canView, debouncedSearch));
  const latestWarnedAt = usePriceWarningSummary()?.latestWarnedAt;
  const { mutate: markReviewed, isPending: isReviewing } = useMarkPriceWarningsReviewed();

  if (access.data && !canView) {
    return <Callout tone="info" title={t("business.priceChanges.noAccess")} />;
  }
  const entries = warnings.data?.pages.flatMap((page) => page.entries) ?? [];

  const content = (() => {
    if (warnings.isError && !warnings.data) {
      return (
        <QueryErrorState
          title={t("business.priceWarnings.loadFailed")}
          error={warnings.error}
          onRetry={() => void warnings.refetch()}
          isRetrying={warnings.isRefetching}
        />
      );
    }
    if (!warnings.data) {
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
        <EmptyState
          icon="check"
          title={t("business.priceWarnings.empty")}
          description={t("business.priceWarnings.emptyDescription")}
        />
      );
    }
    return (
      <>
        <ListGroup>
          {entries.map((warning) => (
            <PriceWarningRow
              key={warning.scanId}
              warning={warning}
              isReviewing={isReviewing}
              onMarkReviewed={canReview ? () => markReviewed({ scanIds: [warning.scanId] }) : null}
            />
          ))}
        </ListGroup>
        {warnings.hasNextPage ? (
          <Button
            label={t("business.priceChanges.loadMore")}
            variant="secondary"
            loading={warnings.isFetchingNextPage}
            onPress={() => void warnings.fetchNextPage()}
          />
        ) : null}
      </>
    );
  })();

  return (
    <>
      <AppText size="sm" tone="secondary">
        {t("business.priceWarnings.description")}
      </AppText>
      <View style={{ gap: SPACING.sm, alignItems: "stretch" }}>
        <BusinessListSearch
          value={search}
          onChange={setSearch}
          placeholder={t("business.priceChanges.searchPlaceholder")}
        />
        {canReview && latestWarnedAt ? (
          <Button
            size="sm"
            icon="checkAll"
            label={t("business.priceWarnings.markAllReviewed")}
            variant="secondary"
            style={{ alignSelf: "flex-end" }}
            loading={isReviewing}
            onPress={() => markReviewed({ warnedUpTo: latestWarnedAt })}
          />
        ) : null}
      </View>
      {content}
    </>
  );
}
