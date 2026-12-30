import {
  confirmCollectionCard,
  setCollectionCardTags,
  setCollectionCardsCondition,
  setCollectionCardsFoilType,
} from "@/features/collections/api/collections";
import { useViewedCollection } from "@/features/collections/api/use-viewed-collection";
import {
  invalidateCollectionCards,
  updateInCardPages,
} from "@/features/collections/lib/card-page-cache";
import { useScannedCardEdits } from "@/features/scanner/api/use-scanned-cards";
import type { ViewedCollectionBulkEdits } from "@/lib/interfaces/cards";
import { toast } from "@/lib/toast";
import {
  withCardTags,
  type GroupedScannedCard,
  type Result,
} from "@magic-vault/shared";
import { useQueryClient } from "@tanstack/react-query";
import { useMemo } from "react";
import { useTranslation } from "react-i18next";

export function useViewedCollectionBulkEdits(): ViewedCollectionBulkEdits {
  const { collection, isViewingOther } = useViewedCollection();
  const {
    confirmCard,
    setCardsFoilType,
    setCardsCondition,
    setCardsTags,
    deleteCards,
  } = useScannedCardEdits();
  const queryClient = useQueryClient();
  const { t } = useTranslation("scanner");
  const viewedGuid = isViewingOther ? collection?.guid : undefined;

  return useMemo(() => {
    if (!viewedGuid) {
      return {
        confirmCard,
        setCardsFoilType,
        setCardsCondition,
        setCardsTags,
        deleteCards: (scanIds) => deleteCards(scanIds),
      };
    }
    const notifyEditFailed = () =>
      toast.error(t("scannedCards.editFailed.title"));
    const edit = (
      scanIds: string[],
      update: (item: GroupedScannedCard) => GroupedScannedCard,
      request: () => Promise<Result<unknown>>,
    ) => {
      if (scanIds.length === 0) return;
      updateInCardPages(queryClient, viewedGuid, new Set(scanIds), update);
      request()
        .then((result) => {
          if (!result.success) notifyEditFailed();
        })
        .catch(notifyEditFailed)
        .finally(() => void invalidateCollectionCards(queryClient, viewedGuid));
    };
    return {
      confirmCard: (scanId) =>
        edit(
          [scanId],
          (item) => ({
            ...item,
            corrected: true,
            reviewed: true,
            lowConfidenceMatch: false,
          }),
          () => confirmCollectionCard(viewedGuid, scanId),
        ),
      setCardsFoilType: (scanIds, foilType) =>
        edit(
          scanIds,
          (item) => ({
            ...item,
            isFoil: foilType != null,
            foilType: foilType ?? undefined,
          }),
          () => setCollectionCardsFoilType(viewedGuid, scanIds, foilType),
        ),
      setCardsCondition: (scanIds, condition, cardmarketCondition) =>
        edit(
          scanIds,
          (item) => ({ ...item, condition, cardmarketCondition: cardmarketCondition ?? undefined }),
          () => setCollectionCardsCondition(viewedGuid, scanIds, condition, cardmarketCondition ?? null),
        ),
      setCardsTags: (scanIds, tags, enabled) => {
        if (tags.length === 0) return;
        edit(
          scanIds,
          (item) => withCardTags(item, tags, enabled),
          () => setCollectionCardTags(viewedGuid, { scanIds, tags, enabled }),
        );
      },
      deleteCards: (scanIds) => deleteCards(scanIds, viewedGuid),
    };
  }, [
    viewedGuid,
    confirmCard,
    setCardsFoilType,
    setCardsCondition,
    setCardsTags,
    deleteCards,
    queryClient,
    t,
  ]);
}
