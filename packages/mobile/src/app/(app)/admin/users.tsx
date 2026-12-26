import { useQuery, useQueryClient } from "@tanstack/react-query";
import { router } from "expo-router";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { PageHeader } from "@/components/ui/page-header";
import { Screen } from "@/components/ui/screen";
import { TabStrip } from "@/components/ui/tab-strip";
import { impersonationAuditQueryOptions } from "@/features/admin/api/users-impersonation";
import { AdminGate } from "@/features/admin/components/admin-gate";
import { ImpersonationAuditPanel } from "@/features/admin/components/users-impersonation-audit-panel";
import { useMobileStaffToolsEnabled } from "@/features/admin/api/use-mobile-staff-tools-enabled";
import { OrganizationsPanel } from "@/features/admin/components/organizations-panel";
import { UserSearchPanel } from "@/features/admin/components/users-search-panel";
import { ADMIN_ORGANIZATIONS_QUERY_KEY } from "@/lib/constants/admin-staff";
import { ADMIN_USERS_TABS } from "@/lib/constants/admin-users";
import type { AdminUsersTab } from "@/lib/interfaces/admin-users";

export default function AdminUsersScreen() {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const hasStaffTools = useMobileStaffToolsEnabled();
  const tabs = ADMIN_USERS_TABS.filter((tab) => hasStaffTools || tab !== "organizations");
  const [chosenTab, setActiveTab] = useState<AdminUsersTab | null>(null);
  const activeTab = chosenTab ?? tabs[0];
  const auditQuery = useQuery({ ...impersonationAuditQueryOptions, enabled: activeTab === "audit" });

  return (
    <AdminGate>
      <Screen
        onRefresh={
          activeTab === "audit"
            ? () => auditQuery.refetch()
            : activeTab === "organizations"
              ? () => queryClient.refetchQueries({ queryKey: ADMIN_ORGANIZATIONS_QUERY_KEY, type: "active" })
              : undefined
        }
        header={
          <PageHeader
            title={t("admin.sections.users.title")}
            subtitle={t("admin.users.subtitle")}
            onBack={() => router.back()}
            tabs={
              <TabStrip<AdminUsersTab>
                value={activeTab}
                onChange={setActiveTab}
                items={tabs.map((tab) => ({ value: tab, label: t(`admin.users.tabs.${tab}`) }))}
              />
            }
          />
        }
      >
        {activeTab === "organizations" ? <OrganizationsPanel /> : activeTab === "search" ? <UserSearchPanel /> : <ImpersonationAuditPanel />}
      </Screen>
    </AdminGate>
  );
}
