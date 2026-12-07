import { MobileSection } from "@/components/mobile-section";
import { PlanLockTag } from "@/components/plan-lock-tag";
import { usePlanLockedPath } from "@/hooks/use-plan-locked-path";
import { useSettingsSections } from "@/hooks/use-settings-sections";
import { cn } from "@/lib/utils";
import {
  MOBILE_ICON_TILE_CLASS,
  MOBILE_LIST_CLASS,
  MOBILE_LIST_ROW_CLASS,
} from "@/lib/constants/nav";
import { SETTINGS_PATHS, SETTINGS_SECTION_GROUPS } from "@/lib/constants/settings";
import { IconChevronRight } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";

export function SettingsMobileMenu() {
  const { t } = useTranslation("settings");
  const { t: tCommon } = useTranslation("common");
  const sections = useSettingsSections();
  const { planLockFor } = usePlanLockedPath();

  return (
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
  );
}
