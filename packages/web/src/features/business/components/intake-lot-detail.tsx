import { FoilFinishBadge } from "@/features/cards/components/foil-finish-badge";
import { SelectionActionBar } from "@/components/selection-action-bar";
import { SetPricesAction } from "@/features/business/components/set-prices-action";
import {
  SELECTION_ACTION_BAR_BUTTON_CLASS,
  SELECTION_ACTION_BAR_DESTRUCTIVE_BUTTON_CLASS,
} from "@/lib/constants/card-grid";
import { Callout } from "@/components/callout";
import { DeleteDialog } from "@/components/delete-dialog";
import { EmptyState } from "@/components/empty-state";
import { ListPagination } from "@/components/list-pagination";
import { TableSkeleton } from "@/components/table-skeleton";
import { BusinessDetailSkeleton } from "@/features/business/components/business-detail-skeleton";
import { LoadErrorCallout } from "@/components/load-error-callout";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { removeCollectionCards } from "@/features/collections/api/collections";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  deleteIntakeLot,
  fetchNextUnreviewedIntakeCard,
  intakeLotCardsQueryOptions,
  intakeLotQueryOptions,
} from "@/features/business/api/business";
import { useHotkeys } from "@/hooks/use-hotkeys";
import { toast } from "@/lib/toast";
import { cn } from "@/lib/utils";
import {
  useBusinessAccess,
  useBusinessAction,
} from "@/features/business/api/use-business";
import { BuyFinishDialog } from "@/features/business/components/buy-finish-dialog";
import { BuyPerformanceSection } from "@/features/business/components/buy-performance-section";
import { QuickAddDialog } from "@/features/cards/components/quick-add-dialog";
import { IntakeReopenDialog } from "@/features/business/components/intake-reopen-dialog";
import { IntakeCancelDialog } from "@/features/business/components/intake-cancel-dialog";
import { BulkJobCallout } from "@/features/bulk-jobs/components/bulk-job-callout";
import { IntakeGoneCards } from "@/features/business/components/intake-gone-cards";
import { IntakeLotHeader } from "@/features/business/components/intake-lot-header";
import { IntakeNextStep } from "@/features/business/components/intake-next-step";
import { IntakeOfferEditor } from "@/features/business/components/intake-offer-editor";
import { IntakeOfferFigures } from "@/features/business/components/intake-offer-figures";
import { MobileIntakeCardRow } from "@/features/business/components/mobile-intake-card-row";
import { useSaveIntakeOffer } from "@/features/business/api/use-save-intake-offer";
import { AddCardDialog } from "@/features/cards/components/add-card-dialog";
import { IntakeTransferDialog } from "@/features/business/components/intake-transfer-dialog";
import { useCollections } from "@/features/collections/api/use-collections";
import { usePriceSource } from "@/hooks/use-price-source";
import { useReviewLayout } from "@/features/cards/api/use-card-view-preferences";
import {
  BUSINESS_DETAIL_SKELETON_ROWS,
  BUSINESS_STAGE_ICONS,
  INTAKE_CARDS_SKELETON_COLUMNS,
} from "@/lib/constants/business";
import { MOBILE_SCAN_PATH } from "@/lib/constants/nav";
import { toServerPagination } from "@/lib/pagination";
import type {
  IntakeCardAmountMode,
  IntakeLotDetailProps,
} from "@/lib/interfaces/business";
import {
  IconAlertTriangle,
  IconCheck,
  IconCircleCheck,
  IconScan,
  IconX,
} from "@tabler/icons-react";
import { buylistOfferFor } from "@magic-vault/shared";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useIsMobile } from "@/hooks/use-is-mobile";
import { useNavigate } from "react-router-dom";
import { modifierClickSelectHandlers } from "@/lib/modifier-click-select";

export function IntakeLotDetail({
  guid,
  onDeleted,
  onOpenCard,
  onOpenReviewGrid,
}: IntakeLotDetailProps) {
  const { t } = useTranslation("business");
  const isMobile = useIsMobile();
  const { format } = usePriceSource();
  const navigate = useNavigate();
  const { access, settings } = useBusinessAccess();
  const { activateCollection } = useCollections();
  const run = useBusinessAction();
  const {
    data: lot,
    isLoading,
    isError,
    refetch,
  } = useQuery(intakeLotQueryOptions(guid));
  const [cardsPage, setCardsPage] = useState(1);
  const { data: cardsPageData } = useQuery(
    intakeLotCardsQueryOptions(guid, cardsPage),
  );
  const pageCards = cardsPageData?.items ?? [];
  const isAcceptingNow = lot?.bulkJob !== undefined && lot.bulkJob.kind !== "intakeTransfer";
  const [wasAccepting, setWasAccepting] = useState(isAcceptingNow);
  const [hasFinishedInBackground, setHasFinishedInBackground] = useState(false);
  if (lot && isAcceptingNow !== wasAccepting) {
    setWasAccepting(isAcceptingNow);
    if (wasAccepting && lot.status === "accepted") setHasFinishedInBackground(true);
  }
  const [acceptOpen, setAcceptOpen] = useState(false);
  const [cancelOpen, setCancelOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [transferOpen, setTransferOpen] = useState(false);
  const [addCardOpen, setAddCardOpen] = useState(false);
  const [quickAddOpen, setQuickAddOpen] = useState(false);
  const [reopenOpen, setReopenOpen] = useState(false);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  useHotkeys({
    clearSelection: selected.size > 0 ? () => setSelected(new Set()) : undefined,
  });
  const [removeTarget, setRemoveTarget] = useState<string[] | null>(null);
  const [isSelectingOnPhone, setIsSelectingOnPhone] = useState(false);
  const [editingScanId, setEditingScanId] = useState<string | null>(null);
  const { buylist, saveOffer } = useSaveIntakeOffer(guid);

  const [reviewLayout] = useReviewLayout();

  const startReview = async () => {
    if (reviewLayout === "grid") {
      onOpenReviewGrid();
      return;
    }
    let first: string | null;
    try {
      first = await fetchNextUnreviewedIntakeCard(guid);
    } catch (error) {
      console.error("Couldn't load the next card to review", error);
      toast.error(t("errors.generic"));
      return;
    }
    if (first) onOpenCard(first, true);
    else toast.info(t("intake.review.nothingLeft"));
  };

  const openScanner = async (collectionGuid: string) => {
    await activateCollection(collectionGuid);
    navigate(isMobile ? MOBILE_SCAN_PATH : "/app");
  };

  useHotkeys({
    reviewStart:
      lot && lot.cardCount > 0 ? () => void startReview() : undefined,
    intakeOpenScanner:
      lot?.status === "open" && !isAcceptingNow && !lot.collectionDeleted
        ? () => void openScanner(lot.collectionGuid)
        : undefined,
    quickAddCards:
      lot?.status === "open" &&
      !isAcceptingNow &&
      !lot.collectionDeleted &&
      !isMobile &&
      !access?.isLocked
        ? () => setQuickAddOpen(true)
        : undefined,
  });

  if (isLoading || !lot) {
    return (
      <>
        {isError ? (
          <LoadErrorCallout
            message={t("errors.loadFailed")}
            onRetry={() => void refetch()}
          />
        ) : (
          <BusinessDetailSkeleton statTiles={4} statGridClassName="grid-cols-2 sm:grid-cols-4">
            <TableSkeleton
              columns={INTAKE_CARDS_SKELETON_COLUMNS}
              rows={BUSINESS_DETAIL_SKELETON_ROWS}
            />
          </BusinessDetailSkeleton>
        )}
      </>
    );
  }

  const isAccepting = isAcceptingNow;
  const isOpen = lot.status === "open";
  const canChangeLot = isOpen && !isAccepting;
  const usesOffers = lot.sourceType !== "opened";
  const canRemove = canChangeLot;
  const liveSelected = [...selected];
  const allSelected =
    pageCards.length > 0 &&
    pageCards.every((entry) => selected.has(entry.scanId));
  const toggleSelected = (scanId: string, checked: boolean) =>
    setSelected((previous) => {
      const next = new Set(previous);
      if (checked) next.add(scanId);
      else next.delete(scanId);
      return next;
    });
  const belowMinimum = lot.belowMinimumScanIds;
  const minCardValue = settings?.buylist.minCardValue ?? 0;
  const removeCards = async (scanIds: string[]) => {
    setRemoveTarget(null);
    const result = await run(
      () => removeCollectionCards(lot.collectionGuid, scanIds),
      t("intake.remove.done", { count: scanIds.length }),
    );
    if (result) {
      setSelected((previous) => {
        const next = new Set(previous);
        for (const scanId of scanIds) next.delete(scanId);
        return next;
      });
    }
  };
  const showMoney = access?.canViewCosts ?? false;
  const money = (value: number | null) =>
    value == null ? null : format(value);
  const canScan = canChangeLot && !lot.collectionDeleted;
  const isSelectingCards = isMobile ? isSelectingOnPhone && canRemove : canRemove;
  const phoneAmountMode: IntakeCardAmountMode = !showMoney
    ? "none"
    : isOpen
      ? usesOffers
        ? canScan && access?.canEditCosts
          ? "editOffer"
          : "showOffer"
        : "none"
      : "showCost";
  const phoneActionBar = isMobile && !isSelectingOnPhone && canScan && (
      <div className="sticky bottom-[calc(var(--mobile-nav-space,0px)+0.75rem)] z-20 mt-auto flex gap-1.5">
        {access?.canAcceptIntake && lot.cardCount > 0 ? (
          <>
            <Button
              variant="outline"
              className="shadow-popover"
              onClick={() => void openScanner(lot.collectionGuid)}
            >
              <IconScan />
              {t("intake.scanShort")}
            </Button>
            <Button
              className="flex-1 shadow-popover"
              onClick={() => setAcceptOpen(true)}
            >
              <IconCheck />
              {t("scannerBuy.finish")}
            </Button>
          </>
        ) : (
          <Button
            className="flex-1 shadow-popover"
            onClick={() => void openScanner(lot.collectionGuid)}
          >
            <IconScan />
            {t("intake.scanCards")}
          </Button>
        )}
      </div>
  );

  return (
    <div className="flex flex-1 flex-col gap-4 md:gap-3">
      <IntakeLotHeader
        lot={lot}
        isAccepting={isAccepting}
        onReview={() => void startReview()}
        onScan={() => void openScanner(lot.collectionGuid)}
        onAddCard={() => setAddCardOpen(true)}
        onQuickAdd={() => setQuickAddOpen(true)}
        onChangeCollection={() => setTransferOpen(true)}
        onFinish={() => setAcceptOpen(true)}
        onCancel={() => setCancelOpen(true)}
        onDelete={() => setDeleteOpen(true)}
      />

      {lot.bulkJob && <BulkJobCallout job={lot.bulkJob} />}

      {hasFinishedInBackground && lot.status === "accepted" && (
        <Callout
          variant="success"
          icon={IconCircleCheck}
          title={t("intake.acceptProgress.finishedTitle")}
        >
          {t("intake.acceptProgress.finished", { count: lot.cardCount })}
        </Callout>
      )}

      {(lot.customerContact || lot.notes) && (
        <div className="flex flex-col gap-0.5 text-xs">
          {lot.customerContact && <p className="wrap-anywhere">{lot.customerContact}</p>}
          {lot.notes && (
            <p className="max-w-prose whitespace-pre-wrap text-foreground/70">{lot.notes}</p>
          )}
        </div>
      )}

      <div data-tour="intake-next-step" className="flex flex-col empty:hidden">
        <IntakeNextStep
          lot={lot}
          onReview={() => void startReview()}
          onAddCard={() => setAddCardOpen(true)}
          onQuickAdd={() => setQuickAddOpen(true)}
          onTransfer={() => setTransferOpen(true)}
          onReopen={() => setReopenOpen(true)}
        />
      </div>

      {showMoney &&
        (lot.status === "accepted" ? (
          <BuyPerformanceSection lot={lot} />
        ) : (
          (isOpen || lot.cardCount > 0) && <IntakeOfferFigures lot={lot} isLive={isOpen} />
        ))}

      {lot.cardCount === 0 ? (
        lot.status !== "accepted" &&
        !canScan && (
          <EmptyState
            icon={BUSINESS_STAGE_ICONS.intake}
            title={t("intake.noCardsTitle")}
            description={isOpen ? undefined : t("intake.noCardsClosed")}
          />
        )
      ) : (
        <div className="flex flex-col gap-2">
          {isOpen && belowMinimum.length > 0 && (
            <Callout
              variant="warning"
              icon={IconAlertTriangle}
              action={
                canRemove ? (
                  <Button
                    variant="outline"
                    onClick={() => setRemoveTarget(belowMinimum)}
                  >
                    <IconX />
                    {t("intake.belowMinimum.remove", {
                      count: belowMinimum.length,
                    })}
                  </Button>
                ) : undefined
              }
            >
              {t("intake.belowMinimum.notice", {
                count: belowMinimum.length,
                value: format(minCardValue),
              })}
            </Callout>
          )}
          {isMobile ? (
            <>
              <div className="flex items-center gap-2">
                <h3 className="mr-auto font-heading text-sm font-semibold">
                  {t("intake.cardCount", { count: lot.cardCount })}
                </h3>
                {canRemove && (
                  <Button
                    variant="ghost"
                    aria-pressed={isSelectingOnPhone}
                    onClick={() => {
                      setEditingScanId(null);
                      setSelected(new Set());
                      setIsSelectingOnPhone((previous) => !previous);
                    }}
                  >
                    {isSelectingOnPhone ? t("intake.selectDone") : t("intake.select")}
                  </Button>
                )}
              </div>
              <ul data-tour="intake-cards" className="flex flex-col divide-y divide-border rounded-card border bg-card px-3">
                {pageCards.map((entry) => (
                  <MobileIntakeCardRow
                    key={entry.scanId}
                    card={entry}
                    amountMode={phoneAmountMode}
                    showsMarket={showMoney}
                    buylistOffer={buylistOfferFor(entry.marketPrice, buylist)}
                    isEditing={editingScanId === entry.scanId}
                    isSelecting={isSelectingCards}
                    isChecked={selected.has(entry.scanId)}
                    onOpen={() => onOpenCard(entry.scanId, false)}
                    onToggleChecked={() =>
                      toggleSelected(entry.scanId, !selected.has(entry.scanId))
                    }
                    onStartEdit={() => setEditingScanId(entry.scanId)}
                    onCancelEdit={() => setEditingScanId(null)}
                    onSaveOffer={(offer) => {
                      setEditingScanId(null);
                      saveOffer({ card: entry, offer });
                    }}
                  />
                ))}
              </ul>
              <ListPagination
                alignsEnd
                pagination={toServerPagination(cardsPageData, setCardsPage)}
              />
            </>
          ) : (
            <>
              <ListPagination
                alignsEnd
                pagination={toServerPagination(cardsPageData, setCardsPage)}
              />
              <div data-tour="intake-cards">
                <Table>
                  <TableHeader>
                    <TableRow>
                      {canRemove && (
                        <TableHead className="w-8">
                          <Checkbox
                            checked={allSelected}
                            indeterminate={liveSelected.length > 0 && !allSelected}
                            aria-label={t("intake.remove.selectAll")}
                            onCheckedChange={(checked) =>
                              setSelected((previous) => {
                                const next = new Set(previous);
                                for (const entry of pageCards) {
                                  if (checked === true) next.add(entry.scanId);
                                  else next.delete(entry.scanId);
                                }
                                return next;
                              })
                            }
                          />
                        </TableHead>
                      )}
                      <TableHead>{t("table.card")}</TableHead>
                      <TableHead>{t("table.set")}</TableHead>
                      <TableHead>{t("table.condition")}</TableHead>
                      {showMoney && (
                        <>
                          <TableHead className="text-right">
                            {t("table.market")}
                          </TableHead>
                          {(usesOffers || !isOpen) && (
                            <TableHead className="text-right">
                              {t(isOpen ? "table.offer" : "table.cost")}
                            </TableHead>
                          )}
                        </>
                      )}
                      {canRemove && (
                        <TableHead className="w-8">
                          <span className="sr-only">{t("table.actions")}</span>
                        </TableHead>
                      )}
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {pageCards.map((entry) => (
                      <TableRow
                        key={entry.scanId}
                        title={
                          entry.belowMinimum
                            ? t("intake.belowMinimum.rowTitle")
                            : undefined
                        }
                        className={cn(
                          "cursor-pointer",
                          entry.belowMinimum &&
                            "text-foreground/70 [&>td:not(:first-child):not(:last-child)]:line-through",
                        )}
                        {...modifierClickSelectHandlers(
                          canRemove
                            ? () =>
                                toggleSelected(
                                  entry.scanId,
                                  !selected.has(entry.scanId),
                                )
                            : undefined,
                        )}
                        onClick={() => onOpenCard(entry.scanId, false)}
                      >
                        {canRemove && (
                          <TableCell onClick={(e) => e.stopPropagation()}>
                            <Checkbox
                              checked={selected.has(entry.scanId)}
                              aria-label={t("intake.remove.selectRow", {
                                name: entry.card.name,
                              })}
                              onCheckedChange={(checked) =>
                                toggleSelected(entry.scanId, checked === true)
                              }
                            />
                          </TableCell>
                        )}
                        <TableCell className="max-w-64 truncate font-medium">
                          <button
                            type="button"
                            className="max-w-full truncate rounded-sm text-left align-bottom hover:underline"
                            onClick={(e) => {
                              e.stopPropagation();
                              onOpenCard(entry.scanId, false);
                            }}
                          >
                            {entry.card.name}
                          </button>
                          {entry.belowMinimum && (
                            <span className="sr-only">
                              {`, ${t("intake.belowMinimum.rowTitle")}`}
                            </span>
                          )}
                          {entry.isFoil && <FoilFinishBadge className="ml-1.5" />}
                        </TableCell>
                        <TableCell className="text-foreground/70">
                          {entry.card.set.toUpperCase()}{" "}
                          {entry.card.collectorNumber}
                        </TableCell>
                        <TableCell>{entry.condition}</TableCell>
                        {showMoney && (
                          <>
                            <TableCell className="text-right tabular-nums">
                              {money(entry.marketPrice) ?? "-"}
                            </TableCell>
                            {isOpen && !usesOffers ? null : isOpen ? (
                              <TableCell
                                className="py-0 text-right"
                                onClick={(e) => e.stopPropagation()}
                              >
                                {access?.canEditCosts ? <IntakeOfferEditor card={entry} /> : (money(entry.offer) ?? "-")}
                              </TableCell>
                            ) : (
                              <TableCell className="text-right font-medium tabular-nums">
                                {money(entry.acquisitionCost) ?? "-"}
                              </TableCell>
                            )}
                          </>
                        )}
                        {canRemove && (
                          <TableCell className="py-0 text-right">
                            <Button
                              variant="ghost"
                              size="icon"
                              aria-label={t("intake.remove.row", {
                                name: entry.card.name,
                              })}
                              title={t("intake.remove.button")}
                              onClick={(e) => {
                                e.stopPropagation();
                                setRemoveTarget([entry.scanId]);
                              }}
                            >
                              <IconX />
                            </Button>
                          </TableCell>
                        )}
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </>
          )}
          <ListPagination
            alignsEnd
            pagination={toServerPagination(cardsPageData, setCardsPage)}
          />
        </div>
      )}

      {!isOpen && !isAccepting && <IntakeGoneCards key={lot.guid} lotGuid={lot.guid} showsCosts={showMoney} />}

      {isSelectingCards && liveSelected.length > 0 && (
        <SelectionActionBar
          className={cn(
            "mt-auto mb-0",
            isMobile && "bottom-[calc(var(--mobile-nav-space,0px)+0.75rem)]",
          )}
          selectedCount={liveSelected.length}
          selectionLabel={t("intake.remove.selected", { count: liveSelected.length })}
          onClear={() => setSelected(new Set())}
        >
          <SetPricesAction
            scanIds={liveSelected}
            buttonClassName={SELECTION_ACTION_BAR_BUTTON_CLASS}
          />
          <Button
            variant="destructive"
            className={SELECTION_ACTION_BAR_DESTRUCTIVE_BUTTON_CLASS}
            onClick={() => setRemoveTarget(liveSelected)}
          >
            {t("intake.remove.button")}
          </Button>
        </SelectionActionBar>
      )}

      {phoneActionBar}

      <DeleteDialog
        open={removeTarget !== null}
        onOpenChange={(open) => !open && setRemoveTarget(null)}
        title={t("intake.remove.title", { count: removeTarget?.length ?? 0 })}
        description={t("intake.remove.description", {
          name: lot.customerName,
        })}
        confirmLabel={t("intake.remove.button")}
        focusConfirm
        onConfirm={() => removeTarget && void removeCards(removeTarget)}
      />
      <AddCardDialog
        open={addCardOpen}
        onOpenChange={setAddCardOpen}
        collectionGuid={lot.collectionGuid}
        addsToIntakeLot
      />
      {canScan && (
        <QuickAddDialog
          key={lot.collectionGuid}
          open={quickAddOpen}
          onOpenChange={setQuickAddOpen}
          collectionGuid={lot.collectionGuid}
          addsToIntakeLot
        />
      )}
      <IntakeReopenDialog lot={lot} open={reopenOpen} onOpenChange={setReopenOpen} />
      <BuyFinishDialog
        lot={lot}
        open={acceptOpen}
        onOpenChange={setAcceptOpen}
        onFinished={() => {
          if (lot.ownsCollection) setTransferOpen(true);
        }}
      />
      <IntakeTransferDialog
        lot={lot}
        open={transferOpen}
        onOpenChange={setTransferOpen}
      />
      <IntakeCancelDialog
        lot={lot}
        open={cancelOpen}
        onOpenChange={setCancelOpen}
      />
      <DeleteDialog
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        title={t("intake.deleteTitle")}
        description={t("intake.deleteDescription")}
        onConfirm={async () => {
          setDeleteOpen(false);
          if (await run(() => deleteIntakeLot(lot.guid))) onDeleted();
        }}
      />
    </div>
  );
}
