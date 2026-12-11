import type {
  MachineStatusInput,
  PiHostSummary,
  PiLinkCameraHelperAction,
  PiLinkCameraQuality,
  PiLinkCapability,
  PiLinkDeviceIdentity,
  PiLinkLocalCalibrationContext,
  PiLinkScanActionResult,
  PiScanSessionState,
} from "@magic-vault/shared";
import type { WSContext } from "hono/ws";
import type { WebSocket } from "ws";

export interface PiHostTokenRecord extends PiLinkDeviceIdentity {
  id: number;
  lastSeenAt: Date | null;
  activeScanUserId: string | null;
  pairedBy: string;
  sorterHardwareId: string | null;
}

export type StoredPiHostSummary = Omit<PiHostSummary, "connected" | "scanState" | "update">;

export type PiLinkEnv = { Variables: { piHost: PiHostTokenRecord } };

export type PiLinkLocalCalibrationEnv = {
  Variables: { calibrationContext: PiLinkLocalCalibrationContext };
};

export interface PiLinkPairingRow {
  expiresAt: Date;
  piHostId: number | null;
  claimedAt: Date | null;
  tokenDeliveredAt: Date | null;
}

export type PiLinkPairingPollState = "pending" | "deliver" | "expired";

export type PiHostClaimResult =
  | { ok: true; guid: string }
  | { ok: false; reason: "notFound" };

export interface PiLinkDeviceConnection {
  socket: PiLinkSocket;
  orgId: string;
  name: string;
  state: PiScanSessionState | null;
  machine: MachineStatusInput | null;
  capabilities: PiLinkCapability[];
}

export interface PiCameraHelperRequest {
  action: PiLinkCameraHelperAction;
  cameraId: string | undefined;
  body: Record<string, unknown> | null;
}

export interface PiLinkCameraFeedSettings {
  quality: PiLinkCameraQuality;
  cameraId?: string;
}

export interface PiCameraViewerPreferences {
  quality: PiLinkCameraQuality;
  cameraId?: string;
}

export interface PiLinkPendingCommand {
  hostGuid: string;
  resolve: (result: PiLinkScanActionResult) => void;
  timer: ReturnType<typeof setTimeout>;
}

export type PiLinkSocket = WSContext<WebSocket>;

export interface PiLinkDeviceCredential {
  baseUrl: string;
  token: string;
  orgId: string;
  hostGuid: string;
  hostName: string;
}

export type PiHostCameraEnv = {
  Variables: { piHostGuid: string; piCameraViewer: PiCameraViewerPreferences };
};

export interface PiSorterBridgeCredential {
  token: string;
  deviceGuid: string;
}

export interface PiLinkCalibrationRoute {
  method: string;
  pattern: RegExp;
  writes: boolean;
}

export interface PiCalibrationRouteRequest {
  host: PiHostTokenRecord;
  router: "devices" | "billing" | "orgSettings";
  method: string;
  path: string;
  body?: BodyInit | null;
  signal?: AbortSignal;
}

export interface PiLinkLocalSubnet {
  network: string;
  prefix: number;
  type: "ipv4" | "ipv6";
}
