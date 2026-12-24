import { SettingsGroupCard } from "@/components/settings-group-card";
import { SettingsGroup } from "@/components/settings-group";
import { SettingsJumpList } from "@/components/settings-jump-list";
import { SettingsSections } from "@/components/settings-section";
import { CardSyncProvider } from "@/features/admin/api/use-card-sync";
import { CardDatabaseManager } from "@/features/admin/components/card-database-manager";
import { CardSyncPanel } from "@/features/admin/components/card-sync-panel";
import { DumpCardDatabasePanel } from "@/features/admin/components/dump-card-database-panel";
import { ScanStatsOverviewPanel } from "@/features/admin/components/scan-stats-overview-panel";
import { SyncApiKeysManager } from "@/features/admin/components/sync-api-keys-manager";
import { SyncCardByIdPanel } from "@/features/admin/components/sync-card-by-id-panel";
import { GamesManager } from "@/features/games/components/games-manager";
import { useRole } from "@/hooks/use-role";
import { ADMIN_CARDS_GROUP_IDS } from "@/lib/constants/admin";
import { useTranslation } from "react-i18next";

export default function AdminCardsPage() {
  const { t } = useTranslation("admin");
  const { isAdmin } = useRole();

  if (!isAdmin) {
    return (
      <SettingsGroupCard>
        <ScanStatsOverviewPanel />
        <GamesManager />
      </SettingsGroupCard>
    );
  }

  const activityLabel = t("pageGroups.gamesAndActivity");
  const cardDataLabel = t("pageGroups.cardData");
  const automationLabel = t("pageGroups.automation");

  return (
    <CardSyncProvider>
      <SettingsSections>
        <SettingsJumpList
          items={[
            { id: ADMIN_CARDS_GROUP_IDS.activity, label: activityLabel },
            { id: ADMIN_CARDS_GROUP_IDS.cardData, label: cardDataLabel },
            { id: ADMIN_CARDS_GROUP_IDS.automation, label: automationLabel },
          ]}
        />
        <SettingsGroup id={ADMIN_CARDS_GROUP_IDS.activity} heading={activityLabel}>
          <ScanStatsOverviewPanel />
          <GamesManager />
        </SettingsGroup>
        <SettingsGroup id={ADMIN_CARDS_GROUP_IDS.cardData} heading={cardDataLabel}>
          <CardSyncPanel />
          <SyncCardByIdPanel />
          <CardDatabaseManager />
        </SettingsGroup>
        <SettingsGroup id={ADMIN_CARDS_GROUP_IDS.automation} heading={automationLabel}>
          <SyncApiKeysManager />
          <DumpCardDatabasePanel />
        </SettingsGroup>
      </SettingsSections>
    </CardSyncProvider>
  );
}
