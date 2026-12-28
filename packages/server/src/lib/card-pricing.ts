import {
  cardSellPrice,
  type PriceLabelRoundingMode,
  FALLBACK_PRICING_RULE_ID,
  sellPricingRules,
  INTAKE_LOT_STATUSES,
  type IntakeLotStatus,
  PRICE_SOURCE_FIELDS,
  type CardPricing,
  type CardSellRule,
  type OrgPricing,
  type SellPriceConfig,
} from "@magic-vault/shared";
import { and, eq, sql, type SQL } from "drizzle-orm";
import type { db, Transaction } from "../db";
import { collectionCards, intakeLots } from "../db/schema";
import { loadBusinessSettings } from "./business-access";
import { scannedCardPriceSql } from "./card-price-sql";
import type { AdjustedMarketPriceOptions } from "./interfaces/card-pricing";
import { loadOrgPricing } from "./price-source";
import { uuidArraySql } from "./sql-arrays";
import { toBuySourceType } from "./intake";

export function pricingCurrency(pricing: OrgPricing): string {
  return PRICE_SOURCE_FIELDS[pricing.source].currency;
}

export async function loadSellPriceConfig(
  runner: Transaction | typeof db,
  orgId: string,
): Promise<SellPriceConfig> {
  return (await loadBusinessSettings(runner, orgId)).sell;
}

function roundedUpCentsSql(cents: SQL, rounding: PriceLabelRoundingMode): SQL {
  switch (rounding) {
    case "quarter":
      return sql`CEIL(${cents} / 25) * 25`;
    case "whole":
      return sql`CEIL(${cents} / 100) * 100`;
    case "ninetyNine":
      return sql`CEIL((${cents} + 1) / 100) * 100 - 1`;
    case "none":
      return cents;
  }
}

function adjustedMarketPriceSql(
  marketPrice: SQL,
  adjustedPrice: (market: SQL) => SQL,
  { rounding, maxPrice, priceWhenNotPositive }: AdjustedMarketPriceOptions,
): SQL {
  const market = sql.raw("market_input.market");
  const cents = sql.raw("adjusted_input.cents");
  const rounded = sql`${roundedUpCentsSql(cents, rounding)}`;
  const capped = maxPrice == null ? rounded : sql`LEAST(${rounded}, ROUND(${maxPrice}::numeric * 100))`;
  return sql`(
    SELECT CASE
      WHEN adjusted_input.market IS NULL THEN NULL
      WHEN adjusted_input.cents > 0 THEN ((${capped}) / 100)::float8
      ELSE ${priceWhenNotPositive === "market" ? sql`adjusted_input.market` : sql`0::float8`}
    END
    FROM (
      SELECT market_input.market, ROUND((${adjustedPrice(market)})::numeric * 100) AS cents
      FROM (SELECT (${marketPrice})::float8 AS market OFFSET 0) market_input
      OFFSET 0
    ) adjusted_input
  )`;
}

function fallbackSellPriceSql(marketPrice: SQL, config: SellPriceConfig): SQL {
  const { price } = config.fallbackRule;
  if (!price.inputs.includes("orgMarket")) return marketPrice;
  const isUnadjusted =
    price.adjustPercent === 0 &&
    price.adjustAmount === 0 &&
    price.minPrice == null &&
    price.maxPrice == null &&
    price.rounding === "none";
  if (isUnadjusted) return marketPrice;
  return adjustedMarketPriceSql(
    marketPrice,
    (market) => {
      const adjusted = sql`${market} * (1 + ${price.adjustPercent}::float8 / 100.0) + ${price.adjustAmount}::float8`;
      const floors = [
        ...(price.floorInput === "orgMarket" ? [market] : []),
        ...(price.minPrice == null ? [] : [sql`${price.minPrice}::float8`]),
      ];
      const raised = floors.length > 0 ? sql`GREATEST(${sql.join([adjusted, ...floors], sql`, `)})` : adjusted;
      return price.maxPrice == null ? raised : sql`LEAST(${raised}, ${price.maxPrice}::float8)`;
    },
    { rounding: price.rounding, maxPrice: price.maxPrice, priceWhenNotPositive: "market" },
  );
}

export function sellPriceSql(
  marketPrice: SQL,
  config: SellPriceConfig,
  currency: string,
  cardAlias = "cc",
): SQL {
  const column = (name: string) => sql.raw(`${cardAlias}.${name}`);
  return sql`(CASE
    WHEN ${column("sell_price_fixed")} IS NOT NULL AND ${column("sell_price_currency")} = ${currency}
      THEN ${column("sell_price_fixed")}
    WHEN ${column("sell_markup_percent")} IS NOT NULL
      THEN ${adjustedMarketPriceSql(
        marketPrice,
        (market) => sql`${market} * (1 + ${column("sell_markup_percent")} / 100.0)`,
        { rounding: config.fallbackRule.price.rounding, maxPrice: null, priceWhenNotPositive: "zero" },
      )}
    WHEN ${column("rule_sell_price")} IS NOT NULL AND ${column("rule_sell_currency")} = ${currency}
      THEN ${column("rule_sell_price")}
    ELSE ${fallbackSellPriceSql(marketPrice, config)}
  END)`;
}

export function legacyDefaultMarkupPercent(config: SellPriceConfig): number {
  const { price } = config.fallbackRule;
  return price.inputs[0] === "orgMarket" ? price.adjustPercent : 0;
}

const sellRuleColumns = {
  sellMarkupPercent: collectionCards.sellMarkupPercent,
  sellPriceFixed: collectionCards.sellPriceFixed,
  sellPriceCurrency: collectionCards.sellPriceCurrency,
  ruleSellPrice: collectionCards.ruleSellPrice,
  ruleSellCurrency: collectionCards.ruleSellCurrency,
};

export function toSellRule(row: {
  sellMarkupPercent: number | null;
  sellPriceFixed: number | null;
  sellPriceCurrency: string | null;
  ruleSellPrice: number | null;
  ruleSellCurrency: string | null;
}): CardSellRule {
  return {
    markupPercent: row.sellMarkupPercent,
    fixedPrice: row.sellPriceFixed,
    fixedCurrency: row.sellPriceCurrency,
    rulePrice: row.ruleSellPrice,
    ruleCurrency: row.ruleSellCurrency,
  };
}

export async function loadCardSellPrices(
  tx: Transaction | typeof db,
  orgId: string,
  scanIds: string[],
  pricing?: OrgPricing,
): Promise<Map<string, number | null>> {
  if (scanIds.length === 0) return new Map();
  const orgPricing = pricing ?? (await loadOrgPricing(tx, orgId));
  const config = await loadSellPriceConfig(tx, orgId);
  const currency = pricingCurrency(orgPricing);
  const rows = await tx
    .select({
      scanId: collectionCards.guid,
      marketPrice: scannedCardPriceSql(orgPricing),
      ...sellRuleColumns,
    })
    .from(collectionCards)
    .where(
      and(
        eq(collectionCards.orgId, orgId),
        sql`${collectionCards.guid} = ANY(${uuidArraySql(scanIds)})`,
      ),
    );
  return new Map(
    rows.map((row) => [
      row.scanId!,
      cardSellPrice(
        row.marketPrice == null ? null : Number(row.marketPrice),
        toSellRule(row),
        config,
        currency,
      ),
    ]),
  );
}

export async function loadCardPricing(
  tx: Transaction,
  orgId: string,
  scanId: string,
  canViewCosts: boolean,
): Promise<CardPricing | null> {
  const pricing = await loadOrgPricing(tx, orgId);
  const config = await loadSellPriceConfig(tx, orgId);
  const currency = pricingCurrency(pricing);
  const [row] = await tx
    .select({
      scanId: collectionCards.guid,
      marketPrice: scannedCardPriceSql(pricing),
      ...sellRuleColumns,
      ruleSellRuleId: collectionCards.ruleSellRuleId,
      rulePricedAt: collectionCards.rulePricedAt,
      acquisitionCost: collectionCards.acquisitionCost,
      acquisitionCurrency: collectionCards.acquisitionCurrency,
      intakeOffer: collectionCards.intakeOffer,
      intakeOfferCurrency: collectionCards.intakeOfferCurrency,
      intakeLotStatus: intakeLots.status,
      intakeLotSourceType: intakeLots.sourceType,
      intakeLotGuid: intakeLots.guid,
      intakeLotName: intakeLots.customerName,
      intakeLotCreatedAt: intakeLots.createdAt,
      intakeLotAcceptedAt: intakeLots.acceptedAt,
      intakeLotDeleted: intakeLots.isDeleted,
      acquiredAt: collectionCards.acquiredAt,
    })
    .from(collectionCards)
    .leftJoin(intakeLots, eq(intakeLots.id, collectionCards.intakeLotId))
    .where(and(eq(collectionCards.orgId, orgId), eq(collectionCards.guid, scanId)))
    .limit(1);
  if (!row) return null;
  const marketPrice = row.marketPrice == null ? null : Math.round(Number(row.marketPrice) * 100) / 100;
  const sellRule = toSellRule(row);
  const followsRules =
    !(sellRule.fixedPrice != null && sellRule.fixedCurrency === currency) &&
    sellRule.markupPercent == null;
  const isRulePriced = followsRules && sellRule.rulePrice != null && sellRule.ruleCurrency === currency;
  const pricingRuleId = isRulePriced
    ? (row.ruleSellRuleId ?? null)
    : followsRules
      ? FALLBACK_PRICING_RULE_ID
      : null;
  const intake =
    row.intakeLotGuid && !row.intakeLotDeleted
      ? {
          guid: row.intakeLotGuid,
          name: row.intakeLotName ?? "",
          sourceType: toBuySourceType(row.intakeLotSourceType),
          status: toIntakeLotStatus(row.intakeLotStatus),
          createdAt: (row.intakeLotCreatedAt ?? new Date()).toISOString(),
          acceptedAt: row.intakeLotAcceptedAt?.toISOString() ?? null,
        }
      : null;
  return {
    scanId,
    intake,
    acquiredAt: canViewCosts ? (row.acquiredAt?.toISOString() ?? null) : null,
    currency,
    marketPrice,
    sellPrice: cardSellPrice(marketPrice, sellRule, config, currency),
    sellRule,
    defaultMarkupPercent: legacyDefaultMarkupPercent(config),
    pricingRuleId,
    pricingRuleName: sellPricingRules(config).find((rule) => rule.id === pricingRuleId)?.name ?? null,
    rulePricedAt: isRulePriced ? (row.rulePricedAt?.toISOString() ?? null) : null,
    isInOpenIntake: row.intakeLotStatus === "open",
    openBuyUsesOffers: row.intakeLotStatus === "open" && row.intakeLotSourceType !== "opened",
    intakeOffer:
      canViewCosts && row.intakeOfferCurrency === currency ? row.intakeOffer : null,
    cost: canViewCosts && row.acquisitionCurrency === currency ? row.acquisitionCost : null,
  };
}

function toIntakeLotStatus(value: string | null): IntakeLotStatus {
  return INTAKE_LOT_STATUSES.find((status) => status === value) ?? "open";
}
