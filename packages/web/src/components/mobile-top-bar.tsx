import { BackgroundTasksTopBarButton } from "@/features/bulk-jobs/components/background-tasks-top-bar-button";
import { OpenIntakeTopBarChip } from "@/features/business/components/open-intake-top-bar-chip";
import { useFeatureFlag } from "@/features/feature-flags/api/use-feature-flag";
import { NotificationsButton } from "@/components/notifications-button";
import { SmallBrandIcon } from "@/components/small-brand-icon";
import { ValidateMatchesButton } from "@/components/validate-matches-button";
import { MobileOrgSwitcher } from "@/features/companies/components/mobile-org-switcher";
import { useMatchValidationsEnabled } from "@/features/match-validations/api/use-match-validations-enabled";
import { MOBILE_ACCOUNT_PATH } from "@/lib/constants/nav";
import { useOrg } from "@/features/companies/api/use-organization";
import { useAuthSession } from "@/lib/auth";
import { getInitials } from "@magic-vault/shared";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";

export function MobileTopBar() {
  const { t } = useTranslation("common");
  const { activeOrg } = useOrg();
  const { data } = useAuthSession();
  const user = data?.user;
  const showsMatchValidations = useMatchValidationsEnabled();
  const showsBackgroundTasks = useFeatureFlag("queuedOperations");

  return (
    <header className="relative flex h-11 shrink-0 items-center gap-1 px-2.5">
      <SmallBrandIcon className="text-black dark:text-white" />
      {activeOrg && (
        <span aria-hidden className="mx-1 h-4 w-px bg-sidebar-border" />
      )}
      <div className="flex min-w-0 flex-1 items-center gap-1">
        <MobileOrgSwitcher />
      </div>
      <OpenIntakeTopBarChip isCompact />
      {showsMatchValidations && <ValidateMatchesButton iconOnly />}
      <NotificationsButton />
      {showsBackgroundTasks && <BackgroundTasksTopBarButton />}
      <Link
        to={MOBILE_ACCOUNT_PATH}
        aria-label={t("mobileTabs.openMenu")}
        className="grid size-8 shrink-0 place-items-center rounded-full"
      >
        <span
          aria-hidden
          className="grid size-7 place-items-center rounded-full bg-primary text-2xs font-semibold text-primary-foreground"
        >
          {getInitials(user?.name ?? user?.email)}
        </span>
      </Link>
    </header>
  );
}
