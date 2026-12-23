import { DEFAULT_PRICE_WARNING_SETTINGS } from "./constants/price-warnings.constant";
import type { PriceWarningSettings } from "./interfaces/price-warnings.interface";
import { priceWarningSettingsSchema } from "./schemas/price-warnings.schema";

export function toPriceWarningSettings(value: unknown): PriceWarningSettings {
  const parsed = priceWarningSettingsSchema.safeParse(value);
  return parsed.success ? parsed.data : DEFAULT_PRICE_WARNING_SETTINGS;
}
