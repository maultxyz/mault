import {
  MARKETPLACE_STOCK_REMOVAL_REASONS,
  marketplaceSellerListingUrl,
  type CardCondition,
  type MarketplaceKey,
  type MarketplaceStockRemoval,
  type MarketplaceStockRemovalReason,
  type PlayingCardWithDistance,
} from "@magic-vault/shared";
import { and, asc, eq, sql } from "drizzle-orm";
import type { Transaction } from "../../db";
import { marketplaceStockRemovals } from "../../db/schema";
import type { AuditRecorder } from "../interfaces/audit";
import { UUID_TEXT_PATTERN } from "../constants/marketplace-sync";
import type { HeldListedCopyRow, StockRemovalCopy } from "../interfaces/marketplace-sync";
import { hasMarketplaceListingsSql, unmarkCardsListedOnMarketplace } from "../marketplace-listings";
import { heldForPickingScanIdsSql } from "../order-reservations";
import { hydrateSavedCards } from "../saved-cards";
import { textArraySql, uuidArraySql } from "../sql-arrays";

function toReason(value: string): MarketplaceStockRemovalReason {
  return MARKETPLACE_STOCK_REMOVAL_REASONS.find((reason) => reason === value) ?? "removed";
}

async function queueHeldCopies(
  tx: Transaction,
  orgId: string,
  marketplace: MarketplaceKey,
  scanIds: string[],
): Promise<void> {
  if (scanIds.length === 0) return;
  await tx.execute(sql`
    INSERT INTO marketplace_stock_removals (
      org_id, marketplace, collection_card_guid, game_key, collection_lang,
      card, condition, is_foil, foil_type, stamp, language, reason
    )
    SELECT cc.org_id, ${marketplace}, cc.guid, g.key, c.lang,
      cc.card, cc.condition, cc.is_foil, cc.foil_type, cc.stamp, cc.language, 'held'
    FROM collection_cards cc
    JOIN collections c ON c.id = cc.collection_id
    JOIN games g ON g.id = c.game_id
    WHERE cc.org_id = ${orgId}
      AND cc.guid = ANY(${uuidArraySql(scanIds)})
  `);
}

export async function queueHeldListedCopies(
  tx: Transaction,
  audit: AuditRecorder,
  orgId: string,
  marketplaces: MarketplaceKey[],
): Promise<string[]> {
  if (marketplaces.length === 0) return [];
  const result = await tx.execute(sql`
    WITH held_guids AS (
      SELECT held::uuid AS guid
      FROM unnest(${heldForPickingScanIdsSql(orgId)}) AS held
      WHERE held ~* ${UUID_TEXT_PATTERN}
    )
    SELECT cc.guid::text AS guid, cc.marketplace_listings AS listings, sold.sales_channel AS sold_on
    FROM collection_cards cc
    LEFT JOIN LATERAL (
      SELECT fo.sales_channel
      FROM fulfilment_orders fo
      CROSS JOIN LATERAL jsonb_array_elements(fo.lines) AS order_line
      WHERE fo.org_id = ${orgId}
        AND fo.status = 'open'
        AND fo.is_deleted = false
        AND jsonb_exists(order_line -> 'allocations', cc.guid::text)
      LIMIT 1
    ) sold ON true
    WHERE cc.org_id = ${orgId}
      AND ${hasMarketplaceListingsSql(sql`cc.marketplace_listings`)}
      AND jsonb_exists_any(cc.marketplace_listings, ${textArraySql(marketplaces)})
      AND (
        cc.guid = ANY(ARRAY(SELECT guid FROM held_guids))
        OR cc.id = ANY(ARRAY(
          SELECT cr.collection_card_id
          FROM card_reservations cr
          WHERE cr.org_id = ${orgId}
            AND cr.status IN ('waiting', 'ready')
        ))
      )
  `);
  const rows = result.rows as unknown as HeldListedCopyRow[];
  const collectionGuids = new Set<string>();
  for (const marketplace of marketplaces) {
    const listed = rows.filter((row) => row.listings?.[marketplace]);
    if (listed.length === 0) continue;
    await queueHeldCopies(
      tx,
      orgId,
      marketplace,
      listed.filter((row) => row.sold_on !== marketplace).map((row) => row.guid),
    );
    const unmarked = await unmarkCardsListedOnMarketplace(
      tx,
      audit,
      orgId,
      listed.map((row) => row.guid),
      marketplace,
    );
    for (const guid of unmarked.collectionGuids) collectionGuids.add(guid);
  }
  return [...collectionGuids];
}

export async function loadStockRemovalCopies(
  tx: Transaction,
  orgId: string,
  marketplace: MarketplaceKey,
  limit: number,
): Promise<StockRemovalCopy[]> {
  const rows = await tx
    .select({
      guid: marketplaceStockRemovals.guid,
      gameKey: marketplaceStockRemovals.gameKey,
      collectionLang: marketplaceStockRemovals.collectionLang,
      card: marketplaceStockRemovals.card,
      condition: marketplaceStockRemovals.condition,
      isFoil: marketplaceStockRemovals.isFoil,
      foilType: marketplaceStockRemovals.foilType,
      stamp: marketplaceStockRemovals.stamp,
      language: marketplaceStockRemovals.language,
      reason: marketplaceStockRemovals.reason,
      createdAt: marketplaceStockRemovals.createdAt,
    })
    .from(marketplaceStockRemovals)
    .where(and(eq(marketplaceStockRemovals.orgId, orgId), eq(marketplaceStockRemovals.marketplace, marketplace)))
    .orderBy(asc(marketplaceStockRemovals.createdAt), asc(marketplaceStockRemovals.id))
    .limit(limit);
  const cards = await hydrateSavedCards(
    rows.map((row) => ({ gameKey: row.gameKey, lang: row.collectionLang, card: row.card as PlayingCardWithDistance })),
    { includeRaw: false },
  );
  return rows.map((row, index) => ({
    removalId: row.guid,
    gameKey: row.gameKey,
    reason: toReason(row.reason),
    queuedAt: row.createdAt.toISOString(),
    copy: {
      scanId: row.guid,
      card: cards[index],
      condition: row.condition as CardCondition,
      isFoil: row.isFoil,
      foilType: row.foilType ?? undefined,
      stamp: row.stamp ?? undefined,
      language: row.language ?? undefined,
    },
  }));
}

export function groupStockRemovals(
  marketplace: MarketplaceKey,
  copies: StockRemovalCopy[],
): MarketplaceStockRemoval[] {
  const groups = new Map<string, MarketplaceStockRemoval>();
  for (const { removalId, gameKey, reason, queuedAt, copy } of copies) {
    const isFoil = copy.isFoil === true;
    const condition = copy.condition ?? "NM";
    const language = copy.language ?? copy.card.lang ?? null;
    const key = [gameKey, copy.card.id, copy.card.lang, condition, isFoil, copy.foilType ?? "", language ?? ""].join("|");
    const group = groups.get(key);
    if (group) {
      group.removalIds.push(removalId);
      group.quantity += 1;
      if (reason === "removed") group.reason = reason;
      continue;
    }
    groups.set(key, {
      removalIds: [removalId],
      marketplace,
      name: copy.card.name,
      setName: copy.card.setName || null,
      collectorNumber: copy.card.collectorNumber || null,
      condition,
      isFoil,
      language,
      quantity: 1,
      reason,
      tcgplayerProductId: copy.card.tcgplayerId || null,
      sellerListingUrl: marketplaceSellerListingUrl(marketplace, copy.card),
      queuedAt,
    });
  }
  return [...groups.values()];
}

export async function deleteStockRemovals(
  tx: Transaction,
  orgId: string,
  marketplace: MarketplaceKey,
  removalIds: string[],
): Promise<number> {
  if (removalIds.length === 0) return 0;
  const deleted = await tx
    .delete(marketplaceStockRemovals)
    .where(
      and(
        eq(marketplaceStockRemovals.orgId, orgId),
        eq(marketplaceStockRemovals.marketplace, marketplace),
        sql`${marketplaceStockRemovals.guid} = ANY(${uuidArraySql(removalIds)})`,
      ),
    )
    .returning({ id: marketplaceStockRemovals.id });
  return deleted.length;
}

export async function countStockRemovalsByMarketplace(
  tx: Transaction,
  orgId: string,
): Promise<Map<string, number>> {
  const rows = await tx
    .select({ marketplace: marketplaceStockRemovals.marketplace, count: sql<number>`count(*)::int` })
    .from(marketplaceStockRemovals)
    .where(eq(marketplaceStockRemovals.orgId, orgId))
    .groupBy(marketplaceStockRemovals.marketplace);
  return new Map(rows.map((row) => [row.marketplace, row.count]));
}
