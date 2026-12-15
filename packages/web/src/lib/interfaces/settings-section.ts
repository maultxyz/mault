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
  heading: ReactNode;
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
