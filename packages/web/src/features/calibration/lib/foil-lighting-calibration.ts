import { captureCardImageAtContour } from "@/features/scanner/lib/card-image-search";
import { detectCardCorners } from "@/features/scanner/lib/cornelius";
import {
  FOIL_LIGHTING_CALIBRATION_EXPOSURE_SETTLE_MS,
  FOIL_LIGHTING_STRICTNESS_STEP_COUNT,
  FOIL_LIGHTING_STRICTNESS_STEP_SIZE,
} from "@/lib/constants/calibration";
import type {
  FoilLightingCardMeasurement,
  MeasureFoilLightingCardInput,
} from "@/lib/interfaces/calibration";
import {
  FOIL_COLOR_SHIFT_CALIBRATION_MIN_THRESHOLD,
  FOIL_LIGHTING_CARD_HEIGHT,
  FOIL_LIGHTING_CARD_WIDTH,
  FOIL_LIGHTING_SINGLE_LED_KEYS,
  captureFoilLightingCards,
  evaluateFoilColorShiftSettings,
  measureColorShiftByFramePair,
  sorterLedCommands,
  type FoilLightingCalibrationSample,
  type FoilLightingDetectionSettings,
  type FoilLightingExposureProfile,
  type FoilLightingSingleLedKey,
} from "@magic-vault/shared";
import i18n from "i18next";

export function formatColorShift(colorShift: number): string {
  return new Intl.NumberFormat(i18n.language, {
    maximumSignificantDigits: 2,
  }).format(colorShift);
}

export function formatLedNumbers(
  litLedKeys: readonly FoilLightingSingleLedKey[],
): string {
  return new Intl.ListFormat(i18n.language, { style: "narrow" }).format(
    litLedKeys.map((key) =>
      String(FOIL_LIGHTING_SINGLE_LED_KEYS.indexOf(key) + 1),
    ),
  );
}

export function formatCameraExposure(cameraExposure: number): string {
  return new Intl.NumberFormat(i18n.language, {
    maximumFractionDigits: 2,
  }).format(cameraExposure);
}

export function areSameFoilLightingSettings(
  first: FoilLightingDetectionSettings,
  second: FoilLightingDetectionSettings,
): boolean {
  return (
    first.cameraExposure === second.cameraExposure &&
    first.colorShiftThreshold === second.colorShiftThreshold &&
    first.litLedKeys.join() === second.litLedKeys.join()
  );
}

export function isReadAsOtherFinish(
  sample: FoilLightingCalibrationSample,
  settings: FoilLightingDetectionSettings,
): boolean {
  if (settings.cameraExposure === undefined) return false;
  const evaluation = evaluateFoilColorShiftSettings(
    [sample],
    settings,
    settings.cameraExposure,
  );
  return (
    evaluation !== null &&
    evaluation.missedFoilCount + evaluation.falseFoilCount > 0
  );
}

export async function measureFoilLightingCard({
  sorter,
  canvas,
  drawCurrentFrame,
  ledBrightness,
  cameraExposures,
  scanCameraExposure,
  applyCameraExposure,
  waitMs,
  onCameraExposureChange,
  onLightingChange,
}: MeasureFoilLightingCardInput): Promise<FoilLightingCardMeasurement | null> {
  const scanLighting = sorterLedCommands({
    isOn: true,
    brightness: ledBrightness,
  }).map((command) => command.setLed);
  for (const update of scanLighting) await sorter.sendLedUpdate(update);
  await waitMs(FOIL_LIGHTING_CALIBRATION_EXPOSURE_SETTLE_MS);
  drawCurrentFrame();
  const { cardPresent, contour } = await detectCardCorners(canvas, 0);
  if (!cardPresent || !contour) return null;
  const captureCard = async () =>
    captureCardImageAtContour(
      canvas,
      drawCurrentFrame,
      contour,
      FOIL_LIGHTING_CARD_WIDTH,
      FOIL_LIGHTING_CARD_HEIGHT,
    );
  const cardImage = await captureCard();
  if (!cardImage) return null;

  const profilesByCameraExposure: FoilLightingExposureProfile[] = [];
  for (const [index, cameraExposure] of cameraExposures.entries()) {
    onCameraExposureChange(cameraExposure);
    onLightingChange(null);
    if (index > 0) await waitMs(FOIL_LIGHTING_CALIBRATION_EXPOSURE_SETTLE_MS);
    const isExposureChanged =
      applyCameraExposure !== null &&
      scanCameraExposure !== null &&
      cameraExposure !== scanCameraExposure;
    const captures = await captureFoilLightingCards({
      litLedKeys: FOIL_LIGHTING_SINGLE_LED_KEYS,
      readLedStates: sorter.readLedStates,
      sendLedUpdate: sorter.sendLedUpdate,
      captureCard,
      delay: waitMs,
      onLightingChange,
      applyDetectionCameraExposure: isExposureChanged
        ? () => applyCameraExposure(cameraExposure)
        : undefined,
      restoreScanCameraExposure: isExposureChanged
        ? () => applyCameraExposure(scanCameraExposure)
        : undefined,
      scanLightingAfterDetection: () => scanLighting,
    });
    const colorShiftByLedPair =
      captures &&
      measureColorShiftByFramePair(captures.litBySingleLed, captures.unlit);
    if (!colorShiftByLedPair) return null;
    profilesByCameraExposure.push({
      cameraExposure,
      profile: { colorShiftByLedPair },
    });
  }
  return { profilesByCameraExposure, cardImage };
}

export function strictnessStepOf(colorShiftThreshold: number): number {
  const step = Math.round(
    Math.log(colorShiftThreshold / FOIL_COLOR_SHIFT_CALIBRATION_MIN_THRESHOLD) /
      FOIL_LIGHTING_STRICTNESS_STEP_SIZE,
  );
  return Math.min(Math.max(step, 0), FOIL_LIGHTING_STRICTNESS_STEP_COUNT);
}

export function colorShiftThresholdAtStrictness(step: number): number {
  return (
    FOIL_COLOR_SHIFT_CALIBRATION_MIN_THRESHOLD *
    Math.exp(step * FOIL_LIGHTING_STRICTNESS_STEP_SIZE)
  );
}
