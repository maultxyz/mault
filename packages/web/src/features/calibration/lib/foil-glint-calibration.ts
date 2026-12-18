import { captureCardImageAtContour } from "@/features/scanner/lib/card-image-search";
import { detectCardCorners } from "@/features/scanner/lib/cornelius";
import {
  FOIL_GLINT_CALIBRATION_EXPOSURE_SETTLE_MS,
  FOIL_GLINT_STRICTNESS_STEP_COUNT,
  FOIL_GLINT_STRICTNESS_STEP_SIZE,
} from "@/lib/constants/calibration";
import type {
  FoilGlintCardMeasurement,
  MeasureFoilGlintCardInput,
} from "@/lib/interfaces/calibration";
import {
  FOIL_GLINT_CALIBRATION_MIN_SHARE_THRESHOLD,
  FOIL_GLINT_CARD_HEIGHT,
  FOIL_GLINT_CARD_WIDTH,
  FOIL_GLINT_SINGLE_LED_KEYS,
  captureFoilGlintCards,
  evaluateFoilGlintSettings,
  foilGlintCardProfile,
  sorterLedCommands,
  type FoilGlintCalibrationSample,
  type FoilGlintDetectionSettings,
  type FoilGlintExposureProfile,
  type FoilGlintSingleLedKey,
} from "@magic-vault/shared";
import i18n from "i18next";

export function formatGlintShare(glintShare: number): string {
  return new Intl.NumberFormat(i18n.language, {
    style: "percent",
    maximumSignificantDigits: 2,
  }).format(glintShare);
}

export function formatLedNumbers(
  litLedKeys: readonly FoilGlintSingleLedKey[],
): string {
  return new Intl.ListFormat(i18n.language, { style: "narrow" }).format(
    litLedKeys.map((key) =>
      String(FOIL_GLINT_SINGLE_LED_KEYS.indexOf(key) + 1),
    ),
  );
}

export function formatCameraExposure(cameraExposure: number): string {
  return new Intl.NumberFormat(i18n.language, {
    maximumFractionDigits: 2,
  }).format(cameraExposure);
}

export function areSameFoilGlintSettings(
  first: FoilGlintDetectionSettings,
  second: FoilGlintDetectionSettings,
): boolean {
  return (
    first.cameraExposure === second.cameraExposure &&
    first.glintShareThreshold === second.glintShareThreshold &&
    first.glintMaxUnlitLevel === second.glintMaxUnlitLevel &&
    first.clippedChannelLevel === second.clippedChannelLevel &&
    first.litLedKeys.join() === second.litLedKeys.join()
  );
}

export function isReadAsOtherFinish(
  sample: FoilGlintCalibrationSample,
  settings: FoilGlintDetectionSettings,
): boolean {
  if (settings.cameraExposure === undefined) return false;
  const evaluation = evaluateFoilGlintSettings(
    [sample],
    settings,
    settings.cameraExposure,
  );
  return (
    evaluation !== null &&
    evaluation.missedFoilCount + evaluation.falseFoilCount > 0
  );
}

export async function measureFoilGlintCard({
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
}: MeasureFoilGlintCardInput): Promise<FoilGlintCardMeasurement | null> {
  const scanLighting = sorterLedCommands({
    isOn: true,
    brightness: ledBrightness,
  }).map((command) => command.setLed);
  for (const update of scanLighting) await sorter.sendLedUpdate(update);
  await waitMs(FOIL_GLINT_CALIBRATION_EXPOSURE_SETTLE_MS);
  drawCurrentFrame();
  const { cardPresent, contour } = await detectCardCorners(canvas, 0);
  if (!cardPresent || !contour) return null;
  const captureCard = async () =>
    captureCardImageAtContour(
      canvas,
      drawCurrentFrame,
      contour,
      FOIL_GLINT_CARD_WIDTH,
      FOIL_GLINT_CARD_HEIGHT,
    );
  const cardImage = await captureCard();
  if (!cardImage) return null;

  const profilesByCameraExposure: FoilGlintExposureProfile[] = [];
  for (const [index, cameraExposure] of cameraExposures.entries()) {
    onCameraExposureChange(cameraExposure);
    onLightingChange(null);
    if (index > 0) await waitMs(FOIL_GLINT_CALIBRATION_EXPOSURE_SETTLE_MS);
    const isExposureChanged =
      applyCameraExposure !== null &&
      scanCameraExposure !== null &&
      cameraExposure !== scanCameraExposure;
    const captures = await captureFoilGlintCards({
      litLedKeys: FOIL_GLINT_SINGLE_LED_KEYS,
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
    const profile =
      captures && foilGlintCardProfile(captures.litBySingleLed, captures.unlit);
    if (!profile) return null;
    profilesByCameraExposure.push({ cameraExposure, profile });
  }
  return { profilesByCameraExposure, cardImage };
}

export function strictnessStepOf(glintShareThreshold: number): number {
  const step = Math.round(
    Math.log(glintShareThreshold / FOIL_GLINT_CALIBRATION_MIN_SHARE_THRESHOLD) /
      FOIL_GLINT_STRICTNESS_STEP_SIZE,
  );
  return Math.min(Math.max(step, 0), FOIL_GLINT_STRICTNESS_STEP_COUNT);
}

export function glintShareThresholdAtStrictness(step: number): number {
  return (
    FOIL_GLINT_CALIBRATION_MIN_SHARE_THRESHOLD *
    Math.exp(step * FOIL_GLINT_STRICTNESS_STEP_SIZE)
  );
}
