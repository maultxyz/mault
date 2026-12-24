import { SettingsGroupCard } from "@/components/settings-group-card";
import { FeatureHighlightsManager } from "@/features/feature-highlights/components/feature-highlights-manager";

export default function AdminWhatsNewPage() {
  return (
    <SettingsGroupCard>
      <FeatureHighlightsManager />
    </SettingsGroupCard>
  );
}
