import type { Device } from "./devices.interface";
import type { MachinesPageEntry } from "./pi-link.interface";

export type MachinesOverviewDevice = Pick<Device, "guid" | "name">;

export interface MachinesOverviewInput<TDevice extends MachinesOverviewDevice> {
  entries: readonly MachinesPageEntry[];
  devices: readonly TDevice[];
  otherConnectedDeviceGuids: ReadonlySet<string>;
}

export interface MachinesOverview<TDevice extends MachinesOverviewDevice> {
  onlineEntries: MachinesPageEntry[];
  offlineEntries: MachinesPageEntry[];
  otherConnectedDevices: TDevice[];
  offlineDevices: TDevice[];
  pausableEntries: MachinesPageEntry[];
  resumableEntries: MachinesPageEntry[];
  totalCount: number;
  connectedCount: number;
  sortingCount: number;
  attentionCount: number;
  offlineCount: number;
}
