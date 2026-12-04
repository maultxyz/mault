import type { BinRuleGroup, FieldMeta, PriceSource } from "@magic-vault/shared";
import type { NotifyConfig } from "./discord";

export interface WebhookSubscriptions {
  endpointIds: number[];
  billingPlan: string | null;
}

export interface DiscordScanNotificationRule {
  name: string;
  rules: BinRuleGroup;
  channelId: string;
  roleId: string | null;
}

export interface DiscordScanNotificationSettings {
  guildId: string | null;
  notifiesOnScan: boolean;
  priceSource: PriceSource;
  rules: DiscordScanNotificationRule[];
  ruleFields: FieldMeta[];
}

export interface CachedCollectionScope {
  gameKey: string | null;
  lang: string;
}

export interface NotifyConfigWithThreads extends NotifyConfig {
  usesScanThreads: boolean;
}

export interface NotifyConfigRow {
  discord_scan_channel_id: string | null;
  discord_scan_thread_id: string | null;
  discord_error_channel_id: string | null;
  discord_error_thread_id: string | null;
  discord_scan_role_id: string | null;
  discord_error_role_id: string | null;
  discord_trade_channel_id: string | null;
  discord_trade_role_id: string | null;
  discord_scan_use_threads: boolean | null;
  collection_scan_channel_id: string | null;
  collection_scan_thread_id: string | null;
  collection_error_channel_id: string | null;
  collection_error_thread_id: string | null;
}
