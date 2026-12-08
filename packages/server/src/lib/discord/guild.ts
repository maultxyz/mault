import type {
  DiscordGuildInfo,
  PlatformDiscordGuildSummary,
} from "@magic-vault/shared";
import { DISCORD_GUILD_FETCH_TIMEOUT_MS } from "../constants/discord";
import type { DiscordChannelCheckFailure } from "../interfaces/discord";

export async function fetchDiscordGuild(
  guildId: string,
): Promise<{ reachable: boolean; guild: DiscordGuildInfo | null }> {
  const botUrl = process.env.BOT_URL;
  const botSecret = process.env.BOT_API_SECRET;
  if (!botUrl || !botSecret) return { reachable: false, guild: null };

  try {
    const res = await fetch(
      `${botUrl}/guilds/${encodeURIComponent(guildId)}`,
      {
        headers: { "X-Bot-Secret": botSecret },
        signal: AbortSignal.timeout(DISCORD_GUILD_FETCH_TIMEOUT_MS),
      },
    );
    if (res.status === 404) return { reachable: true, guild: null };
    if (!res.ok) return { reachable: false, guild: null };
    const body = (await res.json()) as { data?: DiscordGuildInfo };
    return { reachable: true, guild: body.data ?? null };
  } catch (err) {
    console.error("[discord] Failed to fetch guild from bot:", err);
    return { reachable: false, guild: null };
  }
}

export async function fetchDiscordGuilds(): Promise<{
  reachable: boolean;
  guilds: PlatformDiscordGuildSummary[];
}> {
  const botUrl = process.env.BOT_URL;
  const botSecret = process.env.BOT_API_SECRET;
  if (!botUrl || !botSecret) return { reachable: false, guilds: [] };

  try {
    const res = await fetch(`${botUrl}/guilds`, {
      headers: { "X-Bot-Secret": botSecret },
      signal: AbortSignal.timeout(DISCORD_GUILD_FETCH_TIMEOUT_MS),
    });
    if (!res.ok) return { reachable: false, guilds: [] };
    const body = (await res.json()) as { data?: PlatformDiscordGuildSummary[] };
    return { reachable: true, guilds: body.data ?? [] };
  } catch (err) {
    console.error("[discord] Failed to list guilds from bot:", err);
    return { reachable: false, guilds: [] };
  }
}

export async function checkDiscordChannel(
  guildId: string,
  channelId: string,
): Promise<DiscordChannelCheckFailure | null> {
  const { reachable, guild } = await fetchDiscordGuild(guildId);
  if (!reachable) {
    return { status: 502, message: "The Discord bot isn't reachable." };
  }
  return discordChannelProblem(guild, channelId);
}

export function discordChannelProblem(
  guild: DiscordGuildInfo | null,
  channelId: string,
): DiscordChannelCheckFailure | null {
  const channel = guild?.channels.find((ch) => ch.id === channelId);
  if (!channel) {
    return { status: 400, message: "That channel isn't in the server." };
  }
  if (channel.missingPermissions.length) {
    return {
      status: 400,
      message: `The bot is missing permissions in that channel: ${channel.missingPermissions.join(", ")}.`,
    };
  }
  return null;
}
