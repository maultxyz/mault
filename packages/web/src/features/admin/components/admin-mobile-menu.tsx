import { MobileSection } from "@/components/mobile-section";
import { useAdminSections } from "@/hooks/use-admin-sections";
import { ADMIN_PATH, ADMIN_SECTION_GROUPS } from "@/lib/constants/admin";
import {
  MOBILE_ICON_TILE_CLASS,
  MOBILE_LIST_CLASS,
  MOBILE_LIST_ROW_CLASS,
} from "@/lib/constants/nav";
import { IconChevronRight } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";

export function AdminMobileMenu() {
  const { t } = useTranslation("admin");
  const { t: tCommon } = useTranslation("common");
  const sections = useAdminSections();

  return (
    <nav aria-label={tCommon("a11y.adminNavigation")} className="flex flex-col gap-4">
      {ADMIN_SECTION_GROUPS.map((group) => {
        const groupSections = sections.filter((section) => section.group === group);
        if (groupSections.length === 0) return null;
        return (
          <MobileSection key={group} title={t(`groups.${group}`)}>
            <div className={MOBILE_LIST_CLASS}>
              {groupSections.map((section) => (
                <Link
                  key={section.path}
                  to={`${ADMIN_PATH}/${section.path}`}
                  className={MOBILE_LIST_ROW_CLASS}
                >
                  <span className={MOBILE_ICON_TILE_CLASS}>
                    <section.icon className="size-4" />
                  </span>
                  <span className="min-w-0 flex-1 truncate">{t(section.labelKey)}</span>
                  <IconChevronRight className="size-4 shrink-0 text-foreground/70" />
                </Link>
              ))}
            </div>
          </MobileSection>
        );
      })}
    </nav>
  );
}
