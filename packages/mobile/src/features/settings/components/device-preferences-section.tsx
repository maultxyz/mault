import { useState } from "react";
import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { AppText } from "@/components/ui/app-text";
import { ListGroup } from "@/components/ui/list-group";
import { ListRow } from "@/components/ui/list-row";
import { OptionSheet } from "@/components/ui/option-sheet";
import { SectionHeader } from "@/components/ui/section-header";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { Surface } from "@/components/ui/surface";
import { useLanguagePreference } from "@/hooks/use-language-preference";
import { useThemePreference } from "@/hooks/use-theme-preference";
import { APP_LANGUAGES, LANGUAGE_NAMES } from "@/lib/constants/i18n";
import { SPACING } from "@/lib/constants/theme";
import { THEME_PREFERENCES } from "@/lib/constants/ui";
import type { LanguagePreference } from "@/lib/interfaces/i18n";
import type { ThemePreference } from "@/lib/interfaces/theme";

export function DevicePreferencesSection() {
  const { t } = useTranslation();
  const [themePreference, setThemePreference] = useThemePreference();
  const [languagePreference, setLanguagePreference] = useLanguagePreference();
  const [languageOpen, setLanguageOpen] = useState(false);

  return (
    <View style={{ gap: SPACING.sm }}>
      <SectionHeader title={t("settings.groups.device")} />
      <Surface>
        <SegmentedControl<ThemePreference>
          value={themePreference}
          onChange={setThemePreference}
          options={THEME_PREFERENCES.map((value) => ({ value, label: t(`account.themes.${value}`) }))}
        />
      </Surface>
      <ListGroup>
        <ListRow
          icon="language"
          title={t("account.language")}
          value={languagePreference === "system" ? t("account.languageSystem") : LANGUAGE_NAMES[languagePreference]}
          onPress={() => setLanguageOpen(true)}
        />
      </ListGroup>
      <AppText size="xs" tone="secondary" style={{ paddingHorizontal: SPACING.xs }}>
        {t("settings.deviceOnlyDescription")}
      </AppText>
      <OptionSheet
        visible={languageOpen}
        title={t("account.language")}
        options={[
          { value: "system", label: t("account.languageSystem") },
          ...APP_LANGUAGES.map((lang) => ({ value: lang, label: LANGUAGE_NAMES[lang] })),
        ]}
        selected={[languagePreference]}
        onSelect={(value) => {
          setLanguageOpen(false);
          setLanguagePreference(value as LanguagePreference);
        }}
        onClose={() => setLanguageOpen(false)}
      />
    </View>
  );
}
