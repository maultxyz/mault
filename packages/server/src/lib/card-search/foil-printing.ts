import type { PlayingCardWithDistance } from "@magic-vault/shared";
import { and, asc, eq, inArray, isNotNull, sql } from "drizzle-orm";
import { db, type Transaction } from "../../db";
import { cardImageVectors } from "../../db/schema";
import type { CardSearchAdapter } from "../interfaces/card-search";
import type {
  FoilPrintingCandidate,
  FoilPrintingGroup,
} from "../interfaces/foil-printings";
import { textArraySql } from "../sql-arrays";
import { applyLoadedCardPrices, loadStoredCardPrices } from "./card-prices";
import {
  cardsNeedingFoilPrinting,
  foilPrintingGroupKey,
  selectFoilPrintings,
} from "./foil-printing-selection";
import { ADAPTERS_BY_GAME_KEY } from "./resolve";

type Runner = Transaction | typeof db;

async function loadFoilPrintingGroups(
  runner: Runner,
  gameKey: string,
  cardIds: string[],
): Promise<Map<string, FoilPrintingGroup>> {
  const rows = await runner
    .selectDistinctOn([cardImageVectors.cardId], {
      cardId: cardImageVectors.cardId,
      lang: cardImageVectors.lang,
      name: cardImageVectors.name,
      setCode: cardImageVectors.setCode,
    })
    .from(cardImageVectors)
    .where(
      and(
        eq(cardImageVectors.gameKey, gameKey),
        inArray(cardImageVectors.cardId, cardIds),
      ),
    )
    .orderBy(cardImageVectors.cardId, cardImageVectors.lang);
  return new Map(rows.map(({ cardId, ...group }) => [cardId, group]));
}

async function loadFoilPrintingCandidates(
  runner: Runner,
  adapter: CardSearchAdapter,
  gameKey: string,
  groups: FoilPrintingGroup[],
): Promise<Map<string, FoilPrintingCandidate[]>> {
  const rows = await runner
    .select({
      cardId: cardImageVectors.cardId,
      lang: cardImageVectors.lang,
      name: cardImageVectors.name,
      setCode: cardImageVectors.setCode,
      data: cardImageVectors.data,
    })
    .from(cardImageVectors)
    .where(
      and(
        eq(cardImageVectors.gameKey, gameKey),
        sql`(${cardImageVectors.lang}, ${cardImageVectors.name}, ${cardImageVectors.setCode}) IN (
          SELECT * FROM unnest(
            ${textArraySql(groups.map((group) => group.lang))},
            ${textArraySql(groups.map((group) => group.name))},
            ${textArraySql(groups.map((group) => group.setCode))}
          )
        )`,
        isNotNull(cardImageVectors.data),
        adapter.excludedFromMatchingSql
          ? sql`NOT coalesce(${adapter.excludedFromMatchingSql}, false)`
          : undefined,
      ),
    )
    .orderBy(asc(cardImageVectors.collectorNumber));
  const candidatesByGroupKey = new Map<string, FoilPrintingCandidate[]>();
  for (const row of rows) {
    const key = foilPrintingGroupKey(row);
    let candidates = candidatesByGroupKey.get(key);
    if (!candidates) candidatesByGroupKey.set(key, (candidates = []));
    candidates.push({
      cardId: row.cardId,
      card: adapter.normalizeStored(row.data, row.cardId, row.lang),
    });
  }
  return candidatesByGroupKey;
}

export async function findFoilPrintings(
  runner: Runner,
  gameKey: string,
  cards: PlayingCardWithDistance[],
  foilType: string | null,
): Promise<(PlayingCardWithDistance | null)[]> {
  const adapter = ADAPTERS_BY_GAME_KEY[gameKey];
  const variants = adapter?.foilPrintingVariants;
  const needed = variants ? cardsNeedingFoilPrinting(variants, cards, foilType) : [];
  if (!variants || needed.length === 0) return cards.map(() => null);

  const groupByCardId = await loadFoilPrintingGroups(
    runner,
    gameKey,
    [...new Set(needed.map((card) => card.id))],
  );
  const groups = [
    ...new Map(
      [...groupByCardId.values()].map((group) => [foilPrintingGroupKey(group), group]),
    ).values(),
  ];
  if (groups.length === 0) return cards.map(() => null);
  const selections = selectFoilPrintings(
    variants,
    cards,
    foilType,
    groupByCardId,
    await loadFoilPrintingCandidates(runner, adapter, gameKey, groups),
  );

  const pricedByIndex = new Map<number, PlayingCardWithDistance>();
  const indexesByLang = new Map<string, number[]>();
  selections.forEach((selection, index) => {
    if (!selection) return;
    let indexes = indexesByLang.get(selection.lang);
    if (!indexes) indexesByLang.set(selection.lang, (indexes = []));
    indexes.push(index);
  });
  for (const [lang, indexes] of indexesByLang) {
    const printings = indexes.map((index) => selections[index]!.printing);
    const priced = await applyLoadedCardPrices(
      adapter,
      printings,
      await loadStoredCardPrices(
        { gameKey, lang },
        printings.map((printing) => printing.id),
        runner,
      ),
    );
    indexes.forEach((index, i) => {
      pricedByIndex.set(index, {
        ...priced[i],
        distance: cards[index].distance,
        confidence: cards[index].confidence,
      });
    });
  }
  return cards.map((_, index) => pricedByIndex.get(index) ?? null);
}
