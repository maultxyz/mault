import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import * as Clipboard from "expo-clipboard";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { AccessibilityInfo } from "react-native";
import {
  cardTagsSetOn,
  conditionRequestFields,
  DEFAULT_CARD_CONDITION,
  hasAlternativeMatches,
  toCardCondition,
} from "@magic-vault/shared";
import { useConditionGrades } from "@/hooks/use-condition-grades";
import { ListGroup } from "@/components/ui/list-group";
import { ListRow } from "@/components/ui/list-row";
import { OptionSheet } from "@/components/ui/option-sheet";
import { Sheet } from "@/components/ui/sheet";
import { useToast } from "@/components/ui/toast-provider";
import { useMobileScanToolsEnabled } from "@/features/scanner/api/use-mobile-scan-tools-enabled";
import { useAvailableCardTags } from "@/features/business/api/use-marketplace-listings-enabled";
import { useShareScanImage } from "@/features/cards/api/use-share-scan-image";
import { useCardDeletion } from "@/features/cards/api/use-card-deletion";
import {
  cardUpdatePatch,
  patchCardsInCaches,
  restoreCardCaches,
  setCardTagsInCaches,
  snapshotCardCaches,
} from "@/features/cards/lib/card-list-cache";
import { invalidateCollectionCards, setCollectionCardTags, updateCollectionCard } from "@/features/collections/api/collection-cards";
import { useMoveCardsToCollection } from "@/features/collections/api/use-move-cards-to-collection";
import { usePrivateMoveConfirmation } from "@/features/storage/api/use-private-move-confirmation";
import { billingQueryOptions } from "@/features/org/api/billing";
import {
  moveCardsToStorageLocation,
  removeCardsFromStorageLocations,
  storageLocationsQueryOptions,
} from "@/features/storage/api/storage";
import { useActiveOrgId } from "@/hooks/use-org";
import { TOAST_UNDO_DURATION_MS } from "@/lib/constants/ui";
import type { CardActionsLocationMove, CardActionsTagToggle, CardActionsSheetProps, CardActionsUpdate } from "@/lib/interfaces/collections";
import type { CardCachePatchContext } from "@/lib/interfaces/undo";
import { errorMessageWithReason } from "@/lib/error-reason";
import { privateTitleIcon } from "@/lib/private-title-icon";

export function CardActionsSheet({ entry, collectionGuid, foilOptions, onSelect, onClose }: CardActionsSheetProps) {
  const { t } = useTranslation();
  const conditionGrades = useConditionGrades();
  const { confirmMoveToLocation, confirmMoveToCollection } = usePrivateMoveConfirmation();
  const queryClient = useQueryClient();
  const { showToast } = useToast();
  const [picker, setPicker] = useState<"foil" | "condition" | "tags" | "location" | "collection" | null>(null);
  const activeOrgId = useActiveOrgId();
  const billing = useQuery(billingQueryOptions(activeOrgId));
  const canMoveToLocation = !!billing.data && billing.data.storage !== false;
  const locations = useQuery(storageLocationsQueryOptions(activeOrgId, canMoveToLocation));
  const moveTargets = locations.data ?? [];
  const hasScanTools = useMobileScanToolsEnabled();
  const availableTags = useAvailableCardTags();
  const shareScanImage = useShareScanImage();
  const tagsSet = entry ? cardTagsSetOn(entry).filter((tag) => availableTags.includes(tag)) : [];
  const scanIds = entry?.scanIds?.length ? entry.scanIds : entry ? [entry.scanId] : [];
  const flagged = !!entry && (!!entry.lowConfidenceMatch || hasAlternativeMatches(entry)) && !entry.corrected;

  const update = useMutation({
    mutationFn: ({ scanIds: updatedScanIds, body }: CardActionsUpdate) =>
      Promise.all(updatedScanIds.map((scanId) => updateCollectionCard(collectionGuid, scanId, body))),
    onMutate: async ({ scanIds: updatedScanIds, body }: CardActionsUpdate): Promise<CardCachePatchContext> => ({
      snapshot: await patchCardsInCaches(queryClient, collectionGuid, updatedScanIds, cardUpdatePatch(body)),
    }),
    onSuccess: (_result, change) => {
      if (change.isUndo) {
        AccessibilityInfo.announceForAccessibility(t("recovery.restored"));
        return;
      }
      const { undoBody, changeMessage } = change;
      if (!undoBody || !changeMessage) return;
      showToast({
        message: changeMessage,
        durationMs: TOAST_UNDO_DURATION_MS,
        action: {
          label: t("recovery.undo"),
          onPress: () => update.mutate({ scanIds: change.scanIds, body: undoBody, isUndo: true }),
        },
      });
    },
    onError: (_error, change, context) => {
      if (context) restoreCardCaches(queryClient, context.snapshot);
      showToast({
        message: change.isUndo ? t("recovery.undoFailed") : t("cardDetail.saveFailed"),
        tone: "destructive",
        action: change.isUndo ? undefined : { label: t("recovery.retry"), onPress: () => update.mutate(change) },
      });
    },
    onSettled: () => invalidateCollectionCards(queryClient, collectionGuid),
  });

  const toggleTag = useMutation({
    mutationFn: ({ scanIds: taggedScanIds, tag, enabled }: CardActionsTagToggle) =>
      setCollectionCardTags(collectionGuid, { scanIds: taggedScanIds, tags: [tag], enabled }),
    onMutate: ({ scanIds: taggedScanIds, tag, enabled }: CardActionsTagToggle): CardCachePatchContext => {
      const snapshot = snapshotCardCaches(queryClient, collectionGuid);
      setCardTagsInCaches(queryClient, collectionGuid, taggedScanIds, [tag], enabled);
      return { snapshot };
    },
    onSuccess: (_result, { tag, enabled }) =>
      showToast({
        message: t(enabled ? "recovery.tagAdded" : "recovery.tagRemoved", { tag: t(`cardTags.names.${tag}`) }),
        tone: "success",
      }),
    onError: (_error, _toggle, context) => {
      if (context) restoreCardCaches(queryClient, context.snapshot);
      showToast({ message: t("cardDetail.saveFailed"), tone: "destructive" });
    },
    onSettled: () => invalidateCollectionCards(queryClient, collectionGuid),
  });
  const copyName = async () => {
    if (!entry) return;
    const { name } = entry.card;
    onClose();
    await Clipboard.setStringAsync(name);
    showToast({ message: t("collection.actions.nameCopied", { name }), tone: "success" });
  };

  const runUpdate = (change: CardActionsUpdate) => {
    onClose();
    update.mutate(change);
  };
  const deleteCards = useCardDeletion();

  const { targetCollections, moveToCollection } = useMoveCardsToCollection({
    sourceCollectionGuid: collectionGuid,
    onMoved: onClose,
  });

  const refreshAfterLocationChange = () => {
    void queryClient.invalidateQueries({ queryKey: ["storage-locations"] });
    invalidateCollectionCards(queryClient, collectionGuid);
  };

  const restoreLocation = useMutation({
    mutationFn: ({ scanIds: movedScanIds, previousLocationGuid }: CardActionsLocationMove) =>
      previousLocationGuid
        ? moveCardsToStorageLocation(previousLocationGuid, movedScanIds)
        : removeCardsFromStorageLocations(movedScanIds).then(() => undefined),
    onSuccess: () => AccessibilityInfo.announceForAccessibility(t("recovery.restored")),
    onError: (error) => showToast({ message: errorMessageWithReason(t("recovery.undoFailed"), error, t), tone: "destructive" }),
    onSettled: refreshAfterLocationChange,
  });

  const moveToLocation = useMutation({
    mutationFn: ({ scanIds: movedScanIds, locationGuid }: CardActionsLocationMove) =>
      moveCardsToStorageLocation(locationGuid, movedScanIds),
    onSuccess: (_result, move) => {
      const locationName = moveTargets.find((location) => location.guid === move.locationGuid)?.name ?? "";
      showToast({
        message: t("recovery.movedTo", { name: locationName }),
        durationMs: TOAST_UNDO_DURATION_MS,
        action: move.canUndo ? { label: t("recovery.undo"), onPress: () => restoreLocation.mutate(move) } : undefined,
      });
    },
    onError: (_error, move) =>
      showToast({
        message: t("storage.actionFailed"),
        tone: "destructive",
        action: { label: t("recovery.retry"), onPress: () => moveToLocation.mutate(move) },
      }),
    onSettled: refreshAfterLocationChange,
  });

  const removeCards = () => {
    onClose();
    deleteCards({ collectionGuid, scanIds });
  };

  return (
    <>
      <Sheet
        visible={!!entry && picker == null}
        onClose={onClose}
        title={entry?.card.name ?? ""}
        description={scanIds.length > 1 ? t("collection.actions.copies", { count: scanIds.length }) : null}
      >
        <ListGroup>
          {flagged ? (
            <ListRow
              icon="check"
              title={t("cardDetail.markCorrect")}
              disabled={update.isPending}
              onPress={() => runUpdate({ scanIds, body: { confirmed: true } })}
            />
          ) : null}
          <ListRow icon="sparkles" title={t("cardDetail.foil")} onPress={() => setPicker("foil")} />
          <ListRow icon="condition" title={t("cardDetail.condition")} onPress={() => setPicker("condition")} />
          {canMoveToLocation && moveTargets.length > 0 ? (
            <ListRow
              icon="transfer"
              title={t("storage.moveToLocation")}
              disabled={moveToLocation.isPending}
              onPress={() => setPicker("location")}
            />
          ) : null}
          {targetCollections.length > 0 ? (
            <ListRow
              icon="collections"
              title={t("storage.moveToCollection")}
              disabled={moveToCollection.isPending}
              onPress={() => setPicker("collection")}
            />
          ) : null}
          {hasScanTools ? (
            <>
              <ListRow icon="bookmark" title={t("cardTags.title")} onPress={() => setPicker("tags")} />
              <ListRow icon="copy" title={t("collection.actions.copyName")} onPress={() => void copyName()} />
              {entry && scanIds.length === 1 ? (
                <ListRow
                  icon="share"
                  title={t("collection.actions.shareScanPhoto")}
                  onPress={() => {
                    onClose();
                    shareScanImage.mutate({
                      collectionGuid,
                      scanId: entry.scanId,
                      side: "front",
                      cardName: entry.card.name,
                    });
                  }}
                />
              ) : null}
              {entry && onSelect ? (
                <ListRow
                  icon="checkAll"
                  title={t("collection.actions.select")}
                  onPress={() => {
                    onClose();
                    onSelect(entry);
                  }}
                />
              ) : null}
            </>
          ) : null}
          <ListRow icon="trash" tone="destructive" title={t("cardDetail.remove")} onPress={removeCards} />
        </ListGroup>
      </Sheet>
      <OptionSheet
        visible={picker === "foil"}
        title={t("cardDetail.foil")}
        options={[{ value: "", label: t("cardDetail.foilNone") }, ...foilOptions.map((type) => ({ value: type, label: type }))]}
        selected={[entry?.foilType ?? (entry?.isFoil ? foilOptions[0] : "")]}
        onSelect={(value) => {
          setPicker(null);
          const previousFoilType = entry?.foilType ?? (entry?.isFoil ? foilOptions[0] : null);
          runUpdate({
            scanIds,
            body: { isFoil: value !== "", foilType: value === "" ? null : value },
            undoBody: { isFoil: previousFoilType != null, foilType: previousFoilType },
            changeMessage: t("recovery.foilChanged", { value: value === "" ? t("cardDetail.foilNone") : value }),
          });
        }}
        onClose={() => setPicker(null)}
      />
      <OptionSheet
        visible={picker === "tags"}
        title={t("cardTags.title")}
        description={t("collection.actions.tagsDescription")}
        options={availableTags.map((tag) => ({ value: tag, label: t(`cardTags.names.${tag}`) }))}
        selected={tagsSet}
        onSelect={(value) => {
          setPicker(null);
          onClose();
          const tag = availableTags.find((candidate) => candidate === value);
          if (tag) toggleTag.mutate({ scanIds, tag, enabled: !tagsSet.includes(tag) });
        }}
        onClose={() => setPicker(null)}
      />
      <OptionSheet
        visible={picker === "condition"}
        title={t("cardDetail.condition")}
        options={conditionGrades.choices.map((choice) => ({ value: choice.value, label: choice.label }))}
        selected={[conditionGrades.gradeOf(entry ?? {})]}
        onSelect={(value) => {
          setPicker(null);
          const fields = conditionGrades.fieldsOfGrade(value);
          if (!fields) return;
          runUpdate({
            scanIds,
            body: conditionRequestFields(fields),
            undoBody: conditionRequestFields({
              condition: toCardCondition(entry?.condition ?? DEFAULT_CARD_CONDITION),
              cardmarketCondition: entry?.cardmarketCondition ?? null,
            }),
            changeMessage: t("recovery.conditionChanged", { value: conditionGrades.labelOfGrade(value) }),
          });
        }}
        onClose={() => setPicker(null)}
      />
      <OptionSheet
        visible={picker === "location"}
        title={t("storage.moveToLocation")}
        options={moveTargets.map((location) => ({ value: location.guid, label: location.name, titleIcon: privateTitleIcon(location, t) }))}
        selected={[]}
        searchPlaceholder={t("storage.searchLocations")}
        onSelect={async (locationGuid) => {
          setPicker(null);
          onClose();
          const previousLocationGuid = entry?.storageLocation?.guid ?? null;
          const confirmed = await confirmMoveToLocation({
            locationGuid,
            sourceLocationGuid: previousLocationGuid,
            sourceCollectionGuids: [collectionGuid],
          });
          if (!confirmed) return;
          moveToLocation.mutate({
            scanIds,
            locationGuid,
            previousLocationGuid,
            canUndo: scanIds.length === 1,
          });
        }}
        onClose={() => setPicker(null)}
      />
      <OptionSheet
        visible={picker === "collection"}
        title={t("storage.moveToCollection")}
        options={targetCollections.map((collection) => ({ value: collection.guid, label: collection.name, titleIcon: privateTitleIcon(collection, t) }))}
        selected={[]}
        searchPlaceholder={t("storage.searchCollections")}
        onSelect={async (targetCollectionGuid) => {
          setPicker(null);
          onClose();
          const confirmed = await confirmMoveToCollection({
            targetCollectionGuid,
            sourceCollectionGuids: [collectionGuid],
          });
          if (confirmed) moveToCollection.mutate({ scanIds, targetCollectionGuid });
        }}
        onClose={() => setPicker(null)}
      />
    </>
  );
}
