import {
  IconAdjustments,
  IconBrandDiscord,
  IconBulb,
  IconBuilding,
  IconBuildingStore,
  IconShoppingBag,
  IconCpu,
  IconCreditCard,
  IconCurrencyDollar,
  IconListSearch,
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
  marketplaces: "/app/settings/marketplaces",
  profile: "/app/settings/profile",
  "looking-for": "/app/settings/looking-for",
  sounds: "/app/settings/sounds",
  "led-rules": "/app/settings/led-rules",
  notifications: "/app/settings/notifications",
  integrations: "/app/settings/integrations",
  "raspberry-pis": "/app/settings/raspberry-pis",
} as const;

export const SETTINGS_SECTION_GROUPS = [
  "organization",
  "scanning",
  "selling",
  "connections",
] as const;

export const SETTINGS_SECTIONS = [
  { path: "general", icon: IconAdjustments, labelKey: "sections.general", group: "organization" },
  {
    path: "organization",
    icon: IconBuilding,
    labelKey: "sections.organization",
    group: "organization",
  },
  { path: "profile", icon: IconUserCircle, labelKey: "sections.profile", group: "organization" },
  {
    path: "looking-for",
    icon: IconListSearch,
    labelKey: "sections.lookingFor",
    group: "organization",
    featureFlag: "lookingForList",
  },
  {
    path: "billing",
    icon: IconCreditCard,
    labelKey: "sections.billing",
    group: "organization",
    hostedOnly: true,
  },
  { path: "scanning", icon: IconScan, labelKey: "sections.scanning", group: "scanning" },
  {
    path: "raspberry-pis",
    icon: IconCpu,
    labelKey: "sections.raspberryPis",
    group: "scanning",
    hostedOnly: true,
  },
  { path: "pricing", icon: IconCurrencyDollar, labelKey: "sections.pricing", group: "selling" },
  { path: "business", icon: IconBuildingStore, labelKey: "sections.business", group: "selling" },
  {
    path: "marketplaces",
    icon: IconShoppingBag,
    labelKey: "sections.marketplaces",
    group: "selling",
    featureFlag: "marketplaceSync",
  },
  { path: "sounds", icon: IconVolume, labelKey: "sections.sounds", group: "scanning" },
  {
    path: "led-rules",
    icon: IconBulb,
    labelKey: "sections.ledRules",
    group: "scanning",
    featureFlag: "ledRules",
  },
  {
    path: "notifications",
    icon: IconBrandDiscord,
    labelKey: "sections.notifications",
    group: "connections",
  },
  { path: "integrations", icon: IconPlug, labelKey: "sections.integrations", group: "connections" },
] as const;

export const BILLING_RETURN_PARAM = "billing";
