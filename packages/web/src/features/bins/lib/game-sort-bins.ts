import { gameSortBinGameKey, type BinConfig } from "@magic-vault/shared";
import { GAME_SORT_UNUSED_BIN_VALUE } from "@/lib/constants/bins";
import type {
  GameSortBinAssignment,
  GameSortBinsFormValues,
} from "@/lib/interfaces/bins";

export function gameSortCatchAllBinNumber(configs: BinConfig[]): number | null {
  return (configs.find((config) => config.isCatchAll) ?? configs.at(-1))?.binNumber ?? null;
}

export function gameSortBinsFormValues(configs: BinConfig[]): GameSortBinsFormValues {
  const catchAllBinNumber = gameSortCatchAllBinNumber(configs);
  return {
    bins: configs
      .filter((config) => config.binNumber !== catchAllBinNumber)
      .map((config) => ({
        binNumber: config.binNumber,
        gameValue: gameSortBinGameKey(config.rules) ?? GAME_SORT_UNUSED_BIN_VALUE,
      })),
  };
}

export function gameSortBinAssignments(values: GameSortBinsFormValues): GameSortBinAssignment[] {
  return values.bins.map(({ binNumber, gameValue }) => ({
    binNumber,
    gameKey: gameValue === GAME_SORT_UNUSED_BIN_VALUE ? null : gameValue,
  }));
}

export function changedGameSortBinAssignments(
  assignments: GameSortBinAssignment[],
  configs: BinConfig[],
): GameSortBinAssignment[] {
  return assignments.filter((assignment) => {
    const config = configs.find((candidate) => candidate.binNumber === assignment.binNumber);
    return !config || gameSortBinGameKey(config.rules) !== assignment.gameKey;
  });
}
