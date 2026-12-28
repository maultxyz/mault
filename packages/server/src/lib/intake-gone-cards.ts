import type { IntakeGoneCard } from "@magic-vault/shared";
import { sql, type SQL } from "drizzle-orm";
import type { Transaction } from "../db";
import { saleChannelOf } from "./card-sales";
import { REMOVED_CARD_AUDIT_ACTIONS } from "./constants/audit";
import type { IntakeLotRow } from "./interfaces/business";
import type { IntakeGoneCardAccess, IntakeGoneCardQueryRow } from "./interfaces/intake-gone-cards";

function goneCardsSql(orgId: string, lotId: number): SQL {
  return sql`
    SELECT 'sale-' || cs.guid AS key, 'sold' AS reason, cs.sold_at AS gone_at, cs.card_id, cs.game_key, cs.lang,
      cs.card_name, cs.set_code, cs.collector_number, cs.is_foil, cs.condition,
      coalesce(cs.language, cs.lang) AS language, cs.acquisition_cost, cs.currency AS cost_currency,
      cs.sale_price, cs.currency AS sale_currency, cs.sold_through, cs.order_id
    FROM card_sales cs
    WHERE cs.org_id = ${orgId} AND cs.intake_lot_id = ${lotId}
    UNION ALL
    SELECT 'removed-' || kept.guid, 'removed', kept.created_at, removed.card_id, g.key,
      coalesce(removed.card ->> 'lang', col.lang),
      removed.card ->> 'name', removed.card ->> 'set', removed.card ->> 'collectorNumber',
      removed.is_foil, removed.condition,
      coalesce(removed.language, removed.card ->> 'lang', col.lang),
      removed.acquisition_cost, removed.acquisition_currency, NULL, NULL, NULL, NULL
    FROM audit_log kept
    CROSS JOIN LATERAL jsonb_to_record(kept.before) AS removed(
      collection_id int, card_id text, card jsonb, is_foil boolean, condition text, language text,
      acquisition_cost double precision, acquisition_currency text
    )
    LEFT JOIN collections col ON col.id = removed.collection_id AND col.org_id = kept.org_id
    LEFT JOIN games g ON g.id = col.game_id
    WHERE kept.org_id = ${orgId}
      AND kept.entity_type = 'intakeLot'
      AND kept.entity_id = ${String(lotId)}
      AND (
        kept.action = ${REMOVED_CARD_AUDIT_ACTIONS.leftIntake}
        OR (
          kept.action = ${REMOVED_CARD_AUDIT_ACTIONS.removed}
          AND NOT EXISTS (
            SELECT 1 FROM audit_log restored
            WHERE restored.org_id = kept.org_id
              AND restored.entity_type = kept.entity_type
              AND restored.entity_id = kept.entity_id
              AND restored.action = ${REMOVED_CARD_AUDIT_ACTIONS.restored}
              AND restored.id > kept.id
          )
        )
      )
    UNION ALL
    SELECT 'card-' || cc.guid, 'collectionDeleted', col.deleted_at, cc.card_id, g.key,
      coalesce(cc.card_lang, col.lang), cc.card_name, cc.card_set, cc.card_collector_number,
      cc.is_foil, cc.condition, coalesce(cc.language, cc.card_lang, col.lang),
      cc.acquisition_cost, cc.acquisition_currency, NULL, NULL, NULL, NULL
    FROM collection_cards cc
    JOIN collections col ON col.id = cc.collection_id AND col.is_deleted = true
    LEFT JOIN games g ON g.id = col.game_id
    WHERE cc.org_id = ${orgId} AND cc.intake_lot_id = ${lotId}
  `;
}

function toGoneCard(row: IntakeGoneCardQueryRow, access: IntakeGoneCardAccess): IntakeGoneCard {
  const isSold = row.reason === "sold";
  return {
    key: row.key,
    reason: row.reason,
    goneAt: row.gone_at === null ? null : new Date(row.gone_at).toISOString(),
    cardId: row.card_id,
    gameKey: row.game_key,
    cardName: row.card_name ?? row.card_id,
    setCode: row.set_code,
    collectorNumber: row.collector_number,
    isFoil: row.is_foil,
    condition: row.condition,
    language: row.language,
    imageUrl: row.image_url,
    acquisitionCost:
      access.canViewCosts && row.acquisition_cost !== null ? Number(row.acquisition_cost) : null,
    costCurrency: row.cost_currency,
    salePrice: access.canViewSales && row.sale_price !== null ? Number(row.sale_price) : null,
    saleCurrency: row.sale_currency,
    soldThrough: isSold ? saleChannelOf(row) : null,
    orderGuid: row.order_guid,
  };
}

export async function countIntakeGoneCards(tx: Transaction, orgId: string, lotId: number): Promise<number> {
  const result = await tx.execute(sql`SELECT count(*)::int AS total FROM (${goneCardsSql(orgId, lotId)}) gone`);
  return Number((result.rows[0] as { total: number } | undefined)?.total ?? 0);
}

export async function loadIntakeGoneCards(
  tx: Transaction,
  orgId: string,
  lotId: number,
  access: IntakeGoneCardAccess,
  pageWindow?: { limit: number; offset: number },
): Promise<IntakeGoneCard[]> {
  const result = await tx.execute(sql`
    SELECT gone.*, fo.guid::text AS order_guid,
      (
        SELECT cat.image_small FROM cards cat
        WHERE cat.game_key = gone.game_key AND cat.lang = gone.lang AND cat.card_id = gone.card_id
      ) AS image_url
    FROM (
      SELECT * FROM (${goneCardsSql(orgId, lotId)}) every_gone_card
      ORDER BY gone_at DESC NULLS LAST, key
      ${pageWindow ? sql`LIMIT ${pageWindow.limit} OFFSET ${pageWindow.offset}` : sql``}
    ) gone
    LEFT JOIN fulfilment_orders fo ON fo.id = gone.order_id AND fo.org_id = ${orgId} AND fo.is_deleted = false
    ORDER BY gone.gone_at DESC NULLS LAST, gone.key
  `);
  return (result.rows as unknown as IntakeGoneCardQueryRow[]).map((row) => toGoneCard(row, access));
}

export function unrecordedIntakeCardCount(
  row: Pick<IntakeLotRow, "status" | "cardCount">,
  presentCount: number,
  goneCount: number,
): number {
  if (row.status !== "accepted" || row.cardCount === null) return 0;
  return Math.max(row.cardCount - presentCount - goneCount, 0);
}
