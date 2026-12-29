import {
  FOIL_FINISH_REGIONS_BY_GAME_KEY,
  FOIL_LIGHTING_CAPTURES_PER_AVERAGED_FRAME,
  FOIL_LIGHTING_DETECTION_BRIGHTNESS,
  FOIL_LIGHTING_DETECTION_MAX_SETTLE_MS,
  FOIL_LIGHTING_DETECTION_POLL_MS,
  FOIL_LIGHTING_DETECTION_SETTLED_JITTER_SHARE,
  FOIL_LIGHTING_DETECTION_STEADY_MAX_JITTER,
  FOIL_LIGHTING_DETECTION_STEADY_SETTLE_MS,
  FOIL_LIGHTING_DETECTION_UNLIT_KEY,
  FOIL_LIGHTING_FRAME_DIFFERENCE_BLOCK_SIZE,
  FOIL_LIGHTING_FRAME_DIFFERENCE_STRIDE,
  FOIL_LIGHTING_STATES,
  FOIL_LIGHTING_STILL_PICTURE_FRAME_COUNT,
  FOIL_LIGHTING_STILL_PICTURE_MAX_DIFFERENCE,
  FOIL_LIGHTING_STILL_PICTURE_MAX_WAIT_MS,
  FOIL_LIGHTING_STILL_PICTURE_MIN_WAIT_MS,
  FOIL_LIGHTING_STILL_PICTURE_POLL_MS,
} from "./constants/foil-lighting.constant";
import {
  averagedFoilAnalysisPixels,
  combinedFoilMeasurement,
  foilDetectionFromMeasurement,
  isUncertainFoilMeasurement,
  measureFoilColorShiftPixels,
} from "./foil-color-shift";
import { foilLightingLedUpdates, ledUpdatesToRestore } from "./foil-lighting";
import type {
  FirmwareLedState,
  FirmwareLedUpdate,
} from "./interfaces/firmware.interface";
import type {
  FoilColorShiftMapMeasurement,
  FoilLightingKey,
} from "./interfaces/foil-lighting.interface";
import type {
  CaptureFoilLightingCardsInput,
  FoilLightingCardCaptures,
  FoilLightingCheckNeed,
  ScanFoilLightingInput,
  ScanFoilLightingResult,
  WaitUntilPictureIsStillInput,
} from "./interfaces/scan-foil-lighting.interface";
import type { RgbaImage } from "./interfaces/vision-model.interface";
import { supportsSorterLeds } from "./sorter-leds";

const LED_STATE_FIELDS = [
  "on",
  "brightness",
  "red",
  "green",
  "blue",
  "white",
] as const satisfies readonly (keyof FirmwareLedState)[];

export function lightingFrameDifference(
  first: RgbaImage,
  second: RgbaImage,
): number {
  if (first.width !== second.width || first.height !== second.height) {
    return Number.POSITIVE_INFINITY;
  }
  const blockSize = FOIL_LIGHTING_FRAME_DIFFERENCE_BLOCK_SIZE;
  let totalDifference = 0;
  let comparedCount = 0;
  for (
    let top = 0;
    top + blockSize <= first.height;
    top += FOIL_LIGHTING_FRAME_DIFFERENCE_STRIDE
  ) {
    for (
      let left = 0;
      left + blockSize <= first.width;
      left += FOIL_LIGHTING_FRAME_DIFFERENCE_STRIDE
    ) {
      for (let channel = 0; channel < 3; channel++) {
        let firstSum = 0;
        let secondSum = 0;
        for (let y = top; y < top + blockSize; y++) {
          for (let x = left; x < left + blockSize; x++) {
            const offset = (y * first.width + x) * 4 + channel;
            firstSum += first.data[offset];
            secondSum += second.data[offset];
          }
        }
        totalDifference +=
          Math.abs(firstSum - secondSum) / (blockSize * blockSize);
        comparedCount++;
      }
    }
  }
  return comparedCount === 0 ? 0 : totalDifference / comparedCount;
}

export async function waitUntilPictureIsStill({
  captureFrame,
  waitMs,
}: WaitUntilPictureIsStillInput): Promise<void> {
  const startedAtMs = performance.now();
  let waitedMs = FOIL_LIGHTING_STILL_PICTURE_MIN_WAIT_MS;
  await waitMs(FOIL_LIGHTING_STILL_PICTURE_MIN_WAIT_MS);
  let earlierFrame = await captureFrame();
  let stillFrameCount = 0;
  while (
    Math.max(waitedMs, performance.now() - startedAtMs) <
    FOIL_LIGHTING_STILL_PICTURE_MAX_WAIT_MS
  ) {
    waitedMs += FOIL_LIGHTING_STILL_PICTURE_POLL_MS;
    await waitMs(FOIL_LIGHTING_STILL_PICTURE_POLL_MS);
    const frame = await captureFrame();
    const difference =
      frame && earlierFrame ? lightingFrameDifference(frame, earlierFrame) : null;
    if (difference === 0) continue;
    earlierFrame = frame;
    stillFrameCount =
      difference !== null &&
      difference <= FOIL_LIGHTING_STILL_PICTURE_MAX_DIFFERENCE
        ? stillFrameCount + 1
        : 0;
    if (stillFrameCount >= FOIL_LIGHTING_STILL_PICTURE_FRAME_COUNT) return;
  }
}

function changedLedUpdates(
  updates: FirmwareLedUpdate[],
  currentLedStates: FirmwareLedState[][],
): FirmwareLedUpdate[] {
  return updates.filter((update) => {
    const current =
      update.led === undefined
        ? undefined
        : currentLedStates[update.strip - 1]?.[update.led - 1];
    if (!current) return true;
    if (update.on === false) return current.on;
    return LED_STATE_FIELDS.some(
      (field) => update[field] !== undefined && update[field] !== current[field],
    );
  });
}

function withLedUpdate(
  ledStates: FirmwareLedState[][],
  update: FirmwareLedUpdate,
): void {
  if (update.led === undefined) {
    ledStates[update.strip - 1]?.forEach((_, ledIndex) =>
      withLedUpdate(ledStates, { ...update, led: ledIndex + 1 }),
    );
    return;
  }
  const current = ledStates[update.strip - 1]?.[update.led - 1];
  if (!current) return;
  ledStates[update.strip - 1][update.led - 1] = {
    on: update.on ?? current.on,
    brightness: update.brightness ?? current.brightness,
    red: update.red ?? current.red,
    green: update.green ?? current.green,
    blue: update.blue ?? current.blue,
    white: update.white ?? current.white,
  };
}

export function needsFoilLightingCheck(need: FoilLightingCheckNeed): boolean {
  return (
    !need.forceFoilType &&
    !need.foilOnlyFoilType &&
    !need.hasNoFoilPrinting &&
    !need.isFoilAlreadyDetected
  );
}

export async function captureFoilLightingCards(
  input: CaptureFoilLightingCardsInput,
): Promise<FoilLightingCardCaptures | null> {
  const active = input.isActive ?? (() => true);
  const startedAtMs = Date.now();
  let settleTimeoutCount = 0;
  const ledStatesBeforeDetection = await input.readLedStates();
  const currentLedStates = ledStatesBeforeDetection.map((leds) =>
    leds.map((led) => ({ ...led })),
  );
  const sendChangedLedUpdates = async (updates: FirmwareLedUpdate[]) => {
    for (const update of changedLedUpdates(updates, currentLedStates)) {
      await input.sendLedUpdate(update);
      withLedUpdate(currentLedStates, update);
    }
  };

  const captureSettledCard = async (
    previousCard: RgbaImage,
    settlesWhenSteady: boolean,
  ): Promise<RgbaImage | null> => {
    let steadyFrameCount = 0;
    let earlierCard: RgbaImage | null = null;
    for (
      let waitedMs = FOIL_LIGHTING_DETECTION_POLL_MS;
      ;
      waitedMs += FOIL_LIGHTING_DETECTION_POLL_MS
    ) {
      await input.delay(FOIL_LIGHTING_DETECTION_POLL_MS);
      if (!active()) return null;
      const card = await input.captureCard(true);
      if (!card) return null;
      const jitter = earlierCard ? lightingFrameDifference(card, earlierCard) : 0;
      const hasSettledOnNewPicture =
        jitter > 0 &&
        jitter <=
          FOIL_LIGHTING_DETECTION_SETTLED_JITTER_SHARE *
            lightingFrameDifference(card, previousCard);
      if (jitter > FOIL_LIGHTING_DETECTION_STEADY_MAX_JITTER) {
        steadyFrameCount = 0;
      } else if (jitter > 0) {
        steadyFrameCount++;
      }
      const hasStayedSteady =
        settlesWhenSteady &&
        steadyFrameCount >= FOIL_LIGHTING_STILL_PICTURE_FRAME_COUNT &&
        waitedMs >= FOIL_LIGHTING_DETECTION_STEADY_SETTLE_MS;
      if (hasSettledOnNewPicture || hasStayedSteady) return card;
      if (waitedMs >= FOIL_LIGHTING_DETECTION_MAX_SETTLE_MS) {
        settleTimeoutCount++;
        return card;
      }
      earlierCard = card;
    }
  };

  const captureAveragedPixels = async (): Promise<Float32Array | null> => {
    const firstCard = await input.captureCard();
    if (!firstCard) return null;
    const frames = [firstCard];
    const frameCount = input.framesPerLed ?? 1;
    for (
      let capturesLeft =
        (frameCount - 1) * FOIL_LIGHTING_CAPTURES_PER_AVERAGED_FRAME;
      frames.length < frameCount && capturesLeft > 0;
      capturesLeft--
    ) {
      await input.delay(FOIL_LIGHTING_DETECTION_POLL_MS);
      if (!active()) return null;
      const card = await input.captureCard();
      if (!card) return null;
      if (lightingFrameDifference(card, frames[frames.length - 1]) > 0) {
        frames.push(card);
      }
    }
    return averagedFoilAnalysisPixels(frames);
  };

  const pixelsByLighting = new Map<FoilLightingKey, Float32Array>();
  let isDetectionCameraExposureApplied = false;
  try {
    let previousCard = await input.captureCard(true);
    if (!previousCard) return null;
    if (input.applyDetectionCameraExposure) {
      isDetectionCameraExposureApplied = true;
      await input.applyDetectionCameraExposure();
      const cardAtDetectionExposure = await captureSettledCard(
        previousCard,
        false,
      );
      if (!cardAtDetectionExposure) return null;
      previousCard = cardAtDetectionExposure;
    }
    const detectionKeys: FoilLightingKey[] = [
      FOIL_LIGHTING_DETECTION_UNLIT_KEY,
      ...input.litLedKeys,
    ];
    for (const key of detectionKeys) {
      const lighting = FOIL_LIGHTING_STATES.find((state) => state.key === key);
      if (!lighting || !active()) return null;
      input.onLightingChange?.(key);
      await sendChangedLedUpdates(
        foilLightingLedUpdates(lighting, FOIL_LIGHTING_DETECTION_BRIGHTNESS),
      );
      const settledCard = await captureSettledCard(previousCard, true);
      if (!settledCard) return null;
      const pixels = await captureAveragedPixels();
      if (!pixels) return null;
      pixelsByLighting.set(key, pixels);
      previousCard = settledCard;
    }
  } finally {
    try {
      if (isDetectionCameraExposureApplied) {
        await input.restoreScanCameraExposure?.();
      }
    } finally {
      await sendChangedLedUpdates(
        input.scanLightingAfterDetection?.() ??
          ledUpdatesToRestore(ledStatesBeforeDetection),
      );
    }
  }

  const unlitPixels = pixelsByLighting.get(FOIL_LIGHTING_DETECTION_UNLIT_KEY);
  if (!unlitPixels) return null;
  return {
    unlitPixels,
    litPixelsBySingleLed: input.litLedKeys.flatMap(
      (key) => pixelsByLighting.get(key) ?? [],
    ),
    timing: { totalMs: Date.now() - startedAtMs, settleTimeoutCount },
  };
}

export async function executeScanFoilLighting(
  input: ScanFoilLightingInput,
): Promise<ScanFoilLightingResult> {
  const detectionSettings = input.detectionSettings;
  if (
    !detectionSettings ||
    input.isActive?.() === false ||
    !input.gameKey ||
    !needsFoilLightingCheck(input) ||
    !input.isReady ||
    !input.isCameraExposureLocked ||
    !supportsSorterLeds(input.firmwareVersion)
  )
    return null;
  const startedAtMs = Date.now();
  let settleTimeoutCount = 0;
  const measureCard = async (): Promise<FoilColorShiftMapMeasurement | null> => {
    const captures = await captureFoilLightingCards({
      ...input,
      litLedKeys: detectionSettings.litLedKeys,
      framesPerLed: detectionSettings.framesPerLed,
    });
    if (!captures) return null;
    settleTimeoutCount += captures.timing.settleTimeoutCount;
    return measureFoilColorShiftPixels(
      captures.litPixelsBySingleLed,
      captures.unlitPixels,
      detectionSettings.colorShiftMethod,
    );
  };
  let measurement = await measureCard();
  if (!measurement) return null;
  let isUncertain = false;
  if (
    input.checksUncertainReadings &&
    isUncertainFoilMeasurement(measurement, detectionSettings)
  ) {
    await waitUntilPictureIsStill({
      captureFrame: () => input.captureCard(true),
      waitMs: input.delay,
    });
    const secondMeasurement =
      input.isActive?.() === false ? null : await measureCard();
    if (input.isActive?.() === false) return null;
    if (secondMeasurement) {
      measurement = combinedFoilMeasurement(measurement, secondMeasurement);
    }
    isUncertain = isUncertainFoilMeasurement(measurement, detectionSettings);
  }
  input.onColorShiftMap?.(measurement.map);
  return {
    ...foilDetectionFromMeasurement(
      measurement,
      detectionSettings,
      input.measuresFinishRegions
        ? FOIL_FINISH_REGIONS_BY_GAME_KEY[input.gameKey]
        : null,
    ),
    ...(isUncertain && { isUncertain }),
    timing: { totalMs: Date.now() - startedAtMs, settleTimeoutCount },
  };
}
