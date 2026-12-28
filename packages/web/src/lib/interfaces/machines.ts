import type {
  DeviceAlert, MachineBinFill, MachineCommand, MachinesPageEntry, MachineStatus } from "@magic-vault/shared";

export interface MachinePanelProps {
  machine: MachineStatus;
}

export interface MachineCameraFrameState {
  imageUrl: string | null;
  isConnecting: boolean;
}

export interface MachinesCommandVariables {
  targets: MachinesPageEntry[];
  command: MachineCommand;
}

export interface FleetAlertListProps {
  alerts: DeviceAlert[];
}

export interface MachinesOverviewRow {
  id: string;
  name: string;
  detail: string;
  to: string | null;
}

export interface MachinesOverviewSectionProps {
  heading: string;
  rows: MachinesOverviewRow[];
}

export interface MachineCommandVariables {
  machine: MachineStatus;
  command: MachineCommand;
}

export interface MachinePickerProps {
  entries: MachinesPageEntry[];
  selectedMachineId: string;
  onSelectMachine: (machineId: string) => void;
}

export type MachinePageDotsProps = MachinePickerProps;

export interface MachineBinTileProps {
  fill: MachineBinFill;
}
