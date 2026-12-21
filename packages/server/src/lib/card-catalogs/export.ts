import {
  CARD_CATALOG_FORMAT_VERSION,
  PRINTING_MARK_VERSION,
  cardCatalogFileName,
  type CardCatalogCardLine,
  type CardCatalogEntry,
  type CardCatalogGameFile,
} from "@magic-vault/shared";
import { sql } from "drizzle-orm";
import { createWriteStream } from "node:fs";
import { rename, stat } from "node:fs/promises";
import path from "node:path";
import { Readable } from "node:stream";
import { pipeline } from "node:stream/promises";
import { createGzip } from "node:zlib";
import { db } from "../../db";
import { CARD_CATALOG_EXPORT_PAGE_SIZE } from "../constants/card-catalogs";
import { CARD_EMBEDDING_VERSION } from "../constants/sync";
import type {
  CardCatalogSourceFingerprint,
  ExportedCardCatalogFile,
  ExportedCardRow,
} from "../interfaces/card-catalogs";
import { sha256OfFile } from "./source";

export async function cardCatalogSourceFingerprint(
  gameKey: string,
  lang: string,
): Promise<CardCatalogSourceFingerprint> {
  const result = await db.execute<{ card_count: number; fingerprint: string }>(sql`
    SELECT count(*)::int AS card_count,
      md5(concat_ws(':',
        ${CARD_CATALOG_FORMAT_VERSION}::int,
        count(*),
        max(updated_at),
        count(printing_mark_version),
        max(printing_mark_version),
        min(embedding_version),
        max(embedding_version)
      )) AS fingerprint
    FROM cards
    WHERE game_key = ${gameKey} AND lang = ${lang}
      AND embedding_version = ${CARD_EMBEDDING_VERSION}
  `);
  const row = result.rows[0];
  return { cardCount: row?.card_count ?? 0, fingerprint: row?.fingerprint ?? "" };
}

function toCardLine(row: ExportedCardRow): CardCatalogCardLine {
  return {
    cardId: row.card_id,
    name: row.name,
    setCode: row.set_code,
    collectorNumber: row.collector_number,
    embedding: row.embedding,
    backEmbedding: row.back_embedding,
    data: row.data,
    setName: row.set_name,
    rarity: row.rarity,
    colorIdentity: row.color_identity,
    searchText: row.search_text,
    imageSmall: row.image_small,
    printingMarkGroups: row.printing_mark_groups,
    printingMarkVersion: row.printing_mark_version,
    embeddingVersion: row.embedding_version,
    sourceDataHash: row.source_data_hash,
  };
}

async function* cardCatalogLines(
  gameKey: string,
  lang: string,
): AsyncGenerator<string> {
  let lastCardId = "";
  for (;;) {
    const result = await db.execute<ExportedCardRow & Record<string, unknown>>(sql`
      SELECT card_id, name, set_code, collector_number,
        embedding::text AS embedding, back_embedding::text AS back_embedding,
        data, set_name, rarity, color_identity, search_text, image_small,
        printing_mark_groups, printing_mark_version, embedding_version,
        source_data_hash
      FROM cards
      WHERE game_key = ${gameKey} AND lang = ${lang}
        AND card_id > ${lastCardId}
        AND embedding_version = ${CARD_EMBEDDING_VERSION}
      ORDER BY card_id
      LIMIT ${CARD_CATALOG_EXPORT_PAGE_SIZE}
    `);
    for (const row of result.rows) {
      yield `${JSON.stringify(toCardLine(row))}\n`;
    }
    if (result.rows.length < CARD_CATALOG_EXPORT_PAGE_SIZE) return;
    lastCardId = result.rows[result.rows.length - 1].card_id;
  }
}

async function writeGzipFile(
  content: AsyncIterable<string> | Iterable<string>,
  outputDirectory: string,
  prefix: string,
  parts: readonly string[],
  extension: string,
): Promise<ExportedCardCatalogFile> {
  const temporaryPath = path.join(outputDirectory, `${prefix}-${parts.join("-")}.partial`);
  await pipeline(
    Readable.from(content),
    createGzip({ level: 9 }),
    createWriteStream(temporaryPath),
  );
  const sha256 = await sha256OfFile(temporaryPath);
  const name = cardCatalogFileName(prefix, parts, sha256, extension);
  const finalPath = path.join(outputDirectory, name);
  await rename(temporaryPath, finalPath);
  const { size } = await stat(finalPath);
  return { name, bytes: size, sha256, path: finalPath };
}

export async function exportCardCatalog(
  gameKey: string,
  lang: string,
  outputDirectory: string,
  source: CardCatalogSourceFingerprint,
  exportedAt: string,
): Promise<CardCatalogEntry> {
  const file = await writeGzipFile(
    cardCatalogLines(gameKey, lang),
    outputDirectory,
    "cards",
    [gameKey, lang],
    "ndjson.gz",
  );
  return {
    gameKey,
    lang,
    cardCount: source.cardCount,
    sourceFingerprint: source.fingerprint,
    exportedAt,
    file: { name: file.name, bytes: file.bytes, sha256: file.sha256 },
  };
}

export async function exportCardCatalogGame(
  gameKey: string,
  outputDirectory: string,
): Promise<{ name: string; file: ExportedCardCatalogFile } | null> {
  const gameResult = await db.execute<CardCatalogGameFile["game"] & Record<string, unknown>>(sql`
    SELECT key, name, field_definitions AS "fieldDefinitions",
      foil_types AS "foilTypes", api_docs_url AS "apiDocsUrl",
      card_thickness AS "cardThickness",
      card_back_embedding::text AS "cardBackEmbedding",
      card_back_rotated_embedding::text AS "cardBackRotatedEmbedding",
      card_back_embedding_version AS "cardBackEmbeddingVersion",
      card_back_image AS "cardBackImage"
    FROM games
    WHERE key = ${gameKey} AND is_deleted = false
    LIMIT 1
  `);
  const game = gameResult.rows[0];
  if (!game) return null;
  const referenceResult = await db.execute<CardCatalogGameFile["printingMarkReferences"][number] & Record<string, unknown>>(sql`
    SELECT region_key AS "regionKey", group_key AS "groupKey",
      card_count AS "cardCount", sums, squares, version
    FROM printing_mark_references
    WHERE game_key = ${gameKey} AND version = ${PRINTING_MARK_VERSION}
    ORDER BY region_key, group_key
  `);
  const gameFile: CardCatalogGameFile = {
    formatVersion: CARD_CATALOG_FORMAT_VERSION,
    game,
    printingMarkReferences: referenceResult.rows,
  };
  const file = await writeGzipFile(
    [JSON.stringify(gameFile)],
    outputDirectory,
    "game",
    [gameKey],
    "json.gz",
  );
  return { name: game.name, file };
}
