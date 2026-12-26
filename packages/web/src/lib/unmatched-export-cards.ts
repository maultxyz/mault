import type {
  PendingUnmatchedExportCards,
  UnmatchedExportCardsRequest,
} from "@/lib/interfaces/cards";
import { useSyncExternalStore } from "react";

let pendingWarning: PendingUnmatchedExportCards | null = null;
const listeners = new Set<() => void>();

function publish(next: PendingUnmatchedExportCards | null) {
  pendingWarning = next;
  for (const listener of listeners) listener();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function showUnmatchedExportCards(
  request: UnmatchedExportCardsRequest,
): Promise<void> {
  pendingWarning?.resolve();
  return new Promise((resolve) => publish({ ...request, isOpen: true, resolve }));
}

export function closeUnmatchedExportCards() {
  if (!pendingWarning?.isOpen) return;
  const { resolve } = pendingWarning;
  publish({ ...pendingWarning, isOpen: false });
  resolve();
}

export function usePendingUnmatchedExportCards() {
  return useSyncExternalStore(subscribe, () => pendingWarning);
}
