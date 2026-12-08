import { useSyncExternalStore } from "react";
import { seasonalThemeForPreference, type SeasonalTheme } from "@magic-vault/shared";
import {
  currentSeasonalDecorPreference,
  saveSeasonalDecorPreference,
  subscribeToSeasonalDecorPreference,
} from "@/features/seasonal/lib/seasonal-decor-preference";

export function useSeasonalDecorPreference() {
  const preference = useSyncExternalStore(
    subscribeToSeasonalDecorPreference,
    currentSeasonalDecorPreference,
    currentSeasonalDecorPreference,
  );
  return { preference, setPreference: saveSeasonalDecorPreference };
}

export function useSeasonalTheme(): SeasonalTheme | null {
  const { preference } = useSeasonalDecorPreference();
  return seasonalThemeForPreference(preference);
}
