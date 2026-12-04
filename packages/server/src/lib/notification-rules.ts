import {
  evaluateRuleGroup,
  type BinRuleGroup,
  type NotificationRule,
  type PlayingCard,
  type ScanRuleState,
  toRuleCard,
} from "@magic-vault/shared";
import { and, asc, eq } from "drizzle-orm";
import type { Transaction } from "../db";
import { games, notificationRules } from "../db/schema";
import { NOTIFICATION_RULE_FOOTER_PREFIX } from "./constants/discord";
import { sendDiscordChannelMessage } from "./discord";
import type { DiscordEmbed } from "./interfaces/discord";
import type { DiscordScanNotificationSettings } from "./interfaces/scan-event-read-caches";

export async function loadNotificationRules(
  tx: Transaction,
  orgId: string,
  gameId: number,
): Promise<NotificationRule[]> {
  const rows = await tx
    .select({
      guid: notificationRules.guid,
      gameGuid: games.guid,
      name: notificationRules.name,
      isEnabled: notificationRules.isEnabled,
      rules: notificationRules.rules,
      channelId: notificationRules.channelId,
      roleId: notificationRules.roleId,
    })
    .from(notificationRules)
    .innerJoin(games, eq(games.id, notificationRules.gameId))
    .where(
      and(
        eq(notificationRules.orgId, orgId),
        eq(notificationRules.gameId, gameId),
        eq(notificationRules.isDeleted, false),
      ),
    )
    .orderBy(asc(notificationRules.id));
  return rows.map((row) => ({
    guid: row.guid!,
    gameGuid: row.gameGuid!,
    name: row.name,
    isEnabled: row.isEnabled,
    rules: row.rules as BinRuleGroup,
    channelId: row.channelId,
    roleId: row.roleId,
  }));
}

export async function postMatchingNotificationRules(params: {
  settings: DiscordScanNotificationSettings;
  card: PlayingCard;
  scan: ScanRuleState;
  embed: DiscordEmbed;
  loadAttachmentDataUrl: () => Promise<string | undefined>;
}): Promise<void> {
  const { settings, card, scan, embed, loadAttachmentDataUrl } = params;
  const { guildId, rules, ruleFields: fields } = settings;
  if (!guildId || !rules.length) return;
  const ruleCard = toRuleCard(card, scan);

  const matchesByChannel = new Map<
    string,
    { names: string[]; roleIds: Set<string> }
  >();
  for (const rule of rules) {
    if (!evaluateRuleGroup(ruleCard, rule.rules, fields)) {
      continue;
    }
    const match = matchesByChannel.get(rule.channelId) ?? {
      names: [],
      roleIds: new Set<string>(),
    };
    match.names.push(rule.name);
    if (rule.roleId) match.roleIds.add(rule.roleId);
    matchesByChannel.set(rule.channelId, match);
  }

  if (matchesByChannel.size === 0) return;
  const attachmentDataUrl = await loadAttachmentDataUrl();
  await Promise.all(
    [...matchesByChannel].map(([channelId, { names, roleIds }]) =>
      sendDiscordChannelMessage({
        guildId,
        channelId,
        embed: {
          ...embed,
          footer: {
            text: `${NOTIFICATION_RULE_FOOTER_PREFIX}${names.join(", ")}`,
          },
        },
        attachmentDataUrl,
        pingRoleIds: [...roleIds],
      }),
    ),
  );
}
