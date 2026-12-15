import type { FoilDetection } from "./foil-detection.interface";
import type { FoilNudgeMeasurement } from "./foil-nudge.interface";
import type { PrintedFoilMarker } from "./printed-foil-marker.interface";
import type { RgbaImage } from "./vision-model.interface";

export type FoilLightingPatternKey = "firstHalf" | "secondHalf";

export interface FoilLightingPattern {
  key: FoilLightingPatternKey;
  darkLeds: readonly number[];
}

export type FoilLightingImages = Partial<Record<FoilLightingPatternKey, RgbaImage>>;

export interface FoilLightingCheck {
  version: number;
  foilScore?: number;
  passes?: number;
  change: FoilNudgeMeasurement;
  cellChanges: number[];
  changeFromAllLitByPattern: Partial<Record<FoilLightingPatternKey, FoilNudgeMeasurement>>;
  allLitBrightness: number;
  brightnessByPattern: Partial<Record<FoilLightingPatternKey, number>>;
  imageDataUrlByPattern?: Partial<Record<FoilLightingPatternKey, string>>;
}

export interface FoilLightingOutcome {
  check: FoilLightingCheck | null;
  detection: FoilDetection | null;
}

export interface ScanFoilLightingInput {
  isEnabled: boolean;
  firmwareVersion: string | null | undefined;
  allLit: RgbaImage;
  printedFoilMarker?: PrintedFoilMarker | null;
  sendCommand: (command: object, timeoutMs: number) => Promise<{ sent: boolean; line: string }>;
  capture: () => Promise<RgbaImage | null>;
  delay: (ms: number) => Promise<void>;
  isActive?: () => boolean;
  random?: () => number;
  encodeDiagnostics?: (image: RgbaImage) => string | null | Promise<string | null>;
}
