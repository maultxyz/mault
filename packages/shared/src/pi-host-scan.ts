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
  PI_LINK_MACHINE_ID_PREFIX,
} from "./constants/pi-link.constant";
import type {
  PiLinkCameraHelperAction,
  PiLinkCapability,
  PiHostScanSessionSubpath,
  PiHostScanControls,
  PiHostUpdateControls,
  PiHostStatusEvent,
  PiHostSummary,
  MachinesPageEntry,
  RaspberryPiHubStatusKey,
} from "./interfaces/pi-link.interface";
import type { MachineRunState, MachineStatus, MachineStatusInput } from "./interfaces/machine-status.interface";
import { cardsPerMinuteOf } from "./machine-status";
import type { PiScanSessionState } from "./interfaces/pi-scan.interface";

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
      secondAttemptHold: null,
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
    secondAttemptHold:
      state?.phase === "paused" && !state.stopping
        ? (state.secondAttemptHold ?? null)
        : null,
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

export function linkedPiMachineId(hostGuid: string): string {
  return `${PI_LINK_MACHINE_ID_PREFIX}${hostGuid}`;
}

export function linkedPiHostGuidOfMachine(machineId: string): string | null {
  return machineId.startsWith(PI_LINK_MACHINE_ID_PREFIX) ? machineId.slice(PI_LINK_MACHINE_ID_PREFIX.length) : null;
}

const MACHINE_RUN_STATE_PRIORITY: Record<MachineRunState, number> = {
  attention: 0,
  running: 1,
  paused: 2,
  idle: 3,
  stopped: 3,
};

const RASPBERRY_PI_HUB_STATUS_PRIORITY: Record<RaspberryPiHubStatusKey, number> = {
  attention: 0,
  sorting: 1,
  stopping: 2,
  paused: 2,
  updating: 3,
  idle: 3,
  offline: 4,
};

export function machinesPageEntryPriority(entry: MachinesPageEntry): number {
  if (entry.host) return RASPBERRY_PI_HUB_STATUS_PRIORITY[raspberryPiHubStatus(entry.host, entry.machine)];
  return entry.machine ? MACHINE_RUN_STATE_PRIORITY[entry.machine.runState] : MACHINE_RUN_STATE_PRIORITY.idle;
}

export function machinesPageEntriesNeedingYouFirst(entries: readonly MachinesPageEntry[]): MachinesPageEntry[] {
  return entries
    .map((entry, index) => ({ entry, index, priority: machinesPageEntryPriority(entry) }))
    .sort((a, b) => a.priority - b.priority || a.index - b.index)
    .map(({ entry }) => entry);
}

export function machinesPageEntries(
  machines: readonly MachineStatus[],
  linkedPis: readonly PiHostSummary[] | null,
): MachinesPageEntry[] {
  const machineEntries = machines
    .filter((machine) => !linkedPis || !linkedPiHostGuidOfMachine(machine.machineId))
    .map((machine) => ({ id: machine.machineId, name: machine.name, machine, host: null }));
  const linkedPiEntries = (linkedPis ?? []).map((host) => {
    const id = linkedPiMachineId(host.guid);
    return {
      id,
      name: host.name,
      machine: machines.find((machine) => machine.machineId === id) ?? null,
      host,
    };
  });
  return [...machineEntries, ...linkedPiEntries];
}

export function raspberryPiHubStatus(
  host: Pick<PiHostSummary, "connected" | "scanState" | "update">,
  machine: Pick<MachineStatusInput, "runState"> | null,
): RaspberryPiHubStatusKey {
  if (!host.connected) return "offline";
  if (host.update?.state.phase === "running") return "updating";
  const state = host.scanState;
  if (machine?.runState === "attention" || state?.phase === "error" || state?.emergencyStopped) return "attention";
  if (state?.stopping) return "stopping";
  if (state?.phase === "running") return "sorting";
  if (state?.phase === "paused") return "paused";
  return "idle";
}

export function piScanRunElapsedMs(
  state: Pick<PiScanSessionState, "startedAt" | "pausedMs" | "pausedAt">,
  nowMs: number,
): number {
  if (!state.startedAt) return 0;
  const pausedNowMs = state.pausedAt ? Math.max(nowMs - Date.parse(state.pausedAt), 0) : 0;
  return Math.max(nowMs - Date.parse(state.startedAt) - state.pausedMs - pausedNowMs, 0);
}

export function piScanCardsPerMinute(
  state: Pick<PiScanSessionState, "startedAt" | "pausedMs" | "pausedAt" | "cardsScanned">,
  nowMs: number,
): number | null {
  return cardsPerMinuteOf(state.cardsScanned, piScanRunElapsedMs(state, nowMs));
}
