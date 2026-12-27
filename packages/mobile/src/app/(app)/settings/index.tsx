import { router } from "expo-router";
import { useState } from "react";
import { View } from "react-native";
import { useTranslation } from "react-i18next";
import { EmptyState } from "@/components/ui/empty-state";
import { ListGroup } from "@/components/ui/list-group";
import { ListRow } from "@/components/ui/list-row";
import { SectionHeader } from "@/components/ui/section-header";
import { DevicePreferencesSection } from "@/features/settings/components/device-preferences-section";
import { SPACING } from "@/lib/constants/theme";
import { PageHeader } from "@/components/ui/page-header";
import { Screen } from "@/components/ui/screen";
import { SearchInput } from "@/components/ui/search-input";
import { useHasBusinessTools } from "@/features/business/api/use-has-business-tools";
import { useLedRulesEnabled } from "@/features/led-rules/api/use-led-rules-enabled";
import { useLookingForListEnabled } from "@/features/looking-for/api/use-looking-for-list-enabled";
import { useMarketplaceSyncEnabled } from "@/features/marketplaces/api/use-marketplace-sync-enabled";
import { useCsvExportTemplatesEnabled } from "@/features/csv-export-templates/api/use-csv-export-templates-enabled";
import { useActiveOrg } from "@/hooks/use-org";
import { EXPORTS_SETTINGS_KEY } from "@/lib/constants/csv-export-templates";
import { LOOKING_FOR_SETTINGS_KEY } from "@/lib/constants/looking-for";
import { useSettingsSearchEnabled } from "@/features/settings/api/use-settings-search-enabled";
import { SettingsSearchResults } from "@/features/settings/components/settings-search-results";
import { useSettingsRegroupEnabled } from "@/features/settings/api/use-settings-regroup-enabled";
import { settingsSectionLinks } from "@/features/settings/lib/settings-section-links";
import {
  BUSINESS_PRICING_SETTINGS_KEY,
  MARKETPLACES_SETTINGS_KEY,
  SETTINGS_SECTION_GROUPS,
} from "@/lib/constants/settings";

export default function SettingsHubScreen() {
  const { t } = useTranslation();
  const org = useActiveOrg();
  const hasBusinessTools = useHasBusinessTools();
  const isLedRulesEnabled = useLedRulesEnabled();
  const isSettingsRegroupEnabled = useSettingsRegroupEnabled();
  const isLookingForListEnabled = useLookingForListEnabled();
  const isMarketplaceSyncEnabled = useMarketplaceSyncEnabled();
  const isExportsEnabled = useCsvExportTemplatesEnabled();
  const [searchQuery, setSearchQuery] = useState("");
  const needle = searchQuery.trim().toLowerCase();
  const findsSingleSettings = useSettingsSearchEnabled();
  const availableLinks = settingsSectionLinks(isLedRulesEnabled, isSettingsRegroupEnabled).filter(
    (section) =>
      (!hasBusinessTools || section.key !== BUSINESS_PRICING_SETTINGS_KEY) &&
      (isLookingForListEnabled || section.key !== LOOKING_FOR_SETTINGS_KEY) &&
      (isExportsEnabled || section.key !== EXPORTS_SETTINGS_KEY) &&
      (isMarketplaceSyncEnabled || section.key !== MARKETPLACES_SETTINGS_KEY),
  );
  const showsSearchResults = findsSingleSettings && needle !== "";
  const sectionLinks = showsSearchResults
    ? []
    : availableLinks.filter(
        (section) =>
          !needle ||
          t(`settings.sections.${section.key}.title`).toLowerCase().includes(needle) ||
          t(`settings.sections.${section.key}.description`).toLowerCase().includes(needle),
      );
  return (
    <Screen header={<PageHeader title={t("settings.title")} subtitle={org?.name ?? t("settings.subtitle")} onBack={() => router.back()} />}>
      <SearchInput
        value={searchQuery}
        onChangeText={setSearchQuery}
        placeholder={t("settings.search.placeholder")}
        accessibilityLabel={t("settings.search.placeholder")}
        onClear={() => setSearchQuery("")}
        clearAccessibilityLabel={t("search.clear")}
      />
      {needle ? null : <DevicePreferencesSection />}
      {showsSearchResults ? <SettingsSearchResults query={searchQuery} sectionLinks={availableLinks} /> : null}
      {needle && !showsSearchResults && sectionLinks.length === 0 ? (
        <View accessibilityLiveRegion="polite">
          <EmptyState icon="search" title={t("settings.search.noResults", { query: searchQuery.trim() })} />
        </View>
      ) : null}
      {SETTINGS_SECTION_GROUPS.map((group) => {
        const groupLinks = sectionLinks.filter((section) => section.group === group);
        if (groupLinks.length === 0) return null;
        return (
          <View key={group} style={{ gap: SPACING.sm }}>
            <SectionHeader title={t(`settings.groups.${group}`)} />
            <ListGroup>
              {groupLinks.map((section) => (
                <ListRow
                  key={section.path}
                  icon={section.icon}
                  title={t(`settings.sections.${section.key}.title`)}
                  subtitle={t(`settings.sections.${section.key}.description`)}
                  onPress={() => router.push(section.path)}
                />
              ))}
            </ListGroup>
          </View>
        );
      })}
    </Screen>
  );
}
