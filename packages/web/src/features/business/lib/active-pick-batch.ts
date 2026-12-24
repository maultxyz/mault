import { parseActivePickBatch, serializeActivePickBatch } from "@magic-vault/shared";

const ACTIVE_PICK_BATCH_KEY = "pick-batch:active";

export function readActivePickBatch(): string[] {
  try {
    return parseActivePickBatch(sessionStorage.getItem(ACTIVE_PICK_BATCH_KEY));
  } catch {
    return [];
  }
}

export function writeActivePickBatch(orderGuids: string[]): void {
  try {
    sessionStorage.setItem(ACTIVE_PICK_BATCH_KEY, serializeActivePickBatch(orderGuids));
  } catch {}
}

export function clearActivePickBatch(): void {
  try {
    sessionStorage.removeItem(ACTIVE_PICK_BATCH_KEY);
  } catch {}
}
