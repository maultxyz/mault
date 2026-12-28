import { Callout } from "@/components/callout";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { DynamicPopover } from "@/components/ui/responsive-popover";
import { HotkeyHint } from "@/components/hotkey-hint";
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
  pickWalkPickLabel,
  pickWalkPlaceTitle,
  pickWalkSpotLabel,
} from "@/features/business/lib/pick-walk-labels";
import type { ScanCardsSource } from "@/lib/interfaces/storage";
import type {
  PickWalkWorkspaceProps,
  PickWalkWorkspaceView,
} from "@/lib/interfaces/business";
import { toast } from "@/lib/toast";
import { cn } from "@/lib/utils";
import {
  buildPickWalk,
  pickWalkStops,
  pickSortGroups,
  toOrderLineInput,
  type PickWalkEntry,
  type PickWalkStop,
} from "@magic-vault/shared";
import {
  IconArrowsMaximize,
  IconArrowsSplit2,
  IconCamera,
  IconCameraOff,
  IconCheck,
  IconInfoCircle,
  IconLayoutNavbarCollapse,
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
  showsAllPickedNote = true,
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

  const sortGroups = useMemo(
    () => pickSortGroups(entries, orders, pickedScanIds),
    [entries, orders, pickedScanIds],
  );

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
  const showsPickedInFooter = canScanToPick && view === "pick";
  const showsScanner = canScanToPick && isScanning;

  const iconViews: { key: PickWalkWorkspaceView; label: string; icon: ReactNode }[] =
    isMobile || (nextEntry == null && view === "pick")
      ? []
      : [
          { key: "focus", label: t("orders.pickWalk.expand"), icon: <IconArrowsMaximize /> },
          {
            key: "list",
            label: t("orders.pickWalk.collapse"),
            icon: <IconLayoutNavbarCollapse />,
          },
        ];
  const showsWalkKeys = !isMobile && canPick && (view === "pick" || view === "list");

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
            "max-md:sticky max-md:top-0 max-md:z-10 max-md:-mx-4 max-md:border-b max-md:bg-background/80 max-md:px-4 max-md:py-2 max-md:backdrop-blur-2xl",
        )}
      >
        <div
          className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2"
          data-tour="pick-views"
        >
          <div className="flex min-w-min flex-1 items-center gap-3 md:max-w-sm">
            <p className="shrink-0 text-sm font-medium whitespace-nowrap tabular-nums" role="status" aria-live="polite">
              {t("orders.pickWalk.progress", { picked: pickedCount, total: entries.length })}
            </p>
            <Progress decorative size="sm" className="min-w-10 flex-1" value={pickedCount} max={entries.length} />
          </div>
          <div
            role="group"
            aria-label={t("orders.batch.viewLabel")}
            className="flex shrink-0 flex-wrap items-center gap-1.5"
          >
            <DynamicPopover
              label={t("orders.pickWalk.aboutView")}
              align="end"
              contentClassName="flex w-80 flex-col gap-2 max-md:w-auto"
              trigger={
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label={t("orders.pickWalk.aboutView")}
                  title={t("orders.pickWalk.aboutView")}
                >
                  <IconInfoCircle />
                </Button>
              }
            >
              <p className="text-control">{t(`orders.batch.viewHints.${viewHintKey}`)}</p>
              {showsWalkKeys && (
                <dl className="flex flex-col gap-1 text-xs text-foreground/70">
                  <div className="flex items-center justify-between gap-3">
                    <dt>{t("orders.walkKeys.move")}</dt>
                    <dd>
                      <HotkeyHint id="pickNext" />
                    </dd>
                  </div>
                  <div className="flex items-center justify-between gap-3">
                    <dt>{t("orders.walkKeys.pick")}</dt>
                    <dd>
                      <HotkeyHint id="pickToggle" />
                    </dd>
                  </div>
                  <div className="flex items-center justify-between gap-3">
                    <dt>{t("orders.walkKeys.missing")}</dt>
                    <dd>
                      <HotkeyHint id="pickMissing" />
                    </dd>
                  </div>
                </dl>
              )}
            </DynamicPopover>
            {iconViews.map((item) => (
              <Button
                key={item.key}
                variant={view === item.key ? "selected" : "ghost"}
                size="icon"
                aria-pressed={view === item.key}
                aria-label={item.label}
                title={item.label}
                onClick={() => setView(view === item.key ? "pick" : item.key)}
              >
                {item.icon}
              </Button>
            ))}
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
        </div>
      </div>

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
          {view === "pick" && !nextEntry && showsAllPickedNote && (
            <Callout variant="success">{t("orders.pickWalk.allPicked")}</Callout>
          )}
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
            nextUpScanId={nextEntry?.scanId}
            renderNextUp={
              view === "pick" && nextEntry
                ? (isCurrent) => (
                    <PickWalkNextUp
                      entry={nextEntry}
                      showOrderName={showOrderName}
                      canPick={canPick}
                      isReleasing={isReleasing}
                      isCurrent={isCurrent}
                      onPicked={() => onPickedChange([nextEntry.scanId], true)}
                      onMissing={() => setMissingEntry(nextEntry)}
                    />
                  )
                : undefined
            }
          />
        </>
      )}

      {isMobile && (canScanToPick || completeButton) && (
        <div className="sticky bottom-0 z-10 -mx-4 -mb-4 flex gap-1.5 border-t bg-background/80 px-4 py-2.5 backdrop-blur-2xl flex-wrap [&>*]:flex-1">
          {canScanToPick && (
            <Button
              size="lg"
              variant="outline"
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
          {showsPickedInFooter && nextEntry && (
            <Button
              size="lg"
              className="flex-2"
              aria-label={pickWalkPickLabel(nextEntry, t)}
              onClick={() => onPickedChange([nextEntry.scanId], true)}
            >
              <IconCheck />
              {t("orders.markPicked")}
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
