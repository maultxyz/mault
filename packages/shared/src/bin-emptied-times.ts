import type { BinConfig } from "./interfaces/sort-bins.interface";

export function withBinsEmptiedLocally<
  T extends Pick<BinConfig, "binNumber" | "lastEmptiedAt">,
>(configs: T[], emptiedLocallyAt: ReadonlyMap<number, number>): T[] {
  if (emptiedLocallyAt.size === 0) return configs;
  return configs.map((config) => {
    const emptiedHere = emptiedLocallyAt.get(config.binNumber);
    return emptiedHere != null && emptiedHere > (config.lastEmptiedAt ?? 0)
      ? { ...config, lastEmptiedAt: emptiedHere }
      : config;
  });
}

export function rememberBinsEmptiedLocally(
  emptiedLocallyAt: ReadonlyMap<number, number>,
  binNumbers: number[],
  emptiedAt: number,
): ReadonlyMap<number, number> {
  const next = new Map(emptiedLocallyAt);
  for (const binNumber of binNumbers) {
    next.set(binNumber, Math.max(next.get(binNumber) ?? 0, emptiedAt));
  }
  return next;
}
