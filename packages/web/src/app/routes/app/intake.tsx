import { EmptyState } from "@/components/empty-state";
import { LoadErrorCallout } from "@/components/load-error-callout";
import { MobilePageHeader } from "@/components/mobile-page-header";
import { Button } from "@/components/ui/button";
import { DrawerTitle } from "@/components/ui/drawer";
import { MobileCardDrawer } from "@/features/cards/components/mobile-card-drawer";
import {
  intakeLotQueryOptions,
  intakeLotsQueryOptions,
  fetchIntakeUnreviewedCardPage,
  intakeUnreviewedCardsQueryOptions,
} from "@/features/business/api/business";
import { useBusinessAccess } from "@/features/business/api/use-business";
import { BusinessUpgradeCallout } from "@/features/business/components/business-upgrade-callout";
import { IntakeCardDetail } from "@/features/business/components/intake-card-detail";
import { CardDetailOverlay } from "@/features/cards/components/card-detail-overlay";
import { useEffectiveCardDetailViewMode } from "@/hooks/use-card-detail-view-mode";
import { IntakeLotDetail } from "@/features/business/components/intake-lot-detail";
import { BuyStartDialog } from "@/features/business/components/buy-start-dialog";
import { BusinessTour } from "@/features/business/components/business-tour";
import { BUSINESS_BUYS_TOUR } from "@/features/business/lib/business-tours";
import { IntakeLotList } from "@/features/business/components/intake-lot-list";
import { UnmovedBuysCallout } from "@/features/business/components/unmoved-buys-callout";
import { ListSearchInput } from "@/components/list-search-input";
import { BusinessMobileSectionTabs } from "@/features/business/components/business-mobile-section-tabs";
import { BusinessSplitView } from "@/features/business/components/business-split-view";
import { BusinessPageHeader } from "@/features/business/components/business-page-header";
import { useIsMobile } from "@/hooks/use-is-mobile";
import { useServerPagedList } from "@/hooks/use-server-paged-list";
import {
  MOBILE_CIRCLE_BUTTON_CLASS,
  MOBILE_NAV_SCROLL_PADDING_CLASS,
} from "@/lib/constants/nav";
import { cn } from "@/lib/utils";
import {
  INTAKE_CARD_PARAM,
  INTAKE_LOT_PARAM,
  INTAKE_REVIEW_PARAM,
} from "@/lib/constants/business";
import { useReviewLayout } from "@/features/cards/api/use-card-view-preferences";
import { ReviewGrid } from "@/features/cards/components/review-grid";
import { CARD_REVIEW_GRID_PARAM_VALUE } from "@/lib/constants/cards";
import { IconCash, IconPlus } from "@tabler/icons-react";
import { useQuery } from "@tanstack/react-query";
import {
  BUSINESS_LIST_SEARCH_MAX_LENGTH,
  INTAKE_LOT_STATUSES,
  type IntakeLotStatus,
} from "@magic-vault/shared";
import { BusinessListFilters, BusinessStatusFilter } from "@/features/business/components/business-status-filter";
import { useCallback, useState } from "react";
import { useTranslation } from "react-i18next";
import { useSearchParams } from "react-router-dom";

export default function IntakePage() {
  const { t } = useTranslation("business");
  const { t: tCards } = useTranslation("cards");
  const isMobile = useIsMobile();
  const { orgId, access } = useBusinessAccess();
  const [searchParams, setSearchParams] = useSearchParams();
  const selectedParam = searchParams.get(INTAKE_LOT_PARAM);
  const [listSearch, setListSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<IntakeLotStatus | null>(null);
  const debouncedListSearch = listSearch.trim();
  const {
    items: lots,
    pagination,
    isLoading,
    isError,
    refetch,
  } = useServerPagedList(
    (request) => intakeLotsQueryOptions(orgId, request),
    selectedParam,
    debouncedListSearch,
    statusFilter ?? "",
  );
  const listSearchInput = (
    <div data-tour="intake-list">
      <BusinessListFilters
        search={
          <ListSearchInput
            value={listSearch}
            onChange={setListSearch}
            placeholder={t("search.intakePlaceholder")}
            maxLength={BUSINESS_LIST_SEARCH_MAX_LENGTH}
          />
        }
        filter={
          <BusinessStatusFilter<IntakeLotStatus>
            statuses={INTAKE_LOT_STATUSES}
            value={statusFilter}
            onChange={setStatusFilter}
            labelOf={(status) => t(`status.${status}`)}
          />
        }
      />
    </div>
  );
  const canOpenIntakes = !!access && !access.isLocked && access.canOpenIntakes;
  const [createOpen, setCreateOpen] = useState(false);
  const selectedGuid = isMobile
    ? (selectedParam ?? undefined)
    : (selectedParam ?? lots[0]?.guid);
  const openScanId = searchParams.get(INTAKE_CARD_PARAM);
  const [shownScanId, setShownScanId] = useState(openScanId);
  if (openScanId && openScanId !== shownScanId) setShownScanId(openScanId);
  const reviewParam = searchParams.get(INTAKE_REVIEW_PARAM);
  const isReviewing = reviewParam === "1";
  const detailViewMode = useEffectiveCardDetailViewMode(isReviewing);
  const isGridReviewing =
    !!selectedGuid &&
    !openScanId &&
    reviewParam === CARD_REVIEW_GRID_PARAM_VALUE;
  const [, setReviewLayout] = useReviewLayout();
  const { data: selectedLot } = useQuery(intakeLotQueryOptions(selectedGuid));
  const reviewGridPage = useQuery(
    intakeUnreviewedCardsQueryOptions(selectedGuid, isGridReviewing),
  );
  const loadIntakeReviewCardPage = selectedGuid
    ? (page: number) => fetchIntakeUnreviewedCardPage(selectedGuid, page)
    : undefined;

  const select = (guid: string | null) =>
    setSearchParams(guid ? { [INTAKE_LOT_PARAM]: guid } : {}, {
      replace: true,
    });

  const openCard = (scanId: string, review = isReviewing) => {
    if (!selectedGuid) return;
    setSearchParams(
      {
        [INTAKE_LOT_PARAM]: selectedGuid,
        [INTAKE_CARD_PARAM]: scanId,
        ...(review ? { [INTAKE_REVIEW_PARAM]: "1" } : {}),
      },
      { replace: true },
    );
  };

  const openReviewGrid = () => {
    if (!selectedGuid) return;
    setReviewLayout("grid");
    setSearchParams(
      {
        [INTAKE_LOT_PARAM]: selectedGuid,
        [INTAKE_REVIEW_PARAM]: CARD_REVIEW_GRID_PARAM_VALUE,
      },
      { replace: true },
    );
  };

  const closeCard = useCallback(() => {
    setSearchParams(selectedGuid ? { [INTAKE_LOT_PARAM]: selectedGuid } : {}, {
      replace: true,
    });
  }, [selectedGuid, setSearchParams]);

  const createDialog = (
    <BuyStartDialog open={createOpen} onOpenChange={setCreateOpen} onStarted={select} />
  );
  const newIntakeButton = (
    <Button disabled={!canOpenIntakes} onClick={() => setCreateOpen(true)}>
      <IconPlus />
      {t("intake.new")}
    </Button>
  );
  const hasNoIntakes = !isLoading && lots.length === 0 && !debouncedListSearch && statusFilter === null;

  if (isMobile) {
    if (isGridReviewing) {
      return (
        <div className="flex min-h-0 flex-1 flex-col overflow-y-auto">
          <h1 className="sr-only">{t("views.intake")}</h1>
          <ReviewGrid
            cards={reviewGridPage.data?.cards ?? []}
            total={reviewGridPage.data?.total ?? 0}
            loadReviewCardPage={loadIntakeReviewCardPage}
            isLoading={reviewGridPage.isPending}
            isError={reviewGridPage.isError}
            onOpenOneByOne={(card) => {
              setReviewLayout("single");
              openCard(card.scanId, true);
            }}
            onClose={closeCard}
          />
        </div>
      );
    }
    if (selectedGuid) {
      return (
        <div className="relative flex min-h-0 flex-1 flex-col">
          <MobilePageHeader
            title={t("views.intake")}
            onBack={() => select(null)}
            actions={
              <BusinessTour tour={BUSINESS_BUYS_TOUR} className={MOBILE_CIRCLE_BUTTON_CLASS} />
            }
          />
          <div
            className={cn(
              "flex min-h-0 flex-1 flex-col overflow-y-auto p-4",
              MOBILE_NAV_SCROLL_PADDING_CLASS,
            )}
          >
            <div className="flex flex-1 flex-col gap-4">
              {access?.isLocked && <BusinessUpgradeCallout />}
              <IntakeLotDetail
                key={selectedGuid}
                guid={selectedGuid}
                onDeleted={() => select(null)}
                onOpenCard={openCard}
                onOpenReviewGrid={openReviewGrid}
              />
            </div>
          </div>
          <MobileCardDrawer open={!!openScanId} onClose={closeCard}>
            <DrawerTitle className="sr-only">
              {tCards("cardDetailPanel.cardDetailsFallback")}
            </DrawerTitle>
            {shownScanId && selectedLot && (
              <div data-vaul-no-drag className="flex min-h-0 flex-1 flex-col">
                <IntakeCardDetail
                  key={shownScanId}
                  lot={selectedLot}
                  scanId={shownScanId}
                  reviewMode={isReviewing}
                  onNavigate={(scanId) => openCard(scanId)}
                  onShowReviewGrid={openReviewGrid}
                  onClose={closeCard}
                />
              </div>
            )}
          </MobileCardDrawer>
        </div>
      );
    }
    return (
      <div className="relative flex min-h-0 flex-1 flex-col">
        <MobilePageHeader
          title={t("views.intake")}
          actions={
            <>
              <BusinessTour tour={BUSINESS_BUYS_TOUR} className={MOBILE_CIRCLE_BUTTON_CLASS} />
              <Button
                variant="ghost"
                className={MOBILE_CIRCLE_BUTTON_CLASS}
                aria-label={t("intake.new")}
                data-tour="intake-new"
                disabled={!canOpenIntakes}
                onClick={() => setCreateOpen(true)}
              >
                <IconPlus />
              </Button>
            </>
          }
        >
          <BusinessMobileSectionTabs view="intake" />
        </MobilePageHeader>
        <div
          className={cn(
            "flex min-h-0 flex-1 flex-col",
            MOBILE_NAV_SCROLL_PADDING_CLASS,
          )}
        >
          <div className="flex min-h-0 flex-1 flex-col gap-4 p-4">
            {access?.isLocked && <BusinessUpgradeCallout />}
            {!hasNoIntakes && listSearchInput}
            <UnmovedBuysCallout />
            <IntakeLotList
              lots={lots}
              pagination={pagination}
              selectedGuid={selectedGuid}
              isLoading={isLoading}
              onSelect={select}
              search={debouncedListSearch}
              isFiltered={statusFilter !== null}
              emptyAction={newIntakeButton}
            />
          </div>
        </div>
        {createDialog}
      </div>
    );
  }

  const intakeCardDetail =
    selectedGuid && openScanId && selectedLot ? (
      <IntakeCardDetail
        lot={selectedLot}
        scanId={openScanId}
        reviewMode={isReviewing}
        onNavigate={(scanId) => openCard(scanId)}
        onShowReviewGrid={openReviewGrid}
        onClose={closeCard}
      />
    ) : null;
  const showsCardPage = !!intakeCardDetail && detailViewMode === "page";

  return (
    <div className="flex flex-1 min-h-0 flex-col overflow-hidden">
      <BusinessPageHeader
        view="intake"
        description={t("intake.description")}
        actions={
          <>
            <BusinessTour tour={BUSINESS_BUYS_TOUR} />
            <Button
              data-tour="intake-new"
              disabled={!canOpenIntakes}
              onClick={() => setCreateOpen(true)}
            >
              <IconPlus />
              {t("intake.new")}
            </Button>
          </>
        }
      />
      <BusinessSplitView
        detailClassName={showsCardPage || isGridReviewing ? "gap-0 p-0" : undefined}
        list={
          <>
            {listSearchInput}
            <UnmovedBuysCallout />
            <IntakeLotList
              lots={lots}
              pagination={pagination}
              selectedGuid={selectedGuid}
              isLoading={isLoading}
              onSelect={select}
              search={debouncedListSearch}
              isFiltered={statusFilter !== null}
            />
          </>
        }
      >
        {showsCardPage ? (
          intakeCardDetail
        ) : isGridReviewing ? (
          <ReviewGrid
            cards={reviewGridPage.data?.cards ?? []}
            total={reviewGridPage.data?.total ?? 0}
            loadReviewCardPage={loadIntakeReviewCardPage}
            isLoading={reviewGridPage.isPending}
            isError={reviewGridPage.isError}
            onOpenOneByOne={(card) => {
              setReviewLayout("single");
              openCard(card.scanId, true);
            }}
            onClose={closeCard}
          />
        ) : (
          <>
            {access?.isLocked && <BusinessUpgradeCallout />}
            {selectedGuid ? (
              <IntakeLotDetail
                key={selectedGuid}
                guid={selectedGuid}
                onDeleted={() => select(null)}
                onOpenCard={openCard}
                onOpenReviewGrid={openReviewGrid}
              />
            ) : (
              !isLoading &&
              (isError && lots.length === 0 ? (
                <LoadErrorCallout
                  message={t("errors.loadFailed")}
                  onRetry={refetch}
                />
              ) : hasNoIntakes ? (
                <EmptyState
                  icon={IconCash}
                  title={t("intake.emptyTitle")}
                  description={t("intake.emptyDescription")}
                  action={newIntakeButton}
                />
              ) : (
                <EmptyState
                  icon={IconCash}
                  title={t("intake.pickTitle")}
                  description={t("intake.pickDescription")}
                />
              ))
            )}
          </>
        )}
      </BusinessSplitView>
      {detailViewMode !== "page" && (
        <CardDetailOverlay
          mode={detailViewMode}
          open={!!intakeCardDetail}
          title={tCards("cardDetailPanel.cardDetailsFallback")}
          onClose={closeCard}
        >
          {intakeCardDetail}
        </CardDetailOverlay>
      )}
      {createDialog}
    </div>
  );
}
