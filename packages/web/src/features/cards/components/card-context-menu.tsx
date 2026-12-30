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
import { useLingeringFlag } from "@/hooks/use-lingering-flag";
import { CARD_ACTION_LAYER_UNMOUNT_DELAY_MS } from "@/lib/constants/card-hover-actions";
import type {
  CardActionDialogsProps,
  CardContextMenuItemsProps,
  CardContextMenuProps,
  CardHoverActionsLayerProps,
} from "@/lib/interfaces/cards";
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
import {
  scanImageDownloadFileName,
  type GroupedScannedCard,
} from "@magic-vault/shared";
import { useAvailableCardTags } from "@/features/business/api/use-marketplace-listings-enabled";
import { useState } from "react";
import { useTranslation } from "react-i18next";

function storedCopyCount(entry: GroupedScannedCard) {
  return entry.storedCount ?? (entry.storageLocation ? 1 : 0);
}

function CardContextMenuItems({
  entry,
  isSelected,
  onOpen,
  onToggleSelect,
  onRequestMove,
  onRequestRemove,
}: CardContextMenuItemsProps) {
  const { t } = useTranslation("cards");
  const availableCardTags = useAvailableCardTags();
  const {
    canConfirm,
    currentFoil,
    foilOptions,
    currentCondition,
    conditionChoices,
    confirm,
    setFoil,
    setCondition,
    tagsSet,
    toggleTag,
    copyName,
    remove,
    canMove,
    sourceCollectionGuid,
  } = useCardActions(entry);
  const { downloadScanImage, isDownloading } = useDownloadScanImage();
  const requestRemove = () =>
    storedCopyCount(entry) > 0 ? onRequestRemove() : remove();

  return (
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
          {conditionChoices.map((choice) => (
            <ContextMenuItem
              key={choice.value}
              onClick={() => setCondition(choice.value)}
            >
              {currentCondition === choice.value ? (
                <IconCheck />
              ) : (
                <span className="size-3.5" />
              )}
              {choice.label}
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
        <ContextMenuItem onClick={onRequestMove}>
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
  );
}

function CardHoverActionsLayer({
  entry,
  onRequestRemove,
  ...hoverProps
}: CardHoverActionsLayerProps) {
  const actions = useCardActions(entry);
  return (
    <CardHoverActions
      entry={entry}
      actions={actions}
      onRequestRemove={() =>
        storedCopyCount(entry) > 0 ? onRequestRemove() : actions.remove()
      }
      {...hoverProps}
    />
  );
}

function CardActionDialogs({
  entry,
  isConfirmRemoveOpen,
  onConfirmRemoveOpenChange,
  isMoveToLocationOpen,
  onMoveToLocationOpenChange,
}: CardActionDialogsProps) {
  const { t } = useTranslation("cards");
  const {
    remove,
    canMoveToLocation,
    sourceCollectionGuid,
    isMovingToLocation,
    moveToLocation,
    moveToCollection,
  } = useCardActions(entry);

  return (
    <>
      <DeleteDialog
        open={isConfirmRemoveOpen}
        onOpenChange={onConfirmRemoveOpenChange}
        title={t("cardGrid.deleteCardsTitle", { count: entry.scanIds.length })}
        description={t("cardGrid.deleteCardsDescription", {
          count: entry.scanIds.length,
        })}
        onConfirm={remove}
      >
        <StorageDeleteWarning
          storedCount={storedCopyCount(entry)}
          total={entry.scanIds.length}
          location={entry.storageLocation}
          className="mt-4"
        />
      </DeleteDialog>
      <MoveToLocationDialog
        open={isMoveToLocationOpen}
        count={entry.scanIds.length}
        isMoving={isMovingToLocation}
        onOpenChange={onMoveToLocationOpenChange}
        showLocations={canMoveToLocation}
        sourceCollectionGuid={sourceCollectionGuid}
        onMove={moveToLocation}
        onMoveToCollection={moveToCollection}
      />
    </>
  );
}

export function CardContextMenu({
  entry,
  isSelected,
  onOpen,
  onToggleSelect,
  children,
}: CardContextMenuProps) {
  const showsHoverActions = useFeatureFlag("cardHoverActions");
  const hoverActions = useCardHoverActions();
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [hoverMenuCount, setHoverMenuCount] = useState(0);
  const [isConfirmRemoveOpen, setIsConfirmRemoveOpen] = useState(false);
  const [isMoveToLocationOpen, setIsMoveToLocationOpen] = useState(false);
  const showsMenuItems = useLingeringFlag(
    isMenuOpen,
    CARD_ACTION_LAYER_UNMOUNT_DELAY_MS,
  );
  const showsDialogs = useLingeringFlag(
    isConfirmRemoveOpen || isMoveToLocationOpen,
    CARD_ACTION_LAYER_UNMOUNT_DELAY_MS,
  );
  const showsHoverLayer =
    showsHoverActions && (hoverActions.isHovered || hoverMenuCount > 0);
  const trackHoverMenu = (open: boolean) =>
    setHoverMenuCount((count) => Math.max(0, count + (open ? 1 : -1)));
  const requestMove = () => setIsMoveToLocationOpen(true);
  const requestRemove = () => setIsConfirmRemoveOpen(true);

  return (
    <>
      <ContextMenu onOpenChange={setIsMenuOpen}>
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
          {showsHoverLayer && (
            <CardHoverActionsLayer
              entry={entry}
              anchorRef={hoverActions.anchorRef}
              isHovered={hoverActions.isHovered}
              openMenuCount={hoverMenuCount}
              onMenuOpenChange={trackHoverMenu}
              onPointerEnter={hoverActions.show}
              onPointerLeave={hoverActions.hideSoon}
              onRequestMove={requestMove}
              onRequestRemove={requestRemove}
            />
          )}
        </ContextMenuTrigger>
        {showsMenuItems && (
          <CardContextMenuItems
            entry={entry}
            isSelected={isSelected}
            onOpen={onOpen}
            onToggleSelect={onToggleSelect}
            onRequestMove={requestMove}
            onRequestRemove={requestRemove}
          />
        )}
      </ContextMenu>
      {showsDialogs && (
        <CardActionDialogs
          entry={entry}
          isConfirmRemoveOpen={isConfirmRemoveOpen}
          onConfirmRemoveOpenChange={setIsConfirmRemoveOpen}
          isMoveToLocationOpen={isMoveToLocationOpen}
          onMoveToLocationOpenChange={setIsMoveToLocationOpen}
        />
      )}
    </>
  );
}
