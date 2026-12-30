import { Callout } from "@/components/callout";
import { SettingsSection } from "@/components/settings-section";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useFeatureFlag } from "@/features/feature-flags/api/use-feature-flag";
import { useNewBoardFlash } from "@/features/scanner/api/use-new-board-flash";
import { useSerial } from "@/features/scanner/api/use-serial";
import { useSorterStatusDetails } from "@/features/scanner/api/use-sorter-status-details";
import { useStationToast } from "@/features/scanner/api/use-station-toast";
import { SorterHealthDetails } from "@/features/calibration/components/sorter-health-details";
import { SorterWifiUpdateNotice } from "@/features/calibration/components/sorter-wifi-update-notice";
import { Esp32FlashDialog } from "@/features/scanner/components/esp32-flash-dialog";
import { NewBoardFlashDialog } from "@/features/scanner/components/new-board-flash-dialog";
import { useLatestFirmwareVersion } from "@/hooks/use-latest-firmware-version";
import { usePiHostState } from "@/hooks/use-pi-host";
import { FIRMWARE_RELEASES_URL } from "@/lib/constants/links";
import {
  SORTER_HEALTH_FLAG,
  SORTER_WIFI_UPDATES_FLAG,
} from "@/lib/constants/sorter-status-details";
import {
  isFirmwareFeatureSupported,
  isFirmwareVersionOutdated,
  SORTER_WIFI_UPDATE_ERRORS,
} from "@magic-vault/shared";
import {
  IconDownload,
  IconExternalLink,
  IconLoader2,
  IconWifi,
} from "@tabler/icons-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";

export function FirmwarePanel() {
  const { t } = useTranslation("calibration");
  const {
    isConnected,
    firmwareVersion,
    board,
    transport,
    isFlashing,
    connect,
  } = useSerial();
  const toast = useStationToast();
  const isHealthEnabled = useFeatureFlag(SORTER_HEALTH_FLAG);
  const isWifiUpdateEnabled = useFeatureFlag(SORTER_WIFI_UPDATES_FLAG);
  const { isSupported: webSerialSupported } = useNewBoardFlash();
  const latestFirmwareVersion = useLatestFirmwareVersion();
  const { piSorter } = usePiHostState();
  const [connectedFlashOpen, setConnectedFlashOpen] = useState(false);
  const [newBoardFlashOpen, setNewBoardFlashOpen] = useState(false);
  const [isStartingWifiUpdate, setIsStartingWifiUpdate] = useState(false);

  const isEsp32OverUsb =
    (isConnected && board === "esp32" && transport === "serial") || isFlashing;
  const isEsp32OverBluetooth =
    isConnected &&
    board === "esp32" &&
    transport === "bluetooth" &&
    !isFlashing;
  const isEsp32OverCloud =
    isConnected && board === "esp32" && transport === "cloud" && !isFlashing;
  const isUno = isConnected && board === "uno_r4" && !isFlashing;
  const isOutdated =
    isConnected &&
    isFirmwareVersionOutdated(firmwareVersion, latestFirmwareVersion);

  const canUpdateOverWifi =
    isWifiUpdateEnabled &&
    isConnected &&
    board === "esp32" &&
    transport !== "serial" &&
    !isFlashing &&
    isOutdated &&
    !!latestFirmwareVersion &&
    isFirmwareFeatureSupported(firmwareVersion, "wifiFirmwareUpdate");
  const { diagnostics, wifiUpdate, startWifiUpdate } = useSorterStatusDetails(
    !piSorter && (isHealthEnabled || canUpdateOverWifi),
  );
  const isWifiUpdateRunning =
    wifiUpdate?.state === "downloading" || wifiUpdate?.state === "ready";

  async function handleWifiUpdate() {
    if (!latestFirmwareVersion) return;
    setIsStartingWifiUpdate(true);
    try {
      const result = await startWifiUpdate(latestFirmwareVersion);
      if (result.ok) return;
      const knownError = SORTER_WIFI_UPDATE_ERRORS.find(
        (code) => code === result.error,
      );
      toast.error(t("firmware.wifiUpdate.startFailed"), {
        description: t(
          knownError
            ? `firmware.wifiUpdate.errors.${knownError}`
            : "firmware.wifiUpdate.errors.unknown",
        ),
      });
    } finally {
      setIsStartingWifiUpdate(false);
    }
  }

  const installedLabel = isConnected
    ? (firmwareVersion ?? t("firmware.unknownVersion"))
    : t("firmware.notConnected");

  const action = piSorter ? null : canUpdateOverWifi ? (
    <Button
      onClick={() => void handleWifiUpdate()}
      disabled={isStartingWifiUpdate || isWifiUpdateRunning}
    >
      {isStartingWifiUpdate ? (
        <IconLoader2 className="animate-spin" aria-hidden />
      ) : (
        <IconWifi aria-hidden />
      )}
      {t("firmware.wifiUpdate.action")}
    </Button>
  ) : isEsp32OverUsb ? (
    <Button onClick={() => setConnectedFlashOpen(true)}>
      <IconDownload />
      {t("firmware.flashConnected")}
    </Button>
  ) : isUno ? (
    <Button
      variant="outline"
      nativeButton={false}
      role="link"
      render={
        <a href={FIRMWARE_RELEASES_URL} target="_blank" rel="noreferrer" />
      }
    >
      <IconExternalLink />
      {t("firmware.getRelease")}
    </Button>
  ) : !isConnected && webSerialSupported ? (
    <Button
      variant="outline"
      onClick={() => setNewBoardFlashOpen(true)}
    >
      <IconDownload />
      {t("firmware.flashBoard")}
    </Button>
  ) : null;

  return (
    <SettingsSection
      heading={t("firmware.title")}
      description={t(piSorter ? "firmware.piDescription" : "firmware.description")}
      action={action}
    >
      <div className="grid grid-cols-2 gap-2">
        <div className="flex flex-col gap-1 rounded-lg bg-foreground/6 px-3 py-2">
          <span className="text-xs text-foreground/70">
            {t("firmware.installed")}
          </span>
          <span className="flex items-center gap-2 text-sm font-medium">
            {installedLabel}
            {isOutdated && (
              <Badge variant="outline">{t("firmware.outdated")}</Badge>
            )}
          </span>
        </div>
        <div className="flex flex-col gap-1 rounded-lg bg-foreground/6 px-3 py-2">
          <span className="text-xs text-foreground/70">
            {t(piSorter ? "firmware.bundled" : "firmware.latest")}
          </span>
          <span className="text-sm font-medium">
            {latestFirmwareVersion ?? t("firmware.unknownVersion")}
          </span>
        </div>
      </div>
      {wifiUpdate && wifiUpdate.state !== "idle" && (
        <SorterWifiUpdateNotice status={wifiUpdate} />
      )}
      {isEsp32OverBluetooth && !canUpdateOverWifi && (
        <Callout variant="info">{t("firmware.bluetoothNote")}</Callout>
      )}
      {isEsp32OverCloud && !canUpdateOverWifi && (
        <Callout variant="info">{t("firmware.cloudNote")}</Callout>
      )}
      {isHealthEnabled && diagnostics && (
        <SorterHealthDetails diagnostics={diagnostics} />
      )}
      {isUno && <Callout variant="info">{t("firmware.unoNote")}</Callout>}
      {!piSorter && (
        <>
          <Esp32FlashDialog
            open={connectedFlashOpen}
            onOpenChange={setConnectedFlashOpen}
          />
          <NewBoardFlashDialog
            open={newBoardFlashOpen}
            onOpenChange={setNewBoardFlashOpen}
            onConnect={() => void connect()}
          />
        </>
      )}
    </SettingsSection>
  );
}
