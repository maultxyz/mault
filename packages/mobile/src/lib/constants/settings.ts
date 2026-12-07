import { IS_HOSTED_INSTANCE } from "@/lib/constants/config";
import { LOOKING_FOR_SETTINGS_KEY } from "@/lib/constants/looking-for";
import type { SettingsSectionLink } from "@/lib/interfaces/settings";

export const CONDITION_MULTIPLIER_INPUT_WIDTH = 96;

export const BUSINESS_PRICING_SETTINGS_KEY = "pricing";
export const LED_RULES_SETTINGS_KEY = "ledRules";

export const SETTINGS_SECTION_LINKS: SettingsSectionLink[] = [
  { path: "/settings/general", key: "general", icon: "adjust" },
  { path: "/settings/scanning", key: "scanning", icon: "scan" },
  { path: "/settings/raspberry-pis", key: "raspberryPis", icon: "sorter" },
  { path: "/settings/pricing", key: "pricing", icon: "stats" },
  { path: "/settings/organization", key: "organization", icon: "account" },
  { path: "/settings/profile-page", key: "profilePage", icon: "share" },
  { path: "/settings/looking-for", key: LOOKING_FOR_SETTINGS_KEY, icon: "search" },
  ...(IS_HOSTED_INSTANCE ? [{ path: "/settings/billing", key: "billing", icon: "check" } as const] : []),
  { path: "/settings/sounds", key: "sounds", icon: "music" },
  { path: "/settings/led-rules", key: "ledRules", icon: "adjust" },
  { path: "/settings/notifications", key: "notifications", icon: "bell" },
  { path: "/settings/integrations", key: "integrations", icon: "connection" },
  { path: "/settings/webhooks", key: "webhooks", icon: "external" },
  { path: "/settings/business", key: "business", icon: "store" },
];
