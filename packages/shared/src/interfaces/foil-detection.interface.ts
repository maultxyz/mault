import type { PlayingCard } from "./card.interface";
import type {
  FoilColorShiftMeasurement,
  FoilLightingTiming,
} from "./foil-lighting.interface";
import type { PrintedFoilMarkerDetection } from "./printed-foil-marker.interface";
import type { ScanOrientation } from "./scan-identify.interface";

export type FoilDetectionMethod =
  | "rainbow"
  | "nudge"
  | "lighting"
  | "colorShift";

export interface FoilDetection {
  method: FoilDetectionMethod;
  foilScore?: number;
  isFoilDetected: boolean;
  isUncertain?: boolean;
  timing?: FoilLightingTiming;
  colorShiftMeasurement?: FoilColorShiftMeasurement;
}

export interface ScanFoilTypeInput {
  card: PlayingCard;
  sessionFoilType: string | null;
  foilDetection: FoilDetection | null | undefined;
  fallbackFoilTypes: string[];
  gameKey: string | null | undefined;
  printedFoilMarker?: Pick<PrintedFoilMarkerDetection, "marker"> | null;
  isLightingFoilDetectionEnabled?: boolean;
  isFoilStarDetectionEnabled: boolean;
  orientation?: ScanOrientation;
}
