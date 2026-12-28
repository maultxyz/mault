import { SettingsGroupCard } from "@/components/settings-group-card";
import { SystemSoundClipsManager } from "@/features/admin/components/system-sound-clips-manager";

export default function AdminSoundsPage() {
  return (
    <SettingsGroupCard>
      <SystemSoundClipsManager />
    </SettingsGroupCard>
  );
}
