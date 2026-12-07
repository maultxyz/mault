import {
  IconAdjustments,
  IconBrandDiscord,
  IconBulb,
  IconBuilding,
  IconBuildingStore,
  IconCpu,
  IconCreditCard,
  IconCurrencyDollar,
  IconPlug,
  IconScan,
  IconUserCircle,
  IconVolume,
} from "@tabler/icons-react";

export const SETTINGS_PATHS = {
  root: "/app/settings",
  general: "/app/settings/general",
  organization: "/app/settings/organization",
  billing: "/app/settings/billing",
  scanning: "/app/settings/scanning",
  pricing: "/app/settings/pricing",
  business: "/app/settings/business",
  profile: "/app/settings/profile",
  sounds: "/app/settings/sounds",
  "led-rules": "/app/settings/led-rules",
  notifications: "/app/settings/notifications",
  integrations: "/app/settings/integrations",
  "raspberry-pis": "/app/settings/raspberry-pis",
} as const;

export const SORTING_TARGET_HIDDEN_PATHS: readonly string[] = [
  SETTINGS_PATHS.general,
  SETTINGS_PATHS.organization,
  SETTINGS_PATHS.profile,
  SETTINGS_PATHS.billing,
  SETTINGS_PATHS.pricing,
  SETTINGS_PATHS.business,
  SETTINGS_PATHS.notifications,
  SETTINGS_PATHS.integrations,
];

export const SETTINGS_SECTIONS = [
  { path: "general", icon: IconAdjustments, labelKey: "sections.general" },
  {
    path: "organization",
    icon: IconBuilding,
    labelKey: "sections.organization",
  },
  { path: "profile", icon: IconUserCircle, labelKey: "sections.profile" },
  {
    path: "billing",
    icon: IconCreditCard,
    labelKey: "sections.billing",
    hostedOnly: true,
  },
  { path: "scanning", icon: IconScan, labelKey: "sections.scanning" },
  {
    path: "raspberry-pis",
    icon: IconCpu,
    labelKey: "sections.raspberryPis",
    hostedOnly: true,
  },
  { path: "pricing", icon: IconCurrencyDollar, labelKey: "sections.pricing" },
  { path: "business", icon: IconBuildingStore, labelKey: "sections.business" },
  { path: "sounds", icon: IconVolume, labelKey: "sections.sounds" },
  {
    path: "led-rules",
    icon: IconBulb,
    labelKey: "sections.ledRules",
    featureFlag: "ledRules",
  },
  {
    path: "notifications",
    icon: IconBrandDiscord,
    labelKey: "sections.notifications",
  },
  { path: "integrations", icon: IconPlug, labelKey: "sections.integrations" },
] as const;

export const BILLING_RETURN_PARAM = "billing";
