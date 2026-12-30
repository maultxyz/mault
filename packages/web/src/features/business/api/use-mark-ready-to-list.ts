import { businessKeys, markReadyToList, undoReadyToList } from "@/features/business/api/business";
import { useBusinessAccess } from "@/features/business/api/use-business";
import { useMarketplaceListingsEnabled } from "@/features/business/api/use-marketplace-listings-enabled";
import { invalidateCollectionCards } from "@/features/collections/lib/card-page-cache";
import { useFeatureFlag } from "@/features/feature-flags/api/use-feature-flag";
import { storageLocationKeys } from "@/features/storage/api/storage-locations";
import type { MarkReadyToListState } from "@/lib/interfaces/business";
import { toast } from "@/lib/toast";
import { markAllReadyToList, undoAllReadyToList, type ReadyToListScope } from "@magic-vault/shared";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";

export function useMarkReadyToList(): MarkReadyToListState {
  const { t, i18n } = useTranslation("business");
  const queryClient = useQueryClient();
  const { orgId, access } = useBusinessAccess();
  const canListOnMarketplaces = useMarketplaceListingsEnabled();
  const isFlagOn = useFeatureFlag("quickListing");
  const countText = (key: string, count: number) =>
    t(`readyToList.${key}`, { count, formattedCount: count.toLocaleString(i18n.language) });
  const refresh = (changedCollectionGuids: string[] = []) => {
    void queryClient.invalidateQueries({ queryKey: businessKeys.overview(orgId) });
    void queryClient.invalidateQueries({ queryKey: storageLocationKeys.root() });
    for (const guid of changedCollectionGuids) invalidateCollectionCards(queryClient, guid);
  };

  const undo = useMutation({
    mutationFn: (markedAt: string) => undoAllReadyToList(markedAt, undoReadyToList),
    onSuccess: ({ unmarkedCardCount, changedCollectionGuids }) => {
      refresh(changedCollectionGuids);
      toast.success(countText("undone", unmarkedCardCount));
    },
    onError: () => {
      refresh();
      toast.error(t("readyToList.undoFailed"));
    },
  });
  const mark = useMutation({
    mutationFn: (scope: ReadyToListScope) => markAllReadyToList(scope, markReadyToList),
    onSuccess: ({ markedAt, markedCardCount, skippedForReviewCardCount, changedCollectionGuids }) => {
      refresh(changedCollectionGuids);
      const skipped =
        skippedForReviewCardCount > 0 ? countText("skippedForReview", skippedForReviewCardCount) : undefined;
      if (markedCardCount === 0) {
        toast.info(t("readyToList.nothingMarked"), { description: skipped });
        return;
      }
      toast.success(countText("marked", markedCardCount), {
        description: skipped,
        action: { label: t("readyToList.undo"), onClick: () => undo.mutate(markedAt) },
      });
    },
    onError: () => {
      refresh();
      toast.error(t("readyToList.markFailed"));
    },
  });

  return {
    canMarkAll: isFlagOn && canListOnMarketplaces && !!access && !access.isLocked && access.canManageListings,
    isMarking: mark.isPending || undo.isPending,
    markAll: mark.mutate,
  };
}
