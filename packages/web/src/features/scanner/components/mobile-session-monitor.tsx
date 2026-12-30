import { MOBILE_NAV_SCROLL_PADDING_CLASS } from "@/lib/constants/nav";
import { MobilePageHeader } from "@/components/mobile-page-header";
import { Skeleton } from "@/components/ui/skeleton";
import { MobileCardDetailDrawer } from "@/features/scanner/components/mobile-card-detail-drawer";
import { SessionErrorsPanel } from "@/features/scanner/components/session-errors-panel";
import { UnmatchedCardsGridDialog } from "@/features/scanner/components/unmatched-cards-grid-dialog";
import {
  clearUnmatchedScans,
  removeUnmatchedScan,
} from "@/features/collections/api/collections";
import { useCollections } from "@/features/collections/api/use-collections";
import { MobileMonitorCards } from "@/features/scanner/components/mobile-monitor-cards";
import type { MobileSessionMonitorProps } from "@/lib/interfaces/scanner";
import { cn } from "@/lib/utils";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toReviewGridCard } from "@magic-vault/shared";
import { useReviewLayout, useSwipeReviewEnabled } from "@/features/cards/api/use-card-view-preferences";
import { ReviewGrid } from "@/features/cards/components/review-grid";
import {
  collectionCardsPageQueryOptions,
  fetchCollectionReviewCardPage,
} from "@/features/collections/api/collection-cards";
import { CARD_REVIEW_GRID_PARAM_VALUE } from "@/lib/constants/cards";
import {
  MONITOR_NEEDS_REVIEW_CARDS_QUERY,
  MONITOR_OPEN_CARD_PARAM,
  MONITOR_REVIEW_ONE_BY_ONE_PARAM_VALUE,
  MONITOR_REVIEW_PARAM,
} from "@/lib/constants/scanner";
import { toast } from "@/lib/toast";
import { useTranslation } from "react-i18next";

export function MobileSessionMonitor({
  session,
  cards,
  collectionGuid,
  header,
  toolbarLeading,
  notice,
  binCount,
  canEditCards,
  backHref,
}: MobileSessionMonitorProps) {
  const { t } = useTranslation("scanner");
  const { t: tCards } = useTranslation("cards");
  const queryClient = useQueryClient();
  const [unmatchedOpen, setUnmatchedOpen] = useState(false);
  const [unmatchedOpenIndex, setUnmatchedOpenIndex] = useState<number | null>(
    null,
  );
  const [searchParams, setSearchParams] = useSearchParams();
  const reviewParam = searchParams.get(MONITOR_REVIEW_PARAM);
  const reviewingGrid = reviewParam === CARD_REVIEW_GRID_PARAM_VALUE;
  const reviewing = reviewParam !== null && !reviewingGrid;
  const [reviewLayout, setReviewLayout] = useReviewLayout();
  const isSwipeReviewEnabled = useSwipeReviewEnabled();
  const { collection, status, unmatchedCount, errors } = session;
  const { collections } = useCollections();
  const currentCollection =
    collections.find((candidate) => candidate.guid === collectionGuid) ?? collection;
  const { openScanId, setOpenScanId } = cards;
  const isDisconnected = status === "error" || status === "closed";

  const showCardAndReview = useCallback(
    (scanId: string | null, review: string | null) => {
      setSearchParams(
        (previous) => {
          const next = new URLSearchParams(previous);
          if (scanId) next.set(MONITOR_OPEN_CARD_PARAM, scanId);
          else next.delete(MONITOR_OPEN_CARD_PARAM);
          if (review) next.set(MONITOR_REVIEW_PARAM, review);
          else next.delete(MONITOR_REVIEW_PARAM);
          return next;
        },
        { replace: true },
      );
    },
    [setSearchParams],
  );

  const handleCloseCard = useCallback(
    () => showCardAndReview(null, null),
    [showCardAndReview],
  );

  const reviewGridPage = useQuery({
    ...collectionCardsPageQueryOptions(
      collectionGuid,
      MONITOR_NEEDS_REVIEW_CARDS_QUERY,
      0,
    ),
    enabled: reviewingGrid,
    placeholderData: undefined,
  });
  const reviewGridCards = useMemo(
    () =>
      (reviewGridPage.data?.items ?? []).map((entry) =>
        toReviewGridCard(collectionGuid, entry),
      ),
    [collectionGuid, reviewGridPage.data],
  );

  const openReviewGrid = useCallback(() => {
    setReviewLayout("grid");
    showCardAndReview(null, CARD_REVIEW_GRID_PARAM_VALUE);
  }, [setReviewLayout, showCardAndReview]);

  const startOneByOneReview = useCallback(async () => {
    try {
      const page = await queryClient.fetchQuery(
        collectionCardsPageQueryOptions(
          collectionGuid,
          MONITOR_NEEDS_REVIEW_CARDS_QUERY,
          0,
        ),
      );
      const first = page.items[0];
      if (!first) {
        showCardAndReview(null, null);
        toast.info(tCards("review.nothingLeft"));
        return;
      }
      showCardAndReview(first.scanId, MONITOR_REVIEW_ONE_BY_ONE_PARAM_VALUE);
    } catch {
      showCardAndReview(null, null);
      toast.error(tCards("review.startFailed"));
    }
  }, [collectionGuid, queryClient, showCardAndReview, tCards]);

  const startReview = useCallback(() => {
    if (reviewLayout === "grid") openReviewGrid();
    else void startOneByOneReview();
  }, [reviewLayout, openReviewGrid, startOneByOneReview]);

  const reviewAwaitsFirstCard = reviewing && !openScanId;
  const startOneByOneReviewRef = useRef(startOneByOneReview);
  startOneByOneReviewRef.current = startOneByOneReview;
  const openReviewGridRef = useRef(openReviewGrid);
  openReviewGridRef.current = openReviewGrid;
  useEffect(() => {
    if (reviewing && isSwipeReviewEnabled) openReviewGridRef.current();
    else if (reviewAwaitsFirstCard) void startOneByOneReviewRef.current();
  }, [reviewing, isSwipeReviewEnabled, reviewAwaitsFirstCard]);

  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
      <MobilePageHeader
        title={collection ? collection.name : <Skeleton className="h-6 w-40 rounded-sm" />}
        subtitle={isDisconnected ? t(`mobileMonitor.status.${status}`) : undefined}
        subtitleLeading={<span className="size-2 shrink-0 rounded-full bg-destructive" />}
        backTo={backHref}
        actions={
          (header || toolbarLeading) && (
            <>
              {header}
              {toolbarLeading}
            </>
          )
        }
      />

      {reviewingGrid && canEditCards ? (
        <div
          data-scroll-root
          className={cn(
            "flex min-h-0 flex-1 flex-col overflow-y-auto",
            MOBILE_NAV_SCROLL_PADDING_CLASS,
          )}
        >
          <ReviewGrid
            cards={reviewGridCards}
            total={reviewGridPage.data?.totalCards ?? 0}
            loadReviewCardPage={(page) =>
              fetchCollectionReviewCardPage(
                queryClient,
                collectionGuid,
                MONITOR_NEEDS_REVIEW_CARDS_QUERY,
                page,
              )
            }
            isLoading={reviewGridPage.isPending}
            isError={reviewGridPage.isError}
            onOpenOneByOne={(card) => {
              setReviewLayout("single");
              showCardAndReview(
                card.scanId,
                MONITOR_REVIEW_ONE_BY_ONE_PARAM_VALUE,
              );
            }}
            onClose={handleCloseCard}
          />
        </div>
      ) : (
        <div
          data-scroll-root
          className={cn(
            "min-h-0 flex-1 overflow-y-auto",
            MOBILE_NAV_SCROLL_PADDING_CLASS,
          )}
        >
          {notice}
          {errors.length > 0 && (
            <div className="px-4 pt-4">
              <SessionErrorsPanel errors={errors} />
            </div>
          )}
          <MobileMonitorCards
            collectionGuid={collectionGuid}
            isPrivate={currentCollection?.isPrivate}
            cards={cards}
            status={status}
            binCount={binCount}
            canEditCards={canEditCards}
            onStartReview={startReview}
            unmatchedCount={unmatchedCount}
            onOpenUnmatched={() => {
              setUnmatchedOpenIndex(null);
              setUnmatchedOpen(true);
            }}
          />
        </div>
      )}

      <UnmatchedCardsGridDialog
        open={unmatchedOpen}
        onOpenChange={setUnmatchedOpen}
        openIndex={unmatchedOpenIndex}
        onOpenIndexChange={setUnmatchedOpenIndex}
        collectionGuid={collectionGuid}
        canIdentify={canEditCards}
        onRemove={
          canEditCards
            ? (scanId) => removeUnmatchedScan(collectionGuid, scanId)
            : undefined
        }
        onRemoveAll={
          canEditCards ? () => clearUnmatchedScans(collectionGuid) : undefined
        }
      />

      <MobileCardDetailDrawer
        collectionGuid={collectionGuid}
        collection={collection}
        canEditCards={canEditCards}
        scanId={openScanId}
        reviewMode={reviewing}
        onShowReviewGrid={openReviewGrid}
        onNavigate={(next) => {
          if (next) setOpenScanId(next);
          else handleCloseCard();
        }}
        onReviewComplete={(count) => {
          handleCloseCard();
          toast.success(tCards("review.complete", { count }));
        }}
        onClose={handleCloseCard}
      />
    </div>
  );
}
