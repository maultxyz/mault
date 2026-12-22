import type { PlayingCard, PlayingCardWithDistance } from "@magic-vault/shared";
import { sql } from "drizzle-orm";
import type { db, Transaction } from "../../db";
import { cardImageVectors } from "../../db/schema";
import type {
  LanguagePrintingRequest,
  LanguagePrintingRow,
  LanguagePrintingsRow,
} from "../interfaces/card-search";
import { textArraySql } from "../sql-arrays";
import { applyLoadedCardPrices, loadStoredCardPrices } from "./card-prices";
import { ADAPTERS_BY_GAME_KEY } from "./resolve";

async function loadSingleLanguagePrintingRow(
  runner: Transaction | typeof db,
  gameKey: string,
  cardId: string,
  cardLang: string,
  language: string,
): Promise<LanguagePrintingRow | null> {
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
      AND source.card_id = ${cardId}
    LIMIT 2
  `);
  return result.rows.length === 1 ? result.rows[0] : null;
}

export function languagePrintingKey({ cardId, language }: LanguagePrintingRequest): string {
  return `${cardId}|${language}`;
}

export async function hasLanguagePrinting(
  runner: Transaction | typeof db,
  gameKey: string,
  cardId: string,
  cardLang: string,
  language: string,
): Promise<boolean> {
  if (cardLang === language) return true;
  if (!ADAPTERS_BY_GAME_KEY[gameKey]) return false;
  return (
    (await loadSingleLanguagePrintingRow(runner, gameKey, cardId, cardLang, language)) !==
    null
  );
}

export async function findLanguagePrintings(
  runner: Transaction | typeof db,
  gameKey: string,
  cardLang: string,
  requests: LanguagePrintingRequest[],
): Promise<Map<string, PlayingCard>> {
  const adapter = ADAPTERS_BY_GAME_KEY[gameKey];
  const wanted = [
    ...new Map(
      requests
        .filter((request) => request.language !== cardLang)
        .map((request) => [languagePrintingKey(request), request]),
    ).values(),
  ];
  if (!adapter || wanted.length === 0) return new Map();
  const result = await runner.execute<LanguagePrintingsRow>(sql`
    SELECT requested.card_id AS source_card_id, requested.language, target.card_id, target.data
    FROM unnest(
      ${textArraySql(wanted.map((request) => request.cardId))},
      ${textArraySql(wanted.map((request) => request.language))}
    ) AS requested(card_id, language)
    JOIN ${cardImageVectors} source
      ON source.game_key = ${gameKey}
      AND source.lang = ${cardLang}
      AND source.card_id = requested.card_id
    JOIN ${cardImageVectors} target
      ON target.game_key = source.game_key
      AND target.lang = requested.language
      AND lower(target.set_code) = lower(source.set_code)
      AND lower(target.collector_number) = lower(source.collector_number)
      AND target.data IS NOT NULL
  `);
  const rowsByKey = new Map<string, LanguagePrintingsRow[]>();
  for (const row of result.rows) {
    const key = languagePrintingKey({ cardId: row.source_card_id, language: row.language });
    rowsByKey.set(key, [...(rowsByKey.get(key) ?? []), row]);
  }
  const printingsByKey = new Map<string, PlayingCard>();
  const printingsByLanguage = new Map<string, { key: string; printing: PlayingCard }[]>();
  for (const [key, rows] of rowsByKey) {
    if (rows.length !== 1) continue;
    const [row] = rows;
    const printing = adapter.normalizeStored(row.data, row.card_id, row.language);
    if (!printing) continue;
    const entries = printingsByLanguage.get(row.language) ?? [];
    entries.push({ key, printing: { ...printing, lang: row.language } });
    printingsByLanguage.set(row.language, entries);
  }
  for (const [language, entries] of printingsByLanguage) {
    const priced = await applyLoadedCardPrices(
      adapter,
      entries.map(({ printing }) => printing),
      await loadStoredCardPrices(
        { gameKey, lang: language },
        entries.map(({ printing }) => printing.id),
        runner,
      ),
    );
    entries.forEach(({ key }, index) => printingsByKey.set(key, { ...priced[index], lang: language }));
  }
  return printingsByKey;
}

export async function findLanguagePrinting(
  runner: Transaction | typeof db,
  gameKey: string,
  card: PlayingCardWithDistance,
  cardLang: string,
  language: string,
): Promise<PlayingCardWithDistance | null> {
  const request = { cardId: card.id, language };
  const printing = (await findLanguagePrintings(runner, gameKey, cardLang, [request])).get(
    languagePrintingKey(request),
  );
  return printing
    ? { ...printing, distance: card.distance, confidence: card.confidence }
    : null;
}
