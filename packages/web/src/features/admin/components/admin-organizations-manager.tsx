import { DividedRowsSkeleton } from "@/components/divided-rows-skeleton";
import { EmptyState } from "@/components/empty-state";
import { LoadErrorCallout } from "@/components/load-error-callout";
import { SettingsSection } from "@/components/settings-section";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { ImpersonationAuditDrawer } from "@/features/admin/components/impersonation-audit-drawer";
import { OrganizationDeletedItemsDrawer } from "@/features/admin/components/organization-deleted-items-drawer";
import { OrganizationUsersDrawer } from "@/features/admin/components/organization-users-drawer";
import {
  clearImpersonationEndedNotice,
  hasImpersonationEndedNotice,
} from "@/lib/auth/impersonation";
import { Callout } from "@/components/callout";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { searchAdminOrganizations } from "@/lib/api/admin";
import { ADMIN_ORGANIZATIONS_QUERY_KEY } from "@/lib/constants/admin";
import { SEARCH_DEBOUNCE_MS } from "@/lib/constants/timing";
import {
  ADMIN_ORGANIZATIONS_LIMIT,
  DELETED_ITEMS_PLATFORM_ORG_ID,
  type AdminOrganizationSummary,
} from "@magic-vault/shared";
import { IconBuilding, IconClockHour3, IconRestore, IconUsers } from "@tabler/icons-react";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";

export function AdminOrganizationsManager() {
  const { t } = useTranslation("admin");
  const [searchInput, setSearchInput] = useState("");
  const search = useDebouncedValue(searchInput.trim(), SEARCH_DEBOUNCE_MS);
  const [usersOrganization, setUsersOrganization] = useState<AdminOrganizationSummary | null>(null);
  const [deletedOrganization, setDeletedOrganization] = useState<AdminOrganizationSummary | null>(null);
  const [auditOpen, setAuditOpen] = useState(false);
  const [didImpersonationEnd] = useState(hasImpersonationEndedNotice);

  useEffect(clearImpersonationEndedNotice, []);

  const organizationsQuery = useQuery({
    queryKey: [...ADMIN_ORGANIZATIONS_QUERY_KEY, "search", search],
    queryFn: () => searchAdminOrganizations(search).then((r) => r.data ?? []),
    placeholderData: keepPreviousData,
    staleTime: 10_000,
  });
  const organizations = organizationsQuery.data ?? [];
  const platform: AdminOrganizationSummary = {
    id: DELETED_ITEMS_PLATFORM_ORG_ID,
    name: t("organizations.platform"),
    memberCount: 0,
  };

  return (
    <SettingsSection
      heading={t("organizations.heading")}
      description={t("organizations.description")}
      action={
        <Tooltip>
          <TooltipTrigger
            render={
              <Button
                aria-label={t("impersonationUsersManager.viewAuditLog")}
                variant="outline"
                size="icon"
                onClick={() => setAuditOpen(true)}
              >
                <IconClockHour3 />
              </Button>
            }
          ></TooltipTrigger>
          <TooltipContent>{t("impersonationUsersManager.viewAuditLog")}</TooltipContent>
        </Tooltip>
      }
    >
      {didImpersonationEnd && (
        <Callout>{t("impersonationUsersManager.sessionEnded")}</Callout>
      )}
      <Input
        placeholder={t("organizations.searchPlaceholder")}
        aria-label={t("organizations.searchPlaceholder")}
        value={searchInput}
        onChange={(event) => setSearchInput(event.target.value)}
        data-hotkey-search
      />
      {organizationsQuery.isLoading ? (
        <DividedRowsSkeleton rows={6} leading="none" rowClassName="px-4 py-2.5" />
      ) : organizationsQuery.isError && !organizationsQuery.data ? (
        <LoadErrorCallout
          message={t("organizations.loadFailed")}
          onRetry={() => void organizationsQuery.refetch()}
        />
      ) : (
        <ul className="divide-y divide-border">
          {!search && (
            <li className="flex flex-wrap items-center gap-3 px-4 py-2.5">
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium">{platform.name}</p>
                <p className="truncate text-xs text-foreground/70">{t("organizations.platformDetail")}</p>
              </div>
              <Button variant="outline" onClick={() => setDeletedOrganization(platform)}>
                <IconRestore />
                {t("organizations.deletedButton")}
              </Button>
            </li>
          )}
          {organizations.map((organization) => (
            <li key={organization.id} className="flex flex-wrap items-center gap-3 px-4 py-2.5">
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium">{organization.name}</p>
                <p className="truncate text-xs text-foreground/70">
                  {t("organizations.memberCount", { count: organization.memberCount })}
                </p>
              </div>
              <div className="flex gap-1.5">
                <Button variant="outline" onClick={() => setUsersOrganization(organization)}>
                  <IconUsers />
                  {t("organizations.usersButton")}
                </Button>
                <Button variant="outline" onClick={() => setDeletedOrganization(organization)}>
                  <IconRestore />
                  {t("organizations.deletedButton")}
                </Button>
              </div>
            </li>
          ))}
        </ul>
      )}
      {!organizationsQuery.isLoading && search && organizations.length === 0 && (
        <EmptyState size="compact" icon={IconBuilding} title={t("organizations.empty")} />
      )}
      {organizations.length >= ADMIN_ORGANIZATIONS_LIMIT && (
        <p className="text-xs text-foreground/70">
          {t("organizations.limitNote", { count: ADMIN_ORGANIZATIONS_LIMIT })}
        </p>
      )}

      <OrganizationUsersDrawer
        organization={usersOrganization}
        onClose={() => setUsersOrganization(null)}
      />
      <OrganizationDeletedItemsDrawer
        organization={deletedOrganization}
        onClose={() => setDeletedOrganization(null)}
      />
      <ImpersonationAuditDrawer open={auditOpen} onOpenChange={setAuditOpen} />
    </SettingsSection>
  );
}
