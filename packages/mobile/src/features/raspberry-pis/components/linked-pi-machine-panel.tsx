import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { AppText } from "@/components/ui/app-text";
import { Callout } from "@/components/ui/callout";
import { Icon } from "@/components/ui/icon";
import { Surface } from "@/components/ui/surface";
import { MachineBinGrid } from "@/features/machines/components/machine-bin-grid";
import { MachineCameraView } from "@/features/machines/components/machine-camera-view";
import { MachinePresetRow } from "@/features/machines/components/machine-preset-row";
import { MachineRecentCards } from "@/features/machines/components/machine-recent-cards";
import { RaspberryPiRunSummary } from "@/features/raspberry-pis/components/raspberry-pi-run-summary";
import { RaspberryPiScanControls } from "@/features/raspberry-pis/components/raspberry-pi-scan-controls";
import { useTheme } from "@/hooks/use-theme";
import { SPACING } from "@/lib/constants/theme";
import type { LinkedPiMachinePanelProps } from "@/lib/interfaces/machines";

export function LinkedPiMachinePanel({ host, machine, showsName, isVisible }: LinkedPiMachinePanelProps) {
  const { t } = useTranslation();
  const colors = useTheme();

  return (
    <View style={{ gap: SPACING.lg }}>
      {showsName ? (
        <AppText size="lg" heading weight="semibold" accessibilityRole="header" numberOfLines={1}>
          {host.name}
        </AppText>
      ) : null}
      {machine ? (
        <MachineCameraView machine={machine} isVisible={isVisible} />
      ) : (
        <Surface style={{ alignItems: "center", gap: SPACING.sm }}>
          <Icon name="camera" size={28} color={colors.mutedForeground} />
          <AppText size="sm" tone="secondary" style={{ textAlign: "center" }}>
            {host.connected ? t("machines.camera.idle") : t("machines.hub.cameraOffline")}
          </AppText>
        </Surface>
      )}
      <RaspberryPiRunSummary host={host} machine={machine} />
      <RaspberryPiScanControls host={host} showsStartRun />
      <AppText size="xs" tone="secondary">
        {t("machines.controls.remoteNote")}
      </AppText>
      {machine ? (
        <>
          <MachinePresetRow machine={machine} />
          <MachineRecentCards machine={machine} />
          <MachineBinGrid machine={machine} />
        </>
      ) : (
        <Callout tone="info" title={t("machines.bins.unavailable")} />
      )}
    </View>
  );
}
