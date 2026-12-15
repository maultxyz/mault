import {
  MOBILE_ACCOUNT_PATH,
  MOBILE_NAV_SCROLL_PADDING_CLASS,
} from "@/lib/constants/nav";
import { cn } from "@/lib/utils";
import { MobilePageHeader } from "@/components/mobile-page-header";
import { PageIntro } from "@/components/page-intro";
import { SectionNav } from "@/components/section-nav";
import { useBillingCheckoutReturn } from "@/features/billing/api/use-billing-checkout-return";
import { useIsMobile } from "@/hooks/use-is-mobile";
import { usePlanLockedPath } from "@/hooks/use-plan-locked-path";
import { useSettingsSections } from "@/hooks/use-settings-sections";
import { useFeatureFlag } from "@/features/feature-flags/api/use-feature-flag";
import { SETTINGS_PATHS } from "@/lib/constants/settings";
import { useTranslation } from "react-i18next";
import { Outlet, useLocation } from "react-router-dom";

export default function SettingsLayout() {
  const { t } = useTranslation("settings");
  const { pathname } = useLocation();
  const isMobile = useIsMobile();
  const sections = useSettingsSections();
  const isRegrouped = useFeatureFlag("settingsRegroup");
  const { planLockFor } = usePlanLockedPath();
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
            <Outlet />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col flex-1 min-h-0 overflow-hidden lg:grid lg:grid-cols-12">
      <SectionNav
        title={t("title")}
        subtitle={t("subtitle")}
        items={sections.map((section, index) => {
          const lock = planLockFor(`${SETTINGS_PATHS.root}/${section.path}`);
          const startsGroup = isRegrouped && sections[index - 1]?.group !== section.group;
          return {
            groupLabel: startsGroup ? t(`groups.${section.group}`) : undefined,
            to: section.path,
            icon: <section.icon size={16} />,
            label: t(section.labelKey),
            lockTag: lock?.tag,
            disabled: lock?.isDisabled,
          };
        })}
        className="lg:col-span-2"
      />

      <div className="flex-1 lg:col-span-10 min-h-0 lg:h-full overflow-y-auto">
        <div className="flex flex-col p-4 md:px-3 md:py-2 max-w-4xl w-full gap-4">
          <PageIntro
            isPageHeading
            className="mb-2"
            title={current ? t(current.labelKey) : t("title")}
            description={
              current ? t(current.introKey) : t("subtitle")
            }
          />
          <Outlet />
        </div>
      </div>
    </div>
  );
}
