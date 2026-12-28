import { BusinessMobileSectionTabs } from "@/features/business/components/business-mobile-section-tabs";
import { BusinessPageHeader } from "@/features/business/components/business-page-header";
import { BusinessSplitView } from "@/features/business/components/business-split-view";
import { OrderDetailSkeleton } from "@/features/business/components/order-detail-skeleton";
import { ManapoolOrderImportButton } from "@/features/integrations/components/manapool-order-import-button";
import { EmptyState } from "@/components/empty-state";
import { LoadErrorCallout } from "@/components/load-error-callout";
import { MobilePageHeader } from "@/components/mobile-page-header";
import { Button } from "@/components/ui/button";
import { ordersQueryOptions } from "@/features/business/api/business";
import { useBusinessAccess } from "@/features/business/api/use-business";
import { BusinessTour } from "@/features/business/components/business-tour";
import { BusinessUpgradeCallout } from "@/features/business/components/business-upgrade-callout";
import { BUSINESS_PICKS_TOUR } from "@/features/business/lib/business-tours";
import { OrderDetail } from "@/features/business/components/order-detail";
import { OrderList } from "@/features/business/components/order-list";
import { OrderSelectionBar } from "@/features/business/components/order-selection-bar";
import { MobileFilterChip } from "@/features/business/components/mobile-filter-chip";
import { useSellingToolsEnabled } from "@/features/business/api/use-selling-tools-enabled";
import { useAuthSession } from "@/lib/auth";
import { AssignedToMeToggle } from "@/features/business/components/assigned-to-me-toggle";
import { useFeatureFlag } from "@/features/feature-flags/api/use-feature-flag";
import {
  clearActivePickBatch,
  readActivePickBatch,
} from "@/features/business/lib/active-pick-batch";
import { toast } from "@/lib/toast";
import { useHotkeys } from "@/hooks/use-hotkeys";
import {
  BUSINESS_LIST_SEARCH_MAX_LENGTH,
  BUSINESS_LIST_STATUS_PARAM,
  FULFILMENT_ORDER_ASSIGNED_TO_ME,
  FULFILMENT_ORDER_LIST_FILTERS,
  type FulfilmentOrderListFilter,
  type FulfilmentOrder,
} from "@magic-vault/shared";
import { BusinessStatusFilter } from "@/features/business/components/business-status-filter";
import { useRef, useState } from "react";
import type { SelectToggleOptions } from "@/lib/interfaces/cards";
import {
  ORDER_PARAM,
  PICK_IMPORT_PATH,
  pickBatchPath,
} from "@/lib/constants/business";
import { isOrderClaimableForBatch, ORDER_PICK_LINK_MAX_ORDERS } from "@magic-vault/shared";
import { ListSearchInput } from "@/components/list-search-input";
import {
  MOBILE_CIRCLE_BUTTON_CLASS,
  MOBILE_NAV_SCROLL_PADDING_CLASS,
} from "@/lib/constants/nav";
import { useIsMobile } from "@/hooks/use-is-mobile";
import { cn } from "@/lib/utils";
import {
  IconFileImport,
  IconListCheck,
  IconPlayerStop,
  IconTruckDelivery,
} from "@tabler/icons-react";
import { useServerPagedList } from "@/hooks/use-server-paged-list";
import { useTranslation } from "react-i18next";
import { Link, useNavigate, useSearchParams } from "react-router-dom";

export function OrdersWorkspace() {
  const { t } = useTranslation("business");
  const isMobile = useIsMobile();
  const { orgId, access } = useBusinessAccess();
  const [searchParams, setSearchParams] = useSearchParams();
  const selectedParam = searchParams.get(ORDER_PARAM);
  const [listSearch, setListSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<FulfilmentOrderListFilter | null>(
    () =>
      FULFILMENT_ORDER_LIST_FILTERS.find(
        (filter) => filter === searchParams.get(BUSINESS_LIST_STATUS_PARAM),
      ) ?? null,
  );
  const debouncedListSearch = listSearch.trim();
  const tracksPickAssignment = useFeatureFlag("pickAssignment");
  const [onlyAssignedToMe, setOnlyAssignedToMe] = useState(false);
  const showsOnlyMine = tracksPickAssignment && onlyAssignedToMe;
  const {
    items: orders,
    pagination,
    isLoading,
    isError,
    refetch,
  } = useServerPagedList(
    (request) => ordersQueryOptions(orgId, request, showsOnlyMine),
    selectedParam,
    debouncedListSearch,
    statusFilter ?? "",
    showsOnlyMine ? FULFILMENT_ORDER_ASSIGNED_TO_ME : "",
  );
  const isFiltered = statusFilter !== null || showsOnlyMine;
  const hasNoPicks =
    !isLoading && !isError && orders.length === 0 && !debouncedListSearch && !isFiltered;
  const canCreatePick = !access?.isLocked && !!access?.canFulfilOrders;
  const { data: session } = useAuthSession();
  const hasSellingTools = useSellingToolsEnabled();
  const pickableOrderGuids = orders
    .filter((order) => order.allocated > 0 && isOrderClaimableForBatch(order, session?.user?.id ?? null))
    .slice(0, ORDER_PICK_LINK_MAX_ORDERS)
    .map((order) => order.guid);
  const toolbar = (
    <div className="flex flex-wrap items-center gap-1.5 max-md:flex-col max-md:flex-nowrap max-md:items-stretch max-md:gap-3">
      <div className="min-w-26 flex-1">
        <ListSearchInput
          value={listSearch}
          onChange={setListSearch}
          placeholder={t("search.picksPlaceholder")}
          maxLength={BUSINESS_LIST_SEARCH_MAX_LENGTH}
        />
      </div>
      <BusinessStatusFilter<FulfilmentOrderListFilter>
        statuses={FULFILMENT_ORDER_LIST_FILTERS}
        value={statusFilter}
        onChange={setStatusFilter}
        labelOf={(status) => t(`status.${status}`)}
        leadingChips={
          tracksPickAssignment && (
            <MobileFilterChip
              label={t("orders.assignment.onlyMine")}
              isSelected={onlyAssignedToMe}
              onToggle={() => setOnlyAssignedToMe(!onlyAssignedToMe)}
            />
          )
        }
      />
      {tracksPickAssignment && !isMobile && (
        <AssignedToMeToggle checked={onlyAssignedToMe} onCheckedChange={setOnlyAssignedToMe} />
      )}
    </div>
  );
  const emptyState = (
    <EmptyState
      icon={IconTruckDelivery}
      title={t("orders.emptyTitle")}
      description={t("orders.emptyDescription")}
      action={
        canCreatePick && (
          <Button variant="outline" nativeButton={false} render={<Link to={PICK_IMPORT_PATH} />}>
            <IconFileImport />
            {t("orders.importButton")}
          </Button>
        )
      }
    />
  );
  const selectedGuid = isMobile
    ? (selectedParam ?? undefined)
    : (selectedParam ?? orders[0]?.guid);
  const [checkedOrders, setCheckedOrders] = useState<ReadonlyMap<string, FulfilmentOrder>>(
    new Map(),
  );
  const [activeBatchGuids, setActiveBatchGuids] = useState<string[]>(() => readActivePickBatch());
  const navigate = useNavigate();
  const clearCheckedOrders = () => setCheckedOrders(new Map());
  useHotkeys({ clearSelection: checkedOrders.size > 0 ? clearCheckedOrders : undefined });
  const checkAnchorGuidRef = useRef<string | null>(null);
  const toggleOrderChecked = (orderGuid: string, { shiftKey }: SelectToggleOptions) => {
    const index = orders.findIndex((candidate) => candidate.guid === orderGuid);
    if (index === -1) return;
    const anchorIndex = orders.findIndex(
      (candidate) => candidate.guid === checkAnchorGuidRef.current,
    );
    checkAnchorGuidRef.current = orderGuid;
    const rangeOrders =
      shiftKey && anchorIndex !== -1 && anchorIndex !== index
        ? orders.slice(Math.min(anchorIndex, index), Math.max(anchorIndex, index) + 1)
        : [orders[index]];
    setCheckedOrders((previous) => {
      const shouldCheck = !previous.has(orderGuid);
      const next = new Map(previous);
      for (const order of rangeOrders) {
        if (shouldCheck) next.set(order.guid, order);
        else next.delete(order.guid);
      }
      return next;
    });
  };
  const checkedOrderGuids = new Set(checkedOrders.keys());
  const showsPickTogether =
    hasSellingTools && canCreatePick && checkedOrders.size === 0 && pickableOrderGuids.length > 1;

  const select = (guid: string | null) =>
    setSearchParams(guid ? { [ORDER_PARAM]: guid } : {}, { replace: true });

  const stopActiveBatch = () => {
    clearActivePickBatch();
    setActiveBatchGuids([]);
    toast.success(t("orders.batch.stopped"));
  };

  const resumeBatch = activeBatchGuids.length > 0 && (
    <div className="flex gap-1.5">
      <Button
        variant="outline-selected"
        className="min-w-0 flex-1"
        onClick={() => navigate(pickBatchPath(activeBatchGuids))}
      >
        <IconListCheck />
        {t("orders.batch.resume", { count: activeBatchGuids.length })}
      </Button>
      <Button
        variant="outline"
        size="icon"
        aria-label={t("orders.batch.stop")}
        title={t("orders.batch.stop")}
        onClick={stopActiveBatch}
      >
        <IconPlayerStop />
      </Button>
    </div>
  );

  const selectionBar = (className?: string) => (
    <OrderSelectionBar
      className={className}
      checkedOrders={[...checkedOrders.values()]}
      onClear={clearCheckedOrders}
      onOrdersDeleted={(orderGuids) => {
        if (selectedParam && orderGuids.includes(selectedParam)) select(null);
      }}
    />
  );

  if (isMobile) {
    if (selectedGuid) {
      return (
        <div className="relative flex min-h-0 flex-1 flex-col">
          <MobilePageHeader
            title={t("views.picks")}
            onBack={() => select(null)}
            actions={
              <BusinessTour tour={BUSINESS_PICKS_TOUR} className={MOBILE_CIRCLE_BUTTON_CLASS} />
            }
          />
          <div
            className={cn(
              "min-h-0 flex-1 overflow-y-auto p-4",
              MOBILE_NAV_SCROLL_PADDING_CLASS,
            )}
          >
            <div className="flex flex-col gap-4">
              {access?.isLocked && <BusinessUpgradeCallout />}
              <OrderDetail
                key={selectedGuid}
                guid={selectedGuid}
                onDeleted={() => select(null)}
              />
            </div>
          </div>
        </div>
      );
    }
    return (
      <div className="relative flex min-h-0 flex-1 flex-col">
        <MobilePageHeader
          title={t("views.picks")}
          actions={
            <>
              <BusinessTour tour={BUSINESS_PICKS_TOUR} className={MOBILE_CIRCLE_BUTTON_CLASS} />
              <ManapoolOrderImportButton isCompact buttonClassName={MOBILE_CIRCLE_BUTTON_CLASS} />
              <Button
                variant="ghost"
                className={MOBILE_CIRCLE_BUTTON_CLASS}
                aria-label={t("orders.importButton")}
                data-tour="picks-import"
                disabled={!canCreatePick}
                render={<Link to={PICK_IMPORT_PATH} />}
                nativeButton={false}
              >
                <IconFileImport />
              </Button>
            </>
          }
        >
          <BusinessMobileSectionTabs view="picks" />
        </MobilePageHeader>
        <div
          className={cn(
            "flex min-h-0 flex-1 flex-col",
            MOBILE_NAV_SCROLL_PADDING_CLASS,
          )}
        >
          <div className="flex min-h-0 flex-1 flex-col gap-4 p-4">
            {resumeBatch}
            {access?.isLocked && <BusinessUpgradeCallout />}
            <div data-tour="picks-list" className="flex min-h-0 flex-1 flex-col gap-4">
              {!hasNoPicks && toolbar}
              {showsPickTogether && (
                <Button
                  variant="secondary"
                  className="self-end"
                  onClick={() => navigate(pickBatchPath(pickableOrderGuids))}
                >
                  <IconListCheck />
                  {t("orders.bulk.pickTogether", { count: pickableOrderGuids.length })}
                </Button>
              )}
              <OrderList
                orders={orders}
                pagination={pagination}
                selectedGuid={selectedGuid}
                isLoading={isLoading}
                onSelect={select}
                checkedOrderGuids={checkedOrderGuids}
                onToggleOrderChecked={toggleOrderChecked}
                search={debouncedListSearch}
                isFiltered={isFiltered}
              />
              {hasNoPicks && emptyState}
              {isError && (
                <LoadErrorCallout message={t("errors.loadFailed")} onRetry={refetch} />
              )}
            </div>
            {selectionBar()}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-1 min-h-0 flex-col overflow-hidden">
      <BusinessPageHeader
        view="picks"
        description={t("orders.description")}
        actions={
          <>
            <BusinessTour tour={BUSINESS_PICKS_TOUR} />
            <ManapoolOrderImportButton isCompact={false} />
            <Button
              data-tour="picks-import"
              disabled={!canCreatePick}
              render={<Link to={PICK_IMPORT_PATH} />}
              nativeButton={false}
            >
              <IconFileImport />
              {t("orders.importButton")}
            </Button>
          </>
        }
      />
      <BusinessSplitView
        list={
          <>
            {resumeBatch}
            <div data-tour="picks-list" className="flex min-h-0 flex-1 flex-col gap-2">
              {toolbar}
              <OrderList
                orders={orders}
                pagination={pagination}
                selectedGuid={selectedGuid}
                isLoading={isLoading}
                onSelect={select}
                checkedOrderGuids={checkedOrderGuids}
                onToggleOrderChecked={toggleOrderChecked}
                search={debouncedListSearch}
                isFiltered={isFiltered}
              />
            </div>
          </>
        }
      >
        {access?.isLocked && <BusinessUpgradeCallout />}
        {selectedGuid ? (
          <OrderDetail
            key={selectedGuid}
            guid={selectedGuid}
            onDeleted={() => select(null)}
          />
        ) : isLoading ? (
          <OrderDetailSkeleton />
        ) : isError ? (
          <LoadErrorCallout message={t("errors.loadFailed")} onRetry={refetch} />
        ) : hasNoPicks ? (
          emptyState
        ) : null}
        {selectionBar("mt-auto mb-0")}
      </BusinessSplitView>
    </div>
  );
}
