import { eq } from "drizzle-orm";
import { db } from "../db";
import { orgSettings } from "../db/schema";
import { SCAN_LOCK_TTL_MS as LOCK_TTL_MS } from "./constants/timing";
import type {
  AcquireLockResult,
  ActiveScanLock,
  LockEntry,
  ScanLock,
} from "./interfaces/scan-lock";
import { emitToOrg } from "./session-stream";

const locks = new Map<string, LockEntry>();
const hostHeldLocks = new Set<string>();

async function clearScanThread(orgId: string) {
  try {
    await db
      .update(orgSettings)
      .set({ discordScanThreadId: null, updatedAt: new Date() })
      .where(eq(orgSettings.orgId, orgId));
  } catch (err) {
    console.error("[scan-lock] Failed to clear scan thread:", err);
  }
}

function scheduleLockExpiry(guid: string): ReturnType<typeof setTimeout> {
  return setTimeout(() => {
    const entry = locks.get(guid);
    if (entry && hostHeldLocks.has(guid)) {
      entry.expiresAt = Date.now() + LOCK_TTL_MS;
      entry.timer = scheduleLockExpiry(guid);
      return;
    }
    if (entry) {
      emitToOrg(entry.orgId, "lock_released", { guid });
      locks.delete(guid);
      void clearScanThread(entry.orgId);
    }
  }, LOCK_TTL_MS);
}

export function acquireLock(
  guid: string,
  userId: string,
  orgId: string,
  displayName: string,
): AcquireLockResult {
  const existing = locks.get(guid);
  if (existing) {
    if (existing.userId !== userId) return { ok: false, isNewSession: false };
    clearTimeout(existing.timer);
    existing.timer = scheduleLockExpiry(guid);
    existing.expiresAt = Date.now() + LOCK_TTL_MS;
    return { ok: true, isNewSession: false };
  }
  locks.set(guid, {
    userId,
    displayName,
    orgId,
    startedAt: Date.now(),
    expiresAt: Date.now() + LOCK_TTL_MS,
    timer: scheduleLockExpiry(guid),
  });
  emitToOrg(orgId, "lock_acquired", { guid, userId, displayName });
  return { ok: true, isNewSession: true };
}

export function isLockedByOtherUser(guid: string, userId: string): boolean {
  const existing = locks.get(guid);
  return !!existing && existing.userId !== userId;
}

export function releaseLock(guid: string, userId: string): boolean {
  const existing = locks.get(guid);
  if (!existing || existing.userId !== userId || hostHeldLocks.has(guid))
    return false;
  clearTimeout(existing.timer);
  emitToOrg(existing.orgId, "lock_released", { guid });
  locks.delete(guid);
  void clearScanThread(existing.orgId);
  return true;
}

export function acquireHostScanLock(
  guid: string,
  userId: string,
  orgId: string,
  displayName: string,
): AcquireLockResult {
  const result = acquireLock(guid, userId, orgId, displayName);
  if (result.ok) hostHeldLocks.add(guid);
  return result;
}

export function releaseHostScanLock(guid: string, userId: string): boolean {
  if (locks.get(guid)?.userId !== userId) return false;
  hostHeldLocks.delete(guid);
  return releaseLock(guid, userId);
}

export function releaseHostScanLockOfOrg(guid: string, orgId: string): boolean {
  const entry = locks.get(guid);
  if (!entry || entry.orgId !== orgId || !hostHeldLocks.has(guid)) return false;
  hostHeldLocks.delete(guid);
  return releaseLock(guid, entry.userId);
}

export function getLocksForGuids(guids: string[]): Record<string, ScanLock> {
  const result: Record<string, ScanLock> = {};
  for (const guid of guids) {
    const entry = locks.get(guid);
    if (entry)
      result[guid] = {
        userId: entry.userId,
        displayName: entry.displayName,
        expiresAt: entry.expiresAt,
      };
  }
  return result;
}

export function getActiveScanLockStats(): {
  scanners: number;
  sessions: number;
  orgs: number;
} {
  const entries = [...locks.values()];
  return {
    scanners: new Set(entries.map((e) => e.userId)).size,
    sessions: entries.length,
    orgs: new Set(entries.map((e) => e.orgId)).size,
  };
}

export function listActiveScanLocks(): ActiveScanLock[] {
  return [...locks.entries()].map(([collectionGuid, entry]) => ({
    collectionGuid,
    userId: entry.userId,
    displayName: entry.displayName,
    orgId: entry.orgId,
    startedAt: entry.startedAt,
    expiresAt: entry.expiresAt,
  }));
}
