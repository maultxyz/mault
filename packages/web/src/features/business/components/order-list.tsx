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
import { IconTruckDelivery } from "@tabler/icons-react";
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

  if (orders.length === 0) {
    return (
      <EmptyState
        size="compact"
        icon={IconTruckDelivery}
        title={t("orders.emptyTitle")}
        description={t("orders.emptyDescription")}
      />
    );
  }

  return (
    <>
      <div className="flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto max-md:gap-2">
        {orders.map((order) => (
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
                  <span className="min-w-0 flex-1 truncate text-sm font-medium">
                    {order.name}
                  </span>
                  {order.revenue != null && (
                    <span className="shrink-0 text-sm font-medium tabular-nums">
                      {format(order.revenue)}
                    </span>
                  )}
                  <StatusBadge status={order.status} />
                </span>
                <span className="flex w-full items-center justify-between gap-2 text-xs tabular-nums text-foreground/70">
                  <span>
                    {order.status === "open" && order.allocated > 0
                      ? [
                          t("orders.pickedOf", {
                            picked: order.picked,
                            allocated: order.allocated,
                          }),
                          order.allocated < order.quantity
                            ? t("orders.allocatedOf", {
                                allocated: order.allocated,
                                quantity: order.quantity,
                              })
                            : null,
                        ]
                          .filter(Boolean)
                          .join(" · ")
                      : t("orders.allocatedOf", {
                          allocated: order.allocated,
                          quantity: order.quantity,
                        })}
                  </span>
                  <span>{formatDay(order.createdAt)}</span>
                </span>
                {order.status === "open" && order.allocated > 0 && (
                  <Progress
                    value={order.picked}
                    max={order.allocated}
                    size="sm"
                    decorative
                    className="w-full"
                  />
                )}
                {order.status === "open" && order.assignedToUserId !== undefined && (
                  <span className="w-full truncate text-xs text-foreground/70">
                    {order.assignedToName
                      ? t("orders.assignment.rowAssignee", { name: order.assignedToName })
                      : t("orders.assignment.rowUnassigned")}
                  </span>
                )}
              </Button>
            </OrderListContextMenu>
          </div>
        ))}
      </div>
      <ListPagination pagination={pagination} compact />
    </>
  );
}
