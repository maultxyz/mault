import { useQueryClient } from "@tanstack/react-query";
import { removeUnmatchedScans } from "@magic-vault/shared";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Alert } from "react-native";
import { useToast } from "@/components/ui/toast-provider";
import { invalidateUnmatchedCards, removeUnmatchedCard } from "@/features/collections/api/unmatched-cards";
import type { UnmatchedBulkActionsInput, UnmatchedBulkActionsState } from "@/lib/interfaces/scanner";

export function useUnmatchedBulkActions({
  collectionGuid,
  scanIds,
  startRetry,
  onFinished,
}: UnmatchedBulkActionsInput): UnmatchedBulkActionsState {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const { showToast } = useToast();
  const [isRemoving, setIsRemoving] = useState(false);
  const count = scanIds.length;

  const remove = async () => {
    setIsRemoving(true);
    const { removedCount, failedCount } = await removeUnmatchedScans({
      scanIds,
      removeScan: (scanId) => removeUnmatchedCard(collectionGuid, scanId).then(() => true),
    });
    onFinished();
    setIsRemoving(false);
    invalidateUnmatchedCards(queryClient, collectionGuid);
    if (failedCount > 0) {
      showToast({ message: t("unmatchedCards.selection.removeFailed", { count: failedCount }), tone: "destructive" });
    } else if (removedCount > 0) {
      showToast({ message: t("unmatchedCards.selection.removed", { count: removedCount }), tone: "success" });
    }
  };

  return {
    isRemoving,
    confirmRetry: () =>
      Alert.alert(t("unmatchedCards.retry.confirmTitle", { count }), t("unmatchedCards.retry.confirmDescription"), [
        { text: t("common.cancel"), style: "cancel" },
        {
          text: t("unmatchedCards.retry.confirm"),
          onPress: () => {
            onFinished();
            void startRetry(scanIds);
          },
        },
      ]),
    confirmRemove: () =>
      Alert.alert(t("unmatchedCards.selection.removeTitle", { count }), t("unmatchedCards.removeAllDescription"), [
        { text: t("common.cancel"), style: "cancel" },
        { text: t("unmatchedCards.selection.remove"), style: "destructive", onPress: () => void remove() },
      ]),
  };
}
