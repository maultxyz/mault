import type { FirmwareFeature } from "../interfaces/firmware.interface";

export function isFirmwareVersionOutdated(
  version: string | null | undefined,
  latestVersion: string | null | undefined,
): boolean {
  if (!version || !latestVersion) return false;
  if (version.startsWith("pi-")) {
    return latestVersion.startsWith("pi-")
      ? isFirmwareVersionOutdated(version.slice(3), latestVersion.slice(3))
      : false;
  }
  const current = version.split(".").map((n) => parseInt(n, 10) || 0);
  const latest = latestVersion.split(".").map((n) => parseInt(n, 10) || 0);
  for (let i = 0; i < Math.max(current.length, latest.length); i++) {
    const c = current[i] ?? 0;
    const l = latest[i] ?? 0;
    if (c < l) return true;
    if (c > l) return false;
  }
  return false;
}

export const FIRMWARE_FEATURE_MIN_VERSIONS: Record<FirmwareFeature, string> = {
  pipelinedFeed: "2.1.0",
  feederRollback: "2.4.0",
  storedCalibration: "2.5.0",
  paddleOpenDelay: "2.6.0",
  wifiRemote: "2.10.0",
  retractCard: "2.11.0",
  moduleDetection: "2.12.0",
  emergencyStop: "2.13.2",
  ledStrips: "2.14.0",
  ledEffects: "2.15.0",
  sensorCheckedCommands: "2.13.4",
  sorterName: "2.14.0",
  moduleOneClearEvent: "2.16.0",
  overlappingRoutes: "2.17.0",
  cardSettleDelay: "2.18.0",
  wifiFirmwareUpdate: "2.18.0",
};

export const PI_CONTROLLER_VERSIONS: readonly string[] = [
  "pi-0.1.0",
  "pi-0.2.0",
  "pi-0.3.0",
  "pi-0.4.0",
  "pi-0.5.0",
  "pi-0.6.0",
];

const PI_CONTROLLER_FEATURE_MIN_VERSIONS: Partial<
  Record<FirmwareFeature, string>
> = {
  moduleDetection: "pi-0.2.0",
  sensorCheckedCommands: "pi-0.3.0",
  overlappingRoutes: "pi-0.5.0",
  cardSettleDelay: "pi-0.6.0",
};

export const MODULE_DETECTION_BOARDS: readonly string[] = [
  "esp32",
  "raspberry_pi",
];

export function isModuleDetectionSupported(
  version: string | null | undefined,
  board: string | null | undefined,
): boolean {
  return (
    !!board &&
    MODULE_DETECTION_BOARDS.includes(board) &&
    (board === "raspberry_pi"
      ? !!version?.startsWith("pi-")
      : !version?.startsWith("pi-")) &&
    isFirmwareFeatureSupported(version, "moduleDetection")
  );
}

export function isFirmwareFeatureSupported(
  version: string | null | undefined,
  feature: FirmwareFeature,
): boolean {
  if (version?.startsWith("pi-")) {
    if (!PI_CONTROLLER_VERSIONS.includes(version)) return false;
    return (
      feature !== "wifiRemote" &&
      feature !== "retractCard" &&
      feature !== "ledStrips" &&
      feature !== "ledEffects" &&
      feature !== "sorterName" &&
      feature !== "moduleOneClearEvent" &&
      feature !== "wifiFirmwareUpdate" &&
      !isFirmwareVersionOutdated(
        version,
        PI_CONTROLLER_FEATURE_MIN_VERSIONS[feature] ??
          PI_CONTROLLER_VERSIONS[0],
      )
    );
  }
  return (
    !!version &&
    !isFirmwareVersionOutdated(version, FIRMWARE_FEATURE_MIN_VERSIONS[feature])
  );
}

export const SERIAL_FED_EVENT = "fed";
export const SERIAL_MODULE_ONE_CLEAR_EVENT = "moduleOneClear";
export const SENSOR_CHECKED_FEED_COMMAND = {
  feeder: true,
  requireEmptyModuleOne: true,
} as const;
export const SERIAL_FEED_TIMEOUT_ERROR_PREFIX = "timeout";
export const SERIAL_JAM_ERROR = "jam";
export const ROUTE_TIMEOUT_MODULE_PATTERN = /no card detected at module (\d+)/;
export const SERIAL_BUSY_ERROR = "busy";
export const SERIAL_STOPPED_ERROR = "stopped";
export const SERIAL_STOPPED_STATUS = "stopped";
export const SERIAL_PUSH_BLOCKED_ERROR = "push_blocked";
export const SERIAL_ROLLBACK_OFF_ERROR = "rollback_off";
export const SERIAL_RETRACTED_STATUS = "retracted";
export const LED_STRIP_COUNT = 1;
export const LEDS_PER_STRIP = 8;
export const LED_LEVEL_MAX = 255;
export const LED_CHANNELS = ["red", "green", "blue", "white"] as const;
export const LED_DEFAULT_LEVELS = {
  red: 0,
  green: 0,
  blue: 0,
  white: 255,
} as const;
export const LED_DEFAULT_BRIGHTNESS = 128;
export const SORTER_LED_BRIGHTNESS_MIN = 1;
export const SORTER_LED_BRIGHTNESS_MAX = LED_LEVEL_MAX;
export const SORTER_LED_DEFAULT_BRIGHTNESS = LED_DEFAULT_BRIGHTNESS;
export const SORTER_LED_BUSY_RETRY_MS = 250;
export const SORTER_LED_BUSY_RETRY_ATTEMPTS = 40;
export const SORTER_LED_RETRY_AFTER_FAILURE_MS = 2000;
export const SORTER_LED_WARM_UP_MS = 500;
export const GET_LEDS_COMMAND = { getLeds: true } as const;
export const DETECT_MODULES_COMMAND = { detectModules: true } as const;
export const DETECT_MODULES_TIMEOUT_MS = 5_000;
export const RETRACT_CARD_TIMEOUT_MS = 10_000;
export const SERIAL_SEQ_MAX = 2_000_000_000;
export const SERIAL_IDENTIFY_ATTEMPTS = 5;
export const SERIAL_READY_STATUS = "ready";
export const SERIAL_SERVO_DRIVER_MISSING = "missing";
export const SERIAL_PUSH_FAILED_ERROR = "push_failed";
export const SERIAL_SERVO_WRITE_FAILED_ERROR = "servo_write_failed";
export const SORTER_WIFI_SETUP_LOCKED_ERROR = "wifi_setup_locked";
export const SORTER_WIFI_UPDATE_STATES = [
  "idle",
  "downloading",
  "ready",
  "failed",
  "rolled_back",
] as const;
export const SORTER_WIFI_UPDATE_ERRORS = [
  "ota_busy",
  "ota_url",
  "ota_unavailable",
] as const;
export const SERIAL_HEARTBEAT_MAX_MISSES = 2;
export const SERIAL_RESET_REASONS = [
  "power_on",
  "external",
  "software",
  "watchdog",
  "brownout",
  "panic",
  "usb",
  "other",
  "unknown",
] as const;
export const SERIAL_ABNORMAL_RESET_REASONS = ["watchdog", "brownout", "panic"];
export const SERIAL_BOOT_MATCH_TOLERANCE_MS = 10_000;

export const NUS_SERVICE_UUID = "6e400001-b5a3-f393-e0a9-e50e24dcca9e";
export const NUS_RX_CHARACTERISTIC_UUID =
  "6e400002-b5a3-f393-e0a9-e50e24dcca9e";
export const NUS_TX_CHARACTERISTIC_UUID =
  "6e400003-b5a3-f393-e0a9-e50e24dcca9e";

export const BLE_WRITE_CHUNK_SIZE = 20;
export const BLE_ATT_HEADER_SIZE = 3;
export const BLE_MAX_WRITE_CHUNK_SIZE = 509;

export const BLE_CONNECT_ATTEMPTS = 4;
export const BLE_CONNECT_RETRY_DELAY_MS = 600;

export const BLE_RECONNECT_BASE_DELAY_MS = 2000;
export const BLE_RECONNECT_MAX_DELAY_MS = 30000;
