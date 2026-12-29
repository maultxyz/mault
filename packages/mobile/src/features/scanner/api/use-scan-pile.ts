import { useQuery } from "@tanstack/react-query";
import { useCallback, useEffect, useMemo, useSyncExternalStore } from "react";
import {
  CARD_SEARCH_ALL_LANGUAGES,
  defaultCatalogLangOf,
  scanPileLanguageForGame,
  type ScanPileCard,
  type ScanPileScope,
} from "@magic-vault/shared";
import { useScanTarget } from "@/features/collections/api/use-scan-target";
import { gamesQueryOptions } from "@/features/games/api/games";
import { billingQueryOptions } from "@/features/org/api/billing";
import {
  addScanPileCard,
  clearScanPile,
  deleteUnusedScanPileImages,
  readScanPile,
  removeScanPileCards,
  replaceScanPileCard,
  restoreScanPileCards,
  scanPileOwnerKey,
  setScanPileScope,
  subscribeToScanPiles,
} from "@/features/scanner/lib/scan-pile-store";
import { useActiveOrgId } from "@/hooks/use-org";
import { useSession } from "@/lib/auth/session";
import type { ScanPileState } from "@/lib/interfaces/scanner";

export function useScanPile(): ScanPileState {
  const orgId = useActiveOrgId();
  const userId = useSession().user?.id ?? null;
  const { data: billing } = useQuery(billingQueryOptions(orgId));
  const { data: games = [] } = useQuery(gamesQueryOptions);
  const { collection } = useScanTarget();
  const ownerKey = orgId && userId ? scanPileOwnerKey(orgId, userId) : null;
  const pile = useSyncExternalStore(subscribeToScanPiles, () => readScanPile(ownerKey));

  useEffect(() => {
    if (ownerKey) deleteUnusedScanPileImages(ownerKey);
  }, [ownerKey]);

  const scope = useMemo<ScanPileScope | null>(() => {
    const activeGameKeys = new Set(games.filter((game) => game.isActive).map((game) => game.key));
    if (pile.scope && activeGameKeys.has(pile.scope.gameKey)) return pile.scope;
    const collectionGame = collection?.sortsByGame ? null : collection?.game;
    if (collectionGame && activeGameKeys.has(collectionGame.key)) {
      return {
        gameKey: collectionGame.key,
        lang: collection?.matchAllLanguages ? CARD_SEARCH_ALL_LANGUAGES : (collection?.lang ?? defaultCatalogLangOf(collectionGame.key)),
      };
    }
    const firstGame = games.find((game) => game.isActive);
    return firstGame ? { gameKey: firstGame.key, lang: defaultCatalogLangOf(firstGame.key) } : null;
  }, [collection, games, pile.scope]);
  const game = games.find((candidate) => candidate.key === scope?.gameKey) ?? null;

  const setScope = useCallback(
    (next: ScanPileScope) => {
      if (ownerKey) setScanPileScope(ownerKey, next);
    },
    [ownerKey],
  );
  const setGame = useCallback(
    (gameKey: string) => {
      if (scope?.gameKey === gameKey) return;
      if (scope) setScope(scope);
      setScope({ gameKey, lang: scanPileLanguageForGame(gameKey, pile.languagesByGameKey) });
    },
    [pile.languagesByGameKey, scope, setScope],
  );
  const add = useCallback(
    (card: ScanPileCard) => {
      if (ownerKey) addScanPileCard(ownerKey, card);
    },
    [ownerKey],
  );
  const replace = useCallback(
    (scanId: string, patch: Partial<ScanPileCard>) => {
      if (ownerKey) replaceScanPileCard(ownerKey, scanId, patch);
    },
    [ownerKey],
  );
  const remove = useCallback(
    (scanIds: readonly string[]) => {
      if (!ownerKey) return [];
      const removing = new Set(scanIds);
      const removed = readScanPile(ownerKey).cards.filter((card) => removing.has(card.scanId));
      removeScanPileCards(ownerKey, scanIds);
      return removed;
    },
    [ownerKey],
  );
  const restore = useCallback(
    (cards: ScanPileCard[]) => {
      if (ownerKey) restoreScanPileCards(ownerKey, cards);
    },
    [ownerKey],
  );
  const clear = useCallback(() => {
    if (ownerKey) {
      clearScanPile(ownerKey);
    }
  }, [ownerKey]);

  return {
    isEnabled: billing?.featureFlags?.scanPile === true && ownerKey != null,
    ownerKey,
    scope,
    game,
    cards: pile.cards,
    setScope,
    setGame,
    add,
    replace,
    remove,
    restore,
    clear,
  };
}
