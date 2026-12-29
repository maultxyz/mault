import {
  captureCardImageAtContour,
  readCanvasPixels,
} from "@/features/scanner/lib/card-image-search";
import { detectCardCorners } from "@/features/scanner/lib/cornelius";
import {
  FOIL_LIGHTING_STRICTNESS_STEP_COUNT,
  FOIL_LIGHTING_STRICTNESS_STEP_SIZE,
} from "@/lib/constants/calibration";
import type {
  FoilLightingCardMeasurement,
  MeasureFoilLightingCardInput,
} from "@/lib/interfaces/calibration";
import {
  FOIL_COLOR_SHIFT_CALIBRATION_MIN_THRESHOLD,
  FOIL_COLOR_SHIFT_METHODS,
  FOIL_LIGHTING_ANALYSIS_HEIGHT,
  FOIL_LIGHTING_ANALYSIS_WIDTH,
  FOIL_LIGHTING_CARD_HEIGHT,
  FOIL_LIGHTING_CARD_WIDTH,
  FOIL_LIGHTING_SINGLE_LED_KEYS,
  captureFoilLightingCards,
  colorShiftByLedPairFrom,
  evaluateFoilColorShiftSettings,
  measureFoilColorShiftPixels,
  sorterLedCommands,
  waitUntilPictureIsStill,
  type FoilColorShiftMap,
  type FoilLightingCalibrationSample,
  type FoilLightingCardProfile,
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
    (first.framesPerLed ?? 1) === (second.framesPerLed ?? 1) &&
    (first.colorShiftMethod ?? "standard") ===
      (second.colorShiftMethod ?? "standard") &&
    first.readingSpread === second.readingSpread &&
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
  litLedKeys,
  comparesMethods,
  framesPerLed,
  mapCameraExposure,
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
  await waitUntilPictureIsStill({
    captureFrame: async () => {
      drawCurrentFrame();
      return readCanvasPixels(canvas);
    },
    waitMs,
  });
  drawCurrentFrame();
  const { cardPresent, contour } = await detectCardCorners(canvas, 0);
  if (!cardPresent || !contour) return null;
  const captureCard = async (isSettlingProbe = false) =>
    captureCardImageAtContour(
      canvas,
      drawCurrentFrame,
      contour,
      isSettlingProbe ? FOIL_LIGHTING_ANALYSIS_WIDTH : FOIL_LIGHTING_CARD_WIDTH,
      isSettlingProbe ? FOIL_LIGHTING_ANALYSIS_HEIGHT : FOIL_LIGHTING_CARD_HEIGHT,
    );
  const cardImage = await captureCard();
  if (!cardImage) return null;

  const profilesByCameraExposure: FoilLightingExposureProfile[] = [];
  let colorShiftMap: FoilColorShiftMap | null = null;
  for (const [index, cameraExposure] of cameraExposures.entries()) {
    onCameraExposureChange(cameraExposure);
    onLightingChange(null);
    if (index > 0) {
      await waitUntilPictureIsStill({
        captureFrame: () => captureCard(true),
        waitMs,
      });
    }
    const isExposureChanged =
      applyCameraExposure !== null &&
      scanCameraExposure !== null &&
      cameraExposure !== scanCameraExposure;
    const captures = await captureFoilLightingCards({
      litLedKeys,
      framesPerLed,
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
    if (!captures) return null;
    const colorShift = measureFoilColorShiftPixels(
      captures.litPixelsBySingleLed,
      captures.unlitPixels,
    );
    if (!colorShift) return null;
    const colorShiftByMethod: FoilLightingCardProfile["colorShiftByMethod"] = {};
    for (const method of comparesMethods ? FOIL_COLOR_SHIFT_METHODS : []) {
      if (method === "standard") continue;
      const measured = measureFoilColorShiftPixels(
        captures.litPixelsBySingleLed,
        captures.unlitPixels,
        method,
      );
      if (!measured) return null;
      colorShiftByMethod[method] = colorShiftByLedPairFrom(
        litLedKeys,
        measured.pairShifts,
      );
    }
    if (!colorShiftMap || cameraExposure === mapCameraExposure) {
      colorShiftMap = colorShift.map;
    }
    profilesByCameraExposure.push({
      cameraExposure,
      ...(framesPerLed > 1 && { framesPerLed }),
      timing: captures.timing,
      profile: {
        colorShiftByLedPair: colorShiftByLedPairFrom(
          litLedKeys,
          colorShift.pairShifts,
        ),
        ...(comparesMethods && { colorShiftByMethod }),
      },
    });
  }
  return colorShiftMap && { profilesByCameraExposure, cardImage, colorShiftMap };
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
