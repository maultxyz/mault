import { cleanup, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import type { FoilLightingDetectionSettings } from "@magic-vault/shared";
import { useFoilLightingCheck } from "./use-foil-lighting-check";

const CALIBRATED_SETTINGS: FoilLightingDetectionSettings = {
  litLedKeys: ["led1", "led5", "led6"],
  colorShiftThreshold: 0.02,
};

const state = vi.hoisted(() => ({
  isFlagOn: true,
  isMobile: false,
  isSettingOn: true,
  foilLightingSettings: null as object | null,
  foilLightingSettingsByGameKey: {} as Record<string, object>,
}));
vi.mock("@tanstack/react-query", () => ({ useQuery: () => ({ data: { foilLightingCheckEnabled: state.isSettingOn } }) }));
vi.mock("@/features/companies/api/org-settings", () => ({ orgSettingsQueryOptions: vi.fn() }));
vi.mock("@/features/companies/api/use-organization", () => ({ useOrg: () => ({ activeOrg: { id: "org" } }) }));
vi.mock("@/features/collections/api/use-collections", () => ({ useCollections: () => ({ activeCollection: { game: { key: "pokemon" } } }) }));
vi.mock("@/features/calibration/api/use-device", () => ({ useDevice: () => ({
  foilLightingSettings: state.foilLightingSettings,
  foilLightingSettingsByGameKey: state.foilLightingSettingsByGameKey,
}) }));
vi.mock("@/features/feature-flags/api/use-feature-flag", () => ({ useFeatureFlag: () => state.isFlagOn }));
vi.mock("@/features/scanner/api/use-camera", () => ({ useCameraContext: () => ({ imageControlValues: { exposure: 625 }, stream: null }) }));
vi.mock("@/features/scanner/api/use-scanned-cards", () => ({ useScannedCards: () => ({ forceFoilType: null }) }));
vi.mock("@/features/scanner/api/use-serial", () => ({ useSerial: () => ({ isReady: true, firmwareVersion: "2.15.0" }) }));
vi.mock("@/features/scanner/api/use-sorter-led-control", () => ({ useSorterLedControl: () => ({ isOn: false }) }));
vi.mock("@/hooks/use-is-mobile", () => ({ useIsMobile: () => state.isMobile }));

beforeEach(() => {
  Object.assign(state, {
    isFlagOn: true,
    isMobile: false,
    isSettingOn: true,
    foilLightingSettings: CALIBRATED_SETTINGS,
    foilLightingSettingsByGameKey: {},
  });
});
afterEach(cleanup);

it("runs on a calibrated sorter while the LED foil setting is on", () => {
  expect(renderHook(() => useFoilLightingCheck()).result.current).toBeDefined();
});

it("runs without generic settings when the collection's game has its own", () => {
  Object.assign(state, {
    foilLightingSettings: null,
    foilLightingSettingsByGameKey: { pokemon: CALIBRATED_SETTINGS },
  });
  expect(renderHook(() => useFoilLightingCheck()).result.current).toBeDefined();
});

it.each([
  ["the setting is off", { isSettingOn: false }],
  ["the sorter isn't calibrated", { foilLightingSettings: null }],
  ["only another game is calibrated", {
    foilLightingSettings: null,
    foilLightingSettingsByGameKey: { mtg: CALIBRATED_SETTINGS },
  }],
  ["the flag is off", { isFlagOn: false }],
  ["the page is mobile web", { isMobile: true }],
])("doesn't run when %s", (_reason, change) => {
  Object.assign(state, change);
  expect(renderHook(() => useFoilLightingCheck()).result.current).toBeUndefined();
});
