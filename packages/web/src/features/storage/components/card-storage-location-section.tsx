import { formatStorageSlot } from "@magic-vault/shared";
import { DeleteDialog } from "@/components/delete-dialog";
import { SkeletonStatus } from "@/components/skeleton-status";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { DetailSection } from "@/features/cards/components/detail-section";
import { cardStorageLocationQueryOptions } from "@/features/storage/api/storage-locations";
import { useStorageAccess } from "@/features/storage/api/use-storage-access";
import { useRemoveCardFromLocation } from "@/features/storage/api/use-storage-locations";
import {
  STORAGE_CARD_SEARCH_PARAM,
  STORAGE_LOCATION_SEARCH_PARAM,
  STORAGE_PATH,
} from "@/lib/constants/storage";
import type {
  CardLocationSectionProps,
  CardStorageLocationLinkRowProps,
  CardStorageLocationSectionProps,
} from "@/lib/interfaces/storage";
import { IconBox, IconBoxOff } from "@tabler/icons-react";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";

function CardStorageLocationLinkRow({
  scanId,
  collectionGuid,
  canEdit = true,
  location,
}: CardStorageLocationLinkRowProps) {
  const { t } = useTranslation("storage");
  const { isLocked: storageLocked } = useStorageAccess();
  const { removeCard, isRemoving } = useRemoveCardFromLocation();
  const [confirmOpen, setConfirmOpen] = useState(false);

  return (
    <>
      <div className="flex items-center justify-between gap-2">
        <Link
          to={`${STORAGE_PATH}?${new URLSearchParams({
            [STORAGE_LOCATION_SEARCH_PARAM]: location.guid,
            [STORAGE_CARD_SEARCH_PARAM]: scanId,
          })}`}
          className="flex min-w-0 items-center gap-2 rounded-sm text-sm hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <IconBox className="size-4 shrink-0 text-foreground/70" />
          <span className="truncate">
            {t("cardLocation.value", {
              name: location.name,
              position: formatStorageSlot(location.position, location.batchSize),
            })}
          </span>
        </Link>
        {canEdit && !storageLocked && (
          <Button
            variant="destructive"
            className="shrink-0"
            disabled={isRemoving}
            onClick={() => setConfirmOpen(true)}
          >
            <IconBoxOff />
            {t("cardLocation.remove")}
          </Button>
        )}
      </div>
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

export function CardStorageLocationSection({
  scanId,
  collectionGuid,
  canEdit = true,
}: CardStorageLocationSectionProps) {
  const { t } = useTranslation("storage");
  const { data: location, isPending } = useQuery(
    cardStorageLocationQueryOptions(collectionGuid, scanId),
  );
  if (isPending || !location) return null;

  return (
    <DetailSection title={t("cardLocation.heading")}>
      <CardStorageLocationLinkRow
        scanId={scanId}
        collectionGuid={collectionGuid}
        canEdit={canEdit}
        location={location}
      />
    </DetailSection>
  );
}

export function CardLocationSection({
  scanId,
  collectionGuid,
  canEdit = true,
  children,
}: CardLocationSectionProps) {
  const { t } = useTranslation("storage");
  const { data: location, isLoading } = useQuery(
    cardStorageLocationQueryOptions(collectionGuid, scanId),
  );

  return (
    <DetailSection title={t("cardLocation.sectionHeading")}>
      <div className="flex flex-col gap-4 md:gap-2">
        {isLoading ? (
          <SkeletonStatus>
            <Skeleton className="h-5 w-48" />
          </SkeletonStatus>
        ) : location ? (
          <CardStorageLocationLinkRow
            scanId={scanId}
            collectionGuid={collectionGuid}
            canEdit={canEdit}
            location={location}
          />
        ) : (
          <p className="text-sm text-foreground/70">{t("cardLocation.notStored")}</p>
        )}
        {children}
      </div>
    </DetailSection>
  );
}
