import {
  summarizeScanActivity,
  useStationScanActivities,
} from "@/features/scanner/lib/station-scan-activity-store";
import { useSupportsDiscordPresence } from "@/hooks/use-supports-discord-presence";
import { useDiscordPresenceEnabled } from "@/lib/discord-presence-preference";
import { useEffect } from "react";
import { useTranslation } from "react-i18next";

export function DiscordPresenceSync() {
  const { t } = useTranslation("common");
  const isSupported = useSupportsDiscordPresence();
  const isSharing = useDiscordPresenceEnabled() && isSupported;
  const activities = useStationScanActivities();
  const { runningSince, cardsScanned, gameName } = summarizeScanActivity(activities.values());

  const scanningText = gameName
    ? t("discordPresence.scanningGame", { game: gameName })
    : t("discordPresence.scanning");
  const restingText = cardsScanned > 0 ? t("discordPresence.paused") : t("discordPresence.idle");
  const details = runningSince !== null ? scanningText : restingText;
  const state = cardsScanned > 0 ? t("discordPresence.cardsScanned", { count: cardsScanned }) : undefined;
  const startedAt = runningSince ?? undefined;

  useEffect(() => {
    if (!isSharing) return;
    window.maultDesktop?.setDiscordPresence?.({ details, state, startedAt });
  }, [isSharing, details, state, startedAt]);

  useEffect(() => {
    if (!isSharing) return;
    return () => window.maultDesktop?.setDiscordPresence?.(null);
  }, [isSharing]);

  return null;
}
