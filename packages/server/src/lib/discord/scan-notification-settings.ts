import {
  toOrgPriceSource,
  withScanRuleFields,
  type BinRuleGroup,
  type FieldMeta,
} from "@magic-vault/shared";
import { and, asc, eq, isNotNull } from "drizzle-orm";
import { db } from "../../db";
import { games, notificationRules, orgSettings } from "../../db/schema";
import {
  DISCORD_SCAN_NOTIFICATION_SETTINGS_CACHE_MAX_ENTRIES,
  DISCORD_SCAN_NOTIFICATION_SETTINGS_CACHE_TTL_MS,
} from "../constants/scan-event-read-caches";
import type {
  DiscordScanNotificationRule,
  DiscordScanNotificationSettings,
} from "../interfaces/scan-event-read-caches";
import { createOrgReadCache } from "../org-read-cache";

const discordScanNotificationSettingsCache =
  createOrgReadCache<DiscordScanNotificationSettings>(
    "org.discordScanNotificationSettings",
    DISCORD_SCAN_NOTIFICATION_SETTINGS_CACHE_TTL_MS,
    DISCORD_SCAN_NOTIFICATION_SETTINGS_CACHE_MAX_ENTRIES,
    0,
    { isUnaffectedByCardWrites: true },
  );

async function loadEnabledNotificationRules(
  orgId: string,
  gameId: number,
): Promise<DiscordScanNotificationRule[]> {
  const rows = await db
    .select({
      name: notificationRules.name,
      rules: notificationRules.rules,
      channelId: notificationRules.channelId,
      roleId: notificationRules.roleId,
    })
    .from(notificationRules)
    .where(
      and(
        eq(notificationRules.orgId, orgId),
        eq(notificationRules.gameId, gameId),
        eq(notificationRules.isEnabled, true),
        eq(notificationRules.isDeleted, false),
        isNotNull(notificationRules.channelId),
      ),
    )
    .orderBy(asc(notificationRules.id));
  return rows.map((row) => ({
    name: row.name,
    rules: row.rules as BinRuleGroup,
    channelId: row.channelId!,
    roleId: row.roleId,
  }));
}

async function loadRuleFields(gameId: number): Promise<FieldMeta[]> {
  const game = await db.query.games.findFirst({
    where: eq(games.id, gameId),
    columns: { key: true, fieldDefinitions: true, foilTypes: true },
  });
  return withScanRuleFields(
    (game?.fieldDefinitions as FieldMeta[] | undefined) ?? [],
    (game?.foilTypes as string[] | undefined) ?? [],
    game?.key,
  );
}

async function loadSettings(
  orgId: string,
  gameId: number | null,
): Promise<DiscordScanNotificationSettings> {
  const row = await db.query.orgSettings.findFirst({
    where: eq(orgSettings.orgId, orgId),
    columns: {
      discordGuildId: true,
      discordNotifyOnScan: true,
      priceSource: true,
    },
  });
  const settings: DiscordScanNotificationSettings = {
    guildId: row?.discordGuildId ?? null,
    notifiesOnScan: row?.discordNotifyOnScan === true,
    priceSource: toOrgPriceSource(row?.priceSource),
    rules: [],
    ruleFields: [],
  };
  if (!settings.guildId || gameId === null) return settings;
  const rules = await loadEnabledNotificationRules(orgId, gameId);
  if (rules.length === 0) return settings;
  return { ...settings, rules, ruleFields: await loadRuleFields(gameId) };
}

export function loadDiscordScanNotificationSettings(
  orgId: string,
  gameId: number | null,
): Promise<DiscordScanNotificationSettings> {
  return discordScanNotificationSettingsCache.get(
    orgId,
    String(gameId),
    () => loadSettings(orgId, gameId),
  );
}
