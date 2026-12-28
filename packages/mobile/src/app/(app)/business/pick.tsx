import { pickSortGroups } from "@magic-vault/shared";
import { useQuery } from "@tanstack/react-query";
import { useKeepAwake } from "expo-keep-awake";
import { router, useLocalSearchParams } from "expo-router";
import { useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { AppText } from "@/components/ui/app-text";
import { Button } from "@/components/ui/button";
import { Callout } from "@/components/ui/callout";
import { EmptyState } from "@/components/ui/empty-state";
import { Icon } from "@/components/ui/icon";
import { ListGroup } from "@/components/ui/list-group";
import { PageHeader } from "@/components/ui/page-header";
import { ProgressBar } from "@/components/ui/progress-bar";
import { Screen } from "@/components/ui/screen";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { useMobileSellingToolsEnabled } from "@/features/business/api/use-mobile-selling-tools-enabled";
import { PickSortGroups } from "@/features/business/components/pick-sort-groups";
import { businessAccessQueryOptions } from "@/features/business/api/business-access";
import { BusinessTipsButton } from "@/features/business/components/business-tips-button";
import { BusinessTipsSheet } from "@/features/business/components/business-tips-sheet";
import { useBusinessTips } from "@/features/business/lib/use-business-tips";
import { usePickActions } from "@/features/business/api/use-pick-actions";
import { usePickWalk } from "@/features/business/api/use-pick-walk";
import { PickWalkEntryRow } from "@/features/business/components/pick-walk-entry-row";
import { PickWalkNextCard } from "@/features/business/components/pick-walk-next-card";
import { PickWalkSkeleton } from "@/features/business/components/pick-walk-skeleton";
import { clearActivePickBatch, writeActivePickBatch } from "@/features/business/lib/active-pick-batch";
import { pickPlaceTitle, pickWalkSpotLabel } from "@/features/business/lib/pick-walk-labels";
import { useActiveOrgId } from "@/hooks/use-org";
import { useTheme } from "@/hooks/use-theme";
import { ACTIVE_PICK_BATCH_MIN_ORDERS, PICK_WALK_ORDERS_SEPARATOR, PICK_WALK_VIEWS } from "@/lib/constants/business";
import { SPACING } from "@/lib/constants/theme";
import type { PickWalkView } from "@/lib/interfaces/business";

export default function PickWalkScreen() {
  useKeepAwake();
  const { t } = useTranslation();
  const colors = useTheme();
  const orgId = useActiveOrgId();
  const { orders: ordersParam } = useLocalSearchParams<{ orders?: string }>();
  const orderGuids = useMemo(
    () => (ordersParam ?? "").split(PICK_WALK_ORDERS_SEPARATOR).filter(Boolean),
    [ordersParam],
  );
  const walk = usePickWalk(orderGuids);
  const hasLoadedWalk = !walk.isLoading && !walk.isError;
  const hasOpenOrders = walk.openOrders.length > 0;
  useEffect(() => {
    if (!hasLoadedWalk || orderGuids.length < ACTIVE_PICK_BATCH_MIN_ORDERS) return;
    if (hasOpenOrders) writeActivePickBatch(orgId, orderGuids);
    else clearActivePickBatch(orgId);
  }, [hasLoadedWalk, hasOpenOrders, orderGuids, orgId]);
  const access = useQuery(businessAccessQueryOptions(orgId));
  const tips = useBusinessTips("picks");
  const actions = usePickActions();
  const canPick = !!access.data?.canFulfilOrders;
  const showOrderName = walk.openOrders.length > 1;
  const orderOf = (orderGuid: string) => walk.openOrders.find((order) => order.guid === orderGuid);
  const total = walk.entries.length;
  const isSellingToolsEnabled = useMobileSellingToolsEnabled();
  const [walkView, setWalkView] = useState<PickWalkView>("location");
  const sortGroups = isSellingToolsEnabled ? pickSortGroups(walk.entries, walk.openOrders, walk.pickedScanIds) : [];
  const showsSortGroups = walkView === "order" && sortGroups.length > 1;
  const title = walk.openOrders.length === 1 ? walk.openOrders[0].name : t("business.picks.walk.title");
  const progressText = t("business.picks.walk.progress", { picked: walk.pickedCount, total });

  const nextEntry = showsSortGroups ? null : walk.nextEntry;
  const canScan = canPick && !!walk.nextEntry;
  const canComplete = !!access.data?.canCompletePicks && walk.completedOrders.length > 0;
  const pinnedActions =
    canScan || canComplete ? (
      <>
        {canScan ? (
          <View style={{ flexDirection: "row", gap: SPACING.sm }}>
            <Button
              size="lg"
              icon="camera"
              variant={nextEntry ? "secondary" : "primary"}
              style={nextEntry ? undefined : { flex: 1 }}
              label={nextEntry ? t("business.intake.scanShort") : t("business.picks.walk.scanToPick")}
              accessibilityLabel={t("business.picks.walk.scanToPick")}
              onPress={() => router.push({ pathname: "/storage-card-scan", params: { pickOrders: ordersParam ?? "" } })}
            />
            {nextEntry ? (
              <Button
                size="lg"
                icon="check"
                style={{ flex: 1 }}
                label={t("business.picks.walk.picked")}
                accessibilityLabel={t("business.picks.walk.markPicked", {
                  name: nextEntry.card.name,
                  spot: `${nextEntry.locationName ?? nextEntry.collectionName}, ${pickWalkSpotLabel(nextEntry, t)}`,
                })}
                onPress={() => walk.setPicked([nextEntry.scanId], true)}
              />
            ) : null}
          </View>
        ) : null}
        {canComplete ? (
          <Button
            size="lg"
            variant={canScan ? "secondary" : "primary"}
            icon="send"
            label={t("business.picks.complete", { count: walk.completedOrders.length })}
            loading={actions.isCompleting}
            onPress={() =>
              actions.confirmComplete(walk.completedOrders, () => {
                if (walk.completedOrders.length === walk.openOrders.length) router.back();
              })
            }
          />
        ) : null}
      </>
    ) : null;

  const markMissing = (scanId: string) => {
    const entry = walk.entries.find((candidate) => candidate.scanId === scanId);
    const order = entry ? orderOf(entry.orderGuid) : undefined;
    if (entry && order) actions.confirmMissing(order, entry);
  };

  return (
    <Screen
      onRefresh={walk.refetch}
      footer={walk.isLoading || walk.isError || total === 0 ? null : pinnedActions}
      header={
        <PageHeader
          title={title}
          onBack={() => router.back()}
          actions={<BusinessTipsButton onPress={tips.open} />}
        />
      }
    >
      {walk.isLoading ? (
        <PickWalkSkeleton />
      ) : walk.isError ? (
        <Callout
          tone="destructive"
          title={t("business.loadFailed")}
          action={<Button size="sm" variant="secondary" label={t("recovery.retry")} onPress={() => void walk.refetch()} />}
        />
      ) : total === 0 ? (
        <EmptyState
          icon="checkAll"
          title={t("business.picks.walk.emptyTitle")}
          description={t("business.picks.walk.emptyDescription")}
        />
      ) : (
        <>
          <View style={{ flexDirection: "row", alignItems: "center", gap: SPACING.md }}>
            <AppText size="xs" tone="secondary" accessibilityRole="text" accessibilityLiveRegion="polite">
              {progressText}
            </AppText>
            <ProgressBar fraction={walk.pickedCount / total} accessibilityValue={{ min: 0, max: total, now: walk.pickedCount }} />
          </View>
          {!canPick && access.data ? <Callout tone="info" title={t("business.picks.noPermission")} /> : null}
          {walk.closedOrderCount > 0 ? (
            <Callout tone="info" title={t("business.picks.walk.closedSkipped", { count: walk.closedOrderCount })} />
          ) : null}
          {walk.assignedElsewhereCount > 0 ? (
            <Callout
              tone="info"
              title={t("business.picks.walk.assignedElsewhereSkipped", { count: walk.assignedElsewhereCount })}
            />
          ) : null}
          {walk.shortOrders.length > 0 ? (
            <Callout
              tone="warning"
              title={t("business.picks.walk.shortPicks", { count: walk.shortOrders.length })}
              description={walk.shortOrders.map((order) => order.name).join(", ")}
              action={
                <Button
                  size="sm"
                  variant="secondary"
                  label={t("business.picks.walk.openShort")}
                  onPress={() =>
                    router.push({ pathname: "/business/order/[guid]", params: { guid: walk.shortOrders[0].guid } })
                  }
                />
              }
            />
          ) : null}
          {sortGroups.length > 1 ? (
            <SegmentedControl<PickWalkView>
              options={PICK_WALK_VIEWS.map((view) => ({ value: view, label: t(`business.picks.sort.views.${view}`) }))}
              value={walkView}
              onChange={setWalkView}
            />
          ) : null}
          {showsSortGroups ? (
            <PickSortGroups groups={sortGroups} canPick={canPick} onUnpick={(scanId) => walk.setPicked([scanId], false)} />
          ) : (
            <>
              {walk.nextEntry ? (
                <PickWalkNextCard
                  entry={walk.nextEntry}
                  showOrderName={showOrderName}
                  canPick={canPick}
                  onMissing={() => walk.nextEntry && markMissing(walk.nextEntry.scanId)}
                />
              ) : (
                <Callout tone="success" title={t("business.picks.walk.allPicked")} />
              )}
              {walk.stops.map((stop) => {
                const pickedInStop = stop.entries.filter((entry) => walk.pickedScanIds.has(entry.scanId)).length;
                const isDone = pickedInStop === stop.entries.length;
                return (
                  <View key={stop.stopKey} style={{ gap: SPACING.xs }}>
                    <View style={{ flexDirection: "row", alignItems: "center", gap: SPACING.sm }}>
                      <Icon name={isDone ? "success" : "storage"} size={18} color={isDone ? colors.successForeground : colors.foreground} />
                      <AppText weight="semibold" numberOfLines={1} accessibilityRole="header" style={{ flex: 1 }}>
                        {pickPlaceTitle(stop, t)}
                      </AppText>
                      <AppText size="xs" tone="secondary">
                        {t("business.picks.walk.stopProgress", { picked: pickedInStop, total: stop.entries.length })}
                      </AppText>
                    </View>
                    <ListGroup>
                      {stop.entries.map((entry) => {
                        const isPicked = walk.pickedScanIds.has(entry.scanId);
                        return (
                          <PickWalkEntryRow
                            key={entry.scanId}
                            entry={entry}
                            isPicked={isPicked}
                            showOrderName={showOrderName}
                            canPick={canPick}
                            onToggle={() => walk.setPicked([entry.scanId], !isPicked)}
                            onMissing={() => markMissing(entry.scanId)}
                          />
                        );
                      })}
                    </ListGroup>
                  </View>
                );
              })}
            </>
          )}
        </>
      )}
      <BusinessTipsSheet topic="picks" visible={tips.isOpen} onClose={tips.close} />
    </Screen>
  );
}
