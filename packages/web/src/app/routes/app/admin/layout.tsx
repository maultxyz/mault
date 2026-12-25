import { MobilePageHeader } from "@/components/mobile-page-header";
import { PageIntro } from "@/components/page-intro";
import { SectionNav } from "@/components/section-nav";
import { useBilling } from "@/features/billing/api/use-billing";
import { useIsMobile } from "@/hooks/use-is-mobile";
import {
  MOBILE_ACCOUNT_PATH,
  MOBILE_NAV_SCROLL_PADDING_CLASS,
} from "@/lib/constants/nav";
import { cn } from "@/lib/utils";
import { SettingsSectionLayoutContext } from "@/lib/settings-section-context";
import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { ADMIN_PATH, ADMIN_SECTIONS } from "@/lib/constants/admin";
import { useAdminSections } from "@/hooks/use-admin-sections";

export default function AdminLayout() {
  const { t } = useTranslation("admin");
  const sections = useAdminSections();
  const { isLoading: isLoadingFlags } = useBilling();
  const { pathname } = useLocation();
  const isMobile = useIsMobile();

  const current = ADMIN_SECTIONS.find((section) =>
    pathname.startsWith(`${ADMIN_PATH}/${section.path}`),
  );

  if (isMobile) {
    const isWaitingForFlags = isLoadingFlags && !!current && "mobileFeatureFlag" in current;
    if (current && !isWaitingForFlags && !sections.some((section) => section.path === current.path)) {
      return <Navigate to={ADMIN_PATH} replace />;
    }
    return (
      <div className="flex min-h-0 flex-1 flex-col">
        {current ? (
          <MobilePageHeader
            title={t(current.labelKey)}
            subtitle={t(current.introKey)}
            backTo={ADMIN_PATH}
          />
        ) : (
          <MobilePageHeader
            title={t("page.title")}
            subtitle={t("page.subtitle")}
            backTo={MOBILE_ACCOUNT_PATH}
          />
        )}
        <div
          className={cn(
            "min-h-0 flex-1 overflow-y-auto",
            MOBILE_NAV_SCROLL_PADDING_CLASS,
          )}
        >
          <div className="flex w-full flex-col gap-5 md:gap-2 p-4">
            <SettingsSectionLayoutContext value="card">
              <Outlet />
            </SettingsSectionLayoutContext>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col flex-1 min-h-0 overflow-hidden lg:grid lg:grid-cols-12">
      <SectionNav
        title={t("page.title")}
        subtitle={t("page.subtitle")}
        items={sections.map((section, index) => ({
          groupLabel:
            sections[index - 1]?.group !== section.group
              ? t(`groups.${section.group}`)
              : undefined,
          to: section.path,
          icon: <section.icon size={16} />,
          label: t(section.labelKey),
        }))}
        className="lg:col-span-2"
      />

      <div className="flex-1 lg:col-span-10 min-h-0 lg:h-full overflow-y-auto">
        <div className="flex flex-col p-4 md:px-3 md:py-2 max-w-4xl w-full gap-4">
          <PageIntro
            isPageHeading
            className="mb-2"
            title={current ? t(current.labelKey) : t("page.title")}
            description={current ? t(current.introKey) : t("page.subtitle")}
          />
          <SettingsSectionLayoutContext value="card">
            <Outlet />
          </SettingsSectionLayoutContext>
        </div>
      </div>
    </div>
  );
}
