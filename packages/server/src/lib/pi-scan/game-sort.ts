import { presetMatchGameKeys, type BinSet, type CardSearchEmbeddings } from "@magic-vault/shared";
import { matchScopeForGame, matchScopesForGames } from "../card-search/match-scopes";
import type { CollectionMatchScope } from "../interfaces/card-search";
import type { PiScanRunContext } from "../interfaces/pi-scan";
import type { ScanHostMatchRequest } from "../interfaces/scan-host";

export function activeScanPreset(
  sets: BinSet[],
  collection: { sortsByGame: boolean; gameKey: string | null },
): BinSet | undefined {
  if (!collection.sortsByGame) {
    return sets.find((set) => set.isActive && set.game?.key === collection.gameKey);
  }
  const preset = sets.find((set) => set.isActive && set.game === null);
  return preset ? { ...preset, skipSaving: true } : undefined;
}

export function sortsOnlyByGame(
  context: Pick<PiScanRunContext, "sortsByGame" | "gameKey">,
): boolean {
  return context.sortsByGame || !context.gameKey;
}

export function piMatchScopes(
  context: Pick<PiScanRunContext, "sortsByGame" | "gameKey" | "lang" | "matchAllLanguages" | "matchLanguages" | "set">,
): CollectionMatchScope[] {
  if (sortsOnlyByGame(context) || !context.gameKey) {
    return presetMatchGameKeys(context.set).map(matchScopeForGame);
  }
  return matchScopesForGames(
    {
      gameKey: context.gameKey,
      lang: context.lang,
      matchAllLanguages: context.matchAllLanguages,
      ...(context.matchLanguages?.length ? { matchLanguages: context.matchLanguages } : {}),
    },
    presetMatchGameKeys(context.set),
  );
}

export function piGameOnlyMatchRequest(
  context: Pick<PiScanRunContext, "sortsByGame" | "gameKey" | "lang" | "matchAllLanguages" | "matchLanguages" | "set">,
  embeddings: CardSearchEmbeddings,
): ScanHostMatchRequest | null {
  const scopes = piMatchScopes(context);
  if (scopes.length === 0) return null;
  return {
    scopes,
    primaryGameKey: scopes[0].gameKey,
    embeddings,
    preferredSetCodes: [],
    printingMarkGrids: null,
    printedLanguageCode: null,
    gameOnly: true,
  };
}
