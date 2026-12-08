import type { SeasonalDecorPreference } from "@magic-vault/shared";

export const SEASONAL_DECOR_PREFERENCE_LABEL_KEYS: Record<SeasonalDecorPreference, string> = {
  auto: "account.profile.seasonalDecor.auto",
  off: "account.profile.seasonalDecor.off",
  newYear: "seasonalThemes.newYear",
  lunarNewYear: "seasonalThemes.lunarNewYear",
  valentines: "seasonalThemes.valentines",
  stPatricks: "seasonalThemes.stPatricks",
  easter: "seasonalThemes.easter",
  independenceDay: "seasonalThemes.independenceDay",
  birthday: "seasonalThemes.birthday",
  halloween: "seasonalThemes.halloween",
  thanksgiving: "seasonalThemes.thanksgiving",
  christmas: "seasonalThemes.christmas",
};
