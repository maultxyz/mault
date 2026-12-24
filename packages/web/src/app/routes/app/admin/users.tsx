import { SettingsGroupCard } from "@/components/settings-group-card";
import { AdminOrganizationsManager } from "@/features/admin/components/admin-organizations-manager";

export default function AdminUsersPage() {
  return (
    <SettingsGroupCard>
      <AdminOrganizationsManager />
    </SettingsGroupCard>
  );
}
