import { useSyncExternalStore } from "react";
import {
  seasonalThemeForPreference,
  type SeasonalDecorPreference,
  type SeasonalTheme,
} from "@magic-vault/shared";
import {
  currentSeasonalDecorPreference,
  saveSeasonalDecorPreference,
  subscribeToSeasonalDecorPreference,
} from "@/lib/seasonal-decor-preference";

function serverSeasonalDecorPreference(): SeasonalDecorPreference {
  return "off";
}

export function useSeasonalDecorPreference() {
  const preference = useSyncExternalStore(
    subscribeToSeasonalDecorPreference,
    currentSeasonalDecorPreference,
    serverSeasonalDecorPreference,
  );
  return {
    preference,
    setPreference: saveSeasonalDecorPreference,
  };
}

export function useSeasonalTheme(): SeasonalTheme | null {
  const { preference } = useSeasonalDecorPreference();
  return seasonalThemeForPreference(preference);
}
