import { gameSortBinRules, type BinConfig } from "@magic-vault/shared";
import { describe, expect, it } from "vitest";
import {
  changedGameSortBinAssignments,
  gameSortBinAssignments,
  gameSortBinsFormValues,
  gameSortCatchAllBinNumber,
} from "@/features/bins/lib/game-sort-bins";
import { GAME_SORT_UNUSED_BIN_VALUE } from "@/lib/constants/bins";

let nextId = 0;
const newId = () => `id-${nextId++}`;

function binConfig(binNumber: number, gameKey: string | null, isCatchAll = false): BinConfig {
  return { binNumber, rules: gameSortBinRules(gameKey, newId), isCatchAll } as BinConfig;
}

describe("game sort bins draft", () => {
  const configs = [binConfig(1, "mtg"), binConfig(2, null), binConfig(3, null, true)];

  it("lists every bin but the catch-all with its game", () => {
    expect(gameSortBinsFormValues(configs).bins).toEqual([
      { binNumber: 1, gameValue: "mtg" },
      { binNumber: 2, gameValue: GAME_SORT_UNUSED_BIN_VALUE },
    ]);
  });

  it("treats the last bin as the catch-all when none is marked", () => {
    expect(gameSortCatchAllBinNumber([binConfig(1, null), binConfig(2, null)])).toBe(2);
  });

  it("only saves bins whose game changed", () => {
    const assignments = gameSortBinAssignments({
      bins: [
        { binNumber: 1, gameValue: "mtg" },
        { binNumber: 2, gameValue: "pokemon" },
      ],
    });
    expect(changedGameSortBinAssignments(assignments, configs)).toEqual([
      { binNumber: 2, gameKey: "pokemon" },
    ]);
  });
});
