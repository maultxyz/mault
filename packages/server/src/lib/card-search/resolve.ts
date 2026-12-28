import { cardSearchLanguageOrCollectionDefault } from "@magic-vault/shared";
import { and, eq } from "drizzle-orm";
import { authQuery, orgIdOfJwtClaims } from "../../db";
import { collections, games } from "../../db/schema";
import { cyberpunkAdapter } from "../adapters/cyberpunk/search";
import { digimonAdapter } from "../adapters/digimon/search";
import { elestralsAdapter } from "../adapters/elestrals/search";
import { fabAdapter } from "../adapters/fab/search";
import { grandArchiveAdapter } from "../adapters/grand-archive/search";
import { gundamAdapter } from "../adapters/gundam/search";
import { lorcanaAdapter } from "../adapters/lorcana/search";
import { onePieceAdapter } from "../adapters/onepiece/search";
import { pokemonAdapter } from "../adapters/pokemon/search";
import { pokemonJapanAdapter } from "../adapters/pokemon-japan/search";
import { riftboundAdapter } from "../adapters/riftbound/search";
import { swuAdapter } from "../adapters/swu/search";
import { unionArenaAdapter } from "../adapters/union-arena/search";
import { weissSchwarzAdapter } from "../adapters/weiss-schwarz/search";
import { scryfallAdapter } from "../adapters/scryfall/search";
import { sorceryAdapter } from "../adapters/sorcery/search";
import { yugiohAdapter } from "../adapters/yugioh/search";
import { withTcgtracking } from "../tcgtracking/adapter";
import {
  AUTH_LOOKUP_CACHE_MAX_ENTRIES,
  COLLECTION_MATCH_SCOPE_CACHE_TTL_MS,
} from "../constants/timing";
import { createKeyedCache } from "../keyed-cache";
import type {
  CardSearchAdapter,
  CollectionMatchScope,
  CollectionMatchTarget,
  ResolvedCardSearch,
} from "../interfaces/card-search";

export const ADAPTERS_BY_GAME_KEY: Record<string, CardSearchAdapter> = {
  mtg: withTcgtracking("mtg", scryfallAdapter),
  gundam: withTcgtracking("gundam", gundamAdapter),
  pokemon: withTcgtracking("pokemon", pokemonAdapter),
  pokemonjp: pokemonJapanAdapter,
  digimon: digimonAdapter,
  elestrals: elestralsAdapter,
  unionarena: unionArenaAdapter,
  weissschwarz: weissSchwarzAdapter,
  lorcana: withTcgtracking("lorcana", lorcanaAdapter),
  onepiece: withTcgtracking("onepiece", onePieceAdapter),
  fab: withTcgtracking("fab", fabAdapter),
  yugioh: withTcgtracking("yugioh", yugiohAdapter),
  riftbound: withTcgtracking("riftbound", riftboundAdapter),
  swu: withTcgtracking("swu", swuAdapter),
  grandarchive: withTcgtracking("grandarchive", grandArchiveAdapter),
  cyberpunk: withTcgtracking("cyberpunk", cyberpunkAdapter),
  sorcery: withTcgtracking("sorcery", sorceryAdapter),
};

export function adapterEntriesForGameKeys(
  gameKeys: string[] | undefined,
): [string, CardSearchAdapter][] {
  if (!gameKeys) return Object.entries(ADAPTERS_BY_GAME_KEY);
  const unknownGameKeys = gameKeys.filter(
    (gameKey) => !(gameKey in ADAPTERS_BY_GAME_KEY),
  );
  if (unknownGameKeys.length > 0) {
    throw new Error(`Unknown game keys: ${unknownGameKeys.join(", ")}`);
  }
  return gameKeys.map((gameKey) => [gameKey, ADAPTERS_BY_GAME_KEY[gameKey]]);
}

const collectionMatchScopeCache = createKeyedCache<CollectionMatchTarget | null>(
  "auth.collectionMatchScope",
  COLLECTION_MATCH_SCOPE_CACHE_TTL_MS,
  AUTH_LOOKUP_CACHE_MAX_ENTRIES,
  { staleWhileRefreshingMs: COLLECTION_MATCH_SCOPE_CACHE_TTL_MS },
);

async function resolveCollectionMatchTarget(
  jwtClaims: string,
  collectionGuid: string | undefined,
): Promise<CollectionMatchTarget | null> {
  if (!collectionGuid) return null;
  return collectionMatchScopeCache.get(`${jwtClaims}|${collectionGuid}`, () =>
    loadCollectionMatchTarget(jwtClaims, collectionGuid),
  );
}

export async function resolveGameKeyAndLang(
  jwtClaims: string,
  collectionGuid: string | undefined,
): Promise<CollectionMatchScope | null> {
  return (await resolveCollectionMatchTarget(jwtClaims, collectionGuid))?.scope ?? null;
}

export async function resolveCollectionSortsByGame(
  jwtClaims: string,
  collectionGuid: string | undefined,
): Promise<boolean> {
  return (await resolveCollectionMatchTarget(jwtClaims, collectionGuid))?.sortsByGame === true;
}

export function clearCollectionMatchScopeCache(): void {
  collectionMatchScopeCache.clear();
}

async function loadCollectionMatchTarget(
  jwtClaims: string,
  collectionGuid: string,
): Promise<CollectionMatchTarget | null> {
  const orgId = orgIdOfJwtClaims(jwtClaims);
  if (!orgId) return null;
  return authQuery(jwtClaims, async (tx) => {
    const [row] = await tx
      .select({
        gameKey: games.key,
        lang: collections.lang,
        matchAllLanguages: collections.matchAllLanguages,
        matchLanguages: collections.matchLanguages,
        sortsByGame: collections.sortsByGame,
      })
      .from(collections)
      .leftJoin(games, eq(games.id, collections.gameId))
      .where(
        and(
          eq(collections.guid, collectionGuid),
          eq(collections.orgId, orgId),
          eq(collections.isDeleted, false),
        ),
      )
      .limit(1);
    if (!row) return null;
    const { gameKey, lang, matchAllLanguages, matchLanguages, sortsByGame } = row;
    return {
      scope: gameKey ? { gameKey, lang, matchAllLanguages, matchLanguages } : null,
      sortsByGame,
    };
  });
}

export function resolveCardSearchForGame(
  gameKey: string,
  lang: string,
): ResolvedCardSearch | null {
  const adapter = ADAPTERS_BY_GAME_KEY[gameKey];
  if (!adapter) return null;

  const baseUrl = adapter.urlForLang?.(lang) ?? adapter.defaultUrl;
  return { adapter, gameKey, baseUrl, lang };
}

export async function resolveManualCardSearch(
  jwtClaims: string,
  collectionGuid: string | undefined,
  requestedLanguage: string | undefined,
): Promise<ResolvedCardSearch | null> {
  const resolved = await resolveCardSearch(jwtClaims, collectionGuid);
  if (!resolved) return null;
  const onlyLanguage = cardSearchLanguageOrCollectionDefault(
    requestedLanguage,
    resolved.lang,
  );
  return { ...resolved, searchAllLanguages: true, onlyLanguage };
}

export async function resolveCardSearch(
  jwtClaims: string,
  collectionGuid: string | undefined,
): Promise<ResolvedCardSearch | null> {
  const resolved = await resolveGameKeyAndLang(jwtClaims, collectionGuid);
  if (!resolved) return null;
  return resolveCardSearchForGame(resolved.gameKey, resolved.lang);
}
