import type { BinFill } from "./collections";

export interface ScanSaveContextInput {
  orgId: string;
  collectionGuid: string;
  scanId: string;
  deviceGuid: string | undefined;
  binNumberToCheck: number | null;
}

export interface ScanSaveContextRow {
  collection_id: number;
  game_id: number | null;
  collection_name: string;
  collection_lang: string;
  game_key: string | null;
  game_name: string | null;
  sorts_by_game: boolean | null;
  is_private?: boolean | null;
  scans_today: number;
  is_already_saved: boolean;
  scanned_by_device_id: number | null;
  open_intake_lot_id: number | null;
  bin_fill: BinFill | null;
  resorts_matching_cards: boolean | null;
  resort_started_at: string | Date | null;
  workflow_run_started_at: string | Date | null;
}

export interface ScanSaveContext {
  collection: {
    id: number;
    gameId: number | null;
    name: string;
    lang: string;
    gameKey: string | null;
    gameName: string | null;
    sortsByGame: boolean;
    isPrivate: boolean;
  };
  scansToday: number;
  isAlreadySaved: boolean;
  scannedByDeviceId: number | null;
  openIntakeLotId: number | null;
  binFill: BinFill | null;
  resortsMatchingCards: boolean;
  resortStartedAt: Date | null;
  workflowRunStartedAt: Date | null;
}

export interface UnmatchedSaveContextRow {
  collection_id: number | string;
  scanned_by_device_id: number | string | null;
  bin_fill: BinFill | null;
}

export interface UnmatchedSaveContext {
  collectionId: number;
  scannedByDeviceId: number | null;
  binFill: BinFill | null;
}
