import { useQuery } from "@tanstack/react-query";
import { router, useLocalSearchParams } from "expo-router";
import { useTranslation } from "react-i18next";
import { EmptyState } from "@/components/ui/empty-state";
import { ListGroup } from "@/components/ui/list-group";
import { ListRow } from "@/components/ui/list-row";
import { ListSkeleton } from "@/components/ui/list-skeleton";
import { PageHeader } from "@/components/ui/page-header";
import { QueryErrorState } from "@/components/ui/query-error-state";
import { Screen } from "@/components/ui/screen";
import { SectionHeader } from "@/components/ui/section-header";
import { adminOrganizationUsersQueryOptions } from "@/features/admin/api/staff";
import { AdminUserList } from "@/features/admin/components/admin-user-list";
import { StaffToolsGate } from "@/features/admin/components/staff-tools-gate";
import { ADMIN_DELETED_PATHNAME } from "@/lib/constants/admin-staff";

function OrganizationScreen() {
  const { t } = useTranslation();
  const { orgId, orgName } = useLocalSearchParams<{ orgId: string; orgName: string }>();
  const users = useQuery(adminOrganizationUsersQueryOptions(orgId ?? null));
  return (
    <Screen
      onRefresh={() => users.refetch()}
      header={<PageHeader title={orgName ?? ""} onBack={() => router.back()} />}
    >
      <ListGroup>
        <ListRow
          icon="restore"
          title={t("admin.sections.deleted.title")}
          subtitle={t("admin.sections.deleted.subtitle")}
          onPress={() => router.push({ pathname: ADMIN_DELETED_PATHNAME, params: { orgId, orgName } })}
        />
      </ListGroup>
      <SectionHeader title={t("admin.organizations.users")} />
      {users.isPending ? (
        <ListSkeleton rows={4} leading="none" hasSubtitle />
      ) : users.isError && !users.data ? (
        <QueryErrorState
          title={t("admin.organizations.usersLoadFailed")}
          error={users.error}
          onRetry={() => void users.refetch()}
          isRetrying={users.isFetching}
        />
      ) : users.data?.length === 0 ? (
        <EmptyState icon="users" title={t("admin.users.empty")} />
      ) : (
        <AdminUserList users={users.data ?? []} />
      )}
    </Screen>
  );
}

export default function AdminOrganizationRoute() {
  return (
    <StaffToolsGate>
      <OrganizationScreen />
    </StaffToolsGate>
  );
}
