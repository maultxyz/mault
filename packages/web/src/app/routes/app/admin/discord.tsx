import { SettingsGroup } from "@/components/settings-group";
import { SettingsGroups } from "@/components/settings-groups";
import { PlatformDiscordChannelsManager } from "@/features/admin/components/platform-discord-channels-manager";
import { AnnouncementsManager } from "@/features/announcements/components/announcements-manager";
import { ADMIN_DISCORD_GROUP_IDS } from "@/lib/constants/admin";
import { useTranslation } from "react-i18next";

export default function AdminDiscordPage() {
  const { t } = useTranslation("admin");
  const serverLabel = t("pageGroups.discordServer");
  const inAppLabel = t("pageGroups.inApp");

  return (
    <SettingsGroups
      items={[
        { id: ADMIN_DISCORD_GROUP_IDS.server, label: serverLabel },
        { id: ADMIN_DISCORD_GROUP_IDS.inApp, label: inAppLabel },
      ]}
    >
      <SettingsGroup id={ADMIN_DISCORD_GROUP_IDS.server} heading={serverLabel}>
        <PlatformDiscordChannelsManager />
      </SettingsGroup>
      <SettingsGroup id={ADMIN_DISCORD_GROUP_IDS.inApp} heading={inAppLabel}>
        <AnnouncementsManager />
      </SettingsGroup>
    </SettingsGroups>
  );
}
