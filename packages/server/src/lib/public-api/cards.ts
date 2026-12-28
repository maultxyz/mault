import {
  cardPriceFor,
  isCardmarketCondition,
  toCardCondition,
  type ApiScannedCard,
  type PlayingCard,
} from "@magic-vault/shared";
import { sql, type SQL } from "drizzle-orm";
import type { Transaction } from "../../db";
import { cardPricesJoinSql, isInPricedLanguageSql } from "../card-price-sql";
import { allLanguagesPricesOf } from "../card-search/all-languages-prices";
import { ADAPTERS_BY_GAME_KEY } from "../card-search/resolve";
import { purchaseLinksForProduct } from "../card-search/purchase-links";
import { cardCatalogJoinSql } from "../card-catalog-sql";
import { CC_ALIAS_SQL_COLUMNS } from "../constants/card-prices";
import { CATALOG_CC_ALIAS_COLUMNS } from "../constants/saved-cards";
import { textArraySql } from "../sql-arrays";
import { GAME_KEYS_PREFERRING_PRIMARY_PRODUCT_ID } from "../tcgtracking/games";
import { acceptsCardmarketConditions } from "../condition-scale";
import type {
  PublicApiCardCursor,
  PublicApiCardFilters,
  PublicApiCardRow,
  PublicApiChangePage,
  PublicApiCursorPage,
  PublicApiLocationCardFilters,
  PublicApiLocationCursor,
  MarketplaceProducts,
} from "../interfaces/public-api";
import {
  encodeCursor,
  isoTimestampSql,
  loadNextSince,
  PublicApiInputError,
  sinceSql,
} from "./pagination";

async function selectCards(
  tx: Transaction,
  orgId: string,
  conditions: SQL[],
  orderBy: SQL,
  limit: number,
): Promise<PublicApiCardRow[]> {
  const where = sql.join(
    [sql`cc.org_id = ${orgId}`, ...conditions],
    sql` AND `,
  );
  const result = await tx.execute(sql`
    WITH page AS MATERIALIZED (
      SELECT cc.id
      FROM collection_cards cc
      JOIN collections col ON col.id = cc.collection_id AND col.is_deleted = false
      LEFT JOIN storage_locations sl ON sl.id = cc.location_id AND sl.is_deleted = false
      WHERE ${where}
      ORDER BY ${orderBy}
      LIMIT ${limit}
    )
    SELECT cc.id, cc.guid::text AS scan_id, cc.card_id, cc.is_foil, cc.foil_type, cc.stamp,
      cc.condition, cc.cardmarket_condition,
      ((cc.low_confidence_match OR cc.has_alternative_matches) AND NOT cc.is_corrected) AS needs_review,
      cc.is_reviewed,
      cc.card_name AS name, cc.card_set AS set_code,
      ${CATALOG_CC_ALIAS_COLUMNS.setName} AS set_name,
      cc.card_collector_number AS collector_number,
      ${CATALOG_CC_ALIAS_COLUMNS.rarity} AS rarity,
      COALESCE(
        CASE WHEN g.key = ANY(${textArraySql(GAME_KEYS_PREFERRING_PRIMARY_PRODUCT_ID)}) THEN ${CATALOG_CC_ALIAS_COLUMNS.data} ->> 'tcgplayer_id' END,
        ${CATALOG_CC_ALIAS_COLUMNS.data} ->> 'tcgtrackingProductId',
        cc.card ->> 'tcgplayerId',
        ${CATALOG_CC_ALIAS_COLUMNS.data} ->> 'tcgplayer_id',
        ${CATALOG_CC_ALIAS_COLUMNS.data} -> 'printing' ->> 'tcgplayer_product_id',
        cc.card -> 'raw' ->> 'tcgplayer_id',
        cc.card -> 'raw' -> 'printing' ->> 'tcgplayer_product_id'
      ) AS tcgplayer_product_id,
      (
        SELECT pairing
        FROM jsonb_array_elements(COALESCE(${CATALOG_CC_ALIAS_COLUMNS.data} -> 'tcgtrackingTokenPairings', '[]'::jsonb)) AS pairing
        WHERE pairing ->> 'back' = cc.stamp
        LIMIT 1
      ) AS token_pairing,
      ${isInPricedLanguageSql("cp", CC_ALIAS_SQL_COLUMNS)} AS is_in_priced_language,
      cp.price AS price_usd,
      cp.price_foil AS price_usd_foil,
      cp.price_eur AS price_eur,
      cp.price_eur_foil AS price_eur_foil,
      cp.details AS stored_price_details,
      jsonb_build_object(
        'cardmarketPrice', cc.card -> 'cardmarketPrice',
        'cardmarketPriceFoil', cc.card -> 'cardmarketPriceFoil',
        'cardKingdomPrice', cc.card -> 'cardKingdomPrice',
        'cardKingdomPriceFoil', cc.card -> 'cardKingdomPriceFoil'
      ) AS saved_price_details,
      col.guid::text AS collection_guid, col.name AS collection_name,
      COALESCE(cc.language, cc.card_lang, col.lang) AS lang,
      g.key AS game,
      sl.guid::text AS location_guid, sl.name AS location_name,
      CASE WHEN sl.id IS NOT NULL THEN cc.location_position END AS location_position,
      ${isoTimestampSql(sql`cc.scanned_at`)} AS scanned_at,
      ${isoTimestampSql(sql`cc.created_at`)} AS created_at,
      ${isoTimestampSql(sql`cc.updated_at`)} AS updated_at,
      cc.updated_at::text AS cursor_ts
    FROM page
    JOIN collection_cards cc ON cc.id = page.id
    JOIN collections col ON col.id = cc.collection_id
    LEFT JOIN games g ON g.id = col.game_id
    ${cardCatalogJoinSql({ gameKey: sql`g.key`, lang: sql`col.lang` }, CC_ALIAS_SQL_COLUMNS)}
    ${cardPricesJoinSql("cp", { gameKey: sql`g.key`, lang: sql`col.lang` }, CC_ALIAS_SQL_COLUMNS)}
    LEFT JOIN storage_locations sl ON sl.id = cc.location_id AND sl.is_deleted = false
    ORDER BY ${orderBy}
  `);
  return result.rows as unknown as PublicApiCardRow[];
}

function toProductId(value: string | null): number | null {
  if (!value || !/^\d+$/.test(value)) return null;
  const id = Number(value);
  return Number.isSafeInteger(id) && id > 0 ? id : null;
}

function toNumberOrNull(value: number | string | null): number | null {
  return value === null ? null : Number(value);
}

function formatPrice(value: number | string | null | undefined): string | null {
  if (value == null) return null;
  const price = Number(value);
  return Number.isFinite(price) ? price.toFixed(2) : null;
}

function marketplaceProducts(row: PublicApiCardRow): MarketplaceProducts {
  const details = {
    ...row.saved_price_details,
    ...row.stored_price_details,
  };
  const cardKingdom = row.is_foil ? details.cardKingdomPriceFoil : details.cardKingdomPrice;
  const cardmarketProductId = row.token_pairing
    ? row.token_pairing.cardmarketId
    : (details.cardmarketPrice?.productId ?? details.cardmarketPriceFoil?.productId);
  return {
    cardmarketProductId: toProductId(
      cardmarketProductId != null ? String(cardmarketProductId) : null,
    ),
    cardkingdomProductId: toProductId(
      cardKingdom?.productId != null ? String(cardKingdom.productId) : null,
    ),
    cardKingdomUrl: cardKingdom?.url ?? null,
  };
}

function copyPrices(row: PublicApiCardRow): ApiScannedCard["prices"] {
  const storedCard = {
    ...row.stored_price_details,
    price: toNumberOrNull(row.price_usd),
    priceFoil: toNumberOrNull(row.price_usd_foil),
    priceEur: toNumberOrNull(row.price_eur),
    priceEurFoil: toNumberOrNull(row.price_eur_foil),
  };
  const card: Partial<PlayingCard> =
    row.is_in_priced_language === false ? allLanguagesPricesOf(storedCard) : storedCard;
  const finish = { isFoil: row.is_foil === true, foilType: row.foil_type, stamp: row.stamp };
  const usd = cardPriceFor(card, finish, "tcgplayer");
  const eur = cardPriceFor(card, finish, "cardmarket");
  return {
    usd: formatPrice(finish.isFoil ? card.price : usd),
    usd_foil: formatPrice(finish.isFoil ? usd : card.priceFoil),
    eur: formatPrice(finish.isFoil ? card.priceEur : eur),
    eur_foil: formatPrice(finish.isFoil ? eur : card.priceEurFoil),
  };
}

function toApiPurchaseUris(
  row: PublicApiCardRow,
  tcgplayerProductId: number | null,
  cardKingdomUrl: string | null,
): ApiScannedCard["purchase_uris"] {
  const adapter = row.game ? ADAPTERS_BY_GAME_KEY[row.game] : undefined;
  const links = adapter
    ? purchaseLinksForProduct(adapter, {
        name: row.name,
        tcgplayerProductId,
        cardKingdomUrl,
      })
    : {};
  return {
    tcgplayer: links.tcgplayer ?? null,
    cardmarket: links.cardmarket ?? null,
    cardkingdom: links.cardkingdom ?? null,
  };
}

export function toApiScannedCard(row: PublicApiCardRow, orgId: string): ApiScannedCard {
  const tcgplayerProductId =
    row.token_pairing?.productId ?? toProductId(row.tcgplayer_product_id);
  const products = marketplaceProducts(row);
  return {
    object: "scanned_card",
    id: row.scan_id,
    card_id: row.card_id,
    name: row.name,
    set: row.set_code,
    set_name: row.set_name,
    collector_number: row.collector_number,
    rarity: row.rarity,
    tcgplayer_product_id: tcgplayerProductId,
    cardmarket_product_id: products.cardmarketProductId,
    cardkingdom_product_id: products.cardkingdomProductId,
    lang: row.lang,
    game: row.game,
    finish: row.is_foil ? "foil" : "nonfoil",
    foil_type: row.is_foil ? row.foil_type : null,
    stamp: row.stamp,
    condition: toCardCondition(row.condition),
    ...(isCardmarketCondition(row.cardmarket_condition) &&
      acceptsCardmarketConditions({ orgId, isStaff: false }) && { cardmarket_condition: row.cardmarket_condition }),
    prices: copyPrices(row),
    purchase_uris: toApiPurchaseUris(
      row,
      tcgplayerProductId,
      products.cardKingdomUrl,
    ),
    location:
      row.location_guid && row.location_name
        ? {
            object: "location",
            id: row.location_guid,
            name: row.location_name,
            position: row.location_position ?? 0,
          }
        : null,
    collection: {
      object: "collection",
      id: row.collection_guid,
      name: row.collection_name,
    },
    needs_review: row.needs_review,
    is_reviewed: row.is_reviewed,
    scanned_at: row.scanned_at,
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
}

function escapeLike(value: string): string {
  return value.replace(/[\\%_]/g, (char) => `\\${char}`);
}

function filterConditions(filters: PublicApiCardFilters): SQL[] {
  const conditions: SQL[] = [];
  if (filters.since) {
    conditions.push(sql`cc.updated_at > ${sinceSql(filters.since)}`);
  }
  if (filters.collectionGuid) {
    conditions.push(sql`col.guid = ${filters.collectionGuid}::uuid`);
  }
  if (filters.inStorage !== null) {
    conditions.push(
      filters.inStorage ? sql`sl.id IS NOT NULL` : sql`sl.id IS NULL`,
    );
  }
  if (filters.cardIds) {
    conditions.push(
      sql`cc.card_id IN (${sql.join(
        filters.cardIds.map((id) => sql`${id}`),
        sql`, `,
      )})`,
    );
  }
  if (filters.name) {
    conditions.push(
      sql`cc.card_name ILIKE ${`%${escapeLike(filters.name)}%`}`,
    );
  }
  if (filters.set) {
    conditions.push(sql`lower(cc.card_set) = lower(${filters.set})`);
  }
  if (filters.collectorNumber) {
    conditions.push(
      sql`ltrim(lower(cc.card_collector_number), '0') = ltrim(lower(${filters.collectorNumber}), '0')`,
    );
  }
  if (filters.foil !== null) {
    conditions.push(sql`cc.is_foil = ${filters.foil}`);
  }
  return conditions;
}

export async function loadPublicApiCards(
  tx: Transaction,
  orgId: string,
  filters: PublicApiCardFilters,
): Promise<PublicApiChangePage<ApiScannedCard>> {
  const byChange = filters.since !== null;
  const conditions = filterConditions(filters);
  if (filters.cursor) {
    if (byChange) {
      if (!filters.cursor.t) {
        throw new PublicApiInputError("cursor is invalid.");
      }
      conditions.push(
        sql`(cc.updated_at, cc.id) > (${filters.cursor.t}::timestamp, ${filters.cursor.i}::int)`,
      );
    } else {
      conditions.push(sql`cc.id > ${filters.cursor.i}::int`);
    }
  }
  const nextSince = await loadNextSince(tx);
  const rows = await selectCards(
    tx,
    orgId,
    conditions,
    byChange ? sql`cc.updated_at, cc.id` : sql`cc.id`,
    filters.limit + 1,
  );
  const page = rows.slice(0, filters.limit);
  const last = page[page.length - 1];
  const nextCursor: PublicApiCardCursor | null =
    rows.length > filters.limit && last
      ? byChange
        ? { t: last.cursor_ts, i: last.id }
        : { i: last.id }
      : null;
  return {
    items: page.map((row) => toApiScannedCard(row, orgId)),
    nextCursor: nextCursor ? encodeCursor(nextCursor) : null,
    nextSince,
  };
}

export async function loadPublicApiCard(
  tx: Transaction,
  orgId: string,
  scanId: string,
): Promise<ApiScannedCard | null> {
  const [row] = await selectCards(
    tx,
    orgId,
    [sql`cc.guid = ${scanId}::uuid`],
    sql`cc.id`,
    1,
  );
  return row ? toApiScannedCard(row, orgId) : null;
}

export async function loadPublicApiLocationCards(
  tx: Transaction,
  orgId: string,
  locationGuid: string,
  filters: PublicApiLocationCardFilters,
): Promise<PublicApiCursorPage<ApiScannedCard> | null> {
  const location = await tx.execute(sql`
    SELECT id FROM storage_locations
    WHERE guid = ${locationGuid}::uuid AND org_id = ${orgId} AND is_deleted = false
  `);
  const locationId = (location.rows[0] as { id: number } | undefined)?.id;
  if (locationId === undefined) return null;
  const position = sql`COALESCE(cc.location_position, 0)`;
  const conditions: SQL[] = [sql`cc.location_id = ${locationId}`];
  if (filters.cursor) {
    conditions.push(
      sql`(${position}, cc.id) > (${filters.cursor.p}::int, ${filters.cursor.i}::int)`,
    );
  }
  const rows = await selectCards(
    tx,
    orgId,
    conditions,
    sql`${position}, cc.id`,
    filters.limit + 1,
  );
  const page = rows.slice(0, filters.limit);
  const last = page[page.length - 1];
  const nextCursor: PublicApiLocationCursor | null =
    rows.length > filters.limit && last
      ? { p: last.location_position ?? 0, i: last.id }
      : null;
  return {
    items: page.map((row) => toApiScannedCard(row, orgId)),
    nextCursor: nextCursor ? encodeCursor(nextCursor) : null,
  };
}

export async function loadPublicApiCardsByScanIds(
  tx: Transaction,
  orgId: string,
  scanIds: string[],
): Promise<ApiScannedCard[]> {
  if (scanIds.length === 0) return [];
  const rows = await selectCards(
    tx,
    orgId,
    [
      sql`cc.guid IN (${sql.join(
        scanIds.map((id) => sql`${id}::uuid`),
        sql`, `,
      )})`,
    ],
    sql`COALESCE(cc.location_position, 0), cc.id`,
    scanIds.length,
  );
  return rows.map((row) => toApiScannedCard(row, orgId));
}
