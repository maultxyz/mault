import type { PiHostScanStatusKey, RaspberryPiHubStatusKey } from "@magic-vault/shared";
import type { PillProps } from "@/lib/interfaces/ui";

export const RASPBERRY_PIS_QUERY_KEY = "pi-hosts";
export const RASPBERRY_PI_LINK_ROUTE = "/settings/raspberry-pi-link";
export const RASPBERRY_PI_SETUP_ROUTE = "/settings/raspberry-pi-setup";
export const RASPBERRY_PIS_SETTINGS_ROUTE = "/settings/raspberry-pis";
export const RASPBERRY_PI_HUB_ROUTE = "/raspberry-pis";
export const RASPBERRY_PI_PAGE_ROUTE = "/raspberry-pis/[hostGuid]";
export const RASPBERRY_PI_RUN_ROUTE = "/raspberry-pi-run";
export const RASPBERRY_PI_RATE_REFRESH_MS = 15_000;
export const PI_HOST_REQUEST_ACCEPTED_STATUSES = [400, 404, 409, 500, 503];

export const RASPBERRY_PI_STATUS_TONES: Record<PiHostScanStatusKey, NonNullable<PillProps["tone"]>> = {
  offline: "neutral",
  idle: "neutral",
  running: "success",
  paused: "warning",
  stopping: "info",
  error: "destructive",
};
export const RASPBERRY_PI_RENAME_ROUTE = "/settings/raspberry-pi-rename";

export const RASPBERRY_PI_HUB_STATUS_TONES: Record<RaspberryPiHubStatusKey, NonNullable<PillProps["tone"]>> = {
  offline: "neutral",
  updating: "info",
  attention: "destructive",
  stopping: "info",
  sorting: "success",
  paused: "warning",
  idle: "neutral",
};
