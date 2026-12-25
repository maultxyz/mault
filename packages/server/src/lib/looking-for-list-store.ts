import {
  LOOKING_FOR_CARDS_MAX,
  LOOKING_FOR_MOST_WANTED_MAX,
  lookingForCardKey,
  type LookingForCardAddition,
  type LookingForCardRef,
  type LookingForCardsRequest,
  type LookingForGameCount,
} from "@magic-vault/shared";
import { and, asc, count, desc, eq, isNull, max, min, or, sql, type SQL } from "drizzle-orm";
import type { Transaction } from "../db";
import { cardImageVectors, games, lookingForCards } from "../db/schema";
import { LOOKING_FOR_LIST_LOCK_PREFIX } from "./constants/looking-for-list";
import type {
  LookingForCardRow,
  LookingForCardRowsPage,
  LookingForRunner,
} from "./interfaces/looking-for-list";
import { textArraySql } from "./sql-arrays";
import { containsLikePattern } from "./sql-like";

const LOOKING_FOR_ROW_COLUMNS = {
  gameKey: lookingForCards.gameKey,
  lang: lookingForCards.lang,
  cardId: lookingForCards.cardId,
  position: lookingForCards.position,
  createdAt: lookingForCards.createdAt,
  mostWantedRank: lookingForCards.mostWantedRank,
};

const catalogCardOfRow = and(
  eq(cardImageVectors.gameKey, lookingForCards.gameKey),
  eq(cardImageVectors.lang, lookingForCards.lang),
  eq(cardImageVectors.cardId, lookingForCards.cardId),
);

function refsAsRowsSql(refs: LookingForCardRef[]): SQL {
  return sql`unnest(${textArraySql(refs.map((ref) => ref.gameKey))}, ${textArraySql(refs.map((ref) => ref.lang))}, ${textArraySql(refs.map((ref) => ref.cardId))})`;
}

function isOneOfRefsSql(refs: LookingForCardRef[]): SQL {
  return sql`(${lookingForCards.gameKey}, ${lookingForCards.lang}, ${lookingForCards.cardId}) IN (SELECT * FROM ${refsAsRowsSql(refs)})`;
}

function searchFilterSql(search: string): SQL | undefined {
  const words = search.split(/\s+/).filter(Boolean);
  return and(
    ...words.map((word) => {
      const pattern = containsLikePattern(word);
      return or(
        sql`${cardImageVectors.name} ILIKE ${pattern}`,
        sql`${cardImageVectors.setName} ILIKE ${pattern}`,
        sql`lower(${cardImageVectors.setCode}) = lower(${word})`,
        sql`lower(${cardImageVectors.collectorNumber}) = lower(${word.replace(/^#/, "")})`,
      );
    }),
  );
}

function sortColumns(sort: LookingForCardsRequest["sort"]): SQL[] {
  const name = sql`lower(${cardImageVectors.name})`;
  const newestFirst = [
    desc(lookingForCards.createdAt),
    asc(lookingForCards.position),
    asc(lookingForCards.id),
  ];
  if (sort === "name") return [name, ...newestFirst];
  if (sort === "set") {
    return [
      sql`lower(COALESCE(${cardImageVectors.setName}, ${cardImageVectors.setCode}))`,
      name,
      ...newestFirst,
    ];
  }
  return newestFirst;
}

export async function lockLookingForList(tx: Transaction, orgId: string): Promise<void> {
  await tx.execute(
    sql`SELECT pg_advisory_xact_lock(hashtext(${`${LOOKING_FOR_LIST_LOCK_PREFIX}${orgId}`}))`,
  );
}

export function readFirstLookingForRows(
  runner: LookingForRunner,
  orgId: string,
): Promise<LookingForCardRow[]> {
  return runner
    .select(LOOKING_FOR_ROW_COLUMNS)
    .from(lookingForCards)
    .where(eq(lookingForCards.orgId, orgId))
    .orderBy(
      sql`${lookingForCards.mostWantedRank} ASC NULLS LAST`,
      asc(lookingForCards.position),
      asc(lookingForCards.id),
    )
    .limit(LOOKING_FOR_CARDS_MAX);
}

export function readMostWantedRows(
  runner: LookingForRunner,
  orgId: string,
): Promise<LookingForCardRow[]> {
  return runner
    .select(LOOKING_FOR_ROW_COLUMNS)
    .from(lookingForCards)
    .where(
      and(eq(lookingForCards.orgId, orgId), sql`${lookingForCards.mostWantedRank} IS NOT NULL`),
    )
    .orderBy(asc(lookingForCards.mostWantedRank), asc(lookingForCards.id));
}

export async function readListedRowsPage(
  runner: LookingForRunner,
  orgId: string,
  request: LookingForCardsRequest,
): Promise<LookingForCardRowsPage> {
  const filter = and(
    eq(lookingForCards.orgId, orgId),
    isNull(lookingForCards.mostWantedRank),
    request.gameKey ? eq(lookingForCards.gameKey, request.gameKey) : undefined,
    searchFilterSql(request.search),
  );
  const [totals] = await runner
    .select({ total: count() })
    .from(lookingForCards)
    .innerJoin(cardImageVectors, catalogCardOfRow)
    .where(filter);
  const total = totals?.total ?? 0;
  if (total === 0) return { rows: [], total };
  const rows = await runner
    .select(LOOKING_FOR_ROW_COLUMNS)
    .from(lookingForCards)
    .innerJoin(cardImageVectors, catalogCardOfRow)
    .where(filter)
    .orderBy(...sortColumns(request.sort))
    .limit(request.pageSize)
    .offset((request.page - 1) * request.pageSize);
  return { rows, total };
}

export function countListedCardsByGame(
  runner: LookingForRunner,
  orgId: string,
): Promise<LookingForGameCount[]> {
  const name = sql<string>`COALESCE(${games.name}, ${lookingForCards.gameKey})`;
  return runner
    .select({ key: lookingForCards.gameKey, name, count: count() })
    .from(lookingForCards)
    .innerJoin(cardImageVectors, catalogCardOfRow)
    .leftJoin(games, and(eq(games.key, lookingForCards.gameKey), eq(games.isDeleted, false)))
    .where(and(eq(lookingForCards.orgId, orgId), isNull(lookingForCards.mostWantedRank)))
    .groupBy(lookingForCards.gameKey, games.name)
    .orderBy(asc(name));
}

export async function countLookingForCards(
  runner: LookingForRunner,
  orgId: string,
): Promise<number> {
  const [row] = await runner
    .select({ total: count() })
    .from(lookingForCards)
    .where(eq(lookingForCards.orgId, orgId));
  return row?.total ?? 0;
}

export function findLookingForRows(
  runner: LookingForRunner,
  orgId: string,
  refs: LookingForCardRef[],
): Promise<LookingForCardRow[]> {
  return runner
    .select(LOOKING_FOR_ROW_COLUMNS)
    .from(lookingForCards)
    .where(and(eq(lookingForCards.orgId, orgId), isOneOfRefsSql(refs)))
    .orderBy(asc(lookingForCards.position), asc(lookingForCards.id));
}

export async function addLookingForCards(
  tx: Transaction,
  orgId: string,
  cards: LookingForCardAddition[],
): Promise<void> {
  if (cards.length === 0) return;
  const [last] = await tx
    .select({ position: max(lookingForCards.position) })
    .from(lookingForCards)
    .where(eq(lookingForCards.orgId, orgId));
  const nextPosition = (last?.position ?? -1) + 1;
  const now = new Date();
  await tx
    .insert(lookingForCards)
    .values(
      cards.map((card, index) => ({
        orgId,
        gameKey: card.gameKey,
        lang: card.lang,
        cardId: card.cardId,
        position: card.position ?? nextPosition + index,
        createdAt: card.addedAt ? new Date(card.addedAt) : now,
      })),
    )
    .onConflictDoNothing();
}

export async function removeLookingForCards(
  tx: Transaction,
  orgId: string,
  refs: LookingForCardRef[],
): Promise<void> {
  if (refs.length === 0) return;
  await tx
    .delete(lookingForCards)
    .where(and(eq(lookingForCards.orgId, orgId), isOneOfRefsSql(refs)));
}

export async function replaceMostWantedCards(
  tx: Transaction,
  orgId: string,
  refs: LookingForCardRef[],
): Promise<void> {
  await addLookingForCards(tx, orgId, refs);
  await tx
    .update(lookingForCards)
    .set({ mostWantedRank: null })
    .where(
      and(eq(lookingForCards.orgId, orgId), sql`${lookingForCards.mostWantedRank} IS NOT NULL`),
    );
  if (refs.length === 0) return;
  await tx.execute(sql`
    UPDATE looking_for_cards AS listed
    SET most_wanted_rank = ranked.rank
    FROM ${refsAsRowsSql(refs)} WITH ORDINALITY AS ranked(game_key, lang, card_id, rank)
    WHERE listed.org_id = ${orgId}
      AND listed.game_key = ranked.game_key
      AND listed.lang = ranked.lang
      AND listed.card_id = ranked.card_id
  `);
}

export async function restoreLookingForCards(
  tx: Transaction,
  orgId: string,
  cards: LookingForCardAddition[],
): Promise<void> {
  await addLookingForCards(tx, orgId, cards);
  const restoredKeys = new Set(
    cards.filter((card) => card.mostWantedRank !== undefined).map(lookingForCardKey),
  );
  if (restoredKeys.size === 0) return;
  const mostWanted = await readMostWantedRows(tx, orgId);
  const ranked = [
    ...cards.filter((card) => card.mostWantedRank !== undefined),
    ...mostWanted.filter((row) => !restoredKeys.has(lookingForCardKey(row))),
  ].sort((first, second) => (first.mostWantedRank ?? 0) - (second.mostWantedRank ?? 0));
  await replaceMostWantedCards(tx, orgId, ranked.slice(0, LOOKING_FOR_MOST_WANTED_MAX));
}

export async function replaceFirstLookingForCards(
  tx: Transaction,
  orgId: string,
  refs: LookingForCardRef[],
): Promise<void> {
  const keptKeys = new Set(refs.map(lookingForCardKey));
  const firstRows = await readFirstLookingForRows(tx, orgId);
  await removeLookingForCards(
    tx,
    orgId,
    firstRows.filter((row) => !keptKeys.has(lookingForCardKey(row))),
  );
  if (refs.length === 0) return;
  await addLookingForCards(tx, orgId, refs);
  const [rest] = await tx
    .select({ position: min(lookingForCards.position) })
    .from(lookingForCards)
    .where(and(eq(lookingForCards.orgId, orgId), sql`NOT ${isOneOfRefsSql(refs)}`));
  const firstPosition = (rest?.position ?? refs.length) - refs.length;
  await tx.execute(sql`
    UPDATE looking_for_cards AS listed
    SET position = ${firstPosition}::int + ordered.place::int - 1
    FROM ${refsAsRowsSql(refs)} WITH ORDINALITY AS ordered(game_key, lang, card_id, place)
    WHERE listed.org_id = ${orgId}
      AND listed.game_key = ordered.game_key
      AND listed.lang = ordered.lang
      AND listed.card_id = ordered.card_id
  `);
  const mostWantedKeys = new Set(
    firstRows.filter((row) => row.mostWantedRank !== null).map(lookingForCardKey),
  );
  await replaceMostWantedCards(
    tx,
    orgId,
    refs.filter((ref) => mostWantedKeys.has(lookingForCardKey(ref))),
  );
}
