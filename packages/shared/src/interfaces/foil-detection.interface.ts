import type { PlayingCard } from "./card.interface";
import type {
  FoilNudgeDirection,
  FoilNudgeImages,
  FoilNudgeMeasurement,
} from "./foil-nudge.interface";
import type { FoilGlintMeasurement } from "./foil-glint.interface";
import type { PrintedFoilMarkerDetection } from "./printed-foil-marker.interface";

export type FoilDetectionMethod = "rainbow" | "nudge" | "lighting" | "glint";

export type FoilLightingDecisionSource = "printedStar" | "printedDot" | "lighting";

export interface FoilDetection {
  method: FoilDetectionMethod;
  foilScore?: number;
  isFoilDetected: boolean;
  isFoilUncertain?: boolean;
  decidedBy?: FoilLightingDecisionSource;
  nudgeChange?: FoilNudgeMeasurement;
  nudgeChangesByDirection?: Partial<Record<FoilNudgeDirection, FoilNudgeMeasurement>>;
  nudgeImages?: FoilNudgeImages;
  glintMeasurement?: FoilGlintMeasurement;
}

export interface ScanFoilTypeInput {
  card: PlayingCard;
  sessionFoilType: string | null;
  foilDetection: FoilDetection | null | undefined;
  fallbackFoilTypes: string[];
  gameKey: string | null | undefined;
  printedFoilMarker?: Pick<PrintedFoilMarkerDetection, "marker"> | null;
  isNudgeFoilDetectionEnabled: boolean;
  isLightingFoilDetectionEnabled?: boolean;
  isGlintFoilDetectionEnabled?: boolean;
  isFoilStarDetectionEnabled: boolean;
}
