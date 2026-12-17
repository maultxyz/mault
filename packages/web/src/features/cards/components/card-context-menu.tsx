import { DeleteDialog } from "@/components/delete-dialog";
import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuGroup,
  ContextMenuItem,
  ContextMenuLabel,
  ContextMenuSeparator,
  ContextMenuSub,
  ContextMenuSubContent,
  ContextMenuSubTrigger,
  ContextMenuTrigger,
} from "@/components/ui/context-menu";
import { useCardActions } from "@/features/cards/api/use-card-actions";
import { CardHoverActions } from "@/features/cards/components/card-hover-actions";
import { useFeatureFlag } from "@/features/feature-flags/api/use-feature-flag";
import { useCardHoverActions } from "@/features/cards/api/use-card-hover-actions";
import { StorageDeleteWarning } from "@/features/cards/components/storage-delete-warning";
import { MoveToLocationDialog } from "@/features/storage/components/move-to-location-dialog";
import type { CardContextMenuProps } from "@/lib/interfaces/cards";
import {
  IconBox,
  IconTag,
  IconCheck,
  IconCopy,
  IconDownload,
  IconExternalLink,
  IconRosette,
  IconSparkles,
  IconSquareCheck,
  IconSquare,
  IconTrash,
} from "@tabler/icons-react";
import { useDownloadScanImage } from "@/features/cards/api/use-download-scan-image";
import { loadCollectionScanImageDownload } from "@/features/cards/api/scan-image-download";
import { CARD_CONDITIONS, scanImageDownloadFileName } from "@magic-vault/shared";
import { useAvailableCardTags } from "@/features/business/api/use-marketplace-listings-enabled";
import { useState } from "react";
import { useTranslation } from "react-i18next";

export function CardContextMenu({
  entry,
  isSelected,
  onOpen,
  onToggleSelect,
  children,
}: CardContextMenuProps) {
  const { t } = useTranslation("cards");
  const availableCardTags = useAvailableCardTags();
  const showsHoverActions = useFeatureFlag("cardHoverActions");
  const hoverActions = useCardHoverActions();
  const actions = useCardActions(entry);
  const {
    canConfirm,
    currentFoil,
    foilOptions,
    currentCondition,
    confirm,
    setFoil,
    setCondition,
    tagsSet,
    toggleTag,
    copyName,
    remove,
    canMoveToLocation,
    canMove,
    sourceCollectionGuid,
    isMovingToLocation,
    moveToLocation,
    moveToCollection,
  } = actions;
  const { downloadScanImage, isDownloading } = useDownloadScanImage();
  const [confirmRemoveOpen, setConfirmRemoveOpen] = useState(false);
  const [moveToLocationOpen, setMoveToLocationOpen] = useState(false);
  const storedCount = entry.storedCount ?? (entry.storageLocation ? 1 : 0);
  const requestRemove = () =>
    storedCount > 0 ? setConfirmRemoveOpen(true) : remove();

  return (
    <>
      <ContextMenu>
        <ContextMenuTrigger render={<div />}>
          {showsHoverActions ? (
            <div
              ref={hoverActions.anchorRef}
              role="presentation"
              onPointerEnter={hoverActions.show}
              onPointerLeave={hoverActions.hideSoon}
            >
              {children}
            </div>
          ) : (
            children
          )}
          {showsHoverActions && (
            <CardHoverActions
              entry={entry}
              actions={actions}
              anchorRef={hoverActions.anchorRef}
              isHovered={hoverActions.isHovered}
              onPointerEnter={hoverActions.show}
              onPointerLeave={hoverActions.hideSoon}
              onRequestMove={() => setMoveToLocationOpen(true)}
              onRequestRemove={requestRemove}
            />
          )}
        </ContextMenuTrigger>
        <ContextMenuContent>
          <ContextMenuGroup>
            <ContextMenuLabel>{entry.card.name}</ContextMenuLabel>
          </ContextMenuGroup>
          <ContextMenuItem onClick={onOpen}>
            <IconExternalLink />
            {t("cardContextMenu.open")}
          </ContextMenuItem>
          <ContextMenuItem onClick={onToggleSelect}>
            {isSelected ? <IconSquareCheck /> : <IconSquare />}
            {isSelected
              ? t("cardContextMenu.deselect")
              : t("cardContextMenu.select")}
          </ContextMenuItem>
          {canConfirm && (
            <ContextMenuItem onClick={confirm}>
              <IconCheck />
              {t("cardContextMenu.markCorrect")}
            </ContextMenuItem>
          )}
          <ContextMenuSub>
            <ContextMenuSubTrigger>
              <IconSparkles />
              {t("cardContextMenu.foil")}
            </ContextMenuSubTrigger>
            <ContextMenuSubContent>
              <ContextMenuItem onClick={() => setFoil(null)}>
                {currentFoil == null ? (
                  <IconCheck />
                ) : (
                  <span className="size-3.5" />
                )}
                {t("cardContextMenu.nonFoil")}
              </ContextMenuItem>
              {foilOptions.map((option) => (
                <ContextMenuItem key={option} onClick={() => setFoil(option)}>
                  {currentFoil === option ? (
                    <IconCheck />
                  ) : (
                    <span className="size-3.5" />
                  )}
                  {option}
                </ContextMenuItem>
              ))}
            </ContextMenuSubContent>
          </ContextMenuSub>
          <ContextMenuSub>
            <ContextMenuSubTrigger>
              <IconRosette />
              {t("condition.label")}
            </ContextMenuSubTrigger>
            <ContextMenuSubContent>
              {CARD_CONDITIONS.map((option) => (
                <ContextMenuItem
                  key={option}
                  onClick={() => setCondition(option)}
                >
                  {currentCondition === option ? (
                    <IconCheck />
                  ) : (
                    <span className="size-3.5" />
                  )}
                  {t(`condition.names.${option}`)}
                </ContextMenuItem>
              ))}
            </ContextMenuSubContent>
          </ContextMenuSub>
          <ContextMenuSub>
            <ContextMenuSubTrigger>
              <IconTag />
              {t("cardTags.title")}
            </ContextMenuSubTrigger>
            <ContextMenuSubContent>
              {availableCardTags.map((tag) => (
                <ContextMenuItem key={tag} onClick={() => toggleTag(tag)}>
                  {tagsSet.includes(tag) ? (
                    <IconCheck />
                  ) : (
                    <span className="size-3.5" />
                  )}
                  {t(`cardTags.names.${tag}`)}
                </ContextMenuItem>
              ))}
            </ContextMenuSubContent>
          </ContextMenuSub>
          {canMove && (
            <ContextMenuItem onClick={() => setMoveToLocationOpen(true)}>
              <IconBox />
              {t("cardContextMenu.moveToLocation")}
            </ContextMenuItem>
          )}
          <ContextMenuItem onClick={() => void copyName()}>
            <IconCopy />
            {t("cardContextMenu.copyName")}
          </ContextMenuItem>
          {sourceCollectionGuid && (
            <ContextMenuItem
              disabled={isDownloading}
              onClick={() =>
                void downloadScanImage({
                  loadImage: () =>
                    loadCollectionScanImageDownload(
                      sourceCollectionGuid,
                      entry.scanId,
                      "front",
                    ),
                  fileName: scanImageDownloadFileName(entry.card.name, "front"),
                })
              }
            >
              <IconDownload />
              {t("downloadScanImage.action")}
            </ContextMenuItem>
          )}
          <ContextMenuSeparator />
          <ContextMenuItem variant="destructive" onClick={requestRemove}>
            <IconTrash />
            {t("cardContextMenu.remove", { count: entry.scanIds.length })}
          </ContextMenuItem>
        </ContextMenuContent>
      </ContextMenu>
      <DeleteDialog
        open={confirmRemoveOpen}
        onOpenChange={setConfirmRemoveOpen}
        title={t("cardGrid.deleteCardsTitle", { count: entry.scanIds.length })}
        description={t("cardGrid.deleteCardsDescription", {
          count: entry.scanIds.length,
        })}
        onConfirm={remove}
      >
        <StorageDeleteWarning
          storedCount={storedCount}
          total={entry.scanIds.length}
          location={entry.storageLocation}
          className="mt-4"
        />
      </DeleteDialog>
      <MoveToLocationDialog
        open={moveToLocationOpen}
        count={entry.scanIds.length}
        isMoving={isMovingToLocation}
        onOpenChange={setMoveToLocationOpen}
        showLocations={canMoveToLocation}
        sourceCollectionGuid={sourceCollectionGuid}
        onMove={moveToLocation}
        onMoveToCollection={moveToCollection}
      />
    </>
  );
}
