import type { PlayingCard } from "./card.interface";
import type { FoilGlintMeasurement } from "./foil-glint.interface";
import type { PrintedFoilMarkerDetection } from "./printed-foil-marker.interface";

export type FoilDetectionMethod = "rainbow" | "nudge" | "lighting" | "glint";

export interface FoilDetection {
  method: FoilDetectionMethod;
  foilScore?: number;
  isFoilDetected: boolean;
  glintMeasurement?: FoilGlintMeasurement;
}

export interface ScanFoilTypeInput {
  card: PlayingCard;
  sessionFoilType: string | null;
  foilDetection: FoilDetection | null | undefined;
  fallbackFoilTypes: string[];
  gameKey: string | null | undefined;
  printedFoilMarker?: Pick<PrintedFoilMarkerDetection, "marker"> | null;
  isGlintFoilDetectionEnabled?: boolean;
  isFoilStarDetectionEnabled: boolean;
}
