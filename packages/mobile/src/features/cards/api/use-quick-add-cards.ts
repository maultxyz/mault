import type { AddManualCardRequest, AddManualCardResult } from "@magic-vault/shared";
import { useQueryClient } from "@tanstack/react-query";
import * as Crypto from "expo-crypto";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { AccessibilityInfo } from "react-native";
import { useToast } from "@/components/ui/toast-provider";
import { invalidateCollectionCards, removeCollectionCards } from "@/features/collections/api/collection-cards";
import { apiPost } from "@/lib/api/client";
import { errorMessageWithReason } from "@/lib/error-reason";
import { BUSINESS_INTAKE_QUERY_KEY } from "@/lib/constants/business";
import type { QuickAddLogEntry, QuickAddRequest } from "@/lib/interfaces/cards";

export function useQuickAddCards() {
  const { t } = useTranslation();
  const { showToast } = useToast();
  const queryClient = useQueryClient();
  const [entries, setEntries] = useState<QuickAddLogEntry[]>([]);

  const updateEntry = (entryId: string, changes: Partial<QuickAddLogEntry>) =>
    setEntries((current) => current.map((entry) => (entry.id === entryId ? { ...entry, ...changes } : entry)));

  const refreshCardLists = (collectionGuid: string) => {
    invalidateCollectionCards(queryClient, collectionGuid);
    void queryClient.invalidateQueries({ queryKey: ["collections"] });
    void queryClient.invalidateQueries({ queryKey: ["owned-card-search"] });
    void queryClient.invalidateQueries({ queryKey: ["storage-locations"] });
    void queryClient.invalidateQueries({ queryKey: BUSINESS_INTAKE_QUERY_KEY });
  };

  const addCards = async ({ collectionGuid, ...request }: QuickAddRequest) => {
    const entryId = Crypto.randomUUID();
    const { name } = request.card;
    setEntries((current) => [
      { ...request, collectionGuid, id: entryId, status: "saving", scanIds: [] },
      ...current,
    ]);
    try {
      const result = await apiPost<AddManualCardResult>(
        `/api/collections/${collectionGuid}/cards/manual`,
        request satisfies AddManualCardRequest,
      );
      if (!result.success || !result.data) throw new Error(result.message);
      updateEntry(entryId, {
        status: "added",
        isFoil: result.data.isFoil === true,
        scanIds: result.addedScanIds ?? [result.data.scanId],
      });
      AccessibilityInfo.announceForAccessibility(t("quickAdd.addedAnnouncement", { count: request.quantity, name }));
      refreshCardLists(collectionGuid);
    } catch (error) {
      updateEntry(entryId, { status: "failed" });
      showToast({
        message: errorMessageWithReason(t("quickAdd.failedAnnouncement", { name }), error, t),
        tone: "destructive",
      });
    }
  };

  const undoEntry = async (entry: QuickAddLogEntry) => {
    updateEntry(entry.id, { status: "undoing" });
    try {
      await removeCollectionCards(entry.collectionGuid, entry.scanIds);
      updateEntry(entry.id, { status: "undone" });
      AccessibilityInfo.announceForAccessibility(t("quickAdd.undoneAnnouncement", { name: entry.card.name }));
      refreshCardLists(entry.collectionGuid);
    } catch (error) {
      updateEntry(entry.id, { status: "added" });
      showToast({ message: errorMessageWithReason(t("quickAdd.undoFailed"), error, t), tone: "destructive" });
    }
  };

  return { entries, addCards, undoEntry };
}
