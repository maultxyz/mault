import { cleanup, render, renderHook, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { FirmwarePanel } from "./firmware-panel";
import { useFirmwareVersionAlert } from "@/hooks/alerts/use-firmware-version-alert";
import calibration from "@/locales/en/calibration.json";
import scanner from "@/locales/en/scanner.json";

const mocks = vi.hoisted(() => ({
  piSorter: true,
  latest: "pi-0.3.0",
  serial: {
    isConnected: true,
    firmwareVersion: "pi-0.3.0",
    board: "raspberry_pi",
    transport: "pi-sorter",
    isFlashing: false,
    connect: vi.fn(),
  },
  flags: { sorterHealthDetails: false, sorterWifiUpdates: false } as Record<string, boolean>,
  statusDetails: {
    diagnostics: null as unknown,
    wifiUpdate: null as unknown,
    startWifiUpdate: vi.fn(async () => ({ ok: true })),
  },
  toastError: vi.fn(),
}));

vi.mock("@/hooks/use-pi-host", () => ({ usePiHostState: () => ({ piSorter: mocks.piSorter }) }));
vi.mock("@/hooks/use-latest-firmware-version", () => ({ useLatestFirmwareVersion: () => mocks.latest }));
vi.mock("@/features/scanner/api/use-serial", () => ({ useSerial: () => mocks.serial }));
vi.mock("@/features/feature-flags/api/use-feature-flag", () => ({ useFeatureFlag: (key: string) => mocks.flags[key] === true }));
vi.mock("@/features/scanner/api/use-sorter-status-details", () => ({ useSorterStatusDetails: () => mocks.statusDetails }));
vi.mock("@/features/scanner/api/use-station-toast", () => ({ useStationToast: () => ({ error: mocks.toastError }) }));
vi.mock("@/features/scanner/api/use-new-board-flash", () => ({ useNewBoardFlash: () => ({ isSupported: true }) }));
vi.mock("@/features/scanner/components/esp32-flash-dialog", () => ({ Esp32FlashDialog: () => <div data-testid="esp32-flash" /> }));
vi.mock("@/features/scanner/components/new-board-flash-dialog", () => ({ NewBoardFlashDialog: () => <div data-testid="new-board-flash" /> }));
vi.mock("react-i18next", () => ({
  useTranslation: (namespace: string) => ({
    t: (key: string, values: Record<string, unknown> = {}) => {
      const dictionary = namespace === "scanner" ? scanner : calibration;
      let text = key.split(".").reduce<unknown>((value, part) => (value as Record<string, unknown>)[part], dictionary) as string;
      for (const [name, value] of Object.entries(values)) text = text.replaceAll(`{{${name}}}`, String(value));
      return text;
    },
  }),
}));

beforeEach(() => {
  mocks.piSorter = true;
  mocks.latest = "pi-0.3.0";
  Object.assign(mocks.serial, { isConnected: true, firmwareVersion: "pi-0.3.0", board: "raspberry_pi", transport: "pi-sorter" });
  mocks.flags = { sorterHealthDetails: false, sorterWifiUpdates: false };
  mocks.statusDetails.diagnostics = null;
  mocks.statusDetails.wifiUpdate = null;
});
afterEach(cleanup);

it("shows installed and bundled GPIO firmware without board flashing", () => {
  render(<FirmwarePanel />);
  expect(screen.getAllByText("pi-0.3.0")).toHaveLength(2);
  expect(screen.getByText(calibration.firmware.bundled)).toBeInTheDocument();
  expect(screen.getByText(calibration.firmware.piDescription)).toBeInTheDocument();
  expect(screen.queryByRole("button")).not.toBeInTheDocument();
  expect(screen.queryByTestId("esp32-flash")).not.toBeInTheDocument();
  expect(screen.queryByTestId("new-board-flash")).not.toBeInTheDocument();
});

it("does not offer to flash a separate board while GPIO reconnects", () => {
  mocks.serial.isConnected = false;
  render(<FirmwarePanel />);
  expect(screen.getByText(calibration.firmware.notConnected)).toBeInTheDocument();
  expect(screen.queryByRole("button")).not.toBeInTheDocument();
});

it("keeps ESP32 firmware versions and flashing on USB-only hosts", () => {
  mocks.piSorter = false;
  mocks.latest = "2.14.0";
  Object.assign(mocks.serial, { firmwareVersion: "2.13.2", board: "esp32", transport: "serial" });
  render(<FirmwarePanel />);
  expect(screen.getByText("2.13.2")).toBeInTheDocument();
  expect(screen.getByText("2.14.0")).toBeInTheDocument();
  expect(screen.getByRole("button", { name: calibration.firmware.flashConnected })).toBeInTheDocument();
});

it("keeps flashing new boards outside GPIO mode", () => {
  mocks.piSorter = false;
  mocks.serial.isConnected = false;
  render(<FirmwarePanel />);
  expect(screen.getByRole("button", { name: calibration.firmware.flashBoard })).toBeInTheDocument();
});

it("guides an older GPIO controller toward restarting Mault instead of ESP32 downloads", () => {
  mocks.serial.firmwareVersion = "pi-0.2.0";
  const { result } = renderHook(useFirmwareVersionAlert);
  expect(result.current.alert).not.toBeNull();
  expect(result.current.alert?.actions).toBeUndefined();
  expect(result.current.portal).toBeNull();
  render(<>{result.current.alert?.message}</>);
  expect(screen.getByText(/Restart Mault on the Pi/)).toHaveTextContent("pi-0.3.0");
});

it("offers a Wi-Fi update to an outdated ESP32 on Wi-Fi once the flag is on", async () => {
  mocks.piSorter = false;
  mocks.latest = "2.19.0";
  Object.assign(mocks.serial, { firmwareVersion: "2.18.0", board: "esp32", transport: "cloud" });
  render(<FirmwarePanel />);
  expect(screen.queryByRole("button", { name: calibration.firmware.wifiUpdate.action })).not.toBeInTheDocument();
  expect(screen.getByText(calibration.firmware.cloudNote)).toBeInTheDocument();
  cleanup();
  mocks.flags.sorterWifiUpdates = true;
  render(<FirmwarePanel />);
  expect(screen.queryByText(calibration.firmware.cloudNote)).not.toBeInTheDocument();
  screen.getByRole("button", { name: calibration.firmware.wifiUpdate.action }).click();
  await vi.waitFor(() => expect(mocks.statusDetails.startWifiUpdate).toHaveBeenCalledWith("2.19.0"));
});

it("never offers a Wi-Fi update to firmware without it", () => {
  mocks.piSorter = false;
  mocks.latest = "2.18.0";
  mocks.flags.sorterWifiUpdates = true;
  Object.assign(mocks.serial, { firmwareVersion: "2.17.0", board: "esp32", transport: "cloud" });
  render(<FirmwarePanel />);
  expect(screen.queryByRole("button", { name: calibration.firmware.wifiUpdate.action })).not.toBeInTheDocument();
});

it("shows Wi-Fi update progress and sorter health warnings", () => {
  mocks.piSorter = false;
  mocks.flags.sorterHealthDetails = true;
  Object.assign(mocks.serial, { firmwareVersion: "2.18.0", board: "esp32", transport: "bluetooth" });
  mocks.statusDetails.wifiUpdate = { state: "downloading", progress: 42, error: null };
  mocks.statusDetails.diagnostics = { servoWriteFailures: 3, servoWritesDropped: 1, abnormalResets: 0, safeBoot: true, cloudRepliesDropped: null, freeHeap: 204800, minFreeHeap: 100000 };
  render(<FirmwarePanel />);
  expect(screen.getByText(/42%/)).toBeInTheDocument();
  expect(screen.getByText(calibration.firmware.health.safeBootWarning)).toBeInTheDocument();
  expect(screen.getByText(calibration.firmware.health.servoWarning)).toBeInTheDocument();
  expect(screen.getByText("200 KB")).toBeInTheDocument();
  expect(screen.queryByText(calibration.firmware.health.cloudDropped)).not.toBeInTheDocument();
});
