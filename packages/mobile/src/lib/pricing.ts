import {
  cardPriceAtScanFor,
  cardPriceFor,
  DEFAULT_ORG_PRICING,
  formatCompactPriceInCurrency,
  formatPrice,
  PRICE_SOURCE_FIELDS,
  toConditionMultipliers,
  type CardCondition,
  type CardFinish,
  type OrgSettings,
  type PlayingCard,
} from "@magic-vault/shared";
import type { PriceFormatter } from "@/lib/interfaces/pricing";

export function priceFormatterFor(
  priceSource: OrgSettings["priceSource"] | undefined,
  conditionMultipliers: OrgSettings["conditionMultipliers"] | undefined,
): PriceFormatter {
  const source = priceSource ?? DEFAULT_ORG_PRICING.source;
  const multipliers = toConditionMultipliers(conditionMultipliers);
  return {
    source,
    priceOf: (card: PlayingCard, finish?: boolean | CardFinish, condition?: CardCondition | null) =>
      cardPriceFor(card, finish, source, condition, multipliers),
    priceAtScanOf: (card: PlayingCard, finish?: boolean | CardFinish, condition?: CardCondition | null) =>
      cardPriceAtScanFor(card, finish, source, condition, multipliers),
    format: (value: number) => formatPrice(value, source),
    formatCompact: (value: number) => formatCompactPriceInCurrency(value, PRICE_SOURCE_FIELDS[source].currency),
  };
}
