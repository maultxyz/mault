import { useInfiniteQuery, useQuery, useQueryClient } from "@tanstack/react-query";
import { router } from "expo-router";
import { INTAKE_LOT_STATUSES, bulkJobLabel, bulkJobPercent, type IntakeLotStatus } from "@magic-vault/shared";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { AppText } from "@/components/ui/app-text";
import { Button } from "@/components/ui/button";
import { Callout } from "@/components/ui/callout";
import { EmptyState } from "@/components/ui/empty-state";
import { ListGroup } from "@/components/ui/list-group";
import { ListRow } from "@/components/ui/list-row";
import { ListSkeleton } from "@/components/ui/list-skeleton";
import { Pill } from "@/components/ui/pill";
import { BusinessListSearch } from "@/features/business/components/business-list-search";
import { BusinessStatusFilter } from "@/features/business/components/business-status-filter";
import { businessAccessQueryOptions } from "@/features/business/api/business-access";
import { UnmovedBuysCallout } from "@/features/business/components/unmoved-buys-callout";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import {
  intakeLotCardsQueryOptions,
  intakeLotQueryOptions,
  intakeLotsQueryOptions,
  unmovedBuysQueryOptions,
} from "@/features/business/api/business";
import { useActiveOrgId } from "@/hooks/use-org";
import { usePricing } from "@/hooks/use-pricing";
import {
  BUSINESS_LIST_SEARCH_DEBOUNCE_MS,
  BUSINESS_LIST_SKELETON_ROWS,
  BUSINESS_STATUS_TONES,
  BUY_SOURCE_ICONS,
  INTAKE_STATUS_ICONS,
} from "@/lib/constants/business";
import { SPACING } from "@/lib/constants/theme";
import { formatListDay } from "@/lib/dates";
import type { IntakeLotRowProps, IntakeLotsViewProps } from "@/lib/interfaces/business";

function IntakeLotRow({ lot, onPress, onPressIn, isActive }: IntakeLotRowProps) {
  const { t, i18n } = useTranslation();
  const { format } = usePricing();
  const amount = lot.status === "accepted" ? lot.paidTotal : lot.sourceType === "opened" ? null : lot.cashOffer;
  return (
    <ListRow
      icon={BUY_SOURCE_ICONS[lot.sourceType]}
      title={lot.customerName}
      subtitle={t("business.intake.rowSummary", {
        count: lot.cardCount,
        date: formatListDay(lot.createdAt, i18n.language),
      })}
      right={
        <View style={{ alignItems: "flex-end", gap: SPACING.xs, flexShrink: 0 }}>
          {amount != null ? (
            <AppText weight="semibold" numberOfLines={1} style={{ fontVariant: ["tabular-nums"] }}>
              {format(amount)}
            </AppText>
          ) : null}
          {lot.bulkJob?.hasFailed ? (
            <Pill label={t("bulkJobs.stopped")} tone="destructive" icon="warning" />
          ) : lot.bulkJob ? (
            <Pill
              label={t(`bulkJobs.status.${bulkJobLabel(lot.bulkJob)}`, {
                percent: bulkJobPercent(lot.bulkJob),
              })}
              tone="info"
              icon="refresh"
            />
          ) : lot.status === "accepted" ? null : (
            <Pill
              label={t(`business.status.${lot.status}`)}
              tone={BUSINESS_STATUS_TONES[lot.status]}
              icon={INTAKE_STATUS_ICONS[lot.status]}
            />
          )}
        </View>
      }
      accessibilityHint={t("business.intake.openHint")}
      onPress={onPress}
      onPressIn={onPressIn}
      selected={isActive}
    />
  );
}

export function IntakeLotsView({ canAct, splitSelection }: IntakeLotsViewProps) {
  const { t } = useTranslation();
  const orgId = useActiveOrgId();
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebouncedValue(search.trim(), BUSINESS_LIST_SEARCH_DEBOUNCE_MS);
  const [statusFilter, setStatusFilter] = useState<IntakeLotStatus | null>(null);
  const lots = useInfiniteQuery(intakeLotsQueryOptions(orgId, true, debouncedSearch, statusFilter));
  const access = useQuery(businessAccessQueryOptions(orgId));
  const unmoved = useQuery(unmovedBuysQueryOptions(orgId, !!access.data?.canAcceptIntake && !access.data.isLocked));
  const unmovedCallout =
    unmoved.data && unmoved.data.length > 0 ? <UnmovedBuysCallout buys={unmoved.data} /> : null;
  const searchInput = (
    <View style={{ gap: SPACING.sm }}>
      <BusinessListSearch value={search} onChange={setSearch} placeholder={t("business.search.intakePlaceholder")} />
      <BusinessStatusFilter<IntakeLotStatus>
        statuses={INTAKE_LOT_STATUSES}
        value={statusFilter}
        onChange={setStatusFilter}
        labelOf={(status) => t(`business.status.${status}`)}
      />
    </View>
  );
  const prefetchIntakeLot = (guid: string) => {
    void queryClient.prefetchQuery(intakeLotQueryOptions(guid));
    void queryClient.prefetchInfiniteQuery(intakeLotCardsQueryOptions(guid));
  };
  const items = lots.data?.pages.flatMap((page) => page.items) ?? [];
  const firstLotGuid = lots.isPending ? undefined : (items[0]?.guid ?? null);
  const onFirstRecordChange = splitSelection?.onFirstRecordChange;
  useEffect(() => onFirstRecordChange?.(firstLotGuid), [onFirstRecordChange, firstLotGuid]);

  if (lots.isPending) {
    return (
      <View style={{ gap: SPACING.md }}>
        {searchInput}
        <ListSkeleton rows={BUSINESS_LIST_SKELETON_ROWS} hasSubtitle />
      </View>
    );
  }
  if (lots.isError) {
    return (
      <Callout
        tone="destructive"
        title={t("business.loadFailed")}
        action={
          <Button
            size="sm"
            variant="secondary"
            label={t("recovery.retry")}
            loading={lots.isRefetching}
            onPress={() => void lots.refetch()}
          />
        }
      />
    );
  }
  if (items.length === 0 && (debouncedSearch || statusFilter)) {
    return (
      <View style={{ gap: SPACING.md }}>
        {searchInput}
        <EmptyState
          icon="coins"
          title={t("business.search.noResultsTitle")}
          description={
            debouncedSearch
              ? t("business.search.noResultsDescription", { query: debouncedSearch })
              : t("business.filters.noMatchesDescription")
          }
        />
      </View>
    );
  }
  if (items.length === 0) {
    return (
      <View style={{ gap: SPACING.md }}>
        {unmovedCallout}
        <EmptyState
          icon="coins"
          title={t("business.intake.emptyTitle")}
          description={t("business.intake.emptyDescription")}
          action={
            canAct ? (
              <Button icon="plus" label={t("business.intake.new")} onPress={() => router.push("/business/intake-new")} />
            ) : undefined
          }
          />
      </View>
    );
  }
  return (
    <View style={{ gap: SPACING.md }}>
      {unmovedCallout}
      {searchInput}
      <ListGroup>
        {items.map((lot) => (
          <IntakeLotRow
            key={lot.guid}
            lot={lot}
            onPress={() =>
              splitSelection
                ? splitSelection.onSelect(lot.guid)
                : router.push({ pathname: "/business/intake/[guid]", params: { guid: lot.guid } })
            }
            onPressIn={() => prefetchIntakeLot(lot.guid)}
            isActive={splitSelection ? splitSelection.selectedGuid === lot.guid : undefined}
          />
        ))}
      </ListGroup>
      {lots.hasNextPage ? (
        <Button
          variant="secondary"
          label={t("business.showMore")}
          loading={lots.isFetchingNextPage}
          onPress={() => void lots.fetchNextPage()}
        />
      ) : null}
    </View>
  );
}
