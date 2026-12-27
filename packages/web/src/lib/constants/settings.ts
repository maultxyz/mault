import {
  IconAdjustments,
  IconBell,
  IconBuilding,
  IconBuildingStore,
  IconShoppingBag,
  IconCpu,
  IconCreditCard,
  IconCurrencyDollar,
  IconFileExport,
  IconListSearch,
  IconPlug,
  IconScan,
  IconUserCircle,
  IconUsers,
  IconVolume,
  IconWorld,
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
  notifications: "/app/settings/notifications",
  integrations: "/app/settings/integrations",
  "raspberry-pis": "/app/settings/raspberry-pis",
  preferences: "/app/settings/preferences",
  members: "/app/settings/members",
  "public-page": "/app/settings/public-page",
  sorter: "/app/settings/sorter",
  exports: "/app/settings/exports",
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
  {
    path: "sounds",
    icon: IconVolume,
    labelKey: "sections.sounds",
    group: "scanning",
    ledRulesLabelKey: "sections.soundsAndLights",
    ledRulesIntroKey: "sectionIntros.soundsAndLights",
  },
  {
    path: "notifications",
    icon: IconBell,
    labelKey: "sections.notifications",
    group: "connections",
  },
  { path: "integrations", icon: IconPlug, labelKey: "sections.integrations", group: "connections" },
  {
    path: "exports",
    icon: IconFileExport,
    labelKey: "sections.exports",
    group: "connections",
    featureFlag: "customCsvExports",
    mobileFeatureFlag: "mobileAccountTools",
  },
] as const;

export const REGROUPED_SETTINGS_SECTIONS = [
  {
    path: "preferences",
    icon: IconAdjustments,
    labelKey: "sections.preferences",
    introKey: "sectionIntros.preferences",
    group: "organization",
  },
  {
    path: "organization",
    icon: IconBuilding,
    labelKey: "sections.organization",
    introKey: "sectionIntros.organizationRegrouped",
    group: "organization",
  },
  {
    path: "members",
    icon: IconUsers,
    labelKey: "sections.members",
    introKey: "sectionIntros.members",
    group: "organization",
  },
  {
    path: "public-page",
    icon: IconWorld,
    labelKey: "sections.publicPage",
    introKey: "sectionIntros.public-page",
    group: "organization",
  },
  {
    path: "billing",
    icon: IconCreditCard,
    labelKey: "sections.billing",
    introKey: "sectionIntros.billing",
    group: "organization",
    hostedOnly: true,
  },
  {
    path: "scanning",
    icon: IconScan,
    labelKey: "sections.scanning",
    introKey: "sectionIntros.scanningRegrouped",
    group: "scanning",
  },
  {
    path: "sorter",
    icon: IconCpu,
    labelKey: "sections.sorter",
    introKey: "sectionIntros.sorter",
    group: "scanning",
  },
  {
    path: "sounds",
    icon: IconVolume,
    labelKey: "sections.sounds",
    introKey: "sectionIntros.sounds",
    group: "scanning",
    ledRulesLabelKey: "sections.soundsAndLights",
    ledRulesIntroKey: "sectionIntros.soundsAndLights",
  },
  {
    path: "pricing",
    icon: IconCurrencyDollar,
    labelKey: "sections.pricing",
    introKey: "sectionIntros.pricing",
    group: "selling",
  },
  {
    path: "business",
    icon: IconBuildingStore,
    labelKey: "sections.business",
    introKey: "sectionIntros.business",
    group: "selling",
  },
  {
    path: "marketplaces",
    icon: IconShoppingBag,
    labelKey: "sections.marketplaces",
    introKey: "sectionIntros.marketplaces",
    group: "selling",
    featureFlag: "marketplaceSync",
  },
  {
    path: "notifications",
    icon: IconBell,
    labelKey: "sections.notifications",
    introKey: "sectionIntros.notifications",
    group: "connections",
  },
  {
    path: "integrations",
    icon: IconPlug,
    labelKey: "sections.integrations",
    introKey: "sectionIntros.integrations",
    group: "connections",
  },
  {
    path: "exports",
    icon: IconFileExport,
    labelKey: "sections.exports",
    introKey: "sectionIntros.exports",
    group: "connections",
    featureFlag: "customCsvExports",
    mobileFeatureFlag: "mobileAccountTools",
  },
] as const;

export const REGROUPED_SETTINGS_REDIRECTS = {
  general: SETTINGS_PATHS.preferences,
  profile: SETTINGS_PATHS["public-page"],
  "looking-for": SETTINGS_PATHS["public-page"],
  "raspberry-pis": SETTINGS_PATHS.sorter,
} as const;

export const SETTINGS_HEADER_HEIGHT_CSS_VARIABLE = "--settings-header-height";
export const SETTINGS_TAB_PARAM = "tab";

export const SCANNING_SETTINGS_GROUP_IDS = {
  recognition: "recognition",
  photos: "photos",
  foil: "foil",
  corrections: "corrections",
  sessions: "sessions",
} as const;

export const SORTER_SETTINGS_GROUP_IDS = {
  sorter: "sorter-machine",
  raspberryPis: "sorter-raspberry-pis",
} as const;

export const PUBLIC_PAGE_SETTINGS_GROUP_IDS = {
  profile: "profile",
  events: "events",
  lookingFor: "looking-for",
  domains: "domains",
  guests: "guests",
} as const;

export const BILLING_RETURN_PARAM = "billing";

export const SECOND_ATTEMPT_SETTING_FIELDS = [
  { name: "pauseOnUnidentifiedScans", labelKey: "secondAttempt.unidentifiedLabel" },
  { name: "pauseOnAmbiguousScans", labelKey: "secondAttempt.ambiguousLabel" },
] as const;

export const SETTINGS_FLAT_ITEM_CLASS_NAME =
  "border-t pt-4 first:border-t-0 first:pt-0";
export const SETTINGS_FLAT_STACK_CLASS_NAME = "flex flex-col gap-4";
export const SETTINGS_GROUPED_ITEM_CLASS_NAME = "not-first:border-t not-first:pt-4 md:not-first:pt-2.5";
