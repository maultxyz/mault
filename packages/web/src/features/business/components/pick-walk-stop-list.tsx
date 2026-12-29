import { Button } from "@/components/ui/button";
import { CardThumbnail } from "@/components/card-thumbnail";
import { useHotkeys } from "@/hooks/use-hotkeys";
import { useIsMobile } from "@/hooks/use-is-mobile";
import {
  pickWalkOrderLabel,
  pickWalkPlaceTitle,
  pickWalkPrintingLabel,
  pickWalkSpotLabel,
} from "@/features/business/lib/pick-walk-labels";
import type { PickWalkStopListProps } from "@/lib/interfaces/business";
import { cn } from "@/lib/utils";
import { pickWalkStops, type PickWalkEntry } from "@magic-vault/shared";
import {
  IconArrowsSort,
  IconBox,
  IconBoxSeam,
  IconCircle,
  IconCircleCheckFilled,
  IconEyeOff,
} from "@tabler/icons-react";
import { useEffect, useId, useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";

export function PickWalkStopList({
  entries,
  pickedScanIds,
  canPick,
  showOrderName,
  headingLevel = "h2",
  onToggle,
  onMissing,
  onSorterPick,
  onOpenBox,
  nextUpScanId,
  renderNextUp,
}: PickWalkStopListProps) {
  const { t } = useTranslation("business");
  const spotIdPrefix = useId();
  const isMobile = useIsMobile();
  const [cursor, setCursor] = useState(() =>
    Math.max(
      0,
      entries.findIndex((entry) => !pickedScanIds.has(entry.scanId)),
    ),
  );
  const nextUpRef = useRef<HTMLDivElement>(null);
  const rowRefs = useRef(new Map<string, HTMLButtonElement>());
  const stops = useMemo(() => pickWalkStops(entries), [entries]);
  const Heading = headingLevel;

  useEffect(() => {
    if (!canPick) return;
    const row = document.querySelector<HTMLElement>("[data-pick-row='active']");
    row?.scrollIntoView({ block: "nearest" });
  }, [canPick, cursor]);

  const nextUnpickedIndexAfter = (index: number, justPickedScanId: string) => {
    const isOpen = (entry: PickWalkEntry) =>
      entry.scanId !== justPickedScanId && !pickedScanIds.has(entry.scanId);
    const after = entries.findIndex((entry, i) => i > index && isOpen(entry));
    if (after !== -1) return after;
    const before = entries.findIndex(isOpen);
    return before === -1 ? index : before;
  };

  const cursorScanId = entries[cursor]?.scanId;
  const isCursorPicked = cursorScanId != null && pickedScanIds.has(cursorScanId);
  const lastCursor = useRef({ scanId: cursorScanId, isPicked: isCursorPicked });
  const nextCursor = cursorScanId == null ? cursor : nextUnpickedIndexAfter(cursor, cursorScanId);
  useEffect(() => {
    const wasOpen = lastCursor.current.scanId === cursorScanId && !lastCursor.current.isPicked;
    lastCursor.current = { scanId: cursorScanId, isPicked: isCursorPicked };
    if (wasOpen && isCursorPicked) setCursor(nextCursor);
  }, [cursorScanId, isCursorPicked, nextCursor]);

  const hasNextUp = renderNextUp != null && nextUpScanId != null;
  const moveCursor = (next: number, justPickedScanId?: string) => {
    const clamped = Math.max(0, Math.min(next, entries.length - 1));
    setCursor(clamped);
    const upcomingScanId = entries.find(
      ({ scanId }) => scanId !== justPickedScanId && !pickedScanIds.has(scanId),
    )?.scanId;
    const willBeNextUp = ({ scanId }: PickWalkEntry) => hasNextUp && scanId === upcomingScanId;
    const entry = entries[clamped];
    if (!entry) return;
    const target = willBeNextUp(entry)
      ? nextUpRef.current?.querySelector<HTMLButtonElement>("[data-next-up-pick]")
      : rowRefs.current.get(entry.scanId);
    target?.focus({ preventScroll: true });
  };

  const toggleAndAdvance = (index: number) => {
    const entry = entries[index];
    if (!entry) return;
    const willPick = !pickedScanIds.has(entry.scanId);
    onToggle(entry.scanId, willPick);
    if (willPick) moveCursor(nextUnpickedIndexAfter(index, entry.scanId), entry.scanId);
  };

  useHotkeys({
    pickNext:
      entries.length > 0 ? () => moveCursor(cursor + 1) : undefined,
    pickPrevious:
      entries.length > 0 ? () => moveCursor(cursor - 1) : undefined,
    pickToggle:
      entries.length > 0 && canPick
        ? () => toggleAndAdvance(cursor)
        : undefined,
    pickMissing:
      onMissing && canPick && entries[cursor] && !pickedScanIds.has(entries[cursor].scanId)
        ? () => onMissing(entries[cursor].scanId)
        : undefined,
  });

  const isNextUp = (entry: PickWalkEntry) => hasNextUp && entry.scanId === nextUpScanId;
  const isCursorOnNextUp = entries[cursor] != null && isNextUp(entries[cursor]);
  const tabStopIndex = isCursorOnNextUp
    ? entries.findIndex((entry) => !isNextUp(entry))
    : cursor;

  const pickRow = (entry: PickWalkEntry, index: number) => {
    const picked = pickedScanIds.has(entry.scanId);
    const spot = pickWalkSpotLabel(entry, t);
    const orderLabel = pickWalkOrderLabel(entry, showOrderName, t);
    return (
      <div key={entry.scanId} className="flex items-stretch">
        <Button
          variant="ghost"
          ref={(node) => {
            if (node) {
              rowRefs.current.set(entry.scanId, node);
              return () => {
                rowRefs.current.delete(entry.scanId);
              };
            }
            rowRefs.current.delete(entry.scanId);
          }}
          tabIndex={index === tabStopIndex ? 0 : -1}
          onFocus={() => {
            if (index !== cursor) setCursor(index);
          }}
          data-pick-row={index === cursor ? "active" : undefined}
          aria-pressed={picked}
          disabled={!canPick}
          aria-label={
            entry.orderRef == null
              ? t("orders.pickCopy", { name: entry.card.name })
              : t("orders.pickCopyForOrder", {
                  name: entry.card.name,
                  order: entry.orderRef,
                })
          }
          aria-describedby={isMobile ? undefined : `${spotIdPrefix}-${entry.scanId}`}
          className={cn(
            "h-auto min-w-0 flex-1 items-center justify-start gap-2.5 rounded-none p-2 text-start max-md:h-auto max-md:min-h-14 max-md:gap-3 max-md:p-3",
            index === cursor && "bg-foreground/6 ring-1 ring-inset ring-ring",
            picked && "text-foreground/60",
          )}
          onClick={(event) => {
            const isKeyboardClick = event.detail === 0;
            if (isKeyboardClick) toggleAndAdvance(index);
            else onToggle(entry.scanId, !picked);
          }}
        >
          {picked ? (
            <IconCircleCheckFilled className="size-4 shrink-0 text-success-foreground" />
          ) : (
            <IconCircle className="size-4 shrink-0 text-foreground/30" />
          )}
          {!isMobile && (
            <span
              id={`${spotIdPrefix}-${entry.scanId}`}
              className="w-20 shrink-0 truncate text-sm font-semibold text-primary tabular-nums"
            >
              {spot}
            </span>
          )}
          <CardThumbnail
            image={entry.card.image}
            previewName={entry.card.name}
            className="w-8 shrink-0 max-md:w-12"
          />
          <span className="flex min-w-0 flex-1 flex-col items-start gap-0.5">
            <span
              className={cn(
                "w-full truncate text-sm font-medium",
                picked && "line-through decoration-1",
              )}
            >
              {entry.card.name}
            </span>
            {isMobile && (
              <span className="w-full truncate text-sm font-semibold text-primary tabular-nums">
                {spot}
              </span>
            )}
            <span className="w-full truncate text-xs text-foreground/70">
              {pickWalkPrintingLabel(entry, t)}
              {orderLabel ? ` · ${orderLabel}` : ""}
            </span>
          </span>
        </Button>
        {onMissing && canPick && !picked && (
          <Button
            variant="ghost"
            size="icon"
            className="mr-1 shrink-0 self-center"
            aria-label={t("orders.pickWalk.cantFindCard", {
              name: entry.card.name,
            })}
            title={t("orders.pickWalk.cantFindCard", {
              name: entry.card.name,
            })}
            onClick={() => onMissing(entry.scanId)}
          >
            <IconEyeOff />
          </Button>
        )}
      </div>
    );
  };

  let indexOffset = 0;
  return (
    <div className="flex flex-col gap-4">
      {hasNextUp && <div ref={nextUpRef}>{renderNextUp(isCursorOnNextUp)}</div>}
      {stops.map((stop) => {
        const pickedInStop = stop.entries.filter((entry) =>
          pickedScanIds.has(entry.scanId),
        ).length;
        const isDone = pickedInStop === stop.entries.length;
        const startIndex = indexOffset;
        indexOffset += stop.entries.length;
        return (
          <section
            key={stop.stopKey}
            className="flex flex-col gap-1.5"
            aria-label={pickWalkPlaceTitle(stop, t)}
          >
            <Heading className="flex items-center gap-2 font-heading text-sm font-semibold">
              {isDone ? (
                <IconCircleCheckFilled className="size-4 shrink-0 text-success-foreground" />
              ) : (
                <IconBox className="size-4 shrink-0 text-foreground/70" />
              )}
              <span className="min-w-0 flex-1 truncate">
                {pickWalkPlaceTitle(stop, t)}
              </span>
              <span className="shrink-0 text-xs font-normal tabular-nums text-foreground/70">
                {t("orders.pickWalk.stopProgress", {
                  picked: pickedInStop,
                  total: stop.entries.length,
                })}
              </span>
              {onOpenBox && stop.locationGuid != null && (
                <Button
                  variant="ghost"
                  size="icon"
                  className="shrink-0"
                  aria-label={t("orders.pickWalk.openBox", { location: stop.locationName })}
                  title={t("orders.pickWalk.openBox", { location: stop.locationName })}
                  onClick={() => onOpenBox(stop)}
                >
                  <IconBoxSeam />
                </Button>
              )}
              {onSorterPick && canPick && stop.locationGuid != null && (
                <Button
                  variant="outline"
                  size="sm"
                  className="shrink-0 max-md:h-7 max-md:px-2 max-md:text-xs"
                  title={t("orders.sorterPick.stopButtonHint", {
                    location: stop.locationName,
                  })}
                  onClick={() => onSorterPick(stop)}
                >
                  <IconArrowsSort />
                  {t("orders.sorterPick.stopButton")}
                </Button>
              )}
            </Heading>
            {!stop.entries.every(isNextUp) && (
              <div className="flex flex-col divide-y divide-border overflow-hidden rounded-card border bg-card">
                {stop.entries.map((entry, entryIndex) =>
                  isNextUp(entry) ? null : pickRow(entry, startIndex + entryIndex),
                )}
              </div>
            )}
          </section>
        );
      })}
    </div>
  );
}
