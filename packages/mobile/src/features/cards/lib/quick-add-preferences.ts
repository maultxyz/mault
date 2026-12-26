import { CARD_CONDITIONS, DEFAULT_CARD_CONDITION } from "@magic-vault/shared";
import { QUICK_ADD_PREFERENCES_KEY } from "@/lib/constants/storage-keys";
import type { QuickAddPreferences } from "@/lib/interfaces/cards";
import { readKvJson, writeKvJson } from "@/lib/storage/kv";

export function readQuickAddPreferences(): QuickAddPreferences {
  const stored = readKvJson<Partial<QuickAddPreferences>>(QUICK_ADD_PREFERENCES_KEY, {});
  return {
    collectionGuid: typeof stored.collectionGuid === "string" ? stored.collectionGuid : null,
    locationGuid: typeof stored.locationGuid === "string" ? stored.locationGuid : null,
    condition: CARD_CONDITIONS.find((condition) => condition === stored.condition) ?? DEFAULT_CARD_CONDITION,
    isFoil: stored.isFoil === true,
  };
}

export function saveQuickAddPreferences(preferences: QuickAddPreferences): void {
  writeKvJson(QUICK_ADD_PREFERENCES_KEY, preferences);
}
