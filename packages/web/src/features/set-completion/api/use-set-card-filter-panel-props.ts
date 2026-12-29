import { useModuleCount } from "@/features/calibration/api/use-module-count";
import { toCardFacetStats } from "@/features/scanner/lib/compute-stats";
import type { CardFilterPanelProps } from "@/lib/interfaces/cards";
import type { SetCardFilterPanelOptions } from "@/lib/interfaces/set-completion";
import { sortByLabel } from "@/lib/utils";
import { cardFilterableFields, computeBinCount } from "@magic-vault/shared";

export function useSetCardFilterPanelProps({
  facets,
  game,
  filters,
  onFiltersChange,
}: SetCardFilterPanelOptions): CardFilterPanelProps {
  const moduleCount = useModuleCount();
  const { rarities, colors, foilTypes, ...copyFacets } = toCardFacetStats(facets, game.key);
  return {
    activeFilters: filters,
    onFiltersChange,
    availableRarities: rarities,
    availableColors: colors,
    availableFoilTypes: foilTypes,
    filterFacets: { ...copyFacets, sets: [] },
    filterableFields: sortByLabel(cardFilterableFields(game.fieldDefinitions)),
    binCount: computeBinCount(moduleCount),
  };
}
