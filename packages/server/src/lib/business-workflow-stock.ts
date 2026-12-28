import {
  BUSINESS_AGING_STOCK_DAYS,
  MARKETPLACE_KEYS,
  MARKETPLACE_RECENTLY_LISTED_WINDOW_HOURS,
} from "@magic-vault/shared";
import { sql } from "drizzle-orm";
import type { Transaction } from "../db";
import type { BusinessInventoryOverview } from "./interfaces/business-overview";
import { businessCardSql, inventoryCardSql } from "./inventory-sql";
import { isListedOnMarketplaceSql, marketplaceListedAtSql } from "./marketplace-listings";

export async function loadInventoryOverview(tx: Transaction, orgId: string): Promise<BusinessInventoryOverview> {
  const listings = sql`cc.marketplace_listings`;
  const marketplaceCounts = MARKETPLACE_KEYS.map(
    (marketplace, index) => sql`
      count(*) FILTER (WHERE ${isListedOnMarketplaceSql(listings, marketplace)})::int AS ${sql.raw(`listed_${index}`)},
      count(*) FILTER (
        WHERE ${isListedOnMarketplaceSql(listings, marketplace)}
          AND ${marketplaceListedAtSql(listings, marketplace)}
            > now() - make_interval(hours => ${MARKETPLACE_RECENTLY_LISTED_WINDOW_HOURS}::int)
      )::int AS ${sql.raw(`recently_listed_${index}`)}`,
  );
  const result = await tx.execute(sql`
    SELECT
      c.guid::text AS guid,
      c.name AS name,
      count(*) FILTER (WHERE cc.marketplace_listings = '{}'::jsonb AND cc.ready_to_list_at IS NOT NULL)::int AS ready,
      count(*) FILTER (WHERE cc.marketplace_listings = '{}'::jsonb AND cc.ready_to_list_at IS NULL)::int AS not_ready,
      count(*) FILTER (WHERE cc.marketplace_listings <> '{}'::jsonb)::int AS listed,
      count(*) FILTER (
        WHERE LEAST(cc.acquired_at, cc.scanned_at)
          < (now() AT TIME ZONE 'UTC') - make_interval(days => ${BUSINESS_AGING_STOCK_DAYS}::int)
      )::int AS aging,
      ${sql.join(marketplaceCounts, sql`, `)}
    FROM collection_cards cc
    LEFT JOIN collections c ON c.id = cc.collection_id AND c.is_deleted = false
    WHERE cc.org_id = ${orgId}
      AND ${inventoryCardSql(sql`cc.intake_lot_id`)}
      AND ${businessCardSql(sql`cc.collection_id`, sql`cc.location_id`)}
    GROUP BY c.id, c.guid, c.name
    ORDER BY c.name
  `);
  const rows = result.rows as Record<string, string | number | null>[];
  const liveCollectionRows = rows.filter((row) => row.guid !== null);
  const collectionRows = liveCollectionRows.map((row) => ({
    guid: String(row.guid),
    name: String(row.name),
    readyCardCount: Number(row.ready),
    notReadyCardCount: Number(row.not_ready),
    listedCardCount: Number(row.listed),
  }));
  const sumOf = (column: string) => rows.reduce((total, row) => total + Number(row[column] ?? 0), 0);
  return {
    marketplaces: {
      marketplaceListings: MARKETPLACE_KEYS.map((marketplace, index) => ({
        marketplace,
        listedCardCount: sumOf(`listed_${index}`),
        recentlyListedCardCount: sumOf(`recently_listed_${index}`),
      })),
      listingReadiness: {
        readyCardCount: collectionRows.reduce((total, row) => total + row.readyCardCount, 0),
        notReadyCardCount: collectionRows.reduce((total, row) => total + row.notReadyCardCount, 0),
        collections: collectionRows,
      },
    },
    stock: {
      stockCardCount: collectionRows.reduce(
        (total, row) => total + row.readyCardCount + row.notReadyCardCount + row.listedCardCount,
        0,
      ),
      agingCardCount: liveCollectionRows.reduce((total, row) => total + Number(row.aging), 0),
    },
  };
}
