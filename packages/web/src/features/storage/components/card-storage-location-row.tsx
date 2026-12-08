import { formatStorageSlot } from "@magic-vault/shared";
import { DeleteDialog } from "@/components/delete-dialog";
import { MobileListRow } from "@/components/mobile-list-row";
import { CardDetailActionsSheet } from "@/features/cards/components/card-detail-actions-sheet";
import { cardStorageLocationQueryOptions } from "@/features/storage/api/storage-locations";
import { useStorageAccess } from "@/features/storage/api/use-storage-access";
import { useRemoveCardFromLocation } from "@/features/storage/api/use-storage-locations";
import {
  STORAGE_CARD_SEARCH_PARAM,
  STORAGE_LOCATION_SEARCH_PARAM,
  STORAGE_PATH,
} from "@/lib/constants/storage";
import type { CardStorageLocationRowProps } from "@/lib/interfaces/storage";
import { IconArrowUpRight, IconBox, IconBoxOff } from "@tabler/icons-react";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";

export function CardStorageLocationRow({
  scanId,
  collectionGuid,
  canEdit,
  binNumber,
  onMoveToLocation,
}: CardStorageLocationRowProps) {
  const { t } = useTranslation("storage");
  const { t: tCards } = useTranslation("cards");
  const navigate = useNavigate();
  const { data: location, isPending } = useQuery(
    cardStorageLocationQueryOptions(collectionGuid, scanId),
  );
  const { isLocked: storageLocked } = useStorageAccess();
  const { removeCard, isRemoving } = useRemoveCardFromLocation();
  const [actionsOpen, setActionsOpen] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  if (isPending) return null;

  if (!location) {
    return binNumber != null ? (
      <MobileListRow
        label={tCards("cardDetailPanel.location")}
        value={tCards("scannedCardItem.bin", { number: binNumber })}
      />
    ) : null;
  }

  const position = formatStorageSlot(location.position, location.batchSize);
  const canRemove = canEdit && !storageLocked;
  return (
    <>
      <MobileListRow
        label={tCards("cardDetailPanel.location")}
        value={t("cardLocation.value", { name: location.name, position })}
        onClick={() => setActionsOpen(true)}
      />
      <CardDetailActionsSheet
        open={actionsOpen}
        onOpenChange={setActionsOpen}
        title={location.name}
        actions={[
          {
            key: "open",
            label: t("cardLocation.open"),
            icon: <IconArrowUpRight />,
            onSelect: () =>
              void navigate(
                `${STORAGE_PATH}?${new URLSearchParams({
                  [STORAGE_LOCATION_SEARCH_PARAM]: location.guid,
                  [STORAGE_CARD_SEARCH_PARAM]: scanId,
                })}`,
              ),
          },
          ...(onMoveToLocation
            ? [
                {
                  key: "move",
                  label: tCards("cardDetailPanel.moveToLocation"),
                  icon: <IconBox />,
                  onSelect: onMoveToLocation,
                },
              ]
            : []),
          ...(canRemove
            ? [
                {
                  key: "remove",
                  label: t("cardLocation.remove"),
                  icon: <IconBoxOff />,
                  destructive: true,
                  disabled: isRemoving,
                  onSelect: () => setConfirmOpen(true),
                },
              ]
            : []),
        ]}
      />
      <DeleteDialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        title={t("removeDialog.title", {
          name: t("removeDialog.thisCard"),
          location: location.name,
        })}
        description={t("removeDialog.description")}
        confirmLabel={t("removeDialog.confirm")}
        onConfirm={() => {
          setConfirmOpen(false);
          void removeCard({
            locationGuid: location.guid,
            scanId,
            collectionGuid,
            alsoRemoveFromCollection: false,
          });
        }}
      />
    </>
  );
}
