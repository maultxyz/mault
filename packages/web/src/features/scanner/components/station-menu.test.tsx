import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import type { ComponentProps, ReactNode } from "react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { IDLE_PI_SCAN_SESSION } from "@/lib/constants/scanner";
import { StationMenu } from "./station-menu";

const mocks = vi.hoisted(() => ({
  piHost: true,
  state: { phase: "running", stopping: false },
  stop: vi.fn(),
  disconnect: vi.fn(),
  settle: vi.fn(),
}));
vi.mock("@/hooks/use-pi-host", () => ({
  usePiHost: () => mocks.piHost,
  usePiHostState: () => ({ piHost: mocks.piHost, piSorter: false }),
}));
vi.mock("@/features/feature-flags/api/use-feature-flag", () => ({ useFeatureFlag: () => false }));
vi.mock("../api/use-device-auto-connect", () => ({
  useDeviceAutoConnect: () => ({ device: null, autoConnect: false, isSaving: false, setAutoConnect: vi.fn() }),
}));
vi.mock("../api/use-stations", () => ({
  useStations: () => ({
    stations: [{ id: "host", deviceGuid: "device" }],
    activeStationId: "host",
    connectedStationIds: new Set(["host"]),
    stationIdsNeedingAttention: [],
    stationAttention: new Map(),
    disconnectStation: mocks.disconnect,
  }),
}));
vi.mock("../api/use-next-sorter-needing-attention", () => ({
  useNextSorterNeedingAttention: () => ({}),
}));
vi.mock("../api/use-sorter-selection", () => ({
  useSorterSelection: () => ({ runningKeys: new Set(["device"]) }),
}));
vi.mock("../api/use-station-attention-label", () => ({ useStationAttentionLabel: () => () => "attention" }));
vi.mock("../api/use-station-name", () => ({ useStationName: () => "USB Sorter" }));
vi.mock("../lib/pi-scan-store", () => ({
  getPiScanState: () => mocks.state,
  subscribePiScan: () => () => {},
}));
vi.mock("../api/pi-scan-session", () => ({
  piScanHoldsPort: (state: { phase: string }) => ["running", "paused"].includes(state.phase),
  stopPiScanSession: mocks.stop,
}));
vi.mock("../lib/pi-scan-session-result", () => ({ settlePiScanSessionRequest: mocks.settle }));
vi.mock("./connect-sorter-menu-options", () => ({ ConnectSorterMenuOptions: () => null }));
vi.mock("react-i18next", () => ({ useTranslation: () => ({ t: (key: string) => key }) }));
vi.mock("react-router-dom", () => ({ useNavigate: () => vi.fn() }));
vi.mock("@/components/ui/dropdown-menu", () => {
  const Container = ({ children }: { children: ReactNode }) => <div>{children}</div>;
  return {
    DropdownMenu: Container,
    DropdownMenuContent: Container,
    DropdownMenuGroup: Container,
    DropdownMenuLabel: Container,
    DropdownMenuSeparator: () => null,
    DropdownMenuTrigger: ({ render: element }: { render: ReactNode }) => element,
    DropdownMenuItem: ({ children, onClick, disabled }: ComponentProps<"button">) =>
      <button onClick={onClick} disabled={disabled}>{children}</button>,
  };
});

beforeEach(() => {
  vi.clearAllMocks();
  mocks.piHost = true;
  mocks.state = { ...IDLE_PI_SCAN_SESSION, phase: "running" };
  mocks.stop.mockResolvedValue({ success: true });
});
afterEach(cleanup);

it.each(["running", "paused"])("offers host Stop during a %s scan instead of browser disconnect", (phase) => {
  mocks.state = { ...mocks.state, phase };
  render(<StationMenu />);
  expect(screen.queryByText("stations.noneConnected")).toBeNull();
  expect(screen.queryByText("stations.disconnect")).toBeNull();
  fireEvent.click(screen.getByRole("button", { name: "piScan.stop" }));
  expect(mocks.stop).toHaveBeenCalledOnce();
  expect(mocks.settle).toHaveBeenCalledOnce();
  expect(mocks.disconnect).not.toHaveBeenCalled();
});

it("disables Stop while the host is stopping", () => {
  mocks.state = { ...mocks.state, stopping: true };
  render(<StationMenu />);
  expect(screen.getByRole("button", { name: "piScan.stop" })).toBeDisabled();
});

it.each([true, false])("retains browser disconnect for a direct connection with piHost=%s", (piHost) => {
  mocks.piHost = piHost;
  mocks.state = { ...mocks.state, phase: "stopped" };
  render(<StationMenu />);
  fireEvent.click(screen.getByRole("button", { name: "stations.disconnect" }));
  expect(mocks.disconnect).toHaveBeenCalledExactlyOnceWith("host");
  expect(mocks.stop).not.toHaveBeenCalled();
});
