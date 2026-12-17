import type { ReactNode } from "react";
import type { Device } from "@/lib/interfaces/calibration";
import type { RaspberryPiHubEntry } from "@/lib/interfaces/raspberry-pis";
import type { DeviceHealth, MachineBinFill, PiHostSummary } from "@magic-vault/shared";
import type { ReconnectableRecentSorter } from "@/lib/interfaces/scanner";

export type StationPanelLayout = "horizontal" | "vertical";

export type StationConnectKind = "usb" | "bluetooth" | `pi:${string}`;

export type SorterLimitReason = "plan" | "hardCap" | "cpuInference";

export type StationAttentionKind =
  | "jam"
  | "hopperEmpty"
  | "feederError"
  | "noCardDetected"
  | "cardStuckInModuleOne"
  | "sorterNotResponding"
  | "routingFailed"
  | "binLimit"
  | "binsFull"
  | "packsComplete"
  | "orderSortNotOnList"
  | "orderSortExtraCopy"
  | "saveFailed"
  | "scanLimit"
  | "sorterLimit"
  | "collectionLocked"
  | "scannerError"
  | "emergencyStopped";

export type StationAttentionFix = "resume" | "emptyBin" | "openSorter";

export interface StationAttentionDetails {
  kind: StationAttentionKind;
  module?: number;
  binNumbers?: number[];
  detail?: string;
}

export interface StationAttention extends StationAttentionDetails {
  raisedAt: number;
}

export interface StationState {
  id: string;
  deviceGuid: string | null;
  collectionGuid: string | null;
  cameraId: string | null;
}

export interface DevicePrefs {
  collectionGuid: string | null;
  cameraId: string | null;
}

export interface StationConnector {
  connect: (controllerId?: string, recentDeviceGuid?: string) => Promise<void>;
  connectBluetooth: (bluetoothDevice?: BluetoothDevice) => Promise<void>;
  connectCloud: (deviceGuid: string) => Promise<boolean>;
  connectPort: (port: SerialPort) => Promise<void>;
  connectBluetoothDevice: (device: BluetoothDevice) => Promise<void>;
  disconnect: () => void;
}

export interface StationsContextValue {
  stations: StationState[];
  activeStationId: string;
  connectedStationIds: ReadonlySet<string>;
  panelLayout: StationPanelLayout | null;
  panelsDocked: boolean;
  maxConnectedSorters: number;
  sorterLimitReason: SorterLimitReason;
  canConnectAnotherSorter: boolean;
  stationAttention: ReadonlyMap<string, StationAttention>;
  stationIdsNeedingAttention: string[];
  nextStationIdNeedingAttention: string | null;
  reportStationAttention: (id: string, attention: StationAttention | null) => void;
  isStationLive: (id: string) => boolean;
  setActiveStation: (id: string) => void;
  bindStationDevice: (id: string, deviceGuid: string) => void;
  claimStationCollection: (
    id: string,
    collectionGuid: string | null,
  ) => boolean;
  setStationCamera: (id: string, cameraId: string | null) => void;
  setStationConnected: (id: string, connected: boolean) => void;
  registerConnector: (id: string, connector: StationConnector) => () => void;
  connectAnotherSorter: (
    kind: StationConnectKind,
    bluetoothDevice?: BluetoothDevice,
    recentDeviceGuid?: string,
  ) => void;
  connectAnotherSorterCloud: (deviceGuid: string) => void;
  connectPortToStandby: (port: SerialPort) => Promise<void>;
  connectBluetoothDeviceToStandby: (device: BluetoothDevice) => Promise<void>;
  isDeviceConnected: (deviceGuid: string) => boolean;
  claimHardware: (id: string, hardwareId: string) => boolean;
  releaseHardware: (id: string) => void;
  disconnectStation: (id: string) => void;
  getPanelElement: (id: string) => HTMLElement;
  attachPanels: (layout: StationPanelLayout) => () => void;
  overviewOpen: boolean;
  attachOverview: () => () => void;
  getDevicePrefs: (deviceGuid: string) => DevicePrefs | undefined;
  getOverviewTileElement: (id: string) => HTMLElement;
}

export interface StationIdentityProps {
  station: StationState;
  index: number;
}

export interface StationMenuItemProps extends StationIdentityProps {
  isActive: boolean;
}

export type StationQuickSwitchTabProps = StationMenuItemProps;

export type StationStatus = "sorting" | "paused" | "ready" | "attention" | "offline";

export interface StationStatusDotProps {
  status: StationStatus;
}

export interface ConnectedSorterSummary {
  station: StationState;
  index: number;
  name: string;
  selectionKey: string;
}

export interface SorterOverview {
  isLoading: boolean;
  connectedSorters: ConnectedSorterSummary[];
  offlineDevices: Device[];
  matchingConnectedSorters: ConnectedSorterSummary[];
  matchingOfflineDevices: Device[];
  matchingLinkedPis: RaspberryPiHubEntry[];
  connectedLinkedPiCount: number;
  offlineLinkedPiCount: number;
  sortingCount: number;
  attentionCount: number;
  totalCount: number;
}

export interface StationOverviewGridProps {
  overview: SorterOverview;
  isSearching: boolean;
}

export interface StationOverviewCardProps {
  name: string;
  status: StationStatus;
  camera: ReactNode;
  bins?: ReactNode;
  collectionName: string | undefined;
  totalCount: number;
  sessionScanCount?: number;
  attentionLabel?: string;
  attentionHelp?: string | null;
  statusLabel?: string;
  presetName?: string | null;
  cardsPerMinute?: number | null;
  binFill?: MachineBinFill[] | null;
  showsRunDetails?: boolean;
  onOpen?: () => void;
  openLabel?: string;
  action?: ReactNode;
  menu?: ReactNode;
  selected?: boolean;
  onToggleSelect?: () => void;
}

export interface StationSummary {
  isRunning: boolean;
  totalCount: number;
  collectionName: string | null;
}

export interface SorterControl {
  isRunning: boolean;
  canResume: boolean;
  pause: () => void;
  resume: () => void;
}

export interface SorterSelectionContextValue {
  selectedKeys: ReadonlySet<string>;
  runningKeys: ReadonlySet<string>;
  resumableKeys: ReadonlySet<string>;
  toggleSelected: (key: string) => void;
  setSelected: (keys: Iterable<string>) => void;
  clearSelected: () => void;
  isSelecting: boolean;
  setIsSelecting: (isSelecting: boolean) => void;
  registerSorterControl: (key: string, control: SorterControl) => () => void;
  pauseSorters: (keys: Iterable<string>) => void;
  resumeSorters: (keys: Iterable<string>) => void;
}

export interface OfflineDeviceTileProps {
  device: Device;
}

export interface OfflineDeviceRowProps {
  device: Device;
  recentSorter: ReconnectableRecentSorter | null;
  health: DeviceHealth | null;
}

export interface OfflinePiRowProps {
  host: PiHostSummary;
  health: DeviceHealth | null;
}

export interface OfflineSorterListProps {
  devices: Device[];
  linkedPis: RaspberryPiHubEntry[];
}

export interface RenameDeviceButtonProps {
  device: Device;
}

export interface StationContextValue {
  station: StationState;
  index: number;
  isActive: boolean;
  isLive: boolean;
}

export type PreTestHook = (device: Device | undefined) => Promise<void>;

export interface BleReconnectState {
  cancel: (() => void) | null;
}

export interface StationPanelsProps {
  layout: StationPanelLayout;
  size: number;
  overlay?: ReactNode;
}

export interface PiSorterMenuItemsProps {
  onSelect: (controllerId: string) => void;
  disabled?: boolean;
}
