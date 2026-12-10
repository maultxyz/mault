import type { FeatureFlagAudience } from "@magic-vault/shared";
import type { games } from "../../db/schema";

export type GameApiRow = Omit<
  typeof games.$inferSelect,
  "cardBackEmbedding" | "cardBackRotatedEmbedding" | "cardBackImage"
>;

export interface CardBackSearch {
  gameKeys: string[];
  lang: string | null;
  embedding: number[];
  includesEmbedding: boolean;
  audience: FeatureFlagAudience;
}

export interface StoredCardBack {
  cardBackEmbedding: number[];
  cardBackRotatedEmbedding: number[];
  cardBackEmbeddingVersion: number;
  cardBackImage: string;
}
