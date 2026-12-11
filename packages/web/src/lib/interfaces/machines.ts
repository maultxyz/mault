import type { MachineBinFill, MachineCommand, MachinesPageEntry, MachineStatus } from "@magic-vault/shared";

export interface MachinePanelProps {
  machine: MachineStatus;
}

export interface MachineCameraFrameState {
  imageUrl: string | null;
  isConnecting: boolean;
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
