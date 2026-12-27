import { DeferredSearchInput } from "@/components/deferred-search-input";
import { EmptyState } from "@/components/empty-state";
import { MobileSection } from "@/components/mobile-section";
import { PlanLockTag } from "@/components/plan-lock-tag";
import { MobileSettingsSearchResults } from "@/components/mobile-settings-search-results";
import { useFeatureFlag } from "@/features/feature-flags/api/use-feature-flag";
import { usePlanLockedPath } from "@/hooks/use-plan-locked-path";
import { useSettingsSections } from "@/hooks/use-settings-sections";
import { cn } from "@/lib/utils";
import {
  MOBILE_ICON_TILE_CLASS,
  MOBILE_LIST_CLASS,
  MOBILE_LIST_ROW_CLASS,
} from "@/lib/constants/nav";
import { SETTINGS_PATHS, SETTINGS_SECTION_GROUPS } from "@/lib/constants/settings";
import { IconChevronRight, IconSearch } from "@tabler/icons-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";

export function SettingsMobileMenu() {
  const { t } = useTranslation("settings");
  const { t: tCommon } = useTranslation("common");
  const allSections = useSettingsSections();
  const { planLockFor } = usePlanLockedPath();
  const [searchQuery, setSearchQuery] = useState("");
  const findsSingleSettings = useFeatureFlag("settingsSearch");
  const needle = searchQuery.trim().toLowerCase();
  const sections = needle
    ? allSections.filter((section) =>
        t(section.labelKey).toLowerCase().includes(needle),
      )
    : allSections;

  const searchInput = (
    <DeferredSearchInput
      value={searchQuery}
      onValueChange={setSearchQuery}
      placeholder={t("mobileMenu.searchPlaceholder")}
      delayMs={0}
      variant="mobile"
    />
  );

  if (findsSingleSettings && needle) {
    return (
      <div className="flex flex-col gap-4">
        {searchInput}
        <MobileSettingsSearchResults query={searchQuery} />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      {searchInput}
      {sections.length === 0 && (
        <div role="status">
          <EmptyState
            icon={IconSearch}
            title={t("mobileMenu.noResults", { query: searchQuery.trim() })}
          />
        </div>
      )}
    <nav
      aria-label={tCommon("a11y.settingsNavigation")}
      className="flex flex-col gap-4"
    >
      {SETTINGS_SECTION_GROUPS.map((group) => {
        const groupSections = sections.filter(
          (section) => section.group === group,
        );
        if (groupSections.length === 0) return null;
        return (
          <MobileSection key={group} title={t(`groups.${group}`)}>
            <div className={MOBILE_LIST_CLASS}>
              {groupSections.map((section) => {
        const path = `${SETTINGS_PATHS.root}/${section.path}`;
        const lock = planLockFor(path);
        return (
          <Link
            key={section.path}
            to={path}
            aria-disabled={lock?.isDisabled ? true : undefined}
            onClick={
              lock?.isDisabled ? (event) => event.preventDefault() : undefined
            }
            className={cn(
              MOBILE_LIST_ROW_CLASS,
              lock?.isDisabled && "pointer-events-none opacity-50",
            )}
          >
            <span className={MOBILE_ICON_TILE_CLASS}>
              <section.icon className="size-4" />
            </span>
            <span className="min-w-0 flex-1 truncate">
              {t(section.labelKey)}
            </span>
            {lock ? (
              <PlanLockTag label={lock.tag} />
            ) : (
              <IconChevronRight className="size-4 shrink-0 text-foreground/70" />
            )}
          </Link>
        );
              })}
            </div>
          </MobileSection>
        );
      })}
    </nav>
    </div>
  );
}
