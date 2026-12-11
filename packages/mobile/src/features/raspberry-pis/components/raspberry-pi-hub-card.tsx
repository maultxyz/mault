import { router } from "expo-router";
import { useTranslation } from "react-i18next";
import { Pressable, View } from "react-native";
import { machineShowsLiveCamera, raspberryPiHubStatus } from "@magic-vault/shared";
import { AppText } from "@/components/ui/app-text";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { Surface } from "@/components/ui/surface";
import { MachineCameraView } from "@/features/machines/components/machine-camera-view";
import { RaspberryPiRunSummary } from "@/features/raspberry-pis/components/raspberry-pi-run-summary";
import { useTheme } from "@/hooks/use-theme";
import { RASPBERRY_PI_PAGE_ROUTE, RASPBERRY_PI_RUN_ROUTE } from "@/lib/constants/raspberry-pis";
import { SPACING } from "@/lib/constants/theme";
import type { RaspberryPiHubCardProps } from "@/lib/interfaces/raspberry-pis";

export function RaspberryPiHubCard({ entry }: RaspberryPiHubCardProps) {
  const { t } = useTranslation();
  const colors = useTheme();
  const { host, machine } = entry;
  const statusKey = raspberryPiHubStatus(host, machine);
  const openPage = () => router.push({ pathname: RASPBERRY_PI_PAGE_ROUTE, params: { hostGuid: host.guid } });

  return (
    <Surface>
      <View style={{ gap: SPACING.md }}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t("machines.hub.open", { name: host.name })}
          onPress={openPage}
          style={{ flexDirection: "row", alignItems: "center", gap: SPACING.sm }}
        >
          <AppText weight="semibold" numberOfLines={1} style={{ flex: 1 }}>
            {host.name}
          </AppText>
          <Icon name="chevron" size={18} color={colors.mutedForeground} />
        </Pressable>
        {machine && machineShowsLiveCamera(machine) ? <MachineCameraView machine={machine} isVisible /> : null}
        <RaspberryPiRunSummary host={host} machine={machine} />
        {statusKey === "idle" ? (
          <Button
            icon="play"
            label={t("machines.hub.run.open")}
            onPress={() => router.push({ pathname: RASPBERRY_PI_RUN_ROUTE, params: { hostGuid: host.guid } })}
          />
        ) : null}
      </View>
    </Surface>
  );
}
