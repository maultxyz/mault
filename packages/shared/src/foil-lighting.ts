import {
  FOIL_LIGHTING_CELL_CHANGE_DECIMALS,
  FOIL_LIGHTING_CHANNEL_BALANCE,
  FOIL_LIGHTING_COMMAND_TIMEOUT_MS,
  FOIL_LIGHTING_DARK_LEVELS,
  FOIL_LIGHTING_FOIL_THRESHOLD,
  FOIL_LIGHTING_HOLD_MS,
  FOIL_LIGHTING_MAX_PASSES,
  FOIL_LIGHTING_PATTERNS,
  FOIL_LIGHTING_PLAIN_THRESHOLD,
  FOIL_LIGHTING_PRINTED_DOT_DOUBT_THRESHOLD,
  FOIL_LIGHTING_PRINTED_MARKER_SAMPLE_RATE,
  FOIL_LIGHTING_RESTORE_COMMAND,
  FOIL_LIGHTING_SCORE_GRID,
  FOIL_LIGHTING_SCORE_STRONGEST_CELL_SHARE,
  FOIL_LIGHTING_SETTLE_MS,
  FOIL_LIGHTING_VERSION,
} from "./constants/foil-lighting.constant";
import {
  alignedFoilCheck,
  colourShiftOfStrongestCells,
  foilCellChangeMap,
  foilCheckImageBrightness,
  isFoilNudgeReplyOk,
} from "./foil-nudge";
import { ledEffectStepHex, supportsSorterLedEffects } from "./led-rules";
import type {
  FoilDetection,
  FoilLightingDecisionSource,
} from "./interfaces/foil-detection.interface";
import type {
  FoilLightingCheck,
  FoilLightingImages,
  FoilLightingOutcome,
  FoilLightingPatternKey,
  ScanFoilLightingInput,
} from "./interfaces/foil-lighting.interface";
import type { FoilNudgeMeasurement } from "./interfaces/foil-nudge.interface";
import type { PrintedFoilMarker } from "./interfaces/printed-foil-marker.interface";
import type { RgbaImage } from "./interfaces/vision-model.interface";

export function foilLightingCommand(darkLeds: readonly number[]) {
  return {
    ledEffect: {
      steps: ledEffectStepHex({
        leds: darkLeds,
        effect: "solid",
        levels: FOIL_LIGHTING_DARK_LEVELS,
        durationMs: FOIL_LIGHTING_HOLD_MS,
      }),
    },
  };
}

export function decideFoilFinish(
  foilScore: number | null,
  printedFoilMarker: PrintedFoilMarker | null,
): { isFoilDetected: boolean; isFoilUncertain: boolean; decidedBy: FoilLightingDecisionSource } | null {
  if (printedFoilMarker === "star")
    return { isFoilDetected: true, isFoilUncertain: false, decidedBy: "printedStar" };
  if (printedFoilMarker === "dot")
    return {
      isFoilDetected: false,
      isFoilUncertain: foilScore !== null && foilScore >= FOIL_LIGHTING_PRINTED_DOT_DOUBT_THRESHOLD,
      decidedBy: "printedDot",
    };
  if (foilScore === null) return null;
  return {
    isFoilDetected: foilScore >= FOIL_LIGHTING_FOIL_THRESHOLD,
    isFoilUncertain: foilScore >= FOIL_LIGHTING_PLAIN_THRESHOLD && foilScore < FOIL_LIGHTING_FOIL_THRESHOLD,
    decidedBy: "lighting",
  };
}

export function foilDetectionFromLighting(
  check: FoilLightingCheck | null | undefined,
  printedFoilMarker: PrintedFoilMarker | null,
): FoilDetection | null {
  const foilScore = typeof check?.foilScore === "number" ? check.foilScore : null;
  const decision = decideFoilFinish(foilScore, printedFoilMarker);
  if (!decision) return null;
  return {
    method: "lighting",
    ...(foilScore === null ? {} : { foilScore }),
    ...decision,
  };
}

export function shouldMeasureFoilLighting(
  printedFoilMarker: PrintedFoilMarker | null,
  random: () => number,
): boolean {
  return !printedFoilMarker || random() < FOIL_LIGHTING_PRINTED_MARKER_SAMPLE_RATE;
}

export function measureFoilLighting(
  allLit: RgbaImage,
  imageByPattern: FoilLightingImages,
  passes = 1,
): FoilLightingCheck | null {
  const [firstPattern, secondPattern] = FOIL_LIGHTING_PATTERNS;
  const first = imageByPattern[firstPattern.key];
  const second = imageByPattern[secondPattern.key];
  if (!first || !second) return null;
  const between = alignedFoilCheck(first, second);
  const rounding = 10 ** FOIL_LIGHTING_CELL_CHANGE_DECIMALS;
  const changeFromAllLitByPattern: Partial<Record<FoilLightingPatternKey, FoilNudgeMeasurement>> = {};
  const brightnessByPattern: Partial<Record<FoilLightingPatternKey, number>> = {};
  for (const pattern of FOIL_LIGHTING_PATTERNS) {
    const image = imageByPattern[pattern.key]!;
    changeFromAllLitByPattern[pattern.key] = alignedFoilCheck(allLit, image).change;
    brightnessByPattern[pattern.key] = foilCheckImageBrightness(image);
  }
  return {
    version: FOIL_LIGHTING_VERSION,
    foilScore: colourShiftOfStrongestCells(
      first,
      between.after,
      FOIL_LIGHTING_SCORE_GRID,
      FOIL_LIGHTING_SCORE_STRONGEST_CELL_SHARE,
      FOIL_LIGHTING_CHANNEL_BALANCE,
    ),
    passes,
    change: between.change,
    cellChanges: foilCellChangeMap(first, between.after).map(
      (change) => Math.round(change * rounding) / rounding,
    ),
    changeFromAllLitByPattern,
    allLitBrightness: foilCheckImageBrightness(allLit),
    brightnessByPattern,
  };
}

export function averageFoilLightingImages(
  earlier: FoilLightingImages,
  later: FoilLightingImages,
): FoilLightingImages {
  const averaged: FoilLightingImages = {};
  for (const pattern of FOIL_LIGHTING_PATTERNS) {
    const first = earlier[pattern.key];
    const second = later[pattern.key];
    if (!first || !second) continue;
    if (
      first.width !== second.width ||
      first.height !== second.height ||
      (first.channelOrder ?? "rgba") !== (second.channelOrder ?? "rgba")
    ) {
      averaged[pattern.key] = second;
      continue;
    }
    const data = new Uint8ClampedArray(first.data.length);
    for (let index = 0; index < data.length; index++)
      data[index] = (first.data[index] + second.data[index] + 1) >> 1;
    averaged[pattern.key] = {
      width: first.width,
      height: first.height,
      data,
      ...(first.channelOrder ? { channelOrder: first.channelOrder } : {}),
    };
  }
  return averaged;
}

async function captureLightingPass(
  input: ScanFoilLightingInput,
  active: () => boolean,
): Promise<FoilLightingImages | null> {
  const imageByPattern: FoilLightingImages = {};
  for (const pattern of FOIL_LIGHTING_PATTERNS) {
    if (!active()) return null;
    const reply = await input.sendCommand(
      foilLightingCommand(pattern.darkLeds),
      FOIL_LIGHTING_COMMAND_TIMEOUT_MS,
    );
    if (!reply.sent || !isFoilNudgeReplyOk(reply.line)) return null;
    await input.delay(FOIL_LIGHTING_SETTLE_MS);
    if (!active()) return null;
    const image = await input.capture();
    if (!image) return null;
    imageByPattern[pattern.key] = image;
  }
  return imageByPattern;
}

export async function executeScanFoilLighting(
  input: ScanFoilLightingInput,
): Promise<FoilLightingCheck | null> {
  const active = input.isActive ?? (() => true);
  if (!input.isEnabled || !supportsSorterLedEffects(input.firmwareVersion) || !active())
    return null;
  const printedFoilMarker = input.printedFoilMarker ?? null;
  let images: FoilLightingImages | null = null;
  let check: FoilLightingCheck | null = null;
  let lightingChanged = false;
  try {
    for (let pass = 1; pass <= FOIL_LIGHTING_MAX_PASSES; pass++) {
      lightingChanged = true;
      const captured = await captureLightingPass(input, active);
      if (!captured) break;
      images = images ? averageFoilLightingImages(images, captured) : captured;
      check = measureFoilLighting(input.allLit, images, pass);
      const decision = decideFoilFinish(check?.foilScore ?? null, printedFoilMarker);
      if (!check || !decision?.isFoilUncertain) break;
    }
  } finally {
    if (lightingChanged)
      await input
        .sendCommand(FOIL_LIGHTING_RESTORE_COMMAND, FOIL_LIGHTING_COMMAND_TIMEOUT_MS)
        .catch(() => null);
  }
  if (!active() || !check || !images) return null;
  if (!input.encodeDiagnostics) return check;
  const imageDataUrlByPattern: Partial<Record<FoilLightingPatternKey, string>> = {};
  for (const pattern of FOIL_LIGHTING_PATTERNS) {
    const encoded = await input.encodeDiagnostics(images[pattern.key]!);
    if (encoded) imageDataUrlByPattern[pattern.key] = encoded;
  }
  return { ...check, imageDataUrlByPattern };
}

export async function runScanFoilLighting(
  input: ScanFoilLightingInput,
): Promise<FoilLightingOutcome | null> {
  if (!input.isEnabled || !supportsSorterLedEffects(input.firmwareVersion)) return null;
  const printedFoilMarker = input.printedFoilMarker ?? null;
  const check = shouldMeasureFoilLighting(printedFoilMarker, input.random ?? Math.random)
    ? await executeScanFoilLighting(input)
    : null;
  return { check, detection: foilDetectionFromLighting(check, printedFoilMarker) };
}
