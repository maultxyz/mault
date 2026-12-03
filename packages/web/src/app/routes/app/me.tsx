import { ConfirmDialog } from "@/components/confirm-dialog";
import { getInitials } from "@magic-vault/shared";
import { MobileIconBadge } from "@/components/mobile-icon-badge";
import { MobileListRow } from "@/components/mobile-list-row";
import { PlanLockTag } from "@/components/plan-lock-tag";
import { MobilePageHeader } from "@/components/mobile-page-header";
import { MobileSection } from "@/components/mobile-section";
import { MobileSegmentedControl } from "@/components/mobile-segmented-control";
import { useSignOut } from "@/features/account/api/use-sign-out";
import { useHasBusinessTools } from "@/features/business/api/use-has-business-tools";
import { useFeatureFlag } from "@/features/feature-flags/api/use-feature-flag";
import { useOrg } from "@/features/companies/api/use-organization";
import { usePublishedOrgProfileUrl } from "@/features/org-profile/api/use-published-org-profile-url";
import { useIsMobile } from "@/hooks/use-is-mobile";
import { usePlanLockedPath } from "@/hooks/use-plan-locked-path";
import { useAuthSession } from "@/lib/auth";
import { LANGUAGE_NATIVE_NAMES } from "@/lib/constants/languages";
import {
  MOBILE_HOME_PATH,
  MOBILE_LIST_CLASS,
  MOBILE_NAV_SCROLL_PADDING_CLASS,
  MOBILE_PAGE_BODY_CLASS,
  MOBILE_SETUP_PATH,
  THEME_OPTIONS,
} from "@/lib/constants/nav";
import { SETTINGS_PATHS } from "@/lib/constants/settings";
import { ADMIN_PATH } from "@/lib/constants/admin";
import { useRole } from "@/hooks/use-role";
import { STATS_PATH } from "@/lib/constants/stats";
import { MACHINES_ROUTE_PATH } from "@/lib/constants/machines";
import { SORTING_RULES_PATH } from "@/lib/constants/bins";
import { INTAKE_PATH } from "@/lib/constants/business";
import type { SupportedLanguage } from "@/lib/interfaces/languages";
import type { ThemeOption } from "@/lib/interfaces/nav";
import { cn } from "@/lib/utils";
import {
  IconActivityHeartbeat,
  IconArrowsSplit2,
  IconDatabaseCog,
  IconCash,
  IconChartBar,
  IconDeviceDesktopAnalytics,
  IconFileText,
  IconHelpCircle,
  IconLanguage,
  IconLogout,
  IconSettings,
  IconShieldCheck,
  IconSparkles,
  IconUserCircle,
  IconWorld,
} from "@tabler/icons-react";
import { WHATS_NEW_PATH } from "@/lib/constants/feature-highlights";
import { MARKETING_PAGE_PATHS } from "@/lib/constants/marketing-pages";
import { useTheme } from "next-themes";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Navigate } from "react-router-dom";

export default function MePage() {
  const { t, i18n } = useTranslation("common");
  const { t: tCompanies } = useTranslation("companies");
  const { t: tSettings } = useTranslation("settings");
  const { t: tHealth } = useTranslation("health");
  const { isStaff } = useRole();
  const isMobile = useIsMobile();
  const { data } = useAuthSession();
  const { orgs, activeOrg, setActiveOrg } = useOrg();
  const { theme, setTheme } = useTheme();
  const signOut = useSignOut();
  const [isConfirmingSignOut, setIsConfirmingSignOut] = useState(false);
  const { planLockFor } = usePlanLockedPath();
  const intakeLock = planLockFor(INTAKE_PATH);
  const hasBusinessTools = useHasBusinessTools();
  const publicProfileUrl = usePublishedOrgProfileUrl();
  const isSetupGuideEnabled = useFeatureFlag("mobileSetupGuide");

  if (!isMobile) return <Navigate to={SETTINGS_PATHS.root} replace />;

  const name = data?.user?.name ?? undefined;
  const email = data?.user?.email;
  const language = i18n.language as SupportedLanguage;

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <MobilePageHeader title={t("mobileTabs.more")} backTo={MOBILE_HOME_PATH} />
      <div
        className={cn(
          "min-h-0 flex-1 overflow-y-auto",
          MOBILE_NAV_SCROLL_PADDING_CLASS,
        )}
      >
        <div className={MOBILE_PAGE_BODY_CLASS}>
          <div className="flex items-center gap-3 rounded-card bg-card p-4 md:p-2.5">
            <span className="grid size-10 shrink-0 place-items-center rounded-full bg-primary text-sm font-semibold text-primary-foreground">
              {getInitials(name)}
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-foreground">
                {name || email}
              </p>
              {name && email && (
                <p className="truncate text-xs text-foreground/70">{email}</p>
              )}
              {orgs.length === 1 && (
                <p className="truncate text-xs text-foreground/70">{orgs[0].name}</p>
              )}
            </div>
          </div>

          {orgs.length > 1 && (
            <MobileSection title={tCompanies("orgSwitcher.organizations")}>
              <div className={MOBILE_LIST_CLASS}>
                {orgs.map((org) => {
                  const isActive = org.id === activeOrg?.id;
                  return (
                    <MobileListRow
                      key={org.id}
                      label={org.name}
                      selected={isActive}
                      leading={
                        <MobileIconBadge
                          className={
                            isActive
                              ? "bg-primary text-primary-foreground"
                              : undefined
                          }
                        >
                          {org.name[0]?.toUpperCase()}
                        </MobileIconBadge>
                      }
                      onClick={() => {
                        if (!isActive) void setActiveOrg(org.id);
                      }}
                    />
                  );
                })}
              </div>
            </MobileSection>
          )}

          <div className={MOBILE_LIST_CLASS}>
            <MobileListRow
              icon={<IconSettings />}
              label={t("nav.settings")}
              to={SETTINGS_PATHS.root}
            />
            {publicProfileUrl && (
              <MobileListRow
                icon={<IconWorld />}
                label={t("userMenu.viewPublicProfile")}
                href={publicProfileUrl}
              />
            )}
            <MobileListRow
              icon={<IconUserCircle />}
              label={t("breadcrumb.account")}
              to="/app/account/settings"
            />
            <MobileListRow
              icon={<IconLanguage />}
              label={tSettings("appearance.language")}
              value={LANGUAGE_NATIVE_NAMES[language] ?? language}
              to={SETTINGS_PATHS.general}
            />
            <MobileListRow
              icon={<IconArrowsSplit2 />}
              label={t("nav.sortingRules")}
              to={SORTING_RULES_PATH}
            />
            <MobileListRow
              icon={<IconChartBar />}
              label={t("nav.stats")}
              to={STATS_PATH}
            />
            <MobileListRow
              icon={<IconDeviceDesktopAnalytics />}
              label={t("nav.machines")}
              to={MACHINES_ROUTE_PATH}
            />
            {!hasBusinessTools && (
              <MobileListRow
                icon={<IconCash />}
                label={t("nav.intake")}
                to={INTAKE_PATH}
                disabled={intakeLock?.isDisabled}
                trailing={intakeLock && <PlanLockTag label={intakeLock.tag} />}
              />
            )}
            <MobileListRow
              icon={<IconActivityHeartbeat />}
              label={tHealth("title")}
              to="/app/health"
            />
            {isStaff && (
              <MobileListRow
                icon={<IconDatabaseCog />}
                label={t("nav.admin")}
                to={ADMIN_PATH}
              />
            )}
          </div>

          <MobileSection title={t("mobileMenu.theme")}>
            <MobileSegmentedControl
              label={t("mobileMenu.theme")}
              items={THEME_OPTIONS.map((option) => ({
                key: option,
                label: t(`theme.${option}`),
              }))}
              value={(theme ?? "system") as ThemeOption}
              onChange={setTheme}
            />
          </MobileSection>

          <MobileSection title={t("mobileMenu.about")}>
            <div className={MOBILE_LIST_CLASS}>
              <MobileListRow
                icon={<IconSparkles />}
                label={t("featureHighlights.title")}
                description={t("featureHighlights.entrySubtitle")}
                to={WHATS_NEW_PATH}
              />
              {isSetupGuideEnabled && activeOrg && (
                <MobileListRow
                  icon={<IconHelpCircle />}
                  label={t("mobileMenu.setupGuide")}
                  description={t("mobileMenu.setupGuideDescription")}
                  to={MOBILE_SETUP_PATH}
                />
              )}
              <MobileListRow
                icon={<IconShieldCheck />}
                label={t("mobileMenu.privacyPolicy")}
                to={MARKETING_PAGE_PATHS.privacy}
              />
              <MobileListRow
                icon={<IconFileText />}
                label={t("mobileMenu.termsOfUse")}
                to={MARKETING_PAGE_PATHS.terms}
              />
            </div>
          </MobileSection>

          <div className={MOBILE_LIST_CLASS}>
            <MobileListRow
              icon={<IconLogout />}
              label={t("userMenu.signOut")}
              destructive
              onClick={() => setIsConfirmingSignOut(true)}
            />
          </div>
          <ConfirmDialog
            open={isConfirmingSignOut}
            onOpenChange={setIsConfirmingSignOut}
            title={t("userMenu.signOutConfirmTitle")}
            description={t("userMenu.signOutConfirmDescription")}
            confirmLabel={t("userMenu.signOut")}
            cancelLabel={t("actions.cancel")}
            destructive
            onConfirm={() => {
              setIsConfirmingSignOut(false);
              void signOut();
            }}
          />

          <p className="text-center text-xs text-foreground/70">
            v{__APP_VERSION__}
          </p>
        </div>
      </div>
    </div>
  );
}
