import { and, eq, inArray, sql } from "drizzle-orm";
import { db } from "../../db";
import { cardImageVectors } from "../../db/schema";
import type { SyncSource, SyncSourceCard } from "../interfaces/card-search";

export async function withCanonicalLanguageData(
  source: SyncSource,
  lang: string,
  cards: SyncSourceCard[],
): Promise<SyncSourceCard[]> {
  const canonical = source.canonicalLanguageData;
  if (!canonical || lang === canonical.lang || cards.length === 0) return cards;
  const rows = await db
    .select({
      cardId: cardImageVectors.cardId,
      values: sql<Record<string, unknown>>`jsonb_build_object(${sql.join(
        canonical.keys.map((key) => sql`${key}::text, ${cardImageVectors.data} -> ${key}::text`),
        sql`, `,
      )})`,
    })
    .from(cardImageVectors)
    .where(
      and(
        eq(cardImageVectors.gameKey, source.gameKey),
        eq(cardImageVectors.lang, canonical.lang),
        inArray(
          cardImageVectors.cardId,
          cards.map((card) => card.id),
        ),
      ),
    );
  const canonicalValuesByCardId = new Map(rows.map((row) => [row.cardId, row.values]));
  return cards.map((card) =>
    withCanonicalValues(card, canonical.keys, canonicalValuesByCardId.get(card.id)),
  );
}

export function withCanonicalValues(
  card: SyncSourceCard,
  keys: string[],
  values: Record<string, unknown> | undefined,
): SyncSourceCard {
  if (!values || keys.every((key) => values[key] == null)) return card;
  const data = JSON.parse(card.data) as Record<string, unknown>;
  for (const key of keys) {
    if (values[key] != null) data[key] = values[key];
  }
  return { ...card, data: JSON.stringify(data) };
}
