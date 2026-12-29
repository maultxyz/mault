import { FoilCalibrationWizard } from "@/features/calibration/components/foil-calibration-wizard";
import { foilCalibrationReadinessChecks } from "@/features/calibration/lib/foil-calibration-wizard";
import type {
  FoilCalibrationWizardProps,
  FoilLightingSettingsDraft,
} from "@/lib/interfaces/calibration";
import {
  FOIL_LIGHTING_CALIBRATION_MIN_CARDS_PER_FINISH,
  type FoilLightingCalibrationResult,
} from "@magic-vault/shared";
import { fireEvent, render, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";

vi.mock("react-i18next", () => ({
  useTranslation: () => ({
    t: (key: string) => key.split(".").slice(1).join("."),
  }),
}));

const enough = FOIL_LIGHTING_CALIBRATION_MIN_CARDS_PER_FINISH;

const ready = foilCalibrationReadinessChecks({
  canCapture: true,
  isCameraExposureLocked: true,
  isWhiteBalanceSteady: true,
  isSorterConnected: true,
  isFirmwareSupported: true,
  isSorterReady: true,
});

const recommendation: FoilLightingCalibrationResult = {
  settings: { litLedKeys: ["led1", "led5"], colorShiftThreshold: 0.02, cameraExposure: 625 },
  evaluation: {
    foilCardCount: enough,
    nonFoilCardCount: enough,
    missedFoilCount: 0,
    falseFoilCount: 0,
    lowestFoilColorShift: 0.05,
    highestNonFoilColorShift: 0.01,
  },
} as FoilLightingCalibrationResult;

const draft = (overrides: Partial<FoilLightingSettingsDraft> = {}): FoilLightingSettingsDraft => ({
  isEnabled: true,
  gameKey: null,
  setGameKey: vi.fn(),
  gameKeysWithOwnSettings: [],
  settings: null,
  settingsInUse: null,
  isDirty: false,
  isSaving: false,
  setSettings: vi.fn(),
  commit: vi.fn(),
  discard: vi.fn(),
  ...overrides,
});

const renderWizard = (overrides: Partial<FoilCalibrationWizardProps> = {}) => {
  const props: FoilCalibrationWizardProps = {
    readiness: ready,
    counts: { foil: 0, nonFoil: 0, skipped: 0 },
    runningFinish: null,
    isStopRequested: false,
    canRun: true,
    statusText: null,
    failedStatus: null,
    recommendation: null,
    hasSharedCameraExposure: true,
    draft: draft(),
    onRun: vi.fn(),
    onStop: vi.fn(),
    onShowDetails: vi.fn(),
    ...overrides,
  };
  render(<FoilCalibrationWizard {...props} />);
  return props;
};

it("opens on the checklist and blocks Next while the sorter is missing", () => {
  renderWizard({
    readiness: foilCalibrationReadinessChecks({
      canCapture: true,
      isCameraExposureLocked: true,
      isWhiteBalanceSteady: true,
      isSorterConnected: false,
      isFirmwareSupported: false,
      isSorterReady: false,
    }),
  });
  expect(screen.getByRole("heading", { name: "wizard.headings.prepare" })).toBeTruthy();
  expect(screen.getByRole("button", { name: "wizard.next" }).hasAttribute("disabled")).toBe(true);
});

it("starts on the foil stack when everything is ready and runs it", () => {
  const props = renderWizard();
  expect(screen.getByRole("heading", { name: "wizard.headings.foil" })).toBeTruthy();
  expect(screen.getByRole("button", { name: "wizard.next" }).hasAttribute("disabled")).toBe(true);
  fireEvent.click(screen.getByRole("button", { name: "wizard.stack.run" }));
  expect(props.onRun).toHaveBeenCalledWith("foil");
});

it("moves to the non-foil stack once the foil stack has enough cards", () => {
  const props = renderWizard({ counts: { foil: enough, nonFoil: 0, skipped: 0 } });
  expect(screen.getByRole("heading", { name: "wizard.headings.nonFoil" })).toBeTruthy();
  fireEvent.click(screen.getByRole("button", { name: "wizard.stack.run" }));
  expect(props.onRun).toHaveBeenCalledWith("nonFoil");
  fireEvent.click(screen.getByRole("button", { name: "wizard.back" }));
  expect(document.activeElement).toBe(
    screen.getByRole("heading", { name: "wizard.headings.foil" }),
  );
});

it("applies the recommendation to the draft on the results step", () => {
  const settingsDraft = draft();
  renderWizard({
    counts: { foil: enough, nonFoil: enough, skipped: 0 },
    recommendation,
    draft: settingsDraft,
  });
  fireEvent.click(screen.getByRole("button", { name: "wizard.review.apply" }));
  expect(settingsDraft.setSettings).toHaveBeenCalledWith(recommendation.settings);
});

it("keeps Back disabled while a stack is running", () => {
  renderWizard({
    counts: { foil: 1, nonFoil: 0, skipped: 0 },
    runningFinish: "foil",
  });
  expect(screen.getByRole("button", { name: "wizard.back" }).hasAttribute("disabled")).toBe(true);
  expect(screen.getByRole("button", { name: "stop" })).toBeTruthy();
});
