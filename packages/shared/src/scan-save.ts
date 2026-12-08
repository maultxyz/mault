import { DEFAULT_CARD_CONDITION } from "./constants/card-condition.constant";
import { toCardCondition } from "./card-condition";
import { OrgAccessLockError } from "./org-access-lock";
import type { ScanSaveRequestFields } from "./interfaces/scanner.interface";
import {
  PENDING_SCAN_SAVE_RETRY_DELAYS_MS,
  PENDING_SCAN_SAVE_RETRYABLE_STATUSES,
} from "./constants/scan-save.constant";

export function isRetryableScanSaveStatus(status: number): boolean {
  return status >= 500 || PENDING_SCAN_SAVE_RETRYABLE_STATUSES.includes(status);
}

export function pendingScanSaveRetryDelayMs(attempt: number): number {
  return PENDING_SCAN_SAVE_RETRY_DELAYS_MS[
    Math.min(attempt, PENDING_SCAN_SAVE_RETRY_DELAYS_MS.length - 1)
  ];
}

export function buildScanSaveRequest<T extends { scanId: string }>(
  record: T,
  fields: ScanSaveRequestFields = {},
): T & ScanSaveRequestFields {
  const condition =
    "card" in record
      ? {
          condition: toCardCondition(
            "condition" in record ? record.condition : DEFAULT_CARD_CONDITION,
          ),
        }
      : {};
  return { ...record, ...condition, ...fields };
}

export function isRetryableScanSaveError(error: unknown): boolean {
  if (error instanceof OrgAccessLockError) return false;
  if (
    error &&
    typeof error === "object" &&
    "status" in error &&
    typeof error.status === "number"
  ) {
    return isRetryableScanSaveStatus(error.status);
  }
  return true;
}
