import {
  firstMatchingMoveRuleIndex,
  toRuleCard,
  withCardLanguageRuleField,
  withScanRuleFields,
  type FieldMeta,
  type MoveRuleSplit,
  type MoveRuleSplitRequest,
  type PlayingCardWithDistance,
} from "@magic-vault/shared";
import { and, eq, inArray, sql } from "drizzle-orm";
import { authReadQuery, type Transaction } from "../db";
import { collectionCards, collections, games } from "../db/schema";
import { cardWithStoredPricesSql } from "./card-price-sql";
import { MOVE_RULE_SPLIT_CHUNK_SIZE } from "./constants/move-rule-split";
import { hydrateSavedCards, withCollectionLanguage } from "./saved-cards";
import { uuidArraySql } from "./sql-arrays";

async function loadCardsForMoveRules(tx: Transaction, orgId: string, scanIds: string[]) {
  return tx
    .select({
      scanId: collectionCards.guid,
      card: sql<PlayingCardWithDistance>`${cardWithStoredPricesSql(sql`${collectionCards.card}`)}`,
      isFoil: collectionCards.isFoil,
      foilType: collectionCards.foilType,
      stamp: collectionCards.stamp,
      language: collectionCards.language,
      lang: collections.lang,
      gameKey: games.key,
    })
    .from(collectionCards)
    .innerJoin(collections, eq(collections.id, collectionCards.collectionId))
    .leftJoin(games, eq(games.id, collections.gameId))
    .where(
      and(
        sql`${collectionCards.guid} = ANY(${uuidArraySql(scanIds)})`,
        eq(collectionCards.orgId, orgId),
        eq(collections.isDeleted, false),
      ),
    );
}

async function loadMissingRuleFields(
  tx: Transaction,
  gameKeys: string[],
  fieldsByGameKey: Map<string, FieldMeta[]>,
): Promise<void> {
  const missingGameKeys = [...new Set(gameKeys)].filter((key) => !fieldsByGameKey.has(key));
  if (missingGameKeys.length === 0) return;
  const rows = await tx
    .select({ key: games.key, fieldDefinitions: games.fieldDefinitions, foilTypes: games.foilTypes })
    .from(games)
    .where(inArray(games.key, missingGameKeys));
  for (const row of rows) {
    fieldsByGameKey.set(
      row.key,
      withCardLanguageRuleField(
        withScanRuleFields(
          (row.fieldDefinitions as FieldMeta[] | null) ?? [],
          (row.foilTypes as string[] | null) ?? [],
          row.key,
        ),
      ),
    );
  }
}

export async function splitCardsByMoveRules(
  jwtClaims: string,
  orgId: string,
  { scanIds, rules }: MoveRuleSplitRequest,
): Promise<MoveRuleSplit> {
  const split: MoveRuleSplit = { scanIdsByRule: rules.map(() => []), unmatchedScanIds: [] };
  const fieldsByGameKey = new Map<string, FieldMeta[]>();
  const uniqueScanIds = [...new Set(scanIds)];
  for (let start = 0; start < uniqueScanIds.length; start += MOVE_RULE_SPLIT_CHUNK_SIZE) {
    const chunkScanIds = uniqueScanIds.slice(start, start + MOVE_RULE_SPLIT_CHUNK_SIZE);
    const rows = await authReadQuery(jwtClaims, async (tx) => {
      const cardRows = await loadCardsForMoveRules(tx, orgId, chunkScanIds);
      await loadMissingRuleFields(tx, cardRows.flatMap((row) => row.gameKey ?? []), fieldsByGameKey);
      return cardRows;
    });
    const cards = await hydrateSavedCards(rows, { includeRaw: true });
    rows.forEach((row, index) => {
      const card = withCollectionLanguage(cards[index], row.lang);
      const ruleCard = toRuleCard(row.language ? { ...card, lang: row.language } : card, row);
      const ruleIndex = firstMatchingMoveRuleIndex(
        ruleCard,
        rules,
        (row.gameKey && fieldsByGameKey.get(row.gameKey)) || [],
      );
      (ruleIndex === null ? split.unmatchedScanIds : split.scanIdsByRule[ruleIndex]).push(row.scanId!);
    });
  }
  return split;
}
