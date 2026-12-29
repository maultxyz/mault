import type {
  FoilCalibrationReadinessCheck,
  FoilCalibrationReadinessInput,
  FoilCalibrationWizardStep,
  FoilLightingCalibrationCounts,
} from "@/lib/interfaces/calibration";
import { FOIL_LIGHTING_CALIBRATION_MIN_CARDS_PER_FINISH } from "@magic-vault/shared";

export function foilCalibrationReadinessChecks({
  canCapture,
  isCameraExposureLocked,
  isWhiteBalanceSteady,
  isSorterConnected,
  isFirmwareSupported,
  isSorterReady,
}: FoilCalibrationReadinessInput): FoilCalibrationReadinessCheck[] {
  return [
    { key: "camera", isMet: canCapture },
    { key: "exposureLocked", isMet: canCapture && isCameraExposureLocked },
    { key: "whiteBalanceLocked", isMet: canCapture && isWhiteBalanceSteady },
    { key: "sorterConnected", isMet: isSorterConnected },
    { key: "firmware", isMet: isSorterConnected && isFirmwareSupported },
    { key: "sorterReady", isMet: isSorterConnected && isSorterReady },
  ];
}

export function hasEnoughFoilCalibrationCards(count: number): boolean {
  return count >= FOIL_LIGHTING_CALIBRATION_MIN_CARDS_PER_FINISH;
}

export function firstIncompleteFoilCalibrationStep(
  readiness: FoilCalibrationReadinessCheck[],
  counts: FoilLightingCalibrationCounts,
): FoilCalibrationWizardStep {
  if (!readiness.every((check) => check.isMet)) return "prepare";
  if (!hasEnoughFoilCalibrationCards(counts.foil)) return "foil";
  if (!hasEnoughFoilCalibrationCards(counts.nonFoil)) return "nonFoil";
  return "review";
}
