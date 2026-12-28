import type { MachinesOverview, MachinesOverviewDevice, MachinesOverviewInput } from "./interfaces/machines-overview.interface";
import type { MachinesPageEntry } from "./interfaces/pi-link.interface";
import { piHostScanControls, raspberryPiHubStatus } from "./pi-host-scan";

function isEntryOnline(entry: MachinesPageEntry): boolean {
  return entry.host ? entry.host.connected : true;
}

function needsAttention(entry: MachinesPageEntry): boolean {
  if (entry.host) return raspberryPiHubStatus(entry.host, entry.machine) === "attention";
  return !!entry.machine?.attention || entry.machine?.runState === "attention";
}

function isSorting(entry: MachinesPageEntry): boolean {
  if (entry.host) return raspberryPiHubStatus(entry.host, entry.machine) === "sorting";
  return entry.machine?.runState === "running";
}

function canPause(entry: MachinesPageEntry): boolean {
  return entry.host ? piHostScanControls(entry.host).canPause : !!entry.machine?.canPause;
}

function canResumeWithOthers(entry: MachinesPageEntry): boolean {
  if (needsAttention(entry)) return false;
  if (!entry.host) return !!entry.machine?.canResume;
  const controls = piHostScanControls(entry.host);
  return controls.canResume && !controls.secondAttemptHold;
}

export function machinesOverview<TDevice extends MachinesOverviewDevice>({
  entries,
  devices,
  otherConnectedDeviceGuids,
}: MachinesOverviewInput<TDevice>): MachinesOverview<TDevice> {
  const shownDeviceGuids = new Set(
    entries.flatMap((entry) => [entry.machine?.deviceGuid, entry.host?.sorterDeviceGuid]).filter(Boolean),
  );
  const otherDevices = devices.filter((device) => !shownDeviceGuids.has(device.guid));
  const otherConnectedDevices = otherDevices.filter((device) => otherConnectedDeviceGuids.has(device.guid));
  const offlineDevices = otherDevices.filter((device) => !otherConnectedDeviceGuids.has(device.guid));
  const onlineEntries = entries.filter(isEntryOnline);
  const offlineEntries = entries.filter((entry) => !isEntryOnline(entry));
  return {
    onlineEntries,
    offlineEntries,
    otherConnectedDevices,
    offlineDevices,
    pausableEntries: onlineEntries.filter(canPause),
    resumableEntries: onlineEntries.filter(canResumeWithOthers),
    totalCount: entries.length + otherDevices.length,
    connectedCount: onlineEntries.length + otherConnectedDevices.length,
    sortingCount: onlineEntries.filter(isSorting).length,
    attentionCount: onlineEntries.filter(needsAttention).length,
    offlineCount: offlineEntries.length + offlineDevices.length,
  };
}

export function namesMatching<T extends { name: string }>(items: readonly T[], query: string): T[] {
  const needle = query.trim().toLowerCase();
  return needle ? items.filter((item) => item.name.toLowerCase().includes(needle)) : [...items];
}
