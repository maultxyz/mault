import { ShareLinkDialog } from "@/components/share-link-dialog";
import { ShareLinkTriggerButton } from "@/components/share-link-trigger-button";
import {
  createMonitorLink,
  revokeMonitorLinks,
} from "@/features/collections/api/monitor-links";
import { shareLinkDisplayUrl, shareLinkUrl } from "@/features/share-links/lib/share-link-paths";
import { useIsMobile } from "@/hooks/use-is-mobile";
import type { ShareMonitorLinkDialogProps } from "@/lib/interfaces/collections";
import { MOBILE_ICON_BUTTON_CLASS } from "@/lib/constants/nav";
import { cn } from "@/lib/utils";
import type { ShareLinkOptions } from "@/lib/interfaces/share-links";
import { SHARE_LINKS_PER_SUBJECT_MAX, throwIfShareLinkLimitReached } from "@magic-vault/shared";
import { useCallback } from "react";
import { useTranslation } from "react-i18next";

export function ShareMonitorLinkDialog({
  collectionGuid,
  open,
  onOpenChange,
  startsWithNewTradeLink,
}: ShareMonitorLinkDialogProps) {
  const { t } = useTranslation("collections");
  const isMobile = useIsMobile();

  const createLink = useCallback(
    async ({
      purpose,
      expiresInDays,
      expiresInHours,
      showPrices,
      showsScans,
      showsStats,
      requireGuestContact,
      requireGuestAccount,
      label,
      isPublic,
    }: ShareLinkOptions) => {
      const result = await createMonitorLink(
        collectionGuid,
        expiresInDays,
        showPrices,
        purpose,
        requireGuestContact,
        requireGuestAccount,
        showsScans,
        label,
        expiresInHours,
        isPublic,
        showsStats,
      );
      throwIfShareLinkLimitReached(result, SHARE_LINKS_PER_SUBJECT_MAX.collection);
      if (!result.success || !result.data) throw new Error(result.message);
      const link = {
        ...result.data,
        kind: "collection" as const,
        subjectGuid: collectionGuid,
      };
      return {
        guid: result.data.guid,
        url: shareLinkUrl(link),
        displayUrl: shareLinkDisplayUrl(link),
        expiresAt: result.data.expiresAt,
      };
    },
    [collectionGuid],
  );

  const revokeLinks = useCallback(async () => {
    const result = await revokeMonitorLinks(collectionGuid);
    if (!result.success) throw new Error(result.message);
  }, [collectionGuid]);

  return (
    <ShareLinkDialog
      subjectGuid={collectionGuid}
      title={t("shareMonitorLink.title")}
      description={t("shareMonitorLink.description")}
      revokedMessage={t("shareMonitorLink.revoked")}
      createLink={createLink}
      revokeLinks={revokeLinks}
      sharedCardsCollectionGuid={collectionGuid}
      canHideStats
      open={open}
      onOpenChange={onOpenChange}
      startsWithNewTradeLink={startsWithNewTradeLink}
      renderTrigger={open === undefined ? (activeLinkCount) => (
        <ShareLinkTriggerButton
          variant="outline"
          size="icon"
          className={cn("shrink-0", isMobile && MOBILE_ICON_BUTTON_CLASS)}
          label={t("shareMonitorLink.trigger")}
          activeLinkCount={activeLinkCount}
          showsTitle
        />
      ) : undefined}
    />
  );
}
