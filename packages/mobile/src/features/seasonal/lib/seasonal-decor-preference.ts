import {
  DEFAULT_SEASONAL_DECOR_PREFERENCE,
  isSeasonalDecorPreference,
  SEASONAL_DECOR_STORAGE_KEY,
  type SeasonalDecorPreference,
} from "@magic-vault/shared";
import { readKv, writeKv } from "@/lib/storage/kv";

const preferenceListeners = new Set<() => void>();
let cachedPreference: SeasonalDecorPreference | null = null;

export function currentSeasonalDecorPreference(): SeasonalDecorPreference {
  if (cachedPreference) return cachedPreference;
  const stored = readKv(SEASONAL_DECOR_STORAGE_KEY);
  cachedPreference = isSeasonalDecorPreference(stored) ? stored : DEFAULT_SEASONAL_DECOR_PREFERENCE;
  return cachedPreference;
}

export function saveSeasonalDecorPreference(preference: SeasonalDecorPreference): void {
  cachedPreference = preference;
  writeKv(SEASONAL_DECOR_STORAGE_KEY, preference);
  preferenceListeners.forEach((listener) => listener());
}

export function subscribeToSeasonalDecorPreference(listener: () => void): () => void {
  preferenceListeners.add(listener);
  return () => {
    preferenceListeners.delete(listener);
  };
}
