import { cleanup, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { FOIL_GLINT_DEFAULT_DETECTION_SETTINGS } from "@magic-vault/shared";
import { useFoilGlintCheck } from "./use-foil-glint-check";

const state = vi.hoisted(() => ({
  isFlagOn: true,
  isMobile: false,
  isSettingOn: true,
  foilLightingSettings: null as object | null,
}));
vi.mock("@tanstack/react-query", () => ({ useQuery: () => ({ data: { foilGlintCheckEnabled: state.isSettingOn } }) }));
vi.mock("@/features/companies/api/org-settings", () => ({ orgSettingsQueryOptions: vi.fn() }));
vi.mock("@/features/companies/api/use-organization", () => ({ useOrg: () => ({ activeOrg: { id: "org" } }) }));
vi.mock("@/features/collections/api/use-collections", () => ({ useCollections: () => ({ activeCollection: { game: { key: "pokemon" } } }) }));
vi.mock("@/features/calibration/api/use-device", () => ({ useDevice: () => ({ foilLightingSettings: state.foilLightingSettings }) }));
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
    foilLightingSettings: FOIL_GLINT_DEFAULT_DETECTION_SETTINGS,
  });
});
afterEach(cleanup);

it("runs on a calibrated sorter while the glint setting is on", () => {
  expect(renderHook(() => useFoilGlintCheck()).result.current).toBeDefined();
});

it.each([
  ["the setting is off", { isSettingOn: false }],
  ["the sorter isn't calibrated", { foilLightingSettings: null }],
  ["the flag is off", { isFlagOn: false }],
  ["the page is mobile web", { isMobile: true }],
])("doesn't run when %s", (_reason, change) => {
  Object.assign(state, change);
  expect(renderHook(() => useFoilGlintCheck()).result.current).toBeUndefined();
});
