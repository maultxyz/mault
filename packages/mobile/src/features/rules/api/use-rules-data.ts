import { useQuery } from "@tanstack/react-query";
import { useMemo } from "react";
import {
  computeBinCount,
  DEFAULT_MODULE_COUNT,
  presetMatchedGameOptions,
  withCardKingdomBuylistRuleFieldsWhenReleased,
  withCollectorNumberRuleFieldWhenReleased,
  withDeprecatedDefaultRuleFields,
  withManapoolPriceRuleFieldWhenReleased,
  withPriceSourceRuleFieldsWhenReleased,
  withScanRuleFields,
  type Collection,
} from "@magic-vault/shared";
import { gamesQueryOptions } from "@/features/games/api/games";
import { useScanTarget } from "@/features/collections/api/use-scan-target";
import { binSetsQueryOptions } from "@/features/devices/api/devices";
import { configsFromSet } from "@/features/scanner/lib/bin-routing";
import { useSorter } from "@/features/sorter/api/use-sorter";
import { useActiveOrgId } from "@/hooks/use-org";
import type { RulesData } from "@/lib/interfaces/rules";
import { useWithBinCopyRuleFields } from "@/features/rules/api/use-bin-copy-rule-fields";
import { useWithCollectionCopyRuleFields } from "@/features/rules/api/use-collection-copy-rule-fields";
import { useWithCardLanguageRuleField } from "@/features/rules/api/use-card-language-rule-field";
import {
  useCardKingdomBuylistRulesEnabled,
  useScanRuleFieldLabels,
} from "@/features/rules/api/use-card-kingdom-buylist-rules";
import { useCollectorNumberRulesEnabled } from "@/features/rules/api/use-collector-number-rules-enabled";
import { usePriceSourceRuleFieldsEnabled } from "@/features/rules/api/use-price-source-rule-fields-enabled";
import { useManapoolPricesEnabled } from "@/features/cards/api/use-manapool-prices-enabled";

export function useRulesData(chosenCollection?: Collection): RulesData {
  const orgId = useActiveOrgId();
  const sorter = useSorter();
  const { collection: scanTarget, collectionsQuery: collections } = useScanTarget();
  const collection = chosenCollection ?? scanTarget;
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
  const withCollectionCopyRuleFields = useWithCollectionCopyRuleFields(collection?.game?.key);
  const withCardLanguageRuleField = useWithCardLanguageRuleField(collection);
  const collectorNumberRulesEnabled = useCollectorNumberRulesEnabled();
  const cardKingdomBuylistRulesEnabled = useCardKingdomBuylistRulesEnabled();
  const priceSourceRuleFieldsEnabled = usePriceSourceRuleFieldsEnabled();
  const manapoolPricesEnabled = useManapoolPricesEnabled();
  const scanRuleFieldLabels = useScanRuleFieldLabels();
  const fieldDefinitions = useMemo(
    () =>
      withDeprecatedDefaultRuleFields(
        withCollectionCopyRuleFields(
          withCardLanguageRuleField(
            withManapoolPriceRuleFieldWhenReleased(
              withPriceSourceRuleFieldsWhenReleased(
                withCardKingdomBuylistRuleFieldsWhenReleased(
                  withCollectorNumberRuleFieldWhenReleased(
                    withScanRuleFields(
                      collection?.game?.fieldDefinitions ?? [],
                      collection?.game?.foilTypes ?? [],
                      collection?.game?.key,
                      scanRuleFieldLabels,
                      presetMatchedGameOptions(activeSet, games),
                    ),
                    collection?.game?.key,
                    collectorNumberRulesEnabled,
                  ),
                  cardKingdomBuylistRulesEnabled,
                ),
                priceSourceRuleFieldsEnabled,
              ),
              manapoolPricesEnabled,
            ),
          ),
        ),
        collection?.game?.deprecatedDefaultFields,
      ),
    [
      collection?.game?.deprecatedDefaultFields,
      collection?.game?.fieldDefinitions,
      collection?.game?.foilTypes,
      collection?.game?.key,
      activeSet,
      cardKingdomBuylistRulesEnabled,
      collectorNumberRulesEnabled,
      games,
      manapoolPricesEnabled,
      priceSourceRuleFieldsEnabled,
      scanRuleFieldLabels,
      withCardLanguageRuleField,
      withCollectionCopyRuleFields,
    ],
  );
  const withBinCopyRuleFields = useWithBinCopyRuleFields();
  const binFieldDefinitions = useMemo(
    () => withBinCopyRuleFields(fieldDefinitions),
    [fieldDefinitions, withBinCopyRuleFields],
  );
  const freeformOptions = !!collection?.lang && collection.lang !== "en";

  return {
    collection,
    gameGuid,
    sets,
    activeSet,
    bins,
    fieldDefinitions,
    binFieldDefinitions,
    freeformOptions,
    isPending: collections.isPending || binSets.isPending,
    isError: collections.isError || binSets.isError,
    error: collections.error ?? binSets.error,
    isRefetching: collections.isRefetching || binSets.isRefetching,
    refetch: () => Promise.all([collections.refetch(), binSets.refetch()]),
  };
}
