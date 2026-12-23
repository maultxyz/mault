import { Callout } from "@/components/callout";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { ScanCardsPanel } from "@/features/storage/components/scan-cards-panel";
import { updateOrder } from "@/features/business/api/business";
import { useBusinessAction } from "@/features/business/api/use-business";
import { useIsMobile } from "@/hooks/use-is-mobile";
import { PickContainerView } from "@/features/business/components/pick-container-view";
import { PickFocusView } from "@/features/business/components/pick-focus-view";
import { PickSorterPickDialog } from "@/features/business/components/pick-sorter-pick-dialog";
import { PickSortView } from "@/features/business/components/pick-sort-view";
import { PickWalkNextUp } from "@/features/business/components/pick-walk-next-up";
import { PickWalkStopList } from "@/features/business/components/pick-walk-stop-list";
import {
  pickWalkPlaceTitle,
  pickWalkSpotLabel,
} from "@/features/business/lib/pick-walk-labels";
import type { ScanCardsSource } from "@/lib/interfaces/storage";
import type {
  PickSortGroup,
  PickWalkWorkspaceProps,
  PickWalkWorkspaceView,
} from "@/lib/interfaces/business";
import { toast } from "@/lib/toast";
import { cn } from "@/lib/utils";
import {
  buildPickWalk,
  IMPLICIT_ORDER_REF,
  pickWalkStops,
  toOrderLineInput,
  type PickWalkEntry,
  type PickWalkStop,
} from "@magic-vault/shared";
import {
  IconArrowsSplit2,
  IconCamera,
  IconCameraOff,
  IconLayoutNavbarExpand,
  IconListDetails,
  IconPackageExport,
} from "@tabler/icons-react";
import { useMemo, useState, type ReactNode } from "react";
import { useTranslation } from "react-i18next";

export function PickWalkWorkspace({
  orders,
  pickedScanIds,
  onPickedChange,
  canPick,
  completedCount,
  completeLabel,
  isCompleting,
  onComplete,
  headingLevel,
  isProgressSticky = true,
  linesView,
  showsCompleteBelowCards = true,
}: PickWalkWorkspaceProps) {
  const { t } = useTranslation("business");
  const run = useBusinessAction();
  const isMobile = useIsMobile();
  const [selectedView, setView] = useState<PickWalkWorkspaceView>("pick");
  const [missingEntry, setMissingEntry] = useState<PickWalkEntry | null>(null);
  const [isReleasing, setIsReleasing] = useState(false);
  const [sorterPickStop, setSorterPickStop] = useState<PickWalkStop | null>(null);
  const [isScanning, setIsScanning] = useState(false);
  const [boxStopKey, setBoxStopKey] = useState<string | null>(null);
  const [boxReturnView, setBoxReturnView] = useState<PickWalkWorkspaceView>("pick");

  const entries = useMemo(() => buildPickWalk(orders), [orders]);
  const walkStops = useMemo(() => pickWalkStops(entries), [entries]);
  const pickedCount = entries.filter((entry) => pickedScanIds.has(entry.scanId)).length;
  const nextEntry = entries.find((entry) => !pickedScanIds.has(entry.scanId)) ?? null;
  const showOrderName = orders.length > 1;
  const missingOrder = missingEntry
    ? orders.find((order) => order.guid === missingEntry.orderGuid)
    : undefined;

  const sortGroups = useMemo<PickSortGroup[]>(() => {
    const groups = new Map<string, PickSortGroup>();
    for (const entry of entries) {
      const key = `${entry.orderGuid}|${entry.orderRef ?? ""}`;
      let group = groups.get(key);
      if (!group) {
        const order = orders.find((candidate) => candidate.guid === entry.orderGuid);
        if (!order) continue;
        group = {
          key,
          orderGuid: entry.orderGuid,
          orderName: order.name,
          orderRef: entry.orderRef,
          binNumber: order.orderBins[entry.orderRef ?? IMPLICIT_ORDER_REF] ?? null,
          picked: [],
          total: 0,
        };
        groups.set(key, group);
      }
      group.total += 1;
      if (pickedScanIds.has(entry.scanId)) group.picked.push(entry);
    }
    return [...groups.values()];
  }, [entries, orders, pickedScanIds]);

  const releaseMissing = async () => {
    if (!missingEntry || !missingOrder) return;
    setIsReleasing(true);
    const result = await run(() =>
      updateOrder(missingOrder.guid, {
        name: missingOrder.name,
        lines: missingOrder.lines.map(toOrderLineInput),
        releasedScanIds: [missingEntry.scanId],
      }),
    );
    setIsReleasing(false);
    setMissingEntry(null);
    if (result) {
      toast.success(t("orders.pickWalk.missingReleased", { count: 1 }));
    }
  };

  const toggleViews: { key: PickWalkWorkspaceView; label: string; icon: ReactNode }[] = [
    ...(sortGroups.length > 1
      ? [{ key: "sort" as const, label: t("orders.batch.sortTab"), icon: <IconArrowsSplit2 /> }]
      : []),
    ...(linesView
      ? [{ key: "lines" as const, label: linesView.label, icon: <IconListDetails /> }]
      : []),
  ];
  const availableViews: PickWalkWorkspaceView[] = [
    "pick",
    ...(isMobile ? [] : (["list", "focus", "box"] as const)),
    ...toggleViews.map((item) => item.key),
  ];
  const view = availableViews.includes(selectedView) ? selectedView : "pick";
  const openBox = (stop: PickWalkStop) => {
    setBoxStopKey(stop.stopKey);
    setBoxReturnView(view);
    setView("box");
  };

  const scanSource: ScanCardsSource = {
    cards: entries.map((entry) => ({
      scanId: entry.scanId,
      collectionGuid: entry.collectionGuid,
      card: entry.card,
      locationName: `${pickWalkPlaceTitle(entry, t)}, ${pickWalkSpotLabel(entry, t)}`,
      position: entry.locationPosition ?? 0,
      locationBatchSize: entry.locationBatchSize,
    })),
    checkedScanIds: pickedScanIds,
    setChecked: (scanId, checked) => onPickedChange([scanId], checked),
  };
  const canScanToPick = isMobile && canPick && nextEntry != null;
  const showsScanner = canScanToPick && isScanning;

  const viewHintKey =
    view === "sort" && canPick && !isMobile ? "sortWithSorter" : view;

  const completeButton = canPick && completedCount > 0 && (
    <Button size="lg" disabled={isCompleting} onClick={onComplete}>
      <IconPackageExport />
      {completeLabel ?? t("orders.batch.complete", { count: completedCount })}
    </Button>
  );

  return (
    <>
      <div
        className={cn(
          isProgressSticky &&
            "sticky top-0 z-10 -mx-4 border-b bg-background/80 px-4 py-2 backdrop-blur-2xl md:-mx-3 md:px-3",
        )}
      >
        <div
          className="flex flex-col gap-2 md:flex-row md:items-center md:gap-4"
          data-tour="pick-views"
        >
          <div className="min-w-0">
            <p className="text-sm font-medium tabular-nums" role="status" aria-live="polite">
              {t("orders.pickWalk.progress", { picked: pickedCount, total: entries.length })}
            </p>
            <Progress decorative size="sm" className="mt-1" value={pickedCount} max={entries.length} />
          </div>
          {toggleViews.length > 0 && (
            <div
              role="group"
              aria-label={t("orders.batch.viewLabel")}
              className="flex shrink-0 flex-wrap gap-1.5 md:ms-auto"
            >
              {toggleViews.map((item) => (
                <Button
                  key={item.key}
                  variant={view === item.key ? "selected" : "outline"}
                  aria-pressed={view === item.key}
                  onClick={() => setView(view === item.key ? "pick" : item.key)}
                >
                  {item.icon}
                  {item.label}
                </Button>
              ))}
            </div>
          )}
        </div>
      </div>
      <p className="text-xs text-foreground/70">
        {t(`orders.batch.viewHints.${viewHintKey}`)}
      </p>

      {view === "lines" && linesView ? (
        linesView.content
      ) : view === "focus" && entries.length > 0 ? (
        <PickFocusView
          entries={entries}
          pickedScanIds={pickedScanIds}
          complete={pickedCount === entries.length}
          showOrderName={showOrderName}
          canPick={canPick}
          isReleasing={isReleasing}
          onPick={(scanId) => onPickedChange([scanId], true)}
          onUnpick={(scanId) => onPickedChange([scanId], false)}
          onMissing={setMissingEntry}
          onComplete={onComplete}
          completedCount={completedCount}
          completeLabel={completeLabel}
          onClose={() => setView("pick")}
        />
      ) : view === "sort" ? (
        <PickSortView
          groups={sortGroups}
          canPick={canPick}
          onUnpick={(scanId) => onPickedChange([scanId], false)}
        />
      ) : view === "box" ? (
        <PickContainerView
          stops={walkStops}
          initialStopKey={boxStopKey}
          onClose={() => setView(boxReturnView)}
          pickedScanIds={pickedScanIds}
          canPick={canPick}
          onToggle={(scanId, isPicked) => onPickedChange([scanId], isPicked)}
          onSorterPick={setSorterPickStop}
        />
      ) : (
        <>
          {view === "pick" && showsScanner && (
            <ScanCardsPanel source={scanSource} mode="orderPick" />
          )}
          {view === "pick" && nextEntry ? (
            <PickWalkNextUp
              entry={nextEntry}
              showOrderName={showOrderName}
              canPick={canPick}
              isReleasing={isReleasing}
              onPicked={() => onPickedChange([nextEntry.scanId], true)}
              onMissing={() => setMissingEntry(nextEntry)}
              onExpand={isMobile ? undefined : () => setView("focus")}
              onCollapse={isMobile ? undefined : () => setView("list")}
            />
          ) : view === "pick" ? (
            <Callout variant="success">{t("orders.pickWalk.allPicked")}</Callout>
          ) : nextEntry ? (
            <Button
              variant="outline"
              className="self-start"
              onClick={() => setView("pick")}
            >
              <IconLayoutNavbarExpand />
              {t("orders.pickWalk.showGuide")}
            </Button>
          ) : null}
          <PickWalkStopList
            entries={entries}
            pickedScanIds={pickedScanIds}
            canPick={canPick}
            showOrderName={showOrderName}
            headingLevel={headingLevel}
            onToggle={(scanId, isPicked) => onPickedChange([scanId], isPicked)}
            onMissing={(scanId) =>
              setMissingEntry(entries.find((entry) => entry.scanId === scanId) ?? null)
            }
            onSorterPick={setSorterPickStop}
            onOpenBox={isMobile ? undefined : openBox}
          />
          {showsCompleteBelowCards && !isMobile && completeButton}
        </>
      )}

      {isMobile && (canScanToPick || completeButton) && (
        <div className="sticky bottom-0 z-10 -mx-4 -mb-4 flex gap-1.5 border-t bg-background/80 px-4 py-2.5 backdrop-blur-2xl [&>*]:flex-1">
          {canScanToPick && (
            <Button
              size="lg"
              variant={completeButton ? "outline" : "default"}
              aria-pressed={isScanning}
              onClick={() => {
                setView("pick");
                setIsScanning((current) => !current);
              }}
            >
              {isScanning ? <IconCameraOff /> : <IconCamera />}
              {isScanning ? t("orders.scanToPick.close") : t("orders.scanToPick.open")}
            </Button>
          )}
          {completeButton}
        </div>
      )}

      <ConfirmDialog
        open={missingEntry != null}
        onOpenChange={(open) => {
          if (!open) setMissingEntry(null);
        }}
        title={t("orders.pickWalk.missingTitle", { name: missingEntry?.card.name ?? "" })}
        description={t("orders.pickWalk.missingDescription")}
        confirmLabel={t("orders.pickWalk.missingConfirm")}
        cancelLabel={t("actions.back")}
        isPending={isReleasing}
        onConfirm={() => void releaseMissing()}
      />
      <PickSorterPickDialog
        stop={sorterPickStop}
        orders={orders}
        onOpenChange={(open) => {
          if (!open) setSorterPickStop(null);
        }}
      />
    </>
  );
}
