import { SettingsGroupCard } from "@/components/settings-group-card";
import { CustomShortLinksManager } from "@/features/admin/components/custom-short-links-manager";

export default function AdminShortLinksPage() {
  return (
    <SettingsGroupCard>
      <CustomShortLinksManager />
    </SettingsGroupCard>
  );
}
