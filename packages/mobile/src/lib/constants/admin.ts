import type { AdminSection, AdminSectionGroup } from "@/lib/interfaces/admin";

export const ADMIN_SECTION_GROUPS: readonly AdminSectionGroup[] = ["content", "accounts", "messages", "system"];

export const ADMIN_SECTIONS: readonly AdminSection[] = [
  { key: "cards", route: "/admin/cards", icon: "multiCard", group: "content", requiresPlatformAdmin: false },
  { key: "users", route: "/admin/users", icon: "impersonate", group: "accounts", requiresPlatformAdmin: false },
  { key: "plans", route: "/admin/plans", icon: "plans", group: "accounts", requiresPlatformAdmin: true },
  { key: "discord", route: "/admin/discord", icon: "discord", group: "messages", requiresPlatformAdmin: false },
  { key: "sounds", route: "/admin/sounds", icon: "music", group: "content", requiresPlatformAdmin: false },
  { key: "deleted", route: "/admin/deleted", icon: "restore", group: "accounts", requiresPlatformAdmin: false },
  { key: "reports", route: "/admin/reports", icon: "flag", group: "accounts", requiresPlatformAdmin: false, isStaffTool: true },
  { key: "appSettings", route: "/admin/app-settings", icon: "adjust", group: "system", requiresPlatformAdmin: true, isStaffTool: true },
];
