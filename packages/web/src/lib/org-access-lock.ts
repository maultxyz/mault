import type { OrgAccessLock } from "@/lib/interfaces/billing";
import { isSameOrgAccessLock } from "@magic-vault/shared";
import { useSyncExternalStore } from "react";

let currentLock: OrgAccessLock | null = null;
const listeners = new Set<() => void>();

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function setOrgAccessLock(lock: OrgAccessLock) {
  if (isSameOrgAccessLock(currentLock, lock)) return;
  currentLock = lock;
  for (const listener of listeners) listener();
}

export function useOrgAccessLock(): OrgAccessLock | null {
  return useSyncExternalStore(subscribe, () => currentLock);
}
