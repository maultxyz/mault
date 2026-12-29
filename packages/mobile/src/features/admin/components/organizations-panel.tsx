import {
  ADMIN_ORGANIZATIONS_LIMIT,
  DELETED_ITEMS_PLATFORM_ORG_ID,
  type AdminOrganizationSummary,
} from "@magic-vault/shared";
import { useQuery } from "@tanstack/react-query";
import { router } from "expo-router";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { AppText } from "@/components/ui/app-text";
import { EmptyState } from "@/components/ui/empty-state";
import { ListGroup } from "@/components/ui/list-group";
import { ListRow } from "@/components/ui/list-row";
import { ListSkeleton } from "@/components/ui/list-skeleton";
import { QueryErrorState } from "@/components/ui/query-error-state";
import { SearchInput } from "@/components/ui/search-input";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { adminOrganizationsQueryOptions } from "@/features/admin/api/staff";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { ADMIN_DELETED_PATHNAME, ADMIN_ORGANIZATION_PATHNAME } from "@/lib/constants/admin-staff";
import { SEARCH_DEBOUNCE_MS } from "@/lib/constants/collections";
import type { AdminOrganizationFilter } from "@/lib/interfaces/admin-staff";

export function OrganizationsPanel() {
  const { t } = useTranslation();
  const [searchInput, setSearchInput] = useState("");
  const search = useDebouncedValue(searchInput.trim(), SEARCH_DEBOUNCE_MS);
  const [filter, setFilter] = useState<AdminOrganizationFilter>("all");
  const organizations = useQuery(adminOrganizationsQueryOptions(search, filter === "sandboxes", true));
  const rows = organizations.data ?? [];

  function subtitleOf({ memberCount, sandbox }: AdminOrganizationSummary): string {
    const members = t("admin.organizations.memberCount", { count: memberCount });
    if (!sandbox) return members;
    return [t(`admin.organizations.sandbox.${sandbox.status}`), members].join(" · ");
  }

  return (
    <>
      <AppText size="sm" tone="secondary">
        {t("admin.organizations.description")}
      </AppText>
      <SearchInput
        value={searchInput}
        onChangeText={setSearchInput}
        placeholder={t("admin.organizations.searchPlaceholder")}
        accessibilityLabel={t("admin.organizations.searchPlaceholder")}
      />
      <SegmentedControl
        options={[
          { value: "all", label: t("admin.organizations.filter.all") },
          { value: "sandboxes", label: t("admin.organizations.filter.sandboxes") },
        ]}
        value={filter}
        onChange={setFilter}
      />
      {search || filter === "sandboxes" ? null : (
        <ListGroup>
          <ListRow
            icon="database"
            title={t("admin.organizations.platform")}
            subtitle={t("admin.organizations.platformDetail")}
            subtitleNumberOfLines={3}
            onPress={() =>
              router.push({
                pathname: ADMIN_DELETED_PATHNAME,
                params: { orgId: DELETED_ITEMS_PLATFORM_ORG_ID, orgName: t("admin.organizations.platform") },
              })
            }
          />
        </ListGroup>
      )}
      {organizations.isPending ? (
        <ListSkeleton rows={6} leading="none" hasSubtitle />
      ) : organizations.isError && !organizations.data ? (
        <QueryErrorState
          title={t("admin.organizations.loadFailed")}
          error={organizations.error}
          onRetry={() => void organizations.refetch()}
          isRetrying={organizations.isFetching}
        />
      ) : rows.length === 0 ? (
        <EmptyState icon="search" title={t(search ? "admin.organizations.empty" : "admin.organizations.sandbox.empty")} />
      ) : (
        <ListGroup>
          {rows.map((organization) => (
            <ListRow
              key={organization.id}
              title={organization.name}
              subtitle={subtitleOf(organization)}
              onPress={() =>
                router.push({
                  pathname: ADMIN_ORGANIZATION_PATHNAME,
                  params: { orgId: organization.id, orgName: organization.name },
                })
              }
            />
          ))}
        </ListGroup>
      )}
      {rows.length >= ADMIN_ORGANIZATIONS_LIMIT ? (
        <AppText size="xs" tone="secondary">
          {t("admin.organizations.limitNote", { count: ADMIN_ORGANIZATIONS_LIMIT })}
        </AppText>
      ) : null}
    </>
  );
}
