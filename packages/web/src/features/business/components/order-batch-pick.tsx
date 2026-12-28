import { Callout } from "@/components/callout";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { EmptyState } from "@/components/empty-state";
import { SkeletonStatus } from "@/components/skeleton-status";
import { PickWalkSkeleton } from "@/features/business/components/pick-walk-skeleton";
import { LoadErrorCallout } from "@/components/load-error-callout";
import { MobilePageHeader } from "@/components/mobile-page-header";
import { PageHeader } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useFeatureFlag } from "@/features/feature-flags/api/use-feature-flag";
import { fulfilOrder, orderQueryOptions } from "@/features/business/api/business";
import {
  useBusinessAccess,
  useBusinessAction,
} from "@/features/business/api/use-business";
import { useOrderPickProgress } from "@/features/business/api/use-order-pick-progress";
import { OrderPhonePickDialog } from "@/features/business/components/order-phone-pick-dialog";
import { PickReservationPrompt } from "@/features/business/components/pick-reservation-prompt";
import { PickSortPresetDialog } from "@/features/business/components/pick-sort-preset-dialog";
import { PickWalkWorkspace } from "@/features/business/components/pick-walk-workspace";
import {
  clearActivePickBatch,
  writeActivePickBatch,
} from "@/features/business/lib/active-pick-batch";
import { useIsMobile } from "@/hooks/use-is-mobile";
import {
  packingSlipsPath,
  PICKS_PATH,
  picksPath,
  salesPath,
} from "@/lib/constants/business";
import {
  MOBILE_CIRCLE_BUTTON_CLASS,
  MOBILE_NAV_SCROLL_PADDING_CLASS,
} from "@/lib/constants/nav";
import type { OrderBatchPickProps } from "@/lib/interfaces/business";
import { toast } from "@/lib/toast";
import { cn } from "@/lib/utils";
import {
  buildPickWalk,
  fullyPickedOrders,
  isOrderClaimableForBatch,
  pickWalkPileCount,
} from "@magic-vault/shared";
import { useClaimPicksForBatch } from "@/features/business/api/use-pick-assignment";
import {
  IconAlertTriangle,
  IconArrowsSort,
  IconCircleCheck,
  IconDeviceMobile,
  IconDots,
  IconInfoCircle,
  IconPackageExport,
  IconPlayerStop,
  IconPrinter,
  IconTruckDelivery,
} from "@tabler/icons-react";
import { useQueries } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Link, useNavigate } from "react-router-dom";

export function OrderBatchPick({ orderGuids }: OrderBatchPickProps) {
  const { t } = useTranslation("business");
  const isMobile = useIsMobile();
  const navigate = useNavigate();
  const hasMobileShopTools = useFeatureFlag("mobileShopTools");
  const { access } = useBusinessAccess();
  const run = useBusinessAction();
  const [completeOpen, setCompleteOpen] = useState(false);
  const [isCompleting, setIsCompleting] = useState(false);
  const [phonePickOpen, setPhonePickOpen] = useState(false);
  const [sortPresetOpen, setSortPresetOpen] = useState(false);
  const [completedRequestGuids, setCompletedRequestGuids] = useState<string[]>([]);
  const orderQueries = useQueries({
    queries: orderGuids.map((orderGuid) => orderQueryOptions(orderGuid)),
  });

  const orders = orderQueries.flatMap((query) => (query.data ? [query.data] : []));
  const allOpenOrders = orders.filter((order) => order.status === "open");
  const userId = useClaimPicksForBatch(allOpenOrders);
  const openOrders = allOpenOrders.filter((order) => isOrderClaimableForBatch(order, userId));
  const assignedElsewhereCount = allOpenOrders.length - openOrders.length;
  const pickProgress = useOrderPickProgress(openOrders);
  const pickedSet = pickProgress.pickedScanIds;
  const closedOrders = orders.filter((order) => order.status !== "open");
  const shortOrders = openOrders.filter((order) =>
    order.lines.some((line) => line.allocations.length < line.quantity),
  );
  const entries = buildPickWalk(openOrders);
  const completedOrders = fullyPickedOrders(openOrders, pickedSet);
  const canAct = access?.canFulfilOrders ?? false;
  const canComplete = access?.canCompletePicks ?? false;
  const isPending = orderQueries.some((query) => query.isPending);
  const failedQuery = orderQueries.find((query) => query.isError);

  useEffect(() => {
    writeActivePickBatch(orderGuids);
  }, [orderGuids]);

  useEffect(() => {
    if (orders.length > 0 && openOrders.length === 0) clearActivePickBatch();
  }, [orders, openOrders.length]);

  const completePicks = async () => {
    setIsCompleting(true);
    const completedScanIds: string[] = [];
    const requestGuids = new Set<string>();
    for (const order of completedOrders) {
      const scanIds = order.pullSheet.map((entry) => entry.scanId);
      const result = await run(() => fulfilOrder(order.guid, { scanIds }));
      if (!result) continue;
      completedScanIds.push(...scanIds);
      for (const requestGuid of order.reservationRequestGuids ?? []) requestGuids.add(requestGuid);
    }
    setIsCompleting(false);
    setCompleteOpen(false);
    const completedCount = completedOrders.filter((order) =>
      order.pullSheet.every((entry) => completedScanIds.includes(entry.scanId)),
    ).length;
    if (completedCount > 0) {
      toast.success(t("orders.batch.completed", { count: completedCount }));
    }
    if (completedCount === openOrders.length) clearActivePickBatch();
    setCompletedRequestGuids([...requestGuids]);
  };

  const stopPickingTogether = () => {
    clearActivePickBatch();
    toast.success(t("orders.batch.stopped"));
    navigate(PICKS_PATH);
  };

  const title = t("orders.batch.title");
  const description = t("orders.batch.description", {
    picks: openOrders.length,
    cards: entries.length,
  });
  const isEveryCardPicked =
    entries.length > 0 && entries.every((entry) => pickedSet.has(entry.scanId));
  const isDone = orders.length > 0 && orders.every((order) => order.status === "fulfilled");
  const printsPackingSlips = !isMobile || hasMobileShopTools;
  const printPackingSlips = () => {
    const path = packingSlipsPath(orderGuids);
    if (isMobile) void navigate(path);
    else window.open(path, "_blank");
  };
  const phonePickButton = canAct && !isMobile && (
    <Button
      variant="outline"
      disabled={entries.length === 0}
      onClick={() => setPhonePickOpen(true)}
    >
      <IconDeviceMobile />
      {t("orders.phonePick.button")}
    </Button>
  );
  const moreActionsMenu = (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button
            variant="outline"
            size="icon"
            className={isMobile ? MOBILE_CIRCLE_BUTTON_CLASS : undefined}
            aria-label={t("orders.moreActions")}
            title={t("orders.moreActions")}
          />
        }
      >
        <IconDots />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        {canAct && isMobile && (
          <DropdownMenuItem disabled={entries.length === 0} onClick={() => setPhonePickOpen(true)}>
            <IconDeviceMobile />
            {t("orders.phonePick.button")}
          </DropdownMenuItem>
        )}
        {printsPackingSlips && (
          <DropdownMenuItem disabled={orders.length === 0} onClick={printPackingSlips}>
            <IconPrinter />
            {t("orders.packingSlips.printAll")}
          </DropdownMenuItem>
        )}
        <DropdownMenuItem title={t("orders.batch.stopHint")} onClick={stopPickingTogether}>
          <IconPlayerStop />
          {t("orders.batch.stop")}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
  const actions = (
    <>
      {canAct && pickWalkPileCount(entries) > 1 && (
        <Button
          variant="outline"
          title={t("orders.batch.sortPresetHint")}
          onClick={() => setSortPresetOpen(true)}
        >
          <IconArrowsSort />
          {t("orders.batch.sortPresetButton")}
        </Button>
      )}
      {phonePickButton}
      {moreActionsMenu}
      {canComplete && (
        <Button
          variant={isEveryCardPicked ? "default" : "outline"}
          disabled={completedOrders.length === 0 || isCompleting}
          title={completedOrders.length === 0 ? t("orders.batch.completeHint") : undefined}
          onClick={() => setCompleteOpen(true)}
        >
          <IconPackageExport />
          {completedOrders.length === 0
            ? t("orders.batch.completeNone")
            : t("orders.batch.complete", { count: completedOrders.length })}
        </Button>
      )}
    </>
  );

  return (
    <div className={cn("min-h-0 flex-1 overflow-y-auto", MOBILE_NAV_SCROLL_PADDING_CLASS)}>
      {isMobile ? (
        <MobilePageHeader
          title={title}
          subtitle={isDone ? undefined : description}
          backTo={PICKS_PATH}
          actions={isDone ? undefined : moreActionsMenu}
        />
      ) : (
        <PageHeader
          title={title}
          description={isDone ? undefined : description}
          backTo={PICKS_PATH}
          backLabel={t("orders.batch.back")}
          actions={isDone ? undefined : actions}
          spansFullWidth
        />
      )}
      <div className="flex flex-col gap-4 p-4 md:gap-3 md:px-3 md:py-2">
        {isPending ? (
          <SkeletonStatus>
            <PickWalkSkeleton />
          </SkeletonStatus>
        ) : failedQuery ? (
          <LoadErrorCallout
            message={t("errors.loadFailed")}
            onRetry={() => void failedQuery.refetch()}
          />
        ) : isDone ? (
          <EmptyState
            icon={IconCircleCheck}
            title={t("orders.batch.doneTitle", { count: orders.length })}
            description={t("orders.nextStep.completedDescription")}
            action={
              <div className="flex flex-wrap justify-center gap-1.5">
                {printsPackingSlips && (
                  <Button variant="outline" onClick={printPackingSlips}>
                    <IconPrinter />
                    {t("orders.packingSlips.printAll")}
                  </Button>
                )}
                <Button variant="outline" nativeButton={false} render={<Link to={PICKS_PATH} />}>
                  {t("orders.batch.back")}
                </Button>
                <Button nativeButton={false} render={<Link to={salesPath()} />}>
                  {t("orders.nextStep.seeSales")}
                </Button>
              </div>
            }
          />
        ) : entries.length === 0 ? (
          <EmptyState
            icon={IconTruckDelivery}
            title={t("orders.batch.emptyTitle")}
            description={t("orders.batch.emptyDescription")}
          />
        ) : (
          <>
            {closedOrders.length > 0 && (
              <Callout icon={IconInfoCircle}>
                {t("orders.batch.closedSkipped", { count: closedOrders.length })}
              </Callout>
            )}
            {assignedElsewhereCount > 0 && (
              <Callout icon={IconInfoCircle}>
                {t("orders.batch.assignedElsewhereSkipped", { count: assignedElsewhereCount })}
              </Callout>
            )}
            {shortOrders.length > 0 && (
              <Callout variant="warning" icon={IconAlertTriangle}>
                <p>{t("orders.batch.shortPicks", { count: shortOrders.length })}</p>
                <ul className="mt-1 flex flex-wrap gap-x-3 gap-y-1">
                  {shortOrders.map((order) => (
                    <li key={order.guid}>
                      <Link className="underline underline-offset-2" to={picksPath(order.guid)}>
                        {order.name}
                      </Link>
                    </li>
                  ))}
                </ul>
              </Callout>
            )}

            <PickWalkWorkspace
              orders={openOrders}
              pickedScanIds={pickedSet}
              onPickedChange={pickProgress.changePicked}
              canPick={canAct}
              completedCount={canComplete ? completedOrders.length : 0}
              isCompleting={isCompleting}
              onComplete={() => setCompleteOpen(true)}
            />
          </>
        )}
      </div>
      <ConfirmDialog
        open={completeOpen}
        onOpenChange={setCompleteOpen}
        title={t("orders.batch.completeTitle", { count: completedOrders.length })}
        description={[
          t("orders.batch.completeDescription", {
            count: completedOrders.length,
            names: completedOrders.map((order) => order.name).join(", "),
          }),
          completedOrders.some((order) => (order.reservationHeldScanIds ?? []).length > 0)
            ? t("orders.reservationCardsNote")
            : null,
        ]
          .filter(Boolean)
          .join(" ")}
        confirmLabel={t("orders.batch.complete", { count: completedOrders.length })}
        cancelLabel={t("actions.back")}
        isPending={isCompleting}
        onConfirm={() => void completePicks()}
      />
      <OrderPhonePickDialog
        open={phonePickOpen}
        onOpenChange={setPhonePickOpen}
        orderGuids={openOrders.map((order) => order.guid)}
      />
      <PickReservationPrompt
        requestGuids={completedRequestGuids}
        onClose={() => setCompletedRequestGuids([])}
      />
      <PickSortPresetDialog
        open={sortPresetOpen}
        onOpenChange={setSortPresetOpen}
        orders={openOrders}
      />
    </div>
  );
}
