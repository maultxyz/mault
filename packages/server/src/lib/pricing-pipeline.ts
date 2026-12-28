import {
  buylistOfferFor,
  cardSellPrice,
  conditionFactor,
  DEFAULT_CARD_CONDITION,
  evaluatePricingRules,
  mergeSellPriceConfigUpdate,
  PRICE_SOURCE_FIELDS,
  PRICING_TEST_CARD_CANDIDATES_MAX,
  PRICING_TEST_CARDS_MAX,
  pricingRulePriceSteps,
  roundCurrency,
  sellPricingRules,
  toBuylistConfig,
  toCardCondition,
  type BuylistConfig,
  type PricingPipeline,
  type PricingPipelineExample,
  type PricingPipelineInventory,
  type PricingInventorySummary,
  type PricingPipelineRequest,
  type PricingTestCard,
} from "@magic-vault/shared";
import { sql, type SQL } from "drizzle-orm";
import type { Transaction } from "../db";
import { loadSellPriceConfig, toSellRule } from "./card-pricing";
import { REPRICE_PREVIEW_OPTIONS } from "./constants/reprice";
import type {
  PricingPipelineSettings,
  PricingRuleCountRow,
  PricingTestCardRow,
  RepriceCardRow,
} from "./interfaces/reprice";
import { businessCardSql, inventoryCardSql } from "./inventory-sql";
import { loadOrgPricing } from "./price-source";
import {
  loadEffectiveSellPrices,
  loadRepricePage,
  pricingRuleTrendDays,
  repricedSellRule,
  repriceInputsFromRow,
  runReprice,
} from "./reprice";
import { containsLikePattern } from "./sql-like";

function toPricingTestCard(row: PricingTestCardRow): PricingTestCard {
  return {
    scanId: row.scan_id,
    collectionGuid: row.collection_guid,
    cardName: row.card_name ?? "",
    setCode: row.card_set,
    collectorNumber: row.card_collector_number,
    imageUrl: row.image_url,
    isFoil: row.is_foil === true,
    condition: toCardCondition(row.condition),
  };
}

export function distinctPricingTestCards(cards: PricingTestCard[], max: number): PricingTestCard[] {
  const seen = new Set<string>();
  return cards
    .filter((card) => {
      const key = [card.cardName, card.setCode, card.collectorNumber, card.isFoil, card.condition].join("|");
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    })
    .slice(0, max);
}

async function queryPricingTestCards(tx: Transaction, orgId: string, filter: SQL): Promise<PricingTestCard[]> {
  const result = await tx.execute<PricingTestCardRow>(sql`
    SELECT recent.* FROM (
      SELECT cc.guid::text AS scan_id, c.guid::text AS collection_guid, cc.card_name, cc.card_set,
        cc.card_collector_number, cc.card_image_small AS image_url, cc.is_foil, cc.condition,
        cc.rule_sell_price
      FROM collection_cards cc
      JOIN collections c ON c.id = cc.collection_id AND c.is_deleted = false
      WHERE cc.org_id = ${orgId}
        AND ${inventoryCardSql(sql`cc.intake_lot_id`)}
        AND ${businessCardSql(sql`cc.collection_id`, sql`cc.location_id`)}
        AND ${filter}
      ORDER BY cc.id DESC
      LIMIT ${PRICING_TEST_CARD_CANDIDATES_MAX}
    ) recent
    ORDER BY recent.rule_sell_price DESC NULLS LAST
  `);
  return distinctPricingTestCards(result.rows.map(toPricingTestCard), PRICING_TEST_CARDS_MAX);
}

export async function loadPricingTestCards(
  tx: Transaction,
  orgId: string,
  { search, ruleId }: { search: string; ruleId: string | null },
): Promise<PricingTestCard[]> {
  if (search) {
    return queryPricingTestCards(tx, orgId, sql`cc.card_name ILIKE ${containsLikePattern(search)}`);
  }
  const pricedByRule = ruleId
    ? await queryPricingTestCards(tx, orgId, sql`cc.rule_sell_rule_id = ${ruleId}`)
    : [];
  return pricedByRule.length > 0 ? pricedByRule : queryPricingTestCards(tx, orgId, sql`true`);
}

export async function loadPricingInventorySummary(
  tx: Transaction,
  orgId: string,
): Promise<PricingInventorySummary> {
  const result = await tx.execute<PricingRuleCountRow>(sql`
    SELECT cc.rule_sell_rule_id AS rule_id, count(*)::int AS card_count
    FROM collection_cards cc
    JOIN collections c ON c.id = cc.collection_id AND c.is_deleted = false
    WHERE cc.org_id = ${orgId}
      AND cc.rule_sell_rule_id IS NOT NULL
      AND ${inventoryCardSql(sql`cc.intake_lot_id`)}
      AND ${businessCardSql(sql`cc.collection_id`, sql`cc.location_id`)}
    GROUP BY cc.rule_sell_rule_id
  `);
  return { ruleCounts: result.rows.map((row) => ({ ruleId: row.rule_id, count: row.card_count })) };
}

async function loadTestCard(tx: Transaction, orgId: string, scanId: string): Promise<PricingTestCard | null> {
  return (await queryPricingTestCards(tx, orgId, sql`cc.guid = ${scanId}::uuid`))[0] ?? null;
}

export function pricingPipelineExample(
  row: RepriceCardRow,
  card: PricingTestCard,
  { pricing, config }: PricingPipelineSettings,
  buylist: BuylistConfig,
  currentSellPrice: number | null,
): PricingPipelineExample {
  const currency = PRICE_SOURCE_FIELDS[pricing.source].currency;
  const inputs = repriceInputsFromRow(row, pricing, currency);
  const marketPrice = inputs.prices.orgMarket;
  const rules = sellPricingRules(config);
  const result = evaluatePricingRules(inputs, rules, currency);
  const currentRule = toSellRule({
    sellMarkupPercent: row.sell_markup_percent,
    sellPriceFixed: row.sell_price_fixed,
    sellPriceCurrency: row.sell_price_currency,
    ruleSellPrice: row.rule_sell_price,
    ruleSellCurrency: row.rule_sell_currency,
  });
  const nextRule = repricedSellRule(
    currentRule,
    result,
    currency,
    currentRule.markupPercent == null
      ? null
      : { price: cardSellPrice(marketPrice, currentRule, config, currency) },
  );
  const hasFixedPrice = nextRule.fixedPrice != null && nextRule.fixedCurrency === currency;
  const rule = hasFixedPrice ? undefined : rules.find((entry) => entry.id === result?.ruleId);
  const factor = conditionFactor(card.condition, pricing.conditionMultipliers);
  const usesConditionMarketPrice =
    pricing.source === "tcgplayer" &&
    card.condition !== DEFAULT_CARD_CONDITION &&
    inputs.prices.tcgConditionMarket != null;
  const adjustedNearMintPrice = usesConditionMarketPrice ? inputs.prices.tcgMarket : marketPrice;
  return {
    ...card,
    conditionPercent: pricing.conditionMultipliers[card.condition],
    usesConditionMarketPrice,
    nearMintPrice:
      adjustedNearMintPrice == null || factor <= 0 ? null : roundCurrency(adjustedNearMintPrice / factor),
    marketPrice: marketPrice == null ? null : roundCurrency(marketPrice),
    ruleId: rule?.id ?? null,
    steps: rule ? pricingRulePriceSteps(rule, inputs, currency) : null,
    hasFixedPrice,
    sellPrice: cardSellPrice(marketPrice, nextRule, config, currency),
    currentSellPrice,
    buyPrice: buylistOfferFor(marketPrice, buylist),
  };
}

async function loadExample(
  tx: Transaction,
  orgId: string,
  draft: PricingPipelineSettings,
  saved: PricingPipelineSettings,
  buylist: BuylistConfig,
  scanId: string,
): Promise<PricingPipelineExample | null> {
  const card = await loadTestCard(tx, orgId, scanId);
  if (!card) return null;
  const [row] = await loadRepricePage(
    tx,
    orgId,
    draft.pricing,
    { scanIds: [scanId] },
    REPRICE_PREVIEW_OPTIONS,
    0,
    pricingRuleTrendDays(sellPricingRules(draft.config)),
  );
  if (!row) return null;
  const currentPrices = await loadEffectiveSellPrices(tx, orgId, saved.pricing, saved.config, [scanId]);
  return pricingPipelineExample(row, card, draft, buylist, currentPrices.get(scanId)?.price ?? null);
}

async function loadInventory(
  tx: Transaction,
  orgId: string,
  draft: PricingPipelineSettings,
): Promise<PricingPipelineInventory> {
  const summary = await runReprice(tx, orgId, draft.pricing, draft.config, {}, REPRICE_PREVIEW_OPTIONS);
  return {
    cardCount: summary.cardCount,
    changedCount: summary.changedCount,
    totalBefore: summary.totalBefore,
    totalAfter: summary.totalAfter,
    ruleCounts: summary.ruleCounts,
  };
}

export async function loadPricingPipeline(
  tx: Transaction,
  orgId: string,
  request: PricingPipelineRequest,
): Promise<PricingPipeline> {
  const saved: PricingPipelineSettings = {
    pricing: await loadOrgPricing(tx, orgId),
    config: await loadSellPriceConfig(tx, orgId),
  };
  const draft: PricingPipelineSettings = {
    pricing: { source: request.priceSource, conditionMultipliers: request.conditionMultipliers },
    config: mergeSellPriceConfigUpdate(saved.config, request.sell, new Date()),
  };
  const currencies = {
    currency: PRICE_SOURCE_FIELDS[draft.pricing.source].currency,
    currentCurrency: PRICE_SOURCE_FIELDS[saved.pricing.source].currency,
  };
  if (request.countsInventory) {
    return { ...currencies, example: null, inventory: await loadInventory(tx, orgId, draft) };
  }
  return {
    ...currencies,
    example: request.scanId
      ? await loadExample(tx, orgId, draft, saved, toBuylistConfig(request.buylist), request.scanId)
      : null,
    inventory: null,
  };
}
