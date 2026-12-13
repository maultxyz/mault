import type { SseWriter } from "./sse";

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
