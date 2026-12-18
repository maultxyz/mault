import {
  DETECTED_FOIL_TYPE_BY_GAME_KEY,
  FOIL_FINISH_LABEL,
} from "./constants/card-export.constant";
import { cardIsKnownToLackFinish, finishFamily, scanFoilType } from "./card-finishes";
import type { CardFinish, PlayingCard } from "./interfaces/card.interface";
import type { ScanFoilTypeInput } from "./interfaces/foil-detection.interface";

export function detectedFoilFamily(
  card: PlayingCard,
  fallbackFoilTypes: string[],
  gameKey: string | null | undefined,
): string {
  return (
    card.foilTypes?.map(finishFamily)[0] ??
    (gameKey ? DETECTED_FOIL_TYPE_BY_GAME_KEY[gameKey] : undefined) ??
    fallbackFoilTypes.map(finishFamily)[0] ??
    FOIL_FINISH_LABEL
  );
}

export function correctedScanFoilType(
  card: PlayingCard,
  currentFinish: CardFinish,
  gameKey: string | null | undefined,
): string | null {
  const keepsFoil = !!currentFinish.isFoil && !card.hasNoFoilPrinting;
  const currentFoilType = keepsFoil
    ? (currentFinish.foilType ?? detectedFoilFamily(card, [], gameKey))
    : null;
  if (
    currentFoilType &&
    card.foilOnlyFoilType &&
    cardIsKnownToLackFinish(card, currentFoilType)
  ) {
    return card.foilOnlyFoilType;
  }
  return scanFoilType(card, currentFoilType);
}

export function availableCardFinishes(
  card: PlayingCard,
  gameKey: string | null | undefined,
): { isFoil: boolean; foilType: string | null }[] {
  const regular = card.foilOnlyFoilType ? [] : [{ isFoil: false, foilType: null }];
  if (card.hasNoFoilPrinting) return regular;
  const foilTypes = card.foilTypes?.length
    ? card.foilTypes
    : [correctedScanFoilType(card, { isFoil: true }, gameKey ?? card.gameKey)];
  return [
    ...regular,
    ...foilTypes.flatMap((foilType) => (foilType ? [{ isFoil: true, foilType }] : [])),
  ];
}

export function savedCardFinish(
  card: PlayingCard,
  isFoil = false,
): { isFoil: boolean; foilType: string | null } {
  const foilType = correctedScanFoilType(card, { isFoil }, card.gameKey);
  return { isFoil: foilType !== null, foilType };
}

export function comesInFoilAndPlain(card: PlayingCard): boolean {
  return !card.hasNoFoilPrinting && !card.foilOnlyFoilType;
}

export function isScanFoilFinishUncertain({
  card,
  sessionFoilType,
  foilDetection,
  isLightingFoilDetectionEnabled = false,
}: Pick<
  ScanFoilTypeInput,
  "card" | "sessionFoilType" | "isLightingFoilDetectionEnabled"
> &
  Partial<Pick<ScanFoilTypeInput, "foilDetection">>): boolean {
  return (
    isLightingFoilDetectionEnabled &&
    foilDetection?.method === "lighting" &&
    foilDetection.isFoilUncertain === true &&
    !sessionFoilType &&
    comesInFoilAndPlain(card)
  );
}

export function resolveScanFoilType({
  card,
  sessionFoilType,
  foilDetection,
  fallbackFoilTypes,
  gameKey,
  printedFoilMarker,
  isNudgeFoilDetectionEnabled,
  isLightingFoilDetectionEnabled = false,
  isGlintFoilDetectionEnabled = false,
  isFoilStarDetectionEnabled,
}: ScanFoilTypeInput): string | null {
  const isDetectionMethodEnabled =
    foilDetection?.method === "lighting"
      ? isLightingFoilDetectionEnabled
      : foilDetection?.method === "glint"
        ? isGlintFoilDetectionEnabled
        : isNudgeFoilDetectionEnabled;
  const isFoilDetected =
    !card.hasNoFoilPrinting &&
    ((isDetectionMethodEnabled && foilDetection?.isFoilDetected === true) ||
      (isFoilStarDetectionEnabled && printedFoilMarker?.marker === "star"));
  if (sessionFoilType || card.foilOnlyFoilType || !isFoilDetected) {
    return scanFoilType(card, sessionFoilType);
  }
  return scanFoilType(card, detectedFoilFamily(card, fallbackFoilTypes, gameKey));
}
