import { useInfiniteQuery, useQuery, useQueryClient } from "@tanstack/react-query";
import { router } from "expo-router";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { View } from "react-native";
import {
  FULFILMENT_ORDER_STATUSES,
  ORDER_PICK_LINK_MAX_ORDERS,
  isOrderClaimableForBatch,
  type FulfilmentOrderStatus,
} from "@magic-vault/shared";
import { Button } from "@/components/ui/button";
import { Callout } from "@/components/ui/callout";
import { EmptyState } from "@/components/ui/empty-state";
import { ListGroup } from "@/components/ui/list-group";
import { ListSkeleton } from "@/components/ui/list-skeleton";
import { SectionHeader } from "@/components/ui/section-header";
import { SectionHeaderSkeleton } from "@/components/ui/section-header-skeleton";
import { SwitchRow } from "@/components/ui/switch-row";
import { billingQueryOptions } from "@/features/org/api/billing";
import { useSession } from "@/lib/auth/session";
import { BusinessListSearch } from "@/features/business/components/business-list-search";
import { BusinessStatusFilter } from "@/features/business/components/business-status-filter";
import { useManapoolActions } from "@/features/integrations/api/use-manapool-actions";
import { OrderRow } from "@/features/business/components/order-row";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { orderQueryOptions, ordersQueryOptions } from "@/features/business/api/business";
import { useActiveOrgId } from "@/hooks/use-org";
import {
  BUSINESS_LIST_SEARCH_DEBOUNCE_MS,
  BUSINESS_LIST_SKELETON_ROWS,
  PICK_WALK_ORDERS_SEPARATOR,
} from "@/lib/constants/business";
import { SPACING } from "@/lib/constants/theme";
import type { BusinessListViewProps } from "@/lib/interfaces/business";

export function OrdersView({ canAct }: BusinessListViewProps) {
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
  const [statusFilter, setStatusFilter] = useState<FulfilmentOrderStatus | null>(null);
  const [onlyAssignedToMe, setOnlyAssignedToMe] = useState(false);
  const { user } = useSession();
  const billing = useQuery(billingQueryOptions(orgId));
  const tracksPickAssignment = billing.data?.featureFlags?.pickAssignment === true;
  const showsOnlyMine = tracksPickAssignment && onlyAssignedToMe;
  const orders = useInfiniteQuery(ordersQueryOptions(orgId, true, debouncedSearch, statusFilter, showsOnlyMine));
  const searchInput = (
    <View style={{ gap: SPACING.sm }}>
      <BusinessListSearch value={search} onChange={setSearch} placeholder={t("business.search.picksPlaceholder")} />
      <BusinessStatusFilter<FulfilmentOrderStatus>
        statuses={FULFILMENT_ORDER_STATUSES}
        value={statusFilter}
        onChange={setStatusFilter}
        labelOf={(status) => t(`business.status.${status}`)}
      />
      {tracksPickAssignment ? (
        <ListGroup>
          <SwitchRow
            isListGroupRow
            title={t("business.picks.assignment.onlyMine")}
            value={onlyAssignedToMe}
            onValueChange={setOnlyAssignedToMe}
          />
        </ListGroup>
      ) : null}
    </View>
  );
  const prefetchOrder = (guid: string) => void queryClient.prefetchQuery(orderQueryOptions(guid));
  const items = orders.data?.pages.flatMap((page) => page.items) ?? [];
  const openOrders = items.filter((order) => order.status === "open");
  const closedOrders = items.filter((order) => order.status !== "open");
  const openOrderPage = (guid: string) => router.push({ pathname: "/business/order/[guid]", params: { guid } });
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
          description={t("business.picks.emptyDescription")}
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
      {manapoolImportButton}
      {canAct && pickableOrderGuids.length > 1 ? (
        <Button
          icon="checkAll"
          label={t("business.picks.pickAllOpen", { count: pickableOrderGuids.length })}
          onPress={() =>
            router.push({ pathname: "/business/pick", params: { orders: pickableOrderGuids.join(PICK_WALK_ORDERS_SEPARATOR) } })
          }
        />
      ) : null}
      {openOrders.length > 0 ? (
        <View style={{ gap: SPACING.sm }}>
          <SectionHeader title={t("business.picks.openSection")} />
          <ListGroup>
            {openOrders.map((order) => (
              <OrderRow
                key={order.guid}
                order={order}
                onPress={() => openOrderPage(order.guid)}
                onPressIn={() => prefetchOrder(order.guid)}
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
              <OrderRow
                key={order.guid}
                order={order}
                onPress={() => openOrderPage(order.guid)}
                onPressIn={() => prefetchOrder(order.guid)}
              />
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
