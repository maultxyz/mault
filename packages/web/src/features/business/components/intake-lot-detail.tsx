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
import { StatGroup } from "@/components/stat-group";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { removeCollectionCards } from "@/features/collections/api/collections";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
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
import { HotkeyHint } from "@/components/hotkey-hint";
import { useHotkeys } from "@/hooks/use-hotkeys";
import { toast } from "@/lib/toast";
import { cn } from "@/lib/utils";
import {
  useBusinessAccess,
  useBusinessAction,
} from "@/features/business/api/use-business";
import { BuyFinishDialog } from "@/features/business/components/buy-finish-dialog";
import { BuyPerformanceSection } from "@/features/business/components/buy-performance-section";
import { IntakeCancelDialog } from "@/features/business/components/intake-cancel-dialog";
import { IntakeAcceptProgressCallout } from "@/features/business/components/intake-accept-progress-callout";
import { useIntakeAcceptProgressUpdates } from "@/features/business/api/use-intake-accept-progress";
import { IntakeOfferEditor } from "@/features/business/components/intake-offer-editor";
import { AddCardDialog } from "@/features/cards/components/add-card-dialog";
import { IntakeTransferDialog } from "@/features/business/components/intake-transfer-dialog";
import { StatusBadge } from "@/features/business/components/status-badge";
import { formatDateTime } from "@/features/business/lib/format";
import { useCollections } from "@/features/collections/api/use-collections";
import { usePriceSource } from "@/hooks/use-price-source";
import { useReviewLayout } from "@/features/cards/api/use-card-view-preferences";
import {
  BUSINESS_DETAIL_SKELETON_ROWS,
  INTAKE_CARDS_SKELETON_COLUMNS,
  intakeReceiptPath,
} from "@/lib/constants/business";
import { priceLabelsPath } from "@/lib/constants/price-labels";
import { toServerPagination } from "@/lib/pagination";
import type { IntakeLotDetailProps } from "@/lib/interfaces/business";
import {
  IconAlertTriangle,
  IconArrowsTransferUp,
  IconCameraSpark,
  IconPlus,
  IconCheck,
  IconCircleCheck,
  IconDots,
  IconListCheck,
  IconPrinter,
  IconScan,
  IconTag,
  IconTrash,
  IconX,
} from "@tabler/icons-react";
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
    intakeLotCardsQueryOptions(guid, cardsPage, lot?.status === "open"),
  );
  const pageCards = cardsPageData?.items ?? [];
  useIntakeAcceptProgressUpdates(guid);
  const isAcceptingNow = lot?.acceptProgress !== undefined;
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
  const [selected, setSelected] = useState<Set<string>>(new Set());
  useHotkeys({
    clearSelection: selected.size > 0 ? () => setSelected(new Set()) : undefined,
  });
  const [removeTarget, setRemoveTarget] = useState<string[] | null>(null);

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
    navigate("/app");
  };

  useHotkeys({
    reviewStart:
      lot && lot.cardCount > 0 ? () => void startReview() : undefined,
    intakeOpenScanner:
      lot?.status === "open" && !lot.acceptProgress
        ? () => void openScanner(lot.collectionGuid)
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

  const isAccepting = lot.acceptProgress !== undefined;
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

  return (
    <div className="flex flex-1 flex-col gap-4 md:gap-2">
      <div className="sticky -top-4 z-10 -mx-4 -mt-4 flex flex-wrap items-center gap-1.5 border-b bg-background/80 p-2 pl-4 backdrop-blur-2xl md:-top-2 md:-mx-3 md:-mt-2 md:pl-3">
        <div className="mr-auto min-w-0">
          <div className="flex items-center gap-2">
            <h2 className="truncate font-heading text-lg font-semibold">
              {lot.customerName}
            </h2>
            {lot.acceptProgress?.hasFailed ? (
              <Badge variant="destructive">{t("intake.acceptProgress.statusStopped")}</Badge>
            ) : isAccepting ? (
              <Badge variant="info">{t("intake.acceptProgress.status")}</Badge>
            ) : (
              <StatusBadge status={lot.status} />
            )}
            <Badge variant="outline">{t(`intake.sourceTypes.${lot.sourceType}`)}</Badge>
            {lot.collectionGameName && (
              <Badge variant="outline">{lot.collectionGameName}</Badge>
            )}
          </div>
          <p className="text-xs text-foreground/70">
            {lot.destinationLocationName
              ? t("intake.subtitleWithLocation", {
                  collection: lot.collectionName,
                  location: lot.destinationLocationName,
                  date: formatDateTime(lot.createdAt),
                })
              : t("intake.subtitle", {
                  collection: lot.collectionName,
                  date: formatDateTime(lot.createdAt),
                })}
          </p>
        </div>
        {lot.cardCount > 0 && (
          <Button
            variant="outline"
            title={t("intake.review.startTitle")}
            onClick={() => void startReview()}
          >
            <IconListCheck />
            {t("intake.review.start")}
            <HotkeyHint id="reviewStart" />
          </Button>
        )}
        {canChangeLot && !lot.collectionDeleted && (
          <Button
            variant="outline"
            disabled={access?.isLocked}
            onClick={() => setAddCardOpen(true)}
          >
            <IconPlus />
            {t("intake.addCard")}
          </Button>
        )}
        {canChangeLot && (
          <Button
            variant="outline"
            onClick={() => void openScanner(lot.collectionGuid)}
          >
            <IconCameraSpark />
            {t("intake.openScanner")}
            <HotkeyHint id="intakeOpenScanner" />
          </Button>
        )}
        {(!isMobile || (access?.canAcceptIntake && !isAccepting)) && (
          <DropdownMenu>
            <DropdownMenuTrigger
              render={
                <Button
                  variant="outline"
                  size="icon"
                  aria-label={t("intake.moreActions")}
                  title={t("intake.moreActions")}
                />
              }
            >
              <IconDots />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              {!isMobile && (
                <DropdownMenuItem
                  onClick={() => window.open(intakeReceiptPath(lot.guid), "_blank")}
                >
                  <IconPrinter />
                  {t("intake.printReceipt")}
                </DropdownMenuItem>
              )}
              {!isMobile && !access?.isLocked && (
                <DropdownMenuItem onClick={() => navigate(priceLabelsPath("lot", lot.guid))}>
                  <IconTag />
                  {t("priceLabels.printForLot")}
                </DropdownMenuItem>
              )}
              {access?.canAcceptIntake && !isAccepting && (
                <>
                  {!isMobile && <DropdownMenuSeparator />}
                  {isOpen ? (
                    <DropdownMenuItem
                      variant="destructive"
                      onClick={() => setCancelOpen(true)}
                    >
                      <IconX />
                      {t("intake.cancelLot")}
                    </DropdownMenuItem>
                  ) : (
                    <DropdownMenuItem
                      variant="destructive"
                      onClick={() => setDeleteOpen(true)}
                    >
                      <IconTrash />
                      {t("actions.delete")}
                    </DropdownMenuItem>
                  )}
                </>
              )}
            </DropdownMenuContent>
          </DropdownMenu>
        )}
        {canChangeLot && access?.canAcceptIntake && (
          <Button
            data-tour="intake-finish"
            disabled={lot.cardCount === 0}
            onClick={() => setAcceptOpen(true)}
          >
            <IconCheck />
            {t("intake.accept")}
          </Button>
        )}
        {lot.status === "accepted" &&
          lot.ownsCollection &&
          !lot.collectionDeleted &&
          lot.cardsInSource > 0 &&
          access?.canAcceptIntake && (
            <Button onClick={() => setTransferOpen(true)}>
              <IconArrowsTransferUp />
              {t("transfer.button")}
            </Button>
          )}
      </div>

      {lot.acceptProgress && (
        <IntakeAcceptProgressCallout
          lotGuid={lot.guid}
          progress={lot.acceptProgress}
          destinationName={lot.destinationLocationName}
          canRetry={access?.canAcceptIntake ?? false}
        />
      )}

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
        <div className="flex flex-col gap-1 text-sm">
          {lot.customerContact && <p>{lot.customerContact}</p>}
          {lot.notes && (
            <p className="whitespace-pre-wrap text-foreground/70">
              {lot.notes}
            </p>
          )}
        </div>
      )}

      <StatGroup
        heading={t(isOpen && usesOffers ? "intake.liveOffer" : "intake.summary")}
        live={isOpen ? true : undefined}
        dataTour="intake-stats"
        gridClassName="grid-cols-2 sm:grid-cols-4"
        tiles={[
          {
            key: "cards",
            label: t("intake.stats.cards"),
            value: lot.cardCount,
          },
          ...(showMoney
            ? [
                {
                  key: "market",
                  label: t("intake.stats.market"),
                  value: money(lot.marketTotal),
                },
                ...(usesOffers
                  ? [
                      {
                        key: "cash",
                        label: t("intake.stats.cash"),
                        value: money(lot.cashOffer),
                      },
                    ]
                  : []),
                ...(!usesOffers && lot.status !== "accepted"
                  ? []
                  : [
                lot.status === "accepted"
                  ? {
                      key: "paid",
                      label: t("intake.stats.paid"),
                      value: money(lot.paidTotal),
                      detail:
                        usesOffers && lot.payoutMethod
                          ? t(`intake.payout.${lot.payoutMethod}`)
                          : null,
                    }
                  : {
                      key: "credit",
                      label: t("intake.stats.credit"),
                      value: money(lot.creditOffer),
                    },
                    ]),
              ]
            : []),
        ]}
      />

      <BuyPerformanceSection lot={lot} />

      {lot.cardCount === 0 ? (
        <EmptyState
          icon={IconScan}
          title={t("intake.noCardsTitle")}
          description={t(
            isOpen ? "intake.noCardsOpen" : "intake.noCardsClosed",
          )}
        />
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
                      {entry.isFoil && (
                        <span className="ml-1.5 text-xs text-foreground/70">
                          {t("table.foil")}
                        </span>
                      )}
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
                            <IntakeOfferEditor card={entry} />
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
          <ListPagination
            alignsEnd
            pagination={toServerPagination(cardsPageData, setCardsPage)}
          />
        </div>
      )}

      {canRemove && liveSelected.length > 0 && (
        <SelectionActionBar
          className="mt-auto mb-0"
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
