import { useFoilOptions } from "@/features/cards/api/use-foil-options";
import { useMoveCardsToCollection } from "@/features/collections/api/use-move-cards-to-collection";
import { useMoveTargetCollections } from "@/features/collections/api/use-move-target-collections";
import { useViewedCollection } from "@/features/collections/api/use-viewed-collection";
import { useStorageAccess } from "@/features/storage/api/use-storage-access";
import { useMoveCardsToLocation } from "@/features/storage/api/use-storage-locations";
import { useViewedCollectionBulkEdits } from "@/features/collections/api/use-viewed-collection-bulk-edits";
import {
  cardFoilTypeOptions,
  cardTagsSetOn,
  type CardTag,
  type GroupedScannedCard,
  hasAlternativeMatches,
} from "@magic-vault/shared";
import { useTranslation } from "react-i18next";
import { useConditionGrades } from "@/hooks/use-condition-scale";
import { copyWithToast } from "@/lib/clipboard";

export function useCardActions(entry: GroupedScannedCard) {
  const { t } = useTranslation("cards");
  const {
    confirmCard,
    setCardsFoilType,
    setCardsCondition,
    setCardsTags,
    deleteCards,
  } = useViewedCollectionBulkEdits();
  const gameFoilOptions = useFoilOptions();
  const { collection: viewedCollection } = useViewedCollection();
  const { isLocked: storageLocked } = useStorageAccess();
  const { moveCards, isMoving } = useMoveCardsToLocation();
  const sourceCollectionGuid = viewedCollection?.guid;
  const conditionGrades = useConditionGrades();
  const targetCollections = useMoveTargetCollections(sourceCollectionGuid);
  const { moveToCollection, isMovingToCollection } =
    useMoveCardsToCollection(sourceCollectionGuid);

  return {
    foilOptions: cardFoilTypeOptions(
      gameFoilOptions,
      entry.card,
      entry.foilType,
    ),
    canConfirm:
      (entry.lowConfidenceMatch || hasAlternativeMatches(entry)) &&
      !entry.corrected,
    currentFoil: entry.foilType ?? (entry.isFoil ? t("foil") : null),
    currentCondition: conditionGrades.gradeOf(entry),
    conditionChoices: conditionGrades.choices,
    confirm: () => {
      for (const scanId of entry.scanIds) confirmCard(scanId);
    },
    setFoil: (foilType: string | null) =>
      setCardsFoilType(entry.scanIds, foilType),
    setCondition: (grade: string) => {
      const fields = conditionGrades.fieldsOfGrade(grade);
      if (fields) setCardsCondition(entry.scanIds, fields.condition, fields.cardmarketCondition);
    },
    tagsSet: cardTagsSetOn(entry),
    toggleTag: (tag: CardTag) =>
      setCardsTags(entry.scanIds, [tag], !cardTagsSetOn(entry).includes(tag)),
    copyName: async () => {
      await copyWithToast(
        entry.card.name,
        t("cardContextMenu.copied"),
        t("cardContextMenu.copyFailed"),
      );
    },
    remove: () => deleteCards(entry.scanIds),
    canMoveToLocation: !storageLocked,
    canMove: !storageLocked || targetCollections.length > 0,
    sourceCollectionGuid,
    isMovingToLocation: isMoving || isMovingToCollection,
    moveToLocation: (locationGuid: string) =>
      moveCards({
        guid: locationGuid,
        scanIds: entry.scanIds,
        collectionGuid: viewedCollection?.guid,
      }),
    moveToCollection: (targetCollectionGuid: string) =>
      moveToCollection(entry.scanIds, targetCollectionGuid),
  };
}
