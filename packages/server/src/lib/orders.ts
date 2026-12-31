import {
  cardLanguageFromText,
  isCardCondition,
  toCardmarketCondition,
  usConditionOfCardmarketCondition,
  IMPLICIT_ORDER_REF,
  orderLineIdentity,
  orderRefsOf,
  ORDER_LINE_QUANTITY_MAX,
  ORDER_LINE_TEXT_MAX_LENGTH,
  ORDER_LINES_MAX,
  ORDER_SORT_NAME_NUMBER_SUFFIX_PATTERN,
  ORDER_SUBSTITUTES_LIMIT,
  orderSubstituteCost,
  orderSubstituteDifferences,
  orderLineProductIdLabel,
  parseProductId,
  toCardCondition,
  type FulfilmentOrder,
  type FulfilmentOrderStatus,
  type OrderLine,
  type OrderBins,
  type OrderLineInput,
  type OrderLineSubstitute,
  type OrderSource,
  type OrderSubstituteCandidate,
  type PlayingCard,
  type PullSheetEntry,
} from "@magic-vault/shared";
import { and, eq, ne, sql } from "drizzle-orm";
import { textArraySql, uuidArraySql } from "./sql-arrays";
import type { Transaction } from "../db";
import { fulfilmentOrders, tradeOffers } from "../db/schema";
import { getUserDisplayName } from "../middleware/auth";
import { activelyReservedScanIds, lockOrgCardHolds } from "./card-reservation-sql";
import {
  CARD_FINISH_KEY_SQL,
  CARD_SET_NAME_KEY_SQL,
  ORDER_LINE_CARD_KEY_SEPARATOR,
  ORDER_LINE_CARD_KEY_TOKEN_BACK_SEPARATOR,
  ORDER_SUBSTITUTE_CANDIDATES_SCANNED,
} from "./constants/business";
import { JOINED_COLLECTION_CARD_LANGUAGE_SQL } from "./constants/collections";
import { businessCardSql } from "./inventory-sql";
import { resolveOrderLineProducts } from "./order-line-products";
import { resolveOrderLineSkus } from "./order-line-skus";
import { withTcgplayerSkuIds } from "./order-line-tcgplayer-ids";
import { TOKEN_BACK_GAME_KEYS } from "./constants/token-pairings";
import type {
  OrderSubstituteCandidateRow,
  PullSheetRow,
} from "./interfaces/business";
import { cardWithoutSavedPricesSql } from "./card-price-sql";
import { cardmarketConditionSql } from "./condition-scale";
import { hydrateSavedCards } from "./saved-cards";
import type {
  OrderLineCandidateRequest,
  OrderLineCandidateRow,
} from "./interfaces/order-line-candidates";
import {
  groupOrderLineCandidates,
  normalizeOrderLineCandidateName,
  orderLineCandidateLimits,
  takeOrderLineCandidates,
  toOrderLineCandidateRequest,
} from "./order-line-candidates";

function text(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim().slice(0, ORDER_LINE_TEXT_MAX_LENGTH);
  return trimmed || null;
}

function price(value: unknown): number | null {
  return typeof value === "number" && Number.isFinite(value) && value >= 0
    ? Math.round(value * 100) / 100
    : null;
}

function stringList(value: unknown): string[] {
  return Array.isArray(value)
    ? value.filter((v): v is string => typeof v === "string")
    : [];
}

export function normalizeOrderLines(value: unknown): OrderLineInput[] | null {
  if (!Array.isArray(value) || value.length === 0) return null;
  if (value.length > ORDER_LINES_MAX) return null;
  const lines: OrderLineInput[] = [];
  for (const raw of value) {
    const line = (raw ?? {}) as Record<string, unknown>;
    const name = text(line.name)?.replace(ORDER_SORT_NAME_NUMBER_SUFFIX_PATTERN, "") ?? null;
    const tcgplayerProductId = parseProductId(line.tcgplayerProductId);
    const cardmarketProductId = parseProductId(line.cardmarketProductId);
    if (!name && !tcgplayerProductId && !cardmarketProductId) return null;
    const quantity = Number(line.quantity);
    const cardmarketCondition = toCardmarketCondition(line.cardmarketCondition);
    lines.push({
      name: name ?? "",
      tcgplayerProductId,
      tcgplayerSkuId: parseProductId(line.tcgplayerSkuId),
      cardmarketProductId,
      setCode: text(line.setCode),
      setName: text(line.setName),
      collectorNumber: text(line.collectorNumber),
      condition: cardmarketCondition
        ? usConditionOfCardmarketCondition(cardmarketCondition)
        : isCardCondition(line.condition)
          ? line.condition
          : null,
      ...(cardmarketCondition ? { cardmarketCondition } : {}),
      isFoil: typeof line.isFoil === "boolean" ? line.isFoil : null,
      quantity:
        Number.isInteger(quantity) && quantity >= 1
          ? Math.min(quantity, ORDER_LINE_QUANTITY_MAX)
          : 1,
      unitPrice: price(line.unitPrice),
      orderRef: text(line.orderRef),
      language: cardLanguageFromText(text(line.language)),
    });
  }
  return lines;
}

export function orderLinesForConditionScaleAudience(
  lines: OrderLineInput[] | null,
  acceptsCardmarketConditions: boolean,
): OrderLineInput[] | null {
  if (!lines || acceptsCardmarketConditions) return lines;
  return lines.map(({ cardmarketCondition: _cardmarketCondition, ...line }) => line);
}

export function toOrderLines(value: unknown): OrderLine[] {
  const lines = Array.isArray(value) ? value : [];
  return lines.map((raw) => {
    const line = (raw ?? {}) as Record<string, unknown>;
    const [normalized] = normalizeOrderLines([line]) ?? [
      { name: String(line.name ?? ""), quantity: 1 },
    ];
    const allocations = stringList(line.allocations);
    return {
      ...normalized,
      allocations,
      picked: stringList(line.picked).filter((id) => allocations.includes(id)),
    };
  });
}

export function carryOverOrderAllocations(
  editedLines: OrderLineInput[],
  previousLines: OrderLine[],
  { keepPreviousUnitPrices }: { keepPreviousUnitPrices: boolean },
): (OrderLineInput & Pick<OrderLine, "allocations" | "picked">)[] {
  const unusedPreviousLines: (OrderLine | null)[] = [...previousLines];
  const takeMatch = (identityOf: (line: OrderLineInput) => string, line: OrderLineInput) => {
    const identity = identityOf(line);
    const index = unusedPreviousLines.findIndex(
      (previous) => previous != null && identityOf(previous) === identity,
    );
    if (index === -1) return undefined;
    const match = unusedPreviousLines[index] ?? undefined;
    unusedPreviousLines[index] = null;
    return match;
  };
  const exactMatches = editedLines.map((line) =>
    takeMatch(orderLineIdentity, line),
  );
  return editedLines.map((line, index) => {
    const match =
      exactMatches[index] ??
      takeMatch(
        (candidate) => orderLineIdentity({ ...candidate, orderRef: null }),
        line,
      ) ??
      takeMatch(
        (candidate) => orderLineIdentity({ ...candidate, tcgplayerSkuId: null }),
        line,
      ) ??
      takeMatch(
        (candidate) => orderLineIdentity({ ...candidate, orderRef: null, tcgplayerSkuId: null }),
        line,
      );
    const cardmarketCondition =
      line.cardmarketCondition ??
      (match?.condition === line.condition ? match?.cardmarketCondition : undefined);
    return {
      ...line,
      ...(cardmarketCondition ? { cardmarketCondition } : {}),
      tcgplayerSkuId: line.tcgplayerSkuId ?? match?.tcgplayerSkuId ?? null,
      unitPrice: keepPreviousUnitPrices
        ? (match?.unitPrice ?? null)
        : line.unitPrice,
      allocations: match?.allocations ?? [],
      picked: match?.picked ?? [],
    };
  });
}

async function existingBusinessScanIds(
  tx: Transaction,
  orgId: string,
  ids: string[],
): Promise<Set<string>> {
  if (ids.length === 0) return new Set();
  const result = await tx.execute(sql`
    SELECT cc.guid::text AS scan_id
    FROM collection_cards cc
    JOIN collections col ON col.id = cc.collection_id AND col.is_deleted = false
    WHERE cc.org_id = ${orgId}
      AND cc.guid = ANY(${uuidArraySql(ids)})
      AND ${businessCardSql(sql`cc.collection_id`, sql`cc.location_id`)}
  `);
  return new Set(
    (result.rows as { scan_id: string }[]).map((row) => row.scan_id),
  );
}

export async function allocatedElsewhere(
  tx: Transaction,
  orgId: string,
  orderId: number | null,
): Promise<Set<string>> {
  await lockOrgCardHolds(tx, orgId);
  const rows = await tx
    .select({ lines: fulfilmentOrders.lines })
    .from(fulfilmentOrders)
    .where(
      and(
        eq(fulfilmentOrders.orgId, orgId),
        eq(fulfilmentOrders.status, "open"),
        eq(fulfilmentOrders.isDeleted, false),
        orderId === null ? undefined : ne(fulfilmentOrders.id, orderId),
      ),
    );
  const ids = new Set<string>(await activelyReservedScanIds(tx, orgId, orderId));
  for (const row of rows) {
    for (const line of toOrderLines(row.lines)) {
      for (const id of line.allocations) ids.add(id);
    }
  }
  const acceptedTrades = await tx
    .select({ remainingPickScanIds: tradeOffers.remainingPickScanIds })
    .from(tradeOffers)
    .where(
      and(
        eq(tradeOffers.orgId, orgId),
        eq(tradeOffers.status, "accepted"),
        sql`${tradeOffers.remainingPickScanIds} IS NOT NULL`,
      ),
    );
  for (const trade of acceptedTrades) {
    for (const id of trade.remainingPickScanIds ?? []) ids.add(id);
  }
  return ids;
}

async function findCandidatesForLines(
  tx: Transaction,
  orgId: string,
  requests: OrderLineCandidateRequest[],
  excluded: ReadonlySet<string>,
): Promise<Map<number, string[]>> {
  if (requests.length === 0) return new Map();
  const result = await tx.execute(sql`
    WITH requested_lines AS (
      SELECT * FROM jsonb_to_recordset(${JSON.stringify(requests)}::jsonb) AS l(
        line_index int, name text, set_code text, set_name text, set_name_without_code text,
        collector_number text, collector_number_key text, condition text, cardmarket_condition text,
        is_foil boolean, language text, card_keys text[],
        candidate_limit int
      )
    )
    SELECT l.line_index, candidate.scan_id
    FROM requested_lines l
    CROSS JOIN LATERAL (
      SELECT matching.* FROM (
      SELECT cc.guid::text AS scan_id, (sl.id IS NULL) AS has_no_location,
        sl.name AS location_name, cc.location_position, cc.id AS row_id,
        (l.set_name IS NULL OR ${CARD_SET_NAME_KEY_SQL} = l.set_name)
          AND (l.collector_number IS NULL OR lower(cc.card_collector_number) = l.collector_number) AS is_exact_printing,
        min(${CARD_FINISH_KEY_SQL}) OVER () = max(${CARD_FINISH_KEY_SQL}) OVER () AS has_one_finish
      FROM collection_cards cc
      JOIN collections col ON col.id = cc.collection_id AND col.is_deleted = false
      LEFT JOIN games g ON g.id = col.game_id
      LEFT JOIN intake_lots il ON il.id = cc.intake_lot_id
      LEFT JOIN storage_locations sl ON sl.id = cc.location_id AND sl.is_deleted = false
      WHERE cc.org_id = ${orgId}
        AND (il.id IS NULL OR il.status = 'accepted')
        AND ${businessCardSql(sql`cc.collection_id`, sql`cc.location_id`)}
        AND CASE
          WHEN l.card_keys IS NOT NULL
            THEN (
              g.key || ${ORDER_LINE_CARD_KEY_SEPARATOR} || cc.card_id || CASE
                WHEN g.key = ANY(${textArraySql(TOKEN_BACK_GAME_KEYS)}) AND cc.stamp IS NOT NULL
                  THEN ${ORDER_LINE_CARD_KEY_TOKEN_BACK_SEPARATOR} || cc.stamp
                ELSE ''
              END
            ) = ANY(l.card_keys)
          ELSE (
            lower(cc.card_name) = l.name
            OR lower(split_part(cc.card_name, ' // ', 1)) = l.name
          )
        END
        AND (l.set_code IS NULL OR lower(cc.card_set) = l.set_code)
        AND (l.set_name IS NULL OR ${CARD_SET_NAME_KEY_SQL} IN (l.set_name, l.set_name_without_code))
        AND (l.collector_number IS NULL OR lower(cc.card_collector_number) = l.collector_number
          OR ltrim(split_part(lower(cc.card_collector_number), '/', 1), '0') = l.collector_number_key)
        AND (l.condition IS NULL OR cc.condition = l.condition)
        AND (l.cardmarket_condition IS NULL OR ${cardmarketConditionSql("cc")} = l.cardmarket_condition)
        AND (l.is_foil IS NULL OR cc.is_foil = l.is_foil)
        AND (l.language IS NULL OR ${JOINED_COLLECTION_CARD_LANGUAGE_SQL} = l.language)
        ${excluded.size > 0 ? sql`AND NOT (cc.guid = ANY(${uuidArraySql([...excluded])}))` : sql``}
      ) matching
      WHERE matching.is_exact_printing OR matching.has_one_finish
      ORDER BY matching.has_no_location, matching.location_name, matching.location_position, matching.row_id
      LIMIT l.candidate_limit
    ) candidate
    ORDER BY l.line_index, candidate.has_no_location, candidate.location_name,
      candidate.location_position, candidate.row_id
  `);
  return groupOrderLineCandidates(result.rows as unknown as OrderLineCandidateRow[]);
}

async function findSubstituteCandidates(
  tx: Transaction,
  orgId: string,
  line: OrderLineInput,
  excluded: Set<string>,
  onlyScanIds: string[] | null,
): Promise<OrderSubstituteCandidateRow[]> {
  const name = line.name.trim().toLowerCase();
  const result = await tx.execute(sql`
    SELECT cc.guid::text AS scan_id, cc.card_set AS set_code, cc.card_set_name AS set_name,
      cc.card_collector_number AS collector_number, cc.condition, cc.is_foil,
      ${JOINED_COLLECTION_CARD_LANGUAGE_SQL} AS language
    FROM collection_cards cc
    JOIN collections col ON col.id = cc.collection_id AND col.is_deleted = false
    LEFT JOIN intake_lots il ON il.id = cc.intake_lot_id
    WHERE cc.org_id = ${orgId}
      AND (il.id IS NULL OR il.status = 'accepted')
      AND ${businessCardSql(sql`cc.collection_id`, sql`cc.location_id`)}
      AND (
        lower(cc.card_name) = ${name}
        OR lower(split_part(cc.card_name, ' // ', 1)) = ${name}
      )
      ${onlyScanIds ? sql`AND cc.guid = ANY(${uuidArraySql(onlyScanIds)})` : sql``}
      ${excluded.size > 0 ? sql`AND NOT (cc.guid = ANY(${uuidArraySql([...excluded])}))` : sql``}
    LIMIT ${ORDER_SUBSTITUTE_CANDIDATES_SCANNED}
  `);
  return result.rows as unknown as OrderSubstituteCandidateRow[];
}

function toSubstituteCandidate(row: OrderSubstituteCandidateRow): OrderSubstituteCandidate {
  return {
    setCode: row.set_code,
    setName: row.set_name,
    collectorNumber: row.collector_number,
    condition: toCardCondition(row.condition),
    isFoil: row.is_foil,
    language: row.language,
  };
}

export async function loadOrderLineSubstitutes(
  tx: Transaction,
  orgId: string,
  line: OrderLine,
): Promise<OrderLineSubstitute[]> {
  const excluded = await allocatedElsewhere(tx, orgId, null);
  const ranked = (await findSubstituteCandidates(tx, orgId, line, excluded, null))
    .map((row) => ({ row, cost: orderSubstituteCost(line, toSubstituteCandidate(row)) }))
    .sort((left, right) => left.cost - right.cost)
    .slice(0, ORDER_SUBSTITUTES_LIMIT);
  const entries = await loadPullSheet(tx, orgId, [
    { ...line, allocations: ranked.map(({ row }) => row.scan_id), picked: [] },
  ]);
  const entryByScanId = new Map(entries.map((entry) => [entry.scanId, entry]));
  return ranked.flatMap(({ row }) => {
    const entry = entryByScanId.get(row.scan_id);
    return entry
      ? [{ entry, differences: orderSubstituteDifferences(line, toSubstituteCandidate(row)) }]
      : [];
  });
}

export async function isOrderLineSubstituteAvailable(
  tx: Transaction,
  orgId: string,
  line: OrderLine,
  scanId: string,
): Promise<boolean> {
  const excluded = await allocatedElsewhere(tx, orgId, null);
  const rows = await findSubstituteCandidates(tx, orgId, line, excluded, [scanId]);
  return rows.length === 1;
}

export async function allocateOrderLines(
  tx: Transaction,
  orgId: string,
  orderId: number | null,
  requestedLines: (OrderLineInput & Partial<Pick<OrderLine, "allocations" | "picked">>)[],
  releasedScanIds: ReadonlySet<string> = new Set(),
): Promise<OrderLine[]> {
  const lines = await withTcgplayerSkuIds(requestedLines);
  const excluded = await allocatedElsewhere(tx, orgId, orderId);
  for (const id of releasedScanIds) excluded.add(id);
  const existing = await existingBusinessScanIds(
    tx,
    orgId,
    lines.flatMap((line) => line.allocations ?? []),
  );
  const kept = lines.map((line) =>
    (line.allocations ?? []).filter(
      (id) => existing.has(id) && !excluded.has(id),
    ),
  );
  for (const ids of kept) for (const id of ids) excluded.add(id);
  const missingByLine = lines.map(
    (line, index) => line.quantity - Math.min(kept[index].length, line.quantity),
  );
  const productMatches = await resolveOrderLineProducts(tx, orgId, lines);
  const skuScanIds = await resolveOrderLineSkus(
    tx,
    orgId,
    lines.map((line, index) => (missingByLine[index] > 0 ? line : { ...line, tcgplayerSkuId: null })),
  );
  const candidateLimits = orderLineCandidateLimits(
    lines.map((line, index) => ({
      normalizedName: normalizeOrderLineCandidateName(
        line.name || orderLineProductIdLabel(line),
      ),
      missing: missingByLine[index],
    })),
  );
  const candidatesByLineIndex = await findCandidatesForLines(
    tx,
    orgId,
    lines.flatMap((line, index) =>
      missingByLine[index] > 0 && !skuScanIds.has(index)
        ? [
            toOrderLineCandidateRequest(
              line,
              index,
              candidateLimits[index],
              productMatches.get(index),
            ),
          ]
        : [],
    ),
    excluded,
  );
  const result: OrderLine[] = [];
  for (const [index, unnamedLine] of lines.entries()) {
    const line = unnamedLine.name
      ? unnamedLine
      : { ...unnamedLine, name: productMatches.get(index)?.name ?? "" };
    const allocations = kept[index].slice(0, line.quantity);
    const missing = missingByLine[index];
    if (missing > 0) {
      const found = takeOrderLineCandidates(
        skuScanIds.get(index) ?? candidatesByLineIndex.get(index) ?? [],
        excluded,
        missing,
      );
      for (const id of found) excluded.add(id);
      allocations.push(...found);
    }
    result.push({
      ...line,
      allocations,
      picked: (line.picked ?? []).filter((id) => allocations.includes(id)),
    });
  }
  return result;
}

export function orderLinesWithPicks(
  lines: OrderLine[],
  scanIds: ReadonlySet<string>,
  isPicked: boolean,
): OrderLine[] {
  return lines.map((line) => {
    const picked = line.picked.filter((id) => !scanIds.has(id));
    return {
      ...line,
      picked: isPicked
        ? [...picked, ...line.allocations.filter((id) => scanIds.has(id))]
        : picked,
    };
  });
}

export async function loadPullSheet(
  tx: Transaction,
  orgId: string,
  lines: OrderLine[],
): Promise<PullSheetEntry[]> {
  const lineOf = new Map<string, number>();
  const picked = new Set<string>();
  lines.forEach((line, index) => {
    for (const id of line.allocations) lineOf.set(id, index);
    for (const id of line.picked) picked.add(id);
  });
  if (lineOf.size === 0) return [];
  const result = await tx.execute(sql`
    SELECT cc.guid::text AS scan_id,
      ${cardWithoutSavedPricesSql(sql`cc.card - 'raw'`)} AS card,
      cc.is_foil, cc.condition, cc.location_position,
      CASE WHEN cc.location_id IS NULL AND cc.bin_emptied_at IS NULL THEN cc.bin_number END AS bin_number,
      col.guid::text AS collection_guid, col.name AS collection_name,
      col.lang AS collection_lang, g.key AS game_key,
      ${JOINED_COLLECTION_CARD_LANGUAGE_SQL} AS language,
      sl.name AS location_name, sl.guid::text AS location_guid,
      sl.batch_size AS location_batch_size
    FROM collection_cards cc
    JOIN collections col ON col.id = cc.collection_id AND col.is_deleted = false
    LEFT JOIN games g ON g.id = col.game_id
    LEFT JOIN storage_locations sl ON sl.id = cc.location_id AND sl.is_deleted = false
    WHERE cc.org_id = ${orgId}
      AND cc.guid = ANY(${uuidArraySql([...lineOf.keys()])})
    ORDER BY (sl.name IS NULL), sl.name, cc.location_position, col.name, bin_number, cc.card_name
  `);
  const rows = result.rows as unknown as PullSheetRow[];
  const cards = await hydrateSavedCards(
    rows.map((row) => ({
      gameKey: row.game_key,
      lang: row.collection_lang,
      card: row.card as PlayingCard,
    })),
    { includeRaw: false },
  );
  return rows.map((row, i) => ({
    scanId: row.scan_id,
    lineIndex: lineOf.get(row.scan_id) ?? 0,
    card: cards[i],
    isFoil: row.is_foil,
    condition: toCardCondition(row.condition),
    language: row.language,
    collectionGuid: row.collection_guid,
    collectionName: row.collection_name,
    binNumber: row.bin_number,
    locationName: row.location_name,
    locationGuid: row.location_guid,
    locationPosition: row.location_position,
    locationBatchSize: row.location_batch_size,
    picked: picked.has(row.scan_id),
    orderRef: lines[lineOf.get(row.scan_id) ?? 0]?.orderRef ?? null,
    gameKey: row.game_key,
  }));
}

export function toOrderBins(value: unknown, lines: OrderLineInput[]): OrderBins {
  if (!value || typeof value !== "object" || Array.isArray(value)) return {};
  const raw = value as Record<string, unknown>;
  const bins: OrderBins = {};
  const toBin = (bin: unknown): bin is number =>
    typeof bin === "number" && Number.isInteger(bin) && bin >= 1;
  for (const ref of orderRefsOf(lines)) {
    if (toBin(raw[ref])) bins[ref] = raw[ref] as number;
  }
  // an order without order references sorts as one implicit whole-order group
  if (toBin(raw[IMPLICIT_ORDER_REF])) bins[IMPLICIT_ORDER_REF] = raw[IMPLICIT_ORDER_REF] as number;
  return bins;
}

export function summarizeOrder(
  row: {
    guid: string | null;
    name: string;
    source: string;
    status: string;
    createdAt: Date;
    closedAt: Date | null;
  },
  lines: OrderLine[],
  createdByName: string | null,
  canViewCosts: boolean,
  liveAllocated?: Set<string>,
): FulfilmentOrder {
  const isAllocated = (id: string) => !liveAllocated || liveAllocated.has(id);
  const priced = lines.filter((line) => line.unitPrice != null);
  return {
    guid: row.guid!,
    name: row.name,
    source: row.source as OrderSource,
    status: row.status as FulfilmentOrderStatus,
    lineCount: lines.length,
    quantity: lines.reduce((sum, line) => sum + line.quantity, 0),
    allocated: lines.reduce(
      (sum, line) => sum + line.allocations.filter(isAllocated).length,
      0,
    ),
    picked: lines.reduce(
      (sum, line) => sum + line.picked.filter(isAllocated).length,
      0,
    ),
    revenue:
      canViewCosts && priced.length > 0
        ? Math.round(
            priced.reduce(
              (sum, line) => sum + (line.unitPrice ?? 0) * line.quantity,
              0,
            ) * 100,
          ) / 100
        : null,
    createdAt: row.createdAt.toISOString(),
    closedAt: row.closedAt?.toISOString() ?? null,
    createdByName,
  };
}

export async function orderCreatorName(
  userId: string | null,
): Promise<string | null> {
  return userId ? getUserDisplayName(userId) : null;
}

export function isOrderReadyToComplete(lines: OrderLine[]): boolean {
  const allocated = lines.reduce((sum, line) => sum + line.allocations.length, 0);
  const picked = lines.reduce((sum, line) => sum + line.picked.length, 0);
  return allocated > 0 && picked >= allocated;
}
