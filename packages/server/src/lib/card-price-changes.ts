import {
  FALLBACK_PRICING_RULE_ID,
  type SellPriceConfig,
} from "@magic-vault/shared";
import type { db, Transaction } from "../db";
import { cardPriceChanges } from "../db/schema";
import { REPRICE_UPDATE_CHUNK_SIZE } from "./constants/reprice";
import type {
  CardPriceChangeContext,
  CardPriceChangeInsert,
  CardPriceChangeValues,
  ManualSellPriceChanges,
} from "./interfaces/card-price-changes";
import type { RepriceCardRow } from "./interfaces/reprice";

export function pricingRuleNames(config: SellPriceConfig): Map<string, string> {
  return new Map(
    config.rules
      .filter((rule) => rule.id !== FALLBACK_PRICING_RULE_ID)
      .map((rule) => [rule.id, rule.name]),
  );
}

export function isSellPriceChange(previousPrice: number | null, nextPrice: number | null): boolean {
  return previousPrice !== nextPrice;
}

export function cardPriceChangeFromRow(
  row: RepriceCardRow,
  change: CardPriceChangeValues,
  context: CardPriceChangeContext,
): CardPriceChangeInsert {
  return {
    orgId: context.orgId,
    collectionCardId: row.id,
    scanGuid: row.guid,
    cardName: row.card_name ?? "",
    setCode: row.card_set,
    collectorNumber: row.card_collector_number,
    isFoil: row.is_foil === true,
    condition: row.condition,
    previousPrice: change.previousPrice,
    nextPrice: change.nextPrice,
    currency: context.currency,
    source: context.source,
    ruleId: change.ruleId,
    ruleName: change.ruleId ? (context.ruleNames.get(change.ruleId) ?? null) : null,
    userId: context.userId,
  };
}

export async function recordCardPriceChanges(
  runner: Transaction | typeof db,
  changes: CardPriceChangeInsert[],
): Promise<void> {
  for (let i = 0; i < changes.length; i += REPRICE_UPDATE_CHUNK_SIZE) {
    await runner.insert(cardPriceChanges).values(changes.slice(i, i + REPRICE_UPDATE_CHUNK_SIZE));
  }
}

export function manualSellPriceChanges({
  orgId,
  currency,
  userId,
  config,
  pricesBefore,
  pricesAfter,
  keepsRulePrice,
}: ManualSellPriceChanges): CardPriceChangeInsert[] {
  const context: CardPriceChangeContext = {
    orgId,
    currency,
    source: "manual",
    userId,
    ruleNames: pricingRuleNames(config),
  };
  return [...pricesAfter.values()].flatMap(({ row, price }) => {
    const previousPrice = pricesBefore.get(row.guid)?.price ?? null;
    if (!isSellPriceChange(previousPrice, price)) return [];
    const ruleId = keepsRulePrice ? row.rule_sell_rule_id : null;
    return [cardPriceChangeFromRow(row, { previousPrice, nextPrice: price, ruleId }, context)];
  });
}

export async function recordManualSellPriceChanges(
  runner: Transaction | typeof db,
  changes: ManualSellPriceChanges,
): Promise<void> {
  await recordCardPriceChanges(runner, manualSellPriceChanges(changes));
}
