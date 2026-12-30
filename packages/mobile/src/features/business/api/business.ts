import {
  BUSINESS_LIST_SEARCH_PARAM,
  type BuyPerformance,
  type InventoryMargin,
  SALES_REPORT_BUY_PARAM,
  SALES_REPORT_FROM_PARAM,
  type SalesReport,
  type UnmovedBuy,
  BUSINESS_LIST_STATUS_PARAM,
  type BusinessOverview,
  type ListedCardsPage,
  type ListedCardsQuery,
  type MarketplaceKey,
  type MarketplacePriceFile,
  type MarketplacePriceFileSent,
  type MarketplacePriceUpdates,
  type MarketplacePriceUpdateResult,
  type AutoRepriceAlertSeenInput,
  type AutoRepriceRun,
  type CardPriceChangePage,
  type PriceWarningPage,
  type PriceWarningsReviewedInput,
  type PriceWarningSummary,
  type ReviewedPriceWarnings,
  type CardPriceChangeSource,
  CARD_RESERVATION_LIST_VIEW_PARAM,
  type CardReservation,
  type CardReservationBulkRequest,
  type CardReservationBulkResult,
  type CardReservationListView,
  type CardReservationPickRequest,
  type CreatedCardReservationPick,
  type CollectedCardReservations,
  type ReleasedCardReservations,
  type FulfilmentOrder,
  type FulfilmentOrderListFilter,
  type FulfilmentOrderDetail,
  type FulfilmentOrderCreated,
  type FulfilmentOrderInput,
  type FulfilmentOrderUpdateInput,
  type IntakeAcceptInput,
  type BulkJobQueued,
  type IntakeCancelInput,
  type IntakeCreated,
  type IntakeReopenResult,
  type OrderReopenResult,
  type ReopenedCardReservations,
  type IntakeLot,
  type IntakeGoneCard,
  type IntakeGoneCardPage,
  type IntakeLotCard,
  type IntakeLotDetail,
  type IntakeLotInput,
  type IntakeLotStatus,
  type IntakeTransferInput,
  type IntakeTransferResult,
  type OrderFulfilInput,
  type OrderLineSubstitute,
  type OrderLineSubstituteInput,
  type OrderPickedBatchInput,
  type OrderAssigneeInput,
  type ActivityAction,
  type ActivityPage,
  type IntakeLotReceipt,
  type StaffReport,
  type StatsRange,
  SALES_REPORT_TO_PARAM,
  type OrderBulkActionInput,
  type OrderBulkActionResult,
  type OrderBulkAssigneeInput,
  type PickAssignee,
  FULFILMENT_ORDER_ASSIGNED_TO_ME,
  FULFILMENT_ORDER_ASSIGNEE_PARAM,
  type PagedList,
  type Result,
  type MarkedReadyToListBatch,
  type MarkReadyToListRequest,
  type ReadyToListBatch,
  type UndoReadyToListRequest,
} from "@magic-vault/shared";
import { infiniteQueryOptions, keepPreviousData, queryOptions } from "@tanstack/react-query";
import { apiDelete, apiGet, apiGetText, apiPost, apiPut, unwrap, unwrapOr } from "@/lib/api/client";
import {
  BUSINESS_RESERVATIONS_QUERY_KEY,
  BUSINESS_INTAKE_QUERY_KEY,
  BUSINESS_INVENTORY_MARGIN_QUERY_KEY,
  BUSINESS_QUERY_KEY,
  BUSINESS_SALES_QUERY_KEY,
  BUSINESS_OVERVIEW_QUERY_KEY,
  MARKETPLACE_PRICE_UPDATES_QUERY_KEY,
  AUTO_REPRICE_ALERT_QUERY_KEY,
  PRICE_CHANGES_QUERY_KEY,
  PRICE_WARNINGS_QUERY_KEY,
  BUSINESS_LIST_PAGE_SIZE,
  BUSINESS_ORDERS_QUERY_KEY,
  INTAKE_LOT_CARDS_PAGE_SIZE,
} from "@/lib/constants/business";
import { QUERY_STALE_MS } from "@/lib/constants/query";
import type { MobileCardReservationTarget, SalesReportFilter } from "@/lib/interfaces/business";
import { withQueuedBulkJob } from "@/features/bulk-jobs/lib/queued-bulk-jobs";

function nextPageOf<T>(last: PagedList<T>, pages: PagedList<T>[]): number | undefined {
  return pages.reduce((sum, page) => sum + page.items.length, 0) < last.total ? pages.length + 1 : undefined;
}

function businessListParams(page: number, search: string, status: string | null): string {
  const params = new URLSearchParams({ page: String(page), limit: String(BUSINESS_LIST_PAGE_SIZE) });
  if (search) params.set(BUSINESS_LIST_SEARCH_PARAM, search);
  if (status) params.set(BUSINESS_LIST_STATUS_PARAM, status);
  return params.toString();
}

export const intakeLotsQueryOptions = (
  orgId: string | null,
  enabled: boolean,
  search = "",
  status: IntakeLotStatus | null = null,
) =>
  infiniteQueryOptions({
    queryKey: [...BUSINESS_INTAKE_QUERY_KEY, "list", orgId, search, status] as const,
    queryFn: ({ pageParam }) =>
      unwrap(
        apiGet<Result<PagedList<IntakeLot>>>(`/api/business/intake?${businessListParams(pageParam, search, status)}`),
      ),
    initialPageParam: 1,
    getNextPageParam: nextPageOf<IntakeLot>,
    enabled: !!orgId && enabled,
    staleTime: QUERY_STALE_MS,
  });

export const marketplacePriceUpdatesQueryOptions = (orgId: string | null, isEnabled: boolean) =>
  queryOptions({
    queryKey: [...MARKETPLACE_PRICE_UPDATES_QUERY_KEY, orgId] as const,
    queryFn: () => unwrap(apiGet<Result<MarketplacePriceUpdates>>("/api/business/marketplace-price-updates")),
    enabled: !!orgId && isEnabled,
    staleTime: QUERY_STALE_MS,
  });

export function createMarketplacePriceFile(marketplace: MarketplaceKey): Promise<MarketplacePriceFile> {
  return unwrap(
    apiPost<Result<MarketplacePriceFile>>("/api/business/marketplace-price-updates/file", { marketplace }),
  );
}

export function confirmMarketplacePriceFileSent({
  marketplace,
  sentPrices,
}: MarketplacePriceFile): Promise<MarketplacePriceFileSent> {
  return unwrap(
    apiPost<Result<MarketplacePriceFileSent>>("/api/business/marketplace-price-updates/file/sent", {
      marketplace,
      sentPrices,
    }),
  );
}

export const listedCardsQueryOptions = (orgId: string | null, query: Omit<ListedCardsQuery, "page">) =>
  infiniteQueryOptions({
    queryKey: [...BUSINESS_QUERY_KEY, "listed-cards", orgId, query] as const,
    queryFn: ({ pageParam }) => {
      const params = new URLSearchParams({ sort: query.sort, page: String(pageParam) });
      if (query.search) params.set("search", query.search);
      if (query.marketplace) params.set("marketplace", query.marketplace);
      if (query.collectionGuid) params.set("collection", query.collectionGuid);
      return unwrap(apiGet<Result<ListedCardsPage>>(`/api/business/listed-cards?${params}`));
    },
    initialPageParam: 1,
    getNextPageParam: (last: ListedCardsPage) =>
      last.page * last.pageSize < last.total ? last.page + 1 : undefined,
    placeholderData: keepPreviousData,
    enabled: !!orgId,
    staleTime: QUERY_STALE_MS,
  });

export const autoRepriceAlertQueryOptions = (orgId: string | null, isEnabled: boolean) =>
  queryOptions({
    queryKey: [...AUTO_REPRICE_ALERT_QUERY_KEY, orgId] as const,
    queryFn: () => unwrap(apiGet<Result<AutoRepriceRun | null>>("/api/business/auto-reprice-alert")),
    enabled: !!orgId && isEnabled,
    staleTime: QUERY_STALE_MS,
  });

export function markAutoRepriceAlertSeen(input: AutoRepriceAlertSeenInput): Promise<null> {
  return unwrap(apiPost<Result<null>>("/api/business/auto-reprice-alert/seen", input));
}

export const priceChangesQueryOptions = (
  orgId: string | null,
  isEnabled: boolean,
  search: string,
  source: CardPriceChangeSource | null,
) =>
  infiniteQueryOptions({
    queryKey: [...PRICE_CHANGES_QUERY_KEY, orgId, search, source] as const,
    queryFn: ({ pageParam }) => {
      const params = new URLSearchParams({ page: String(pageParam) });
      if (search) params.set("search", search);
      if (source) params.set("source", source);
      return unwrap(apiGet<Result<CardPriceChangePage>>(`/api/business/price-changes?${params.toString()}`));
    },
    initialPageParam: 1,
    getNextPageParam: (last: CardPriceChangePage) =>
      last.page * last.pageSize < last.total ? last.page + 1 : undefined,
    enabled: !!orgId && isEnabled,
    staleTime: QUERY_STALE_MS,
  });

export const priceWarningSummaryQueryOptions = (orgId: string | null, isEnabled: boolean) =>
  queryOptions({
    queryKey: [...PRICE_WARNINGS_QUERY_KEY, "summary", orgId] as const,
    queryFn: () => unwrap(apiGet<Result<PriceWarningSummary>>("/api/business/price-warnings/summary")),
    enabled: !!orgId && isEnabled,
    staleTime: QUERY_STALE_MS,
  });

export const priceWarningsQueryOptions = (orgId: string | null, isEnabled: boolean, search: string) =>
  infiniteQueryOptions({
    queryKey: [...PRICE_WARNINGS_QUERY_KEY, "list", orgId, search] as const,
    queryFn: ({ pageParam }) => {
      const params = new URLSearchParams({ page: String(pageParam) });
      if (search) params.set("search", search);
      return unwrap(apiGet<Result<PriceWarningPage>>(`/api/business/price-warnings?${params.toString()}`));
    },
    initialPageParam: 1,
    getNextPageParam: (last: PriceWarningPage) =>
      last.page * last.pageSize < last.total ? last.page + 1 : undefined,
    enabled: !!orgId && isEnabled,
    staleTime: QUERY_STALE_MS,
  });

export function markPriceWarningsReviewed(input: PriceWarningsReviewedInput): Promise<ReviewedPriceWarnings> {
  return unwrap(apiPost<Result<ReviewedPriceWarnings>>("/api/business/price-warnings/reviewed", input));
}

export function updateMarketplacePrices(): Promise<MarketplacePriceUpdateResult> {
  return unwrap(apiPost<Result<MarketplacePriceUpdateResult>>("/api/business/marketplace-price-updates", {}));
}

export const businessOverviewQueryOptions = (orgId: string | null) =>
  queryOptions({
    queryKey: [...BUSINESS_OVERVIEW_QUERY_KEY, orgId] as const,
    queryFn: () => unwrap(apiGet<Result<BusinessOverview>>("/api/business/overview")),
    enabled: !!orgId,
    staleTime: QUERY_STALE_MS,
  });

export const openIntakeLotsQueryOptions = (
  orgId: string | null,
  enabled: boolean,
) =>
  queryOptions({
    queryKey: [...BUSINESS_INTAKE_QUERY_KEY, "open", orgId] as const,
    queryFn: () => unwrap(apiGet<Result<IntakeLot[]>>("/api/business/intake/open")),
    enabled: !!orgId && enabled,
    staleTime: QUERY_STALE_MS,
  });

export const unmovedBuysQueryOptions = (orgId: string | null, enabled: boolean) =>
  queryOptions({
    queryKey: [...BUSINESS_INTAKE_QUERY_KEY, "unmoved", orgId] as const,
    queryFn: () => unwrap(apiGet<Result<UnmovedBuy[]>>("/api/business/intake/unmoved")),
    enabled: !!orgId && enabled,
    staleTime: QUERY_STALE_MS,
  });

export const buyPerformanceQueryOptions = (guid: string | undefined, enabled: boolean) =>
  queryOptions({
    queryKey: [...BUSINESS_INTAKE_QUERY_KEY, "performance", guid] as const,
    queryFn: () => unwrap(apiGet<Result<BuyPerformance>>(`/api/business/intake/${guid}/performance`)),
    enabled: !!guid && enabled,
    staleTime: QUERY_STALE_MS,
  });

function salesReportParams(filter: SalesReportFilter): URLSearchParams {
  const params = new URLSearchParams();
  if (filter.fromDay) params.set(SALES_REPORT_FROM_PARAM, filter.fromDay);
  if (filter.toDay) params.set(SALES_REPORT_TO_PARAM, filter.toDay);
  if (filter.buyGuid) params.set(SALES_REPORT_BUY_PARAM, filter.buyGuid);
  if (filter.search) params.set(BUSINESS_LIST_SEARCH_PARAM, filter.search);
  return params;
}

export function fetchSalesReportCsv(filter: SalesReportFilter): Promise<string> {
  return apiGetText(`/api/business/sales/export?${salesReportParams(filter)}`);
}

export const intakeReceiptQueryOptions = (guid: string | undefined) =>
  queryOptions({
    queryKey: [...BUSINESS_INTAKE_QUERY_KEY, "receipt", guid] as const,
    queryFn: () => unwrap(apiGet<Result<IntakeLotReceipt>>(`/api/business/intake/${guid}/receipt`)),
    enabled: !!guid,
  });

export const staffReportQueryOptions = (orgId: string | null, range: StatsRange, enabled: boolean) =>
  queryOptions({
    queryKey: [...BUSINESS_QUERY_KEY, "staff", orgId, range] as const,
    queryFn: () => unwrap(apiGet<Result<StaffReport>>(`/api/business/staff?range=${range}`)),
    placeholderData: keepPreviousData,
    enabled: !!orgId && enabled,
    staleTime: QUERY_STALE_MS,
  });

export const staffActivityQueryOptions = (
  orgId: string | null,
  userId: string | null,
  action: ActivityAction | null,
  enabled: boolean,
) =>
  infiniteQueryOptions({
    queryKey: [...BUSINESS_QUERY_KEY, "activity", orgId, userId, action] as const,
    queryFn: ({ pageParam }) => {
      const params = new URLSearchParams({ page: String(pageParam) });
      if (userId) params.set("user", userId);
      if (action) params.set("action", action);
      return unwrap(apiGet<Result<ActivityPage>>(`/api/business/activity?${params}`));
    },
    initialPageParam: 1,
    getNextPageParam: (last: ActivityPage) => (last.page * last.pageSize < last.total ? last.page + 1 : undefined),
    enabled: !!orgId && enabled,
    staleTime: QUERY_STALE_MS,
  });

export const salesReportQueryOptions = (orgId: string | null, filter: SalesReportFilter) =>
  infiniteQueryOptions({
    queryKey: [...BUSINESS_SALES_QUERY_KEY, orgId, filter.fromDay, filter.toDay, filter.buyGuid, filter.search] as const,
    queryFn: ({ pageParam }) => {
      const params = salesReportParams(filter);
      params.set("page", String(pageParam));
      return unwrap(apiGet<Result<SalesReport>>(`/api/business/sales?${params}`));
    },
    initialPageParam: 1,
    getNextPageParam: (last: SalesReport) => (last.page * last.pageSize < last.total ? last.page + 1 : undefined),
    placeholderData: keepPreviousData,
    enabled: !!orgId,
    staleTime: QUERY_STALE_MS,
  });

export const inventoryMarginQueryOptions = (orgId: string | null, enabled: boolean) =>
  queryOptions({
    queryKey: [...BUSINESS_INVENTORY_MARGIN_QUERY_KEY, orgId] as const,
    queryFn: () => unwrap(apiGet<Result<InventoryMargin>>("/api/business/inventory/margin")),
    enabled: !!orgId && enabled,
    staleTime: QUERY_STALE_MS,
  });

export const intakeLotQueryOptions = (guid: string | undefined) =>
  queryOptions({
    queryKey: [...BUSINESS_INTAKE_QUERY_KEY, "lot", guid] as const,
    queryFn: () => unwrap(apiGet<Result<IntakeLotDetail>>(`/api/business/intake/${guid}`)),
    enabled: !!guid,
  });

export const intakeLotCardsQueryOptions = (guid: string | undefined) =>
  infiniteQueryOptions({
    queryKey: [...BUSINESS_INTAKE_QUERY_KEY, "lot-cards", guid] as const,
    queryFn: ({ pageParam }) =>
      unwrap(
        apiGet<Result<PagedList<IntakeLotCard>>>(
          `/api/business/intake/${guid}/cards?page=${pageParam}&limit=${INTAKE_LOT_CARDS_PAGE_SIZE}`,
        ),
      ),
    initialPageParam: 1,
    getNextPageParam: nextPageOf<IntakeLotCard>,
    enabled: !!guid,
  });

export const intakeGoneCardsQueryOptions = (guid: string) =>
  infiniteQueryOptions({
    queryKey: [...BUSINESS_INTAKE_QUERY_KEY, "gone-cards", guid] as const,
    queryFn: ({ pageParam }) =>
      unwrap(
        apiGet<Result<IntakeGoneCardPage>>(
          `/api/business/intake/${guid}/gone-cards?page=${pageParam}&limit=${INTAKE_LOT_CARDS_PAGE_SIZE}`,
        ),
      ),
    initialPageParam: 1,
    getNextPageParam: nextPageOf<IntakeGoneCard>,
  });

export function createIntakeLot(input: IntakeLotInput): Promise<IntakeCreated> {
  return unwrap(apiPost<Result<IntakeCreated>>("/api/business/intake", input));
}

export function acceptIntakeLot(guid: string, input: IntakeAcceptInput): Promise<BulkJobQueued | null> {
  return unwrapOr(
    withQueuedBulkJob(apiPost<Result<BulkJobQueued | null>>(`/api/business/intake/${guid}/accept`, input)),
    null,
  );
}

export function transferIntakeLot(
  guid: string,
  input: IntakeTransferInput,
): Promise<IntakeTransferResult & BulkJobQueued> {
  return unwrap(
    withQueuedBulkJob(
      apiPost<Result<IntakeTransferResult & BulkJobQueued>>(`/api/business/intake/${guid}/transfer`, input),
    ),
  );
}

export function cancelIntakeLot(guid: string, input: IntakeCancelInput): Promise<BulkJobQueued | null> {
  return unwrapOr(
    withQueuedBulkJob(apiPost<Result<BulkJobQueued | null>>(`/api/business/intake/${guid}/cancel`, input)),
    null,
  );
}

export function reopenIntakeLot(guid: string): Promise<IntakeReopenResult> {
  return unwrap(apiPost<Result<IntakeReopenResult>>(`/api/business/intake/${guid}/reopen`));
}

export function deleteIntakeLot(guid: string): Promise<null> {
  return unwrapOr(apiDelete<Result<null>>(`/api/business/intake/${guid}`), null);
}

export const ordersQueryOptions = (
  orgId: string | null,
  enabled: boolean,
  search = "",
  status: FulfilmentOrderListFilter | null = null,
  onlyAssignedToMe = false,
) =>
  infiniteQueryOptions({
    queryKey: [...BUSINESS_ORDERS_QUERY_KEY, "list", orgId, search, status, onlyAssignedToMe] as const,
    queryFn: ({ pageParam }) =>
      unwrap(
        apiGet<Result<PagedList<FulfilmentOrder>>>(
          `/api/business/orders?${businessListParams(pageParam, search, status)}${
            onlyAssignedToMe ? `&${FULFILMENT_ORDER_ASSIGNEE_PARAM}=${FULFILMENT_ORDER_ASSIGNED_TO_ME}` : ""
          }`,
        ),
      ),
    initialPageParam: 1,
    getNextPageParam: nextPageOf<FulfilmentOrder>,
    enabled: !!orgId && enabled,
    staleTime: QUERY_STALE_MS,
  });

export const orderQueryKey = (guid: string | undefined) => [...BUSINESS_ORDERS_QUERY_KEY, "order", guid] as const;

export const orderQueryOptions = (guid: string | undefined) =>
  queryOptions({
    queryKey: orderQueryKey(guid),
    queryFn: () => unwrap(apiGet<Result<FulfilmentOrderDetail>>(`/api/business/orders/${guid}`)),
    enabled: !!guid,
    staleTime: QUERY_STALE_MS,
  });

export const orderLineSubstitutesQueryOptions = (orderGuid: string | undefined, lineIndex: number | null) =>
  queryOptions({
    queryKey: [...BUSINESS_ORDERS_QUERY_KEY, "substitutes", orderGuid, lineIndex] as const,
    queryFn: () =>
      unwrap(apiGet<Result<OrderLineSubstitute[]>>(`/api/business/orders/${orderGuid}/lines/${lineIndex}/substitutes`)),
    enabled: !!orderGuid && lineIndex !== null,
  });

export function createOrder(input: FulfilmentOrderInput): Promise<FulfilmentOrderCreated> {
  return unwrap(apiPost<Result<FulfilmentOrderCreated>>("/api/business/orders", input));
}

export function updateOrder(guid: string, input: FulfilmentOrderUpdateInput): Promise<null> {
  return unwrapOr(apiPut<Result<null>>(`/api/business/orders/${guid}`, input), null);
}

export function reopenOrder(guid: string): Promise<OrderReopenResult> {
  return unwrap(apiPost<Result<OrderReopenResult>>(`/api/business/orders/${guid}/reopen`));
}

export function allocateOrder(guid: string): Promise<null> {
  return unwrapOr(apiPost<Result<null>>(`/api/business/orders/${guid}/allocate`), null);
}

export const pickAssigneesQueryOptions = (orgId: string | null, enabled: boolean) =>
  queryOptions({
    queryKey: [...BUSINESS_ORDERS_QUERY_KEY, "assignees", orgId] as const,
    queryFn: () => unwrap(apiGet<Result<PickAssignee[]>>("/api/business/pick-assignees")),
    enabled: !!orgId && enabled,
    staleTime: QUERY_STALE_MS,
  });

export function assignOrder(guid: string, input: OrderAssigneeInput): Promise<null> {
  return unwrapOr(apiPut<Result<null>>(`/api/business/orders/${guid}/assignee`, input), null);
}

export function assignOrders(input: OrderBulkAssigneeInput): Promise<OrderBulkActionResult> {
  return unwrap(apiPost<Result<OrderBulkActionResult>>("/api/business/orders/bulk-assignee", input));
}

export function runOrderBulkAction(input: OrderBulkActionInput): Promise<OrderBulkActionResult> {
  return unwrap(apiPost<Result<OrderBulkActionResult>>("/api/business/orders/bulk", input));
}

export function setOrdersPicked(input: OrderPickedBatchInput): Promise<null> {
  return unwrap(apiPost<Result<null>>("/api/business/orders/picked-cards", input));
}

export function substituteOrderLine(guid: string, input: OrderLineSubstituteInput): Promise<null> {
  return unwrapOr(apiPost<Result<null>>(`/api/business/orders/${guid}/substitute`, input), null);
}

export function fulfilOrder(guid: string, input: OrderFulfilInput): Promise<{ sold: number }> {
  return unwrap(apiPost<Result<{ sold: number }>>(`/api/business/orders/${guid}/fulfil`, input));
}

export function cancelOrder(guid: string): Promise<null> {
  return unwrapOr(apiPost<Result<null>>(`/api/business/orders/${guid}/cancel`), null);
}

export function deleteOrder(guid: string): Promise<null> {
  return unwrapOr(apiDelete<Result<null>>(`/api/business/orders/${guid}`), null);
}

export const cardReservationsQueryOptions = (
  orgId: string | null,
  view: CardReservationListView,
  enabled: boolean,
  search = "",
) =>
  queryOptions({
    queryKey: [...BUSINESS_RESERVATIONS_QUERY_KEY, orgId, view, search] as const,
    queryFn: () => {
      const params = new URLSearchParams({ [CARD_RESERVATION_LIST_VIEW_PARAM]: view });
      if (search) params.set(BUSINESS_LIST_SEARCH_PARAM, search);
      return unwrap(apiGet<Result<CardReservation[]>>(`/api/business/reservations?${params}`));
    },
    placeholderData: keepPreviousData,
    enabled: !!orgId && enabled,
    staleTime: QUERY_STALE_MS,
  });

function cardReservationTargetPath(target: MobileCardReservationTarget): string {
  return target.kind === "request"
    ? `/api/business/reservations/requests/${target.requestGuid}`
    : `/api/business/reservations/${target.reservationGuid}`;
}

export function collectCardReservations(target: MobileCardReservationTarget): Promise<CollectedCardReservations> {
  return unwrap(apiPost<Result<CollectedCardReservations>>(`${cardReservationTargetPath(target)}/collect`));
}

export function releaseCardReservations(target: MobileCardReservationTarget): Promise<ReleasedCardReservations> {
  return unwrap(apiPost<Result<ReleasedCardReservations>>(`${cardReservationTargetPath(target)}/release`));
}

export function reopenCardReservations(target: MobileCardReservationTarget): Promise<ReopenedCardReservations> {
  return unwrap(apiPost<Result<ReopenedCardReservations>>(`${cardReservationTargetPath(target)}/reopen`));
}

export function runCardReservationBulkAction(request: CardReservationBulkRequest): Promise<CardReservationBulkResult> {
  return unwrap(apiPost<Result<CardReservationBulkResult>>("/api/business/reservations/bulk", request));
}

export function createCardReservationPick(
  requestGuid: string,
  request: CardReservationPickRequest,
): Promise<CreatedCardReservationPick> {
  return unwrap(
    apiPost<Result<CreatedCardReservationPick>>(`/api/business/reservations/requests/${requestGuid}/pick`, request),
  );
}

export function markReadyToList(request: MarkReadyToListRequest): Promise<MarkedReadyToListBatch> {
  return unwrap(apiPost<Result<MarkedReadyToListBatch>>("/api/business/ready-to-list", request));
}

export function undoReadyToList(request: UndoReadyToListRequest): Promise<ReadyToListBatch> {
  return unwrap(apiPost<Result<ReadyToListBatch>>("/api/business/ready-to-list/undo", request));
}
