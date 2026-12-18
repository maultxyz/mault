import {
  FOIL_GLINT_DEFAULT_DETECTION_SETTINGS,
  FOIL_GLINT_DETECTION_BRIGHTNESS,
  FOIL_GLINT_DETECTION_MAX_SETTLE_MS,
  FOIL_GLINT_DETECTION_POLL_MS,
  FOIL_GLINT_DETECTION_SETTLED_JITTER_SHARE,
  FOIL_GLINT_DETECTION_UNLIT_KEY,
  FOIL_GLINT_FRAME_DIFFERENCE_BLOCK_SIZE,
  FOIL_GLINT_FRAME_DIFFERENCE_STRIDE,
  FOIL_GLINT_STATES,
} from "./constants/foil-glint.constant";
import { foilGlintLedUpdates, ledUpdatesToRestore } from "./foil-glint";
import { detectFoilFromGlints } from "./foil-glint-detection";
import type {
  FirmwareLedState,
  FirmwareLedUpdate,
} from "./interfaces/firmware.interface";
import type { FoilGlintKey } from "./interfaces/foil-glint.interface";
import type {
  CaptureFoilGlintCardsInput,
  FoilGlintCardCaptures,
  FoilGlintCheckNeed,
  ScanFoilGlintInput,
  ScanFoilGlintResult,
} from "./interfaces/scan-foil-glint.interface";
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
  const blockSize = FOIL_GLINT_FRAME_DIFFERENCE_BLOCK_SIZE;
  let totalDifference = 0;
  let comparedCount = 0;
  for (
    let top = 0;
    top + blockSize <= first.height;
    top += FOIL_GLINT_FRAME_DIFFERENCE_STRIDE
  ) {
    for (
      let left = 0;
      left + blockSize <= first.width;
      left += FOIL_GLINT_FRAME_DIFFERENCE_STRIDE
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

export function needsFoilGlintCheck(need: FoilGlintCheckNeed): boolean {
  return (
    !need.forceFoilType &&
    !need.foilOnlyFoilType &&
    !need.hasNoFoilPrinting &&
    !need.isFoilAlreadyDetected
  );
}

export async function captureFoilGlintCards(
  input: CaptureFoilGlintCardsInput,
): Promise<FoilGlintCardCaptures | null> {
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
      let waitedMs = FOIL_GLINT_DETECTION_POLL_MS;
      ;
      waitedMs += FOIL_GLINT_DETECTION_POLL_MS
    ) {
      await input.delay(FOIL_GLINT_DETECTION_POLL_MS);
      if (!active()) return null;
      const card = await input.captureCard();
      if (!card) return null;
      const jitter = earlierCard ? lightingFrameDifference(card, earlierCard) : 0;
      const hasSettledOnNewPicture =
        jitter > 0 &&
        jitter <=
          FOIL_GLINT_DETECTION_SETTLED_JITTER_SHARE *
            lightingFrameDifference(card, previousCard);
      if (
        hasSettledOnNewPicture ||
        waitedMs >= FOIL_GLINT_DETECTION_MAX_SETTLE_MS
      ) {
        return card;
      }
      earlierCard = card;
    }
  };

  const cardByLighting = new Map<FoilGlintKey, RgbaImage>();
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
    const detectionKeys: FoilGlintKey[] = [
      FOIL_GLINT_DETECTION_UNLIT_KEY,
      ...input.litLedKeys,
    ];
    for (const key of detectionKeys) {
      const lighting = FOIL_GLINT_STATES.find((state) => state.key === key);
      if (!lighting || !active()) return null;
      input.onLightingChange?.(key);
      await sendChangedLedUpdates(
        foilGlintLedUpdates(lighting, FOIL_GLINT_DETECTION_BRIGHTNESS),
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

  const unlit = cardByLighting.get(FOIL_GLINT_DETECTION_UNLIT_KEY);
  if (!unlit) return null;
  return {
    unlit,
    litBySingleLed: input.litLedKeys.flatMap(
      (key) => cardByLighting.get(key) ?? [],
    ),
  };
}

export async function executeScanFoilGlint(
  input: ScanFoilGlintInput,
): Promise<ScanFoilGlintResult> {
  const detectionSettings =
    input.detectionSettings ?? FOIL_GLINT_DEFAULT_DETECTION_SETTINGS;
  if (
    input.isActive?.() === false ||
    !input.gameKey ||
    !needsFoilGlintCheck(input) ||
    !input.isReady ||
    !input.isCameraExposureLocked ||
    !supportsSorterLeds(input.firmwareVersion)
  )
    return null;
  const captures = await captureFoilGlintCards({
    ...input,
    litLedKeys: detectionSettings.litLedKeys,
  });
  return (
    captures &&
    detectFoilFromGlints(
      captures.litBySingleLed,
      captures.unlit,
      detectionSettings,
    )
  );
}
