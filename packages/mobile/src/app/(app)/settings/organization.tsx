import { OrganizationSettings } from "@/features/settings/components/organization-settings";
import { useSettingsRegroupEnabled } from "@/features/settings/api/use-settings-regroup-enabled";

export default function OrganizationSettingsScreen() {
  const isRegrouped = useSettingsRegroupEnabled();
  return <OrganizationSettings part={isRegrouped ? "organization" : "all"} />;
}
