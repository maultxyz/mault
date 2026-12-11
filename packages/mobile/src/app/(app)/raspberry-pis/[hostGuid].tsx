import { router, useLocalSearchParams } from "expo-router";
import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { AppText } from "@/components/ui/app-text";
import { Button } from "@/components/ui/button";
import { Callout } from "@/components/ui/callout";
import { Icon } from "@/components/ui/icon";
import { PageHeader } from "@/components/ui/page-header";
import { QueryErrorState } from "@/components/ui/query-error-state";
import { Screen } from "@/components/ui/screen";
import { Skeleton } from "@/components/ui/skeleton";
import { Surface } from "@/components/ui/surface";
import { MachineBinGrid } from "@/features/machines/components/machine-bin-grid";
import { MachineCameraView } from "@/features/machines/components/machine-camera-view";
import { MachinePresetRow } from "@/features/machines/components/machine-preset-row";
import { MachineRecentCards } from "@/features/machines/components/machine-recent-cards";
import { useRaspberryPiHub } from "@/features/raspberry-pis/api/use-raspberry-pi-hub";
import { RaspberryPiRunSummary } from "@/features/raspberry-pis/components/raspberry-pi-run-summary";
import { RaspberryPiScanControls } from "@/features/raspberry-pis/components/raspberry-pi-scan-controls";
import { RaspberryPiUpdateStatus } from "@/features/raspberry-pis/components/raspberry-pi-update-status";
import { useTheme } from "@/hooks/use-theme";
import { RASPBERRY_PIS_SETTINGS_ROUTE } from "@/lib/constants/raspberry-pis";
import { SPACING, SURFACE_RADIUS } from "@/lib/constants/theme";
import { formatShortDate } from "@/lib/dates";

export default function RaspberryPiScreen() {
  const { t, i18n } = useTranslation();
  const colors = useTheme();
  const { hostGuid } = useLocalSearchParams<{ hostGuid: string }>();
  const hub = useRaspberryPiHub();
  const entry = hub.entries.find((candidate) => candidate.host.guid === hostGuid) ?? null;
  const machine = entry?.machine ?? null;

  return (
    <Screen
      onRefresh={() => hub.refetch()}
      header={<PageHeader title={entry?.host.name ?? t("machines.hub.title")} onBack={() => router.back()} />}
    >
      {!entry ? (
        hub.isError || (!hub.isLoading && !hub.isFlagLoading) ? (
          <QueryErrorState title={t("machines.hub.loadFailed")} onRetry={() => void hub.refetch()} />
        ) : (
          <View style={{ gap: SPACING.lg }}>
            <Skeleton height={240} radius={SURFACE_RADIUS} />
            <Skeleton height={120} radius={SURFACE_RADIUS} />
          </View>
        )
      ) : (
        <View style={{ gap: SPACING.lg }}>
          {machine ? (
            <MachineCameraView machine={machine} isVisible />
          ) : (
            <Surface style={{ alignItems: "center", gap: SPACING.sm }}>
              <Icon name="camera" size={28} color={colors.mutedForeground} />
              <AppText size="sm" tone="secondary" style={{ textAlign: "center" }}>
                {entry.host.connected ? t("machines.camera.idle") : t("machines.hub.cameraOffline")}
              </AppText>
            </Surface>
          )}
          <Surface>
            <View style={{ gap: SPACING.md }}>
              <AppText size="lg" heading weight="semibold" accessibilityRole="header">
                {t("machines.hub.runHeading")}
              </AppText>
              <RaspberryPiRunSummary host={entry.host} machine={machine} />
              <RaspberryPiScanControls host={entry.host} showsStartRun />
              <AppText size="xs" tone="secondary">
                {t("machines.controls.remoteNote")}
              </AppText>
            </View>
          </Surface>
          {machine ? (
            <>
              <MachinePresetRow machine={machine} />
              <MachineRecentCards machine={machine} />
              <MachineBinGrid machine={machine} />
            </>
          ) : (
            <Callout tone="info" title={t("machines.bins.unavailable")} />
          )}
          <Surface>
            <View style={{ gap: SPACING.md }}>
              <AppText size="lg" heading weight="semibold" accessibilityRole="header">
                {t("machines.hub.deviceHeading")}
              </AppText>
              <AppText size="sm" tone="secondary">
                {[
                  t("settings.raspberryPis.linkedOn", { date: formatShortDate(entry.host.pairedAt, i18n.language) }),
                  entry.host.lastSeenAt
                    ? t("settings.raspberryPis.lastSeen", {
                        date: formatShortDate(entry.host.lastSeenAt, i18n.language),
                      })
                    : null,
                  entry.host.update?.installedVersion
                    ? t("settings.raspberryPis.version", { version: entry.host.update.installedVersion })
                    : null,
                ]
                  .filter(Boolean)
                  .join(" · ")}
              </AppText>
              <RaspberryPiUpdateStatus host={entry.host} canManage={hub.canManage} />
              <Button
                variant="secondary"
                icon="edit"
                label={t("machines.hub.manage")}
                onPress={() => router.push(RASPBERRY_PIS_SETTINGS_ROUTE)}
              />
            </View>
          </Surface>
        </View>
      )}
    </Screen>
  );
}
