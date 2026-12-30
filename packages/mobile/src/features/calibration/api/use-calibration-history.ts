import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import {
  formatFeederSpeedWithPercent,
  formatPulseWithPercent,
  getCalibrationKey,
  SERVO_PULSE_CENTER,
  type FeederConfigAuditEntry,
  type ModuleConfigAuditEntry,
} from "@magic-vault/shared";
import { useToast } from "@/components/ui/toast-provider";
import { feederConfigQueryOptions, moduleConfigsQueryOptions } from "@/features/calibration/api/calibration-configs";
import {
  feederHistoryQueryOptions,
  moduleHistoryQueryOptions,
  revertFeederConfig,
  revertModuleConfig,
} from "@/features/calibration/api/calibration-history";
import { useCalibrationTarget } from "@/features/calibration/api/use-calibration-target";
import { useSorter } from "@/features/sorter/api/use-sorter";
import { MODULE_DELAY_FIELDS, SERVOS } from "@/lib/constants/calibration";
import { errorMessageWithReason } from "@/lib/error-reason";
import type { CalibrationHistoryCard, CalibrationHistoryKind } from "@/lib/interfaces/calibration";

export function useCalibrationHistory(kind: CalibrationHistoryKind) {
  const { t } = useTranslation();
  const { showToast } = useToast();
  const queryClient = useQueryClient();
  const sorter = useSorter();
  const { device } = useCalibrationTarget();
  const deviceGuid = device?.guid ?? null;
  const moduleHistory = useQuery({ ...moduleHistoryQueryOptions(deviceGuid), enabled: !!deviceGuid && kind === "modules" });
  const feederHistory = useQuery({ ...feederHistoryQueryOptions(deviceGuid), enabled: !!deviceGuid && kind === "feeder" });
  const query = kind === "modules" ? moduleHistory : feederHistory;
  const milliseconds = (value: number) => t("calibration.msValue", { value });

  const moduleCard = (entry: ModuleConfigAuditEntry): CalibrationHistoryCard => ({
    guid: entry.guid,
    title: t("calibration.moduleLabel", { module: entry.moduleNumber }),
    createdAt: entry.createdAt,
    details: [
      ...SERVOS.map((servo) => ({
        label: t(`calibration.servos.${servo.name}`),
        value: servo.positions
          .map((position) => {
            const key = getCalibrationKey(servo.name, position);
            return key ? `${t(`calibration.positions.${position}`)} ${formatPulseWithPercent(entry.calibration[key])}` : "";
          })
          .filter(Boolean)
          .join(", "),
      })),
      ...MODULE_DELAY_FIELDS.filter((field) => entry.calibration[field] !== undefined).map((field) => ({
        label: t(`calibration.history.${field}`),
        value: milliseconds(entry.calibration[field]),
      })),
    ],
  });

  const feederCard = ({ guid, createdAt, calibration }: FeederConfigAuditEntry): CalibrationHistoryCard => {
    const center = device?.feederStopPulse ?? SERVO_PULSE_CENTER;
    return {
      guid,
      title: t("calibration.feeder.heading"),
      createdAt,
      details: [
        { label: t("calibration.feeder.speedLabel"), value: formatFeederSpeedWithPercent(calibration.speed, center) },
        { label: t("calibration.history.duration"), value: milliseconds(calibration.duration) },
        {
          label: t("calibration.history.pulse"),
          value: calibration.pulseDuration > 0 ? milliseconds(calibration.pulseDuration) : t("calibration.continuous"),
        },
        { label: t("calibration.history.pause"), value: milliseconds(calibration.pauseDuration) },
        { label: t("calibration.history.settle"), value: milliseconds(calibration.settleDuration) },
        { label: t("calibration.feeder.feedRetryCountLabel"), value: String(calibration.feedRetryCount) },
        {
          label: t("calibration.history.rollBack"),
          value: calibration.reverseDuration > 0 ? milliseconds(calibration.reverseDuration) : t("calibration.feeder.off"),
        },
      ],
    };
  };

  const revert = useMutation({
    mutationFn: async (entryGuid: string) => {
      if (!deviceGuid) return;
      if (kind === "modules") {
        const configs = await revertModuleConfig(deviceGuid, entryGuid);
        queryClient.setQueryData(moduleConfigsQueryOptions(deviceGuid).queryKey, configs);
      } else {
        const feeder = await revertFeederConfig(deviceGuid, entryGuid);
        queryClient.setQueryData(feederConfigQueryOptions(deviceGuid).queryKey, feeder);
      }
      await sorter.applySavedCalibration();
    },
    onSuccess: () => showToast({ message: t("calibration.history.reverted"), tone: "success" }),
    onError: (error) =>
      showToast({ message: errorMessageWithReason(t("calibration.history.revertFailed"), error, t), tone: "destructive" }),
    onSettled: () => queryClient.invalidateQueries({ queryKey: [kind === "modules" ? "module-history" : "feeder-history"] }),
  });

  return {
    device,
    query,
    cards: kind === "modules" ? moduleHistory.data?.map(moduleCard) : feederHistory.data?.map(feederCard),
    revert: revert.mutate,
    isReverting: revert.isPending,
  };
}
