import { useTranslation } from "react-i18next";
import { Callout } from "@/components/ui/callout";
import { useCalibrationTarget } from "@/features/calibration/api/use-calibration-target";

export function OfflineCalibrationCallout() {
  const { t } = useTranslation();
  const { isOffline } = useCalibrationTarget();
  if (!isOffline) return null;
  return (
    <Callout
      tone="warning"
      title={t("calibration.offline.activeTitle")}
      description={t("calibration.offline.activeDescription")}
    />
  );
}
