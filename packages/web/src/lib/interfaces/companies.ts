export type OrgSettingsPart = "all" | "name" | "members" | "dangerZone";

export interface OrgSettingsProps {
  part?: OrgSettingsPart;
}

export interface NewOrganizationDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}
