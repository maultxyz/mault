import * as Crypto from "expo-crypto";
import { z } from "zod";
import { gameSortBinGameKey, gameSortBinRules, type BinConfig, type BinRuleGroup } from "@magic-vault/shared";
import { GAME_BIN_CATCH_ALL_CHOICE, GAME_BIN_NOT_USED_CHOICE } from "@/lib/constants/rules";

export const gameBinsSchema = z.object({
  bins: z.array(z.object({ binNumber: z.number(), choice: z.string() })),
});

export function gameBinChoiceOf(bin: BinConfig): string {
  if (bin.isCatchAll) return GAME_BIN_CATCH_ALL_CHOICE;
  return gameSortBinGameKey(bin.rules) ?? GAME_BIN_NOT_USED_CHOICE;
}

export function gameBinRulesFor(choice: string): BinRuleGroup {
  const gameKey = choice === GAME_BIN_CATCH_ALL_CHOICE || choice === GAME_BIN_NOT_USED_CHOICE ? null : choice;
  return gameSortBinRules(gameKey, () => Crypto.randomUUID());
}

export function withSingleCatchAll<T extends { binNumber: number; choice: string }>(
  bins: T[],
  binNumber: number,
  choice: string,
): T[] {
  return bins.map((bin) =>
    bin.binNumber === binNumber
      ? { ...bin, choice }
      : choice === GAME_BIN_CATCH_ALL_CHOICE && bin.choice === GAME_BIN_CATCH_ALL_CHOICE
        ? { ...bin, choice: GAME_BIN_NOT_USED_CHOICE }
        : bin,
  );
}
