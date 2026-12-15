import { SETTINGS_SECTION_LINKS } from "@/lib/constants/settings";
import type { SettingsSectionLink } from "@/lib/interfaces/settings";

export function settingsSectionLinks(isLedRulesEnabled: boolean): SettingsSectionLink[] {
  return SETTINGS_SECTION_LINKS.map((section) =>
    isLedRulesEnabled && section.keyWithLedRules ? { ...section, key: section.keyWithLedRules } : section,
  );
}
