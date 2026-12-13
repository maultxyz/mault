import { STOREFRONT_AUTH_SESSION_STORAGE_KEY } from "@/lib/constants/storage-keys";
import type { StorefrontSessionSnapshot } from "@/lib/interfaces/auth";
import type { StorefrontAuthSession } from "@magic-vault/shared";
import { useSyncExternalStore } from "react";

const SIGNED_OUT_SNAPSHOT: StorefrontSessionSnapshot = { data: null, isPending: false };
const listeners = new Set<() => void>();
let expiryTimer: ReturnType<typeof setTimeout> | null = null;

function readStoredSession(): StorefrontAuthSession | null {
  try {
    const stored = localStorage.getItem(STOREFRONT_AUTH_SESSION_STORAGE_KEY);
    const session = stored ? (JSON.parse(stored) as StorefrontAuthSession) : null;
    return session && Date.parse(session.expiresAt) > Date.now() ? session : null;
  } catch {
    return null;
  }
}

function toSnapshot(session: StorefrontAuthSession | null): StorefrontSessionSnapshot {
  if (!session) return SIGNED_OUT_SNAPSHOT;
  return {
    data: { user: { id: session.user.id, name: session.user.name, email: session.user.email ?? "" } },
    isPending: false,
  };
}

function scheduleExpiry(session: StorefrontAuthSession | null): void {
  if (expiryTimer) clearTimeout(expiryTimer);
  expiryTimer = session
    ? setTimeout(() => publish(null), Math.max(Date.parse(session.expiresAt) - Date.now(), 0))
    : null;
}

let snapshot = SIGNED_OUT_SNAPSHOT;

function publish(session: StorefrontAuthSession | null): void {
  snapshot = toSnapshot(session);
  scheduleExpiry(session);
  for (const listener of listeners) listener();
}

if (typeof window !== "undefined") publish(readStoredSession());

export function saveStorefrontAuthSession(session: StorefrontAuthSession): void {
  try {
    localStorage.setItem(STOREFRONT_AUTH_SESSION_STORAGE_KEY, JSON.stringify(session));
  } catch {}
  publish(session);
}

export function clearStorefrontAuthSession(): void {
  try {
    localStorage.removeItem(STOREFRONT_AUTH_SESSION_STORAGE_KEY);
  } catch {}
  publish(null);
}

export function storefrontAuthToken(): string | null {
  return readStoredSession()?.token ?? null;
}

export function useStorefrontAuthSession(): StorefrontSessionSnapshot {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    () => snapshot,
    () => SIGNED_OUT_SNAPSHOT,
  );
}
