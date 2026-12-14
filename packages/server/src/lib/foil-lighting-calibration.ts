import { FOIL_LIGHTING_FOIL_THRESHOLD } from "@magic-vault/shared";
import {
  FOIL_LIGHTING_CALIBRATION_FOIL_LOW_PERCENTILE,
  FOIL_LIGHTING_CALIBRATION_MIN_LABELS_PER_FINISH,
  FOIL_LIGHTING_CALIBRATION_THRESHOLD_MARGIN,
  FOIL_LIGHTING_CALIBRATION_UNNAMED_SORTER,
} from "./constants/foil-lighting-calibration";
import type {
  FoilLightingCalibrationRow,
  FoilLightingCalibrationSorterReport,
  FoilLightingScoreSpread,
} from "./interfaces/foil-lighting-calibration";

export function knownFinishOf(row: FoilLightingCalibrationRow): "foil" | "plain" | null {
  if (row.printedFoilMarker === "star") return "foil";
  if (row.printedFoilMarker === "dot") return "plain";
  if (row.isReviewedOrCorrected) return row.isFoil ? "foil" : "plain";
  return null;
}

function percentile(sortedScores: number[], share: number): number | null {
  if (!sortedScores.length) return null;
  return sortedScores[Math.min(sortedScores.length - 1, Math.floor(share * sortedScores.length))];
}

function spreadOf(scores: number[]): FoilLightingScoreSpread {
  const sorted = [...scores].sort((first, second) => first - second);
  return {
    count: sorted.length,
    low: sorted[0] ?? null,
    median: percentile(sorted, 0.5),
    high: sorted.at(-1) ?? null,
  };
}

function roundedUp(score: number): number {
  return Math.ceil(score * 1000) / 1000;
}

export function foilLightingCalibrationReport(
  rows: FoilLightingCalibrationRow[],
): FoilLightingCalibrationSorterReport[] {
  const rowsBySorter = new Map<string, FoilLightingCalibrationRow[]>();
  for (const row of rows) {
    const deviceName = row.deviceName ?? FOIL_LIGHTING_CALIBRATION_UNNAMED_SORTER;
    rowsBySorter.set(deviceName, [...(rowsBySorter.get(deviceName) ?? []), row]);
  }
  return [...rowsBySorter].map(([deviceName, sorterRows]) => {
    const foilScores = sorterRows.filter((row) => knownFinishOf(row) === "foil").map((row) => row.foilScore);
    const plainScores = sorterRows.filter((row) => knownFinishOf(row) === "plain").map((row) => row.foilScore);
    const hasEnoughLabels =
      foilScores.length >= FOIL_LIGHTING_CALIBRATION_MIN_LABELS_PER_FINISH &&
      plainScores.length >= FOIL_LIGHTING_CALIBRATION_MIN_LABELS_PER_FINISH;
    const sortedFoilScores = [...foilScores].sort((first, second) => first - second);
    return {
      deviceName,
      foils: spreadOf(foilScores),
      plainCards: spreadOf(plainScores),
      unlabelled: sorterRows.filter((row) => knownFinishOf(row) === null).length,
      foilsMissedByCurrentThreshold: foilScores.filter((score) => score < FOIL_LIGHTING_FOIL_THRESHOLD).length,
      plainCardsMarkedFoilByCurrentThreshold: plainScores.filter((score) => score >= FOIL_LIGHTING_FOIL_THRESHOLD).length,
      suggestedFoilThreshold: hasEnoughLabels
        ? roundedUp(Math.max(...plainScores) * FOIL_LIGHTING_CALIBRATION_THRESHOLD_MARGIN)
        : null,
      suggestedPlainThreshold: hasEnoughLabels
        ? percentile(sortedFoilScores, FOIL_LIGHTING_CALIBRATION_FOIL_LOW_PERCENTILE)
        : null,
    };
  });
}
