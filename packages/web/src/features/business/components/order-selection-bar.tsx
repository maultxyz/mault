import { ConfirmDialog } from "@/components/confirm-dialog";
import { DeleteDialog } from "@/components/delete-dialog";
import { SelectionActionBar } from "@/components/selection-action-bar";
import { Button } from "@/components/ui/button";
import {
  fulfilOrder,
  orderQueryOptions,
  runOrderBulkAction,
} from "@/features/business/api/business";
import { useQueryClient } from "@tanstack/react-query";
import { useBusinessAccess, useBusinessAction } from "@/features/business/api/use-business";
import { useSellingToolsEnabled } from "@/features/business/api/use-selling-tools-enabled";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { OrderBulkAssignButton } from "@/features/business/components/order-bulk-assign-button";
import { useFeatureFlag } from "@/features/feature-flags/api/use-feature-flag";
import {
  SELECTION_ACTION_BAR_BUTTON_CLASS,
  SELECTION_ACTION_BAR_DESTRUCTIVE_BUTTON_CLASS,
} from "@/lib/constants/card-grid";
import type { OrderSelectionBarProps } from "@/lib/interfaces/business";
import { toast } from "@/lib/toast";
import { useIsMobile } from "@/hooks/use-is-mobile";
import type { OrderBulkAction } from "@magic-vault/shared";
import { packingSlipsPath, pickBatchPath } from "@/lib/constants/business";
import {
  IconBan,
  IconCircleCheck,
  IconDots,
  IconListCheck,
  IconPrinter,
  IconRoute,
  IconTrash,
} from "@tabler/icons-react";
import { useNavigate } from "react-router-dom";
import { useState } from "react";
import { useTranslation } from "react-i18next";

export function OrderSelectionBar({ checkedOrders, onClear, onOrdersDeleted, className }: OrderSelectionBarProps) {
  const { t } = useTranslation("business");
  const { access } = useBusinessAccess();
  const run = useBusinessAction();
  const navigate = useNavigate();
  const isMobile = useIsMobile();
  const hasSellingTools = useSellingToolsEnabled();
  const tracksPickAssignment = useFeatureFlag("pickAssignment");
  const [pendingAction, setPendingAction] = useState<OrderBulkAction | null>(null);
  const [confirmAction, setConfirmAction] = useState<OrderBulkAction | null>(null);
  const [completeOpen, setCompleteOpen] = useState(false);
  const [isCompleting, setIsCompleting] = useState(false);
  const queryClient = useQueryClient();
  if (checkedOrders.length === 0) return null;
  const openOrders = checkedOrders.filter((order) => order.status === "open");
  const closedOrders = checkedOrders.filter((order) => order.status !== "open");
  const printableOrders = checkedOrders.filter((order) => order.status !== "cancelled");
  const canAct = access?.canFulfilOrders ?? false;
  const canComplete = access?.canCompletePicks ?? false;
  const canCancel = access?.canCancelPicks ?? false;
  const readyOrders = openOrders.filter(
    (order) => order.allocated > 0 && order.picked >= order.allocated,
  );

  const openPackingSlips = () => {
    const path = packingSlipsPath(printableOrders.map((order) => order.guid));
    if (isMobile) void navigate(path);
    else window.open(path, "_blank");
  };

  const completeReadyOrders = async () => {
    setIsCompleting(true);
    let completed = 0;
    for (const order of readyOrders) {
      const detail = await queryClient
        .fetchQuery(orderQueryOptions(order.guid))
        .catch(() => null);
      if (!detail) continue;
      const picked = new Set(detail.lines.flatMap((line) => line.picked));
      const scanIds = detail.pullSheet
        .map((entry) => entry.scanId)
        .filter((scanId) => picked.has(scanId));
      if (scanIds.length === 0) continue;
      const result = await run(() => fulfilOrder(order.guid, { scanIds }));
      if (result) completed += 1;
    }
    setIsCompleting(false);
    setCompleteOpen(false);
    if (completed > 0) {
      toast.success(t("orders.bulk.completed", { count: completed }));
    }
    onClear();
  };

  const runBulkAction = async (action: OrderBulkAction) => {
    const targetOrders = action === "delete" ? closedOrders : openOrders;
    const orderGuids = targetOrders.map((order) => order.guid);
    setPendingAction(action);
    const result = await run(() => runOrderBulkAction({ action, orderGuids }));
    setPendingAction(null);
    setConfirmAction(null);
    if (!result?.data) return;
    toast.success(t(`orders.bulk.done.${action}`, { count: result.data.updated }));
    if (action === "delete") onOrdersDeleted(orderGuids);
    onClear();
  };

  return (
    <>
      <SelectionActionBar
        selectedCount={checkedOrders.length}
        selectionLabel={t("orders.bulk.selected", { count: checkedOrders.length })}
        onClear={onClear}
        className={className}
      >
        <Button
          variant="ghost"
          className={SELECTION_ACTION_BAR_BUTTON_CLASS}
          disabled={openOrders.length === 0}
          onClick={() => void navigate(pickBatchPath(openOrders.map((order) => order.guid)))}
        >
          <IconRoute />
          {t("orders.bulk.pickTogether", { count: openOrders.length })}
        </Button>
        <Button
          variant="ghost"
          className={SELECTION_ACTION_BAR_BUTTON_CLASS}
          disabled={!canComplete || readyOrders.length === 0 || isCompleting}
          onClick={() => setCompleteOpen(true)}
        >
          <IconCircleCheck />
          {t("orders.bulk.complete", { count: readyOrders.length })}
        </Button>
        {hasSellingTools && tracksPickAssignment && canAct && (
          <OrderBulkAssignButton openOrders={openOrders} onAssigned={onClear} />
        )}
        {isMobile && hasSellingTools && (
          <DropdownMenu>
            <DropdownMenuTrigger
              render={<Button variant="ghost" className={SELECTION_ACTION_BAR_BUTTON_CLASS} disabled={pendingAction !== null} />}
            >
              <IconDots />
              {t("orders.bulk.more")}
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" side="top">
              <DropdownMenuItem disabled={printableOrders.length === 0} onClick={openPackingSlips}>
                <IconPrinter />
                {t("orders.bulk.packingSlips", { count: printableOrders.length })}
              </DropdownMenuItem>
              {canAct && (
                <DropdownMenuItem disabled={openOrders.length === 0} onClick={() => void runBulkAction("allocate")}>
                  <IconListCheck />
                  {t("orders.bulk.allocate", { count: openOrders.length })}
                </DropdownMenuItem>
              )}
              {canCancel && (
                <>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem
                    variant="destructive"
                    disabled={openOrders.length === 0}
                    onClick={() => setConfirmAction("cancel")}
                  >
                    <IconBan />
                    {t("orders.bulk.cancel", { count: openOrders.length })}
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    variant="destructive"
                    disabled={closedOrders.length === 0}
                    onClick={() => setConfirmAction("delete")}
                  >
                    <IconTrash />
                    {t("orders.bulk.delete", { count: closedOrders.length })}
                  </DropdownMenuItem>
                </>
              )}
            </DropdownMenuContent>
          </DropdownMenu>
        )}
        {!isMobile && (
          <>
            <Button
              variant="ghost"
              className={SELECTION_ACTION_BAR_BUTTON_CLASS}
              disabled={printableOrders.length === 0}
              onClick={openPackingSlips}
            >
              <IconPrinter />
              {t("orders.bulk.packingSlips", { count: printableOrders.length })}
            </Button>
            <Button
              variant="ghost"
              className={SELECTION_ACTION_BAR_BUTTON_CLASS}
              disabled={!canAct || openOrders.length === 0 || pendingAction !== null}
              onClick={() => void runBulkAction("allocate")}
            >
              <IconListCheck />
              {t("orders.bulk.allocate", { count: openOrders.length })}
            </Button>
            <Button
              variant="ghost"
              className={SELECTION_ACTION_BAR_BUTTON_CLASS}
              disabled={!canCancel || openOrders.length === 0 || pendingAction !== null}
              onClick={() => setConfirmAction("cancel")}
            >
              <IconBan />
              {t("orders.bulk.cancel", { count: openOrders.length })}
            </Button>
            <Button
              className={SELECTION_ACTION_BAR_DESTRUCTIVE_BUTTON_CLASS}
              disabled={!canCancel || closedOrders.length === 0 || pendingAction !== null}
              onClick={() => setConfirmAction("delete")}
            >
              <IconTrash />
              {t("orders.bulk.delete", { count: closedOrders.length })}
            </Button>
          </>
        )}
      </SelectionActionBar>
      <ConfirmDialog
        open={confirmAction === "cancel"}
        onOpenChange={(open) => !open && setConfirmAction(null)}
        title={t("orders.bulk.cancelTitle", { count: openOrders.length })}
        description={t("orders.bulk.cancelDescription", { count: openOrders.length })}
        confirmLabel={t("orders.bulk.cancelConfirm", { count: openOrders.length })}
        cancelLabel={t("orders.bulk.keep")}
        destructive
        isPending={pendingAction === "cancel"}
        onConfirm={() => void runBulkAction("cancel")}
      />
      <ConfirmDialog
        open={completeOpen}
        onOpenChange={setCompleteOpen}
        title={t("orders.bulk.completeTitle", { count: readyOrders.length })}
        description={t("orders.bulk.completeDescription", { count: readyOrders.length })}
        confirmLabel={t("orders.bulk.completeConfirm", { count: readyOrders.length })}
        cancelLabel={t("actions.back")}
        isPending={isCompleting}
        onConfirm={() => void completeReadyOrders()}
      />
      <DeleteDialog
        open={confirmAction === "delete"}
        onOpenChange={(open) => !open && setConfirmAction(null)}
        title={t("orders.bulk.deleteTitle", { count: closedOrders.length })}
        description={t("orders.bulk.deleteDescription", { count: closedOrders.length })}
        onConfirm={() => void runBulkAction("delete")}
      />
    </>
  );
}
