import { REGROUPED_SETTINGS_SECTION_LINKS, SETTINGS_SECTION_LINKS } from "@/lib/constants/settings";
import type { SettingsSectionLink } from "@/lib/interfaces/settings";

export function settingsSectionLinks(isLedRulesEnabled: boolean, isRegrouped: boolean): SettingsSectionLink[] {
  return (isRegrouped ? REGROUPED_SETTINGS_SECTION_LINKS : SETTINGS_SECTION_LINKS).map((section) =>
    isLedRulesEnabled && section.keyWithLedRules ? { ...section, key: section.keyWithLedRules } : section,
  );
}
