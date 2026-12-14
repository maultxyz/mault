import assert from "node:assert/strict";
import { test } from "node:test";
import { FOIL_LIGHTING_FOIL_THRESHOLD } from "@magic-vault/shared";
import { FOIL_LIGHTING_CALIBRATION_MIN_LABELS_PER_FINISH } from "../src/lib/constants/foil-lighting-calibration";
import { foilLightingCalibrationReport, knownFinishOf } from "../src/lib/foil-lighting-calibration";
import type { FoilLightingCalibrationRow } from "../src/lib/interfaces/foil-lighting-calibration";

const row = (overrides: Partial<FoilLightingCalibrationRow>): FoilLightingCalibrationRow => ({
  deviceName: "Sorter",
  printedFoilMarker: null,
  isReviewedOrCorrected: false,
  isFoil: false,
  foilScore: 0.02,
  ...overrides,
});

test("a printed star or dot labels a scan, then a reviewed or corrected finish, never an unchecked save", () => {
  assert.equal(knownFinishOf(row({ printedFoilMarker: "star" })), "foil");
  assert.equal(knownFinishOf(row({ printedFoilMarker: "dot", isReviewedOrCorrected: true, isFoil: true })), "plain");
  assert.equal(knownFinishOf(row({ isReviewedOrCorrected: true, isFoil: true })), "foil");
  assert.equal(knownFinishOf(row({ isFoil: true })), null);
});

test("each sorter gets its own report and thresholds only once it has enough labels", () => {
  const labels = FOIL_LIGHTING_CALIBRATION_MIN_LABELS_PER_FINISH;
  const rows = [
    ...Array.from({ length: labels }, (_, index) => row({ printedFoilMarker: "star", foilScore: 0.05 + index / 1000 })),
    ...Array.from({ length: labels }, (_, index) => row({ printedFoilMarker: "dot", foilScore: 0.01 + index / 2000 })),
    row({ printedFoilMarker: "dot", foilScore: FOIL_LIGHTING_FOIL_THRESHOLD + 0.01 }),
    row({ deviceName: "Other sorter", printedFoilMarker: "star", foilScore: 0.06 }),
    row({ foilScore: 0.03 }),
  ];
  const [sorter, other] = foilLightingCalibrationReport(rows);
  assert.equal(sorter.deviceName, "Sorter");
  assert.equal(sorter.foils.count, labels);
  assert.equal(sorter.plainCards.count, labels + 1);
  assert.equal(sorter.unlabelled, 1);
  assert.equal(sorter.plainCardsMarkedFoilByCurrentThreshold, 1);
  assert.equal(sorter.foilsMissedByCurrentThreshold, 0);
  assert.ok(sorter.suggestedFoilThreshold! > FOIL_LIGHTING_FOIL_THRESHOLD + 0.01);
  assert.ok(sorter.suggestedPlainThreshold! >= 0.05);
  assert.equal(other.suggestedFoilThreshold, null);
});
