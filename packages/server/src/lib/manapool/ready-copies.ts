import { MANAPOOL_MARKETPLACE_KEY, PRICE_SOURCE_FIELDS } from "@magic-vault/shared";
import { sql, type SQL } from "drizzle-orm";
import type { Transaction } from "../../db";
import { loadAllCards } from "../../routes/collections/cards-query";
import { notHeldByCardReservationsSql } from "../card-reservation-sql";
import { loadCardSellPrices } from "../card-pricing";
import { MANAPOOL_GAME_KEY, MANAPOOL_LISTING_CURRENCY } from "../constants/manapool";
import type { ManapoolCopy, ManapoolReadyCopies } from "../interfaces/manapool";
import { inventoryCardSql } from "../inventory-sql";
import { isListedOnMarketplaceSql } from "../marketplace-listings";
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
      AND ${notHeldByCardReservationsSql(orgId, sql`cc.id`)}
      AND ${notHeldForPickingSql(orgId, sql`cc.guid`)}`;
}

export async function loadManapoolReadyCopies(
  tx: Transaction,
  orgId: string,
  scanIds: string[] | null,
): Promise<ManapoolReadyCopies> {
  const pricing = await loadOrgPricing(tx, orgId);
  if (PRICE_SOURCE_FIELDS[pricing.source].currency !== MANAPOOL_LISTING_CURRENCY) return { kind: "needsUsdPricing" };
  const result = await tx.execute(sql`
    SELECT cc.guid::text AS guid, c.id AS collection_id, c.lang AS collection_lang
    ${readyCopiesFromSql(orgId, scanIds)}
  `);
  const rows = result.rows as { guid: string; collection_id: number; collection_lang: string }[];
  const scanIdsByCollection = new Map<number, { lang: string; scanIds: string[] }>();
  for (const row of rows) {
    const entry = scanIdsByCollection.get(row.collection_id) ?? { lang: row.collection_lang, scanIds: [] };
    entry.scanIds.push(row.guid);
    scanIdsByCollection.set(row.collection_id, entry);
  }
  const copies: ManapoolCopy[] = [];
  for (const [collectionId, { lang, scanIds }] of scanIdsByCollection) {
    const cards = await loadAllCards(tx, { id: collectionId, gameKey: MANAPOOL_GAME_KEY, lang }, scanIds);
    const sellPrices = await loadCardSellPrices(
      tx,
      orgId,
      cards.map((card) => card.scanId),
      pricing,
    );
    for (const card of cards) {
      copies.push({ scanId: card.scanId, card, price: sellPrices.get(card.scanId) ?? null });
    }
  }
  const plan = planManapoolListings(copies);
  const notEligibleCount = scanIds ? new Set(scanIds).size - rows.length : 0;
  return {
    kind: "planned",
    plan:
      notEligibleCount > 0
        ? { ...plan, skipped: [{ reason: "notEligible", count: notEligibleCount }, ...plan.skipped] }
        : plan,
  };
}
