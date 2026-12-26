import { parseActivePickBatch, serializeActivePickBatch } from "@magic-vault/shared";
import { ACTIVE_PICK_BATCH_KEY_PREFIX } from "@/lib/constants/storage-keys";
import { readKv, writeKv } from "@/lib/storage/kv";

const activePickBatchKey = (orgId: string) => `${ACTIVE_PICK_BATCH_KEY_PREFIX}${orgId}`;

export function readActivePickBatch(orgId: string | null): string[] {
  return orgId ? parseActivePickBatch(readKv(activePickBatchKey(orgId))) : [];
}

export function writeActivePickBatch(orgId: string | null, orderGuids: string[]): void {
  if (orgId) writeKv(activePickBatchKey(orgId), serializeActivePickBatch(orderGuids));
}

export function clearActivePickBatch(orgId: string | null): void {
  if (orgId) writeKv(activePickBatchKey(orgId), null);
}
