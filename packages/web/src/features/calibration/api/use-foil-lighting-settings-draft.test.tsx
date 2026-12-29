import { useFoilLightingSettingsDraft } from "@/features/calibration/api/use-foil-lighting-settings-draft";
import { saveDevice } from "@/features/calibration/api/devices";
import type { FoilLightingDetectionSettings } from "@magic-vault/shared";
import { act, renderHook } from "@testing-library/react";
import { beforeEach, expect, it, vi } from "vitest";

const settingsAt = (colorShiftThreshold: number): FoilLightingDetectionSettings => ({
  litLedKeys: ["led1", "led5"],
  colorShiftThreshold,
});
const GENERIC = settingsAt(0.02);
const OWN = settingsAt(0.01);
const state = vi.hoisted(() => ({ device: {} as object }));

vi.mock("@/features/calibration/api/use-device", () => ({ useDevice: () => state.device }));
vi.mock("@/features/calibration/api/devices", () => ({
  saveDevice: vi.fn(async () => ({ success: true })),
  writeDeviceToCache: vi.fn(),
}));
vi.mock("@/features/companies/api/use-organization", () => ({
  useOrg: () => ({ activeOrg: { id: "org" } }),
}));
vi.mock("@/features/feature-flags/api/use-feature-flag", () => ({ useFeatureFlag: () => true }));
vi.mock("@tanstack/react-query", () => ({ useQueryClient: () => ({}) }));

beforeEach(() => {
  vi.mocked(saveDevice).mockClear();
  state.device = { guid: "sorter", foilLightingSettings: GENERIC, foilLightingSettingsByGameKey: {} };
});

it("falls back to the generic settings and saves a game's own beside them", async () => {
  const { result } = renderHook(() => useFoilLightingSettingsDraft());
  act(() => result.current.setGameKey("pokemon"));
  expect(result.current.settings).toBeNull();
  expect(result.current.settingsInUse).toEqual(GENERIC);

  act(() => result.current.setSettings(OWN));
  expect(result.current.settings).toEqual(OWN);
  expect(result.current.isDirty).toBe(true);
  act(() => result.current.setGameKey(null));
  expect(result.current.settings).toEqual(GENERIC);

  await act(() => result.current.commit());
  expect(saveDevice).toHaveBeenCalledWith("sorter", {
    foilLightingSettings: GENERIC,
    foilLightingSettingsByGameKey: { pokemon: OWN },
  });
  expect(result.current.isDirty).toBe(false);
});

it("returns a game to the generic settings, and Discard brings its own back", () => {
  state.device = { ...state.device, foilLightingSettingsByGameKey: { pokemon: OWN } };
  const { result } = renderHook(() => useFoilLightingSettingsDraft());
  act(() => result.current.setGameKey("pokemon"));
  act(() => result.current.setSettings(null));
  expect(result.current.settingsInUse).toEqual(GENERIC);
  expect(result.current.isDirty).toBe(true);
  act(() => result.current.discard());
  expect(result.current.settings).toEqual(OWN);
  expect(result.current.isDirty).toBe(false);
});
