import type { SerialReply } from "./serial-session.interface";
import type {
  FoilLightingDetectionSettings,
  FoilLightingSettingsByGameKey,
} from "./foil-lighting.interface";
import type { ChannelLayout } from "./module-configs.interface";
import type { ScanRegion } from "./scanner.interface";

export interface DevicePatch {
  name?: string;
  hardwareId?: string | null;
  scanRegion?: ScanRegion | null;
  captureSettleDelayMs?: number | null;
  captureStillCardTimeoutMs?: number | null;
  matchesNeeded?: number | null;
  feederStopPulse?: number | null;
  checkBothOrientations?: boolean | null;
  flipCamera?: boolean;
  moduleCount?: number;
  channelLayout?: ChannelLayout;
  setupCompleted?: boolean;
  pipelinedFeed?: boolean;
  overlappingRoutes?: boolean;
  autoConnect?: boolean;
  testOnConnect?: boolean;
  ledBrightness?: number;
  foilLightingSettings?: FoilLightingDetectionSettings | null;
  foilLightingSettingsByGameKey?: FoilLightingSettingsByGameKey;
}

export interface Device {
  guid: string;
  name: string;
  hardwareId: string | null;
  scanRegion: ScanRegion;
  captureSettleDelayMs: number;
  captureStillCardTimeoutMs?: number;
  matchesNeeded: number;
  feederStopPulse: number | null;
  checkBothOrientations: boolean;
  flipCamera: boolean;
  moduleCount: number;
  channelLayout: ChannelLayout;
  setupCompletedAt: string | null;
  pipelinedFeed: boolean;
  overlappingRoutes?: boolean;
  autoConnect: boolean;
  testOnConnect: boolean;
  ledBrightness?: number;
  foilLightingSettings?: FoilLightingDetectionSettings | null;
  foilLightingSettingsByGameKey?: FoilLightingSettingsByGameKey;
  createdAt: string;
  updatedAt: string;
}

export type RecentSorterTransport = "bluetooth" | "usb";

export interface RecentSorter {
  id: string;
  deviceGuid: string;
  name: string;
  connectedAt: string;
  transport?: RecentSorterTransport;
}

export interface SorterIdleCommandLink {
  runWhenIdle: <T>(task: () => Promise<T>) => Promise<T | null>;
  sendParsed: (command: object) => Promise<SerialReply | null>;
}

export type SorterNameSyncLink = SorterIdleCommandLink;
