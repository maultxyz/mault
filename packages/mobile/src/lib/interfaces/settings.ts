import type { ReactNode } from "react";
import type { SETTINGS_SECTION_GROUPS } from "@/lib/constants/settings";
import type { IconName } from "@/lib/interfaces/ui";
import type { Control } from "react-hook-form";
import { type OrgSettingsDraftFormValues } from "@magic-vault/shared";

export interface OrgSettingsDraft {
  control: Control<OrgSettingsDraftFormValues>;
  savedPrimaryColor: string | null;
  canManageOrgSettings: boolean;
  isLoading: boolean;
  isLoadError: boolean;
  isRetryingLoad: boolean;
  retryLoad: () => void;
  refresh: () => Promise<unknown>;
  isDirty: boolean;
  isSaving: boolean;
  saveError: boolean;
  save: () => void;
  findInvalidField: () => Promise<string | null>;
  discard: () => void;
}

export interface SettingsSectionLink {
  path:
    | "/settings/general"
    | "/settings/scanning"
    | "/settings/raspberry-pis"
    | "/settings/pricing"
    | "/settings/organization"
    | "/settings/billing"
    | "/settings/sounds"
    | "/settings/notifications"
    | "/settings/webhooks"
    | "/settings/integrations"
    | "/settings/business"
    | "/settings/profile-page"
    | "/settings/looking-for"
    | "/settings/preferences"
    | "/settings/members"
    | "/settings/public-page"
    | "/settings/sorter"
    | "/settings/marketplaces"
    | "/settings/exports";
  key: string;
  keyWithLedRules?: string;
  icon: IconName;
  group: SettingsSectionGroup;
}

export interface SettingsMessage {
  tone: "success" | "destructive";
  text: string;
}

export type SettingsSectionGroup = (typeof SETTINGS_SECTION_GROUPS)[number];

export interface SettingsSectionProps {
  title: string;
  description?: string;
  badge?: string;
  children: ReactNode;
}

export interface SettingsPageProps {
  title: string;
  subtitle?: string | null;
  isDirty?: boolean;
  isSaving?: boolean;
  saveError?: boolean;
  saveErrorMessage?: string;
  isLoading?: boolean;
  isLoadError?: boolean;
  isRetryingLoad?: boolean;
  onRetryLoad?: () => void;
  onRefresh?: () => unknown;
  onSave?: () => void;
  onDiscard?: () => void;
  isSaveBarVisible?: boolean;
  onSaveBarDiscard?: () => void;
  isLeavingWithoutGuard?: boolean;
  tabs?: ReactNode;
  children: ReactNode;
}

export type OrgRole = "owner" | "admin" | "member";

export interface OrgMember {
  id: string;
  userId: string;
  role: OrgRole;
  name: string;
  email: string;
}

export interface OrgInvitation {
  id: string;
  email: string;
  role: OrgRole;
  status: string;
  expiresAt?: string;
}

export interface OrgInviteLink {
  inviteUrl: string;
  emailSent: boolean;
}

export interface OrgDetails {
  name: string;
  members: OrgMember[];
  invitations: OrgInvitation[];
  canManageMembers: boolean;
  canRename: boolean;
}

export interface ShopCatalogSourceSwitchesProps {
  options: { guid: string; name: string }[];
  value: string[];
  onChange: (next: string[]) => void;
  emptyLabel: string;
}

export interface SettingsNotice {
  tone: "success" | "destructive" | "info";
  text: string;
}

export interface NeonFullOrganization {
  name: string;
  members?: { id: string; userId: string; role: OrgRole; user?: { name?: string; email?: string } }[];
  invitations?: { id: string; email: string; role: OrgRole; status: string }[];
}

export interface RuleEnabledSwitchProps {
  accessibilityLabel: string;
  value: boolean;
  onValueChange: (value: boolean) => void;
  disabled?: boolean;
}

export interface LeaveGuardOptions {
  isGuarded: boolean;
  title: string;
  description: string;
  stayLabel: string;
  leaveLabel: string;
}

export interface LeaveGuard {
  leaveWithoutGuard: (leave?: () => void) => void;
}

export type SecretCopyStatus = "idle" | "copied" | "failed";

export interface SecretRevealProps {
  title: string;
  subtitle?: string | null;
  description: string;
  secret: string;
  copyLabel: string;
  copiedLabel: string;
  copyFailedLabel: string;
  shareLabel: string;
  doneLabel: string;
}

export interface OrgSettingsDraftSectionProps {
  draft: OrgSettingsDraft;
}

export interface SettingsGroupHeaderProps {
  title: string;
}

export type OrganizationSettingsPart = "all" | "organization" | "members";

export interface OrganizationSettingsProps {
  part: OrganizationSettingsPart;
}
