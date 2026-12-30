import {
  parseScanRouteReason,
  COLLECTION_PREVIEW_IMAGE_COUNT,
  toCardCondition,
  toCardmarketCondition,
  type CardStorageLocation,
  type Collection,
  type FieldMeta,
  type PlayingCardWithDistance,
  type ScannedCard,
  type UnmatchedCard,
  type UnmatchedScanDiagnostics,
} from "@magic-vault/shared";
import { and, desc, eq, sql } from "drizzle-orm";
import type { Transaction } from "../../db";
import { collectionCards, collections, games } from "../../db/schema";
import { cardCatalogJoinSql } from "../../lib/card-catalog-sql";
import { toCardMarketplaceListings } from "../../lib/marketplace-listings";
import { integerArraySql } from "../../lib/sql-arrays";
import { CC_ALIAS_SQL_COLUMNS } from "../../lib/constants/card-prices";
import { COLLECTION_PREVIEW_SCAN_WINDOW } from "../../lib/constants/collections";
import { CATALOG_CC_ALIAS_COLUMNS } from "../../lib/constants/saved-cards";
import { deprecatedDefaultFieldsOf } from "../../lib/game-default-fields";

export function toCollection(row: {
  guid: string | null;
  name: string;
  isActive: boolean;
  cardCount: string | number;
  lang: string;
  matchAllLanguages: boolean;
  matchLanguages: string[];
  sortsByGame: boolean;
  isPrivate?: boolean;
  createdAt: Date;
  updatedAt: Date;
  gameGuid: string | null;
  gameKey: string | null;
  gameName: string | null;
  gameIsActive: boolean | null;
  gameFieldDefinitions: unknown;
  gameFoilTypes: unknown;
  gameApiDocsUrl: string | null;
  gameCardThickness: number | null;
  gameDeprecatedDefaultFields?: unknown;
  gameCreatedAt: Date | null;
  gameUpdatedAt: Date | null;
  previewImages?: string[];
}): Collection {
  return {
    guid: row.guid!,
    name: row.name,
    isActive: row.isActive,
    cardCount: Number(row.cardCount),
    previewImages: row.previewImages ?? [],
    lang: row.lang,
    matchAllLanguages: row.matchAllLanguages,
    matchLanguages: row.matchLanguages,
    sortsByGame: row.sortsByGame,
    isPrivate: row.isPrivate || undefined,
    game: row.gameGuid
      ? {
          guid: row.gameGuid,
          key: row.gameKey!,
          name: row.gameName!,
          isActive: row.gameIsActive!,
          fieldDefinitions: row.gameFieldDefinitions as FieldMeta[],
          foilTypes: (row.gameFoilTypes as string[] | null) ?? [],
          apiDocsUrl: row.gameApiDocsUrl,
          cardThickness: row.gameCardThickness,
          ...deprecatedDefaultFieldsOf(row.gameDeprecatedDefaultFields),
          createdAt: row.gameCreatedAt!,
          updatedAt: row.gameUpdatedAt!,
        }
      : null,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}

export function toScannedCard(row: {
  guid: string | null;
  card: unknown;
  scannedAt: Date;
  binNumber: number | null;
  isBinEmptied?: boolean | null;
  capturedImageDataUrl?: string | null;
  isFoil?: boolean | null;
  foilType?: string | null;
  stamp?: string | null;
  condition?: string | null;
  cardmarketCondition?: string | null;
  language?: string | null;
  isDownloaded?: boolean | null;
  marketplaceListings?: unknown;
  isReadyToList?: boolean | null;
  alternativeMatches?: unknown;
  isCorrected?: boolean | null;
  lowConfidenceMatch?: boolean | null;
  routeReason?: unknown;
  isReviewed?: boolean | null;
  isAutoReviewed?: boolean | null;
  storageLocation?: CardStorageLocation | null;
}): ScannedCard {
  return {
    scanId: row.guid!,
    card: row.card as PlayingCardWithDistance,
    scannedAt: row.scannedAt.getTime(),
    binNumber: row.binNumber ?? undefined,
    isBinEmptied: (row.binNumber != null && row.isBinEmptied) || undefined,
    capturedImageUrl: row.capturedImageDataUrl ?? undefined,
    isFoil: row.isFoil ?? undefined,
    foilType: row.foilType ?? undefined,
    stamp: row.stamp ?? undefined,
    condition: toCardCondition(row.condition),
    cardmarketCondition: toCardmarketCondition(row.cardmarketCondition) ?? undefined,
    language: row.language ?? undefined,
    isDownloaded: row.isDownloaded ?? undefined,
    marketplaceListings: toCardMarketplaceListings(row.marketplaceListings),
    isReadyToList: row.isReadyToList || undefined,
    alternativeMatches:
      (row.alternativeMatches as PlayingCardWithDistance[] | null) ?? undefined,
    corrected: row.isCorrected ?? undefined,
    lowConfidenceMatch: row.lowConfidenceMatch || undefined,
    routeReason: parseScanRouteReason(row.routeReason) ?? undefined,
    reviewed: row.isReviewed || undefined,
    autoReviewed: (row.isReviewed && row.isAutoReviewed) || undefined,
    storageLocation: row.storageLocation ?? undefined,
  };
}

export function toUnmatchedCard(row: {
  guid: string | null;
  capturedImageUrl: string | undefined;
  capturedBackImageUrl?: string;
  scannedAt: Date;
  binNumber: number | null;
  diagnostics?: unknown;
}): UnmatchedCard {
  return {
    scanId: row.guid!,
    capturedImageUrl: row.capturedImageUrl,
    capturedBackImageUrl: row.capturedBackImageUrl,
    scannedAt: row.scannedAt.getTime(),
    binNumber: row.binNumber ?? undefined,
    diagnostics:
      (row.diagnostics as UnmatchedScanDiagnostics | null) ?? undefined,
  };
}

export async function loadCollectionPreviewImages(
  tx: Transaction,
  orgId: string,
): Promise<Map<string, string[]>> {
  const previews = await tx.execute(sql`
    SELECT c.guid, COALESCE(p.images, ARRAY[]::text[]) AS images
    FROM ${collections} c
    LEFT JOIN ${games} g ON g.id = c.game_id
    LEFT JOIN LATERAL (
      SELECT array_agg(recent.image ORDER BY recent.scanned_at DESC) AS images
      FROM (
        SELECT latest.image, latest.scanned_at
        FROM (
          SELECT ${CATALOG_CC_ALIAS_COLUMNS.imageSmall} AS image, cc.scanned_at
          FROM ${collectionCards} cc
          ${cardCatalogJoinSql({ gameKey: sql`g.key`, lang: sql`c.lang` }, CC_ALIAS_SQL_COLUMNS)}
          WHERE cc.collection_id = c.id
          ORDER BY cc.scanned_at DESC
          LIMIT ${COLLECTION_PREVIEW_SCAN_WINDOW}
        ) latest
        WHERE latest.image IS NOT NULL
        ORDER BY latest.scanned_at DESC
        LIMIT ${COLLECTION_PREVIEW_IMAGE_COUNT}
      ) recent
    ) p ON true
    WHERE c.org_id = ${orgId}
      AND c.is_deleted = false
  `);
  return new Map(
    (previews.rows as { guid: string; images: string[] }[]).map((r) => [
      r.guid,
      r.images,
    ]),
  );
}

export async function loadCollections(
  tx: Transaction,
  orgId: string,
  storedCardCountsByCollectionId: ReadonlyMap<number, number> = new Map(),
  cachedPreviewImagesByGuid?: ReadonlyMap<string, string[]>,
): Promise<{ success: true; data: Collection[] }> {
  const collectionIdsWithStoredCardCount = integerArraySql([
    ...storedCardCountsByCollectionId.keys(),
  ]);
  const rows = await tx
    .select({
      id: collections.id,
      guid: collections.guid,
      name: collections.name,
      isActive: collections.isActive,
      cardCount: sql<number>`CASE WHEN ${collections.id} = ANY(${collectionIdsWithStoredCardCount}) THEN 0 ELSE (SELECT count(*)::int FROM ${collectionCards} cc WHERE cc.collection_id = ${collections.id} AND cc.org_id = ${orgId}) END`,
      lang: collections.lang,
      matchAllLanguages: collections.matchAllLanguages,
      matchLanguages: collections.matchLanguages,
      sortsByGame: collections.sortsByGame,
      isPrivate: collections.isPrivate,
      createdAt: collections.createdAt,
      updatedAt: collections.updatedAt,
      gameGuid: games.guid,
      gameKey: games.key,
      gameName: games.name,
      gameIsActive: games.isActive,
      gameFieldDefinitions: games.fieldDefinitions,
      gameFoilTypes: games.foilTypes,
      gameApiDocsUrl: games.apiDocsUrl,
      gameCardThickness: games.cardThickness,
      gameDeprecatedDefaultFields: games.deprecatedDefaultFields,
      gameCreatedAt: games.createdAt,
      gameUpdatedAt: games.updatedAt,
    })
    .from(collections)
    .leftJoin(games, eq(games.id, collections.gameId))
    .where(and(eq(collections.orgId, orgId), eq(collections.isDeleted, false)))
    .orderBy(desc(collections.updatedAt));

  const imagesByGuid =
    cachedPreviewImagesByGuid ?? (await loadCollectionPreviewImages(tx, orgId));

  return {
    success: true,
    data: rows.map((row) =>
      toCollection({
        ...row,
        cardCount: storedCardCountsByCollectionId.get(row.id) ?? row.cardCount,
        previewImages: imagesByGuid.get(row.guid ?? "") ?? [],
      }),
    ),
  };
}

export async function collectionNameTaken(
  tx: Transaction,
  orgId: string,
  name: string,
  excludeGuid?: string,
): Promise<boolean> {
  const trimmed = name.trim().toLowerCase();
  const existing = await tx.query.collections.findFirst({
    where: (t, { eq, and }) =>
      and(
        eq(t.orgId, orgId),
        eq(t.isDeleted, false),
        sql`lower(trim(${t.name})) = ${trimmed}`,
      ),
    columns: { guid: true },
  });
  if (!existing) return false;
  return existing.guid !== excludeGuid;
}
