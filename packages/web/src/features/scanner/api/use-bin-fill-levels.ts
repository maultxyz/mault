import { useBinConfigs } from "@/features/bins/api/use-bin-configs";
import { useComputedBinFillLevels } from "@/features/scanner/api/use-computed-bin-fill-levels";
import type { BinFillLevel } from "@/lib/interfaces/scanner";
import { binFillDisplayCapacity } from "@magic-vault/shared";
import { useMemo } from "react";

export function useBinFillLevels(): BinFillLevel[] {
  const { levels } = useComputedBinFillLevels();
  const { configs, selectedSet } = useBinConfigs();
  return useMemo(
    () =>
      levels.map((level) => {
        const capacity = binFillDisplayCapacity(
          level.capacity,
          selectedSet,
          configs,
          level.binNumber,
        );
        if (capacity === level.capacity) return level;
        const percent = capacity
          ? Math.min(100, Math.round((level.count / capacity) * 100))
          : 0;
        return { ...level, capacity, percent };
      }),
    [levels, configs, selectedSet],
  );
}
