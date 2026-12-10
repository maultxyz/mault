import {
  CARD_BACK_MAX_DISTANCE,
  defaultCatalogLangOf,
  type GameCardBack,
} from "@magic-vault/shared";
import { and, eq, isNotNull } from "drizzle-orm";
import { backgroundLoadDb } from "../db";
import { games } from "../db/schema";
import { toPortraitCardImage } from "./card-image";
import { normalizedEmbedding } from "./card-match-search";
import { createCachedValue } from "./cached-value";
import {
  CARD_BACK_MATCH_MESSAGE,
  CARD_BACK_REFERENCES_MAX_AGE_MS,
  CARD_BACK_THUMBNAIL_CONTENT_TYPE,
  CARD_BACK_THUMBNAIL_JPEG_QUALITY,
  CARD_BACK_THUMBNAIL_WIDTH,
} from "./constants/card-backs";
import { MATCH_MAX_DISTANCE_RATIO } from "./constants/card-search";
import { CARD_EMBEDDING_VERSION } from "./constants/sync";
import { isFeatureEnabled } from "./feature-flags";
import type { CardBackSearch, StoredCardBack } from "./interfaces/card-backs";
import type { CardMatchSearchResult } from "./interfaces/card-search";
import { toDataUrl } from "./object-storage";
import { sharpImage } from "./sharp-image";
import { vectorizeCardImage } from "./vectorize";

const cardBackReferencesCache = createCachedValue(
  "games.cardBackReferences",
  async (): Promise<Map<string, Float32Array[]>> => {
    const rows = await backgroundLoadDb
      .select({
        gameKey: games.key,
        embedding: games.cardBackEmbedding,
        rotatedEmbedding: games.cardBackRotatedEmbedding,
      })
      .from(games)
      .where(
        and(
          eq(games.isDeleted, false),
          eq(games.cardBackEmbeddingVersion, CARD_EMBEDDING_VERSION),
          isNotNull(games.cardBackEmbedding),
          isNotNull(games.cardBackRotatedEmbedding),
        ),
      );
    return new Map(
      rows.map((row) => [
        row.gameKey,
        [
          normalizedEmbedding(row.embedding!),
          normalizedEmbedding(row.rotatedEmbedding!),
        ],
      ]),
    );
  },
);

export function invalidateCardBackReferences(): void {
  cardBackReferencesCache.invalidate();
}

function cosineDistance(left: Float32Array, right: Float32Array): number {
  let dot = 0;
  for (let index = 0; index < left.length; index++)
    dot += left[index] * right[index];
  return 1 - dot;
}

export async function findCardBack({
  gameKeys,
  lang,
  embedding,
  includesEmbedding,
  audience,
}: CardBackSearch): Promise<CardMatchSearchResult | null> {
  if (!isFeatureEnabled("cardBackDetection", audience)) return null;
  const references = await cardBackReferencesCache.get(
    CARD_BACK_REFERENCES_MAX_AGE_MS,
    { servesStaleWhileRefreshing: true },
  );
  if (references.size === 0) return null;
  const query = normalizedEmbedding(embedding);
  let closest: { gameKey: string; distance: number } | null = null;
  for (const gameKey of gameKeys) {
    for (const reference of references.get(gameKey) ?? []) {
      const distance = cosineDistance(query, reference);
      if (!closest || distance < closest.distance)
        closest = { gameKey, distance };
    }
  }
  if (!closest || closest.distance > CARD_BACK_MAX_DISTANCE) return null;
  return {
    message: CARD_BACK_MATCH_MESSAGE,
    success: true,
    data: null,
    nearestDistance: closest.distance,
    diagnostics: {
      reason: "card_back",
      gameKey: closest.gameKey,
      lang: lang ?? defaultCatalogLangOf(closest.gameKey),
      nearestDistance: closest.distance,
      runnerUpDistance: null,
      runnerUpName: null,
      distanceThreshold: CARD_BACK_MAX_DISTANCE,
      maxDistanceRatio: MATCH_MAX_DISTANCE_RATIO,
      candidates: [],
      ...(includesEmbedding ? { embedding } : {}),
    },
  };
}

export async function buildStoredCardBack(
  upload: Buffer,
): Promise<StoredCardBack> {
  const portrait = await toPortraitCardImage(upload);
  const rotated = await sharpImage(portrait).rotate(180).png().toBuffer();
  const [upright, upsideDown, thumbnail] = await Promise.all([
    vectorizeCardImage(portrait),
    vectorizeCardImage(rotated),
    sharpImage(portrait)
      .resize({ width: CARD_BACK_THUMBNAIL_WIDTH, withoutEnlargement: true })
      .jpeg({ quality: CARD_BACK_THUMBNAIL_JPEG_QUALITY })
      .toBuffer(),
  ]);
  return {
    cardBackEmbedding: upright.embedding,
    cardBackRotatedEmbedding: upsideDown.embedding,
    cardBackEmbeddingVersion: CARD_EMBEDDING_VERSION,
    cardBackImage: toDataUrl(thumbnail, CARD_BACK_THUMBNAIL_CONTENT_TYPE),
  };
}

export function toGameCardBack(row: {
  cardBackImage: string | null;
  cardBackEmbeddingVersion: number | null;
}): GameCardBack {
  return {
    imageDataUrl: row.cardBackImage,
    isCurrent:
      row.cardBackImage !== null &&
      row.cardBackEmbeddingVersion === CARD_EMBEDDING_VERSION,
  };
}
