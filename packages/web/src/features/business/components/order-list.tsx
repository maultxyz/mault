import { EmptyState } from "@/components/empty-state";
import { ListPagination } from "@/components/list-pagination";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Progress } from "@/components/ui/progress";
import { usePriceSource } from "@/hooks/use-price-source";
import { SidebarListSkeleton } from "@/components/sidebar-list-skeleton";
import { OrderListContextMenu } from "@/features/business/components/order-list-context-menu";
import { StatusBadge } from "@/features/business/components/status-badge";
import { formatDay } from "@/features/business/lib/format";
import { BUSINESS_LIST_SKELETON_COUNT } from "@/lib/constants/business";
import type { OrderListProps } from "@/lib/interfaces/business";
import { modifierClickSelectHandlers } from "@/lib/modifier-click-select";
import { cn } from "@/lib/utils";
import { FULFILMENT_ORDER_READY_FILTER } from "@magic-vault/shared";
import { IconCircleCheck, IconTruckDelivery, IconUser, IconUserQuestion } from "@tabler/icons-react";
import { useShiftClick } from "@/hooks/use-shift-click";
import { useTranslation } from "react-i18next";

export function OrderList({
  orders,
  pagination,
  selectedGuid,
  isLoading,
  onSelect,
  checkedOrderGuids,
  onToggleOrderChecked,
  search = "",
  isFiltered = false,
}: OrderListProps) {
  const { t } = useTranslation("business");
  const { format } = usePriceSource();
  const { onMouseDown: onCheckboxMouseDown, consumeShift } = useShiftClick();

  if (isLoading) {
    return <SidebarListSkeleton rows={BUSINESS_LIST_SKELETON_COUNT} />;
  }

  if (orders.length === 0 && (search || isFiltered)) {
    return (
      <EmptyState
        size="compact"
        icon={IconTruckDelivery}
        title={t("search.noResultsTitle")}
        description={
          search
            ? t("search.noResultsDescription", { query: search })
            : t("filters.noMatchesDescription")
        }
      />
    );
  }

  if (orders.length === 0) return null;

  return (
    <>
      <div className="flex min-h-0 flex-1 flex-col gap-1 overflow-y-auto max-md:gap-2">
        {orders.map((order) => {
          const isOpen = order.status === "open";
          const showsProgress = isOpen && order.allocated > 0;
          const isReady = showsProgress && order.picked >= order.allocated;
          return (
          <div
            key={order.guid}
            className="flex items-center gap-1.5"
            role="presentation"
            {...modifierClickSelectHandlers(
              onToggleOrderChecked
                ? (shiftKey) => onToggleOrderChecked(order.guid, { shiftKey })
                : undefined,
            )}
          >
            {onToggleOrderChecked && (
              <span className="ml-1 flex shrink-0" role="presentation" onMouseDown={onCheckboxMouseDown}>
                <Checkbox
                  checked={checkedOrderGuids?.has(order.guid) ?? false}
                  onCheckedChange={() =>
                    onToggleOrderChecked(order.guid, { shiftKey: consumeShift() })
                  }
                  aria-label={t("orders.bulk.selectPick", { name: order.name })}
                />
              </span>
            )}
            <OrderListContextMenu order={order}>
              <Button
                variant={order.guid === selectedGuid ? "selected" : "ghost"}
                aria-current={order.guid === selectedGuid || undefined}
                className="h-auto min-w-0 flex-1 flex-col items-start justify-start gap-0.5 p-2 text-start max-md:h-auto max-md:gap-1 max-md:p-3"
                onClick={() => onSelect(order.guid)}
              >
                <span className="flex w-full items-center gap-2">
                  <span className="min-w-0 flex-1 truncate text-sm font-medium">{order.name}</span>
                  {!isOpen && <StatusBadge status={order.status} />}
                  {order.revenue != null && (
                    <span className="shrink-0 text-sm font-medium tabular-nums">
                      {format(order.revenue)}
                    </span>
                  )}
                </span>
                <span className="flex w-full items-center gap-1.5 text-xs text-foreground/70 tabular-nums">
                  {showsProgress && !isReady && (
                    <Progress
                      value={order.picked}
                      max={order.allocated}
                      size="sm"
                      decorative
                      className="w-10 shrink-0"
                    />
                  )}
                  {isReady && (
                    <IconCircleCheck aria-hidden className="size-3.5 shrink-0 text-success-foreground" />
                  )}
                  <span
                    className={cn(
                      "shrink-0",
                      isReady && "text-success-foreground",
                      !showsProgress && isOpen && "text-warning-foreground",
                    )}
                  >
                    {isReady
                      ? t(`status.${FULFILMENT_ORDER_READY_FILTER}`)
                      : showsProgress
                        ? t("orders.pickWalk.stopProgress", { picked: order.picked, total: order.allocated })
                        : isOpen
                          ? t("orders.allocatedOf", {
                              allocated: order.allocated,
                              quantity: order.quantity,
                            })
                          : t("orders.orderCardCount", { count: order.quantity })}
                  </span>
                  {showsProgress && !isReady && order.allocated < order.quantity && (
                    <span className="shrink-0 text-warning-foreground">
                      {t("orders.missingCount", { count: order.quantity - order.allocated })}
                    </span>
                  )}
                  {isOpen && order.assignedToUserId === null && (
                    <span title={t("orders.assignment.rowUnassigned")} className="flex shrink-0">
                      <IconUserQuestion aria-hidden className="size-3.5" />
                      <span className="sr-only">{t("orders.assignment.rowUnassigned")}</span>
                    </span>
                  )}
                  {isOpen && order.assignedToName && (
                    <span className="flex min-w-0 items-center gap-0.5">
                      <IconUser aria-hidden className="size-3 shrink-0" />
                      <span className="sr-only">{t("orders.assignment.assignee")}</span>
                      <span className="truncate">{order.assignedToName}</span>
                    </span>
                  )}
                  <span className="ml-auto shrink-0">{formatDay(order.createdAt)}</span>
                </span>
              </Button>
            </OrderListContextMenu>
          </div>
          );
        })}
      </div>
      <ListPagination pagination={pagination} compact />
    </>
  );
}
