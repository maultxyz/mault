import { BrandBadge } from "@/components/brand-badge";
import { NotificationsButton } from "@/components/notifications-button";
import { Button } from "@/components/ui/button";
import { ValidateMatchesButton } from "@/components/validate-matches-button";
import { MATCH_VALIDATIONS_ENABLED } from "@/lib/constants/match-validations";
import { MOBILE_ACCOUNT_PATH } from "@/lib/constants/nav";
import { useOrg } from "@/features/companies/api/use-organization";
import { IconMenu2 } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";
import { Link, useLocation } from "react-router-dom";

export function MobileTopBar() {
  const { activeOrg } = useOrg();
  const { t } = useTranslation("common");
  const { pathname } = useLocation();

  return (
    <header className="relative flex h-11 shrink-0 items-center gap-1 px-2.5">
      <BrandBadge />
      {activeOrg && (
        <span aria-hidden className="mx-1 h-4 w-px bg-sidebar-border" />
      )}
      <div className="flex min-w-0 flex-1 items-center gap-1">
        {activeOrg && (
          <span className="truncate text-sm font-semibold">
            {activeOrg.name}
          </span>
        )}
      </div>
      {MATCH_VALIDATIONS_ENABLED && <ValidateMatchesButton iconOnly />}
      <NotificationsButton />
      <Button
        variant="ghost"
        size="icon-lg"
        nativeButton={false}
        aria-label={t("mobileTabs.more")}
        render={
          <Link
            to={MOBILE_ACCOUNT_PATH}
            aria-current={pathname === MOBILE_ACCOUNT_PATH ? "page" : undefined}
          />
        }
      >
        <IconMenu2 />
      </Button>
    </header>
  );
}
