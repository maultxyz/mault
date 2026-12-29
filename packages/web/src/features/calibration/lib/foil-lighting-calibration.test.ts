import {
  colorShiftThresholdAtStrictness,
  measureFoilLightingCard,
  strictnessStepOf,
} from "@/features/calibration/lib/foil-lighting-calibration";
import { detectCardCorners } from "@/features/scanner/lib/cornelius";
import {
  FOIL_LIGHTING_ANALYSIS_HEIGHT,
  FOIL_LIGHTING_ANALYSIS_WIDTH,
  FOIL_LIGHTING_SINGLE_LED_KEYS,
  LEDS_PER_STRIP,
  type FirmwareLedUpdate,
} from "@magic-vault/shared";
import { beforeEach, expect, it, vi } from "vitest";

vi.mock("@/features/scanner/lib/cornelius", () => ({ detectCardCorners: vi.fn() }));
vi.mock("@/features/scanner/lib/card-image-search", () => ({
  readCanvasPixels: () => null,
  captureCardImageAtContour: (_canvas: unknown, refreshFrame: () => void) => {
    refreshFrame();
    return {
      width: FOIL_LIGHTING_ANALYSIS_WIDTH,
      height: FOIL_LIGHTING_ANALYSIS_HEIGHT,
      data: new Uint8ClampedArray(
        FOIL_LIGHTING_ANALYSIS_WIDTH * FOIL_LIGHTING_ANALYSIS_HEIGHT * 4,
      ).fill(40),
    };
  },
}));

const SCAN_EXPOSURE = 625;

function harness() {
  const events: string[] = [];
  return {
    events,
    input: {
      sorter: {
        readLedStates: async () => [
          Array.from({ length: LEDS_PER_STRIP }, () => ({
            on: true,
            red: 0,
            green: 0,
            blue: 0,
            white: 255,
            brightness: 120,
          })),
        ],
        sendLedUpdate: async (update: FirmwareLedUpdate) => {
          if (update.led === undefined && update.on) events.push("scan lighting");
        },
      },
      canvas: document.createElement("canvas"),
      drawCurrentFrame: () => {},
      ledBrightness: 120,
      cameraExposures: [SCAN_EXPOSURE, 1250],
      framesPerLed: 1,
      litLedKeys: FOIL_LIGHTING_SINGLE_LED_KEYS,
      comparesMethods: false,
      mapCameraExposure: SCAN_EXPOSURE,
      scanCameraExposure: SCAN_EXPOSURE,
      applyCameraExposure: async (cameraExposure: number) => {
        events.push(`exposure ${cameraExposure}`);
      },
      waitMs: async () => {},
      onCameraExposureChange: () => {},
      onLightingChange: (lighting: string | null) => {
        if (lighting) events.push(lighting);
      },
    },
  };
}

beforeEach(() => {
  vi.mocked(detectCardCorners).mockResolvedValue({
    cardPresent: true,
    contour: {},
  } as never);
});

it("measures every exposure the way a scan does, from the scan lighting and exposure", async () => {
  const { events, input } = harness();
  const measurement = await measureFoilLightingCard(input);

  expect(
    measurement?.profilesByCameraExposure.map((entry) => entry.cameraExposure),
  ).toEqual([SCAN_EXPOSURE, 1250]);
  const lightings = ["noLeds", ...Array.from({ length: 8 }, (_, index) => `led${index + 1}`)];
  const runs = events.filter((event) => lightings.includes(event));
  expect(runs).toEqual([...lightings, ...lightings]);
  expect(events[0]).toBe("scan lighting");
  expect(events.filter((event) => event.startsWith("exposure"))).toEqual([
    "exposure 1250",
    `exposure ${SCAN_EXPOSURE}`,
  ]);
  expect(events.at(-1)).toBe("scan lighting");
});

it("keeps how many photos each LED was averaged over with the readings", async () => {
  const averaged = await measureFoilLightingCard({ ...harness().input, framesPerLed: 4 });
  expect(averaged?.profilesByCameraExposure.map((entry) => entry.framesPerLed)).toEqual([4, 4]);
  const single = await measureFoilLightingCard(harness().input);
  expect(single?.profilesByCameraExposure[0]).not.toHaveProperty("framesPerLed");
});

it("measures only the chosen LEDs and leaves the other pairs unmeasured", async () => {
  const { events, input } = harness();
  const quick = await measureFoilLightingCard({
    ...input,
    cameraExposures: [SCAN_EXPOSURE],
    litLedKeys: ["led6", "led8"],
    comparesMethods: true,
  });
  expect(events.filter((event) => event.startsWith("led") || event === "noLeds")).toEqual([
    "noLeds",
    "led6",
    "led8",
  ]);
  const profile = quick!.profilesByCameraExposure[0].profile;
  expect(profile.colorShiftByLedPair.filter((shift) => shift !== null)).toHaveLength(1);
  expect(Object.keys(profile.colorShiftByMethod ?? {})).toEqual([
    "evenTint",
    "darkFade",
    "evenTintDarkFade",
  ]);
});

it("skips a card whose outline isn't found", async () => {
  vi.mocked(detectCardCorners).mockResolvedValue({ cardPresent: false } as never);
  await expect(measureFoilLightingCard(harness().input)).resolves.toBeNull();
});

it("turns a strictness step into a threshold and back", () => {
  for (const step of [0, 20, 125])
    expect(strictnessStepOf(colorShiftThresholdAtStrictness(step))).toBe(step);
  expect(strictnessStepOf(0.0001)).toBe(0);
  expect(strictnessStepOf(5)).toBe(125);
});
