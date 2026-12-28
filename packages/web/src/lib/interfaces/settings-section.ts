import type { SettingsSearchScope } from "@/lib/interfaces/settings-search";
import type { PlanLock } from "@/lib/interfaces/nav";
import type { Icon } from "@tabler/icons-react";
import type { ReactNode } from "react";

export interface SettingsSectionProps {
  heading: ReactNode;
  description?: ReactNode;
  badge?: ReactNode;
  action?: ReactNode;
  dataTour?: string;
  className?: string;
  children?: ReactNode;
}

export interface SettingsSectionsProps {
  children: ReactNode;
}

export type SettingsSectionLayout = "card" | "flat" | "grouped";

export type SettingsSectionHeadingLevel = 2 | 3;

export interface SettingsGroupProps {
  id: string;
  heading: string;
  children: ReactNode;
}

export interface SettingsGroupCardProps {
  children: ReactNode;
}

export interface SettingsJumpListItem {
  id: string;
  label: string;
}

export interface SettingsJumpListProps {
  items: SettingsJumpListItem[];
}

export interface SettingsGroupsProps {
  items: SettingsJumpListItem[];
  children: ReactNode;
}

export interface SettingsHubItem {
  to: string;
  icon: Icon;
  label: string;
  description: string;
  lock?: PlanLock;
}

export interface SettingsHubGroup {
  key: string;
  label: string;
  items: SettingsHubItem[];
}

export interface SettingsHubProps {
  label: string;
  groups: SettingsHubGroup[];
}

export interface SettingsPageShellProps {
  searchScope: SettingsSearchScope;
  title: string;
  description: string;
  backTo?: string;
  backLabel?: string;
  children: ReactNode;
}
