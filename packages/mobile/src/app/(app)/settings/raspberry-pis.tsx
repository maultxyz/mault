import { Redirect } from "expo-router";
import { useTranslation } from "react-i18next";
import { useRaspberryPis } from "@/features/raspberry-pis/api/use-raspberry-pis";
import { RaspberryPisSettingsSections } from "@/features/raspberry-pis/components/raspberry-pis-settings-sections";
import { useSettingsRegroupEnabled } from "@/features/settings/api/use-settings-regroup-enabled";
import { SettingsPage } from "@/features/settings/components/settings-page";

export default function RaspberryPisSettingsScreen() {
  const { t } = useTranslation();
  const { query } = useRaspberryPis();
  if (useSettingsRegroupEnabled()) return <Redirect href="/settings/sorter" />;
  return (
    <SettingsPage
      title={t("settings.raspberryPis.heading")}
      isLoading={query.isLoading}
      isLoadError={query.isError && !query.data}
      isRetryingLoad={query.isRefetching}
      onRetryLoad={() => void query.refetch()}
      onRefresh={() => query.refetch()}
    >
      <RaspberryPisSettingsSections />
    </SettingsPage>
  );
}
