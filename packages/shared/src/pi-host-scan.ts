import {
  PI_HOST_CAMERA_CLOSE_REFRESH,
  PI_HOST_CAMERA_HELPER_SEGMENT,
  PI_HOST_CAMERA_MAX_FAILED_CONNECTS,
  PI_HOST_CAMERA_RECONNECT_MAX_MS,
  PI_HOST_CAMERA_RECONNECT_MIN_MS,
  PI_HOST_CAMERA_SEGMENT,
  PI_HOST_SCAN_SESSION_SEGMENT,
  PI_HOST_UPDATE_SEGMENT,
  PI_HOSTS_PATH,
} from "./constants/pi-link.constant";
import type {
  PiLinkCameraHelperAction,
  PiLinkCapability,
  PiHostScanSessionSubpath,
  PiHostScanControls,
  PiHostUpdateControls,
  PiHostStatusEvent,
  PiHostSummary,
} from "./interfaces/pi-link.interface";

export function piHostScanSessionPath(hostGuid: string, action?: PiHostScanSessionSubpath): string {
  const base = `${PI_HOSTS_PATH}/${encodeURIComponent(hostGuid)}${PI_HOST_SCAN_SESSION_SEGMENT}`;
  return action ? `${base}/${action}` : base;
}

export function piHostCameraPath(hostGuid: string): string {
  return `${PI_HOSTS_PATH}/${encodeURIComponent(hostGuid)}${PI_HOST_CAMERA_SEGMENT}`;
}

export function piHostCameraHelperPath(hostGuid: string, action: PiLinkCameraHelperAction): string {
  return `${PI_HOSTS_PATH}/${encodeURIComponent(hostGuid)}${PI_HOST_CAMERA_HELPER_SEGMENT}/${action}`;
}

export function piHostSupports(host: Pick<PiHostSummary, "capabilities">, capability: PiLinkCapability): boolean {
  return host.capabilities?.includes(capability) ?? false;
}

export function piHostCameraReconnectDelayMs(closeCode: number, failedConnects: number): number | null {
  if (closeCode === PI_HOST_CAMERA_CLOSE_REFRESH) return 0;
  if (failedConnects >= PI_HOST_CAMERA_MAX_FAILED_CONNECTS) return null;
  return Math.min(
    PI_HOST_CAMERA_RECONNECT_MIN_MS * 2 ** Math.max(failedConnects - 1, 0),
    PI_HOST_CAMERA_RECONNECT_MAX_MS,
  );
}

export function applyPiHostStatusEvent(
  hosts: PiHostSummary[],
  event: PiHostStatusEvent,
): PiHostSummary[] {
  return hosts.map((host) =>
    host.guid === event.hostGuid
      ? {
          ...host,
          connected: event.connected,
          scanState: event.scanState,
          update: event.update,
          ...(event.capabilities ? { capabilities: event.capabilities } : {}),
        }
      : host,
  );
}

export function piHostScanControls(host: Pick<PiHostSummary, "connected" | "scanState">): PiHostScanControls {
  const state = host.scanState;
  if (!host.connected)
    return {
      statusKey: "offline",
      canPause: false,
      canResume: false,
      canStop: false,
      canEmergencyStop: false,
    };
  const isActive = state?.phase === "running" || state?.phase === "paused";
  const statusKey = state?.stopping
    ? "stopping"
    : state?.phase === "running" || state?.phase === "paused" || state?.phase === "error"
      ? state.phase
      : "idle";
  return {
    statusKey,
    canPause: state?.phase === "running" && !state.stopping,
    canResume: state?.phase === "paused" && !state.stopping,
    canStop: isActive && !state?.stopping,
    canEmergencyStop: isActive,
  };
}

export function piHostUpdatePath(hostGuid: string): string {
  return `${PI_HOSTS_PATH}/${encodeURIComponent(hostGuid)}${PI_HOST_UPDATE_SEGMENT}`;
}

export function piHostUpdateControls(
  host: Pick<PiHostSummary, "connected" | "scanState" | "update">,
): PiHostUpdateControls {
  const update = host.update;
  const installedVersion = update?.installedVersion ?? null;
  const latestVersion = update?.latestVersion ?? null;
  if (!update) return { statusKey: null, installedVersion, latestVersion, canUpdate: false };
  if (update.state.phase === "running")
    return { statusKey: "updating", installedVersion, latestVersion, canUpdate: false };
  const scanning =
    host.scanState?.phase === "running" ||
    host.scanState?.phase === "paused" ||
    host.scanState?.stopping === true;
  const canUpdate = update.available && host.connected && !scanning;
  if (update.state.phase === "failed" && update.available)
    return { statusKey: "failed", installedVersion, latestVersion, canUpdate };
  return {
    statusKey: update.available ? "available" : null,
    installedVersion,
    latestVersion,
    canUpdate,
  };
}
