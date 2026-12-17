import { router } from "expo-router";
import { useEffect } from "react";
import { useTranslation } from "react-i18next";
import { useToast } from "@/components/ui/toast-provider";
import { useSorter } from "@/features/sorter/api/use-sorter";

export function StoredCalibrationPrompt() {
  const { t } = useTranslation();
  const { showToast } = useToast();
  const { calibrationConflict, storedCalibrationOutcome, dismissStoredCalibrationOutcome } = useSorter();
  const hasConflict = !!calibrationConflict;

  useEffect(() => {
    if (hasConflict) router.push("/sorter-calibration-conflict");
  }, [hasConflict]);

  useEffect(() => {
    if (!storedCalibrationOutcome) return;
    showToast({
      message: t(`calibration.storedCalibration.toasts.${storedCalibrationOutcome}`),
      tone: storedCalibrationOutcome === "adopted" ? "success" : "destructive",
    });
    dismissStoredCalibrationOutcome();
  }, [storedCalibrationOutcome, dismissStoredCalibrationOutcome, showToast, t]);

  return null;
}
