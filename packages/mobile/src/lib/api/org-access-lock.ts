import { isSameOrgAccessLock } from "@magic-vault/shared";
import { useSyncExternalStore } from "react";
import type { OrgAccessLock } from "@/lib/interfaces/api";

let orgAccessLock: OrgAccessLock | null = null;
const listeners = new Set<() => void>();

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function setOrgAccessLock(next: OrgAccessLock | null): void {
  orgAccessLock = next;
  for (const listener of listeners) listener();
}

export function lockOrg(lock: OrgAccessLock): void {
  if (isSameOrgAccessLock(orgAccessLock, lock)) return;
  setOrgAccessLock(lock);
}

export function clearOrgAccessLock(orgId: string | null): void {
  if (orgAccessLock && orgAccessLock.orgId === orgId) setOrgAccessLock(null);
}

export function useOrgAccessLock(orgId: string | null): OrgAccessLock | null {
  const lock = useSyncExternalStore(subscribe, () => orgAccessLock);
  return lock && lock.orgId === orgId ? lock : null;
}
