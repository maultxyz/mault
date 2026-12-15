import assert from "node:assert/strict";
import { test } from "node:test";
import {
  averageFoilLightingImages,
  decideFoilFinish,
  executeScanFoilLighting,
  FOIL_LIGHTING_FOIL_THRESHOLD,
  FOIL_LIGHTING_PATTERNS,
  FOIL_LIGHTING_PLAIN_THRESHOLD,
  FOIL_LIGHTING_PRINTED_DOT_DOUBT_THRESHOLD,
  FOIL_LIGHTING_RESTORE_COMMAND,
  FOIL_NUDGE_GRID_COLUMNS,
  FOIL_NUDGE_GRID_ROWS,
  foilDetectionFromLighting,
  foilLightingCommand,
  measureFoilLighting,
  runScanFoilLighting,
  shouldMeasureFoilLighting,
  type RgbaImage,
  type ScanFoilLightingInput,
} from "@magic-vault/shared";

const WIDTH = 80;
const HEIGHT = 112;
const OK_REPLY = '{"status":"ok"}';
const BETWEEN_THRESHOLDS = (FOIL_LIGHTING_PLAIN_THRESHOLD + FOIL_LIGHTING_FOIL_THRESHOLD) / 2;

function image(pixel: (x: number, y: number) => [number, number, number]): RgbaImage {
  const data = new Uint8ClampedArray(WIDTH * HEIGHT * 4);
  for (let y = 0; y < HEIGHT; y++) {
    for (let x = 0; x < WIDTH; x++) {
      const [red, green, blue] = pixel(x, y);
      data.set([red, green, blue, 255], (y * WIDTH + x) * 4);
    }
  }
  return { width: WIDTH, height: HEIGHT, data };
}

const printedCard = (scale: number) =>
  image((x, y) => [
    Math.round((60 + ((x * 5) % 120)) * scale),
    Math.round((80 + ((y * 3) % 100)) * scale),
    Math.round(110 * scale),
  ]);

const foilCard = (foilColour: [number, number, number]) =>
  image((x, y) =>
    y < (HEIGHT * 3) / 4 ? foilColour : [60 + ((x * 5) % 120), 80 + ((y * 3) % 100), 110],
  );

const tintedCard = (redGain: number) =>
  image((x, y) => [
    Math.round((60 + ((x * 5) % 120)) * redGain),
    80 + ((y * 3) % 100),
    110,
  ]);

function fixture(captures: RgbaImage[], overrides: Partial<ScanFoilLightingInput> = {}) {
  const commands: object[] = [];
  const queue = [...captures];
  const input: ScanFoilLightingInput = {
    isEnabled: true,
    firmwareVersion: "2.15.0",
    allLit: printedCard(1),
    sendCommand: async (command) => {
      commands.push(command);
      return { sent: true, line: OK_REPLY };
    },
    capture: async () => queue.shift() ?? null,
    delay: async () => {},
    random: () => 0.99,
    ...overrides,
  };
  return { input, commands, queue };
}

const patternCommands = () =>
  FOIL_LIGHTING_PATTERNS.map((pattern) => foilLightingCommand(pattern.darkLeds));

test("each lighting pattern darkens the other half of the strip with one solid all-zero step", () => {
  assert.deepEqual(foilLightingCommand([4, 5, 6, 7]), {
    ledEffect: { steps: "00f00000000000bb8" },
  });
  assert.deepEqual(foilLightingCommand([0, 1, 2, 3]), {
    ledEffect: { steps: "000f0000000000bb8" },
  });
});

test("a uniformly dimmer frame is not foil, a colour shift in one area is", () => {
  const printed = measureFoilLighting(printedCard(1), {
    firstHalf: printedCard(0.8),
    secondHalf: printedCard(0.7),
  });
  const foil = measureFoilLighting(printedCard(1), {
    firstHalf: foilCard([200, 90, 220]),
    secondHalf: foilCard([90, 210, 120]),
  });
  assert.ok(printed && foil);
  assert.ok(printed.foilScore! < FOIL_LIGHTING_PLAIN_THRESHOLD);
  assert.ok(foil.foilScore! >= FOIL_LIGHTING_FOIL_THRESHOLD);
  assert.equal(printed.cellChanges.length, FOIL_NUDGE_GRID_COLUMNS * FOIL_NUDGE_GRID_ROWS);
});

test("a white balance change between the frames is balanced out instead of reading as foil", () => {
  const drifted = measureFoilLighting(printedCard(1), {
    firstHalf: printedCard(1),
    secondHalf: tintedCard(1.25),
  });
  assert.ok(drifted!.foilScore! < FOIL_LIGHTING_PLAIN_THRESHOLD);
});

test("a readable printed star or dot decides the finish, the lights decide the rest", () => {
  assert.deepEqual(decideFoilFinish(null, "star"), { isFoilDetected: true, isFoilUncertain: false, decidedBy: "printedStar" });
  assert.deepEqual(decideFoilFinish(0.01, "dot"), { isFoilDetected: false, isFoilUncertain: false, decidedBy: "printedDot" });
  assert.equal(decideFoilFinish(FOIL_LIGHTING_PRINTED_DOT_DOUBT_THRESHOLD, "dot")!.isFoilUncertain, true);
  assert.equal(decideFoilFinish(FOIL_LIGHTING_FOIL_THRESHOLD, null)!.isFoilDetected, true);
  assert.deepEqual(decideFoilFinish(BETWEEN_THRESHOLDS, null), { isFoilDetected: false, isFoilUncertain: true, decidedBy: "lighting" });
  assert.deepEqual(decideFoilFinish(FOIL_LIGHTING_PLAIN_THRESHOLD / 2, null), { isFoilDetected: false, isFoilUncertain: false, decidedBy: "lighting" });
  assert.equal(decideFoilFinish(null, null), null);
});

test("a lighting detection carries the score only when the card was measured", () => {
  assert.deepEqual(foilDetectionFromLighting(null, "star"), {
    method: "lighting",
    isFoilDetected: true,
    isFoilUncertain: false,
    decidedBy: "printedStar",
  });
  const check = measureFoilLighting(printedCard(1), {
    firstHalf: foilCard([200, 90, 220]),
    secondHalf: foilCard([90, 210, 120]),
  });
  assert.equal(foilDetectionFromLighting(check, null)!.foilScore, check!.foilScore);
  assert.equal(foilDetectionFromLighting(null, null), null);
});

test("cards with a readable star or dot are only measured now and then, to collect labels", () => {
  assert.equal(shouldMeasureFoilLighting(null, () => 0.99), true);
  assert.equal(shouldMeasureFoilLighting("dot", () => 0.99), false);
  assert.equal(shouldMeasureFoilLighting("star", () => 0.01), true);
});

test("a clear result takes one pass, then the effect ends", async () => {
  const { input, commands } = fixture([printedCard(0.8), printedCard(0.75)]);
  const check = await executeScanFoilLighting(input);
  assert.equal(check!.passes, 1);
  assert.deepEqual(commands, [...patternCommands(), FOIL_LIGHTING_RESTORE_COMMAND]);
});

test("an unsure result takes a second look and averages both passes", async () => {
  const { input, commands } = fixture([
    foilCard([200, 90, 220]),
    foilCard([90, 210, 120]),
    foilCard([200, 90, 220]),
    foilCard([90, 210, 120]),
  ]);
  const check = await executeScanFoilLighting({ ...input, printedFoilMarker: "dot" });
  assert.equal(check!.passes, 2);
  assert.deepEqual(commands, [...patternCommands(), ...patternCommands(), FOIL_LIGHTING_RESTORE_COMMAND]);
  assert.equal(foilDetectionFromLighting(check, "dot")!.isFoilUncertain, true);
});

test("averaging two passes keeps matching frames and falls back to the later frame when sizes differ", () => {
  const dark = printedCard(0.5);
  const bright = printedCard(1);
  const averaged = averageFoilLightingImages({ firstHalf: dark }, { firstHalf: bright });
  assert.equal(averaged.firstHalf!.data[0], (dark.data[0] + bright.data[0] + 1) >> 1);
  const small = { width: 1, height: 1, data: new Uint8ClampedArray([1, 2, 3, 255]) };
  assert.equal(averageFoilLightingImages({ firstHalf: dark }, { firstHalf: small }).firstHalf, small);
});

test("averaging keeps the size of browser ImageData, whose dimensions are prototype getters", () => {
  class GetterImage implements RgbaImage {
    constructor(private readonly source: RgbaImage) {}
    get width() {
      return this.source.width;
    }
    get height() {
      return this.source.height;
    }
    get data() {
      return this.source.data;
    }
  }
  const dark = new GetterImage(image(() => [40, 40, 40]));
  const bright = new GetterImage(image(() => [200, 200, 200]));
  const averaged = averageFoilLightingImages({ firstHalf: dark }, { firstHalf: bright }).firstHalf!;
  assert.equal(averaged.width, WIDTH);
  assert.equal(averaged.height, HEIGHT);
});

test("the lighting check gives up and still ends the effect when a pattern is not confirmed", async () => {
  const { input, commands } = fixture([printedCard(0.8), printedCard(0.8)]);
  input.sendCommand = async (command) => {
    commands.push(command);
    return { sent: true, line: '{"error":"busy"}' };
  };
  assert.equal(await executeScanFoilLighting(input), null);
  assert.deepEqual(commands.at(-1), FOIL_LIGHTING_RESTORE_COMMAND);
});

test("a failed restore never fails the scan, since the effect ends by itself", async () => {
  const { input } = fixture([printedCard(0.8), printedCard(0.8)]);
  input.sendCommand = async (command) => {
    if (command === FOIL_LIGHTING_RESTORE_COMMAND) throw new Error("timeout");
    return { sent: true, line: OK_REPLY };
  };
  assert.ok(await executeScanFoilLighting(input));
});

test("running the check skips the lights for a readable star and still decides from it", async () => {
  const { input, commands } = fixture([printedCard(0.8), printedCard(0.8)], { printedFoilMarker: "star" });
  const outcome = await runScanFoilLighting(input);
  assert.equal(commands.length, 0);
  assert.equal(outcome!.check, null);
  assert.equal(outcome!.detection!.isFoilDetected, true);
});

test("the lighting check needs LED effect firmware and never runs while disabled", async () => {
  for (const change of [{ firmwareVersion: "2.14.0" }, { firmwareVersion: "pi-0.4.0" }, { isEnabled: false }]) {
    const { input, commands } = fixture([printedCard(0.8), printedCard(0.8)]);
    assert.equal(await executeScanFoilLighting({ ...input, ...change }), null);
    assert.equal(await runScanFoilLighting({ ...input, ...change }), null);
    assert.equal(commands.length, 0);
  }
});
