import { describe, expect, it } from "vitest";
import {
  firstIncompleteFoilCalibrationStep,
  foilCalibrationReadinessChecks,
} from "@/features/calibration/lib/foil-calibration-wizard";
import { FOIL_LIGHTING_CALIBRATION_MIN_CARDS_PER_FINISH } from "@magic-vault/shared";

const everythingReady = {
  canCapture: true,
  isCameraExposureLocked: true,
  isWhiteBalanceSteady: true,
  isSorterConnected: true,
  isFirmwareSupported: true,
  isSorterReady: true,
};

const enough = FOIL_LIGHTING_CALIBRATION_MIN_CARDS_PER_FINISH;

describe("foilCalibrationReadinessChecks", () => {
  it("marks every check met when camera and sorter are ready", () => {
    expect(
      foilCalibrationReadinessChecks(everythingReady).every((check) => check.isMet),
    ).toBe(true);
  });

  it("fails the sorter checks that depend on a connection when no sorter is connected", () => {
    const checks = foilCalibrationReadinessChecks({
      ...everythingReady,
      isSorterConnected: false,
    });
    expect(checks.filter((check) => !check.isMet).map((check) => check.key)).toEqual([
      "sorterConnected",
      "firmware",
      "sorterReady",
    ]);
  });

  it("fails the exposure check while there is no camera", () => {
    const checks = foilCalibrationReadinessChecks({
      ...everythingReady,
      canCapture: false,
    });
    expect(checks.filter((check) => !check.isMet).map((check) => check.key)).toEqual([
      "camera",
      "exposureLocked",
      "whiteBalanceLocked",
    ]);
  });
});

it("asks for a locked white balance", () => {
  const checks = foilCalibrationReadinessChecks({
    ...everythingReady,
    isWhiteBalanceSteady: false,
  });
  expect(checks.filter((check) => !check.isMet).map((check) => check.key)).toEqual([
    "whiteBalanceLocked",
  ]);
});

describe("firstIncompleteFoilCalibrationStep", () => {
  const ready = foilCalibrationReadinessChecks(everythingReady);

  it("starts on the checklist while anything is missing", () => {
    const notReady = foilCalibrationReadinessChecks({
      ...everythingReady,
      isCameraExposureLocked: false,
    });
    expect(
      firstIncompleteFoilCalibrationStep(notReady, { foil: enough, nonFoil: enough, skipped: 0 }),
    ).toBe("prepare");
  });

  it("goes to the first stack that has too few cards", () => {
    expect(firstIncompleteFoilCalibrationStep(ready, { foil: 0, nonFoil: 0, skipped: 0 })).toBe(
      "foil",
    );
    expect(
      firstIncompleteFoilCalibrationStep(ready, { foil: enough, nonFoil: enough - 1, skipped: 0 }),
    ).toBe("nonFoil");
  });

  it("opens the results once both stacks have enough cards", () => {
    expect(
      firstIncompleteFoilCalibrationStep(ready, { foil: enough, nonFoil: enough, skipped: 0 }),
    ).toBe("review");
  });
});
