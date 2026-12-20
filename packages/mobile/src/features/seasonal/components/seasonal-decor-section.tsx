import { isSeasonalDecorPreference, SEASONAL_DECOR_PREFERENCES } from "@magic-vault/shared";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { OptionSheet } from "@/components/ui/option-sheet";
import { SelectField } from "@/components/ui/select-field";
import { SettingsSection } from "@/features/settings/components/settings-section";
import { useSeasonalDecorPreference } from "@/hooks/use-seasonal-theme";
import { SEASONAL_DECOR_PREFERENCE_LABEL_KEYS } from "@/lib/constants/seasonal";

export function SeasonalDecorSection() {
  const { t } = useTranslation();
  const { preference, setPreference } = useSeasonalDecorPreference();
  const [isSheetOpen, setIsSheetOpen] = useState(false);
  const label = t("account.profile.seasonalDecor.label");
  return (
    <SettingsSection
      title={t("account.profile.seasonalDecor.heading")}
      description={t("account.profile.seasonalDecor.description")}
      badge={t("settings.groups.device")}
    >
      <SelectField
        accessibilityLabel={label}
        value={t(SEASONAL_DECOR_PREFERENCE_LABEL_KEYS[preference])}
        placeholder={label}
        onPress={() => setIsSheetOpen(true)}
      />
      <OptionSheet
        visible={isSheetOpen}
        title={label}
        options={SEASONAL_DECOR_PREFERENCES.map((option) => ({
          value: option,
          label: t(SEASONAL_DECOR_PREFERENCE_LABEL_KEYS[option]),
        }))}
        selected={[preference]}
        onSelect={(value) => {
          if (isSeasonalDecorPreference(value)) setPreference(value);
          setIsSheetOpen(false);
        }}
        onClose={() => setIsSheetOpen(false)}
      />
    </SettingsSection>
  );
}
