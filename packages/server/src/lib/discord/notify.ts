import type { PlatformDiscordChannelKey } from "@magic-vault/shared";
import { and, eq, sql } from "drizzle-orm";
import { db } from "../../db";
import { collections, orgSettings } from "../../db/schema";
import { loadPlatformDiscordChannel } from "../platform-discord-channels";
import type {
  BotPostRequest,
  DiscordEmbed,
  DiscordNotificationKind,
  DiscordNotifyOutcome,
} from "../interfaces/discord";
import type {
  NotifyConfigRow,
  NotifyConfigWithThreads,
} from "../interfaces/scan-event-read-caches";

const SCAN_THREAD_NAME = "Card Scans";

async function getNotifyConfig(
  orgId: string,
  kind: DiscordNotificationKind,
  collectionGuid?: string,
): Promise<NotifyConfigWithThreads> {
  const collectionMatch = collectionGuid
    ? and(
        eq(collections.guid, collectionGuid),
        eq(collections.orgId, orgId),
        eq(collections.isDeleted, false),
      )
    : sql`false`;
  const result = await db.execute(sql`
    SELECT
      ${orgSettings.discordScanChannelId} AS discord_scan_channel_id,
      ${orgSettings.discordScanThreadId} AS discord_scan_thread_id,
      ${orgSettings.discordErrorChannelId} AS discord_error_channel_id,
      ${orgSettings.discordErrorThreadId} AS discord_error_thread_id,
      ${orgSettings.discordScanRoleId} AS discord_scan_role_id,
      ${orgSettings.discordErrorRoleId} AS discord_error_role_id,
      ${orgSettings.discordTradeChannelId} AS discord_trade_channel_id,
      ${orgSettings.discordTradeRoleId} AS discord_trade_role_id,
      ${orgSettings.discordScanUseThreads} AS discord_scan_use_threads,
      ${collections.discordScanChannelId} AS collection_scan_channel_id,
      ${collections.discordScanThreadId} AS collection_scan_thread_id,
      ${collections.discordErrorChannelId} AS collection_error_channel_id,
      ${collections.discordErrorThreadId} AS collection_error_thread_id
    FROM (SELECT 1) AS notify_config_anchor
    LEFT JOIN ${orgSettings} ON ${orgSettings.orgId} = ${orgId}
    LEFT JOIN ${collections} ON ${collectionMatch}
    LIMIT 1
  `);
  const row = result.rows[0] as unknown as NotifyConfigRow | undefined;
  const usesScanThreads = row?.discord_scan_use_threads ?? true;
  if (kind === "trade") {
    return {
      channelId: row?.discord_trade_channel_id ?? null,
      threadId: null,
      pingRoleId: row?.discord_trade_role_id ?? null,
      source: "org",
      usesScanThreads,
    };
  }
  const pingRoleId =
    (kind === "scan" ? row?.discord_scan_role_id : row?.discord_error_role_id) ??
    null;

  const collectionChannelId =
    kind === "scan"
      ? row?.collection_scan_channel_id
      : row?.collection_error_channel_id;
  if (collectionGuid && collectionChannelId) {
    return {
      channelId: collectionChannelId,
      threadId:
        (kind === "scan"
          ? row?.collection_scan_thread_id
          : row?.collection_error_thread_id) ?? null,
      pingRoleId,
      source: "collection",
      usesScanThreads,
    };
  }

  return {
    channelId:
      (kind === "scan"
        ? row?.discord_scan_channel_id
        : row?.discord_error_channel_id) ?? null,
    threadId:
      (kind === "scan"
        ? row?.discord_scan_thread_id
        : row?.discord_error_thread_id) ?? null,
    pingRoleId,
    source: "org",
    usesScanThreads,
  };
}

async function postEmbedToBot(
  request: BotPostRequest,
): Promise<{ ok: boolean; threadId: string | null }> {
  const botUrl = process.env.BOT_URL;
  const botSecret = process.env.BOT_API_SECRET;
  if (!botUrl || !botSecret) return { ok: false, threadId: null };

  try {
    const res = await fetch(`${botUrl}/notify`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Bot-Secret": botSecret,
      },
      body: JSON.stringify({
        ...request,
        useThread: !!request.threadName,
      }),
    });
    if (!res.ok) {
      console.error(`[discord] Bot notify POST failed: ${res.status}`);
      return { ok: false, threadId: null };
    }

    const result = (await res.json()) as {
      success: boolean;
      data?: { threadId?: string };
    };
    return { ok: result.success, threadId: result.data?.threadId ?? null };
  } catch (err) {
    console.error("[discord] Failed to send bot notification:", err);
    return { ok: false, threadId: null };
  }
}

export async function sendDiscordNotification(
  orgId: string,
  embed: DiscordEmbed,
  kind: DiscordNotificationKind,
  attachmentDataUrl?: string,
  collectionGuid?: string,
): Promise<DiscordNotifyOutcome> {
  const config = await getNotifyConfig(orgId, kind, collectionGuid);
  if (!config.channelId) return "no_channel";
  const pingRoleIds = config.pingRoleId ? [config.pingRoleId] : [];

  if (kind !== "scan" || !config.usesScanThreads) {
    const { ok } = await postEmbedToBot({
      channelId: config.channelId,
      embed,
      attachmentDataUrl,
      pingRoleIds,
    });
    return ok ? "sent" : "failed";
  }

  const { ok, threadId: newThreadId } = await postEmbedToBot({
    channelId: config.channelId,
    threadId: config.threadId,
    threadName: SCAN_THREAD_NAME,
    embed,
    attachmentDataUrl,
    pingRoleIds,
  });
  if (newThreadId && newThreadId !== config.threadId) {
    const update = { discordScanThreadId: newThreadId, updatedAt: new Date() };
    if (config.source === "collection" && collectionGuid) {
      await db
        .update(collections)
        .set(update)
        .where(
          and(eq(collections.guid, collectionGuid), eq(collections.orgId, orgId)),
        );
    } else {
      await db
        .update(orgSettings)
        .set(update)
        .where(eq(orgSettings.orgId, orgId));
    }
  }
  return ok ? "sent" : "failed";
}

export async function sendPlatformDiscordNotification(
  key: PlatformDiscordChannelKey,
  embed: DiscordEmbed,
): Promise<DiscordNotifyOutcome> {
  const { guildId, channelId } = await loadPlatformDiscordChannel(key);
  if (!guildId || !channelId) return "no_channel";

  const { ok } = await postEmbedToBot({ guildId, channelId, embed });
  return ok ? "sent" : "failed";
}

export async function sendDiscordChannelMessage(
  request: Required<Pick<BotPostRequest, "guildId">> & BotPostRequest,
): Promise<boolean> {
  const { ok } = await postEmbedToBot(request);
  return ok;
}
