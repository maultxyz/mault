import type { StationStatus } from "@/lib/interfaces/stations";
import {
  PI_LINK_LOCAL_CALIBRATION_CONTEXT_PATH,
  PI_LINK_LOCAL_STATUS_PATH,
  type RaspberryPiHubStatusKey,
} from "@magic-vault/shared";

export const RASPBERRY_PIS_QUERY_KEY = "pi-hosts";
export const RASPBERRY_PI_LINK_FORM_ID = "link-raspberry-pi-form";
export const RASPBERRY_PI_SETUP_FORM_ID = "setup-raspberry-pi-form";
export const RASPBERRY_PI_RUN_FORM_ID = "raspberry-pi-run-form";
export const RASPBERRY_PI_RATE_REFRESH_MS = 15_000;

export const RASPBERRY_PI_HUB_STATUS_DOT_CLASS = {
  offline: "bg-foreground/40",
  updating: "bg-info",
  attention: "bg-destructive",
  stopping: "bg-info",
  sorting: "bg-success",
  paused: "bg-warning",
  idle: "bg-foreground/40",
} as const satisfies Record<RaspberryPiHubStatusKey, string>;

export const RASPBERRY_PI_HUB_STATUS_BADGE_VARIANTS = {
  offline: "outline",
  updating: "info",
  attention: "destructive",
  stopping: "info",
  sorting: "success",
  paused: "warning",
  idle: "secondary",
} as const satisfies Record<RaspberryPiHubStatusKey, string>;

export const RASPBERRY_PI_STATUS_BADGE_VARIANTS = {
  offline: "outline",
  idle: "secondary",
  running: "success",
  paused: "warning",
  stopping: "info",
  error: "destructive",
} as const;

export const RASPBERRY_PI_RENAME_FORM_ID = "rename-raspberry-pi-form";

export const RASPBERRY_PI_LINK_CODE_PARAM = "linkCode";
export const PI_LINK_LOCAL_STATUS_API = `/api${PI_LINK_LOCAL_STATUS_PATH}`;
export const PI_LINK_SETUP_POLL_MS = 3000;
export const LINKED_PI_LOCAL_ORG_ROLE = "member";
export const LINKED_PI_LOCAL_CALIBRATION_CONTEXT_API = `/api${PI_LINK_LOCAL_CALIBRATION_CONTEXT_PATH}`;

export const RASPBERRY_PI_HUB_TILE_STATUS = {
  offline: "offline",
  updating: "ready",
  attention: "attention",
  stopping: "paused",
  sorting: "sorting",
  paused: "paused",
  idle: "ready",
} as const satisfies Record<RaspberryPiHubStatusKey, StationStatus>;
