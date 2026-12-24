import {
  PRICE_SOURCE_FIELDS,
  PRICING_ATTENTION_PAGE_SIZE,
  type HeldPricesRequest,
  type OrgPricing,
  type PricingAttentionCounts,
  type PricingAttentionPage,
  type PricingAttentionView,
  type SellPriceConfig,
} from "@magic-vault/shared";
import { sql, type SQL } from "drizzle-orm";
import type { Transaction } from "../db";
import { logActivity } from "./activity-log";
import { pricingRuleNames, recordCardPriceChanges } from "./card-price-changes";
import { loadSellPriceConfig, sellPriceSql } from "./card-pricing";
import { cardPricesJoinSql, joinedScannedCardPriceSql } from "./card-price-sql";
import { CC_ALIAS_SQL_COLUMNS } from "./constants/card-prices";
import type { AuditRecorder } from "./interfaces/audit";
import type { HeldPriceRow, PricingAttentionRow } from "./interfaces/pricing-attention";
import { businessCardSql, inventoryCardSql } from "./inventory-sql";
import { loadOrgPricing } from "./price-source";
import { acceptRepricedSellPrices, markPriceWarningsReviewed } from "./price-warnings";
import { pinFixedSellPrices, writeRuleUpdates } from "./reprice";
import { integerArraySql, uuidArraySql } from "./sql-arrays";
import { containsLikePattern } from "./sql-like";

function toPriceOrNull(value: number | string | null): number | null {
  return value == null ? null : Number(value);
}

function visibleInventorySql(orgId: string): SQL {
  return sql`cc.org_id = ${orgId}
    AND ${inventoryCardSql(sql`cc.intake_lot_id`)}
    AND ${businessCardSql(sql`cc.collection_id`, sql`cc.location_id`)}`;
}

function pricedByRuleSql(currency: string): SQL {
  return sql`(cc.sell_markup_percent IS NULL
    AND (cc.sell_price_fixed IS NULL OR cc.sell_price_currency IS DISTINCT FROM ${currency}))`;
}

function attentionSql(
  view: PricingAttentionView,
  orgId: string,
  pricing: OrgPricing,
  config: SellPriceConfig,
): { from: SQL; previousPrice: SQL; nextPrice: SQL; ruleId: SQL; limit: SQL } {
  const { currency } = PRICE_SOURCE_FIELDS[pricing.source];
  const marketPrice = joinedScannedCardPriceSql(pricing, CC_ALIAS_SQL_COLUMNS, "cp");
  const collectionJoin = sql`JOIN collections c ON c.id = cc.collection_id AND c.is_deleted = false`;
  const priceJoins = sql`JOIN games g ON g.id = c.game_id
    ${cardPricesJoinSql("cp", { gameKey: sql`g.key`, lang: sql`c.lang` }, CC_ALIAS_SQL_COLUMNS)}`;
  if (view === "held") {
    return {
      from: sql`FROM held_card_prices h
        JOIN collection_cards cc ON cc.id = h.collection_card_id
        ${collectionJoin}
        WHERE h.org_id = ${orgId}
          AND h.currency = ${currency}
          AND cc.rule_sell_currency = h.currency
          AND cc.rule_priced_at IS NOT NULL
          AND ${pricedByRuleSql(currency)}
          AND ${visibleInventorySql(orgId)}`,
      previousPrice: sql`h.previous_price`,
      nextPrice: sql`h.next_price`,
      ruleId: sql`h.rule_id`,
      limit: sql`h.rule_limit`,
    };
  }
  const from =
    view === "atLimit"
      ? sql`FROM collection_cards cc
        ${collectionJoin}
        ${priceJoins}
        WHERE ${visibleInventorySql(orgId)}
          AND cc.rule_sell_limit IS NOT NULL
          AND cc.rule_sell_currency = ${currency}
          AND ${pricedByRuleSql(currency)}`
      : sql`FROM collection_cards cc
        ${collectionJoin}
        ${priceJoins}
        WHERE ${visibleInventorySql(orgId)}
          AND cc.rule_priced_at IS NOT NULL
          AND cc.rule_sell_price IS NULL
          AND ${pricedByRuleSql(currency)}
          AND ${sellPriceSql(marketPrice, config, currency)} IS NULL`;
  return {
    from,
    previousPrice: marketPrice,
    nextPrice: sql`cc.rule_sell_price`,
    ruleId: sql`cc.rule_sell_rule_id`,
    limit: sql`cc.rule_sell_limit`,
  };
}

export async function loadPricingAttentionCounts(tx: Transaction, orgId: string): Promise<PricingAttentionCounts> {
  const pricing = await loadOrgPricing(tx, orgId);
  const config = await loadSellPriceConfig(tx, orgId);
  const countSql = (view: PricingAttentionView) =>
    sql`(SELECT count(*)::int ${attentionSql(view, orgId, pricing, config).from})`;
  const result = await tx.execute<{ held: number; at_limit: number; no_price: number }>(sql`
    SELECT ${countSql("held")} AS held, ${countSql("atLimit")} AS at_limit, ${countSql("noPrice")} AS no_price
  `);
  const row = result.rows[0]!;
  return { held: row.held, atLimit: row.at_limit, noPrice: row.no_price };
}

export async function loadPricingAttentionPage(
  tx: Transaction,
  orgId: string,
  view: PricingAttentionView,
  page: number,
  search: string,
): Promise<PricingAttentionPage> {
  const pricing = await loadOrgPricing(tx, orgId);
  const { currency } = PRICE_SOURCE_FIELDS[pricing.source];
  const source = attentionSql(view, orgId, pricing, await loadSellPriceConfig(tx, orgId));
  const searchFilter = search ? sql`AND cc.card_name ILIKE ${containsLikePattern(search)}` : sql``;
  const latestHeldAt =
    view === "held"
      ? sql`to_char(max(h.held_at), 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"')`
      : sql`NULL::text`;
  const totals = await tx.execute<{ total: number; latest_held_at: string | null }>(sql`
    SELECT count(*)::int AS total, ${latestHeldAt} AS latest_held_at ${source.from} ${searchFilter}
  `);
  const result = await tx.execute<PricingAttentionRow>(sql`
    SELECT found.* FROM (
      SELECT cc.id, cc.guid::text AS scan_id, c.guid::text AS collection_guid, cc.card_name, cc.card_set,
        cc.card_collector_number, cc.is_foil, cc.condition, ${source.previousPrice} AS previous_price,
        ${source.nextPrice} AS next_price, ${source.ruleId} AS rule_id, ${source.limit} AS rule_limit
      ${source.from} ${searchFilter}
    ) found
    ORDER BY ABS(found.next_price - found.previous_price) DESC NULLS LAST, found.id DESC
    LIMIT ${PRICING_ATTENTION_PAGE_SIZE}
    OFFSET ${(page - 1) * PRICING_ATTENTION_PAGE_SIZE}
  `);
  return {
    entries: result.rows.map((row) => ({
      scanId: row.scan_id,
      collectionGuid: row.collection_guid,
      cardName: row.card_name ?? "",
      setCode: row.card_set,
      collectorNumber: row.card_collector_number,
      isFoil: row.is_foil === true,
      condition: row.condition,
      previousPrice: toPriceOrNull(row.previous_price),
      nextPrice: toPriceOrNull(row.next_price),
      currency,
      ruleId: row.rule_id,
      limit: row.rule_limit,
    })),
    total: totals.rows[0]!.total,
    page,
    pageSize: PRICING_ATTENTION_PAGE_SIZE,
    latestHeldAt: totals.rows[0]!.latest_held_at,
  };
}

export async function resolveHeldPrices(
  tx: Transaction,
  audit: AuditRecorder,
  orgId: string,
  request: HeldPricesRequest,
): Promise<number> {
  const pricing = await loadOrgPricing(tx, orgId);
  const config = await loadSellPriceConfig(tx, orgId);
  const { currency } = PRICE_SOURCE_FIELDS[pricing.source];
  const chosen =
    "scanIds" in request
      ? sql`cc.guid = ANY(${uuidArraySql(request.scanIds)})`
      : sql`h.held_at <= ${request.heldUpTo}::timestamp`;
  const { rows } = await tx.execute<HeldPriceRow>(sql`
    SELECT cc.id, cc.guid::text AS guid, cc.card_name, cc.card_set, cc.card_collector_number, cc.is_foil,
      cc.condition, h.previous_price, h.next_price, h.rule_id, h.rule_limit
    ${attentionSql("held", orgId, pricing, config).from}
      AND ${chosen}
    ORDER BY cc.id
    FOR UPDATE OF h, cc
  `);
  if (rows.length === 0) return 0;
  if (request.decision === "approve") {
    const pricedAt = new Date();
    await writeRuleUpdates(
      tx,
      orgId,
      rows.map((row) => ({
        id: row.id,
        price: row.next_price,
        currency,
        ruleId: row.rule_id,
        limit: row.rule_limit,
      })),
      pricedAt,
    );
    const ruleNames = pricingRuleNames(config);
    await recordCardPriceChanges(
      audit,
      rows.map((row) => ({
        collectionCardId: row.id,
        scanGuid: row.guid,
        cardName: row.card_name ?? "",
        setCode: row.card_set,
        collectorNumber: row.card_collector_number,
        isFoil: row.is_foil === true,
        condition: row.condition,
        previousPrice: row.previous_price,
        nextPrice: row.next_price,
        currency,
        source: "reprice" as const,
        ruleId: row.rule_id,
        ruleName: ruleNames.get(row.rule_id) ?? null,
      })),
    );
    await acceptRepricedSellPrices(tx, orgId, pricedAt);
  } else {
    await pinFixedSellPrices(
      tx,
      orgId,
      rows.map((row) => ({ id: row.id, fixedPrice: row.previous_price })),
      currency,
    );
  }
  await tx.execute(sql`
    DELETE FROM held_card_prices
    WHERE org_id = ${orgId} AND collection_card_id = ANY(${integerArraySql(rows.map((row) => row.id))})
  `);
  await markPriceWarningsReviewed(tx, orgId, { scanIds: rows.map((row) => row.guid) });
  await logActivity(audit, {
    action: request.decision === "approve" ? "cards.repriced" : "cards.sellPriceSet",
    summary: request.decision === "approve" ? `${rows.length}` : "fixed",
    details: { count: rows.length, currency, isHeldPrice: true },
  });
  return rows.length;
}
