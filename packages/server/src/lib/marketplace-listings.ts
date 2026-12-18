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
import { UUID_PATTERN } from "./constants/validation";

export function hasMarketplaceListingsSql(listings: SQL): SQL {
  return sql`${listings} <> '{}'::jsonb`;
}

export function isListedOnMarketplaceSql(listings: SQL, marketplace: MarketplaceKey): SQL {
  return sql`(${hasMarketplaceListingsSql(listings)} AND jsonb_exists(${listings}, ${marketplace}::text))`;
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

export function marketplaceSentPriceSql(sentPrices: SQL, marketplace: MarketplaceKey): SQL {
  return sql`(${sentPrices} ->> ${marketplace}::text)::float8`;
}

export async function recordMarketplaceSentPrices(
  tx: Transaction,
  orgId: string,
  marketplace: MarketplaceKey,
  groups: { cardIds: string[]; price: number }[],
): Promise<MarkedMarketplaceListed> {
  const priceByCardId = new Map<string, number>();
  for (const group of groups) {
    for (const cardId of group.cardIds) {
      if (UUID_PATTERN.test(cardId)) priceByCardId.set(cardId, group.price);
    }
  }
  if (priceByCardId.size === 0) return { updated: 0, collectionGuids: [] };
  const sentPrices = JSON.stringify([...priceByCardId].map(([guid, price]) => ({ guid, price })));
  const updated = await tx
    .update(collectionCards)
    .set({
      marketplaceSentPrices: sql`(${collectionCards.marketplaceSentPrices} || jsonb_build_object(${marketplace}::text, sent.price))`,
    })
    .from(sql`jsonb_to_recordset(${sentPrices}::jsonb) AS sent(guid uuid, price float8)`)
    .where(and(eq(collectionCards.orgId, orgId), sql`${collectionCards.guid} = sent.guid`))
    .returning({ collectionId: collectionCards.collectionId });
  return { updated: updated.length, collectionGuids: await collectionGuidsOf(tx, orgId, updated) };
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
  return { updated: updated.length, collectionGuids: await collectionGuidsOf(tx, orgId, updated) };
}

async function collectionGuidsOf(tx: Transaction, orgId: string, rows: { collectionId: number }[]): Promise<string[]> {
  const collectionIds = [...new Set(rows.map((row) => row.collectionId))];
  if (collectionIds.length === 0) return [];
  const changedCollections = await tx
    .select({ guid: collections.guid })
    .from(collections)
    .where(and(eq(collections.orgId, orgId), inArray(collections.id, collectionIds)));
  return changedCollections.flatMap((collection) => (collection.guid ? [collection.guid] : []));
}

export async function unmarkCardsListedOnMarketplace(
  tx: Transaction,
  audit: AuditRecorder,
  orgId: string,
  cardIds: string[],
  marketplace: MarketplaceKey,
): Promise<MarkedMarketplaceListed> {
  if (cardIds.length === 0) return { updated: 0, collectionGuids: [] };
  const delistedCardsWhere = and(
    eq(collectionCards.orgId, orgId),
    sql`${collectionCards.guid} = ANY(${uuidArraySql(cardIds)})`,
  )!;
  const updated = await withCardAudit(tx, audit, { where: delistedCardsWhere }, () =>
    tx
      .update(collectionCards)
      .set({
        marketplaceListings: withoutMarketplaceListedSql(sql`${collectionCards.marketplaceListings}`, marketplace),
        readyToListAt: null,
      })
      .where(delistedCardsWhere)
      .returning({ collectionId: collectionCards.collectionId }),
  );
  return { updated: updated.length, collectionGuids: await collectionGuidsOf(tx, orgId, updated) };
}
