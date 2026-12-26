import type {
  MissingTcgplayerIdWarningRequest,
  PendingMissingTcgplayerIdWarning,
} from "@/lib/interfaces/cards";
import { useSyncExternalStore } from "react";

let pendingWarning: PendingMissingTcgplayerIdWarning | null = null;
const listeners = new Set<() => void>();

function publish(next: PendingMissingTcgplayerIdWarning | null) {
  pendingWarning = next;
  for (const listener of listeners) listener();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function showMissingTcgplayerIdWarning(
  request: MissingTcgplayerIdWarningRequest,
): Promise<void> {
  pendingWarning?.resolve();
  return new Promise((resolve) => publish({ ...request, isOpen: true, resolve }));
}

export function closeMissingTcgplayerIdWarning() {
  if (!pendingWarning?.isOpen) return;
  const { resolve } = pendingWarning;
  publish({ ...pendingWarning, isOpen: false });
  resolve();
}

export function usePendingMissingTcgplayerIdWarning() {
  return useSyncExternalStore(subscribe, () => pendingWarning);
}
