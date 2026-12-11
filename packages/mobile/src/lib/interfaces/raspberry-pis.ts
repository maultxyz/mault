import type {
  MachineStatus,
  PiHostScanAction,
  PiHostSummary,
  PiScanSessionSettingsBody,
  PiScanSessionStartBody,
  PiSetupConfigFileInput,
} from "@magic-vault/shared";

export interface RaspberryPiList {
  hosts: PiHostSummary[];
  canManage: boolean;
}

export type RaspberryPiScanRequest =
  | { kind: "start"; body: PiScanSessionStartBody }
  | { kind: "settings"; body: PiScanSessionSettingsBody }
  | { kind: "stop" }
  | { kind: "action"; action: PiHostScanAction };

export interface RaspberryPiSetupResult {
  configFile: PiSetupConfigFileInput;
  expiresAt: string;
  knownHostGuids: ReadonlySet<string>;
}

export interface RaspberryPiUpdateStatusProps {
  host: PiHostSummary;
  canManage: boolean;
}

export interface RaspberryPiCardProps {
  host: PiHostSummary;
  canManage: boolean;
  onRemove: (host: PiHostSummary) => void;
}

export interface RaspberryPiHubEntry {
  host: PiHostSummary;
  machine: MachineStatus | null;
}

export interface RaspberryPiHubCardProps {
  entry: RaspberryPiHubEntry;
}

export interface RaspberryPiScanControlsProps {
  host: PiHostSummary;
  showsStartRun?: boolean;
}
