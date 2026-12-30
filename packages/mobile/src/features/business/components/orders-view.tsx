import { useInfiniteQuery, useQuery, useQueryClient } from "@tanstack/react-query";
import { router } from "expo-router";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Alert, View } from "react-native";
import {
  FULFILMENT_ORDER_LIST_FILTERS,
  FULFILMENT_ORDER_STATUSES,
  ORDER_PICK_LINK_MAX_ORDERS,
  isOrderClaimableForBatch,
  pickAssignmentState,
  type FulfilmentOrder,
  type FulfilmentOrderListFilter,
} from "@magic-vault/shared";
import { Button } from "@/components/ui/button";
import { Callout } from "@/components/ui/callout";
import { EmptyState } from "@/components/ui/empty-state";
import { ListGroup } from "@/components/ui/list-group";
import { ListSkeleton } from "@/components/ui/list-skeleton";
import { SectionHeader } from "@/components/ui/section-header";
import { SectionHeaderSkeleton } from "@/components/ui/section-header-skeleton";
import { billingQueryOptions } from "@/features/org/api/billing";
import { useSession } from "@/lib/auth/session";
import { BusinessListSearch } from "@/features/business/components/business-list-search";
import { BusinessStatusFilter } from "@/features/business/components/business-status-filter";
import { useManapoolActions } from "@/features/integrations/api/use-manapool-actions";
import { ResumePickBatch } from "@/features/business/components/resume-pick-batch";
import { useMobileCatchUpEnabled } from "@/features/org/api/use-mobile-catch-up-enabled";
import { OrderRow } from "@/features/business/components/order-row";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { cancelOrder, orderQueryOptions, ordersQueryOptions } from "@/features/business/api/business";
import { businessAccessQueryOptions } from "@/features/business/api/business-access";
import { useBusinessAction } from "@/features/business/api/use-business-action";
import { useActiveOrgId } from "@/hooks/use-org";
import {
  BUSINESS_LIST_SEARCH_DEBOUNCE_MS,
  BUSINESS_LIST_SKELETON_ROWS,
  PICK_WALK_ORDERS_SEPARATOR,
} from "@/lib/constants/business";
import { SPACING } from "@/lib/constants/theme";
import type { OrdersViewProps } from "@/lib/interfaces/business";

export function OrdersView({ canAct, initialFilter = null, selection, splitSelection }: OrdersViewProps) {
  const { t } = useTranslation();
  const orgId = useActiveOrgId();
  const queryClient = useQueryClient();
  const manapool = useManapoolActions();
  const manapoolImportButton = manapool.canImportOrders ? (
    <Button
      icon="download"
      variant="secondary"
      label={manapool.importOrders.isPending ? t("settings.manapool.importingOrders") : t("settings.manapool.importOrders")}
      loading={manapool.importOrders.isPending}
      onPress={() => manapool.importOrders.mutate()}
    />
  ) : null;
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebouncedValue(search.trim(), BUSINESS_LIST_SEARCH_DEBOUNCE_MS);
  const [statusFilter, setStatusFilter] = useState<FulfilmentOrderListFilter | null>(initialFilter);
  const isCatchUpEnabled = useMobileCatchUpEnabled();
  const [onlyAssignedToMe, setOnlyAssignedToMe] = useState(false);
  const { user } = useSession();
  const billing = useQuery(billingQueryOptions(orgId));
  const access = useQuery(businessAccessQueryOptions(orgId));
  const tracksPickAssignment = billing.data?.featureFlags?.pickAssignment === true;
  const showsOnlyMine = tracksPickAssignment && onlyAssignedToMe;
  const orders = useInfiniteQuery(ordersQueryOptions(orgId, true, debouncedSearch, statusFilter, showsOnlyMine));
  const searchInput = (
    <View style={{ gap: SPACING.sm }}>
      <BusinessListSearch value={search} onChange={setSearch} placeholder={t("business.search.picksPlaceholder")} />
      <BusinessStatusFilter<FulfilmentOrderListFilter>
        statuses={isCatchUpEnabled ? FULFILMENT_ORDER_LIST_FILTERS : FULFILMENT_ORDER_STATUSES}
        value={statusFilter}
        onChange={setStatusFilter}
        labelOf={(status) => t(`business.status.${status}`)}
        extraFilters={
          tracksPickAssignment
            ? [
                {
                  key: "assignedToMe",
                  label: t("business.picks.assignment.onlyMine"),
                  isSelected: onlyAssignedToMe,
                  onToggle: () => setOnlyAssignedToMe((current) => !current),
                },
              ]
            : []
        }
      />
    </View>
  );
  const prefetchOrder = (guid: string) => void queryClient.prefetchQuery(orderQueryOptions(guid));
  const items = orders.data?.pages.flatMap((page) => page.items) ?? [];
  const openOrders = items.filter((order) => order.status === "open");
  const closedOrders = items.filter((order) => order.status !== "open");
  const firstOrderGuid = orders.isPending ? undefined : ((openOrders[0] ?? closedOrders[0])?.guid ?? null);
  const onFirstRecordChange = splitSelection?.onFirstRecordChange;
  useEffect(() => onFirstRecordChange?.(firstOrderGuid), [onFirstRecordChange, firstOrderGuid]);
  const openOrderPage = (guid: string) =>
    splitSelection
      ? splitSelection.onSelect(guid)
      : router.push({ pathname: "/business/order/[guid]", params: { guid } });
  const isSelecting = selection?.isSelecting === true;
  const selectedGuids = new Set(selection?.orders.map((order) => order.guid));
  const rowPropsFor = (order: FulfilmentOrder) => ({
    order,
    onPress: () => (isSelecting ? selection.toggle(order) : openOrderPage(order.guid)),
    onPressIn: () => prefetchOrder(order.guid),
    onStartSelecting: selection && !isSelecting ? () => selection.start(order) : undefined,
    isSelected: isSelecting ? selectedGuids.has(order.guid) : undefined,
    isActive: splitSelection && !isSelecting ? splitSelection.selectedGuid === order.guid : undefined,
  });
  const { run: runAction } = useBusinessAction();
  const isManager = access.data?.canAssignPicks ?? false;
  const canCancel = (order: FulfilmentOrder) =>
    !!access.data?.canCancelPicks && order.status === "open" && (isManager || pickAssignmentState(order, user?.id ?? null) !== "someoneElse");
  const confirmCancel = (order: FulfilmentOrder) =>
    Alert.alert(t("business.order.cancelTitle"), t("business.order.cancelDescription"), [
      { text: t("business.back"), style: "cancel" },
      {
        text: t("business.order.cancelConfirm"),
        style: "destructive",
        onPress: () => void runAction(() => cancelOrder(order.guid), t("business.order.cancelled")),
      },
    ]);
  const pickableOrderGuids = openOrders
    .filter((order) => order.allocated > 0 && isOrderClaimableForBatch(order, user?.id ?? null))
    .slice(0, ORDER_PICK_LINK_MAX_ORDERS)
    .map((order) => order.guid);

  if (orders.isPending) {
    return (
      <View style={{ gap: SPACING.lg }}>
        {searchInput}
        <View style={{ gap: SPACING.sm }}>
          <SectionHeaderSkeleton />
          <ListSkeleton rows={BUSINESS_LIST_SKELETON_ROWS} hasSubtitle subtitleLines={2} />
        </View>
      </View>
    );
  }
  if (orders.isError) {
    return (
      <Callout
        tone="destructive"
        title={t("business.loadFailed")}
        action={
          <Button
            size="sm"
            variant="secondary"
            label={t("recovery.retry")}
            loading={orders.isRefetching}
            onPress={() => void orders.refetch()}
          />
        }
      />
    );
  }
  if (items.length === 0 && (debouncedSearch || statusFilter || showsOnlyMine)) {
    return (
      <View style={{ gap: SPACING.lg }}>
        {searchInput}
        <EmptyState
          icon="checkAll"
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
      <View style={{ gap: SPACING.lg }}>
        {manapoolImportButton}
          <EmptyState
          icon="checkAll"
          title={t("business.picks.emptyTitle")}
          description={t(selection ? "business.picks.emptyDescriptionWithImport" : "business.picks.emptyDescription")}
          action={
            canAct ? <Button icon="plus" label={t("business.picks.new")} onPress={() => router.push("/business/pick-new")} /> : undefined
          }
        />
      </View>
    );
  }
  return (
    <View style={{ gap: SPACING.lg }}>
      {searchInput}
      {canAct && isCatchUpEnabled && !isSelecting ? <ResumePickBatch /> : null}
      {isSelecting ? null : manapoolImportButton}
      {openOrders.length > 0 ? (
        <View style={{ gap: SPACING.sm }}>
          <SectionHeader
            title={t("business.picks.openSection")}
            action={
              canAct && !isSelecting && pickableOrderGuids.length > 1 ? (
                <Button
                  size="sm"
                  icon="checkAll"
                  label={t("business.picks.pickTogether", { count: pickableOrderGuids.length })}
                  onPress={() =>
                    router.push({
                      pathname: "/business/pick",
                      params: { orders: pickableOrderGuids.join(PICK_WALK_ORDERS_SEPARATOR) },
                    })
                  }
                />
              ) : undefined
            }
          />
          <ListGroup>
            {openOrders.map((order) => (
              <OrderRow
                key={order.guid}
                {...rowPropsFor(order)}
                onCancel={!isSelecting && canCancel(order) ? () => confirmCancel(order) : undefined}
              />
            ))}
          </ListGroup>
        </View>
      ) : null}
      {closedOrders.length > 0 ? (
        <View style={{ gap: SPACING.sm }}>
          <SectionHeader title={t("business.picks.closedSection")} />
          <ListGroup>
            {closedOrders.map((order) => (
              <OrderRow key={order.guid} {...rowPropsFor(order)} />
            ))}
          </ListGroup>
        </View>
      ) : null}
      {orders.hasNextPage ? (
        <Button
          variant="secondary"
          label={t("business.showMore")}
          loading={orders.isFetchingNextPage}
          onPress={() => void orders.fetchNextPage()}
        />
      ) : null}
    </View>
  );
}
