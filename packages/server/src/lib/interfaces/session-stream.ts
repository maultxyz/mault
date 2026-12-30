import type { Transaction } from "../../db";
import type { SseWriter } from "./sse";

export interface WatchedCollectionsOptions {
  orgId: string;
  userId: string;
  displayName: string;
  write: SseWriter;
  run: <T>(callback: (tx: Transaction) => Promise<T>) => Promise<T>;
  prepareSessionLoader: () => Promise<(tx: Transaction, guid: string) => Promise<unknown>>;
}

export interface WatchedCollections {
  watch: (guids: string[]) => Promise<void>;
  close: () => void;
}

export interface OpenStream {
  userId: string;
  watched: WatchedCollections;
}

export interface ViewerInfo {
  userId: string;
  displayName: string;
}

export interface ViewerEntry extends ViewerInfo {
  writer: SseWriter;
}

export interface SessionEntry {
  orgId: string;
  viewers: Set<ViewerEntry>;
}

export type CollectionCardsChangedListener = (orgId: string, cause: { isScanSave: boolean }) => void;
