import { releaseScanLock } from "@/features/collections/api/collections";
import { createMonitorLink } from "@/features/collections/api/monitor-links";
import { useCollections } from "@/features/collections/api/use-collections";
import { useCollectionLocks } from "@/lib/app-stream";
import { shareLinkUrl } from "@/features/share-links/lib/share-link-paths";
import { useShareLinkLengths } from "@/features/share-links/api/use-share-link-lengths";
import { copyTextFromPromise } from "@/lib/clipboard";
import type { ActiveCollectionSessionActions } from "@/lib/interfaces/collections";
import { toast } from "@/lib/toast";
import {
  SHARE_LINKS_PER_SUBJECT_MAX,
  ShareLinkCreationRateLimitedError,
  ShareLinkLimitReachedError,
  throwIfShareLinkLimitReached,
} from "@magic-vault/shared";
import { useCallback, useState } from "react";
import { useTranslation } from "react-i18next";

export function useActiveCollectionSessionActions(): ActiveCollectionSessionActions {
  const { t } = useTranslation("collections");
  const { activeCollection } = useCollections();
  const { locks, currentUserId } = useCollectionLocks();
  const [isReleasing, setIsReleasing] = useState(false);
  const [isSharing, setIsSharing] = useState(false);
  const { defaultExpiryDays } = useShareLinkLengths();

  const isLockedByMe = !!(
    activeCollection &&
    locks[activeCollection.guid] &&
    locks[activeCollection.guid].userId === currentUserId
  );

  const releaseScanSession = useCallback(async () => {
    if (!activeCollection) return;
    setIsReleasing(true);
    try {
      await releaseScanLock(activeCollection.guid);
      toast.success(t("switcher.sessionReleased"));
    } catch {
      toast.error(t("switcher.releaseFailed"));
    } finally {
      setIsReleasing(false);
    }
  }, [activeCollection, t]);

  const copyMonitorLink = useCallback(async () => {
    if (!activeCollection) return;
    const collectionGuid = activeCollection.guid;
    const created: { url?: string } = {};
    const urlPromise = createMonitorLink(collectionGuid, defaultExpiryDays).then((result) => {
      throwIfShareLinkLimitReached(result, SHARE_LINKS_PER_SUBJECT_MAX.collection);
      if (!result.success || !result.data) {
        throw new Error(result.message);
      }
      created.url = shareLinkUrl({
        ...result.data,
        kind: "collection",
        subjectGuid: collectionGuid,
      });
      return created.url;
    });
    setIsSharing(true);
    try {
      await copyTextFromPromise(urlPromise);
      toast.success(t("switcher.monitorLinkCopied"), {
        description: t("switcher.monitorLinkCopiedDescription", {
          count: defaultExpiryDays,
        }),
      });
    } catch (error) {
      if (created.url) {
        toast.error(t("switcher.copyLinkFailed"), {
          description: created.url,
        });
      } else if (error instanceof ShareLinkLimitReachedError) {
        toast.error(t("common:shareLink.limitReached", { max: error.maxShareLinks }));
      } else if (error instanceof ShareLinkCreationRateLimitedError) {
        toast.error(t("common:shareLink.creationRateLimited", { max: error.maxShareLinksPerHour }));
      } else {
        toast.error(t("common:shareLink.createFailed"));
      }
    } finally {
      setIsSharing(false);
    }
  }, [activeCollection, defaultExpiryDays, t]);

  return {
    isLockedByMe,
    isSharing,
    isReleasing,
    copyMonitorLink,
    releaseScanSession,
  };
}
