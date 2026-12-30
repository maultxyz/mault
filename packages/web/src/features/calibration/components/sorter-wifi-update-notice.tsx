import { Callout } from "@/components/callout";
import type { SorterWifiUpdateNoticeProps } from "@/lib/interfaces/sorter-status-details";
import { useTranslation } from "react-i18next";

export function SorterWifiUpdateNotice({ status }: SorterWifiUpdateNoticeProps) {
  const { t } = useTranslation("calibration");
  if (status.state === "downloading") {
    return (
      <Callout variant="info">
        <span role="status">
          {t("firmware.wifiUpdate.downloading", { progress: status.progress })}
        </span>
      </Callout>
    );
  }
  if (status.state === "ready") {
    return (
      <Callout variant="info">
        <span role="status">{t("firmware.wifiUpdate.ready")}</span>
      </Callout>
    );
  }
  if (status.state === "rolled_back") {
    return <Callout variant="warning">{t("firmware.wifiUpdate.rolledBack")}</Callout>;
  }
  return (
    <Callout variant="error">
      {t("firmware.wifiUpdate.failed", { error: status.error ?? "" })}
    </Callout>
  );
}
