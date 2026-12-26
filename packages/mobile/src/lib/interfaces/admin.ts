import type { ReactNode } from "react";
import type { IconName } from "@/lib/interfaces/ui";

export interface PlatformRole {
  role: string | null;
  isAdmin: boolean;
  isModerator: boolean;
  isStaff: boolean;
}

export type AdminSectionGroup = "content" | "accounts" | "messages" | "system";

export interface AdminSection {
  key: "cards" | "users" | "plans" | "discord" | "sounds" | "deleted" | "reports" | "appSettings";
  route: "/admin/cards" | "/admin/users" | "/admin/plans" | "/admin/discord" | "/admin/sounds" | "/admin/deleted" | "/admin/reports" | "/admin/app-settings";
  icon: IconName;
  group: AdminSectionGroup;
  requiresPlatformAdmin: boolean;
  isStaffTool?: boolean;
}

export interface AdminGateProps {
  requiresPlatformAdmin?: boolean;
  children: ReactNode;
}
