import type { FeatureFlagKey, SettingsSearchText } from "@magic-vault/shared";
import type { Icon } from "@tabler/icons-react";
import type { ReactNode } from "react";

export type SettingsSearchArea = "settings" | "sorter" | "admin";

export type SettingsSearchCondition =
  | "neonAuth"
  | "localAuth"
  | "hosted"
  | "selfHosted"
  | "businessTools"
  | "platformAdmin"
  | "separateSoundRules"
  | "sorterLeds"
  | "fullResolutionPhotos"
  | "controlCards"
  | "secondAttempt"
  | "scanTiming"
  | "marketplaceListings";

export interface SettingsSearchDefinition {
  area: SettingsSearchArea;
  page: string;
  ungroupedPage?: string;
  tab?: string;
  tabLabelKey?: string;
  headingKey: string;
  textKeys?: readonly string[];
  featureFlag?: FeatureFlagKey;
  condition?: SettingsSearchCondition;
}

export interface SettingsSearchScope {
  area: SettingsSearchArea;
  page?: string;
}

export interface SettingsSearchProps {
  scope: SettingsSearchScope;
}

export interface SettingsSearchPage {
  path: string;
  to: string;
  icon: Icon;
  label: string;
  description: string;
}

export interface SettingsSearchEntry extends SettingsSearchText {
  key: string;
  to: string;
  icon: Icon;
  heading: string | null;
}

export interface SettingsSearchLocationState {
  settingsSearchHeading: string | null;
}

export interface SettingsSearchTarget {
  heading: string | null;
  claim: () => boolean;
}

export interface SettingsSearchTargetProviderProps {
  children: ReactNode;
}

export interface SettingsSearchResultsProps {
  scope: SettingsSearchScope;
  query: string;
  onSelect: (entry: SettingsSearchEntry) => void;
}

export interface MobileSettingsSearchResultsProps {
  query: string;
}

export interface BuildSettingsSearchEntriesInput {
  scope: SettingsSearchScope;
  pages: readonly SettingsSearchPage[];
  definitions: readonly SettingsSearchDefinition[];
  usesRegroupedSettings: boolean;
  translate: (key: string) => string;
  isShown: (definition: SettingsSearchDefinition) => boolean;
}
