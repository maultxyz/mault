import type { OrgRole, PiLinkCapability } from "@magic-vault/shared";
import type { PiLinkCalibrationRoute, PiLinkLocalSubnet } from "../interfaces/pi-hosts";
import { PI_CAMERA_FRAME_TIMEOUT_MS } from "./pi-scan";

export const PI_HOST_TOKEN_PREFIX = "mvpi_";
export const PI_HOST_TOKEN_BYTES = 32;
export const PI_LINK_POLL_SECRET_BYTES = 24;

export const PI_LINK_PAIRING_TTL_MS = 15 * 60_000;
export const PI_LINK_PAIRING_RETENTION_MS = 24 * 60 * 60_000;
export const PI_LINK_PAIRING_CODE_ATTEMPTS = 5;

export const PI_SETUP_CODE_TTL_MS = 7 * 24 * 60 * 60_000;
export const PI_SETUP_CODE_RETENTION_MS = 30 * 24 * 60 * 60_000;
export const PI_SETUP_CODE_REDEEM_RETRY_MS = 60 * 60_000;
export const PI_SETUP_CODE_CREATE_RATE_LIMIT_REQUESTS = 20;
export const PI_SETUP_CODE_CREATE_RATE_LIMIT_WINDOW_MS = 10 * 60_000;
export const PI_SETUP_CODE_REDEEM_RATE_LIMIT_REQUESTS = 60;
export const PI_SETUP_CODE_REDEEM_RATE_LIMIT_WINDOW_MS = 60_000;
export const PI_SETUP_CODE_REDEEM_RATE_LIMIT_KEY = "pi-setup-code-redeem";
export const PI_SETUP_CODE_NOT_FOUND_MESSAGE =
  "That setup code was not found, was already used or has expired. Make a new one in Mault.";
export const PI_SETUP_CODE_UNAVAILABLE_MESSAGE = "Setting up a Raspberry Pi this way is not available yet.";

export const PI_LINK_PAIRING_CREATE_RATE_LIMIT_REQUESTS = 30;
export const PI_LINK_PAIRING_CREATE_RATE_LIMIT_WINDOW_MS = 60_000;
export const PI_LINK_PAIRING_CREATE_RATE_LIMIT_KEY = "pi-link-pairing-create";
export const PI_LINK_PAIRING_POLL_RATE_LIMIT_REQUESTS = 60;
export const PI_LINK_PAIRING_POLL_RATE_LIMIT_WINDOW_MS = 60_000;
export const PI_LINK_RATE_LIMIT_MAX_ENTRIES = 10_000;

export const PI_HOST_LOOKUP_CACHE_TTL_MS = 10_000;
export const PI_HOST_LOOKUP_CACHE_MAX_ENTRIES = 1_000;
export const PI_HOST_LAST_SEEN_WRITE_INTERVAL_MS = 5 * 60_000;

export const PI_HOST_MANAGER_ROLES: OrgRole[] = ["owner", "admin"];
export const PI_HOST_MANAGERS_ONLY_MESSAGE =
  "Only owners and admins can link or remove a Raspberry Pi.";
export const PI_LINK_PAIRING_NOT_FOUND_MESSAGE =
  "That code was not found or has expired. Check the code on the Pi.";
export const PI_LINK_RATE_LIMITED_MESSAGE =
  "Too many pairing requests. Try again in a minute.";

export const PI_LINK_COMMAND_TIMEOUT_MS = 120_000;
export const PI_LINK_MAX_MESSAGE_BYTES = 1024 * 1024;
export const PI_LINK_CLOSE_REPLACED = 4000;
export const PI_LINK_CLOSE_REVOKED = 4001;
export const PI_LINK_OFFLINE_MESSAGE = "The Pi is offline. Check that it is powered on and connected.";
export const PI_LINK_TIMEOUT_MESSAGE = "The Pi did not answer in time.";
export const PI_LINK_TIMEOUT_CODE = "timeout";
export const PI_HOST_START_STILL_STARTING_MESSAGE = "The Pi is taking a while to start the scan. It shows as running once it's ready.";
export const PI_LINK_SCAN_RUNNING_MESSAGE = "A scan is already running on this Pi.";

export const PI_LINK_DEVICE_RECONNECT_MIN_MS = 2_000;
export const PI_LINK_DEVICE_RECONNECT_MAX_MS = 60_000;
export const PI_LINK_DEVICE_STATE_INTERVAL_MS = 1_000;
export const PI_LINK_DEVICE_PAIRING_POLL_MS = 3_000;
export const PI_LINK_DEVICE_PAIRING_RETRY_MS = 30_000;
export const PI_LINK_DEVICE_CREDENTIAL_FILE = "pi-link.json";
export const PI_SETUP_CODE_FILE = "/var/lib/mault-system/setup-code";
export const PI_SETUP_INSTALL_ID_FILE = "pi-setup-install-id";
export const PI_SETUP_INSTALL_ID_BYTES = 32;
export const PI_SETUP_CODE_REDEEM_RETRY_MIN_MS = 5_000;
export const PI_SETUP_CODE_REDEEM_RETRY_MAX_MS = 60_000;
export const PI_LINK_DEVICE_URL_ENV = "MAULT_LINK_URL";
export const PI_HOST_NOT_FOUND_MESSAGE = "Pi not found.";


export const PI_LINK_CAMERA_FRAME_INTERVAL_MS = 500;
export const PI_LINK_CAMERA_FRAME_WIDTH = 640;
export const PI_LINK_CAMERA_FRAME_QUALITY = 60;
export const PI_LINK_CAMERA_CALIBRATION_FRAME_INTERVAL_MS = 250;
export const PI_LINK_CAMERA_CALIBRATION_FRAME_WIDTH = 1920;
export const PI_LINK_CAMERA_CALIBRATION_FRAME_QUALITIES = [82, 70, 58];
export const PI_LINK_CAMERA_CALIBRATION_FRAME_MAX_BYTES = 600 * 1024;
export const PI_LINK_CAMERA_COMMAND_TIMEOUT_MS = PI_CAMERA_FRAME_TIMEOUT_MS + 5_000;
export const PI_LINK_DEVICE_CAPABILITIES: PiLinkCapability[] = ["cameraHelper", "localCalibration"];

const DEVICE_GUID = "[0-9a-f-]{36}";
const CALIBRATION_TABLES = "(modules|feeder|bin-routes|bin-heights)";
const CALIBRATION_HISTORIES = "(modules|feeder)";
export const PI_LINK_CALIBRATION_DEVICE_ROUTES: PiLinkCalibrationRoute[] = [
  { method: "GET", pattern: new RegExp(`^/${DEVICE_GUID}$`), writes: false },
  { method: "GET", pattern: new RegExp(`^/${DEVICE_GUID}/${CALIBRATION_TABLES}$`), writes: false },
  { method: "GET", pattern: new RegExp(`^/${DEVICE_GUID}/${CALIBRATION_HISTORIES}/history$`), writes: false },
  { method: "PUT", pattern: new RegExp(`^/${DEVICE_GUID}$`), writes: true },
  { method: "POST", pattern: new RegExp(`^/${DEVICE_GUID}/lease$`), writes: false },
  { method: "DELETE", pattern: new RegExp(`^/${DEVICE_GUID}/lease$`), writes: false },
  { method: "PUT", pattern: new RegExp(`^/${DEVICE_GUID}/modules/[0-9]{1,2}$`), writes: true },
  { method: "PUT", pattern: new RegExp(`^/${DEVICE_GUID}/feeder$`), writes: true },
  { method: "PUT", pattern: new RegExp(`^/${DEVICE_GUID}/(bin-routes|bin-heights)/[0-9]{1,3}$`), writes: true },
  { method: "DELETE", pattern: new RegExp(`^/${DEVICE_GUID}/(bin-routes|bin-heights)/[0-9]{1,3}$`), writes: true },
  {
    method: "POST",
    pattern: new RegExp(`^/${DEVICE_GUID}/${CALIBRATION_HISTORIES}/history/${DEVICE_GUID}/revert$`),
    writes: true,
  },
];
export const PI_LINK_CALIBRATION_DEVICE_EDIT_FIELDS = [
  "scanRegion",
  "captureSettleDelayMs",
  "matchesNeeded",
  "feederStopPulse",
  "checkBothOrientations",
  "flipCamera",
  "moduleCount",
  "channelLayout",
  "setupCompleted",
  "pipelinedFeed",
  "overlappingRoutes",
  "autoConnect",
  "testOnConnect",
  "ledBrightness",
] as const;
export const PI_LINK_CALIBRATION_READ_RATE_LIMIT_REQUESTS = 600;
export const PI_LINK_CALIBRATION_WRITE_RATE_LIMIT_REQUESTS = 120;
export const PI_LINK_CALIBRATION_RATE_LIMIT_WINDOW_MS = 60_000;
export const PI_LINK_CALIBRATION_NO_SORTER_MESSAGE = "Connect this Pi's sorter first.";
export const PI_LINK_CALIBRATION_PAIRER_LEFT_MESSAGE =
  "The member who linked this Pi is no longer in the organization. Link the Pi again to calibrate it here.";
export const PI_CAMERA_FOCUS_MODES = ["auto", "manual", "lock"];
export const PI_LINK_CAMERA_HELPER_TIMEOUT_MS = PI_CAMERA_FRAME_TIMEOUT_MS;
export const PI_HOST_CAMERA_HELPER_RATE_LIMIT_REQUESTS = 240;
export const PI_HOST_CAMERA_HELPER_RATE_LIMIT_WINDOW_MS = 60_000;
export const PI_HOST_UPDATE_REQUIRED_CODE = "updateRequired";
export const PI_HOST_UPDATE_REQUIRED_MESSAGE = "Update this Pi to use this here.";
export const PI_HOST_SCAN_RUNNING_CODE = "scanRunning";
export const PI_LINK_CAMERA_REQUEST_INVALID_MESSAGE = "That camera request is not valid.";
export const PI_LINK_CAMERA_UNAVAILABLE_MESSAGE = "The Pi's camera is unavailable.";

export const PI_SORTER_BRIDGE_PATH = "/sorter-link";
export const PI_SORTER_HARDWARE_ID_PATTERN = /^[A-Z0-9:_-]{1,64}$/;
export const PI_SORTER_BRIDGE_IDLE_MS = 60_000;
export const PI_SORTER_BRIDGE_RETRY_MS = 30_000;
export const PI_SORTER_BRIDGE_BUSY_ERROR = "busy";

export const PI_SORTER_BRIDGE_RATE_LIMIT_REQUESTS = 6;
export const PI_SORTER_BRIDGE_RATE_LIMIT_WINDOW_MS = 60_000;
export const PI_SORTER_BRIDGE_OTHER_SORTER_MESSAGE =
  "This Pi is linked with a different sorter. Remove the Pi in Mault and link it again to use this one.";
export const PI_HOST_CLAIM_RATE_LIMIT_REQUESTS = 10;
export const PI_HOST_CLAIM_RATE_LIMIT_WINDOW_MS = 10 * 60_000;
export const PI_HOST_START_IN_PROGRESS_MESSAGE = "Another member is starting a scan on this Pi.";
export const PI_CAMERA_VIEWER_MAX_MS = 10 * 60_000;
export const PI_CAMERA_MAX_BUFFERED_BYTES = 512 * 1024;
export const PI_LINK_CAMERA_SCANNING_FRAME_INTERVAL_MS = 1_500;
export const PI_HOST_OFFLINE_LOCK_RELEASE_MS = 10 * 60_000;
export const PI_SORTER_BRIDGE_RETRY_MAX_MS = 10 * 60_000;
export const PI_SORTER_BRIDGE_IDENTITY_ATTEMPTS = 3;
export const PI_LINK_LOCAL_HOST_PATTERN =
  /^(localhost|127\.[0-9.]+|10\.[0-9.]+|192\.168\.[0-9.]+|172\.(1[6-9]|2[0-9]|3[01])\.[0-9.]+|[a-z0-9-]+\.local)$/i;

export const PI_LINK_UPDATE_STATUS_INTERVAL_MS = 60_000;
export const PI_LINK_UPDATE_REQUEST_GRACE_MS = 60_000;
export const PI_LINK_UPDATE_FAILED_MESSAGE = "The Pi could not start the update.";

export const PI_LINK_LOCAL_TRUSTED_SUBNETS: PiLinkLocalSubnet[] = [
  { network: "127.0.0.0", prefix: 8, type: "ipv4" },
  { network: "10.0.0.0", prefix: 8, type: "ipv4" },
  { network: "172.16.0.0", prefix: 12, type: "ipv4" },
  { network: "192.168.0.0", prefix: 16, type: "ipv4" },
  { network: "169.254.0.0", prefix: 16, type: "ipv4" },
  { network: "::1", prefix: 128, type: "ipv6" },
  { network: "fc00::", prefix: 7, type: "ipv6" },
  { network: "fe80::", prefix: 10, type: "ipv6" },
];
export const PI_LINK_LOCAL_MIN_INTERFACE_PREFIX = { ipv4: 8, ipv6: 48 } as const;
export const PI_LINK_LOCAL_CLIENT_ADDRESS_HEADER = "x-real-ip";
export const PI_LINK_LOCAL_PAGE_HOST_PATTERN =
  /^(\[[0-9a-f:.]+\]|[0-9.]+|[a-z0-9-]+|[a-z0-9.-]+\.(local|lan|home|home\.arpa|internal|localdomain|fritz\.box))(:[0-9]{1,5})?$/i;
export const PI_LINK_LOCAL_CALIBRATION_CONTEXT_TTL_MS = 30_000;
export const PI_LINK_LOCAL_CALIBRATION_BODY_MAX_BYTES = 256 * 1024;
export const PI_LINK_LOCAL_CALIBRATION_RATE_LIMIT_REQUESTS = 600;
export const PI_LINK_LOCAL_CALIBRATION_RATE_LIMIT_WINDOW_MS = 60_000;
export const PI_LINK_LOCAL_CALIBRATION_UNAVAILABLE_MESSAGE = "Calibration on this page is not available.";
export const PI_LINK_LOCAL_CROSS_SITE_MESSAGE = "Open this page from the sorter's own address.";
export const PI_LINK_LOCAL_FORBIDDEN_MESSAGE = "The link code is only shown on the sorter's own network.";
