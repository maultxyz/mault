import assert from "node:assert/strict";
import { test } from "node:test";
import {
  FOIL_LIGHTING_ANALYSIS_HEIGHT,
  FOIL_LIGHTING_ANALYSIS_WIDTH,
  FOIL_LIGHTING_DETECTION_BRIGHTNESS,
  FOIL_LIGHTING_DETECTION_MAX_SETTLE_MS,
  FOIL_LIGHTING_DETECTION_POLL_MS,
  LEDS_PER_STRIP,
  executeScanFoilLighting,
  lightingFrameDifference,
  type FirmwareLedState,
  type FirmwareLedUpdate,
  type FoilLightingDetectionSettings,
  type RgbaImage,
  type ScanFoilLightingInput,
} from "@magic-vault/shared";

const DETECTION_SETTINGS: FoilLightingDetectionSettings = {
  litLedKeys: ["led1", "led5", "led6"],
  colorShiftThreshold: 0.02,
};
const STATE_COUNT = DETECTION_SETTINGS.litLedKeys.length + 1;
const SCAN_BRIGHTNESS = 120;

function cardImage(level: number, noise: number): RgbaImage {
  const data = new Uint8ClampedArray(
    FOIL_LIGHTING_ANALYSIS_WIDTH * FOIL_LIGHTING_ANALYSIS_HEIGHT * 4,
  ).fill(level);
  data.fill(level + noise, 0, 64);
  return {
    width: FOIL_LIGHTING_ANALYSIS_WIDTH,
    height: FOIL_LIGHTING_ANALYSIS_HEIGHT,
    data,
  };
}

function fixture({ cameraFollowsLeds }: { cameraFollowsLeds: boolean }) {
  const updates: FirmwareLedUpdate[] = [];
  const isLedOn = Array.from({ length: LEDS_PER_STRIP }, () => true);
  let captureCount = 0;
  const ledStatesBeforeDetection: FirmwareLedState[][] = [
    Array.from({ length: LEDS_PER_STRIP }, () => ({
      on: true,
      red: 0,
      green: 0,
      blue: 0,
      white: 255,
      brightness: SCAN_BRIGHTNESS,
    })),
  ];
  const input: ScanFoilLightingInput = {
    gameKey: "mtg",
    isReady: true,
    firmwareVersion: "2.15.0",
    isCameraExposureLocked: true,
    detectionSettings: DETECTION_SETTINGS,
    readLedStates: async () => ledStatesBeforeDetection,
    sendLedUpdate: async (update) => {
      updates.push(update);
      if (update.led !== undefined && update.on !== undefined) {
        isLedOn[update.led - 1] = update.on;
      }
    },
    captureCard: async () => {
      captureCount++;
      if (!cameraFollowsLeds) return cardImage(90, 0);
      const litLedNumbers = isLedOn.flatMap((isOn, index) =>
        isOn ? [index + 1] : [],
      );
      const level =
        litLedNumbers.length === 0
          ? 20
          : litLedNumbers.length === 1
            ? 40 + litLedNumbers[0] * 15
            : 200;
      return cardImage(level, captureCount % 2);
    },
    delay: async () => {},
  };
  return { input, updates, captureCount: () => captureCount };
}

test("takes the unlit picture first, then lights each detection LED alone, sending only the LEDs that change", async () => {
  const { input, updates, captureCount } = fixture({ cameraFollowsLeds: true });
  const detection = await executeScanFoilLighting(input);
  assert.equal(detection?.method, "colorShift");
  assert.equal(captureCount(), 1 + STATE_COUNT * 2);

  const firstState = updates.slice(0, LEDS_PER_STRIP);
  assert.ok(firstState.every((update) => update.on === false));
  assert.equal(
    updates.find((update) => update.on)?.brightness,
    FOIL_LIGHTING_DETECTION_BRIGHTNESS,
  );
  const changesBetweenSingleLeds =
    (DETECTION_SETTINGS.litLedKeys.length - 1) * 2;
  const restored = updates.slice(-LEDS_PER_STRIP);
  assert.equal(
    updates.length,
    LEDS_PER_STRIP + changesBetweenSingleLeds + 1 + LEDS_PER_STRIP,
  );
  assert.ok(
    restored.every(
      (update) => update.on && update.brightness === SCAN_BRIGHTNESS,
    ),
  );
});

test("waits the full settle time when the picture never changes", async () => {
  const { input, captureCount } = fixture({ cameraFollowsLeds: false });
  const detection = await executeScanFoilLighting(input);
  assert.equal(detection?.isFoilDetected, false);
  assert.equal(
    captureCount(),
    1 +
      STATE_COUNT *
        (FOIL_LIGHTING_DETECTION_MAX_SETTLE_MS /
          FOIL_LIGHTING_DETECTION_POLL_MS),
  );
});

test("does nothing when the check cannot run or the finish is already known", async () => {
  const skips: ((input: ScanFoilLightingInput) => void)[] = [
    (input) => (input.isCameraExposureLocked = false),
    (input) => (input.firmwareVersion = "2.13.0"),
    (input) => (input.firmwareVersion = null),
    (input) => (input.forceFoilType = "foil"),
    (input) => (input.foilOnlyFoilType = "foil"),
    (input) => (input.hasNoFoilPrinting = true),
    (input) => (input.isFoilAlreadyDetected = true),
    (input) => (input.gameKey = null),
    (input) => (input.isReady = false),
    (input) => (input.detectionSettings = undefined),
  ];
  for (const skip of skips) {
    const { input, updates, captureCount } = fixture({
      cameraFollowsLeds: true,
    });
    skip(input);
    assert.equal(await executeScanFoilLighting(input), null);
    assert.equal(updates.length, 0);
    assert.equal(captureCount(), 0);
  }
});

test("stopping partway still puts the strip back", async () => {
  const { input, updates, captureCount } = fixture({ cameraFollowsLeds: true });
  input.isActive = () => captureCount() < 4;
  assert.equal(await executeScanFoilLighting(input), null);
  const restored = updates.slice(-LEDS_PER_STRIP);
  assert.ok(
    restored.every(
      (update) => update.on && update.brightness === SCAN_BRIGHTNESS,
    ),
  );
});

test("a missing camera frame gives no result and leaves the strip alone", async () => {
  const { input, updates } = fixture({ cameraFollowsLeds: true });
  input.captureCard = async () => null;
  assert.equal(await executeScanFoilLighting(input), null);
  assert.equal(updates.length, 0);
});

test("frame difference is zero for the same picture and grows with brightness", () => {
  assert.equal(lightingFrameDifference(cardImage(90, 0), cardImage(90, 0)), 0);
  assert.equal(lightingFrameDifference(cardImage(90, 0), cardImage(110, 0)), 20);
});

test("the strip is set to the scan lighting afterwards when the adapter gives one", async () => {
  const { input, updates } = fixture({ cameraFollowsLeds: true });
  const scanLighting: FirmwareLedUpdate = {
    strip: 1,
    on: true,
    red: 0,
    green: 0,
    blue: 0,
    white: 255,
    brightness: SCAN_BRIGHTNESS,
  };
  await executeScanFoilLighting({
    ...input,
    scanLightingAfterDetection: () => [scanLighting],
  });
  assert.deepEqual(updates.at(-1), scanLighting);
  assert.equal(
    updates.filter((update) => update.led === undefined).length,
    1,
  );
});

test("the camera exposure is lowered before the first LED and put back before the strip", async () => {
  const { input, updates } = fixture({ cameraFollowsLeds: true });
  const steps: string[] = [];
  await executeScanFoilLighting({
    ...input,
    sendLedUpdate: async (update) => {
      steps.push("led");
      await input.sendLedUpdate(update);
    },
    applyDetectionCameraExposure: async () => {
      steps.push("detection exposure");
    },
    restoreScanCameraExposure: async () => {
      steps.push("scan exposure");
    },
  });
  assert.equal(steps[0], "detection exposure");
  const restoredAt = steps.indexOf("scan exposure");
  assert.ok(restoredAt > 0);
  assert.equal(steps.filter((step) => step === "scan exposure").length, 1);
  assert.ok(steps.slice(restoredAt + 1).every((step) => step === "led"));
  assert.ok(updates.length > 0);
});

test("the scan exposure is put back when the check is cancelled part way", async () => {
  const { input } = fixture({ cameraFollowsLeds: true });
  let isExposureRestored = false;
  let captureCount = 0;
  const detection = await executeScanFoilLighting({
    ...input,
    captureCard: async () => {
      captureCount++;
      return input.captureCard();
    },
    isActive: () => captureCount < 4,
    applyDetectionCameraExposure: async () => {},
    restoreScanCameraExposure: async () => {
      isExposureRestored = true;
    },
  });
  assert.equal(detection, null);
  assert.equal(isExposureRestored, true);
});
