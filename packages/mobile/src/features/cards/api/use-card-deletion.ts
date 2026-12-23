import { useQueryClient } from "@tanstack/react-query";
import { useCallback } from "react";
import { useTranslation } from "react-i18next";
import { Alert } from "react-native";
import { useToast } from "@/components/ui/toast-provider";
import {
  hideCardsInCaches,
  restoreCardCaches,
  snapshotCardCaches,
} from "@/features/cards/lib/card-list-cache";
import {
  invalidateCollectionCards,
  removeCollectionCard,
  removeCollectionCards,
} from "@/features/collections/api/collection-cards";
import type { CardDeletionRequest } from "@/lib/interfaces/undo";

export function useCardDeletion(): (request: CardDeletionRequest) => void {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const { showToast } = useToast();

  return useCallback(
    function deleteCards(request: CardDeletionRequest) {
      const { collectionGuid, scanIds, message, onHidden, onRestored, onCommitted } = request;
      const count = scanIds.length;
      if (count === 0) return;
      const isBulkDeletion = count > 1;
      const progressToastKey = `card-deletion:${collectionGuid}:${scanIds[0]}`;

      const runDeletion = async () => {
        const snapshot = snapshotCardCaches(queryClient, collectionGuid);
        hideCardsInCaches(queryClient, collectionGuid, scanIds);
        onHidden?.();
        if (isBulkDeletion) {
          showToast({
            message: t("recovery.cardsRemoving", { count }),
            toastKey: progressToastKey,
            skipsWhileAnotherToastIsShown: true,
          });
        }
        try {
          if (count === 1) await removeCollectionCard(collectionGuid, scanIds[0]);
          else await removeCollectionCards(collectionGuid, scanIds);
        } catch {
          restoreCardCaches(queryClient, snapshot);
          onRestored?.();
          showToast({
            message: t("cardDetail.removeFailed"),
            tone: "destructive",
            action: { label: t("recovery.retry"), onPress: () => void runDeletion() },
          });
          return;
        }
        invalidateCollectionCards(queryClient, collectionGuid);
        void queryClient.invalidateQueries({ queryKey: ["collections"] });
        onCommitted?.();
        showToast({
          message: message ?? t("recovery.cardsRemoved", { count }),
          tone: "success",
          toastKey: progressToastKey,
          skipsWhileAnotherToastIsShown: true,
        });
      };

      if (!isBulkDeletion) {
        void runDeletion();
        return;
      }
      Alert.alert(
        t("recovery.removeCardsConfirmTitle", { count }),
        t("recovery.removeCardsConfirmDescription", { count }),
        [
          { text: t("common.cancel"), style: "cancel" },
          {
            text: t("cardDetail.remove"),
            style: "destructive",
            onPress: () => void runDeletion(),
          },
        ],
      );
    },
    [queryClient, showToast, t],
  );
}
