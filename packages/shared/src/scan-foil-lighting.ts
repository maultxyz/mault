import {
  FOIL_LIGHTING_DETECTION_BRIGHTNESS,
  FOIL_LIGHTING_DETECTION_MAX_SETTLE_MS,
  FOIL_LIGHTING_DETECTION_POLL_MS,
  FOIL_LIGHTING_DETECTION_SETTLED_JITTER_SHARE,
  FOIL_LIGHTING_DETECTION_UNLIT_KEY,
  FOIL_LIGHTING_FRAME_DIFFERENCE_BLOCK_SIZE,
  FOIL_LIGHTING_FRAME_DIFFERENCE_STRIDE,
  FOIL_LIGHTING_STATES,
} from "./constants/foil-lighting.constant";
import { detectFoilFromColorShift } from "./foil-color-shift";
import { foilLightingLedUpdates, ledUpdatesToRestore } from "./foil-lighting";
import type {
  FirmwareLedState,
  FirmwareLedUpdate,
} from "./interfaces/firmware.interface";
import type { FoilLightingKey } from "./interfaces/foil-lighting.interface";
import type {
  CaptureFoilLightingCardsInput,
  FoilLightingCardCaptures,
  FoilLightingCheckNeed,
  ScanFoilLightingInput,
  ScanFoilLightingResult,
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
  if (update.led === undefined) return;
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
  ): Promise<RgbaImage | null> => {
    let earlierCard: RgbaImage | null = null;
    for (
      let waitedMs = FOIL_LIGHTING_DETECTION_POLL_MS;
      ;
      waitedMs += FOIL_LIGHTING_DETECTION_POLL_MS
    ) {
      await input.delay(FOIL_LIGHTING_DETECTION_POLL_MS);
      if (!active()) return null;
      const card = await input.captureCard();
      if (!card) return null;
      const jitter = earlierCard ? lightingFrameDifference(card, earlierCard) : 0;
      const hasSettledOnNewPicture =
        jitter > 0 &&
        jitter <=
          FOIL_LIGHTING_DETECTION_SETTLED_JITTER_SHARE *
            lightingFrameDifference(card, previousCard);
      if (
        hasSettledOnNewPicture ||
        waitedMs >= FOIL_LIGHTING_DETECTION_MAX_SETTLE_MS
      ) {
        return card;
      }
      earlierCard = card;
    }
  };

  const cardByLighting = new Map<FoilLightingKey, RgbaImage>();
  let isDetectionCameraExposureApplied = false;
  try {
    let previousCard = await input.captureCard();
    if (!previousCard) return null;
    if (input.applyDetectionCameraExposure) {
      isDetectionCameraExposureApplied = true;
      await input.applyDetectionCameraExposure();
      const cardAtDetectionExposure = await captureSettledCard(previousCard);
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
      const settledCard = await captureSettledCard(previousCard);
      if (!settledCard) return null;
      cardByLighting.set(key, settledCard);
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

  const unlit = cardByLighting.get(FOIL_LIGHTING_DETECTION_UNLIT_KEY);
  if (!unlit) return null;
  return {
    unlit,
    litBySingleLed: input.litLedKeys.flatMap(
      (key) => cardByLighting.get(key) ?? [],
    ),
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
  const captures = await captureFoilLightingCards({
    ...input,
    litLedKeys: detectionSettings.litLedKeys,
  });
  if (!captures) return null;
  return detectFoilFromColorShift(
    captures.litBySingleLed,
    captures.unlit,
    detectionSettings,
  );
}
