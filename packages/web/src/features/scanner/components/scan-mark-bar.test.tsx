import { ScanMarkBar } from "@/features/scanner/components/scan-mark-bar";
import type { SessionScanEntry } from "@/lib/interfaces/scanner";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  mark: vi.fn(),
  scans: [] as unknown[],
  isConnected: false,
  isEnabled: true,
}));

vi.mock("react-i18next", () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}));
vi.mock("@/hooks/use-is-mobile", () => ({ useIsMobile: () => false }));
vi.mock("@/hooks/use-price-source", () => ({
  usePriceSource: () => ({
    priceOf: () => 2,
    format: (value: number) => `$${value}`,
  }),
}));
vi.mock("@/features/cards/api/use-foil-options", () => ({
  useFoilOptions: () => ["Foil"],
}));
vi.mock("@/features/collections/api/use-collections", () => ({
  useCollections: () => ({ activeCollection: { guid: "collection" } }),
}));
vi.mock("@/features/feature-flags/api/use-feature-flag", () => ({
  useFeatureFlag: () => mocks.isEnabled,
}));
vi.mock("@/features/scanner/api/use-scanned-cards", () => ({
  useScannedCards: () => ({ markScannedCard: mocks.mark }),
}));
vi.mock("@/features/scanner/api/use-serial", () => ({
  useSerial: () => ({ isConnected: mocks.isConnected }),
}));
vi.mock("@/features/scanner/api/use-session-scans", () => ({
  useSessionScans: () => mocks.scans,
}));

const scan = (patch: object = {}) =>
  ({
    scanId: "latest",
    scannedAt: 1,
    collectionGuid: "collection",
    card: { id: "bolt", name: "Bolt", set: "lea", collectorNumber: "161" },
    lowConfidence: false,
    condition: "NM",
    alternatives: [],
    saveState: "saved",
    ...patch,
  }) as unknown as SessionScanEntry;

beforeEach(() => {
  vi.clearAllMocks();
  mocks.isConnected = false;
  mocks.isEnabled = true;
  mocks.scans = [scan(), scan({ scanId: "older" })];
});
afterEach(cleanup);

it("marks only the last scanned card from the keyboard and the buttons", () => {
  render(<ScanMarkBar />);
  fireEvent.keyDown(document.body, { key: "2" });
  fireEvent.keyDown(document.body, { key: "f" });
  fireEvent.click(screen.getByRole("button", { name: "DMG: condition.names.DMG" }));
  expect(mocks.mark.mock.calls).toEqual([
    ["latest", { condition: "LP" }],
    ["latest", { foilType: "Foil" }],
    ["latest", { condition: "DMG" }],
  ]);
});

it.each([
  [
    "the last scan had no match",
    () => {
      mocks.scans = [scan({ card: null }), scan({ scanId: "older" })];
    },
  ],
  [
    "a sorter is connected",
    () => {
      mocks.isConnected = true;
    },
  ],
  [
    "the flag is off",
    () => {
      mocks.isEnabled = false;
    },
  ],
])("never marks a card when %s", (_, arrange) => {
  arrange();
  render(<ScanMarkBar />);
  fireEvent.keyDown(document.body, { key: "2" });
  expect(mocks.mark).not.toHaveBeenCalled();
  expect(screen.queryByRole("region")).toBeNull();
});
