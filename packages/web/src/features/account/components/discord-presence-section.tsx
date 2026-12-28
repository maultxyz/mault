import { DeviceSettingBadge } from "@/components/device-setting-badge";
import { SettingsSection } from "@/components/settings-section";
import { Switch } from "@/components/ui/switch";
import { useSupportsDiscordPresence } from "@/hooks/use-supports-discord-presence";
import {
  setDiscordPresenceEnabled,
  useDiscordPresenceEnabled,
} from "@/lib/discord-presence-preference";
import { useTranslation } from "react-i18next";

export function DiscordPresenceSection() {
  const { t } = useTranslation("account");
  const isSupported = useSupportsDiscordPresence();
  const isEnabled = useDiscordPresenceEnabled();

  if (!isSupported) return null;

  return (
    <SettingsSection
      heading={t("discordPresence.heading")}
      description={t("discordPresence.description")}
      badge={<DeviceSettingBadge />}
      action={
        <Switch
          aria-label={t("discordPresence.label")}
          checked={isEnabled}
          onCheckedChange={setDiscordPresenceEnabled}
        />
      }
    />
  );
}
