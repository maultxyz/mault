import type { DeviceAlert, MachineBinFill, MachineCommand, MachinesPageEntry, MachineStatus, PiHostSummary } from "@magic-vault/shared";

export interface MachinePanelProps {
  machine: MachineStatus;
}

export interface MachineCameraViewProps extends MachinePanelProps {
  isVisible: boolean;
}

export interface MachinePanelSectionProps extends MachineCameraViewProps {
  showsName: boolean;
}

export interface MachineBinTileProps {
  fill: MachineBinFill;
  spansFullWidth: boolean;
}

export interface MachineCameraFrameState {
  imageUri: string | null;
  isConnecting: boolean;
}

export interface MachineCommandVariables {
  machine: MachineStatus;
  command: MachineCommand;
}

export interface MachinesCommandVariables {
  targets: MachinesPageEntry[];
  command: MachineCommand;
}

export interface FleetAlertListProps {
  alerts: DeviceAlert[];
}

export interface MachinePageDotsProps {
  entries: MachinesPageEntry[];
  selectedMachineId: string;
  onSelectMachine: (machineId: string) => void;
}

export interface MachineRecentCardsStripProps {
  collectionGuid: string;
  fallback: string;
}

export interface MachinesLayoutProps {
  entries: MachinesPageEntry[];
  requestedMachineId?: string;
}

export interface MachinesPageEntryPanelProps {
  entry: MachinesPageEntry;
  showsName: boolean;
  isVisible: boolean;
}

export interface LinkedPiMachinePanelProps {
  host: PiHostSummary;
  machine: MachineStatus | null;
  showsName: boolean;
  isVisible: boolean;
}
