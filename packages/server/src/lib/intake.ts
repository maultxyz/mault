import {
  buylistOfferFor,
  isBelowBuylistMinimum,
  creditOfferFor,
  PRICE_SOURCE_FIELDS,
  roundCurrency,
  INTAKE_COLLECTION_NAME_PREFIX,
  INTAKE_COLLECTION_NAME_SUFFIX_ROOM,
  REVIEW_GRID_CARD_LIMIT,
  SET_NAME_MAX_LENGTH,
  toCardCondition,
  toCardmarketCondition,
  type BuylistConfig,
  type IntakeLot,
  type IntakeLotCard,
  type IntakeLotStatus,
  type IntakeCardContext,
  type IntakeCardNeighbor,
  type IntakeNewCollectionInput,
  type IntakeReviewCardPage,
  type IntakePayoutMethod,
  type OrgPricing,
  type PlayingCardWithDistance,
  BUY_SOURCE_TYPES,
  type BuySourceType,
} from "@magic-vault/shared";
import { and, desc, eq, inArray, sql, type SQL } from "drizzle-orm";
import type { Transaction } from "../db";
import {
  cardPrices,
  collectionCards,
  collections,
  games,
  intakeLots,
  storageLocations,
} from "../db/schema";
import { collectionNameTaken } from "../routes/collections/shared";
import { getUserDisplayName } from "../middleware/auth";
import {
  cardWithStoredPricesSql,
  collectionCardPriceSql,
  collectionCardPricesJoinOn,
  scannedCardPriceSql,
} from "./card-price-sql";
import type {
  IntakeLotCardPrice,
  IntakeLotPriceGroup,
  IntakeLotRow,
} from "./interfaces/business";
import { bulkJobForSubjectSql, intakeLotLockedByBulkJobSql } from "./bulk-jobs/jobs";
import { UUID_PATTERN } from "./constants/validation";
import { resolveCountedPageWindow } from "./counted-page-window";
import type { PageParams, PageWindow } from "./interfaces/paging";
import { hydrateSavedCards } from "./saved-cards";

export async function findOpenIntakeLotId(
  tx: Transaction,
  collectionId: number,
): Promise<number | null> {
  const lot = await tx.query.intakeLots.findFirst({
    where: and(
      eq(intakeLots.collectionId, collectionId),
      eq(intakeLots.status, "open"),
      sql`NOT ${intakeLotLockedByBulkJobSql(intakeLots.guid)}`,
      eq(intakeLots.isDeleted, false),
    ),
    columns: { id: true },
  });
  return lot?.id ?? null;
}

export async function uniqueCollectionName(
  tx: Transaction,
  orgId: string,
  base: string,
): Promise<string> {
  for (let attempt = 1; ; attempt++) {
    const name = attempt === 1 ? base : `${base} (${attempt})`;
    if (!(await collectionNameTaken(tx, orgId, name))) return name;
  }
}

export async function createIntakeCollection(
  tx: Transaction,
  orgId: string,
  customerName: string,
  input: IntakeNewCollectionInput,
): Promise<{ id: number; guid: string | null; name: string } | null> {
  const game = await tx.query.games.findFirst({
    where: and(
      eq(games.guid, input.gameGuid),
      eq(games.isDeleted, false),
      eq(games.isActive, true),
    ),
    columns: { id: true },
  });
  if (!game) return null;
  const name = await uniqueCollectionName(
    tx,
    orgId,
    (input.name?.trim() || `${INTAKE_COLLECTION_NAME_PREFIX} ${customerName}`)
      .slice(0, SET_NAME_MAX_LENGTH - INTAKE_COLLECTION_NAME_SUFFIX_ROOM)
      .trim(),
  );
  const [created] = await tx
    .insert(collections)
    .values({ name, orgId, gameId: game.id, lang: input.lang, isActive: false })
    .returning({ id: collections.id, guid: collections.guid, name: collections.name });
  return created;
}

export async function retireIntakeCollection(
  tx: Transaction,
  orgId: string,
  collectionId: number,
): Promise<void> {
  const [remaining] = await tx
    .select({ count: sql<number>`count(*)::int` })
    .from(collectionCards)
    .where(eq(collectionCards.collectionId, collectionId));
  if (Number(remaining?.count ?? 0) > 0) return;
  const [retired] = await tx
    .update(collections)
    .set({ isDeleted: true, isActive: false, updatedAt: new Date() })
    .where(and(eq(collections.id, collectionId), eq(collections.orgId, orgId)))
    .returning({ id: collections.id });
  if (!retired) return;
  const stillActive = await tx.query.collections.findFirst({
    where: and(
      eq(collections.orgId, orgId),
      eq(collections.isActive, true),
      eq(collections.isDeleted, false),
    ),
    columns: { id: true },
  });
  if (stillActive) return;
  const next = await tx.query.collections.findFirst({
    where: and(eq(collections.orgId, orgId), eq(collections.isDeleted, false)),
    orderBy: (t, { desc }) => [desc(t.updatedAt)],
    columns: { id: true },
  });
  if (next) {
    await tx
      .update(collections)
      .set({ isActive: true })
      .where(eq(collections.id, next.id));
  }
}

export function selectIntakeLots(tx: Transaction) {
  return tx
    .select({
      id: intakeLots.id,
      guid: intakeLots.guid,
      collectionId: intakeLots.collectionId,
      ownsCollection: intakeLots.ownsCollection,
      sourceType: intakeLots.sourceType,
      destinationLocationId: intakeLots.destinationLocationId,
      destinationLocationGuid: storageLocations.guid,
      destinationLocationName: storageLocations.name,
      customerName: intakeLots.customerName,
      customerContact: intakeLots.customerContact,
      notes: intakeLots.notes,
      status: intakeLots.status,
      payoutMethod: intakeLots.payoutMethod,
      marketTotal: intakeLots.marketTotal,
      cashOffer: intakeLots.cashOffer,
      creditOffer: intakeLots.creditOffer,
      paidTotal: intakeLots.paidTotal,
      cardCount: intakeLots.cardCount,
      createdByUserId: intakeLots.createdByUserId,
      closedByUserId: intakeLots.closedByUserId,
      acceptedAt: intakeLots.acceptedAt,
      closedAt: intakeLots.closedAt,
      bulkJob: bulkJobForSubjectSql(intakeLots.guid, intakeLots.orgId),
      createdAt: intakeLots.createdAt,
      collectionGuid: collections.guid,
      collectionName: collections.name,
      collectionDeleted: collections.isDeleted,
      collectionGameGuid: games.guid,
      collectionGameName: games.name,
    })
    .from(intakeLots)
    .innerJoin(collections, eq(collections.id, intakeLots.collectionId))
    .leftJoin(games, eq(games.id, collections.gameId))
    .leftJoin(
      storageLocations,
      and(
        eq(storageLocations.id, intakeLots.destinationLocationId),
        eq(storageLocations.isDeleted, false),
      ),
    );
}

export async function findIntakeLot(
  tx: Transaction,
  orgId: string,
  guid: string,
): Promise<IntakeLotRow | null> {
  const [row] = await selectIntakeLots(tx)
    .where(
      and(
        eq(intakeLots.guid, guid),
        eq(intakeLots.orgId, orgId),
        eq(intakeLots.isDeleted, false),
      ),
    )
    .limit(1);
  return row ?? null;
}

export function manualIntakeOffer(
  row: { intakeOffer: number | null; intakeOfferCurrency: string | null },
  pricing: OrgPricing,
): number | null {
  return row.intakeOffer !== null &&
    row.intakeOfferCurrency === PRICE_SOURCE_FIELDS[pricing.source].currency
    ? row.intakeOffer
    : null;
}

export function intakeCardOffer(
  marketPrice: number | null,
  manualOffer: number | null,
  buylist: BuylistConfig,
): number | null {
  return manualOffer ?? buylistOfferFor(marketPrice, buylist);
}

export function intakeLotCardsWhere(lotId: number, ...conditions: SQL[]) {
  return and(
    eq(collectionCards.intakeLotId, lotId),
    eq(collections.isDeleted, false),
    ...conditions,
  );
}

export async function loadIntakeLotCards(
  tx: Transaction,
  lotId: number,
  pricing: OrgPricing,
  buylist: BuylistConfig,
  pageWindow?: { limit: number; offset: number },
): Promise<IntakeLotCard[]> {
  const query = tx
    .select({
      scanId: collectionCards.guid,
      card: sql<PlayingCardWithDistance>`${cardWithStoredPricesSql(sql`(${collectionCards.card} - 'raw')`)}`,
      isFoil: collectionCards.isFoil,
      foilType: collectionCards.foilType,
      stamp: collectionCards.stamp,
      condition: collectionCards.condition,
      scannedAt: collectionCards.scannedAt,
      price: scannedCardPriceSql(pricing),
      acquisitionCost: collectionCards.acquisitionCost,
      intakeOffer: collectionCards.intakeOffer,
      intakeOfferCurrency: collectionCards.intakeOfferCurrency,
      collectionLang: collections.lang,
      gameKey: games.key,
    })
    .from(collectionCards)
    .innerJoin(collections, eq(collections.id, collectionCards.collectionId))
    .leftJoin(games, eq(games.id, collections.gameId))
    .where(intakeLotCardsWhere(lotId))
    .orderBy(desc(collectionCards.scannedAt), desc(collectionCards.id));
  const rows = pageWindow
    ? await query.limit(pageWindow.limit).offset(pageWindow.offset)
    : await query;
  const cards = await hydrateSavedCards(
    rows.map((r) => ({ gameKey: r.gameKey, lang: r.collectionLang, card: r.card })),
    { includeRaw: false },
  );
  return rows.map((r, i) => {
    const marketPrice =
      r.price === null ? null : roundCurrency(Number(r.price));
    const manualOffer = manualIntakeOffer(r, pricing);
    return {
      scanId: r.scanId!,
      card: cards[i],
      isFoil: r.isFoil,
      foilType: r.foilType,
      stamp: r.stamp,
      condition: toCardCondition(r.condition),
      scannedAt: r.scannedAt.toISOString(),
      marketPrice,
      offer: intakeCardOffer(marketPrice, manualOffer, buylist),
      hasManualOffer: manualOffer !== null,
      acquisitionCost: r.acquisitionCost,
      belowMinimum:
        manualOffer === null && isBelowBuylistMinimum(marketPrice, buylist),
    };
  });
}

export function summarizeIntakeCards(
  cards: (Pick<IntakeLotCard, "marketPrice" | "offer"> & { copyCount?: number })[],
  buylist: BuylistConfig,
) {
  const marketTotal = roundCurrency(
    cards.reduce((sum, card) => sum + (card.marketPrice ?? 0) * (card.copyCount ?? 1), 0),
  );
  const cashOffer = roundCurrency(
    cards.reduce((sum, card) => sum + (card.offer ?? 0) * (card.copyCount ?? 1), 0),
  );
  return {
    cardCount: cards.reduce((sum, card) => sum + (card.copyCount ?? 1), 0),
    marketTotal,
    cashOffer,
    creditOffer: creditOfferFor(cashOffer, buylist),
  };
}

export async function loadIntakeLotCardCounts(
  tx: Transaction,
  row: Pick<IntakeLotRow, "id" | "collectionId" | "ownsCollection">,
): Promise<{ cardCount: number; cardsInSource: number }> {
  const result = await tx.execute(sql`
    SELECT
      (
        SELECT count(*) FROM collection_cards cc
        JOIN collections col ON col.id = cc.collection_id
        WHERE cc.intake_lot_id = ${row.id} AND col.is_deleted = false
      )::int AS card_count,
      (
        SELECT count(*) FROM collection_cards cc
        WHERE cc.collection_id = ${row.collectionId}
          ${row.ownsCollection ? sql`` : sql`AND cc.intake_lot_id = ${row.id}`}
      )::int AS cards_in_source
  `);
  const counts = result.rows[0] as { card_count: number; cards_in_source: number } | undefined;
  return {
    cardCount: Number(counts?.card_count ?? 0),
    cardsInSource: Number(counts?.cards_in_source ?? 0),
  };
}

export async function loadIntakeLotPageWindow(
  tx: Transaction,
  orgId: string,
  lotsWhere: SQL | undefined,
  params: PageParams,
): Promise<Omit<PageWindow, "guids">> {
  const selectedGuid =
    params.page === null && params.selected && UUID_PATTERN.test(params.selected)
      ? params.selected
      : null;
  const [position] = await tx
    .select({
      total: sql<number>`count(*)::int`,
      selectedIndex: selectedGuid
        ? sql<number | null>`CASE WHEN bool_or(${intakeLots.guid} = ${selectedGuid}::uuid) THEN (count(*) FILTER (
            WHERE (${intakeLots.createdAt}, ${intakeLots.id}) > (
              SELECT selected_lot.created_at, selected_lot.id FROM intake_lots selected_lot
              WHERE selected_lot.guid = ${selectedGuid}::uuid AND selected_lot.org_id = ${orgId}
            )
          ))::int END`
        : sql<number | null>`NULL::int`,
    })
    .from(intakeLots)
    .where(lotsWhere);
  return resolveCountedPageWindow(
    params,
    Number(position?.total ?? 0),
    position?.selectedIndex ?? -1,
  );
}

export async function loadIntakeLotCardPrices(
  tx: Transaction,
  lotIds: number[],
  pricing: OrgPricing,
): Promise<IntakeLotCardPrice[]> {
  if (lotIds.length === 0) return [];
  const rows = await tx
    .select({
      lotId: collectionCards.intakeLotId,
      scanId: collectionCards.guid,
      price: collectionCardPriceSql(pricing),
      intakeOffer: collectionCards.intakeOffer,
      intakeOfferCurrency: collectionCards.intakeOfferCurrency,
    })
    .from(collectionCards)
    .innerJoin(collections, eq(collections.id, collectionCards.collectionId))
    .leftJoin(games, eq(games.id, collections.gameId))
    .leftJoin(cardPrices, collectionCardPricesJoinOn())
    .where(
      and(
        inArray(collectionCards.intakeLotId, lotIds),
        eq(collections.isDeleted, false),
      ),
    );
  return rows.map((row) => ({
    lotId: row.lotId!,
    scanId: row.scanId!,
    marketPrice: row.price === null ? null : roundCurrency(Number(row.price)),
    manualOffer: manualIntakeOffer(row, pricing),
  }));
}

export function summarizeIntakePrices(
  cards: (Pick<IntakeLotCardPrice, "marketPrice" | "manualOffer"> & { copyCount?: number })[],
  buylist: BuylistConfig,
) {
  return summarizeIntakeCards(
    cards.map((card) => ({
      marketPrice: card.marketPrice,
      offer: intakeCardOffer(card.marketPrice, card.manualOffer, buylist),
      copyCount: card.copyCount,
    })),
    buylist,
  );
}

async function loadIntakeLotPriceGroups(
  tx: Transaction,
  lotIds: number[],
  pricing: OrgPricing,
): Promise<IntakeLotPriceGroup[]> {
  if (lotIds.length === 0) return [];
  const price = collectionCardPriceSql(pricing);
  const rows = await tx
    .select({
      lotId: collectionCards.intakeLotId,
      price,
      intakeOffer: collectionCards.intakeOffer,
      intakeOfferCurrency: collectionCards.intakeOfferCurrency,
      copyCount: sql<number>`count(*)::int`,
    })
    .from(collectionCards)
    .innerJoin(collections, eq(collections.id, collectionCards.collectionId))
    .leftJoin(games, eq(games.id, collections.gameId))
    .leftJoin(cardPrices, collectionCardPricesJoinOn())
    .where(
      and(
        inArray(collectionCards.intakeLotId, lotIds),
        eq(collections.isDeleted, false),
      ),
    )
    .groupBy(
      collectionCards.intakeLotId,
      sql`2`,
      collectionCards.intakeOffer,
      collectionCards.intakeOfferCurrency,
    );
  return rows.map((row) => ({
    lotId: row.lotId!,
    marketPrice: row.price === null ? null : roundCurrency(Number(row.price)),
    manualOffer: manualIntakeOffer(row, pricing),
    copyCount: Number(row.copyCount),
  }));
}

export async function loadIntakeLotSummaries(
  tx: Transaction,
  lotIds: number[],
  pricing: OrgPricing,
  buylist: BuylistConfig,
): Promise<Map<number, ReturnType<typeof summarizeIntakeCards>>> {
  const cardsByLot = new Map<number, IntakeLotPriceGroup[]>(
    lotIds.map((lotId) => [lotId, []]),
  );
  for (const group of await loadIntakeLotPriceGroups(tx, lotIds, pricing)) {
    cardsByLot.get(group.lotId)?.push(group);
  }
  return new Map(
    [...cardsByLot].map(([lotId, cards]) => [
      lotId,
      summarizeIntakePrices(cards, buylist),
    ]),
  );
}

export function hideIntakeCardCosts(card: IntakeLotCard): IntakeLotCard {
  return {
    ...card,
    marketPrice: null,
    offer: null,
    hasManualOffer: false,
    acquisitionCost: null,
  };
}

async function displayName(userId: string | null): Promise<string | null> {
  return userId ? getUserDisplayName(userId) : null;
}

export async function toIntakeLot(
  row: IntakeLotRow,
  live: ReturnType<typeof summarizeIntakeCards> | null,
  canViewCosts: boolean,
): Promise<IntakeLot> {
  const money = (value: number | null | undefined) =>
    canViewCosts ? (value ?? null) : null;
  const usesOffers = buyUsesOffers(row);
  return {
    guid: row.guid!,
    sourceType: toBuySourceType(row.sourceType),
    destinationLocationGuid: row.destinationLocationGuid ?? null,
    destinationLocationName: row.destinationLocationName ?? null,
    customerName: row.customerName,
    customerContact: row.customerContact,
    notes: row.notes,
    status: row.status as IntakeLotStatus,
    payoutMethod: row.payoutMethod as IntakePayoutMethod | null,
    collectionGuid: row.collectionGuid!,
    collectionName: row.collectionName,
    collectionGameGuid: row.collectionGameGuid,
    collectionGameName: row.collectionGameName,
    collectionDeleted: row.collectionDeleted,
    ownsCollection: row.ownsCollection,
    cardCount: live?.cardCount ?? row.cardCount ?? 0,
    marketTotal: money(live?.marketTotal ?? row.marketTotal),
    cashOffer: usesOffers ? money(live?.cashOffer ?? row.cashOffer) : null,
    creditOffer: usesOffers ? money(live?.creditOffer ?? row.creditOffer) : null,
    paidTotal: money(row.paidTotal),
    createdAt: row.createdAt.toISOString(),
    acceptedAt: row.acceptedAt?.toISOString() ?? null,
    closedAt: row.closedAt?.toISOString() ?? null,
    createdByName: await displayName(row.createdByUserId),
    closedByName: await displayName(row.closedByUserId),
    ...(row.bulkJob ? { bulkJob: row.bulkJob } : {}),
  };
}

const lotCardKey = sql`(${collectionCards.scannedAt}, ${collectionCards.id})`;

function lotReviewScope(lotId: number, ...conditions: (SQL | undefined)[]) {
  return and(
    eq(collectionCards.intakeLotId, lotId),
    eq(collections.isDeleted, false),
    ...conditions,
  );
}

function lotReviewCardFields() {
  return {
    scanId: collectionCards.guid,
    collectionGuid: collections.guid,
    collectionName: collections.name,
    card: sql<PlayingCardWithDistance>`${cardWithStoredPricesSql(sql`(${collectionCards.card} - 'raw')`)}`,
    isFoil: collectionCards.isFoil,
    foilType: collectionCards.foilType,
    stamp: collectionCards.stamp,
    condition: collectionCards.condition,
    cardmarketCondition: collectionCards.cardmarketCondition,
    language: collectionCards.language,
    lowConfidenceMatch: collectionCards.lowConfidenceMatch,
    hasAlternatives: sql<boolean>`(${collectionCards.alternativeMatches} IS NOT NULL AND ${collectionCards.alternativeMatches} <> '[]'::jsonb)`,
    corrected: collectionCards.isCorrected,
    reviewed: collectionCards.isReviewed,
    collectionLang: collections.lang,
    gameKey: games.key,
  };
}

function selectLotReviewCards(tx: Transaction) {
  return tx
    .select(lotReviewCardFields())
    .from(collectionCards)
    .innerJoin(collections, eq(collections.id, collectionCards.collectionId))
    .leftJoin(games, eq(games.id, collections.gameId));
}

async function toLotReviewCards(
  rows: Awaited<ReturnType<typeof selectLotReviewCards>>,
): Promise<IntakeReviewCardPage["cards"]> {
  const cards = await hydrateSavedCards(
    rows.map((r) => ({ gameKey: r.gameKey, lang: r.collectionLang, card: r.card })),
    { includeRaw: false },
  );
  return rows.map(({ gameKey: _gameKey, collectionLang: _collectionLang, ...row }, i) => ({
    ...row,
    card: cards[i],
    scanId: row.scanId!,
    collectionGuid: row.collectionGuid!,
    condition: toCardCondition(row.condition),
    cardmarketCondition: toCardmarketCondition(row.cardmarketCondition),
  }));
}

async function countLotCards(
  tx: Transaction,
  lotId: number,
  ...conditions: (SQL | undefined)[]
): Promise<number> {
  const [row] = await tx
    .select({ count: sql<number>`count(*)::int` })
    .from(collectionCards)
    .innerJoin(collections, eq(collections.id, collectionCards.collectionId))
    .where(lotReviewScope(lotId, ...conditions));
  return Number(row?.count ?? 0);
}

function lotCardsSql(lotId: number, ...conditions: SQL[]): SQL {
  return sql`FROM collection_cards lot_card
    JOIN collections lot_collection ON lot_collection.id = lot_card.collection_id
    WHERE lot_card.intake_lot_id = ${lotId}
      AND lot_collection.is_deleted = false
      ${sql.join(conditions.map((condition) => sql`AND ${condition}`), sql` `)}`;
}

function lotNeighborSql(lotId: number, direction: "previous" | "next", unreviewedOnly: boolean): SQL {
  const isPrevious = direction === "previous";
  return sql`(
    SELECT json_build_object('scanId', lot_card.guid, 'collectionGuid', lot_collection.guid)
    ${lotCardsSql(
      lotId,
      isPrevious
        ? sql`(lot_card.scanned_at, lot_card.id) > ${lotCardKey}`
        : sql`(lot_card.scanned_at, lot_card.id) < ${lotCardKey}`,
      ...(unreviewedOnly ? [sql`NOT lot_card.is_reviewed`] : []),
    )}
    ORDER BY ${isPrevious ? sql`lot_card.scanned_at ASC, lot_card.id ASC` : sql`lot_card.scanned_at DESC, lot_card.id DESC`}
    LIMIT 1
  )`;
}

function toIntakeCardNeighbor(
  neighbor: Partial<IntakeCardNeighbor> | null,
): IntakeCardNeighbor | null {
  return neighbor?.scanId && neighbor.collectionGuid
    ? { scanId: neighbor.scanId, collectionGuid: neighbor.collectionGuid }
    : null;
}

export async function loadIntakeCardContext(
  tx: Transaction,
  lotId: number,
  scanId: string,
  unreviewedOnly: boolean,
): Promise<IntakeCardContext | null> {
  const [current] = await tx
    .select({
      ...lotReviewCardFields(),
      index: sql<number>`(SELECT count(*) ${lotCardsSql(lotId, sql`(lot_card.scanned_at, lot_card.id) > ${lotCardKey}`)})::int`,
      total: sql<number>`(SELECT count(*) ${lotCardsSql(lotId)})::int`,
      previous: sql<Partial<IntakeCardNeighbor> | null>`${lotNeighborSql(lotId, "previous", unreviewedOnly)}`,
      next: sql<Partial<IntakeCardNeighbor> | null>`${lotNeighborSql(lotId, "next", unreviewedOnly)}`,
    })
    .from(collectionCards)
    .innerJoin(collections, eq(collections.id, collectionCards.collectionId))
    .leftJoin(games, eq(games.id, collections.gameId))
    .where(lotReviewScope(lotId, eq(collectionCards.guid, scanId)))
    .limit(1);
  if (!current) return null;
  const { index, total, previous, next, ...cardRow } = current;
  const [card] = await toLotReviewCards([cardRow]);
  return {
    card,
    index: Number(index),
    total: Number(total),
    previous: toIntakeCardNeighbor(previous),
    next: toIntakeCardNeighbor(next),
  };
}

export async function loadUnreviewedLotCards(
  tx: Transaction,
  lotId: number,
  page = 0,
): Promise<IntakeReviewCardPage> {
  const unreviewed = eq(collectionCards.isReviewed, false);
  const rows = await selectLotReviewCards(tx)
    .where(lotReviewScope(lotId, unreviewed))
    .orderBy(desc(collectionCards.scannedAt), desc(collectionCards.id))
    .limit(REVIEW_GRID_CARD_LIMIT)
    .offset(page * REVIEW_GRID_CARD_LIMIT);
  return {
    cards: await toLotReviewCards(rows),
    total: await countLotCards(tx, lotId, unreviewed),
  };
}

export async function findNextUnreviewedLotCard(
  tx: Transaction,
  lotId: number,
): Promise<string | null> {
  const [row] = await tx
    .select({ scanId: collectionCards.guid })
    .from(collectionCards)
    .innerJoin(collections, eq(collections.id, collectionCards.collectionId))
    .where(lotReviewScope(lotId, eq(collectionCards.isReviewed, false)))
    .orderBy(desc(collectionCards.scannedAt), desc(collectionCards.id))
    .limit(1);
  return row?.scanId ?? null;
}

export function toBuySourceType(value: string | null | undefined): BuySourceType {
  return BUY_SOURCE_TYPES.find((type) => type === value) ?? "customer";
}

export function buyUsesOffers(row: { sourceType: string }): boolean {
  return toBuySourceType(row.sourceType) !== "opened";
}

export function withoutIntakeOffer(card: IntakeLotCard): IntakeLotCard {
  return { ...card, offer: null, hasManualOffer: false, belowMinimum: false };
}
