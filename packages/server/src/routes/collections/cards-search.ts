import { Hono } from "hono";
import { sql } from "drizzle-orm";
import {
  normalizeOwnedCardSearchQuery,
  ownedCardSearchLimit,
  ownedCardSearchGameKey,
  ownedCardSearchOffset,
  OWNED_CARD_SEARCH_COLLECTION_PARAM,
  OWNED_CARD_SEARCH_GAME_PARAM,
  OWNED_CARD_SEARCH_LIMIT_PARAM,
  OWNED_CARD_SEARCH_OFFSET_PARAM,
  type OwnedCardSearchResult,
} from "@magic-vault/shared";
import { authQuery } from "../../db";
import { cardCatalogJoinSql } from "../../lib/card-catalog-sql";
import { languagesOfGame } from "../../lib/card-match-index";
import { CC_ALIAS_SQL_COLUMNS } from "../../lib/constants/card-prices";
import {
  OWNED_CARD_SEARCH_CACHE_MAX_ENTRIES,
  OWNED_CARD_SEARCH_CACHE_TTL_MS,
} from "../../lib/constants/collection-read-caches";
import { ENGLISH_CARD_LANG } from "../../lib/constants/english-card-name-search";
import { INVENTORY_CARD_FILTER } from "../../lib/constants/storage-locations";
import { UUID_PATTERN } from "../../lib/constants/validation";
import { createOrgReadCache } from "../../lib/org-read-cache";
import { pgTextArray } from "../../lib/sql-arrays";
import { containsLikePattern } from "../../lib/sql-like";
import { matchesEnglishCardNameSql } from "../../lib/english-card-name-search";
import { requireAuth, requireOrg, type AppEnv } from "../../middleware/auth";
import type { OwnedCardSearchRow } from "../../lib/interfaces/owned-card-search";

const ownedCardSearchCache = createOrgReadCache<OwnedCardSearchResult[]>(
  "org.ownedCardSearch",
  OWNED_CARD_SEARCH_CACHE_TTL_MS,
  OWNED_CARD_SEARCH_CACHE_MAX_ENTRIES,
);

export const searchOwnedCardsRoute = new Hono<AppEnv>().get(
  "/cards/search",
  requireAuth,
  requireOrg,
  async (c) => {
    const orgId = c.get("orgId");
    const query = normalizeOwnedCardSearchQuery(c.req.query("q"));
    const requestedCollectionGuid = c.req.query(OWNED_CARD_SEARCH_COLLECTION_PARAM)?.trim() ?? "";
    const collectionGuid = UUID_PATTERN.test(requestedCollectionGuid) ? requestedCollectionGuid : null;
    if (!query && !collectionGuid) return c.json({ success: true, data: [] as OwnedCardSearchResult[] });
    const limit = ownedCardSearchLimit(c.req.query(OWNED_CARD_SEARCH_LIMIT_PARAM));
    const offset = ownedCardSearchOffset(c.req.query(OWNED_CARD_SEARCH_OFFSET_PARAM));
    const gameKey = ownedCardSearchGameKey(c.req.query(OWNED_CARD_SEARCH_GAME_PARAM));
    const data = await ownedCardSearchCache.get(
      orgId,
      JSON.stringify([query, limit, offset, gameKey, collectionGuid]),
      async () => {
        const cardLang = sql`COALESCE(cc.card_lang, col.lang)`;
        const nonEnglishLanguages = gameKey
          ? (await languagesOfGame(gameKey)).filter((language) => language !== ENGLISH_CARD_LANG)
          : null;
        const englishNameSubquery =
          query && nonEnglishLanguages?.length !== 0
            ? matchesEnglishCardNameSql(
                {
                  gameKey: sql`g.key`,
                  lang: cardLang,
                  setCode: sql`cc.card_set`,
                  collectorNumber: sql`cc.card_collector_number`,
                },
                query,
              )
            : undefined;
        const englishNameMatch =
          englishNameSubquery && nonEnglishLanguages
            ? sql`${cardLang} = ANY(${pgTextArray(nonEnglishLanguages)}::text[]) AND ${englishNameSubquery}`
            : englishNameSubquery;
        const nameMatch = sql`lower(cc.card_name) LIKE ${containsLikePattern(query)}`;
        const ownedCardsFrom = sql`
          FROM collection_cards cc
          JOIN collections col ON col.id = cc.collection_id AND col.is_deleted = false
          LEFT JOIN games g ON g.id = col.game_id
          LEFT JOIN intake_lots il ON il.id = cc.intake_lot_id`;
        const ownedCardsFilter = sql`cc.org_id = ${orgId}
          AND ${INVENTORY_CARD_FILTER}
          ${gameKey ? sql`AND g.key = ${gameKey}` : sql``}
          ${collectionGuid ? sql`AND col.guid = ${collectionGuid}` : sql``}`;
        const searchMatch = !query
          ? sql``
          : englishNameMatch
            ? sql`AND cc.id IN (
                SELECT cc.id ${ownedCardsFrom} WHERE ${ownedCardsFilter} AND ${nameMatch}
                UNION ALL
                SELECT cc.id ${ownedCardsFrom} WHERE ${ownedCardsFilter} AND ${englishNameMatch}
              )`
            : sql`AND ${nameMatch}`;
        const rows = await authQuery(c.get("jwtClaims"), async (tx) => {
          const result = await tx.execute(sql`
            SELECT
              cc.guid::text AS scan_id,
              col.guid::text AS collection_guid,
              col.name AS collection_name,
              cc.card_name,
              cc.card_set AS set_code,
              COALESCE(cat.set_name, cc.card_set_name) AS set_name,
              cc.card_collector_number AS collector_number,
              COALESCE(cat.image_small, cc.card_image_small) AS image_url,
              cc.is_foil,
              sl.guid::text AS location_guid,
              sl.name AS location_name,
              CASE WHEN sl.id IS NULL THEN NULL ELSE cc.location_position END AS location_position,
              sl.batch_size AS location_batch_size,
              CASE WHEN cc.location_id IS NULL AND cc.bin_emptied_at IS NULL THEN cc.bin_number END AS bin_number
            ${ownedCardsFrom}
            LEFT JOIN storage_locations sl ON sl.id = cc.location_id AND sl.is_deleted = false
            ${cardCatalogJoinSql({ gameKey: sql`g.key`, lang: sql`col.lang` }, CC_ALIAS_SQL_COLUMNS)}
            WHERE ${ownedCardsFilter}
              ${searchMatch}
            ORDER BY
              CASE WHEN starts_with(lower(cc.card_name), ${query}) THEN 0 ELSE 1 END,
              cc.card_name,
              col.name,
              cc.scanned_at DESC,
              cc.id
            OFFSET ${offset}
            LIMIT ${limit}
          `);
          return result.rows as unknown as OwnedCardSearchRow[];
        });
        return rows.map((row) => ({
          scanId: row.scan_id,
          collectionGuid: row.collection_guid,
          collectionName: row.collection_name,
          cardName: row.card_name ?? "",
          setCode: row.set_code,
          setName: row.set_name,
          collectorNumber: row.collector_number,
          imageUrl: row.image_url,
          isFoil: row.is_foil,
          locationGuid: row.location_guid,
          locationName: row.location_name,
          locationPosition: row.location_position,
          locationBatchSize: row.location_batch_size,
          binNumber: row.bin_number,
        }));
      },
    );
    return c.json({ success: true, data });
  },
);
