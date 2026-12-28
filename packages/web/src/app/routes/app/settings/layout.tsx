import {
  MOBILE_ACCOUNT_PATH,
  MOBILE_NAV_SCROLL_PADDING_CLASS,
} from "@/lib/constants/nav";
import { cn } from "@/lib/utils";
import { MobilePageHeader } from "@/components/mobile-page-header";
import { SettingsSearchTargetProvider } from "@/components/settings-search-target-provider";
import { SettingsPageShell } from "@/components/settings-page-shell";
import { useBillingCheckoutReturn } from "@/features/billing/api/use-billing-checkout-return";
import { useIsMobile } from "@/hooks/use-is-mobile";
import { useSettingsSections } from "@/hooks/use-settings-sections";
import { SETTINGS_PATHS } from "@/lib/constants/settings";
import { useTranslation } from "react-i18next";
import { Outlet, useLocation } from "react-router-dom";

export default function SettingsLayout() {
  const { t } = useTranslation("settings");
  const { pathname } = useLocation();
  const isMobile = useIsMobile();
  const sections = useSettingsSections();
  useBillingCheckoutReturn();

  const current = sections.find(
    (section) => pathname === `${SETTINGS_PATHS.root}/${section.path}`,
  );

  if (isMobile) {
    return (
      <div className="flex min-h-0 flex-1 flex-col">
        {current ? (
          <MobilePageHeader
            title={t(current.labelKey)}
            subtitle={t(current.introKey)}
            backTo={SETTINGS_PATHS.root}
          />
        ) : (
          <MobilePageHeader
            title={t("title")}
            subtitle={t("subtitle")}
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
            <SettingsSearchTargetProvider>
              <Outlet />
            </SettingsSearchTargetProvider>
          </div>
        </div>
      </div>
    );
  }

  return (
    <SettingsPageShell
      key={pathname}
      searchScope={{ area: "settings", page: current?.path }}
      title={current ? t(current.labelKey) : t("title")}
      description={current ? t(current.introKey) : t("subtitle")}
      backTo={current && SETTINGS_PATHS.root}
      backLabel={t("title")}
    >
      <Outlet />
    </SettingsPageShell>
  );
}
