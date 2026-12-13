import { ChannelType, PermissionFlagsBits } from "discord.js";

export const NOTIFY_CHANNEL_TYPES = [
  ChannelType.GuildText,
  ChannelType.GuildAnnouncement,
] as const;

export const NOTIFY_CHANNEL_PERMISSIONS = {
  "View Channel": PermissionFlagsBits.ViewChannel,
  "Send Messages": PermissionFlagsBits.SendMessages,
  "Embed Links": PermissionFlagsBits.EmbedLinks,
  "Attach Files": PermissionFlagsBits.AttachFiles,
  "Create Public Threads": PermissionFlagsBits.CreatePublicThreads,
  "Send Messages in Threads": PermissionFlagsBits.SendMessagesInThreads,
  "Read Message History": PermissionFlagsBits.ReadMessageHistory,
} as const;

export const SERVER_URL = process.env.SERVER_URL ?? "http://localhost:3001";

export const WEB_URL = process.env.WEB_URL ?? "https://mault.xyz";

export const ACCOUNT_SETTINGS_PATH = "/app/account/settings";

export const WELCOME_GUILD_IDS = new Set(
  (process.env.DISCORD_WELCOME_GUILD_IDS ?? "")
    .split(",")
    .map((guildId) => guildId.trim())
    .filter(Boolean),
);

export const DISCORD_LINK_CODE_TTL_MINUTES = 10;

export const BOT_API_SECRET = process.env.BOT_API_SECRET ?? "";

export const NOTIFY_SERVER_PORT = parseInt(process.env.BOT_PORT ?? "3002");

export const SCAN_ATTACHMENT_NAME = "scan.jpg";
export const NOTIFY_ATTACHMENT_NAME_PATTERN = /^[a-z0-9-]{1,40}\.(?:png|jpg|webp|gif|mp4|webm)$/;
export const DISCORD_MESSAGE_MAX_EMBEDS = 10;
export const DISCORD_MESSAGE_MAX_ATTACHMENTS = 10;

export const LINK_CONFIRM_TIMEOUT_MS = 30_000;

export const DISCORD_BLURPLE = 0x5865f2;

export const NOT_LINKED_MESSAGE =
  "This server isn't linked yet - run `/link <code>` first (generate a code in Mault's Settings > Discord).";

export const ACCOUNT_NOT_LINKED_MESSAGE =
  "Your Discord account isn't linked to Mault yet. Generate a code in Mault's Account > Discord account, then run `/link-account <code>`.";

export const PRESENCE_CYCLE_MS = 20_000;

export const PRESENCE_REFRESH_MS = 24 * 60 * 60 * 1000;

export const PRESENCE_RETRY_MS = 15_000;

export const PRESENCE_FALLBACK_STATUS = "for cards to sort";

export const SHARE_PICK_TIMEOUT_MS = 60_000;

export const DISCORD_SELECT_LABEL_MAX_LENGTH = 100;

export const DISCORD_AUTOCOMPLETE_MAX_CHOICES = 25;

export const DISCORD_AUTOCOMPLETE_VALUE_MAX_LENGTH = 100;

export const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const SHOWCASE_KIND_LABELS = {
  collection: "collection",
  storage: "storage location",
} as const;

export const DISCORD_EMBED_DESCRIPTION_MAX_LENGTH = 4096;

export const BETTER_STACK_BOT_HEARTBEAT_URL =
  process.env.BETTER_STACK_BOT_HEARTBEAT_URL ?? "";

export const UPTIME_HEARTBEAT_INTERVAL_MS = 60_000;

export const UPTIME_HEARTBEAT_TIMEOUT_MS = 10_000;
export const LEADERBOARD_HIDE_SELF_HOSTED_OPTION = "hide_self_hosted";
export const LEADERBOARD_INCLUDE_SELF_HOSTED_PARAM = "includeSelfHosted";
export const LEADERBOARD_RANKING_OPTION = "ranking";
export const LEADERBOARD_METRIC_PARAM = "metric";
export const LEADERBOARD_RANKING_CHOICES = [
  { name: "Most cards scanned", value: "totalScans" },
  { name: "Cards per hour", value: "cardsPerHour" },
] as const;
export const DEFAULT_LEADERBOARD_RANKING = "totalScans";
export const LEADERBOARD_PERIOD_OPTION = "period";
export const LEADERBOARD_PERIOD_PARAM = "period";
export const LEADERBOARD_PERIOD_CHOICES = [
  { name: "All time", value: "allTime" },
  { name: "Past week", value: "week" },
  { name: "Past month", value: "month" },
  { name: "Past year", value: "year" },
] as const;
export const DEFAULT_LEADERBOARD_PERIOD = "allTime";
