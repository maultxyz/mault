import { useQuery } from "@tanstack/react-query";
import { useMemo } from "react";
import {
  computeBinCount,
  DEFAULT_MODULE_COUNT,
  presetMatchedGameOptions,
  withScanRuleFields,
} from "@magic-vault/shared";
import { gamesQueryOptions } from "@/features/games/api/games";
import { useScanTarget } from "@/features/collections/api/use-scan-target";
import { binSetsQueryOptions } from "@/features/devices/api/devices";
import { configsFromSet } from "@/features/scanner/lib/bin-routing";
import { useSorter } from "@/features/sorter/api/use-sorter";
import { useActiveOrgId } from "@/hooks/use-org";
import type { RulesData } from "@/lib/interfaces/rules";
import { useWithCollectionCopyRuleFields } from "@/features/rules/api/use-collection-copy-rule-fields";
import { useWithCardLanguageRuleField } from "@/features/rules/api/use-card-language-rule-field";

export function useRulesData(): RulesData {
  const orgId = useActiveOrgId();
  const sorter = useSorter();
  const { collection, collectionsQuery: collections } = useScanTarget();
  const binSets = useQuery(binSetsQueryOptions(orgId));
  const gameGuid = collection?.game?.guid ?? undefined;

  const sets = useMemo(
    () => (binSets.data ?? []).filter((s) => (s.game?.guid ?? undefined) === gameGuid),
    [binSets.data, gameGuid],
  );
  const activeSet = sets.find((s) => s.isActive) ?? sets[0];
  const moduleCount = sorter.device?.moduleCount ?? DEFAULT_MODULE_COUNT;
  const bins = useMemo(() => configsFromSet(activeSet, computeBinCount(moduleCount)), [activeSet, moduleCount]);
  const { data: games = [] } = useQuery(gamesQueryOptions);
  const withCollectionCopyRuleFields = useWithCollectionCopyRuleFields();
  const withCardLanguageRuleField = useWithCardLanguageRuleField(collection);
  const fieldDefinitions = useMemo(
    () =>
      withCollectionCopyRuleFields(
        withCardLanguageRuleField(
          withScanRuleFields(
            collection?.game?.fieldDefinitions ?? [],
            collection?.game?.foilTypes ?? [],
            collection?.game?.key,
            undefined,
            presetMatchedGameOptions(activeSet, games),
          ),
        ),
      ),
    [
      collection?.game?.fieldDefinitions,
      collection?.game?.foilTypes,
      collection?.game?.key,
      activeSet,
      games,
      withCardLanguageRuleField,
      withCollectionCopyRuleFields,
    ],
  );
  const freeformOptions = !!collection?.lang && collection.lang !== "en";

  return {
    collection,
    gameGuid,
    sets,
    activeSet,
    bins,
    fieldDefinitions,
    freeformOptions,
    isPending: collections.isPending || binSets.isPending,
    isError: collections.isError || binSets.isError,
    error: collections.error ?? binSets.error,
    isRefetching: collections.isRefetching || binSets.isRefetching,
    refetch: () => Promise.all([collections.refetch(), binSets.refetch()]),
  };
}
