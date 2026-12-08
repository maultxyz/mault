import { EmptyState } from "@/components/empty-state";
import { HotkeyHint } from "@/components/hotkey-hint";
import { Button } from "@/components/ui/button";
import { ButtonGroup } from "@/components/ui/button-group";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { CardSearchPicker } from "@/features/cards/components/card-search-picker";
import { CardSearchResultSkeletonGrid } from "@/features/cards/components/card-search-result-skeleton-grid";
import { unmatchedCardsPageQueryOptions } from "@/features/collections/api/collection-cards";
import { invalidateUnmatchedCards } from "@/features/collections/lib/card-page-cache";
import { useScannedCards } from "@/features/scanner/api/use-scanned-cards";
import { UnmatchedCardImage } from "@/features/scanner/components/unmatched-card-image";
import { UnmatchedDiagnosticsDetails } from "@/features/scanner/components/unmatched-diagnostics-details";
import { useHotkeys } from "@/hooks/use-hotkeys";
import { HOTKEY_PRIORITY_OVERRIDE } from "@/lib/constants/hotkeys";
import type { UnmatchedCardDetailProps } from "@/lib/interfaces/scanner";
import { toast } from "@/lib/toast";
import { UNMATCHED_PAGE_SIZE, type PlayingCard } from "@magic-vault/shared";
import {
  IconChecks,
  IconChevronDown,
  IconChevronUp,
  IconPlayerSkipForward,
  IconSwitchHorizontal,
  IconTrash,
  IconX,
} from "@tabler/icons-react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { appLocale } from "@/lib/format";

export function UnmatchedCardDetail({
  collectionGuid,
  index,
  onIndexChange,
  onClose,
  canIdentify,
  onRemove,
}: UnmatchedCardDetailProps) {
  const { t } = useTranslation("scanner");
  const queryClient = useQueryClient();
  const { identifyUnmatchedCard } = useScannedCards();
  const [isBusy, setIsBusy] = useState(false);
  const [backSideScanId, setBackSideScanId] = useState<string | null>(null);
  const [topResult, setTopResult] = useState<PlayingCard | null>(null);
  const page = Math.floor(index / UNMATCHED_PAGE_SIZE) + 1;
  const { data, isPlaceholderData } = useQuery(
    unmatchedCardsPageQueryOptions(collectionGuid, page),
  );
  const isCurrent = !!data && !isPlaceholderData;
  const total = data?.total ?? 0;
  const entry = isCurrent
    ? (data.cards[index % UNMATCHED_PAGE_SIZE] ?? null)
    : null;
  const isDone = isCurrent && index >= total;
  const showsBackSide =
    !!entry?.capturedBackImageUrl && backSideScanId === entry.scanId;
  const toggleSideLabel = showsBackSide
    ? t("unmatchedCardsPanel.showFrontSide")
    : t("unmatchedCardsPanel.showBackSide");
  const hasPrev = index > 0 && total > 0;
  const hasNext = !!entry && index + 1 < total;

  const goPrev = () => onIndexChange(Math.min(index, total) - 1);
  const goNext = () => onIndexChange(index + 1);

  const handleIdentify = async (card: PlayingCard) => {
    if (!entry || isBusy) return;
    setIsBusy(true);
    const added = await identifyUnmatchedCard(entry.scanId, card);
    if (added) {
      toast.success(t("unmatchedCardsPanel.identified", { name: card.name }));
      await invalidateUnmatchedCards(queryClient, collectionGuid);
    } else {
      toast.error(t("unmatchedCardsPanel.identifyFailed"));
    }
    setIsBusy(false);
  };

  const handleRemove = async () => {
    if (!entry || !onRemove || isBusy) return;
    setIsBusy(true);
    const removed = await onRemove(entry.scanId);
    if (!removed) toast.error(t("unmatchedCardsPanel.removeFailed"));
    await invalidateUnmatchedCards(queryClient, collectionGuid);
    setIsBusy(false);
  };

  useHotkeys(
    {
      cardPrevious: hasPrev ? goPrev : undefined,
      cardNext: hasNext ? goNext : undefined,
      reviewAccept:
        canIdentify && topResult ? () => void handleIdentify(topResult) : undefined,
      cardRemove: entry && onRemove ? () => void handleRemove() : undefined,
      cardClose: onClose,
    },
    !isBusy,
    HOTKEY_PRIORITY_OVERRIDE,
  );

  const nearestName =
    entry?.diagnostics?.search?.candidates[0]?.name ?? undefined;

  return (
    <div className="flex min-h-0 min-w-0 flex-1 flex-col">
      <div className="sticky top-0 z-10 flex items-center justify-between gap-1.5 border-b bg-background/80 p-2 backdrop-blur-2xl">
        <ButtonGroup className="shrink-0">
          <Button
            size="icon"
            variant="outline"
            onClick={goPrev}
            disabled={!hasPrev || isBusy}
            aria-label={t("unmatchedCardsPanel.previous")}
          >
            <IconChevronUp />
          </Button>
          <Button
            size="icon"
            variant="outline"
            onClick={goNext}
            disabled={!hasNext || isBusy}
            aria-label={t("unmatchedCardsPanel.next")}
          >
            <IconChevronDown />
          </Button>
        </ButtonGroup>
        <Button
          size="icon"
          variant="ghost"
          className="shrink-0"
          onClick={onClose}
          aria-label={t("unmatchedCardsPanel.backToGrid")}
          title={t("unmatchedCardsPanel.backToGrid")}
        >
          <IconX />
        </Button>
      </div>

      <div className="@container flex flex-1 flex-col gap-6 md:gap-2 p-6">
        {isDone ? (
          <EmptyState
            icon={IconChecks}
            title={t("unmatchedCardsPanel.reviewDone")}
            description={t("unmatchedCardsPanel.reviewDoneDescription")}
            action={
              <Button variant="outline" onClick={onClose}>
                {t("unmatchedCardsPanel.backToGrid")}
              </Button>
            }
            className="flex-1"
          />
        ) : !entry ? (
          <>
            <div className="flex min-w-0 flex-col gap-1.5">
              <Skeleton className="h-4 w-48 rounded-sm" />
              <Skeleton className="h-3.5 w-40 rounded-sm" />
            </div>
            <div className="flex flex-col gap-6 md:gap-2 @2xl:flex-row">
              <div className="flex w-full flex-none flex-col gap-3 @2xl:w-64">
                <Skeleton className="aspect-[2.5/3.5] w-48 rounded-lg @2xl:w-full" />
              </div>
              <div className="flex min-w-0 flex-1 flex-col gap-3">
                <Skeleton className="h-3.5 w-3/4 rounded-sm" />
                <div className="flex gap-2">
                  <Skeleton className="h-7 flex-1 rounded-lg max-md:h-11" />
                  <Skeleton className="h-7 w-24 shrink-0 rounded-lg max-md:h-11" />
                  <Skeleton className="h-7 w-24 shrink-0 rounded-lg max-md:h-11" />
                </div>
                <CardSearchResultSkeletonGrid count={6} />
              </div>
            </div>
          </>
        ) : (
          <>
            <div className="min-w-0">
              <div className="flex items-baseline gap-2">
                <h2 className="truncate text-base font-semibold">
                  {entry.diagnostics
                    ? t(`unmatchedCardsPanel.reasons.${entry.diagnostics.reason}`)
                    : t("unmatchedCardsPanel.imageAlt")}
                </h2>
                <span className="shrink-0 text-xs text-foreground/70">
                  {index + 1} / {total}
                </span>
              </div>
              <p className="truncate text-sm text-foreground/70">
                {[
                  entry.binNumber != null
                    ? t("mobileMonitor.bin", { number: entry.binNumber })
                    : null,
                  new Date(entry.scannedAt).toLocaleString(appLocale()),
                ]
                  .filter(Boolean)
                  .join(" · ")}
              </p>
            </div>

            <div className="flex flex-col gap-6 md:gap-2 @2xl:flex-row">
              <div className="flex w-full flex-none flex-col gap-3 @2xl:w-64">
                {entry.capturedBackImageUrl && (
                  <div className="flex w-48 items-center justify-between gap-1.5 @2xl:w-full">
                    <p className="text-xs text-foreground/70">
                      {showsBackSide
                        ? t("unmatchedCardsPanel.backSide")
                        : t("unmatchedCardsPanel.frontSide")}
                    </p>
                    <Tooltip>
                      <TooltipTrigger
                        render={
                          <Button
                            variant="ghost"
                            size="icon"
                            aria-label={toggleSideLabel}
                            aria-pressed={showsBackSide}
                            onClick={() =>
                              setBackSideScanId(showsBackSide ? null : entry.scanId)
                            }
                          >
                            <IconSwitchHorizontal />
                          </Button>
                        }
                      />
                      <TooltipContent>{toggleSideLabel}</TooltipContent>
                    </Tooltip>
                  </div>
                )}
                <UnmatchedCardImage
                  entry={entry}
                  showsBackSide={showsBackSide}
                  className="w-48 rounded-lg @2xl:w-full"
                />
                {entry.diagnostics ? (
                  <UnmatchedDiagnosticsDetails
                    diagnostics={entry.diagnostics}
                    className="w-full px-0"
                  />
                ) : (
                  !entry.capturedImageUrl && (
                    <p className="text-sm text-foreground/70">
                      {t("unmatchedCardsPanel.noImage")}
                    </p>
                  )
                )}
              </div>

              <div className="flex min-w-0 flex-1 flex-col gap-3">
                <p className="text-sm text-foreground/70">
                  {canIdentify
                    ? t("unmatchedCardsPanel.reviewIdentifyHint")
                    : t("unmatchedCardsPanel.reviewReadOnlyHint")}
                </p>
                {canIdentify && (
                  <CardSearchPicker
                    key={entry.scanId}
                    collectionGuid={collectionGuid}
                    initialQuery={nearestName}
                    disabled={isBusy}
                    onSelect={(card) => void handleIdentify(card)}
                    onTopResultChange={setTopResult}
                  />
                )}
                {canIdentify && topResult && (
                  <p className="flex items-center gap-1.5 text-xs text-foreground/70">
                    {t("unmatchedCardsPanel.enterPicks", { name: topResult.name })}
                    <HotkeyHint id="reviewAccept" />
                  </p>
                )}
              </div>
            </div>
          </>
        )}
      </div>

      {entry && (
        <div className="sticky bottom-0 z-10 shrink-0 border-t bg-background/80 p-2 backdrop-blur-2xl">
          <div className="flex w-full flex-wrap items-center gap-1.5">
            <Button disabled={!hasNext || isBusy} onClick={goNext}>
              <IconPlayerSkipForward />
              {t("unmatchedCardsPanel.skip")}
              <HotkeyHint id="cardNext" />
            </Button>
            {onRemove && (
              <Button
                variant="destructive"
                disabled={isBusy}
                onClick={() => void handleRemove()}
              >
                <IconTrash />
                {t("unmatchedCardsPanel.remove")}
                <HotkeyHint id="cardRemove" />
              </Button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
