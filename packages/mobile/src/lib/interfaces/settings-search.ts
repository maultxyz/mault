import type { FeatureFlagKey, SettingsSearchText } from "@magic-vault/shared";
import type { SettingsSectionLink } from "@/lib/interfaces/settings";

export type SettingsSearchCondition = "businessTools" | "hosted" | "selfHosted" | "sorterLeds" | "manapool" | "fullResolutionPhotos";

export interface SettingsSearchDefinition {
  path: SettingsSectionLink["path"];
  ungroupedPath?: SettingsSectionLink["path"];
  titleKey: string;
  textKeys?: readonly string[];
  featureFlag?: FeatureFlagKey;
  condition?: SettingsSearchCondition;
}

export interface SettingsSearchEntry extends SettingsSearchText {
  key: string;
  path: SettingsSectionLink["path"];
  icon: SettingsSectionLink["icon"];
}

export interface SettingsSearchResultsProps {
  query: string;
  sectionLinks: readonly SettingsSectionLink[];
}
