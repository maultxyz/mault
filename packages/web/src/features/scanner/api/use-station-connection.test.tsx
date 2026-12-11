import { act, cleanup, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { IDLE_PI_SCAN_SESSION } from "@/lib/constants/scanner";
import { applyPiScanState, resetPiScanScope } from "../lib/pi-scan-store";
import { useStationConnection } from "./use-station-connection";
import { switchPiScanTarget } from "../lib/pi-scan-store";

const mocks = vi.hoisted(() => ({
  piHost: true,
  stationId: "host",
  connected: vi.fn(),
  stations: [{ id: "host" }, { id: "standby" }],
}));
vi.mock("@/hooks/use-pi-host", () => ({ usePiHost: () => mocks.piHost }));
vi.mock("@/lib/pi-host", () => ({ loadPiHost: async () => false }));
vi.mock("./use-stations", () => ({
  useStation: () => ({ station: { id: mocks.stationId } }),
  useStations: () => ({ stations: mocks.stations, setStationConnected: mocks.connected }),
}));
vi.mock("./pi-scan-session", () => ({
  piScanHoldsPort: (state: { phase: string }) => ["running", "paused"].includes(state.phase),
}));

beforeEach(() => {
  mocks.piHost = true;
  mocks.stationId = "host";
  switchPiScanTarget(null);
  resetPiScanScope(null);
  vi.clearAllMocks();
});
afterEach(() => {
  cleanup();
  resetPiScanScope(null);
});

it("keeps a USB station connected through host handoff, pause and resume", () => {
  const { rerender } = renderHook(({ connected }) => useStationConnection(connected), {
    initialProps: { connected: true },
  });
  act(() => applyPiScanState({ ...IDLE_PI_SCAN_SESSION, phase: "running" }));
  rerender({ connected: false });
  act(() => applyPiScanState({ ...IDLE_PI_SCAN_SESSION, phase: "paused", message: "Jam detected" }));
  act(() => applyPiScanState({ ...IDLE_PI_SCAN_SESSION, phase: "running" }));
  expect(mocks.connected.mock.calls).toEqual([["host", true]]);
  act(() => applyPiScanState({ ...IDLE_PI_SCAN_SESSION, phase: "stopped" }));
  expect(mocks.connected).toHaveBeenLastCalledWith("host", false);
});

it("recognizes a host scan when a browser reconnects during a pause", () => {
  applyPiScanState({ ...IDLE_PI_SCAN_SESSION, phase: "paused" });
  const first = renderHook(() => useStationConnection(false));
  expect(mocks.connected).toHaveBeenLastCalledWith("host", true);
  first.unmount();
  mocks.connected.mockClear();
  renderHook(() => useStationConnection(false));
  expect(mocks.connected).toHaveBeenLastCalledWith("host", true);
});

it("does not mark a standby station or an ordinary browser connected from host state", () => {
  applyPiScanState({ ...IDLE_PI_SCAN_SESSION, phase: "running" });
  mocks.stationId = "standby";
  const first = renderHook(() => useStationConnection(false));
  expect(mocks.connected).toHaveBeenLastCalledWith("standby", false);
  first.unmount();
  mocks.stationId = "host";
  mocks.piHost = false;
  renderHook(() => useStationConnection(false));
  expect(mocks.connected).toHaveBeenLastCalledWith("host", false);
});

it("clears host connectivity on organization reset and retains a direct GPIO connection", () => {
  resetPiScanScope("org-a");
  applyPiScanState({ ...IDLE_PI_SCAN_SESSION, phase: "running" });
  const { rerender } = renderHook(({ connected }) => useStationConnection(connected), {
    initialProps: { connected: false },
  });
  act(() => resetPiScanScope("org-b"));
  expect(mocks.connected).toHaveBeenLastCalledWith("host", false);
  rerender({ connected: true });
  act(() => applyPiScanState({ ...IDLE_PI_SCAN_SESSION, phase: "error" }));
  expect(mocks.connected).toHaveBeenLastCalledWith("host", true);
});

it.each(["idle", "stopped", "error"] as const)("does not claim USB connectivity after the host enters %s", (phase) => {
  applyPiScanState({ ...IDLE_PI_SCAN_SESSION, phase });
  renderHook(() => useStationConnection(false));
  expect(mocks.connected).toHaveBeenLastCalledWith("host", false);
});

it("does not treat a linked Pi's active scan as a local browser connection", () => {
  mocks.piHost = false;
  switchPiScanTarget("linked-pi");
  applyPiScanState({ ...IDLE_PI_SCAN_SESSION, phase: "running" });
  renderHook(() => useStationConnection(false));
  expect(mocks.connected).toHaveBeenLastCalledWith("host", false);
  switchPiScanTarget(null);
});
