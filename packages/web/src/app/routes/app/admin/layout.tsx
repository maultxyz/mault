import { MobilePageHeader } from "@/components/mobile-page-header";
import { SettingsSearchTargetProvider } from "@/components/settings-search-target-provider";
import { SettingsPageShell } from "@/components/settings-page-shell";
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
              <SettingsSearchTargetProvider>
              <Outlet />
            </SettingsSearchTargetProvider>
            </SettingsSectionLayoutContext>
          </div>
        </div>
      </div>
    );
  }

  return (
    <SettingsPageShell
      key={pathname}
      searchScope={{ area: "admin", page: current?.path }}
      title={current ? t(current.labelKey) : t("page.title")}
      description={current ? t(current.introKey) : t("page.subtitle")}
      backTo={current && ADMIN_PATH}
      backLabel={t("page.title")}
    >
      <Outlet />
    </SettingsPageShell>
  );
}
