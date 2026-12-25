import {
  BROWSER_SYNC_PARALLEL,
  DELETED_ITEM_TYPES,
  SYNC_VECTORIZE_CONCURRENCY_MAX,
  DEFAULT_APP_LIMITS,
  DEFAULT_DATA_SECTIONS,
  DEFAULT_VISION_WORK_LOCATIONS,
  DEFAULT_SHARE_LINK_LENGTHS,
  DEFAULT_SHORT_LINK_DOMAIN_CHOICES,
  MONITOR_LINK_EXPIRY_DAYS_MAX,
  MONITOR_LINK_EXPIRY_OPTIONS_MAX,
  SHARE_LINK_HOUR_OPTIONS_MAX,
  SHARE_LINK_HOURS_MAX,
  type AdminCacheOrgFormValues,
  type CustomShortLinkFormValues,
  type SyncState,
} from "@magic-vault/shared";
import { appSettingsToFormValues } from "@/features/admin/lib/app-settings-form";
import { featureFlagsToFormValues } from "@/features/admin/lib/feature-flags-form";
import type { FeatureFlagsFormValues } from "@/schemas/feature-flags.schema";
import { defaultFeatureFlagSettings, FEATURE_FLAG_ROLLOUTS } from "@magic-vault/shared";
import type { AppSettingsFormValues } from "@/schemas/app-settings.schema";
import type {
  AppSettingsSection,
  DeletedItemTypeFilter,
  FeatureFlagRolloutFilter,
  FeatureFlagView,
  ShareLinkLengthOptionField,
} from "@/lib/interfaces/admin";
import type { PlatformDiscordChannelsFormValues } from "@/schemas/platform-discord-channels.schema";
import type { PlatformDiscordLinkedRoleFormValues } from "@/schemas/platform-discord-linked-role.schema";
import type { PlatformStatsFormValues } from "@/schemas/platform-stats.schema";
import {
  IconStack2,
  IconBrandDiscord,
  IconBug,
  IconCards,
  IconCreditCard,
  IconLink,
  IconAdjustments,
  IconFlag,
  IconMessageReport,
  IconMusic,
  IconRotate360,
  IconSparkles,
  IconUserScan,
} from "@tabler/icons-react";

export const DEFAULT_SYNC_STATE: SyncState = {
  status: "idle",
  gameKey: "",
  lang: "en",
  total: 0,
  processed: 0,
  skipped: 0,
  errors: 0,
  queued: 0,
  startedAt: null,
  logs: [],
  vectorizeOn: "server",
  acceptingWork: false,
};

export const BROWSER_SYNC_POLL_MS = 400;

export function isBrowserSaveLog(line: string): boolean {
  return /\] saved \d+ cards from a browser$/.test(line);
}

export function browserSyncParallel(value: number | undefined): number {
  if (
    typeof value === "number" &&
    Number.isInteger(value) &&
    value >= 1 &&
    value <= SYNC_VECTORIZE_CONCURRENCY_MAX
  ) {
    return value;
  }
  return BROWSER_SYNC_PARALLEL;
}

export const ACTIVE_SCANNING_REFRESH_MS = 15_000;
export const SCAN_METRICS_REFRESH_MS = 60_000;
export const SCAN_VECTORIZE_STATS_REFRESH_MS = 30_000;

export const ALL_DELETED_ITEM_TYPES = "all";

export const DELETED_ITEM_TYPE_FILTERS: DeletedItemTypeFilter[] = [
  ALL_DELETED_ITEM_TYPES,
  ...DELETED_ITEM_TYPES,
];

export const ADMIN_PATH = "/app/admin";
export const API_USAGE_QUERY_KEY = ["admin", "api-usage"] as const;
export const CUSTOM_SHORT_LINKS_QUERY_KEY = ["admin", "short-links"] as const;
export const CUSTOM_SHORT_LINK_FORM_ID = "custom-short-link-form";
export const EMPTY_CUSTOM_SHORT_LINK_FORM: CustomShortLinkFormValues = { code: "", targetUrl: "" };
export const SERVER_CACHES_QUERY_KEY = ["admin", "server-caches"] as const;
export const SERVER_CACHE_ORG_FORM_ID = "server-cache-org-form";
export const EMPTY_SERVER_CACHE_ORG_FORM: AdminCacheOrgFormValues = { orgId: "" };
export const SERVER_CACHE_KEY_PART_DISPLAY_SEPARATOR = " · ";
export const ADMIN_ORGANIZATIONS_QUERY_KEY = ["admin", "organizations"] as const;
export const FEATURE_FLAGS_QUERY_KEY = ["admin", "feature-flags"] as const;
export const EMPTY_FEATURE_FLAGS_FORM: FeatureFlagsFormValues = featureFlagsToFormValues(
  defaultFeatureFlagSettings(),
);
export const ALL_FEATURE_FLAG_ROLLOUTS = "all";
export const FEATURE_FLAG_ROLLOUT_FILTERS: FeatureFlagRolloutFilter[] = [
  ALL_FEATURE_FLAG_ROLLOUTS,
  ...FEATURE_FLAG_ROLLOUTS,
];
export const APP_SETTINGS_QUERY_KEY = ["admin", "app-settings"] as const;
export const EMPTY_APP_SETTINGS_FORM: AppSettingsFormValues = appSettingsToFormValues({
  shareLinkLengths: DEFAULT_SHARE_LINK_LENGTHS,
  shortLinkDomains: DEFAULT_SHORT_LINK_DOMAIN_CHOICES,
  limits: DEFAULT_APP_LIMITS,
  dataSections: DEFAULT_DATA_SECTIONS,
  visionWork: DEFAULT_VISION_WORK_LOCATIONS,
});
export const SHARE_LINK_LENGTH_OPTION_FIELDS: readonly ShareLinkLengthOptionField[] = [
  {
    name: "tradeLinkHoursText",
    copyKey: "tradeLinkHours",
    maxValue: SHARE_LINK_HOURS_MAX,
    maxOptions: SHARE_LINK_HOUR_OPTIONS_MAX,
  },
  {
    name: "restrictedShareLinkHoursText",
    copyKey: "restrictedShareLinkHours",
    maxValue: SHARE_LINK_HOURS_MAX,
    maxOptions: SHARE_LINK_HOUR_OPTIONS_MAX,
  },
  {
    name: "monitorLinkExpiryDaysText",
    copyKey: "monitorLinkExpiryDays",
    maxValue: MONITOR_LINK_EXPIRY_DAYS_MAX,
    maxOptions: MONITOR_LINK_EXPIRY_OPTIONS_MAX,
  },
];
export const APP_SETTINGS_SECTION_FIELDS: Record<
  AppSettingsSection,
  readonly (keyof AppSettingsFormValues)[]
> = {
  shareLinks: SHARE_LINK_LENGTH_OPTION_FIELDS.map((field) => field.name),
  shortLinkDomains: ["shortLinkDomains"],
  limits: ["storageLocationsPerOrg"],
  dataSections: ["dataSections"],
  visionWork: ["visionWork"],
};

export const ADMIN_SECTION_GROUPS = ["content", "accounts", "messages", "system"] as const;

export const ADMIN_CARDS_GROUP_IDS = {
  activity: "admin-cards-activity",
  cardData: "admin-cards-data",
  automation: "admin-cards-automation",
} as const;

export const ADMIN_PLANS_GROUP_IDS = {
  subscriptions: "admin-plans-subscriptions",
  contents: "admin-plans-contents",
} as const;

export const ADMIN_DISCORD_GROUP_IDS = {
  server: "admin-discord-server",
  inApp: "admin-discord-in-app",
} as const;

export const FEATURE_FLAG_VIEWS: FeatureFlagView[] = ["flags", "removal"];

export const ADMIN_SECTIONS = [
  {
    path: "cards",
    icon: IconCards,
    labelKey: "sections.cards",
    introKey: "sectionIntros.cards",
    group: "content",
    adminOnly: false,
    showsOnMobile: true,
  },
  {
    path: "sounds",
    icon: IconMusic,
    labelKey: "sections.sounds",
    introKey: "sectionIntros.sounds",
    group: "content",
    adminOnly: false,
    showsOnMobile: true,
  },
  {
    path: "users",
    icon: IconUserScan,
    labelKey: "sections.users",
    introKey: "sectionIntros.users",
    group: "accounts",
    adminOnly: false,
    showsOnMobile: true,
  },
  {
    path: "plans",
    icon: IconCreditCard,
    labelKey: "sections.plans",
    introKey: "sectionIntros.plans",
    group: "accounts",
    adminOnly: true,
    showsOnMobile: true,
  },
  {
    path: "reports",
    icon: IconMessageReport,
    labelKey: "sections.reports",
    introKey: "sectionIntros.reports",
    group: "accounts",
    adminOnly: false,
    showsOnMobile: false,
  },
  {
    path: "discord",
    icon: IconBrandDiscord,
    labelKey: "sections.discord",
    introKey: "sectionIntros.discord",
    group: "messages",
    adminOnly: false,
    showsOnMobile: true,
  },
  {
    path: "whats-new",
    icon: IconSparkles,
    labelKey: "sections.whatsNew",
    introKey: "sectionIntros.whatsNew",
    group: "messages",
    adminOnly: false,
    showsOnMobile: false,
  },
  {
    path: "short-links",
    icon: IconLink,
    labelKey: "sections.shortLinks",
    introKey: "sectionIntros.shortLinks",
    group: "messages",
    adminOnly: false,
    showsOnMobile: false,
  },
  {
    path: "feature-flags",
    icon: IconFlag,
    labelKey: "sections.featureFlags",
    introKey: "sectionIntros.featureFlags",
    group: "system",
    adminOnly: false,
    showsOnMobile: false,
  },
  {
    path: "queues",
    icon: IconStack2,
    labelKey: "sections.queues",
    introKey: "sectionIntros.queues",
    group: "system",
    adminOnly: false,
    showsOnMobile: false,
  },
  {
    path: "app-settings",
    icon: IconAdjustments,
    labelKey: "sections.appSettings",
    introKey: "sectionIntros.appSettings",
    group: "system",
    adminOnly: true,
    showsOnMobile: false,
  },
  {
    path: "hardware",
    icon: IconRotate360,
    labelKey: "sections.hardware",
    introKey: "sectionIntros.hardware",
    group: "system",
    adminOnly: false,
    showsOnMobile: false,
  },
  {
    path: "developer",
    icon: IconBug,
    labelKey: "sections.developer",
    introKey: "sectionIntros.developer",
    group: "system",
    adminOnly: true,
    showsOnMobile: false,
  },
] as const;

export const NO_DISCORD_GUILD = "none";

export const EMPTY_PLATFORM_STATS_FORM: PlatformStatsFormValues = {
  stats: [],
};

export const EMPTY_PLATFORM_DISCORD_LINKED_ROLE_FORM: PlatformDiscordLinkedRoleFormValues =
  { guildId: null, roleId: null };

export const EMPTY_PLATFORM_DISCORD_CHANNELS_FORM: PlatformDiscordChannelsFormValues =
  {
    stats: { guildId: null, channelId: null },
    donations: { guildId: null, channelId: null },
    pricing: { guildId: null, channelId: null },
  };

export const BROWSER_EMBED_TIMEOUT_MS = 60_000;
export const BROWSER_EMBED_WORKER_MAX = 2;

export const FEATURE_FLAG_REMOVAL_READY_DAYS = 14;

export const FEATURE_FLAG_SKELETON_ROW_COUNT = 12;
