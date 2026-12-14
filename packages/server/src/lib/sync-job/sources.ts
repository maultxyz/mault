import { cyberpunkSyncSource } from "../adapters/cyberpunk/sync";
import { digimonSyncSource } from "../adapters/digimon/sync";
import { elestralsSyncSource } from "../adapters/elestrals/sync";
import { fabSyncSource } from "../adapters/fab/sync";
import { grandArchiveSyncSource } from "../adapters/grand-archive/sync";
import { gundamSyncSource } from "../adapters/gundam/sync";
import { lorcanaSyncSource } from "../adapters/lorcana/sync";
import { onePieceSyncSource } from "../adapters/onepiece/sync";
import { pokemonSyncSource } from "../adapters/pokemon/sync";
import { pokemonJapanSyncSource } from "../adapters/pokemon-japan/sync";
import { riftboundSyncSource } from "../adapters/riftbound/sync";
import { scryfallSyncSource } from "../adapters/scryfall/sync";
import { sorcerySyncSource } from "../adapters/sorcery/sync";
import { swuSyncSource } from "../adapters/swu/sync";
import { unionArenaSyncSource } from "../adapters/union-arena/sync";
import { weissSchwarzSyncSource } from "../adapters/weiss-schwarz/sync";
import { yugiohSyncSource } from "../adapters/yugioh/sync";
import type { SyncSource } from "../interfaces/card-search";
import { withTcgtrackingSync } from "../tcgtracking/sync-source";

const BASE_SYNC_SOURCES: Record<string, SyncSource> = {
  mtg: scryfallSyncSource,
  gundam: gundamSyncSource,
  pokemon: pokemonSyncSource,
  pokemonjp: pokemonJapanSyncSource,
  digimon: digimonSyncSource,
  elestrals: elestralsSyncSource,
  unionarena: unionArenaSyncSource,
  weissschwarz: weissSchwarzSyncSource,
  lorcana: lorcanaSyncSource,
  onepiece: onePieceSyncSource,
  fab: fabSyncSource,
  yugioh: yugiohSyncSource,
  riftbound: riftboundSyncSource,
  swu: swuSyncSource,
  grandarchive: grandArchiveSyncSource,
  cyberpunk: cyberpunkSyncSource,
  sorcery: sorcerySyncSource,
};

export const SYNC_SOURCES: Record<string, SyncSource> = Object.fromEntries(
  Object.entries(BASE_SYNC_SOURCES).map(([gameKey, source]) => [
    gameKey,
    withTcgtrackingSync(source),
  ]),
);
