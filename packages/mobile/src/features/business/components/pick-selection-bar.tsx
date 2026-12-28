import {
  isOrderClaimableForBatch,
  ORDER_PICK_LINK_MAX_ORDERS,
  type FulfilmentOrder,
  type OrderBulkAction,
} from "@magic-vault/shared";
import { useQueryClient } from "@tanstack/react-query";
import { router } from "expo-router";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Alert, View } from "react-native";
import { AppText } from "@/components/ui/app-text";
import { Button } from "@/components/ui/button";
import { OptionSheet } from "@/components/ui/option-sheet";
import { orderQueryOptions, runOrderBulkAction } from "@/features/business/api/business";
import { useBulkPickAssignment } from "@/features/business/api/use-bulk-pick-assignment";
import { useBusinessAction } from "@/features/business/api/use-business-action";
import { usePickActions } from "@/features/business/api/use-pick-actions";
import {
  ORDER_BULK_ACTION_ALLOCATE,
  ORDER_BULK_ACTION_ASSIGN,
  ORDER_BULK_ACTION_CANCEL,
  ORDER_BULK_ACTION_COMPLETE,
  ORDER_BULK_ACTION_DELETE,
  ORDER_BULK_ACTION_PACKING_SLIPS,
  PICK_ASSIGN_NOBODY,
  PICK_WALK_ORDERS_SEPARATOR,
} from "@/lib/constants/business";
import { SPACING } from "@/lib/constants/theme";
import type { PickSelectionBarProps } from "@/lib/interfaces/business";
import type { OptionItem } from "@/lib/interfaces/ui";

const guidsOf = (orders: FulfilmentOrder[]) => orders.map((order) => order.guid);

export function PickSelectionBar({ selection, canAct, canComplete, canCancel }: PickSelectionBarProps) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const { run, announce } = useBusinessAction();
  const pickActions = usePickActions();
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isAssignOpen, setIsAssignOpen] = useState(false);
  const [isRunning, setIsRunning] = useState(false);
  const { orders, stop } = selection;
  const assignment = useBulkPickAssignment(orders);
  const openOrders = orders.filter((order) => order.status === "open");
  const closedOrders = orders.filter((order) => order.status !== "open");
  const printableOrders = orders.filter((order) => order.status !== "cancelled");
  const readyOrders = openOrders.filter((order) => order.allocated > 0 && order.picked >= order.allocated);
  const pickableOrders = openOrders
    .filter((order) => order.allocated > 0 && isOrderClaimableForBatch(order, assignment.userId))
    .slice(0, ORDER_PICK_LINK_MAX_ORDERS);

  const pickTogether = () => {
    stop();
    router.push({
      pathname: "/business/pick",
      params: { orders: guidsOf(pickableOrders).join(PICK_WALK_ORDERS_SEPARATOR) },
    });
  };

  const runBulkAction = async (action: OrderBulkAction, targets: FulfilmentOrder[]) => {
    setIsRunning(true);
    const succeeded = await run(
      () => runOrderBulkAction({ action, orderGuids: guidsOf(targets) }),
      ({ updated }) => t(`business.picks.bulk.done.${action}`, { count: updated }),
    );
    setIsRunning(false);
    if (succeeded) stop();
  };

  const confirmBulkAction = (action: "cancel" | "delete", targets: FulfilmentOrder[]) =>
    Alert.alert(
      t(`business.picks.bulk.${action}Title`, { count: targets.length }),
      t(`business.picks.bulk.${action}Description`, { count: targets.length }),
      [
        { text: t("business.picks.bulk.keep"), style: "cancel" },
        {
          text: action === "cancel" ? t("business.picks.bulk.cancelConfirm", { count: targets.length }) : t("business.delete"),
          style: "destructive",
          onPress: () => void runBulkAction(action, targets),
        },
      ],
    );

  const completeReady = async () => {
    setIsRunning(true);
    try {
      const details = await Promise.all(
        readyOrders.map((order) => queryClient.fetchQuery({ ...orderQueryOptions(order.guid), staleTime: 0 })),
      );
      const completable = details.filter(
        (detail) => detail.pullSheet.length > 0 && detail.pullSheet.every((entry) => entry.picked),
      );
      if (completable.length > 0) pickActions.confirmComplete(completable, stop);
      else announce(t("business.picks.bulk.noneReady"), "destructive");
    } catch (error) {
      announce(error instanceof Error ? error.message : t("business.actionFailed"), "destructive");
    } finally {
      setIsRunning(false);
    }
  };

  const assign = async (userId: string | null) => {
    setIsAssignOpen(false);
    setIsRunning(true);
    const succeeded = await assignment.assign(userId);
    setIsRunning(false);
    if (succeeded) stop();
  };

  const menuOptions: OptionItem[] = [
    ...(canComplete && readyOrders.length > 0
      ? [{ value: ORDER_BULK_ACTION_COMPLETE, label: t("business.picks.bulk.complete", { count: readyOrders.length }) }]
      : []),
    ...(canAct && assignment.changeableOrders.length > 0
      ? [
          {
            value: ORDER_BULK_ACTION_ASSIGN,
            label: t(assignment.isManager ? "business.picks.bulk.assign" : "business.picks.bulk.assignToMe", {
              count: assignment.changeableOrders.length,
            }),
          },
        ]
      : []),
    ...(printableOrders.length > 0
      ? [
          {
            value: ORDER_BULK_ACTION_PACKING_SLIPS,
            label: t("business.picks.bulk.packingSlips", { count: printableOrders.length }),
          },
        ]
      : []),
    ...(canAct && openOrders.length > 0
      ? [
          { value: ORDER_BULK_ACTION_ALLOCATE, label: t("business.picks.bulk.allocate", { count: openOrders.length }) },
        ]
      : []),
    ...(canCancel && openOrders.length > 0
      ? [
          { value: ORDER_BULK_ACTION_CANCEL, label: t("business.picks.bulk.cancel", { count: openOrders.length }) },
        ]
      : []),
    ...(canCancel && closedOrders.length > 0
      ? [{ value: ORDER_BULK_ACTION_DELETE, label: t("business.picks.bulk.delete", { count: closedOrders.length }) }]
      : []),
  ];

  const chooseAction = (action: string) => {
    setIsMenuOpen(false);
    if (action === ORDER_BULK_ACTION_COMPLETE) void completeReady();
    if (action === ORDER_BULK_ACTION_ASSIGN) {
      if (assignment.isManager) setIsAssignOpen(true);
      else void assign(assignment.userId);
    }
    if (action === ORDER_BULK_ACTION_PACKING_SLIPS) {
      router.push({
        pathname: "/business/packing-slip",
        params: { guid: guidsOf(printableOrders).join(PICK_WALK_ORDERS_SEPARATOR) },
      });
    }
    if (action === ORDER_BULK_ACTION_ALLOCATE) void runBulkAction("allocate", openOrders);
    if (action === ORDER_BULK_ACTION_CANCEL) confirmBulkAction("cancel", openOrders);
    if (action === ORDER_BULK_ACTION_DELETE) confirmBulkAction("delete", closedOrders);
  };

  return (
    <>
      <AppText size="sm" weight="medium" accessibilityLiveRegion="polite">
        {orders.length > 0
          ? t("business.picks.bulk.selected", { count: orders.length })
          : t("business.picks.bulk.selectHint")}
      </AppText>
      <View style={{ flexDirection: "row", gap: SPACING.sm }}>
        <Button
          size="lg"
          icon="checkAll"
          label={t("business.picks.bulk.pickTogether", { count: pickableOrders.length })}
          disabled={!canAct || pickableOrders.length === 0 || isRunning}
          style={{ flex: 1 }}
          onPress={pickTogether}
        />
        <Button
          size="lg"
          variant="secondary"
          icon="more"
          label={t("business.picks.bulk.more")}
          loading={isRunning || pickActions.isCompleting}
          disabled={menuOptions.length === 0}
          onPress={() => setIsMenuOpen(true)}
        />
      </View>
      <OptionSheet
        visible={isMenuOpen}
        title={t("business.picks.bulk.selected", { count: orders.length })}
        options={menuOptions}
        selected={[]}
        onSelect={chooseAction}
        onClose={() => setIsMenuOpen(false)}
      />
      <OptionSheet
        visible={isAssignOpen}
        title={t("business.picks.assignment.assignee")}
        options={[
          ...(assignment.userId ? [{ value: assignment.userId, label: t("business.picks.assignment.me") }] : []),
          ...assignment.assignees
            .filter((assignee) => assignee.userId !== assignment.userId)
            .map((assignee) => ({ value: assignee.userId, label: assignee.name })),
          { value: PICK_ASSIGN_NOBODY, label: t("business.picks.assignment.nobody") },
        ]}
        selected={[]}
        onSelect={(value) => void assign(value === PICK_ASSIGN_NOBODY ? null : value)}
        onClose={() => setIsAssignOpen(false)}
      />
    </>
  );
}
