import { DeleteDialog } from "@/components/delete-dialog";
import { SelectionActionBar } from "@/components/selection-action-bar";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  downloadStorageLocationCsv,
  type ExportAdapter,
} from "@/features/cards/lib/export";
import { useExportListingPrompt } from "@/features/cards/api/use-export-listing-prompt";
import { ExportListingDialog } from "@/features/cards/components/export-listing-dialog";
import { useExportAdapters } from "@/features/csv-export-templates/api/use-export-adapters";
import { ExportFormatMenuItems } from "@/features/csv-export-templates/components/export-format-menu-items";
import { collectionsQueryOptions } from "@/features/collections/api/collections";
import { useMoveTargetCollections } from "@/features/collections/api/use-move-target-collections";
import { useMarkStorageCardsDownloaded } from "@/features/storage/api/use-mark-storage-cards-downloaded";
import { useStorageAccess } from "@/features/storage/api/use-storage-access";
import { CardBulkSellMenu } from "@/features/business/components/card-bulk-sell-menu";
import { CardBulkEditMenu } from "@/features/cards/components/card-bulk-edit-menu";
import { useStoredCardBulkActions } from "@/features/storage/api/use-stored-card-bulk-actions";
import { MoveToLocationDialog } from "@/features/storage/components/move-to-location-dialog";
import {
  SELECTION_ACTION_BAR_BUTTON_CLASS,
  SELECTION_ACTION_BAR_DESTRUCTIVE_BUTTON_CLASS,
} from "@/lib/constants/card-grid";
import type { StorageCardSelectionBarProps } from "@/lib/interfaces/storage";
import { toast } from "@/lib/toast";
import { READY_TO_LIST_CARD_TAG, type MarketplaceKey } from "@magic-vault/shared";
import { useAvailableCardTags } from "@/features/business/api/use-marketplace-listings-enabled";
import {
  IconBoxOff,
  IconChevronDown,
  IconDownload,
  IconLoader2,
  IconTransfer,
} from "@tabler/icons-react";
import { useQuery } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";

export function StorageCardSelectionBar({
  location,
  selectedReferences,
  onClear,
  onDeselect,
}: StorageCardSelectionBarProps) {
  const { t } = useTranslation("cards");
  const { t: tStorage } = useTranslation("storage");
  const availableCardTags = useAvailableCardTags();
  const { data: collections = [] } = useQuery(collectionsQueryOptions);
  const { isLocked: storageLocked } = useStorageAccess();
  const bulkActions = useStoredCardBulkActions();
  const markCardsDownloaded = useMarkStorageCardsDownloaded(location.guid);
  const [isExporting, setIsExporting] = useState(false);
  const [moveOpen, setMoveOpen] = useState(false);
  const [confirmRemoveOpen, setConfirmRemoveOpen] = useState(false);
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);
  const selectedCount = selectedReferences.length;
  const selectedScanIds = selectedReferences.map(
    (reference) => reference.scanId,
  );

  const selectedCollectionGuids = useMemo(
    () => [
      ...new Set(selectedReferences.map((reference) => reference.collectionGuid)),
    ],
    [selectedReferences],
  );
  const moveTargetCollections = useMoveTargetCollections(selectedCollectionGuids);

  const selectedGames = useMemo(() => {
    const selectedCollectionGuidSet = new Set(selectedCollectionGuids);
    const gamesByKey = new Map(
      collections
        .filter((collection) => selectedCollectionGuidSet.has(collection.guid))
        .flatMap((collection) =>
          collection.game ? [[collection.game.key, collection.game]] : [],
        ),
    );
    return [...gamesByKey.values()];
  }, [collections, selectedCollectionGuids]);

  const exportGameKeys = useMemo(() => selectedGames.map((game) => game.key), [selectedGames]);
  const exportAdapters = useExportAdapters(exportGameKeys);

  const singleGame = selectedGames.length === 1 ? selectedGames[0] : null;
  const foilOptions = singleGame
    ? singleGame.foilTypes.length > 0
      ? singleGame.foilTypes
      : [t("foil")]
    : null;

  const exportSelected = async (adapter: ExportAdapter, listedOn?: MarketplaceKey | null) => {
    setIsExporting(true);
    try {
      await downloadStorageLocationCsv(location.guid, adapter, location.name, {
        combineDuplicates: true,
        scanIds: selectedScanIds,
        listedOn,
      });
      markCardsDownloaded(selectedScanIds);
    } catch (error) {
      console.error("Failed to export selected stored cards:", error);
      toast.error(t("cardGrid.exportSelectedFailed"));
    } finally {
      setIsExporting(false);
    }
  };

  const exportListingPrompt = useExportListingPrompt(exportSelected, selectedCount);

  const referencesToMove = (scanIds: string[] | undefined) => {
    if (!scanIds) return selectedReferences;
    const scanIdSet = new Set(scanIds);
    return selectedReferences.filter(({ scanId }) => scanIdSet.has(scanId));
  };

  const moveSelected = async (
    targetLocationGuid: string,
    scanIds?: string[],
  ) => {
    const moved = await bulkActions.moveToLocation(
      referencesToMove(scanIds),
      targetLocationGuid,
      location.guid,
    );
    if (moved && !scanIds) onClear();
    return moved;
  };

  const moveSelectedToCollection = async (
    targetCollectionGuid: string,
    scanIds?: string[],
  ) => {
    const moved = await bulkActions.moveToCollection(
      referencesToMove(scanIds),
      targetCollectionGuid,
    );
    if (moved && !scanIds) onClear();
    return moved;
  };

  const removeSelectedFromLocation = async () => {
    if (await bulkActions.removeFromLocation(selectedReferences)) onClear();
  };

  const deleteSelected = async () => {
    if (await bulkActions.deleteCards(selectedReferences)) onClear();
  };

  return (
    <>
      <SelectionActionBar selectedCount={selectedCount} onClear={onClear}>
        <DropdownMenu>
          <DropdownMenuTrigger
            render={
              <Button
                variant="ghost"
                disabled={isExporting || exportAdapters.length === 0}
                className={SELECTION_ACTION_BAR_BUTTON_CLASS}
              />
            }
          >
            {isExporting ? (
              <IconLoader2 className="animate-spin motion-reduce:animate-none" />
            ) : (
              <IconDownload />
            )}
            {isExporting ? t("cardGrid.exporting") : t("cardGrid.export")}
            <IconChevronDown />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="center" side="top">
            <ExportFormatMenuItems
              adapters={exportAdapters}
              onSelect={exportListingPrompt.startExport}
            />
          </DropdownMenuContent>
        </DropdownMenu>
        <CardBulkEditMenu
          foilOptions={foilOptions ?? null}
          tags={availableCardTags}
          disabled={bulkActions.isUpdating}
          buttonClassName={SELECTION_ACTION_BAR_BUTTON_CLASS}
          onSetFoilType={(foilType) => void bulkActions.setFoilType(selectedReferences, foilType)}
          onSetCondition={(condition) => void bulkActions.setCondition(selectedReferences, condition)}
          onSetTag={(tag, enabled) => void bulkActions.setTags(selectedReferences, [tag], enabled)}
        />
        <CardBulkSellMenu
          scanIds={selectedScanIds}
          buttonClassName={SELECTION_ACTION_BAR_BUTTON_CLASS}
          onMarkReadyToList={
            availableCardTags.includes(READY_TO_LIST_CARD_TAG)
              ? () => void bulkActions.setTags(selectedReferences, [READY_TO_LIST_CARD_TAG], true)
              : undefined
          }
        />
        {(!storageLocked || moveTargetCollections.length > 0) && (
          <Button
            variant="ghost"
            disabled={bulkActions.isUpdating}
            className={SELECTION_ACTION_BAR_BUTTON_CLASS}
            onClick={() => setMoveOpen(true)}
          >
            <IconTransfer />
            {tStorage("cardLocation.move")}
          </Button>
        )}
        {!storageLocked && (
          <>
            <Button
              variant="ghost"
              disabled={bulkActions.isUpdating}
              className={SELECTION_ACTION_BAR_BUTTON_CLASS}
              onClick={() => setConfirmRemoveOpen(true)}
            >
              <IconBoxOff />
              {tStorage("cardLocation.remove")}
            </Button>
          </>
        )}
        <Button
          variant="destructive"
          disabled={bulkActions.isUpdating}
          className={SELECTION_ACTION_BAR_DESTRUCTIVE_BUTTON_CLASS}
          onClick={() => setConfirmDeleteOpen(true)}
        >
          {t("cardGrid.delete")}
        </Button>
      </SelectionActionBar>

      <ExportListingDialog {...exportListingPrompt.dialog} />

      <MoveToLocationDialog
        open={moveOpen}
        count={selectedCount}
        scanIds={selectedScanIds}
        excludedLocationGuid={location.guid}
        isMoving={bulkActions.isUpdating}
        showLocations={!storageLocked}
        sourceCollectionGuid={selectedCollectionGuids}
        onOpenChange={setMoveOpen}
        onMove={moveSelected}
        onMoveToCollection={moveSelectedToCollection}
        onMovedByRules={onDeselect}
      />

      <DeleteDialog
        open={confirmRemoveOpen}
        onOpenChange={setConfirmRemoveOpen}
        title={tStorage("bulkRemoveDialog.title", {
          count: selectedCount,
          location: location.name,
        })}
        description={tStorage("removeDialog.description")}
        confirmLabel={tStorage("removeDialog.removeFromLocation")}
        onConfirm={() => void removeSelectedFromLocation()}
      />

      <DeleteDialog
        open={confirmDeleteOpen}
        onOpenChange={setConfirmDeleteOpen}
        title={t("cardGrid.deleteCardsTitle", { count: selectedCount })}
        description={t("cardGrid.deleteCardsDescription", {
          count: selectedCount,
        })}
        confirm={selectedCount > 100 ? { type: "keyword" } : { type: "simple" }}
        onConfirm={() => void deleteSelected()}
      />
    </>
  );
}
