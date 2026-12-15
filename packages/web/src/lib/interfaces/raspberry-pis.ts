import type { ReactNode } from "react";
import type {
  PiHostClaimFormValues,
  PiHostScanAction,
  PiHostSummary,
  PiLinkLocalCalibrationContext,
  PiLinkLocalStatusResponse,
  MachineStatus,
  PiScanResumeBody,
  PiScanSessionSettingsBody,
  PiScanSessionStartBody,
  PiSetupConfigFileInput,
} from "@magic-vault/shared";

export interface RaspberryPiList {
  hosts: PiHostSummary[];
  canManage: boolean;
}

export interface RaspberryPiRowProps {
  host: PiHostSummary;
  canManage: boolean;
  onRemove: (host: PiHostSummary) => void;
  onRename: (host: PiHostSummary) => void;
}

export interface RaspberryPiUpdateStatusProps {
  host: PiHostSummary;
  canManage: boolean;
}

export interface RenameRaspberryPiDialogProps {
  host: PiHostSummary | null;
  onOpenChange: (open: boolean) => void;
  onRename: (guid: string, name: string) => Promise<unknown>;
}

export interface LinkRaspberryPiDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onLink: (values: PiHostClaimFormValues) => Promise<unknown>;
  initialCode?: string | null;
}

export interface SetupRaspberryPiDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  hosts: PiHostSummary[];
  onCreateSetupCode: (name: string) => Promise<{ code: string; expiresAt: string }>;
}

export interface RaspberryPiSetupResult {
  configFile: PiSetupConfigFileInput;
  expiresAt: string;
  knownHostGuids: ReadonlySet<string>;
}

export interface RaspberryPiSetupStepsProps {
  result: RaspberryPiSetupResult;
  linkedHost: PiHostSummary | null;
}

export interface PiLinkSetup {
  status: PiLinkLocalStatusResponse | null;
  isUnreachable: boolean;
}

export interface PiLinkSetupStepsProps {
  code: string;
  appUrl: string;
}

export interface PiLinkSetupLinkedProps {
  hostName: string;
  connected: boolean;
  appUrl: string | null;
  calibrationAvailable: boolean;
}

export interface LinkedPiStationScopeProps {
  deviceGuid: string | null;
  children: ReactNode;
}

export interface LinkedPiLocalCalibrationContextResponse {
  success: boolean;
  data?: PiLinkLocalCalibrationContext;
}

export type RaspberryPiScanRequest =
  | { kind: "start"; body: PiScanSessionStartBody }
  | { kind: "settings"; body: PiScanSessionSettingsBody }
  | { kind: "stop" }
  | { kind: "action"; action: PiHostScanAction; body?: PiScanResumeBody };

export interface RaspberryPiCamera {
  frame: string | null;
  isUnavailable: boolean;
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
  onStartRun?: () => void;
}

export interface RaspberryPiRunDialogProps {
  host: PiHostSummary;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export interface LinkedPiTileCameraProps {
  machine: MachineStatus;
}
