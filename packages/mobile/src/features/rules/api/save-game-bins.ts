import { gameSortMatchGameKeys, type BinConfig, type BinSet } from "@magic-vault/shared";
import { saveBinConfig, setMatchGames } from "@/features/rules/api/bin-sets";
import { gameBinChoiceOf, gameBinRulesFor } from "@/features/rules/lib/game-bins";
import { GAME_BIN_CATCH_ALL_CHOICE } from "@/lib/constants/rules";
import type { GameBinsFormValues } from "@/lib/interfaces/forms";

export async function saveGameBins(
  activeSet: BinSet,
  bins: BinConfig[],
  values: GameBinsFormValues,
): Promise<BinSet[]> {
  const changed = values.bins
    .filter((draft) => {
      const bin = bins.find((candidate) => candidate.binNumber === draft.binNumber);
      return !bin || gameBinChoiceOf(bin) !== draft.choice;
    })
    .sort(
      (a, b) =>
        Number(a.choice === GAME_BIN_CATCH_ALL_CHOICE) - Number(b.choice === GAME_BIN_CATCH_ALL_CHOICE),
    );
  for (const draft of changed) {
    const bin = bins.find((candidate) => candidate.binNumber === draft.binNumber);
    await saveBinConfig({
      binNumber: draft.binNumber,
      rules: gameBinRulesFor(draft.choice),
      isCatchAll: draft.choice === GAME_BIN_CATCH_ALL_CHOICE,
      isDisabled: false,
      overflowBin: null,
      isOverride: false,
      overridePriority: null,
      lowMatchPercent: null,
      maxCopies: null,
      maxCopiesBy: null,
      maxCards: bin?.maxCards ?? null,
    });
  }
  return setMatchGames(
    activeSet.guid,
    gameSortMatchGameKeys(values.bins.map((draft) => gameBinRulesFor(draft.choice))),
  );
}
