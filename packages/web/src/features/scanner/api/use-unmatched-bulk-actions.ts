import { invalidateUnmatchedCards } from "@/features/collections/lib/card-page-cache";
import type {
  UnmatchedBulkActionsInput,
  UnmatchedBulkActionsState,
} from "@/lib/interfaces/scanner";
import { toast } from "@/lib/toast";
import { removeUnmatchedScans } from "@magic-vault/shared";
import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { useTranslation } from "react-i18next";

export function useUnmatchedBulkActions({
  collectionGuid,
  selection,
  startRetry,
  removeScan,
}: UnmatchedBulkActionsInput): UnmatchedBulkActionsState {
  const { t } = useTranslation("scanner");
  const queryClient = useQueryClient();
  const [isRemoving, setIsRemoving] = useState(false);
  const [isRetryDialogOpen, setIsRetryDialogOpen] = useState(false);
  const [isRemoveDialogOpen, setIsRemoveDialogOpen] = useState(false);

  const retrySelected = () => {
    const scanIds = selection.selectedScanIds;
    setIsRetryDialogOpen(false);
    selection.clear();
    void startRetry(scanIds);
  };

  const removeSelected = async () => {
    if (isRemoving) return;
    const scanIds = selection.selectedScanIds;
    setIsRemoving(true);
    const { removedCount, failedCount } = await removeUnmatchedScans({
      scanIds,
      removeScan,
    });
    selection.clear();
    if (removedCount > 0) {
      toast.success(
        t("unmatchedCardsPanel.selection.removed", { count: removedCount }),
      );
    }
    if (failedCount > 0) {
      toast.error(
        t("unmatchedCardsPanel.selection.removeFailed", { count: failedCount }),
      );
    }
    await invalidateUnmatchedCards(queryClient, collectionGuid);
    setIsRemoving(false);
  };

  return {
    isRemoving,
    isRetryDialogOpen,
    setIsRetryDialogOpen,
    isRemoveDialogOpen,
    setIsRemoveDialogOpen,
    retrySelected,
    removeSelected,
  };
}
