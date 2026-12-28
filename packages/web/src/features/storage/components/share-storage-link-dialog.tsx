import { ShareLinkDialog } from "@/components/share-link-dialog";
import {
  createStorageShareLink,
  revokeStorageShareLinks,
} from "@/features/storage/api/storage-share-links";
import type {
  ShareLinkOptions,
  ShareStorageLinkDialogProps,
} from "@/lib/interfaces/share-links";
import { SHARE_LINKS_PER_SUBJECT_MAX, throwIfShareLinkLimitReached } from "@magic-vault/shared";
import { useCallback } from "react";
import { useTranslation } from "react-i18next";

export function ShareStorageLinkDialog({
  locationGuid,
  renderTrigger,
  open,
  onOpenChange,
  startsWithNewTradeLink,
}: ShareStorageLinkDialogProps) {
  const { t } = useTranslation("storage");

  const createLink = useCallback(
    async ({
      purpose,
      expiresInDays,
      expiresInHours,
      showPrices,
      showsScans,
      requireGuestContact,
      requireGuestAccount,
      label,
      isPublic,
      shortDomain,
    }: ShareLinkOptions) => {
      const result = await createStorageShareLink(
        locationGuid,
        expiresInDays,
        showPrices,
        purpose,
        requireGuestContact,
        requireGuestAccount,
        showsScans,
        label,
        expiresInHours,
        isPublic,
        shortDomain,
      );
      throwIfShareLinkLimitReached(result, SHARE_LINKS_PER_SUBJECT_MAX.storage);
      if (!result.success || !result.data) throw new Error(result.message);
      return { ...result.data, kind: "storage" as const, subjectGuid: locationGuid };
    },
    [locationGuid],
  );

  const revokeLinks = useCallback(async () => {
    const result = await revokeStorageShareLinks(locationGuid);
    if (!result.success) throw new Error(result.message);
  }, [locationGuid]);

  return (
    <ShareLinkDialog
      subjectGuid={locationGuid}
      title={t("shareLink.title")}
      description={t("shareLink.description")}
      revokedMessage={t("shareLink.revoked")}
      createLink={createLink}
      revokeLinks={revokeLinks}
      renderTrigger={renderTrigger}
      open={open}
      onOpenChange={onOpenChange}
      startsWithNewTradeLink={startsWithNewTradeLink}
    />
  );
}
