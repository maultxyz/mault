import { DividedRowsSkeleton } from "@/components/divided-rows-skeleton";
import { EmptyState } from "@/components/empty-state";
import { LoadErrorCallout } from "@/components/load-error-callout";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Drawer,
  DrawerClose,
  DrawerContent,
  DrawerDescription,
  DrawerHeader,
  DrawerTitle,
} from "@/components/ui/drawer";
import { DynamicDialog } from "@/components/ui/responsive-dialog";
import { useImpersonation } from "@/hooks/use-impersonation";
import { useRole } from "@/hooks/use-role";
import { listAdminOrganizationUsers } from "@/lib/api/admin";
import { ADMIN_ORGANIZATIONS_QUERY_KEY } from "@/lib/constants/admin";
import type { AdminOrganizationDrawerProps } from "@/lib/interfaces/admin";
import { toast } from "@/lib/toast";
import {
  PLATFORM_ADMIN_ROLE,
  PLATFORM_MODERATOR_ROLE,
  type AdminUserSummary,
} from "@magic-vault/shared";
import { IconUserScan, IconUsers, IconX } from "@tabler/icons-react";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";

export function OrganizationUsersDrawer({ organization, onClose }: AdminOrganizationDrawerProps) {
  const { t } = useTranslation("admin");
  const navigate = useNavigate();
  const { start, isImpersonating } = useImpersonation();
  const { isAdmin } = useRole();
  const [target, setTarget] = useState<AdminUserSummary | null>(null);
  const [isStarting, setIsStarting] = useState(false);

  const usersQuery = useQuery({
    queryKey: [...ADMIN_ORGANIZATIONS_QUERY_KEY, organization?.id, "users"],
    queryFn: () => listAdminOrganizationUsers(organization?.id ?? "").then((r) => r.data ?? []),
    enabled: !!organization,
  });

  const blockedReason = (user: AdminUserSummary) =>
    user.role === PLATFORM_ADMIN_ROLE
      ? t("impersonationUsersManager.cannotImpersonateAdmin")
      : user.role === PLATFORM_MODERATOR_ROLE && !isAdmin
        ? t("impersonationUsersManager.cannotImpersonateModerator")
        : null;

  async function handleConfirmImpersonate() {
    if (!target) return;
    setIsStarting(true);
    try {
      await start(target.id);
      setTarget(null);
      onClose();
      navigate("/app");
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : t("impersonationUsersManager.toasts.startError"),
      );
    } finally {
      setIsStarting(false);
    }
  }

  return (
    <>
      <Drawer
        open={!!organization && !target}
        onOpenChange={(open) => {
          if (!open && !target) onClose();
        }}
        direction="right"
      >
        <DrawerContent>
          <DrawerHeader className="flex flex-row items-center justify-between border-b pb-3">
            <div className="flex min-w-0 flex-col">
              <DrawerTitle className="truncate">
                {t("organizations.usersTitle", { name: organization?.name ?? "" })}
              </DrawerTitle>
              <DrawerDescription>{t("organizations.usersDescription")}</DrawerDescription>
            </div>
            <DrawerClose asChild>
              <button
                type="button"
                aria-label={t("common:a11y.close")}
                className="text-foreground/70 hover:text-foreground transition-colors"
              >
                <IconX size={14} />
              </button>
            </DrawerClose>
          </DrawerHeader>

          <div className="flex-1 overflow-y-auto">
            {usersQuery.isLoading ? (
              <DividedRowsSkeleton rows={4} leading="none" rowClassName="p-3" />
            ) : usersQuery.isError && !usersQuery.data ? (
              <div className="p-3">
                <LoadErrorCallout
                  message={t("organizations.usersLoadFailed")}
                  onRetry={() => void usersQuery.refetch()}
                />
              </div>
            ) : usersQuery.data?.length === 0 ? (
              <EmptyState size="compact" icon={IconUsers} title={t("impersonationUsersManager.empty")} />
            ) : (
              <div className="flex flex-col divide-y divide-border">
                {usersQuery.data?.map((user) => (
                  <div key={user.id} className="flex items-center gap-3 p-3">
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <p className="truncate text-sm font-medium">{user.name || user.email}</p>
                        {user.role === PLATFORM_ADMIN_ROLE && (
                          <Badge variant="outline">{t("impersonationUsersManager.adminBadge")}</Badge>
                        )}
                        {user.role === PLATFORM_MODERATOR_ROLE && (
                          <Badge variant="outline">{t("impersonationUsersManager.moderatorBadge")}</Badge>
                        )}
                      </div>
                      <p className="truncate text-xs text-foreground/70">
                        {[user.email, user.orgs[0]?.role].filter(Boolean).join(" · ")}
                      </p>
                    </div>
                    <Button
                      variant="outline"
                      disabled={blockedReason(user) !== null || isImpersonating}
                      title={blockedReason(user) ?? undefined}
                      onClick={() => setTarget(user)}
                    >
                      <IconUserScan />
                      {t("impersonationUsersManager.impersonateButton")}
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </DrawerContent>
      </Drawer>

      <DynamicDialog
        open={!!target}
        onOpenChange={(open) => {
          if (!open) setTarget(null);
        }}
        title={t("impersonationUsersManager.confirmDialog.title")}
        description={t("impersonationUsersManager.confirmDialog.description", {
          email: target?.email ?? "",
        })}
        footer={
          <>
            <Button variant="outline" onClick={() => setTarget(null)}>
              {t("cancel")}
            </Button>
            <Button disabled={isStarting} onClick={() => void handleConfirmImpersonate()}>
              {isStarting ? t("starting") : t("impersonationUsersManager.confirmDialog.confirm")}
            </Button>
          </>
        }
        footerClassName="flex-col-reverse md:flex-row"
      />
    </>
  );
}
