import { SettingsGroupCard } from "@/components/settings-group-card";
import { AppSettingsManager } from "@/features/admin/components/app-settings-manager";

export default function AdminAppSettingsPage() {
  return (
    <SettingsGroupCard>
      <AppSettingsManager />
    </SettingsGroupCard>
  );
}
