import type { PlayingCard } from "./card.interface";
import type { OcrDiagnostics } from "./ocr-region.interface";
import type { PrintingMarkKey, PrintingMarkMatch } from "./printing-regions.interface";
import type { Result } from "./result.interface";

export interface SearchCardMatch {
  id: string;
  cardId: string;
  distance: number;
  confidence: number;
  lang?: string;
  gameKey?: string;
  card?: PlayingCard;
}

export type SearchNoMatchReason =
  | "too_far"
  | "ambiguous"
  | "empty_index"
  | "card_back";

export interface SearchCandidateDiagnostic {
  cardId: string;
  name: string;
  setCode: string;
  distance: number;
}

export interface CardSearchDiagnostics {
  reason: SearchNoMatchReason;
  gameKey: string;
  lang: string;
  nearestDistance: number | null;
  runnerUpDistance: number | null;
  runnerUpName: string | null;
  distanceThreshold: number;
  maxDistanceRatio: number;
  candidates: SearchCandidateDiagnostic[];
  embedding?: number[];
}

export interface CardSearchResult extends Result<SearchCardMatch[] | null> {
  nearestDistance?: number | null;
  diagnostics?: CardSearchDiagnostics;
  printingMarks?: PrintingMarkMatch | null;
}

export interface CardTextSearchResult extends CardSearchResult {
  ocr?: OcrDiagnostics;
}

export type SyncStatus =
  | "idle"
  | "running"
  | "completed"
  | "failed"
  | "cancelled";

export type SyncVectorizeOn = "server" | "browser";

export interface SyncQueueEntry {
  id: string;
  gameKey: string;
  lang: string;
  forceResync: boolean;
  concurrency?: number;
  vectorizeOn: SyncVectorizeOn;
}

export interface SyncState {
  status: SyncStatus;
  gameKey: string;
  lang: string;
  total: number;
  processed: number;
  skipped: number;
  errors: number;
  queued: number;
  startedAt: string | null;
  logs: string[];
  currentCard?: string;
  vectorizeOn: SyncVectorizeOn;
  acceptingWork: boolean;
  concurrency?: number;
  printingMarksTotal?: number;
  printingMarksDone?: number;
  printingMarksFailed?: number;
  newCards?: number;
  updatedCards?: number;
  removedCards?: number;
  newCardNames?: string[];
  fatalError?: string;
  queue?: SyncQueueEntry[];
}

export interface BrowserSyncWorkCard {
  kind?: "vectors" | "printingMarks";
  cardId: string;
  name: string;
  imageUrl: string;
  backImageUrl?: string;
  gameKey?: string;
  printingMarkVersion?: number;
}

export interface BrowserSyncVectorResult {
  kind?: "vectors";
  cardId: string;
  embedding: number[];
  backEmbedding?: number[];
}

export interface BrowserSyncPrintingMarkResult {
  kind: "printingMarks";
  cardId: string;
  version: number;
  grids: { key: PrintingMarkKey; values: number[] }[];
}

export type BrowserSyncWorkResult = BrowserSyncVectorResult | BrowserSyncPrintingMarkResult;

export interface BrowserSyncWorkFailure {
  kind?: "vectors" | "printingMarks";
  cardId: string;
  message: string;
}

export type HealthCheckStatus = "ok" | "error";

export interface HealthCheck {
  name: string;
  status: HealthCheckStatus;
  latencyMs: number;
  message?: string;
}

export interface HealthCheckResponse {
  healthy: boolean;
  checkedAt: string;
  checks: HealthCheck[];
}
