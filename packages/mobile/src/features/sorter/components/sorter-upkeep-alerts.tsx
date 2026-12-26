import { useMutation } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { Alert } from "react-native";
import { isFirmwareVersionOutdated } from "@magic-vault/shared";
import { Button } from "@/components/ui/button";
import { Callout } from "@/components/ui/callout";
import { useToast } from "@/components/ui/toast-provider";
import { saveDevice } from "@/features/calibration/api/calibration-configs";
import { useCalibrationTarget } from "@/features/calibration/api/use-calibration-target";
import { useMobileSorterToolsEnabled } from "@/features/sorter/api/use-mobile-sorter-tools-enabled";
import { useSorter } from "@/features/sorter/api/use-sorter";
import { useLatestFirmwareVersion } from "@/hooks/use-latest-firmware-version";
import { BUSY_PHASES } from "@/lib/constants/sorter";
import { errorMessageWithReason } from "@/lib/error-reason";

export function SorterUpkeepAlerts() {
  const { t } = useTranslation();
  const { showToast } = useToast();
  const sorter = useSorter();
  const { updateDevice } = useCalibrationTarget();
  const isEnabled = useMobileSorterToolsEnabled();
  const latestFirmwareVersion = useLatestFirmwareVersion();
  const { device } = sorter;
  const switchLayout = useMutation({
    mutationFn: async (deviceGuid: string) => {
      updateDevice(await saveDevice(deviceGuid, { channelLayout: "standard" }));
      await sorter.applySavedCalibration();
    },
    onSuccess: () => showToast({ message: t("sorter.channelLayout.done"), tone: "success" }),
    onError: (error) =>
      showToast({ message: errorMessageWithReason(t("sorter.channelLayout.failed"), error, t), tone: "destructive" }),
  });
  if (!isEnabled || !sorter.isConnected || !device) return null;

  const confirmSwitch = () =>
    Alert.alert(t("sorter.channelLayout.confirmTitle"), t("sorter.channelLayout.confirmDescription"), [
      { text: t("common.cancel"), style: "cancel" },
      { text: t("sorter.channelLayout.confirm"), style: "destructive", onPress: () => switchLayout.mutate(device.guid) },
    ]);

  return (
    <>
      {isFirmwareVersionOutdated(sorter.firmwareVersion, latestFirmwareVersion) ? (
        <Callout
          tone="warning"
          title={t("sorter.firmwareOutdated.title")}
          description={t("sorter.firmwareOutdated.description", {
            version: sorter.firmwareVersion,
            latest: latestFirmwareVersion,
          })}
        />
      ) : null}
      {device.channelLayout === "legacy" ? (
        <Callout
          tone="warning"
          title={t("sorter.channelLayout.title")}
          description={t("sorter.channelLayout.description")}
          action={
            <Button
              size="sm"
              variant="secondary"
              label={t("sorter.channelLayout.action")}
              loading={switchLayout.isPending}
              disabled={(BUSY_PHASES as readonly string[]).includes(sorter.phase)}
              onPress={confirmSwitch}
            />
          }
        />
      ) : null}
    </>
  );
}
