import type {
  PendingPrivateMoveConfirmation,
  PrivateMoveConfirmationRequest,
} from "@/lib/interfaces/private-inventory";
import { useSyncExternalStore } from "react";

let pendingConfirmation: PendingPrivateMoveConfirmation | null = null;
const listeners = new Set<() => void>();

function publish(next: PendingPrivateMoveConfirmation | null) {
  pendingConfirmation = next;
  for (const listener of listeners) listener();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function confirmMoveOutOfBusiness(
  request: PrivateMoveConfirmationRequest,
): Promise<boolean> {
  pendingConfirmation?.resolve(false);
  return new Promise((resolve) => publish({ ...request, resolve }));
}

export function answerPrivateMoveConfirmation(confirmed: boolean) {
  const answered = pendingConfirmation;
  publish(null);
  answered?.resolve(confirmed);
}

export function usePendingPrivateMoveConfirmation() {
  return useSyncExternalStore(subscribe, () => pendingConfirmation);
}
