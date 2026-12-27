import { IS_HOSTED_INSTANCE } from "@/lib/constants/config";
import { EXPORTS_SETTINGS_KEY } from "@/lib/constants/csv-export-templates";
import { LOOKING_FOR_SETTINGS_KEY } from "@/lib/constants/looking-for";
import type { SettingsSectionLink } from "@/lib/interfaces/settings";

export const CONDITION_MULTIPLIER_INPUT_WIDTH = 96;

export const BUSINESS_PRICING_SETTINGS_KEY = "pricing";
export const MARKETPLACES_SETTINGS_KEY = "marketplaces";
export const MARKETPLACES_SETTINGS_PATH = "/settings/marketplaces";
export const INTEGRATIONS_SETTINGS_PATH = "/settings/integrations";

export const SETTINGS_SECTION_GROUPS = ["organization", "scanning", "selling", "connections"] as const;

export const SETTINGS_SECTION_LINKS: SettingsSectionLink[] = [
  { path: "/settings/general", key: "general", icon: "palette", group: "organization" },
  { path: "/settings/scanning", key: "scanning", icon: "scan", group: "scanning" },
  { path: "/settings/raspberry-pis", key: "raspberryPis", icon: "desktop", group: "scanning" },
  { path: "/settings/pricing", key: "pricing", icon: "coins", group: "selling" },
  { path: "/settings/organization", key: "organization", icon: "users", group: "organization" },
  { path: "/settings/profile-page", key: "profilePage", icon: "share", group: "organization" },
  { path: "/settings/looking-for", key: LOOKING_FOR_SETTINGS_KEY, icon: "search", group: "organization" },
  ...(IS_HOSTED_INSTANCE ? [{ path: "/settings/billing", key: "billing", icon: "plans", group: "organization" } as const] : []),
  { path: "/settings/sounds", key: "sounds", keyWithLedRules: "soundsAndLights", icon: "music", group: "scanning" },
  { path: "/settings/notifications", key: "notifications", icon: "bell", group: "connections" },
  { path: "/settings/integrations", key: "integrations", icon: "key", group: "connections" },
  { path: "/settings/exports", key: EXPORTS_SETTINGS_KEY, icon: "download", group: "connections" },
  { path: "/settings/webhooks", key: "webhooks", icon: "connection", group: "connections" },
  { path: "/settings/business", key: "business", icon: "store", group: "selling" },
  { path: "/settings/marketplaces", key: MARKETPLACES_SETTINGS_KEY, icon: "shoppingBag", group: "selling" },
];

export const REGROUPED_SETTINGS_SECTION_LINKS: SettingsSectionLink[] = [
  { path: "/settings/preferences", key: "preferences", icon: "palette", group: "organization" },
  { path: "/settings/organization", key: "organizationRegrouped", icon: "adjust", group: "organization" },
  { path: "/settings/members", key: "members", icon: "users", group: "organization" },
  { path: "/settings/public-page", key: "publicPage", icon: "share", group: "organization" },
  ...(IS_HOSTED_INSTANCE ? [{ path: "/settings/billing", key: "billing", icon: "plans", group: "organization" } as const] : []),
  { path: "/settings/scanning", key: "scanningRegrouped", icon: "scan", group: "scanning" },
  { path: "/settings/sorter", key: "sorter", icon: "sorter", group: "scanning" },
  { path: "/settings/sounds", key: "sounds", keyWithLedRules: "soundsAndLights", icon: "music", group: "scanning" },
  { path: "/settings/pricing", key: "pricing", icon: "coins", group: "selling" },
  { path: "/settings/business", key: "business", icon: "store", group: "selling" },
  { path: "/settings/marketplaces", key: MARKETPLACES_SETTINGS_KEY, icon: "shoppingBag", group: "selling" },
  { path: "/settings/notifications", key: "notifications", icon: "bell", group: "connections" },
  { path: "/settings/integrations", key: "integrations", icon: "key", group: "connections" },
  { path: "/settings/exports", key: EXPORTS_SETTINGS_KEY, icon: "download", group: "connections" },
  { path: "/settings/webhooks", key: "webhooks", icon: "connection", group: "connections" },
];

export const ACTIVITY_LOG_MAX_EVENTS = 100;
export const ORG_MANAGER_ROLES: readonly string[] = ["owner", "admin"];
