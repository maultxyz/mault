import type { HandScanCaptureState, ScanCaptureSource } from "@/lib/interfaces/scanner";
import type {
  PickListEntry,
  PickListEntryInput,
  ScanCheckCard,
  StorageLocation,
  StorageLocationSearchResult,
  StorageVerifyNameCount,
} from "@magic-vault/shared";

export interface StoragePickListState {
  decklist: string;
  entries: PickListEntryInput[];
  lines: PickListEntry[];
  cards: StorageLocationSearchResult[];
  pickedScanIds: ReadonlySet<string>;
  pickedCount: number;
  isLoading: boolean;
  isError: boolean;
  isFinishing: boolean;
  finishFailed: boolean;
  setDecklist: (decklist: string) => void;
  setPicked: (scanId: string, picked: boolean) => void;
  clear: () => void;
  finish: () => void;
  refetch: () => Promise<unknown>;
}

export interface StorageVerifyState {
  cards: StorageLocationSearchResult[];
  verifiedScanIds: ReadonlySet<string>;
  verifiedCount: number;
  notInLocation: StorageVerifyNameCount[];
  isLoading: boolean;
  isError: boolean;
  isTruncated: boolean;
  setVerified: (scanId: string, verified: boolean) => void;
  addNotInLocation: (cardName: string) => void;
  startOver: () => void;
  refetch: () => Promise<unknown>;
}

export type CardScanNoticeKind = "checked" | "already-checked" | "not-listed" | "no-match" | "failed";

export interface CardScanNotice {
  noticeId: number;
  kind: CardScanNoticeKind;
  cardName?: string;
  locationName?: string;
  position?: string;
  checkedScanId?: string;
}

export interface StoragePickListFormProps {
  initialDecklist: string;
  onSubmit: (decklist: string) => void;
  onCancel?: () => void;
}

export interface StorageLocationVerifyProps {
  location: StorageLocation;
}

export interface StorageLocationActionTarget {
  guid: string;
  name: string;
}

export interface StorageLocationActionsOptions {
  onDeleted?: () => void;
  shareLinkCountGuid?: string | null;
}

export interface ScanCheckSourceCard extends ScanCheckCard {
  locationName: string;
  position: number;
  locationBatchSize?: number | null;
}

export interface ScanCheckSource {
  cards: ScanCheckSourceCard[];
  checkedScanIds: ReadonlySet<string>;
  checkedCount: number;
  setChecked: (scanId: string, checked: boolean) => void;
  onNotListed: ((cardName: string) => void) | undefined;
}

export interface CardCheckScanInput {
  source: ScanCheckSource;
  scanCapture: Pick<ScanCaptureSource, "capture" | "capturesVideoFrames">;
  isActive: boolean;
}

export interface CardCheckScan extends HandScanCaptureState {
  canScan: boolean;
  isIdentifying: boolean;
  notice: CardScanNotice | null;
  scanAgain: () => void;
  undoCheck: (scanId: string) => void;
}

export interface OpenStorageLabelOptions {
  replacesCurrentScreen?: boolean;
}

export type StoragePlanBulkMode = "add" | "remove";

export interface StorageBulkActionsOptions {
  selectedGuids: string[];
  onFinished: () => void;
}

export interface StoragePlanBulkInput {
  presetGuid: string;
  mode: StoragePlanBulkMode;
}


export interface StorageLocationPlanUsesProps {
  locationGuid: string;
}

export type ScanModelsStatus = "loading" | "ready" | "failed";

export interface ScanModelsReadyState {
  areModelsReady: boolean;
  haveModelsFailed: boolean;
  retryModels: () => void;
}

export interface StorageLocationRowProps {
  location: StorageLocation;
  isSelected?: boolean;
  showsLastUsed: boolean;
  value: string;
  exactValue: string;
  onPress: () => void;
  onPressIn: () => void;
  onLongPress?: () => void;
  longPressLabel?: string;
}

export interface StorageLocationDetailProps {
  guid: string;
  availableWidth?: number;
  onBack?: () => void;
  onDeleted: () => void;
}
