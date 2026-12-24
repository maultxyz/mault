import { MANAPOOL_MARKETPLACE_KEY, PRICE_SOURCE_FIELDS, type ScannedCard } from "@magic-vault/shared";
import { sql, type SQL } from "drizzle-orm";
import type { Transaction } from "../../db";
import { loadAllCards } from "../../routes/collections/cards-query";
import { notHeldByCardReservationsSql } from "../card-reservation-sql";
import { MANAPOOL_GAME_KEY, MANAPOOL_LISTING_CURRENCY } from "../constants/manapool";
import type { ManapoolCopy, ManapoolListedCopies, ManapoolReadyCopies } from "../interfaces/manapool";
import { businessCardSql, inventoryCardSql } from "../inventory-sql";
import { isListedOnMarketplaceSql, marketplaceSentPriceSql } from "../marketplace-listings";
import { loadMarketplaceSellPrices } from "../marketplace-pricing";
import { notHeldForPickingSql } from "../order-reservations";
import { uuidArraySql } from "../sql-arrays";
import { loadOrgPricing } from "../price-source";
import { planManapoolListings } from "./listings";

function readyCopiesFromSql(orgId: string, scanIds: string[] | null): SQL {
  return sql`
    FROM collection_cards cc
    JOIN collections c ON c.id = cc.collection_id AND c.org_id = ${orgId} AND c.is_deleted = false
    JOIN games g ON g.id = c.game_id AND g.key = ${MANAPOOL_GAME_KEY}
    WHERE cc.org_id = ${orgId}
      AND ${scanIds ? sql`cc.guid = ANY(${uuidArraySql(scanIds)})` : sql`cc.ready_to_list_at IS NOT NULL`}
      AND NOT ${isListedOnMarketplaceSql(sql`cc.marketplace_listings`, MANAPOOL_MARKETPLACE_KEY)}
      AND ${inventoryCardSql(sql`cc.intake_lot_id`)}
      AND ${businessCardSql(sql`cc.collection_id`, sql`cc.location_id`)}
      AND ${notHeldByCardReservationsSql(orgId, sql`cc.id`)}
      AND ${notHeldForPickingSql(orgId, sql`cc.guid`)}`;
}

function listedCopiesFromSql(orgId: string, scanIds: string[] | null): SQL {
  return sql`
    FROM collection_cards cc
    JOIN collections c ON c.id = cc.collection_id AND c.org_id = ${orgId} AND c.is_deleted = false
    JOIN games g ON g.id = c.game_id AND g.key = ${MANAPOOL_GAME_KEY}
    WHERE cc.org_id = ${orgId}
      AND ${scanIds ? sql`cc.guid = ANY(${uuidArraySql(scanIds)})` : sql`TRUE`}
      AND ${isListedOnMarketplaceSql(sql`cc.marketplace_listings`, MANAPOOL_MARKETPLACE_KEY)}
      AND ${notHeldForPickingSql(orgId, sql`cc.guid`)}`;
}

async function loadCopyCards(tx: Transaction, fromSql: SQL): Promise<ScannedCard[]> {
  const result = await tx.execute(sql`
    SELECT cc.guid::text AS guid, c.id AS collection_id, c.lang AS collection_lang
    ${fromSql}
  `);
  const rows = result.rows as { guid: string; collection_id: number; collection_lang: string }[];
  const scanIdsByCollection = new Map<number, { lang: string; scanIds: string[] }>();
  for (const row of rows) {
    const entry = scanIdsByCollection.get(row.collection_id) ?? { lang: row.collection_lang, scanIds: [] };
    entry.scanIds.push(row.guid);
    scanIdsByCollection.set(row.collection_id, entry);
  }
  const cards: ScannedCard[] = [];
  for (const [collectionId, { lang, scanIds }] of scanIdsByCollection) {
    cards.push(
      ...(await loadAllCards(tx, { id: collectionId, gameKey: MANAPOOL_GAME_KEY, lang }, scanIds, {
        includesAlternativeMatches: false,
      })),
    );
  }
  return cards;
}

export function loadManapoolListedCards(
  tx: Transaction,
  orgId: string,
  scanIds: string[] | null = null,
): Promise<ScannedCard[]> {
  return loadCopyCards(tx, listedCopiesFromSql(orgId, scanIds));
}

export async function loadManapoolReadyCopies(
  tx: Transaction,
  orgId: string,
  scanIds: string[] | null,
): Promise<ManapoolReadyCopies> {
  const pricing = await loadOrgPricing(tx, orgId);
  if (PRICE_SOURCE_FIELDS[pricing.source].currency !== MANAPOOL_LISTING_CURRENCY) return { kind: "needsUsdPricing" };
  const cards = await loadCopyCards(tx, readyCopiesFromSql(orgId, scanIds));
  const sellPrices = await loadMarketplaceSellPrices(
    tx,
    orgId,
    MANAPOOL_MARKETPLACE_KEY,
    cards.map((card) => card.scanId),
    pricing,
  );
  const copies: ManapoolCopy[] = cards.map((card) => ({
    scanId: card.scanId,
    card,
    price: sellPrices.get(card.scanId) ?? null,
  }));
  const plan = planManapoolListings(copies);
  const notEligibleCount = scanIds ? new Set(scanIds).size - cards.length : 0;
  return {
    kind: "planned",
    plan:
      notEligibleCount > 0
        ? { ...plan, skipped: [{ reason: "notEligible", count: notEligibleCount }, ...plan.skipped] }
        : plan,
  };
}

export async function loadManapoolListedCopies(tx: Transaction, orgId: string): Promise<ManapoolListedCopies> {
  const pricing = await loadOrgPricing(tx, orgId);
  if (PRICE_SOURCE_FIELDS[pricing.source].currency !== MANAPOOL_LISTING_CURRENCY) return { kind: "needsUsdPricing" };
  const cards = await loadManapoolListedCards(tx, orgId);
  const scanIds = cards.map((card) => card.scanId);
  const sellPrices = await loadMarketplaceSellPrices(tx, orgId, MANAPOOL_MARKETPLACE_KEY, scanIds, pricing);
  const plan = planManapoolListings(
    cards.map((card) => ({ scanId: card.scanId, card, price: sellPrices.get(card.scanId) ?? null })),
  );
  const sentPrices = new Map<string, number | null>();
  if (scanIds.length > 0) {
    const result = await tx.execute(sql`
      SELECT guid::text AS guid,
        ${marketplaceSentPriceSql(sql`marketplace_sent_prices`, MANAPOOL_MARKETPLACE_KEY)} AS sent_price
      FROM collection_cards
      WHERE org_id = ${orgId} AND guid = ANY(${uuidArraySql(scanIds)})
    `);
    for (const row of result.rows as { guid: string; sent_price: number | null }[]) {
      sentPrices.set(row.guid, row.sent_price == null ? null : Number(row.sent_price));
    }
  }
  return { kind: "ready", listings: plan.listings, sentPrices };
}
