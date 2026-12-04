import type { PlayingCardWithDistance } from "@magic-vault/shared";
import {
  buildCardScannedEmbed,
  buildScanSessionStartEmbed,
  buildSortingLogicSummary,
  sendDiscordNotification,
} from "../../lib/discord";
import { renderScanNotificationImage } from "../../lib/discord/scan-notification-image";
import { loadDiscordScanNotificationSettings } from "../../lib/discord/scan-notification-settings";
import { postMatchingNotificationRules } from "../../lib/notification-rules";
import { enqueueScanNotification } from "../../lib/scan-notification-queue";
import type { NotifyCardScannedParams } from "../../lib/interfaces/collections";

export function notifyCardScanned(params: NotifyCardScannedParams): void {
  const {
    orgId,
    collectionGuid,
    isNewSession,
    card,
    isFoil,
    foilType,
    collectionName,
    gameName,
    gameId,
    capturedImageUrl,
  } = params;

  enqueueScanNotification(async () => {
    const settings = await loadDiscordScanNotificationSettings(orgId, gameId);
    if (!settings.guildId) return;
    if (!settings.notifiesOnScan && settings.rules.length === 0) return;

    const { embed, referenceImageUrl } = buildCardScannedEmbed(card, {
      isFoil,
      foilType,
      collectionName,
      gameName,
      collectionGuid,
      capturedImageDataUrl: capturedImageUrl,
      priceSource: settings.priceSource,
    });

    let attachment: Promise<string | undefined> | null = null;
    const loadAttachmentDataUrl = () => {
      attachment ??= capturedImageUrl
        ? renderScanNotificationImage(capturedImageUrl, referenceImageUrl)
        : Promise.resolve(undefined);
      return attachment;
    };

    const ruleNotifications = postMatchingNotificationRules({
      settings,
      card,
      scan: { isFoil, foilType },
      embed,
      loadAttachmentDataUrl,
    }).catch((err) => {
      console.error("[discord] Failed to post notification rules:", err);
    });

    if (settings.notifiesOnScan) {
      if (isNewSession) {
        const sortingLogicSummary = await buildSortingLogicSummary(
          orgId,
          gameId,
        );
        await sendDiscordNotification(
          orgId,
          buildScanSessionStartEmbed(
            collectionName ?? "Unknown collection",
            sortingLogicSummary,
          ),
          "scan",
          undefined,
          collectionGuid,
        );
      }

      await sendDiscordNotification(
        orgId,
        embed,
        "scan",
        await loadAttachmentDataUrl(),
        collectionGuid,
      );
    }

    await ruleNotifications;
  });
}
