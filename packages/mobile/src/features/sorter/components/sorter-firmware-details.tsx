import {
  isFirmwareFeatureSupported,
  isFirmwareVersionOutdated,
  SORTER_WIFI_UPDATE_ERRORS,
} from "@magic-vault/shared";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { Callout } from "@/components/ui/callout";
import { ListGroup } from "@/components/ui/list-group";
import { ListRow } from "@/components/ui/list-row";
import { SectionHeader } from "@/components/ui/section-header";
import { useToast } from "@/components/ui/toast-provider";
import { useSorter } from "@/features/sorter/api/use-sorter";
import { useSorterStatusDetails } from "@/features/sorter/api/use-sorter-status-details";
import { useSorterStatusFlags } from "@/features/sorter/api/use-sorter-status-flags";
import { useLatestFirmwareVersion } from "@/hooks/use-latest-firmware-version";

export function SorterFirmwareDetails() {
  const { t } = useTranslation();
  const { showToast } = useToast();
  const sorter = useSorter();
  const { isHealthEnabled, isWifiUpdateEnabled } = useSorterStatusFlags();
  const latestFirmwareVersion = useLatestFirmwareVersion();
  const [isStarting, setIsStarting] = useState(false);
  const canUpdateOverWifi =
    isWifiUpdateEnabled &&
    sorter.isReady &&
    sorter.board === "esp32" &&
    !!latestFirmwareVersion &&
    isFirmwareVersionOutdated(sorter.firmwareVersion, latestFirmwareVersion) &&
    isFirmwareFeatureSupported(sorter.firmwareVersion, "wifiFirmwareUpdate");
  const { diagnostics, wifiUpdate, startWifiUpdate } = useSorterStatusDetails(isHealthEnabled || canUpdateOverWifi);
  const isUpdateRunning = wifiUpdate?.state === "downloading" || wifiUpdate?.state === "ready";

  const update = async () => {
    if (!latestFirmwareVersion) return;
    setIsStarting(true);
    try {
      const result = await startWifiUpdate(latestFirmwareVersion);
      if (result.ok) return;
      const knownError = SORTER_WIFI_UPDATE_ERRORS.find((code) => code === result.error);
      showToast({
        message: t(knownError ? `sorter.wifiUpdate.errors.${knownError}` : "sorter.wifiUpdate.errors.unknown"),
        tone: "destructive",
      });
    } finally {
      setIsStarting(false);
    }
  };

  return (
    <>
      {canUpdateOverWifi ? (
        <Callout
          tone="info"
          title={t("sorter.wifiUpdate.title", { latest: latestFirmwareVersion })}
          description={t("sorter.wifiUpdate.description")}
          action={
            <Button
              size="sm"
              variant="secondary"
              icon="wifi"
              label={t("sorter.wifiUpdate.action")}
              loading={isStarting}
              disabled={isUpdateRunning}
              onPress={() => void update()}
            />
          }
        />
      ) : null}
      {wifiUpdate?.state === "downloading" ? (
        <Callout tone="info" title={t("sorter.wifiUpdate.downloading", { progress: wifiUpdate.progress })} />
      ) : null}
      {wifiUpdate?.state === "ready" ? <Callout tone="info" title={t("sorter.wifiUpdate.ready")} /> : null}
      {wifiUpdate?.state === "rolled_back" ? (
        <Callout tone="warning" title={t("sorter.wifiUpdate.rolledBack")} />
      ) : null}
      {wifiUpdate?.state === "failed" ? (
        <Callout tone="destructive" title={t("sorter.wifiUpdate.failed", { error: wifiUpdate.error ?? "" })} />
      ) : null}
      {isHealthEnabled && diagnostics ? (
        <>
          <SectionHeader title={t("sorter.health.title")} />
          {diagnostics.safeBoot ? <Callout tone="warning" title={t("sorter.health.safeBootWarning")} /> : null}
          {diagnostics.servoWritesDropped > 0 ? (
            <Callout tone="warning" title={t("sorter.health.servoWarning")} />
          ) : null}
          {(diagnostics.cloudRepliesDropped ?? 0) > 0 ? (
            <Callout tone="warning" title={t("sorter.health.cloudWarning")} />
          ) : null}
          <ListGroup>
            <ListRow title={t("sorter.health.servoRetries")} value={String(diagnostics.servoWriteFailures)} />
            <ListRow title={t("sorter.health.servoDropped")} value={String(diagnostics.servoWritesDropped)} />
            <ListRow title={t("sorter.health.abnormalResets")} value={String(diagnostics.abnormalResets)} />
            {diagnostics.cloudRepliesDropped === null ? null : (
              <ListRow title={t("sorter.health.cloudDropped")} value={String(diagnostics.cloudRepliesDropped)} />
            )}
            {diagnostics.freeHeap === null ? null : (
              <ListRow
                title={t("sorter.health.freeMemory")}
                value={t("sorter.health.kilobytes", { value: Math.round(diagnostics.freeHeap / 1024) })}
              />
            )}
          </ListGroup>
        </>
      ) : null}
    </>
  );
}
