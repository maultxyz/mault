import type { ScanRemovalEntry } from "./scan-removal.interface";
import type { CardCondition, CardmarketCondition } from "./card-condition.interface";
import type { OrderSortProgress } from "./order-sort.interface";

export type PiScanSessionPhase =
  | "idle"
  | "running"
  | "paused"
  | "stopped"
  | "error";

export type PiScanSessionActivity = "feeding" | "matching" | "routing";

export interface PiScanSessionSight {
  name: string | null;
  binNumber: number | null;
  matched: boolean;
}

export interface PiScanPendingSave {
  updatedAt: number;
  orgId: string;
  collectionGuid: string;
  scanId: string;
  status: "saving" | "saved" | "failed";
  card: {
    id: string;
    name: string;
    set: string;
    collectorNumber: string;
  };
}

export interface PiScanSecondAttemptHold {
  reason: import("./scan-workflow.interface").ScanSecondAttemptReason;
  cardName: string | null;
}

export interface PiScanResumeBody {
  secondAttempt?: Exclude<
    import("./scan-workflow.interface").ScanSecondAttemptChoice,
    "stopped"
  >;
}

export interface PiScanSessionState {
  orderSortProgress?: OrderSortProgress | null;
  secondAttemptHold?: PiScanSecondAttemptHold | null;
  emergencyStopped?: boolean;
  controllerId?: string;
  cameraId?: string;
  pendingSave?: PiScanPendingSave | null;
  allowDuplicates?: boolean;
  removalEnabled?: boolean;
  removalBinNumber?: number | null;
  condition?: CardCondition;
  cardmarketCondition?: CardmarketCondition | null;
  foilType?: string | null;
  preferredSetCodes?: string[];
  removalBusy?: boolean;
  removalEntries?: ScanRemovalEntry[];
  soundEvents?: { id: string; clipGuid: string; at: number }[];
  phase: PiScanSessionPhase;
  collectionGuid: string | null;
  message: string | null;
  cardsScanned: number;
  stopping: boolean;
  activity: PiScanSessionActivity | null;
  current: PiScanSessionSight | null;
  lastCard: PiScanSessionSight | null;
  startedAt: string | null;
  pausedMs: number;
  pausedAt: string | null;
  autoFeed: boolean;
  ledsOn?: boolean;
}

export interface PiScanSessionStartBody {
  controllerId?: string;
  cameraId?: string;
  allowDuplicates?: boolean;
  removalEnabled?: boolean;
  removalBinNumber?: number | null;
  condition?: CardCondition;
  cardmarketCondition?: CardmarketCondition | null;
  collectionGuid: string;
  foilType?: string | null;
  preferredSetCodes?: string[];
  autoFeed?: boolean;
}

export interface PiScanSessionSettingsBody {
  allowDuplicates?: boolean;
  removalEnabled?: boolean;
  removalBinNumber?: number | null;
  condition?: CardCondition;
  cardmarketCondition?: CardmarketCondition | null;
  foilType?: string | null;
  preferredSetCodes?: string[];
  autoFeed?: boolean;
  ledsOn?: boolean;
}

export type PiScanSessionStartCode =
  | "running"
  | "busy"
  | "missing"
  | "unsupported"
  | "invalid";

export interface PiScanSessionResult {
  success: boolean;
  data?: PiScanSessionState;
  message?: string;
  code?: PiScanSessionStartCode;
}

export type PiScanRemovalAction =
  | { action: "select"; entryId: string; scanId: string }
  | { action: "drop"; entryId: string }
  | { action: "clear" }
  | { action: "remove" };
