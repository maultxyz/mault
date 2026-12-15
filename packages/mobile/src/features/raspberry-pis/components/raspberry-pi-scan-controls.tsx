import { router } from "expo-router";
import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { piHostScanControls } from "@magic-vault/shared";
import { Button } from "@/components/ui/button";
import { SwitchRow } from "@/components/ui/switch-row";
import { useRaspberryPiScan } from "@/features/raspberry-pis/api/use-raspberry-pis";
import { RASPBERRY_PI_RUN_ROUTE } from "@/lib/constants/raspberry-pis";
import { SPACING } from "@/lib/constants/theme";
import type { RaspberryPiScanControlsProps } from "@/lib/interfaces/raspberry-pis";

export function RaspberryPiScanControls({ host, showsStartRun = false }: RaspberryPiScanControlsProps) {
  const { t } = useTranslation();
  const scan = useRaspberryPiScan(host.guid);
  const controls = piHostScanControls(host);
  const scanState = host.scanState;
  const isActive = controls.canPause || controls.canResume;
  const canStartRun = showsStartRun && host.connected && (controls.statusKey === "idle" || controls.statusKey === "error");

  return (
    <>
      {isActive && scanState ? (
        <SwitchRow
          title={t("settings.raspberryPis.autoFeedLabel")}
          value={scanState.autoFeed}
          disabled={scan.isPending}
          onValueChange={(autoFeed) => scan.mutate({ kind: "settings", body: { autoFeed } })}
        />
      ) : null}
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: SPACING.sm }}>
        {canStartRun ? (
          <Button
            icon="play"
            label={t("settings.raspberryPis.startRun")}
            onPress={() => router.push({ pathname: RASPBERRY_PI_RUN_ROUTE, params: { hostGuid: host.guid } })}
          />
        ) : null}
        {controls.canPause ? (
          <Button
            variant="secondary"
            icon="pause"
            label={t("settings.raspberryPis.pause")}
            disabled={scan.isPending}
            onPress={() => scan.mutate({ kind: "action", action: "pause" })}
          />
        ) : null}
        {controls.canResume && controls.secondAttemptHold ? (
          <>
            <Button
              icon="refresh"
              label={t("settings.raspberryPis.tryAgain")}
              disabled={scan.isPending}
              onPress={() => scan.mutate({ kind: "resume", body: { secondAttempt: "tryAgain" } })}
            />
            <Button
              variant="secondary"
              icon="arrowRight"
              label={t("settings.raspberryPis.sortAnyway")}
              disabled={scan.isPending}
              onPress={() => scan.mutate({ kind: "resume", body: { secondAttempt: "sortAnyway" } })}
            />
          </>
        ) : controls.canResume ? (
          <Button
            variant="secondary"
            icon="play"
            label={t("settings.raspberryPis.resume")}
            disabled={scan.isPending}
            onPress={() => scan.mutate({ kind: "action", action: "resume" })}
          />
        ) : null}
        {controls.canPause && scanState && !scanState.autoFeed ? (
          <Button
            variant="secondary"
            icon="arrowRight"
            label={t("settings.raspberryPis.feed")}
            disabled={scan.isPending}
            onPress={() => scan.mutate({ kind: "action", action: "feed" })}
          />
        ) : null}
        {controls.canStop ? (
          <Button
            variant="secondary"
            icon="stop"
            label={t("settings.raspberryPis.stop")}
            disabled={scan.isPending}
            onPress={() => scan.mutate({ kind: "stop" })}
          />
        ) : null}
        {controls.canEmergencyStop ? (
          <Button
            variant="destructive"
            icon="handStop"
            label={t("settings.raspberryPis.emergencyStop")}
            onPress={() => scan.mutate({ kind: "action", action: "emergency-stop" })}
          />
        ) : null}
      </View>
    </>
  );
}
