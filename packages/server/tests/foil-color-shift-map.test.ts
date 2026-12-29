import assert from "node:assert/strict";
import { test } from "node:test";
import {
  FOIL_FINISH_REGIONS_BY_GAME_KEY,
  FOIL_LIGHTING_ANALYSIS_HEIGHT,
  FOIL_LIGHTING_ANALYSIS_WIDTH,
  detectFoilFromColorShift,
  foilColorShiftMapImage,
  measureFoilColorShiftMap,
  resolveScanFoilType,
  type FoilFinishRegionBounds,
  type FoilLightingDetectionSettings,
  type PlayingCard,
  type RgbaImage,
  type ScanOrientation,
} from "@magic-vault/shared";

type Rgb = [number, number, number];

const WIDTH = FOIL_LIGHTING_ANALYSIS_WIDTH;
const HEIGHT = FOIL_LIGHTING_ANALYSIS_HEIGHT;
const PLAIN: Rgb = [130, 120, 110];
const FOIL_COLORS: Rgb[] = [
  [200, 60, 60],
  [60, 200, 60],
  [60, 60, 200],
];
const SETTINGS: FoilLightingDetectionSettings = {
  litLedKeys: ["led1", "led5", "led6"],
  colorShiftThreshold: 0.02,
};
const ART: FoilFinishRegionBounds = { left: 0.08, right: 0.92, top: 0.11, bottom: 0.47 };
const BELOW_ART: FoilFinishRegionBounds = { left: 0, right: 1, top: 0.5, bottom: 1 };
const WHOLE_CARD: FoilFinishRegionBounds = { left: 0, right: 1, top: 0, bottom: 1 };

function cardImage(background: Rgb, foil?: { bounds: FoilFinishRegionBounds; color: Rgb }): RgbaImage {
  const data = new Uint8ClampedArray(WIDTH * HEIGHT * 4);
  for (let y = 0; y < HEIGHT; y++) {
    for (let x = 0; x < WIDTH; x++) {
      const isFoil =
        foil !== undefined &&
        x >= foil.bounds.left * WIDTH &&
        x < foil.bounds.right * WIDTH &&
        y >= foil.bounds.top * HEIGHT &&
        y < foil.bounds.bottom * HEIGHT;
      data.set([...(isFoil ? foil.color : background), 255], (y * WIDTH + x) * 4);
    }
  }
  return { width: WIDTH, height: HEIGHT, data };
}

function upsideDown({ left, right, top, bottom }: FoilFinishRegionBounds): FoilFinishRegionBounds {
  return { left: 1 - right, right: 1 - left, top: 1 - bottom, bottom: 1 - top };
}

const UNLIT = cardImage([12, 12, 12]);
const litFrames = (bounds?: FoilFinishRegionBounds) =>
  FOIL_COLORS.map((color) => cardImage(PLAIN, bounds && { bounds, color }));

const HOLO_RARE = {
  name: "Test",
  foilTypes: ["Holo", "Reverse Holo"],
  foilOnlyFoilType: "Holo",
} as PlayingCard;

function savedFoilType(
  card: PlayingCard,
  bounds: FoilFinishRegionBounds | undefined,
  options: { orientation?: ScanOrientation; measuresRegions?: boolean; sessionFoilType?: string } = {},
): string | null {
  const { orientation = "upright", measuresRegions = true, sessionFoilType = null } = options;
  return resolveScanFoilType({
    card,
    sessionFoilType,
    foilDetection: detectFoilFromColorShift(
      litFrames(bounds),
      UNLIT,
      SETTINGS,
      measuresRegions ? FOIL_FINISH_REGIONS_BY_GAME_KEY.pokemon : null,
    ),
    fallbackFoilTypes: [],
    gameKey: "pokemon",
    isLightingFoilDetectionEnabled: true,
    isFoilStarDetectionEnabled: false,
    orientation,
  });
}

test("foil in the artwork saves Holo, foil below it Reverse Holo", () => {
  assert.equal(savedFoilType(HOLO_RARE, ART), "Holo");
  assert.equal(savedFoilType(HOLO_RARE, BELOW_ART), "Reverse Holo");
});

test("an upside-down card reads its regions turned around", () => {
  const orientation = "rotated";
  assert.equal(savedFoilType(HOLO_RARE, upsideDown(ART), { orientation }), "Holo");
  assert.equal(savedFoilType(HOLO_RARE, upsideDown(BELOW_ART), { orientation }), "Reverse Holo");
});

test("an unclear reading, a card with one finish or no region reading keeps the old finish", () => {
  assert.equal(savedFoilType(HOLO_RARE, WHOLE_CARD), "Holo");
  assert.equal(savedFoilType(HOLO_RARE, undefined), "Holo");
  assert.equal(savedFoilType(HOLO_RARE, BELOW_ART, { measuresRegions: false }), "Holo");
  assert.equal(savedFoilType({ ...HOLO_RARE, foilTypes: ["Holo"] }, BELOW_ART), "Holo");
});

test("the finish chosen for the session wins over the foil region", () => {
  assert.equal(savedFoilType(HOLO_RARE, BELOW_ART, { sessionFoilType: "Holo" }), "Holo");
});

test("several patterns of the found finish leave the pattern open", () => {
  const card = {
    ...HOLO_RARE,
    foilTypes: ["Holo", "Reverse Holo (Poké Ball)", "Reverse Holo (Master Ball)"],
  };
  assert.equal(savedFoilType(card, BELOW_ART), "Reverse Holo");
});

test("a card that also comes plain needs the foil check to pass first", () => {
  const card = { ...HOLO_RARE, foilOnlyFoilType: undefined };
  assert.equal(savedFoilType(card, undefined), null);
  assert.equal(savedFoilType(card, BELOW_ART), "Reverse Holo");
});

test("the map picture is bright where the color changes and dark elsewhere", () => {
  const measurement = measureFoilColorShiftMap(litFrames(ART), UNLIT);
  assert.ok(measurement);
  const image = foilColorShiftMapImage(measurement.map);
  const redAt = (x: number, y: number) =>
    image.data[(Math.floor(y * image.height) * image.width + Math.floor(x * image.width)) * 4];
  assert.ok(redAt(0.5, 0.3) > 200);
  assert.ok(redAt(0.5, 0.75) < 10);
});
