import {
  MARKETPLACES,
  cardMarketplaceListings,
  type CardMarketplaceListings,
  type MarketplaceKey,
} from "@magic-vault/shared";
import { sql, type SQL } from "drizzle-orm";

export function isListedOnMarketplaceSql(listings: SQL, marketplace: MarketplaceKey): SQL {
  return sql`jsonb_exists(${listings}, ${marketplace}::text)`;
}

export function marketplaceListedAtSql(listings: SQL, marketplace: MarketplaceKey): SQL {
  return sql`(${listings} ->> ${marketplace}::text)::timestamptz`;
}

export function withMarketplaceListedSql(listings: SQL, marketplace: MarketplaceKey, listedAt: Date): SQL {
  return sql`(${listings} || jsonb_build_object(${marketplace}::text, ${listedAt.toISOString()}::text))`;
}

export function withoutMarketplaceListedSql(listings: SQL, marketplace: MarketplaceKey): SQL {
  return sql`(${listings} - ${marketplace}::text)`;
}

export function marketplaceListedTagsSql(
  listings: SQL,
  tags: readonly string[],
  enabled: boolean,
  listedAt: Date,
): SQL | undefined {
  const changed = MARKETPLACES.filter((marketplace) => tags.includes(marketplace.listedTag));
  if (changed.length === 0) return undefined;
  return changed.reduce(
    (expression, marketplace) =>
      enabled
        ? withMarketplaceListedSql(expression, marketplace.key, listedAt)
        : withoutMarketplaceListedSql(expression, marketplace.key),
    listings,
  );
}

export function toCardMarketplaceListings(stored: unknown): CardMarketplaceListings | undefined {
  if (!stored || typeof stored !== "object") return undefined;
  const listings = cardMarketplaceListings(stored as CardMarketplaceListings);
  if (listings.length === 0) return undefined;
  return Object.fromEntries(listings.map(({ marketplace, listedAt }) => [marketplace.key, listedAt]));
}
