import { LoadErrorCallout } from "@/components/load-error-callout";
import { CardImage } from "@/components/card-image";
import { Callout } from "@/components/callout";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import type {
  ReviewQueueListProps,
  ReviewQueueRowProps,
} from "@/lib/interfaces/cards";
import { sidebarItemClassName } from "@/lib/sidebar-item";
import { cn } from "@/lib/utils";
import {
  IconCircleCheckFilled,
  IconCircleDashed,
  IconTrash,
  IconX,
} from "@tabler/icons-react";
import { useEffect, useRef } from "react";
import { useTranslation } from "react-i18next";

function ReviewQueueRow({
  entry,
  isCurrent,
  isReviewed,
  isRemoved,
  onOpen,
}: ReviewQueueRowProps) {
  const { t } = useTranslation("cards");
  const rowRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (isCurrent) rowRef.current?.scrollIntoView({ block: "nearest" });
  }, [isCurrent]);

  return (
    <button
      ref={rowRef}
      type="button"
      disabled={isRemoved}
      aria-current={isCurrent || undefined}
      onClick={onOpen}
      className={cn(
        sidebarItemClassName({ isActive: isCurrent }),
        "h-auto w-full justify-start gap-2 px-1.5 py-1 text-left",
      )}
    >
      {isRemoved ? (
        <IconTrash
          role="img"
          aria-label={t("reviewQueue.statusRemoved")}
          className="size-4 shrink-0 text-foreground/70"
        />
      ) : isReviewed ? (
        <IconCircleCheckFilled
          role="img"
          aria-label={t("technicalDetails.reviewed")}
          className="size-4 shrink-0 text-success-foreground"
        />
      ) : (
        <IconCircleDashed
          role="img"
          aria-label={t("reviewQueue.statusPending")}
          className="size-4 shrink-0 text-foreground/70"
        />
      )}
      <div className="aspect-[2.5/3.5] w-7 shrink-0 overflow-hidden rounded-sm bg-muted">
        {entry.card.image?.small && (
          <CardImage src={entry.card.image.small} alt="" />
        )}
      </div>
      <div className="flex min-w-0 flex-1 flex-col">
        <span
          className={cn(
            "truncate text-control font-medium",
            (isReviewed || isRemoved) && "text-foreground/70",
            isRemoved && "line-through",
          )}
        >
          {entry.card.name}
        </span>
        <span className="truncate text-xs text-foreground/70 tabular-nums">
          {entry.card.set.toUpperCase()} #{entry.card.collectorNumber}
        </span>
      </div>
    </button>
  );
}

export function ReviewQueueList({
  cards,
  totalCards,
  isPending,
  isError,
  onRetry,
  currentScanId,
  reviewedScanIds,
  removedScanIds,
  onOpen,
  onExit,
}: ReviewQueueListProps) {
  const { t } = useTranslation("cards");
  const checkedCount = cards.filter(
    (entry) =>
      reviewedScanIds.has(entry.scanId) || removedScanIds.has(entry.scanId),
  ).length;
  const notShownCount = Math.max(0, totalCards - cards.length);

  return (
    <div className="flex size-full flex-col bg-muted/50">
      <div className="flex shrink-0 items-start gap-2 border-b p-2">
        <div className="min-w-0 flex-1">
          <h2 className="truncate font-heading text-sm font-semibold">
            {t("reviewQueue.title")}
          </h2>
          <p role="status" className="text-xs tabular-nums text-foreground/70">
            {isPending
              ? " "
              : t("reviewQueue.progress", {
                  checked: checkedCount,
                  total: cards.length,
                })}
          </p>
        </div>
        <Button
          size="icon"
          variant="ghost"
          onClick={onExit}
          aria-label={t("reviewQueue.exit")}
          title={t("reviewQueue.exit")}
        >
          <IconX />
        </Button>
      </div>
      {cards.length > 0 && (
        <div className="h-1 w-full shrink-0 bg-foreground/6">
          <div
            className="h-full bg-success transition-[width] motion-reduce:transition-none"
            style={{ width: `${(checkedCount / cards.length) * 100}%` }}
          />
        </div>
      )}
      <div className="min-h-0 flex-1 overflow-y-auto p-1.5">
        {isError ? (
          onRetry ? (
            <LoadErrorCallout message={t("reviewQueue.loadFailed")} onRetry={onRetry} />
          ) : (
            <Callout variant="error">{t("reviewQueue.loadFailed")}</Callout>
          )
        ) : isPending ? (
          <div role="status" aria-busy="true" className="flex flex-col gap-0.5">
            <span className="sr-only">{t("a11y.loading", { ns: "common" })}</span>
            {Array.from({ length: 8 }).map((_, index) => (
              <div key={index} className="flex items-center gap-2 px-1.5 py-1">
                <Skeleton className="size-4 shrink-0 rounded-full" />
                <Skeleton className="aspect-[2.5/3.5] w-7 shrink-0 rounded-sm" />
                <div className="flex min-w-0 flex-1 flex-col gap-1">
                  <Skeleton className="h-3 w-3/4 rounded-sm" />
                  <Skeleton className="h-3 w-1/3 rounded-sm" />
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="flex flex-col gap-0.5">
            {cards.map((entry) => (
              <ReviewQueueRow
                key={entry.scanId}
                entry={entry}
                isCurrent={entry.scanId === currentScanId}
                isReviewed={reviewedScanIds.has(entry.scanId)}
                isRemoved={removedScanIds.has(entry.scanId)}
                onOpen={() => onOpen(entry.scanId)}
              />
            ))}
            {notShownCount > 0 && (
              <p className="px-1.5 py-2 text-xs text-foreground/70">
                {t("reviewQueue.notShown", { count: notShownCount })}
              </p>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
