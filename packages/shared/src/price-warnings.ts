import { DEFAULT_PRICE_WARNING_SETTINGS } from "./constants/price-warnings.constant";
import type { PriceWarningSettings } from "./interfaces/price-warnings.interface";
import { priceWarningSettingsSchema } from "./schemas/price-warnings.schema";

export function toPriceWarningSettings(value: unknown, holdsLargeChanges = false): PriceWarningSettings {
  const parsed = priceWarningSettingsSchema.safeParse(
    value && typeof value === "object" ? { holdsLargeChanges, ...value } : value,
  );
  return parsed.success ? parsed.data : DEFAULT_PRICE_WARNING_SETTINGS;
}

export function reachesPriceChangeLimit(
  previousPrice: number,
  nextPrice: number,
  { percent, amount, minPrice }: PriceWarningSettings,
): boolean {
  const previousCents = Math.round(previousPrice * 100);
  const nextCents = Math.round(nextPrice * 100);
  const changedCents = Math.abs(nextCents - previousCents);
  if (changedCents === 0 || Math.max(previousCents, nextCents) < Math.round(minPrice * 100)) return false;
  return (
    (percent != null && previousCents > 0 && changedCents * 100 >= percent * previousCents) ||
    (amount != null && changedCents >= Math.round(amount * 100))
  );
}
