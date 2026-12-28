import { router } from "expo-router";
import { rankSettingsSearchEntries } from "@magic-vault/shared";
import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { EmptyState } from "@/components/ui/empty-state";
import { ListGroup } from "@/components/ui/list-group";
import { ListRow } from "@/components/ui/list-row";
import { useSettingsSearchEntries } from "@/features/settings/api/use-settings-search-entries";
import type { SettingsSearchResultsProps } from "@/lib/interfaces/settings-search";

export function SettingsSearchResults({ query, sectionLinks }: SettingsSearchResultsProps) {
  const { t } = useTranslation();
  const results = rankSettingsSearchEntries(useSettingsSearchEntries(sectionLinks), query);

  if (results.length === 0) {
    return (
      <View accessibilityLiveRegion="polite">
        <EmptyState icon="search" title={t("settings.search.noResults", { query: query.trim() })} />
      </View>
    );
  }
  return (
    <ListGroup>
      {results.map((entry) => (
        <ListRow
          key={entry.key}
          icon={entry.icon}
          title={entry.title}
          subtitle={entry.context}
          onPress={() => router.push(entry.path)}
        />
      ))}
    </ListGroup>
  );
}
