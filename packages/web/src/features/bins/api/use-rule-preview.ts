import { useBinConfigs } from "@/features/bins/api/use-bin-configs";
import { rulePreviewCardsQueryOptions } from "@/features/collections/api/collection-cards";
import { useCollections } from "@/features/collections/api/use-collections";
import type { RulePreview } from "@/lib/interfaces/bins";
import {
  alphabetIgnoredWordsFromText,
  previewBinDestinations,
  RULE_PREVIEW_SAMPLE_SIZE,
  toRuleCard,
} from "@magic-vault/shared";
import { useQuery } from "@tanstack/react-query";
import { useMemo } from "react";

export function useRulePreview(): RulePreview {
  const {
    usesRuleBuilder,
    draftConfigs,
    selectedSet,
    ruleFieldDefinitions,
    effectiveMode,
    isModeDirty,
  } = useBinConfigs();
  const binSet = useMemo(
    () =>
      selectedSet && isModeDirty
        ? {
            ...selectedSet,
            autoAssignField: effectiveMode.autoAssignField,
            scanOnly: effectiveMode.scanOnly,
            scanOnlyBin: effectiveMode.scanOnlyMatchedBin,
            isRepackMode: effectiveMode.isRepackMode,
            isAlphabetMode: effectiveMode.isAlphabetMode,
            alphabetIgnoredWords: alphabetIgnoredWordsFromText(
              effectiveMode.alphabetIgnoredWordsText,
            ),
            isChaosMode: effectiveMode.isChaosMode,
            chaosBinSize: effectiveMode.chaosBinSize,
            isOrderSortMode: effectiveMode.isOrderSortMode,
          }
        : selectedSet,
    [selectedSet, isModeDirty, effectiveMode],
  );
  const { activeCollection } = useCollections();
  const collectionGuid = activeCollection?.guid;
  const { data, isLoading, isError } = useQuery({
    ...rulePreviewCardsQueryOptions(collectionGuid),
    enabled: usesRuleBuilder && !!collectionGuid,
  });

  return useMemo(() => {
    const sample = (data?.items ?? []).slice(0, RULE_PREVIEW_SAMPLE_SIZE);
    const destinations = previewBinDestinations(
      sample.map((entry) =>
        toRuleCard(entry.card, {
          isFoil: !!entry.isFoil,
          foilType: entry.foilType,
          stamp: entry.stamp,
        }),
      ),
      {
        binSet,
        configs: draftConfigs,
        fieldDefinitions: ruleFieldDefinitions,
      },
    );
    const countByBin = new Map<number, number>();
    const cards = sample.map((entry, index) => {
      const binNumber = destinations[index];
      if (binNumber != null) {
        countByBin.set(binNumber, (countByBin.get(binNumber) ?? 0) + 1);
      }
      return {
        scanId: entry.scanId,
        name: entry.card.name,
        image: entry.card.image,
        binNumber,
        card: entry.card,
        isFoil: !!entry.isFoil,
        foilType: entry.foilType ?? null,
      };
    });
    return {
      cards,
      countByBin,
      binSet: binSet ?? null,
      configs: draftConfigs,
      isLoading,
      isError,
    };
  }, [data, binSet, draftConfigs, ruleFieldDefinitions, isLoading, isError]);
}
