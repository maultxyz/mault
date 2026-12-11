import {
  MARKETPLACES,
  cardMarketplaceListings,
  type CardMarketplaceListings,
  type MarketplaceKey,
} from "@magic-vault/shared";
import { and, eq, inArray, sql, type SQL } from "drizzle-orm";
import type { Transaction } from "../db";
import { collectionCards, collections } from "../db/schema";
import { withCardAudit } from "./audit/card-changes";
import type { AuditRecorder } from "./interfaces/audit";
import type { MarkedMarketplaceListed } from "./interfaces/marketplace-listings";
import { uuidArraySql } from "./sql-arrays";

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

export async function markCardsListedOnMarketplace(
  tx: Transaction,
  audit: AuditRecorder,
  orgId: string,
  cardIds: string[],
  marketplace: MarketplaceKey,
  listedAt: Date,
): Promise<MarkedMarketplaceListed> {
  const listedCardsWhere = and(
    eq(collectionCards.orgId, orgId),
    sql`${collectionCards.guid} = ANY(${uuidArraySql(cardIds)})`,
  )!;
  const updated = await withCardAudit(tx, audit, { where: listedCardsWhere }, () =>
    tx
      .update(collectionCards)
      .set({
        marketplaceListings: withMarketplaceListedSql(sql`${collectionCards.marketplaceListings}`, marketplace, listedAt),
      })
      .where(listedCardsWhere)
      .returning({ collectionId: collectionCards.collectionId }),
  );
  const collectionIds = [...new Set(updated.map((row) => row.collectionId))];
  const changedCollections =
    collectionIds.length === 0
      ? []
      : await tx
          .select({ guid: collections.guid })
          .from(collections)
          .where(and(eq(collections.orgId, orgId), inArray(collections.id, collectionIds)));
  return {
    updated: updated.length,
    collectionGuids: changedCollections.flatMap((collection) => (collection.guid ? [collection.guid] : [])),
  };
}
