import { Button } from "@/components/ui/button";
import { useSignOut } from "@/features/account/api/use-sign-out";
import { useBilling } from "@/features/billing/api/use-billing";
import { useOrg } from "@/features/companies/api/use-organization";
import { SETTINGS_PATHS } from "@/lib/constants/settings";
import { useOrgAccessLock } from "@/lib/org-access-lock";
import { ORGANIZATION_MEMBERSHIP_LIMIT_ERROR_CODE } from "@magic-vault/shared";
import { IconBuilding, IconLock } from "@tabler/icons-react";
import { useId } from "react";
import { useTranslation } from "react-i18next";
import { Link, useLocation } from "react-router-dom";

export function OrgAccessLockScreen() {
  const { t } = useTranslation("common");
  const lock = useOrgAccessLock();
  const { orgs, activeOrg, setActiveOrg } = useOrg();
  const { canManage } = useBilling();
  const { pathname } = useLocation();
  const signOut = useSignOut();
  const titleId = useId();
  const descriptionId = useId();

  if (!lock || !activeOrg || lock.orgId !== activeOrg.id) return null;

  const isMembershipLimit = lock.code === ORGANIZATION_MEMBERSHIP_LIMIT_ERROR_CODE;
  const canMoveToBusiness = isMembershipLimit && canManage;
  if (canMoveToBusiness && pathname === SETTINGS_PATHS.billing) return null;
  const copyKey = isMembershipLimit ? "organizationMembershipLock" : "memberSeatLock";

  const otherOrgs = orgs.filter((org) => org.id !== activeOrg.id);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      aria-describedby={descriptionId}
      className="fixed inset-0 z-lock-screen flex items-center justify-center overflow-y-auto bg-background p-4 pt-[max(1rem,env(safe-area-inset-top))] pb-[max(1rem,env(safe-area-inset-bottom))]"
    >
      <div className="flex w-full max-w-sm flex-col gap-4 animate-in fade-in motion-reduce:animate-none">
        <span className="grid size-10 place-items-center rounded-lg bg-foreground/6">
          <IconLock className="size-5 text-foreground/70" />
        </span>
        <div className="flex flex-col gap-1.5">
          <h1 id={titleId} className="font-heading text-base font-semibold text-foreground">
            {t(`${copyKey}.title`)}
          </h1>
          <p id={descriptionId} className="text-sm text-foreground/70">
            {t(`${copyKey}.description`, {
              count: lock.limit,
              name: activeOrg.name,
            })}
          </p>
          {isMembershipLimit && (
            <p className="text-sm text-foreground/70">
              {canMoveToBusiness
                ? t("organizationMembershipLock.ownerHint", { name: activeOrg.name })
                : t("organizationMembershipLock.memberHint", { name: activeOrg.name })}
            </p>
          )}
        </div>
        {otherOrgs.length > 0 && (
          <div className="flex flex-col gap-1.5">
            <p className="text-xs font-medium text-foreground/70">
              {t("memberSeatLock.switchOrganization")}
            </p>
            {otherOrgs.map((org) => (
              <Button
                key={org.id}
                variant="outline"
                className="justify-start"
                onClick={() => void setActiveOrg(org.id)}
              >
                <IconBuilding />
                <span className="truncate">{org.name}</span>
              </Button>
            ))}
          </div>
        )}
        <div className="flex flex-wrap gap-1.5">
          {canMoveToBusiness && (
            <Button nativeButton={false} render={<Link to={SETTINGS_PATHS.billing} />}>
              {t("organizationMembershipLock.seePlans")}
            </Button>
          )}
          <Button
            variant={canMoveToBusiness ? "outline" : "default"}
            onClick={() => window.location.reload()}
          >
            {t("memberSeatLock.tryAgain")}
          </Button>
          <Button variant="outline" onClick={() => void signOut()}>
            {t("memberSeatLock.signOut")}
          </Button>
        </div>
      </div>
    </div>
  );
}
