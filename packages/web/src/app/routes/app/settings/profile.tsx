import { SettingsSections } from "@/components/settings-section";
import { useFeatureFlag } from "@/features/feature-flags/api/use-feature-flag";
import { OrgEventsSettings } from "@/features/org-events/components/org-events-settings";
import { OrgProfileSettings } from "@/features/org-profile/components/org-profile-settings";

export default function SettingsProfilePage() {
  const isPublicEventsEnabled = useFeatureFlag("publicEvents");
  if (!isPublicEventsEnabled) return <OrgProfileSettings />;
  return (
    <SettingsSections>
      <OrgProfileSettings />
      <OrgEventsSettings />
    </SettingsSections>
  );
}
