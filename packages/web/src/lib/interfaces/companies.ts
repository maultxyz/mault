export type OrgSettingsPart = "all" | "name" | "members" | "dangerZone";

export interface OrgSettingsProps {
  part?: OrgSettingsPart;
}
