import { SettingsGroupCard } from "@/components/settings-group-card";
import { ContentReportsManager } from "@/features/admin/components/content-reports-manager";

export default function AdminReportsPage() {
  return (
    <SettingsGroupCard>
      <ContentReportsManager />
    </SettingsGroupCard>
  );
}
