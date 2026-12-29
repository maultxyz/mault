import {
  DETECTED_FOIL_TYPE_BY_GAME_KEY,
  FOIL_FINISH_LABEL,
} from "./constants/card-export.constant";
import { cardIsKnownToLackFinish, finishFamily, scanFoilType } from "./card-finishes";
import { finishFromFoilRegion } from "./foil-color-shift-map";
import type { CardFinish, PlayingCard } from "./interfaces/card.interface";
import type {
  FoilDetection,
  ScanFoilTypeInput,
} from "./interfaces/foil-detection.interface";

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

export function needsFoilReview(
  card: PlayingCard | null | undefined,
  foilDetection: FoilDetection | null | undefined,
): boolean {
  return (
    foilDetection?.isUncertain === true && !!card && comesInFoilAndPlain(card)
  );
}

export function resolveScanFoilType({
  card,
  sessionFoilType,
  foilDetection,
  fallbackFoilTypes,
  gameKey,
  printedFoilMarker,
  isLightingFoilDetectionEnabled = false,
  isFoilStarDetectionEnabled,
  orientation = "upright",
}: ScanFoilTypeInput): string | null {
  const isFoilDetected =
    !card.hasNoFoilPrinting &&
    ((isLightingFoilDetectionEnabled &&
      foilDetection?.method === "colorShift" &&
      foilDetection.isFoilDetected === true) ||
      (isFoilStarDetectionEnabled && printedFoilMarker?.marker === "star"));
  const finishFromRegion =
    isLightingFoilDetectionEnabled &&
    !sessionFoilType &&
    foilDetection?.method === "colorShift" &&
    (card.foilOnlyFoilType || isFoilDetected)
      ? finishFromFoilRegion(card, gameKey, foilDetection, orientation)
      : null;
  if (finishFromRegion) return scanFoilType(card, finishFromRegion);
  if (sessionFoilType || card.foilOnlyFoilType || !isFoilDetected) {
    return scanFoilType(card, sessionFoilType);
  }
  return scanFoilType(card, detectedFoilFamily(card, fallbackFoilTypes, gameKey));
}
