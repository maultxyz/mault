import type { PlayingCardWithDistance } from "@magic-vault/shared";
import { sql } from "drizzle-orm";
import type { db, Transaction } from "../../db";
import { cardImageVectors } from "../../db/schema";
import type { LanguagePrintingRow } from "../interfaces/card-search";
import { applyLoadedCardPrices, loadStoredCardPrices } from "./card-prices";
import { ADAPTERS_BY_GAME_KEY } from "./resolve";

export async function findLanguagePrinting(
  runner: Transaction | typeof db,
  gameKey: string,
  card: PlayingCardWithDistance,
  cardLang: string,
  language: string,
): Promise<PlayingCardWithDistance | null> {
  const adapter = ADAPTERS_BY_GAME_KEY[gameKey];
  if (!adapter || cardLang === language) return null;
  const result = await runner.execute<LanguagePrintingRow>(sql`
    SELECT target.card_id, target.data
    FROM ${cardImageVectors} source
    JOIN ${cardImageVectors} target
      ON target.game_key = source.game_key
      AND target.lang = ${language}
      AND lower(target.set_code) = lower(source.set_code)
      AND lower(target.collector_number) = lower(source.collector_number)
      AND target.data IS NOT NULL
    WHERE source.game_key = ${gameKey}
      AND source.lang = ${cardLang}
      AND source.card_id = ${card.id}
    LIMIT 2
  `);
  if (result.rows.length !== 1) return null;
  const [row] = result.rows;
  const printing = adapter.normalizeStored(row.data, row.card_id, language);
  if (!printing) return null;
  const [priced] = await applyLoadedCardPrices(
    adapter,
    [printing],
    await loadStoredCardPrices({ gameKey, lang: language }, [printing.id], runner),
  );
  return { ...priced, lang: language, distance: card.distance, confidence: card.confidence };
}
