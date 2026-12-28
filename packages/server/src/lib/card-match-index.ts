import { createHash } from "node:crypto";
import { setImmediate as yieldToEventLoop } from "node:timers/promises";
import { PgDialect } from "drizzle-orm/pg-core";
import { readCardMatchSnapshot, saveCardMatchSnapshot } from "./card-match-snapshots";
import {
  isPendingCatalogChangeDue,
  withObservedCatalogSignature,
} from "./card-match-reload-delay";
import {
  cardMatchFlagsSql,
  fillCardMatchFlagsInBackground,
  storedOrComputedFlagSql,
} from "./card-match-flags";
import { PRINTING_MARK_VERSION } from "./constants/printing-marks";
import { invalidatePrintingMarkReferences } from "./printing-marks/references";
import { and, eq, sql, type SQL } from "drizzle-orm";
import { backgroundLoadDb, singleStatementDb } from "../db";
import { binSets, collections, games } from "../db/schema";
import { clearCatalogReadCaches } from "./card-search/catalog-read-cache";
import { clearCachedCatalogCards } from "./saved-cards";
import { matchScopeForGame } from "./card-search/match-games";
import { resolveCardSearchForGame } from "./card-search/resolve";
import {
  createCardMatchEmbeddingDecoder,
  supportsHalfvecTransfer,
} from "./card-match-embedding-decoder";
import {
  cardMatchSegmentBytes,
  createCardMatchSegmentBuilder,
} from "./card-match-search";
import {
  CARD_MATCH_GAME_LANGS_CACHE_MAX_ENTRIES,
  CARD_MATCH_INDEX_DEFAULT_MAX_MB,
  CARD_MATCH_INDEX_EVICTION_MIN_IDLE_MS,
  CARD_MATCH_INDEX_LOAD_WAIT_MS,
  CARD_MATCH_INDEX_PAGE_SIZE,
  CARD_MATCH_INDEX_PI_DEFAULT_MAX_MB,
  CARD_MATCH_INDEX_PI_WARMUP_CONCURRENCY,
  CARD_MATCH_INDEX_REVALIDATE_MS,
  CARD_MATCH_INDEX_ROWS_PER_EVENT_LOOP_TURN,
  CARD_MATCH_INDEX_WARMUP_CONCURRENCY,
  MILO_EMBEDDING_DIM,
} from "./constants/card-search";
import { collectionMatchLanguages } from "@magic-vault/shared";
import type {
  CardMatchEmbeddingTransferFormat,
  CardMatchIndexPageRow,
  CardMatchSegment,
  CardMatchSegmentEntry,
  CardMatchSegmentSignature,
  LoadedCardMatchSegment,
} from "./interfaces/card-match-index";
import type { CollectionMatchScope } from "./interfaces/card-search";
import { createKeyedCache } from "./keyed-cache";
import { isPiHost } from "./pi-host";
import { getState as getSyncState } from "./sync-job/state";

const segmentEntries = new Map<string, CardMatchSegmentEntry>();
const pgDialect = new PgDialect();
const gameLangsCache = createKeyedCache<string[]>(
  "cardMatch.gameLangs",
  CARD_MATCH_INDEX_REVALIDATE_MS,
  CARD_MATCH_GAME_LANGS_CACHE_MAX_ENTRIES,
);
const memoryBudgetBytes =
  (Number(process.env.CARD_MATCH_INDEX_MAX_MB) ||
    (isPiHost()
      ? CARD_MATCH_INDEX_PI_DEFAULT_MAX_MB
      : CARD_MATCH_INDEX_DEFAULT_MAX_MB)) *
  1024 *
  1024;

let embeddingTransferFormat: Promise<CardMatchEmbeddingTransferFormat> | null =
  null;

function cardMatchEmbeddingTransferFormat(): Promise<CardMatchEmbeddingTransferFormat> {
  embeddingTransferFormat ??= backgroundLoadDb
    .execute<{ extversion: string }>(
      sql`SELECT extversion FROM pg_extension WHERE extname = 'vector'`,
    )
    .then(({ rows }) =>
      supportsHalfvecTransfer(rows[0]?.extversion ?? null) ? "halfvec" : "vector",
    )
    .catch((err: unknown) => {
      embeddingTransferFormat = null;
      throw err;
    });
  return embeddingTransferFormat;
}

function sentEmbeddingSql(
  column: SQL,
  transferFormat: CardMatchEmbeddingTransferFormat,
): SQL {
  return transferFormat === "halfvec"
    ? sql`halfvec_send(${column}::halfvec)`
    : sql`vector_send(${column})`;
}

async function loadCardsTableWriteCount(): Promise<string> {
  const result = await backgroundLoadDb.execute<{ write_count: string }>(sql`
    SELECT (
      pg_stat_get_tuples_inserted(cards_table.oid)
      + pg_stat_get_tuples_updated(cards_table.oid)
      + pg_stat_get_tuples_deleted(cards_table.oid)
    )::text AS write_count
    FROM (SELECT 'cards'::regclass::oid AS oid) AS cards_table
  `);
  return result.rows[0].write_count;
}

async function loadSegmentSignature(
  gameKey: string,
  lang: string,
): Promise<CardMatchSegmentSignature> {
  const result = await backgroundLoadDb.execute<{
    row_count: number;
    back_face_count: number;
    last_updated: string;
    last_id: number;
    printing_mark_count: number;
  }>(sql`
    SELECT count(*)::int AS row_count,
      count(back_embedding)::int AS back_face_count,
      count(*) FILTER (WHERE printing_mark_version = ${PRINTING_MARK_VERSION})::int AS printing_mark_count,
      coalesce(max(updated_at)::text, '') AS last_updated,
      coalesce(max(id), 0) AS last_id
    FROM cards
    WHERE game_key = ${gameKey} AND lang = ${lang}
  `);
  const {
    row_count,
    back_face_count,
    last_updated,
    last_id,
    printing_mark_count,
  } = result.rows[0];
  return {
    value: `${row_count}|${back_face_count}|${last_updated}|${last_id}|${printing_mark_count}`,
    rowCount: row_count,
    backFaceCount: back_face_count,
  };
}

async function loadSegment(
  gameKey: string,
  lang: string,
): Promise<LoadedCardMatchSegment> {
  const startedAt = Date.now();
  const cardsTableWriteCount = await loadCardsTableWriteCount();
  const signature = await loadSegmentSignature(gameKey, lang);
  const flags = cardMatchFlagsSql(resolveCardSearchForGame(gameKey, lang)?.adapter);

  const transferFormat = await cardMatchEmbeddingTransferFormat();
  const pageQueryAfter = (afterCardId: string): SQL => sql`
      SELECT card_id, name, set_code, collector_number,
        ${storedOrComputedFlagSql(flags, "is_rare_printing", flags.rarePrinting)} AS rare_printing,
        ${storedOrComputedFlagSql(flags, "is_promo_printing", flags.promoPrinting)} AS promo_printing,
        ${storedOrComputedFlagSql(flags, "printed_language_code", flags.printedLanguageCode)} AS printed_language_code,
        ${storedOrComputedFlagSql(flags, "printed_set_total", flags.printedSetTotal)} AS printed_set_total,
        ${storedOrComputedFlagSql(flags, "play_pokemon_stamp", flags.playPokemonStamp)} AS play_pokemon_stamp,
        ${flags.storedFlagsAreCurrent} AS match_flags_stored,
        CASE WHEN printing_mark_version = ${PRINTING_MARK_VERSION}
          THEN printing_mark_groups END AS printing_mark_groups,
        ${sentEmbeddingSql(sql`embedding`, transferFormat)} AS embedding,
        ${sentEmbeddingSql(sql`back_embedding`, transferFormat)} AS back_embedding
      FROM cards
      WHERE game_key = ${gameKey} AND lang = ${lang} AND card_id > ${afterCardId}
        AND NOT ${storedOrComputedFlagSql(flags, "is_excluded_from_matching", flags.excludedFromMatching)}
      ORDER BY card_id
      LIMIT ${CARD_MATCH_INDEX_PAGE_SIZE}
    `;
  const snapshotStamp = cardMatchSnapshotStamp(
    signature.value,
    transferFormat,
    pageQueryAfter(""),
  );
  const snapshot = await readCardMatchSnapshot(gameKey, lang, snapshotStamp);
  if (snapshot) {
    console.log(
      `[card-match-index] loaded ${gameKey}/${lang} from its snapshot: ${snapshot.rowCount} cards, ${Math.round(cardMatchSegmentBytes(snapshot) / 1024 / 1024)} MB in ${Date.now() - startedAt}ms`,
    );
    return { segment: snapshot, signature: signature.value, cardsTableWriteCount };
  }

  const builder = createCardMatchSegmentBuilder(gameKey, lang, {
    expectedRows: signature.rowCount,
    expectedBackFaces: signature.backFaceCount,
  });
  const decodeFrontEmbedding = createCardMatchEmbeddingDecoder(transferFormat);
  const decodeBackEmbedding = createCardMatchEmbeddingDecoder(transferFormat);
  const fetchPageAfter = (afterCardId: string): Promise<{ rows: CardMatchIndexPageRow[] }> =>
    backgroundLoadDb.execute<CardMatchIndexPageRow>(pageQueryAfter(afterCardId));

  let computedFlagsCount = 0;
  let nextPage: Promise<{ rows: CardMatchIndexPageRow[] }> | null = fetchPageAfter("");
  while (nextPage) {
    const page: { rows: CardMatchIndexPageRow[] } = await nextPage;
    const isLastPage: boolean = page.rows.length < CARD_MATCH_INDEX_PAGE_SIZE;
    nextPage = isLastPage
      ? null
      : fetchPageAfter(page.rows[page.rows.length - 1].card_id);
    for (const [index, row] of page.rows.entries()) {
      if (!row.match_flags_stored) computedFlagsCount += 1;
      builder.add({
        cardId: row.card_id,
        name: row.name,
        setCode: row.set_code,
        collectorNumber: row.collector_number,
        rarePrinting: row.rare_printing === true,
        promoPrinting: row.promo_printing === true,
        printedLanguageCode: row.printed_language_code,
        printedSetTotal: row.printed_set_total,
        playPokemonStamp: row.play_pokemon_stamp,
        printingMarkGroups: row.printing_mark_groups,
        embedding: decodeFrontEmbedding(row.embedding)!,
        backEmbedding: decodeBackEmbedding(row.back_embedding),
      });
      if ((index + 1) % CARD_MATCH_INDEX_ROWS_PER_EVENT_LOOP_TURN === 0) {
        await yieldToEventLoop();
      }
    }
  }

  const segment = builder.finish();
  console.log(
    `[card-match-index] loaded ${gameKey}/${lang}: ${segment.rowCount} cards, ${Math.round(cardMatchSegmentBytes(segment) / 1024 / 1024)} MB in ${Date.now() - startedAt}ms`,
  );
  saveCardMatchSnapshot(segment, snapshotStamp);
  if (computedFlagsCount > 0) fillCardMatchFlagsInBackground(gameKey, lang, flags);
  return { segment, signature: signature.value, cardsTableWriteCount };
}

function cardMatchSnapshotStamp(
  signature: string,
  transferFormat: CardMatchEmbeddingTransferFormat,
  firstPageQuery: SQL,
): string {
  const renderedQuery = pgDialect.sqlToQuery(firstPageQuery);
  return createHash("sha256")
    .update(
      JSON.stringify([
        signature,
        transferFormat,
        renderedQuery.sql,
        renderedQuery.params,
      ]),
    )
    .digest("hex");
}

function logReloadFailure(entry: CardMatchSegmentEntry) {
  return (err: unknown) =>
    console.error(
      `[card-match-index] failed to reload ${entry.gameKey}/${entry.lang}:`,
      err,
    );
}

function reloadSegment(entry: CardMatchSegmentEntry): Promise<void> {
  if (entry.loading) {
    entry.reloadRequested = true;
    return entry.loading;
  }
  entry.checkedAt = Date.now();
  const loading = loadSegment(entry.gameKey, entry.lang)
    .then(({ segment, signature, cardsTableWriteCount }) => {
      entry.segment = segment;
      entry.signature = signature;
      entry.cardsTableWriteCount = cardsTableWriteCount;
      entry.pendingCatalogChange = null;
      evictIdleSegmentsOverBudget();
    })
    .finally(() => {
      entry.loading = null;
      if (entry.reloadRequested) {
        entry.reloadRequested = false;
        reloadSegment(entry).catch(logReloadFailure(entry));
      }
    });
  entry.loading = loading;
  return loading;
}

function evictIdleSegmentsOverBudget() {
  const loaded = [...segmentEntries.entries()].filter(
    ([, entry]) => entry.segment,
  );
  let totalBytes = loaded.reduce(
    (sum, [, entry]) => sum + cardMatchSegmentBytes(entry.segment!),
    0,
  );
  const evictable = loaded
    .filter(
      ([, entry]) =>
        !entry.loading &&
        Date.now() - entry.lastUsedAt >= CARD_MATCH_INDEX_EVICTION_MIN_IDLE_MS,
    )
    .sort(([, a], [, b]) => a.lastUsedAt - b.lastUsedAt);
  for (const [key, entry] of evictable) {
    if (totalBytes <= memoryBudgetBytes) return;
    totalBytes -= cardMatchSegmentBytes(entry.segment!);
    segmentEntries.delete(key);
    console.log(
      `[card-match-index] evicted idle ${entry.gameKey}/${entry.lang} to stay under the memory budget`,
    );
  }
  if (totalBytes > memoryBudgetBytes) {
    console.warn(
      `[card-match-index] ${Math.round(totalBytes / 1024 / 1024)} MB of segments in use, over the ${Math.round(memoryBudgetBytes / 1024 / 1024)} MB budget (CARD_MATCH_INDEX_MAX_MB)`,
    );
  }
}

function isGameSyncing(gameKey: string): boolean {
  const sync = getSyncState();
  return sync.status === "running" && sync.gameKey === gameKey;
}

function revalidateSegmentInBackground(entry: CardMatchSegmentEntry) {
  if (
    entry.loading ||
    Date.now() - entry.checkedAt < CARD_MATCH_INDEX_REVALIDATE_MS ||
    isGameSyncing(entry.gameKey)
  ) {
    return;
  }
  entry.checkedAt = Date.now();
  loadCardsTableWriteCount()
    .then(async (cardsTableWriteCount) => {
      if (cardsTableWriteCount === entry.cardsTableWriteCount) return undefined;
      const signature = await loadSegmentSignature(entry.gameKey, entry.lang);
      if (signature.value === entry.signature) {
        entry.cardsTableWriteCount = cardsTableWriteCount;
        entry.pendingCatalogChange = null;
        return undefined;
      }
      const now = Date.now();
      const pending = withObservedCatalogSignature(
        entry.pendingCatalogChange,
        signature.value,
        now,
      );
      if (pending !== entry.pendingCatalogChange) {
        clearCatalogReadCaches();
        clearCachedCatalogCards();
      }
      entry.pendingCatalogChange = pending;
      if (!isPendingCatalogChangeDue(pending, now)) return undefined;
      return reloadSegment(entry);
    })
    .catch(logReloadFailure(entry));
}

function segmentEntry(gameKey: string, lang: string): CardMatchSegmentEntry {
  const key = `${gameKey}:${lang}`;
  let entry = segmentEntries.get(key);
  if (!entry) {
    entry = {
      gameKey,
      lang,
      segment: null,
      signature: null,
      cardsTableWriteCount: null,
      loading: null,
      queuedForBackgroundLoad: false,
      reloadRequested: false,
      checkedAt: 0,
      lastUsedAt: 0,
      pendingCatalogChange: null,
    };
    segmentEntries.set(key, entry);
  }
  return entry;
}

async function cardMatchSegment(
  gameKey: string,
  lang: string,
  isWarmup: boolean,
): Promise<CardMatchSegment> {
  const entry = segmentEntry(gameKey, lang);
  if (!isWarmup) entry.lastUsedAt = Date.now();
  if (entry.segment) {
    revalidateSegmentInBackground(entry);
    return entry.segment;
  }
  const loading = reloadSegment(entry);
  if (isWarmup) await loading;
  else await waitForSegmentLoadUntilDeadline(entry, loading);
  return entry.segment!;
}

export class CardMatchIndexLoadingError extends Error {
  constructor(gameKey: string, lang: string) {
    super(`Card matching for ${gameKey}/${lang} is still loading.`);
    this.name = "CardMatchIndexLoadingError";
  }
}

async function waitForSegmentLoadUntilDeadline(
  entry: CardMatchSegmentEntry,
  loading: Promise<void>,
): Promise<void> {
  let deadlineTimer: NodeJS.Timeout | undefined;
  const deadline = new Promise<"deadline">((resolve) => {
    deadlineTimer = setTimeout(() => resolve("deadline"), CARD_MATCH_INDEX_LOAD_WAIT_MS);
  });
  const outcome = await Promise.race([loading, deadline]).finally(() =>
    clearTimeout(deadlineTimer),
  );
  if (outcome !== "deadline") return;
  loading.catch(logReloadFailure(entry));
  throw new CardMatchIndexLoadingError(entry.gameKey, entry.lang);
}

export async function languagesOfGame(gameKey: string): Promise<string[]> {
  return [...(await langsOfGame(gameKey))].sort();
}

async function langsOfGame(gameKey: string): Promise<string[]> {
  return gameLangsCache.get(gameKey, async () => {
    const result = await singleStatementDb.execute<{ lang: string }>(sql`
      WITH RECURSIVE game_langs AS (
        SELECT min(lang) AS lang FROM cards WHERE game_key = ${gameKey}
        UNION ALL
        SELECT (
          SELECT min(next_card.lang) FROM cards next_card
          WHERE next_card.game_key = ${gameKey} AND next_card.lang > game_langs.lang
        )
        FROM game_langs
        WHERE game_langs.lang IS NOT NULL
      )
      SELECT lang FROM game_langs WHERE lang IS NOT NULL
    `);
    return result.rows.map((row) => row.lang);
  });
}

export async function gameHasCardsInLanguage(
  gameKey: string,
  lang: string,
): Promise<boolean> {
  return (await langsOfGame(gameKey)).includes(lang);
}

async function segmentsForScope(
  scope: CollectionMatchScope,
  isWarmup: boolean,
): Promise<CardMatchSegment[]> {
  const { gameKey } = scope;
  const matchedLanguages = collectionMatchLanguages(scope);
  const langs = scope.matchAllLanguages
    ? (await langsOfGame(gameKey)).filter((lang) => matchedLanguages?.includes(lang) ?? true)
    : [scope.lang];
  return Promise.all(
    langs.map((segmentLang) =>
      cardMatchSegment(gameKey, segmentLang, isWarmup),
    ),
  );
}

export function cardMatchSegments(
  scope: CollectionMatchScope,
): Promise<CardMatchSegment[]> {
  return segmentsForScope(scope, false);
}

let backgroundLoads: Promise<void> = Promise.resolve();

function loadInBackground(entry: CardMatchSegmentEntry): void {
  if (entry.segment || entry.loading || entry.queuedForBackgroundLoad) return;
  entry.queuedForBackgroundLoad = true;
  backgroundLoads = backgroundLoads
    .then(() => (entry.segment ? undefined : reloadSegment(entry)))
    .catch(logReloadFailure(entry))
    .finally(() => {
      entry.queuedForBackgroundLoad = false;
    });
}

export function loadedCardMatchSegments({
  gameKey,
  lang,
}: CollectionMatchScope): CardMatchSegment[] {
  const entry = segmentEntry(gameKey, lang);
  entry.lastUsedAt = Date.now();
  if (entry.segment) {
    revalidateSegmentInBackground(entry);
    return [entry.segment];
  }
  loadInBackground(entry);
  return [];
}

export function allLoadedCardMatchSegments(): CardMatchSegment[] {
  return [...segmentEntries.values()].flatMap((entry) =>
    entry.segment ? [entry.segment] : [],
  );
}

export function warmCardMatchSegments(scopes: CollectionMatchScope[]): void {
  for (const { gameKey, lang } of scopes) {
    loadInBackground(segmentEntry(gameKey, lang));
  }
}

export function invalidateCardMatchIndex(gameKey?: string): void {
  invalidatePrintingMarkReferences(gameKey);
  clearCatalogReadCaches();
  clearCachedCatalogCards();
  for (const entry of segmentEntries.values()) {
    if (gameKey === undefined || entry.gameKey === gameKey) {
      reloadSegment(entry).catch(logReloadFailure(entry));
    }
  }
}

async function warmCardMatchIndex(): Promise<void> {
  const scopes = await backgroundLoadDb
    .selectDistinct({
      gameKey: games.key,
      lang: collections.lang,
      matchAllLanguages: collections.matchAllLanguages,
      matchLanguages: collections.matchLanguages,
    })
    .from(collections)
    .innerJoin(games, eq(games.id, collections.gameId))
    .where(and(eq(collections.isDeleted, false), eq(games.isDeleted, false)));
  const pendingScopes = [...scopes];
  const warmupConcurrency = isPiHost()
    ? CARD_MATCH_INDEX_PI_WARMUP_CONCURRENCY
    : CARD_MATCH_INDEX_WARMUP_CONCURRENCY;
  await Promise.all(
    Array.from({ length: Math.min(warmupConcurrency, pendingScopes.length) }, async () => {
      for (let scope = pendingScopes.shift(); scope; scope = pendingScopes.shift()) {
        await segmentsForScope(scope, true);
      }
    }),
  );
  const presetMatchGames = await backgroundLoadDb
    .selectDistinct({ gameKey: sql<string>`unnest(${binSets.matchGameKeys})` })
    .from(binSets)
    .where(and(eq(binSets.isActive, true), eq(binSets.isDeleted, false)));
  warmCardMatchSegments(
    presetMatchGames.map(({ gameKey }) => matchScopeForGame(gameKey)),
  );
}

export function startCardMatchIndexWarmup(): void {
  warmCardMatchIndex().catch((err) =>
    console.error("[card-match-index] warmup failed:", err),
  );
}
