import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import type { StationOverviewCardProps } from "@/lib/interfaces/stations";
import { StationOverviewTile } from "./station-overview-tile";

const mocks = vi.hoisted(() => ({
  piHost: true,
  running: true,
  canResume: false,
  pause: vi.fn(),
  resume: vi.fn(),
  browserPause: vi.fn(),
  browserResume: vi.fn(),
  state: { cardsScanned: 42 },
  card: vi.fn(),
}));
vi.mock("@/hooks/use-pi-host", () => ({ usePiHost: () => mocks.piHost }));
vi.mock("../api/use-stations", () => ({
  useStation: () => ({ station: { id: "host", deviceGuid: "device" }, index: 0 }),
  useStations: () => ({ stations: [{ id: "host" }], setActiveStation: vi.fn() }),
}));
vi.mock("../api/use-sorter-selection", () => ({
  useSorterSelection: () => ({
    selectedKeys: new Set(), toggleSelected: vi.fn(), isSelecting: false,
    runningKeys: new Set(mocks.running ? ["device"] : []),
    resumableKeys: new Set(mocks.canResume ? ["device"] : []),
    pauseSorters: mocks.pause, resumeSorters: mocks.resume,
  }),
}));
vi.mock("../api/use-scanned-cards", () => ({
  useScannedCards: () => ({
    isTimerActive: false, sessionScanCount: 0, attention: null,
    pause: mocks.browserPause, resume: mocks.browserResume,
  }),
  useScanElapsedMs: () => 0,
}));
vi.mock("../api/use-serial", () => ({ useSerial: () => ({ isReady: true }) }));
vi.mock("../api/use-sorters-page", () => ({
  useIsSortersPageEnabled: () => false,
  useSorterAttentionHelp: () => () => undefined,
}));
vi.mock("@/features/machines/api/use-station-machine-status", () => ({
  useStationMachineStatus: () => ({ presetName: null, binFill: null }),
}));
vi.mock("../api/use-camera", () => ({
  useCameraPreviewStream: () => null,
  useCameraContext: () => ({ cameraSource: "pi" }),
}));
vi.mock("../api/use-collection-card-count", () => ({ useCollectionCardCount: () => 42 }));
vi.mock("../api/use-station-name", () => ({ useStationName: () => "USB Sorter" }));
vi.mock("../api/use-station-attention-label", () => ({ useStationAttentionLabel: () => () => "attention" }));
vi.mock("../lib/pi-scan-store", () => ({ getPiScanState: () => mocks.state, subscribePiScan: () => () => {} }));
vi.mock("@/features/calibration/api/use-device", () => ({ useDevice: () => undefined }));
vi.mock("@/features/collections/api/use-collections", () => ({ useCollections: () => ({ activeCollection: { guid: "collection" } }) }));
vi.mock("@/features/calibration/components/rename-device-button", () => ({ RenameDeviceButton: () => null }));
vi.mock("./bin-level-grid", () => ({ BinLevelGrid: () => null }));
vi.mock("./station-overview-card", () => ({
  StationOverviewCard: (props: StationOverviewCardProps) => {
    mocks.card(props);
    return <div>{props.action}</div>;
  },
}));
vi.mock("react-i18next", () => ({ useTranslation: () => ({ t: (key: string) => key }) }));
vi.mock("react-router-dom", () => ({ useNavigate: () => vi.fn() }));

beforeEach(() => {
  vi.clearAllMocks();
  mocks.piHost = true;
  mocks.running = true;
  mocks.canResume = false;
});
afterEach(cleanup);

it("shows host scan activity and count and pauses through host controls", () => {
  render(<StationOverviewTile />);
  expect(mocks.card).toHaveBeenLastCalledWith(expect.objectContaining({ status: "sorting", sessionScanCount: 42 }));
  fireEvent.click(screen.getByRole("button", { name: "stations.overview.pause" }));
  expect(mocks.pause).toHaveBeenCalledExactlyOnceWith(["device"]);
  expect(mocks.browserPause).not.toHaveBeenCalled();
});

it("resumes a paused host without requiring a browser serial connection", () => {
  mocks.running = false;
  mocks.canResume = true;
  render(<StationOverviewTile />);
  expect(mocks.card).toHaveBeenLastCalledWith(expect.objectContaining({ status: "paused" }));
  fireEvent.click(screen.getByRole("button", { name: "stations.attention.fixes.resume" }));
  expect(mocks.resume).toHaveBeenCalledExactlyOnceWith(["device"]);
  expect(mocks.browserResume).not.toHaveBeenCalled();
});

it("preserves the browser's own scan count and controls outside Pi hosting", () => {
  mocks.piHost = false;
  render(<StationOverviewTile />);
  expect(mocks.card).toHaveBeenLastCalledWith(expect.objectContaining({ status: "paused", sessionScanCount: 0 }));
  fireEvent.click(screen.getByRole("button", { name: "stations.overview.start" }));
  expect(mocks.browserResume).toHaveBeenCalledOnce();
  expect(mocks.resume).not.toHaveBeenCalled();
});
