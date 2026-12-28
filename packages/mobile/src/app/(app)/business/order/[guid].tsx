import { setStringAsync } from "expo-clipboard";
import {
  isSalesChannel,
  orderLineLabel,
  toOrderLineInput,
  TRADE_SALES_CHANNEL,
  type OrderLine,
  type PullSheetEntry,
  type FulfilmentOrderDetail,
  buildPullSheetCsv,
  formatDecklist,
} from "@magic-vault/shared";
import { useQuery } from "@tanstack/react-query";
import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Alert, View } from "react-native";
import { Button } from "@/components/ui/button";
import { Callout } from "@/components/ui/callout";
import { EmptyState } from "@/components/ui/empty-state";
import { IconButton } from "@/components/ui/icon-button";
import { ListGroup } from "@/components/ui/list-group";
import { ListSkeleton } from "@/components/ui/list-skeleton";
import { useMobileSellingToolsEnabled } from "@/features/business/api/use-mobile-selling-tools-enabled";
import { shareCsv } from "@/features/cards/lib/share-csv";
import { OptionSheet } from "@/components/ui/option-sheet";
import { PageHeader } from "@/components/ui/page-header";
import { QueryErrorState } from "@/components/ui/query-error-state";
import { Pill } from "@/components/ui/pill";
import { Screen } from "@/components/ui/screen";
import { SectionHeader } from "@/components/ui/section-header";
import { SectionSkeleton } from "@/components/ui/section-skeleton";
import { StatGroup } from "@/components/ui/stat-group";
import { StatTile } from "@/components/ui/stat-tile";
import { allocateOrder, cancelOrder, deleteOrder, orderQueryOptions, reopenOrder, updateOrder } from "@/features/business/api/business";
import { useSalesChannelsEnabled } from "@/features/business/api/use-sales-channels-enabled";
import { useMobileShopToolsEnabled } from "@/features/business/api/use-mobile-shop-tools-enabled";
import { salesChannelOptions } from "@/features/business/lib/sales-channel-options";
import { businessAccessQueryOptions } from "@/features/business/api/business-access";
import { BusinessDetailSkeleton } from "@/features/business/components/business-detail-skeleton";
import { BusinessNextSteps } from "@/features/business/components/business-next-steps";
import { BusinessTipsButton } from "@/features/business/components/business-tips-button";
import { BusinessTipsSheet } from "@/features/business/components/business-tips-sheet";
import { useBusinessTips } from "@/features/business/lib/use-business-tips";
import { useBusinessAction } from "@/features/business/api/use-business-action";
import { usePickActions } from "@/features/business/api/use-pick-actions";
import { usePickAssignment } from "@/features/business/api/use-pick-assignment";
import { OrderLineRow } from "@/features/business/components/order-line-row";
import { PickAssignmentSection } from "@/features/business/components/pick-assignment-section";
import { useActiveOrgId } from "@/hooks/use-org";
import { ApiResultError } from "@/lib/api/api-result-error";
import { useCompactCount } from "@/hooks/use-compact-count";
import { usePricing } from "@/hooks/use-pricing";
import {
  BUSINESS_RESERVATIONS_VIEW,
  BUSINESS_SALES_VIEW,
  BUSINESS_STAGE_ICONS,
  BUSINESS_STATUS_TONES,
  BUSINESS_TAB_PATHNAME,
  ORDER_ACTION_CANCEL,
  ORDER_ACTION_DELETE,
  ORDER_ACTION_PACKING_SLIP,
  FILE_NAME_UNSAFE_CHARACTERS,
  ORDER_ACTION_COPY_LIST,
  ORDER_ACTION_EDIT,
  ORDER_ACTION_PULL_SHEET,
  ORDER_ACTION_REALLOCATE,
  ORDER_ACTION_REOPEN,
  ORDER_ACTION_SALES_CHANNEL,
  ORDER_LINE_ACTION_REMOVE,
  ORDER_LINE_ACTION_SUBSTITUTE,
} from "@/lib/constants/business";
import { SPACING } from "@/lib/constants/theme";
import { PACKING_SLIP_PATHNAME } from "@/lib/constants/packing-slips";
import type { BusinessNextStep, BusinessView } from "@/lib/interfaces/business";

export default function OrderScreen() {
  const { guid } = useLocalSearchParams<{ guid: string }>();
  const { t, i18n } = useTranslation();
  const compactCount = useCompactCount();
  const orgId = useActiveOrgId();
  const { format } = usePricing();
  const order = useQuery(orderQueryOptions(guid));
  const access = useQuery(businessAccessQueryOptions(orgId));
  const tips = useBusinessTips("picks");
  const actions = usePickActions();
  const { run: runAction, announce } = useBusinessAction();
  const isSellingToolsEnabled = useMobileSellingToolsEnabled();
  const [menuOpen, setMenuOpen] = useState(false);
  const editsSalesChannel = useSalesChannelsEnabled();
  const isMobileShopToolsEnabled = useMobileShopToolsEnabled();
  const [isSalesChannelSheetOpen, setIsSalesChannelSheetOpen] = useState(false);
  const detail = order.data;
  const isOpen = detail?.status === "open";
  const assignment = usePickAssignment(detail);
  const canFulfilOrders = !!access.data?.canFulfilOrders;
  const canAct = canFulfilOrders && assignment.canManage;
  const canPick = canAct && assignment.canPick;
  const canCancelPicks = !!access.data?.canCancelPicks;
  const canCompletePicks = !!access.data?.canCompletePicks;
  const [lineActionsFor, setLineActionsFor] = useState<number | null>(null);
  const pickedByLine = new Map<number, number>();
  const copiesByLine = new Map<number, PullSheetEntry[]>();
  for (const entry of detail?.pullSheet ?? []) {
    copiesByLine.set(entry.lineIndex, [...(copiesByLine.get(entry.lineIndex) ?? []), entry]);
    if (entry.picked) pickedByLine.set(entry.lineIndex, (pickedByLine.get(entry.lineIndex) ?? 0) + 1);
  }
  const pickedOf = (line: OrderLine, index: number) => (isOpen ? (pickedByLine.get(index) ?? 0) : line.picked.length);
  const shortLineCount = isOpen ? (detail?.lines.filter((line) => line.allocations.length < line.quantity).length ?? 0) : 0;
  const isFullyPicked = !!detail && isOpen && detail.pullSheet.length > 0 && detail.pullSheet.every((entry) => entry.picked);
  const actionLine = lineActionsFor == null ? null : (detail?.lines[lineActionsFor] ?? null);

  const chooseSalesChannel = (value: string) => {
    setIsSalesChannelSheetOpen(false);
    if (!detail || !isSalesChannel(value) || value === detail.salesChannel) return;
    void runAction(
      () =>
        updateOrder(detail.guid, {
          name: detail.name,
          salesChannel: value,
          lines: detail.lines.map(toOrderLineInput),
        }),
      t("business.salesChannels.changed"),
    );
  };

  const sharePullSheet = async (pick: FulfilmentOrderDetail) => {
    try {
      const fileName = pick.name.replace(FILE_NAME_UNSAFE_CHARACTERS, "-");
      await shareCsv(buildPullSheetCsv(pick.pullSheet, pick.orderBins), `${fileName}-pull-sheet.csv`);
    } catch {
      announce(t("business.order.pullSheetFailed"), "destructive");
    }
  };

  const copyPickList = async (pick: FulfilmentOrderDetail) => {
    await setStringAsync(formatDecklist(pick.lines.map(({ name, quantity }) => ({ name, quantity }))));
    announce(t("business.order.listCopied"), "success");
  };

  const reopen = (pick: FulfilmentOrderDetail) => {
    if (!pick.reopen) return;
    if (pick.reopen.isBlockedByMissingCards) {
      Alert.alert(t("business.orders.reopen.button"), t("business.orders.reopen.blocked"));
      return;
    }
    const { returningCardCount } = pick.reopen;
    const description =
      pick.status === "cancelled"
        ? t("business.orders.reopen.cancelledDescription")
        : returningCardCount > 0
          ? `${t("business.orders.reopen.completedDescription", { count: returningCardCount })} ${t("business.orders.reopen.lost")}`
          : t("business.orders.reopen.completedEmptyDescription");
    Alert.alert(t("business.orders.reopen.title"), description, [
      { text: t("business.back"), style: "cancel" },
      {
        text: t("business.orders.reopen.button"),
        onPress: () =>
          void runAction(
            () => reopenOrder(pick.guid),
            ({ restoredCardCount, unfilledCardCount }) =>
              unfilledCardCount > 0
                ? t("business.orders.reopen.doneWithMissing", { count: unfilledCardCount })
                : restoredCardCount > 0
                  ? t("business.orders.reopen.doneWithCards", { count: restoredCardCount })
                  : t("business.orders.reopen.done"),
          ),
      },
    ]);
  };

  const chooseMenuAction = (action: string) => {
    setMenuOpen(false);
    if (!detail) return;
    if (action === ORDER_ACTION_PACKING_SLIP) {
      router.push({ pathname: PACKING_SLIP_PATHNAME, params: { guid: detail.guid } });
    }
    if (action === ORDER_ACTION_EDIT) router.push({ pathname: "/business/order-edit", params: { guid: detail.guid } });
    if (action === ORDER_ACTION_PULL_SHEET) void sharePullSheet(detail);
    if (action === ORDER_ACTION_COPY_LIST) void copyPickList(detail);
    if (action === ORDER_ACTION_SALES_CHANNEL) setIsSalesChannelSheetOpen(true);
    if (action === ORDER_ACTION_REALLOCATE) {
      Alert.alert(t("business.order.reallocateTitle"), t("business.order.reallocateDescription"), [
        { text: t("business.back"), style: "cancel" },
        {
          text: t("business.order.reallocate"),
          onPress: () => void runAction(() => allocateOrder(detail.guid), t("business.order.reallocated")),
        },
      ]);
    }
    if (action === ORDER_ACTION_CANCEL) {
      Alert.alert(t("business.order.cancelTitle"), t("business.order.cancelDescription"), [
        { text: t("business.back"), style: "cancel" },
        {
          text: t("business.order.cancelConfirm"),
          style: "destructive",
          onPress: () => void runAction(() => cancelOrder(detail.guid), t("business.order.cancelled")),
        },
      ]);
    }
    if (action === ORDER_ACTION_REOPEN) reopen(detail);
    if (action === ORDER_ACTION_DELETE) {
      Alert.alert(t("business.order.deleteTitle"), t("business.order.deleteDescription"), [
        { text: t("business.back"), style: "cancel" },
        {
          text: t("business.delete"),
          style: "destructive",
          onPress: () => void runAction(() => deleteOrder(detail.guid), t("business.order.deleted"), () => router.back()),
        },
      ]);
    }
  };

  const chooseLineAction = (action: string) => {
    const lineIndex = lineActionsFor;
    setLineActionsFor(null);
    if (!detail || lineIndex == null) return;
    const line = detail.lines[lineIndex];
    if (!line) return;
    if (action === ORDER_LINE_ACTION_SUBSTITUTE) {
      router.push({
        pathname: "/business/substitute",
        params: { orderGuid: detail.guid, lineIndex: String(lineIndex) },
      });
    }
    if (action === ORDER_LINE_ACTION_REMOVE) {
      const isLastLine = detail.lines.length === 1;
      const name = orderLineLabel(line);
      Alert.alert(
        t("business.order.removeLineTitle"),
        isLastLine
          ? t("business.order.removeLastLineDescription", { name })
          : t("business.order.removeLineDescription", { name }),
        [
          { text: t("business.back"), style: "cancel" },
          {
            text: t("business.order.removeFromPick"),
            style: "destructive",
            onPress: () =>
              void (isLastLine
                ? runAction(() => cancelOrder(detail.guid), t("business.order.cancelled"))
                : runAction(
                    () =>
                      updateOrder(detail.guid, {
                        name: detail.name,
                        lines: detail.lines.filter((_, index) => index !== lineIndex).map(toOrderLineInput),
                      }),
                    t("business.order.lineRemoved", { name }),
                  )),
          },
        ],
      );
    }
  };

  const canPrintPackingSlip = isMobileShopToolsEnabled && !!detail && detail.status !== "cancelled";
  const packingSlipOptions = canPrintPackingSlip
    ? [{ value: ORDER_ACTION_PACKING_SLIP, label: t("business.packingSlips.print") }]
    : [];
  const listOptions = isSellingToolsEnabled
    ? [
        ...(detail && detail.pullSheet.length > 0
          ? [{ value: ORDER_ACTION_PULL_SHEET, label: t("business.order.sharePullSheet") }]
          : []),
        { value: ORDER_ACTION_COPY_LIST, label: t("business.order.copyList") },
      ]
    : [];
  const managementOptions = !canAct
    ? []
    : isOpen
      ? [
          ...(isSellingToolsEnabled ? [{ value: ORDER_ACTION_EDIT, label: t("business.order.edit") }] : []),
          {
            value: ORDER_ACTION_REALLOCATE,
            label: t("business.order.reallocate"),
            description: t("business.order.reallocateHint"),
          },
          ...(editsSalesChannel && detail?.salesChannel !== TRADE_SALES_CHANNEL
            ? [
                {
                  value: ORDER_ACTION_SALES_CHANNEL,
                  label: t("business.salesChannels.change"),
                  description: t("business.salesChannels.hint"),
                },
              ]
            : []),
          { value: ORDER_ACTION_CANCEL, label: t("business.order.cancel"), description: t("business.order.cancelHint") },
        ].filter((option) => canCancelPicks || option.value !== ORDER_ACTION_CANCEL)
      : !canCancelPicks
        ? []
        : [
          ...(detail?.status === "fulfilled" && detail.reopen
            ? [{ value: ORDER_ACTION_REOPEN, label: t("business.orders.reopen.button") }]
            : []),
          { value: ORDER_ACTION_DELETE, label: t("business.delete") },
        ];
  const menuOptions = [...packingSlipOptions, ...listOptions, ...managementOptions];

  const lineMenuOptions = actionLine
    ? [
        ...(actionLine.allocations.length < actionLine.quantity
          ? [
              {
                value: ORDER_LINE_ACTION_SUBSTITUTE,
                label: t("business.order.substitute"),
                description: t("business.order.substituteHint"),
              },
            ]
          : []),
        { value: ORDER_LINE_ACTION_REMOVE, label: t("business.order.removeFromPick") },
      ]
    : [];

  const isFulfilled = detail?.status === "fulfilled";
  const reservationCount = detail?.reservationRequestGuids?.length ?? 0;
  const openHubView = (view: BusinessView) => router.navigate({ pathname: BUSINESS_TAB_PATHNAME, params: { view } });
  const nextSteps: BusinessNextStep[] = detail
    ? [
        ...(detail.status === "cancelled" && detail.reopen
          ? [
              {
                key: "reopen",
                icon: "restore" as const,
                title: t("business.orders.reopen.button"),
                description: t("business.nextSteps.reopenPick.description"),
                onPress: () => reopen(detail),
              },
            ]
          : []),
        ...(reservationCount > 0 && detail.status !== "cancelled"
          ? [
              {
                key: "reservation",
                icon: "bookmark" as const,
                title: t("business.nextSteps.reservation.title", { count: reservationCount }),
                description: t("business.nextSteps.reservation.description"),
                onPress: () => openHubView(BUSINESS_RESERVATIONS_VIEW),
              },
            ]
          : []),
        ...(isFulfilled
          ? [
              {
                key: "sales",
                icon: BUSINESS_STAGE_ICONS.reports,
                title: t("business.nextSteps.sales.title"),
                description: t("business.nextSteps.sales.pickDescription"),
                onPress: () => openHubView(BUSINESS_SALES_VIEW),
              },
            ]
          : []),
        ...(isFulfilled && canPrintPackingSlip
          ? [
              {
                key: "packingSlip",
                icon: "printer" as const,
                title: t("business.packingSlips.print"),
                onPress: () => router.push({ pathname: PACKING_SLIP_PATHNAME, params: { guid: detail.guid } }),
              },
            ]
          : []),
      ]
    : [];

  const canStartPicking = canPick || (canFulfilOrders && assignment.state === "unassigned");
  const pinnedAction =
    detail && isOpen && canStartPicking && detail.pullSheet.length > 0 && (canCompletePicks || !isFullyPicked) ? (
      isFullyPicked ? (
        <Button
          size="lg"
          icon="send"
          label={t("business.picks.complete", { count: 1 })}
          loading={actions.isCompleting}
          onPress={() => actions.confirmComplete([detail])}
        />
      ) : (
        <Button
          size="lg"
          icon="checkAll"
          label={detail.picked > 0 ? t("business.order.continuePicking") : t("business.order.startPicking")}
          onPress={() => router.push({ pathname: "/business/pick", params: { orders: detail.guid } })}
        />
      )
    ) : null;

  return (
    <Screen
      onRefresh={() => order.refetch()}
      footer={pinnedAction}
      header={
        <PageHeader
          title={detail?.name ?? t("business.order.title")}
          subtitle={
            detail
              ? t("business.order.subtitle", {
                  source:
                    detail.salesChannel === undefined
                      ? t(`business.order.sources.${detail.source}`)
                      : t(`business.salesChannels.names.${detail.salesChannel ?? "notSet"}`),
                  date: new Date(detail.createdAt).toLocaleDateString(i18n.language, { dateStyle: "medium" }),
                })
              : null
          }
          onBack={() => router.back()}
          actions={
            <>
              <BusinessTipsButton onPress={tips.open} />
              {detail && menuOptions.length > 0 ? (
                <IconButton icon="more" accessibilityLabel={t("business.order.moreActions")} onPress={() => setMenuOpen(true)} />
              ) : null}
            </>
          }
        />
      }
    >
      {order.isPending ? (
        <BusinessDetailSkeleton pillCount={0} statTileCount={3} hasCompactStats>
          <SectionSkeleton>
            <ListSkeleton rows={4} hasSubtitle hasTrailing={false} />
          </SectionSkeleton>
        </BusinessDetailSkeleton>
      ) : !detail && !(order.error instanceof ApiResultError) ? (
        <QueryErrorState error={order.error} onRetry={() => void order.refetch()} isRetrying={order.isFetching} />
      ) : !detail ? (
        <EmptyState
          icon="checkAll"
          title={t("business.order.notFound")}
          action={<Button variant="secondary" label={t("recovery.retry")} onPress={() => void order.refetch()} />}
        />
      ) : (
        <>
          {isOpen ? null : (
            <View style={{ flexDirection: "row" }}>
              <Pill label={t(`business.status.${detail.status}`)} tone={BUSINESS_STATUS_TONES[detail.status]} />
            </View>
          )}
          <StatGroup>
            {isOpen ? (
              <>
                <StatTile
                  isCompact
                  label={t("business.order.stats.picked")}
                  value={t("business.order.stats.pickedOf", { picked: detail.picked, total: detail.quantity })}
                />
                <StatTile isCompact label={t("business.order.stats.allocated")} {...compactCount(detail.allocated)} />
              </>
            ) : (
              <>
                <StatTile isCompact label={t("business.order.stats.quantity")} {...compactCount(detail.quantity)} />
                <StatTile isCompact label={t("business.order.stats.picked")} {...compactCount(detail.picked)} />
              </>
            )}
            {detail.revenue != null ? (
              <StatTile isCompact label={t("business.order.stats.revenue")} value={format(detail.revenue)} />
            ) : null}
          </StatGroup>
          {shortLineCount > 0 ? (
            <Callout tone="warning" title={t("business.order.shortLines", { count: shortLineCount })} />
          ) : null}
          <BusinessNextSteps steps={nextSteps} />
          <PickAssignmentSection order={detail} canFulfilOrders={canFulfilOrders} />
          <View style={{ gap: SPACING.sm }}>
            <SectionHeader title={t("business.order.lines")} />
            <ListGroup>
              {detail.lines.map((line, index) => (
                <OrderLineRow
                  key={`${index}-${line.name}`}
                  line={line}
                  copies={copiesByLine.get(index) ?? []}
                  pickedCount={pickedOf(line, index)}
                  isOpen={isOpen}
                  onOpenActions={isOpen && canAct ? () => setLineActionsFor(index) : undefined}
                />
              ))}
            </ListGroup>
          </View>
        </>
      )}
      <OptionSheet
        visible={menuOpen}
        title={detail?.name ?? t("business.order.title")}
        options={menuOptions}
        selected={[]}
        onSelect={chooseMenuAction}
        onClose={() => setMenuOpen(false)}
      />
      <OptionSheet
        visible={isSalesChannelSheetOpen}
        title={t("business.salesChannels.label")}
        options={salesChannelOptions(t)}
        selected={detail?.salesChannel ? [detail.salesChannel] : []}
        onSelect={chooseSalesChannel}
        onClose={() => setIsSalesChannelSheetOpen(false)}
      />
      <OptionSheet
        visible={actionLine != null}
        title={actionLine ? orderLineLabel(actionLine) : ""}
        options={lineMenuOptions}
        selected={[]}
        onSelect={chooseLineAction}
        onClose={() => setLineActionsFor(null)}
      />
      <BusinessTipsSheet topic="picks" visible={tips.isOpen} onClose={tips.close} />
    </Screen>
  );
}
