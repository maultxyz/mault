import type {
  BrowserSyncWorkCard,
  BrowserSyncWorkFailure,
  BrowserSyncWorkResult,
  SyncQueueEntry,
  SyncState,
  SyncVectorizeOn,
} from "@magic-vault/shared";
import type { SyncSource, SyncSourceCard } from "./card-search";
import type { CatalogPrintingMarks } from "./printing-marks";
import type { CardCatalogColumns } from "./saved-cards";

export interface StartMessage {
  type: "start";
  gameKey: string;
  lang: string;
  forceResync: boolean;
  skipUpdatedWithinMs?: number;
  vectorizeOn: SyncVectorizeOn;
  initialState: SyncState;
}

export interface CancelMessage {
  type: "cancel";
}

export interface ClaimWorkMessage {
  type: "claim";
  requestId: string;
  limit: number;
}

export interface SubmitWorkMessage {
  type: "submit";
  requestId: string;
  results: BrowserSyncWorkResult[];
  failures: BrowserSyncWorkFailure[];
}

export type ParentToWorkerMessage =
  | StartMessage
  | CancelMessage
  | ClaimWorkMessage
  | SubmitWorkMessage;

export interface PatchStateMessage {
  type: "patchState";
  patch: Partial<SyncState>;
}

export interface IncrementCountersMessage {
  type: "incrementCounters";
  delta: { processed?: number; skipped?: number; errors?: number };
}

export interface AddLogMessage {
  type: "addLog";
  msg: string;
}

export interface EmitEventMessage {
  type: "emitEvent";
  event: string;
  data: unknown;
}

export interface WorkResponseMessage {
  type: "workResponse";
  requestId: string;
  cards?: BrowserSyncWorkCard[];
  ok?: boolean;
  message?: string;
}

export type WorkerToParentMessage =
  | PatchStateMessage
  | IncrementCountersMessage
  | AddLogMessage
  | EmitEventMessage
  | WorkResponseMessage;

export interface BrowserQueueHost {
  kind?: "vectors" | "printingMarks";
  source: SyncSource;
  lang: string;
  cards: SyncSourceCard[];
  skipped: number;
  addLog: (msg: string) => void;
  patchState: (patch: Partial<SyncState>) => void;
  incrementCounters: (delta: {
    processed?: number;
    skipped?: number;
    errors?: number;
  }) => void;
  emitEvent: (event: string, data: unknown) => void;
  getState: () => SyncState;
  isCancelled: () => boolean;
}

export interface QueuedCard {
  card: SyncSourceCard;
  attempts: number;
}

export interface Lease {
  item: QueuedCard;
  expiresAt: number;
}

export interface QueueState {
  host: BrowserQueueHost;
  pending: QueuedCard[];
  leased: Map<string, Lease>;
  timer: ReturnType<typeof setInterval>;
  announced: boolean;
  settled: boolean;
  submitsInFlight: number;
  printingMarks: { item: QueuedCard; marks: CatalogPrintingMarks }[];
  resolve: (outcome: "done" | "cancelled") => void;
}

export interface PendingSyncWork {
  resolve: (message: WorkResponseMessage) => void;
  reject: (err: Error) => void;
  timer: ReturnType<typeof setTimeout>;
}

export interface AcceptedBrowserWork {
  item: QueuedCard;
  embedding: number[];
  backEmbedding?: number[];
}

export interface SyncStartBody {
  gameKey?: string;
  lang?: string;
  forceResync?: boolean;
  concurrency?: number;
  vectorizeOn?: SyncVectorizeOn;
  queueWhenRunning?: boolean;
}

export interface SyncStartRequest {
  gameKey: string | undefined;
  lang: string;
  forceResync: boolean;
  concurrency: number | undefined;
  vectorizeOn: SyncVectorizeOn;
  queueWhenRunning: boolean;
}

export interface QueuedSync {
  orgId: string | undefined;
  entry: SyncQueueEntry;
}

export type SyncStartOutcome =
  | { success: true }
  | { success: false; message: string; status: 400 | 409 };

export interface SyncCardBody {
  gameKey?: string;
  cardId?: string;
  lang?: string;
}

export interface VectorizedFrontFace {
  embedding: number[];
  marks: CatalogPrintingMarks | null;
}

export interface SyncPruneInput {
  storedCardIds: readonly string[];
  fetchedCardIds: ReadonlySet<string>;
  incompleteFetchReasons: readonly string[];
  maxShareOfStoredCards: number;
}

export type SyncPrunePlan =
  | { kind: "prune"; cardIdsToDelete: string[] }
  | { kind: "skip"; reason: string; staleCardCount: number };

export interface CardImageFetchOptions {
  runSignal?: AbortSignal;
  waitForTurn?: () => Promise<void>;
}

export interface CatalogCardRowInput {
  gameKey: string;
  lang: string;
  cardId: string;
  name: string;
  setCode: string;
  data: unknown;
}

export interface CatalogCardRow extends CatalogCardRowInput, CardCatalogColumns {
  collectorNumber: string | null;
}

export interface StoredCardSyncState {
  embeddingVersion: number;
  hasBackEmbedding: boolean;
  sourceDataHash: string | null;
}

export interface CardSyncPlanInput {
  hasImage: boolean;
  hasBackImage: boolean;
  stored: StoredCardSyncState | undefined;
  forceResync: boolean;
  wasRecentlyUpdated: boolean;
  currentEmbeddingVersion: number;
  reembedsOutdatedEmbeddings: boolean;
}

export type CardSyncAction = "skip" | "embedBothFaces" | "embedBackFaceOnly";
