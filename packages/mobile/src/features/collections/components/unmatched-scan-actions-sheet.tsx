import { useQueryClient } from "@tanstack/react-query";
import { router } from "expo-router";
import { useTranslation } from "react-i18next";
import { Alert } from "react-native";
import { OptionSheet } from "@/components/ui/option-sheet";
import { useToast } from "@/components/ui/toast-provider";
import { invalidateUnmatchedCards, removeUnmatchedCard } from "@/features/collections/api/unmatched-cards";
import { formatDateTime } from "@/lib/dates";
import { errorMessageWithReason } from "@/lib/error-reason";
import type { UnmatchedScanActionsSheetProps } from "@/lib/interfaces/collections";

export function UnmatchedScanActionsSheet({
  scan,
  collectionGuid,
  onClose,
  onRetry,
  onSelect,
}: UnmatchedScanActionsSheetProps) {
  const { t, i18n } = useTranslation();
  const queryClient = useQueryClient();
  const { showToast } = useToast();

  const remove = async (scanId: string) => {
    try {
      await removeUnmatchedCard(collectionGuid, scanId);
      showToast({ message: t("unmatchedCards.selection.removed", { count: 1 }), tone: "success" });
    } catch (error) {
      showToast({ message: errorMessageWithReason(t("unmatchedCards.removeFailed"), error, t), tone: "destructive" });
    }
    invalidateUnmatchedCards(queryClient, collectionGuid);
  };

  const runAction = (action: string) => {
    const scanId = scan?.scanId;
    onClose();
    if (!scanId) return;
    if (action === "identify") {
      router.push({ pathname: "/unmatched-card", params: { guid: collectionGuid, scanId } });
    } else if (action === "select") {
      onSelect?.(scanId);
    } else if (action === "retry") {
      Alert.alert(t("unmatchedCards.retry.confirmTitle", { count: 1 }), t("unmatchedCards.retry.confirmDescription"), [
        { text: t("common.cancel"), style: "cancel" },
        { text: t("unmatchedCards.retry.confirm"), onPress: () => onRetry?.(scanId) },
      ]);
    } else if (action === "remove") {
      Alert.alert(t("unmatchedCards.removeTitle"), t("unmatchedCards.removeDescription"), [
        { text: t("common.cancel"), style: "cancel" },
        { text: t("unmatchedCards.remove"), style: "destructive", onPress: () => void remove(scanId) },
      ]);
    }
  };

  return (
    <OptionSheet
      visible={!!scan}
      title={scan ? t("collection.unmatchedTileLabel", { scannedAt: formatDateTime(scan.scannedAt, i18n.language) }) : ""}
      options={[
        { value: "identify", label: t("unmatchedCards.identifyTitle") },
        ...(onSelect ? [{ value: "select", label: t("unmatchedCards.selectAction") }] : []),
        ...(onRetry ? [{ value: "retry", label: t("unmatchedCards.retry.action") }] : []),
        { value: "remove", label: t("unmatchedCards.remove") },
      ]}
      selected={[]}
      onSelect={runAction}
      onClose={onClose}
    />
  );
}
