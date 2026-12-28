import { SettingsGroupCard } from "@/components/settings-group-card";
import { QueueOverviewManager } from "@/features/admin/components/queue-overview-manager";

export default function AdminQueuesPage() {
  return (
    <SettingsGroupCard>
      <QueueOverviewManager />
    </SettingsGroupCard>
  );
}
