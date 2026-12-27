import { SETTINGS_TAB_PARAM } from "@/lib/constants/settings";
import {
  SETTINGS_SEARCH_DEFINITIONS,
  SETTINGS_SEARCH_MIN_SETTINGS_ON_PAGE,
} from "@/lib/constants/settings-search";
import type {
  BuildSettingsSearchEntriesInput,
  SettingsSearchDefinition,
  SettingsSearchEntry,
  SettingsSearchScope,
} from "@/lib/interfaces/settings-search";

function pagePathOf(definition: SettingsSearchDefinition, usesRegroupedSettings: boolean): string {
  return (!usesRegroupedSettings && definition.ungroupedPage) || definition.page;
}

export function canSearchSettingsIn(scope: SettingsSearchScope, usesRegroupedSettings: boolean): boolean {
  if (!scope.page) return true;
  const settingsOnPage = SETTINGS_SEARCH_DEFINITIONS.filter(
    (definition) =>
      definition.area === scope.area && pagePathOf(definition, usesRegroupedSettings) === scope.page,
  );
  return settingsOnPage.length >= SETTINGS_SEARCH_MIN_SETTINGS_ON_PAGE;
}

export function buildSettingsSearchEntries({
  scope,
  pages,
  definitions,
  usesRegroupedSettings,
  translate,
  isShown,
}: BuildSettingsSearchEntriesInput): SettingsSearchEntry[] {
  const pageEntries = scope.page
    ? []
    : pages.map((page) => ({
        key: page.to,
        to: page.to,
        icon: page.icon,
        title: page.label,
        context: "",
        otherTexts: [page.description],
        heading: null,
      }));
  const settingEntries = definitions.flatMap((definition) => {
    if (definition.area !== scope.area || !isShown(definition)) return [];
    const isUngrouped = definition.area === "settings" && !usesRegroupedSettings;
    const pagePath = pagePathOf(definition, usesRegroupedSettings);
    if (scope.page && scope.page !== pagePath) return [];
    const page = pages.find((candidate) => candidate.path === pagePath);
    if (!page) return [];
    const tab = isUngrouped ? undefined : definition.tab;
    const tabLabel = !isUngrouped && definition.tabLabelKey ? translate(definition.tabLabelKey) : "";
    const heading = translate(definition.headingKey);
    const descriptionKey = definition.headingKey.replace(/\.(heading|title)$/, ".description");
    return [
      {
        key: `${definition.area}/${definition.headingKey}`,
        to: tab ? `${page.to}?${SETTINGS_TAB_PARAM}=${tab}` : page.to,
        icon: page.icon,
        title: heading,
        context: [scope.page ? "" : page.label, tabLabel].filter(Boolean).join(" · "),
        otherTexts: [
          ...(definition.textKeys ?? []).map(translate),
          descriptionKey === definition.headingKey ? "" : translate(descriptionKey),
        ],
        heading,
      },
    ];
  });
  return [...pageEntries, ...settingEntries];
}
