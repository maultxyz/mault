import {
  PRINTING_MARK_VERSION,
  type CardCatalogCardLine,
  type CardCatalogGameFile,
  type CardCatalogManifest,
  type CardCatalogPrintingMarkReference,
  type SelectedCardCatalog,
} from "@magic-vault/shared";
import { and, eq, sql } from "drizzle-orm";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { db } from "../../db";
import { cardCatalogImports, cardImageVectors } from "../../db/schema";
import {
  CARD_CATALOG_IMPORT_BATCH_SIZE,
  CARD_CATALOG_IMPORT_PROGRESS_EVERY_CARDS,
} from "../constants/card-catalogs";
import {
  SYNC_PRUNE_DELETE_BATCH_SIZE,
  SYNC_PRUNE_MAX_SHARE_OF_STORED_CARDS,
} from "../constants/sync";
import type {
  CardCatalogGameImportResult,
  CardCatalogImportOptions,
  CardCatalogImportResult,
  InstalledCardCatalog,
} from "../interfaces/card-catalogs";
import { publicGamesCache } from "../public-games";
import { planSyncPrune } from "../sync-job/prune";
import {
  fetchCardCatalogFile,
  readCardCatalogJson,
  readCardCatalogLines,
} from "./source";

export async function loadInstalledCardCatalogs(): Promise<InstalledCardCatalog[]> {
  return db
    .select({
      gameKey: cardCatalogImports.gameKey,
      lang: cardCatalogImports.lang,
      fileSha256: cardCatalogImports.fileSha256,
    })
    .from(cardCatalogImports);
}

function realArrayLiteral(values: readonly number[]): string {
  return `{${values.join(",")}}`;
}

async function importPrintingMarkReferences(
  gameKey: string,
  references: readonly CardCatalogPrintingMarkReference[],
): Promise<number> {
  const current = references.filter(
    (reference) => reference.version === PRINTING_MARK_VERSION,
  );
  return db.transaction(async (tx) => {
    let changed = 0;
    for (const reference of current) {
      const result = await tx.execute(sql`
        INSERT INTO printing_mark_references AS r
          (game_key, region_key, group_key, card_count, sums, squares, version, updated_at)
        VALUES (
          ${gameKey}, ${reference.regionKey}, ${reference.groupKey}, ${reference.cardCount},
          ${realArrayLiteral(reference.sums)}::real[],
          ${realArrayLiteral(reference.squares)}::real[],
          ${reference.version}::smallint, now()
        )
        ON CONFLICT (game_key, region_key, group_key) DO UPDATE SET
          card_count = excluded.card_count,
          sums = excluded.sums,
          squares = excluded.squares,
          version = excluded.version,
          updated_at = now()
        WHERE (r.card_count, r.sums, r.squares, r.version)
          IS DISTINCT FROM (excluded.card_count, excluded.sums, excluded.squares, excluded.version)
      `);
      changed += result.rowCount ?? 0;
    }
    const keptKeys = JSON.stringify(
      current.map((reference) => [reference.regionKey, reference.groupKey]),
    );
    const removed = await tx.execute(sql`
      DELETE FROM printing_mark_references AS r
      WHERE r.game_key = ${gameKey}
        AND NOT EXISTS (
          SELECT 1 FROM jsonb_array_elements(${keptKeys}::jsonb) AS k(pair)
          WHERE k.pair ->> 0 = r.region_key AND k.pair ->> 1 = r.group_key
        )
    `);
    return changed + (removed.rowCount ?? 0);
  });
}

async function importGameDefinition(
  gameFile: CardCatalogGameFile,
): Promise<boolean> {
  const { game } = gameFile;
  const existing = await db.execute(sql`
    SELECT 1 FROM games WHERE key = ${game.key} AND is_deleted = false LIMIT 1
  `);
  if (existing.rows.length > 0) return false;
  await db.execute(sql`
    INSERT INTO games (
      key, name, field_definitions, foil_types, api_docs_url, card_thickness,
      card_back_embedding, card_back_rotated_embedding,
      card_back_embedding_version, card_back_image
    ) VALUES (
      ${game.key}, ${game.name},
      ${JSON.stringify(game.fieldDefinitions)}::jsonb,
      ${JSON.stringify(game.foilTypes ?? [])}::jsonb,
      ${game.apiDocsUrl}, ${game.cardThickness},
      ${game.cardBackEmbedding}::vector, ${game.cardBackRotatedEmbedding}::vector,
      ${game.cardBackEmbeddingVersion}::smallint, ${game.cardBackImage}
    )
  `);
  publicGamesCache.invalidate();
  return true;
}

export async function importCardCatalogGame(
  source: string,
  manifest: CardCatalogManifest,
  gameKey: string,
  options: CardCatalogImportOptions,
): Promise<CardCatalogGameImportResult> {
  const game = manifest.games.find((entry) => entry.gameKey === gameKey);
  if (!game) throw new Error(`The published catalogs have no game "${gameKey}".`);
  const downloadDirectory = await mkdtemp(path.join(tmpdir(), "mault-catalog-"));
  try {
    const filePath = await fetchCardCatalogFile(source, game.file, downloadDirectory);
    const gameFile = await readCardCatalogJson<CardCatalogGameFile>(filePath);
    const addedGame = await importGameDefinition(gameFile);
    if (addedGame) options.log(`Added the game ${gameFile.game.name}.`);
    const printingMarkReferences = await importPrintingMarkReferences(
      gameKey,
      gameFile.printingMarkReferences,
    );
    return { gameKey, addedGame, printingMarkReferences };
  } finally {
    await rm(downloadDirectory, { recursive: true, force: true });
  }
}

async function upsertCardBatch(
  gameKey: string,
  lang: string,
  lines: readonly CardCatalogCardLine[],
): Promise<{ inserted: number; updated: number }> {
  const rows = JSON.stringify(
    lines.map((line) => ({
      card_id: line.cardId,
      name: line.name,
      set_code: line.setCode,
      collector_number: line.collectorNumber,
      embedding: line.embedding,
      back_embedding: line.backEmbedding,
      data: line.data,
      set_name: line.setName,
      rarity: line.rarity,
      color_identity: line.colorIdentity,
      search_text: line.searchText,
      image_small: line.imageSmall,
      printing_mark_groups: line.printingMarkGroups,
      printing_mark_version: line.printingMarkVersion,
      embedding_version: line.embeddingVersion,
      source_data_hash: line.sourceDataHash,
    })),
  );
  const result = await db.execute<{ inserted: boolean }>(sql`
    INSERT INTO cards AS c (
      card_id, game_key, lang, name, set_code, collector_number,
      embedding, back_embedding, data, set_name, rarity, color_identity,
      search_text, image_small, printing_mark_groups, printing_mark_version,
      embedding_version, source_data_hash, updated_at
    )
    SELECT x.card_id, ${gameKey}, ${lang}, x.name, x.set_code, x.collector_number,
      x.embedding::vector, x.back_embedding::vector, x.data, x.set_name, x.rarity,
      x.color_identity, x.search_text, x.image_small, x.printing_mark_groups,
      x.printing_mark_version, x.embedding_version, x.source_data_hash, now()
    FROM jsonb_to_recordset(${rows}::jsonb) AS x(
      card_id text, name text, set_code text, collector_number text,
      embedding text, back_embedding text, data jsonb, set_name text,
      rarity text, color_identity jsonb, search_text text, image_small text,
      printing_mark_groups jsonb, printing_mark_version smallint,
      embedding_version smallint, source_data_hash text
    )
    ON CONFLICT (game_key, lang, card_id) DO UPDATE SET
      name = excluded.name,
      set_code = excluded.set_code,
      collector_number = excluded.collector_number,
      embedding = excluded.embedding,
      back_embedding = excluded.back_embedding,
      data = excluded.data,
      set_name = excluded.set_name,
      rarity = excluded.rarity,
      color_identity = excluded.color_identity,
      search_text = excluded.search_text,
      image_small = excluded.image_small,
      printing_mark_groups = excluded.printing_mark_groups,
      printing_mark_version = excluded.printing_mark_version,
      embedding_version = excluded.embedding_version,
      source_data_hash = excluded.source_data_hash,
      updated_at = now()
    WHERE (c.source_data_hash, c.embedding_version, c.printing_mark_version,
        c.name, c.set_code, c.collector_number)
        IS DISTINCT FROM (excluded.source_data_hash, excluded.embedding_version,
          excluded.printing_mark_version, excluded.name, excluded.set_code,
          excluded.collector_number)
      OR c.embedding IS DISTINCT FROM excluded.embedding
      OR c.back_embedding IS DISTINCT FROM excluded.back_embedding
      OR c.printing_mark_groups IS DISTINCT FROM excluded.printing_mark_groups
    RETURNING (xmax = 0) AS inserted
  `);
  const inserted = result.rows.filter((row) => row.inserted).length;
  return { inserted, updated: result.rows.length - inserted };
}

async function pruneCardsMissingFromCatalog(
  gameKey: string,
  lang: string,
  importedCardIds: ReadonlySet<string>,
  options: CardCatalogImportOptions,
): Promise<number> {
  const stored = await db
    .select({ cardId: cardImageVectors.cardId })
    .from(cardImageVectors)
    .where(and(eq(cardImageVectors.gameKey, gameKey), eq(cardImageVectors.lang, lang)));
  const plan = planSyncPrune({
    storedCardIds: stored.map((row) => row.cardId),
    fetchedCardIds: importedCardIds,
    incompleteFetchReasons: [],
    maxShareOfStoredCards: SYNC_PRUNE_MAX_SHARE_OF_STORED_CARDS,
  });
  if (plan.kind === "skip") {
    options.log(
      `Kept ${plan.staleCardCount} ${gameKey} (${lang}) cards the catalog no longer lists because ${plan.reason}.`,
    );
    return 0;
  }
  let removed = 0;
  for (let start = 0; start < plan.cardIdsToDelete.length; start += SYNC_PRUNE_DELETE_BATCH_SIZE) {
    const batch = JSON.stringify(
      plan.cardIdsToDelete.slice(start, start + SYNC_PRUNE_DELETE_BATCH_SIZE),
    );
    const result = await db.execute(sql`
      DELETE FROM cards
      WHERE game_key = ${gameKey} AND lang = ${lang}
        AND card_id IN (SELECT jsonb_array_elements_text(${batch}::jsonb))
    `);
    removed += result.rowCount ?? 0;
  }
  return removed;
}

export async function importCardCatalog(
  source: string,
  selected: SelectedCardCatalog,
  installed: readonly InstalledCardCatalog[],
  options: CardCatalogImportOptions,
): Promise<CardCatalogImportResult> {
  const { catalog } = selected;
  const label = `${catalog.gameKey} (${catalog.lang})`;
  const alreadyInstalled = installed.some(
    (entry) =>
      entry.gameKey === catalog.gameKey &&
      entry.lang === catalog.lang &&
      entry.fileSha256 === catalog.file.sha256,
  );
  if (alreadyInstalled && !options.force) {
    options.log(`${label} is up to date.`);
    return {
      gameKey: catalog.gameKey,
      lang: catalog.lang,
      skipped: true,
      newCards: 0,
      updatedCards: 0,
      removedCards: 0,
    };
  }

  const downloadDirectory = await mkdtemp(path.join(tmpdir(), "mault-catalog-"));
  try {
    options.log(`Downloading ${label}...`);
    const filePath = await fetchCardCatalogFile(source, catalog.file, downloadDirectory);
    options.log(`Importing ${catalog.cardCount} ${label} cards...`);
    const importedCardIds = new Set<string>();
    let batch: CardCatalogCardLine[] = [];
    let newCards = 0;
    let updatedCards = 0;
    const flush = async () => {
      if (batch.length === 0) return;
      const counts = await upsertCardBatch(catalog.gameKey, catalog.lang, batch);
      newCards += counts.inserted;
      updatedCards += counts.updated;
      batch = [];
    };
    for await (const line of readCardCatalogLines<CardCatalogCardLine>(filePath)) {
      importedCardIds.add(line.cardId);
      batch.push(line);
      if (batch.length >= CARD_CATALOG_IMPORT_BATCH_SIZE) await flush();
      if (importedCardIds.size % CARD_CATALOG_IMPORT_PROGRESS_EVERY_CARDS === 0) {
        options.log(`  ${importedCardIds.size} of ${catalog.cardCount} ${label} cards read.`);
      }
    }
    await flush();
    const removedCards = await pruneCardsMissingFromCatalog(
      catalog.gameKey,
      catalog.lang,
      importedCardIds,
      options,
    );
    await db
      .insert(cardCatalogImports)
      .values({
        gameKey: catalog.gameKey,
        lang: catalog.lang,
        fileSha256: catalog.file.sha256,
        cardCount: importedCardIds.size,
      })
      .onConflictDoUpdate({
        target: [cardCatalogImports.gameKey, cardCatalogImports.lang],
        set: {
          fileSha256: catalog.file.sha256,
          cardCount: importedCardIds.size,
          importedAt: sql`now()`,
        },
      });
    options.log(
      `${label}: ${newCards} new, ${updatedCards} updated, ${removedCards} removed.`,
    );
    return {
      gameKey: catalog.gameKey,
      lang: catalog.lang,
      skipped: false,
      newCards,
      updatedCards,
      removedCards,
    };
  } finally {
    await rm(downloadDirectory, { recursive: true, force: true });
  }
}
