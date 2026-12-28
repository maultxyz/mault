import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { Alert } from "react-native";
import * as Crypto from "expo-crypto";
import {
  canCorrectionChangeBin,
  CollectionCopyCounter,
  correctedScanFoilType,
  releasedPickListNameAfterCorrection,
  resolveCorrectedScanBin,
  toRuleCard,
  usesCollectionCopyRules,
  withRawCardDataForRules,
  type AutoAssignTarget,
  type BinConfig,
  type PlayingCard,
  type ScanRoutingContext,
  type ScannedCard,
} from "@magic-vault/shared";
import { invalidateCollectionCards, updateCollectionCard } from "@/features/collections/api/collection-cards";
import { binSetsQueryOptions } from "@/features/devices/api/devices";
import { getCardById } from "@/features/scanner/api/card-search";
import { fetchCollectionCopyCounts } from "@/features/scanner/api/bin-counts";
import { useCollectionCopyRulesEnabled } from "@/features/rules/api/use-collection-copy-rule-fields";
import { orgSettingsQueryOptions } from "@/features/org/api/org-settings";
import { markPickListFound, saveBinConfig } from "@/features/rules/api/bin-sets";
import { useRulesData } from "@/features/rules/api/use-rules-data";
import { binSaveInputWithRules } from "@/features/rules/lib/bin-rule-transfer";
import { useActiveOrgId } from "@/hooks/use-org";
import { scanningSettingsAlertButton, withScanningSettingsHint } from "@/features/cards/lib/scanning-settings-hint";
import type { CardCorrection } from "@/lib/interfaces/cards";

export function useCardCorrection(guid: string): CardCorrection {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const rules = useRulesData();
  const orgId = useActiveOrgId();
  const { data: orgSettings } = useQuery(orgSettingsQueryOptions(orgId));
  const promptEnabled = orgSettings?.correctionBinPrompt ?? true;

  const moveTo = useMutation({
    mutationFn: ({ scanId, binNumber }: { scanId: string; binNumber: number }) =>
      updateCollectionCard(guid, scanId, { binNumber }),
    onSettled: () => invalidateCollectionCards(queryClient, guid),
  });

  const correction = useMutation({
    mutationFn: ({ entry, card }: { entry: ScannedCard; card: PlayingCard }) =>
      updateCollectionCard(guid, entry.scanId, {
        card: { ...card, distance: 0, confidence: 1 },
      }),
    onSettled: () => invalidateCollectionCards(queryClient, guid),
  });

  const refreshBinSets = () => queryClient.invalidateQueries({ queryKey: binSetsQueryOptions(orgId).queryKey });

  const saveAutoAssign = (bin: BinConfig, target: AutoAssignTarget) => {
    void saveBinConfig(binSaveInputWithRules(bin, target.rules, rules.gameGuid))
      .then(refreshBinSets)
      .catch((error: unknown) => console.warn("Saving the learned auto-assign rule failed", error));
  };

  const recordPickListMove = (binNumber: number, name: string | undefined, delta: number) => {
    const binGuid = rules.bins.find((bin) => bin.binNumber === binNumber)?.guid;
    if (!name || !binGuid) return;
    void markPickListFound(binGuid, { name, delta })
      .then(refreshBinSets)
      .catch((error: unknown) => console.warn("Updating the pick list failed", error));
  };

  const wasBinEmptiedSinceScan = (entry: ScannedCard) =>
    (rules.bins.find((bin) => bin.binNumber === entry.binNumber)?.lastEmptiedAt ?? 0) >= entry.scannedAt;

  const shouldPromptMove = (entry: ScannedCard) =>
    promptEnabled &&
    entry.binNumber != null &&
    rules.collection?.guid === guid &&
    !wasBinEmptiedSinceScan(entry) &&
    canCorrectionChangeBin(entry, rules.activeSet);

  const isCollectionCopyRulesEnabled = useCollectionCopyRulesEnabled();
  const loadCollectionCopies = (): Promise<CollectionCopyCounter | null> =>
    isCollectionCopyRulesEnabled && usesCollectionCopyRules(rules.bins)
      ? fetchCollectionCopyCounts(guid)
          .then((counts) => new CollectionCopyCounter(counts))
          .catch((error: unknown) => {
            console.warn("Loading collection copy counts failed", error);
            return null;
          })
      : Promise.resolve(null);

  const promptMove = (
    entry: ScannedCard,
    card: PlayingCard,
    ruleCard: PlayingCard,
    collectionCopies: CollectionCopyCounter | null,
  ) => {
    const currentBin = entry.binNumber;
    if (!shouldPromptMove(entry) || currentBin == null) return;
    const routingContext: ScanRoutingContext = {
      binSet: rules.activeSet,
      configs: rules.bins,
      fieldDefinitions: rules.fieldDefinitions,
      binContents: [],
      countCardsInBin: () => 0,
      isBinFull: () => false,
      binRoom: () => Number.POSITIVE_INFINITY,
      createRuleId: () => Crypto.randomUUID(),
      collectionCopies: (copy) => collectionCopies?.countsFor(copy) ?? null,
    };
    const corrected = resolveCorrectedScanBin(ruleCard, currentBin, routingContext);
    if (corrected.bin && corrected.autoAssignTarget) saveAutoAssign(corrected.bin, corrected.autoAssignTarget);
    const target = corrected.bin?.binNumber;
    const releasedPickListName = releasedPickListNameAfterCorrection(
      entry.card.name,
      currentBin,
      corrected,
      rules.bins,
    );

    if (target == null) {
      Alert.alert(
        t("binCorrection.noBin.title", { name: card.name }),
        withScanningSettingsHint(t, t("binCorrection.noBin.description")),
        [scanningSettingsAlertButton(t), { text: t("binCorrection.ok") }],
      );
      return;
    }
    if (target === currentBin) {
      Alert.alert(
        t("binCorrection.staysIn.title", { name: card.name, bin: target }),
        withScanningSettingsHint(t, t("binCorrection.staysIn.description")),
        [scanningSettingsAlertButton(t), { text: t("binCorrection.ok") }],
      );
      return;
    }
    Alert.alert(
      t("binCorrection.move.title", { name: card.name, to: target }),
      withScanningSettingsHint(t, t("binCorrection.move.description", { from: currentBin, to: target })),
      [
        scanningSettingsAlertButton(t),
        { text: t("binCorrection.leave", { bin: currentBin }), style: "cancel" },
        {
          text: t("binCorrection.moved", { bin: target }),
          onPress: () => {
            recordPickListMove(currentBin, releasedPickListName, -1);
            recordPickListMove(target, corrected.pickListName, 1);
            moveTo.mutate({ scanId: entry.scanId, binNumber: target });
          },
        },
      ],
    );
  };

  const ruleSourceCardOf = (card: PlayingCard, failureMessage: string) =>
    withRawCardDataForRules(card, (cardWithoutRawData) =>
      getCardById(cardWithoutRawData.id, guid, cardWithoutRawData.lang, cardWithoutRawData.gameKey),
    ).catch((error: unknown) => {
      console.warn(failureMessage, error);
      return card;
    });

  return {
    correct: async (entry, card) => {
      await correction.mutateAsync({ entry, card });
      if (!shouldPromptMove(entry)) return;
      const ruleSourceCard = await ruleSourceCardOf(card, "Loading the corrected card's game fields failed");
      const correctedFoilType = correctedScanFoilType(card, entry, card.gameKey);
      const collectionCopies = await loadCollectionCopies();
      promptMove(
        entry,
        card,
        toRuleCard(
          { ...ruleSourceCard, distance: 0, confidence: 1 },
          { isFoil: correctedFoilType !== null, foilType: correctedFoilType },
        ),
        collectionCopies,
      );
    },
    promptAfterScanStateEdit: async (editedEntry) => {
      if (!shouldPromptMove(editedEntry)) return;
      const ruleSourceCard = await ruleSourceCardOf(editedEntry.card, "Loading the edited card's game fields failed");
      const collectionCopies = await loadCollectionCopies();
      promptMove(
        editedEntry,
        editedEntry.card,
        toRuleCard(ruleSourceCard, {
          isFoil: !!editedEntry.isFoil,
          foilType: editedEntry.foilType ?? null,
          stamp: editedEntry.stamp ?? null,
        }),
        collectionCopies,
      );
    },
    isPending: correction.isPending,
  };
}
