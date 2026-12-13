import type { SyncState } from "@magic-vault/shared";
import type { SseWriter } from "../interfaces/sse";
import type { QueuedSync } from "../interfaces/sync-job";

const INITIAL_STATE: SyncState = {
  status: "idle",
  gameKey: "",
  lang: "en",
  total: 0,
  processed: 0,
  skipped: 0,
  errors: 0,
  queued: 0,
  startedAt: null,
  logs: [],
  vectorizeOn: "server",
  acceptingWork: false,
};

let state: SyncState = INITIAL_STATE;
let queuedSyncList: QueuedSync[] = [];
const writers = new Set<SseWriter>();

function emit(event: string, data: unknown): void {
  for (const writer of writers) {
    try {
      writer(event, data);
    } catch {}
  }
}

export function getStatus(): SyncState {
  return {
    ...state,
    logs: [...state.logs],
    ...(queuedSyncList.length > 0
      ? { queue: queuedSyncList.map((queuedSync) => queuedSync.entry) }
      : {}),
  };
}

export function queuedSyncs(): readonly QueuedSync[] {
  return queuedSyncList;
}

export function setQueuedSyncs(next: QueuedSync[]): void {
  queuedSyncList = next;
  emit("status", getStatus());
}

export function getState(): Readonly<SyncState> {
  return state;
}

export function resetState(next: SyncState): void {
  state = next;
  emit("status", getStatus());
}

export function patchState(patch: Partial<SyncState>): void {
  state = { ...state, ...patch };
}

export function incrementCounters(delta: {
  processed?: number;
  skipped?: number;
  errors?: number;
}): void {
  state = {
    ...state,
    processed: state.processed + (delta.processed ?? 0),
    skipped: state.skipped + (delta.skipped ?? 0),
    errors: state.errors + (delta.errors ?? 0),
  };
}

export function addLog(msg: string): void {
  state = { ...state, logs: [...state.logs.slice(-199), msg] };
  emit("log", { line: msg });
}

export function emitEvent(event: string, data: unknown): void {
  emit(event, data);
}

export function subscribeSSE(writer: SseWriter): () => void {
  writers.add(writer);
  writer("status", getStatus());
  return () => writers.delete(writer);
}
