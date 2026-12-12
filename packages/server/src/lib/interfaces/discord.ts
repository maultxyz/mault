import type { PriceSource, TradeOfferCash } from "@magic-vault/shared";
import type { TradeOfferScope } from "./trade-offers";

export type DiscordEmbed = {
  title: string;
  description?: string;
  color: number;
  timestamp?: string;
  url?: string;
  image?: { url: string };
  footer?: { text: string };
  fields?: { name: string; value: string; inline?: boolean }[];
};

export interface DiscordWebhookPayload {
  allowed_mentions: { parse: [] };
  embeds: DiscordEmbed[];
}

export type DiscordNotificationKind = "scan" | "error" | "trade";

export type DiscordMemberRoleAction = "add" | "remove";

export interface DiscordUserLinkRedemption {
  userId: string;
  previousDiscordUserId: string | null;
}

export type DiscordNotifyOutcome = "sent" | "no_channel" | "failed";

export interface DiscordChannelCheckFailure {
  status: 400 | 502;
  message: string;
}

export interface BotPostRequest {
  channelId: string;
  embed: DiscordEmbed;
  threadId?: string | null;
  threadName?: string;
  attachmentDataUrl?: string;
  attachmentName?: string;
  additionalEmbeds?: DiscordEmbed[];
  additionalAttachments?: BotPostAttachment[];
  guildId?: string;
  pingRoleIds?: string[];
}

export interface BotPostAttachment {
  dataUrl: string;
  name: string;
}

export interface FeatureHighlightDiscordImage {
  embedUrl: string;
  attachment?: BotPostAttachment;
  attachmentBytes?: number;
}

export interface FeatureHighlightDiscordSlideMedia {
  video: FeatureHighlightDiscordImage | null;
  image: FeatureHighlightDiscordImage | null;
}

export interface CardScannedEmbedOptions {
  isFoil?: boolean;
  foilType?: string;
  collectionName?: string;
  gameName?: string;
  collectionGuid?: string;
  capturedImageDataUrl?: string;
  priceSource?: PriceSource;
}

export interface CardScannedEmbedResult {
  embed: DiscordEmbed;
  referenceImageUrl?: string;
}

export interface NotifyConfig {
  channelId: string | null;
  threadId: string | null;
  pingRoleId: string | null;
  source: "collection" | "org";
}

export type PriceSyncSourceOutcome =
  | { status: "updated"; prices: number; products?: number; failures?: number }
  | { status: "unchanged" }
  | { status: "failed" };

export interface PriceSyncSummary {
  forced: boolean;
  sources: Record<string, PriceSyncSourceOutcome>;
  refreshedCards: number | null;
}

export interface CardReservationCreatedNotification {
  orgId: string;
  catalogName: string;
  guestName: string;
  cardNames: string[];
  heldCount: number;
}

export interface TradeOfferCreatedNotification {
  scope: TradeOfferScope;
  offerGuid: string;
  guestName: string;
  wantedCount: number;
  offeredCount: number;
  offeredCash: TradeOfferCash | null;
}
